(function () {
  'use strict';

  const APP_VERSION = '2027.01.02.2';
  const STORAGE_KEY = 'xceed_de_pwa_v4';
  const TOKEN_KEY = 'xceed_de_cloud_token';
  const THEME_KEY = 'xceed_de_theme_pref';
  const READ_NOTIF_KEY = 'xceed_de_read_notifs';
  const CLOUD = Boolean(window.CloudAPI && window.CloudAPI.enabled);

  // Zero-downtime global safety guards (never leave a blank white screen)
  window.addEventListener('error', (ev) => {
    console.warn('Recovered UI error:', ev.message || ev.error);
  });
  window.addEventListener('unhandledrejection', (ev) => {
    console.warn('Recovered async error:', ev.reason);
  });

  const TAB_COLORS = [
    { id: 'blue', label: 'أزرق Xceed', c1: '#0070b8', c2: '#123052' },
    { id: 'teal', label: 'تركواز مصر الرقمية', c1: '#0d7a72', c2: '#0b4541' },
    { id: 'gold', label: 'ذهبي راقي', c1: '#b88218', c2: '#78500e' },
    { id: 'navy', label: 'كحلي مؤسسي', c1: '#1e3550', c2: '#0d1929' },
    { id: 'sky', label: 'أزرق سماوي', c1: '#0284c7', c2: '#0c4a6e' },
    { id: 'emerald', label: 'أخضر زمردي', c1: '#059669', c2: '#064e3b' }
  ];
  const colorOf = (id) => TAB_COLORS.find((c) => c.id === id) || TAB_COLORS[0];

  let currentTheme = 'light';
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') currentTheme = saved;
  } catch (_) {}
  document.documentElement.setAttribute('data-theme', currentTheme);

  const DEFAULT_STATE = {
    tabs: [
      { id: 'tab_tamween', title: 'خدمات التموين', description: 'شروحات بطاقة التموين وكل الخدمات الفرعية', color: 'blue', order: 1, groups: ['بدل فاقد بطاقة تموين', 'إضافة المواليد', 'فصل اجتماعي'] },
      { id: 'tab_tawtheeq', title: 'خدمات التوثيق', description: 'توكيلات الشهر العقاري والإلغاء', color: 'teal', order: 2, groups: ['توكيل رسمي عام', 'إلغاء توكيل'] },
      { id: 'tab_traffic', title: 'خدمات المرور', description: 'تجديد الرخص والاستعلام عن المخالفات', color: 'gold', order: 3, groups: ['تجديد رخصة مركبة', 'الاستعلام عن المخالفات'] },
      { id: 'tab_general', title: 'تدريب وسياسات عامة', description: 'التأهيل وسرية البيانات والجودة', color: 'navy', order: 4, groups: ['سرية البيانات والجودة'] }
    ],
    employees: [
      { id: 'e1', username: 'ahmed.ali', empId: '10452', name: 'أحمد علي حسن', department: 'عام', active: true },
      { id: 'e2', username: 'mariam.s', empId: '10998', name: 'مريم سامي', department: 'عام', active: true },
      { id: 'e3', username: 'omar.khaled', empId: '11204', name: 'عمر خالد', department: 'عام', active: true }
    ],
    admins: [
      { id: 'a_super', name: 'المسؤول الرئيسي', username: 'admin', password: '123', passwordChanged: false, isSuper: true, active: true, permissions: { videos: true, tabs: true, employees: true, admins: true } },
      { id: 'a_trainer', name: 'كريم المنصور (مدرب)', username: 'trainer', password: '123', passwordChanged: false, isSuper: false, active: true, permissions: { videos: true, tabs: true, employees: false, admins: false } }
    ],
    videos: [
      { id: 'v1', tabId: 'tab_tamween', groupName: 'بدل فاقد بطاقة تموين', title: 'خطوات إصدار بدل فاقد بطاقة تموين', description: 'شرح عملي من تسجيل دخول المواطن حتى استلام البطاقة.', durationSec: 215, uploader: 'المسؤول الرئيسي', createdAt: '2026-12-22', required: true, published: true, externalUrl: '' },
      { id: 'v2', tabId: 'tab_tamween', groupName: 'إضافة المواليد', title: 'شروط وخطوات إضافة المواليد', description: 'الفئات المستحقة والمستندات المطلوبة.', durationSec: 230, uploader: 'كريم المنصور (مدرب)', createdAt: '2026-12-20', required: false, published: true, externalUrl: '' },
      { id: 'v3', tabId: 'tab_tamween', groupName: 'فصل اجتماعي', title: 'شرح خدمة الفصل الاجتماعي', description: 'فصل فرد من بطاقة الأسرة وإصدار بطاقة جديدة.', durationSec: 195, uploader: 'كريم المنصور (مدرب)', createdAt: '2026-12-19', required: false, published: true, externalUrl: '' },
      { id: 'v4', tabId: 'tab_tawtheeq', groupName: 'توكيل رسمي عام', title: 'تحرير توكيل رسمي عام وحجز الموعد', description: 'إدخال بيانات الموكل والوكيل واختيار الفرع.', durationSec: 245, uploader: 'المسؤول الرئيسي', createdAt: '2026-12-21', required: false, published: true, externalUrl: '' },
      { id: 'v5', tabId: 'tab_traffic', groupName: 'تجديد رخصة مركبة', title: 'تجديد رخصة مركبة إلكترونياً', description: 'شروط التجديد ودفع المخالفات والتوصيل بالبريد.', durationSec: 205, uploader: 'المسؤول الرئيسي', createdAt: '2026-12-18', required: false, published: true, externalUrl: '' }
    ],
    notifications: [
      { id: 'n_ver_' + APP_VERSION, title: 'تم تفعيل المزامنة السحابية المباشرة', body: 'التطبيق مربوط الآن بقاعدة بيانات موحّدة: أي ملف إكسل أو فيديو أو وزارة تُرفع من موبايل تظهر فوراً عند كل الموظفين والأجهزة.', date: '2027-01-02' }
    ],
    progress: { e1: { v1: { percent: 100, completed: true, lastPos: 215 } } },
    session: null
  };

  const sessionBlobUrls = {};

  // Persistent IndexedDB store for local video files (prevents disappearing after refresh)
  const VIDEO_IDB_NAME = 'xceed_de_videos_idb';
  const VIDEO_STORE = 'blobs';
  function idbOpen() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(VIDEO_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(VIDEO_STORE)) req.result.createObjectStore(VIDEO_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbPutVideo(id, blob) {
    try {
      const idb = await idbOpen();
      return await new Promise((resolve, reject) => {
        const tx = idb.transaction(VIDEO_STORE, 'readwrite');
        tx.objectStore(VIDEO_STORE).put(blob, id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) { return false; }
  }
  async function idbGetVideo(id) {
    try {
      const idb = await idbOpen();
      return await new Promise((resolve, reject) => {
        const tx = idb.transaction(VIDEO_STORE, 'readonly');
        const req = tx.objectStore(VIDEO_STORE).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) { return null; }
  }
  async function idbDeleteVideo(id) {
    try {
      const idb = await idbOpen();
      return await new Promise((resolve) => {
        const tx = idb.transaction(VIDEO_STORE, 'readwrite');
        tx.objectStore(VIDEO_STORE).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (_) { return false; }
  }

  let deferredInstallPrompt = null;
  let cloudToken = '';
  let readNotifIds = new Set();
  try {
    cloudToken = CLOUD ? (localStorage.getItem(TOKEN_KEY) || '') : '';
    const rn = JSON.parse(localStorage.getItem(READ_NOTIF_KEY) || '[]');
    if (Array.isArray(rn)) readNotifIds = new Set(rn);
  } catch (_) {}

  function saveReadNotifs() {
    try { localStorage.setItem(READ_NOTIF_KEY, JSON.stringify(Array.from(readNotifIds))); } catch (_) {}
  }

  // Register Service Worker & detect new deploys
  let swReg = null;
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        swReg = reg;
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              ui.updateAvailable = { version: 'جديد', note: 'يتوفر إصدار أحدث من التطبيق — اضغط تحديث الآن.' };
              renderUpdateBannerOnly();
              notifyBrowser('تحديث جديد على منصة Xceed × مصر الرقمية', 'اضغط داخل التطبيق لتحديث الصفحة بأحدث نسخة.');
            }
          });
        });
      }).catch(() => {});
    });
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstallPrompt = e; render(); });

  function notifyBrowser(title, body) {
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body, icon: 'icons/icon-192.png', dir: 'rtl', lang: 'ar' });
      }
    } catch (_) {}
  }

  async function checkLiveVersion() {
    try {
      const res = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const info = await res.json();
      if (info && info.version && info.version !== APP_VERSION) {
        const already = ui.updateAvailable && ui.updateAvailable.version === info.version;
        ui.updateAvailable = { version: info.version, note: info.note || 'تتوفر نسخة جديدة من الموقع.' };
        if (!already) {
          pushNotification(`n_upd_${info.version}`, info.title || 'تحديث جديد على الموقع', info.note || 'اضغط تحديث الآن للحصول على أحدث نسخة.');
          notifyBrowser(info.title || 'تحديث جديد على الموقع', info.note || 'افتح التطبيق للتحديث الآن.');
        }
        renderUpdateBannerOnly();
      }
    } catch (_) {}
  }

  // Auto-check for updates on open, focus, and every 2 minutes
  setTimeout(checkLiveVersion, 2500);
  setInterval(checkLiveVersion, 120000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkLiveVersion();
      updateLiveClock();
      if (swReg) swReg.update().catch(() => {});
    }
  });

  function loadLocalState() {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (p && Array.isArray(p.tabs) && Array.isArray(p.employees) && Array.isArray(p.admins) && Array.isArray(p.videos)) {
        p.tabs.forEach((t) => { if (!Array.isArray(t.groups)) t.groups = []; });
        if (!Array.isArray(p.notifications)) p.notifications = DEFAULT_STATE.notifications.slice();
        return p;
      }
    } catch (_) {}
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  const db = CLOUD ? { tabs: [], employees: [], admins: [], videos: [], notifications: DEFAULT_STATE.notifications.slice(), progress: {}, session: null, cloudUser: null } : loadLocalState();
  const saveLocal = () => { if (!CLOUD) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch (_) {} } };

  function pushNotification(id, title, body) {
    if (!Array.isArray(db.notifications)) db.notifications = [];
    if (db.notifications.some((n) => n.id === id)) return;
    db.notifications.unshift({ id, title, body, date: getEgyptDateShort() });
    if (db.notifications.length > 20) db.notifications = db.notifications.slice(0, 20);
    saveLocal();
  }

  const ui = {
    booting: Boolean(CLOUD && cloudToken),
    busy: false,
    updateAvailable: null,
    showNotifs: false,
    loginMode: 'employee', loginUser: '', loginSecret: '', loginError: '', loginShake: false, showSecret: false,
    view: 'videos', activeTabId: 'all', activeGroupName: 'all', search: '', activeVideoId: null,
    adminSection: 'tabs', uploadTabId: '', pendingFile: null, importPreview: null, empSearch: '',
    toast: null,
    showAddTabForm: false, tabFormColor: 'blue', editingTabId: null, editTabColor: 'blue',
    addingGroupForTabId: null, renamingGroup: null,
    showAddEmpForm: false, showAddAdminForm: false, editingAdminId: null
  };

  // Live Egypt Clock (Africa/Cairo)
  function getEgyptClockParts() {
    const now = new Date();
    let dateStr = '';
    let timeStr = '';
    try {
      dateStr = new Intl.DateTimeFormat('ar-EG', {
        timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      }).format(now);
      timeStr = new Intl.DateTimeFormat('ar-EG', {
        timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
      }).format(now);
    } catch (_) {
      dateStr = now.toLocaleDateString('ar-EG');
      timeStr = now.toLocaleTimeString('ar-EG');
    }
    return { dateStr, timeStr };
  }
  function getEgyptDateShort() {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date()); }
    catch (_) { return new Date().toISOString().slice(0, 10); }
  }
  function updateLiveClock() {
    const { dateStr, timeStr } = getEgyptClockParts();
    const dEl = document.getElementById('live-clock-date');
    const tEl = document.getElementById('live-clock-time');
    if (dEl) dEl.textContent = dateStr;
    if (tEl) tEl.textContent = timeStr;
  }
  setInterval(updateLiveClock, 1000);

  let toastTimer = null;
  function renderToastOnly() {
    const el = document.getElementById('inline-toast-slot');
    if (!el) return;
    if (!ui.toast) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="inline-toast"><div class="inline-toast-box ${ui.toast.type} reveal"><span>${esc(ui.toast.msg)}</span><button type="button" data-action="dismiss-toast" style="color:#fff;font-size:16px;">×</button></div></div>`;
  }
  function renderUpdateBannerOnly() {
    const el = document.getElementById('update-banner-slot');
    if (!el) return;
    if (!ui.updateAvailable) { el.innerHTML = ''; return; }
    el.innerHTML = `
      <div class="update-banner reveal">
        <div class="update-banner-inner">
          <div><strong>تحديث جديد متاح على المنصة</strong><div class="small" style="opacity:0.92;">${esc(ui.updateAvailable.note)}</div></div>
          <button type="button" class="btn" style="background:#fff;color:#10253f;padding:8px 14px;" data-action="apply-update">تحديث الآن</button>
        </div>
      </div>`;
  }
  function toast(msg, type = '') {
    ui.toast = { msg, type };
    if (toastTimer) clearTimeout(toastTimer);
    renderToastOnly();
    toastTimer = setTimeout(() => { ui.toast = null; renderToastOnly(); }, 3200);
  }

  async function syncFromCloud() {
    if (!CLOUD || !cloudToken) return;
    const data = await window.CloudAPI.getAppData(cloudToken);
    db.session = { type: data.type, id: data.user.id };
    db.cloudUser = data.user;
    db.tabs = (data.tabs || []).map((t) => ({ ...t, groups: Array.isArray(t.groups) ? t.groups : [] }));
    db.videos = data.videos || [];
    db.employees = data.employees || [];
    db.admins = data.admins || [];
    if (data.type === 'employee') db.progress = { [data.user.id]: data.progress || {} };
  }

  const player = { videoId: null, playing: false, currentTime: 0, duration: 180, timer: null };
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const fmt = (s) => { s = Math.max(0, Math.round(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const sortedTabs = () => [...db.tabs].sort((a, b) => (a.order || 0) - (b.order || 0));
  const getTab = (id) => db.tabs.find((t) => t.id === id) || { id: '', title: 'عام', color: 'blue', description: '', groups: [] };
  const getTabGroups = (tabId) => {
    const t = db.tabs.find((x) => x.id === tabId);
    const set = new Set((t && Array.isArray(t.groups)) ? t.groups.filter(Boolean) : []);
    db.videos.filter((v) => v.tabId === tabId && v.groupName).forEach((v) => set.add(v.groupName.trim()));
    return Array.from(set);
  };
  const ensureGroupLocal = (tabId, gName) => {
    const g = (gName || '').trim(); if (!g) return;
    const t = db.tabs.find((x) => x.id === tabId); if (!t) return;
    if (!Array.isArray(t.groups)) t.groups = [];
    if (!t.groups.some((x) => x.toLowerCase() === g.toLowerCase())) t.groups.push(g);
  };
  const getProg = (empId, vid) => (db.progress[empId] && db.progress[empId][vid]) || { percent: 0, completed: false, lastPos: 0 };
  const stopPlayer = () => { if (player.timer) clearInterval(player.timer); player.timer = null; player.playing = false; };
  const getActor = () => {
    if (!db.session) return null;
    if (CLOUD) return db.cloudUser ? { type: db.session.type, data: db.cloudUser } : null;
    if (db.session.type === 'employee') { const e = db.employees.find((x) => x.id === db.session.id); return e ? { type: 'employee', data: e } : null; }
    const a = db.admins.find((x) => x.id === db.session.id); return a ? { type: 'admin', data: a } : null;
  };
  const can = (actor, perm) => actor && actor.type === 'admin' && (actor.data.isSuper || (actor.data.permissions && actor.data.permissions[perm]));
  const logos = (lg = false) => `<div class="logo-pill ${lg ? 'lg' : ''}"><img src="assets/xceed-logo.png" alt="Xceed" /><span class="logo-divider"></span><img src="assets/digital-egypt-logo.png" alt="مصر الرقمية" /></div>`;
  const focusScroll = (id) => requestAnimationFrame(() => { const el = document.getElementById(id); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); try { el.focus(); } catch (_) {} } });
  const renderCreditFooter = () => `<footer class="site-credit"><strong>تصميم احمد محي</strong> · منصة Xceed × مصر الرقمية</footer>`;

  function toggleTheme() {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
    try { localStorage.setItem(THEME_KEY, currentTheme); } catch (_) {}
    render();
  }

  function icon(n, cls = 'icon') {
    const p = {
      video: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M4 6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Zm12 3.5 4-2.5v10l-4-2.5v-5Z"/>',
      shield: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M12 3 4 6.5v5.5c0 4.6 3.4 8.7 8 9 4.6-.3 8-4.4 8-9V6.5L12 3Z"/>',
      user: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M15.75 7.5a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.25a7.5 7.5 0 0 1 15 0"/>',
      users: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M16 11a3 3 0 1 0-6 0 3 3 0 0 0 6 0ZM5 20a5 5 0 0 1 10 0m2-4a4 4 0 0 1 4 4m-3-11a2.5 2.5 0 1 1-5 0"/>',
      play: '<path fill="currentColor" d="M8 5.5v13l10-6.5-10-6.5Z"/>',
      pause: '<path fill="currentColor" d="M7 5h4v14H7V5Zm6 0h4v14h-4V5Z"/>',
      maximize: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
      minimize: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>',
      back: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>',
      upload: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M12 16V4m0 0-4 4m4-4 4 4M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/>',
      download: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M12 3v12m0 0-4-4m4 4 4-4M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/>',
      trash: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M4 7h16m-10 4v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
      edit: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="m16.86 3.49 3.65 3.65-11.2 11.2-4.6 1 1-4.6 11.15-11.25Z"/>',
      plus: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M12 5v14m-7-7h14"/>',
      up: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m18 15-6-6-6 6"/>',
      down: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m6 9 6 6 6-6"/>',
      close: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M6 18 18 6M6 6l12 12"/>',
      folder: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
      building: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4M9 10h.01M15 10h.01"/>',
      excel: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm0 0v6h6M8 13l4 5m0-5-4 5"/>',
      key: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z"/>',
      logout: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6A2.25 2.25 0 0 0 5.25 5.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"/>',
      bell: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M14.86 17.08a24.3 24.3 0 0 0 5.45-1.31A8.97 8.97 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.97 8.97 0 0 1-2.31 6.02c1.73.64 3.56 1.09 5.45 1.31m5.72 0a24.25 24.25 0 0 1-5.72 0m5.72 0a3 3 0 1 1-5.72 0"/>',
      sun: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.36-6.36-1.42 1.42M7.05 16.95l-1.41 1.41m12.72 0-1.42-1.41M7.05 7.05 5.64 5.64M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"/>',
      moon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/>',
      eye: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/>',
      eyeOff: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M3 3l18 18M10.58 10.58a2 2 0 1 0 2.84 2.84M9.88 5.09A9.77 9.77 0 0 1 12 4.88c6 0 9.5 6.5 9.5 6.5a15.3 15.3 0 0 1-3.17 3.92M6.22 6.22A15.4 15.4 0 0 0 2.5 11.38s3.5 6.5 9.5 6.5a9.6 9.6 0 0 0 4.3-1"/>'
    };
    return `<svg class="${cls}" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">${p[n] || ''}</svg>`;
  }

  const themeBtn = () => `<button type="button" data-action="toggle-theme" class="btn btn-soft btn-icon" title="تبديل المظهر">${icon(currentTheme === 'light' ? 'moon' : 'sun', 'icon-sm')}</button>`;
  const swatches = (sel, tgt) => `<div class="row-wrap">${TAB_COLORS.map((c) => `<button type="button" class="swatch ${sel === c.id ? 'selected' : ''}" data-action="pick-color" data-target="${tgt}" data-color="${c.id}" title="${c.label}" style="background:linear-gradient(135deg,${c.c1},${c.c2});"></button>`).join('')}</div>`;
  const unreadNotifCount = () => (db.notifications || []).filter((n) => !readNotifIds.has(n.id)).length;
  const bellBtn = () => {
    const cnt = unreadNotifCount();
    return `<button type="button" data-action="toggle-notifs" class="btn btn-soft btn-icon bell-btn" title="التحديثات والإشعارات">${icon('bell', 'icon-sm')}${cnt > 0 ? `<span class="bell-dot">${cnt}</span>` : ''}</button>`;
  };

  function renderClockBar() {
    const { dateStr, timeStr } = getEgyptClockParts();
    return `<div class="live-clock-bar" aria-label="التوقيت واليوم"><span class="live-clock-dot"></span><span id="live-clock-date">${esc(dateStr)}</span><span>·</span><span id="live-clock-time" class="live-clock-time">${esc(timeStr)}</span></div>`;
  }

  function renderNotifPanel() {
    if (!ui.showNotifs) return '';
    const list = db.notifications || [];
    const notifPerm = ('Notification' in window) ? Notification.permission : 'unsupported';
    return `
      <div class="notif-panel reveal">
        <div class="card stack-sm">
          <div class="row-between">
            <strong>الإشعارات والتحديثات</strong>
            <div class="row-wrap">
              ${notifPerm === 'default' ? `<button type="button" class="btn btn-teal-soft" style="padding:5px 10px;font-size:11px;" data-action="enable-browser-notifs">تفعيل إشعارات المتصفح</button>` : ''}
              <button type="button" class="btn btn-soft" style="padding:5px 10px;font-size:11px;" data-action="mark-notifs-read">تحديد كمقروء</button>
              <button type="button" class="btn btn-soft btn-icon" style="width:30px;height:30px;" data-action="toggle-notifs">${icon('close', 'icon-sm')}</button>
            </div>
          </div>
          ${list.length ? list.map((n) => `
            <div class="notif-item ${readNotifIds.has(n.id) ? '' : 'unread'}">
              <div class="row-between"><strong style="font-size:13px;">${esc(n.title)}</strong><span class="small muted">${esc(n.date || '')}</span></div>
              <div class="small muted">${esc(n.body)}</div>
            </div>`).join('') : '<div class="small muted">لا توجد إشعارات جديدة حالياً.</div>'}
        </div>
      </div>`;
  }

  // ===== Pure-JS XLSX + CSV Parser (Supports 3 columns: ID, Perm, اسم الموظف) =====
  async function inflateRaw(bytes) {
    const ds = new DecompressionStream('deflate-raw');
    const w = ds.writable.getWriter(); w.write(bytes); w.close();
    return new TextDecoder('utf-8').decode(await new Response(ds.readable).arrayBuffer());
  }
  const colToIdx = (ref) => { const l = (ref || '').replace(/[0-9]/g, '').toUpperCase(); let i = 0; for (let k = 0; k < l.length; k++) i = i * 26 + (l.charCodeAt(k) - 64); return Math.max(0, i - 1); };
  const unXml = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  async function parseXlsx(ab) {
    const bytes = new Uint8Array(ab), view = new DataView(ab); let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd === -1) throw new Error('ملف Excel غير صالح — استخدم .xlsx أو CSV UTF-8.');
    const cdSize = view.getUint32(eocd + 12, true), cdOff = view.getUint32(eocd + 16, true);
    const dec = new TextDecoder('utf-8'), entries = {}; let p = cdOff;
    while (p < cdOff + cdSize) {
      if (view.getUint32(p, true) !== 0x02014b50) break;
      const m = view.getUint16(p + 10, true), cs = view.getUint32(p + 20, true), nl = view.getUint16(p + 28, true), el = view.getUint16(p + 30, true), cl = view.getUint16(p + 32, true), lo = view.getUint32(p + 42, true);
      const name = dec.decode(bytes.subarray(p + 46, p + 46 + nl)); p += 46 + nl + el + cl;
      if (name === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/i.test(name)) {
        const st = lo + 30 + view.getUint16(lo + 26, true) + view.getUint16(lo + 28, true), data = bytes.subarray(st, st + cs);
        entries[name] = m === 0 ? dec.decode(data) : await inflateRaw(data);
      }
    }
    const sh = Object.keys(entries).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k)).sort()[0];
    if (!sh) throw new Error('لا توجد ورقة بيانات بالملف.');
    const ss = []; for (const si of (entries['xl/sharedStrings.xml'] || '').match(/<si\b[\s\S]*?<\/si>/g) || []) ss.push((si.match(/<t\b[^>]*>([\s\S]*?)<\/t>/g) || []).map((m) => unXml(m.replace(/^<t[^>]*>|<\/t>$/g, ''))).join(''));
    const rows = [];
    for (const rx of (entries[sh] || '').match(/<row\b[\s\S]*?<\/row>/g) || []) {
      const row = [];
      for (const cx of rx.match(/<c\b[^>]*(?:\/>|>[\s\S]*?<\/c>)/g) || []) {
        const ref = cx.match(/\br="([A-Za-z]+\d+)"/), tp = cx.match(/\bt="([^"]+)"/), idx = ref ? colToIdx(ref[1]) : row.length, t = tp ? tp[1] : '';
        let val = ''; if (t === 'inlineStr') { const tm = cx.match(/<t\b[^>]*>([\s\S]*?)<\/t>/); val = tm ? unXml(tm[1]) : ''; }
        else { const vm = cx.match(/<v\b[^>]*>([\s\S]*?)<\/v>/), raw = vm ? unXml(vm[1]) : ''; val = t === 's' ? (ss[Number(raw)] ?? '') : raw.replace(/\.0+$/, ''); }
        row[idx] = String(val).trim();
      }
      if (row.some((x) => x && x.trim() !== '')) rows.push(row.map((x) => x || ''));
    }
    return rows;
  }
  function parseCsv(text) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim() !== ''); if (!lines.length) return [];
    const sep = (lines[0].match(/\t/g) || []).length > 0 ? '\t' : (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ',';
    return lines.map((line) => { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (ch === sep && !q) { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; });
  }
  function mapEmployees(rows) {
    if (!rows.length) return { parsed: [], skipped: 0 };
    const permA = ['perm', 'permid', 'perm_id', 'permission', 'بيرم', 'البرم', 'الـ perm', 'user', 'username', 'login', 'اليوزر', 'اسم المستخدم'];
    const idA = ['id', 'emp_id', 'emp id', 'employee_id', 'employee id', 'code', 'الاي دي', 'اي دي', 'الكود', 'كود', 'الرقم التعريفي', 'رقم الموظف'];
    const nameA = ['اسم الموظف', 'الاسم الكامل', 'full name', 'full_name', 'employee name', 'name', 'الاسم'];
    const deptA = ['department', 'dept', 'team', 'القسم', 'الفريق'];
    const h = rows[0].map((c) => String(c || '').trim().toLowerCase());
    let idIdx = h.findIndex((c) => idA.some((a) => c === a || (a.length > 2 && c.includes(a))));
    let permIdx = h.findIndex((c, i) => i !== idIdx && permA.some((a) => c === a || c.includes(a)));
    let nameIdx = h.findIndex((c, i) => i !== idIdx && i !== permIdx && nameA.some((a) => c === a || c.includes(a)));
    let deptIdx = h.findIndex((c, i) => i !== idIdx && i !== permIdx && i !== nameIdx && deptA.some((a) => c === a || c.includes(a)));
    const hasHdr = idIdx !== -1 && permIdx !== -1 && idIdx !== permIdx;
    const data = hasHdr ? rows.slice(1) : rows;
    // Exact 3-column order when no headers: Col 0 = ID, Col 1 = Perm, Col 2 = اسم الموظف
    if (!hasHdr) { idIdx = 0; permIdx = 1; nameIdx = 2; deptIdx = 3; }
    const seen = new Set(), parsed = []; let skipped = 0;
    for (const r of data) {
      const empId = String(r[idIdx] || '').trim().replace(/\.0+$/, '');
      const username = String(r[permIdx] || '').trim();
      const name = String((nameIdx >= 0 ? r[nameIdx] : '') || username).trim();
      const department = String((deptIdx >= 0 ? r[deptIdx] : '') || 'عام').trim();
      if (!username || !empId || seen.has(username.toLowerCase())) { skipped++; continue; }
      seen.add(username.toLowerCase());
      parsed.push({ empId, username, name, department });
    }
    return { parsed, skipped };
  }
  const downloadTemplate = () => {
    const csv = '\uFEFFID,Perm,اسم الموظف\n10452,ahmed.ali,أحمد علي حسن\n10998,mariam.s,مريم سامي\n11204,omar.khaled,عمر خالد\n';
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a'); a.href = url; a.download = 'employees_template_xceed_de.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  function parseExtUrl(url) {
    const u = String(url || '').trim(); if (!u) return null;
    const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if (yt) return { kind: 'iframe', provider: 'youtube', src: `https://www.youtube.com/embed/${yt[1]}?rel=0&modestbranding=1&playsinline=1` };
    if (/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//i.test(u)) return { kind: 'gdrive-folder', provider: 'gdrive', src: u };
    const gd = u.match(/(?:drive|docs)\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i)
      || u.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?(?:[^#]*&)?id=([A-Za-z0-9_-]+)/i)
      || u.match(/drive\.usercontent\.google\.com\/download\?(?:[^#]*&)?id=([A-Za-z0-9_-]+)/i);
    if (gd) return { kind: 'iframe', provider: 'gdrive', driveId: gd[1], src: `https://drive.google.com/file/d/${gd[1]}/preview` };
    if (/^https?:\/\/.+\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(u)) return { kind: 'video', provider: 'mp4', src: u };
    if (/^https?:\/\//i.test(u)) return { kind: 'link', provider: 'link', src: u };
    return null;
  }

  function renderLogin() {
    const isEmp = ui.loginMode === 'employee';
    const secretType = ui.showSecret ? 'text' : 'password';
    return `
      <div class="login-page">
        <div class="login-theme-btn row-wrap">${themeBtn()}</div>
        <div class="login-box">
          <div class="login-header">${logos(true)}<h1>مكتبة فيديوهات مصر الرقمية</h1><p>منصة التدريب والشروحات الداخلية لفريق العمل</p></div>
          <div class="card stack ${ui.loginShake ? 'shake' : ''}">
            <div class="segmented">
              <button type="button" data-action="login-mode" data-mode="employee" class="${isEmp ? 'active' : ''}">دخول موظف</button>
              <button type="button" data-action="login-mode" data-mode="admin" class="${!isEmp ? 'active' : ''}">دخول مسؤول</button>
            </div>
            <form id="login-form" class="stack-sm" autocomplete="off">
              <div class="field">
                <label>${isEmp ? 'Perm (الـ Perm الخاص بك)' : 'اسم مستخدم المسؤول'}</label>
                <input id="login-user" class="input" dir="ltr" style="text-align:right" required autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(ui.loginUser)}" placeholder="${isEmp ? 'أدخل الـ Perm' : 'أدخل اسم المستخدم'}" />
              </div>
              <div class="field">
                <label>${isEmp ? 'ID (الرقم التعريفي)' : 'كلمة المرور'}</label>
                <div class="secret-wrap">
                  <input id="login-secret" class="input" type="${secretType}" dir="ltr" style="text-align:right" required autocomplete="new-password" value="${esc(ui.loginSecret)}" placeholder="••••••" />
                  <button type="button" class="secret-toggle" data-action="toggle-secret" title="${ui.showSecret ? 'إخفاء' : 'إظهار'}" aria-label="${ui.showSecret ? 'إخفاء' : 'إظهار'}">
                    ${icon(ui.showSecret ? 'eyeOff' : 'eye', 'icon-sm')}
                  </button>
                </div>
              </div>
              ${ui.loginError ? `<div class="error-box" role="alert">${esc(ui.loginError)}</div>` : ''}
              <button type="submit" class="btn btn-grad btn-full" ${ui.busy ? 'disabled' : ''}>${ui.busy ? 'جاري التحقق...' : 'دخول إلى المنصة'}</button>
            </form>
            <div class="small muted" style="border-top:1px solid var(--border);padding-top:10px;text-align:center;">
              ${isEmp ? 'أدخل بياناتك المسجّلة لدى المسؤول للدخول إلى المنصة.' : 'الدخول مخصص للمسؤولين المصرّح لهم فقط.'}
            </div>
          </div>
          ${deferredInstallPrompt ? `<button type="button" class="btn btn-soft btn-full" data-action="install-pwa">تثبيت التطبيق على الموبايل</button>` : ''}
          <div class="login-credit"><strong>تصميم احمد محي</strong></div>
        </div>
      </div>`;
  }

  function renderVideoCard(v) {
    const tab = getTab(v.tabId), col = colorOf(tab.color);
    return `
      <button type="button" class="video-card" data-action="open-video" data-id="${esc(v.id)}">
        <div class="thumb" style="background:linear-gradient(135deg,${col.c1},${col.c2});">
          <div class="thumb-play" style="color:${col.c1};">${icon('play')}</div>
          <span class="small" style="font-weight:600;">${esc(v.groupName || tab.title)}</span>
          <span class="thumb-duration">${fmt(v.durationSec)}</span>
          ${v.required ? '<span class="thumb-req">إلزامي</span>' : ''}
        </div>
        ${v.groupName ? `<span class="small" style="color:var(--teal);font-weight:700;">${esc(v.groupName)}</span>` : ''}
        <h3 class="video-title">${esc(v.title)}</h3>
        <p class="video-desc">${esc(v.description || '')}</p>
        <div class="video-meta"><span>${esc(v.uploader)}</span><span class="badge badge-blue">${esc(tab.title)}</span></div>
      </button>`;
  }

  function renderVideos(actor) {
    const tabs = sortedTabs(), isAdmin = actor.type === 'admin';
    const vis = db.videos.filter((v) => isAdmin || v.published !== false);
    const inTab = vis.filter((v) => ui.activeTabId === 'all' || v.tabId === ui.activeTabId);
    const groups = ui.activeTabId !== 'all' ? getTabGroups(ui.activeTabId) : [];
    const q = ui.search.trim().toLowerCase();
    const list = inTab.filter((v) => (ui.activeGroupName === 'all' || (v.groupName || '').trim() === ui.activeGroupName) && (!q || v.title.toLowerCase().includes(q) || (v.groupName || '').toLowerCase().includes(q)));
    return `
      <div class="stack">
        <div class="hero-banner">
          <div class="stack-sm" style="gap:8px;">
            <div>
              <h2>أهلاً ${esc(actor.data.name)}</h2>
              <p>${isAdmin ? 'لوحة المسؤول — تحكم كامل في الوزارات والفيديوهات والموظفين' : `${tabs.length} وزارة/قسم رئيسي · ${vis.length} فيديو متاح للتدريب`}</p>
            </div>
            ${renderClockBar()}
          </div>
          ${isAdmin ? `<button type="button" class="btn" style="background:#fff;color:#10253f;" data-action="go-upload">${icon('upload', 'icon-sm')}<span>رفع فيديو جديد</span></button>` : ''}
        </div>
        <div class="tab-strip">
          <button type="button" class="tab-pill ${ui.activeTabId === 'all' ? 'active' : ''}" data-action="tab" data-tab="all">الكل (${vis.length})</button>
          ${tabs.map((t) => `<button type="button" class="tab-pill ${ui.activeTabId === t.id ? 'active' : ''}" style="${ui.activeTabId === t.id ? `background:${colorOf(t.color).c1};` : ''}" data-action="tab" data-tab="${esc(t.id)}">${esc(t.title)} (${vis.filter((v) => v.tabId === t.id).length})</button>`).join('')}
        </div>
        ${groups.length ? `
          <div class="card" style="padding:10px 12px;display:flex;gap:8px;overflow-x:auto;align-items:center;">
            <span class="small muted" style="white-space:nowrap;font-weight:700;">الخدمات الفرعية:</span>
            <button type="button" class="btn ${ui.activeGroupName === 'all' ? 'btn-blue' : 'btn-soft'}" style="padding:6px 12px;font-size:12px;white-space:nowrap;" data-action="group" data-group="all">الكل</button>
            ${groups.map((g) => `<button type="button" class="btn ${ui.activeGroupName === g ? 'btn-blue' : 'btn-soft'}" style="padding:6px 12px;font-size:12px;white-space:nowrap;" data-action="group" data-group="${esc(g)}">${esc(g)}</button>`).join('')}
          </div>` : ''}
        <input id="lib-search" class="input" style="max-width:340px;" type="search" placeholder="ابحث عن خدمة أو فيديو..." value="${esc(ui.search)}" />
        ${list.length ? `<div class="video-grid">${list.map((v) => renderVideoCard(v)).join('')}</div>` : '<div class="card muted" style="text-align:center;">لا توجد فيديوهات مطابقة.</div>'}
      </div>`;
  }

  function renderAdmin(actor) {
    const secs = [];
    if (can(actor, 'tabs')) secs.push({ id: 'tabs', label: 'الوزارات والمجموعات', icon: 'building' });
    if (can(actor, 'videos')) secs.push({ id: 'upload', label: 'رفع فيديو', icon: 'upload' }, { id: 'videos', label: `الفيديوهات (${db.videos.length})`, icon: 'video' });
    if (can(actor, 'employees')) secs.push({ id: 'excel', label: 'الموظفين (Excel)', icon: 'excel' });
    if (can(actor, 'admins')) secs.push({ id: 'admins', label: `المسؤولين (${db.admins.length})`, icon: 'shield' });
    if (!secs.some((s) => s.id === ui.adminSection) && secs.length) ui.adminSection = secs[0].id;
    const tabs = sortedTabs();
    if (!ui.uploadTabId || !tabs.some((t) => t.id === ui.uploadTabId)) ui.uploadTabId = tabs[0] ? tabs[0].id : '';
    const uGroups = getTabGroups(ui.uploadTabId);

    return `
      <div class="stack">
        <div class="hero-banner">
          <div class="stack-sm" style="gap:8px;">
            <div>
              <h2>أهلاً ${esc(actor.data.name)}</h2>
              <p>لوحة التحكم والإدارة · ${actor.data.isSuper ? 'المسؤول الرئيسي' : 'صلاحية مسؤول'}</p>
            </div>
            ${renderClockBar()}
          </div>
          <button type="button" class="btn" style="background:#fff;color:#10253f;" data-action="view" data-view="profile">${icon('key', 'icon-sm')}<span>تغيير كلمة مروري</span></button>
        </div>

        <div class="stats-grid">
          <div class="stat-card"><div class="stat-icon" style="background:var(--teal-soft);color:var(--teal);">${icon('building')}</div><div><div class="stat-label">الوزارات</div><div class="stat-value">${db.tabs.length}</div></div></div>
          <div class="stat-card"><div class="stat-icon" style="background:var(--primary-soft);color:var(--primary);">${icon('video')}</div><div><div class="stat-label">الفيديوهات</div><div class="stat-value">${db.videos.length}</div></div></div>
          <div class="stat-card"><div class="stat-icon" style="background:var(--gold-soft);color:var(--gold);">${icon('users')}</div><div><div class="stat-label">الموظفين</div><div class="stat-value">${db.employees.length}</div></div></div>
          <div class="stat-card"><div class="stat-icon" style="background:var(--surface-alt);">${icon('shield')}</div><div><div class="stat-label">المسؤولين</div><div class="stat-value">${db.admins.length}</div></div></div>
        </div>

        ${!CLOUD ? `
          <div class="sync-warning-banner" role="status">
            <strong>تنبيه مهم قبل التشغيل مع الموظفين:</strong>
            الموقع يعمل حالياً في <strong>الوضع المحلي</strong> (كل موبايل بيحفظ بياناته لوحده فقط) — عشان كده لما ترفع ملف موظفين أو فيديو من موبايلك مش هيظهر على موبايلات الموظفين التانيين وهتلاقي عندهم الـ 3 موظفين الافتراضيين بس.
            لتوحيد البيانات على <strong>كل الموبايلات فوراً</strong>: اربط مشروعك المجاني على <strong>Supabase</strong> داخل ملف <code>config.js</code> (الخطوات في <code>README.md</code>).
          </div>` : ''}

        <div class="admin-subnav">
          ${secs.map((s) => `<button type="button" data-action="admin-sec" data-sec="${s.id}" class="${ui.adminSection === s.id ? 'active' : ''}">${icon(s.icon, 'icon-sm')}<span>${s.label}</span></button>`).join('')}
        </div>

        ${ui.adminSection === 'tabs' ? `
          <div class="stack-sm">
            <div class="card row-between">
              <div><strong>هيكلة الوزارات والخدمات الفرعية</strong><div class="small muted">أضف كل وزارة وبداخلها المجموعات يدوياً</div></div>
              <button type="button" class="btn ${ui.showAddTabForm ? 'btn-soft' : 'btn-grad'}" data-action="toggle-add-tab">${icon(ui.showAddTabForm ? 'close' : 'plus', 'icon-sm')}<span>${ui.showAddTabForm ? 'إغلاق' : 'إضافة وزارة جديدة'}</span></button>
            </div>
            ${ui.showAddTabForm ? `
              <form id="add-tab-form" class="card-elevated stack-sm reveal">
                <strong>إضافة وزارة / قسم رئيسي جديد</strong>
                <div class="grid-2">
                  <div class="field"><label>اسم الوزارة</label><input id="new-tab-title" class="input" required placeholder="مثال: خدمات الأحوال المدنية" /></div>
                  <div class="field"><label>وصف مختصر</label><input id="new-tab-desc" class="input" placeholder="مثال: الرقم القومي وشهادات الميلاد" /></div>
                </div>
                <div class="field"><label>لون القسم</label>${swatches(ui.tabFormColor, 'new-tab')}</div>
                <div class="row-wrap"><button type="submit" class="btn btn-grad">حفظ الوزارة</button><button type="button" class="btn btn-soft" data-action="toggle-add-tab">إلغاء</button></div>
              </form>` : ''}
            ${tabs.map((t, i) => {
              const col = colorOf(t.color), gs = getTabGroups(t.id);
              const isEdit = ui.editingTabId === t.id, isAddG = ui.addingGroupForTabId === t.id;
              const renOld = ui.renamingGroup && ui.renamingGroup.tabId === t.id ? ui.renamingGroup.oldName : null;
              return `
                <div class="card stack-sm">
                  ${isEdit ? `
                    <form id="edit-tab-form" data-id="${esc(t.id)}" class="stack-sm reveal">
                      <div class="grid-2"><input id="edit-tab-title" class="input" required value="${esc(t.title)}" /><input id="edit-tab-desc" class="input" value="${esc(t.description || '')}" /></div>
                      ${swatches(ui.editTabColor, 'edit-tab')}
                      <div class="row-wrap"><button type="submit" class="btn btn-blue">حفظ التعديلات</button><button type="button" class="btn btn-soft" data-action="cancel-edit-tab">إلغاء</button></div>
                    </form>
                  ` : `
                    <div class="row-between">
                      <div class="row-wrap" style="gap:12px;">
                        <div class="ministry-icon" style="background:linear-gradient(135deg,${col.c1},${col.c2});">${icon('building')}</div>
                        <div><strong>${esc(t.title)}</strong> <span class="badge badge-muted">${db.videos.filter((v) => v.tabId === t.id).length} فيديو</span><div class="small muted">${esc(t.description || 'بدون وصف')}</div></div>
                      </div>
                      <div class="row-wrap">
                        <button type="button" class="btn btn-teal-soft" style="padding:8px 12px;" data-action="open-inline-group" data-tab="${esc(t.id)}">${icon('plus', 'icon-sm')}<span>خدمة فرعية</span></button>
                        <button type="button" class="btn btn-soft btn-icon" data-action="move-tab" data-id="${esc(t.id)}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>${icon('up', 'icon-sm')}</button>
                        <button type="button" class="btn btn-soft btn-icon" data-action="move-tab" data-dir="1" data-id="${esc(t.id)}" ${i === tabs.length - 1 ? 'disabled' : ''}>${icon('down', 'icon-sm')}</button>
                        <button type="button" class="btn btn-soft btn-icon" data-action="start-edit-tab" data-id="${esc(t.id)}">${icon('edit', 'icon-sm')}</button>
                        <button type="button" class="btn btn-danger-soft btn-icon" data-action="del-tab" data-id="${esc(t.id)}" ${tabs.length <= 1 ? 'disabled' : ''}>${icon('trash', 'icon-sm')}</button>
                      </div>
                    </div>`}
                  <div style="border-top:1px solid var(--border);padding-top:12px;" class="stack-sm">
                    ${isAddG ? `<form id="inline-add-group-form" data-tab="${esc(t.id)}" class="row-wrap reveal"><input id="inline-grp-input" class="input" style="flex:1;min-width:180px;" required placeholder="اسم الخدمة الفرعية (مثال: بدل تالف تموين)" /><button type="submit" class="btn btn-blue">إضافة</button><button type="button" class="btn btn-soft" data-action="cancel-inline-group">إلغاء</button></form>` : ''}
                    ${renOld ? `<form id="inline-rename-group-form" data-tab="${esc(t.id)}" data-old="${esc(renOld)}" class="row-wrap reveal"><input id="inline-rename-input" class="input" style="flex:1;min-width:180px;" required value="${esc(renOld)}" /><button type="submit" class="btn btn-blue">تعديل</button><button type="button" class="btn btn-soft" data-action="cancel-inline-group">إلغاء</button></form>` : ''}
                    <div class="row-wrap">
                      ${gs.map((g) => `<span class="sub-chip"><span style="color:var(--teal);">${icon('folder', 'icon-sm')}</span>${esc(g)}<button type="button" data-action="start-rename-group" data-tab="${esc(t.id)}" data-group="${esc(g)}" style="color:var(--primary);padding:0;">${icon('edit', 'icon-sm')}</button><button type="button" data-action="del-group" data-tab="${esc(t.id)}" data-group="${esc(g)}" style="color:var(--danger);padding:0;">${icon('close', 'icon-sm')}</button></span>`).join('') || '<span class="small muted">لا توجد خدمات فرعية بعد</span>'}
                    </div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        ` : ui.adminSection === 'upload' ? `
          <form id="upload-form" class="card stack">
            ${!CLOUD ? `<div class="dropzone" style="position:relative;border-color:var(--primary);">${icon('upload')}<strong>${ui.pendingFile ? esc(ui.pendingFile.name) : 'اضغط لاختيار ملف فيديو (MP4 / WebM / MOV)'}</strong><span class="btn btn-blue" style="padding:7px 14px;font-size:12px;">اختيار ملف فيديو</span><input id="vid-file" type="file" accept="video/*,.mp4,.mov,.webm" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:10;" /></div>` : ''}
            <div class="field"><label>${CLOUD ? 'الصق رابط فيديو (Google Drive / YouTube / MP4) *' : 'أو الصق رابط فيديو (Google Drive / YouTube / MP4)'}</label><input id="vid-url" class="input" type="url" ${CLOUD ? 'required' : ''} dir="ltr" style="text-align:right" placeholder="https://drive.google.com/file/d/... أو https://youtu.be/..." /><span class="small muted">لـ Google Drive: اضبط مشاركة الفيديو على «أي شخص لديه الرابط» (عارض/Viewer) ليشتغل داخل التطبيق مباشرة بدون طلب تسجيل دخول.</span></div>
            <div class="field"><label>عنوان الفيديو *</label><input id="vid-title" class="input" required placeholder="مثال: خطوات بدل فاقد بطاقة تموين" /></div>
            <div class="grid-2">
              <div class="field"><label>الوزارة / القسم الرئيسي</label><select id="vid-tab" class="select">${tabs.map((t) => `<option value="${esc(t.id)}" ${t.id === ui.uploadTabId ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select></div>
              <div class="field"><label>الخدمة الفرعية / المجموعة (يدوي)</label><input id="vid-group" class="input" list="grp-dl" placeholder="مثال: بدل فاقد بطاقة تموين" /><datalist id="grp-dl">${uGroups.map((g) => `<option value="${esc(g)}"></option>`).join('')}</datalist></div>
            </div>
            <div class="field"><label>الوصف (اختياري)</label><textarea id="vid-desc" class="textarea" rows="2"></textarea></div>
            <label class="row-wrap" style="font-size:14px;font-weight:600;"><input id="vid-req" type="checkbox" /><span>فيديو إلزامي</span></label>
            <button type="submit" class="btn btn-grad" style="align-self:flex-start;">${icon('upload', 'icon-sm')}<span>نشر الفيديو</span></button>
          </form>
        ` : ui.adminSection === 'videos' ? `
          <div class="stack-sm">
            ${db.videos.map((v) => `<div class="card row-between"><div><strong>${esc(v.title)}</strong><div class="small muted">${esc(getTab(v.tabId).title)} ${v.groupName ? `← ${esc(v.groupName)}` : ''} · ${esc(v.uploader)}</div></div><div class="row-wrap"><button type="button" class="btn btn-soft" data-action="open-video" data-id="${esc(v.id)}">تشغيل</button><button type="button" class="btn btn-soft" data-action="toggle-vid" data-id="${esc(v.id)}">${v.published !== false ? 'إخفاء' : 'نشر'}</button><button type="button" class="btn btn-danger-soft btn-icon" data-action="del-vid" data-id="${esc(v.id)}">${icon('trash', 'icon-sm')}</button></div></div>`).join('')}
          </div>
        ` : ui.adminSection === 'excel' ? `
          <div class="card stack">
            <div class="row-between">
              <div><strong>رفع ملف Excel للموظفين (3 أعمدة: ID · Perm · اسم الموظف)</strong><div class="small muted">الموظف بيدخل بالـ Perm والـ ID ويظهر اسمه جوه بالترحيب.</div></div>
              <div class="row-wrap">
                <button type="button" class="btn btn-teal-soft" data-action="download-tpl">${icon('download', 'icon-sm')}<span>تحميل نموذج (ID, Perm, الاسم)</span></button>
                ${!CLOUD ? `
                  <button type="button" class="btn btn-soft" data-action="export-backup">${icon('download', 'icon-sm')}<span>حفظ نسخة احتياطية</span></button>
                  <div class="btn btn-soft" style="position:relative;overflow:hidden;">${icon('upload', 'icon-sm')}<span>استعادة نسخة</span><input id="backup-in" type="file" accept=".json,application/json" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;" /></div>
                ` : ''}
              </div>
            </div>
            <div class="dropzone" style="position:relative;border-color:var(--teal);">${icon('excel')}<strong>اضغط هنا لاختيار ملف الإكسيل (.xlsx أو .csv)</strong><span class="btn btn-teal-soft" style="padding:7px 14px;font-size:12px;">اختيار ملف Excel</span><input id="excel-in" type="file" accept=".xlsx,.csv,.tsv,.txt" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:10;" /></div>
            <div class="field"><label>أو انسخ الصفوف من Excel والصقها هنا (ID · Perm · اسم الموظف)</label><textarea id="excel-paste" class="textarea mono" rows="3" placeholder="10452	ahmed.ali	أحمد علي حسن"></textarea><button type="button" class="btn btn-blue-soft" style="margin-top:8px;" data-action="parse-pasted">قراءة ومعاينة البيانات الملصقة</button></div>
            ${ui.importPreview ? `
              <div class="card-elevated stack-sm reveal">
                <strong>تم قراءة ${ui.importPreview.rows.length} موظف من ${esc(ui.importPreview.filename)}</strong>
                <div class="table-wrap"><table><thead><tr><th>ID</th><th>Perm</th><th>اسم الموظف</th></tr></thead><tbody>${ui.importPreview.rows.slice(0, 5).map((r) => `<tr><td class="mono" dir="ltr">${esc(r.empId)}</td><td class="mono" dir="ltr">${esc(r.username)}</td><td>${esc(r.name)}</td></tr>`).join('')}</tbody></table></div>
                <div class="row-wrap"><button type="button" class="btn btn-blue" data-action="confirm-import" data-mode="merge">إضافة وتحديث</button><button type="button" class="btn btn-soft" data-action="confirm-import" data-mode="replace">استبدال القائمة بالكامل</button><button type="button" class="btn btn-soft" data-action="cancel-import">إلغاء</button></div>
              </div>` : ''}
          </div>
          <div class="table-wrap"><table><thead><tr><th>اسم الموظف</th><th>Perm</th><th>ID</th><th>إجراء</th></tr></thead><tbody>${db.employees.map((e) => `<tr><td><strong>${esc(e.name)}</strong></td><td class="mono" dir="ltr">${esc(e.username)}</td><td class="mono" style="color:var(--primary);font-weight:700;" dir="ltr">${esc(e.empId)}</td><td><div class="row-wrap"><button type="button" class="btn btn-soft" style="padding:4px 8px;font-size:11px;" data-action="toggle-emp" data-id="${esc(e.id)}">${e.active === false ? 'تفعيل' : 'إيقاف'}</button><button type="button" class="btn btn-danger-soft btn-icon" style="width:30px;height:30px;" data-action="del-emp" data-id="${esc(e.id)}">${icon('trash', 'icon-sm')}</button></div></td></tr>`).join('')}</tbody></table></div>
        ` : `
          <div class="stack-sm">
            <div class="card row-between"><span class="small muted">أضف أكثر من مسؤول أو عدّل كلمة المرور والصلاحيات</span><button type="button" class="btn ${ui.showAddAdminForm ? 'btn-soft' : 'btn-grad'}" data-action="toggle-add-admin">${icon(ui.showAddAdminForm ? 'close' : 'plus', 'icon-sm')}<span>${ui.showAddAdminForm ? 'إلغاء' : 'إضافة مسؤول'}</span></button></div>
            ${ui.showAddAdminForm ? renderAdminInlineForm(null) : ''}
            ${db.admins.map((a) => ui.editingAdminId === a.id ? renderAdminInlineForm(a) : `
              <div class="card row-between">
                <div><strong>${esc(a.name)}</strong> <span class="badge ${a.isSuper ? 'badge-gold' : 'badge-blue'}">${a.isSuper ? 'مسؤول رئيسي' : 'مسؤول'}</span><div class="small muted mono" dir="ltr">${esc(a.username)} · ••••••</div></div>
                <div class="row-wrap">
                  <button type="button" class="btn btn-blue-soft" data-action="start-edit-admin" data-id="${esc(a.id)}">${icon('key', 'icon-sm')}<span>تعديل / باسورد</span></button>
                  ${!a.isSuper ? `<button type="button" class="btn btn-danger-soft btn-icon" data-action="del-admin" data-id="${esc(a.id)}">${icon('trash', 'icon-sm')}</button>` : ''}
                </div>
              </div>`).join('')}
          </div>
        `}
      </div>`;
  }

  function renderAdminInlineForm(a) {
    const p = (a && a.permissions) || { videos: true, tabs: true, employees: false, admins: false };
    return `
      <form id="inline-admin-form" data-id="${a ? esc(a.id) : ''}" class="card-elevated stack-sm reveal">
        <strong>${a ? `تعديل: ${esc(a.name)}` : 'إضافة مسؤول جديد'}</strong>
        <div class="grid-2">
          <input id="adm-name" class="input" required placeholder="الاسم" value="${a ? esc(a.name) : ''}" />
          <input id="adm-user" class="input" dir="ltr" style="text-align:right" required placeholder="اسم المستخدم" value="${a ? esc(a.username) : ''}" />
        </div>
        <input id="adm-pass" class="input" type="password" dir="ltr" style="text-align:right" ${a ? '' : 'required'} minlength="4" placeholder="${a ? 'باسورد جديد (اختياري)' : 'كلمة المرور (4 أحرف على الأقل)'}" />
        ${!(a && a.isSuper) ? `<div class="grid-2"><label class="row-wrap small"><input id="p-v" type="checkbox" ${p.videos ? 'checked' : ''} /><span>رفع فيديوهات</span></label><label class="row-wrap small"><input id="p-t" type="checkbox" ${p.tabs ? 'checked' : ''} /><span>الوزارات والمجموعات</span></label><label class="row-wrap small"><input id="p-e" type="checkbox" ${p.employees ? 'checked' : ''} /><span>إكسيل الموظفين</span></label><label class="row-wrap small"><input id="p-a" type="checkbox" ${p.admins ? 'checked' : ''} /><span>إدارة المسؤولين</span></label></div>` : ''}
        <div class="row-wrap"><button type="submit" class="btn btn-grad">حفظ</button><button type="button" class="btn btn-soft" data-action="cancel-admin-form">إلغاء</button></div>
      </form>`;
  }

  function renderProfile(actor) {
    const isAdmin = actor.type === 'admin';
    return `
      <div class="stack" style="max-width:480px;margin:0 auto;">
        <div class="card"><strong>${esc(actor.data.name)}</strong><div class="small muted mono" dir="ltr">${isAdmin ? actor.data.username : `Perm: ${actor.data.username} · ID: ${actor.data.empId}`}</div></div>
        ${isAdmin ? `<form id="pw-form" class="card stack-sm"><strong>تغيير كلمة المرور لحسابك</strong><input id="pw-cur" class="input" type="password" dir="ltr" style="text-align:right" required placeholder="كلمة المرور الحالية" /><input id="pw-new" class="input" type="password" dir="ltr" style="text-align:right" minlength="4" required placeholder="كلمة المرور الجديدة" /><input id="pw-cf" class="input" type="password" dir="ltr" style="text-align:right" minlength="4" required placeholder="تأكيد كلمة المرور الجديدة" /><button type="submit" class="btn btn-grad">حفظ كلمة المرور</button></form>` : ''}
        <button type="button" class="btn btn-danger-soft btn-full" data-action="logout">تسجيل الخروج</button>
      </div>`;
  }

  function renderPlayer(actor) {
    const v = db.videos.find((x) => x.id === ui.activeVideoId); if (!v) { ui.activeVideoId = null; return renderShell(actor); }
    const col = colorOf(getTab(v.tabId).color), blob = sessionBlobUrls[v.id];
    const ext = !blob ? parseExtUrl(v.externalUrl) : null;
    const isEmp = actor.type === 'employee';
    const isAdmin = actor.type === 'admin';
    const prog = isEmp ? getProg(actor.data.id, v.id) : { completed: false };
    const isNativeVideo = Boolean(blob || (ext && ext.kind === 'video'));
    const isDrive = Boolean(ext && ext.provider === 'gdrive' && ext.kind === 'iframe');
    const isExpanded = Boolean(ui.playerExpanded);
    const mediaInner = blob ? `<video id="active-video-el" class="native-video" src="${blob}" controls controlsList="nodownload" playsinline></video>`
      : ext && ext.kind === 'video' ? `<video id="active-video-el" class="native-video" src="${esc(ext.src)}" controls controlsList="nodownload" playsinline></video>`
      : ext && ext.kind === 'iframe' ? `<div class="embed-frame"><iframe src="${esc(ext.src)}" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen webkitallowfullscreen mozallowfullscreen></iframe>${isDrive ? '<div class="drive-popout-shield" aria-hidden="true" title="المشاهدة داخل التطبيق"></div>' : ''}</div>`
      : ext && ext.kind === 'gdrive-folder' ? `<div class="sim-player" style="background:linear-gradient(135deg,#9a3412,#1e293b);"><div style="text-align:center;margin:auto;padding:12px;"><h2 style="margin:0 0 8px;">رابط مجلد وليس فيديو</h2><p style="margin:0;opacity:0.92;font-size:13px;">يرجى وضع رابط ملف الفيديو نفسه من Google Drive وليس رابط المجلد.</p></div></div>`
      : `<div class="sim-player" style="background:linear-gradient(135deg,${col.c1},#0f1d2e);"><div class="small">${esc(getTab(v.tabId).title)} ${v.groupName ? `← ${esc(v.groupName)}` : ''}</div><div style="text-align:center;margin:auto;"><h2 style="margin:0 0 6px;">${esc(v.title)}</h2><p style="margin:0;opacity:0.9;">${esc(v.description || '')}</p>${ext && ext.kind === 'link' ? `<a href="${esc(ext.src)}" target="_blank" rel="noopener noreferrer" class="btn" style="background:#fff;color:#10253f;margin-top:12px;">فتح رابط الفيديو</a>` : ''}</div><div class="sim-controls"><button type="button" style="color:#fff;" data-action="play-toggle">${icon(player.playing ? 'pause' : 'play')}</button><input id="seek" type="range" min="0" max="${player.duration}" value="${Math.round(player.currentTime)}" /><span id="tm" class="small mono" dir="ltr">${fmt(player.currentTime)} / ${fmt(player.duration)}</span></div></div>`;
    const showToolbar = Boolean(isNativeVideo || (ext && ext.kind === 'iframe'));
    return `
      <div class="app-shell">
        <header class="topbar"><div class="topbar-inner"><button type="button" class="btn" data-action="close-video">${icon('back')}<span>رجوع</span></button>${isEmp ? `<button type="button" class="btn ${prog.completed ? 'btn-teal-soft' : 'btn-blue'}" style="padding:7px 12px;font-size:12px;" data-action="mark-done" data-id="${esc(v.id)}">${prog.completed ? 'تمت المشاهدة' : 'تحديد كمُشاهد'}</button>` : themeBtn()}</div></header>
        <div id="update-banner-slot"></div>
        <div id="inline-toast-slot"></div>
        <main class="main-container">
          <div class="stack">
            <div id="player-stage" class="player-stage ${isExpanded ? 'is-expanded' : ''}">
              ${isExpanded ? `<button type="button" class="stage-exit-btn" data-action="toggle-fullscreen">${icon('minimize', 'icon-sm')}<span>إنهاء التكبير</span></button>` : ''}
              ${mediaInner}
            </div>
            ${showToolbar ? `
              <div class="player-toolbar">
                ${isNativeVideo ? `<button type="button" class="btn btn-teal-soft" data-action="native-play-toggle" id="native-play-btn">${icon('play', 'icon-sm')}<span>تشغيل / إيقاف</span></button>` : `<span class="small muted">${isDrive ? 'اضغط ▶ داخل الفيديو للتشغيل أو الإيقاف' : 'تحكم بالتشغيل والإيقاف من داخل المشغّل'}</span>`}
                <button type="button" class="btn btn-blue" data-action="toggle-fullscreen" id="fs-toggle-btn">${icon(isExpanded ? 'minimize' : 'maximize', 'icon-sm')}<span>${isExpanded ? 'إنهاء التكبير' : 'تكبير الشاشة'}</span></button>
              </div>
            ` : ''}
            <div class="card stack-sm">
              <strong>${esc(v.title)}</strong>
              ${v.description ? `<p class="small muted">${esc(v.description)}</p>` : ''}
              ${isDrive ? `<p class="small muted" style="font-size:11px;">${isAdmin ? 'تنبيه للمسؤول: لو ظهر طلب إذن، تأكد أن مشاركة الفيديو في Google Drive هي «أي شخص لديه الرابط» (عارض/Viewer).' : 'يتم تشغيل الفيديو مباشرة داخل التطبيق — للتقديم أو الإيقاف استخدم أزرار المشغّل، وللملء استخدم زر «تكبير الشاشة».'}</p>` : ''}
            </div>
          </div>
        </main>
        ${renderCreditFooter()}
      </div>`;
  }

  function renderShell(actor) {
    const isAdmin = actor.type === 'admin';
    const nav = [{ id: 'videos', label: 'المكتبة', icon: 'video' }, ...(isAdmin ? [{ id: 'admin', label: 'الإدارة', icon: 'shield' }] : []), { id: 'profile', label: 'حسابي', icon: 'user' }];
    const body = ui.view === 'admin' && isAdmin ? renderAdmin(actor) : ui.view === 'profile' ? renderProfile(actor) : renderVideos(actor);
    return `
      <div class="app-shell">
        <header class="topbar">
          <div class="topbar-inner">${logos(false)}<div class="row-wrap">${bellBtn()}${themeBtn()}<button type="button" class="btn btn-danger-soft" style="padding:8px 12px;" data-action="logout">${icon('logout', 'icon-sm')}<span>خروج</span></button></div></div>
          <div class="nav-wrap"><nav class="seg-nav" style="grid-template-columns:repeat(${nav.length},1fr);">${nav.map((n) => `<button type="button" class="${ui.view === n.id ? 'active' : ''}" data-action="view" data-view="${n.id}">${icon(n.icon, 'icon-sm')}<span>${n.label}</span></button>`).join('')}</nav></div>
        </header>
        <div id="update-banner-slot"></div>
        ${renderNotifPanel()}
        <div id="inline-toast-slot"></div>
        <main class="main-container">${body}</main>
        ${renderCreditFooter()}
      </div>`;
  }

  function render() {
    const root = document.getElementById('app');
    if (ui.booting) { root.innerHTML = `<div class="login-page"><div class="card" style="text-align:center;">جاري تحميل بيانات المنصة...</div></div>`; return; }
    const actor = getActor();
    if (!actor) root.innerHTML = renderLogin();
    else if (ui.activeVideoId) root.innerHTML = renderPlayer(actor);
    else root.innerHTML = renderShell(actor);
    renderToastOnly();
    renderUpdateBannerOnly();
    updateLiveClock();
    ui.loginShake = false;
  }

  async function runCloud(fn, okMsg) {
    try {
      await fn();
      await syncFromCloud();
      if (okMsg) toast(okMsg);
      render();
    } catch (err) {
      toast(err.message || 'حدث خطأ أثناء الاتصال بالسيرفر', 'error');
    }
  }

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-action]'); if (!b) return;
    const act = b.dataset.action;
    if (act === 'toggle-theme') toggleTheme();
    else if (act === 'dismiss-toast') { ui.toast = null; renderToastOnly(); }
    else if (act === 'toggle-notifs') { ui.showNotifs = !ui.showNotifs; render(); }
    else if (act === 'mark-notifs-read') { (db.notifications || []).forEach((n) => readNotifIds.add(n.id)); saveReadNotifs(); render(); }
    else if (act === 'enable-browser-notifs') {
      if ('Notification' in window) {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') { toast('تم تفعيل إشعارات التحديثات'); notifyBrowser('منصة Xceed × مصر الرقمية', 'ستصلك إشعارات التحديثات والفيديوهات الجديدة.'); }
        else toast('لم يتم السماح بالإشعارات من المتصفح', 'info');
        render();
      }
    } else if (act === 'apply-update') {
      try {
        if (swReg && swReg.waiting) swReg.waiting.postMessage({ type: 'SKIP_WAITING' });
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
      } catch (_) {}
      window.location.reload();
    } else if (act === 'login-mode') { ui.loginMode = b.dataset.mode; ui.loginError = ''; ui.loginUser = ''; ui.loginSecret = ''; ui.showSecret = false; render(); }
    else if (act === 'toggle-secret') {
      ui.showSecret = !ui.showSecret;
      const uEl = document.getElementById('login-user'), sEl = document.getElementById('login-secret');
      if (uEl) ui.loginUser = uEl.value;
      if (sEl) ui.loginSecret = sEl.value;
      render();
    }
    else if (act === 'view') { stopPlayer(); ui.activeVideoId = null; ui.view = b.dataset.view; ui.showNotifs = false; render(); window.scrollTo(0, 0); }
    else if (act === 'go-upload') { ui.view = 'admin'; ui.adminSection = 'upload'; render(); }
    else if (act === 'tab') { ui.activeTabId = b.dataset.tab; ui.activeGroupName = 'all'; render(); }
    else if (act === 'group') { ui.activeGroupName = b.dataset.group; render(); }
    else if (act === 'admin-sec') { ui.adminSection = b.dataset.sec; ui.showAddTabForm = false; ui.editingTabId = null; ui.addingGroupForTabId = null; ui.renamingGroup = null; ui.showAddAdminForm = false; ui.editingAdminId = null; render(); }
    else if (act === 'pick-color') { if (b.dataset.target === 'new-tab') ui.tabFormColor = b.dataset.color; else ui.editTabColor = b.dataset.color; render(); }
    else if (act === 'toggle-add-tab') { ui.showAddTabForm = !ui.showAddTabForm; ui.editingTabId = null; render(); if (ui.showAddTabForm) focusScroll('new-tab-title'); }
    else if (act === 'start-edit-tab') { const t = db.tabs.find((x) => x.id === b.dataset.id); if (t) { ui.editingTabId = t.id; ui.editTabColor = t.color || 'blue'; ui.showAddTabForm = false; render(); focusScroll('edit-tab-title'); } }
    else if (act === 'cancel-edit-tab') { ui.editingTabId = null; render(); }
    else if (act === 'open-inline-group') { ui.addingGroupForTabId = b.dataset.tab; ui.renamingGroup = null; render(); focusScroll('inline-grp-input'); }
    else if (act === 'start-rename-group') { ui.renamingGroup = { tabId: b.dataset.tab, oldName: b.dataset.group }; ui.addingGroupForTabId = null; render(); focusScroll('inline-rename-input'); }
    else if (act === 'cancel-inline-group') { ui.addingGroupForTabId = null; ui.renamingGroup = null; render(); }
    else if (act === 'move-tab') {
      const arr = sortedTabs(), idx = arr.findIndex((x) => x.id === b.dataset.id), to = idx + Number(b.dataset.dir);
      if (to >= 0 && to < arr.length) {
        [arr[idx], arr[to]] = [arr[to], arr[idx]]; arr.forEach((t, i) => { t.order = i + 1; });
        if (CLOUD) await runCloud(() => window.CloudAPI.reorderMinistries(cloudToken, arr.map((t) => t.id)));
        else { db.tabs = arr; saveLocal(); render(); }
      }
    } else if (act === 'del-tab' && db.tabs.length > 1) {
      if (CLOUD) await runCloud(() => window.CloudAPI.deleteMinistry(cloudToken, b.dataset.id), 'تم حذف الوزارة');
      else { db.tabs = db.tabs.filter((x) => x.id !== b.dataset.id); const fb = sortedTabs()[0].id; db.videos.forEach((v) => { if (v.tabId === b.dataset.id) v.tabId = fb; }); saveLocal(); render(); }
    } else if (act === 'del-group') {
      if (CLOUD) await runCloud(() => window.CloudAPI.deleteSubService(cloudToken, b.dataset.tab, b.dataset.group), 'تم حذف الخدمة الفرعية');
      else { const t = db.tabs.find((x) => x.id === b.dataset.tab); if (t) t.groups = (t.groups || []).filter((x) => x !== b.dataset.group); db.videos.forEach((v) => { if (v.tabId === b.dataset.tab && v.groupName === b.dataset.group) v.groupName = ''; }); saveLocal(); render(); }
    } else if (act === 'toggle-add-admin') { ui.showAddAdminForm = !ui.showAddAdminForm; ui.editingAdminId = null; render(); if (ui.showAddAdminForm) focusScroll('adm-name'); }
    else if (act === 'start-edit-admin') { ui.editingAdminId = b.dataset.id; ui.showAddAdminForm = false; render(); focusScroll('adm-name'); }
    else if (act === 'cancel-admin-form') { ui.showAddAdminForm = false; ui.editingAdminId = null; render(); }
    else if (act === 'del-admin') {
      if (CLOUD) await runCloud(() => window.CloudAPI.deleteAdmin(cloudToken, b.dataset.id), 'تم حذف المسؤول');
      else { db.admins = db.admins.filter((x) => x.id !== b.dataset.id || x.isSuper); saveLocal(); render(); }
    } else if (act === 'toggle-emp') {
      if (CLOUD) await runCloud(() => window.CloudAPI.toggleEmployee(cloudToken, b.dataset.id));
      else { const em = db.employees.find((x) => x.id === b.dataset.id); if (em) { em.active = em.active === false; saveLocal(); render(); } }
    } else if (act === 'del-emp') {
      if (CLOUD) await runCloud(() => window.CloudAPI.deleteEmployee(cloudToken, b.dataset.id), 'تم حذف الموظف');
      else { db.employees = db.employees.filter((x) => x.id !== b.dataset.id); saveLocal(); render(); }
    } else if (act === 'toggle-vid') {
      if (CLOUD) await runCloud(() => window.CloudAPI.toggleVideo(cloudToken, b.dataset.id));
      else { const v = db.videos.find((x) => x.id === b.dataset.id); if (v) { v.published = v.published === false; saveLocal(); render(); } }
    } else if (act === 'del-vid') {
      if (CLOUD) await runCloud(() => window.CloudAPI.deleteVideo(cloudToken, b.dataset.id), 'تم حذف الفيديو');
      else { db.videos = db.videos.filter((x) => x.id !== b.dataset.id); delete sessionBlobUrls[b.dataset.id]; idbDeleteVideo(b.dataset.id); saveLocal(); render(); }
    } else if (act === 'download-tpl') downloadTemplate();
    else if (act === 'export-backup') {
      const payload = { version: APP_VERSION, exportedAt: new Date().toISOString(), tabs: db.tabs, employees: db.employees, admins: db.admins, videos: db.videos, notifications: db.notifications };
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' }));
      const a = document.createElement('a'); a.href = url; a.download = 'xceed_de_backup.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('تم تنزيل نسخة احتياطية كاملة');
    }
    else if (act === 'parse-pasted') {
      const txt = (document.getElementById('excel-paste') || {}).value || '';
      if (!txt.trim()) return toast('الصق صفوف الموظفين أولاً', 'error');
      const { parsed } = mapEmployees(parseCsv(txt.trim()));
      if (!parsed.length) return toast('تأكد من كتابة ID وPerm واسم الموظف في كل سطر', 'error');
      ui.importPreview = { filename: 'بيانات ملصقة', rows: parsed }; toast(`تم قراءة ${parsed.length} موظف`); render();
    } else if (act === 'cancel-import') { ui.importPreview = null; render(); }
    else if (act === 'confirm-import' && ui.importPreview) {
      const rows = ui.importPreview.rows, mode = b.dataset.mode;
      if (CLOUD) { ui.importPreview = null; await runCloud(() => window.CloudAPI.importEmployees(cloudToken, rows, mode), 'تم حفظ الموظفين في Supabase'); }
      else {
        if (mode === 'replace') db.employees = rows.map((r, i) => ({ id: 'e_' + Date.now() + '_' + i, ...r, active: true }));
        else rows.forEach((r, i) => { const ex = db.employees.find((x) => x.username.toLowerCase() === r.username.toLowerCase()); if (ex) Object.assign(ex, r); else db.employees.push({ id: 'e_' + Date.now() + '_' + i, ...r, active: true }); });
        saveLocal(); ui.importPreview = null; toast('تم استيراد الموظفين'); render();
      }
    } else if (act === 'open-video') {
      const v = db.videos.find((x) => x.id === b.dataset.id); if (!v) return;
      stopPlayer(); ui.activeVideoId = v.id; ui.playerExpanded = false; player.duration = v.durationSec || 180; player.currentTime = 0; render();
      if (!CLOUD && v.hasLocalBlob && !sessionBlobUrls[v.id]) {
        const savedBlob = await idbGetVideo(v.id);
        if (savedBlob && ui.activeVideoId === v.id) { sessionBlobUrls[v.id] = URL.createObjectURL(savedBlob); render(); }
      }
    }
    else if (act === 'close-video') {
      stopPlayer();
      ui.playerExpanded = false;
      if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch (_) {} }
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
      ui.activeVideoId = null; render();
    }
    else if (act === 'toggle-fullscreen') {
      const stage = document.getElementById('player-stage');
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        try { if (document.exitFullscreen) await document.exitFullscreen(); else if (document.webkitExitFullscreen) document.webkitExitFullscreen(); } catch (_) {}
        try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
        ui.playerExpanded = false;
        render();
      } else if (ui.playerExpanded) {
        ui.playerExpanded = false;
        try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
        render();
      } else if (stage) {
        let enteredNative = false;
        try {
          if (stage.requestFullscreen) { await stage.requestFullscreen(); enteredNative = true; }
          else if (stage.webkitRequestFullscreen) { stage.webkitRequestFullscreen(); enteredNative = true; }
        } catch (_) { enteredNative = false; }
        if (enteredNative) {
          try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (_) {}
          ui.playerExpanded = true;
          const fsBtn = document.getElementById('fs-toggle-btn');
          if (fsBtn) fsBtn.innerHTML = `${icon('minimize', 'icon-sm')}<span>إنهاء التكبير</span>`;
        } else {
          ui.playerExpanded = true;
          render();
        }
      }
    }
    else if (act === 'native-play-toggle') {
      const vid = document.getElementById('active-video-el');
      if (vid) {
        if (vid.paused) { try { await vid.play(); } catch (_) {} }
        else { vid.pause(); }
        const btn = document.getElementById('native-play-btn');
        if (btn) btn.innerHTML = `${icon(vid.paused ? 'play' : 'pause', 'icon-sm')}<span>${vid.paused ? 'تشغيل' : 'إيقاف'}</span>`;
      }
    }
    else if (act === 'mark-done') {
      const actor = getActor(), v = db.videos.find((x) => x.id === b.dataset.id);
      if (!actor || actor.type !== 'employee' || !v) return;
      if (CLOUD) await runCloud(() => window.CloudAPI.saveProgress(cloudToken, v.id, v.durationSec || 180, v.durationSec || 180, true), 'تم تسجيل الفيديو كمُشاهد');
      else { if (!db.progress[actor.data.id]) db.progress[actor.data.id] = {}; db.progress[actor.data.id][v.id] = { percent: 100, completed: true, lastPos: v.durationSec || 180 }; saveLocal(); toast('تم تسجيل الفيديو كمُشاهد'); render(); }
    } else if (act === 'play-toggle') { if (player.playing) { stopPlayer(); render(); } else { player.playing = true; render(); player.timer = setInterval(() => { player.currentTime += 1; if (player.currentTime >= player.duration) { stopPlayer(); render(); return; } const tm = document.getElementById('tm'), sk = document.getElementById('seek'); if (tm) tm.textContent = `${fmt(player.currentTime)} / ${fmt(player.duration)}`; if (sk) sk.value = String(Math.round(player.currentTime)); }, 1000); } }
    else if (act === 'logout') {
      stopPlayer(); ui.playerExpanded = false;
      if (CLOUD && cloudToken) { try { await window.CloudAPI.logout(cloudToken); } catch (_) {} cloudToken = ''; try { localStorage.removeItem(TOKEN_KEY); } catch (_) {} db.cloudUser = null; }
      db.session = null; ui.activeVideoId = null; ui.view = 'videos'; ui.showNotifs = false;
      ui.loginUser = ''; ui.loginSecret = ''; ui.showSecret = false; ui.loginError = '';
      saveLocal(); render();
    } else if (act === 'install-pwa' && deferredInstallPrompt) { deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice; deferredInstallPrompt = null; render(); }
  });

  document.addEventListener('change', async (e) => {
    if (e.target.id === 'vid-tab') { ui.uploadTabId = e.target.value; render(); }
    else if (e.target.id === 'excel-in' && e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      try { const rows = /\.xlsx$/i.test(f.name) ? await parseXlsx(await f.arrayBuffer()) : parseCsv(await f.text()); const { parsed } = mapEmployees(rows); if (!parsed.length) return toast('تأكد من وجود أعمدة ID وPerm واسم الموظف', 'error'); ui.importPreview = { filename: f.name, rows: parsed }; render(); }
      catch (err) { toast(err.message || 'خطأ في الملف', 'error'); }
    } else if (e.target.id === 'vid-file' && e.target.files && e.target.files[0]) { ui.pendingFile = e.target.files[0]; render(); }
    else if (e.target.id === 'backup-in' && e.target.files && e.target.files[0]) {
      try {
        const parsed = JSON.parse(await e.target.files[0].text());
        if (!Array.isArray(parsed.employees) || !Array.isArray(parsed.tabs)) throw new Error('ملف النسخة الاحتياطية غير صالح');
        db.tabs = parsed.tabs; db.employees = parsed.employees;
        if (Array.isArray(parsed.admins) && parsed.admins.length) db.admins = parsed.admins;
        if (Array.isArray(parsed.videos)) db.videos = parsed.videos;
        if (Array.isArray(parsed.notifications)) db.notifications = parsed.notifications;
        saveLocal(); toast('تمت استعادة النسخة الاحتياطية بنجاح'); render();
      } catch (err) { toast(err.message || 'تعذر قراءة ملف النسخة', 'error'); }
      e.target.value = '';
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'lib-search') { ui.search = e.target.value; const p = e.target.selectionStart; render(); const el = document.getElementById('lib-search'); if (el) { el.focus(); el.setSelectionRange(p, p); } }
  });

  document.addEventListener('submit', async (e) => {
    if (e.target.id === 'login-form') {
      e.preventDefault();
      const u = document.getElementById('login-user').value.trim(), s = document.getElementById('login-secret').value.trim();
      ui.loginUser = u; ui.loginSecret = s;
      if (CLOUD) {
        ui.busy = true; ui.loginError = ''; render();
        try {
          const res = ui.loginMode === 'employee'
            ? await window.CloudAPI.employeeLogin(u, s)
            : await window.CloudAPI.adminLogin(u, s);
          cloudToken = res.token;
          try { localStorage.setItem(TOKEN_KEY, cloudToken); } catch (_) {}
          await syncFromCloud();
          ui.view = res.type === 'admin' ? 'admin' : 'videos';
          ui.busy = false; render();
        } catch (err) {
          ui.busy = false; ui.loginError = err.message || 'تعذر تسجيل الدخول'; ui.loginShake = true; render();
        }
        return;
      }
      if (ui.loginMode === 'employee') {
        const emp = db.employees.find((x) => x.username.toLowerCase() === u.toLowerCase() && x.empId === s);
        if (!emp) { ui.loginError = 'عفواً، الـ Perm أو الـ ID غير صحيح — تأكد من البيانات أو تواصل مع المسؤول.'; ui.loginShake = true; render(); return; }
        if (emp.active === false) { ui.loginError = 'حسابك موقوف حالياً — يرجى التواصل مع المسؤول لتفعيله.'; ui.loginShake = true; render(); return; }
        ui.loginError = ''; db.session = { type: 'employee', id: emp.id }; ui.view = 'videos'; saveLocal(); render();
      } else {
        const adm = db.admins.find((x) => x.username.toLowerCase() === u.toLowerCase() && x.password === s);
        if (!adm) { ui.loginError = 'اسم المستخدم أو كلمة المرور غير صحيحة.'; ui.loginShake = true; render(); return; }
        ui.loginError = ''; db.session = { type: 'admin', id: adm.id }; ui.view = 'admin'; saveLocal(); render();
      }
    } else if (e.target.id === 'add-tab-form') {
      e.preventDefault();
      const title = document.getElementById('new-tab-title').value.trim(), desc = document.getElementById('new-tab-desc').value.trim();
      ui.showAddTabForm = false;
      if (CLOUD) await runCloud(() => window.CloudAPI.saveMinistry(cloudToken, null, title, desc, ui.tabFormColor), 'تم إضافة الوزارة');
      else { db.tabs.push({ id: 'tab_' + Date.now(), title, description: desc, color: ui.tabFormColor, order: db.tabs.length + 1, groups: [] }); saveLocal(); toast('تم إضافة الوزارة بنجاح'); render(); }
    } else if (e.target.id === 'edit-tab-form') {
      e.preventDefault();
      const id = e.target.dataset.id, title = document.getElementById('edit-tab-title').value.trim(), desc = document.getElementById('edit-tab-desc').value.trim();
      ui.editingTabId = null;
      if (CLOUD) await runCloud(() => window.CloudAPI.saveMinistry(cloudToken, id, title, desc, ui.editTabColor), 'تم تحديث الوزارة');
      else { const t = db.tabs.find((x) => x.id === id); if (t) { t.title = title; t.description = desc; t.color = ui.editTabColor; } saveLocal(); toast('تم تحديث الوزارة'); render(); }
    } else if (e.target.id === 'inline-add-group-form') {
      e.preventDefault();
      const tid = e.target.dataset.tab, name = document.getElementById('inline-grp-input').value.trim();
      ui.addingGroupForTabId = null;
      if (CLOUD) await runCloud(() => window.CloudAPI.saveSubService(cloudToken, tid, null, name), 'تم إضافة الخدمة الفرعية');
      else { ensureGroupLocal(tid, name); saveLocal(); toast('تم إضافة الخدمة الفرعية'); render(); }
    } else if (e.target.id === 'inline-rename-group-form') {
      e.preventDefault();
      const tid = e.target.dataset.tab, oldN = e.target.dataset.old, newN = document.getElementById('inline-rename-input').value.trim();
      ui.renamingGroup = null;
      if (CLOUD) await runCloud(() => window.CloudAPI.saveSubService(cloudToken, tid, oldN, newN), 'تم تعديل الاسم');
      else { const t = db.tabs.find((x) => x.id === tid); if (t && newN) { t.groups = (t.groups || []).map((g) => (g === oldN ? newN : g)); db.videos.forEach((v) => { if (v.tabId === tid && v.groupName === oldN) v.groupName = newN; }); } saveLocal(); toast('تم تعديل الاسم'); render(); }
    } else if (e.target.id === 'inline-admin-form') {
      e.preventDefault();
      const id = e.target.dataset.id, name = document.getElementById('adm-name').value.trim(), username = document.getElementById('adm-user').value.trim(), password = document.getElementById('adm-pass').value.trim();
      const existing = db.admins.find((x) => x.id === id);
      const permissions = existing && existing.isSuper ? { videos: true, tabs: true, employees: true, admins: true }
        : { videos: document.getElementById('p-v').checked, tabs: document.getElementById('p-t').checked, employees: document.getElementById('p-e').checked, admins: document.getElementById('p-a').checked };
      ui.showAddAdminForm = false; ui.editingAdminId = null;
      if (CLOUD) await runCloud(() => window.CloudAPI.saveAdmin(cloudToken, { id, name, username, password, permissions }), 'تم حفظ بيانات المسؤول');
      else {
        if (db.admins.some((x) => x.username.toLowerCase() === username.toLowerCase() && x.id !== id)) return toast('اسم المستخدم مستخدم بالفعل', 'error');
        if (id) { Object.assign(existing, { name, username, permissions }); if (password) { existing.password = password; existing.passwordChanged = true; } }
        else db.admins.push({ id: 'a_' + Date.now(), name, username, password, passwordChanged: true, isSuper: false, active: true, permissions });
        saveLocal(); toast('تم حفظ المسؤول'); render();
      }
    } else if (e.target.id === 'pw-form') {
      e.preventDefault();
      const cur = document.getElementById('pw-cur').value.trim(), nw = document.getElementById('pw-new').value.trim(), cf = document.getElementById('pw-cf').value.trim();
      if (nw !== cf) return toast('كلمة المرور غير متطابقة', 'error');
      if (CLOUD) await runCloud(() => window.CloudAPI.changeOwnPassword(cloudToken, cur, nw), 'تم تغيير كلمة المرور');
      else {
        const actor = getActor(); if (!actor || actor.type !== 'admin') return;
        if (cur !== actor.data.password) return toast('كلمة المرور الحالية غير صحيحة', 'error');
        actor.data.password = nw; actor.data.passwordChanged = true; saveLocal(); e.target.reset(); toast('تم تغيير كلمة المرور');
      }
    } else if (e.target.id === 'upload-form') {
      e.preventDefault();
      const payload = {
        tabId: document.getElementById('vid-tab').value,
        groupName: document.getElementById('vid-group').value.trim(),
        title: document.getElementById('vid-title').value.trim(),
        description: (document.getElementById('vid-desc').value || '').trim(),
        externalUrl: ((document.getElementById('vid-url') || {}).value || '').trim(),
        required: document.getElementById('vid-req').checked,
        published: true
      };
      const parsedUrl = parseExtUrl(payload.externalUrl);
      if (parsedUrl && parsedUrl.kind === 'gdrive-folder') {
        return toast('هذا رابط مجلد وليس فيديو — افتح الفيديو داخل Google Drive وانسخ رابط الملف نفسه', 'error');
      }
      if (CLOUD) {
        ui.adminSection = 'videos';
        await runCloud(() => window.CloudAPI.saveVideo(cloudToken, payload), 'تم نشر الفيديو لكل الموظفين');
      } else {
        const actor = getActor(); ensureGroupLocal(payload.tabId, payload.groupName);
        const id = 'v_' + Date.now();
        let hasLocalBlob = false;
        if (ui.pendingFile) {
          sessionBlobUrls[id] = URL.createObjectURL(ui.pendingFile);
          hasLocalBlob = await idbPutVideo(id, ui.pendingFile);
        }
        db.videos.unshift({ id, ...payload, hasLocalBlob, description: payload.description || 'فيديو تدريبي جديد', durationSec: 180, uploader: actor ? actor.data.name : 'المسؤول', createdAt: getEgyptDateShort() });
        pushNotification('n_vid_' + id, 'فيديو تدريبي جديد', `${payload.title} (${getTab(payload.tabId).title})`);
        notifyBrowser('فيديو جديد على المنصة', payload.title);
        ui.pendingFile = null; ui.adminSection = 'videos'; saveLocal();
        toast(hasLocalBlob ? 'تم حفظ الفيديو على هذا الجهاز (للظهور لكل الموظفين اربط Supabase أو أضف رابط فيديو)' : 'تم نشر الفيديو');
        render();
      }
    }
  });

  const handleFsChange = () => {
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    if (!isFs && ui.playerExpanded) {
      ui.playerExpanded = false;
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
      const stage = document.getElementById('player-stage');
      if (stage) stage.classList.remove('is-expanded');
      const fsBtn = document.getElementById('fs-toggle-btn');
      if (fsBtn) fsBtn.innerHTML = `${icon('maximize', 'icon-sm')}<span>تكبير الشاشة</span>`;
    }
  };
  document.addEventListener('fullscreenchange', handleFsChange);
  document.addEventListener('webkitfullscreenchange', handleFsChange);

  if (CLOUD && cloudToken) {
    render();
    syncFromCloud()
      .then(() => { ui.booting = false; ui.view = db.session && db.session.type === 'admin' ? 'admin' : 'videos'; render(); })
      .catch(() => { cloudToken = ''; try { localStorage.removeItem(TOKEN_KEY); } catch (_) {} ui.booting = false; render(); });
  } else {
    render();
  }
})();
