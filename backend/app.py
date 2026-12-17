"""
The Klal Wire — Hardened Full-Stack FastAPI + SQLite + 60-Second Multi-Site Scraper & Merger
"""
import asyncio
import hashlib
import html
import ipaddress
import json
import os
import re
import socket
import sqlite3
import ssl
import time
import urllib.request
from collections import defaultdict
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Optional
from urllib.parse import urljoin, urlparse

def _load_dotenv() -> None:
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))

_load_dotenv()

import feedparser
from bs4 import BeautifulSoup
from fastapi import FastAPI, Header, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

DB_PATH = os.getenv("KLAL_DB_PATH", "klal_wire.db")
IMG_DIR = os.getenv("KLAL_IMG_DIR", "generated_images")
POLL_SECONDS = 60
PING_SECONDS = 600  # 10-minute self-ping keep-alive
RETENTION_DAYS = 365  # Keep 1 full year of stories
PUBLIC_URL = (os.getenv("PUBLIC_URL") or os.getenv("RENDER_EXTERNAL_URL") or "https://klal-wire.onrender.com").rstrip("/")
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = "postgresql://" + DATABASE_URL[len("postgres://"):]
USE_POSTGRES = bool(DATABASE_URL)


def _db_connect():
    if USE_POSTGRES:
        import psycopg2
        import psycopg2.extras
        return psycopg2.connect(DATABASE_URL, cursor_factory=psycopg2.extras.RealDictCursor)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _exec(conn, sql: str, params=()):
    if USE_POSTGRES:
        cur = conn.cursor()
        if params:
            sql = sql.replace("%", "%%").replace("?", "%s")
            cur.execute(sql, params)
        else:
            cur.execute(sql)
        return cur
    return conn.execute(sql, params)


def _upsert_story(conn, row: tuple) -> None:
    if USE_POSTGRES:
        _exec(
            conn,
            """
            INSERT INTO stories (id, category, title, summary, paragraphs_json, image, media_json, date_label, read_time, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (id) DO UPDATE SET
                category = EXCLUDED.category,
                title = EXCLUDED.title,
                summary = EXCLUDED.summary,
                paragraphs_json = EXCLUDED.paragraphs_json,
                image = EXCLUDED.image,
                media_json = EXCLUDED.media_json,
                date_label = EXCLUDED.date_label,
                read_time = EXCLUDED.read_time,
                created_at = EXCLUDED.created_at
            """,
            row,
        )
    else:
        _exec(
            conn,
            "INSERT OR REPLACE INTO stories (id, category, title, summary, paragraphs_json, image, media_json, date_label, read_time, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            row,
        )


def _mark_seen(conn, url: str) -> None:
    if USE_POSTGRES:
        _exec(conn, "INSERT INTO seen_urls (url) VALUES (?) ON CONFLICT (url) DO NOTHING", (url,))
    else:
        _exec(conn, "INSERT OR IGNORE INTO seen_urls (url) VALUES (?)", (url,))


def _prune_old_stories(conn) -> None:
    cutoff = (datetime.now(timezone.utc) - timedelta(days=RETENTION_DAYS)).isoformat()
    _exec(conn, "DELETE FROM stories WHERE created_at < ?", (cutoff,))
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "").strip()
ALLOWED_ORIGINS = [
    o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()
]

# Simple in-memory rate limiter: {ip: [timestamps]}
_RATE_BUCKETS: dict[str, list[float]] = defaultdict(list)

def _check_rate_limit(ip: str, max_requests: int = 10, window_seconds: int = 60) -> None:
    now = time.time()
    bucket = [t for t in _RATE_BUCKETS[ip] if now - t < window_seconds]
    if len(bucket) >= max_requests:
        raise HTTPException(status_code=429, detail="Too many requests. Please wait a minute.")
    bucket.append(now)
    _RATE_BUCKETS[ip] = bucket

SOURCES = [
    {"id": "bhol", "name": "Bhol", "url": "https://www.bhol.co.il/", "lang": "he", "rss": "https://www.bhol.co.il/rss/index.xml"},
    {"id": "kikar", "name": "Kikar HaShabbat", "url": "https://www.kikar.co.il/", "lang": "he", "rss": "https://a.kikar.co.il/v1/rss/articles/latest/rss2"},
    {"id": "jdn", "name": "JDN", "url": "https://www.jdn.co.il/", "lang": "he", "rss": "https://www.jdn.co.il/feed/"},
    {"id": "ch10", "name": "Haredim 10", "url": "https://ch10.co.il/", "lang": "he", "rss": "https://ch10.co.il/feed/"},
    {"id": "bizzness", "name": "Bizzness", "url": "https://bizzness.net/", "lang": "he", "rss": "https://bizzness.net/feed/"},
    {"id": "col", "name": "COL Chabad", "url": "https://col.org.il/", "lang": "he", "rss": "https://col.org.il/rss.xml"},
    {"id": "shturem", "name": "Shturem", "url": "https://shturem.net/", "lang": "he", "rss": "https://shturem.net/rss.xml"},
    {"id": "ladaat", "name": "Ladaat", "url": "https://ladaat.co/", "lang": "he", "rss": "https://ladaat.co/feed/"},
    {"id": "kooker", "name": "Kooker", "url": "https://kooker.co.il/", "lang": "he", "rss": "https://kooker.co.il/feed/"},
    {"id": "hamodia", "name": "Hamodia", "url": "https://hamodia.com/", "lang": "en", "rss": "https://hamodia.com/feed/"},
    {"id": "matzav", "name": "Matzav", "url": "https://matzav.com/", "lang": "en", "rss": "https://matzav.com/feed/"},
    {"id": "ywn", "name": "Yeshiva World", "url": "https://www.theyeshivaworld.com/", "lang": "en", "rss": "https://www.theyeshivaworld.com/feed/"},
    {"id": "belaaz", "name": "Belaaz", "url": "https://belaaz.com/", "lang": "en", "rss": "https://belaaz.com/feed/"},
    {"id": "kolhaolam", "name": "Kol Haolam", "url": "https://www.kolhaolam.com/", "lang": "en", "rss": "https://www.kolhaolam.com/feed/"},
]

SCRAPE_STATUS = {"last_run": None, "fetched": 0, "saved": 0, "error": ""}


SKIP_TITLE_PATTERNS = (
    "nichum aveilim",
    "tehilim",
    "tehillim",
    "live blog",
    "real-time updates",
    "ywn blog",
)

def is_filtered_post(title: str, url: str, body_text: str = "") -> bool:
    t = (title or "").lower()
    u = (url or "").lower()
    if any(pat in t for pat in SKIP_TITLE_PATTERNS):
        return True
    if "/blogs/" in u or "tehilim" in u or "tehillim" in u or "nichum-aveilim" in u or "live-blog" in u:
        return True
    if body_text and len(body_text.strip()) < 140:
        return True
    return False

def init_db() -> None:
    os.makedirs(IMG_DIR, exist_ok=True)
    id_col = "SERIAL PRIMARY KEY" if USE_POSTGRES else "INTEGER PRIMARY KEY AUTOINCREMENT"
    conn = _db_connect()
    try:
        _exec(conn, """
            CREATE TABLE IF NOT EXISTS stories (
                id TEXT PRIMARY KEY,
                category TEXT NOT NULL,
                title TEXT NOT NULL,
                summary TEXT NOT NULL,
                paragraphs_json TEXT NOT NULL,
                image TEXT NOT NULL,
                media_json TEXT NOT NULL DEFAULT '{}',
                date_label TEXT NOT NULL,
                read_time TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        if not USE_POSTGRES:
            try:
                _exec(conn, "ALTER TABLE stories ADD COLUMN media_json TEXT NOT NULL DEFAULT '{}'")
            except sqlite3.OperationalError:
                pass
        _exec(conn, "CREATE INDEX IF NOT EXISTS idx_stories_created_at ON stories (created_at DESC)")
        _exec(conn, "CREATE TABLE IF NOT EXISTS seen_urls (url TEXT PRIMARY KEY)")
        _exec(conn, """
            DELETE FROM stories
            WHERE LOWER(title) LIKE '%nichum aveilim%'
               OR LOWER(title) LIKE '%tehilim%'
               OR LOWER(title) LIKE '%tehillim%'
               OR LOWER(title) LIKE '%live blog%'
               OR LOWER(title) LIKE '%real-time updates%'
        """)
        _exec(conn, f"""
            CREATE TABLE IF NOT EXISTS ad_inquiries (
                id {id_col},
                name TEXT NOT NULL,
                business TEXT NOT NULL,
                email TEXT NOT NULL,
                phone TEXT NOT NULL,
                space TEXT NOT NULL,
                duration TEXT NOT NULL,
                notes TEXT,
                created_at TEXT NOT NULL
            )
        """)
        _exec(conn, f"""
            CREATE TABLE IF NOT EXISTS article_suggestions (
                id {id_col},
                author TEXT,
                category TEXT NOT NULL,
                source TEXT,
                headline TEXT NOT NULL,
                details TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        _prune_old_stories(conn)
        conn.commit()
    finally:
        conn.close()

def _is_safe_public_url(url: str) -> bool:
    try:
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            return False
        ip = ipaddress.ip_address(socket.gethostbyname(parsed.hostname))
        return not (ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved)
    except Exception:
        return False


def fetch_bytes(url: str, timeout: int = 10) -> bytes:
    if not _is_safe_public_url(url):
        raise ValueError("Blocked unsafe URL")
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read(5_000_000)  # 5 MB cap
    except Exception as exc:
        if "CERTIFICATE_VERIFY_FAILED" in str(exc) or isinstance(exc, ssl.SSLError):
            ctx = ssl._create_unverified_context()
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
                return resp.read(5_000_000)
        raise


def fetch_feed(url: str):
    return feedparser.parse(fetch_bytes(url, timeout=10))


def clean_html_text(raw: str) -> str:
    if not raw:
        return ""
    txt = html.unescape(raw)
    soup = BeautifulSoup(txt, "html.parser")
    for tag in soup(["script", "style", "noscript", "iframe"]):
        tag.decompose()
    txt = soup.get_text(" ", strip=True)
    if "<" in txt and ">" in txt:
        txt = BeautifulSoup(html.unescape(txt), "html.parser").get_text(" ", strip=True)
    return re.sub(r"\s+", " ", txt).strip()


def _is_valid_article_image(url: str) -> bool:
    if not url or not url.startswith("http"):
        return False
    low = url.lower()
    skip = (
        "avatar", "emoji", "gravatar", "pixel", "1x1", "logo", "icon", "spinner",
        "doubleclick", "facebook.com/tr", "whatsapp", "telegram", "share", "button", "badge"
    )
    return not any(s in low for s in skip)


def _normalize_video_url(raw_url: str) -> Optional[dict]:
    if not raw_url:
        return None
    u = raw_url.strip()
    if u.startswith("//"):
        u = "https:" + u
    yt = re.search(r"(?:youtube\.com/(?:watch\?v=|embed/|shorts/)|youtu\.be/)([A-Za-z0-9_-]{11})", u)
    if yt:
        return {"type": "youtube", "url": f"https://www.youtube.com/embed/{yt.group(1)}"}
    vm = re.search(r"vimeo\.com/(?:video/)?(\d+)", u)
    if vm:
        return {"type": "vimeo", "url": f"https://player.vimeo.com/video/{vm.group(1)}"}
    if re.search(r"\.(mp4|webm|m3u8)(\?|$)", u, re.I) and u.startswith("http"):
        return {"type": "mp4", "url": u}
    return None


def scrape_homepage_entries(src: dict, limit: int = 5) -> list[dict]:
    html_str = fetch_bytes(src["url"], timeout=10).decode("utf-8", errors="ignore")
    soup = BeautifulSoup(html_str, "html.parser")
    base_host = urlparse(src["url"]).netloc.replace("www.", "")
    found, seen_links = [], set()
    for a in soup.find_all("a", href=True):
        href = urljoin(src["url"], a["href"].strip())
        parsed = urlparse(href)
        if base_host not in parsed.netloc or parsed.path in ("", "/") or href in seen_links:
            continue
        if any(bad in parsed.path.lower() for bad in ("/category/", "/tag/", "/author/", "/page/", "/login", "/contact", "/about", "#")):
            continue
        title = a.get_text(" ", strip=True)
        if 22 <= len(title) <= 180:
            seen_links.add(href)
            found.append({"link": href, "title": title, "summary_html": ""})
            if len(found) >= limit:
                break
    return found


def extract_media_from_html(html_str: str, base_url: str, images: list, videos: list) -> None:
    if not html_str:
        return
    soup = BeautifulSoup(html_str, "html.parser")
    for meta_prop in ("og:image", "twitter:image"):
        tag = soup.find("meta", property=meta_prop) or soup.find("meta", attrs={"name": meta_prop})
        if tag and tag.get("content"):
            full = urljoin(base_url, tag["content"].strip())
            if _is_valid_article_image(full) and full not in images:
                images.append(full)
    for meta_vid in ("og:video", "og:video:secure_url", "twitter:player"):
        tag = soup.find("meta", property=meta_vid) or soup.find("meta", attrs={"name": meta_vid})
        if tag and tag.get("content"):
            v = _normalize_video_url(urljoin(base_url, tag["content"].strip()))
            if v and v not in videos:
                videos.append(v)

    container = soup.find("article") or soup.find("main") or soup
    for img in container.find_all("img"):
        src = img.get("data-src") or img.get("data-lazy-src") or img.get("src") or ""
        full = urljoin(base_url, src.strip())
        if _is_valid_article_image(full) and full not in images:
            images.append(full)
        if len(images) >= 8:
            break

    for vid in container.find_all("video"):
        for src_tag in [vid] + vid.find_all("source"):
            v = _normalize_video_url(urljoin(base_url, (src_tag.get("src") or "").strip()))
            if v and v not in videos:
                videos.append(v)

    for iframe in container.find_all("iframe"):
        src = iframe.get("data-src") or iframe.get("src") or ""
        v = _normalize_video_url(urljoin(base_url, src.strip()))
        if v and v not in videos:
            videos.append(v)


def extract_article_paragraphs(html_str: str) -> list[str]:
    if not html_str:
        return []
    soup = BeautifulSoup(html.unescape(html_str), "html.parser")
    for bad in soup(["script", "style", "noscript", "iframe", "nav", "header", "footer", "aside", "form"]):
        bad.decompose()
    container = soup.find("article") or soup.find("main") or soup
    paras = []
    for p in container.find_all("p"):
        txt = clean_html_text(str(p))
        if len(txt) >= 35 and not any(skip in txt.lower() for skip in ("all rights reserved", "subscribe to", "click here to", "share this", "comments are closed")):
            if txt not in paras:
                paras.append(txt)
        if len(paras) >= 14:
            break
    return paras


def extract_entry_media(entry, link: str, summary_html: str) -> tuple[dict, list[str]]:
    images: list[str] = []
    videos: list[dict] = []
    full_paras: list[str] = []

    if entry is not None:
        media_list = (getattr(entry, "media_content", None) or []) + (getattr(entry, "media_thumbnail", None) or [])
        for m in media_list:
            u = (m.get("url") or "").strip()
            if not u:
                continue
            v = _normalize_video_url(u)
            if v and v not in videos:
                videos.append(v)
            elif _is_valid_article_image(u) and u not in images:
                images.append(u)

        for enc in getattr(entry, "enclosures", []):
            u = (enc.get("href") or "").strip()
            etype = (enc.get("type") or "").lower()
            if "video" in etype:
                v = _normalize_video_url(u) or ({"type": "mp4", "url": u} if u.startswith("http") else None)
                if v and v not in videos:
                    videos.append(v)
            elif _is_valid_article_image(u) and u not in images:
                images.append(u)

        content_blocks = [c.get("value", "") for c in getattr(entry, "content", [])] + [summary_html]
        for block in content_blocks:
            extract_media_from_html(block, link, images, videos)
            if not full_paras:
                full_paras = extract_article_paragraphs(block)

    if link.startswith("http"):
        try:
            page_html = fetch_bytes(link, timeout=8).decode("utf-8", errors="ignore")
            extract_media_from_html(page_html, link, images, videos)
            page_paras = extract_article_paragraphs(page_html)
            if len(" ".join(page_paras)) > len(" ".join(full_paras)):
                full_paras = page_paras
        except Exception:
            pass

    return {"images": images[:6], "videos": videos[:3]}, full_paras


def generate_missing_image(client, title: str, category: str) -> str:
    try:
        slug = re.sub(r"[^a-z0-9]+", "_", title.lower())[:40].strip("_") or "news"
        rel_path = f"/generated/{slug}.jpg"
        disk_path = os.path.join(IMG_DIR, f"{slug}.jpg")
        if os.path.exists(disk_path):
            return rel_path
        res = client.models.generate_images(
            model="imagen-3.0-generate-002",
            prompt=f"Editorial documentary news photograph illustrating: {title} ({category}). Clean composition, text-free, no watermarks.",
            config={"number_of_images": 1, "aspect_ratio": "4:3"},
        )
        if res.generated_images:
            res.generated_images[0].image.save(disk_path)
            return rel_path
    except Exception as exc:
        print(f"[WARN] Image generation skipped: {exc}")
    return ""


def fallback_category_image(_category: str) -> str:
    return "/images/klal_wire_fallback.jpg"


def _save_english_fallback(conn, batch: list[dict], now: str) -> int:
    saved = 0
    for p in batch:
        if p["lang"] != "en":
            continue
        sid = "rss-" + hashlib.md5(p["url"].encode()).hexdigest()[:12]
        cat = "Eretz Yisroel" if any(k in (p["title"] + p["summary"]).lower() for k in ("israel", "jerusalem", "idf", "knesset")) else "World & US"
        img = p["image"] or fallback_category_image(cat)
        paras = p.get("full_paragraphs") or [p["summary"] or p["title"]]
        if paras and not paras[0].lower().startswith(p["source_name"].lower()):
            paras[0] = f"{p['source_name']} reports: {paras[0]}"
        summary = p["summary"] or paras[0][:240]
        read_mins = max(1, min(6, len(" ".join(paras).split()) // 160))
        _upsert_story(
            conn,
            (sid, cat, p["title"], summary, json.dumps(paras), img, json.dumps(p["media"]), "Just Now", f"{read_mins} min read", now),
        )
        _mark_seen(conn, p["url"])
        saved += 1
    return saved


async def run_scrape_once() -> int:
    conn = _db_connect()
    try:
        rows = _exec(conn, "SELECT url FROM seen_urls").fetchall()
        seen = {r["url"] if isinstance(r, dict) or isinstance(r, sqlite3.Row) else r[0] for r in rows}
    finally:
        conn.close()

    new_posts = []
    for src in SOURCES:
        raw_items = []
        try:
            feed = await asyncio.to_thread(fetch_feed, src["rss"])
            for entry in feed.entries[:5]:
                link = getattr(entry, "link", "").strip()
                if link and link not in seen:
                    raw_items.append({
                        "entry": entry,
                        "link": link,
                        "title": getattr(entry, "title", "").strip(),
                        "summary_html": getattr(entry, "summary", "") or getattr(entry, "description", ""),
                    })
        except Exception as exc:
            print(f"[FEED WARN] {src['name']} RSS failed ({exc}), trying homepage...")

        if not raw_items:
            try:
                hp_items = await asyncio.to_thread(scrape_homepage_entries, src, 5)
                for hp in hp_items:
                    if hp["link"] not in seen:
                        raw_items.append({"entry": None, "link": hp["link"], "title": hp["title"], "summary_html": ""})
            except Exception as exc:
                print(f"[HOMEPAGE WARN] {src['name']}: {exc}")

        for item in raw_items:
            clean = clean_html_text(item["summary_html"])
            title_clean = clean_html_text(item["title"])
            if is_filtered_post(title_clean, item["link"]):
                continue
            media, full_paras = await asyncio.to_thread(extract_entry_media, item["entry"], item["link"], item["summary_html"])
            full_text = "\n\n".join(full_paras)[:3500] or clean[:1200] or title_clean
            if is_filtered_post(title_clean, item["link"], full_text):
                continue
            new_posts.append({
                "source_name": src["name"],
                "lang": src["lang"],
                "title": clean_html_text(item["title"]),
                "summary": clean[:350] or (full_paras[0][:300] if full_paras else item["title"]),
                "full_text": full_text,
                "full_paragraphs": full_paras,
                "url": item["link"],
                "image": media["images"][0] if media["images"] else "",
                "media": media,
            })

    SCRAPE_STATUS["last_run"] = datetime.now(timezone.utc).isoformat()
    SCRAPE_STATUS["fetched"] = len(new_posts)
    SCRAPE_STATUS["error"] = ""

    if not new_posts:
        return 0

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    saved_count = 0
    now = datetime.now(timezone.utc).isoformat()

    if api_key:
        from google import genai
        client = genai.Client(api_key=api_key)
        for i in range(0, len(new_posts), 8):
            batch = new_posts[i : i + 8]
            prompt = (
                "Translate any Hebrew posts to English, merge posts about the same topic, "
                "and COMPLETELY REWRITE every article in your own words as a full-length 4 to 7 paragraph news story (never copy-paste source boilerplate like 'For the past 23 years, YWN...' and never truncate with [...]) "
                "in simple, natural Yeshivish English (7th-grade reading level) with natural inline attribution (e.g. 'Bhol reports...', 'Yeshiva World reports...'). "
                "Skip any utility listings (Tehillim lists, Nichum Aveilim, or Live Blog promos). Preserve source media (images and videos arrays) when present. "
                "Use one of these categories: 'Eretz Yisroel', 'World & US', 'Torah & Chesed', 'Business & Tech'. "
                "Return ONLY a JSON array of objects with keys: id, category, title, summary, paragraphs (array of strings), image, media (object with images array and videos array).\n"
                f"NEW POSTS: {json.dumps(batch, ensure_ascii=False)}"
            )
            resp = None
            models_to_try = [GEMINI_MODEL, "gemini-2.5-flash"]
            for m_idx, model_name in enumerate(models_to_try):
                try:
                    resp = await asyncio.to_thread(
                        client.models.generate_content,
                        model=model_name,
                        contents=prompt,
                        config={"response_mime_type": "application/json"},
                    )
                    break
                except Exception as exc:
                    if m_idx == 0 and ("503" in str(exc) or "429" in str(exc)):
                        await asyncio.sleep(2)
                        continue
                    SCRAPE_STATUS["error"] = str(exc)
                    print(f"[GEMINI BATCH WARN] {exc}")
                    conn = _db_connect()
                    try:
                        saved_count += _save_english_fallback(conn, batch, now)
                        conn.commit()
                    finally:
                        conn.close()
                    resp = None
                    break

            if resp is not None:
                try:
                    items = json.loads(resp.text.strip())
                    conn = _db_connect()
                    try:
                        for it in items:
                            media_obj = it.get("media") if isinstance(it.get("media"), dict) else {"images": [], "videos": []}
                            img = it.get("image") or (media_obj.get("images") or [""])[0] or await asyncio.to_thread(
                                generate_missing_image, client, it["title"], it.get("category", "World & US")
                            ) or fallback_category_image(it.get("category", "World & US"))
                            _upsert_story(
                                conn,
                                (
                                    it["id"],
                                    it.get("category", "World & US"),
                                    clean_html_text(it["title"]),
                                    clean_html_text(it["summary"]),
                                    json.dumps([clean_html_text(p) for p in (it.get("paragraphs") or [it["summary"]]) if clean_html_text(p)]),
                                    img,
                                    json.dumps(media_obj),
                                    "Just Now",
                                    "3 min read",
                                    now,
                                ),
                            )
                            saved_count += 1
                        for p in batch:
                            _mark_seen(conn, p["url"])
                        conn.commit()
                    finally:
                        conn.close()
                except Exception as exc:
                    SCRAPE_STATUS["error"] = str(exc)
                    conn = _db_connect()
                    try:
                        saved_count += _save_english_fallback(conn, batch, now)
                        conn.commit()
                    finally:
                        conn.close()
    else:
        conn = _db_connect()
        try:
            saved_count += _save_english_fallback(conn, new_posts, now)
            conn.commit()
        finally:
            conn.close()

    # Keep 365-day rolling archive
    conn = _db_connect()
    try:
        _prune_old_stories(conn)
        conn.commit()
    finally:
        conn.close()

    SCRAPE_STATUS["saved"] = saved_count
    print(f"[SCRAPER] Fetched {len(new_posts)} new posts, saved {saved_count} stories.")
    return saved_count


async def scrape_loop() -> None:
    while True:
        try:
            await run_scrape_once()
        except Exception as exc:
            SCRAPE_STATUS["error"] = str(exc)
            print(f"[SCRAPER LOOP WARN] {exc}")
        await asyncio.sleep(POLL_SECONDS)


async def keepalive_ping_loop() -> None:
    target = f"{PUBLIC_URL}/api/health"
    while True:
        await asyncio.sleep(PING_SECONDS)
        try:
            await asyncio.to_thread(fetch_bytes, target, 15)
            print(f"[KEEPALIVE] Pinged {target}")
        except Exception as exc:
            print(f"[KEEPALIVE WARN] {exc}")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    scrape_task = asyncio.create_task(scrape_loop())
    ping_task = asyncio.create_task(keepalive_ping_loop())
    yield
    scrape_task.cancel()
    ping_task.cancel()


app = FastAPI(title="The Klal Wire API", lifespan=lifespan, docs_url=None, redoc_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Admin-Token"],
)

@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response

os.makedirs(IMG_DIR, exist_ok=True)
app.mount("/generated", StaticFiles(directory=IMG_DIR), name="generated")


class SuggestionIn(BaseModel):
    author: Optional[str] = Field(default="", max_length=100)
    category: str = Field(..., max_length=60)
    source: Optional[str] = Field(default="", max_length=160)
    headline: str = Field(..., min_length=5, max_length=220)
    details: str = Field(..., min_length=10, max_length=4000)


class AdInquiryIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    business: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=160)
    phone: str = Field(..., min_length=6, max_length=40)
    space: str = Field(..., max_length=80)
    duration: str = Field(..., max_length=40)
    notes: Optional[str] = Field(default="", max_length=2000)


@app.get("/api/health")
def health():
    conn = _db_connect()
    try:
        row = _exec(conn, "SELECT COUNT(*) AS cnt FROM stories").fetchone()
        count = row["cnt"] if isinstance(row, (dict, sqlite3.Row)) else row[0]
    finally:
        conn.close()
    return {
        "status": "ok",
        "storage": "postgres" if USE_POSTGRES else "sqlite",
        "retention_days": RETENTION_DAYS,
        "poll_seconds": POLL_SECONDS,
        "auto_ping_seconds": PING_SECONDS,
        "sources_monitored": len(SOURCES),
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
        "story_count": count,
        "scraper": SCRAPE_STATUS,
    }


@app.post("/api/scrape-now")
async def scrape_now(request: Request, x_admin_token: str = Header(default="")):
    if not ADMIN_TOKEN or x_admin_token != ADMIN_TOKEN:
        raise HTTPException(status_code=403, detail="Unauthorized")
    _check_rate_limit(request.client.host if request.client else "unknown", max_requests=3, window_seconds=60)
    saved = await run_scrape_once()
    return {"saved": saved, "scraper": SCRAPE_STATUS}


@app.get("/api/stories")
def get_stories(
    category: str = Query("All", max_length=60),
    q: str = Query("", max_length=120),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    where_parts = []
    params = []
    if category != "All":
        where_parts.append("category = ?")
        params.append(category)
    if q.strip():
        like = f"%{q.strip().lower()}%"
        where_parts.append("(LOWER(title) LIKE ? OR LOWER(summary) LIKE ?)")
        params.extend([like, like])
    where_sql = ("WHERE " + " AND ".join(where_parts)) if where_parts else ""

    conn = _db_connect()
    try:
        total_row = _exec(conn, f"SELECT COUNT(*) AS cnt FROM stories {where_sql}", tuple(params)).fetchone()
        total = total_row["cnt"] if isinstance(total_row, (dict, sqlite3.Row)) else total_row[0]
        rows = _exec(
            conn,
            f"SELECT * FROM stories {where_sql} ORDER BY created_at DESC LIMIT ? OFFSET ?",
            tuple(params + [limit, offset]),
        ).fetchall()
    finally:
        conn.close()

    out = []
    for r in rows:
        media = {}
        try:
            media = json.loads(r["media_json"]) if r["media_json"] else {}
        except Exception:
            media = {}
        out.append({
            "id": r["id"],
            "category": r["category"],
            "title": r["title"],
            "summary": r["summary"],
            "paragraphs": json.loads(r["paragraphs_json"]),
            "image": r["image"],
            "media": media,
            "date": r["date_label"],
            "readTime": r["read_time"],
            "createdAt": r["created_at"],
        })
    return {
        "stories": out,
        "total": total,
        "limit": limit,
        "offset": offset,
        "has_more": (offset + len(out)) < total,
        "storage": "postgres" if USE_POSTGRES else "sqlite",
    }


@app.post("/api/suggestions")
def create_suggestion(payload: SuggestionIn, request: Request):
    _check_rate_limit(request.client.host if request.client else "unknown", max_requests=5, window_seconds=300)
    now = datetime.now(timezone.utc).isoformat()
    conn = _db_connect()
    try:
        _exec(
            conn,
            "INSERT INTO article_suggestions (author, category, source, headline, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (payload.author, payload.category, payload.source, payload.headline, payload.details, now),
        )
        conn.commit()
    finally:
        conn.close()
    return {"status": "received"}


@app.post("/api/ad-inquiries")
def create_ad_inquiry(payload: AdInquiryIn, request: Request):
    _check_rate_limit(request.client.host if request.client else "unknown", max_requests=5, window_seconds=300)
    now = datetime.now(timezone.utc).isoformat()
    conn = _db_connect()
    try:
        _exec(
            conn,
            "INSERT INTO ad_inquiries (name, business, email, phone, space, duration, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (payload.name, payload.business, payload.email, payload.phone, payload.space, payload.duration, payload.notes, now),
        )
        conn.commit()
    finally:
        conn.close()
    return {"status": "received"}


# Serve built React frontend in production (when frontend/dist exists)
DIST_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
if os.path.isdir(DIST_DIR):
    assets_dir = os.path.join(DIST_DIR, "assets")
    images_dir = os.path.join(DIST_DIR, "images")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
    if os.path.isdir(images_dir):
        app.mount("/images", StaticFiles(directory=images_dir), name="images")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = os.path.join(DIST_DIR, full_path)
        if full_path and os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(DIST_DIR, "index.html"))
