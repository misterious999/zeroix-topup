(() => {
  'use strict';

  let cfg = { ...(window.ZEROIX_FIREBASE_CONFIG || {}) };
  let dbUrl = String(cfg.databaseURL || '').trim().replace(/\/+$/, '');
  const ADMIN_EMAIL = 'sayasukaduid@gmail.com';

  const DEFAULT_GATEWAY_SETTINGS = Object.freeze({
    regularFeeType: 'fixed',
    regularFeeValue: 1000,
    premiumFeeType: 'fixed',
    premiumFeeValue: 0,
    regularMaxPending: 5,
    invoiceExpiryMinutes: 15,
    minNominal: 1000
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
    gatewayCaps: {
      jagobayarMode: 'test',
      sandboxAvailable: false,
      liveAvailable: false,
      webhookConfigured: false,
      listenerConfigured: false
    },
    configError: '',
    configLoaded: false,
    resolved: false,
    initPromise: null,
    listeners: new Set()
  };

  function clampNum(val, min, max, fallback) {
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
      regularMaxPending: Math.round(clampNum(raw?.regularMaxPending, 0, 1000, DEFAULT_GATEWAY_SETTINGS.regularMaxPending)),
      invoiceExpiryMinutes: Math.round(clampNum(raw?.invoiceExpiryMinutes, 1, 1440, DEFAULT_GATEWAY_SETTINGS.invoiceExpiryMinutes)),
      minNominal: Math.round(clampNum(raw?.minNominal, 100, 1000000, DEFAULT_GATEWAY_SETTINGS.minNominal)),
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

  function formatFeeRuleLabel(feeType, feeValue) {
    const val = Number(feeValue || 0);
    if (feeType === 'percent') return `${val}%`;
    return `Rp${Math.round(val).toLocaleString('id-ID')}`;
  }

  function getWorkerUrl() {
    const fromGlobal = String(window.ZEROIX_WORKER_URL || '').trim();
    if (fromGlobal) return fromGlobal.replace(/\/+$/, '');
    try {
      const fromStorage = String(window.localStorage.getItem('zeroix_worker_url') || '').trim();
      return fromStorage.replace(/\/+$/, '');
    } catch {
      return '';
    }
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
    state.listeners.forEach((cb) => {
      try {
        cb(state.user, state.resolved, state.role);
      } catch {
        // Keep other listeners running
      }
    });
  }

  async function resolveUserRole(user) {
    state.premiumExpiresAt = null;
    state.premiumExpired = false;
    if (!user) return 'guest';
    if (isAdminUser(user)) return 'admin';

    try {
      const idToken = typeof user.getIdToken === 'function' ? await user.getIdToken() : '';
      const tokenQuery = idToken ? `?auth=${encodeURIComponent(idToken)}` : '';
      const key = emailToKey(user.email);
      const res = await fetch(`${dbUrl}/premium_users/${encodeURIComponent(key)}.json${tokenQuery}`, {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });
      if (res.ok) {
        const record = await res.json();
        if (record && normalizeEmail(record.email) === normalizeEmail(user.email)) {
          const exp = record.expiresAt ? Number(record.expiresAt) : null;
          if (exp && Date.now() > exp) {
            state.premiumExpiresAt = exp;
            state.premiumExpired = true;
            return 'member';
          }
          state.premiumExpiresAt = exp;
          state.premiumExpired = false;
          return 'premium';
        }
      }
    } catch {
      // Fallback safely to regular member
    }
    return 'member';
  }

  async function saveGmailUserSilently(user, role) {
    if (!user) return;
    try {
      const idToken = typeof user.getIdToken === 'function' ? await user.getIdToken() : '';
      const tokenQuery = idToken ? `?auth=${encodeURIComponent(idToken)}` : '';
      const endpoint = `${dbUrl}/users/${encodeURIComponent(user.uid)}.json${tokenQuery}`;

      await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: user.uid,
          name: user.displayName || 'Pengguna Google',
          email: user.email || '',
          photoUrl: user.photoURL || '',
          role: role || 'member',
          provider: 'google.com',
          lastLoginAt: Date.now()
        })
      });
    } catch {
      // Silent background sync
    }
  }

  async function loadGatewaySettings(userOverride = state.user) {
    if (!dbUrl) return { ok: false, settings: state.gatewaySettings };
    try {
      const idToken = userOverride && typeof userOverride.getIdToken === 'function'
        ? await userOverride.getIdToken()
        : '';
      const tokenQuery = idToken ? `?auth=${encodeURIComponent(idToken)}` : '';
      const res = await fetch(`${dbUrl}/gateway_settings.json${tokenQuery}`, {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) {
        return { ok: false, status: res.status, settings: state.gatewaySettings };
      }
      const data = await res.json();
      if (data && typeof data === 'object') {
        state.gatewaySettings = normalizeGatewaySettings(data);
        state.gatewaySettingsLoaded = true;
        if (state.resolved) notifyListeners();
      }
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
    const [nextRole] = await Promise.all([
      resolveUserRole(state.user),
      loadGatewaySettings(state.user)
    ]);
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

    const workerUrl = getWorkerUrl();
    if (!workerUrl) {
      state.configError = 'missing-worker';
      return false;
    }

    const controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
    const timeoutId = controller ? window.setTimeout(() => controller.abort(), 5000) : null;

    try {
      const res = await fetch(`${workerUrl}/config`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        ...(controller ? { signal: controller.signal } : {})
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok || !data?.firebase) {
        state.configError = 'worker-config-error';
        return false;
      }
      cfg = { ...data.firebase };
      window.ZEROIX_FIREBASE_CONFIG = cfg;
      dbUrl = String(cfg.databaseURL || '').trim().replace(/\/+$/, '');
      if (data.gateway && typeof data.gateway === 'object') {
        state.gatewayCaps = { ...state.gatewayCaps, ...data.gateway };
      }
      state.configError = '';
      state.configLoaded = true;
      return hasValidAuthConfig();
    } catch {
      state.configError = 'worker-unreachable';
      return false;
    } finally {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
    }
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
        } catch {
          // Ignore empty or cancelled redirect result
        }

        await new Promise((resolve) => {
          let settled = false;
          authMod.onAuthStateChanged(auth, async (user) => {
            state.user = user || null;
            if (user) {
              const [resolvedRole] = await Promise.all([
                resolveUserRole(user),
                loadGatewaySettings(user)
              ]);
              state.role = resolvedRole;
              saveGmailUserSilently(user, state.role);
            } else {
              state.role = 'guest';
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
      const cred = await state.sdk.signInWithPopup(state.auth, provider);
      return cred.user;
    } catch (err) {
      if (err?.code === 'auth/popup-blocked') {
        await state.sdk.signInWithRedirect(state.auth, provider);
        return null;
      }
      throw err;
    }
  }

  async function signOutGoogle() {
    await ensureFirebaseAuth();
    if (state.auth && state.sdk) {
      await state.sdk.signOut(state.auth);
    }
    state.user = null;
    state.role = 'guest';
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
        if (window.location.pathname.endsWith('admin.html')) {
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
        const authItem = document.getElementById('mobile-auth-link');
        if (authItem) mobileNavLinks.insertBefore(mobileAdminLink, authItem);
        else mobileNavLinks.appendChild(mobileAdminLink);
      } else if (!isOwner && mobileAdminLink) {
        mobileAdminLink.remove();
      }
    }
  }

  function renderHeaderAuthUI(user, role) {
    const authLink = document.getElementById('header-auth-link');
    const authLabel = document.getElementById('header-auth-label');
    const authAvatarWrap = document.getElementById('header-auth-avatar');
    const authAvatarImg = document.getElementById('header-avatar-img');
    const authIconWrap = document.getElementById('header-auth-icon');
    const mobileAuthLink = document.getElementById('mobile-auth-link');

    syncAdminNavLinks(user, role);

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

  function initSharedNavigation() {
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
    if (/^(index|dashboard|login|admin)\.html(\?[a-zA-Z0-9_=&%.-]*)?$/.test(trimmed)) {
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

  initSharedNavigation();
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
    getGatewayCapabilities: () => ({ ...state.gatewayCaps }),
    getGatewaySettings: () => ({ ...state.gatewaySettings }),
    defaultGatewaySettings: DEFAULT_GATEWAY_SETTINGS,
    normalizeGatewaySettings,
    calculateFeeAmount,
    calculateInvoiceFee,
    formatFeeRuleLabel,
    loadGatewaySettings,
    setGatewaySettingsLocal,
    getConfigError: () => state.configError,
    normalizeEmail,
    emailToKey,
    isAdminUser,
    isPremiumRole,
    getRoleLabel,
    formatRemainingCountdown,
    hasValidAuthConfig,
    ensureFirebaseAuth,
    refreshUserRole,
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
    formatAuthError
  };
})();
