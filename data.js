/* =====================================================================
   Medhat TV — Data Store, Public IPTV-ORG Sources, beIN Sorter & Real Matches
   ===================================================================== */

const DEFAULT_HTTPS_PROXY_URL = 'https://medhat-tv-proxy.medhat-faa2.workers.dev/?url=';

const APP_VERSION = '1.4.0';
const APP_VERSION_CODE = 140;

const STORAGE_KEYS = {
  favorites: 'medhat_tv_favorites_v1',
  recent: 'medhat_tv_recent_v1',
  customChannels: 'medhat_tv_custom_channels_v1',
  playlists: 'medhat_tv_playlists_v1',
  customMatches: 'medhat_tv_custom_matches_v2',
  matchChannelPins: 'medhat_tv_match_pins_v1',
  cachedStreams: 'medhat_tv_cached_streams_v2',
  cachedMatches: 'medhat_tv_cached_matches_v2',
  settings: 'medhat_tv_settings_v2'
};

// Categories — dedicated beIN SPORTS section first, zero demo channels!
const BASE_CATEGORIES = [
  { id: 'bein', name: 'beIN SPORTS', sub: 'قنوات beIN مرتبة فقط', icon: '🟣', color: '#7c3aed', sourceUrl: 'https://iptv-org.github.io/iptv/categories/sports.m3u' },
  { id: 'sports', name: 'الرياضة', sub: 'بث رياضي مفتوح', icon: '⚽', color: '#e50914', sourceUrl: 'https://iptv-org.github.io/iptv/categories/sports.m3u' },
  { id: 'arabic', name: 'القنوات العربية', sub: 'عربية متنوعة', icon: '🌍', color: '#10b981', sourceUrl: 'https://iptv-org.github.io/iptv/languages/ara.m3u' },
  { id: 'egypt', name: 'القنوات المصرية', sub: 'قنوات مصر المباشرة', icon: '🇪🇬', color: '#f59e0b', sourceUrl: 'https://iptv-org.github.io/iptv/countries/eg.m3u' },
  { id: 'news', name: 'الأخبار', sub: 'تغطية لحظية', icon: '📰', color: '#3b82f6', sourceUrl: 'https://iptv-org.github.io/iptv/categories/news.m3u' },
  { id: 'movies', name: 'الأفلام والمسلسلات', sub: 'سينما ودراما', icon: '🎬', color: '#a855f7', sourceUrl: 'https://iptv-org.github.io/iptv/categories/movies.m3u' },
  { id: 'entertainment', name: 'الترفيه', sub: 'برامج ومنوعات', icon: '🎭', color: '#ec4899', sourceUrl: 'https://iptv-org.github.io/iptv/categories/entertainment.m3u' },
  { id: 'kids', name: 'الأطفال', sub: 'كرتون وتعليم', icon: '🧸', color: '#06b6d4', sourceUrl: 'https://iptv-org.github.io/iptv/categories/kids.m3u' },
  { id: 'documentary', name: 'الوثائقية', sub: 'علوم وطبيعة', icon: '🌐', color: '#22c55e', sourceUrl: 'https://iptv-org.github.io/iptv/categories/documentary.m3u' },
  { id: 'custom', name: 'قنواتي المخصصة', sub: 'قوائم M3U وإضافاتك', icon: '⭐', color: '#f97316', sourceUrl: null }
];

// One-click legal open-source playlist presets (iptv-org)
const PLAYLIST_PRESETS = [
  { id: 'preset_sports', name: 'الرياضة العالمية و beIN (iptv-org)', category: 'sports', url: 'https://iptv-org.github.io/iptv/categories/sports.m3u' },
  { id: 'preset_eg', name: 'قنوات مصر (iptv-org)', category: 'egypt', url: 'https://iptv-org.github.io/iptv/countries/eg.m3u' },
  { id: 'preset_ara', name: 'القنوات العربية (iptv-org)', category: 'arabic', url: 'https://iptv-org.github.io/iptv/languages/ara.m3u' },
  { id: 'preset_news', name: 'الأخبار (iptv-org)', category: 'news', url: 'https://iptv-org.github.io/iptv/categories/news.m3u' },
  { id: 'preset_movies', name: 'الأفلام (iptv-org)', category: 'movies', url: 'https://iptv-org.github.io/iptv/categories/movies.m3u' },
  { id: 'preset_kids', name: 'الأطفال (iptv-org)', category: 'kids', url: 'https://iptv-org.github.io/iptv/categories/kids.m3u' },
  { id: 'preset_doc', name: 'الوثائقية (iptv-org)', category: 'documentary', url: 'https://iptv-org.github.io/iptv/categories/documentary.m3u' }
];

// Real public CORS-friendly football leagues (ESPN public scoreboard API, no key required)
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

function pad2(n) {
  return String(n).padStart(2, '0');
}

function getLocalYYYYMMDD(dateObj = new Date()) {
  return `${dateObj.getFullYear()}${pad2(dateObj.getMonth() + 1)}${pad2(dateObj.getDate())}`;
}

function formatKickoffLocal(isoDate) {
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return '--:--';
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  } catch {
    return '--:--';
  }
}

function translateMatchClock(statusObj) {
  if (!statusObj || !statusObj.type) return '';
  const name = statusObj.type.name || '';
  const detail = (statusObj.type.shortDetail || statusObj.type.detail || '').trim();
  if (name === 'STATUS_HALFTIME' || /halftime|ht/i.test(detail)) return 'استراحة';
  if (statusObj.displayClock && statusObj.displayClock !== "0'") {
    return statusObj.displayClock;
  }
  return detail.replace(/['’]/g, "'");
}

// ---------------- beIN SPORTS Detection & Natural Ordering ----------------
function isBeinChannel(ch) {
  const name = `${ch && ch.name ? ch.name : ''}`;
  return /\bbe\s*in\b/i.test(name);
}

/**
 * Classifies a beIN channel into a strict region/language bucket so Arabic ALWAYS comes first:
 *   0 = العربية / MENA (default when no foreign region tag is present)
 *   1 = English
 *   2 = France
 *   3 = Turk / Türkiye
 *   4 = Other regions (US, ES, Asia, AU, ID, TH, PH, HK, MY, SG, NZ, CA, etc.)
 */
function getBeinRegion(ch) {
  const n = (ch && ch.name ? ch.name : '').toLowerCase();
  const c = (ch && ch.country ? ch.country : '').toLowerCase();

  // Explicit foreign region indicators in channel name or tvg-country
  if (/\b(turk|turkiye|turkey|türkiye|tr\b|haber)\b/i.test(n) || c === 'tr') return { key: 'tr', rank: 3, label: '🇹🇷 beIN SPORTS Turk' };
  if (/\b(france|french|fr\b)\b/i.test(n) || c === 'fr') return { key: 'fr', rank: 2, label: '🇫🇷 beIN SPORTS France' };
  if (/\b(english|en\b)\b/i.test(n) || ['gb', 'uk'].includes(c)) return { key: 'en', rank: 1, label: '🇬🇧 beIN SPORTS English' };
  if (
    /\b(usa|us\b|esp|español|spanish|noroeste|asia|thailand|thai|indonesia|philippines|malaysia|singapore|hong\s*kong|australia|aus|new\s*zealand|nz\b|canada|ca\b|la\b|en\s*español|box\s*office|series|movies|gurme|iz)\b/i.test(n) ||
    ['us', 'es', 'th', 'id', 'ph', 'my', 'sg', 'hk', 'au', 'nz', 'ca', 'mx'].includes(c)
  ) {
    return { key: 'other', rank: 4, label: '🌍 beIN SPORTS دولية وأخرى' };
  }

  return { key: 'ar', rank: 0, label: '🟣 beIN SPORTS العربية (الأولى)' };
}

/**
 * Inside each region bucket, strictly orders:
 *   0 = News
 *   1 = Main / Global / FTA / HD (unnumbered)
 *   2 = Numbered channels: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10...
 *   3 = Xtra / Extra (1, 2, 3...)
 *   4 = Premium (1, 2, 3...)
 *   5 = Max (1, 2, 3...)
 *   6 = Everything else
 */
function getBeinSortKey(ch) {
  const name = ch && ch.name ? ch.name : '';
  const n = name.toLowerCase();
  const region = getBeinRegion(ch);

  // Strip resolution tokens like 1080p/720p/4K before extracting channel number!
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

// ---------------- Safe Storage Helpers ----------------
function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// ---------------- M3U / M3U8 Parser ----------------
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
  const g = (group || '').toLowerCase();
  if (/sport|football|soccer|رياض|كرة/.test(g)) return 'sports';
  if (/news|أخبار|اخبار/.test(g)) return 'news';
  if (/movie|cinema|film|series|drama|أفلام|افلام|مسلسلات|دراما/.test(g)) return 'movies';
  if (/kid|cartoon|anim|أطفال|اطفال|كرتون/.test(g)) return 'kids';
  if (/doc|science|nature|وثائق/.test(g)) return 'documentary';
  if (/entertain|music|general|ترفيه|منوعات|موسيقى/.test(g)) return 'entertainment';
  return fallback || 'custom';
}

function isValidStreamUrl(url) {
  return /^https?:\/\/.+/i.test(url);
}

function detectQualityTag(text) {
  const s = String(text || '');
  const m = s.match(/\b(2160p|4k|1080p|720p|576p|480p|360p|240p|fhd|uhd|hd|sd)\b/i);
  return m ? m[1].toUpperCase().replace('P', 'p') : '';
}

function makeServerLabel(index, name, url) {
  const q = detectQualityTag(name) || detectQualityTag(url);
  return q ? `سيرفر ${index} (${q})` : `سيرفر ${index}`;
}

/**
 * Parses M3U text into channel objects grouped with multiple servers when duplicate names appear.
 */
function parseM3U(text, options = {}) {
  const {
    fallbackCategory = 'custom',
    sourceId = 'manual',
    autoCategorize = false,
    maxChannels = 800
  } = options;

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
      const logo = parseAttr(line, 'tvg-logo');
      const group = parseAttr(line, 'group-title');
      const country = parseAttr(line, 'tvg-country');
      pendingMeta = { name: cleanName, logo, group, country };
    } else if (!line.startsWith('#') && isValidStreamUrl(line)) {
      const meta = pendingMeta || { name: `بث ${map.size + 1}`, logo: '', group: '', country: '' };
      pendingMeta = null;

      const cat = autoCategorize ? guessCategoryFromGroup(meta.group, meta.name, fallbackCategory) : fallbackCategory;
      const baseKey = normalizeChannelKey(meta.name) || line;
      const mapKey = `${cat}:${baseKey}`;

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
      } else if (map.size < maxChannels) {
        const id = `${sourceId}_${map.size}_${baseKey.slice(0, 16)}`;
        map.set(mapKey, {
          id,
          name: meta.name,
          category: cat,
          country: meta.country || '',
          logo: /^https?:\/\//i.test(meta.logo) ? meta.logo : '',
          group: meta.group || '',
          isLive: true,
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

// ---------------- Data Store Object ----------------
const DataStore = {
  categories: BASE_CATEGORIES,
  presets: PLAYLIST_PRESETS,
  publicChannelsByCat: {}, // { catId: Channel[] }
  customChannels: loadJSON(STORAGE_KEYS.customChannels, []),
  playlists: loadJSON(STORAGE_KEYS.playlists, []),
  liveMatches: loadJSON(STORAGE_KEYS.cachedMatches, []),
  customMatches: loadJSON(STORAGE_KEYS.customMatches, []),
  matchPins: loadJSON(STORAGE_KEYS.matchChannelPins, {}),
  favorites: loadJSON(STORAGE_KEYS.favorites, []),
  recent: loadJSON(STORAGE_KEYS.recent, []),
  matchesLoading: false,
  matchesError: '',
  settings: Object.assign(
    {
      theme: 'dark',
      autoFailover: true,
      prefer480p: false,
      httpsProxyUrl: DEFAULT_HTTPS_PROXY_URL,
      apiUrl: '',
      updateUrl: 'https://medhattfathy.github.io/medhat-tv/version.json',
      lastSync: 0,
      lastMatchesSync: 0
    },
    loadJSON(STORAGE_KEYS.settings, {})
  ),

  get matches() {
    // Combine user-added matches + real ESPN live/today matches (live first, then upcoming, then ended)
    const rank = { live: 0, upcoming: 1, ended: 2 };
    const combined = [...this.customMatches, ...this.liveMatches];
    return combined.sort((a, b) => {
      const ra = rank[a.status] ?? 3;
      const rb = rank[b.status] ?? 3;
      if (ra !== rb) return ra - rb;
      return (a.kickoffMs || 0) - (b.kickoffMs || 0);
    });
  },

  init() {
    const cached = loadJSON(STORAGE_KEYS.cachedStreams, {});
    if (cached && typeof cached === 'object') {
      this.publicChannelsByCat = cached;
    }
    // Remove any legacy demo IDs from favorites/recent if present
    this.favorites = this.favorites.filter((id) => !String(id).startsWith('demo_'));
    this.recent = this.recent.filter((id) => !String(id).startsWith('demo_'));
    // Auto-fill default Cloudflare HTTPS Proxy for existing visitors who had empty proxy saved
    if (!this.settings.httpsProxyUrl) {
      this.settings.httpsProxyUrl = DEFAULT_HTTPS_PROXY_URL;
    }
    if (!this.settings.updateUrl) {
      this.settings.updateUrl = 'https://medhattfathy.github.io/medhat-tv/version.json';
    }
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
  saveCachedMatches() { saveJSON(STORAGE_KEYS.cachedMatches, this.liveMatches); },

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
    const chId = this.matchPins && this.matchPins[matchId];
    return chId ? this.getChannelById(chId) : null;
  },
  saveCachedStreams() { saveJSON(STORAGE_KEYS.cachedStreams, this.publicChannelsByCat); },

  /** Returns all real channels (custom + public iptv-org cached — zero demo channels!) */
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

    pushList(this.customChannels);
    Object.values(this.publicChannelsByCat).forEach(pushList);
    return out;
  },

  /** Returns strictly beIN SPORTS channels, deduplicated & naturally sorted */
  getBeinChannels() {
    const all = this.getAllChannels().filter(isBeinChannel);
    const merged = new Map();

    for (const ch of all) {
      const key = normalizeChannelKey(ch.name) || ch.id;
      if (merged.has(key)) {
        const existing = merged.get(key);
        for (const s of ch.servers || []) {
          if (!existing.servers.some((es) => es.url === s.url) && existing.servers.length < 6) {
            existing.servers.push({ label: `سيرفر ${existing.servers.length + 1}`, url: s.url });
          }
        }
        if (!existing.logo && ch.logo) existing.logo = ch.logo;
      } else {
        merged.set(key, {
          ...ch,
          servers: [...(ch.servers || [])]
        });
      }
    }

    return sortBeinChannels(Array.from(merged.values()));
  },

  getChannelsByCategory(catId) {
    if (catId === 'bein') {
      return this.getBeinChannels();
    }
    if (catId === 'custom') {
      return [...this.customChannels];
    }
    const result = [];
    const seen = new Set();

    const add = (list) => {
      if (!Array.isArray(list)) return;
      for (const ch of list) {
        if (ch.category === catId && !seen.has(ch.id)) {
          seen.add(ch.id);
          result.push(ch);
        }
      }
    };

    add(this.customChannels);
    add(this.publicChannelsByCat[catId] || []);
    return result;
  },

  getChannelById(id) {
    return this.getAllChannels().find((c) => c.id === id) || null;
  },

  getCategoryById(id) {
    return this.categories.find((c) => c.id === id) || this.categories[0];
  },

  isFavorite(channelId) {
    return this.favorites.includes(channelId);
  },

  toggleFavorite(channelId) {
    const idx = this.favorites.indexOf(channelId);
    if (idx === -1) {
      this.favorites.unshift(channelId);
      this.saveFavorites();
      return true;
    } else {
      this.favorites.splice(idx, 1);
      this.saveFavorites();
      return false;
    }
  },

  recordRecent(channelId) {
    this.recent = [channelId, ...this.recent.filter((id) => id !== channelId)].slice(0, 12);
    this.saveRecent();
  },

  getFavoriteChannels() {
    return this.favorites.map((id) => this.getChannelById(id)).filter(Boolean);
  },

  getRecentChannels() {
    return this.recent.map((id) => this.getChannelById(id)).filter(Boolean);
  },

  addCustomChannel(channel) {
    this.customChannels.unshift(channel);
    this.saveCustomChannels();
  },

  deleteCustomChannel(channelId) {
    this.customChannels = this.customChannels.filter((c) => c.id !== channelId);
    this.favorites = this.favorites.filter((id) => id !== channelId);
    this.saveCustomChannels();
    this.saveFavorites();
  },

  /** Fetch one open-source iptv-org category playlist (cached per category) */
  async fetchCategoryPlaylist(catId, force = false) {
    if (catId === 'bein') {
      await Promise.allSettled([
        this.fetchCategoryPlaylist('sports', force),
        this.fetchCategoryPlaylist('arabic', force)
      ]);
      return this.getBeinChannels();
    }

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
    const maxCh = catId === 'sports' || catId === 'arabic' ? 600 : 250;
    const parsed = parseM3U(text, {
      fallbackCategory: catId,
      sourceId: `pub_${catId}`,
      autoCategorize: false,
      maxChannels: maxCh
    });

    this.publicChannelsByCat[catId] = parsed;
    this.settings.lastSync = Date.now();
    this.saveCachedStreams();
    this.saveSettings();
    return this.getChannelsByCategory(catId);
  },

  /** Fetch REAL today's & live football matches from ESPN public CORS-friendly scoreboard API */
  async fetchRealMatches(force = false) {
    const age = Date.now() - (this.settings.lastMatchesSync || 0);
    if (!force && this.liveMatches.length > 0 && age < 60 * 1000) {
      return this.matches;
    }

    this.matchesLoading = true;
    this.matchesError = '';
    const todayStr = getLocalYYYYMMDD();
    const collected = [];
    const seenIds = new Set();

    const results = await Promise.allSettled(
      SOCCER_LEAGUES.map(async (lg) => {
        const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.slug}/scoreboard?dates=${todayStr}`;
        const res = await fetch(url);
        if (!res.ok) return [];
        const data = await res.json();
        const events = Array.isArray(data.events) ? data.events : [];
        return events.map((ev) => ({ ev, leagueName: lg.name, slug: lg.slug }));
      })
    );

    for (const r of results) {
      if (r.status !== 'fulfilled' || !Array.isArray(r.value)) continue;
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
            if (b && Array.isArray(b.names)) {
              for (const nm of b.names) {
                if (nm && !bNames.includes(nm)) bNames.push(nm);
              }
            }
          }
        }
        if (Array.isArray(comp.geoBroadcasts)) {
          for (const gb of comp.geoBroadcasts) {
            const sn = gb && gb.media && (gb.media.shortName || gb.media.name);
            if (sn && !bNames.includes(sn)) bNames.push(sn);
          }
        }
        const broadcastName = bNames.length ? bNames[0] : 'غير محددة';

        const parseColor = (c, fallback) => (c && /^[0-9a-f]{6}$/i.test(c) ? `#${c}` : fallback);

        collected.push({
          id: `espn_${ev.id}`,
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
          channelName: broadcastName,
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
      // Online and responded cleanly, simply no matches scheduled today in those leagues
      this.liveMatches = [];
      this.settings.lastMatchesSync = Date.now();
      this.saveCachedMatches();
      this.saveSettings();
    }
    return this.matches;
  },

  /** Import a user-supplied M3U URL into custom channels + saved playlists */
  async importPlaylistUrl({ name, url, category = 'custom', autoCategorize = false }) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`فشل تحميل القائمة (HTTP ${res.status})`);
    const text = await res.text();
    const sourceId = `pl_${Date.now()}`;
    const parsed = parseM3U(text, {
      fallbackCategory: category,
      sourceId,
      autoCategorize,
      maxChannels: 800
    });

    if (!parsed.length) {
      throw new Error('لم يتم العثور على قنوات صالحة داخل هذه القائمة');
    }

    const existingPl = this.playlists.find((p) => p.url === url);
    if (existingPl) {
      this.customChannels = this.customChannels.filter((c) => c.sourceId !== existingPl.id);
      this.playlists = this.playlists.filter((p) => p.id !== existingPl.id);
    }

    this.playlists.unshift({
      id: sourceId,
      name: name || 'قائمة M3U',
      url,
      category,
      count: parsed.length,
      updatedAt: Date.now()
    });
    this.customChannels = [...parsed, ...this.customChannels];
    this.savePlaylists();
    this.saveCustomChannels();
    return parsed.length;
  },

  /** Import raw M3U text (file upload or pasted text) */
  importRawM3U({ name, text, category = 'custom', autoCategorize = false }) {
    const sourceId = `raw_${Date.now()}`;
    const parsed = parseM3U(text, {
      fallbackCategory: category,
      sourceId,
      autoCategorize,
      maxChannels: 800
    });
    if (!parsed.length) {
      throw new Error('النص لا يحتوي على روابط بث صالحة (http/https)');
    }
    this.playlists.unshift({
      id: sourceId,
      name: name || 'قائمة محلية',
      url: 'ملف محلي / نص مباشر',
      category,
      count: parsed.length,
      updatedAt: Date.now()
    });
    this.customChannels = [...parsed, ...this.customChannels];
    this.savePlaylists();
    this.saveCustomChannels();
    return parsed.length;
  },

  deletePlaylist(playlistId) {
    this.playlists = this.playlists.filter((p) => p.id !== playlistId);
    this.customChannels = this.customChannels.filter((c) => c.sourceId !== playlistId);
    this.savePlaylists();
    this.saveCustomChannels();
  },

  async syncCustomApi(apiUrl) {
    const res = await fetch(apiUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    let chCount = 0;
    let mCount = 0;

    if (Array.isArray(data.channels)) {
      const normalized = data.channels
        .filter((c) => c && c.name && (c.url || (Array.isArray(c.servers) && c.servers.length)))
        .map((c, idx) => ({
          id: c.id || `api_${idx}_${Date.now()}`,
          name: String(c.name),
          category: c.category || 'custom',
          country: c.country || '',
          logo: c.logo || '',
          group: c.group || 'API',
          isLive: c.isLive !== false,
          sourceId: 'custom_api',
          servers: Array.isArray(c.servers) && c.servers.length
            ? c.servers
            : [{ label: 'سيرفر 1', url: String(c.url) }]
        }));
      this.customChannels = [
        ...normalized,
        ...this.customChannels.filter((c) => c.sourceId !== 'custom_api')
      ];
      this.saveCustomChannels();
      chCount = normalized.length;
    }

    if (Array.isArray(data.matches)) {
      this.customMatches = data.matches;
      this.saveCustomMatches();
      mCount = data.matches.length;
    }

    this.settings.apiUrl = apiUrl;
    this.saveSettings();
    return { chCount, mCount };
  },

  addMatch(match) {
    this.customMatches.unshift(match);
    this.saveCustomMatches();
  },

  deleteMatch(matchId) {
    this.customMatches = this.customMatches.filter((m) => m.id !== matchId);
    this.saveCustomMatches();
  },

  exportBackup() {
    return {
      app: 'Medhat TV',
      version: 2,
      exportedAt: new Date().toISOString(),
      favorites: this.favorites,
      customChannels: this.customChannels,
      playlists: this.playlists,
      customMatches: this.customMatches,
      settings: this.settings
    };
  },

  importBackup(obj) {
    if (!obj || typeof obj !== 'object') throw new Error('ملف غير صالح');
    if (Array.isArray(obj.favorites)) { this.favorites = obj.favorites; this.saveFavorites(); }
    if (Array.isArray(obj.customChannels)) { this.customChannels = obj.customChannels; this.saveCustomChannels(); }
    if (Array.isArray(obj.playlists)) { this.playlists = obj.playlists; this.savePlaylists(); }
    if (Array.isArray(obj.customMatches)) { this.customMatches = obj.customMatches; this.saveCustomMatches(); }
    if (Array.isArray(obj.matches)) { this.customMatches = obj.matches; this.saveCustomMatches(); }
    if (obj.settings && typeof obj.settings === 'object') {
      this.settings = Object.assign(this.settings, obj.settings);
      this.saveSettings();
    }
  }
};

window.APP_VERSION = APP_VERSION;
window.APP_VERSION_CODE = APP_VERSION_CODE;
window.DataStore = DataStore;
window.parseM3U = parseM3U;
window.isBeinChannel = isBeinChannel;
window.sortBeinChannels = sortBeinChannels;
window.groupBeinChannels = groupBeinChannels;
window.getBeinRegion = getBeinRegion;

// ---------------- Smart Match → Exact Broadcaster Channel Matcher ----------------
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

const BEIN_COVERED_LEAGUES = new Set([
  'eng.1', 'esp.1', 'uefa.champions', 'uefa.europa', 'fra.1', 'caf.champions'
]);

function isBeinLeagueMatch(match) {
  if (!match) return false;
  if (match.leagueSlug && BEIN_COVERED_LEAGUES.has(match.leagueSlug)) return true;
  const lg = (match.league || '').toLowerCase();
  return /إنجليزي|إسباني|فرنسي|أبطال أوروبا|الدوري الأوروبي|أبطال إفريقيا|premier|la liga|champions|ligue 1/.test(lg);
}

function getPlayableBeinPool() {
  const beinAll = DataStore.getBeinChannels();
  // Keep strictly numbered / sports beIN channels (exclude News and Drama/Movies)
  const numberedAr = beinAll.filter((ch) => {
    const n = (ch.name || '').toLowerCase();
    const reg = getBeinRegion(ch);
    const isNonSport = /\b(news|drama|movie|movies|cinema|series|box\s*office|entertainment|gourmet|gurme|iz)\b/i.test(n);
    return reg.rank === 0 && !isNonSport;
  });
  if (numberedAr.length) return numberedAr;

  const anySport = beinAll.filter((ch) => !/\b(news|drama|movie|movies|cinema|series|box\s*office)\b/i.test(ch.name || ''));
  return anySport.length ? anySport : beinAll;
}

/**
 * Honest, ZERO-GUESSWORK match channel resolver:
 *   1. User-pinned channel for this exact match (saved in localStorage)
 *   2. Exact matching Arabic beIN SPORTS channel (ONLY if broadcaster name explicitly names it)
 *   3. Exact matching foreign beIN SPORTS channel (ONLY if explicitly named)
 *   4. Exact matching foreign broadcaster channel (e.g. USA Network, NBC Sports, ESPN, Fox Sports...)
 *   5. null → opens the fast 1-tap picker modal with beIN 1..8 + foreign options (and pins user's choice!)
 */
function findChannelForMatch(match) {
  if (!match) return null;

  // 1. User-pinned channel for this exact match ALWAYS wins!
  const pinned = DataStore.getPinnedChannel(match.id);
  if (pinned) return pinned;

  const allChannels = DataStore.getAllChannels();
  const names = Array.isArray(match.broadcasts) && match.broadcasts.length
    ? match.broadcasts
    : (match.channelName ? [match.channelName] : []);

  let bestBein = null;
  let bestBeinScore = 0;
  let bestForeign = null;
  let bestForeignScore = 0;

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
          if (score > bestBeinScore) {
            bestBeinScore = score;
            bestBein = ch;
          }
        } else {
          if (score > bestForeignScore) {
            bestForeignScore = score;
            bestForeign = ch;
          }
        }
      }
    }
  }

  // Exact explicit beIN match first, then exact foreign broadcaster match — NEVER guess a random beIN number!
  return bestBein || bestForeign || null;
}
window.findChannelForMatch = findChannelForMatch;
window.getPlayableBeinPool = getPlayableBeinPool;
