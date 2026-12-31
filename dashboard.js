(() => {
  'use strict';

  const authApi = window.ZeroixAuth;
  if (!authApi) return;

  const authGate = document.getElementById('gw-auth-gate');
  const authGateTitle = document.getElementById('auth-gate-title');
  const authGateDesc = document.getElementById('auth-gate-desc');
  const authGateActions = document.getElementById('auth-gate-actions');
  const authGateLoginLink = document.getElementById('auth-gate-login-link');
  const workspace = document.getElementById('gw-workspace');

  const memberAvatarImg = document.getElementById('member-avatar-img');
  const memberAvatarInitials = document.getElementById('member-avatar-initials');
  const memberName = document.getElementById('member-name');
  const memberEmail = document.getElementById('member-email');
  const memberRoleBadge = document.getElementById('member-role-badge');
  const gwAdminLink = document.getElementById('gw-admin-link');
  const premiumBanner = document.getElementById('premium-banner');
  const premiumBannerTitle = document.getElementById('premium-banner-title');
  const premiumBannerDesc = document.getElementById('premium-banner-desc');
  const premiumCountdownBadge = document.getElementById('premium-countdown-badge');
  const signoutBtn = document.getElementById('gw-signout-btn');

  const gwTabs = document.querySelectorAll('[data-gw-tab]');
  const panelInvoice = document.getElementById('panel-invoice');
  const panelWithdraw = document.getElementById('panel-withdraw');
  const panelWebhook = document.getElementById('panel-webhook');
  const panelApi = document.getElementById('panel-api');

  const dashTotalIncoming = document.getElementById('dash-total-incoming');
  const dashIncomingSub = document.getElementById('dash-incoming-sub');
  const dashAvailableBalance = document.getElementById('dash-available-balance');
  const dashWithdrawnSummary = document.getElementById('dash-withdrawn-summary');
  const dashSandboxSub = document.getElementById('dash-sandbox-sub');
  const dashGoWithdrawBtn = document.getElementById('dash-go-withdraw-btn');

  const wdRefreshBtn = document.getElementById('wd-refresh-btn');
  const wdTotalIncoming = document.getElementById('wd-total-incoming');
  const wdAvailableBalance = document.getElementById('wd-available-balance');
  const wdPendingTotal = document.getElementById('wd-pending-total');
  const wdCompletedTotal = document.getElementById('wd-completed-total');
  const wdSandboxNote = document.getElementById('wd-sandbox-note');
  const withdrawForm = document.getElementById('withdraw-form');
  const wdEwalletSelect = document.getElementById('wd-ewallet-select');
  const wdPhoneInput = document.getElementById('wd-phone-input');
  const wdNameInput = document.getElementById('wd-name-input');
  const wdAmountInput = document.getElementById('wd-amount-input');
  const wdCalcAmount = document.getElementById('wd-calc-amount');
  const wdCalcFee = document.getElementById('wd-calc-fee');
  const wdCalcNet = document.getElementById('wd-calc-net');
  const wdMaxBtn = document.getElementById('wd-max-btn');
  const wdSubmitBtn = document.getElementById('wd-submit-btn');
  const withdrawFeedback = document.getElementById('withdraw-feedback');
  const withdrawalsEmpty = document.getElementById('withdrawals-empty');
  const withdrawalsList = document.getElementById('withdrawals-list');

  const gwProviderSelect = document.getElementById('gw-provider-select');
  const checkGwStatusBtn = document.getElementById('check-gw-status-btn');
  const gwWorkerStatus = document.getElementById('gw-worker-status');

  const invoiceForm = document.getElementById('invoice-form');
  const invRefInput = document.getElementById('inv-ref-input');
  const invAmountInput = document.getElementById('inv-amount-input');
  const invChannelInput = document.getElementById('inv-channel-input');
  const invUniqueCheck = document.getElementById('inv-unique-check');
  const invoiceFeedback = document.getElementById('invoice-feedback');
  const createInvoiceBtn = document.getElementById('create-invoice-btn');
  const resetInvoiceBtn = document.getElementById('reset-invoice-btn');

  const summaryMerchant = document.getElementById('summary-merchant');
  const summaryBase = document.getElementById('summary-base');
  const summaryFee = document.getElementById('summary-fee');
  const summaryUnique = document.getElementById('summary-unique');
  const summaryTotal = document.getElementById('summary-total');

  const latestQrisCard = document.getElementById('latest-qris-card');
  const latestQrisStatus = document.getElementById('latest-qris-status');
  const latestQrisCanvasWrap = document.getElementById('latest-qris-canvas-wrap');
  const latestQrisAmount = document.getElementById('latest-qris-amount');
  const latestQrisRef = document.getElementById('latest-qris-ref');
  const openLatestQrisBtn = document.getElementById('open-latest-qris-btn');

  const gwWebhookInput = document.getElementById('gw-webhook-input');
  const copyGwWebhookBtn = document.getElementById('copy-gw-webhook-btn');
  const webhookPayloadSample = document.getElementById('webhook-payload-sample');

  const botKeyLabelInput = document.getElementById('bot-key-label-input');
  const merchantApiKeyInput = document.getElementById('merchant-api-key-input');
  const copyApiKeyBtn = document.getElementById('copy-api-key-btn');
  const regenApiKeyBtn = document.getElementById('regen-api-key-btn');
  const revokeApiKeyBtn = document.getElementById('revoke-api-key-btn');
  const botKeyStatus = document.getElementById('bot-key-status');
  const botEnvSample = document.getElementById('bot-env-sample');
  const copyBotEnvBtn = document.getElementById('copy-bot-env-btn');
  const storeNameInput = document.getElementById('store-name-input');
  const storeWaInput = document.getElementById('store-wa-input');
  const saveStoreProfileBtn = document.getElementById('save-store-profile-btn');
  const storeProfileStatus = document.getElementById('store-profile-status');
  const storeIdentityNudge = document.getElementById('store-identity-nudge');
  const nudgeSetStoreBtn = document.getElementById('nudge-set-store-btn');

  const callbackSecretInput = document.getElementById('callback-secret-input');
  const copyCbSecretBtn = document.getElementById('copy-cb-secret-btn');
  const regenCbSecretBtn = document.getElementById('regen-cb-secret-btn');
  const callbackSecretStatus = document.getElementById('callback-secret-status');

  const merchantCallbackInput = document.getElementById('merchant-callback-input');
  const saveCallbackBtn = document.getElementById('save-callback-btn');
  const testCallbackBtn = document.getElementById('test-callback-btn');
  const callbackStatus = document.getElementById('callback-status');
  const refreshCallbackLogsBtn = document.getElementById('refresh-callback-logs-btn');
  const callbackLogsList = document.getElementById('callback-logs-list');
  const merchantWebhookSample = document.getElementById('merchant-webhook-sample');

  const copyLatestPaylinkBtn = document.getElementById('copy-latest-paylink-btn');
  const wdSavedWrap = document.getElementById('wd-saved-wrap');
  const wdSavedList = document.getElementById('wd-saved-list');
  const wdSaveDestCheck = document.getElementById('wd-save-dest-check');
  const wdSaveOnlyBtn = document.getElementById('wd-save-only-btn');

  const openPremiumUpgradeBtn = document.getElementById('open-premium-upgrade-btn');
  const premiumUpgradeModal = document.getElementById('premium-upgrade-modal');
  const premPlanCards = document.querySelectorAll('.zx-prem-plan-card[data-prem-days]');
  const premPrice7El = document.getElementById('prem-price-7');
  const premPrice30El = document.getElementById('prem-price-30');
  const premPrice90El = document.getElementById('prem-price-90');
  const premCreateOrderBtn = document.getElementById('prem-create-order-btn');
  const premUpgradeFeedback = document.getElementById('prem-upgrade-feedback');
  const premQrResult = document.getElementById('prem-qr-result');
  const premOrderStatusBadge = document.getElementById('prem-order-status-badge');
  const premQrCanvasWrap = document.getElementById('prem-qr-canvas-wrap');
  const premOrderAmountEl = document.getElementById('prem-order-amount');
  const premOrderRefEl = document.getElementById('prem-order-ref');
  const premCheckStatusBtn = document.getElementById('prem-check-status-btn');
  const premCopyQrisBtn = document.getElementById('prem-copy-qris-btn');

  const invoiceSearch = document.getElementById('invoice-search');
  const exportInvoicesCsvBtn = document.getElementById('export-invoices-csv-btn');
  const clearInvoicesBtn = document.getElementById('clear-invoices-btn');
  const invoiceFilterBtns = document.querySelectorAll('.inv-filter[data-inv-filter]');
  const invoicesEmpty = document.getElementById('invoices-empty');
  const invoicesList = document.getElementById('invoices-list');

  const invoiceModal = document.getElementById('invoice-modal');
  const invoiceModalBody = document.getElementById('invoice-modal-body');

  const state = {
    user: null,
    role: 'member',
    activeTab: 'invoice',
    invFilter: 'all',
    latestInvoiceId: null,
    lastTriggerEl: null,
    initialized: false,
    qrLib: null,
    rtdbSyncDisabled: false,
    timerInterval: null,
    pollInterval: null,
    pollTick: 0,
    pollInFlight: false,
    availableBalance: 0,
    withdrawalsLoaded: false,
    withdrawalsFetchPromise: null,
    reconciledPaidInvoicesOnce: false,
    lastWithdrawalSummary: null,
    lastWibDayKey: '',
    pendingWdIdempotencyKey: null,
    lastFocusSyncAt: 0,
    savedEwallets: [],
    pendingCancelInvoiceId: '',
    selectedPremDays: 7,
    activePremOrder: null,
    premPollTimer: null,
    sessionBotApiKey: ''
  };

  const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
  const WIB_MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  function getWibDateInfo(ts = Date.now()) {
    const num = Number(ts);
    const safeMs = Number.isFinite(num) && num > 0 ? num : Date.now();
    const d = new Date(safeMs + WIB_OFFSET_MS);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    return {
      dayKey: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      label: `${day} ${WIB_MONTH_SHORT[month - 1]} ${year}`
    };
  }

  function isPremium() {
    return authApi.isPremiumRole(state.role);
  }

  function formatFriendlyStatus(status) {
    const s = String(status || '').trim().toUpperCase();
    if (s === 'PAID') return 'Lunas';
    if (s === 'PENDING') return 'Menunggu Bayar';
    if (s === 'EXPIRED') return 'Kedaluwarsa';
    if (s === 'CANCELLED') return 'Dibatalkan';
    return s || 'Menunggu Bayar';
  }

  function formatRupiah(val) {
    return 'Rp' + Number(val || 0).toLocaleString('id-ID');
  }

  function showBoxFeedback(el, message, type) {
    if (!el) return;
    el.textContent = message;
    el.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    el.hidden = false;
  }

  function clearBoxFeedback(el) {
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
  }

  async function renderQrCodeInto(containerEl, text) {
    if (!containerEl) return;
    containerEl.replaceChildren();
    if (!text) return;

    try {
      if (!state.qrLib) {
        state.qrLib = await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm');
      }
      const canvas = document.createElement('canvas');
      const isDark = document.documentElement.dataset.theme === 'dark';
      await state.qrLib.toCanvas(canvas, text, {
        width: 196,
        margin: 1,
        color: { dark: '#13141F', light: isDark ? '#C8CDE2' : '#FFFFFF' }
      });
      containerEl.appendChild(canvas);
    } catch {
      const fallback = document.createElement('p');
      fallback.className = 'promo-hint';
      fallback.style.margin = '0';
      fallback.textContent = 'Pratinjau gambar QR memerlukan koneksi internet; string QRIS dinamis siap disalin di bawah.';
      containerEl.appendChild(fallback);
    }
  }

  /* Storage & RTDB Sync Helpers per Account */
  function storageKey(suffix) {
    const uid = state.user?.uid || 'guest';
    return `zeroix_gw_${suffix}_${uid}`;
  }

  function loadMerchantSettings() {
    try {
      const raw = window.localStorage.getItem(storageKey('settings'));
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveMerchantSettings(patch) {
    const current = loadMerchantSettings();
    const next = { ...current, ...patch };
    try {
      window.localStorage.setItem(storageKey('settings'), JSON.stringify(next));
    } catch {
      // ignore storage limit
    }
    return next;
  }

  function updateBotEnvSample(displayKey) {
    if (!botEnvSample) return;
    const workerBase = (authApi.getDirectWorkerUrl ? authApi.getDirectWorkerUrl() : (authApi.getWorkerUrl ? authApi.getWorkerUrl() : '')) || 'https://websitetopup.benak211.workers.dev';
    const keyVal = displayKey && displayKey.startsWith('zix_bot_') ? displayKey : 'zix_bot_tempel_api_key_anda_disini';
    const modeVal = isPremium() ? 'test' : 'live';
    botEnvSample.textContent = [
      `ZEROIX_GATEWAY_URL=${workerBase}`,
      `ZEROIX_API_KEY=${keyVal}`,
      `ZEROIX_MODE=${modeVal}`,
      'BOT_TOKEN=tempel_token_bot_telegram_atau_discord_jika_perlu'
    ].join('\n');
  }

  function updateStoreIdentityNudge(storeName) {
    if (!storeIdentityNudge) return;
    const trimmed = String(storeName || '').trim();
    const usesDefaultName =
      !trimmed ||
      trimmed === 'ZeroixID Merchant' ||
      trimmed === 'ZeroixDark Marketplace';
    storeIdentityNudge.hidden = !usesDefaultName;
  }

  if (nudgeSetStoreBtn) {
    nudgeSetStoreBtn.addEventListener('click', () => {
      switchTab('api');
      if (storeNameInput) {
        storeNameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        storeNameInput.focus();
        storeNameInput.select();
      }
    });
  }

  async function syncBotKeyFromWorker() {
    // Hapus sisa botApiKey plaintext dari localStorage bila ada dari versi lama
    saveMerchantSettings({ botApiKey: '' });
    const sessionPlain = String(state.sessionBotApiKey || '');
    if (merchantApiKeyInput && sessionPlain.startsWith('zix_bot_')) {
      merchantApiKeyInput.value = sessionPlain;
    }
    updateBotEnvSample(sessionPlain);

    try {
      const res = await callWorkerApi('/gateway/bot-key');
      const prof = res.profile || {};
      if (botKeyLabelInput && prof.label) botKeyLabelInput.value = prof.label;
      if (storeNameInput && prof.storeName) storeNameInput.value = prof.storeName;
      updateStoreIdentityNudge(prof.storeName || storeNameInput?.value || '');
      if (storeWaInput && prof.storeWhatsapp) storeWaInput.value = prof.storeWhatsapp;
      if (callbackSecretInput && prof.callbackSecretMasked) {
        callbackSecretInput.value = prof.callbackSecretMasked;
      }
      if (callbackSecretStatus && prof.hasCallbackSecret) {
        callbackSecretStatus.textContent = `Secret HMAC aktif (${prof.callbackSecretMasked}). Klik "Buat / Putar Secret" untuk mengganti dan menyalin nilai utuhnya.`;
      }
      if (merchantCallbackInput && prof.callbackUrl) {
        merchantCallbackInput.value = prof.callbackUrl;
        saveMerchantSettings({ callbackUrl: prof.callbackUrl });
      }
      if (res.hasKey) {
        if (sessionPlain.startsWith('zix_bot_') && (!prof.prefix || sessionPlain.startsWith(prof.prefix))) {
          if (merchantApiKeyInput) merchantApiKeyInput.value = sessionPlain;
          updateBotEnvSample(sessionPlain);
          if (botKeyStatus) {
            botKeyStatus.textContent = `Aktif di Server Zeroix · Label: ${prof.label || 'Bot Node.js Utama'} · Siap dipakai di WhatsApp / Telegram / Discord.`;
          }
        } else {
          if (merchantApiKeyInput) merchantApiKeyInput.value = prof.maskedKey || '';
          updateBotEnvSample('');
          if (botKeyStatus) {
            botKeyStatus.textContent = `Aktif di Server (${prof.maskedKey}). Untuk menyalin key utuh, klik Buat / Reset Key.`;
          }
        }
      } else {
        state.sessionBotApiKey = '';
        if (merchantApiKeyInput) merchantApiKeyInput.value = '';
        updateBotEnvSample('');
        if (botKeyStatus) {
          botKeyStatus.textContent = 'Belum ada API Key Bot aktif. Klik "Buat / Reset Key" untuk membuat kunci zix_bot_ pertama Anda.';
        }
      }
    } catch (err) {
      if (botKeyStatus) {
        botKeyStatus.textContent = err?.message || 'Status API Key Bot akan tersinkron setelah Worker siap.';
      }
    }
  }

  function loadInvoices() {
    try {
      const raw = window.localStorage.getItem(storageKey('invoices'));
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      const now = Date.now();
      return parsed.map((inv) => {
        if (inv.status === 'PENDING' && inv.expiresAt && now > Number(inv.expiresAt)) {
          return { ...inv, status: 'EXPIRED' };
        }
        return inv;
      });
    } catch {
      return [];
    }
  }

  function saveInvoices(list) {
    try {
      window.localStorage.setItem(storageKey('invoices'), JSON.stringify(list.slice(0, 40)));
    } catch {
      // ignore
    }
  }

  async function clearInvoicesInRtdb() {
    if (!state.user || state.rtdbSyncDisabled) return;
    try {
      await callWorkerApi('/gateway/invoices', { method: 'DELETE' });
    } catch {
      // ignore
    }
  }

  async function pullInvoicesFromRtdb() {
    if (!state.user || state.rtdbSyncDisabled) return;
    try {
      const res = await callWorkerApi('/gateway/invoices');
      const remoteList = Array.isArray(res?.invoices) ? res.invoices : [];
      if (remoteList.length === 0) return;

      const localList = loadInvoices();
      const mergedMap = new Map();
      localList.forEach((inv) => {
        if (inv && inv.id) mergedMap.set(inv.id, inv);
      });

      const now = Date.now();
      let changed = false;
      remoteList.forEach((remoteInv) => {
        if (!remoteInv || !remoteInv.id) return;
        const normalizedRemote = (remoteInv.status === 'PENDING' && remoteInv.expiresAt && now > Number(remoteInv.expiresAt))
          ? { ...remoteInv, status: 'EXPIRED' }
          : remoteInv;
        const localInv = mergedMap.get(normalizedRemote.id);
        if (!localInv) {
          mergedMap.set(normalizedRemote.id, normalizedRemote);
          changed = true;
        } else if (
          normalizedRemote.status !== localInv.status &&
          !(localInv.status === 'PAID' && normalizedRemote.status !== 'PAID')
        ) {
          mergedMap.set(normalizedRemote.id, { ...localInv, ...normalizedRemote });
          changed = true;
        }
      });

      if (!changed) return;
      const mergedList = Array.from(mergedMap.values()).sort(
        (a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)
      );
      saveInvoices(mergedList);
      renderInvoices();
      const activePreview = mergedList.find((i) => i.id === state.latestInvoiceId) || mergedList[0] || null;
      if (activePreview) renderLatestQrisPreview(activePreview);
      loadWithdrawalsFromWorker();
    } catch {
      // Fallback tetap memakai data localStorage
    }
  }

  /* Tab Switching */
  function switchTab(tabKey) {
    const valid = ['invoice', 'withdraw', 'webhook', 'api'].includes(tabKey) ? tabKey : 'invoice';
    state.activeTab = valid;
    gwTabs.forEach((btn) => {
      const active = btn.dataset.gwTab === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (panelInvoice) panelInvoice.hidden = valid !== 'invoice';
    if (panelWithdraw) panelWithdraw.hidden = valid !== 'withdraw';
    if (panelWebhook) panelWebhook.hidden = valid !== 'webhook';
    if (panelApi) panelApi.hidden = valid !== 'api';
    if (valid === 'withdraw' && state.user) {
      loadWithdrawalsFromWorker();
    }
  }

  gwTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.gwTab));
    btn.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const dir = event.key === 'ArrowRight' ? 1 : -1;
        const nextBtn = gwTabs[(idx + dir + gwTabs.length) % gwTabs.length];
        nextBtn.focus();
        switchTab(nextBtn.dataset.gwTab);
      }
    });
  });

  document.querySelectorAll('[data-switch-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.switchTab));
  });

  /* Billing Rules from Admin Utama (/gateway_settings) */
  function getBillingSettings() {
    if (authApi.getGatewaySettings) return authApi.getGatewaySettings();
    return {
      regularFeeType: 'fixed',
      regularFeeValue: 1000,
      premiumFeeType: 'fixed',
      premiumFeeValue: 0,
      regularMaxPending: 5,
      invoiceExpiryMinutes: 15,
      minNominal: 1000
    };
  }

  function getFeeForAmount(baseAmount) {
    if (authApi.calculateInvoiceFee) {
      return authApi.calculateInvoiceFee(baseAmount, state.role, getBillingSettings());
    }
    return isPremium() ? 0 : 1000;
  }

  function getWithdrawFee() {
    if (authApi.calculateWithdrawFee) {
      return authApi.calculateWithdrawFee(state.role, getBillingSettings());
    }
    return isPremium() ? 0 : 1500;
  }

  function updateWithdrawPreview() {
    const raw = parseInt(String(wdAmountInput?.value || '0').replace(/[^0-9]/g, ''), 10);
    const amount = Number.isFinite(raw) && raw > 0 ? raw : 0;
    const fee = getWithdrawFee();
    const net = amount > 0 ? Math.max(0, amount - fee) : 0;
    if (wdCalcAmount) wdCalcAmount.textContent = formatRupiah(amount);
    if (wdCalcFee) {
      wdCalcFee.textContent = fee === 0
        ? (isPremium() ? 'Rp0 (Gratis Premium)' : 'Rp0 (Gratis)')
        : `${formatRupiah(fee)} (User Biasa)`;
    }
    if (wdCalcNet) wdCalcNet.textContent = formatRupiah(net);
  }

  function formatFeeTierSummary(feeType, feeValue) {
    if (authApi.formatFeeRuleLabel) return authApi.formatFeeRuleLabel(feeType, feeValue);
    return feeType === 'percent' ? `${feeValue}%` : formatRupiah(feeValue);
  }

  /* Provider Mode (Live untuk semua, Sandbox khusus Premium / Admin) */
  function getSelectedProvider() {
    const raw = gwProviderSelect?.value || 'live';
    if (raw === 'test' && isPremium()) return 'test';
    return 'live';
  }

  function syncModeOptionsByRole() {
    if (!gwProviderSelect) return;
    const canSandbox = isPremium();
    const optTest = gwProviderSelect.querySelector('option[value="test"]');
    if (optTest) {
      optTest.disabled = !canSandbox;
      optTest.textContent = canSandbox
        ? 'Uji Coba / Simulasi Gratis (Premium / Admin)'
        : 'Uji Coba / Simulasi Gratis (Khusus Premium)';
    }
    if (!canSandbox && gwProviderSelect.value === 'test') {
      gwProviderSelect.value = 'live';
    }
  }

  function updateProviderUI() {
    syncModeOptionsByRole();
    const settings = getBillingSettings();
    const minVal = Math.max(100, settings.minNominal);
    if (invAmountInput) invAmountInput.min = String(minVal);

    if (gwWorkerStatus) {
      const isTest = getSelectedProvider() === 'test';
      const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
      gwWorkerStatus.hidden = false;
      if (!workerUrl) {
        gwWorkerStatus.textContent = 'URL Cloudflare Worker belum disetel di firebase-config.js (ZEROIX_WORKER_URL).';
      } else if (!isPremium()) {
        gwWorkerStatus.textContent = 'Akun biasa aktif pada Mode Live ZeroixID Merchant. Upgrade ke Role Premium untuk membuka Mode Sandbox Test.';
      } else {
        gwWorkerStatus.textContent = `Terhubung ke server ZeroixID Merchant (${isTest ? 'Mode Sandbox Test' : 'Mode Live Produksi'}).`;
      }
    }
    updateSummary();
  }

  async function callWorkerApi(endpointPath, options = {}) {
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) {
      throw new Error('URL Cloudflare Worker belum diisi di firebase-config.js.');
    }
    if (!state.user || typeof state.user.getIdToken !== 'function') {
      throw new Error('Sesi login Google belum siap untuk memanggil gateway.');
    }
    const idToken = await state.user.getIdToken(Boolean(options.forceRefreshToken));
    const res = await fetch(`${workerUrl}${endpointPath}`, {
      method: options.method || 'GET',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${idToken}`,
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {})
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    if (res.status === 401 && !options._retriedAuth) {
      return await callWorkerApi(endpointPath, {
        ...options,
        forceRefreshToken: true,
        _retriedAuth: true
      });
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok === false) {
      throw new Error(data?.error || `Gateway HTTP ${res.status}`);
    }
    return data;
  }

  if (gwProviderSelect) {
    gwProviderSelect.addEventListener('change', () => {
      if (gwProviderSelect.value === 'test' && !isPremium()) {
        gwProviderSelect.value = 'live';
        showBoxFeedback(invoiceFeedback, 'Mode Sandbox Test khusus akun Merchant Premium atau Admin Utama.', 'error');
        updateProviderUI();
        return;
      }
      clearBoxFeedback(invoiceFeedback);
      updateProviderUI();
    });
  }

  if (checkGwStatusBtn) {
    checkGwStatusBtn.addEventListener('click', async () => {
      if (!state.user) return;
      const mode = getSelectedProvider();
      checkGwStatusBtn.disabled = true;
      checkGwStatusBtn.textContent = 'Memeriksa...';
      try {
        const res = await callWorkerApi(`/gateway/me?mode=${mode}`);
        const d = res.data || {};
        showBoxFeedback(
          invoiceFeedback,
          `ZeroixID Merchant (${res.mode}): ${d.merchant_name || d.project?.name || 'Terhubung'} · Metode ${d.pay_method || 'QRIS'} · QRIS Ready: ${d.qris_ready ? 'Ya' : 'Belum'}.`,
          'success'
        );
      } catch (err) {
        showBoxFeedback(invoiceFeedback, err.message || 'Gagal memeriksa koneksi gateway.', 'error');
      } finally {
        checkGwStatusBtn.disabled = false;
        checkGwStatusBtn.textContent = 'Cek Status Gateway';
      }
    });
  }

  /* Summary Calculator */
  function updateSummary() {
    const rawAmount = parseInt(invAmountInput?.value || '0', 10);
    const base = Number.isNaN(rawAmount) || rawAmount < 0 ? 0 : rawAmount;
    const useUnique = Boolean(invUniqueCheck?.checked);
    const settings = getBillingSettings();
    const fee = getFeeForAmount(base);
    const feeType = isPremium() ? settings.premiumFeeType : settings.regularFeeType;
    const feeVal = isPremium() ? settings.premiumFeeValue : settings.regularFeeValue;

    if (summaryMerchant) summaryMerchant.textContent = state.user?.email || '-';
    if (summaryBase) summaryBase.textContent = formatRupiah(base);

    const feeLabel = feeType === 'percent'
      ? `${formatRupiah(fee)} (${feeVal}%)`
      : (fee === 0 && isPremium() ? 'Rp0 (Premium)' : formatRupiah(fee));
    if (summaryFee) summaryFee.textContent = feeLabel;
    if (summaryUnique) summaryUnique.textContent = useUnique ? 'Otomatis (maks. Rp99)' : 'Nonaktif (nominal pas)';
    if (summaryTotal) summaryTotal.textContent = base > 0 ? `${formatRupiah(base + fee)} (+ kode unik)` : 'Rp0';
  }

  /* Latest QRIS Preview Card */
  async function renderLatestQrisPreview(inv) {
    if (!latestQrisCard) return;
    if (!inv) {
      latestQrisCard.hidden = true;
      return;
    }
    state.latestInvoiceId = inv.id;
    latestQrisCard.hidden = false;
    if (latestQrisStatus) {
      latestQrisStatus.textContent = formatFriendlyStatus(inv.status);
      latestQrisStatus.className = `status-badge is-${inv.status.toLowerCase()}`;
    }
    if (latestQrisAmount) latestQrisAmount.textContent = formatRupiah(inv.totalAmount);
    if (latestQrisRef) latestQrisRef.textContent = `${inv.id} · ${inv.orderRef}`;
    if (inv.dynamicQris) {
      await renderQrCodeInto(latestQrisCanvasWrap, inv.dynamicQris);
    } else if (latestQrisCanvasWrap) {
      latestQrisCanvasWrap.replaceChildren();
      const note = document.createElement('p');
      note.className = 'promo-hint';
      note.style.margin = '0';
      note.textContent = inv.status === 'PAID'
        ? 'Tagihan sudah lunas. Klik Detail untuk melihat struk ZeroixID Merchant.'
        : 'QR tidak tersedia untuk status invoice ini.';
      latestQrisCanvasWrap.appendChild(note);
    }
  }

  /* Invoice Creation via ZeroixID Merchant Worker */
  if (invoiceForm) {
    invoiceForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!state.user) return;

      const requestedRaw = gwProviderSelect?.value || 'live';
      if (requestedRaw === 'test' && !isPremium()) {
        showBoxFeedback(invoiceFeedback, 'Mode Sandbox Test hanya tersedia untuk akun Merchant Premium atau Admin Utama.', 'error');
        return;
      }

      const mode = getSelectedProvider();
      const orderRef = (invRefInput?.value || '').trim();
      if (orderRef.length < 2) {
        showBoxFeedback(invoiceFeedback, 'Referensi / Nama Order minimal 2 karakter.', 'error');
        invRefInput?.focus();
        return;
      }

      const billing = getBillingSettings();
      const roleLimits = authApi.getRoleLimits ? authApi.getRoleLimits(state.role) : null;
      const baseAmount = parseInt(invAmountInput?.value || '0', 10);
      const minNominal = Math.max(100, roleLimits?.minNominal ?? billing.minNominal);
      const maxNominal = roleLimits?.maxInvoiceAmount ?? 9999901;
      if (Number.isNaN(baseAmount) || baseAmount < minNominal) {
        showBoxFeedback(invoiceFeedback, `Nominal pokok minimal ${formatRupiah(minNominal)}.`, 'error');
        invAmountInput?.focus();
        return;
      }
      if (baseAmount > maxNominal) {
        showBoxFeedback(
          invoiceFeedback,
          `Batas maksimal nominal untuk role Anda adalah ${formatRupiah(maxNominal)}. Upgrade Premium untuk batas lebih tinggi.`,
          'error'
        );
        invAmountInput?.focus();
        return;
      }

      const invoices = loadInvoices();
      const pendingCount = invoices.filter((i) => i.status === 'PENDING').length;
      const maxPending = roleLimits?.maxPendingInvoices ?? (isPremium() ? 50 : billing.regularMaxPending);
      if (maxPending !== null && pendingCount >= maxPending) {
        showBoxFeedback(
          invoiceFeedback,
          `Role Anda dibatasi maksimal ${maxPending} invoice PENDING. Lunasi atau bersihkan invoice lama terlebih dahulu.`,
          'error'
        );
        return;
      }

      const fee = getFeeForAmount(baseAmount);
      if (createInvoiceBtn) {
        createInvoiceBtn.disabled = true;
        createInvoiceBtn.textContent = 'Membuat Tagihan QRIS...';
      }

      try {
        clearBoxFeedback(invoiceFeedback);
        const refSlug = orderRef.replace(/[^a-zA-Z0-9._:#/-]/g, '-').slice(0, 48);
        const uniqueRef = `${refSlug}-${String(Date.now()).slice(-4)}`;
        const res = await callWorkerApi('/gateway/orders', {
          method: 'POST',
          body: {
            mode,
            amount: baseAmount,
            fee,
            expires_in: billing.invoiceExpiryMinutes,
            reference_id: uniqueRef,
            description: orderRef,
            customer_name: state.user.displayName || state.user.email || 'Pembeli',
            unique_code: Boolean(invUniqueCheck?.checked)
          }
        });
        const createdInv = res.invoice;
        invoices.unshift(createdInv);
        saveInvoices(invoices);
        renderInvoices();
        await renderLatestQrisPreview(createdInv);
        openInvoiceModal(createdInv, createInvoiceBtn);
        if (res.dbSynced === false) {
          showBoxFeedback(
            invoiceFeedback,
            `Invoice dibuat, tetapi gagal tersimpan ke database ${res.dbError || ''}.`.trim(),
            'error'
          );
        }
      } catch (err) {
        showBoxFeedback(invoiceFeedback, err.message || 'Gagal membuat tagihan melalui ZeroixID Merchant.', 'error');
      } finally {
        if (createInvoiceBtn) {
          createInvoiceBtn.disabled = false;
          createInvoiceBtn.textContent = 'Buat Tagihan QRIS Dinamis';
        }
      }
    });
  }

  if (resetInvoiceBtn) {
    resetInvoiceBtn.addEventListener('click', () => {
      if (invRefInput) invRefInput.value = '';
      if (invAmountInput) invAmountInput.value = '';
      clearBoxFeedback(invoiceFeedback);
      updateSummary();
    });
  }

  [invAmountInput, invUniqueCheck].forEach((el) => {
    el?.addEventListener('input', updateSummary);
    el?.addEventListener('change', updateSummary);
  });

  if (openLatestQrisBtn) {
    openLatestQrisBtn.addEventListener('click', () => {
      const inv = loadInvoices().find((i) => i.id === state.latestInvoiceId);
      if (inv) openInvoiceModal(inv, openLatestQrisBtn);
    });
  }

  function buildPublicPayUrl(inv) {
    if (!inv) return '';
    const targetId = inv.gatewayOrderId || inv.id || '';
    if (!targetId) return '';
    const baseOrigin = window.location.origin && window.location.origin !== 'null'
      ? window.location.origin
      : 'https://idmerchant.zeroixdarkmarket.web.id';
    return `${baseOrigin}/pay.html?id=${encodeURIComponent(targetId)}`;
  }

  if (copyLatestPaylinkBtn) {
    copyLatestPaylinkBtn.addEventListener('click', () => {
      const inv = loadInvoices().find((i) => i.id === state.latestInvoiceId);
      const url = buildPublicPayUrl(inv);
      if (url) copyTextToClipboard(url, copyLatestPaylinkBtn);
    });
  }

  /* Copy & API Key Helpers */
  async function copyTextToClipboard(text, buttonEl) {
    try {
      await navigator.clipboard.writeText(text);
      if (buttonEl) {
        const orig = buttonEl.textContent;
        buttonEl.textContent = 'Tersalin';
        window.setTimeout(() => {
          buttonEl.textContent = orig;
        }, 1200);
      }
    } catch {
      // ignore if clipboard blocked
    }
  }

  if (copyGwWebhookBtn && gwWebhookInput) {
    copyGwWebhookBtn.addEventListener('click', () => copyTextToClipboard(gwWebhookInput.value, copyGwWebhookBtn));
  }
  if (copyApiKeyBtn && merchantApiKeyInput) {
    copyApiKeyBtn.addEventListener('click', () => {
      if (!merchantApiKeyInput.value || merchantApiKeyInput.value.includes('...')) {
        if (botKeyStatus) botKeyStatus.textContent = 'Klik "Buat / Reset Key" terlebih dahulu untuk menyalin kunci zix_bot_ utuh.';
        return;
      }
      copyTextToClipboard(merchantApiKeyInput.value, copyApiKeyBtn);
    });
  }
  if (copyBotEnvBtn && botEnvSample) {
    copyBotEnvBtn.addEventListener('click', () => copyTextToClipboard(botEnvSample.textContent, copyBotEnvBtn));
  }
  if (saveStoreProfileBtn && storeNameInput && storeWaInput) {
    saveStoreProfileBtn.addEventListener('click', async () => {
      const storeName = storeNameInput.value.trim() || 'ZeroixID Merchant';
      const storeWhatsapp = storeWaInput.value.replace(/[^0-9]/g, '') || '62895416479539';
      saveStoreProfileBtn.disabled = true;
      saveStoreProfileBtn.textContent = 'Menyimpan...';
      try {
        const res = await callWorkerApi('/gateway/bot-key/store', {
          method: 'POST',
          body: { storeName, storeWhatsapp }
        });
        storeNameInput.value = res.storeName || storeName;
        updateStoreIdentityNudge(storeNameInput.value);
        storeWaInput.value = res.storeWhatsapp || storeWhatsapp;
        if (storeProfileStatus) {
          storeProfileStatus.textContent = `Tersimpan! Link bayar menampilkan "${res.storeName}" · CS WA ${res.storeWhatsapp}.`;
        }
      } catch (err) {
        if (storeProfileStatus) {
          storeProfileStatus.textContent = err?.message || 'Gagal menyimpan profil toko.';
        }
      } finally {
        saveStoreProfileBtn.disabled = false;
        saveStoreProfileBtn.textContent = 'Simpan Profil Toko';
      }
    });
  }
  if (copyCbSecretBtn && callbackSecretInput) {
    copyCbSecretBtn.addEventListener('click', () => {
      if (!callbackSecretInput.value || callbackSecretInput.value.includes('...')) {
        if (callbackSecretStatus) {
          callbackSecretStatus.textContent = 'Klik "Buat / Putar Secret" terlebih dahulu untuk menyalin nilai utuh.';
        }
        return;
      }
      copyTextToClipboard(callbackSecretInput.value, copyCbSecretBtn);
    });
  }
  if (regenCbSecretBtn && callbackSecretInput) {
    regenCbSecretBtn.addEventListener('click', async () => {
      regenCbSecretBtn.disabled = true;
      regenCbSecretBtn.textContent = 'Membuat...';
      try {
        const res = await callWorkerApi('/gateway/bot-key/callback/secret', { method: 'POST' });
        if (res.callbackSecret) {
          callbackSecretInput.value = res.callbackSecret;
          if (callbackSecretStatus) {
            callbackSecretStatus.textContent = 'Secret tanda tangan baru aktif! Segera salin ke .env server bot Anda (header X-Zeroix-Signature).';
          }
        }
      } catch (err) {
        if (callbackSecretStatus) {
          callbackSecretStatus.textContent = err?.message || 'Gagal membuat secret callback.';
        }
      } finally {
        regenCbSecretBtn.disabled = false;
        regenCbSecretBtn.textContent = 'Buat / Putar Secret';
      }
    });
  }
  if (regenApiKeyBtn && merchantApiKeyInput) {
    regenApiKeyBtn.addEventListener('click', async () => {
      regenApiKeyBtn.disabled = true;
      regenApiKeyBtn.textContent = 'Membuat...';
      try {
        const label = (botKeyLabelInput?.value || 'Bot Node.js Utama').trim();
        const res = await callWorkerApi('/gateway/bot-key', {
          method: 'POST',
          body: { label }
        });
        const newKey = res.apiKey || '';
        state.sessionBotApiKey = newKey;
        saveMerchantSettings({ botLabel: label });
        merchantApiKeyInput.value = newKey;
        updateBotEnvSample(newKey);
        if (botKeyStatus) {
          botKeyStatus.textContent = 'API Key Bot baru aktif! Key lama otomatis dimatikan. Segera salin kunci ini ke file .env bot Anda (tidak disimpan permanen di browser).';
        }
      } catch (err) {
        if (botKeyStatus) {
          botKeyStatus.textContent = err?.message || 'Gagal membuat API Key Bot.';
        }
      } finally {
        regenApiKeyBtn.disabled = false;
        regenApiKeyBtn.textContent = 'Buat / Reset Key';
      }
    });
  }
  if (revokeApiKeyBtn && merchantApiKeyInput) {
    revokeApiKeyBtn.addEventListener('click', async () => {
      revokeApiKeyBtn.disabled = true;
      try {
        await callWorkerApi('/gateway/bot-key', { method: 'DELETE' });
        state.sessionBotApiKey = '';
        saveMerchantSettings({ botApiKey: '' });
        merchantApiKeyInput.value = '';
        updateBotEnvSample('');
        if (botKeyStatus) {
          botKeyStatus.textContent = 'API Key Bot berhasil dinonaktifkan. Semua bot yang memakai key lama tidak bisa lagi membuat tagihan.';
        }
      } catch (err) {
        if (botKeyStatus) {
          botKeyStatus.textContent = err?.message || 'Gagal menonaktifkan API Key Bot.';
        }
      } finally {
        revokeApiKeyBtn.disabled = false;
      }
    });
  }
  if (saveCallbackBtn && merchantCallbackInput && callbackStatus) {
    saveCallbackBtn.addEventListener('click', async () => {
      const urlVal = merchantCallbackInput.value.trim();
      if (urlVal && !/^https:\/\/.+/.test(urlVal)) {
        callbackStatus.textContent = 'URL callback wajib diawali https:// demi keamanan.';
        return;
      }
      saveCallbackBtn.disabled = true;
      try {
        await callWorkerApi('/gateway/bot-key/callback', {
          method: 'POST',
          body: { callbackUrl: urlVal }
        });
        saveMerchantSettings({ callbackUrl: urlVal });
        callbackStatus.textContent = urlVal
          ? `URL callback tersimpan di server Zeroix: ${urlVal}`
          : 'URL callback dikosongkan.';
      } catch (err) {
        saveMerchantSettings({ callbackUrl: urlVal });
        callbackStatus.textContent = err?.message || 'Tersimpan lokal, gagal menyinkronkan ke server.';
      } finally {
        saveCallbackBtn.disabled = false;
      }
    });
  }

  function renderCallbackLogs(logs) {
    if (!callbackLogsList) return;
    callbackLogsList.replaceChildren();
    if (!Array.isArray(logs) || logs.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'zx-cb-log-empty';
      emptyLi.textContent = 'Belum ada riwayat pengiriman callback.';
      callbackLogsList.appendChild(emptyLi);
      return;
    }
    logs.forEach((log) => {
      const li = document.createElement('li');
      li.className = 'zx-cb-log-item';

      const statusBadge = document.createElement('span');
      statusBadge.className = `status-badge ${log.ok ? 'is-paid' : 'is-expired'}`;
      statusBadge.textContent = log.ok ? `HTTP ${log.status || 200}` : (log.error || `HTTP ${log.status || 0}`);

      const eventSpan = document.createElement('strong');
      eventSpan.style.fontSize = '0.82rem';
      eventSpan.textContent = log.event || 'callback';

      const metaSpan = document.createElement('span');
      metaSpan.className = 'review-item-date';
      const wibStr = log.at
        ? `${new Date(log.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: 'short' })} WIB`
        : '-';
      metaSpan.textContent = `${wibStr} · ${Number(log.latencyMs || 0)} ms`;

      li.append(statusBadge, eventSpan, metaSpan);
      callbackLogsList.appendChild(li);
    });
  }

  async function loadCallbackLogs() {
    if (!state.user || !callbackLogsList) return;
    try {
      const res = await callWorkerApi('/gateway/bot-key/callback/logs');
      renderCallbackLogs(res.logs || []);
    } catch {
      renderCallbackLogs([]);
    }
  }

  if (refreshCallbackLogsBtn) {
    refreshCallbackLogsBtn.addEventListener('click', loadCallbackLogs);
  }

  if (testCallbackBtn && merchantCallbackInput && callbackStatus) {
    testCallbackBtn.addEventListener('click', async () => {
      const urlVal = merchantCallbackInput.value.trim();
      if (!urlVal) {
        callbackStatus.textContent = 'Masukkan URL Callback terlebih dahulu sebelum melakukan tes.';
        merchantCallbackInput.focus();
        return;
      }
      testCallbackBtn.disabled = true;
      testCallbackBtn.textContent = 'Mengirim Tes...';
      try {
        const res = await callWorkerApi('/gateway/bot-key/callback/test', {
          method: 'POST',
          body: { callbackUrl: urlVal }
        });
        const d = res.delivery || {};
        callbackStatus.textContent = d.ok
          ? `Tes callback berhasil (${d.status} OK, ${d.latencyMs} ms) ke ${d.url}`
          : `Tes callback gagal (${d.error || 'tidak ada respons'}, ${d.latencyMs || 0} ms) ke ${d.url || urlVal}`;
        await loadCallbackLogs();
      } catch (err) {
        callbackStatus.textContent = err?.message || 'Gagal menjalankan tes callback.';
      } finally {
        testCallbackBtn.disabled = false;
        testCallbackBtn.textContent = 'Tes Callback';
      }
    });
  }

  /* Invoice Table Rendering */
  function renderInvoices() {
    if (!invoicesList || !invoicesEmpty) return;
    const query = (invoiceSearch?.value || '').trim().toLowerCase();
    const all = loadInvoices();
    const filtered = all.filter((inv) => {
      const matchesStatus = state.invFilter === 'all' || inv.status === state.invFilter;
      const matchesQuery = !query ||
        String(inv.id).toLowerCase().includes(query) ||
        String(inv.orderRef).toLowerCase().includes(query) ||
        String(inv.totalAmount).includes(query);
      return matchesStatus && matchesQuery;
    });

    invoicesList.replaceChildren();
    if (filtered.length === 0) {
      invoicesList.hidden = true;
      invoicesEmpty.hidden = false;
      return;
    }

    invoicesEmpty.hidden = true;
    invoicesList.hidden = false;

    filtered.forEach((inv) => {
      const li = document.createElement('li');
      li.className = 'history-item';

      const left = document.createElement('div');
      const meta = document.createElement('div');
      meta.className = 'history-item-meta';

      const idBadge = document.createElement('span');
      idBadge.className = 'history-ref';
      idBadge.textContent = inv.id;

      const statusBadge = document.createElement('span');
      statusBadge.className = `status-badge is-${inv.status.toLowerCase()}`;
      statusBadge.textContent = formatFriendlyStatus(inv.status);

      const modeBadge = document.createElement('span');
      modeBadge.className = 'role-badge role-badge-inline';
      modeBadge.textContent = inv.mode === 'test' ? 'UJI COBA' : 'ASLI';

      meta.append(idBadge, statusBadge, modeBadge);

      if (inv.status === 'PENDING' && inv.expiresAt) {
        const expEl = document.createElement('span');
        expEl.className = 'review-item-date';
        expEl.dataset.invExpires = String(inv.expiresAt);
        const leftSec = Math.max(0, Math.floor((Number(inv.expiresAt) - Date.now()) / 1000));
        const mm = String(Math.floor(leftSec / 60)).padStart(2, '0');
        const ss = String(leftSec % 60).padStart(2, '0');
        expEl.textContent = `Sisa ${mm}:${ss}`;
        meta.appendChild(expEl);
      }

      const title = document.createElement('p');
      title.className = 'history-title';
      title.textContent = `${inv.orderRef} (${inv.channel})`;

      const sub = document.createElement('p');
      sub.className = 'history-sub';
      sub.textContent = `Pokok ${formatRupiah(inv.baseAmount)} + Biaya ${formatRupiah(inv.fee)} + Kode Unik ${inv.uniqueCode}`;

      left.append(meta, title, sub);

      const right = document.createElement('div');
      right.className = 'history-item-right';

      const price = document.createElement('span');
      price.className = 'history-price';
      price.textContent = formatRupiah(inv.totalAmount);

      const actions = document.createElement('div');
      actions.className = 'history-item-actions';

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'btn-mini';
      viewBtn.textContent = inv.status === 'PAID' ? 'Lihat Struk' : 'Lihat QRIS';
      viewBtn.addEventListener('click', () => openInvoiceModal(inv, viewBtn));
      actions.appendChild(viewBtn);

      const payUrl = buildPublicPayUrl(inv);
      if (payUrl && inv.status === 'PENDING') {
        const payLinkBtn = document.createElement('button');
        payLinkBtn.type = 'button';
        payLinkBtn.className = 'btn-mini';
        payLinkBtn.textContent = 'Link Bayar';
        payLinkBtn.addEventListener('click', () => copyTextToClipboard(payUrl, payLinkBtn));
        actions.appendChild(payLinkBtn);
      }

      const remoteOrderId = inv.gatewayOrderId || inv.jagoOrderId;
      if (inv.status === 'PENDING' && remoteOrderId) {
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-mini';
        checkBtn.textContent = 'Cek Status';
        checkBtn.addEventListener('click', async () => {
          checkBtn.disabled = true;
          checkBtn.textContent = 'Cek...';
          try {
            const res = await callWorkerApi(`/gateway/orders/${encodeURIComponent(remoteOrderId)}?mode=${inv.mode || 'live'}`);
            if (res.invoice) {
              const list = loadInvoices();
              const idx = list.findIndex((x) => x.id === inv.id);
              const prevStatus = idx !== -1 ? list[idx].status : inv.status;
              if (idx !== -1) {
                list[idx] = { ...list[idx], ...res.invoice };
                saveInvoices(list);
                renderInvoices();
                if (state.latestInvoiceId === inv.id) renderLatestQrisPreview(list[idx]);
              }
              if (res.dbSynced === false) {
                showBoxFeedback(
                  invoiceFeedback,
                  `Status invoice ${res.invoice.status}, tetapi gagal disimpan ke database ${res.dbError || ''}. Saldo belum bisa dihitung sebelum sinkron ke database.`.trim(),
                  'error'
                );
              }
              if (res.invoice.status === 'PAID' || res.invoice.status !== prevStatus) {
                loadWithdrawalsFromWorker();
              }
            }
          } catch (err) {
            showBoxFeedback(invoiceFeedback, err.message || 'Gagal cek status tagihan.', 'error');
          } finally {
            checkBtn.disabled = false;
            checkBtn.textContent = 'Cek Status';
          }
        });
        actions.appendChild(checkBtn);

        if (inv.mode === 'test' && isPremium()) {
          const simBtn = document.createElement('button');
          simBtn.type = 'button';
          simBtn.className = 'btn-mini';
          simBtn.textContent = 'Simulasi Lunas';
          simBtn.addEventListener('click', async () => {
            simBtn.disabled = true;
            try {
              const res = await callWorkerApi(`/gateway/orders/${encodeURIComponent(remoteOrderId)}/simulate`, { method: 'POST' });
              if (res.invoice) {
                const list = loadInvoices();
                const idx = list.findIndex((x) => x.id === inv.id);
                const prevStatus = idx !== -1 ? list[idx].status : inv.status;
                if (idx !== -1) {
                  list[idx] = { ...list[idx], ...res.invoice };
                  saveInvoices(list);
                  renderInvoices();
                  if (state.latestInvoiceId === inv.id) renderLatestQrisPreview(list[idx]);
                }
                if (res.invoice.status === 'PAID' || res.invoice.status !== prevStatus) {
                  loadWithdrawalsFromWorker();
                }
              }
            } catch (err) {
              showBoxFeedback(invoiceFeedback, err.message || 'Simulasi Sandbox gagal.', 'error');
            } finally {
              simBtn.disabled = false;
            }
          });
          actions.appendChild(simBtn);
        }

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-danger-mini';
        const isConfirming = state.pendingCancelInvoiceId === inv.id;
        cancelBtn.textContent = isConfirming ? 'Yakin Batal?' : 'Batalkan';
        cancelBtn.addEventListener('click', async () => {
          if (state.pendingCancelInvoiceId !== inv.id) {
            state.pendingCancelInvoiceId = inv.id;
            renderInvoices();
            return;
          }
          cancelBtn.disabled = true;
          cancelBtn.textContent = 'Membatalkan...';
          try {
            const res = await callWorkerApi(`/gateway/orders/${encodeURIComponent(remoteOrderId)}/cancel`, {
              method: 'POST',
              body: { mode: inv.mode || 'live' }
            });
            state.pendingCancelInvoiceId = '';
            if (res.invoice) {
              const list = loadInvoices();
              const idx = list.findIndex((x) => x.id === inv.id);
              if (idx !== -1) {
                list[idx] = { ...list[idx], ...res.invoice };
                saveInvoices(list);
                renderInvoices();
                if (state.latestInvoiceId === inv.id) renderLatestQrisPreview(list[idx]);
              }
            }
            showBoxFeedback(invoiceFeedback, `Tagihan ${inv.id} berhasil dibatalkan.`, 'success');
          } catch (err) {
            state.pendingCancelInvoiceId = '';
            renderInvoices();
            showBoxFeedback(invoiceFeedback, err?.message || 'Gagal membatalkan tagihan.', 'error');
          }
        });
        actions.appendChild(cancelBtn);
      }

      right.append(price, actions);
      li.append(left, right);
      invoicesList.appendChild(li);
    });
  }

  invoiceFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.invFilter = btn.dataset.invFilter || 'all';
      invoiceFilterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderInvoices();
    });
  });

  if (invoiceSearch) invoiceSearch.addEventListener('input', renderInvoices);

  function escapeCsvCell(val) {
    const str = String(val ?? '').replace(/\r?\n/g, ' ');
    if (/[",]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  if (exportInvoicesCsvBtn) {
    exportInvoicesCsvBtn.addEventListener('click', () => {
      const query = (invoiceSearch?.value || '').trim().toLowerCase();
      const all = loadInvoices();
      const filtered = all.filter((inv) => {
        const matchesStatus = state.invFilter === 'all' || inv.status === state.invFilter;
        const matchesQuery = !query ||
          String(inv.id).toLowerCase().includes(query) ||
          String(inv.orderRef).toLowerCase().includes(query) ||
          String(inv.totalAmount).includes(query);
        return matchesStatus && matchesQuery;
      });
      if (filtered.length === 0) {
        showBoxFeedback(invoiceFeedback, 'Tidak ada invoice yang cocok untuk di-export ke CSV.', 'error');
        return;
      }
      const header = ['ID Invoice', 'Order ID', 'Referensi', 'Mode', 'Status', 'Pokok (Rp)', 'Biaya (Rp)', 'Kode Unik', 'Total (Rp)', 'Dibuat (WIB)', 'Lunas (WIB)'];
      const fmtWib = (ts) => ts ? `${new Date(ts).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB` : '-';
      const rows = filtered.map((inv) => [
        inv.id,
        inv.gatewayOrderId || '',
        inv.orderRef || '',
        inv.mode === 'test' ? 'SANDBOX' : 'LIVE',
        inv.status || 'PENDING',
        Number(inv.baseAmount || 0),
        Number(inv.fee || 0),
        Number(inv.uniqueCode || 0),
        Number(inv.totalAmount || 0),
        fmtWib(inv.createdAt),
        fmtWib(inv.paidAt)
      ].map(escapeCsvCell).join(','));
      const csvContent = '\uFEFF' + [header.map(escapeCsvCell).join(','), ...rows].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `zeroix-invoices-${getWibDateInfo().dayKey}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    });
  }

  if (clearInvoicesBtn) {
    clearInvoicesBtn.addEventListener('click', () => {
      const allInvoices = loadInvoices();
      const kept = allInvoices.filter((inv) => inv && inv.status === 'PAID' && inv.mode !== 'test');
      saveInvoices(kept);
      clearInvoicesInRtdb();
      state.latestInvoiceId = kept[0]?.id || null;
      renderLatestQrisPreview(kept[0] || null);
      renderInvoices();
      if (kept.length > 0) {
        showBoxFeedback(
          invoiceFeedback,
          'Riwayat tagihan belum lunas/Sandbox dibersihkan. Invoice Live PAID tetap disimpan sebagai patokan saldo penarikan.',
          'success'
        );
      }
    });
  }

  /* Accessible Modal for Native Zeroix QRIS & Struk Digital */
  function openModal(modalEl, triggerEl) {
    if (!modalEl) return;
    state.lastTriggerEl = triggerEl || document.activeElement;
    modalEl.hidden = false;
    modalEl.querySelector('button, input, [href]')?.focus();
  }

  function closeModal(modalEl) {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    if (state.lastTriggerEl && typeof state.lastTriggerEl.focus === 'function') {
      state.lastTriggerEl.focus();
      state.lastTriggerEl = null;
    }
  }

  function buildReceiptSummaryText(inv) {
    const paidStr = inv.paidAt
      ? new Date(Number(inv.paidAt)).toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      : '-';
    return [
      'STRUK PEMBAYARAN ZEROIX GATEWAY',
      `No. Invoice   : ${inv.id}`,
      `Order         : ${inv.orderRef}`,
      `ID Transaksi  : ${inv.transactionId || inv.id}`,
      `Kanal / Bank  : ${inv.issuer || inv.channel || 'QRIS'}`,
      `Total Dibayar : ${formatRupiah(inv.totalAmount)}`,
      `Status        : ${inv.status}`,
      `Waktu Lunas   : ${paidStr}`
    ].join('\n');
  }

  async function openInvoiceModal(inv, triggerEl) {
    if (!invoiceModal || !invoiceModalBody) return;
    invoiceModalBody.replaceChildren();

    const qrBox = document.createElement('div');
    qrBox.className = 'qris-preview-box';

    const statusBadge = document.createElement('span');
    statusBadge.className = `status-badge is-${inv.status.toLowerCase()}`;
    statusBadge.textContent = `${inv.status} · ${inv.id}`;

    const qrWrap = document.createElement('div');
    qrWrap.className = 'qris-canvas-wrap';

    const amountTitle = document.createElement('p');
    amountTitle.className = 'history-title';
    amountTitle.textContent = inv.status === 'PAID'
      ? `Total Lunas: ${formatRupiah(inv.totalAmount)}`
      : `Bayar Tepat: ${formatRupiah(inv.totalAmount)}`;

    const subInfo = document.createElement('p');
    subInfo.className = 'history-sub';
    subInfo.textContent = `Order: ${inv.orderRef} · Mode: ${inv.mode === 'test' ? 'Sandbox Test' : 'Live'} · Kode Unik: ${inv.uniqueCode}`;

    qrBox.append(statusBadge, qrWrap, amountTitle, subInfo);
    invoiceModalBody.append(qrBox);

    if (inv.dynamicQris && inv.status === 'PENDING') {
      const payloadLabel = document.createElement('span');
      payloadLabel.className = 'field-label';
      payloadLabel.textContent = 'String QRIS Dinamis ZeroixID Merchant:';

      const payloadCode = document.createElement('pre');
      payloadCode.className = 'code-block';
      payloadCode.textContent = inv.dynamicQris;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-secondary btn-full';
      copyBtn.textContent = 'Salin String QRIS Dinamis';
      copyBtn.addEventListener('click', () => copyTextToClipboard(inv.dynamicQris, copyBtn));

      invoiceModalBody.append(payloadLabel, payloadCode, copyBtn);

      const publicUrl = buildPublicPayUrl(inv);
      if (publicUrl) {
        const payRow = document.createElement('div');
        payRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;';

        const copyPayBtn = document.createElement('button');
        copyPayBtn.type = 'button';
        copyPayBtn.className = 'btn btn-primary';
        copyPayBtn.style.flex = '1 1 180px';
        copyPayBtn.textContent = 'Salin Link Bayar Publik';
        copyPayBtn.addEventListener('click', () => copyTextToClipboard(publicUrl, copyPayBtn));

        const openPayLink = document.createElement('a');
        openPayLink.href = publicUrl;
        openPayLink.target = '_blank';
        openPayLink.rel = 'noopener noreferrer';
        openPayLink.className = 'btn btn-secondary';
        openPayLink.textContent = 'Buka Halaman Bayar';

        payRow.append(copyPayBtn, openPayLink);
        invoiceModalBody.append(payRow);
      }

      openModal(invoiceModal, triggerEl);
      await renderQrCodeInto(qrWrap, inv.dynamicQris);
      return;
    }

    if (inv.status === 'PAID') {
      qrWrap.hidden = true;
      const receiptLabel = document.createElement('span');
      receiptLabel.className = 'field-label';
      receiptLabel.textContent = 'Struk Digital ZeroixID Merchant:';

      const receiptCode = document.createElement('pre');
      receiptCode.className = 'code-block';
      const receiptText = buildReceiptSummaryText(inv);
      receiptCode.textContent = receiptText;

      const receiptActions = document.createElement('div');
      receiptActions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;';

      const copyRcptBtn = document.createElement('button');
      copyRcptBtn.type = 'button';
      copyRcptBtn.className = 'btn btn-secondary';
      copyRcptBtn.style.flex = '1 1 160px';
      copyRcptBtn.textContent = 'Salin Rincian Struk';
      copyRcptBtn.addEventListener('click', () => copyTextToClipboard(receiptText, copyRcptBtn));

      const printRcptBtn = document.createElement('button');
      printRcptBtn.type = 'button';
      printRcptBtn.className = 'btn btn-primary';
      printRcptBtn.textContent = 'Cetak / Simpan Struk';
      printRcptBtn.addEventListener('click', () => window.print());

      receiptActions.append(copyRcptBtn, printRcptBtn);
      invoiceModalBody.append(receiptLabel, receiptCode, receiptActions);
      openModal(invoiceModal, triggerEl);
      return;
    }

    const note = document.createElement('p');
    note.className = 'promo-hint';
    note.style.margin = '0';
    note.textContent = 'String QRIS dinamis tidak lagi tersedia untuk status invoice ini.';
    qrWrap.replaceChildren(note);
    openModal(invoiceModal, triggerEl);
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(document.getElementById(btn.getAttribute('data-close-modal'))));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) closeModal(backdrop);
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeModal(invoiceModal);
      closeModal(premiumUpgradeModal);
    }
  });

  /* Member & Auth Setup */
  function updateCountdownUI() {
    if (premiumCountdownBadge) {
      const exp = authApi.getPremiumExpiresAt ? authApi.getPremiumExpiresAt() : null;
      const isExpired = authApi.isPremiumExpired ? authApi.isPremiumExpired() : false;
      if (state.role === 'admin') {
        premiumCountdownBadge.hidden = false;
        premiumCountdownBadge.className = 'timer-pill';
        premiumCountdownBadge.textContent = 'Permanen (Pemilik Mutlak)';
      } else if (state.role === 'premium') {
        const c = authApi.formatRemainingCountdown(exp);
        premiumCountdownBadge.hidden = false;
        premiumCountdownBadge.className = `timer-pill${c.expired ? ' is-expired' : ''}`;
        premiumCountdownBadge.textContent = c.text;
        if (c.expired) authApi.refreshUserRole();
      } else if (isExpired && exp) {
        premiumCountdownBadge.hidden = false;
        premiumCountdownBadge.className = 'timer-pill is-expired';
        premiumCountdownBadge.textContent = 'Masa aktif Premium habis';
      } else {
        premiumCountdownBadge.hidden = true;
      }
    }

    document.querySelectorAll('[data-inv-expires]').forEach((el) => {
      const expMs = Number(el.dataset.invExpires);
      const diffSec = Math.max(0, Math.floor((expMs - Date.now()) / 1000));
      const mm = String(Math.floor(diffSec / 60)).padStart(2, '0');
      const ss = String(diffSec % 60).padStart(2, '0');
      el.textContent = diffSec > 0 ? `Sisa ${mm}:${ss}` : 'Kedaluwarsa';
    });

    const currentWibKey = getWibDateInfo().dayKey;
    if (state.lastWibDayKey && state.lastWibDayKey !== currentWibKey) {
      state.lastWibDayKey = currentWibKey;
      if (state.lastWithdrawalSummary) {
        const rolledSummary = {
          ...state.lastWithdrawalSummary,
          todayLivePaidNet: 0,
          todayWibDate: currentWibKey
        };
        state.lastWithdrawalSummary = rolledSummary;
        renderWithdrawSummary(rolledSummary);
        saveWithdrawSnapshot(rolledSummary, null);
      }
      if (state.user) loadWithdrawalsFromWorker();
    } else if (!state.lastWibDayKey) {
      state.lastWibDayKey = currentWibKey;
    }
  }

  function hydrateWorkspace(user, role) {
    const displayName = user.displayName || user.email || 'Merchant Zeroix';
    const email = user.email || '-';
    const initialChar = (displayName.trim()[0] || 'G').toUpperCase();
    const isAdmin = role === 'admin' && authApi.isAdminUser(user);
    const premiumActive = authApi.isPremiumRole(role);
    const isExpired = authApi.isPremiumExpired ? authApi.isPremiumExpired() : false;

    if (memberName) memberName.textContent = `Halo, ${displayName}`;
    if (memberEmail) memberEmail.textContent = email;
    if (memberRoleBadge) {
      memberRoleBadge.textContent = authApi.getRoleLabel(role);
      memberRoleBadge.className = `role-badge${isAdmin ? ' is-admin' : premiumActive ? ' is-premium' : ''}`;
    }
    if (gwAdminLink) gwAdminLink.hidden = !isAdmin;
    if (openPremiumUpgradeBtn) {
      openPremiumUpgradeBtn.hidden = isAdmin;
      openPremiumUpgradeBtn.textContent = premiumActive ? 'Perpanjang Premium' : 'Upgrade Premium (QRIS)';
    }

    if (premiumBanner && premiumBannerTitle && premiumBannerDesc) {
      const billing = getBillingSettings();
      const roleLimits = authApi.getRoleLimits ? authApi.getRoleLimits(role) : null;
      const premRule = formatFeeTierSummary(billing.premiumFeeType, billing.premiumFeeValue);
      const regRule = formatFeeTierSummary(billing.regularFeeType, billing.regularFeeValue);
      const maxPending = roleLimits?.maxPendingInvoices;
      const maxDaily = roleLimits?.maxDailyInvoices;
      const maxInvAmt = roleLimits?.maxInvoiceAmount;
      const maxWdAmt = roleLimits?.maxWithdrawalAmount;
      const quotaText = maxPending === null ? 'tanpa batas' : `maks ${maxPending} PENDING`;
      const dailyText = maxDaily === null ? 'tanpa batas/hari' : `maks ${maxDaily}/hari`;
      const amtText = maxInvAmt ? `maks ${formatRupiah(maxInvAmt)}/invoice` : '';
      const wdText = maxWdAmt ? `tarik maks ${formatRupiah(maxWdAmt)}` : '';
      const wdFeeAmt = getWithdrawFee();
      const wdFeeLabel = wdFeeAmt === 0 ? 'tarik E-Wallet gratis Rp0' : `admin tarik E-Wallet ${formatRupiah(wdFeeAmt)}`;
      premiumBanner.classList.toggle('is-standard', !premiumActive);
      if (isAdmin) {
        premiumBannerTitle.textContent = 'Status: Administrator Utama (Akses Penuh Tanpa Batas)';
        premiumBannerDesc.textContent = `Akses penuh Mode Sandbox & Live · Biaya ${premRule}/invoice · ${wdFeeLabel} · Tanpa batas kuota harian/PENDING.`;
      } else if (premiumActive) {
        premiumBannerTitle.textContent = 'Status: Merchant Premium Aktif';
        premiumBannerDesc.textContent = `Mode Sandbox & Live · Biaya ${premRule}/invoice · ${wdFeeLabel} · Batas: ${quotaText}, ${dailyText}, ${amtText}, ${wdText}.`;
      } else if (isExpired) {
        premiumBannerTitle.textContent = 'Status Akun: Merchant Reguler (Masa Premium Berakhir)';
        premiumBannerDesc.textContent = `Mode Live saja · Tarif ${regRule}/invoice · ${wdFeeLabel} · Batas: ${quotaText}, ${dailyText}, ${amtText}, ${wdText}.`;
      } else {
        premiumBannerTitle.textContent = 'Status Akun: Merchant Reguler';
        premiumBannerDesc.textContent = `Mode Live saja · Tarif ${regRule}/invoice · ${wdFeeLabel} · Batas: ${quotaText}, ${dailyText}, ${amtText}, ${wdText}.`;
      }
    }

    if (user.photoURL && memberAvatarImg && memberAvatarInitials) {
      memberAvatarImg.src = user.photoURL;
      memberAvatarImg.hidden = false;
      memberAvatarInitials.hidden = true;
      memberAvatarImg.onerror = () => {
        memberAvatarImg.hidden = true;
        memberAvatarInitials.hidden = false;
        memberAvatarInitials.textContent = initialChar;
      };
    } else if (memberAvatarImg && memberAvatarInitials) {
      memberAvatarImg.hidden = true;
      memberAvatarInitials.hidden = false;
      memberAvatarInitials.textContent = initialChar;
    }

    if (!state.initialized) {
      state.initialized = true;
      const settings = loadMerchantSettings();
      if (merchantCallbackInput && settings.callbackUrl) merchantCallbackInput.value = settings.callbackUrl;
      if (wdEwalletSelect && settings.wdEwallet) wdEwalletSelect.value = settings.wdEwallet;
      if (wdPhoneInput && settings.wdPhone) wdPhoneInput.value = settings.wdPhone;
      if (wdNameInput && settings.wdName) wdNameInput.value = settings.wdName;
      hydrateWithdrawFromCache();
      syncBotKeyFromWorker();
      loadCallbackLogs();
      loadWithdrawalsFromWorker();
      loadSavedEwallets();

      const workerBase = (authApi.getDirectWorkerUrl ? authApi.getDirectWorkerUrl() : (authApi.getWorkerUrl ? authApi.getWorkerUrl() : '')) || '';
      if (gwWebhookInput) {
        gwWebhookInput.value = workerBase
          ? `${workerBase}/gateway/webhook`
          : 'Isi ZEROIX_WORKER_URL di firebase-config.js untuk mengaktifkan URL Webhook';
      }

      if (webhookPayloadSample) {
        webhookPayloadSample.textContent = JSON.stringify({
          event: 'order.paid',
          data: {
            id: 'gw_ord_123456',
            reference_id: 'ORDER-MLBB-01',
            status: 'paid',
            total: 25147,
            pay_method: 'gopay',
            paid_at: new Date().toISOString()
          }
        }, null, 2);
      }

      if (merchantWebhookSample) {
        merchantWebhookSample.textContent = JSON.stringify({
          event: 'invoice.paid',
          invoiceId: 'ORDER-MLBB-01',
          gatewayOrderId: 'gw_ord_123456',
          totalAmount: 25147,
          status: 'PAID',
          paidAt: Date.now()
        }, null, 2);
      }

      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      const channelParam = params.get('channel');
      if (tabParam) switchTab(tabParam);
      if (channelParam && invChannelInput) invChannelInput.value = channelParam;
      pullInvoicesFromRtdb();
    } else if (!state.withdrawalsLoaded) {
      loadWithdrawalsFromWorker();
    }

    const invoices = loadInvoices();
    renderInvoices();
    renderLatestQrisPreview(invoices[0] || null);
    updateProviderUI();
    updateWithdrawPreview();
    updateCountdownUI();
  }

  /* Penarikan Saldo E-Wallet (GoPay / DANA / ShopeePay / OVO) */
  function loadWithdrawSnapshot() {
    try {
      const raw = window.localStorage.getItem(storageKey('withdraw_snapshot'));
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveWithdrawSnapshot(summary, withdrawals) {
    if (!summary || typeof summary !== 'object') return;
    const prev = loadWithdrawSnapshot() || {};
    const next = {
      summary,
      withdrawals: Array.isArray(withdrawals) ? withdrawals : (Array.isArray(prev.withdrawals) ? prev.withdrawals : []),
      updatedAt: Date.now()
    };
    try {
      window.localStorage.setItem(storageKey('withdraw_snapshot'), JSON.stringify(next));
    } catch {
      // ignore storage limit
    }
  }

  function computeLocalPaidFallbackSummary() {
    const invoices = loadInvoices();
    const todayKey = getWibDateInfo().dayKey;
    let livePaid = 0;
    let todayLivePaid = 0;
    let sandboxPaid = 0;
    invoices.forEach((inv) => {
      if (!inv || String(inv.status || '').trim().toUpperCase() !== 'PAID') return;
      const explicitBase = Number(inv.baseAmount);
      const netAmt = (Number.isFinite(explicitBase) && explicitBase > 0)
        ? explicitBase
        : Math.max(0, (Number(inv.totalAmount || 0) - Number(inv.fee || 0) - Number(inv.uniqueCode || 0)) || 0);
      if (String(inv.mode || '').trim().toLowerCase() === 'test') {
        sandboxPaid += netAmt;
      } else {
        livePaid += netAmt;
        const paidTs = Number(inv.paidAt || inv.updatedAt || inv.createdAt || 0);
        if (paidTs > 0 && getWibDateInfo(paidTs).dayKey === todayKey) {
          todayLivePaid += netAmt;
        }
      }
    });
    if (livePaid <= 0 && sandboxPaid <= 0) return null;
    return {
      totalLivePaidNet: livePaid,
      todayLivePaidNet: todayLivePaid,
      todayWibDate: todayKey,
      totalSandboxPaid: sandboxPaid,
      pendingWithdrawTotal: 0,
      completedWithdrawTotal: 0,
      availableBalance: livePaid,
      minWithdrawal: 10000
    };
  }

  function hydrateWithdrawFromCache() {
    const snapshot = loadWithdrawSnapshot();
    if (snapshot?.summary) {
      state.lastWithdrawalSummary = snapshot.summary;
      renderWithdrawSummary(snapshot.summary);
      if (Array.isArray(snapshot.withdrawals)) {
        renderWithdrawalsList(snapshot.withdrawals);
      }
      return true;
    }
    const localFallback = computeLocalPaidFallbackSummary();
    if (localFallback) {
      state.lastWithdrawalSummary = localFallback;
      renderWithdrawSummary(localFallback);
      return true;
    }
    return false;
  }

  function resolveTodayLivePaid(summary) {
    const todayInfo = getWibDateInfo();
    if (summary && summary.todayLivePaidNet !== undefined && summary.todayLivePaidNet !== null) {
      if (summary.todayWibDate && summary.todayWibDate !== todayInfo.dayKey) {
        return 0;
      }
      return Math.max(0, Number(summary.todayLivePaidNet || 0));
    }
    const localSummary = computeLocalPaidFallbackSummary();
    return localSummary ? Number(localSummary.todayLivePaidNet || 0) : 0;
  }

  function renderWithdrawSummary(summary) {
    const s = summary || {};
    const todayInfo = getWibDateInfo();
    state.lastWibDayKey = todayInfo.dayKey;
    const totalIncoming = Number(s.totalLivePaidNet || 0);
    const todayIncoming = resolveTodayLivePaid(s);
    const pendingTot = Number(s.pendingWithdrawTotal || 0);
    const completedTot = Number(s.completedWithdrawTotal || 0);
    const sandboxTot = Number(s.totalSandboxPaid || 0);
    state.availableBalance = Number(s.availableBalance || 0);

    if (dashTotalIncoming) dashTotalIncoming.textContent = formatRupiah(todayIncoming);
    if (dashIncomingSub) {
      if (todayIncoming > 0 || totalIncoming > 0) {
        dashIncomingSub.textContent = `${todayInfo.label} (reset 00.00 WIB) · Total masuk: ${formatRupiah(totalIncoming)}`;
      } else if (sandboxTot > 0) {
        dashIncomingSub.textContent = `Hari ini Rp0 · Terdeteksi ${formatRupiah(sandboxTot)} dari Mode Sandbox (uji coba tidak masuk saldo)`;
      } else {
        dashIncomingSub.textContent = `${todayInfo.label} · Reset otomatis pukul 00.00 WIB`;
      }
    }
    if (dashAvailableBalance) dashAvailableBalance.textContent = formatRupiah(state.availableBalance);
    if (dashWithdrawnSummary) dashWithdrawnSummary.textContent = formatRupiah(completedTot + pendingTot);
    if (dashSandboxSub) dashSandboxSub.textContent = `Sandbox uji coba: ${formatRupiah(sandboxTot)}`;

    if (wdTotalIncoming) wdTotalIncoming.textContent = formatRupiah(totalIncoming);
    if (wdAvailableBalance) wdAvailableBalance.textContent = formatRupiah(state.availableBalance);
    if (wdPendingTotal) wdPendingTotal.textContent = formatRupiah(pendingTot);
    if (wdCompletedTotal) wdCompletedTotal.textContent = formatRupiah(completedTot);
    if (wdSandboxNote) {
      const wdFeeAmt = getWithdrawFee();
      const wdFeeDesc = wdFeeAmt === 0
        ? 'Biaya admin penarikan: Rp0 (Gratis khusus Merchant Premium).'
        : `Biaya admin penarikan: ${formatRupiah(wdFeeAmt)}/penarikan (Gratis Rp0 untuk Merchant Premium).`;
      wdSandboxNote.textContent = sandboxTot > 0
        ? `Total saldo masuk Live Anda: ${formatRupiah(totalIncoming)} (Minimal penarikan Rp10.000). ${wdFeeDesc} Catatan: transaksi simulasi Sandbox sebesar ${formatRupiah(sandboxTot)} tidak dihitung sebagai saldo riil.`
        : `Patokan penarikan dihitung dari Total Saldo Masuk (transaksi Mode Live berstatus PAID) dikurangi antrean & dana sudah cair. Minimal Rp10.000. ${wdFeeDesc}`;
    }
    updateWithdrawPreview();
  }

  if (dashGoWithdrawBtn) {
    dashGoWithdrawBtn.addEventListener('click', () => {
      switchTab('withdraw');
      document.getElementById('tab-withdraw')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  function renderWithdrawalsList(items) {
    if (!withdrawalsList || !withdrawalsEmpty) return;
    const list = Array.isArray(items) ? items : [];
    withdrawalsList.replaceChildren();
    if (list.length === 0) {
      withdrawalsList.hidden = true;
      withdrawalsEmpty.hidden = false;
      return;
    }
    withdrawalsEmpty.hidden = true;
    withdrawalsList.hidden = false;

    list.forEach((wd) => {
      const li = document.createElement('li');
      li.className = 'history-item';

      const left = document.createElement('div');
      const meta = document.createElement('div');
      meta.className = 'history-item-meta';

      const idSpan = document.createElement('span');
      idSpan.className = 'history-ref';
      idSpan.textContent = wd.id;

      const statusSpan = document.createElement('span');
      statusSpan.className = `status-badge is-${String(wd.status || 'PENDING').toLowerCase()}`;
      statusSpan.textContent = wd.status;

      const ewSpan = document.createElement('span');
      ewSpan.className = 'ewallet-pill';
      ewSpan.textContent = wd.ewallet || 'E-WALLET';

      meta.append(idSpan, statusSpan, ewSpan);

      const title = document.createElement('p');
      title.className = 'history-title';
      title.textContent = `${wd.accountName} (${wd.accountNumber})`;

      const sub = document.createElement('p');
      sub.className = 'history-sub';
      const createdTxt = wd.createdAt
        ? new Date(Number(wd.createdAt)).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
        : '-';
      const grossAmt = Number(wd.amount || 0);
      const wdFee = Math.max(0, Number(wd.fee || 0));
      const netAmt = Math.max(0, Number(wd.netAmount ?? (grossAmt - wdFee)));
      const subParts = [
        wdFee > 0 ? `Diterima ${formatRupiah(netAmt)} (Admin ${formatRupiah(wdFee)})` : `Diterima ${formatRupiah(netAmt)} (Gratis Admin)`,
        `Diajukan ${createdTxt}`
      ];
      if ((wd.status === 'COMPLETED' || wd.status === 'REJECTED') && wd.processedAt) {
        const processedTxt = new Date(Number(wd.processedAt)).toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit'
        });
        subParts.push(`Diproses ${processedTxt}`);
      }
      if (wd.transferRef) subParts.push(`Ref Transfer: ${wd.transferRef}`);
      if (wd.adminNote) {
        subParts.push(wd.adminNote);
      } else if (!wd.transferRef && wd.status === 'PENDING') {
        subParts.push('Menunggu konfirmasi admin tiap jam 8 malam (di atas jam 8 malam diproses keesokan harinya)');
      }
      sub.textContent = subParts.join(' · ');

      left.append(meta, title, sub);

      const right = document.createElement('div');
      right.className = 'history-item-right';

      const price = document.createElement('span');
      price.className = 'history-price';
      price.textContent = formatRupiah(wd.amount);

      const actions = document.createElement('div');
      actions.className = 'history-item-actions';

      if (wd.status === 'PENDING') {
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-danger-mini';
        cancelBtn.textContent = 'Batalkan';
        cancelBtn.addEventListener('click', async () => {
          cancelBtn.disabled = true;
          try {
            const res = await callWorkerApi(`/gateway/withdrawals/${encodeURIComponent(wd.id)}/cancel`, {
              method: 'POST'
            });
            state.lastWithdrawalSummary = res.summary || state.lastWithdrawalSummary;
            renderWithdrawSummary(res.summary);
            saveWithdrawSnapshot(res.summary, null);
            await loadWithdrawalsFromWorker();
            showBoxFeedback(withdrawFeedback, `Penarikan ${wd.id} dibatalkan dan saldo dikembalikan.`, 'success');
          } catch (err) {
            showBoxFeedback(withdrawFeedback, err?.message || 'Gagal membatalkan penarikan.', 'error');
            cancelBtn.disabled = false;
          }
        });
        actions.appendChild(cancelBtn);
      }

      right.append(price, actions);
      li.append(left, right);
      withdrawalsList.appendChild(li);
    });
  }

  async function fetchWithdrawalsWithRetry() {
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await callWorkerApi('/gateway/withdrawals');
      } catch (err) {
        lastErr = err;
        if (attempt === 0) {
          await new Promise((resolve) => window.setTimeout(resolve, 600));
        }
      }
    }
    throw lastErr;
  }

  async function reconcileLocalPaidInvoicesWithServer(serverSummary) {
    if (state.reconciledPaidInvoicesOnce) return false;
    const localFallback = computeLocalPaidFallbackSummary();
    const serverTotal = Number(serverSummary?.totalLivePaidNet || 0);
    if (!localFallback || localFallback.totalLivePaidNet <= serverTotal) return false;

    const candidates = loadInvoices()
      .filter((inv) => (
        inv &&
        String(inv.status || '').trim().toUpperCase() === 'PAID' &&
        String(inv.mode || '').trim().toLowerCase() !== 'test' &&
        (inv.gatewayOrderId || inv.jagoOrderId)
      ))
      .slice(0, 5);
    if (candidates.length === 0) return false;

    state.reconciledPaidInvoicesOnce = true;
    let syncedAny = false;
    let lastDbErr = '';
    for (const inv of candidates) {
      const remoteOrderId = inv.gatewayOrderId || inv.jagoOrderId;
      try {
        const checkRes = await callWorkerApi(`/gateway/orders/${encodeURIComponent(remoteOrderId)}?mode=live`);
        if (checkRes?.dbSynced === false) {
          lastDbErr = checkRes.dbError || '(RTDB error)';
        } else if (String(checkRes?.invoice?.status || '').toUpperCase() === 'PAID') {
          syncedAny = true;
        }
      } catch {
        // lanjut ke invoice berikutnya
      }
    }

    if (lastDbErr) {
      showBoxFeedback(
        invoiceFeedback,
        `Invoice Live PAID ditemukan di riwayat lokal, tetapi database menolak sinkronisasi ${lastDbErr}.`,
        'error'
      );
    }
    return syncedAny;
  }

  async function loadWithdrawalsFromWorker() {
    if (!state.user) return;
    if (state.withdrawalsFetchPromise) {
      return await state.withdrawalsFetchPromise;
    }
    state.withdrawalsFetchPromise = (async () => {
      try {
        let res = await fetchWithdrawalsWithRetry();
        if (await reconcileLocalPaidInvoicesWithServer(res.summary)) {
          res = await fetchWithdrawalsWithRetry();
        }
        state.withdrawalsLoaded = true;
        state.lastWithdrawalSummary = res.summary || null;
        renderWithdrawSummary(res.summary);
        renderWithdrawalsList(res.withdrawals);
        saveWithdrawSnapshot(res.summary, res.withdrawals);
        if (res.warning) {
          showBoxFeedback(withdrawFeedback, res.warning, 'error');
        }
      } catch (err) {
        const hasCached = Boolean(state.lastWithdrawalSummary) || hydrateWithdrawFromCache();
        const msg = err?.message || 'Gagal memuat data saldo & penarikan.';
        if (dashIncomingSub && !hasCached) {
          dashIncomingSub.textContent = `Gagal memuat saldo server: ${msg}`;
        }
        showBoxFeedback(
          withdrawFeedback,
          hasCached ? `${msg} Menampilkan saldo tersimpan terakhir.` : msg,
          'error'
        );
      } finally {
        state.withdrawalsFetchPromise = null;
      }
    })();
    return await state.withdrawalsFetchPromise;
  }

  function generateWdIdempotencyKey() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `wd_${crypto.randomUUID()}`;
    }
    return `wd_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  function clearPendingWdIdempotencyKey() {
    state.pendingWdIdempotencyKey = null;
  }

  [wdEwalletSelect, wdPhoneInput, wdNameInput, wdAmountInput].forEach((el) => {
    el?.addEventListener('input', clearPendingWdIdempotencyKey);
    el?.addEventListener('change', clearPendingWdIdempotencyKey);
  });
  wdAmountInput?.addEventListener('input', updateWithdrawPreview);
  wdAmountInput?.addEventListener('change', updateWithdrawPreview);

  if (wdRefreshBtn) {
    wdRefreshBtn.addEventListener('click', async () => {
      wdRefreshBtn.disabled = true;
      wdRefreshBtn.textContent = 'Memuat...';
      await loadWithdrawalsFromWorker();
      wdRefreshBtn.disabled = false;
      wdRefreshBtn.textContent = 'Muat Ulang Saldo';
    });
  }

  if (wdMaxBtn && wdAmountInput) {
    wdMaxBtn.addEventListener('click', () => {
      clearPendingWdIdempotencyKey();
      wdAmountInput.value = String(Math.max(0, state.availableBalance || 0));
      updateWithdrawPreview();
    });
  }

  if (withdrawForm) {
    withdrawForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!state.user) return;
      clearBoxFeedback(withdrawFeedback);

      const ewallet = String(wdEwalletSelect?.value || 'GOPAY').trim().toUpperCase();
      const accountNumber = String(wdPhoneInput?.value || '').replace(/[^0-9]/g, '');
      const accountName = String(wdNameInput?.value || '').trim();
      const rawAmount = String(wdAmountInput?.value || '').trim();
      const amount = Number(rawAmount);

      const validPhone =
        (accountNumber.startsWith('08') && accountNumber.length >= 10 && accountNumber.length <= 15) ||
        (accountNumber.startsWith('628') && accountNumber.length >= 11 && accountNumber.length <= 15);
      if (!validPhone) {
        showBoxFeedback(withdrawFeedback, 'Masukkan nomor HP E-Wallet yang valid (awalan 08 atau 628, 10-15 digit).', 'error');
        wdPhoneInput?.focus();
        return;
      }
      if (accountName.length < 2) {
        showBoxFeedback(withdrawFeedback, 'Nama pemilik akun E-Wallet minimal 2 karakter.', 'error');
        wdNameInput?.focus();
        return;
      }
      if (!/^\d+$/.test(rawAmount) || !Number.isInteger(amount) || amount < 10000) {
        showBoxFeedback(withdrawFeedback, 'Nominal penarikan minimal Rp10.000 berupa angka bulat.', 'error');
        wdAmountInput?.focus();
        return;
      }
      const roleLimits = authApi.getRoleLimits ? authApi.getRoleLimits(state.role) : null;
      const maxWdAmt = roleLimits?.maxWithdrawalAmount ?? 100000000;
      if (amount > maxWdAmt) {
        showBoxFeedback(withdrawFeedback, `Batas maksimal penarikan untuk role Anda adalah ${formatRupiah(maxWdAmt)} per pengajuan.`, 'error');
        wdAmountInput?.focus();
        return;
      }
      const wdFee = getWithdrawFee();
      if (amount <= wdFee) {
        showBoxFeedback(withdrawFeedback, `Nominal penarikan harus lebih besar dari biaya admin penarikan (${formatRupiah(wdFee)}).`, 'error');
        wdAmountInput?.focus();
        return;
      }
      if (amount > state.availableBalance) {
        showBoxFeedback(withdrawFeedback, `Saldo siap ditarik (${formatRupiah(state.availableBalance)}) tidak mencukupi.`, 'error');
        wdAmountInput?.focus();
        return;
      }

      if (!state.pendingWdIdempotencyKey) {
        state.pendingWdIdempotencyKey = generateWdIdempotencyKey();
      }
      const idempotencyKey = state.pendingWdIdempotencyKey;

      if (wdSubmitBtn) {
        wdSubmitBtn.disabled = true;
        wdSubmitBtn.textContent = 'Mengirim Pengajuan...';
      }

      try {
        const res = await callWorkerApi('/gateway/withdrawals', {
          method: 'POST',
          body: { ewallet, accountNumber, accountName, amount, idempotencyKey }
        });
        state.pendingWdIdempotencyKey = null;
        saveMerchantSettings({ wdEwallet: ewallet, wdPhone: accountNumber, wdName: accountName });
        if (wdSaveDestCheck?.checked) {
          callWorkerApi('/gateway/withdrawals/destinations', {
            method: 'POST',
            body: { ewallet, accountNumber, accountName }
          }).then(() => loadSavedEwallets()).catch(() => {});
        }
        state.lastWithdrawalSummary = res.summary || state.lastWithdrawalSummary;
        renderWithdrawSummary(res.summary);
        saveWithdrawSnapshot(res.summary, null);
        if (wdAmountInput) wdAmountInput.value = '';
        updateWithdrawPreview();
        await loadWithdrawalsFromWorker();
        const resFee = Math.max(0, Number(res.withdrawal?.fee ?? wdFee));
        const resNet = Math.max(0, Number(res.withdrawal?.netAmount ?? (amount - resFee)));
        const feeNote = resFee > 0 ? `biaya admin ${formatRupiah(resFee)}, dana diterima ${formatRupiah(resNet)}` : `gratis biaya admin, dana diterima utuh ${formatRupiah(resNet)}`;
        showBoxFeedback(
          withdrawFeedback,
          `Pengajuan penarikan ${formatRupiah(amount)} (${feeNote}) ke ${ewallet} (${accountNumber}) berhasil dikirim (ID ${res.withdrawal?.id || ''}). Semua penarikan dikonfirmasi admin setiap jam 8 malam; pengajuan di atas jam 8 malam diproses keesokan harinya.`,
          'success'
        );
      } catch (err) {
        showBoxFeedback(withdrawFeedback, err?.message || 'Gagal mengajukan penarikan E-Wallet.', 'error');
      } finally {
        if (wdSubmitBtn) {
          wdSubmitBtn.disabled = false;
          wdSubmitBtn.textContent = 'Ajukan Penarikan E-Wallet';
        }
      }
    });
  }

  /* Saved E-Wallet Destinations */
  function renderSavedEwallets(destinations) {
    state.savedEwallets = Array.isArray(destinations) ? destinations : [];
    if (!wdSavedWrap || !wdSavedList) return;
    wdSavedList.replaceChildren();
    if (state.savedEwallets.length === 0) {
      wdSavedWrap.hidden = true;
      return;
    }
    wdSavedWrap.hidden = false;
    state.savedEwallets.forEach((dest) => {
      const chip = document.createElement('div');
      chip.className = 'zx-saved-ewallet-chip';

      const fillBtn = document.createElement('button');
      fillBtn.type = 'button';
      fillBtn.className = 'zx-saved-ewallet-fill';
      fillBtn.textContent = `${dest.ewallet} · ${dest.accountNumber} (${dest.accountName})`;
      fillBtn.addEventListener('click', () => {
        if (wdEwalletSelect) wdEwalletSelect.value = dest.ewallet;
        if (wdPhoneInput) wdPhoneInput.value = dest.accountNumber;
        if (wdNameInput) wdNameInput.value = dest.accountName;
        clearPendingWdIdempotencyKey();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'zx-saved-ewallet-del';
      delBtn.setAttribute('aria-label', `Hapus ${dest.ewallet} ${dest.accountNumber}`);
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', async () => {
        delBtn.disabled = true;
        try {
          await callWorkerApi(`/gateway/withdrawals/destinations/${encodeURIComponent(dest.id)}`, { method: 'DELETE' });
          await loadSavedEwallets();
        } catch {
          delBtn.disabled = false;
        }
      });

      chip.append(fillBtn, delBtn);
      wdSavedList.appendChild(chip);
    });
  }

  async function loadSavedEwallets() {
    if (!state.user || !wdSavedWrap) return;
    try {
      const res = await callWorkerApi('/gateway/withdrawals/destinations');
      renderSavedEwallets(res.destinations || []);
    } catch {
      renderSavedEwallets([]);
    }
  }

  if (wdSaveOnlyBtn) {
    wdSaveOnlyBtn.addEventListener('click', async () => {
      if (!state.user) return;
      clearBoxFeedback(withdrawFeedback);
      const ewallet = String(wdEwalletSelect?.value || 'GOPAY').trim().toUpperCase();
      const accountNumber = String(wdPhoneInput?.value || '').replace(/[^0-9]/g, '');
      const accountName = String(wdNameInput?.value || '').trim();
      wdSaveOnlyBtn.disabled = true;
      wdSaveOnlyBtn.textContent = 'Menyimpan...';
      try {
        await callWorkerApi('/gateway/withdrawals/destinations', {
          method: 'POST',
          body: { ewallet, accountNumber, accountName }
        });
        await loadSavedEwallets();
        showBoxFeedback(withdrawFeedback, `Rekening ${ewallet} (${accountNumber}) disimpan ke daftar favorit.`, 'success');
      } catch (err) {
        showBoxFeedback(withdrawFeedback, err?.message || 'Gagal menyimpan rekening E-Wallet.', 'error');
      } finally {
        wdSaveOnlyBtn.disabled = false;
        wdSaveOnlyBtn.textContent = 'Simpan ke Favorit';
      }
    });
  }

  /* Auto-Upgrade Merchant Premium via QRIS */
  function stopPremiumPoll() {
    if (state.premPollTimer) {
      window.clearInterval(state.premPollTimer);
      state.premPollTimer = null;
    }
  }

  function syncPremiumModalPrices() {
    const s = getBillingSettings();
    if (premPrice7El) premPrice7El.textContent = formatRupiah(s.premiumPrice7d || 15000);
    if (premPrice30El) premPrice30El.textContent = formatRupiah(s.premiumPrice30d || 50000);
    if (premPrice90El) premPrice90El.textContent = formatRupiah(s.premiumPrice90d || 120000);
  }

  function renderPremiumOrderState(order, activated) {
    if (!order || !premQrResult) return;
    state.activePremOrder = order;
    premQrResult.hidden = false;
    const status = String(order.status || 'PENDING').toUpperCase();
    if (premOrderStatusBadge) {
      premOrderStatusBadge.textContent = status;
      premOrderStatusBadge.className = `status-badge is-${status.toLowerCase()}`;
    }
    if (premOrderAmountEl) {
      premOrderAmountEl.textContent = `Total Bayar: ${formatRupiah(order.totalAmount)}`;
    }
    if (premOrderRefEl) {
      premOrderRefEl.textContent = `${order.referenceId || order.orderId} · Paket ${order.planDays} Hari`;
    }
    if (status === 'PAID' || activated) {
      stopPremiumPoll();
      if (premQrCanvasWrap) premQrCanvasWrap.replaceChildren();
      showBoxFeedback(premUpgradeFeedback, `Selamat! Akun Anda kini resmi aktif sebagai Merchant Premium (${order.planDays} Hari).`, 'success');
      if (authApi.refreshUserRole) {
        authApi.refreshUserRole().catch(() => {});
      }
      return;
    }
    if (order.dynamicQris && premQrCanvasWrap) {
      renderQrCodeInto(premQrCanvasWrap, order.dynamicQris);
    }
  }

  async function checkPremiumOrderStatus(manual = false) {
    if (!state.activePremOrder?.orderId) return;
    if (manual && premCheckStatusBtn) {
      premCheckStatusBtn.disabled = true;
      premCheckStatusBtn.textContent = 'Memeriksa...';
    }
    try {
      const res = await callWorkerApi(`/gateway/premium/upgrade/${encodeURIComponent(state.activePremOrder.orderId)}`);
      if (res.order) {
        renderPremiumOrderState(res.order, Boolean(res.activated));
        if (manual && !res.activated && res.order.status !== 'PAID') {
          showBoxFeedback(premUpgradeFeedback, `Status tagihan masih ${res.order.status}.`, 'error');
        }
      }
    } catch (err) {
      if (manual) showBoxFeedback(premUpgradeFeedback, err?.message || 'Gagal cek status pembayaran Premium.', 'error');
    } finally {
      if (manual && premCheckStatusBtn) {
        premCheckStatusBtn.disabled = false;
        premCheckStatusBtn.textContent = 'Cek Status Pembayaran';
      }
    }
  }

  premPlanCards.forEach((card) => {
    card.addEventListener('click', () => {
      state.selectedPremDays = Number(card.dataset.premDays) || 7;
      premPlanCards.forEach((c) => c.classList.toggle('is-selected', c === card));
    });
  });

  if (openPremiumUpgradeBtn && premiumUpgradeModal) {
    openPremiumUpgradeBtn.addEventListener('click', () => {
      syncPremiumModalPrices();
      clearBoxFeedback(premUpgradeFeedback);
      if (premQrResult) premQrResult.hidden = true;
      stopPremiumPoll();
      openModal(premiumUpgradeModal, openPremiumUpgradeBtn);
    });
  }

  if (premCreateOrderBtn) {
    premCreateOrderBtn.addEventListener('click', async () => {
      if (!state.user) return;
      clearBoxFeedback(premUpgradeFeedback);
      stopPremiumPoll();
      premCreateOrderBtn.disabled = true;
      premCreateOrderBtn.textContent = 'Membuat QRIS Premium...';
      try {
        const res = await callWorkerApi('/gateway/premium/upgrade', {
          method: 'POST',
          body: { days: state.selectedPremDays }
        });
        if (res.order) {
          renderPremiumOrderState(res.order, res.order.status === 'PAID');
          if (res.order.status !== 'PAID') {
            state.premPollTimer = window.setInterval(() => {
              if (!document.hidden && premiumUpgradeModal && !premiumUpgradeModal.hidden) {
                checkPremiumOrderStatus(false);
              }
            }, 5000);
          }
        }
      } catch (err) {
        showBoxFeedback(premUpgradeFeedback, err?.message || 'Gagal membuat tagihan upgrade Premium.', 'error');
      } finally {
        premCreateOrderBtn.disabled = false;
        premCreateOrderBtn.textContent = 'Buat Tagihan QRIS Upgrade';
      }
    });
  }

  if (premCheckStatusBtn) {
    premCheckStatusBtn.addEventListener('click', () => checkPremiumOrderStatus(true));
  }

  if (premCopyQrisBtn) {
    premCopyQrisBtn.addEventListener('click', () => {
      if (state.activePremOrder?.dynamicQris) {
        copyTextToClipboard(state.activePremOrder.dynamicQris, premCopyQrisBtn);
      }
    });
  }

  window.addEventListener('pagehide', stopPremiumPoll);

  if (signoutBtn) {
    signoutBtn.addEventListener('click', async () => {
      signoutBtn.disabled = true;
      await authApi.signOutGoogle();
      window.location.replace('login.html');
    });
  }

  async function pollPendingInvoicesAndBalance() {
    if (!state.user || state.pollInFlight) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

    state.pollInFlight = true;
    state.pollTick += 1;
    try {
      const now = Date.now();
      const rawStored = (() => {
        try {
          const raw = window.localStorage.getItem(storageKey('invoices'));
          return Array.isArray(JSON.parse(raw || '[]')) ? JSON.parse(raw || '[]') : [];
        } catch {
          return [];
        }
      })();

      const pendingCandidates = rawStored
        .filter((inv) => {
          if (!inv || inv.status !== 'PENDING') return false;
          const remoteId = inv.gatewayOrderId || inv.jagoOrderId;
          if (!remoteId) return false;
          const exp = Number(inv.expiresAt || 0);
          return !exp || now <= exp + 120000;
        })
        .slice(0, 3);

      let anyUpdated = false;
      let paidInv = null;
      let dbErr = '';

      if (pendingCandidates.length > 0) {
        const list = loadInvoices();
        for (const cand of pendingCandidates) {
          const remoteId = cand.gatewayOrderId || cand.jagoOrderId;
          try {
            const res = await callWorkerApi(`/gateway/orders/${encodeURIComponent(remoteId)}?mode=${cand.mode || 'live'}`);
            if (res?.dbSynced === false) {
              dbErr = res.dbError || '(RTDB error)';
            }
            if (res?.invoice) {
              const idx = list.findIndex((x) => x.id === cand.id);
              const prevStatus = idx !== -1 ? list[idx].status : cand.status;
              if (idx !== -1 && res.invoice.status !== prevStatus) {
                list[idx] = { ...list[idx], ...res.invoice };
                anyUpdated = true;
                if (String(res.invoice.status || '').toUpperCase() === 'PAID') {
                  paidInv = list[idx];
                }
              }
            }
          } catch {
            // Abaikan error sementara agar loop polling tetap berjalan
          }
        }
        if (anyUpdated) {
          saveInvoices(list);
          renderInvoices();
          const activePreview = list.find((i) => i.id === state.latestInvoiceId) || list[0] || null;
          if (activePreview) renderLatestQrisPreview(activePreview);
        }
      }

      if (dbErr) {
        showBoxFeedback(
          invoiceFeedback,
          `Pembayaran terdeteksi, tetapi gagal disimpan ke database ${dbErr}.`,
          'error'
        );
      } else if (paidInv) {
        const modeNote = String(paidInv.mode || '').toLowerCase() === 'test' ? ' (Mode Sandbox)' : '';
        showBoxFeedback(
          invoiceFeedback,
          `Pembayaran lunas diterima! Invoice ${paidInv.id} sebesar ${formatRupiah(paidInv.totalAmount)}${modeNote} telah masuk.`,
          'success'
        );
      }

      if (anyUpdated || state.pollTick % 3 === 0) {
        await pullInvoicesFromRtdb();
        await loadWithdrawalsFromWorker();
      }
    } finally {
      state.pollInFlight = false;
    }
  }

  authApi.subscribe((user, resolved, role) => {
    if (!resolved) {
      if (authGate) authGate.hidden = false;
      if (workspace) workspace.hidden = true;
      return;
    }

    if (!user) {
      state.user = null;
      state.role = 'guest';
      if (workspace) workspace.hidden = true;
      if (authGate) authGate.hidden = false;
      if (authGateTitle) authGateTitle.textContent = 'Login Diperlukan untuk Dashboard Gateway';
      if (authGateDesc) {
        authGateDesc.textContent = 'Dashboard ZeroixID Merchant hanya dapat diakses setelah Anda masuk dengan akun Google.';
      }
      const nextTarget = 'dashboard.html' + (window.location.search || '');
      const loginDest = `login.html?reason=auth-required&next=${encodeURIComponent(nextTarget)}`;
      if (authGateLoginLink) authGateLoginLink.href = loginDest;
      if (authGateActions) authGateActions.hidden = false;
      if (window.location.protocol !== 'file:') {
        window.location.replace(loginDest);
      }
      return;
    }

    state.user = user;
    state.role = role || 'member';
    if (authGate) authGate.hidden = true;
    if (workspace) workspace.hidden = false;
    hydrateWorkspace(user, state.role);
    if (!state.timerInterval) {
      state.timerInterval = window.setInterval(updateCountdownUI, 1000);
    }
    if (!state.pollInterval) {
      state.pollInterval = window.setInterval(pollPendingInvoicesAndBalance, 5000);
    }
  });

  window.addEventListener('focus', () => {
    if (!state.user) return;
    const now = Date.now();
    if (now - state.lastFocusSyncAt < 15000) return;
    state.lastFocusSyncAt = now;
    pollPendingInvoicesAndBalance();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.user) {
      pollPendingInvoicesAndBalance();
    }
  });

  window.addEventListener('pagehide', () => {
    if (state.timerInterval) {
      window.clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    if (state.pollInterval) {
      window.clearInterval(state.pollInterval);
      state.pollInterval = null;
    }
  });
})();
