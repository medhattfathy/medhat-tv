/* =====================================================================
   Medhat TV v2.0.0 — Data Store, Arabic-First Engine, VOD, Health Check,
   Real Match Countdowns/Alerts/Stats & Cloudflare Admin Sync
   ===================================================================== */

const DEFAULT_HTTPS_PROXY_URL = 'https://medhat-tv-proxy.medhat-faa2.workers.dev/?url=';
const ADMIN_API_BASE = 'https://medhat-tv-proxy.medhat-faa2.workers.dev';
const DEFAULT_UPDATE_URL = 'https://medhattfathy.github.io/medhat-tv/version.json';

const APP_VERSION = '2.6.2';
const APP_VERSION_CODE = 262;

const STORAGE_KEYS = {
  favorites: 'medhat_tv_favorites_v1',
  recent: 'medhat_tv_recent_v1',
  customChannels: 'medhat_tv_custom_channels_v1',
  playlists: 'medhat_tv_playlists_v1',
  customMatches: 'medhat_tv_custom_matches_v2',
  matchChannelPins: 'medhat_tv_match_pins_v1',
  reminders: 'medhat_tv_reminders_v1',
  healthCache: 'medhat_tv_health_cache_v1',
  remoteConfig: 'medhat_tv_remote_config_v1',
  cachedStreams: 'medhat_tv_cached_streams_v4',
  cachedMatches: 'medhat_tv_cached_matches_v2',
  settings: 'medhat_tv_settings_v2'
};

const BASE_CATEGORIES = [
  { id: 'bein', name: 'beIN SPORTS', sub: 'مترتبة — العربي الأول', icon: '🟣', color: '#7c3aed', sourceUrl: 'https://iptv-org.github.io/iptv/categories/sports.m3u' },
  { id: 'arabic_vod', name: 'أفلام ومسلسلات عربي', sub: 'مسلسلات كاملة وكلاسيكيات', icon: '🎞️', color: '#eab308', sourceUrl: null },
  { id: 'sports', name: 'الرياضة', sub: 'العربي الأول وبعده العالمي', icon: '⚽', color: '#e50914', sourceUrl: 'https://iptv-org.github.io/iptv/categories/sports.m3u' },
  { id: 'arabic', name: 'القنوات العربية', sub: 'مصر والخليج والمغرب والشام', icon: '🌍', color: '#10b981', sourceUrl: 'https://iptv-org.github.io/iptv/languages/ara.m3u' },
  { id: 'egypt', name: 'قنوات مصر', sub: 'قنوات مصر ع الهواء', icon: '🇪🇬', color: '#f59e0b', sourceUrl: 'https://iptv-org.github.io/iptv/countries/eg.m3u' },
  { id: 'movies', name: 'أفلام ومسلسلات', sub: 'العربي الأول', icon: '🎬', color: '#a855f7', sourceUrl: 'https://iptv-org.github.io/iptv/categories/movies.m3u' },
  { id: 'kids', name: 'الأطفال', sub: 'كرتون عربي الأول', icon: '🧸', color: '#06b6d4', sourceUrl: 'https://iptv-org.github.io/iptv/categories/kids.m3u' },
  { id: 'entertainment', name: 'ترفيه ومنوعات', sub: 'العربي الأول', icon: '🎭', color: '#ec4899', sourceUrl: 'https://iptv-org.github.io/iptv/categories/entertainment.m3u' },
  { id: 'news', name: 'الأخبار', sub: 'عربي وعالمي', icon: '📰', color: '#3b82f6', sourceUrl: 'https://iptv-org.github.io/iptv/categories/news.m3u' },
  { id: 'documentary', name: 'وثائقيات', sub: 'علوم وطبيعة', icon: '🌐', color: '#22c55e', sourceUrl: 'https://iptv-org.github.io/iptv/categories/documentary.m3u' },
  { id: 'custom', name: 'قنواتك الخاصة', sub: 'قوايم M3U وإضافاتك', icon: '⭐', color: '#f97316', sourceUrl: null }
];

// Extra Arab countries playlists to enrich Arabic channels across Movies, Kids, Sports, News & Entertainment
const ARABIC_COUNTRY_FEEDS = [
  { code: 'sa', url: 'https://iptv-org.github.io/iptv/countries/sa.m3u' },
  { code: 'ae', url: 'https://iptv-org.github.io/iptv/countries/ae.m3u' },
  { code: 'qa', url: 'https://iptv-org.github.io/iptv/countries/qa.m3u' },
  { code: 'ma', url: 'https://iptv-org.github.io/iptv/countries/ma.m3u' },
  { code: 'jo', url: 'https://iptv-org.github.io/iptv/countries/jo.m3u' },
  { code: 'lb', url: 'https://iptv-org.github.io/iptv/countries/lb.m3u' },
  { code: 'kw', url: 'https://iptv-org.github.io/iptv/countries/kw.m3u' },
  { code: 'tn', url: 'https://iptv-org.github.io/iptv/countries/tn.m3u' },
  { code: 'dz', url: 'https://iptv-org.github.io/iptv/countries/dz.m3u' },
  { code: 'iq', url: 'https://iptv-org.github.io/iptv/countries/iq.m3u' },
  { code: 'bh', url: 'https://iptv-org.github.io/iptv/countries/bh.m3u' },
  { code: 'om', url: 'https://iptv-org.github.io/iptv/countries/om.m3u' },
  { code: 'sy', url: 'https://iptv-org.github.io/iptv/countries/sy.m3u' },
  { code: 'sd', url: 'https://iptv-org.github.io/iptv/countries/sd.m3u' },
  { code: 'ly', url: 'https://iptv-org.github.io/iptv/countries/ly.m3u' },
  { code: 'ye', url: 'https://iptv-org.github.io/iptv/countries/ye.m3u' },
  { code: 'ps', url: 'https://iptv-org.github.io/iptv/countries/ps.m3u' },
  // Backup Free-TV/IPTV feeds (independent non-omxx official FTA sources!)
  { code: 'ftv_eg', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_egypt.m3u8', country: 'EG' },
  { code: 'ftv_ae', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_united_arab_emirates.m3u8', country: 'AE' },
  { code: 'ftv_sa', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_saudi_arabia.m3u8', country: 'SA' },
  { code: 'ftv_qa', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_qatar.m3u8', country: 'QA' },
  { code: 'ftv_lb', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_lebanon.m3u8', country: 'LB' },
  { code: 'ftv_iq', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_iraq.m3u8', country: 'IQ' },
  { code: 'ftv_news', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_zz_news_ar.m3u8', country: 'AR' },
  // Backup Romaxa55/world_ip_tv daily-verified Arab playlists (auto-skips dead omxx.net!)
  { code: 'w_eg', url: 'https://raw.githubusercontent.com/Romaxa55/world_ip_tv/master/output/eg.m3u', country: 'EG', skipDeadOmxx: true },
  { code: 'w_sa', url: 'https://raw.githubusercontent.com/Romaxa55/world_ip_tv/master/output/sa.m3u', country: 'SA', skipDeadOmxx: true },
  { code: 'w_ae', url: 'https://raw.githubusercontent.com/Romaxa55/world_ip_tv/master/output/ae.m3u', country: 'AE', skipDeadOmxx: true },
  { code: 'w_qa', url: 'https://raw.githubusercontent.com/Romaxa55/world_ip_tv/master/output/qa.m3u', country: 'QA', skipDeadOmxx: true },
  { code: 'w_iq', url: 'https://raw.githubusercontent.com/Romaxa55/world_ip_tv/master/output/iq.m3u', country: 'IQ', skipDeadOmxx: true },
  { code: 'w_om', url: 'https://raw.githubusercontent.com/Romaxa55/world_ip_tv/master/output/om.m3u', country: 'OM', skipDeadOmxx: true },
  { code: 'w_lb', url: 'https://raw.githubusercontent.com/Romaxa55/world_ip_tv/master/output/lb.m3u', country: 'LB', skipDeadOmxx: true },
  { code: 'w_jo', url: 'https://raw.githubusercontent.com/Romaxa55/world_ip_tv/master/output/jo.m3u', country: 'JO', skipDeadOmxx: true },
  { code: 'w_ma', url: 'https://raw.githubusercontent.com/Romaxa55/world_ip_tv/master/output/ma.m3u', country: 'MA', skipDeadOmxx: true },
  // Bundled verified live Arab FTA backup playlist (from Arab Countries.m3u8, zero omxx)
  { code: 'gouaich_ar', url: './arab-backup.m3u?v=32', country: 'AR', skipDeadOmxx: true }
];

const PLAYLIST_PRESETS = [
  { id: 'preset_ftv_eg', name: '🇪🇬 مصر — مصدر احتياطي (Free-TV)', category: 'egypt', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_egypt.m3u8' },
  { id: 'preset_ftv_ae', name: '🇦🇪 الإمارات و MBC — احتياطي (Free-TV)', category: 'arabic', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_united_arab_emirates.m3u8' },
  { id: 'preset_ftv_sa', name: '🇸🇦 السعودية — احتياطي (Free-TV)', category: 'arabic', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_saudi_arabia.m3u8' },
  { id: 'preset_ftv_news', name: '📰 أخبار عربية — احتياطي (Free-TV)', category: 'news', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_zz_news_ar.m3u8' },
  { id: 'preset_sports', name: 'الرياضة و beIN (iptv-org)', category: 'sports', url: 'https://iptv-org.github.io/iptv/categories/sports.m3u' },
  { id: 'preset_ara', name: 'كل القنوات العربية (iptv-org)', category: 'arabic', url: 'https://iptv-org.github.io/iptv/languages/ara.m3u' },
  { id: 'preset_eg', name: 'قنوات مصر (iptv-org)', category: 'egypt', url: 'https://iptv-org.github.io/iptv/countries/eg.m3u' },
  { id: 'preset_sa', name: 'قنوات السعودية (iptv-org)', category: 'arabic', url: 'https://iptv-org.github.io/iptv/countries/sa.m3u' },
  { id: 'preset_ae', name: 'قنوات الإمارات (iptv-org)', category: 'arabic', url: 'https://iptv-org.github.io/iptv/countries/ae.m3u' },
  { id: 'preset_movies', name: 'الأفلام (iptv-org)', category: 'movies', url: 'https://iptv-org.github.io/iptv/categories/movies.m3u' },
  { id: 'preset_kids', name: 'الأطفال (iptv-org)', category: 'kids', url: 'https://iptv-org.github.io/iptv/categories/kids.m3u' },
  { id: 'preset_news', name: 'الأخبار (iptv-org)', category: 'news', url: 'https://iptv-org.github.io/iptv/categories/news.m3u' }
];

// Verified legal public archival Arabic movies & classics hosted on Archive.org (direct HTTPS MP4!)
const DEFAULT_ARABIC_VOD = [
  {"id": "yt_pl_PLk7aOjrbx", "title": "مسلسل الكبير أوي — الجزء 3", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/aS5k4RfFMvA/hqdefault.jpg?sqp=-oaymwEXCOADEI4CSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLAlGrAACSGGakgYknQ8oBaA0bpJNA", "url": "https://www.youtube.com/playlist?list=PLk7aOjrbxuooE-c4XAA-pCDT23aenSLRz", "desc": "جميع حلقات مسلسل الكبير أوي — الجزء 3 (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLVOFutd9Z", "title": "مسلسل الكبير أوي — الجزء 4", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/Drmfv62MWpg/hqdefault.jpg?sqp=-oaymwEXCOADEI4CSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDnRZkaLQtmsSVxvxkHhXZQ-h9oMQ", "url": "https://www.youtube.com/playlist?list=PLVOFutd9ZHVciW77LhF53qBsyZzaC9785", "desc": "جميع حلقات مسلسل الكبير أوي — الجزء 4 (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLTvq6nq4D", "title": "مسلسل الخواجة عبد القادر", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/4iyu6I_JpW0/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLBBG6ZrYcN-D5TI049PFBI188iKsg", "url": "https://www.youtube.com/playlist?list=PLTvq6nq4DeQEL69lhJe4lRgt883PKuTwu", "desc": "جميع حلقات مسلسل الخواجة عبد القادر (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLdLJSN32o", "title": "مسلسل الجماعة", "kind": "series", "type": "مسلسل كامل • 74 حلقة", "year": "74 حلقة", "poster": "https://i.ytimg.com/vi/i3ppNl0HRNk/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDRVDTaN777co0Z02lBMhyepVzYhg", "url": "https://www.youtube.com/playlist?list=PLdLJSN32o2ZETU4Xk5-Pyyl_l0PcvjJA7", "desc": "جميع حلقات مسلسل الجماعة (74 حلقة) من YouTube."},
  {"id": "yt_pl_PLD1YFpk8A", "title": "مسلسل جراند أوتيل", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/WnFgKLDiqQo/hqdefault.jpg?sqp=-oaymwEXCOADEI4CSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDM6gu71AmrdJVQH75_jIoK4fOEig", "url": "https://www.youtube.com/playlist?list=PLD1YFpk8ALCynjHTQEj3U7t2mnBYAUtVC", "desc": "جميع حلقات مسلسل جراند أوتيل (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLe_aw5YJY", "title": "مسلسل تحت السيطرة", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/14OTuNHtrjA/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLCDla6ziV2sDVp10bxd29wlCqQ6Pg", "url": "https://www.youtube.com/playlist?list=PLe_aw5YJYOAY-91FwV6yA4lm94PHAzYSb", "desc": "جميع حلقات مسلسل تحت السيطرة (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLt8CyQKo2", "title": "مسلسل بدون ذكر أسماء", "kind": "series", "type": "مسلسل كامل • 28 حلقة", "year": "28 حلقة", "poster": "https://i.ytimg.com/vi/H0COQFc6uQ0/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDHFmZrDAgwcgitGK_YkgUVgNkBbA", "url": "https://www.youtube.com/playlist?list=PLt8CyQKo2AbuhMkMZZzEisfs-ilbGs3AY", "desc": "جميع حلقات مسلسل بدون ذكر أسماء (28 حلقة) من YouTube."},
  {"id": "yt_pl_PLv9ORzpkD", "title": "مسلسل ونوس", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/fi_qsOF3rYg/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDJdcMOjy-l_EHMc3FH_aCgT4YXlg", "url": "https://www.youtube.com/playlist?list=PLv9ORzpkDtFNuD1a0hj-17NKJ1AgEHgS3", "desc": "جميع حلقات مسلسل ونوس (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLWxXeIVlFzP6WaeY20kE2AIV1M9ysKq6H", "title": "مسلسل المال والبنون — الجزء 1", "kind": "series", "type": "مسلسل كامل • 21 حلقة", "year": "21 حلقة", "poster": "https://i.ytimg.com/vi/P0j1gYsGVwg/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDyqvxkWYgD4BKYameaGddhbPe6zQ", "url": "https://www.youtube.com/playlist?list=PLWxXeIVlFzP6WaeY20kE2AIV1M9ysKq6H", "desc": "جميع حلقات مسلسل المال والبنون — الجزء 1 (21 حلقة) من YouTube."},
  {"id": "yt_pl_PLWxXeIVlFzP6ufH74w7xFPloNMAQiwvTg", "title": "مسلسل الضوء الشارد", "kind": "series", "type": "مسلسل كامل • 31 حلقة", "year": "31 حلقة", "poster": "https://i.ytimg.com/vi/urCAZrFyqHs/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLBsbeIu2lW-d0Nv1r4Sk2o57OzYcA", "url": "https://www.youtube.com/playlist?list=PLWxXeIVlFzP6ufH74w7xFPloNMAQiwvTg", "desc": "جميع حلقات مسلسل الضوء الشارد (31 حلقة) من YouTube."},
  {"id": "yt_pl_PLWxXeIVlFzP7wne0syJChLD3ktq8Z1b0k", "title": "مسلسل أرابيسك", "kind": "series", "type": "مسلسل كامل • 42 حلقة", "year": "42 حلقة", "poster": "https://i.ytimg.com/vi/UmUzgC_iUtU/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLA4hAUhu4LIeD9OlQmlO0Wyah9TLA", "url": "https://www.youtube.com/playlist?list=PLWxXeIVlFzP7wne0syJChLD3ktq8Z1b0k", "desc": "جميع حلقات مسلسل أرابيسك (42 حلقة) من YouTube."},
  {"id": "yt_pl_PLHbd0Adnz", "title": "مسلسل الصياد", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/Ek4K4STZ3lY/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLCoW5SOmaRFhWvmJAts7sBynlHr6A", "url": "https://www.youtube.com/playlist?list=PLHbd0AdnzwrjAQRBJ8HosLww_R5NY5ct5", "desc": "جميع حلقات مسلسل الصياد (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLUL-sctdH", "title": "مسلسل 30 يوم", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/rhCFgNDt11Q/hq720.jpg?sqp=-oaymwEdCNAFEJQDSFryq4qpAw8IARUAAIhCGAHtAWZmZkI=&rs=AOn4CLCubN67OgOTiYs8CcA64jODrUjH7g", "url": "https://www.youtube.com/playlist?list=PLUL-sctdHyuh-rS44YKYDkDPXpTrIswzn", "desc": "جميع حلقات مسلسل 30 يوم (30 حلقة) من YouTube."},
  {"id": "yt_pl_PL3C44W4Wf", "title": "مسلسل الرجل العناب", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/tvfilm_banner/PL3C44W4WfEocyK595yKR7pOGEsSeyA6Kf/16_9_.jpg?sqp=CMHFwNkG-oaymwEICIAKENAFSFqi85f_AwYIhJaL1AY=&rs=AOn4CLDfUlq8qb_7nAU4OyBRETdrYGTaCg", "url": "https://www.youtube.com/playlist?list=PL3C44W4WfEocyK595yKR7pOGEsSeyA6Kf", "desc": "جميع حلقات مسلسل الرجل العناب (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLo8Li2YZL", "title": "مسلسل كفر دلهاب", "kind": "series", "type": "مسلسل كامل • 31 حلقة", "year": "31 حلقة", "poster": "https://i.ytimg.com/vi/Rw5nFUN2g64/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLA8aEGVhW771mnhi3hm6wfY5FZNXw", "url": "https://www.youtube.com/playlist?list=PLo8Li2YZLIOGlc3Fl7NBM6MXYVHxn2X6H", "desc": "جميع حلقات مسلسل كفر دلهاب (31 حلقة) من YouTube."},
  {"id": "yt_pl_PLLyHrSUfD", "title": "مسلسل اسم مؤقت", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/9ak3BXCdUZE/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLA5LQCOq6NPYrGAcIvXdLjNlbqjcA", "url": "https://www.youtube.com/playlist?list=PLLyHrSUfDvbEZX7sBy2B2foUicKI93ouM", "desc": "جميع حلقات مسلسل اسم مؤقت (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLhcfSUzsA", "title": "مسلسل رقم مجهول", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/jqgINd_oZSU/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLCcUO7Sra8TB00IUV7V6gLywfXZxg", "url": "https://www.youtube.com/playlist?list=PLhcfSUzsA1nsDzWSJCE0gDE8Io0u2mhSU", "desc": "جميع حلقات مسلسل رقم مجهول (30 حلقة) من YouTube."},
  {"id": "yt_pl_PL7ax4TChq", "title": "مسلسل المواطن X", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/urWhHWp4AuM/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDkYyEbf8oIyUNK8hCJ97P47a0yTA", "url": "https://www.youtube.com/playlist?list=PL7ax4TChqtOk80SnkxHEhg_vrVT-IPx7Q", "desc": "جميع حلقات مسلسل المواطن X (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLoooqPoxR", "title": "مسلسل نيللي وشريهان", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/dHtY6rPChJU/hqdefault.jpg?sqp=-oaymwEXCOADEI4CSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDxaybfXbHKrDNpWZ7zRyPlhqgzcw", "url": "https://www.youtube.com/playlist?list=PLoooqPoxRcqdlVHpij7hbL2QiGAX3ToxG", "desc": "جميع حلقات مسلسل نيللي وشريهان (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLWxXeIVlFzP7-v_wb0uRl4uJLAtUdKVwy", "title": "مسلسل لن أعيش في جلباب أبي", "kind": "series", "type": "مسلسل كامل • 36 حلقة", "year": "36 حلقة", "poster": "https://i.ytimg.com/vi/mWiw2G4eA3E/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDW2Ac7xM34S18L8xjjJ2L9hMOewQ", "url": "https://www.youtube.com/playlist?list=PLWxXeIVlFzP7-v_wb0uRl4uJLAtUdKVwy", "desc": "جميع حلقات مسلسل لن أعيش في جلباب أبي (36 حلقة) من YouTube."},
  {"id": "yt_pl_PLMM16cxm2", "title": "مسلسل عايزة أتجوز", "kind": "series", "type": "مسلسل كامل • 30 حلقة", "year": "30 حلقة", "poster": "https://i.ytimg.com/vi/HHXQqCtAL8Y/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLCc9wWsPB4xe3E2ripwevp7S5gLPg", "url": "https://www.youtube.com/playlist?list=PLMM16cxm2tg1daAQbroCc4_iHMlmvp7-g", "desc": "جميع حلقات مسلسل عايزة أتجوز (30 حلقة) من YouTube."},
  {"id": "yt_pl_PLWxXeIVlFzP5F-QScX7kKwa9iOafPXDvc", "title": "مسلسل حديث الصباح والمساء", "kind": "series", "type": "مسلسل كامل • 28 حلقة", "year": "28 حلقة", "poster": "https://i.ytimg.com/vi/YhkrV4LZew0/hq720.jpg?sqp=-oaymwEXCNAFEJQDSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDAt0DtB2-ZuTG2BN_a7fm7EE-7fA", "url": "https://www.youtube.com/playlist?list=PLWxXeIVlFzP5F-QScX7kKwa9iOafPXDvc", "desc": "جميع حلقات مسلسل حديث الصباح والمساء (28 حلقة) من YouTube."},
  {
    id: 'vod_risalah_1976',
    title: 'فيلم الرسالة (1976)',
    kind: 'movies',
    type: 'فيلم تاريخي',
    year: '1976',
    poster: 'https://archive.org/services/img/1976_20210316',
    url: 'https://archive.org/download/1976_20210316/%D8%A7%D9%84%D8%B1%D8%B3%D8%A7%D9%84%D8%A9%20%281976%29.ia.mp4',
    desc: 'النسخة العربية الكاملة لرائعة مصطفى العقاد.'
  },
  {
    id: 'vod_omar_mukhtar',
    title: 'فيلم عمر المختار (HD 720p)',
    kind: 'movies',
    type: 'فيلم تاريخي',
    year: '1981',
    poster: 'https://archive.org/services/img/HD720p_201507',
    url: 'https://archive.org/download/HD720p_201507/%D9%81%D9%8A%D9%84%D9%85%20%D8%B9%D9%85%D8%B1%20%D8%A7%D9%84%D9%85%D8%AE%D8%AA%D8%A7%D8%B1%20%D9%83%D8%A7%D9%85%D9%84%D8%A7%D9%8B%20HD%20-%20%D8%A7%D9%84%D9%86%D8%B3%D8%AE%D8%A9%20%D8%A7%D9%84%D8%A7%D8%B3%D9%84%D8%A7%D9%85%D9%8A%D8%A9_%28720p%29.mp4',
    desc: 'قصة أسد الصحراء عمر المختار بجودة 720p.'
  },
  {
    id: 'vod_mummy_1969',
    title: 'فيلم المومياء — يوم أن تُحصى السنين',
    kind: 'movies',
    type: 'كلاسيكي مصري',
    year: '1969',
    poster: 'https://archive.org/services/img/The_Night_of_Counting_the_Years',
    url: 'https://archive.org/download/The_Night_of_Counting_the_Years/the-night-of-counting-the-years-1.mp4',
    desc: 'تحفة المخرج المصري شادي عبد السلام.'
  },
  {
    id: 'vod_kingdom_solomon',
    title: 'فيلم مملكة سليمان',
    kind: 'movies',
    type: 'فيلم تاريخي',
    year: '2010',
    poster: 'https://archive.org/services/img/TheKingdomOfSolomon',
    url: 'https://archive.org/download/TheKingdomOfSolomon/The%20Kingdom%20of%20Solomon%20%282010%29.mp4',
    desc: 'دراما تاريخية ملحمية كاملة.'
  },
  {
    id: 'vod_color_paradise',
    title: 'فيلم لون الفردوس',
    kind: 'movies',
    type: 'دراما إنسانية',
    year: '1999',
    poster: 'https://archive.org/services/img/TheColorOfParadise',
    url: 'https://archive.org/download/TheColorOfParadise/The.Color.Of.Paradise%20%28Rang-e%20Khoda-1999%29%20Dvdrip.mp4',
    desc: 'فيلم درامي إنساني كلاسيكي.'
  },
  {
    id: 'vod_play_hukm',
    title: 'مسرحية الحكم لكم',
    kind: 'plays',
    type: 'مسرحية كوميدية',
    year: 'كامل',
    poster: 'https://archive.org/services/img/4Aflam4u',
    url: 'https://archive.org/download/4Aflam4u/%D9%85%D8%B3%D8%B1%D8%AD%D9%8A%D8%A9%20%D8%A7%D9%84%D8%AD%D9%83%D9%85%20%D9%84%D9%83%D9%85%20%D8%AC%D9%88%D8%AF%D8%A9%20%D9%88%D8%A7%D8%B6%D8%AD%D8%A9%20%D8%B9%D8%A7%D9%84%D9%8A%D9%87%20%203%20%D8%B3%D8%A7%D8%B9%D8%A7%D8%AA%20%D9%83%D8%A7%D9%85%D9%84%D8%A9%20%D9%85%D9%86%20%D8%A7%D9%84%D8%B6%D8%AD%D9%83%20%D8%A7%D9%84%D9%85%D8%AA%D9%88%D8%A7%D8%B5%D9%84%20%20%D8%A7%D8%B4%D8%AA%D8%B1%D9%83%20%D8%A8%D9%82%D9%86%D8%A7%D8%AA%D9%8A%20%D8%A8%D8%A7%D9%84%D9%8A%D9%88%D8%AA%D9%8A%D9%88%D8%A8%20Aflam%204u.mp4',
    desc: 'مسرحية كوميدية كاملة 3 ساعات.'
  },
  {
    id: 'vod_play_mabrouk',
    title: 'مسرحية مبروك ما ياكم',
    kind: 'plays',
    type: 'مسرحية كوميدية',
    year: 'كامل',
    poster: 'https://archive.org/services/img/3Aflam4u',
    url: 'https://archive.org/download/3Aflam4u/%D9%85%D8%B3%D8%B1%D8%AD%D9%8A%D8%A9%20%D9%85%D8%A8%D8%B1%D9%88%D9%83%20%D9%85%D8%A7%20%D9%8A%D8%A7%D9%83%D9%85%20%D8%AC%D9%88%D8%AF%D8%A9%20%D9%88%D8%A7%D8%B6%D8%AD%D8%A9%20%D8%B9%D8%A7%D9%84%D9%8A%D9%87%20%203%20%D8%B3%D8%A7%D8%B9%D8%A7%D8%AA%20%D9%83%D8%A7%D9%85%D9%84%D8%A9%20%D9%85%D9%86%20%D8%A7%D9%84%D8%B6%D8%AD%D9%83%20%D8%A7%D9%84%D9%85%D8%AA%D9%88%D8%A7%D8%B5%D9%84%20%20%D8%A7%D8%B4%D8%AA%D8%B1%D9%83%20%D8%A8%D9%82%D9%86%D8%A7%D8%AA%D9%8A%20%D8%A8%D8%A7%D9%84%D9%8A%D9%88%D8%AA%D9%8A%D9%88%D8%A8%20Aflam%204u.mp4',
    desc: 'مسرحية كوميدية كاملة.'
  },
  {
    id: 'vod_play_great7',
    title: 'مسرحية العظماء السبعة',
    kind: 'plays',
    type: 'مسرحية كوميدية',
    year: 'كامل',
    poster: 'https://archive.org/services/img/IMG7005',
    url: 'https://archive.org/download/IMG7005/IMG_7005.mp4',
    desc: 'مسرحية كوميدية عربية.'
  },
  {
    id: 'vod_play_lastman',
    title: 'مسرحية آخر رجل بالعالم',
    kind: 'plays',
    type: 'مسرحية كوميدية',
    year: 'كامل',
    poster: 'https://archive.org/services/img/Aflam-4u',
    url: 'https://archive.org/download/Aflam-4u/%D9%85%D8%B3%D8%B1%D8%AD%D9%8A%D8%A9%20%D8%A7%D8%AE%D8%B1%20%D8%B1%D8%AC%D9%84%20%D8%A8%D8%A7%D9%84%D8%B9%D8%A7%D9%84%D9%85%20%D8%AC%D9%88%D8%AF%D8%A9%20%D9%88%D8%A7%D8%B6%D8%AD%D8%A9%20%D8%B9%D8%A7%D9%84%D9%8A%D9%87%20%203%20%D8%B3%D8%A7%D8%B9%D8%A7%D8%AA%20%D9%83%D8%A7%D9%85%D9%84%D8%A9%20%D9%85%D9%86%20%D8%A7%D9%84%D8%B6%D8%AD%D9%83%20%D8%A7%D9%84%D9%85%D8%AA%D9%88%D8%A7%D8%B5%D9%84%20%20%D8%A7%D8%B4%D8%AA%D8%B1%D9%83%20%D8%A8%D9%82%D9%86%D8%A7%D8%AA%D9%8A%20%D8%A8%D8%A7%D9%84%D9%8A%D9%88%D8%AA%D9%8A%D9%88%D8%A8%20Aflam%204u.mp4',
    desc: 'مسرحية كوميدية كاملة 3 ساعات.'
  }
];

// Official verified free beIN SPORTS backups (always HTTPS, zero omxx dependency!)
const OFFICIAL_BEIN_BACKUPS = [
  {
    id: 'official_bein_yt_live',
    name: 'beIN SPORTS (بث YouTube الرسمي — لايف)',
    category: 'bein',
    country: 'QA',
    logo: '',
    group: 'beIN SPORTS • YouTube الرسمي',
    isLive: true,
    isArabic: true,
    sourceId: 'official_yt',
    servers: [{ label: 'YouTube الرسمي (لايف)', url: 'https://www.youtube.com/embed/live_stream?channel=UCJUCcJUeh0Cz2xyKwkw5Q1w' }]
  },
  {
    id: 'official_bein_usa_yt_live',
    name: 'beIN SPORTS USA (بث YouTube الرسمي — لايف)',
    category: 'bein',
    country: 'US',
    logo: '',
    group: 'beIN SPORTS • YouTube الرسمي',
    isLive: true,
    isArabic: false,
    sourceId: 'official_yt',
    servers: [{ label: 'YouTube الرسمي (لايف)', url: 'https://www.youtube.com/embed/live_stream?channel=UC0YatYmg5JRYzXJPxIdRd8g' }]
  },
  {
    id: 'official_bein_xtra_fast',
    name: 'beIN SPORTS XTRA (1080p الرسمي)',
    category: 'bein',
    country: 'US',
    logo: '',
    group: 'beIN SPORTS • بث مجاني رسمي',
    isLive: true,
    isArabic: false,
    sourceId: 'official_yt',
    servers: [{ label: 'سيرفر رسمي (1080p HTTPS)', url: 'https://bein-xtra-bein.amagi.tv/playlist.m3u8', quality: '1080p' }]
  },
  {
    id: 'official_bein_xtra_es_fast',
    name: 'beIN SPORTS XTRA Español (1080p الرسمي)',
    category: 'bein',
    country: 'US',
    logo: '',
    group: 'beIN SPORTS • بث مجاني رسمي',
    isLive: true,
    isArabic: false,
    sourceId: 'official_yt',
    servers: [
      { label: 'سيرفر رسمي (1080p CloudFront)', url: 'https://dc1644a9jazgj.cloudfront.net/beIN_Sports_Xtra_Espanol.m3u8', quality: '1080p' },
      { label: 'سيرفر احتياطي (Amagi LocalNow)', url: 'https://amg01334-beinsportsllc-beinxtraesp-localnow-aekzc.amagi.tv/playlist.m3u8', quality: '1080p' }
    ]
  }
];

// Original 40-channel beIN SPORTS list restored from Medhat-TV-LG.m3u
// Note: edge02.cdn.omxx.net currently requires Bearer auth (HTTP 401); any working/non-omxx server takes priority.
const RESTORED_BEIN_CHANNELS = [
  {
    "id": "restored_bein_0_bein_sports_news_1080p",
    "name": "beIN Sports News (1080p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/ZNjQzR5.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sports_news/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_1_bein_sports_720p",
    "name": "beIN Sports (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/RLrMBlm.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_hd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_2_bein_sports_1_720p",
    "name": "beIN Sports 1 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/Vtk2cGI.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_1_fhd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_3_bein_sports_2_720p",
    "name": "beIN Sports 2 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/vUJZSvs.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_2_fhd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_4_bein_sports_3_720p",
    "name": "beIN Sports 3 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/UYSMao3.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_3_fhd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_5_bein_sports_4_1080p",
    "name": "beIN Sports 4 (1080p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/vwAgJNi.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_4_fhd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_6_bein_sports_5_1080p",
    "name": "beIN Sports 5 (1080p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/2Rha5aY.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_5_fhd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_7_bein_sports_6_1080p",
    "name": "beIN Sports 6 (1080p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/0wBdLYb.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_6_fhd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_8_bein_sports_7_1080p",
    "name": "beIN Sports 7 (1080p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/iODFwZi.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_7_fhd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_9_bein_sports_8_1080p",
    "name": "beIN Sports 8 (1080p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/CaFEyVn.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_8_fhd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_10_bein_sports_9_1080p",
    "name": "beIN Sports 9 (1080p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://assets.bein.com/mena/sites/3/2023/09/logos-_beINSPORTS9.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_9_fhd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_11_bein_sports_xtra_1_1080p",
    "name": "beIN Sports Xtra 1 (1080p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/O9lTxQA.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_xtra_1_hd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_12_bein_sports_xtra_2_1080p",
    "name": "beIN Sports Xtra 2 (1080p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/08Y2CW1.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_xtra_2_hd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_13_bein_sports_xtra_3_1080p",
    "name": "beIN Sports Xtra 3 (1080p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://beinsportsksa.net/wp-content/themes/bein/assets/images/channels/logos-_beINSPORTSXTRA3.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_xtra_3_hd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_14_bein_sports_xtra_4_720p",
    "name": "beIN Sports Xtra 4 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRclZPKBJ19uLwHVtsdzc0a_SMaxHne7MiyG8KRmB-FlkPwiEMF6YXpp5pG&s=10",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_xtra_4_hd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_15_bein_sports_xtra_5_720p",
    "name": "beIN Sports Xtra 5 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRSkp6IxRtgjtowTSi2Kc4dwr7IQTWeksc74Dhwczn7xmHUdLtK78r_lVA&s=10",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_xtra_5_hd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_16_bein_sports_xtra_6_720p",
    "name": "beIN Sports Xtra 6 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTTgsn6DAZ83OYm60D1GTM45z_7Gwg3Mj7hz-SXQ7kCF2bZOx2ZrOo4LnE&s=10",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_xtra_6_hd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_17_bein_sports_xtra_7_720p",
    "name": "beIN Sports Xtra 7 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://beinsportsksa.net/wp-content/themes/bein/assets/images/channels/beIN_SPORTS_XTRA_07_bein.com_.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_xtra_7_hd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_18_bein_sports_xtra_8_720p",
    "name": "beIN Sports Xtra 8 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://beinsportsksa.net/wp-content/themes/bein/assets/images/channels/beIN_SPORTS_XTRA_08_Bein.com_.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_xtra_8_hd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_19_bein_sports_xtra_9_720p",
    "name": "beIN Sports Xtra 9 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://beinsportsksa.net/wp-content/themes/bein/assets/images/channels/beIN_SPORTS_XTRA_Digital_09_Bein.com_.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_xtra_9_hd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_21_bein_4k_2160p",
    "name": "beIN 4K (2160p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/TTxh9tZ.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (4K)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_4k_hdr/index.m3u8",
        "quality": "4K"
      }
    ]
  },
  {
    "id": "restored_bein_22_bein_drama_1_720p",
    "name": "beIN Drama 1 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/d6AGFro.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_drama_hd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_23_bein_gourmet_720p",
    "name": "beIN Gourmet (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/Iqvl7GS.png",
    "group": "beIN SPORTS العربية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_gourmet_hd/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_24_bein_sports_english_1_10",
    "name": "beIN Sports English 1 (1080p)",
    "category": "bein",
    "country": "",
    "logo": "https://i.imgur.com/uqVwDrB.png",
    "group": "beIN SPORTS English",
    "isLive": true,
    "isArabic": false,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_1_en_hd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_25_bein_sports_english_2",
    "name": "beIN Sports English 2",
    "category": "bein",
    "country": "",
    "logo": "https://i.imgur.com/dWNbCyx.png",
    "group": "beIN SPORTS English",
    "isLive": true,
    "isArabic": false,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1",
        "url": "https://ranapkz.site/RANAPKX73/MAXCDN9/play.php?id=1313540",
        "quality": ""
      }
    ]
  },
  {
    "id": "restored_bein_27_bein_sports_1_france_108",
    "name": "beIN Sports 1 France (1080p)",
    "category": "bein",
    "country": "",
    "logo": "https://i.imgur.com/Vtk2cGI.png",
    "group": "beIN SPORTS France",
    "isLive": true,
    "isArabic": false,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_sport_1_fr_hd/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_28_bein_sports_2_france",
    "name": "beIN Sports 2 France",
    "category": "bein",
    "country": "",
    "logo": "https://i.imgur.com/vUJZSvs.png",
    "group": "beIN SPORTS France",
    "isLive": true,
    "isArabic": false,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1",
        "url": "https://ranapkz.site/RANAPKX73/MAXCDN9/play.php?id=941422",
        "quality": ""
      }
    ]
  },
  {
    "id": "restored_bein_29_bein_sports_1_turk_1080p",
    "name": "beIN Sports 1 Turk (1080p)",
    "category": "bein",
    "country": "",
    "logo": "https://static.wikia.nocookie.net/logopedia/images/2/27/BeinSports1.svg/revision/latest?cb=20230910184457",
    "group": "beIN SPORTS Turk",
    "isLive": true,
    "isArabic": false,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/tr/tr/unit/beIN_Sports_1/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_30_bein_sports_2_turk_1080p",
    "name": "beIN Sports 2 Turk (1080p)",
    "category": "bein",
    "country": "",
    "logo": "https://static.wikia.nocookie.net/logopedia/images/4/40/BeinSports2.svg/revision/latest?cb=20230910185720",
    "group": "beIN SPORTS Turk",
    "isLive": true,
    "isArabic": false,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/tr/tr/unit/beIN_Sports_2/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_31_bein_sports_3_turk_1080p",
    "name": "beIN Sports 3 Turk (1080p)",
    "category": "bein",
    "country": "",
    "logo": "https://static.wikia.nocookie.net/logopedia/images/5/53/BeIN_Sports_3_2017_Rectangle.png/revision/latest/scale-to-width-down/1000?cb=20251213114000",
    "group": "beIN SPORTS Turk",
    "isLive": true,
    "isArabic": false,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/tr/tr/unit/beIN_Sports_3/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_32_bein_sports_4_turk_1080p",
    "name": "beIN Sports 4 Turk (1080p)",
    "category": "bein",
    "country": "",
    "logo": "https://static.wikia.nocookie.net/logopedia/images/9/96/Logo_bein_sports_4.png/revision/latest/scale-to-width-down/1000?cb=20251213115820",
    "group": "beIN SPORTS Turk",
    "isLive": true,
    "isArabic": false,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/tr/tr/unit/beIN_Sports_4/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_33_bein_sports_usa_1080p",
    "name": "beIN Sports USA (1080p)",
    "category": "bein",
    "country": "",
    "logo": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/BeIN_Sports_logo_%28vertical_version%29.svg/500px-BeIN_Sports_logo_%28vertical_version%29.svg.png",
    "group": "beIN SPORTS دولية",
    "isLive": true,
    "isArabic": false,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (1080p)",
        "url": "http://edge02.cdn.omxx.net/live/en/us/unit/bein_sports/index.m3u8",
        "quality": "1080p"
      }
    ]
  },
  {
    "id": "restored_bein_34_bein_movies_1_premiere_7",
    "name": "beIN Movies 1 Premiere (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/SmAq8yM.png",
    "group": "beIN SPORTS دولية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_movies_hd_1/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_35_bein_series_1_720p",
    "name": "beIN Series 1 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/nCkbPOD.png",
    "group": "beIN SPORTS دولية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_series_hd_1/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_36_bein_movies_2_action_720",
    "name": "beIN Movies 2 Action (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/jMGd93V.png",
    "group": "beIN SPORTS دولية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_movies_hd_2/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_37_bein_series_2_720p",
    "name": "beIN Series 2 (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/c0B8bmf.png",
    "group": "beIN SPORTS دولية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_series_hd_2/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_38_bein_movies_3_drama_720p",
    "name": "beIN Movies 3 Drama (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/STmIWSa.png",
    "group": "beIN SPORTS دولية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_movies_hd_3/index.m3u8",
        "quality": "720p"
      }
    ]
  },
  {
    "id": "restored_bein_39_bein_movies_4_family_720",
    "name": "beIN Movies 4 Family (720p)",
    "category": "bein",
    "country": "QA",
    "logo": "https://i.imgur.com/CjFA3mj.png",
    "group": "beIN SPORTS دولية",
    "isLive": true,
    "isArabic": true,
    "sourceId": "restored_bein",
    "servers": [
      {
        "label": "سيرفر 1 (720p)",
        "url": "http://edge02.cdn.omxx.net/live/ar/qa/bein/bein_movies_hd_4/index.m3u8",
        "quality": "720p"
      }
    ]
  }
];

function prioritizeServers(servers) {
  if (!Array.isArray(servers) || servers.length < 2) return servers || [];
  return [...servers].sort((a, b) => {
    const score = (s) => {
      const u = String((s && s.url) || '').toLowerCase();
      if (u.includes('youtube.com/embed/')) return 0;
      if (u.startsWith('https://') && !u.includes('omxx.net')) return 1;
      if (!u.includes('omxx.net')) return 2;
      return 3; // put omxx last as fallback while it returns 401
    };
    return score(a) - score(b);
  });
}

// Official verified Egyptian sports YouTube channels (play live automatically whenever broadcasting!)
const OFFICIAL_EG_SPORTS_CHANNELS = [
  {
    id: 'official_on_sport_yt',
    name: 'ON Sport (بث YouTube الرسمي)',
    category: 'sports',
    country: 'EG',
    logo: '',
    group: 'رياضة مصر • YouTube الرسمي',
    isLive: true,
    isArabic: true,
    sourceId: 'official_yt',
    servers: [{ label: 'YouTube الرسمي (أثناء البث)', url: 'https://www.youtube.com/embed/live_stream?channel=UCo2TvjBHS1BtyIkeGGTMe6w' }]
  },
  {
    id: 'official_ontime_sports_yt',
    name: 'ONTime Sports (بث YouTube الرسمي)',
    category: 'sports',
    country: 'EG',
    logo: '',
    group: 'رياضة مصر • YouTube الرسمي',
    isLive: true,
    isArabic: true,
    sourceId: 'official_yt',
    servers: [{ label: 'YouTube الرسمي (أثناء البث)', url: 'https://www.youtube.com/embed/live_stream?channel=UCabmH4Rur4RPZ93cPp1yQ7w' }]
  },
  {
    id: 'official_kora_plus_yt',
    name: 'كوره Plus (بث YouTube الرسمي)',
    category: 'sports',
    country: 'EG',
    logo: '',
    group: 'رياضة مصر • YouTube الرسمي',
    isLive: true,
    isArabic: true,
    sourceId: 'official_yt',
    servers: [{ label: 'YouTube الرسمي (أثناء البث)', url: 'https://www.youtube.com/embed/live_stream?channel=UCmhKbTP_sUKpYYRulDegurg' }]
  }
];

const SOCCER_LEAGUES = [
  { slug: 'uefa.champions', name: 'دوري أبطال أوروبا' },
  { slug: 'eng.1', name: 'الدوري الإنجليزي الممتاز' },
  { slug: 'esp.1', name: 'الدوري الإسباني' },
  { slug: 'ita.1', name: 'الدوري الإيطالي' },
  { slug: 'ger.1', name: 'الدوري الألماني' },
  { slug: 'fra.1', name: 'الدوري الفرنسي' },
  { slug: 'egy.1', name: 'الدوري المصري الممتاز' },
  { slug: 'ksa.1', name: 'الدوري السعودي' },
  { slug: 'uefa.europa', name: 'الدوري الأوروبي' },
  { slug: 'caf.champions', name: 'دوري أبطال إفريقيا' }
];

const ARAB_COUNTRY_CODES = new Set(['EG','SA','AE','QA','KW','BH','OM','JO','LB','SY','IQ','MA','DZ','TN','LY','SD','YE','PS','MR','SO','DJ']);
const ARABIC_NAME_HINTS = /mbc|rotana|art |osn|spacetoon|cn arabia|cartoon network arabia|majid|baraem|jeem|al jazeera|aljazeera|al arabiya|alarabiya|sky news arabia|alhadath|al hadath|al qahera|alkahera|al masriyah|cbc|dmc|on time|ontime|al nahar|alhayat|al hayat|nile |maspero|sadat|sada el balad|ssc|abu dhabi|dubai|sharjah|al kass|alkass|arryadia|oman tv|kuwait|bahrain|al mayadeen|asharq|roya|al mamlaka|mtv lebanon|lbci|al jadeed|al manar|samira|echorouk|ennahar|nessma|el hiwar|hannibal|noor dubai|iqraa|almajd|al majd|koora|bein|zee alwan|zee aflam|fox movies.*arab|star movies.*arab|panorama|melody|cnbc arabia|trt arabi|dw arabic|france 24 arabic|bbc arabic|rt arabic|cgtn arabic|kurdistan/i;

function isArabicChannel(ch) {
  if (!ch) return false;
  if (ch.isArabic) return true;
  if (ch.sourceId === 'pub_arabic' || ch.sourceId === 'pub_egypt' || String(ch.sourceId || '').startsWith('pub_ar_')) return true;
  const c = String(ch.country || '').toUpperCase();
  if (c && ARAB_COUNTRY_CODES.has(c)) return true;
  const name = String(ch.name || '');
  if (/[\u0600-\u06ff]/.test(name)) return true;
  if (ARABIC_NAME_HINTS.test(name)) {
    if (/\b(france|french|turk|turkey|turkiye|usa|espanol|español|spanish|asia|thailand|indonesia|australia|malaysia|singapore|philippines|hong kong)\b/i.test(name)) {
      return false;
    }
    return true;
  }
  return false;
}

function sortArabicFirst(list) {
  return [...list].sort((a, b) => {
    const aa = isArabicChannel(a) ? 0 : 1;
    const bb = isArabicChannel(b) ? 0 : 1;
    if (aa !== bb) return aa - bb;
    return String(a.name || '').localeCompare(String(b.name || ''), 'ar', { numeric: true, sensitivity: 'base' });
  });
}

function pad2(n) { return String(n).padStart(2, '0'); }

function getLocalYYYYMMDD(d = new Date()) {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
}

function formatKickoffLocal(isoDate) {
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return '--:--';
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  } catch { return '--:--'; }
}

function formatCountdown(targetMs) {
  const diff = targetMs - Date.now();
  if (diff <= 0) return 'الآن';
  const totalSec = Math.floor(diff / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return h > 0 ? `${pad2(h)}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
}

function translateMatchClock(statusObj) {
  if (!statusObj || !statusObj.type) return '';
  const name = statusObj.type.name || '';
  const detail = (statusObj.type.shortDetail || statusObj.type.detail || '').trim();
  if (name === 'STATUS_HALFTIME' || /halftime|ht/i.test(detail)) return 'استراحة';
  if (statusObj.displayClock && statusObj.displayClock !== "0'") return statusObj.displayClock;
  return detail.replace(/['’]/g, "'");
}

// ---------------- beIN SPORTS Detection & Strict Ordering ----------------
function isBeinChannel(ch) {
  return /\bbe\s*in\b/i.test(String(ch && ch.name ? ch.name : ''));
}

function getBeinRegion(ch) {
  const n = (ch && ch.name ? ch.name : '').toLowerCase();
  const c = (ch && ch.country ? ch.country : '').toLowerCase();
  if (/\b(turk|turkiye|turkey|türkiye|tr\b|haber)\b/i.test(n) || c === 'tr') return { key: 'tr', rank: 3, label: '🇹🇷 beIN SPORTS Turk' };
  if (/\b(france|french|fr\b)\b/i.test(n) || c === 'fr') return { key: 'fr', rank: 2, label: '🇫🇷 beIN SPORTS France' };
  if (
    /\b(usa|us\b|esp|español|espanol|spanish|noroeste|asia|thailand|thai|indonesia|philippines|malaysia|singapore|hong\s*kong|australia|aus|new\s*zealand|nz\b|canada|ca\b|la\b|en\s*español|en\s*espanol|xtra|box\s*office|series|movies|gurme|iz)\b/i.test(n) ||
    ['us', 'es', 'th', 'id', 'ph', 'my', 'sg', 'hk', 'au', 'nz', 'ca', 'mx'].includes(c)
  ) {
    return { key: 'other', rank: 4, label: '🌍 beIN SPORTS دولية ومجانية رسمية' };
  }
  if (/\b(english|en\b)\b/i.test(n) || ['gb', 'uk'].includes(c)) return { key: 'en', rank: 1, label: '🇬🇧 beIN SPORTS English' };
  return { key: 'ar', rank: 0, label: '🟣 beIN SPORTS العربية (الأولى)' };
}

function getBeinSortKey(ch) {
  const name = ch && ch.name ? ch.name : '';
  const n = name.toLowerCase();
  const region = getBeinRegion(ch);
  const cleaned = n
    .replace(/\b(2160p|1080p|720p|576p|480p|360p|4k|8k|fhd|uhd|hd|sd|hevc|raw)\b/gi, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ');
  const numMatch = cleaned.match(/\b(\d{1,2})\b/);
  const num = numMatch ? parseInt(numMatch[1], 10) : 999;

  let subRank = 6;
  const isNonSport = /\b(drama|movie|movies|cinema|series|box\s*office|entertainment|gourmet|gurme|iz)\b/i.test(n);
  if (isNonSport) subRank = 7;
  else if (/news/.test(n)) subRank = 0;
  else if (/\bxtra\b|\bextra\b/.test(n)) subRank = 3;
  else if (/\bpremium\b/.test(n)) subRank = 4;
  else if (/\bmax\b/.test(n)) subRank = 5;
  else if (num < 999) subRank = 2;
  else if (/be\s*in\s*sports?(\s*(global|fta|mena|arabia|ar|sports))?$/i.test(cleaned.trim())) subRank = 1;

  return [region.rank, subRank, num, name];
}

function sortBeinChannels(list) {
  return [...list].sort((a, b) => {
    const ka = getBeinSortKey(a);
    const kb = getBeinSortKey(b);
    if (ka[0] !== kb[0]) return ka[0] - kb[0];
    if (ka[1] !== kb[1]) return ka[1] - kb[1];
    if (ka[2] !== kb[2]) return ka[2] - kb[2];
    return ka[3].localeCompare(b.name || '', 'en', { numeric: true, sensitivity: 'base' });
  });
}

function groupBeinChannels(list) {
  const sorted = sortBeinChannels(list);
  const groups = [];
  const map = new Map();
  for (const ch of sorted) {
    const reg = getBeinRegion(ch);
    if (!map.has(reg.key)) {
      const g = { key: reg.key, rank: reg.rank, label: reg.label, channels: [] };
      map.set(reg.key, g);
      groups.push(g);
    }
    map.get(reg.key).channels.push(ch);
  }
  return groups.sort((a, b) => a.rank - b.rank);
}

// ---------------- Storage Helpers ----------------
function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch { return false; }
}

// ---------------- M3U Parser ----------------
function parseAttr(line, attrName) {
  const re = new RegExp(`${attrName}="([^"]*)"`, 'i');
  const m = line.match(re);
  return m ? m[1].trim() : '';
}

function normalizeChannelKey(name) {
  return (name || '')
    .toLowerCase()
    .replace(/\((.*?)\)|\[(.*?)\]/g, '')
    .replace(/\b(hd|fhd|uhd|sd|4k|1080p|720p|480p|hevc|live|backup|alt)\b/gi, '')
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '')
    .trim();
}

function guessCategoryFromGroup(group, name, fallback) {
  if (/\bbe\s*in\b/i.test(name || '')) return 'bein';
  const g = `${group || ''} ${name || ''}`.toLowerCase();
  if (/sport|football|soccer|كورة|رياض|ssc|on\s*time|kass|arryadia|ad sport|dubai sport/.test(g)) return 'sports';
  if (/news|أخبار|اخبار|jazeera|arabiya|qahera|hadath|sky news|bbc arabic|france 24/.test(g)) return 'news';
  if (/movie|cinema|film|aflam|series|drama|مسلسلات|دراما|أفلام|افلام|rotana|zee/.test(g)) return 'movies';
  if (/kid|cartoon|anim|spacetoon|majid|baraem|jeem|أطفال|اطفال|كرتون|mbc\s*3/.test(g)) return 'kids';
  if (/doc|science|nature|nat geo|وثائق|quest/.test(g)) return 'documentary';
  if (/entertain|music|general|ترفيه|منوعات|موسيقى|mbc|cbc|dmc|hayat|nahar|roya|dubai/.test(g)) return 'entertainment';
  return fallback || 'custom';
}

function detectQualityTag(text) {
  const m = String(text || '').match(/\b(2160p|4k|1080p|720p|576p|480p|360p|240p|fhd|uhd|hd|sd)\b/i);
  return m ? m[1].toUpperCase().replace('P', 'p') : '';
}

function makeServerLabel(index, name, url) {
  const q = detectQualityTag(name) || detectQualityTag(url);
  return q ? `سيرفر ${index} (${q})` : `سيرفر ${index}`;
}

function isValidStreamUrl(url) { return /^https?:\/\/.+/i.test(url); }

function parseM3U(text, options = {}) {
  const { fallbackCategory = 'custom', sourceId = 'manual', autoCategorize = false, maxChannels = 800, markArabic = false, forceCountry = '', skipHosts = [] } = options;
  const lines = text.split(/\r?\n/);
  const map = new Map();
  let pendingMeta = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      const commaIdx = line.lastIndexOf(',');
      const rawName = commaIdx !== -1 ? line.slice(commaIdx + 1).trim() : 'قناة بدون اسم';
      const cleanName = rawName.replace(/\s+/g, ' ').trim() || 'قناة بدون اسم';
      pendingMeta = {
        name: cleanName,
        logo: parseAttr(line, 'tvg-logo'),
        group: parseAttr(line, 'group-title'),
        country: parseAttr(line, 'tvg-country') || forceCountry,
        lang: parseAttr(line, 'tvg-language')
      };
    } else if (!line.startsWith('#') && isValidStreamUrl(line)) {
      if (skipHosts.length && skipHosts.some((h) => line.toLowerCase().includes(h))) {
        pendingMeta = null;
        continue;
      }
      const meta = pendingMeta || { name: `بث ${map.size + 1}`, logo: '', group: '', country: forceCountry, lang: '' };
      pendingMeta = null;
      const cat = autoCategorize ? guessCategoryFromGroup(meta.group, meta.name, fallbackCategory) : fallbackCategory;
      const baseKey = normalizeChannelKey(meta.name) || line;
      const mapKey = `${cat}:${baseKey}`;
      const isAr = markArabic || /ara|arabic/i.test(meta.lang || '') || isArabicChannel({ name: meta.name, country: meta.country, sourceId });

      if (map.has(mapKey)) {
        const existing = map.get(mapKey);
        if (!existing.servers.some((s) => s.url === line) && existing.servers.length < 8) {
          existing.servers.push({
            label: makeServerLabel(existing.servers.length + 1, meta.name, line),
            url: line,
            quality: detectQualityTag(meta.name) || detectQualityTag(line)
          });
        }
        if (!existing.logo && meta.logo) existing.logo = meta.logo;
        if (isAr) existing.isArabic = true;
      } else if (map.size < maxChannels) {
        map.set(mapKey, {
          id: `${sourceId}_${map.size}_${baseKey.slice(0, 16)}`,
          name: meta.name,
          category: cat,
          country: meta.country || '',
          logo: /^https?:\/\//i.test(meta.logo) ? meta.logo : '',
          group: meta.group || '',
          isLive: true,
          isArabic: isAr,
          sourceId,
          servers: [{
            label: makeServerLabel(1, meta.name, line),
            url: line,
            quality: detectQualityTag(meta.name) || detectQualityTag(line)
          }]
        });
      }
    }
  }
  return Array.from(map.values());
}

// ---------------- Data Store ----------------
const DataStore = {
  categories: BASE_CATEGORIES,
  presets: PLAYLIST_PRESETS,
  publicChannelsByCat: {},
  customChannels: loadJSON(STORAGE_KEYS.customChannels, []),
  playlists: loadJSON(STORAGE_KEYS.playlists, []),
  liveMatches: loadJSON(STORAGE_KEYS.cachedMatches, []),
  customMatches: loadJSON(STORAGE_KEYS.customMatches, []),
  matchPins: loadJSON(STORAGE_KEYS.matchChannelPins, {}),
  reminders: loadJSON(STORAGE_KEYS.reminders, []),
  healthCache: loadJSON(STORAGE_KEYS.healthCache, {}), // { url: { ok: bool, ts: ms } }
  remoteConfig: loadJSON(STORAGE_KEYS.remoteConfig, { matchPins: {}, customChannels: [], vodItems: [], announcement: null, updateInfo: null }),
  favorites: loadJSON(STORAGE_KEYS.favorites, []),
  recent: loadJSON(STORAGE_KEYS.recent, []),
  matchesLoading: false,
  matchesError: '',
  settings: Object.assign(
    {
      theme: 'dark',
      autoFailover: true,
      prefer480p: false,
      hideDeadChannels: false,
      tvMode: /web0s|webos|smart-tv|smarttv|androidtv|bravia|aft/i.test(navigator.userAgent || ''),
      httpsProxyUrl: DEFAULT_HTTPS_PROXY_URL,
      apiUrl: '',
      updateUrl: DEFAULT_UPDATE_URL,
      lastSync: 0,
      lastMatchesSync: 0,
      lastArabSync: 0
    },
    loadJSON(STORAGE_KEYS.settings, {})
  ),

  get matches() {
    const rank = { live: 0, upcoming: 1, ended: 2 };
    return [...this.customMatches, ...this.liveMatches].sort((a, b) => {
      const ra = rank[a.status] ?? 3;
      const rb = rank[b.status] ?? 3;
      if (ra !== rb) return ra - rb;
      return (a.kickoffMs || 0) - (b.kickoffMs || 0);
    });
  },

  init() {
    const cached = loadJSON(STORAGE_KEYS.cachedStreams, {});
    if (cached && typeof cached === 'object') this.publicChannelsByCat = cached;
    this.favorites = this.favorites.filter((id) => !String(id).startsWith('demo_'));
    this.recent = this.recent.filter((id) => !String(id).startsWith('demo_'));
    if (!this.settings.httpsProxyUrl) this.settings.httpsProxyUrl = DEFAULT_HTTPS_PROXY_URL;
    if (!this.settings.updateUrl) this.settings.updateUrl = DEFAULT_UPDATE_URL;
    this.saveFavorites();
    this.saveRecent();
    this.saveSettings();
  },

  saveSettings() { saveJSON(STORAGE_KEYS.settings, this.settings); },
  saveFavorites() { saveJSON(STORAGE_KEYS.favorites, this.favorites); },
  saveRecent() { saveJSON(STORAGE_KEYS.recent, this.recent); },
  saveCustomChannels() { saveJSON(STORAGE_KEYS.customChannels, this.customChannels); },
  savePlaylists() { saveJSON(STORAGE_KEYS.playlists, this.playlists); },
  saveCustomMatches() { saveJSON(STORAGE_KEYS.customMatches, this.customMatches); },
  saveMatchPins() { saveJSON(STORAGE_KEYS.matchChannelPins, this.matchPins); },
  saveReminders() { saveJSON(STORAGE_KEYS.reminders, this.reminders); },
  saveHealthCache() { saveJSON(STORAGE_KEYS.healthCache, this.healthCache); },
  saveCachedMatches() { saveJSON(STORAGE_KEYS.cachedMatches, this.liveMatches); },
  saveCachedStreams() { saveJSON(STORAGE_KEYS.cachedStreams, this.publicChannelsByCat); },

  // ---- Remote Cloudflare Admin Config Sync ----
  async fetchAdminConfig() {
    const res = await fetch(`${ADMIN_API_BASE}/admin/config?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return this.remoteConfig;
    const cfg = await res.json();
    this.remoteConfig = Object.assign({ matchPins: {}, customChannels: [], vodItems: [], announcement: null, updateInfo: null }, cfg);
    saveJSON(STORAGE_KEYS.remoteConfig, this.remoteConfig);
    return this.remoteConfig;
  },

  // ---- Match Pins (local user override OR global Admin override!) ----
  pinMatchChannel(matchId, channelId) {
    if (!matchId || !channelId) return;
    this.matchPins[matchId] = channelId;
    this.saveMatchPins();
  },
  unpinMatchChannel(matchId) {
    if (matchId && this.matchPins[matchId]) {
      delete this.matchPins[matchId];
      this.saveMatchPins();
    }
  },
  getPinnedChannel(matchId) {
    // User local pin first, then Medhat's global Admin Panel pin!
    const localPin = this.matchPins && this.matchPins[matchId];
    if (localPin) {
      const ch = this.getChannelById(localPin);
      if (ch) return ch;
    }
    const globalPin = this.remoteConfig && this.remoteConfig.matchPins && this.remoteConfig.matchPins[matchId];
    if (globalPin) {
      const byId = this.getChannelById(globalPin);
      if (byId) return byId;
      // Support pinning by name/number like "beIN Sports 1"
      const low = String(globalPin).toLowerCase();
      return this.getAllChannels().find((c) => c.name.toLowerCase().includes(low)) || null;
    }
    return null;
  },

  // ---- Match Reminders ----
  hasReminder(matchId) { return this.reminders.includes(matchId); },
  toggleReminder(matchId) {
    const i = this.reminders.indexOf(matchId);
    if (i === -1) { this.reminders.push(matchId); this.saveReminders(); return true; }
    this.reminders.splice(i, 1); this.saveReminders(); return false;
  },

  // ---- VOD (Classic Arabic Movies + Admin Curated Movies/Series) ----
  getVodItems() {
    const adminVod = Array.isArray(this.remoteConfig.vodItems) ? this.remoteConfig.vodItems : [];
    const seen = new Set();
    const out = [];
    for (const v of [...adminVod, ...DEFAULT_ARABIC_VOD]) {
      if (!v || !v.url || seen.has(v.url)) continue;
      seen.add(v.url);
      out.push(v);
    }
    return out;
  },

  // ---- Channel Health Status ----
  getChannelHealth(ch) {
    if (!ch || !ch.servers || !ch.servers[0]) return null;
    const entry = this.healthCache[ch.servers[0].url];
    if (!entry) return null;
    if (Date.now() - entry.ts > 20 * 60 * 1000) return null;
    return entry.ok ? 'ok' : 'bad';
  },

  // ---- Real server-side Stream Health Check (via Cloudflare Worker /health — zero CORS bugs!) ----
  async checkChannelHealth(ch) {
    if (!ch || !ch.servers || !ch.servers[0]) return false;
    const rawUrl = ch.servers[0].url;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 11000);
    let ok = false;
    try {
      const apiUrl = `${ADMIN_API_BASE}/health?url=${encodeURIComponent(rawUrl)}`;
      const res = await fetch(apiUrl, { signal: ctrl.signal, cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        ok = Boolean(data && data.ok);
      }
    } catch {
      ok = false;
    } finally {
      clearTimeout(timer);
    }
    this.healthCache[rawUrl] = { ok, ts: Date.now() };
    this.saveHealthCache();
    return ok;
  },

  // ---- Lazy-loaded Episode Lists for all 22 Full YouTube Series ----
  episodesMap: null,
  async fetchSeriesEpisodes(playlistId) {
    if (!playlistId) return [];
    if (!this.episodesMap) {
      try {
        const res = await fetch('./episodes.json?v=32');
        this.episodesMap = res.ok ? await res.json() : {};
      } catch {
        this.episodesMap = {};
      }
    }
    return this.episodesMap[playlistId] || [];
  },

  // ---- Channels Getters (Arabic-FIRST everywhere!) ----
  getAllChannels() {
    const out = [];
    const seen = new Set();
    const pushList = (list) => {
      if (!Array.isArray(list)) return;
      for (const ch of list) {
        if (!ch || !ch.id || seen.has(ch.id)) continue;
        seen.add(ch.id);
        out.push(ch);
      }
    };
    const adminCh = Array.isArray(this.remoteConfig.customChannels) ? this.remoteConfig.customChannels : [];
    pushList(adminCh);
    pushList(OFFICIAL_BEIN_BACKUPS);
    pushList(OFFICIAL_EG_SPORTS_CHANNELS);
    pushList(RESTORED_BEIN_CHANNELS);
    pushList(this.customChannels);
    Object.values(this.publicChannelsByCat).forEach(pushList);
    return out;
  },

  getBeinChannels() {
    const all = this.getAllChannels().filter(isBeinChannel);
    const merged = new Map();
    const seenUrls = new Set();
    for (const ch of all) {
      const firstUrl = ch.servers && ch.servers[0] && ch.servers[0].url;
      if (firstUrl && seenUrls.has(firstUrl)) continue;
      if (firstUrl) seenUrls.add(firstUrl);
      const key = ch.sourceId === 'official_yt' ? `yt_${ch.id}` : (normalizeChannelKey(ch.name) || ch.id);
      if (merged.has(key)) {
        const existing = merged.get(key);
        for (const s of ch.servers || []) {
          if (!existing.servers.some((es) => es.url === s.url) && existing.servers.length < 8) {
            existing.servers.push({ label: makeServerLabel(existing.servers.length + 1, ch.name, s.url), url: s.url, quality: s.quality || '' });
          }
        }
        existing.servers = prioritizeServers(existing.servers);
        if (!existing.logo && ch.logo) existing.logo = ch.logo;
      } else {
        merged.set(key, { ...ch, servers: prioritizeServers([...(ch.servers || [])]) });
      }
    }
    return sortBeinChannels(Array.from(merged.values()));
  },

  getChannelsByCategory(catId) {
    if (catId === 'bein') return this.getBeinChannels();
    if (catId === 'custom') {
      const adminCh = Array.isArray(this.remoteConfig.customChannels) ? this.remoteConfig.customChannels : [];
      return sortArabicFirst([...adminCh, ...this.customChannels]);
    }
    if (catId === 'arabic_vod') return [];

    const result = [];
    const seen = new Set();
    const add = (list) => {
      if (!Array.isArray(list)) return;
      for (const ch of list) {
        if (!ch || seen.has(ch.id)) continue;
        const matches = ch.category === catId ||
          (catId === 'arabic' && isArabicChannel(ch)) ||
          (catId !== 'egypt' && isArabicChannel(ch) && guessCategoryFromGroup(ch.group, ch.name, '') === catId);
        if (matches) {
          seen.add(ch.id);
          result.push(ch);
        }
      }
    };

    const adminCh = Array.isArray(this.remoteConfig.customChannels) ? this.remoteConfig.customChannels : [];
    add(adminCh);
    if (catId === 'sports' || catId === 'egypt' || catId === 'arabic') {
      OFFICIAL_EG_SPORTS_CHANNELS.forEach((ch) => {
        if (!seen.has(ch.id)) { seen.add(ch.id); result.push(ch); }
      });
    }
    if (catId === 'sports' || catId === 'arabic') {
      OFFICIAL_BEIN_BACKUPS.forEach((ch) => {
        if (!seen.has(ch.id)) { seen.add(ch.id); result.push(ch); }
      });
    }
    add(this.customChannels);
    add(this.publicChannelsByCat[catId] || []);
    // Inject Arabic channels from ara.m3u & Arab country feeds into Movies, Kids, Entertainment, Sports, News, Documentary!
    if (catId !== 'egypt' && catId !== 'arabic') {
      add(this.publicChannelsByCat.arabic || []);
      Object.keys(this.publicChannelsByCat).forEach((k) => {
        if (k.startsWith('ar_')) add(this.publicChannelsByCat[k]);
      });
    } else if (catId === 'arabic') {
      add(this.publicChannelsByCat.egypt || []);
      Object.keys(this.publicChannelsByCat).forEach((k) => {
        if (k.startsWith('ar_')) add(this.publicChannelsByCat[k]);
      });
    }

    // Deduplicate by normalized name+category keeping Arabic & multi-server first (never merge official_yt!)
    const dedup = new Map();
    for (const ch of result) {
      const key = ch.sourceId === 'official_yt' ? `yt_${ch.id}` : (normalizeChannelKey(ch.name) || ch.id);
      if (dedup.has(key)) {
        const ex = dedup.get(key);
        for (const s of ch.servers || []) {
          if (!ex.servers.some((es) => es.url === s.url) && ex.servers.length < 8) {
            ex.servers.push({ label: makeServerLabel(ex.servers.length + 1, ch.name, s.url), url: s.url, quality: s.quality || '' });
          }
        }
        ex.servers = prioritizeServers(ex.servers);
        if (!ex.logo && ch.logo) ex.logo = ch.logo;
        if (isArabicChannel(ch)) ex.isArabic = true;
      } else {
        dedup.set(key, { ...ch, servers: prioritizeServers([...(ch.servers || [])]) });
      }
    }

    return sortArabicFirst(Array.from(dedup.values()));
  },

  getChannelById(id) { return this.getAllChannels().find((c) => c.id === id) || null; },
  getCategoryById(id) { return this.categories.find((c) => c.id === id) || this.categories[0]; },
  isFavorite(channelId) { return this.favorites.includes(channelId); },
  toggleFavorite(channelId) {
    const idx = this.favorites.indexOf(channelId);
    if (idx === -1) { this.favorites.unshift(channelId); this.saveFavorites(); return true; }
    this.favorites.splice(idx, 1); this.saveFavorites(); return false;
  },
  recordRecent(channelId) {
    this.recent = [channelId, ...this.recent.filter((id) => id !== channelId)].slice(0, 12);
    this.saveRecent();
  },
  getFavoriteChannels() { return this.favorites.map((id) => this.getChannelById(id)).filter(Boolean); },
  getRecentChannels() { return this.recent.map((id) => this.getChannelById(id)).filter(Boolean); },
  addCustomChannel(channel) { this.customChannels.unshift(channel); this.saveCustomChannels(); },
  deleteCustomChannel(channelId) {
    this.customChannels = this.customChannels.filter((c) => c.id !== channelId);
    this.favorites = this.favorites.filter((id) => id !== channelId);
    this.saveCustomChannels(); this.saveFavorites();
  },

  async fetchCategoryPlaylist(catId, force = false) {
    if (catId === 'bein') {
      await Promise.allSettled([this.fetchCategoryPlaylist('sports', force), this.fetchCategoryPlaylist('arabic', force)]);
      return this.getBeinChannels();
    }
    if (catId === 'arabic_vod') return [];

    const cat = this.getCategoryById(catId);
    if (!cat || !cat.sourceUrl) return this.getChannelsByCategory(catId);

    const existing = this.publicChannelsByCat[catId];
    const age = Date.now() - (this.settings.lastSync || 0);
    if (!force && existing && existing.length > 5 && age < 6 * 3600 * 1000) {
      return this.getChannelsByCategory(catId);
    }

    const res = await fetch(cat.sourceUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const maxCh = catId === 'sports' || catId === 'arabic' ? 700 : 300;
    this.publicChannelsByCat[catId] = parseM3U(text, {
      fallbackCategory: catId,
      sourceId: `pub_${catId}`,
      autoCategorize: false,
      maxChannels: maxCh,
      markArabic: catId === 'arabic' || catId === 'egypt'
    });
    this.settings.lastSync = Date.now();
    this.saveCachedStreams();
    this.saveSettings();
    return this.getChannelsByCategory(catId);
  },

  /** Loads extra Arab country playlists so Movies, Kids, Sports & Entertainment are rich with Arabic channels */
  async fetchExtraArabicFeeds(force = false) {
    const age = Date.now() - (this.settings.lastArabSync || 0);
    const feedsToFetch = (force || age >= 12 * 3600 * 1000)
      ? ARABIC_COUNTRY_FEEDS
      : ARABIC_COUNTRY_FEEDS.filter((f) => !this.publicChannelsByCat[`ar_${f.code}`]);
    if (!feedsToFetch.length) return;
    await Promise.allSettled(
      feedsToFetch.map(async (f) => {
        const res = await fetch(f.url);
        if (!res.ok) return;
        const txt = await res.text();
        this.publicChannelsByCat[`ar_${f.code}`] = parseM3U(txt, {
          fallbackCategory: f.code === 'ftv_news' ? 'news' : ((f.code === 'ftv_eg' || f.code === 'w_eg') ? 'egypt' : 'arabic'),
          sourceId: `pub_ar_${f.code}`,
          autoCategorize: f.code.startsWith('ftv_') || f.code.startsWith('w_') || f.code === 'gouaich_ar',
          maxChannels: 180,
          markArabic: true,
          forceCountry: f.country || f.code.toUpperCase(),
          skipHosts: f.skipDeadOmxx ? ['omxx.net'] : []
        });
      })
    );
    this.settings.lastArabSync = Date.now();
    this.saveCachedStreams();
    this.saveSettings();
  },

  async fetchRealMatches(force = false) {
    const age = Date.now() - (this.settings.lastMatchesSync || 0);
    if (!force && this.liveMatches.length > 0 && age < 60 * 1000) return this.matches;
    this.matchesLoading = true;
    this.matchesError = '';
    const todayStr = getLocalYYYYMMDD();
    const collected = [];
    const seenIds = new Set();

    const results = await Promise.allSettled(
      SOCCER_LEAGUES.map(async (lg) => {
        const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.slug}/scoreboard?dates=${todayStr}`);
        if (!res.ok) return [];
        const data = await res.json();
        return (Array.isArray(data.events) ? data.events : []).map((ev) => ({ ev, leagueName: lg.name, slug: lg.slug }));
      })
    );

    for (const r of results) {
      if (r.status !== 'fulfilled') continue;
      for (const { ev, leagueName, slug } of r.value) {
        if (!ev || !ev.id || seenIds.has(ev.id)) continue;
        seenIds.add(ev.id);
        const comp = ev.competitions && ev.competitions[0];
        if (!comp || !Array.isArray(comp.competitors)) continue;
        const homeComp = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0];
        const awayComp = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1];
        if (!homeComp || !awayComp) continue;
        const state = ev.status && ev.status.type ? ev.status.type.state : 'pre';
        const status = state === 'in' ? 'live' : state === 'post' ? 'ended' : 'upcoming';
        const kickoffMs = ev.date ? new Date(ev.date).getTime() : 0;

        const bNames = [];
        if (Array.isArray(comp.broadcasts)) {
          for (const b of comp.broadcasts) {
            if (b && Array.isArray(b.names)) b.names.forEach((nm) => { if (nm && !bNames.includes(nm)) bNames.push(nm); });
          }
        }
        if (Array.isArray(comp.geoBroadcasts)) {
          for (const gb of comp.geoBroadcasts) {
            const sn = gb && gb.media && (gb.media.shortName || gb.media.name);
            if (sn && !bNames.includes(sn)) bNames.push(sn);
          }
        }
        const parseColor = (c, fb) => (c && /^[0-9a-f]{6}$/i.test(c) ? `#${c}` : fb);

        collected.push({
          id: `espn_${ev.id}`,
          eventId: String(ev.id),
          league: leagueName,
          leagueSlug: slug,
          status,
          minute: status === 'live' ? translateMatchClock(ev.status) : status === 'ended' ? 'انتهت' : '',
          time: formatKickoffLocal(ev.date),
          kickoffMs,
          home: {
            name: homeComp.team.shortDisplayName || homeComp.team.displayName || 'Home',
            short: (homeComp.team.abbreviation || 'HOM').slice(0, 3),
            logo: homeComp.team.logo || '',
            c1: parseColor(homeComp.team.color, '#334155'),
            c2: parseColor(homeComp.team.alternateColor, '#0f172a')
          },
          away: {
            name: awayComp.team.shortDisplayName || awayComp.team.displayName || 'Away',
            short: (awayComp.team.abbreviation || 'AWY').slice(0, 3),
            logo: awayComp.team.logo || '',
            c1: parseColor(awayComp.team.color, '#1e293b'),
            c2: parseColor(awayComp.team.alternateColor, '#0f172a')
          },
          scoreHome: status === 'upcoming' ? null : Number(homeComp.score ?? 0),
          scoreAway: status === 'upcoming' ? null : Number(awayComp.score ?? 0),
          channelName: bNames.length ? bNames[0] : 'غير محددة',
          broadcasts: bNames,
          commentator: status === 'live' ? 'بث مباشر' : status === 'upcoming' ? 'مباراة اليوم' : 'نتيجة نهائية',
          streamUrl: '',
          isReal: true
        });
      }
    }

    this.matchesLoading = false;
    if (collected.length > 0) {
      this.liveMatches = collected;
      this.settings.lastMatchesSync = Date.now();
      this.saveCachedMatches();
      this.saveSettings();
    } else if (results.every((r) => r.status === 'rejected')) {
      this.matchesError = 'تعذّر جلب مباريات اليوم حالياً — تحقق من اتصال الإنترنت.';
    } else {
      this.liveMatches = [];
      this.settings.lastMatchesSync = Date.now();
      this.saveCachedMatches();
      this.saveSettings();
    }
    return this.matches;
  },

  /** Fetch real match stats, scorers/cards & lineups from ESPN summary endpoint */
  async fetchMatchSummary(match) {
    if (!match || !match.eventId || !match.leagueSlug) return null;
    const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${match.leagueSlug}/summary?event=${match.eventId}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  },

  async importPlaylistUrl({ name, url, category = 'custom', autoCategorize = false }) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`فشل تحميل القائمة (HTTP ${res.status})`);
    const text = await res.text();
    const sourceId = `pl_${Date.now()}`;
    const parsed = parseM3U(text, { fallbackCategory: category, sourceId, autoCategorize, maxChannels: 800 });
    if (!parsed.length) throw new Error('لم يتم العثور على قنوات صالحة داخل هذه القائمة');
    const existingPl = this.playlists.find((p) => p.url === url);
    if (existingPl) {
      this.customChannels = this.customChannels.filter((c) => c.sourceId !== existingPl.id);
      this.playlists = this.playlists.filter((p) => p.id !== existingPl.id);
    }
    this.playlists.unshift({ id: sourceId, name: name || 'قائمة M3U', url, category, count: parsed.length, updatedAt: Date.now() });
    this.customChannels = [...parsed, ...this.customChannels];
    this.savePlaylists(); this.saveCustomChannels();
    return parsed.length;
  },

  importRawM3U({ name, text, category = 'custom', autoCategorize = false }) {
    const sourceId = `raw_${Date.now()}`;
    const parsed = parseM3U(text, { fallbackCategory: category, sourceId, autoCategorize, maxChannels: 800 });
    if (!parsed.length) throw new Error('النص لا يحتوي على روابط بث صالحة (http/https)');
    this.playlists.unshift({ id: sourceId, name: name || 'قائمة محلية', url: 'ملف محلي / نص مباشر', category, count: parsed.length, updatedAt: Date.now() });
    this.customChannels = [...parsed, ...this.customChannels];
    this.savePlaylists(); this.saveCustomChannels();
    return parsed.length;
  },

  deletePlaylist(playlistId) {
    this.playlists = this.playlists.filter((p) => p.id !== playlistId);
    this.customChannels = this.customChannels.filter((c) => c.sourceId !== playlistId);
    this.savePlaylists(); this.saveCustomChannels();
  },

  async syncCustomApi(apiUrl) {
    const res = await fetch(apiUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    let chCount = 0; let mCount = 0;
    if (Array.isArray(data.channels)) {
      const normalized = data.channels
        .filter((c) => c && c.name && (c.url || (Array.isArray(c.servers) && c.servers.length)))
        .map((c, idx) => ({
          id: c.id || `api_${idx}_${Date.now()}`,
          name: String(c.name), category: c.category || 'custom', country: c.country || '',
          logo: c.logo || '', group: c.group || 'API', isLive: c.isLive !== false, sourceId: 'custom_api',
          servers: Array.isArray(c.servers) && c.servers.length ? c.servers : [{ label: 'سيرفر 1', url: String(c.url) }]
        }));
      this.customChannels = [...normalized, ...this.customChannels.filter((c) => c.sourceId !== 'custom_api')];
      this.saveCustomChannels(); chCount = normalized.length;
    }
    if (Array.isArray(data.matches)) { this.customMatches = data.matches; this.saveCustomMatches(); mCount = data.matches.length; }
    this.settings.apiUrl = apiUrl; this.saveSettings();
    return { chCount, mCount };
  },

  addMatch(match) { this.customMatches.unshift(match); this.saveCustomMatches(); },
  deleteMatch(matchId) { this.customMatches = this.customMatches.filter((m) => m.id !== matchId); this.saveCustomMatches(); },

  exportBackup() {
    return { app: 'Medhat TV', version: 2, exportedAt: new Date().toISOString(), favorites: this.favorites, customChannels: this.customChannels, playlists: this.playlists, customMatches: this.customMatches, matchPins: this.matchPins, settings: this.settings };
  },
  importBackup(obj) {
    if (!obj || typeof obj !== 'object') throw new Error('ملف غير صالح');
    if (Array.isArray(obj.favorites)) { this.favorites = obj.favorites; this.saveFavorites(); }
    if (Array.isArray(obj.customChannels)) { this.customChannels = obj.customChannels; this.saveCustomChannels(); }
    if (Array.isArray(obj.playlists)) { this.playlists = obj.playlists; this.savePlaylists(); }
    if (Array.isArray(obj.customMatches)) { this.customMatches = obj.customMatches; this.saveCustomMatches(); }
    if (obj.matchPins && typeof obj.matchPins === 'object') { this.matchPins = obj.matchPins; this.saveMatchPins(); }
    if (obj.settings && typeof obj.settings === 'object') { this.settings = Object.assign(this.settings, obj.settings); this.saveSettings(); }
  }
};

const BROADCAST_ALIASES = [
  { match: /\busa\s*net(work)?\b/i, patterns: ['usa network', 'usa hd', 'usa tv'] },
  { match: /\bnbc\b/i, patterns: ['nbc sports', 'nbc hd', 'nbc'] },
  { match: /\buniverso\b/i, patterns: ['universo'] },
  { match: /\btelemundo\b/i, patterns: ['telemundo'] },
  { match: /\bespn\s*\+?\b/i, patterns: ['espn'] },
  { match: /\bfox\s*sports?\b/i, patterns: ['fox sports', 'fs1', 'fs2'] },
  { match: /\bcbs\s*sports?\b/i, patterns: ['cbs sports', 'paramount'] },
  { match: /\bsky\s*sports?\b/i, patterns: ['sky sports'] },
  { match: /\btnt\s*sports?\b/i, patterns: ['tnt sports'] },
  { match: /\bcanal\s*\+?\b/i, patterns: ['canal+'] },
  { match: /\bdazn\b/i, patterns: ['dazn'] },
  { match: /\bontime|on\s*time\b/i, patterns: ['on time', 'ontime'] },
  { match: /\bssc\b/i, patterns: ['ssc'] },
  { match: /\bmbc\b/i, patterns: ['mbc'] },
  { match: /\bbein\b/i, patterns: ['bein'] }
];

function getPlayableBeinPool() {
  const beinAll = DataStore.getBeinChannels();
  const numberedAr = beinAll.filter((ch) => {
    const n = (ch.name || '').toLowerCase();
    return getBeinRegion(ch).rank === 0 && !/\b(news|drama|movie|movies|cinema|series|box\s*office|entertainment|gourmet|gurme|iz)\b/i.test(n);
  });
  return numberedAr.length ? numberedAr : beinAll;
}

function findChannelForMatch(match) {
  if (!match) return null;
  const pinned = DataStore.getPinnedChannel(match.id);
  if (pinned) return pinned;
  const allChannels = DataStore.getAllChannels();
  const names = Array.isArray(match.broadcasts) && match.broadcasts.length ? match.broadcasts : (match.channelName ? [match.channelName] : []);
  let bestBein = null; let bestBeinScore = 0; let bestForeign = null; let bestForeignScore = 0;

  for (const rawBc of names) {
    const bc = String(rawBc || '').trim();
    if (!bc || bc === 'غير محددة') continue;
    const bcLow = bc.toLowerCase();
    const bcClean = normalizeChannelKey(bc);
    const bcNumMatch = bcLow.match(/\b(\d{1,2})\b/);
    const bcNum = bcNumMatch ? bcNumMatch[1] : null;
    const aliasGroup = BROADCAST_ALIASES.find((a) => a.match.test(bcLow));

    for (const ch of allChannels) {
      const chLow = (ch.name || '').toLowerCase();
      const chClean = normalizeChannelKey(ch.name);
      let score = 0;
      if (bcClean && chClean === bcClean) score = 100;
      else if (bcLow.length >= 3 && chLow.includes(bcLow)) score = 80;
      else if (aliasGroup && aliasGroup.patterns.some((p) => chLow.includes(p))) {
        score = 60;
        if (bcNum && new RegExp(`\\b${bcNum}\\b`).test(chLow)) score += 25;
      }
      if (score > 0) {
        if (ch.sourceId && !String(ch.sourceId).startsWith('pub_')) score += 10;
        if (isBeinChannel(ch)) {
          if (getBeinRegion(ch).rank === 0) score += 20;
          if (score > bestBeinScore) { bestBeinScore = score; bestBein = ch; }
        } else {
          if (score > bestForeignScore) { bestForeignScore = score; bestForeign = ch; }
        }
      }
    }
  }
  return bestBein || bestForeign || null;
}

window.APP_VERSION = APP_VERSION;
window.APP_VERSION_CODE = APP_VERSION_CODE;
window.ADMIN_API_BASE = ADMIN_API_BASE;
window.DataStore = DataStore;
window.parseM3U = parseM3U;
window.isArabicChannel = isArabicChannel;
window.sortArabicFirst = sortArabicFirst;
window.isBeinChannel = isBeinChannel;
window.sortBeinChannels = sortBeinChannels;
window.groupBeinChannels = groupBeinChannels;
window.getBeinRegion = getBeinRegion;
window.formatCountdown = formatCountdown;
window.findChannelForMatch = findChannelForMatch;
window.getPlayableBeinPool = getPlayableBeinPool;
