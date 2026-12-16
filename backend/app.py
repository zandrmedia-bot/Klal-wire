"""
The Klal Wire — Full-Stack FastAPI + SQLite + 60-Second Multi-Site Scraper & Merger
"""
import asyncio
import json
import os
import re
import sqlite3
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import List, Optional

import feedparser
from bs4 import BeautifulSoup
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

DB_PATH = os.getenv("KLAL_DB_PATH", "klal_wire.db")
IMG_DIR = os.getenv("KLAL_IMG_DIR", "generated_images")
POLL_SECONDS = 60

SOURCES = [
    {"id": "bhol", "name": "Bhol", "url": "https://www.bhol.co.il/", "lang": "he", "rss": "https://www.bhol.co.il/rss/index.xml"},
    {"id": "kikar", "name": "Kikar HaShabbat", "url": "https://www.kikar.co.il/", "lang": "he", "rss": "https://www.kikar.co.il/rss"},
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
]


def init_db() -> None:
    os.makedirs(IMG_DIR, exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS stories (
                id TEXT PRIMARY KEY,
                category TEXT NOT NULL,
                title TEXT NOT NULL,
                summary TEXT NOT NULL,
                paragraphs_json TEXT NOT NULL,
                image TEXT NOT NULL,
                date_label TEXT NOT NULL,
                read_time TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("CREATE TABLE IF NOT EXISTS seen_urls (url TEXT PRIMARY KEY)")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS ad_inquiries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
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
        conn.execute("""
            CREATE TABLE IF NOT EXISTS article_suggestions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                author TEXT,
                category TEXT NOT NULL,
                source TEXT,
                headline TEXT NOT NULL,
                details TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)


def generate_missing_image(client, title: str, category: str) -> str:
    try:
        slug = re.sub(r"[^a-z0-9]+", "_", title.lower())[:40].strip("_") or "news"
        rel_path = f"/images/{slug}.jpg"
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


async def scrape_loop() -> None:
    while True:
        try:
            with sqlite3.connect(DB_PATH) as conn:
                seen = {r[0] for r in conn.execute("SELECT url FROM seen_urls").fetchall()}
            new_posts = []
            for src in SOURCES:
                feed = await asyncio.to_thread(feedparser.parse, src["rss"])
                for entry in feed.entries[:6]:
                    link = getattr(entry, "link", "").strip()
                    if not link or link in seen:
                        continue
                    summary_html = getattr(entry, "summary", "") or getattr(entry, "description", "")
                    clean = BeautifulSoup(summary_html, "html.parser").get_text(" ", strip=True)
                    new_posts.append({
                        "source_name": src["name"],
                        "lang": src["lang"],
                        "title": getattr(entry, "title", "").strip(),
                        "summary": clean[:600],
                        "url": link,
                    })
            api_key = os.getenv("GEMINI_API_KEY")
            if new_posts and api_key:
                from google import genai
                client = genai.Client(api_key=api_key)
                prompt = (
                    "Translate any Hebrew posts to English, merge posts about the same topic, "
                    "and write each story in 7th-grade Yeshivish Lite English with natural inline attribution "
                    "(e.g. 'Bhol reports...'). Return JSON array of {id, category, title, summary, paragraphs}.\n"
                    f"NEW POSTS: {json.dumps(new_posts, ensure_ascii=False)}"
                )
                resp = await asyncio.to_thread(client.models.generate_content, model="gemini-2.5-flash", contents=prompt)
                raw = re.sub(r"^```json|```$", "", resp.text.strip(), flags=re.MULTILINE).strip()
                items = json.loads(raw)
                now = datetime.now(timezone.utc).isoformat()
                with sqlite3.connect(DB_PATH) as conn:
                    for it in items:
                        img = it.get("image") or await asyncio.to_thread(generate_missing_image, client, it["title"], it["category"])
                        conn.execute(
                            "INSERT OR REPLACE INTO stories VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            (it["id"], it["category"], it["title"], it["summary"], json.dumps(it["paragraphs"]), img, "Just Now", "2 min read", now),
                        )
                    for p in new_posts:
                        conn.execute("INSERT OR IGNORE INTO seen_urls VALUES (?)", (p["url"],))
        except Exception as exc:
            print(f"[SCRAPER LOOP WARN] {exc}")
        await asyncio.sleep(POLL_SECONDS)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    task = asyncio.create_task(scrape_loop())
    yield
    task.cancel()


app = FastAPI(title="The Klal Wire API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
app.mount("/images", StaticFiles(directory=IMG_DIR), name="images")


class SuggestionIn(BaseModel):
    author: Optional[str] = ""
    category: str
    source: Optional[str] = ""
    headline: str
    details: str


class AdInquiryIn(BaseModel):
    name: str
    business: str
    email: str
    phone: str
    space: str
    duration: str
    notes: Optional[str] = ""


@app.get("/api/health")
def health():
    return {"status": "ok", "poll_seconds": POLL_SECONDS, "sources_monitored": len(SOURCES)}


@app.get("/api/stories")
def get_stories(category: str = Query("All"), q: str = Query("")):
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute("SELECT * FROM stories ORDER BY created_at DESC").fetchall()
    out = []
    for r in rows:
        if category != "All" and r["category"] != category:
            continue
        if q and q.lower() not in (r["title"] + " " + r["summary"]).lower():
            continue
        out.append({
            "id": r["id"],
            "category": r["category"],
            "title": r["title"],
            "summary": r["summary"],
            "paragraphs": json.loads(r["paragraphs_json"]),
            "image": r["image"],
            "date": r["date_label"],
            "readTime": r["read_time"],
        })
    return {"stories": out}


@app.post("/api/suggestions")
def create_suggestion(payload: SuggestionIn):
    now = datetime.now(timezone.utc).isoformat()
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            "INSERT INTO article_suggestions (author, category, source, headline, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (payload.author, payload.category, payload.source, payload.headline, payload.details, now),
        )
    return {"status": "received"}


@app.post("/api/ad-inquiries")
def create_ad_inquiry(payload: AdInquiryIn):
    now = datetime.now(timezone.utc).isoformat()
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            "INSERT INTO ad_inquiries (name, business, email, phone, space, duration, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (payload.name, payload.business, payload.email, payload.phone, payload.space, payload.duration, payload.notes, now),
        )
    return {"status": "received"}
