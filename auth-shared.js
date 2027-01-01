(() => {
  'use strict';

  let cfg = { ...(window.ZEROIX_FIREBASE_CONFIG || {}) };
  let dbUrl = String(cfg.databaseURL || '').trim().replace(/\/+$/, '');
  const THEME_STORAGE_KEY = 'zeroix_theme_v1';
  const THEME_CHOSEN_KEY = 'zeroix_theme_chosen_v1';
  const TOS_ACK_KEY = 'zeroix_tos_ack_v1';

  function getSavedTheme() {
    try {
      const saved = String(window.localStorage.getItem(THEME_STORAGE_KEY) || '').toLowerCase();
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function hasChosenDefaultTheme() {
    try {
      return Boolean(window.localStorage.getItem(THEME_CHOSEN_KEY));
    } catch {
      return false;
    }
  }

  function updateThemeSwitchUI(theme) {
    const activeTheme = theme === 'dark' ? 'dark' : 'light';
    const isDark = activeTheme === 'dark';
    const switchBtn = document.getElementById('zx-menu-theme-switch');
    const subEl = document.getElementById('zx-menu-theme-sub');
    const labelEl = document.getElementById('zx-menu-theme-label');
    if (switchBtn) {
      switchBtn.classList.toggle('is-dark', isDark);
      switchBtn.setAttribute('aria-checked', String(isDark));
    }
    if (labelEl) {
      labelEl.textContent = isDark ? 'Gelap' : 'Terang';
    }
    if (subEl) {
      subEl.textContent = isDark ? 'Mode Gelap aktif' : 'Mode Terang aktif';
    }
  }

  function applyTheme(theme, persist = false) {
    const nextTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = nextTheme;
    document.documentElement.style.colorScheme = nextTheme;
    if (persist) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch {
        // ignore storage error
      }
    }
    updateThemeSwitchUI(nextTheme);
    try {
      window.dispatchEvent(new CustomEvent('zeroix:themechange', { detail: { theme: nextTheme } }));
    } catch {
      // ignore CustomEvent fallback issues
    }
    return nextTheme;
  }

  applyTheme(getSavedTheme(), false);

  const ADMIN_EMAIL = 'sayasukaduid@gmail.com';

  const DEFAULT_GATEWAY_SETTINGS = Object.freeze({
    regularFeeType: 'fixed',
    regularFeeValue: 1000,
    premiumFeeType: 'fixed',
    premiumFeeValue: 0,
    regularWithdrawFee: 1500,
    premiumWithdrawFee: 0,
    regularMaxPending: 5,
    invoiceExpiryMinutes: 15,
    minNominal: 1000,
    premiumPrice7d: 15000,
    premiumPrice30d: 50000,
    premiumPrice90d: 120000
  });

  const state = {
    sdk: null,
    app: null,
    auth: null,
    user: null,
    role: 'guest', // 'guest' | 'member' | 'premium' | 'admin'
    premiumExpiresAt: null,
    premiumExpired: false,
    gatewaySettings: { ...DEFAULT_GATEWAY_SETTINGS },
    gatewaySettingsLoaded: false,
    roleLimits: null,
    gatewayCaps: {
      gatewayMode: 'live',
      sandboxAvailable: false,
      liveAvailable: false,
      webhookConfigured: false
    },
    configError: '',
    configLoaded: false,
    authErrorCode: '',
    authCheckSeq: 0,
    resolved: false,
    initPromise: null,
    listeners: new Set(),
    broadcasts: [],
    broadcastUid: '',
    broadcastsOpen: false,
    broadcastPollTimer: null,
    siteStatus: 'checking', // 'checking' | 'connected' | 'disconnected' | 'maintenance'
    siteStatusFailStreak: 0,
    activeWorkerUrl: '',
    maintenance: { enabled: false, message: '', updatedAt: null },
    lastHealthCheckAt: null,
    siteStatusOpen: false,
    siteStatusTimer: null
  };

  function clampNum(val, min, max, fallback) {
    if (val === undefined || val === null || val === '') return fallback;
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function normalizeGatewaySettings(raw = {}) {
    const rType = raw?.regularFeeType === 'percent' ? 'percent' : 'fixed';
    const pType = raw?.premiumFeeType === 'percent' ? 'percent' : 'fixed';
    const rValRaw = clampNum(raw?.regularFeeValue, 0, rType === 'percent' ? 50 : 1000000, DEFAULT_GATEWAY_SETTINGS.regularFeeValue);
    const pValRaw = clampNum(raw?.premiumFeeValue, 0, pType === 'percent' ? 50 : 1000000, DEFAULT_GATEWAY_SETTINGS.premiumFeeValue);
    return {
      regularFeeType: rType,
      regularFeeValue: rType === 'percent' ? Math.round(rValRaw * 100) / 100 : Math.round(rValRaw),
      premiumFeeType: pType,
      premiumFeeValue: pType === 'percent' ? Math.round(pValRaw * 100) / 100 : Math.round(pValRaw),
      regularWithdrawFee: Math.round(clampNum(raw?.regularWithdrawFee, 0, 1000000, DEFAULT_GATEWAY_SETTINGS.regularWithdrawFee)),
      premiumWithdrawFee: Math.round(clampNum(raw?.premiumWithdrawFee, 0, 1000000, DEFAULT_GATEWAY_SETTINGS.premiumWithdrawFee)),
      regularMaxPending: Math.round(clampNum(raw?.regularMaxPending, 0, 1000, DEFAULT_GATEWAY_SETTINGS.regularMaxPending)),
      invoiceExpiryMinutes: Math.round(clampNum(raw?.invoiceExpiryMinutes, 1, 1440, DEFAULT_GATEWAY_SETTINGS.invoiceExpiryMinutes)),
      minNominal: Math.round(clampNum(raw?.minNominal, 100, 1000000, DEFAULT_GATEWAY_SETTINGS.minNominal)),
      premiumPrice7d: Math.round(clampNum(raw?.premiumPrice7d, 1000, 9000000, DEFAULT_GATEWAY_SETTINGS.premiumPrice7d)),
      premiumPrice30d: Math.round(clampNum(raw?.premiumPrice30d, 1000, 9000000, DEFAULT_GATEWAY_SETTINGS.premiumPrice30d)),
      premiumPrice90d: Math.round(clampNum(raw?.premiumPrice90d, 1000, 9000000, DEFAULT_GATEWAY_SETTINGS.premiumPrice90d)),
      updatedAt: raw?.updatedAt ? Number(raw.updatedAt) : null,
      updatedBy: raw?.updatedBy ? String(raw.updatedBy) : ''
    };
  }

  function calculateFeeAmount(baseAmount, feeType, feeValue) {
    const base = Math.max(0, Number(baseAmount || 0));
    const val = Math.max(0, Number(feeValue || 0));
    if (feeType === 'percent') {
      return base > 0 ? Math.round((base * val) / 100) : 0;
    }
    return Math.round(val);
  }

  function calculateInvoiceFee(baseAmount, role = state.role, settingsOverride = state.gatewaySettings) {
    const s = settingsOverride || state.gatewaySettings;
    const isPrem = isPremiumRole(role);
    return calculateFeeAmount(
      baseAmount,
      isPrem ? s.premiumFeeType : s.regularFeeType,
      isPrem ? s.premiumFeeValue : s.regularFeeValue
    );
  }

  function calculateWithdrawFee(role = state.role, settingsOverride = state.gatewaySettings) {
    const s = normalizeGatewaySettings(settingsOverride || DEFAULT_GATEWAY_SETTINGS);
    const isPrem = isPremiumRole(role);
    return Math.max(0, Math.round(Number(isPrem ? s.premiumWithdrawFee : s.regularWithdrawFee) || 0));
  }

  function formatFeeRuleLabel(feeType, feeValue) {
    const val = Number(feeValue || 0);
    if (feeType === 'percent') return `${val}%`;
    return `Rp${Math.round(val).toLocaleString('id-ID')}`;
  }

  function getDirectWorkerUrl() {
    const fromGlobal = String(window.ZEROIX_WORKER_URL || '').trim();
    return fromGlobal ? fromGlobal.replace(/\/+$/, '') : '';
  }

  function getWorkerCandidates() {
    const direct = getDirectWorkerUrl();
    const list = [];
    const loc = window.location;
    const isLocal = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(String(loc?.hostname || ''));
    const canProxySameOrigin =
      loc &&
      (loc.protocol === 'https:' || loc.protocol === 'http:') &&
      loc.origin &&
      loc.origin !== 'null' &&
      !isLocal;
    const proxyUrl = canProxySameOrigin ? `${loc.origin.replace(/\/+$/, '')}/api-gw` : '';

    if (state.activeWorkerUrl) {
      list.push(state.activeWorkerUrl);
    }
    // Di domain produksi (misal Vercel/custom domain), utamakan proxy same-origin /api-gw
    // agar HP yang operator/DNS-nya memblokir atau melambatkan *.workers.dev tetap Terhubung.
    if (proxyUrl && !list.includes(proxyUrl)) list.push(proxyUrl);
    if (direct && !list.includes(direct)) list.push(direct);
    return list;
  }

  function getWorkerUrl() {
    return state.activeWorkerUrl || getWorkerCandidates()[0] || getDirectWorkerUrl();
  }

  function getRoleLimits(role = state.role, settingsOverride = state.gatewaySettings) {
    const s = normalizeGatewaySettings(settingsOverride || DEFAULT_GATEWAY_SETTINGS);
    if (role === 'admin') {
      return {
        role: 'admin',
        canSandbox: true,
        maxPendingInvoices: null,
        maxDailyInvoices: null,
        minNominal: 100,
        maxInvoiceAmount: 9999901,
        maxSavedEwallets: null,
        maxPendingWithdrawals: null,
        maxWithdrawalAmount: 100000000
      };
    }
    if (role === 'premium') {
      return {
        role: 'premium',
        canSandbox: true,
        maxPendingInvoices: 50,
        maxDailyInvoices: 300,
        minNominal: s.minNominal,
        maxInvoiceAmount: 9999901,
        maxSavedEwallets: 10,
        maxPendingWithdrawals: 10,
        maxWithdrawalAmount: 50000000
      };
    }
    if (role === 'member') {
      return {
        role: 'member',
        canSandbox: false,
        maxPendingInvoices: s.regularMaxPending > 0 ? s.regularMaxPending : 5,
        maxDailyInvoices: 20,
        minNominal: s.minNominal,
        maxInvoiceAmount: 2000000,
        maxSavedEwallets: 3,
        maxPendingWithdrawals: 2,
        maxWithdrawalAmount: 2000000
      };
    }
    return {
      role: 'guest',
      canSandbox: false,
      maxPendingInvoices: 0,
      maxDailyInvoices: 0,
      minNominal: s.minNominal,
      maxInvoiceAmount: 0,
      maxSavedEwallets: 0,
      maxPendingWithdrawals: 0,
      maxWithdrawalAmount: 0
    };
  }

  function formatRemainingCountdown(expiresAt) {
    if (!expiresAt) {
      return { expired: false, text: 'Tanpa batas waktu', daysLeft: Infinity };
    }
    const diffMs = Number(expiresAt) - Date.now();
    if (diffMs <= 0) {
      return { expired: true, text: 'Masa aktif habis', daysLeft: 0 };
    }
    const totalSec = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (days > 0) {
      return {
        expired: false,
        text: `Sisa ${days} hari ${pad(hours)}j ${pad(mins)}m ${pad(secs)}d`,
        daysLeft: days
      };
    }
    return {
      expired: false,
      text: `Sisa ${pad(hours)}j ${pad(mins)}m ${pad(secs)}d`,
      daysLeft: 0
    };
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function emailToKey(email) {
    const clean = normalizeEmail(email);
    const bytes = new TextEncoder().encode(clean);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function isAdminUser(user) {
    if (!user || !user.email) return false;
    return normalizeEmail(user.email) === ADMIN_EMAIL;
  }

  function isPremiumRole(role) {
    return role === 'admin' || role === 'premium';
  }

  function getRoleLabel(role) {
    if (role === 'admin') return 'Admin Utama · Merchant Premium';
    if (role === 'premium') return 'Merchant Premium';
    if (role === 'member') return 'Merchant Reguler';
    return 'Tamu';
  }

  function hasValidAuthConfig() {
    const key = String(cfg.apiKey || '').trim();
    const appId = String(cfg.appId || '').trim();
    const authDomain = String(cfg.authDomain || '').trim();
    return Boolean(
      key &&
      appId &&
      authDomain &&
      !key.startsWith('ISI_') &&
      !appId.startsWith('ISI_')
    );
  }

  function notifyListeners() {
    if (state.resolved) {
      document.querySelectorAll('[data-auth-gate-loader]').forEach((el) => {
        el.hidden = true;
      });
    }
    state.listeners.forEach((cb) => {
      try {
        cb(state.user, state.resolved, state.role);
      } catch {
        // Keep other listeners running
      }
    });
  }

  function applySessionPayload(data) {
    if (!data || typeof data !== 'object') return 'member';
    state.premiumExpiresAt = data.premiumExpiresAt ? Number(data.premiumExpiresAt) : null;
    state.premiumExpired = Boolean(data.premiumExpired);
    if (data.gatewaySettings && typeof data.gatewaySettings === 'object') {
      state.gatewaySettings = normalizeGatewaySettings(data.gatewaySettings);
      state.gatewaySettingsLoaded = true;
    }
    const r = String(data.role || 'member');
    const resolvedRole = (r === 'admin' || r === 'premium' || r === 'member') ? r : 'member';
    state.roleLimits = (data.limits && typeof data.limits === 'object')
      ? data.limits
      : getRoleLimits(resolvedRole, state.gatewaySettings);
    return resolvedRole;
  }

  async function syncAuthSession(user, { forceRefresh = false, method = 'POST' } = {}) {
    state.premiumExpiresAt = null;
    state.premiumExpired = false;
    if (!user) return 'guest';

    const workerUrl = getWorkerUrl();
    if (!workerUrl || typeof user.getIdToken !== 'function') {
      return isAdminUser(user) ? 'admin' : 'member';
    }

    try {
      const idToken = await user.getIdToken(Boolean(forceRefresh));
      const res = await fetch(`${workerUrl}/gateway/auth/session`, {
        method,
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${idToken}`,
          Accept: 'application/json'
        }
      });
      if (res.status === 401 && !forceRefresh) {
        return await syncAuthSession(user, { forceRefresh: true, method });
      }
      const data = await res.json().catch(() => null);
      if (res.status === 403) {
        state.authErrorCode = 'auth/email-not-verified';
        if (state.auth && state.sdk) {
          await state.sdk.signOut(state.auth).catch(() => {});
        }
        state.user = null;
        return 'guest';
      }
      if (res.ok && data?.ok) {
        return applySessionPayload(data);
      }
    } catch {
      // Fallback aman ke role dasar jika worker sementara offline
    }
    return isAdminUser(user) ? 'admin' : 'member';
  }

  async function loadGatewaySettings(userOverride = state.user) {
    const targetUser = userOverride || state.user;
    if (!targetUser || typeof targetUser.getIdToken !== 'function') {
      return { ok: false, settings: state.gatewaySettings };
    }
    const workerUrl = getWorkerUrl();
    if (!workerUrl) return { ok: false, settings: state.gatewaySettings };
    try {
      const idToken = await targetUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/auth/session`, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${idToken}`,
          Accept: 'application/json'
        }
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok || !data.gatewaySettings) {
        return { ok: false, status: res.status, settings: state.gatewaySettings };
      }
      state.gatewaySettings = normalizeGatewaySettings(data.gatewaySettings);
      state.gatewaySettingsLoaded = true;
      if (state.resolved) notifyListeners();
      return { ok: true, settings: state.gatewaySettings };
    } catch {
      return { ok: false, settings: state.gatewaySettings };
    }
  }

  function setGatewaySettingsLocal(nextSettings) {
    state.gatewaySettings = normalizeGatewaySettings(nextSettings);
    state.gatewaySettingsLoaded = true;
    if (state.resolved) notifyListeners();
    return { ...state.gatewaySettings };
  }

  async function refreshUserRole() {
    if (!state.user) {
      state.role = 'guest';
      notifyListeners();
      return state.role;
    }
    const nextRole = await syncAuthSession(state.user, { forceRefresh: true, method: 'POST' });
    state.role = nextRole;
    notifyListeners();
    return state.role;
  }

  async function loadRemoteConfig() {
    if (state.configLoaded && hasValidAuthConfig()) return true;
    if (hasValidAuthConfig()) {
      dbUrl = String(cfg.databaseURL || '').trim().replace(/\/+$/, '');
      state.configLoaded = true;
      return true;
    }

    const candidates = getWorkerCandidates();
    if (candidates.length === 0) {
      state.configError = 'missing-worker';
      return false;
    }

    for (let i = 0; i < candidates.length; i += 1) {
      const candidateUrl = candidates[i];
      const controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
      const timeoutId = controller ? window.setTimeout(() => controller.abort(), 9000) : null;
      try {
        const res = await fetch(`${candidateUrl}/config`, {
          method: 'GET',
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          ...(controller ? { signal: controller.signal } : {})
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok || !data?.firebase) {
          if (i < candidates.length - 1) continue;
          state.configError = 'worker-config-error';
          return false;
        }
        state.activeWorkerUrl = candidateUrl;
        cfg = { ...data.firebase };
        window.ZEROIX_FIREBASE_CONFIG = cfg;
        dbUrl = String(cfg.databaseURL || '').trim().replace(/\/+$/, '');
        if (data.gateway && typeof data.gateway === 'object') {
          state.gatewayCaps = { ...state.gatewayCaps, ...data.gateway };
        }
        if (data.maintenance && typeof data.maintenance === 'object') {
          applyMaintenanceState(data.maintenance, true);
        } else {
          applyMaintenanceState(state.maintenance, true);
        }
        state.configError = '';
        state.configLoaded = true;
        return hasValidAuthConfig();
      } catch {
        // lanjut coba kandidat URL berikutnya (proxy /api-gw <-> direct workers.dev)
      } finally {
        if (timeoutId !== null) window.clearTimeout(timeoutId);
      }
    }

    state.configError = 'worker-unreachable';
    applyMaintenanceState(state.maintenance, false);
    return false;
  }

  function ensureFirebaseAuth() {
    if (state.initPromise) return state.initPromise;

    state.initPromise = (async () => {
      if (window.location.protocol === 'file:') {
        state.resolved = true;
        state.role = 'guest';
        notifyListeners();
        return state;
      }

      const ready = await loadRemoteConfig();
      if (!ready || !hasValidAuthConfig()) {
        state.resolved = true;
        state.role = 'guest';
        notifyListeners();
        return state;
      }

      try {
        const [appMod, authMod] = await Promise.all([
          import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js'),
          import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js')
        ]);
        const existingApps = appMod.getApps();
        const app = existingApps.length ? existingApps[0] : appMod.initializeApp(cfg);
        const auth = authMod.getAuth(app);

        state.sdk = authMod;
        state.app = app;
        state.auth = auth;

        try {
          await authMod.getRedirectResult(auth);
        } catch (redirectErr) {
          state.authErrorCode = redirectErr?.code || 'auth/redirect-failed';
        }

        await new Promise((resolve) => {
          let settled = false;
          authMod.onAuthStateChanged(auth, async (user) => {
            const seq = ++state.authCheckSeq;
            if (user && user.emailVerified !== true) {
              state.authErrorCode = 'auth/email-not-verified';
              await authMod.signOut(auth).catch(() => {});
              if (seq !== state.authCheckSeq) return;
              state.user = null;
              state.role = 'guest';
              state.resolved = true;
              notifyListeners();
              if (!settled) {
                settled = true;
                resolve();
              }
              return;
            }

            state.user = user || null;
            if (user) {
              state.authErrorCode = '';
              const resolvedRole = await syncAuthSession(user, { forceRefresh: false, method: 'POST' });
              if (seq !== state.authCheckSeq) return;
              state.role = resolvedRole;
            } else {
              state.role = 'guest';
              state.premiumExpiresAt = null;
              state.premiumExpired = false;
            }
            state.resolved = true;
            notifyListeners();
            if (!settled) {
              settled = true;
              resolve();
            }
          });
        });
      } catch {
        state.resolved = true;
        state.role = 'guest';
        notifyListeners();
      }
      return state;
    })();

    return state.initPromise;
  }

  async function signInWithGoogle() {
    if (window.location.protocol === 'file:') {
      const err = new Error('file-protocol');
      err.code = 'zeroix/file-protocol';
      throw err;
    }
    await ensureFirebaseAuth();
    if (!hasValidAuthConfig()) {
      const err = new Error(state.configError || 'missing-config');
      err.code = state.configError === 'missing-worker'
        ? 'zeroix/missing-worker'
        : state.configError === 'worker-unreachable'
          ? 'zeroix/worker-unreachable'
          : 'zeroix/missing-config';
      throw err;
    }
    if (!state.auth || !state.sdk) {
      const err = new Error('sdk-unavailable');
      err.code = 'zeroix/sdk-unavailable';
      throw err;
    }

    const provider = new state.sdk.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      state.authErrorCode = '';
      const cred = await state.sdk.signInWithPopup(state.auth, provider);
      if (cred?.user && cred.user.emailVerified !== true) {
        await state.sdk.signOut(state.auth).catch(() => {});
        const err = new Error('email-not-verified');
        err.code = 'auth/email-not-verified';
        throw err;
      }
      if (cred?.user) {
        state.user = cred.user;
        state.role = await syncAuthSession(cred.user, { forceRefresh: true, method: 'POST' });
        state.resolved = true;
        notifyListeners();
      }
      return cred.user;
    } catch (err) {
      if (err?.code === 'auth/popup-blocked') {
        await state.sdk.signInWithRedirect(state.auth, provider);
        return null;
      }
      throw err;
    }
  }

  function scrubSensitiveLocalCache(uid) {
    if (!uid) return;
    try {
      const settingsKey = `zeroix_gw_settings_${uid}`;
      const raw = window.localStorage.getItem(settingsKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && 'botApiKey' in parsed) {
          delete parsed.botApiKey;
          window.localStorage.setItem(settingsKey, JSON.stringify(parsed));
        }
      }
    } catch {
      // Ignore storage cleanup errors
    }
  }

  async function signOutGoogle() {
    const prevUid = state.user?.uid || '';
    await ensureFirebaseAuth();
    if (state.auth && state.sdk) {
      await state.sdk.signOut(state.auth);
    }
    scrubSensitiveLocalCache(prevUid);
    state.user = null;
    state.role = 'guest';
    state.premiumExpiresAt = null;
    state.premiumExpired = false;
    state.authErrorCode = '';
    notifyListeners();
  }

  function syncAdminNavLinks(user, role) {
    const isOwner = role === 'admin' && isAdminUser(user);
    const desktopNav = document.querySelector('.desktop-nav');
    const mobileNavLinks = document.querySelector('.mobile-nav-links');

    if (desktopNav) {
      let adminLink = desktopNav.querySelector('[data-admin-nav="true"]');
      if (isOwner && !adminLink) {
        adminLink = document.createElement('a');
        adminLink.href = 'admin.html';
        adminLink.dataset.adminNav = 'true';
        adminLink.textContent = 'Admin';
        if (/\/admin(\.html)?$/.test(window.location.pathname)) {
          adminLink.setAttribute('aria-current', 'page');
        }
        desktopNav.appendChild(adminLink);
      } else if (!isOwner && adminLink) {
        adminLink.remove();
      }
    }

    if (mobileNavLinks) {
      let mobileAdminLink = mobileNavLinks.querySelector('[data-admin-nav="true"]');
      if (isOwner && !mobileAdminLink) {
        mobileAdminLink = document.createElement('a');
        mobileAdminLink.href = 'admin.html';
        mobileAdminLink.dataset.adminNav = 'true';
        mobileAdminLink.textContent = 'Panel Admin';
        if (/\/admin(\.html)?$/.test(window.location.pathname)) {
          mobileAdminLink.setAttribute('aria-current', 'page');
        }
        const authItem = document.getElementById('mobile-auth-link');
        if (authItem) mobileNavLinks.insertBefore(mobileAdminLink, authItem);
        else mobileNavLinks.appendChild(mobileAdminLink);
      } else if (!isOwner && mobileAdminLink) {
        mobileAdminLink.remove();
      }
    }
  }

  function getBroadcastReadStorageKey(uid) {
    return `zeroix_bc_read_${String(uid || '').trim()}`;
  }

  function getReadBroadcastSet(uid) {
    if (!uid) return new Set();
    try {
      const raw = window.localStorage.getItem(getBroadcastReadStorageKey(uid));
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr.map(String) : []);
    } catch {
      return new Set();
    }
  }

  function saveReadBroadcastSet(uid, setObj) {
    if (!uid) return;
    try {
      const arr = Array.from(setObj).slice(-100);
      window.localStorage.setItem(getBroadcastReadStorageKey(uid), JSON.stringify(arr));
    } catch {
      // Ignore storage quota / private mode issues
    }
  }

  function markBroadcastRead(uid, broadcastIds) {
    if (!uid) return;
    const readSet = getReadBroadcastSet(uid);
    const list = Array.isArray(broadcastIds) ? broadcastIds : [broadcastIds];
    let changed = false;
    list.forEach((id) => {
      const clean = String(id || '').trim();
      if (clean && !readSet.has(clean)) {
        readSet.add(clean);
        changed = true;
      }
    });
    if (changed) {
      saveReadBroadcastSet(uid, readSet);
    }
    renderBroadcastUI();
  }

  function formatBroadcastTimeWib(ts) {
    if (!ts) return '';
    return `${new Date(ts).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })} WIB`;
  }

  function getBroadcastCategoryLabel(level) {
    if (level === 'promo') return 'PROMO';
    if (level === 'warning') return 'PENTING';
    return 'INFO';
  }

  function alignHeaderPopover(_wrapEl, anchorBtn, popoverEl) {
    if (!anchorBtn || !popoverEl || popoverEl.hidden) return;
    const positionNow = () => {
      if (popoverEl.hidden) return;
      const vw = document.documentElement.clientWidth || window.innerWidth || 360;
      const btnRect = anchorBtn.getBoundingClientRect();
      const maxWidth = popoverEl.id === 'zx-site-status-popover' ? 300 : 350;
      const popWidth = Math.min(maxWidth, Math.max(220, vw - 24));
      const btnCenter = btnRect.left + btnRect.width / 2;
      const idealLeft = btnCenter - popWidth / 2;
      const clampedLeft = Math.round(Math.max(12, Math.min(vw - popWidth - 12, idealLeft)));
      const topPx = Math.round(btnRect.bottom + 10);
      const arrowX = Math.max(18, Math.min(popWidth - 18, Math.round(btnCenter - clampedLeft)));
      popoverEl.style.position = 'fixed';
      popoverEl.style.top = `${topPx}px`;
      popoverEl.style.left = `${clampedLeft}px`;
      popoverEl.style.right = 'auto';
      popoverEl.style.width = `${popWidth}px`;
      popoverEl.style.setProperty('--zx-arrow-left', `${arrowX}px`);
    };
    positionNow();
    window.requestAnimationFrame(positionNow);
  }

  function realignOpenHeaderPopovers() {
    if (state.broadcastsOpen) {
      alignHeaderPopover(
        document.getElementById('zx-notif-wrap'),
        document.getElementById('header-notif-btn'),
        document.getElementById('zx-notif-popover')
      );
    }
    if (state.siteStatusOpen) {
      alignHeaderPopover(
        document.getElementById('zx-site-status-wrap'),
        document.getElementById('zx-site-status-btn'),
        document.getElementById('zx-site-status-popover')
      );
    }
  }

  function ensureHeaderNotifControls() {
    const headerActions = document.querySelector('.header-actions');
    if (!headerActions) return null;

    let wrap = document.getElementById('zx-notif-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'zx-notif-wrap';
      wrap.className = 'zx-notif-wrap';
      wrap.hidden = true;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'header-notif-btn';
      btn.className = 'zx-notif-btn';
      btn.setAttribute('aria-label', 'Notifikasi Broadcast Member');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'zx-notif-popover');
      btn.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M15 17H5L6.6 15.2C7.2 14.5 7.5 13.6 7.5 12.7V10C7.5 7.5 9.5 5.5 12 5.5C14.5 5.5 16.5 7.5 16.5 10V12.7C16.5 13.6 16.8 14.5 17.4 15.2L19 17H15Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M10 19.5C10.4 20.4 11.1 21 12 21C12.9 21 13.6 20.4 14 19.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
        '</svg>';

      const badge = document.createElement('span');
      badge.id = 'header-notif-badge';
      badge.className = 'zx-notif-badge';
      badge.hidden = true;
      btn.appendChild(badge);

      const popover = document.createElement('div');
      popover.id = 'zx-notif-popover';
      popover.className = 'zx-notif-popover';
      popover.setAttribute('role', 'dialog');
      popover.setAttribute('aria-label', 'Notifikasi Broadcast Admin');
      popover.hidden = true;

      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        if (!state.broadcastsOpen && state.siteStatusOpen) {
          state.siteStatusOpen = false;
          renderSiteStatusUI();
        }
        state.broadcastsOpen = !state.broadcastsOpen;
        renderBroadcastUI();
      });

      wrap.append(btn, popover);

      const authLink = document.getElementById('header-auth-link');
      if (authLink && authLink.parentElement === headerActions) {
        headerActions.insertBefore(wrap, authLink);
      } else {
        headerActions.prepend(wrap);
      }

      document.addEventListener('click', (event) => {
        if (state.broadcastsOpen && !event.target.closest('#zx-notif-wrap') && !event.target.closest('[data-open-notif-inbox]')) {
          state.broadcastsOpen = false;
          renderBroadcastUI();
        }
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && state.broadcastsOpen) {
          state.broadcastsOpen = false;
          renderBroadcastUI();
        }
      });
    }

    return wrap;
  }

  function renderBroadcastUI() {
    const user = state.user;
    const wrap = ensureHeaderNotifControls();
    const existingBanner = document.getElementById('zx-broadcast-banner');

    if (!user) {
      if (wrap) wrap.hidden = true;
      if (existingBanner) existingBanner.remove();
      state.broadcastsOpen = false;
      return;
    }

    const readSet = getReadBroadcastSet(user.uid);
    const broadcasts = Array.isArray(state.broadcasts) ? state.broadcasts : [];
    const unread = broadcasts.filter((item) => !readSet.has(item.id));

    if (wrap) {
      wrap.hidden = false;
      const btn = document.getElementById('header-notif-btn');
      const badge = document.getElementById('header-notif-badge');
      const popover = document.getElementById('zx-notif-popover');

      if (btn) {
        btn.setAttribute('aria-expanded', String(Boolean(state.broadcastsOpen)));
      }
      if (badge) {
        if (unread.length > 0) {
          badge.hidden = false;
          badge.textContent = unread.length > 9 ? '9+' : String(unread.length);
        } else {
          badge.hidden = true;
          badge.textContent = '';
        }
      }

      if (popover) {
        popover.hidden = !state.broadcastsOpen;
        if (state.broadcastsOpen) {
          popover.replaceChildren();

          const head = document.createElement('div');
          head.className = 'zx-notif-head';

          const titleWrap = document.createElement('div');
          const title = document.createElement('p');
          title.className = 'zx-notif-title';
          title.textContent = 'Notifikasi Member';
          const sub = document.createElement('p');
          sub.className = 'zx-notif-sub';
          sub.textContent = unread.length > 0 ? `${unread.length} belum dibaca` : 'Semua notifikasi terbaca';
          titleWrap.append(title, sub);

          const headActions = document.createElement('div');
          headActions.className = 'zx-notif-head-actions';

          if (unread.length > 0) {
            const readAllBtn = document.createElement('button');
            readAllBtn.type = 'button';
            readAllBtn.className = 'btn-mini';
            readAllBtn.textContent = 'Tandai Dibaca';
            readAllBtn.addEventListener('click', () => {
              markBroadcastRead(user.uid, unread.map((b) => b.id));
            });
            headActions.appendChild(readAllBtn);
          }

          const closeBtn = document.createElement('button');
          closeBtn.type = 'button';
          closeBtn.className = 'zx-notif-close';
          closeBtn.setAttribute('aria-label', 'Tutup notifikasi');
          closeBtn.textContent = '✕';
          closeBtn.addEventListener('click', () => {
            state.broadcastsOpen = false;
            renderBroadcastUI();
          });
          headActions.appendChild(closeBtn);
          head.append(titleWrap, headActions);
          popover.appendChild(head);

          if (broadcasts.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'zx-notif-empty';
            empty.textContent = 'Belum ada pengumuman dari admin saat ini.';
            popover.appendChild(empty);
          } else {
            const list = document.createElement('ul');
            list.className = 'zx-notif-list';
            broadcasts.forEach((item) => {
              const isUnread = !readSet.has(item.id);
              const li = document.createElement('li');
              li.className = `zx-notif-item${isUnread ? ' is-unread' : ''}`;

              const metaRow = document.createElement('div');
              metaRow.className = 'zx-notif-item-meta';

              const pill = document.createElement('span');
              pill.className = `zx-bc-level-pill is-${item.level || 'info'}`;
              pill.textContent = getBroadcastCategoryLabel(item.level);
              metaRow.appendChild(pill);

              if (isUnread) {
                const newBadge = document.createElement('span');
                newBadge.className = 'zx-notif-new-dot';
                newBadge.textContent = 'BARU';
                metaRow.appendChild(newBadge);
              }

              const timeEl = document.createElement('span');
              timeEl.className = 'zx-notif-time';
              timeEl.textContent = formatBroadcastTimeWib(item.createdAt);
              metaRow.appendChild(timeEl);

              const itemTitle = document.createElement('p');
              itemTitle.className = 'zx-notif-item-title';
              itemTitle.textContent = item.title;

              const itemMsg = document.createElement('p');
              itemMsg.className = 'zx-notif-item-msg';
              itemMsg.textContent = item.message;

              li.append(metaRow, itemTitle, itemMsg);
              if (isUnread) {
                li.addEventListener('click', () => markBroadcastRead(user.uid, item.id));
              }
              list.appendChild(li);
            });
            popover.appendChild(list);
          }
          alignHeaderPopover(wrap, btn, popover);
        }
      }
    }

    const isLoginPage = /\/login(\.html)?$/.test(window.location.pathname);
    if (isLoginPage || unread.length === 0) {
      if (existingBanner) existingBanner.remove();
      return;
    }

    const latest = unread[0];
    let banner = existingBanner;
    const headerEl = document.querySelector('.site-header');
    if (!banner && headerEl && headerEl.parentElement) {
      banner = document.createElement('section');
      banner.id = 'zx-broadcast-banner';
      banner.className = 'zx-bc-banner';
      banner.setAttribute('aria-label', 'Pengumuman Admin');
      headerEl.insertAdjacentElement('afterend', banner);
    }
    if (!banner) return;

    banner.replaceChildren();
    const inner = document.createElement('div');
    inner.className = `container zx-bc-banner-inner is-${latest.level || 'info'}`;

    const content = document.createElement('div');
    content.className = 'zx-bc-banner-content';

    const topMeta = document.createElement('div');
    topMeta.className = 'zx-bc-banner-meta';

    const levelPill = document.createElement('span');
    levelPill.className = `zx-bc-level-pill is-${latest.level || 'info'}`;
    levelPill.textContent = getBroadcastCategoryLabel(latest.level);

    const fromTag = document.createElement('span');
    fromTag.className = 'zx-bc-banner-tag';
    fromTag.textContent = `Broadcast Admin · ${formatBroadcastTimeWib(latest.createdAt)}`;

    topMeta.append(levelPill, fromTag);
    if (unread.length > 1) {
      const moreTag = document.createElement('span');
      moreTag.className = 'zx-bc-banner-more';
      moreTag.textContent = `+${unread.length - 1} lainnya`;
      topMeta.appendChild(moreTag);
    }

    const bannerTitle = document.createElement('p');
    bannerTitle.className = 'zx-bc-banner-title';
    bannerTitle.textContent = latest.title;

    const bannerMsg = document.createElement('p');
    bannerMsg.className = 'zx-bc-banner-msg';
    bannerMsg.textContent = latest.message;

    content.append(topMeta, bannerTitle, bannerMsg);

    const bannerActions = document.createElement('div');
    bannerActions.className = 'zx-bc-banner-actions';

    const openInboxBtn = document.createElement('button');
    openInboxBtn.type = 'button';
    openInboxBtn.className = 'btn-mini';
    openInboxBtn.dataset.openNotifInbox = 'true';
    openInboxBtn.textContent = `Semua (${broadcasts.length})`;
    openInboxBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      state.broadcastsOpen = true;
      renderBroadcastUI();
    });

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'btn-mini';
    dismissBtn.textContent = 'Tandai Dibaca';
    dismissBtn.addEventListener('click', () => {
      markBroadcastRead(user.uid, latest.id);
    });

    bannerActions.append(openInboxBtn, dismissBtn);
    inner.append(content, bannerActions);
    banner.appendChild(inner);
  }

  async function loadBroadcastsForUser(user = state.user) {
    if (!user || window.location.protocol === 'file:') {
      state.broadcasts = [];
      state.broadcastUid = '';
      renderBroadcastUI();
      return [];
    }
    const workerUrl = getWorkerUrl();
    if (!workerUrl) {
      renderBroadcastUI();
      return [];
    }
    try {
      const idToken = typeof user.getIdToken === 'function' ? await user.getIdToken() : '';
      if (!idToken) {
        renderBroadcastUI();
        return [];
      }
      const res = await fetch(`${workerUrl}/gateway/broadcasts`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${idToken}`,
          Accept: 'application/json'
        }
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        renderBroadcastUI();
        return state.broadcasts;
      }
      state.broadcastUid = user.uid;
      state.broadcasts = Array.isArray(data.broadcasts) ? data.broadcasts : [];
      renderBroadcastUI();
      return state.broadcasts;
    } catch {
      renderBroadcastUI();
      return state.broadcasts;
    }
  }

  function startBroadcastPolling() {
    if (state.broadcastPollTimer) return;
    state.broadcastPollTimer = window.setInterval(() => {
      if (state.user && !document.hidden) {
        loadBroadcastsForUser(state.user).catch(() => {});
      }
    }, 60000);
  }

  function renderHeaderAuthUI(user, role) {
    const authLink = document.getElementById('header-auth-link');
    const authLabel = document.getElementById('header-auth-label');
    const authAvatarWrap = document.getElementById('header-auth-avatar');
    const authAvatarImg = document.getElementById('header-avatar-img');
    const authIconWrap = document.getElementById('header-auth-icon');
    const mobileAuthLink = document.getElementById('mobile-auth-link');

    syncAdminNavLinks(user, role);

    if (user && state.broadcastUid !== user.uid) {
      state.broadcastUid = user.uid;
      loadBroadcastsForUser(user).catch(() => {});
    } else if (!user && state.broadcastUid) {
      state.broadcasts = [];
      state.broadcastUid = '';
      renderBroadcastUI();
    } else {
      renderBroadcastUI();
    }

    if (!authLink || !authLabel) return;

    if (!user) {
      authLink.classList.remove('is-signed-in');
      authLink.href = 'login.html';
      authLabel.textContent = 'Masuk';
      if (authAvatarWrap) authAvatarWrap.hidden = true;
      if (authIconWrap) authIconWrap.hidden = false;
      if (mobileAuthLink) {
        mobileAuthLink.href = 'login.html';
        mobileAuthLink.textContent = 'Masuk dengan Google';
      }
      return;
    }

    const displayName = user.displayName || user.email || 'Akun';
    const shortName = displayName.split(' ')[0];

    authLink.classList.add('is-signed-in');
    authLink.href = 'login.html';
    authLabel.textContent = shortName;

    if (mobileAuthLink) {
      mobileAuthLink.href = 'login.html';
      mobileAuthLink.textContent = `Akun: ${user.email || shortName}`;
    }

    if (user.photoURL && authAvatarImg && authAvatarWrap && authIconWrap) {
      authAvatarImg.src = user.photoURL;
      authAvatarImg.alt = displayName;
      authAvatarWrap.hidden = false;
      authIconWrap.hidden = true;
      authAvatarImg.onerror = () => {
        authAvatarWrap.hidden = true;
        authIconWrap.hidden = false;
      };
    } else if (authAvatarWrap && authIconWrap) {
      authAvatarWrap.hidden = true;
      authIconWrap.hidden = false;
    }
  }

  function ensureMenuThemeSwitch() {
    const mobileNavLinks = document.querySelector('#mobile-nav .mobile-nav-links');
    if (!mobileNavLinks || document.getElementById('zx-menu-theme-row')) return;

    const row = document.createElement('div');
    row.id = 'zx-menu-theme-row';
    row.className = 'zx-menu-theme-row';

    const meta = document.createElement('div');
    meta.className = 'zx-menu-theme-meta';

    const title = document.createElement('span');
    title.className = 'zx-menu-theme-title';
    title.textContent = 'Tema Tampilan';

    const sub = document.createElement('span');
    sub.id = 'zx-menu-theme-sub';
    sub.className = 'zx-menu-theme-sub';

    meta.append(title, sub);

    const switchBtn = document.createElement('button');
    switchBtn.type = 'button';
    switchBtn.id = 'zx-menu-theme-switch';
    switchBtn.className = 'zx-theme-switch';
    switchBtn.setAttribute('role', 'switch');
    switchBtn.setAttribute('aria-label', 'Saklar tema gelap atau terang');

    const pill = document.createElement('span');
    pill.className = 'zx-theme-switch-pill';
    pill.setAttribute('aria-hidden', 'true');
    const thumb = document.createElement('span');
    thumb.className = 'zx-theme-switch-thumb';
    pill.appendChild(thumb);

    const label = document.createElement('span');
    label.id = 'zx-menu-theme-label';

    switchBtn.append(pill, label);
    switchBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const current = getSavedTheme();
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
      try {
        window.localStorage.setItem(THEME_CHOSEN_KEY, '1');
      } catch {
        // ignore storage error
      }
    });

    row.append(meta, switchBtn);
    mobileNavLinks.prepend(row);
    updateThemeSwitchUI(getSavedTheme());
  }

  function syncMobileNavActiveLink() {
    const mobileNavLinks = document.querySelector('#mobile-nav .mobile-nav-links');
    if (!mobileNavLinks) return;
    const rawPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    const curSlug = rawPath === '' || rawPath === '/index.html' ? 'index' : rawPath.replace(/^\//, '').replace(/\.html$/, '');
    mobileNavLinks.querySelectorAll('a[href]').forEach((link) => {
      const href = String(link.getAttribute('href') || '').trim();
      if (!href || href.startsWith('#')) {
        link.removeAttribute('aria-current');
        return;
      }
      const cleanHref = href.split('#')[0].split('?')[0].replace(/^\.\//, '').toLowerCase();
      const targetSlug = cleanHref === '' || cleanHref === 'index.html' ? 'index' : cleanHref.replace(/\.html$/, '');
      if (targetSlug === curSlug && !href.includes('#')) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function initSharedNavigation() {
    ensureMenuThemeSwitch();
    syncMobileNavActiveLink();
    const menuBtn = document.getElementById('menu-toggle-btn');
    const mobileNav = document.getElementById('mobile-nav');
    if (menuBtn && mobileNav) {
      const setOpen = (isOpen) => {
        menuBtn.setAttribute('aria-expanded', String(isOpen));
        mobileNav.hidden = !isOpen;
      };
      menuBtn.addEventListener('click', () => {
        const expanded = menuBtn.getAttribute('aria-expanded') === 'true';
        setOpen(!expanded);
      });
      mobileNav.addEventListener('click', (event) => {
        if (event.target.closest('a')) setOpen(false);
      });
      document.addEventListener('click', (event) => {
        if (
          menuBtn.getAttribute('aria-expanded') === 'true' &&
          !event.target.closest('#mobile-nav') &&
          !event.target.closest('#menu-toggle-btn')
        ) {
          setOpen(false);
        }
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setOpen(false);
      });
    }
  }

  function buildDashboardUrl(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.set(k, String(v));
    });
    const qs = query.toString();
    const target = qs ? `dashboard.html?${qs}` : 'dashboard.html';
    if (state.user) {
      return target;
    }
    return `login.html?reason=auth-required&next=${encodeURIComponent(target)}`;
  }

  function getSafeNextUrl(rawNext) {
    if (!rawNext || typeof rawNext !== 'string') return 'dashboard.html';
    const trimmed = rawNext.trim();
    if (/^(index|dashboard|statistik|login|admin)\.html(\?[a-zA-Z0-9_=&%.-]*)?$/.test(trimmed)) {
      return trimmed;
    }
    return 'dashboard.html';
  }

  function formatAuthError(err) {
    const code = err?.code || '';
    if (code === 'zeroix/file-protocol') {
      return 'Login Google memerlukan server http://localhost atau https:// (tidak bisa melalui file://).';
    }
    if (code === 'zeroix/missing-worker') {
      return 'URL Cloudflare Worker belum disetel pada firebase-config.js (ZEROIX_WORKER_URL).';
    }
    if (code === 'zeroix/worker-unreachable') {
      return 'Gagal menghubungi Cloudflare Worker /config. Periksa URL Worker dan ALLOWED_ORIGIN.';
    }
    if (code === 'zeroix/missing-config') {
      return 'Konfigurasi Firebase belum lengkap di Cloudflare Worker (/config).';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Jendela pilihan akun Google ditutup sebelum selesai.';
    }
    if (code === 'auth/email-not-verified') {
      return 'Email Google belum terverifikasi. Gunakan akun Google dengan email terverifikasi.';
    }
    if (code === 'auth/user-disabled') {
      return 'Akun Google ini sedang dinonaktifkan.';
    }
    if (code === 'auth/account-exists-with-different-credential') {
      return 'Email ini sudah terdaftar dengan metode login lain.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Koneksi internet bermasalah saat menghubungi layanan login Google.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Terlalu banyak percobaan login. Tunggu beberapa saat lalu coba lagi.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'Domain ini belum terdaftar pada Authorized Domains di Firebase Console.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Provider Google belum diaktifkan di Firebase Authentication.';
    }
    return `Gagal login Google${code ? ` (${code})` : ''}. Silakan coba lagi.`;
  }

  function subscribe(callback) {
    state.listeners.add(callback);
    if (state.resolved) {
      callback(state.user, true, state.role);
    }
    return () => state.listeners.delete(callback);
  }

  function initThemedSelects() {
    const selects = document.querySelectorAll('select.text-input');
    if (!selects.length) return;

    const closeAll = (exceptWrapper = null) => {
      document.querySelectorAll('.zx-select.is-open').forEach((w) => {
        if (w === exceptWrapper) return;
        w.classList.remove('is-open');
        const btn = w.querySelector('.zx-select-trigger');
        const menu = w.querySelector('.zx-select-menu');
        if (btn) btn.setAttribute('aria-expanded', 'false');
        if (menu) menu.hidden = true;
      });
    };

    selects.forEach((selectEl) => {
      if (selectEl.dataset.zxUpgraded === 'true') return;
      selectEl.dataset.zxUpgraded = 'true';

      const wrapper = document.createElement('div');
      wrapper.className = 'zx-select';
      selectEl.parentNode.insertBefore(wrapper, selectEl);
      wrapper.appendChild(selectEl);

      selectEl.classList.add('zx-select-native');
      selectEl.tabIndex = -1;
      selectEl.setAttribute('aria-hidden', 'true');

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'zx-select-trigger';
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      if (selectEl.id) {
        const label = document.querySelector(`label[for="${selectEl.id}"]`);
        if (label) {
          if (!label.id) label.id = `${selectEl.id}-label`;
          trigger.setAttribute('aria-labelledby', label.id);
          label.addEventListener('click', (e) => {
            e.preventDefault();
            trigger.focus();
          });
        }
      }

      const textSpan = document.createElement('span');
      textSpan.className = 'zx-select-trigger-text';

      const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      chevron.setAttribute('class', 'zx-select-chevron');
      chevron.setAttribute('width', '18');
      chevron.setAttribute('height', '18');
      chevron.setAttribute('viewBox', '0 0 20 20');
      chevron.setAttribute('fill', 'none');
      chevron.setAttribute('aria-hidden', 'true');
      const chevPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      chevPath.setAttribute('d', 'M5 7.5L10 12.5L15 7.5');
      chevPath.setAttribute('stroke', 'currentColor');
      chevPath.setAttribute('stroke-width', '2.4');
      chevPath.setAttribute('stroke-linecap', 'round');
      chevPath.setAttribute('stroke-linejoin', 'round');
      chevron.appendChild(chevPath);

      trigger.append(textSpan, chevron);

      const menu = document.createElement('div');
      menu.className = 'zx-select-menu';
      menu.setAttribute('role', 'listbox');
      menu.hidden = true;

      const optionButtons = [];
      Array.from(selectEl.options).forEach((opt) => {
        const optBtn = document.createElement('button');
        optBtn.type = 'button';
        optBtn.className = 'zx-select-option';
        optBtn.setAttribute('role', 'option');
        optBtn.dataset.value = opt.value;

        const lbl = document.createElement('span');
        lbl.textContent = opt.textContent;

        const checkSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        checkSvg.setAttribute('class', 'zx-select-check');
        checkSvg.setAttribute('width', '16');
        checkSvg.setAttribute('height', '16');
        checkSvg.setAttribute('viewBox', '0 0 20 20');
        checkSvg.setAttribute('fill', 'none');
        checkSvg.setAttribute('aria-hidden', 'true');
        const chkPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        chkPath.setAttribute('d', 'M4.5 10.5L8.2 14.2L15.5 6.5');
        chkPath.setAttribute('stroke', 'currentColor');
        chkPath.setAttribute('stroke-width', '2.5');
        chkPath.setAttribute('stroke-linecap', 'round');
        chkPath.setAttribute('stroke-linejoin', 'round');
        checkSvg.appendChild(chkPath);

        optBtn.append(lbl, checkSvg);
        optBtn.disabled = Boolean(opt.disabled);
        optBtn.addEventListener('click', () => {
          if (opt.disabled) return;
          const changed = selectEl.value !== opt.value;
          selectEl.value = opt.value;
          syncUI();
          setOpen(false);
          trigger.focus();
          if (changed) {
            selectEl.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
        optionButtons.push(optBtn);
        menu.appendChild(optBtn);
      });

      const syncUI = () => {
        const selectedOpt = selectEl.options[selectEl.selectedIndex] || selectEl.options[0];
        textSpan.textContent = selectedOpt ? selectedOpt.textContent : '';
        optionButtons.forEach((btn, i) => {
          const nativeOpt = selectEl.options[i];
          const optLbl = btn.querySelector('span');
          if (nativeOpt && optLbl) {
            optLbl.textContent = nativeOpt.textContent;
            btn.disabled = Boolean(nativeOpt.disabled);
          }
          btn.setAttribute('aria-selected', String(btn.dataset.value === selectEl.value));
        });
      };

      const setOpen = (isOpen) => {
        if (isOpen) closeAll(wrapper);
        wrapper.classList.toggle('is-open', isOpen);
        trigger.setAttribute('aria-expanded', String(isOpen));
        menu.hidden = !isOpen;
        if (isOpen) {
          const activeBtn = optionButtons.find((b) => b.dataset.value === selectEl.value) || optionButtons[0];
          activeBtn?.focus();
        }
      };

      trigger.addEventListener('click', () => {
        setOpen(!wrapper.classList.contains('is-open'));
      });

      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setOpen(true);
        }
      });

      menu.addEventListener('keydown', (e) => {
        const idx = optionButtons.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          optionButtons[Math.min(optionButtons.length - 1, idx + 1)]?.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          optionButtons[Math.max(0, idx - 1)]?.focus();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setOpen(false);
          trigger.focus();
        }
      });

      // Sinkronkan saat .value diubah lewat JS tanpa memicu event change
      const nativeDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
      if (nativeDesc && nativeDesc.set && nativeDesc.get) {
        Object.defineProperty(selectEl, 'value', {
          configurable: true,
          get() {
            return nativeDesc.get.call(this);
          },
          set(v) {
            nativeDesc.set.call(this, v);
            syncUI();
          }
        });
      }
      selectEl.addEventListener('change', syncUI);

      if (typeof window.MutationObserver === 'function') {
        const observer = new window.MutationObserver(syncUI);
        observer.observe(selectEl, {
          subtree: true,
          childList: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['disabled']
        });
      }

      wrapper.append(trigger, menu);
      syncUI();
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.zx-select')) closeAll(null);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAll(null);
    });
  }

  function applyMaintenanceState(maintObj, serverReachable) {
    if (maintObj && typeof maintObj === 'object') {
      state.maintenance = {
        enabled: Boolean(maintObj.enabled),
        message: String(maintObj.message || '').trim(),
        updatedAt: maintObj.updatedAt ? Number(maintObj.updatedAt) : null
      };
    }
    state.lastHealthCheckAt = Date.now();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      state.siteStatus = 'disconnected';
    } else if (!serverReachable) {
      state.siteStatus = 'disconnected';
    } else if (state.maintenance.enabled) {
      state.siteStatus = 'maintenance';
    } else {
      state.siteStatus = 'connected';
    }
    renderSiteStatusUI();
  }

  function getSiteStatusMeta() {
    if (state.siteStatus === 'maintenance') {
      return {
        cls: 'is-maintenance',
        label: 'Maintenance',
        title: 'Mode Maintenance Aktif',
        desc: state.maintenance.message || 'Sistem sedang dalam pemeliharaan oleh Administrator. Beberapa layanan mungkin sementara terbatas.'
      };
    }
    if (state.siteStatus === 'disconnected') {
      return {
        cls: 'is-disconnected',
        label: 'Terputus',
        title: 'Koneksi Terputus',
        desc: 'Tidak dapat terhubung ke server ZeroixID Merchant atau perangkat Anda sedang offline.'
      };
    }
    if (state.siteStatus === 'connected') {
      return {
        cls: 'is-connected',
        label: 'Terhubung',
        title: 'Website Terhubung',
        desc: 'Seluruh layanan ZeroixID Merchant (Login, QRIS, API, dan Database) terhubung dan berjalan normal.'
      };
    }
    return {
      cls: 'is-checking',
      label: 'Memeriksa...',
      title: 'Memeriksa Koneksi',
      desc: 'Sedang mengecek status koneksi server ZeroixID Merchant...'
    };
  }

  function ensureHeaderStatusControls() {
    const headerActions = document.querySelector('.header-actions');
    if (!headerActions) return null;

    let wrap = document.getElementById('zx-site-status-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'zx-site-status-wrap';
      wrap.className = 'zx-status-wrap';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'zx-site-status-btn';
      btn.className = 'zx-status-box is-checking';
      btn.setAttribute('aria-label', 'Status koneksi website');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'zx-site-status-popover');

      const dot = document.createElement('span');
      dot.className = 'zx-status-dot';
      dot.setAttribute('aria-hidden', 'true');

      const text = document.createElement('span');
      text.id = 'zx-site-status-label';
      text.textContent = 'Memeriksa...';

      btn.append(dot, text);

      const popover = document.createElement('div');
      popover.id = 'zx-site-status-popover';
      popover.className = 'zx-status-popover';
      popover.setAttribute('role', 'dialog');
      popover.setAttribute('aria-label', 'Info Status Website');
      popover.hidden = true;

      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        if (!state.siteStatusOpen && state.broadcastsOpen) {
          state.broadcastsOpen = false;
          renderBroadcastUI();
        }
        state.siteStatusOpen = !state.siteStatusOpen;
        renderSiteStatusUI();
      });

      wrap.append(btn, popover);

      const notifWrap = document.getElementById('zx-notif-wrap');
      const authLink = document.getElementById('header-auth-link');
      if (notifWrap && notifWrap.parentElement === headerActions) {
        headerActions.insertBefore(wrap, notifWrap);
      } else if (authLink && authLink.parentElement === headerActions) {
        headerActions.insertBefore(wrap, authLink);
      } else {
        headerActions.prepend(wrap);
      }

      document.addEventListener('click', (event) => {
        if (state.siteStatusOpen && !event.target.closest('#zx-site-status-wrap')) {
          state.siteStatusOpen = false;
          renderSiteStatusUI();
        }
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && state.siteStatusOpen) {
          state.siteStatusOpen = false;
          renderSiteStatusUI();
        }
      });
    }

    return wrap;
  }

  function renderSiteStatusUI() {
    const wrap = ensureHeaderStatusControls();
    const meta = getSiteStatusMeta();

    if (wrap) {
      const btn = document.getElementById('zx-site-status-btn');
      const label = document.getElementById('zx-site-status-label');
      const popover = document.getElementById('zx-site-status-popover');

      if (btn) {
        btn.className = `zx-status-box ${meta.cls}`;
        btn.setAttribute('aria-expanded', String(Boolean(state.siteStatusOpen)));
      }
      if (label) {
        label.textContent = meta.label;
      }
      if (popover) {
        popover.hidden = !state.siteStatusOpen;
        if (state.siteStatusOpen) {
          popover.replaceChildren();

          const head = document.createElement('div');
          head.className = 'zx-status-pop-head';

          const titleEl = document.createElement('p');
          titleEl.className = 'zx-status-pop-title';
          titleEl.textContent = meta.title;

          const closeBtn = document.createElement('button');
          closeBtn.type = 'button';
          closeBtn.className = 'zx-notif-close';
          closeBtn.setAttribute('aria-label', 'Tutup info status');
          closeBtn.textContent = '✕';
          closeBtn.addEventListener('click', () => {
            state.siteStatusOpen = false;
            renderSiteStatusUI();
          });

          head.append(titleEl, closeBtn);

          const descEl = document.createElement('p');
          descEl.className = 'zx-status-pop-desc';
          descEl.textContent = meta.desc;

          const foot = document.createElement('div');
          foot.className = 'zx-status-pop-foot';

          const timeEl = document.createElement('span');
          timeEl.textContent = state.lastHealthCheckAt
            ? `Dicek ${new Date(state.lastHealthCheckAt).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB`
            : 'Belum dicek';

          const recheckBtn = document.createElement('button');
          recheckBtn.type = 'button';
          recheckBtn.className = 'btn-mini';
          recheckBtn.textContent = 'Cek Ulang';
          recheckBtn.addEventListener('click', () => {
            recheckBtn.disabled = true;
            recheckBtn.textContent = 'Mengecek...';
            checkSiteStatus(true).finally(() => {
              recheckBtn.disabled = false;
              recheckBtn.textContent = 'Cek Ulang';
            });
          });

          foot.append(timeEl, recheckBtn);
          popover.append(head, descEl, foot);
          alignHeaderPopover(wrap, btn, popover);
        }
      }
    }

    const isLoginPage = /\/login(\.html)?$/.test(window.location.pathname);
    const existingBanner = document.getElementById('zx-maintenance-banner');
    if (isLoginPage || state.siteStatus !== 'maintenance') {
      if (existingBanner) existingBanner.remove();
      return;
    }

    const headerEl = document.querySelector('.site-header');
    let banner = existingBanner;
    if (!banner && headerEl && headerEl.parentElement) {
      banner = document.createElement('section');
      banner.id = 'zx-maintenance-banner';
      banner.className = 'zx-maint-banner';
      banner.setAttribute('aria-label', 'Informasi Maintenance');
      headerEl.insertAdjacentElement('afterend', banner);
    }
    if (!banner) return;

    banner.replaceChildren();
    const inner = document.createElement('div');
    inner.className = 'container zx-maint-banner-inner';

    const txt = document.createElement('p');
    txt.className = 'zx-maint-banner-text';
    txt.textContent = `MODE MAINTENANCE: ${meta.desc}`;

    const badge = document.createElement('span');
    badge.className = 'zx-bc-level-pill is-warning';
    badge.textContent = 'MAINTENANCE';

    inner.append(txt, badge);
    banner.appendChild(inner);
  }

  async function checkSiteStatus(forceImmediate = false) {
    if (window.location.protocol === 'file:') {
      state.siteStatusFailStreak = 0;
      applyMaintenanceState(state.maintenance, false);
      return state.siteStatus;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      state.siteStatusFailStreak = 0;
      applyMaintenanceState(state.maintenance, false);
      return state.siteStatus;
    }
    const candidates = getWorkerCandidates();
    if (candidates.length === 0) {
      applyMaintenanceState(state.maintenance, false);
      return state.siteStatus;
    }

    for (let i = 0; i < candidates.length; i += 1) {
      const candidateUrl = candidates[i];
      const controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
      const timeoutId = controller ? window.setTimeout(() => controller.abort(), 9000) : null;
      try {
        const res = await fetch(`${candidateUrl}/health`, {
          method: 'GET',
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          ...(controller ? { signal: controller.signal } : {})
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          continue;
        }
        state.activeWorkerUrl = candidateUrl;
        state.siteStatusFailStreak = 0;
        applyMaintenanceState(data.maintenance || { enabled: false, message: '' }, true);
        return state.siteStatus;
      } catch {
        // lanjut coba kandidat berikutnya
      } finally {
        if (timeoutId !== null) window.clearTimeout(timeoutId);
      }
    }

    state.siteStatusFailStreak += 1;
    // Jika sebelumnya sudah terhubung dan ini hanya polling latar, tahan 1 gangguan sinyal sesaat
    if (!forceImmediate && state.siteStatus === 'connected' && state.siteStatusFailStreak < 2) {
      return state.siteStatus;
    }
    applyMaintenanceState(state.maintenance, false);
    return state.siteStatus;
  }

  function startSiteStatusMonitor() {
    renderSiteStatusUI();
    checkSiteStatus().catch(() => {});
    if (!state.siteStatusTimer) {
      state.siteStatusTimer = window.setInterval(() => {
        if (!document.hidden) {
          checkSiteStatus().catch(() => {});
        }
      }, 30000);
    }
    window.addEventListener('online', () => { checkSiteStatus().catch(() => {}); });
    window.addEventListener('offline', () => { applyMaintenanceState(state.maintenance, false); });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        checkSiteStatus().catch(() => {});
      }
    });
  }

  let onboardingLockCleanup = null;

  function lockOnboardingBackground(backdropEl, panelEl) {
    if (typeof onboardingLockCleanup === 'function') {
      onboardingLockCleanup();
    }

    const menuBtn = document.getElementById('menu-toggle-btn');
    const mobileNav = document.getElementById('mobile-nav');
    if (menuBtn && mobileNav) {
      menuBtn.setAttribute('aria-expanded', 'false');
      mobileNav.hidden = true;
    }

    document.documentElement.classList.add('zx-modal-lock');
    document.body.classList.add('zx-modal-lock');

    const savedSiblings = [];
    Array.from(document.body.children).forEach((el) => {
      if (el === backdropEl || el.tagName === 'SCRIPT') return;
      savedSiblings.push({
        el,
        prevInert: el.inert,
        hadAriaHidden: el.hasAttribute('aria-hidden'),
        prevAriaHidden: el.getAttribute('aria-hidden')
      });
      try {
        el.inert = true;
      } catch {
        // ignore if inert is unsupported
      }
      el.setAttribute('aria-hidden', 'true');
    });

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (event.key !== 'Tab' || !panelEl) return;
      const focusables = Array.from(
        panelEl.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])')
      ).filter((el) => !el.hidden && el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first || !panelEl.contains(document.activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !panelEl.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };

    const stopBackdropInteraction = (event) => {
      if (event.target === backdropEl) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    backdropEl.addEventListener('keydown', onKeyDown, true);
    backdropEl.addEventListener('pointerdown', stopBackdropInteraction);
    backdropEl.addEventListener('click', stopBackdropInteraction);
    backdropEl.addEventListener('wheel', (event) => {
      if (!panelEl || !panelEl.contains(event.target)) {
        event.preventDefault();
      }
    }, { passive: false });
    backdropEl.addEventListener('touchmove', (event) => {
      if (!panelEl || !panelEl.contains(event.target)) {
        event.preventDefault();
      }
    }, { passive: false });

    onboardingLockCleanup = () => {
      document.documentElement.classList.remove('zx-modal-lock');
      document.body.classList.remove('zx-modal-lock');
      savedSiblings.forEach(({ el, prevInert, hadAriaHidden, prevAriaHidden }) => {
        try {
          el.inert = Boolean(prevInert);
        } catch {
          // ignore
        }
        if (hadAriaHidden && prevAriaHidden !== null) {
          el.setAttribute('aria-hidden', prevAriaHidden);
        } else {
          el.removeAttribute('aria-hidden');
        }
      });
      backdropEl.removeEventListener('keydown', onKeyDown, true);
      onboardingLockCleanup = null;
    };
  }

  function releaseOnboardingLock() {
    if (typeof onboardingLockCleanup === 'function') {
      onboardingLockCleanup();
    } else {
      document.documentElement.classList.remove('zx-modal-lock');
      document.body.classList.remove('zx-modal-lock');
    }
  }

  function openDefaultThemeChoiceModal() {
    if (document.getElementById('zx-theme-choice-modal')) return;

    let selectedTheme = getSavedTheme();

    const backdrop = document.createElement('div');
    backdrop.id = 'zx-theme-choice-modal';
    backdrop.className = 'modal-backdrop zx-tos-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'zx-theme-choice-title');

    const panel = document.createElement('div');
    panel.className = 'modal-panel zx-tos-panel';

    const header = document.createElement('div');
    header.className = 'zx-tos-head';

    const badge = document.createElement('span');
    badge.className = 'role-badge role-badge-inline is-premium';
    badge.textContent = 'ATUR TEMA DEFAULT WEBSITE';

    const title = document.createElement('h2');
    title.id = 'zx-theme-choice-title';
    title.className = 'modal-title';
    title.style.marginTop = '8px';
    title.textContent = 'Pilih Tema Interaksi Anda';

    const intro = document.createElement('p');
    intro.className = 'zx-tos-intro';
    intro.textContent = 'Pilih tema default yang ingin digunakan saat berinteraksi dengan website ZeroixID Merchant:';

    header.append(badge, title, intro);

    const grid = document.createElement('div');
    grid.className = 'zx-theme-choice-grid';

    const makeOptionCard = (themeKey, badgeTxt, nameTxt, descTxt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zx-theme-choice-card';
      btn.dataset.themeOption = themeKey;

      const pill = document.createElement('span');
      pill.className = 'zx-theme-choice-badge';
      pill.textContent = badgeTxt;

      const name = document.createElement('span');
      name.className = 'zx-theme-choice-name';
      name.textContent = nameTxt;

      const desc = document.createElement('p');
      desc.className = 'zx-theme-choice-desc';
      desc.textContent = descTxt;

      btn.append(pill, name, desc);
      return btn;
    };

    const lightCard = makeOptionCard(
      'light',
      'CERAH',
      'Tema Terang (Light)',
      'Tampilan terang klasik dengan kontras tajam dan nyaman di ruangan terang.'
    );
    const darkCard = makeOptionCard(
      'dark',
      'GELAP',
      'Tema Gelap (Dark)',
      'Latar belakang malam indigo yang lebih teduh dan nyaman di mata.'
    );

    const syncSelectedCards = () => {
      lightCard.classList.toggle('is-selected', selectedTheme === 'light');
      darkCard.classList.toggle('is-selected', selectedTheme === 'dark');
      lightCard.setAttribute('aria-pressed', String(selectedTheme === 'light'));
      darkCard.setAttribute('aria-pressed', String(selectedTheme === 'dark'));
    };

    lightCard.addEventListener('click', () => {
      selectedTheme = 'light';
      applyTheme('light', true);
      syncSelectedCards();
    });

    darkCard.addEventListener('click', () => {
      selectedTheme = 'dark';
      applyTheme('dark', true);
      syncSelectedCards();
    });

    grid.append(lightCard, darkCard);
    syncSelectedCards();

    const tipBox = document.createElement('p');
    tipBox.className = 'zx-theme-menu-tip';
    tipBox.textContent = 'Info: Anda bisa mengganti Tema Gelap / Terang kapan saja lewat saklar yang tersedia di dalam tombol "Menu" pada header website.';

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.id = 'zx-theme-confirm-btn';
    confirmBtn.className = 'btn btn-primary btn-full';
    confirmBtn.textContent = 'Gunakan Tema Ini & Mulai';
    confirmBtn.addEventListener('click', () => {
      applyTheme(selectedTheme, true);
      try {
        window.localStorage.setItem(THEME_CHOSEN_KEY, '1');
      } catch {
        // ignore storage error
      }
      releaseOnboardingLock();
      backdrop.remove();
    });

    panel.append(header, grid, tipBox, confirmBtn);
    backdrop.appendChild(panel);
    document.body.appendChild(backdrop);
    lockOnboardingBackground(backdrop, panel);
    confirmBtn.focus();
  }

  function initFirstVisitTermsAnnouncement() {
    const pathLower = String(window.location.pathname || '').toLowerCase();
    // Biarkan pay.html (checkout pembeli) dan login.html (tetap 1 layar ringkas) tanpa popup blocking
    if (
      pathLower.endsWith('/pay') ||
      pathLower.endsWith('/pay.html') ||
      pathLower.endsWith('/login') ||
      pathLower.endsWith('/login.html')
    ) {
      return;
    }

    let tosAlreadyAck = false;
    try {
      tosAlreadyAck = Boolean(window.localStorage.getItem(TOS_ACK_KEY));
    } catch {
      tosAlreadyAck = false;
    }

    const mountModal = () => {
      if (tosAlreadyAck) {
        if (!hasChosenDefaultTheme()) {
          openDefaultThemeChoiceModal();
        }
        return;
      }
      if (document.getElementById('zx-terms-notice-modal')) return;

      const backdrop = document.createElement('div');
      backdrop.id = 'zx-terms-notice-modal';
      backdrop.className = 'modal-backdrop zx-tos-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-labelledby', 'zx-tos-title');

      const panel = document.createElement('div');
      panel.className = 'modal-panel zx-tos-panel';

      const header = document.createElement('div');
      header.className = 'zx-tos-head';

      const badge = document.createElement('span');
      badge.className = 'role-badge role-badge-inline is-admin';
      badge.textContent = 'PERHATIAN & SYARAT LAYANAN';

      const title = document.createElement('h2');
      title.id = 'zx-tos-title';
      title.className = 'modal-title';
      title.style.marginTop = '8px';
      title.textContent = 'Selamat Datang di ZeroixID Merchant';

      const intro = document.createElement('p');
      intro.className = 'zx-tos-intro';
      intro.textContent = 'Sebelum mengakses platform, harap baca dan pahami Syarat & Ketentuan penggunaan layanan ZeroixID Merchant berikut:';

      header.append(badge, title, intro);

      const list = document.createElement('ul');
      list.className = 'zx-tos-list';

      const points = [
        {
          head: '1. Status Alat Bantu Merchant Independen',
          body: 'ZeroixID Merchant adalah alat bantu automasi & pencatatan tagihan QRIS merchant, BUKAN bank, dompet elektronik, maupun Penyelenggara Jasa Pembayaran (PJP) berizin Bank Indonesia / OJK.'
        },
        {
          head: '2. Tanggung Jawab Legalitas Produk',
          body: 'Merchant bertanggung jawab penuh atas legalitas barang/jasa yang dijual. Dilarang digunakan untuk penipuan, judi online, pencucian uang, atau transaksi ilegal sesuai hukum RI.'
        },
        {
          head: '3. Wewenang Moderasi & Pencairan Dana',
          body: 'Admin berhak meninjau akun, menahan/menolak pengajuan tarik dana, atau membekukan akun jika ditemukan penyalahgunaan/sengketa. Konfirmasi tarik dana rutin pukul 20.00 WIB.'
        }
      ];

      points.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'zx-tos-item';
        const strong = document.createElement('strong');
        strong.className = 'zx-tos-item-title';
        strong.textContent = item.head;
        const p = document.createElement('p');
        p.className = 'zx-tos-item-body';
        p.textContent = item.body;
        li.append(strong, p);
        list.appendChild(li);
      });

      const footer = document.createElement('div');
      footer.className = 'zx-tos-actions';

      const acceptBtn = document.createElement('button');
      acceptBtn.type = 'button';
      acceptBtn.id = 'zx-tos-accept-btn';
      acceptBtn.className = 'btn btn-primary';
      acceptBtn.textContent = 'Saya Mengerti & Setuju';

      const detailLink = document.createElement('a');
      detailLink.href = 'bantuan.html#syarat';
      detailLink.className = 'btn btn-secondary';
      detailLink.textContent = 'Baca S&K Lengkap';

      const closeNotice = () => {
        releaseOnboardingLock();
        backdrop.remove();
      };

      acceptBtn.addEventListener('click', () => {
        try {
          window.localStorage.setItem(TOS_ACK_KEY, JSON.stringify({
            version: '2026-12-26',
            acceptedAt: Date.now()
          }));
        } catch {
          // ignore storage error
        }
        closeNotice();
        if (!hasChosenDefaultTheme()) {
          openDefaultThemeChoiceModal();
        }
      });

      detailLink.addEventListener('click', (event) => {
        if (pathLower.endsWith('/bantuan') || pathLower.endsWith('/bantuan.html')) {
          event.preventDefault();
          closeNotice();
          document.getElementById('syarat')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          releaseOnboardingLock();
        }
      });

      footer.append(acceptBtn, detailLink);
      panel.append(header, list, footer);
      backdrop.appendChild(panel);
      document.body.appendChild(backdrop);
      lockOnboardingBackground(backdrop, panel);
      acceptBtn.focus();
    };

    const introEl = document.getElementById('zx-logo-intro');
    if (introEl && !introEl.classList.contains('is-leaving')) {
      let attempts = 0;
      const timer = window.setInterval(() => {
        attempts += 1;
        const hiddenOrDone =
          !document.body.contains(introEl) ||
          introEl.classList.contains('is-leaving') ||
          window.getComputedStyle(introEl).visibility === 'hidden' ||
          attempts >= 14;
        if (hiddenOrDone) {
          window.clearInterval(timer);
          mountModal();
        }
      }, 280);
      return;
    }

    mountModal();
  }

  function initWorkspaceLogoIntro() {
    const intro = document.getElementById('zx-logo-intro');
    if (!intro || intro.dataset.zxIntroMode !== 'auth') return;

    const prefersReduced = typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      intro.remove();
      return;
    }

    const startedAt = Date.now();
    const minHoldMs = Number(intro.dataset.zxIntroMs) || 2500;
    let dismissed = false;
    let holdTimer = null;
    let safetyTimer = null;

    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      if (holdTimer) window.clearTimeout(holdTimer);
      if (safetyTimer) window.clearTimeout(safetyTimer);
      intro.classList.add('is-leaving');
      window.setTimeout(() => intro.remove(), 580);
    };

    intro.addEventListener('click', dismiss);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') dismiss();
    }, { once: true });

    safetyTimer = window.setTimeout(dismiss, Math.max(3600, minHoldMs + 1100));

    const scheduleAfterMinHold = () => {
      if (dismissed || holdTimer) return;
      const waitMs = Math.max(0, minHoldMs - (Date.now() - startedAt));
      holdTimer = window.setTimeout(dismiss, waitMs);
    };

    subscribe((_user, resolved) => {
      if (resolved) scheduleAfterMinHold();
    });
  }

  window.addEventListener('resize', realignOpenHeaderPopovers);
  window.addEventListener('scroll', realignOpenHeaderPopovers, { passive: true });

  initWorkspaceLogoIntro();
  initSharedNavigation();
  initThemedSelects();
  initFirstVisitTermsAnnouncement();
  startSiteStatusMonitor();
  startBroadcastPolling();
  subscribe((user, _resolved, role) => renderHeaderAuthUI(user, role));
  ensureFirebaseAuth();

  window.ZeroixAuth = {
    get dbUrl() {
      return dbUrl;
    },
    adminEmail: ADMIN_EMAIL,
    get config() {
      return cfg;
    },
    getWorkerUrl,
    getDirectWorkerUrl,
    getRoleLimits: (roleOverride) => (
      !roleOverride && state.roleLimits
        ? { ...state.roleLimits }
        : getRoleLimits(roleOverride || state.role, state.gatewaySettings)
    ),
    getGatewayCapabilities: () => ({ ...state.gatewayCaps }),
    getGatewaySettings: () => ({ ...state.gatewaySettings }),
    defaultGatewaySettings: DEFAULT_GATEWAY_SETTINGS,
    normalizeGatewaySettings,
    calculateFeeAmount,
    calculateInvoiceFee,
    calculateWithdrawFee,
    formatFeeRuleLabel,
    loadGatewaySettings,
    setGatewaySettingsLocal,
    getConfigError: () => state.configError,
    getAuthErrorCode: () => state.authErrorCode,
    clearAuthErrorCode: () => { state.authErrorCode = ''; },
    normalizeEmail,
    emailToKey,
    isAdminUser,
    isPremiumRole,
    getRoleLabel,
    formatRemainingCountdown,
    hasValidAuthConfig,
    ensureFirebaseAuth,
    refreshUserRole,
    refreshBroadcasts: () => loadBroadcastsForUser(state.user),
    getSiteStatus: () => ({
      status: state.siteStatus,
      maintenance: { ...state.maintenance },
      lastCheckedAt: state.lastHealthCheckAt
    }),
    refreshSiteStatus: () => checkSiteStatus(),
    signInWithGoogle,
    signOutGoogle,
    subscribe,
    getUser: () => state.user,
    getRole: () => state.role,
    getPremiumExpiresAt: () => state.premiumExpiresAt,
    isPremiumExpired: () => state.premiumExpired,
    isResolved: () => state.resolved,
    buildDashboardUrl,
    buildTopUpUrl: buildDashboardUrl,
    getSafeNextUrl,
    formatAuthError,
    getTheme: getSavedTheme,
    setTheme: (theme) => applyTheme(theme, true),
    openThemePicker: openDefaultThemeChoiceModal
  };
})();
