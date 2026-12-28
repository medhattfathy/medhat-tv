/* =====================================================================
   Medhat TV — Built-in Pro Video Player (HLS.js + Native + MP4 + YouTube)
   Zero external player download required!
   ===================================================================== */

const ASPECT_MODES = [
  { key: 'contain', label: 'ملائمة', cls: '' },
  { key: 'cover', label: 'ملء', cls: 'fit-cover' },
  { key: 'fill', label: 'تمديد', cls: 'fit-fill' }
];

function extractYouTubeEmbedUrl(url) {
  if (!url) return null;
  // Support YouTube channel live stream embeds (e.g. ON Sport / Kora Plus)
  const chLive = url.match(/youtube\.com\/embed\/live_stream\?channel=(UC[a-zA-Z0-9_-]{22})/);
  if (chLive && chLive[1]) {
    return `https://www.youtube.com/embed/live_stream?channel=${chLive[1]}&autoplay=1&rel=0`;
  }
  // Support full YouTube playlists (all episodes of a series!)
  const pl = url.match(/[?&]list=([a-zA-Z0-9_-]{12,})/);
  if (pl && pl[1] && /youtube\.com\/(?:playlist|watch)/i.test(url)) {
    return `https://www.youtube.com/embed/videoseries?list=${pl[1]}&autoplay=1&rel=0`;
  }
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/live\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  if (m && m[1]) {
    return `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0&playsinline=1`;
  }
  return null;
}

function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const MedhatPlayer = {
  hls: null,
  currentChannel: null,
  playlist: [],
  currentIndex: -1,
  serverIndex: 0,
  aspectIdx: 0,
  hideTimer: null,
  statsTimer: null,
  speedIdx: 1,
  isOpen: false,
  isDesktopFs: false,
  isMobileFs: false,
  _hasHistoryEntry: false,
  _skipNextPop: false,
  _netRetries: 0,
  _retryTimer: null,
  _manifestParsed: false,
  _pinchStartDist: 0,
  _pinchStartMidY: 0,
  _pinchHandled: false,
  lastTapTime: 0,
  onFavChange: null,

  init() {
    this.el = {
      overlay: document.getElementById('playerOverlay'),
      stage: document.getElementById('playerStage'),
      video: document.getElementById('videoEl'),
      embed: document.getElementById('embedEl'),
      controls: document.getElementById('playerControls'),
      loader: document.getElementById('playerLoader'),
      loaderText: document.getElementById('playerLoaderText'),
      error: document.getElementById('playerError'),
      errorTitle: document.getElementById('playerErrorTitle'),
      errorMsg: document.getElementById('playerErrorMsg'),
      retryBtn: document.getElementById('playerRetryBtn'),
      nextServerErrBtn: document.getElementById('playerNextServerBtn'),
      nextChannelErrBtn: document.getElementById('playerNextChannelBtn'),
      closeBtn: document.getElementById('playerCloseBtn'),
      title: document.getElementById('playerTitle'),
      meta: document.getElementById('playerMeta'),
      favBtn: document.getElementById('playerFavBtn'),
      zapToggleBtn: document.getElementById('playerZapToggleBtn'),
      zapPanel: document.getElementById('playerZapPanel'),
      zapCloseBtn: document.getElementById('zapCloseBtn'),
      zapTitle: document.getElementById('zapPanelTitle'),
      zapList: document.getElementById('zapChannelList'),
      playBtn: document.getElementById('playerPlayBtn'),
      playIcon: document.getElementById('playIcon'),
      pauseIcon: document.getElementById('pauseIcon'),
      seekBackBtn: document.getElementById('playerSeekBackBtn'),
      seekFwdBtn: document.getElementById('playerSeekFwdBtn'),
      serversRow: document.getElementById('playerServersRow'),
      seekRow: document.getElementById('playerSeekRow'),
      seekBar: document.getElementById('playerSeekBar'),
      timeCur: document.getElementById('playerTimeCurrent'),
      timeDur: document.getElementById('playerTimeDuration'),
      muteBtn: document.getElementById('playerMuteBtn'),
      volOnIcon: document.getElementById('volOnIcon'),
      volOffIcon: document.getElementById('volOffIcon'),
      volume: document.getElementById('playerVolume'),
      prevChBtn: document.getElementById('playerPrevChBtn'),
      nextChBtn: document.getElementById('playerNextChBtn'),
      qualityBtn: document.getElementById('playerQualityBtn'),
      qualityLabel: document.getElementById('playerQualityLabel'),
      qualityPopup: document.getElementById('playerQualityPopup'),
      statsPill: document.getElementById('playerStatsPill'),
      speedBtn: document.getElementById('playerSpeedBtn'),
      replayBtn: document.getElementById('playerReplayBtn'),
      aspectBtn: document.getElementById('playerAspectBtn'),
      pipBtn: document.getElementById('playerPipBtn'),
      castBtn: document.getElementById('playerCastBtn'),
      fsBtn: document.getElementById('playerFullscreenBtn'),
      fsEnterIcon: document.getElementById('fsEnterIcon'),
      fsExitIcon: document.getElementById('fsExitIcon')
    };

    this.bindEvents();
  },

  bindEvents() {
    const e = this.el;
    const v = e.video;

    e.closeBtn.addEventListener('click', () => this.close());
    e.playBtn.addEventListener('click', () => this.togglePlay());
    e.seekBackBtn.addEventListener('click', () => this.seekBy(-10));
    e.seekFwdBtn.addEventListener('click', () => this.seekBy(10));
    e.muteBtn.addEventListener('click', () => this.toggleMute());
    e.volume.addEventListener('input', () => {
      v.volume = parseFloat(e.volume.value);
      v.muted = v.volume === 0;
      this.syncVolumeUI();
    });

    e.seekBar.addEventListener('input', () => {
      if (isFinite(v.duration) && v.duration > 0) {
        v.currentTime = (parseFloat(e.seekBar.value) / 100) * v.duration;
      }
    });

    e.aspectBtn.addEventListener('click', () => this.cycleAspect());
    if (e.speedBtn) e.speedBtn.addEventListener('click', () => this.cycleSpeed());
    if (e.replayBtn) e.replayBtn.addEventListener('click', () => this.replayLast10());
    e.pipBtn.addEventListener('click', () => this.togglePiP());
    e.castBtn.addEventListener('click', () => this.triggerCast());
    e.fsBtn.addEventListener('click', () => this.toggleFullscreen());
    e.favBtn.addEventListener('click', () => this.toggleFavorite());
    e.prevChBtn.addEventListener('click', () => this.stepChannel(-1));
    e.nextChBtn.addEventListener('click', () => this.stepChannel(1));
    e.zapToggleBtn.addEventListener('click', () => this.toggleZapPanel());
    e.zapCloseBtn.addEventListener('click', () => e.zapPanel.classList.add('hidden'));

    e.qualityBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      e.qualityPopup.classList.toggle('hidden');
    });

    e.retryBtn.addEventListener('click', () => this.loadServer(this.serverIndex));
    e.nextServerErrBtn.addEventListener('click', () => this.tryNextServer());
    e.nextChannelErrBtn.addEventListener('click', () => this.stepChannel(1));

    // Toggle controls on tap / show on mousemove
    e.stage.addEventListener('mousemove', () => this.showControls());
    e.stage.addEventListener('click', (ev) => {
      if (ev.target.closest('button, input, .quality-popup, .player-error')) return;
      e.qualityPopup.classList.add('hidden');
      const now = Date.now();
      if (now - this.lastTapTime < 280) {
        const rect = e.stage.getBoundingClientRect();
        const relX = (ev.clientX - rect.left) / rect.width;
        if (relX < 0.35) this.seekBy(-10);
        else if (relX > 0.65) this.seekBy(10);
        else this.togglePlay();
      } else {
        if (e.controls.classList.contains('idle')) this.showControls();
        else this.hideControlsNow();
      }
      this.lastTapTime = now;
    });

    // Video lifecycle events
    v.addEventListener('waiting', () => this.setLoading(true, 'بنحمّل شوية عشان ما يقطعش...'));
    v.addEventListener('loadstart', () => this.setLoading(true, 'بنوصلك بالسيرفر...'));
    v.addEventListener('canplay', () => this.setLoading(false));
    v.addEventListener('playing', () => {
      this._netRetries = 0;
      this.setLoading(false);
      e.error.classList.add('hidden');
      this.syncPlayUI();
    });
    v.addEventListener('pause', () => this.syncPlayUI());
    v.addEventListener('volumechange', () => this.syncVolumeUI());
    v.addEventListener('timeupdate', () => this.syncSeekUI());
    v.addEventListener('durationchange', () => this.syncSeekUI());
    v.addEventListener('error', () => {
      if (!this.isOpen || !e.embed.classList.contains('hidden')) return;
      if (!navigator.onLine) {
        this.handleStreamError(
          'باين إن الموبايل أو الواي فاي فصل نت خالص! راجع الباقة أو الراوتر وجرّب تاني.',
          'النت فاصل عندك يا معلم 📶'
        );
      } else {
        this.handleStreamError(
          'النت عندك تمام بس القناة مش راضية تتفك أو الرابط واقع من السيرفر نفسه. جرّب سيرفر بديل أو قناة تانية!',
          'السيرفر مش متجاوب معانا 😵'
        );
      }
    });

    // Two-finger pinch-in OR pull-back gesture to exit fullscreen on mobile!
    e.overlay.addEventListener('touchstart', (ev) => {
      if (ev.touches.length === 2) {
        const t1 = ev.touches[0];
        const t2 = ev.touches[1];
        this._pinchStartDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        this._pinchStartMidY = (t1.clientY + t2.clientY) / 2;
        this._pinchHandled = false;
      }
    }, { passive: true });

    e.overlay.addEventListener('touchmove', (ev) => {
      if (ev.touches.length !== 2 || this._pinchHandled) return;
      const t1 = ev.touches[0];
      const t2 = ev.touches[1];
      const curDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const curMidY = (t1.clientY + t2.clientY) / 2;
      const pinchedIn = this._pinchStartDist - curDist > 55;
      const pulledBack = curMidY - this._pinchStartMidY > 80;

      if (pinchedIn || pulledBack) {
        this._pinchHandled = true;
        const isFs = Boolean(
          document.fullscreenElement ||
          document.webkitFullscreenElement ||
          this.isDesktopFs ||
          this.isMobileFs
        );
        if (isFs) {
          ev.preventDefault();
          this.exitAllFullscreen();
          window.showToast && window.showToast('تم إلغاء ملء الشاشة 🤏');
        } else if (!e.zapPanel.classList.contains('hidden')) {
          ev.preventDefault();
          e.zapPanel.classList.add('hidden');
        }
      }
    }, { passive: false });

    const resetPinch = () => {
      this._pinchStartDist = 0;
      this._pinchStartMidY = 0;
      this._pinchHandled = false;
    };
    e.overlay.addEventListener('touchend', resetPinch, { passive: true });
    e.overlay.addEventListener('touchcancel', resetPinch, { passive: true });

    document.addEventListener('fullscreenchange', () => this.syncFullscreenUI());
    document.addEventListener('webkitfullscreenchange', () => this.syncFullscreenUI());
    v.addEventListener('webkitendfullscreen', () => this.syncFullscreenUI());
    document.addEventListener('keydown', (ev) => this.handleKeydown(ev));
  },

  resolveStreamUrl(rawUrl, forceProxy = false) {
    const u = String(rawUrl || '').trim();
    const isHttpsPage = location.protocol === 'https:';
    const isHttpStream = /^http:\/\//i.test(u);
    const proxy = (DataStore.settings.httpsProxyUrl || '').trim();
    const canProxy = Boolean(proxy && /^https:\/\//i.test(proxy));

    if (canProxy && (forceProxy || (isHttpsPage && isHttpStream))) {
      const normalized = proxy.includes('?url=') ? proxy : (proxy.endsWith('/') ? `${proxy}?url=` : `${proxy}/?url=`);
      return { url: `${normalized}${encodeURIComponent(u)}`, proxied: true, blockedMixed: false };
    }
    return { url: u, proxied: false, blockedMixed: isHttpsPage && isHttpStream };
  },

  open(channel, playlist = [], options = {}) {
    if (!channel || !channel.servers || !channel.servers.length) {
      window.showToast && window.showToast('مفيش رابط بث شغال للقناة دي دلوقتي', 'error');
      return;
    }

    this.currentChannel = channel;
    this.playlist = playlist.length ? playlist : [channel];
    this.currentIndex = Math.max(0, this.playlist.findIndex((c) => c.id === channel.id));
    this.panelLabel = options.panelLabel || '';

    let startSrv = 0;
    const isHttpsPage = location.protocol === 'https:';
    const hasProxy = Boolean((DataStore.settings.httpsProxyUrl || '').trim());

    // Prefer HTTPS server automatically when running inside an https:// page without a proxy
    if (isHttpsPage && !hasProxy && channel.servers.length > 1) {
      const idxHttps = channel.servers.findIndex((s) => /^https:\/\//i.test(s.url || ''));
      if (idxHttps !== -1) startSrv = idxHttps;
    }
    // If Data Saver (480p) is enabled, automatically pick a 480p/360p/SD server if the channel has one!
    if (DataStore.settings.prefer480p && channel.servers.length > 1) {
      const idx480 = channel.servers.findIndex((s) => {
        const usable = !isHttpsPage || hasProxy || /^https:\/\//i.test(s.url || '');
        return usable && /\b(480p|576p|360p|sd)\b/i.test(`${s.quality || ''} ${s.label || ''} ${s.url || ''}`);
      });
      if (idx480 !== -1) startSrv = idx480;
    }
    const wasOpen = this.isOpen;
    this.serverIndex = startSrv;
    this.isOpen = true;

    if (!wasOpen && !this._hasHistoryEntry) {
      try {
        history.pushState({ medhatOverlay: 'player' }, '', location.href);
        this._hasHistoryEntry = true;
      } catch {}
    }

    this.el.overlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    DataStore.recordRecent(channel.id);
    this.renderMeta();
    this.renderServers();
    this.renderZapList();
    this.syncFavUI();
    this.showControls();
    this.startStatsLoop();
    if (options.openPanel && this.playlist.length > 1) {
      this.el.zapPanel.classList.remove('hidden');
    }
    this.loadServer(startSrv);
  },

  close(opts = {}) {
    const fromPopstate = Boolean(opts && opts.fromPopstate);
    const skipHistoryBack = Boolean(opts && opts.skipHistoryBack);
    this.isOpen = false;
    clearInterval(this.statsTimer);
    if (this.el.statsPill) this.el.statsPill.classList.add('hidden');
    this.destroyStream();
    this.el.overlay.classList.add('hidden');
    this.el.zapPanel.classList.add('hidden');
    this.el.qualityPopup.classList.add('hidden');
    document.body.style.overflow = '';
    if (this.isDesktopFs && window.pywebview && window.pywebview.api && window.pywebview.api.set_fullscreen) {
      window.pywebview.api.set_fullscreen(false).catch(() => {});
      this.isDesktopFs = false;
    }
    if (this.isMobileFs) {
      this.isMobileFs = false;
      this.el.overlay.classList.remove('is-mobile-fs');
    }
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      try {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch {}
    }
    this.syncFullscreenUI();
    try {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    } catch {}
    clearTimeout(this.hideTimer);

    if (this._hasHistoryEntry) {
      this._hasHistoryEntry = false;
      if (!fromPopstate && !skipHistoryBack) {
        this._skipNextPop = true;
        try { history.back(); } catch { this._skipNextPop = false; }
      }
    }
  },

  replaceEmbedIframe(srcUrl = '', hidden = true) {
    const oldEl = this.el.embed;
    if (!oldEl) return;
    const fresh = document.createElement('iframe');
    fresh.id = 'embedEl';
    fresh.className = hidden ? 'embed-frame hidden' : 'embed-frame';
    fresh.setAttribute('allowfullscreen', '');
    fresh.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
    fresh.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    if (srcUrl) fresh.src = srcUrl;
    oldEl.replaceWith(fresh);
    this.el.embed = fresh;
  },

  destroyStream() {
    clearTimeout(this._retryTimer);
    this._retryTimer = null;
    this._manifestParsed = false;
    if (this.hls) {
      try { this.hls.destroy(); } catch {}
      this.hls = null;
    }
    this.el.video.pause();
    this.el.video.removeAttribute('src');
    this.el.video.load();
    this.replaceEmbedIframe('', true);
    this.el.video.classList.remove('hidden');
  },

  loadServer(index, isRetry = false, forceProxy = false) {
    const ch = this.currentChannel;
    if (!ch || !ch.servers[index]) return;

    if (!isRetry) this._netRetries = 0;
    this._triedProxy = forceProxy;
    this.serverIndex = index;
    const server = ch.servers[index];
    const rawUrl = server.url.trim();
    const resolved = this.resolveStreamUrl(rawUrl, forceProxy);
    const url = resolved.url;
    if (resolved.proxied) this._triedProxy = true;

    this.destroyStream();
    this.el.error.classList.add('hidden');
    this.el.qualityPopup.classList.add('hidden');
    this.el.qualityLabel.textContent = 'تلقائي';
    this.el.qualityBtn.classList.add('hidden');
    this.setLoading(true, `بنشغّللك ${server.label || 'السيرفر'}...`);
    this.renderServers();
    this.renderMeta();

    // Clear honest error if an http:// stream is opened on an https:// page without a proxy
    if (resolved.blockedMixed) {
      const hasHttpsAlt = ch.servers.findIndex((s, i) => i !== index && /^https:\/\//i.test(s.url || ''));
      if (DataStore.settings.autoFailover && hasHttpsAlt !== -1) {
        this.loadServer(hasHttpsAlt);
        return;
      }
      this.handleStreamError(
        'الرابط ده بيشتغل بـ http:// والمتصفح بيمنعه جوه صفحات https://. شغّل القناة من تطبيق APK أو EXE أو فعّل البروكسي من الإعدادات.',
        'المتصفح مانع الرابط ده 🛡️'
      );
      return;
    }

    // 1) YouTube embed support (replace iframe node so zero stray history entries are pushed!)
    const ytEmbed = extractYouTubeEmbedUrl(rawUrl);
    if (ytEmbed) {
      this.el.video.classList.add('hidden');
      this.replaceEmbedIframe(ytEmbed, false);
      this.setLoading(false);
      this.el.controls.classList.remove('idle');
      return;
    }

    const isHls = /\.m3u8(\?|$|#)/i.test(rawUrl) || rawUrl.includes('/hls/') || rawUrl.includes('manifest');

    // 2) HLS.js built-in engine (with auto-retry for transient 504 / timeout blips)
    if (isHls && window.Hls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
        maxBufferLength: 30,
        manifestLoadingTimeOut: 15000,
        manifestLoadingMaxRetry: 4,
        manifestLoadingRetryDelay: 900,
        levelLoadingTimeOut: 15000,
        levelLoadingMaxRetry: 4,
        levelLoadingRetryDelay: 900,
        fragLoadingTimeOut: 20000,
        fragLoadingMaxRetry: 4,
        fragLoadingRetryDelay: 900
      });
      this.hls = hls;

      hls.loadSource(url);
      hls.attachMedia(this.el.video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        this._manifestParsed = true;
        this._netRetries = 0;
        this.buildQualityMenu(data.levels || []);
        this.el.video.play().catch(() => {
          this.setLoading(false);
        });
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        if (hls.autoLevelEnabled) {
          const lvl = hls.levels[data.level];
          this.el.qualityLabel.textContent = lvl && lvl.height ? `تلقائي (${lvl.height}p)` : 'تلقائي';
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (!data.fatal) return;
        const code = (data.response && data.response.code) ? Number(data.response.code) : 0;
        // Don't waste retries on hard auth/not-found errors (401/403/404/410)
        const isHardAuthError = code === 401 || code === 403 || code === 404 || code === 410;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          // Auto CORS-proxy fallback! If direct browser request got blocked (status 0, e.g. beIN XTRA amagi.tv), retry immediately via Cloudflare Worker proxy!
          const hasProxy = Boolean((DataStore.settings.httpsProxyUrl || '').trim());
          if (navigator.onLine && code === 0 && !this._triedProxy && hasProxy) {
            this._triedProxy = true;
            this.setLoading(true, 'بنعدّي الحجب عن طريق البروكسي...');
            this.loadServer(this.serverIndex, true, true);
            return;
          }
          if (navigator.onLine && !isHardAuthError && this._netRetries < 2) {
            this._netRetries += 1;
            const attempt = this._netRetries;
            const delayMs = attempt === 1 ? 1000 : 1800;
            this.setLoading(true, `انقطاع لحظي — جاري إعادة الاتصال تلقائياً (${attempt}/2)...`);
            clearTimeout(this._retryTimer);
            this._retryTimer = setTimeout(() => {
              if (!this.isOpen || this.hls !== hls) return;
              if (this._manifestParsed) {
                hls.startLoad();
              } else {
                this.loadServer(this.serverIndex, true, this._triedProxy);
              }
            }, delayMs);
            return;
          }
          if (DataStore.settings.autoFailover && this.serverIndex + 1 < ch.servers.length) {
            window.showToast && window.showToast('بننقلك ع السيرفر الاحتياطي...');
            this.loadServer(this.serverIndex + 1);
            return;
          }
          const errInfo = this.classifyError(data);
          this.handleStreamError(errInfo.msg, errInfo.title);
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
        } else {
          const errInfo = this.classifyError(data);
          this.handleStreamError(errInfo.msg, errInfo.title);
        }
      });
      return;
    }

    // 3) Native HLS (Safari/iOS) or direct MP4/WebM
    this.el.video.src = url;
    this.el.video.play().catch(() => {
      this.setLoading(false);
    });
  },

  classifyError(data) {
    if (!navigator.onLine) {
      return {
        title: 'النت فاصل عندك يا معلم 📶',
        msg: 'باين إن الموبايل أو الواي فاي فصل نت خالص! راجع الباقة أو الراوتر وبعدين دوس إعادة المحاولة.'
      };
    }
    const code = (data && data.response && data.response.code) ? Number(data.response.code) : 0;
    const details = String((data && data.details) || '');

    if (code === 401 || code === 403) {
      return {
        title: 'السيرفر قافل الباب في وشنا 🔒',
        msg: `المشكلة مش من النت عندك خالص — السيرفر الأصلي بتاع القناة قفل البث أو طلب تصريح دخول (${code}). جرّب قناة تانية لحد ما المصدر يرجع يفتح!`
      };
    }
    if (code === 404 || code === 410) {
      return {
        title: 'الرابط اتشال من السيرفر 🧹',
        msg: `النت عندك زي الفل، بس القناة نفسها غيّرت رابطها أو وقفت البث مؤقتاً (${code}). دوس تحديث للقسم أو جرّب قناة تانية.`
      };
    }
    if (code >= 500) {
      return {
        title: 'السيرفر واقع ومُجهَد دلوقتي 😵',
        msg: `المشكلة مش من عندك — سيرفر القناة عليه ضغط عالي أو واقع مؤقتاً (${code}). استنى ثواني وجرّب إعادة المحاولة أو انقل لسيرفر بديل!`
      };
    }
    if (/TimeOut|timeout/i.test(details)) {
      return {
        title: 'السيرفر نايم ومش بيرد ⏳',
        msg: 'اتأخر جداً في الرد! يا إما النت عندك تقيل شوية يا إما السيرفر مهنّج من الزحمة. جرّب إعادة المحاولة أو قلل الجودة.'
      };
    }
    if (data && data.type === (window.Hls && Hls.ErrorTypes.MEDIA_ERROR)) {
      return {
        title: 'الصورة مهنّجة من المصدر 🎬',
        msg: 'حصل لخبطة في تشغيل ملف الفيديو نفسه. جرّب إعادة المحاولة أو بدّل السيرفر.'
      };
    }
    return {
      title: 'مش عارفين نوصل للسيرفر 📡',
      msg: 'حصل مشكلة في الاتصال — لو باقي القنوات شغالة عندك يبقى العيب من السيرفر نفسه، ولو كله واقف يبقى بص ع النت عندك!'
    };
  },

  handleStreamError(message, title = 'السيرفر مش راضي يفتح 😕') {
    this.setLoading(false);
    const ch = this.currentChannel;
    const hasNextServer = ch && ch.servers && this.serverIndex + 1 < ch.servers.length;
    this.el.errorTitle.textContent = title;
    this.el.errorMsg.textContent = message;
    this.el.nextServerErrBtn.classList.toggle('hidden', !hasNextServer);
    this.el.error.classList.remove('hidden');
    this.showControls();
  },

  tryNextServer() {
    const ch = this.currentChannel;
    if (!ch || !ch.servers) return;
    const next = (this.serverIndex + 1) % ch.servers.length;
    this.loadServer(next);
  },

  buildQualityMenu(levels) {
    if (!levels || levels.length < 2) {
      this.el.qualityBtn.classList.add('hidden');
      return;
    }
    this.el.qualityBtn.classList.remove('hidden');
    const items = [{ label: 'تلقائي (Auto)', level: -1 }];
    const seen = new Set();
    let best480Idx = -1;
    let best480Diff = Infinity;

    levels
      .map((l, idx) => ({ height: l.height || 0, bitrate: l.bitrate || 0, idx }))
      .sort((a, b) => b.height - a.height)
      .forEach((l) => {
        const key = l.height || l.bitrate;
        if (seen.has(key)) return;
        seen.add(key);
        let label = '';
        if (l.height >= 1080) label = `${l.height}p FHD`;
        else if (l.height >= 720) label = `${l.height}p HD`;
        else if (l.height >= 460 && l.height <= 500) label = `${l.height}p (توفير نت)`;
        else if (l.height > 0) label = `${l.height}p (خفيفة)`;
        else label = `${Math.round(l.bitrate / 1000)} kbps`;
        items.push({ label, level: l.idx, height: l.height });

        if (l.height > 0 && l.height <= 500) {
          const diff = Math.abs(l.height - 480);
          if (diff < best480Diff) {
            best480Diff = diff;
            best480Idx = l.idx;
          }
        }
      });

    // Auto-select 480p (or closest lower level) when "تفضيل 480p" setting is ON
    let activeLevel = -1;
    if (DataStore.settings.prefer480p && best480Idx !== -1 && this.hls) {
      this.hls.currentLevel = best480Idx;
      activeLevel = best480Idx;
      const chosen = items.find((x) => x.level === best480Idx);
      if (chosen) this.el.qualityLabel.textContent = `${chosen.height}p`;
    }

    this.el.qualityPopup.innerHTML = items
      .map(
        (it) =>
          `<button class="quality-option ${it.level === activeLevel ? 'active' : ''}" data-level="${it.level}">
            <span>${it.label}</span>
          </button>`
      )
      .join('');

    this.el.qualityPopup.querySelectorAll('.quality-option').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const lvl = parseInt(btn.dataset.level, 10);
        if (this.hls) this.hls.currentLevel = lvl;
        this.el.qualityPopup.querySelectorAll('.quality-option').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.el.qualityLabel.textContent = lvl === -1 ? 'تلقائي' : btn.textContent.trim();
        this.el.qualityPopup.classList.add('hidden');
      });
    });
  },

  renderMeta() {
    const ch = this.currentChannel;
    if (!ch) return;
    const srv = ch.servers[this.serverIndex] || ch.servers[0];
    this.el.title.textContent = ch.name;
    this.el.meta.textContent = `${srv.label || 'سيرفر ' + (this.serverIndex + 1)} • ${ch.group || 'بث مدمج'}`;
  },

  renderServers() {
    const ch = this.currentChannel;
    if (!ch || !ch.servers) return;
    this.el.serversRow.innerHTML = ch.servers
      .map(
        (s, idx) =>
          `<button class="server-chip ${idx === this.serverIndex ? 'active' : ''}" data-srv="${idx}">
            ${window.escapeHtml ? window.escapeHtml(s.label || `سيرفر ${idx + 1}`) : (s.label || `سيرفر ${idx + 1}`)}
          </button>`
      )
      .join('');
    this.el.serversRow.querySelectorAll('.server-chip').forEach((btn) => {
      btn.addEventListener('click', () => this.loadServer(parseInt(btn.dataset.srv, 10)));
    });
  },

  renderZapList() {
    const list = this.playlist || [];
    const esc = window.escapeHtml || ((x) => x);
    this.el.zapTitle.textContent = this.panelLabel
      ? `${this.panelLabel} (${list.length})`
      : `قائمة القنوات (${list.length})`;
    this.el.zapList.innerHTML = list
      .map((ch, idx) => {
        const active = this.currentChannel && ch.id === this.currentChannel.id;
        const logoHtml = ch.logo
          ? `<img src="${esc(ch.logo)}" alt="" loading="lazy" onerror="this.remove()">`
          : esc(ch.shortLabel || (ch.name || 'TV').slice(0, 2).toUpperCase());
        return `<button class="zap-item ${active ? 'active' : ''}" data-idx="${idx}">
          <div class="zap-logo">${logoHtml}</div>
          <div class="zap-name">${esc(ch.name)}</div>
        </button>`;
      })
      .join('');

    this.el.zapList.querySelectorAll('.zap-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        const ch = this.playlist[idx];
        if (ch) {
          this.open(ch, this.playlist, { panelLabel: this.panelLabel, openPanel: !this.el.zapPanel.classList.contains('hidden') });
        }
      });
    });

    const activeBtn = this.el.zapList.querySelector('.zap-item.active');
    if (activeBtn) {
      setTimeout(() => activeBtn.scrollIntoView({ block: 'nearest' }), 30);
    }
  },

  toggleZapPanel() {
    this.el.zapPanel.classList.toggle('hidden');
  },

  stepChannel(dir) {
    if (!this.playlist || this.playlist.length < 2) return;
    const nextIdx = (this.currentIndex + dir + this.playlist.length) % this.playlist.length;
    this.open(this.playlist[nextIdx], this.playlist, {
      panelLabel: this.panelLabel,
      openPanel: !this.el.zapPanel.classList.contains('hidden')
    });
  },

  togglePlay() {
    if (!this.el.embed.classList.contains('hidden')) return;
    if (this.el.video.paused) this.el.video.play().catch(() => {});
    else this.el.video.pause();
    this.showControls();
  },

  seekBy(sec) {
    const v = this.el.video;
    if (!isFinite(v.duration) || v.duration <= 0) return;
    v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + sec));
    this.showControls();
  },

  toggleMute() {
    const v = this.el.video;
    v.muted = !v.muted;
    this.syncVolumeUI();
    this.showControls();
  },

  cycleAspect() {
    this.aspectIdx = (this.aspectIdx + 1) % ASPECT_MODES.length;
    const mode = ASPECT_MODES[this.aspectIdx];
    this.el.video.className = mode.cls;
    this.el.aspectBtn.textContent = mode.label;
    window.showToast && window.showToast(`نسبة العرض: ${mode.label}`);
  },

  cycleSpeed() {
    const speeds = [0.75, 1, 1.25, 1.5, 2];
    this.speedIdx = (this.speedIdx + 1) % speeds.length;
    const rate = speeds[this.speedIdx];
    this.el.video.playbackRate = rate;
    if (this.el.speedBtn) this.el.speedBtn.textContent = `${rate}x`;
    window.showToast && window.showToast(`سرعة التشغيل: ${rate}x`);
  },

  replayLast10() {
    const v = this.el.video;
    try {
      if (v.buffered && v.buffered.length > 0) {
        const start = v.buffered.start(0);
        const target = Math.max(start, v.currentTime - 10);
        v.currentTime = target;
        v.play().catch(() => {});
        window.showToast && window.showToast('↺ تم الرجوع 10 ثواني للإعادة');
      } else {
        this.seekBy(-10);
      }
    } catch {}
    this.showControls();
  },

  startStatsLoop() {
    clearInterval(this.statsTimer);
    const pill = this.el.statsPill;
    if (!pill) return;
    pill.classList.remove('hidden');
    this.statsTimer = setInterval(() => {
      if (!this.isOpen || !this.el.embed.classList.contains('hidden')) {
        pill.classList.add('hidden');
        return;
      }
      pill.classList.remove('hidden');
      const v = this.el.video;
      let bufSec = 0;
      try {
        for (let i = 0; i < v.buffered.length; i++) {
          if (v.buffered.start(i) <= v.currentTime && v.buffered.end(i) >= v.currentTime) {
            bufSec = Math.max(0, v.buffered.end(i) - v.currentTime);
            break;
          }
        }
      } catch {}
      const bw = this.hls && this.hls.bandwidthEstimate ? (this.hls.bandwidthEstimate / 1e6).toFixed(1) : '';
      pill.textContent = bw ? `⚡ ${bw} Mbps • بفر ${Math.round(bufSec)}ث` : `بفر ${Math.round(bufSec)}ث`;
    }, 1500);
  },

  async togglePiP() {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled && this.el.video.readyState >= 2) {
        await this.el.video.requestPictureInPicture();
      } else {
        window.showToast && window.showToast('ميزة صورة داخل صورة غير مدعومة لهذا البث', 'error');
      }
    } catch {
      window.showToast && window.showToast('تعذّر تفعيل صورة داخل صورة', 'error');
    }
  },

  async triggerCast() {
    const v = this.el.video;
    try {
      if (v.remote && typeof v.remote.prompt === 'function') {
        await v.remote.prompt();
      } else if (typeof v.webkitShowPlaybackTargetPicker === 'function') {
        v.webkitShowPlaybackTargetPicker();
      } else {
        window.showToast && window.showToast('استخدم قائمة المتصفح (Cast) للبث على الشاشة الذكية');
      }
    } catch {
      window.showToast && window.showToast('لم يتم العثور على شاشة قريبة للبث حالياً');
    }
  },

  async exitAllFullscreen() {
    if (this.isDesktopFs && window.pywebview && window.pywebview.api && typeof window.pywebview.api.set_fullscreen === 'function') {
      await window.pywebview.api.set_fullscreen(false).catch(() => {});
      this.isDesktopFs = false;
    }
    if (this.isMobileFs) {
      this.isMobileFs = false;
      this.el.overlay.classList.remove('is-mobile-fs');
    }
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch {}
    }
    try {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    } catch {}
    window.scrollTo(0, 0);
    this.syncFullscreenUI();
  },

  async toggleFullscreen() {
    try {
      // Native Windows EXE (pywebview / WebView2) true OS fullscreen
      if (window.pywebview && window.pywebview.api && typeof window.pywebview.api.toggle_fullscreen === 'function') {
        const nowFs = await window.pywebview.api.toggle_fullscreen();
        this.isDesktopFs = Boolean(nowFs);
        this.syncFullscreenUI();
        this.showControls();
        return;
      }

      if (document.fullscreenElement || document.webkitFullscreenElement || this.isMobileFs) {
        await this.exitAllFullscreen();
        this.showControls();
        return;
      }

      if (this.el.overlay.requestFullscreen) {
        try {
          await this.el.overlay.requestFullscreen();
          if (screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => {});
          }
          this.syncFullscreenUI();
          return;
        } catch {}
      }

      // iPhone Safari fallback for native HLS/MP4 video
      if (this.el.embed.classList.contains('hidden') && typeof this.el.video.webkitEnterFullscreen === 'function') {
        try {
          this.el.video.webkitEnterFullscreen();
          return;
        } catch {}
      }

      // Last fallback: CSS full-viewport expand (great for embedded iframes on mobile)
      this.isMobileFs = true;
      this.el.overlay.classList.add('is-mobile-fs');
      this.syncFullscreenUI();
      this.showControls();
    } catch {}
  },

  toggleFavorite() {
    if (!this.currentChannel) return;
    const added = DataStore.toggleFavorite(this.currentChannel.id);
    this.syncFavUI();
    window.showToast && window.showToast(added ? 'تمت الإضافة إلى المفضلة ❤️' : 'تمت الإزالة من المفضلة');
    if (this.onFavChange) this.onFavChange();
  },

  setLoading(show, text = 'جاري التحميل...') {
    this.el.loaderText.textContent = text;
    this.el.loader.classList.toggle('hidden', !show);
  },

  syncPlayUI() {
    const paused = this.el.video.paused;
    this.el.playIcon.classList.toggle('hidden', !paused);
    this.el.pauseIcon.classList.toggle('hidden', paused);
  },

  syncVolumeUI() {
    const v = this.el.video;
    const muted = v.muted || v.volume === 0;
    this.el.volOnIcon.classList.toggle('hidden', muted);
    this.el.volOffIcon.classList.toggle('hidden', !muted);
    this.el.volume.value = muted ? 0 : v.volume;
  },

  syncSeekUI() {
    const v = this.el.video;
    const isVod = isFinite(v.duration) && v.duration > 0 && v.duration < 86400 * 2;
    this.el.seekRow.classList.toggle('hidden', !isVod);
    if (isVod) {
      this.el.timeCur.textContent = formatTime(v.currentTime);
      this.el.timeDur.textContent = formatTime(v.duration);
      this.el.seekBar.value = (v.currentTime / v.duration) * 100;
    }
  },

  syncFullscreenUI() {
    const fs = Boolean(document.fullscreenElement || document.webkitFullscreenElement || this.isDesktopFs || this.isMobileFs);
    this.el.fsEnterIcon.classList.toggle('hidden', fs);
    this.el.fsExitIcon.classList.toggle('hidden', !fs);
  },

  syncFavUI() {
    if (!this.currentChannel) return;
    this.el.favBtn.classList.toggle('fav-active', DataStore.isFavorite(this.currentChannel.id));
  },

  showControls() {
    this.el.controls.classList.remove('idle');
    clearTimeout(this.hideTimer);
    if (!this.el.video.paused && this.el.embed.classList.contains('hidden')) {
      this.hideTimer = setTimeout(() => {
        if (this.el.qualityPopup.classList.contains('hidden') && this.el.error.classList.contains('hidden')) {
          this.el.controls.classList.add('idle');
        }
      }, 3600);
    }
  },

  hideControlsNow() {
    clearTimeout(this.hideTimer);
    this.el.controls.classList.add('idle');
  },

  handleBack() {
    if (!this.isOpen) return false;
    if (!this.el.qualityPopup.classList.contains('hidden')) {
      this.el.qualityPopup.classList.add('hidden');
      return true;
    }
    if (document.fullscreenElement || document.webkitFullscreenElement || this.isMobileFs) {
      this.exitAllFullscreen();
      return true;
    }
    if (this.isDesktopFs) {
      this.toggleFullscreen();
      return true;
    }
    if (!this.el.zapPanel.classList.contains('hidden')) {
      this.el.zapPanel.classList.add('hidden');
      return true;
    }
    this.close();
    return true;
  },

  handleKeydown(ev) {
    if (!this.isOpen) return;
    const tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const k = (ev.key || '').toLowerCase();
    // LG Smart TV remote Back (461), GoBack, BrowserBack, Escape
    if (k === 'escape' || k === 'goback' || k === 'browserback' || k === 'xf86back' || ev.keyCode === 461) {
      ev.preventDefault();
      this.handleBack();
      return;
    }

    switch (k) {
      case 'f11':
        ev.preventDefault();
        this.toggleFullscreen();
        break;
      case ' ':
      case 'k':
        ev.preventDefault();
        this.togglePlay();
        break;
      case 'f':
        this.toggleFullscreen();
        break;
      case 'm':
        this.toggleMute();
        break;
      case 'arrowleft':
        this.seekBy(-10);
        break;
      case 'arrowright':
        this.seekBy(10);
        break;
      case 'arrowup':
        ev.preventDefault();
        this.el.video.volume = Math.min(1, this.el.video.volume + 0.1);
        break;
      case 'arrowdown':
        ev.preventDefault();
        this.el.video.volume = Math.max(0, this.el.video.volume - 0.1);
        break;
      case 'pageup':
        this.stepChannel(1);
        break;
      case 'pagedown':
        this.stepChannel(-1);
        break;
    }
  }
};

window.MedhatPlayer = MedhatPlayer;
