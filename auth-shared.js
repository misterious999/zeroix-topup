(() => {
  'use strict';

  const cfg = window.ZEROIX_FIREBASE_CONFIG || {};
  const DB_URL = (cfg.databaseURL || 'https://website--topup-default-rtdb.asia-southeast1.firebasedatabase.app').replace(/\/+$/, '');

  const state = {
    sdk: null,
    app: null,
    auth: null,
    user: null,
    resolved: false,
    initPromise: null,
    listeners: new Set()
  };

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
        cb(state.user, state.resolved);
      } catch {
        // Keep other listeners running
      }
    });
  }

  async function saveGmailUserSilently(user) {
    if (!user) return;
    try {
      const idToken = typeof user.getIdToken === 'function' ? await user.getIdToken() : '';
      const tokenQuery = idToken ? `?auth=${encodeURIComponent(idToken)}` : '';
      const endpoint = `${DB_URL}/users/${encodeURIComponent(user.uid)}.json${tokenQuery}`;

      await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: user.uid,
          name: user.displayName || 'Pengguna Google',
          email: user.email || '',
          photoUrl: user.photoURL || '',
          provider: 'google.com',
          lastLoginAt: Date.now()
        })
      });
    } catch {
      // Silent background sync
    }
  }

  function ensureFirebaseAuth() {
    if (state.initPromise) return state.initPromise;

    if (!hasValidAuthConfig() || window.location.protocol === 'file:') {
      state.resolved = true;
      notifyListeners();
      return Promise.resolve(state);
    }

    state.initPromise = (async () => {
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
          authMod.onAuthStateChanged(auth, (user) => {
            state.user = user || null;
            state.resolved = true;
            if (user) {
              saveGmailUserSilently(user);
            }
            notifyListeners();
            if (!settled) {
              settled = true;
              resolve();
            }
          });
        });
      } catch {
        state.resolved = true;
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
    if (!hasValidAuthConfig()) {
      const err = new Error('missing-config');
      err.code = 'zeroix/missing-config';
      throw err;
    }
    await ensureFirebaseAuth();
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
    notifyListeners();
  }

  function renderHeaderAuthUI(user) {
    const authLink = document.getElementById('header-auth-link');
    const authLabel = document.getElementById('header-auth-label');
    const authAvatarWrap = document.getElementById('header-auth-avatar');
    const authAvatarImg = document.getElementById('header-avatar-img');
    const authIconWrap = document.getElementById('header-auth-icon');
    const mobileAuthLink = document.getElementById('mobile-auth-link');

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
      mobileNav.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setOpen(false));
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setOpen(false);
      });
    }
  }

  function buildTopUpUrl(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.set(k, String(v));
    });
    const qs = query.toString();
    const target = qs ? `topup.html?${qs}` : 'topup.html';
    if (state.user) {
      return target;
    }
    return `login.html?reason=auth-required&next=${encodeURIComponent(target)}`;
  }

  function getSafeNextUrl(rawNext) {
    if (!rawNext || typeof rawNext !== 'string') return 'topup.html';
    const trimmed = rawNext.trim();
    if (/^(index|topup|login)\.html(\?[a-zA-Z0-9_=&%.-]*)?$/.test(trimmed)) {
      return trimmed;
    }
    return 'topup.html';
  }

  function formatAuthError(err) {
    const code = err?.code || '';
    if (code === 'zeroix/file-protocol') {
      return 'Login Google memerlukan server http://localhost atau https:// (tidak bisa melalui file://).';
    }
    if (code === 'zeroix/missing-config') {
      return 'Konfigurasi Firebase Auth belum lengkap di firebase-config.js.';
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
      callback(state.user, true);
    }
    return () => state.listeners.delete(callback);
  }

  initSharedNavigation();
  subscribe((user) => renderHeaderAuthUI(user));
  ensureFirebaseAuth();

  window.ZeroixAuth = {
    dbUrl: DB_URL,
    config: cfg,
    hasValidAuthConfig,
    ensureFirebaseAuth,
    signInWithGoogle,
    signOutGoogle,
    subscribe,
    getUser: () => state.user,
    isResolved: () => state.resolved,
    buildTopUpUrl,
    getSafeNextUrl,
    formatAuthError
  };
})();
