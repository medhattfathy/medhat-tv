/* =====================================================================
   Medhat TV — SPA Router, Views & Interactions
   ===================================================================== */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
window.escapeHtml = escapeHtml;

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 0.22s ease';
    setTimeout(() => el.remove(), 240);
  }, 2800);
}
window.showToast = showToast;

const App = {
  route: 'live',
  activeCategory: null,
  matchFilter: 'all',
  searchQuery: '',
  deferredInstallPrompt: null,
  isSyncingCat: {},

  init() {
    DataStore.init();
    // Allow sharing a pre-configured HTTPS Proxy via ?proxy=https://...
    try {
      const sp = new URLSearchParams(location.search);
      const qProxy = sp.get('proxy');
      if (qProxy && /^https:\/\//i.test(qProxy)) {
        DataStore.settings.httpsProxyUrl = qProxy.trim();
        DataStore.saveSettings();
      }
    } catch {}
    this.applyTheme(DataStore.settings.theme);
    this.applyTvMode(Boolean(DataStore.settings.tvMode));

    MedhatPlayer.init();
    MedhatPlayer.onFavChange = () => {
      if (this.route === 'favorites' || this.route === 'category' || this.route === 'live' || this.route === 'search') {
        this.renderCurrentRoute();
      }
    };

    this.bindGlobalEvents();
    this.registerServiceWorker();
    this.updateLiveMatchBadge();
    this.updateDrawerStats();
    this.updateOnlineStatus();

    // Handle initial hash route
    this.parseHashRoute();
    this.renderCurrentRoute();

    // Background-warm real public playlists + Arab feeds + REAL today's live matches + Admin config
    this.warmPublicPlaylists();

    // Auto-check for app updates every time the user opens Medhat TV
    setTimeout(() => this.checkForUpdates(false), 1800);

    // 1-second live countdown & 10-minute match reminder loop
    this.firedReminders = new Set();
    setInterval(() => this.tickCountdownsAndReminders(), 1000);

    // Auto-refresh live match scores every 60s when online
    setInterval(() => {
      if (!navigator.onLine) return;
      DataStore.fetchRealMatches(true).then(() => {
        this.updateLiveMatchBadge();
        if (this.route === 'matches' || this.route === 'live') {
          this.renderCurrentRoute();
        }
      }).catch(() => {});
    }, 60000);

    // Hide splash smoothly
    setTimeout(() => {
      const splash = document.getElementById('splashScreen');
      if (splash) {
        splash.classList.add('fade-out');
        setTimeout(() => splash.remove(), 450);
      }
    }, 650);
  },

  registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  },

  async warmPublicPlaylists() {
    if (!navigator.onLine) return;
    try {
      await Promise.allSettled([
        DataStore.fetchAdminConfig().then((cfg) => this.applyRemoteAdminExtras(cfg)),
        DataStore.fetchCategoryPlaylist('sports', false),
        DataStore.fetchCategoryPlaylist('arabic', false),
        DataStore.fetchCategoryPlaylist('egypt', false),
        DataStore.fetchCategoryPlaylist('movies', false),
        DataStore.fetchCategoryPlaylist('kids', false),
        DataStore.fetchRealMatches(false)
      ]);
      DataStore.fetchExtraArabicFeeds(false).then(() => {
        this.updateDrawerStats();
        if (this.route === 'category' || this.route === 'live') this.renderCurrentRoute();
      }).catch(() => {});
      this.updateLiveMatchBadge();
      this.updateDrawerStats();
      if (this.route === 'live' || this.route === 'category' || this.route === 'matches') {
        this.renderCurrentRoute();
      }
    } catch {}
  },

  applyRemoteAdminExtras(cfg) {
    if (!cfg) return;
    const ab = document.getElementById('announcementBanner');
    const at = document.getElementById('announcementText');
    if (ab && at && cfg.announcement && cfg.announcement.enabled && cfg.announcement.text) {
      at.textContent = cfg.announcement.text;
      ab.classList.remove('hidden');
    } else if (ab) {
      ab.classList.add('hidden');
    }
    if (cfg.updateInfo && Number(cfg.updateInfo.versionCode || 0) > APP_VERSION_CODE) {
      this.pendingUpdateInfo = cfg.updateInfo;
      const banner = document.getElementById('updateBanner');
      const txt = document.getElementById('updateBannerText');
      if (banner && txt) {
        txt.textContent = '🔔 يتوفر تحديث جديد v' + (cfg.updateInfo.version || cfg.updateInfo.versionCode) + ' — حدّث الآن!';
        banner.classList.remove('hidden');
      }
      this.showUpdateModal(cfg.updateInfo);
    }
  },

  tickCountdownsAndReminders() {
    document.querySelectorAll('[data-countdown-ms]').forEach((el) => {
      const ms = Number(el.dataset.countdownMs || 0);
      if (ms > 0) el.textContent = '⏳ ' + formatCountdown(ms);
    });
    const now = Date.now();
    for (const m of DataStore.matches) {
      if (!DataStore.hasReminder(m.id) || this.firedReminders.has(m.id)) continue;
      const diffMin = (m.kickoffMs - now) / 60000;
      if (diffMin <= 10 && diffMin > -5) {
        this.firedReminders.add(m.id);
        const msg = '⚽ المباراة ستبدأ قريباً: ' + m.home.name + ' × ' + m.away.name + ' (' + m.time + ')';
        showToast(msg, 'success');
        if ('Notification' in window && Notification.permission === 'granted') {
          try { new Notification('Medhat TV — تنبيه مباراة', { body: msg, icon: './icons/icon-192.png' }); } catch {}
        }
      }
    }
  },

  bindGlobalEvents() {
    const menuBtn = document.getElementById('menuBtn');
    const backBtn = document.getElementById('backBtn');
    const drawerCloseBtn = document.getElementById('drawerCloseBtn');
    const drawerBackdrop = document.getElementById('drawerBackdrop');
    const headerBrandBtn = document.getElementById('headerBrandBtn');
    const headerTvModeBtn = document.getElementById('headerTvModeBtn');
    if (headerTvModeBtn) {
      headerTvModeBtn.addEventListener('click', () => {
        const next = !DataStore.settings.tvMode;
        DataStore.settings.tvMode = next;
        DataStore.saveSettings();
        this.applyTvMode(next);
        showToast(next ? 'تم تفعيل وضع شاشة التلفزيون (استخدم الأسهم وOK)' : 'تم إغلاق وضع التلفزيون', next ? 'success' : 'info');
      });
    }
    const headerSearchBtn = document.getElementById('headerSearchBtn');
    const headerRefreshBtn = document.getElementById('headerRefreshBtn');
    const headerAddBtn = document.getElementById('headerAddBtn');
    const drawerThemeBtn = document.getElementById('drawerThemeBtn');
    const drawerShareBtn = document.getElementById('drawerShareBtn');
    const drawerInstallBtn = document.getElementById('drawerInstallBtn');
    const modalBackdrop = document.getElementById('modalBackdrop');
    const modalCloseBtn = document.getElementById('modalCloseBtn');

    menuBtn.addEventListener('click', () => this.openDrawer());
    backBtn.addEventListener('click', () => this.navigate('live'));
    drawerCloseBtn.addEventListener('click', () => this.closeDrawer());
    drawerBackdrop.addEventListener('click', () => this.closeDrawer());

    headerBrandBtn.addEventListener('click', () => this.navigate('live'));
    headerSearchBtn.addEventListener('click', () => this.navigate('search'));
    headerAddBtn.addEventListener('click', () => this.openAddChannelModal());
    headerRefreshBtn.addEventListener('click', () => this.refreshActiveContent(headerRefreshBtn));

    // All nav buttons (drawer, desktop, bottom)
    document.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.closeDrawer();
        this.navigate(btn.dataset.route);
      });
    });

    drawerThemeBtn.addEventListener('click', () => {
      const next = DataStore.settings.theme === 'dark' ? 'light' : 'dark';
      this.applyTheme(next);
      DataStore.settings.theme = next;
      DataStore.saveSettings();
      this.closeDrawer();
    });

    drawerShareBtn.addEventListener('click', async () => {
      this.closeDrawer();
      const shareData = {
        title: 'Medhat TV',
        text: 'تطبيق Medhat TV للبث المباشر وجدول المباريات مع مشغل فيديو مدمج',
        url: location.href
      };
      if (navigator.share) {
        try { await navigator.share(shareData); } catch {}
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(location.href).catch(() => {});
        showToast('تم نسخ رابط التطبيق للمشاركة', 'success');
      }
    });

    window.addEventListener('beforeinstallprompt', (ev) => {
      ev.preventDefault();
      this.deferredInstallPrompt = ev;
      drawerInstallBtn.classList.remove('hidden');
    });

    drawerInstallBtn.addEventListener('click', async () => {
      if (!this.deferredInstallPrompt) return;
      this.deferredInstallPrompt.prompt();
      const res = await this.deferredInstallPrompt.userChoice;
      if (res.outcome === 'accepted') showToast('جاري تثبيت Medhat TV...', 'success');
      this.deferredInstallPrompt = null;
      drawerInstallBtn.classList.add('hidden');
      this.closeDrawer();
    });

    modalCloseBtn.addEventListener('click', () => this.closeModal());
    modalBackdrop.addEventListener('click', (ev) => {
      if (ev.target === modalBackdrop) this.closeModal();
    });

    const ubBtn = document.getElementById('updateBannerBtn');
    const ubClose = document.getElementById('updateBannerClose');
    if (ubBtn) {
      ubBtn.addEventListener('click', () => {
        if (this.pendingUpdateInfo) this.showUpdateModal(this.pendingUpdateInfo);
      });
    }
    if (ubClose) {
      ubClose.addEventListener('click', () => {
        document.getElementById('updateBanner').classList.add('hidden');
      });
    }
    const abClose = document.getElementById('announcementClose');
    if (abClose) {
      abClose.addEventListener('click', () => {
        document.getElementById('announcementBanner').classList.add('hidden');
      });
    }

    window.addEventListener('online', () => this.updateOnlineStatus());
    window.addEventListener('offline', () => this.updateOnlineStatus());
    window.addEventListener('popstate', (ev) => {
      if (MedhatPlayer._skipNextPop) {
        MedhatPlayer._skipNextPop = false;
        return;
      }
      if (MedhatPlayer.isOpen) {
        const stillPlayer = ev.state && ev.state.medhatOverlay === 'player';
        if (!stillPlayer) {
          if (document.fullscreenElement || document.webkitFullscreenElement || MedhatPlayer.isDesktopFs || MedhatPlayer.isMobileFs) {
            MedhatPlayer.handleBack();
            return;
          }
          MedhatPlayer.close({ fromPopstate: true });
          return;
        }
      }
    });
    window.addEventListener('hashchange', () => {
      if (MedhatPlayer.isOpen) {
        MedhatPlayer.close({ fromPopstate: true });
        return;
      }
      this.parseHashRoute();
      this.renderCurrentRoute();
    });
    window.addEventListener('keydown', (ev) => {
      this.handleSpatialNav(ev);
      const k = (ev.key || '').toLowerCase();
      if (!MedhatPlayer.isOpen && (k === 'escape' || k === 'goback' || k === 'browserback' || k === 'xf86back' || ev.keyCode === 461)) {
        if (this.handleBackButton()) {
          ev.preventDefault();
          return;
        }
      }
      if (ev.key === 'F11' && !MedhatPlayer.isOpen) {
        ev.preventDefault();
        if (window.pywebview && window.pywebview.api && window.pywebview.api.toggle_fullscreen) {
          window.pywebview.api.toggle_fullscreen().then((fs) => {
            MedhatPlayer.isDesktopFs = Boolean(fs);
          }).catch(() => {});
        } else if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      }
    });
  },

  handleBackButton() {
    if (MedhatPlayer && MedhatPlayer.isOpen) {
      return MedhatPlayer.handleBack();
    }
    const modal = document.getElementById('modalBackdrop');
    if (modal && !modal.classList.contains('hidden')) {
      this.closeModal();
      return true;
    }
    const drawer = document.getElementById('navDrawer');
    if (drawer && drawer.classList.contains('open')) {
      this.closeDrawer();
      return true;
    }
    if (this.route !== 'live') {
      this.navigate('live');
      return true;
    }
    return false;
  },

  updateOnlineStatus() {
    const banner = document.getElementById('offlineBanner');
    banner.classList.toggle('hidden', navigator.onLine);
  },

  applyTvMode(enabled) {
    document.documentElement.setAttribute('data-tv-mode', enabled ? 'on' : 'off');
    const btn = document.getElementById('headerTvModeBtn');
    if (btn) btn.classList.toggle('tv-active', Boolean(enabled));
  },

  handleSpatialNav(ev) {
    if (!DataStore.settings.tvMode || MedhatPlayer.isOpen) return;
    const tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const dirMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    const dir = dirMap[ev.key];
    if (!dir) return;

    const focusables = Array.from(
      document.querySelectorAll('button:not(.hidden), .cat-card, .channel-card, .ch-row-card, .vod-card, .match-card, [tabindex="0"]')
    ).filter((el) => {
      if (el.offsetParent === null) return false;
      const r = el.getBoundingClientRect();
      return r.width > 10 && r.height > 10;
    });
    if (!focusables.length) return;

    const cur = document.activeElement;
    if (!cur || !focusables.includes(cur)) {
      ev.preventDefault();
      focusables[0].focus();
      focusables[0].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }

    const cr = cur.getBoundingClientRect();
    const cx = cr.left + cr.width / 2;
    const cy = cr.top + cr.height / 2;
    let best = null;
    let bestScore = Infinity;

    for (const el of focusables) {
      if (el === cur) continue;
      const r = el.getBoundingClientRect();
      const ex = r.left + r.width / 2;
      const ey = r.top + r.height / 2;
      const dx = ex - cx;
      const dy = ey - cy;

      if (dir === 'up' && dy >= -8) continue;
      if (dir === 'down' && dy <= 8) continue;
      if (dir === 'left' && dx >= -8) continue;
      if (dir === 'right' && dx <= 8) continue;

      const primary = (dir === 'up' || dir === 'down') ? Math.abs(dy) : Math.abs(dx);
      const secondary = (dir === 'up' || dir === 'down') ? Math.abs(dx) : Math.abs(dy);
      const score = primary + secondary * 2.1;
      if (score < bestScore) { bestScore = score; best = el; }
    }

    if (best) {
      ev.preventDefault();
      best.focus();
      best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  },

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#0b0b10' : '#f3f4f8');
    const lbl = document.getElementById('drawerThemeLabel');
    if (lbl) lbl.textContent = theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي الأسود';
  },

  openDrawer() {
    document.getElementById('navDrawer').classList.add('open');
    document.getElementById('drawerBackdrop').classList.remove('hidden');
  },

  closeDrawer() {
    document.getElementById('navDrawer').classList.remove('open');
    document.getElementById('drawerBackdrop').classList.add('hidden');
  },

  openModal(title, bodyHtml) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    document.getElementById('modalBackdrop').classList.remove('hidden');
  },

  closeModal() {
    document.getElementById('modalBackdrop').classList.add('hidden');
    const closeBtn = document.getElementById('modalCloseBtn');
    if (closeBtn) closeBtn.style.visibility = 'visible';
  },

  parseHashRoute() {
    const hash = (location.hash || '#live').replace(/^#/, '');
    if (hash.startsWith('category/')) {
      this.route = 'category';
      this.activeCategory = hash.split('/')[1] || 'sports';
    } else if (['live', 'matches', 'search', 'favorites', 'import', 'settings'].includes(hash)) {
      this.route = hash;
      this.activeCategory = null;
    } else {
      this.route = 'live';
      this.activeCategory = null;
    }
  },

  navigate(route, param = null) {
    if (route && route.startsWith('category/')) {
      this.route = 'category';
      this.activeCategory = route.split('/')[1] || 'bein';
      location.hash = `category/${this.activeCategory}`;
    } else if (route === 'category' && param) {
      this.route = 'category';
      this.activeCategory = param;
      location.hash = `category/${param}`;
    } else {
      this.route = route;
      this.activeCategory = null;
      location.hash = route;
    }
    this.renderCurrentRoute();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  syncNavActive() {
    const effective = this.route === 'category'
      ? (this.activeCategory === 'bein' ? 'category/bein' : 'live')
      : this.route;
    document.querySelectorAll('[data-route]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.route === effective);
    });

    const isSub = this.route === 'category';
    document.getElementById('menuBtn').classList.toggle('hidden', isSub);
    document.getElementById('backBtn').classList.toggle('hidden', !isSub);

    const titles = {
      live: 'Medhat <span>TV</span>',
      matches: 'ماتشات النهاردة',
      search: 'دوّر',
      favorites: 'المفضلة',
      import: 'ضيف قوايمك',
      settings: 'تظبيطاتك'
    };
    const titleEl = document.getElementById('headerTitle');
    if (isSub) {
      const cat = DataStore.getCategoryById(this.activeCategory);
      titleEl.innerHTML = `${escapeHtml(cat.icon)} ${escapeHtml(cat.name)}`;
    } else {
      titleEl.innerHTML = titles[this.route] || 'Medhat <span>TV</span>';
    }
  },

  updateLiveMatchBadge() {
    const liveCount = DataStore.matches.filter((m) => m.status === 'live').length;
    const badge = document.getElementById('liveMatchBadge');
    badge.textContent = liveCount;
    badge.classList.toggle('hidden', liveCount === 0);
  },

  updateDrawerStats() {
    const el = document.getElementById('drawerStats');
    if (!el) return;
    const chTotal = DataStore.getAllChannels().length;
    const favTotal = DataStore.favorites.length;
    el.textContent = `${chTotal} قناة متاحة • ${favTotal} في المفضلة • ${DataStore.playlists.length} قائمة مخصصة`;
  },

  async refreshActiveContent(btn) {
    if (btn) btn.classList.add('spinning');
    try {
      if (this.route === 'category' && this.activeCategory) {
        await DataStore.fetchCategoryPlaylist(this.activeCategory, true);
        showToast('تم تحديث قنوات القسم بنجاح', 'success');
      } else if (this.route === 'matches') {
        await DataStore.fetchRealMatches(true);
        showToast('تم تحديث مباريات اليوم والمباشر بنجاح', 'success');
      } else {
        await Promise.allSettled([
          DataStore.fetchCategoryPlaylist('sports', true),
          DataStore.fetchCategoryPlaylist('arabic', true),
          DataStore.fetchCategoryPlaylist('egypt', true),
          DataStore.fetchRealMatches(true)
        ]);
        showToast('تم تحديث القنوات والمباريات بنجاح', 'success');
      }
      this.updateDrawerStats();
      this.renderCurrentRoute();
    } catch {
      showToast('تعذّر التحديث حالياً — تحقق من اتصال الإنترنت', 'error');
    } finally {
      if (btn) btn.classList.remove('spinning');
    }
  },

  renderCurrentRoute() {
    this.syncNavActive();
    this.updateLiveMatchBadge();
    this.updateDrawerStats();

    const main = document.getElementById('mainContent');
    switch (this.route) {
      case 'live':
        this.renderLiveHome(main);
        break;
      case 'category':
        this.renderCategoryView(main, this.activeCategory);
        break;
      case 'matches':
        this.renderMatchesView(main);
        break;
      case 'search':
        this.renderSearchView(main);
        break;
      case 'favorites':
        this.renderFavoritesView(main);
        break;
      case 'import':
        this.renderImportView(main);
        break;
      case 'settings':
        this.renderSettingsView(main);
        break;
      default:
        this.renderLiveHome(main);
    }
  },

  // ---------------- Reusable Card Renderers ----------------
  buildChannelCardHtml(ch, extraClass = '', orderNum = null) {
    const isFav = DataStore.isFavorite(ch.id);
    const monogram = escapeHtml((ch.name || 'TV').slice(0, 2).toUpperCase());
    const logoHtml = ch.logo
      ? `<img src="${escapeHtml(ch.logo)}" alt="${escapeHtml(ch.name)}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=&quot;ch-monogram&quot;>${monogram}</div>'">`
      : `<div class="ch-monogram">${monogram}</div>`;
    const srvCount = ch.servers ? ch.servers.length : 1;
    const isAr = isArabicChannel(ch);
    const health = DataStore.getChannelHealth(ch);
    const badgeHtml = orderNum !== null
      ? `<span class="ch-order-badge">#${orderNum}</span>`
      : (ch.isLive ? '<span class="ch-live-tag">LIVE</span>' : '');

    return `
      <div class="channel-card ${extraClass}" data-ch-id="${escapeHtml(ch.id)}" tabindex="0" role="button" aria-label="تشغيل ${escapeHtml(ch.name)}">
        ${badgeHtml}
        ${isAr ? '<span class="ar-badge">عربي</span>' : ''}
        ${health ? `<span class="health-dot ${health}" title="${health === 'ok' ? 'القناة شغالة' : 'متوقفة مؤقتاً'}"></span>` : ''}
        <button class="ch-fav-btn ${isFav ? 'active' : ''}" data-fav-id="${escapeHtml(ch.id)}" title="${isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}" aria-label="مفضلة">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
        <div class="ch-logo-box">${logoHtml}</div>
        <div class="ch-name" title="${escapeHtml(ch.name)}">${escapeHtml(ch.name)}</div>
        <div class="ch-meta">
          <span>${srvCount > 1 ? `${srvCount} سيرفرات` : (ch.country || 'HLS')}</span>
          ${ch.sourceId && !String(ch.sourceId).startsWith('pub_') ? `• <span>مخصص</span>` : ''}
        </div>
      </div>`;
  },

  bindChannelCards(container, list) {
    container.querySelectorAll('.channel-card').forEach((card) => {
      const playIt = () => {
        const ch = list.find((c) => c.id === card.dataset.chId) || DataStore.getChannelById(card.dataset.chId);
        if (ch) MedhatPlayer.open(ch, list);
      };
      card.addEventListener('click', (ev) => {
        if (ev.target.closest('.ch-fav-btn')) return;
        playIt();
      });
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          playIt();
        }
      });
    });

    container.querySelectorAll('.ch-fav-btn').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const id = btn.dataset.favId;
        const added = DataStore.toggleFavorite(id);
        btn.classList.toggle('active', added);
        this.updateDrawerStats();
        showToast(added ? 'اتضافت للمفضلة يا باشا ❤️' : 'اتشالت من المفضلة');
        if (this.route === 'favorites') this.renderCurrentRoute();
      });
    });
  },

  buildMatchCardHtml(m, extraClass = '') {
    const isLive = m.status === 'live';
    const isUpcoming = m.status === 'upcoming';
    const statusLabel = isLive
      ? `<span class="live-dot"></span> مباشر ${escapeHtml(m.minute || '')}`
      : isUpcoming
        ? `قادمة`
        : `انتهت`;
    const centerHtml = isUpcoming
      ? `<div class="match-time">${escapeHtml(m.time || '--:--')}</div>${m.kickoffMs > Date.now() ? `<div class="countdown-text" data-countdown-ms="${m.kickoffMs}">⏳ ${formatCountdown(m.kickoffMs)}</div>` : ''}`
      : `<div class="match-score">${escapeHtml(m.scoreAway ?? 0)} - ${escapeHtml(m.scoreHome ?? 0)}</div>`;

    const crestStyle = (team) =>
      `--crest-c1:${escapeHtml(team.c1 || '#334155')};--crest-c2:${escapeHtml(team.c2 || '#0f172a')};${team.darkText ? 'color:#0f172a;' : ''}`;
    const crestHtml = (team) => {
      const fallback = escapeHtml(team.short || 'FC');
      if (team.logo && /^https?:\/\//i.test(team.logo)) {
        return `<div class="team-crest has-logo"><img src="${escapeHtml(team.logo)}" alt="${escapeHtml(team.name)}" loading="lazy" onerror="this.parentElement.classList.remove('has-logo');this.parentElement.textContent='${fallback}'"></div>`;
      }
      return `<div class="team-crest" style="${crestStyle(team)}">${fallback}</div>`;
    };

    const pinnedCh = DataStore.getPinnedChannel(m.id);
    const hasRem = DataStore.hasReminder(m.id);
    const matchedCh = !m.streamUrl ? (pinnedCh || findChannelForMatch(m)) : null;
    const footerRight = m.streamUrl
      ? `<span class="match-avail-badge">▶ رابط مخصص</span>`
      : matchedCh
        ? `<span class="match-avail-badge">${pinnedCh ? '📌 ' : '▶ '}${escapeHtml(matchedCh.name)}</span>`
        : `<span class="match-unavail-badge">اختر القناة (beIN / أجنبي)</span>`;

    return `
      <div class="match-card ${isLive ? 'live' : ''} ${extraClass}" data-match-id="${escapeHtml(m.id)}" tabindex="0" role="button">
        <div class="match-league">
          <span>🏆 ${escapeHtml(m.league || 'مباراة')}</span>
          <span style="display:inline-flex;align-items:center;gap:5px">
            ${isUpcoming ? `<button class="match-mini-btn ${hasRem ? 'active' : ''}" data-remind-match="${escapeHtml(m.id)}" title="تنبيه قبل الماتش بـ 10 دقائق">${hasRem ? '🔔' : '🔕'}</button>` : ''}
            ${m.isReal ? `<button class="match-mini-btn" data-stats-match="${escapeHtml(m.id)}" title="تفاصيل وإحصائيات الماتش">📊</button>` : ''}
            <button class="match-pick-btn" data-pick-match="${escapeHtml(m.id)}" title="تغيير القناة">${pinnedCh ? 'تغيير' : 'قناة'}</button>
          </span>
        </div>
        <div class="match-body">
          <div class="team-col">
            ${crestHtml(m.home)}
            <div class="team-name">${escapeHtml(m.home.name)}</div>
          </div>
          <div class="match-center">
            ${centerHtml}
            <div class="status-badge ${escapeHtml(m.status)}">${statusLabel}</div>
          </div>
          <div class="team-col">
            ${crestHtml(m.away)}
            <div class="team-name">${escapeHtml(m.away.name)}</div>
          </div>
        </div>
        <div class="match-footer">
          <span class="match-ch-tag">📺 ${escapeHtml(m.channelName || 'قناة رياضية')}</span>
          ${footerRight}
        </div>
      </div>`;
  },

  bindMatchCards(container) {
    container.querySelectorAll('.match-card').forEach((card) => {
      card.addEventListener('click', (ev) => {
        const match = DataStore.matches.find((m) => m.id === card.dataset.matchId);
        if (!match) return;
        if (ev.target.closest('[data-pick-match]')) {
          ev.stopPropagation();
          this.openMatchChannelPicker(match);
          return;
        }
        if (ev.target.closest('[data-remind-match]')) {
          ev.stopPropagation();
          const on = DataStore.toggleReminder(match.id);
          if (on && 'Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().catch(() => {});
          }
          const btn = ev.target.closest('[data-remind-match]');
          btn.classList.toggle('active', on);
          btn.textContent = on ? '🔔' : '🔕';
          showToast(on ? '🔔 سننبهك قبل المباراة بـ 10 دقائق!' : 'تم إلغاء التنبيه', on ? 'success' : 'info');
          return;
        }
        if (ev.target.closest('[data-stats-match]')) {
          ev.stopPropagation();
          this.openMatchDetailsModal(match);
          return;
        }
        this.playMatch(match);
      });
    });
  },

  async openMatchDetailsModal(match) {
    this.openModal(
      match.home.name + ' × ' + match.away.name,
      '<div style="text-align:center;padding:24px"><div class="spinner" style="margin:0 auto 10px"></div><p>جاري جلب الإحصائيات والهدافين والتشكيل...</p></div>'
    );
    try {
      const data = await DataStore.fetchMatchSummary(match);
      const body = document.getElementById('modalBody');
      if (!data) { body.innerHTML = '<p>لا توجد تفاصيل متاحة الآن.</p>'; return; }
      const events = (data.keyEvents || []).slice(0, 14).map((e) => {
        const typeTxt = (e.type && e.type.text) || '';
        const icon = /goal/i.test(typeTxt) ? '⚽' : /red/i.test(typeTxt) ? '🟥' : /yellow/i.test(typeTxt) ? '🟨' : '•';
        const min = (e.clock && e.clock.displayValue) || '';
        const player = (e.participants && e.participants[0] && e.participants[0].athlete && e.participants[0].athlete.displayName) || e.text || '';
        return '<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--border);font-size:0.82rem"><span>' + icon + ' ' + escapeHtml(player) + '</span><strong>' + escapeHtml(min) + '</strong></div>';
      }).join('');
      const teams = (data.boxscore && data.boxscore.teams) || [];
      let statsHtml = '';
      if (teams.length === 2) {
        const hStats = teams[0].statistics || [];
        const aStats = teams[1].statistics || [];
        const wanted = ['possessionPct', 'totalShots', 'shotsOnTarget', 'wonCorners', 'foulsCommitted', 'yellowCards'];
        const labels = { possessionPct: 'الاستحواذ %', totalShots: 'التسديدات', shotsOnTarget: 'على المرمى', wonCorners: 'الركنيات', foulsCommitted: 'الأخطاء', yellowCards: 'الإنذارات' };
        statsHtml = wanted.map((key) => {
          const hs = hStats.find((x) => x.name === key);
          const as = aStats.find((x) => x.name === key);
          if (!hs || !as) return '';
          const hv = parseFloat(hs.displayValue) || 0;
          const av = parseFloat(as.displayValue) || 0;
          const sum = hv + av || 1;
          return '<div class="stat-row"><span class="stat-val">' + escapeHtml(hs.displayValue) + '</span><div><div class="stat-label">' + labels[key] + '</div><div class="stat-bar-wrap"><div class="stat-bar-home" style="width:' + ((hv/sum)*100) + '%"></div><div class="stat-bar-away" style="width:' + ((av/sum)*100) + '%"></div></div></div><span class="stat-val">' + escapeHtml(as.displayValue) + '</span></div>';
        }).join('');
      }
      const rosters = data.rosters || [];
      const lineupsHtml = rosters.length === 2
        ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:0.78rem">' + rosters.map((r) => '<div><strong style="color:#c4b5fd">' + escapeHtml((r.team && r.team.displayName) || '') + '</strong>' + (r.roster || []).filter((p) => p.starter).slice(0, 11).map((p) => '<div style="padding:2px 0;color:var(--text-muted)">• ' + escapeHtml((p.athlete && p.athlete.displayName) || '') + '</div>').join('') + '</div>').join('') + '</div>'
        : '';
      body.innerHTML = '<div style="text-align:center;margin-bottom:12px"><div style="font-size:0.8rem;color:var(--text-muted)">🏆 ' + escapeHtml(match.league) + ' • ' + escapeHtml(match.time) + '</div><div style="font-size:1.35rem;font-weight:800;margin:4px 0;direction:ltr">' + (match.status === 'upcoming' ? 'VS' : ((match.scoreAway ?? 0) + ' - ' + (match.scoreHome ?? 0))) + '</div></div>' + (events ? '<h4 style="margin:10px 0 6px;font-size:0.9rem">أحداث المباراة</h4>' + events : '') + (statsHtml ? '<h4 style="margin:14px 0 8px;font-size:0.9rem">الإحصائيات</h4>' + statsHtml : '') + (lineupsHtml ? '<h4 style="margin:14px 0 8px;font-size:0.9rem">التشكيل الأساسي</h4>' + lineupsHtml : '') + ((!events && !statsHtml && !lineupsHtml) ? '<p style="text-align:center;color:var(--text-muted)">التفاصيل والتشكيل ستظهر قبل بداية المباراة مباشرة.</p>' : '');
    } catch {
      document.getElementById('modalBody').innerHTML = '<p style="text-align:center;color:var(--text-muted)">تعذّر جلب تفاصيل المباراة حالياً.</p>';
    }
  },

  playMatch(match) {
    if (match.streamUrl) {
      MedhatPlayer.open({
        id: `match_${match.id}`,
        name: `${match.home.name} × ${match.away.name}`,
        group: match.league,
        isLive: match.status === 'live',
        servers: [{ label: match.channelName || 'بث المباراة', url: match.streamUrl }]
      });
      return;
    }

    // Check pinned or REAL exact matched channel (never guessed!)
    const pinned = DataStore.getPinnedChannel(match.id);
    if (pinned) {
      showToast(`جاري تشغيل: ${pinned.name}`, 'success');
      const pool = isBeinChannel(pinned) ? DataStore.getBeinChannels() : DataStore.getChannelsByCategory(pinned.category || 'sports');
      MedhatPlayer.open(pinned, pool.length ? pool : [pinned]);
      return;
    }

    const exact = findChannelForMatch(match);
    if (exact && isBeinChannel(exact)) {
      showToast(`جاري تشغيل: ${exact.name}`, 'success');
      MedhatPlayer.open(exact, DataStore.getBeinChannels());
      return;
    }

    // Always let the user pick exact beIN 1..8 OR the verified foreign channel (and pin their choice!)
    this.openMatchChannelPicker(match, exact);
  },

  openMatchChannelPicker(match, foreignChannel = null) {
    const allNames = Array.isArray(match.broadcasts) && match.broadcasts.length
      ? match.broadcasts
      : [match.channelName || 'غير محددة'];
    const primaryBc = allNames[0] && allNames[0] !== 'غير محددة' ? allNames[0] : '';
    const beinPool = getPlayableBeinPool().slice(0, 12);
    const foreignCh = foreignChannel || (() => {
      const f = findChannelForMatch(match);
      return f && !isBeinChannel(f) ? f : null;
    })();
    const pinned = DataStore.getPinnedChannel(match.id);

    this.openModal(
      `${match.home.name} × ${match.away.name}`,
      `<div style="text-align:center;margin-bottom:12px">
        <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:4px">🏆 ${escapeHtml(match.league || '')}</div>
        <div style="font-size:0.82rem;color:var(--text-muted)">
          القنوات الناقلة: ${allNames.map((nm) => `<strong style="color:var(--text)">${escapeHtml(nm)}</strong>`).join(' • ')}
        </div>
        <div style="font-size:0.78rem;color:#c4b5fd;margin-top:6px">اختر رقم قناة <strong>beIN</strong> الفعلية للمباراة وسيتم حفظها تلقائياً لها:</div>
      </div>

      ${beinPool.length ? `
        <div class="picker-bein-grid">
          ${beinPool
            .map((ch) => {
              const label = ch.name.replace(/beIN\s*Sports?\s*/i, 'beIN ').trim();
              const isPinned = pinned && pinned.id === ch.id;
              return `<button class="btn ${isPinned ? 'btn-primary' : 'btn-secondary'} btn-sm picker-ch-btn" data-ch-id="${escapeHtml(ch.id)}" style="${isPinned ? 'background:#7c3aed' : 'border-color:rgba(124,58,237,0.45);color:#ddd6fe'}">${escapeHtml(label)}</button>`;
            })
            .join('')}
        </div>
      ` : `<p style="font-size:0.82rem;color:var(--text-soft);text-align:center">لم يتم تحميل قنوات beIN بعد — اضغط تحديث القنوات.</p>`}

      <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px">
        ${foreignCh ? `<button class="btn btn-primary" id="mmPlayForeignBtn">🌍 تشغيل القناة الأجنبية المتاحة: ${escapeHtml(foreignCh.name)}</button>` : ''}
        ${primaryBc ? `<button class="btn btn-secondary btn-sm" id="mmSearchBcBtn">🔍 البحث عن "${escapeHtml(primaryBc)}"</button>` : ''}
        <button class="btn btn-secondary btn-sm" id="mmAddStreamBtn">➕ إضافة رابط بث مخصص لهذه المباراة</button>
        ${pinned ? `<button class="btn btn-danger btn-sm" id="mmUnpinBtn">إلغاء تثبيت القناة (${escapeHtml(pinned.name)})</button>` : ''}
      </div>`
    );

    document.querySelectorAll('.picker-ch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = DataStore.getChannelById(btn.dataset.chId);
        if (!ch) return;
        DataStore.pinMatchChannel(match.id, ch.id);
        this.closeModal();
        showToast(`تم تثبيت وتشغيل: ${ch.name} 📌`, 'success');
        if (this.route === 'matches' || this.route === 'live') this.renderCurrentRoute();
        MedhatPlayer.open(ch, DataStore.getBeinChannels());
      });
    });

    const fBtn = document.getElementById('mmPlayForeignBtn');
    if (fBtn && foreignCh) {
      fBtn.addEventListener('click', () => {
        DataStore.pinMatchChannel(match.id, foreignCh.id);
        this.closeModal();
        showToast(`جاري تشغيل: ${foreignCh.name}`, 'success');
        if (this.route === 'matches' || this.route === 'live') this.renderCurrentRoute();
        MedhatPlayer.open(foreignCh, DataStore.getChannelsByCategory(foreignCh.category || 'sports'));
      });
    }

    const searchBtn = document.getElementById('mmSearchBcBtn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => {
        this.closeModal();
        this.searchQuery = primaryBc;
        this.navigate('search');
      });
    }

    document.getElementById('mmAddStreamBtn').addEventListener('click', () => {
      this.closeModal();
      this.openAddChannelModal('sports');
      const nameInput = document.getElementById('mChName');
      if (nameInput) nameInput.value = primaryBc || `${match.home.name} × ${match.away.name}`;
    });

    const unpinBtn = document.getElementById('mmUnpinBtn');
    if (unpinBtn) {
      unpinBtn.addEventListener('click', () => {
        DataStore.unpinMatchChannel(match.id);
        this.closeModal();
        showToast('تم إلغاء تثبيت القناة');
        if (this.route === 'matches' || this.route === 'live') this.renderCurrentRoute();
      });
    }
  },

  // ---------------- VIEW: Live TV Home ----------------
  renderLiveHome(main) {
    const liveMatches = DataStore.matches.filter((m) => m.status === 'live');
    const recent = DataStore.getRecentChannels();
    const totalChannels = DataStore.getAllChannels().length;

    main.innerHTML = `
      <section class="hero-banner">
        <div>
          <div class="hero-badge"><span class="live-dot" style="background:#ff4752"></span> مشغل جوه التطبيق — من غير برامج زيادة</div>
          <h2 class="hero-title">منوّر يا معلم في Medhat TV 👋</h2>
          <p class="hero-desc">اتفرج ع القنوات العربية والمصرية والرياضية والماتشات لايف، أو ضيف قوايم M3U بتاعتك ع طول من مكان واحد.</p>
        </div>
        <div class="hero-actions">
          <button class="btn btn-primary" style="background:#7c3aed;box-shadow:0 6px 18px rgba(124,58,237,0.38)" id="heroBeinBtn">🟣 beIN SPORTS بس</button>
          <button class="btn btn-secondary" id="heroMatchesBtn">ماتشات النهاردة (${liveMatches.length} شغال)</button>
        </div>
      </section>

      ${liveMatches.length ? `
        <div class="section-head">
          <h2><span class="live-dot" style="background:var(--accent)"></span> ماتشات شغالة دلوقتي <span class="section-count">${liveMatches.length}</span></h2>
          <button class="text-link-btn" id="seeAllMatchesBtn">شوف الكل ←</button>
        </div>
        <div class="h-strip" id="liveMatchesStrip">
          ${liveMatches.map((m) => this.buildMatchCardHtml(m, 'compact')).join('')}
        </div>
      ` : ''}

      ${recent.length ? `
        <div class="section-head">
          <h2>🕘 آخر حاجة شوفتها <span class="section-count">${recent.length}</span></h2>
        </div>
        <div class="h-strip" id="recentStrip">
          ${recent.map((ch) => this.buildChannelCardHtml(ch, 'recent-card')).join('')}
        </div>
      ` : ''}

      <div class="section-head">
        <h2>📺 الأقسام والباقات <span class="section-count">${totalChannels} قناة</span></h2>
        <button class="text-link-btn" id="addSingleChBtn">+ ضيف قناة</button>
      </div>
      <div class="categories-grid" id="categoriesGrid">
        ${DataStore.categories
          .map((cat) => {
            const count = cat.id === 'arabic_vod' ? DataStore.getVodItems().length : DataStore.getChannelsByCategory(cat.id).length;
            const unit = cat.id === 'arabic_vod' ? 'عمل' : 'قناة';
            return `
              <button class="cat-card" style="--cat-color:${cat.color}" data-cat="${escapeHtml(cat.id)}">
                <div class="cat-top">
                  <span class="cat-icon">${cat.icon}</span>
                  <span class="cat-count">${count} ${unit}</span>
                </div>
                <div>
                  <div class="cat-name">${escapeHtml(cat.name)}</div>
                  <div class="cat-sub">${escapeHtml(cat.sub)}</div>
                </div>
              </button>`;
          })
          .join('')}
      </div>
    `;

    document.getElementById('heroBeinBtn').addEventListener('click', () => this.navigate('category', 'bein'));
    document.getElementById('heroMatchesBtn').addEventListener('click', () => this.navigate('matches'));
    document.getElementById('addSingleChBtn').addEventListener('click', () => this.openAddChannelModal());
    const seeAll = document.getElementById('seeAllMatchesBtn');
    if (seeAll) seeAll.addEventListener('click', () => this.navigate('matches'));

    const strip = document.getElementById('liveMatchesStrip');
    if (strip) this.bindMatchCards(strip);

    const recentStrip = document.getElementById('recentStrip');
    if (recentStrip) this.bindChannelCards(recentStrip, recent);

    main.querySelectorAll('.cat-card').forEach((card) => {
      card.addEventListener('click', () => this.navigate('category', card.dataset.cat));
    });
  },

  // ---------------- VIEW: Category Channels & Arabic VOD ----------------
  async renderCategoryView(main, catId) {
    const cat = DataStore.getCategoryById(catId);

    if (catId === 'arabic_vod') {
      const allItems = DataStore.getVodItems();
      const vodFilter = this.vodFilter || 'all';
      const inferKind = (v) => v.kind || (/مسلسل/.test((v.title || '') + ' ' + (v.type || '')) ? 'series' : /مسرحي/.test((v.title || '') + ' ' + (v.type || '')) ? 'plays' : 'movies');
      const items = vodFilter === 'all' ? allItems : allItems.filter((v) => inferKind(v) === vodFilter);
      const cnt = (k) => allItems.filter((v) => inferKind(v) === k).length;
      main.innerHTML = '<div class="section-head" style="margin-top:4px"><h2>🎞️ أفلام ومسلسلات عربية <span class="section-count">' + items.length + '</span></h2><button class="btn btn-secondary btn-sm" id="vodSearchArchiveBtn">🔍 بحث في الأرشيف</button></div>' +
        '<div class="filter-pills">' +
          '<button class="pill-btn ' + (vodFilter === 'all' ? 'active' : '') + '" data-vf="all">الكل (' + allItems.length + ')</button>' +
          '<button class="pill-btn ' + (vodFilter === 'movies' ? 'active' : '') + '" data-vf="movies">أفلام (' + cnt('movies') + ')</button>' +
          '<button class="pill-btn ' + (vodFilter === 'plays' ? 'active' : '') + '" data-vf="plays">مسرحيات (' + cnt('plays') + ')</button>' +
          '<button class="pill-btn ' + (vodFilter === 'series' ? 'active' : '') + '" data-vf="series">مسلسلات (' + cnt('series') + ')</button>' +
        '</div>' +
        '<div class="vod-grid" id="vodGrid">' + items.map((v, i) => '<div class="vod-card" data-vod-idx="' + i + '" tabindex="0" role="button"><div class="vod-poster">' + (v.poster ? '<img src="' + escapeHtml(v.poster) + '" alt="' + escapeHtml(v.title) + '" loading="lazy" onerror="this.remove()">' : '') + (v.year ? '<span class="vod-year">' + escapeHtml(v.year) + '</span>' : '') + '</div><div class="vod-info"><div class="vod-title">' + escapeHtml(v.title) + '</div><div class="vod-type">' + escapeHtml(v.type || 'فيلم / مسلسل') + '</div></div></div>').join('') + '</div>';
      main.querySelectorAll('[data-vf]').forEach((btn) => {
        btn.addEventListener('click', () => { this.vodFilter = btn.dataset.vf; this.renderCategoryView(main, 'arabic_vod'); });
      });
      main.querySelectorAll('.vod-card').forEach((card) => {
        const openVod = async () => {
          const v = items[Number(card.dataset.vodIdx)];
          if (!v) return;
          const plMatch = String(v.url || '').match(/[?&]list=(PL[a-zA-Z0-9_-]+)/);
          if (plMatch && plMatch[1]) {
            const pid = plMatch[1];
            showToast('جاري تحميل قائمة الحلقات...', 'info');
            const eps = await DataStore.fetchSeriesEpisodes(pid);
            if (Array.isArray(eps) && eps.length > 0) {
              const epList = eps.map((e) => ({
                id: 'ep_' + e.id,
                name: e.title || ('الحلقة ' + e.n),
                shortLabel: String(e.n),
                logo: v.poster || '',
                group: v.title,
                isLive: false,
                servers: [{ label: 'YouTube', url: 'https://www.youtube.com/watch?v=' + e.id }]
              }));
              MedhatPlayer.open(epList[0], epList, {
                panelLabel: 'حلقات ' + v.title,
                openPanel: true
              });
              return;
            }
          }
          MedhatPlayer.open({ id: v.id || ('vod_' + Date.now()), name: v.title, group: v.type || 'أفلام عربية', isLive: false, servers: [{ label: 'تشغيل مباشر', url: v.url }] });
        };
        card.addEventListener('click', openVod);
        card.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            openVod();
          }
        });
      });
      document.getElementById('vodSearchArchiveBtn').addEventListener('click', () => this.openVodSearchModal());
      return;
    }

    const allCatChannels = DataStore.getChannelsByCategory(catId);
    let channels = allCatChannels;
    let hiddenDeadCount = 0;
    if (DataStore.settings.hideDeadChannels) {
      channels = allCatChannels.filter((c) => DataStore.getChannelHealth(c) !== 'bad');
      hiddenDeadCount = allCatChannels.length - channels.length;
    }

    main.innerHTML = `
      <div class="section-head" style="margin-top:4px;flex-wrap:wrap">
        <h2>${escapeHtml(cat.icon)} ${escapeHtml(cat.name)} <span class="section-count" id="catChCount">${channels.length} قناة</span></h2>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          ${channels.length ? `<button class="btn btn-secondary btn-sm" id="catHealthBtn">🔍 فحص القنوات</button>` : ''}
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;gap:5px"><input type="checkbox" id="hideDeadToggle" ${DataStore.settings.hideDeadChannels ? 'checked' : ''} style="accent-color:#10b981"> إخفاء الواقفة</label>
          ${cat.sourceUrl ? `<button class="btn btn-secondary btn-sm" id="catReloadBtn">تحديث</button>` : `<button class="btn btn-primary btn-sm" id="catAddBtn">+ إضافة</button>`}
        </div>
      </div>
      ${cat.id === 'bein'
        ? `<div class="info-note" style="background:rgba(124,58,237,0.12);border-color:rgba(124,58,237,0.35);color:#ddd6fe"><span style="flex-shrink:0">🟣</span><span>الليستة كاملة (العربي الأول 1، 2، 3...). القنوات الشغّالة رسمياً دلوقتي: <strong>beIN YouTube</strong> و<strong>beIN USA YouTube</strong> و<strong>XTRA 1080p</strong> و<strong>XTRA Español</strong>. باقي روابط السيرفر القديم (<code>omxx.net</code>) قافلة حالياً بكود <strong>401</strong> من المصدر — أول ما يفتح أو تضيف لها سيرفر هتشتغل ع طول.</span></div>`
        : (cat.sourceUrl ? `<div class="info-note"><span style="flex-shrink:0">ℹ️</span><span>قنوات مفتوحة شغالة ع الهواء — لو قناة وقفت جرّب السيرفر التاني أو دوس فحص القنوات.</span></div>` : '')}
      ${hiddenDeadCount > 0
        ? `<div class="info-note" style="margin-top:-6px"><span>🙈 تم إخفاء <strong>${hiddenDeadCount}</strong> قناة متوقفة.</span><button class="text-link-btn" id="showAllHiddenBtn">إظهار الكل</button></div>`
        : ''}
      <div id="catChannelsContainer">
        ${cat.id === 'bein' && channels.length
          ? groupBeinChannels(channels)
              .map(
                (grp) => `
                  <div class="bein-group-title">
                    <span>${escapeHtml(grp.label)}</span>
                    <span class="section-count">${grp.channels.length} قناة</span>
                  </div>
                  <div class="channels-stack">
                    ${grp.channels
                      .map((ch, idx) => {
                        const isFav = DataStore.isFavorite(ch.id);
                        const health = DataStore.getChannelHealth(ch);
                        const mono = escapeHtml((ch.name || 'B').slice(0, 2).toUpperCase());
                        const logoHtml = ch.logo
                          ? `<img src="${escapeHtml(ch.logo)}" alt="${escapeHtml(ch.name)}" loading="lazy" onerror="this.parentElement.innerHTML='<span style=&quot;font-weight:800;font-size:0.78rem&quot;>${mono}</span>'">`
                          : `<span style="font-weight:800;font-size:0.78rem">${mono}</span>`;
                        const srvCount = ch.servers ? ch.servers.length : 1;
                        return `
                          <div class="ch-row-card" data-ch-id="${escapeHtml(ch.id)}" tabindex="0" role="button">
                            <span class="ch-row-num">${idx + 1}</span>
                            <div class="ch-row-logo">${logoHtml}</div>
                            <div class="ch-row-info">
                              <div class="ch-row-name">${escapeHtml(ch.name)}</div>
                              <div class="ch-row-sub">${srvCount > 1 ? `${srvCount} سيرفرات متاحة` : (ch.country || 'HLS مباشر')}</div>
                            </div>
                            <div class="ch-row-actions">
                              ${health ? `<span class="ch-row-health ${health}" title="${health === 'ok' ? 'القناة شغالة' : 'متوقفة مؤقتاً'}"></span>` : ''}
                              <button class="ch-row-fav ${isFav ? 'active' : ''}" data-fav-id="${escapeHtml(ch.id)}" aria-label="مفضلة">
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2">
                                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                                </svg>
                              </button>
                              <span class="ch-row-play">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><polygon points="7,5 19,12 7,19"/></svg>
                              </span>
                            </div>
                          </div>`;
                      })
                      .join('')}
                  </div>`
              )
              .join('')
          : `<div class="channels-grid" id="catChannelsGrid">
              ${channels.length
                ? channels.map((ch) => this.buildChannelCardHtml(ch)).join('')
                : `<div class="empty-state" style="grid-column:1/-1">
                    <div class="emoji">${hiddenDeadCount > 0 ? '🙈' : (cat.id === 'custom' ? '📂' : '📡')}</div>
                    <h3>${hiddenDeadCount > 0 ? 'كل القنوات الظاهرة مخفية كمتوقفة' : (cat.id === 'custom' ? 'لا توجد قنوات مخصصة بعد' : 'جاري جلب القنوات...')}</h3>
                    <p>${hiddenDeadCount > 0 ? 'يمكنك إظهار كل القنوات أو إعادة الفحص.' : (cat.id === 'custom' ? 'يمكنك استيراد قائمة M3U أو إضافة قناة برابطها مباشرة.' : 'يتم الاتصال بالمصدر العام الآن.')}</p>
                    ${hiddenDeadCount > 0 ? `<button class="btn btn-primary" id="emptyShowAllBtn">إظهار كل القنوات</button>` : (cat.id === 'custom' ? `<button class="btn btn-primary" id="emptyImportBtn">استيراد قائمة M3U</button>` : '')}
                  </div>`}
            </div>`}
      </div>
    `;

    const hideToggle = document.getElementById('hideDeadToggle');
    if (hideToggle) {
      hideToggle.addEventListener('change', (ev) => {
        DataStore.settings.hideDeadChannels = ev.target.checked;
        DataStore.saveSettings();
        this.renderCategoryView(main, catId);
      });
    }
    const showAllHandler = () => {
      DataStore.settings.hideDeadChannels = false;
      DataStore.saveSettings();
      this.renderCategoryView(main, catId);
    };
    const showAllBtn = document.getElementById('showAllHiddenBtn');
    if (showAllBtn) showAllBtn.addEventListener('click', showAllHandler);
    const emptyShowAllBtn = document.getElementById('emptyShowAllBtn');
    if (emptyShowAllBtn) emptyShowAllBtn.addEventListener('click', showAllHandler);

    const healthBtn = document.getElementById('catHealthBtn');
    if (healthBtn) {
      healthBtn.addEventListener('click', async () => {
        healthBtn.disabled = true;
        const subset = channels.slice(0, 40);
        let okCount = 0;
        let badCount = 0;
        const updateDot = (chId, state) => {
          const card = main.querySelector(`[data-ch-id="${CSS.escape(chId)}"]`);
          if (!card) return;
          if (card.classList.contains('ch-row-card')) {
            const actions = card.querySelector('.ch-row-actions');
            if (!actions) return;
            let dot = actions.querySelector('.ch-row-health');
            if (!dot) {
              dot = document.createElement('span');
              actions.insertBefore(dot, actions.firstChild);
            }
            dot.className = 'ch-row-health ' + state;
            dot.title = state === 'ok' ? 'القناة شغالة' : (state === 'bad' ? 'متوقفة مؤقتاً' : 'جاري الفحص...');
          } else {
            let dot = card.querySelector('.health-dot');
            if (!dot) {
              dot = document.createElement('span');
              card.appendChild(dot);
            }
            dot.className = 'health-dot ' + state;
            dot.title = state === 'ok' ? 'القناة شغالة' : (state === 'bad' ? 'متوقفة مؤقتاً' : 'جاري الفحص...');
          }
        };

        for (let i = 0; i < subset.length; i += 3) {
          const batch = subset.slice(i, i + 3);
          batch.forEach((c) => updateDot(c.id, 'checking'));
          healthBtn.textContent = 'فحص ' + Math.min(i + 3, subset.length) + '/' + subset.length + '...';
          const res = await Promise.all(
            batch.map(async (c) => {
              const ok = await DataStore.checkChannelHealth(c);
              updateDot(c.id, ok ? 'ok' : 'bad');
              return ok;
            })
          );
          const batchOk = res.filter(Boolean).length;
          okCount += batchOk;
          badCount += batch.length - batchOk;
        }
        healthBtn.disabled = false;
        healthBtn.textContent = '🔍 فحص القنوات';
        showToast('شغالة: ' + okCount + ' • متوقفة: ' + badCount + (okCount > 0 ? ' ✅' : ''), okCount > 0 ? 'success' : 'error');
        if (DataStore.settings.hideDeadChannels) {
          this.renderCategoryView(main, catId);
        }
      });
    }
    const reloadBtn = document.getElementById('catReloadBtn');
    if (reloadBtn) {
      reloadBtn.addEventListener('click', async () => {
        reloadBtn.textContent = 'جاري التحديث...';
        reloadBtn.disabled = true;
        try {
          await DataStore.fetchCategoryPlaylist(catId, true);
          showToast('تم تحديث القسم بنجاح', 'success');
          this.renderCategoryView(main, catId);
        } catch {
          showToast('تعذّر تحديث القسم — تحقق من الإنترنت', 'error');
          reloadBtn.textContent = 'تحديث من المصدر';
          reloadBtn.disabled = false;
        }
      });
    }

    const addBtn = document.getElementById('catAddBtn');
    if (addBtn) addBtn.addEventListener('click', () => this.openAddChannelModal(catId));
    const emptyImportBtn = document.getElementById('emptyImportBtn');
    if (emptyImportBtn) emptyImportBtn.addEventListener('click', () => this.navigate('import'));

    if (channels.length) {
      if (cat.id === 'bein') {
        const container = document.getElementById('catChannelsContainer');
        container.querySelectorAll('.ch-row-card').forEach((row) => {
          const playIt = () => {
            const ch = channels.find((c) => c.id === row.dataset.chId);
            if (ch) MedhatPlayer.open(ch, channels);
          };
          row.addEventListener('click', (ev) => {
            if (ev.target.closest('.ch-row-fav')) return;
            playIt();
          });
          row.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              playIt();
            }
          });
        });
        container.querySelectorAll('.ch-row-fav').forEach((btn) => {
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const added = DataStore.toggleFavorite(btn.dataset.favId);
            btn.classList.toggle('active', added);
            this.updateDrawerStats();
            showToast(added ? 'اتضافت للمفضلة يا باشا ❤️' : 'اتشالت من المفضلة');
          });
        });
      } else {
        this.bindChannelCards(document.getElementById('catChannelsGrid'), channels);
      }
    }

    // Auto-fetch public playlist once when entering a category
    const needsFetch = cat.id === 'bein'
      ? (!DataStore.publicChannelsByCat.sports || !DataStore.publicChannelsByCat.sports.length || !DataStore.publicChannelsByCat.arabic || !DataStore.publicChannelsByCat.arabic.length)
      : (cat.sourceUrl && (!DataStore.publicChannelsByCat[catId] || !DataStore.publicChannelsByCat[catId].length));

    if (needsFetch && navigator.onLine && !this.isSyncingCat[catId]) {
      this.isSyncingCat[catId] = true;
      try {
        await DataStore.fetchCategoryPlaylist(catId, false);
        if (this.route === 'category' && this.activeCategory === catId) {
          this.renderCategoryView(main, catId);
        }
      } catch {
      } finally {
        this.isSyncingCat[catId] = false;
      }
    }
  },

  // ---------------- VIEW: Matches Schedule (Real Today & Live Matches) ----------------
  async renderMatchesView(main) {
    const all = DataStore.matches;
    const liveCnt = all.filter((m) => m.status === 'live').length;
    const upCnt = all.filter((m) => m.status === 'upcoming').length;
    const endCnt = all.filter((m) => m.status === 'ended').length;

    const filtered = this.matchFilter === 'all' ? all : all.filter((m) => m.status === this.matchFilter);
    const todayLabel = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });

    main.innerHTML = `
      <div class="section-head" style="margin-top:4px">
        <h2>⚽ ماتشات النهاردة (${escapeHtml(todayLabel)})</h2>
        <div style="display:flex;gap:8px">
          <button class="btn btn-secondary btn-sm" id="refreshMatchesBtn">تحديث</button>
          <button class="btn btn-primary btn-sm" id="addMatchBtn">+ ضيف ماتش</button>
        </div>
      </div>

      <div class="filter-pills">
        <button class="pill-btn ${this.matchFilter === 'all' ? 'active' : ''}" data-mf="all">الكل (${all.length})</button>
        <button class="pill-btn ${this.matchFilter === 'live' ? 'active' : ''}" data-mf="live">شغال دلوقتي (${liveCnt})</button>
        <button class="pill-btn ${this.matchFilter === 'upcoming' ? 'active' : ''}" data-mf="upcoming">اللي جاية (${upCnt})</button>
        <button class="pill-btn ${this.matchFilter === 'ended' ? 'active' : ''}" data-mf="ended">خلصت (${endCnt})</button>
      </div>

      <div class="info-note"><span style="flex-shrink:0">ℹ️</span><span>الماتشات بتوقيت جهازك والنتايج بتتحدّث لوحدها — اضغط ع أي ماتش عشان تتفرج أو تختار القناة.</span></div>

      <div class="matches-list" id="matchesList">
        ${filtered.length
          ? filtered.map((m) => this.buildMatchCardHtml(m)).join('')
          : `<div class="empty-state" style="grid-column:1/-1">
              <div class="emoji">${DataStore.matchesLoading ? '⏳' : '⚽'}</div>
              <h3>${DataStore.matchesLoading ? 'بنجيبلك ماتشات النهاردة دلوقتي...' : (DataStore.matchesError || 'مفيش ماتشات في القسم ده النهاردة')}</h3>
              <p>${DataStore.matchesLoading ? 'ثانية والنتايج والمواعيد هتظهر.' : 'جرّب "الكل" أو دوس تحديث.'}</p>
            </div>`}
      </div>
    `;

    main.querySelectorAll('[data-mf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.matchFilter = btn.dataset.mf;
        this.renderMatchesView(main);
      });
    });

    document.getElementById('refreshMatchesBtn').addEventListener('click', async () => {
      const btn = document.getElementById('refreshMatchesBtn');
      btn.disabled = true;
      btn.textContent = 'جاري...';
      try {
        await DataStore.fetchRealMatches(true);
        showToast('تم تحديث مباريات اليوم والمباشر', 'success');
      } catch {
        showToast('تعذّر تحديث المباريات', 'error');
      }
      this.updateLiveMatchBadge();
      this.renderMatchesView(main);
    });

    document.getElementById('addMatchBtn').addEventListener('click', () => this.openAddMatchModal());
    if (filtered.length) this.bindMatchCards(document.getElementById('matchesList'));

    // Auto-load real matches if not loaded yet
    if (navigator.onLine && !DataStore.matchesLoading && !DataStore.liveMatches.length && !DataStore.settings.lastMatchesSync) {
      await DataStore.fetchRealMatches(true);
      if (this.route === 'matches') this.renderMatchesView(main);
    }
  },

  // ---------------- VIEW: Search ----------------
  renderSearchView(main) {
    main.innerHTML = `
      <div class="search-box-wrap">
        <div class="search-input-box">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--text-muted)" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input id="globalSearchInput" type="search" placeholder="دوّر ع قناة، دوري، فريق أو معلق..." value="${escapeHtml(this.searchQuery)}" autocomplete="off">
          <button id="clearSearchBtn" class="icon-btn ${this.searchQuery ? '' : 'hidden'}" style="width:32px;height:32px" aria-label="مسح">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div id="searchResults"></div>
    `;

    const input = document.getElementById('globalSearchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    const resultsEl = document.getElementById('searchResults');

    const runSearch = () => {
      const q = input.value.trim().toLowerCase();
      this.searchQuery = input.value;
      clearBtn.classList.toggle('hidden', !q);

      const allCh = DataStore.getAllChannels();
      const chHits = q
        ? allCh.filter((c) => `${c.name} ${c.group} ${c.country}`.toLowerCase().includes(q)).slice(0, 60)
        : allCh.slice(0, 12);

      const mHits = q
        ? DataStore.matches.filter((m) =>
            `${m.home.name} ${m.away.name} ${m.league} ${m.channelName} ${m.commentator}`.toLowerCase().includes(q)
          )
        : [];

      if (q && !chHits.length && !mHits.length) {
        resultsEl.innerHTML = `<div class="empty-state">
          <div class="emoji">🔍</div>
          <h3>مفيش نتايج لـ "${escapeHtml(input.value)}" يا معلم</h3>
          <p>اتأكد إنك كاتب الاسم صح أو ضيف قائمة M3U فيها القناة دي.</p>
        </div>`;
        return;
      }

      resultsEl.innerHTML = `
        ${mHits.length ? `
          <div class="section-head"><h2>⚽ مباريات مطابقة <span class="section-count">${mHits.length}</span></h2></div>
          <div class="matches-list" id="searchMatches">${mHits.map((m) => this.buildMatchCardHtml(m)).join('')}</div>
        ` : ''}
        <div class="section-head"><h2>${q ? '📺 قنوات مطابقة' : '📺 مقترحات سريعة'} <span class="section-count">${chHits.length}</span></h2></div>
        <div class="channels-grid" id="searchChannels">${chHits.map((c) => this.buildChannelCardHtml(c)).join('')}</div>
      `;

      const sm = document.getElementById('searchMatches');
      if (sm) this.bindMatchCards(sm);
      const sc = document.getElementById('searchChannels');
      if (sc) this.bindChannelCards(sc, chHits);
    };

    input.addEventListener('input', runSearch);
    clearBtn.addEventListener('click', () => {
      input.value = '';
      this.searchQuery = '';
      runSearch();
      input.focus();
    });

    runSearch();
    input.focus();
  },

  // ---------------- VIEW: Favorites ----------------
  renderFavoritesView(main) {
    const favs = DataStore.getFavoriteChannels();
    main.innerHTML = `
      <div class="section-head" style="margin-top:4px">
        <h2>❤️ قنواتك المفضلة <span class="section-count">${favs.length}</span></h2>
      </div>
      ${favs.length
        ? `<div class="channels-grid" id="favGrid">${favs.map((c) => this.buildChannelCardHtml(c)).join('')}</div>`
        : `<div class="empty-state">
            <div class="emoji">❤️</div>
            <h3>لسه ما ضفتش حاجة هنا</h3>
            <p>اضغط ع علامة القلب ع أي قناة بتحبها وهتلاقيها هنا ع طول!</p>
            <button class="btn btn-primary" id="favGoLiveBtn">لف ع القنوات</button>
          </div>`}
    `;

    if (favs.length) {
      this.bindChannelCards(document.getElementById('favGrid'), favs);
    } else {
      document.getElementById('favGoLiveBtn').addEventListener('click', () => this.navigate('live'));
    }
  },

  // ---------------- VIEW: Import M3U / Playlists ----------------
  renderImportView(main) {
    main.innerHTML = `
      <div class="section-head" style="margin-top:4px">
        <h2>📥 استيراد قوائم M3U / إضافة مصادر</h2>
        <button class="btn btn-secondary btn-sm" id="impSingleChBtn">+ قناة واحدة</button>
      </div>

      <div class="panel-card">
        <h3>1) تحميل قائمة M3U من رابط URL</h3>
        <p>الصق أي رابط قائمة <code>.m3u</code> أو <code>.m3u8</code> أو اختر من القوائم المجانية الرسمية (iptv-org) بالأسفل.</p>
        <div class="form-grid">
          <div class="form-grid cols-2">
            <div class="field">
              <label for="plName">اسم القائمة</label>
              <input id="plName" type="text" placeholder="مثال: قنواتي المفضلة">
            </div>
            <div class="field">
              <label for="plCat">القسم الافتراضي</label>
              <select id="plCat">
                ${DataStore.categories.map((c) => `<option value="${c.id}" ${c.id === 'custom' ? 'selected' : ''}>${escapeHtml(c.icon)} ${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label for="plUrl">رابط القائمة (M3U / M3U8 URL)</label>
            <input id="plUrl" type="url" dir="ltr" placeholder="https://example.com/playlist.m3u">
          </div>
          <div>
            <button class="btn btn-primary" id="importUrlBtn">تحميل واستيراد القائمة</button>
          </div>
        </div>

        <div class="preset-grid">
          ${DataStore.presets
            .map(
              (p) => `<button class="btn btn-secondary btn-sm preset-btn" data-preset-id="${escapeHtml(p.id)}">+ ${escapeHtml(p.name)}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="panel-card">
        <h3>2) رفع ملف .M3U من جهازك أو لصق النص</h3>
        <p>يدعم القوائم المحلية دون الحاجة لرفعها على أي سيرفر خارجي.</p>
        <div class="form-grid">
          <div class="field">
            <label for="m3uFileInput">اختر ملف (.m3u / .m3u8 / .txt)</label>
            <input id="m3uFileInput" type="file" accept=".m3u,.m3u8,.txt">
          </div>
          <div class="field">
            <label for="m3uRawText">أو الصق محتوى M3U هنا</label>
            <textarea id="m3uRawText" dir="ltr" placeholder="#EXTM3U&#10;#EXTINF:-1 group-title=&quot;Sports&quot;,My Channel&#10;https://.../stream.m3u8"></textarea>
          </div>
          <div>
            <button class="btn btn-primary" id="importRawBtn">تحليل واستيراد النص</button>
          </div>
        </div>
      </div>

      <div class="panel-card">
        <h3>القوائم المضافة (${DataStore.playlists.length})</h3>
        <div id="savedPlaylists">
          ${DataStore.playlists.length
            ? DataStore.playlists
                .map(
                  (pl) => `
                <div class="playlist-row">
                  <div class="playlist-row-info">
                    <div class="playlist-row-title">${escapeHtml(pl.name)} <span class="section-count">${pl.count} قناة</span></div>
                    <div class="playlist-row-url">${escapeHtml(pl.url)}</div>
                  </div>
                  <div style="display:flex;gap:6px;flex-shrink:0">
                    ${/^https?:\/\//i.test(pl.url) ? `<button class="btn btn-secondary btn-sm pl-refresh-btn" data-id="${escapeHtml(pl.id)}">تحديث</button>` : ''}
                    <button class="btn btn-danger btn-sm pl-del-btn" data-id="${escapeHtml(pl.id)}">حذف</button>
                  </div>
                </div>`
                )
                .join('')
            : `<p style="margin:0;color:var(--text-soft)">لم تقم باستيراد أي قوائم مخصصة بعد.</p>`}
        </div>
      </div>
    `;

    document.getElementById('impSingleChBtn').addEventListener('click', () => this.openAddChannelModal('custom'));

    document.getElementById('importUrlBtn').addEventListener('click', async () => {
      const url = document.getElementById('plUrl').value.trim();
      const name = document.getElementById('plName').value.trim() || 'قائمة M3U';
      const category = document.getElementById('plCat').value;
      if (!/^https?:\/\//i.test(url)) {
        showToast('أدخل رابطاً صحيحاً يبدأ بـ http:// أو https://', 'error');
        return;
      }
      const btn = document.getElementById('importUrlBtn');
      btn.textContent = 'جاري التحميل...';
      btn.disabled = true;
      try {
        const count = await DataStore.importPlaylistUrl({ name, url, category, autoCategorize: category === 'custom' });
        showToast(`تم استيراد ${count} قناة بنجاح 🎉`, 'success');
        this.updateDrawerStats();
        this.renderImportView(main);
      } catch (err) {
        showToast(err.message || 'تعذّر تحميل القائمة (تحقق من CORS أو الرابط)', 'error');
        btn.textContent = 'تحميل واستيراد القائمة';
        btn.disabled = false;
      }
    });

    main.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const preset = DataStore.presets.find((p) => p.id === btn.dataset.presetId);
        if (!preset) return;
        btn.disabled = true;
        const oldText = btn.textContent;
        btn.textContent = 'جاري التحميل...';
        try {
          const count = await DataStore.importPlaylistUrl({
            name: preset.name,
            url: preset.url,
            category: preset.category,
            autoCategorize: false
          });
          showToast(`تمت إضافة ${count} قناة إلى قسمها بنجاح!`, 'success');
          this.updateDrawerStats();
          this.renderImportView(main);
        } catch (err) {
          showToast(err.message || 'تعذّر جلب القائمة', 'error');
          btn.disabled = false;
          btn.textContent = oldText;
        }
      });
    });

    document.getElementById('m3uFileInput').addEventListener('change', (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        document.getElementById('m3uRawText').value = String(reader.result || '');
        if (!document.getElementById('plName').value.trim()) {
          document.getElementById('plName').value = file.name.replace(/\.(m3u8?|txt)$/i, '');
        }
        showToast('تم قراءة الملف — اضغط "تحليل واستيراد النص"', 'success');
      };
      reader.readAsText(file);
    });

    document.getElementById('importRawBtn').addEventListener('click', () => {
      const text = document.getElementById('m3uRawText').value.trim();
      const name = document.getElementById('plName').value.trim() || 'قائمة نصية';
      const category = document.getElementById('plCat').value;
      try {
        const count = DataStore.importRawM3U({ name, text, category, autoCategorize: category === 'custom' });
        showToast(`تم استيراد ${count} قناة بنجاح 🎉`, 'success');
        this.updateDrawerStats();
        this.renderImportView(main);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    main.querySelectorAll('.pl-del-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        DataStore.deletePlaylist(btn.dataset.id);
        showToast('تم حذف القائمة وقنواتها');
        this.updateDrawerStats();
        this.renderImportView(main);
      });
    });

    main.querySelectorAll('.pl-refresh-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pl = DataStore.playlists.find((p) => p.id === btn.dataset.id);
        if (!pl) return;
        btn.disabled = true;
        btn.textContent = '...';
        try {
          const count = await DataStore.importPlaylistUrl({
            name: pl.name,
            url: pl.url,
            category: pl.category,
            autoCategorize: pl.category === 'custom'
          });
          showToast(`تم تحديث القائمة (${count} قناة)`, 'success');
          this.renderImportView(main);
        } catch {
          showToast('فشل تحديث القائمة', 'error');
          btn.disabled = false;
          btn.textContent = 'تحديث';
        }
      });
    });
  },

  // ---------------- VIEW: Settings (Clean Consumer Settings Only) ----------------
  renderSettingsView(main) {
    const s = DataStore.settings;
    main.innerHTML = `
      <div class="section-head" style="margin-top:4px">
        <h2>⚙️ تظبيطاتك</h2>
      </div>

      <div class="panel-card">
        <h3>الشكل والمشغل</h3>
        <div class="setting-row">
          <div>
            <div class="setting-title">الوضع الليلي الأسود</div>
            <div class="setting-desc">أريح لعينك ع الموبايل والكمبيوتر والشاشة</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="setDarkTheme" ${s.theme === 'dark' ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-title">تحويل لوحده للسيرفر التاني</div>
            <div class="setting-desc">لو السيرفر الأول وقع ينقلك ع طول للتاني من غير وجع دماغ</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="setAutoFailover" ${s.autoFailover ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-title">شغّل 480p عشان توفّر باقة</div>
            <div class="setting-desc">بيختار 480p (أو أقل جودة قريبة) لو البث بيدعمها</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="setPrefer480" ${s.prefer480p ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-title">وضع شاشة التلفزيون (TV Mode)</div>
            <div class="setting-desc">كروت أكبر وتنقل سهل بأسهم ريموت LG وAndroid TV</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="setTvMode" ${s.tvMode ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-title">اخفي القنوات الواقفة</div>
            <div class="setting-desc">بيخبي أي قناة الفحص أثبت إنها مش شغالة</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="setHideDead" ${s.hideDeadChannels ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>
      </div>

      <div class="panel-card">
        <h3>التحديثات</h3>
        <div class="setting-row" style="border:none;padding-top:4px">
          <div>
            <div class="setting-title">نسختك الحالية: v${escapeHtml(APP_VERSION)}</div>
            <div class="setting-desc">التطبيق بيدوّر ع أي تحديث جديد لوحده أول ما تفتحه</div>
          </div>
          <button class="btn btn-primary btn-sm" id="checkUpdateBtn">شيّك دلوقتي</button>
        </div>
      </div>

      <div class="panel-card">
        <h3>بياناتك والمفضلة</h3>
        <p>خد نسخة من مفضلتك وقوايمك عشان ما تضيعش، أو امسح الكاش لو عايز تجدّد القنوات.</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px">
          <button class="btn btn-secondary" id="exportBackupBtn">احفظ نسخة</button>
          <label class="btn btn-secondary" style="cursor:pointer">
            رجّع نسخة
            <input id="importBackupInput" type="file" accept=".json" hidden>
          </label>
          <button class="btn btn-danger" id="clearCacheBtn">امسح الكاش</button>
        </div>
      </div>

      <div class="panel-card">
        <h3>عن Medhat TV</h3>
        <p style="margin-bottom:0">الإصدار <strong>v${escapeHtml(APP_VERSION)}</strong> — تلفزيون لايف وماتشات وأفلام عربي بمشغل جوه التطبيق ومن غير برامج زيادة.<br><strong style="color:var(--text)">© 2027 Medhat Fathy • جميع الحقوق محفوظة</strong></p>
      </div>
    `;

    document.getElementById('setDarkTheme').addEventListener('change', (ev) => {
      const theme = ev.target.checked ? 'dark' : 'light';
      this.applyTheme(theme);
      DataStore.settings.theme = theme;
      DataStore.saveSettings();
    });

    document.getElementById('setAutoFailover').addEventListener('change', (ev) => {
      DataStore.settings.autoFailover = ev.target.checked;
      DataStore.saveSettings();
    });

    document.getElementById('setPrefer480').addEventListener('change', (ev) => {
      DataStore.settings.prefer480p = ev.target.checked;
      DataStore.saveSettings();
      showToast(ev.target.checked ? 'تم تفعيل تفضيل جودة 480p لتوفير النت' : 'تم العودة للجودة التلقائية');
    });

    const tvSw = document.getElementById('setTvMode');
    if (tvSw) {
      tvSw.addEventListener('change', (ev) => {
        DataStore.settings.tvMode = ev.target.checked;
        DataStore.saveSettings();
        this.applyTvMode(ev.target.checked);
        showToast(ev.target.checked ? 'تم تفعيل وضع شاشة التلفزيون' : 'تم إغلاق وضع التلفزيون');
      });
    }
    document.getElementById('setHideDead').addEventListener('change', (ev) => {
      DataStore.settings.hideDeadChannels = ev.target.checked;
      DataStore.saveSettings();
      showToast(ev.target.checked ? 'سيتم إخفاء القنوات الواقفة' : 'سيتم عرض كل القنوات');
    });

    document.getElementById('checkUpdateBtn').addEventListener('click', async () => {
      await this.checkForUpdates(true);
    });

    document.getElementById('exportBackupBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(DataStore.exportBackup(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'medhat-tv-backup.json';
      a.click();
      URL.revokeObjectURL(a.href);
      showToast('تم تصدير النسخة الاحتياطية', 'success');
    });

    document.getElementById('importBackupInput').addEventListener('change', (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          DataStore.importBackup(JSON.parse(String(reader.result || '{}')));
          this.applyTheme(DataStore.settings.theme);
          showToast('تم استرجاع النسخة الاحتياطية بنجاح', 'success');
          this.renderSettingsView(main);
        } catch {
          showToast('ملف النسخة الاحتياطية غير صالح', 'error');
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('clearCacheBtn').addEventListener('click', () => {
      DataStore.publicChannelsByCat = {};
      DataStore.settings.lastSync = 0;
      DataStore.saveCachedStreams();
      DataStore.saveSettings();
      showToast('تم مسح الكاش المؤقت للقنوات العامة');
      this.updateDrawerStats();
    });
  },

  // ---------------- Auto Update Checker & Notification Modal ----------------
  pendingUpdateInfo: null,

  async checkForUpdates(manual = false) {
    const url = (DataStore.settings.updateUrl || '').trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      if (manual) showToast('أضف رابط version.json صحيح أولاً', 'error');
      return;
    }
    if (!navigator.onLine) {
      if (manual) showToast('لا يوجد اتصال بالإنترنت', 'error');
      return;
    }
    try {
      const sep = url.includes('?') ? '&' : '?';
      const res = await fetch(`${url}${sep}t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const info = await res.json();
      const remoteCode = Number(info.versionCode || 0);
      if (remoteCode > APP_VERSION_CODE) {
        this.pendingUpdateInfo = info;
        const banner = document.getElementById('updateBanner');
        const txt = document.getElementById('updateBannerText');
        if (banner && txt) {
          txt.textContent = `🔔 يتوفر تحديث جديد v${info.version || remoteCode} — حدّث التطبيق الآن!`;
          banner.classList.remove('hidden');
        }
        this.showUpdateModal(info);
      } else if (manual) {
        showToast(`أنت تستخدم أحدث إصدار بالفعل (v${APP_VERSION}) ✅`, 'success');
      }
    } catch {
      if (manual) showToast('تعذّر التحقق من التحديثات — تأكد من الرابط', 'error');
    }
  },

  showUpdateModal(info) {
    const isAndroid = /android/i.test(navigator.userAgent);
    const isWinDesktop = Boolean(window.pywebview) || /windows/i.test(navigator.userAgent);
    const dlUrl = (isWinDesktop && info.exeUrl) ? info.exeUrl : (isAndroid && info.apkUrl ? info.apkUrl : (info.apkUrl || info.exeUrl || ''));
    const safeDl = /^https?:\/\//i.test(dlUrl) ? dlUrl : '';
    const safeApk = /^https?:\/\//i.test(info.apkUrl || '') ? info.apkUrl : '';
    const safeExe = /^https?:\/\//i.test(info.exeUrl || '') ? info.exeUrl : '';

    this.openModal(
      info.title || 'تحديث جديد متاح!',
      `<div style="text-align:center">
        <div style="font-size:2.4rem;margin-bottom:6px">🚀</div>
        <div style="font-size:0.9rem;color:var(--text-muted)">
          الإصدار الحالي: <strong>v${escapeHtml(APP_VERSION)}</strong> → الجديد: <strong style="color:#a78bfa">v${escapeHtml(info.version || info.versionCode)}</strong>
        </div>
      </div>
      <div class="update-notes-box">${escapeHtml(info.notes || 'يتوفر إصدار أحدث من Medhat TV يحتوي على تحسينات وإصلاحات.')}</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${safeDl ? `<a href="${escapeHtml(safeDl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="text-decoration:none">⬇️ تحميل التحديث الآن${isWinDesktop ? ' (EXE)' : (isAndroid ? ' (APK)' : '')}</a>` : ''}
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
          ${safeApk && safeApk !== safeDl ? `<a href="${escapeHtml(safeApk)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" style="text-decoration:none">تحميل APK</a>` : ''}
          ${safeExe && safeExe !== safeDl ? `<a href="${escapeHtml(safeExe)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" style="text-decoration:none">تحميل EXE</a>` : ''}
        </div>
        ${info.force ? '' : `<button class="btn btn-secondary" id="updateLaterBtn">لاحقاً</button>`}
      </div>`
    );

    const later = document.getElementById('updateLaterBtn');
    if (later) later.addEventListener('click', () => this.closeModal());
    const closeBtn = document.getElementById('modalCloseBtn');
    if (closeBtn) closeBtn.style.visibility = info.force ? 'hidden' : 'visible';
  },

  openVodSearchModal() {
    this.openModal(
      'بحث في الأفلام العربية الكلاسيكية (Archive.org)',
      '<div class="form-grid"><div style="display:flex;gap:8px"><input id="vodQInput" type="text" placeholder="ابحث عن فيلم أو مسرحية..." value="فيلم عربي"><button class="btn btn-primary btn-sm" id="vodQBtn">بحث</button></div><div id="vodSearchRes" style="max-height:360px;overflow-y:auto"></div></div>'
    );
    const run = async () => {
      const q = document.getElementById('vodQInput').value.trim();
      const box = document.getElementById('vodSearchRes');
      box.innerHTML = '<p style="text-align:center;color:var(--text-muted)">جاري البحث...</p>';
      try {
        const url = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent('(' + q + ') AND mediatype:movies AND format:MPEG4') + '&fl[]=identifier&fl[]=title&fl[]=year&rows=12&output=json&sort[]=downloads+desc';
        const data = await (await fetch(url)).json();
        const docs = (data.response && data.response.docs) || [];
        box.innerHTML = docs.length ? docs.map((d) => '<div class="playlist-row" style="cursor:pointer" data-ident="' + escapeHtml(d.identifier) + '" data-title="' + escapeHtml(d.title || d.identifier) + '"><div class="playlist-row-info"><div class="playlist-row-title">' + escapeHtml(d.title || d.identifier) + '</div><div class="playlist-row-url">' + escapeHtml(d.year || '') + ' • archive.org</div></div><span class="btn btn-primary btn-sm">▶ تشغيل</span></div>').join('') : '<p style="text-align:center;color:var(--text-muted)">لا توجد نتائج.</p>';
        box.querySelectorAll('[data-ident]').forEach((row) => {
          row.addEventListener('click', async () => {
            showToast('جاري تجهيز رابط الفيلم...');
            try {
              const meta = await (await fetch('https://archive.org/metadata/' + row.dataset.ident)).json();
              const mp4 = (meta.files || []).find((f) => /\.mp4$/i.test(f.name || '') && !/thumb/i.test(f.name || ''));
              if (!mp4) { showToast('لا يوجد ملف MP4 مباشر', 'error'); return; }
              this.closeModal();
              MedhatPlayer.open({ id: 'arc_' + row.dataset.ident, name: row.dataset.title, group: 'Archive.org', isLive: false, servers: [{ label: 'MP4 مباشر', url: 'https://archive.org/download/' + row.dataset.ident + '/' + encodeURIComponent(mp4.name) }] });
            } catch { showToast('تعذّر تشغيل الفيلم', 'error'); }
          });
        });
      } catch { box.innerHTML = '<p style="color:#f87171;text-align:center">فشل الاتصال بـ Archive.org</p>'; }
    };
    document.getElementById('vodQBtn').addEventListener('click', run);
    run();
  },

  // ---------------- Modal: Add Single Channel ----------------
  openAddChannelModal(defaultCat = 'custom') {
    this.openModal(
      'إضافة قناة جديدة',
      `<div class="form-grid">
        <div class="field">
          <label for="mChName">اسم القناة *</label>
          <input id="mChName" type="text" placeholder="مثال: قناة الأخبار المباشرة">
        </div>
        <div class="form-grid cols-2">
          <div class="field">
            <label for="mChCat">القسم</label>
            <select id="mChCat">
              ${DataStore.categories.map((c) => `<option value="${c.id}" ${c.id === defaultCat ? 'selected' : ''}>${escapeHtml(c.icon)} ${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="mChLogo">رابط الشعار (اختياري)</label>
            <input id="mChLogo" type="url" dir="ltr" placeholder="https://.../logo.png">
          </div>
        </div>
        <div class="field">
          <label for="mChUrl1">رابط البث الأساسي (سيرفر 1 — HLS/MP4/YouTube) *</label>
          <input id="mChUrl1" type="url" dir="ltr" placeholder="https://.../live.m3u8">
        </div>
        <div class="field">
          <label for="mChUrl2">رابط سيرفر احتياطي (سيرفر 2 — اختياري)</label>
          <input id="mChUrl2" type="url" dir="ltr" placeholder="https://.../backup.m3u8">
        </div>
        <button class="btn btn-primary" id="mSaveChBtn">حفظ وتشغيل</button>
      </div>`
    );

    document.getElementById('mSaveChBtn').addEventListener('click', () => {
      const name = document.getElementById('mChName').value.trim();
      const category = document.getElementById('mChCat').value;
      const logo = document.getElementById('mChLogo').value.trim();
      const url1 = document.getElementById('mChUrl1').value.trim();
      const url2 = document.getElementById('mChUrl2').value.trim();

      if (!name || !/^https?:\/\//i.test(url1)) {
        showToast('أدخل اسم القناة ورابط بث صحيح (http/https)', 'error');
        return;
      }

      const servers = [{ label: 'سيرفر 1', url: url1 }];
      if (/^https?:\/\//i.test(url2)) servers.push({ label: 'سيرفر 2', url: url2 });

      const ch = {
        id: `manual_${Date.now()}`,
        name,
        category,
        logo: /^https?:\/\//i.test(logo) ? logo : '',
        country: '',
        group: 'مخصص',
        isLive: true,
        sourceId: 'manual_single',
        servers
      };
      DataStore.addCustomChannel(ch);
      this.closeModal();
      showToast('تمت إضافة القناة بنجاح', 'success');
      this.renderCurrentRoute();
      MedhatPlayer.open(ch, DataStore.getChannelsByCategory(category));
    });
  },

  // ---------------- Modal: Add Match ----------------
  openAddMatchModal() {
    this.openModal(
      'إضافة مباراة جديدة',
      `<div class="form-grid">
        <div class="field">
          <label for="mmLeague">البطولة *</label>
          <input id="mmLeague" type="text" placeholder="مثال: الدوري المصري الممتاز">
        </div>
        <div class="form-grid cols-2">
          <div class="field">
            <label for="mmHome">الفريق الأول *</label>
            <input id="mmHome" type="text" placeholder="الأهلي">
          </div>
          <div class="field">
            <label for="mmAway">الفريق الثاني *</label>
            <input id="mmAway" type="text" placeholder="الزمالك">
          </div>
        </div>
        <div class="form-grid cols-2">
          <div class="field">
            <label for="mmStatus">الحالة</label>
            <select id="mmStatus">
              <option value="live">مباشر الآن</option>
              <option value="upcoming" selected>قادمة</option>
              <option value="ended">انتهت</option>
            </select>
          </div>
          <div class="field">
            <label for="mmTime">التوقيت</label>
            <input id="mmTime" type="text" placeholder="21:00" value="21:00">
          </div>
        </div>
        <div class="form-grid cols-2">
          <div class="field">
            <label for="mmChannel">اسم القناة</label>
            <input id="mmChannel" type="text" placeholder="بث رياضي">
          </div>
          <div class="field">
            <label for="mmComm">المعلق</label>
            <input id="mmComm" type="text" placeholder="اختياري">
          </div>
        </div>
        <div class="field">
          <label for="mmStream">رابط بث المباراة (HLS / YouTube — اختياري)</label>
          <input id="mmStream" type="url" dir="ltr" placeholder="https://.../match.m3u8">
        </div>
        <button class="btn btn-primary" id="mmSaveBtn">حفظ المباراة</button>
      </div>`
    );

    document.getElementById('mmSaveBtn').addEventListener('click', () => {
      const league = document.getElementById('mmLeague').value.trim() || 'مباراة';
      const homeName = document.getElementById('mmHome').value.trim();
      const awayName = document.getElementById('mmAway').value.trim();
      const status = document.getElementById('mmStatus').value;
      const time = document.getElementById('mmTime').value.trim() || '--:--';
      const channelName = document.getElementById('mmChannel').value.trim() || 'قناة مخصصة';
      const commentator = document.getElementById('mmComm').value.trim() || '—';
      const streamUrl = document.getElementById('mmStream').value.trim();

      if (!homeName || !awayName) {
        showToast('أدخل اسم الفريقين', 'error');
        return;
      }

      DataStore.addMatch({
        id: `m_${Date.now()}`,
        league,
        status,
        minute: status === 'live' ? "1'" : '',
        time,
        home: { name: homeName, short: homeName.slice(0, 3), c1: '#e50914', c2: '#7f1d1d' },
        away: { name: awayName, short: awayName.slice(0, 3), c1: '#2563eb', c2: '#1e3a8a' },
        scoreHome: status === 'upcoming' ? null : 0,
        scoreAway: status === 'upcoming' ? null : 0,
        channelName,
        commentator,
        streamUrl: /^https?:\/\//i.test(streamUrl) ? streamUrl : ''
      });

      this.closeModal();
      showToast('تمت إضافة المباراة إلى الجدول', 'success');
      this.navigate('matches');
    });
  }
};

window.MedhatHandleBack = () => App.handleBackButton();
window.addEventListener('DOMContentLoaded', () => App.init());
