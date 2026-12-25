(() => {
  'use strict';

  const authApi = window.ZeroixAuth;
  if (!authApi) return;

  const params = new URLSearchParams(window.location.search);
  const nextUrl = authApi.getSafeNextUrl(params.get('next'));
  const authRequiredReason = params.get('reason') === 'auth-required';

  const redirectAlert = document.getElementById('login-redirect-alert');
  const loadingView = document.getElementById('login-loading-view');
  const signedOutView = document.getElementById('login-signed-out-view');
  const signedInView = document.getElementById('login-signed-in-view');
  const configWarning = document.getElementById('auth-config-warning');

  const googleSignInBtn = document.getElementById('google-signin-btn');
  const googleSignInLabel = document.getElementById('google-signin-label');
  const googleSignOutBtn = document.getElementById('google-signout-btn');
  const continueTopupBtn = document.getElementById('continue-topup-btn');
  const authFeedback = document.getElementById('auth-feedback');

  const profileImg = document.getElementById('auth-profile-img');
  const profileInitials = document.getElementById('auth-profile-initials');
  const profileName = document.getElementById('auth-profile-name');
  const profileEmail = document.getElementById('auth-profile-email');
  const roleBadge = document.getElementById('auth-role-badge');
  const premiumTimerBadge = document.getElementById('auth-premium-timer');
  const openAdminBtn = document.getElementById('open-admin-btn');

  let isBusy = false;
  let signedInViaAction = false;
  let redirectScheduled = false;

  if (redirectAlert && authRequiredReason) {
    redirectAlert.hidden = false;
  }
  if (continueTopupBtn) {
    continueTopupBtn.href = nextUrl;
  }

  function showFeedback(message, type) {
    if (!authFeedback) return;
    authFeedback.textContent = message;
    authFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    authFeedback.hidden = false;
  }

  function clearFeedback() {
    if (!authFeedback) return;
    authFeedback.hidden = true;
    authFeedback.textContent = '';
  }

  function renderView(user, resolved, role) {
    if (!resolved) {
      if (loadingView) loadingView.hidden = false;
      if (signedOutView) signedOutView.hidden = true;
      if (signedInView) signedInView.hidden = true;
      return;
    }

    if (loadingView) loadingView.hidden = true;

    if (!user) {
      if (signedOutView) signedOutView.hidden = false;
      if (signedInView) signedInView.hidden = true;
      if (configWarning) configWarning.hidden = authApi.hasValidAuthConfig();
      if (openAdminBtn) openAdminBtn.hidden = true;
      const errCode = authApi.getAuthErrorCode ? authApi.getAuthErrorCode() : '';
      if (errCode) {
        showFeedback(authApi.formatAuthError({ code: errCode }), 'error');
        authApi.clearAuthErrorCode?.();
      }
      return;
    }

    if (signedOutView) signedOutView.hidden = true;
    if (signedInView) signedInView.hidden = false;
    if (redirectAlert) redirectAlert.hidden = true;

    const activeRole = role || authApi.getRole();
    const isAdmin = activeRole === 'admin' && authApi.isAdminUser(user);
    const isPremium = authApi.isPremiumRole(activeRole);
    const finalTargetUrl = (nextUrl.startsWith('admin.html') && !isAdmin) ? 'dashboard.html' : nextUrl;
    if (continueTopupBtn) {
      continueTopupBtn.href = finalTargetUrl;
    }

    if (roleBadge) {
      roleBadge.textContent = authApi.getRoleLabel(activeRole);
      roleBadge.className = `role-badge${isAdmin ? ' is-admin' : isPremium ? ' is-premium' : ''}`;
    }
    if (premiumTimerBadge) {
      const exp = authApi.getPremiumExpiresAt ? authApi.getPremiumExpiresAt() : null;
      const isExpired = authApi.isPremiumExpired ? authApi.isPremiumExpired() : false;
      if (activeRole === 'premium') {
        const c = authApi.formatRemainingCountdown(exp);
        premiumTimerBadge.hidden = false;
        premiumTimerBadge.className = `timer-pill${c.expired ? ' is-expired' : ''}`;
        premiumTimerBadge.textContent = c.text;
      } else if (isExpired && exp) {
        premiumTimerBadge.hidden = false;
        premiumTimerBadge.className = 'timer-pill is-expired';
        premiumTimerBadge.textContent = 'Masa aktif Premium habis';
      } else {
        premiumTimerBadge.hidden = true;
      }
    }
    if (openAdminBtn) {
      openAdminBtn.hidden = !isAdmin;
    }

    const displayName = user.displayName || user.email || 'Akun Google';
    const email = user.email || '-';
    const initialChar = (displayName.trim()[0] || 'G').toUpperCase();

    if (profileName) profileName.textContent = displayName;
    if (profileEmail) profileEmail.textContent = email;

    if (user.photoURL && profileImg && profileInitials) {
      profileImg.src = user.photoURL;
      profileImg.hidden = false;
      profileInitials.hidden = true;
      profileImg.onerror = () => {
        profileImg.hidden = true;
        profileInitials.hidden = false;
        profileInitials.textContent = initialChar;
      };
    } else if (profileImg && profileInitials) {
      profileImg.hidden = true;
      profileInitials.hidden = false;
      profileInitials.textContent = initialChar;
    }

    if (signedInViaAction && !redirectScheduled) {
      redirectScheduled = true;
      showFeedback('Login berhasil. Mengarahkan ke halaman tujuan...', 'success');
      window.setTimeout(() => {
        window.location.replace(finalTargetUrl);
      }, 450);
    }
  }

  if (googleSignInBtn) {
    googleSignInBtn.addEventListener('click', async () => {
      if (isBusy) return;
      clearFeedback();
      isBusy = true;
      googleSignInBtn.disabled = true;
      if (googleSignInLabel) googleSignInLabel.textContent = 'Menghubungkan ke Google...';

      try {
        signedInViaAction = true;
        const user = await authApi.signInWithGoogle();
        if (user) {
          renderView(user, true, authApi.getRole());
        } else {
          showFeedback('Membuka halaman verifikasi akun Google...', 'success');
        }
      } catch (err) {
        signedInViaAction = false;
        redirectScheduled = false;
        showFeedback(authApi.formatAuthError(err), 'error');
      } finally {
        isBusy = false;
        googleSignInBtn.disabled = false;
        if (googleSignInLabel) googleSignInLabel.textContent = 'Lanjutkan dengan Google';
      }
    });
  }

  if (googleSignOutBtn) {
    googleSignOutBtn.addEventListener('click', async () => {
      clearFeedback();
      googleSignOutBtn.disabled = true;
      signedInViaAction = false;
      try {
        await authApi.signOutGoogle();
        showFeedback('Anda telah keluar dari akun Google.', 'success');
      } catch {
        showFeedback('Gagal keluar dari akun Google.', 'error');
      } finally {
        googleSignOutBtn.disabled = false;
      }
    });
  }

  authApi.subscribe(renderView);
})();
