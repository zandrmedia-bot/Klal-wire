import React, { useState, useEffect, useMemo } from 'react';
import {
  Newspaper,
  Play,
  Image as ImageIcon,
  Clock,
  Search,
  Megaphone,
  Send,
  CheckCircle2,
  ArrowRight,
  X,
  Phone,
  Mail,
  Building2,
  Sparkles,
  Flame,
  BookOpen
} from 'lucide-react';

const INITIAL_STORIES = [
  {
    id: 'eisenkot-utj-shabbos',
    category: 'Eretz Yisroel',
    isLead: true,
    date: 'Dec 15, 2026 • 5 Teves 5787',
    readTime: '3 min read',
    image: '/images/jerusalem.jpg',
    title: 'New Government Faces First Shabbos Test After Promising to Protect Yeshiva Bochurim',
    summary: 'UTJ leaders say they joined Prime Minister Eisenkot’s new government to protect the olam haTorah, but planned Shabbos train work is already causing tension.',
    keywords: ['eisenkot', 'utj', 'yeshiva', 'bochurim', 'shabbos', 'train', 'coalition', 'goldknopf', 'lapid', 'lieberman'],
    paragraphs: [
      'Israel’s new 38th government, led by Prime Minister Gadi Eisenkot, is already dealing with a big test over Shabbos and the olam haTorah.',
      'Matzav reports that UTJ leader Rav Yitzchak Goldknopf explained why his party joined the new government. He said their main goal was to protect yeshiva bochurim and keep Torah learning safe. As part of the deal, Prime Minister Eisenkot agreed to bring a plan to the Cabinet this Sunday to pause arrests of yeshiva bochurim.',
      'At the same time, Bhol and JDN report that Eisenkot began holding his first official work meetings with his new ministers. He met with Defense Minister Avigdor Lieberman at security headquarters and sat down today in Yerushalayim with Foreign Minister Yair Lapid.',
      'However, a new problem popped up today. Haredim 10 (Ch10) reports that Israel Railways is planning to do train work on Shabbos. UTJ officials warned that Shabbos train work breaks their written coalition deal, and they are demanding that it be stopped right away.'
    ]
  },
  {
    id: 'morocco-embassy',
    category: 'World & US',
    isLead: false,
    date: 'Dec 15, 2026',
    readTime: '2 min read',
    image: '/images/morocco.jpg',
    title: 'Morocco Upgrades Israel Office to a Full Embassy and Names First Ambassador',
    summary: 'King Mohammed VI made the big move this week, and US envoy Steve Witkoff said it helps build on the Abraham Accords.',
    keywords: ['morocco', 'embassy', 'ambassador', 'king', 'abraham', 'accords', 'witkoff', 'trump'],
    paragraphs: [
      'Matzav reports that in a historic step for peace in the Middle East, Morocco’s King Mohammed VI appointed Morocco’s first-ever Ambassador to Israel and upgraded its office to a full embassy.',
      'Israeli leaders welcomed the news as a warm moment for all citizens, especially families with roots in Morocco.',
      'President Donald Trump’s envoy, Steve Witkoff, praised the announcement. He said the Abraham Accords helped pave the way for this friendship and that the goal is to keep growing those peace deals.'
    ]
  },
  {
    id: 'us-iran-jets',
    category: 'World & US',
    isLead: false,
    date: 'Dec 15, 2026',
    readTime: '2 min read',
    image: '/images/jets.jpg',
    title: 'US Stations 367 Fighter Jets and 83 Stealth Planes Near Iran',
    summary: 'Flight trackers say this is one of the biggest American air buildups in the Middle East in ten years.',
    keywords: ['iran', 'us', 'aircraft', 'jets', 'stealth', 'centcom', 'carriers', 'fighter'],
    paragraphs: [
      'Kikar HaShabbat reports that new public flight-tracking data shows the United States has placed 367 military planes across the Middle East near Iran.',
      'According to tracking groups DefenceGeek and MATA OSINT, 253 of the planes are parked at land bases, while 114 more are flying off US aircraft carriers at sea.',
      'The group includes F-16 fighter jets and 83 advanced stealth planes. Experts say it is one of the largest US air deployments in the region in the past decade.'
    ]
  },
  {
    id: 'chesed-food-drive',
    category: 'Torah & Chesed',
    isLead: false,
    date: 'Dec 14, 2026',
    readTime: '2 min read',
    image: '/images/chesed.jpg',
    title: 'Volunteers Pack Thousands of Food Boxes in Big Winter Chesed Drive',
    summary: 'Lachmei Mordechai and Derech Emunah teamed up to help families with fresh groceries and holiday packages.',
    keywords: ['chesed', 'food', 'lachmei', 'mordechai', 'derech', 'emunah', 'tzedakah', 'families'],
    paragraphs: [
      'Bhol reports that hundreds of volunteers came together this week for a huge chesed campaign led by the tzedakah organization Lachmei Mordechai together with Derech Emunah.',
      'Working side by side, volunteers packed boxes filled with kosher staples and winter supplies for families who need extra help.',
      'Organizers thanked the klal for stepping up with donations and helping hands, saying the drive brings real simcha to homes across Eretz Yisroel.'
    ]
  },
  {
    id: 'ny-dmv-chabad',
    category: 'World & US',
    isLead: false,
    date: 'Dec 15, 2026',
    readTime: '2 min read',
    image: '/images/brooklyn.jpg',
    title: 'New York DMV Changes Photo Rules After Brooklyn Chabad Woman’s Lawsuit',
    summary: 'A new agreement protects religious rights for people taking driver’s license photos in New York.',
    keywords: ['ny', 'dmv', 'chabad', 'brooklyn', 'photo', 'lawsuit', 'religious', 'rights'],
    paragraphs: [
      'Matzav reports that in a big win for religious rights, the New York State DMV agreed to update its photo rules after a lawsuit by a Chabad woman from Brooklyn.',
      'The new rules make sure people are treated fairly and respectfully when they go in to take their official ID photos.',
      'Community advocates said baruch Hashem the case ended with a clear policy change that will help many frum residents.'
    ]
  },
  {
    id: 'gedolim-respect-tefillos',
    category: 'Eretz Yisroel',
    isLead: false,
    date: 'Dec 15, 2026',
    readTime: '2 min read',
    image: '/images/studyhall.jpg',
    title: 'Rabbonim Warn Against Disrespect During Debates; Tefillos After Yerushalayim Fire',
    summary: 'Torah leaders remind everyone to keep kavod haTorah strong even when people disagree on politics.',
    keywords: ['rabbonim', 'gedolim', 'tefillos', 'yerushalayim', 'fire', 'migdal', 'torah'],
    paragraphs: [
      'Matzav reports that with heated talks happening in the Knesset, several leading Rabbonim spoke out this week to remind the public never to speak badly about Gedolei Yisroel.',
      'Rav Yigal Cohen and Rav Avrohom Yosef both cautioned that political arguments must never turn into disrespect for Torah scholars.',
      'Meanwhile, in Yerushalayim, klal Yisroel is davening for families affected by a large fire at Migdal Ha’ir, where firefighters and Hatzalah rushed to rescue trapped residents.'
    ]
  },
  {
    id: 'abbas-coalition-demands',
    category: 'Eretz Yisroel',
    isLead: false,
    date: 'Dec 15, 2026',
    readTime: '2 min read',
    image: '/images/knesset.jpg',
    title: 'Mansour Abbas Pushes to Join New Government With List of Demands',
    summary: 'The Ra’am party leader handed Prime Minister Eisenkot a list of requests to enter the coalition.',
    keywords: ['abbas', 'mansour', 'raam', 'eisenkot', 'coalition', 'demands', 'government'],
    paragraphs: [
      'Kikar HaShabbat reports that Ra’am party chairman Mansour Abbas is pressing Prime Minister Gadi Eisenkot to let his party join the new government.',
      'According to reports today, Abbas gave the coalition a full list of demands after warning that his party wants a real voice in upcoming decisions.',
      'Political watchers say Eisenkot will have to balance requests from several different parties in the coming weeks.'
    ]
  }
];

const SIMULATED_QUEUE = [
  {
    source: 'Yeshiva World',
    category: 'Eretz Yisroel',
    title: 'UTJ MKs Demand Immediate Halt to Shabbos Rail Work Under Eisenkot Deal',
    snippet: 'UTJ lawmakers warned Prime Minister Eisenkot that Israel Railways maintenance on Shabbos violates the new coalition agreement.'
  },
  {
    source: 'Bizzness',
    category: 'Business & Tech',
    title: 'New Kosher Tech & Small Business Grants Open for Yerushalayim Families',
    snippet: 'A new municipal fund in Yerushalayim is offering small business grants and tech training for frum entrepreneurs.'
  },
  {
    source: 'COL Chabad',
    category: 'World & US',
    title: 'Brooklyn Community Celebrates NY DMV Religious Photo Victory',
    snippet: 'Chabad activists in Crown Heights welcomed the New York DMV rule change protecting modest head coverings in license photos.'
  },
  {
    source: 'Shturem',
    category: 'Torah & Chesed',
    title: 'Winter Siyumim & Shiurim Schedule Expands Across Eretz Yisroel',
    snippet: 'Hundreds of new Daf Yomi and Tanya shiurim launched this week for winter zman across major neighborhoods.'
  }
];

const CATEGORIES = ['All', 'Eretz Yisroel', 'World & US', 'Torah & Chesed', 'Business & Tech'];

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

function cleanText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#8217;|&#39;|&apos;/gi, "'")
    .replace(/&#8220;|&#8221;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function getFallbackImage(_category) {
  return '/images/klal_wire_fallback.jpg';
}

function tokenize(text) {
  const stop = new Set(['the','and','for','with','that','this','from','into','over','after','new','says','are','was','were','will','have','has','about']);
  return new Set(
    text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !stop.has(w))
  );
}

export default function App() {
  const [stories, setStories] = useState(INITIAL_STORIES);
  const [activeTab, setActiveTab] = useState('frontpage');
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStory, setSelectedStory] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [queueIdx, setQueueIdx] = useState(0);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [toast, setToast] = useState('');
  const [archiveTotal, setArchiveTotal] = useState(0);
  const [archiveOffset, setArchiveOffset] = useState(0);
  const [hasMoreStories, setHasMoreStories] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Ad slots state
  const [ads, setAds] = useState({
    top: { title: 'Your Business or Organization Here', desc: 'Reach thousands of frum readers daily with prime header placement.' },
    side1: { title: 'Advertise Your Business Here', desc: 'Perfect side spot for kosher restaurants, seforim stores, simcha halls, or local services.' },
    side2: { title: 'Prime Tall Sidebar Ad', desc: 'High-visibility vertical space next to the main news feed. Ideal for tzedakah campaigns, real estate, or camps.' }
  });
  const [classifieds, setClassifieds] = useState([
    { title: 'Sponsor Slot #1 — Open', desc: 'Great for local shiurim, gemachs, or tutoring.', custom: false },
    { title: 'Sponsor Slot #2 — Open', desc: 'Reach families in Yerushalayim, NY, & Lakewood.', custom: false }
  ]);
  const [adModalSlot, setAdModalSlot] = useState(null);
  const [adFormTitle, setAdFormTitle] = useState('');
  const [adFormDesc, setAdFormDesc] = useState('');

  // Suggest an Article form state
  const [sugAuthor, setSugAuthor] = useState('');
  const [sugCat, setSugCat] = useState('Eretz Yisroel');
  const [sugSource, setSugSource] = useState('');
  const [sugHeadline, setSugHeadline] = useState('');
  const [sugDetails, setSugDetails] = useState('');

  // Purchase Ad Inquiry form state
  const [inqName, setInqName] = useState('');
  const [inqBusiness, setInqBusiness] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqSpace, setInqSpace] = useState('Top Leaderboard (728×90)');
  const [inqDuration, setInqDuration] = useState('1 Month');
  const [inqNotes, setInqNotes] = useState('');
  const [inqSubmitted, setInqSubmitted] = useState('');

  const showToast = (msg) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Breaking ticker rotation
  useEffect(() => {
    const t = setInterval(() => {
      setTickerIdx(i => (i + 1) % Math.max(1, stories.length));
    }, 5000);
    return () => clearInterval(t);
  }, [stories.length]);

  const ingestPost = (sourceName, category, rawTitle, rawSnippet) => {
    const incoming = tokenize(rawTitle + ' ' + rawSnippet);
    setStories(prev => {
      let matchIdx = -1;
      let bestScore = 0;
      prev.forEach((st, idx) => {
        const existing = new Set([...(st.keywords || []), ...tokenize(st.title)]);
        let overlap = 0;
        incoming.forEach(w => { if (existing.has(w)) overlap++; });
        if (overlap >= 2 && overlap > bestScore) {
          bestScore = overlap;
          matchIdx = idx;
        }
      });

      if (matchIdx >= 0) {
        const updated = [...prev];
        const target = { ...updated[matchIdx] };
        const startsAcronym = /^[A-Z]{2,}\b/.test(rawSnippet);
        const formatted = startsAcronym ? rawSnippet : (rawSnippet.charAt(0).toLowerCase() + rawSnippet.slice(1));
        const newLine = `${sourceName} also reports that ${formatted}`;
        if (target.paragraphs.includes(newLine)) return prev;
        target.paragraphs = [...target.paragraphs, newLine];
        updated[matchIdx] = target;
        showToast(`Updated story with ${sourceName} report!`);
        return updated;
      }

      const startsAcronym = /^[A-Z]{2,}\b/.test(rawSnippet);
      const snippetLower = startsAcronym ? rawSnippet : (rawSnippet.charAt(0).toLowerCase() + rawSnippet.slice(1));
      const newStory = {
        id: 'story-' + Date.now(),
        category,
        isLead: false,
        date: 'Just Now • Dec 15, 2026',
        readTime: '1 min read',
        image: getFallbackImage(category),
        title: rawTitle,
        summary: rawSnippet,
        keywords: Array.from(incoming),
        paragraphs: [`${sourceName} reports that ${snippetLower}`]
      };
      showToast(`New story published: "${rawTitle.slice(0, 38)}..."`);
      return [prev[0], newStory, ...prev.slice(1)];
    });
  };

  // 60-second auto-update loop
  const syncBackendStories = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/stories?limit=50&offset=0`);
      if (!res.ok) return false;
      const data = await res.json();
      if (Array.isArray(data.stories) && data.stories.length > 0) {
        setStories(prev => {
          const cleaned = data.stories.map(st => {
            let fixedMedia = st.media && typeof st.media === 'object' ? st.media : {};
            let fixedDate = st.date || 'Just Now';
            let fixedReadTime = st.readTime || '2 min read';
            if (typeof fixedDate === 'string' && fixedDate.trim().startsWith('{')) {
              try {
                fixedMedia = JSON.parse(fixedDate);
              } catch {}
              fixedDate = 'Just Now';
              fixedReadTime = '3 min read';
            }
            return {
              ...st,
              title: cleanText(st.title),
              summary: cleanText(st.summary),
              media: fixedMedia,
              date: fixedDate,
              readTime: fixedReadTime,
              paragraphs: Array.isArray(st.paragraphs) ? st.paragraphs.map(cleanText).filter(Boolean) : [cleanText(st.summary)]
            };
          });
          const seen = new Set(cleaned.map(st => st.id));
          const merged = [...cleaned, ...prev.filter(st => !seen.has(st.id))];
          return merged;
        });
        if (typeof data.total === 'number') setArchiveTotal(data.total);
        setHasMoreStories(Boolean(data.has_more));
        setArchiveOffset(cleaned.length);
        return true;
      }
    } catch {
      // Fallback to local state when backend is offline
    }
    return false;
  };


  const handleLoadMoreStories = async () => {
    if (loadingMore || !hasMoreStories) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`${API_BASE}/api/stories?limit=50&offset=${archiveOffset}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.stories) && data.stories.length > 0) {
          const cleaned = data.stories.map(st => ({
            ...st,
            title: cleanText(st.title),
            summary: cleanText(st.summary),
            image: st.image && st.image.startsWith('/generated/') ? `${API_BASE}${st.image}` : st.image,
            paragraphs: Array.isArray(st.paragraphs) ? st.paragraphs.map(cleanText).filter(Boolean) : [cleanText(st.summary)]
          }));
          setStories(prev => {
            const seen = new Set(prev.map(st => st.id));
            return [...prev, ...cleaned.filter(st => !seen.has(st.id))];
          });
          setArchiveOffset(prev => prev + cleaned.length);
          setHasMoreStories(Boolean(data.has_more));
          if (typeof data.total === 'number') setArchiveTotal(data.total);
        } else {
          setHasMoreStories(false);
        }
      }
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    syncBackendStories();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          syncBackendStories().then(ok => {
            if (!ok && queueIdx < SIMULATED_QUEUE.length) {
              const item = SIMULATED_QUEUE[queueIdx];
              setQueueIdx(q => q + 1);
              ingestPost(item.source, item.category, item.title, item.snippet);
            }
          });
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [queueIdx]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter(s => {
      const catOk = activeCategory === 'All' || s.category === activeCategory;
      const searchOk = !q || s.title.toLowerCase().includes(q) || s.summary.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [stories, activeCategory, searchQuery]);

  const leadStory = filteredStories[0];
  const gridStories = filteredStories.slice(1);

  const handleSuggestionSubmit = async (e) => {
    e.preventDefault();
    if (!sugHeadline.trim() || !sugDetails.trim()) return;
    const src = sugSource.trim() || (sugAuthor.trim() ? `Reader tip from ${sugAuthor.trim()}` : 'Community Reader');
    try {
      await fetch(`${API_BASE}/api/suggestions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author: sugAuthor, category: sugCat, source: sugSource, headline: sugHeadline, details: sugDetails })
      });
    } catch {}
    ingestPost(src, sugCat, sugHeadline.trim(), sugDetails.trim());
    setSugAuthor('');
    setSugSource('');
    setSugHeadline('');
    setSugDetails('');
    setActiveTab('frontpage');
    showToast('Thank you! Your article suggestion was published.');
  };

  const handleAdPreviewSubmit = (e) => {
    e.preventDefault();
    if (!adFormTitle.trim() || !adFormDesc.trim()) return;
    if (adModalSlot === 'classified') {
      setClassifieds(prev => [{ title: adFormTitle.trim(), desc: adFormDesc.trim(), custom: true }, ...prev]);
    } else if (adModalSlot) {
      setAds(prev => ({ ...prev, [adModalSlot]: { title: adFormTitle.trim(), desc: adFormDesc.trim() } }));
    }
    setAdModalSlot(null);
    setAdFormTitle('');
    setAdFormDesc('');
    setActiveTab('frontpage');
    showToast('Ad preview applied!');
  };

  const handleResetAdSlot = () => {
    const defaults = {
      top: { title: 'Your Business or Organization Here', desc: 'Reach thousands of frum readers daily with prime header placement.' },
      side1: { title: 'Advertise Your Business Here', desc: 'Perfect side spot for kosher restaurants, seforim stores, simcha halls, or local services.' },
      side2: { title: 'Prime Tall Sidebar Ad', desc: 'High-visibility vertical space next to the main news feed. Ideal for tzedakah campaigns, real estate, or camps.' }
    };
    if (adModalSlot && defaults[adModalSlot]) {
      setAds(prev => ({ ...prev, [adModalSlot]: defaults[adModalSlot] }));
    }
    setAdModalSlot(null);
    showToast('Ad slot reset to Available!');
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    try {
      await fetch(`${API_BASE}/api/ad-inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: inqName, business: inqBusiness, email: inqEmail, phone: inqPhone, space: inqSpace, duration: inqDuration, notes: inqNotes })
      });
    } catch {}
    setInqSubmitted(`Thanks, ${inqName} (${inqBusiness})! We will reach out at ${inqPhone} or ${inqEmail} to discuss the ${inqSpace} (${inqDuration}).`);
    setInqName('');
    setInqBusiness('');
    setInqEmail('');
    setInqPhone('');
    setInqNotes('');
    showToast('Ad inquiry sent! We will reach out soon.');
  };

  const selectSpaceForInquiry = (spaceName) => {
    setInqSpace(spaceName);
    setInqSubmitted('');
    const el = document.getElementById('adInquiryCard');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-slate-900 font-sans">
      {/* Top Zmanim & Live Pulse Strip */}
      <div className="bg-[#0B1930] text-slate-200 text-xs py-2 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-amber-300">5 Teves 5787 • Dec 15, 2026</span>
            <span className="hidden sm:inline text-slate-500">|</span>
            <span>Parshas Vayigash</span>
            <span className="hidden md:inline text-slate-500">|</span>
            <span className="hidden md:inline">Yerushalayim Shabbos: 4:18 PM – 5:20 PM</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-800/80 px-2.5 py-0.5 rounded-full border border-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Live Feed • Next update in <strong className="text-amber-300">{secondsLeft}s</strong></span>
          </div>
        </div>
      </div>

      {/* Masthead */}
      <header className="bg-gradient-to-r from-[#102342] via-[#152E56] to-[#102342] text-white shadow-lg sticky top-0 z-30 border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <button type="button" onClick={() => setActiveTab('frontpage')} className="flex items-center gap-3 text-left group">
            <div className="py-0.5 group-hover:scale-[1.02] transition">
              <img src="/images/klal_wire_logo.png" alt="Klal Wire — News, Updates, Our Community" className="h-12 sm:h-14 w-auto object-contain" />
            </div>
          </button>

          <nav className="flex items-center gap-1.5 bg-[#0B1930]/80 p-1 rounded-xl border border-slate-700/70">
            {[
              { id: 'frontpage', label: 'Front Page' },
              { id: 'suggest', label: 'Suggest an Article' },
              { id: 'advertise', label: 'Advertise' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-[#0B1930] shadow'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Breaking News Ticker */}
        <div className="bg-[#0B1930]/95 border-t border-slate-800/80 py-1.5 px-4">
          <div className="max-w-7xl mx-auto flex items-center gap-3 text-xs overflow-hidden">
            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold uppercase tracking-wider text-[10px] border border-amber-400/30">
              <Flame className="w-3 h-3" /> Latest
            </span>
            <button
              type="button"
              onClick={() => setSelectedStory(stories[tickerIdx])}
              className="truncate text-slate-200 hover:text-amber-300 transition text-left"
            >
              {stories[tickerIdx]?.title}
            </button>
          </div>
        </div>
      </header>

      {/* Top Leaderboard Ad Space (728x90) — OU Israel Impact Report */}
      <div className="max-w-7xl w-full mx-auto px-4 pt-5">
        <a
          href="https://www.ou.org/impact-report/ouisrael.html?gad_source=1&gad_campaignid=23489189744&gbraid=0AAAAACUSxNqt8sKcNUq5jsh3j9uPSY_VG&gclid=CjwKCAiA54PZBhAqEiwAqaOYd4q3zTRNveOSRzDbJw5YMhk1H1hY0zBcQEroils4-WoXnZ9_-P_2thoCMc0QAvD_BwE"
          target="_blank"
          rel="noopener noreferrer"
          className="group block relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B1930] via-[#13294B] to-[#1B3A6B] border border-amber-400/40 shadow-md hover:shadow-lg transition"
        >
          <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-amber-400/10 blur-2xl pointer-events-none" />
          <div className="relative px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="shrink-0 w-11 h-11 rounded-xl bg-amber-400 text-[#0B1930] flex flex-col items-center justify-center font-serif font-extrabold leading-none shadow-sm">
                <span className="text-base tracking-tight">OU</span>
                <span className="text-[9px] font-sans font-bold uppercase tracking-widest">Israel</span>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-amber-300 border border-white/15">
                    Sponsored • 2026 Impact Report
                  </span>
                  <span className="text-[11px] text-slate-300 hidden sm:inline">
                    ou.org/impact-report/ouisrael.html ↗
                  </span>
                </div>
                <p className="font-serif text-base sm:text-lg font-bold text-white leading-snug mt-1">
                  OU Israel: Torah, Community &amp; Care Across Eretz Yisroel
                </p>
                <p className="text-xs text-slate-200/90 mt-0.5">
                  3.5M Torah Tidbits distributed • 6,000+ teens reached • 11,000+ kashrut questions answered
                </p>
              </div>
            </div>
            <div className="shrink-0 flex items-center gap-2 self-end md:self-center">
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 text-[#0B1930] text-xs font-bold group-hover:bg-amber-300 transition shadow-sm">
                Read 2026 Impact Report →
              </span>
            </div>
          </div>
        </a>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#102342] text-white px-4 py-3 rounded-xl shadow-2xl border border-amber-400/50 text-sm flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1">
        {activeTab === 'frontpage' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* News Column */}
            <div className="lg:col-span-8 space-y-6">
              {/* Filter & Search */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                        activeCategory === cat
                          ? 'bg-[#102342] text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cat === 'All' ? 'All Stories' : cat}
                    </button>
                  ))}
                </div>
                <div className="relative sm:w-56">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search stories..."
                    className="w-full pl-3 pr-8 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2" />
                </div>
              </div>

              {/* Hero Lead Story */}
              {leadStory && (
                <article
                  onClick={() => setSelectedStory(leadStory)}
                  className="group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer"
                >
                  <div className="relative overflow-hidden h-64 sm:h-80">
                    <img
                      src={leadStory.image}
                      alt={leadStory.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B1930]/90 via-[#0B1930]/30 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 text-white">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500 text-[#0B1930]">
                          {leadStory.category}
                        </span>
                        <span className="text-xs text-slate-200 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {leadStory.readTime}
                        </span>
                        <span className="text-xs text-slate-300 ml-auto">{leadStory.date}</span>
                      </div>
                      <h2 className="font-serif text-xl sm:text-2xl font-black leading-snug drop-shadow">
                        {leadStory.title}
                      </h2>
                    </div>
                  </div>
                  <div className="p-5 sm:p-6">
                    <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">{leadStory.summary}</p>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#102342] group-hover:text-amber-700 transition">
                        Read Full Story <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              )}

              {/* Story Grid */}
              {gridStories.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {gridStories.map(st => (
                    <article
                      key={st.id}
                      onClick={() => setSelectedStory(st)}
                      className="group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col"
                    >
                      <div className="relative overflow-hidden h-44">
                        <img
                          src={st.image || getFallbackImage(st.category)}
                          onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = getFallbackImage(st.category); }}
                          alt={st.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#0B1930]/85 text-amber-300 backdrop-blur-sm">
                          {st.category}
                        </span>
                        <div className="absolute top-3 right-3 flex items-center gap-1">
                          {st.media?.videos?.length > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white shadow">
                              <Play className="w-2.5 h-2.5 fill-current" /> Video
                            </span>
                          )}
                          {st.media?.images?.length > 1 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/70 text-white backdrop-blur-sm">
                              <ImageIcon className="w-2.5 h-2.5" /> +{st.media.images.length - 1}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                          <span>{st.date}</span>
                          <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" /> {st.readTime}</span>
                        </div>
                        <h3 className="font-serif text-base font-bold text-[#102342] leading-snug group-hover:text-amber-700 transition">
                          {st.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed flex-1">{st.summary}</p>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-end text-[11px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#102342] group-hover:text-amber-700">
                            Read Full Story <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}


              {hasMoreStories && (
                <div className="flex flex-col items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleLoadMoreStories}
                    disabled={loadingMore}
                    className="px-6 py-2.5 rounded-xl bg-[#102342] text-white text-xs sm:text-sm font-bold hover:bg-[#1a3763] disabled:opacity-60 transition shadow-sm"
                  >
                    {loadingMore ? 'Loading archive...' : 'Load Older Stories'}
                  </button>
                  {archiveTotal > 0 && (
                    <span className="text-[11px] text-slate-500">
                      Showing {stories.length} of {archiveTotal} archived stories (past 365 days)
                    </span>
                  )}
                </div>
              )}

              {filteredStories.length === 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                  <p className="text-slate-600 font-semibold">No stories matched your search.</p>
                  <button
                    type="button"
                    onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
                    className="mt-3 px-4 py-1.5 text-xs font-semibold bg-[#102342] text-white rounded-lg"
                  >
                    Show All Stories
                  </button>
                </div>
              )}
            </div>

            {/* Right Sidebar Ad Column */}
            <aside className="lg:col-span-4 space-y-5">
              {/* Side Ad 1: Alternating Skyline Hotel & Skyline Restaurant (300×250) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    Sponsored
                  </span>
                  <a
                    href={(tickerIdx % 2) === 0 ? 'https://skylinehoteljerusalem.com/' : 'https://skylinejerusalem.com/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-amber-700 hover:underline"
                  >
                    {(tickerIdx % 2) === 0 ? 'skylinehoteljerusalem.com ↗' : 'skylinejerusalem.com ↗'}
                  </a>
                </div>
                <a
                  href={(tickerIdx % 2) === 0 ? 'https://skylinehoteljerusalem.com/' : 'https://skylinejerusalem.com/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative w-full aspect-[6/5] rounded-xl overflow-hidden border border-slate-200 block bg-[#0B1930]"
                >
                  {[
                    {
                      url: 'https://skylinehoteljerusalem.com/',
                      img: '/images/skyline_hotel.jpg',
                      badge: 'Kiryat Moshe • Jerusalem',
                      title: 'Skyline Hotel Jerusalem',
                      subtitle: 'Modern comfort. Jerusalem soul. Suites, Shabbos & Simchos.',
                      cta: 'Book Your Stay →'
                    },
                    {
                      url: 'https://skylinejerusalem.com/',
                      img: '/images/skyline_restaurant.jpg',
                      badge: '12th Floor Rooftop • Glatt Mehadrin',
                      title: 'Skyline Restaurant Jerusalem',
                      subtitle: 'Chef Yisroel Miretzky • OU-Mehadrin & Rabbi Efrati',
                      cta: 'Reserve a Table →'
                    }
                  ].map((ad, idx) => (
                    <div
                      key={ad.url}
                      className={`absolute inset-0 transition-opacity duration-700 ${
                        (tickerIdx % 2) === idx ? 'opacity-100' : 'opacity-0 pointer-events-none'
                      }`}
                    >
                      <img
                        src={ad.img}
                        alt={ad.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#071122]/95 via-[#071122]/45 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-3.5 text-left">
                        <span className="inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-400 text-[#0B1930]">
                          {ad.badge}
                        </span>
                        <h4 className="font-serif font-bold text-base text-white leading-tight mt-1.5">
                          {ad.title}
                        </h4>
                        <p className="text-[11px] text-slate-200 leading-snug mt-0.5 line-clamp-2">
                          {ad.subtitle}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white/15 backdrop-blur-sm text-[11px] font-semibold text-amber-300 border border-white/20">
                            {ad.cta}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10 bg-black/35 backdrop-blur-sm px-2 py-1 rounded-full">
                    {[0, 1].map(i => (
                      <span
                        key={i}
                        className={`w-1.5 h-1.5 rounded-full transition ${
                          (tickerIdx % 2) === i ? 'bg-amber-400 scale-125' : 'bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </a>
              </div>

              {/* Side Ad 2 */}
              {/* Side Ad #2: Yeshiva Darchei Torah Official Campaign (300x600) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">Sponsored</span>
                  <a href="https://dinner.darchei.org/" target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold text-amber-700 hover:underline">
                    dinner.darchei.org ↗
                  </a>
                </div>
                <a
                  href="https://dinner.darchei.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative w-full aspect-[9/16] rounded-xl overflow-hidden border border-slate-200 block bg-[#3b3532]"
                >
                  {[
                    "/images/darchei_1.jpg",
                    "/images/darchei_2.jpg",
                    "/images/darchei_3.jpg"
                  ].map((src, idx) => (
                    <img
                      key={src}
                      src={src}
                      alt="Yeshiva Darchei Torah Annual Dinner Campaign"
                      className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-700 ${
                        (tickerIdx % 3) === idx ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  ))}
                  <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5 z-10">
                    {[0, 1, 2].map(i => (
                      <span
                        key={i}
                        className={`w-2 h-2 rounded-full transition ${
                          (tickerIdx % 3) === i ? 'bg-amber-400 scale-110' : 'bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </a>
              </div>

              {/* Community Classifieds */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#102342]">Community Classifieds</h3>
                  <button
                    type="button"
                    onClick={() => setAdModalSlot('classified')}
                    className="text-[11px] font-semibold text-amber-700 hover:underline"
                  >
                    + Add Listing
                  </button>
                </div>
                <div className="space-y-2.5 text-xs">
                  {classifieds.map((c, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl border ${
                        c.custom ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-dashed border-slate-300'
                      }`}
                    >
                      <p className="font-bold text-[#102342]">{c.title}</p>
                      <p className="text-slate-600 mt-0.5">{c.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: SUGGEST AN ARTICLE */}
        {activeTab === 'suggest' && (
          <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <Newspaper className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#102342]">Suggest an Article</h2>
                <p className="text-sm text-slate-600">Have a news tip, community event, or story idea? Send it to our team.</p>
              </div>
            </div>
            <form onSubmit={handleSuggestionSubmit} className="space-y-4 mt-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name (Optional)</label>
                  <input
                    type="text"
                    value={sugAuthor}
                    onChange={e => setSugAuthor(e.target.value)}
                    placeholder="e.g., Moshe Cohen"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={sugCat}
                    onChange={e => setSugCat(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option>Eretz Yisroel</option>
                    <option>World &amp; US</option>
                    <option>Torah &amp; Chesed</option>
                    <option>Business &amp; Tech</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Source or Link (Optional)</label>
                <input
                  type="text"
                  value={sugSource}
                  onChange={e => setSugSource(e.target.value)}
                  placeholder="e.g., Bhol, Matzav, or a website link"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Article Headline *</label>
                <input
                  type="text"
                  required
                  value={sugHeadline}
                  onChange={e => setSugHeadline(e.target.value)}
                  placeholder="Enter a clear headline for the story..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Story Details *</label>
                <textarea
                  rows={4}
                  required
                  value={sugDetails}
                  onChange={e => setSugDetails(e.target.value)}
                  placeholder="Share what happened, where, and any important details..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#102342] text-white font-semibold text-sm hover:bg-[#1a3763] transition inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" /> Submit Article Suggestion
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: ADVERTISE / PURCHASE AN AD */}
        {activeTab === 'advertise' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-serif text-2xl font-bold text-[#102342]">Purchase Ad Space on The Klal Wire</h2>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Reach frum readers daily with clean, high-visibility placements. Pick a spot below to preview or select it, then leave your contact info so our team can reach out to set up your ad.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Header Slot', title: 'Top Leaderboard (728×90)', desc: 'Sits right above the Front Page news feed on desktop and mobile.', modal: 'top' },
                  { label: 'Side Slot #1', title: 'Side Box (300×250)', desc: 'Top of the right-hand sidebar, right next to the lead story.', modal: 'side1' },
                  { label: 'Side Slot #2', title: 'Tall Side Skyscraper (300×600)', desc: 'Large vertical sidebar space ideal for campaigns and major events.', modal: 'side2' },
                  { label: 'Side Slot #3', title: 'Community Classifieds', desc: 'Compact text listing in the sidebar for shiurim, gemachs, or local services.', modal: 'classified' }
                ].map(slot => (
                  <div key={slot.title} className="border border-slate-200 rounded-2xl p-4 bg-slate-50 flex flex-col">
                    <span className="text-[11px] font-bold uppercase text-amber-700">{slot.label}</span>
                    <h3 className="font-bold text-base text-[#102342] mt-1">{slot.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 flex-1">{slot.desc}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => selectSpaceForInquiry(slot.title)}
                        className="px-3 py-1.5 text-xs font-semibold bg-amber-500 text-[#0B1930] rounded-lg hover:bg-amber-400"
                      >
                        Select Space
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdModalSlot(slot.modal)}
                        className="px-3 py-1.5 text-xs font-semibold bg-[#102342] text-white rounded-lg hover:bg-[#1a3763]"
                      >
                        Preview
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div id="adInquiryCard" className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <h3 className="font-serif text-xl font-bold text-[#102342]">Request Ad Space &amp; Schedule a Conversation</h3>
              <p className="text-sm text-slate-600 mt-1 mb-5">
                Share your contact details below and let us know which ad spot you want. We will reach out to discuss pricing, dates, and artwork.
              </p>

              {!inqSubmitted ? (
                <form onSubmit={handleInquirySubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name *</label>
                      <input
                        type="text"
                        required
                        value={inqName}
                        onChange={e => setInqName(e.target.value)}
                        placeholder="e.g., David Goldstein"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" /> Business or Organization *
                      </label>
                      <input
                        type="text"
                        required
                        value={inqBusiness}
                        onChange={e => setInqBusiness(e.target.value)}
                        placeholder="e.g., Yerushalayim Seforim Center"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-slate-400" /> Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={inqEmail}
                        onChange={e => setInqEmail(e.target.value)}
                        placeholder="you@business.com"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> Phone / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        value={inqPhone}
                        onChange={e => setInqPhone(e.target.value)}
                        placeholder="(555) 123-4567"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Ad Space</label>
                      <select
                        value={inqSpace}
                        onChange={e => setInqSpace(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        <option>Top Leaderboard (728×90)</option>
                        <option>Side Box (300×250)</option>
                        <option>Tall Side Skyscraper (300×600)</option>
                        <option>Community Classifieds</option>
                        <option>Not Sure — Help Me Choose</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Desired Run Time</label>
                      <select
                        value={inqDuration}
                        onChange={e => setInqDuration(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        <option>1 Week</option>
                        <option>1 Month</option>
                        <option>3 Months</option>
                        <option>Ongoing / Custom</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">What would you like to advertise? (Optional)</label>
                    <textarea
                      rows={3}
                      value={inqNotes}
                      onChange={e => setInqNotes(e.target.value)}
                      placeholder="Tell us briefly about your business, event, or best time to call..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-[#102342] text-white font-semibold text-sm hover:bg-[#1a3763] transition"
                  >
                    Send Ad Inquiry
                  </button>
                </form>
              ) : (
                <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="font-serif text-lg font-bold text-emerald-900">Thank You! We Received Your Ad Request</p>
                  <p className="text-sm text-emerald-800">{inqSubmitted}</p>
                  <button
                    type="button"
                    onClick={() => setInqSubmitted('')}
                    className="mt-2 px-4 py-1.5 text-xs font-semibold bg-[#102342] text-white rounded-lg hover:bg-[#1a3763]"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#0B1930] text-slate-300 text-xs py-5 px-4 mt-8 border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© 2026 The Klal Wire</p>
          <p className="text-slate-400">All the News, B'Kitzur &amp; Clear</p>
        </div>
      </footer>

      {/* Article Reader Modal */}
      {selectedStory && (
        <div
          onClick={() => setSelectedStory(null)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
          >
            <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-slate-200 px-5 py-3.5 flex items-center justify-between z-10">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">{selectedStory.category}</span>
              <button
                type="button"
                onClick={() => setSelectedStory(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 sm:p-6 space-y-4">
              {selectedStory.image && (
                <div className="rounded-xl overflow-hidden border border-slate-200">
                  <img src={selectedStory.image || getFallbackImage(selectedStory.category)} onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = getFallbackImage(selectedStory.category); }} alt={selectedStory.title} className="w-full h-60 object-cover" />
                </div>
              )}
              {selectedStory.media?.videos?.length > 0 && (
                <div className="space-y-3">
                  {selectedStory.media.videos.map((vid, vIdx) => (
                    <div key={vIdx} className="rounded-xl overflow-hidden border border-slate-200 bg-black">
                      {vid.type === 'mp4' ? (
                        <video src={vid.url} controls playsInline className="w-full max-h-80" />
                      ) : (
                        <div className="aspect-video w-full">
                          <iframe
                            src={vid.url}
                            title={`${selectedStory.title} video ${vIdx + 1}`}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#102342] leading-snug">{selectedStory.title}</h2>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span>{selectedStory.date}</span>
                <span>•</span>
                <span>{selectedStory.readTime}</span>
              </div>
              <div className="space-y-3 text-sm sm:text-[15px] leading-relaxed text-slate-800">
                {selectedStory.paragraphs.map((p, idx) => <p key={idx}>{p}</p>)}
              </div>
              {selectedStory.media?.images?.length > 1 && (
                <div className="pt-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-amber-600" /> Photo Gallery
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {selectedStory.media.images.slice(1).map((imgUrl, iIdx) => (
                      <a key={iIdx} href={imgUrl} target="_blank" rel="noopener noreferrer" className="block rounded-lg overflow-hidden border border-slate-200 h-28 bg-slate-100">
                        <img src={imgUrl} alt={`${selectedStory.title} ${iIdx + 2}`} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Ad Preview Modal */}
      {adModalSlot && (
        <div
          onClick={() => setAdModalSlot(null)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="font-bold text-base text-[#102342]">Preview Sponsor Ad</h3>
              <button
                type="button"
                onClick={() => setAdModalSlot(null)}
                className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdPreviewSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Business / Organization Name</label>
                <input
                  type="text"
                  required
                  value={adFormTitle}
                  onChange={e => setAdFormTitle(e.target.value)}
                  placeholder="e.g., Eretz Kosher Catering"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Short Ad Message</label>
                <input
                  type="text"
                  required
                  value={adFormDesc}
                  onChange={e => setAdFormDesc(e.target.value)}
                  placeholder="e.g., Shabbos takeout & simcha platters in Yerushalayim!"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleResetAdSlot}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
                >
                  Reset to Open
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-amber-500 text-[#0B1930] rounded-xl hover:bg-amber-400"
                >
                  Apply to Ad Space
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
