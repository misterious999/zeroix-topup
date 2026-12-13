(() => {
  'use strict';

  const authApi = window.ZeroixAuth;
  if (!authApi) return;

  // Contoh QRIS Sandbox valid berstruktur EMVCo untuk simulasi konversi dinamis
  const SAMPLE_SANDBOX_QRIS = '00020101021126650013ID.CO.BRI.WWW011893600002000000000002150000000000000010303UMI51440014ID.CO.QRIS.WWW0215ID10200000000010303UMI5204549953033605802ID5914ZEROIX SANDBOX6007JAKARTA61051011062070703A01630407C4';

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
  const panelListener = document.getElementById('panel-listener');
  const panelApi = document.getElementById('panel-api');

  const gwProviderSelect = document.getElementById('gw-provider-select');
  const checkJagoMeBtn = document.getElementById('check-jago-me-btn');
  const jagoWorkerStatus = document.getElementById('jagobayar-worker-status');
  const staticQrisConfigBox = document.getElementById('static-qris-config-box');

  const staticQrisInput = document.getElementById('static-qris-input');
  const fillSampleQrisBtn = document.getElementById('fill-sample-qris-btn');
  const saveQrisBtn = document.getElementById('save-qris-btn');
  const qrisConfigStatus = document.getElementById('qris-config-status');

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

  const jagoWebhookInput = document.getElementById('jagobayar-webhook-input');
  const copyJagoWebhookBtn = document.getElementById('copy-jago-webhook-btn');
  const listenerEndpointInput = document.getElementById('listener-endpoint-input');
  const copyListenerUrlBtn = document.getElementById('copy-listener-url-btn');
  const listenerPayloadSample = document.getElementById('listener-payload-sample');
  const listenerSimForm = document.getElementById('listener-sim-form');
  const listenerAmountInput = document.getElementById('listener-amount-input');
  const listenerSenderInput = document.getElementById('listener-sender-input');
  const fillLatestPendingBtn = document.getElementById('fill-latest-pending-btn');
  const listenerFeedback = document.getElementById('listener-feedback');
  const listenerLogList = document.getElementById('listener-log-list');

  const merchantApiKeyInput = document.getElementById('merchant-api-key-input');
  const copyApiKeyBtn = document.getElementById('copy-api-key-btn');
  const regenApiKeyBtn = document.getElementById('regen-api-key-btn');
  const merchantCallbackInput = document.getElementById('merchant-callback-input');
  const saveCallbackBtn = document.getElementById('save-callback-btn');
  const callbackStatus = document.getElementById('callback-status');
  const merchantWebhookSample = document.getElementById('merchant-webhook-sample');

  const invoiceSearch = document.getElementById('invoice-search');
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
    timerInterval: null
  };

  function isPremium() {
    return authApi.isPremiumRole(state.role);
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

  /* EMVCo QRIS TLV Parser & CRC16-CCITT-FALSE Converter */
  function crc16Ccitt(str) {
    let crc = 0xFFFF;
    for (let i = 0; i < str.length; i += 1) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j += 1) {
        if ((crc & 0x8000) !== 0) {
          crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
        } else {
          crc = (crc << 1) & 0xFFFF;
        }
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function parseEmvTlv(payload) {
    const clean = String(payload || '').trim();
    const tags = [];
    let idx = 0;
    while (idx + 4 <= clean.length) {
      const tag = clean.slice(idx, idx + 2);
      const lenStr = clean.slice(idx + 2, idx + 4);
      if (!/^\d{2}$/.test(lenStr)) return null;
      const len = parseInt(lenStr, 10);
      if (idx + 4 + len > clean.length) return null;
      const val = clean.slice(idx + 4, idx + 4 + len);
      tags.push({ tag, val });
      idx += 4 + len;
    }
    if (idx !== clean.length || tags.length < 3) return null;
    return tags;
  }

  function convertStaticQrisToDynamic(staticQris, totalAmount) {
    const parsed = parseEmvTlv(staticQris);
    if (!parsed || parsed[0]?.tag !== '00') {
      return null;
    }

    const amountStr = String(Math.max(1, Math.round(Number(totalAmount))));
    const filtered = parsed.filter((item) => item.tag !== '63' && item.tag !== '54');

    const rebuilt = [];
    let inserted54 = false;
    filtered.forEach((item) => {
      if (item.tag === '01') {
        rebuilt.push({ tag: '01', val: '12' }); // Dynamic QRIS
        return;
      }
      if (!inserted54 && Number(item.tag) > 54) {
        rebuilt.push({ tag: '54', val: amountStr });
        inserted54 = true;
      }
      rebuilt.push(item);
    });
    if (!inserted54) {
      rebuilt.push({ tag: '54', val: amountStr });
    }

    const withoutCrc = rebuilt
      .map((item) => `${item.tag}${String(item.val.length).padStart(2, '0')}${item.val}`)
      .join('') + '6304';

    return withoutCrc + crc16Ccitt(withoutCrc);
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
      await state.qrLib.toCanvas(canvas, text, {
        width: 196,
        margin: 1,
        color: { dark: '#16123B', light: '#FFFFFF' }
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

  /* Storage Helpers per Account */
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

  function generateApiKey() {
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `zgw_live_${hex}`;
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

  function getRtdbBaseUrl() {
    const raw = authApi.dbUrl || window.ZEROIX_FIREBASE_CONFIG?.databaseURL || '';
    return raw ? String(raw).replace(/\/+$/, '') : '';
  }

  async function getRtdbAuthContext() {
    if (state.rtdbSyncDisabled) return null;
    const baseUrl = getRtdbBaseUrl();
    const uid = state.user?.uid;
    if (!baseUrl || !uid || typeof state.user?.getIdToken !== 'function') return null;
    try {
      const token = await state.user.getIdToken();
      if (!token) return null;
      return { baseUrl, uid, token };
    } catch {
      return null;
    }
  }

  async function syncInvoiceToRtdb(inv) {
    if (!inv || !inv.id) return;
    const ctx = await getRtdbAuthContext();
    if (!ctx) return;
    try {
      const url = `${ctx.baseUrl}/qris_invoices/${encodeURIComponent(ctx.uid)}/${encodeURIComponent(inv.id)}.json?auth=${encodeURIComponent(ctx.token)}`;
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inv)
      });
      if (res.status === 401 || res.status === 403) {
        state.rtdbSyncDisabled = true;
      }
    } catch {
      // Offline atau rule RTDB belum diaktifkan: tetap aman dengan localStorage
    }
  }

  async function clearInvoicesInRtdb() {
    const ctx = await getRtdbAuthContext();
    if (!ctx) return;
    try {
      const url = `${ctx.baseUrl}/qris_invoices/${encodeURIComponent(ctx.uid)}.json?auth=${encodeURIComponent(ctx.token)}`;
      await fetch(url, { method: 'DELETE' });
    } catch {
      // ignore
    }
  }

  async function pullInvoicesFromRtdb() {
    const ctx = await getRtdbAuthContext();
    if (!ctx) return;
    try {
      const url = `${ctx.baseUrl}/qris_invoices/${encodeURIComponent(ctx.uid)}.json?auth=${encodeURIComponent(ctx.token)}`;
      const res = await fetch(url);
      if (res.status === 401 || res.status === 403) {
        state.rtdbSyncDisabled = true;
        return;
      }
      if (!res.ok) return;
      const remoteObj = await res.json();
      if (!remoteObj || typeof remoteObj !== 'object') return;

      const localList = loadInvoices();
      const mergedMap = new Map();
      localList.forEach((inv) => {
        if (inv && inv.id) mergedMap.set(inv.id, inv);
      });

      let changed = false;
      Object.values(remoteObj).forEach((remoteInv) => {
        if (!remoteInv || !remoteInv.id) return;
        const localInv = mergedMap.get(remoteInv.id);
        if (!localInv) {
          mergedMap.set(remoteInv.id, remoteInv);
          changed = true;
        } else if (remoteInv.status === 'PAID' && localInv.status !== 'PAID') {
          mergedMap.set(remoteInv.id, { ...localInv, ...remoteInv });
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
    } catch {
      // Fallback tetap memakai data localStorage
    }
  }

  function loadListenerLogs() {
    try {
      const raw = window.localStorage.getItem(storageKey('logs'));
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function pushListenerLog(entry) {
    const logs = loadListenerLogs();
    logs.unshift(entry);
    try {
      window.localStorage.setItem(storageKey('logs'), JSON.stringify(logs.slice(0, 20)));
    } catch {
      // ignore
    }
    renderListenerLogs();
  }

  function renderListenerLogs() {
    if (!listenerLogList) return;
    const logs = loadListenerLogs();
    listenerLogList.replaceChildren();
    if (logs.length === 0) {
      const li = document.createElement('li');
      li.className = 'listener-log-item';
      li.textContent = 'Belum ada sinyal listener yang diuji.';
      listenerLogList.appendChild(li);
      return;
    }

    logs.forEach((log) => {
      const li = document.createElement('li');
      li.className = 'listener-log-item';
      const timeStr = new Date(log.at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const title = document.createElement('strong');
      title.textContent = `[${timeStr}] ${log.matched ? 'MATCHED' : 'UNMATCHED'} · ${formatRupiah(log.amount)}`;
      const detail = document.createElement('div');
      detail.textContent = log.message;
      li.append(title, detail);
      listenerLogList.appendChild(li);
    });
  }

  /* Tab Switching */
  function switchTab(tabKey) {
    const valid = ['invoice', 'listener', 'api'].includes(tabKey) ? tabKey : 'invoice';
    state.activeTab = valid;
    gwTabs.forEach((btn) => {
      const active = btn.dataset.gwTab === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (panelInvoice) panelInvoice.hidden = valid !== 'invoice';
    if (panelListener) panelListener.hidden = valid !== 'listener';
    if (panelApi) panelApi.hidden = valid !== 'api';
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

  function formatFeeTierSummary(feeType, feeValue) {
    if (authApi.formatFeeRuleLabel) return authApi.formatFeeRuleLabel(feeType, feeValue);
    return feeType === 'percent' ? `${feeValue}%` : formatRupiah(feeValue);
  }

  /* Provider Mode & Cloudflare Worker API Helpers */
  function getSelectedProvider() {
    return gwProviderSelect?.value || 'static';
  }

  function isJagoProvider() {
    const p = getSelectedProvider();
    return p === 'jagobayar-test' || p === 'jagobayar-live';
  }

  function updateProviderUI() {
    const isJago = isJagoProvider();
    const isLive = getSelectedProvider() === 'jagobayar-live';
    const settings = getBillingSettings();
    const minVal = isJago ? Math.max(100, settings.minNominal) : settings.minNominal;
    if (staticQrisConfigBox) staticQrisConfigBox.hidden = isJago;
    if (checkJagoMeBtn) checkJagoMeBtn.hidden = !isJago;
    if (invAmountInput) invAmountInput.min = String(minVal);

    if (jagoWorkerStatus) {
      if (!isJago) {
        jagoWorkerStatus.hidden = true;
      } else {
        const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
        const caps = authApi.getGatewayCapabilities ? authApi.getGatewayCapabilities() : {};
        jagoWorkerStatus.hidden = false;
        if (!workerUrl) {
          jagoWorkerStatus.textContent = 'URL Cloudflare Worker belum disetel di firebase-config.js (ZEROIX_WORKER_URL).';
        } else if (isLive && !isPremium()) {
          jagoWorkerStatus.textContent = 'Mode Live JagoBayar hanya untuk Admin Utama atau Merchant Premium aktif.';
        } else if (isLive && caps.liveAvailable === false) {
          jagoWorkerStatus.textContent = 'Pastikan JAGOBAYAR_KEY_LIVE sudah terpasang di Secrets Cloudflare Worker.';
        } else {
          jagoWorkerStatus.textContent = `Terhubung via Cloudflare Worker (${isLive ? 'Mode Live' : 'Mode Sandbox Test'}).`;
        }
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
      throw new Error('Sesi login Google belum siap untuk memanggil Worker.');
    }
    const idToken = await state.user.getIdToken();
    const res = await fetch(`${workerUrl}${endpointPath}`, {
      method: options.method || 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {})
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok === false) {
      throw new Error(data?.error || `Worker HTTP ${res.status}`);
    }
    return data;
  }

  if (gwProviderSelect) {
    gwProviderSelect.addEventListener('change', () => {
      clearBoxFeedback(invoiceFeedback);
      updateProviderUI();
    });
  }

  if (checkJagoMeBtn) {
    checkJagoMeBtn.addEventListener('click', async () => {
      if (!state.user) return;
      const mode = getSelectedProvider() === 'jagobayar-live' ? 'live' : 'test';
      checkJagoMeBtn.disabled = true;
      checkJagoMeBtn.textContent = 'Memeriksa...';
      try {
        const res = await callWorkerApi(`/jagobayar/me?mode=${mode}`);
        const d = res.data || {};
        showBoxFeedback(
          invoiceFeedback,
          `JagoBayar (${res.mode}): ${d.merchant_name || d.project?.name || 'Terhubung'} · Metode ${d.pay_method || '-'} · QRIS Ready: ${d.qris_ready ? 'Ya' : 'Belum'}.`,
          'success'
        );
      } catch (err) {
        showBoxFeedback(invoiceFeedback, err.message || 'Gagal memeriksa koneksi JagoBayar.', 'error');
      } finally {
        checkJagoMeBtn.disabled = false;
        checkJagoMeBtn.textContent = 'Cek Status JagoBayar';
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

    if (isJagoProvider()) {
      if (summaryUnique) summaryUnique.textContent = useUnique ? 'Otomatis oleh JagoBayar' : 'Nonaktif (nominal pas)';
      if (summaryTotal) summaryTotal.textContent = base > 0 ? `${formatRupiah(base + fee)} (+ kode server)` : 'Rp0';
      return;
    }

    if (summaryUnique) summaryUnique.textContent = useUnique ? 'Otomatis 3 digit (101-999)' : 'Nonaktif (Rp0)';
    if (summaryTotal) summaryTotal.textContent = base > 0 ? formatRupiah(base + fee) + (useUnique ? ' + kode unik' : '') : 'Rp0';
  }

  /* QRIS Config Controls */
  if (fillSampleQrisBtn && staticQrisInput) {
    fillSampleQrisBtn.addEventListener('click', () => {
      staticQrisInput.value = SAMPLE_SANDBOX_QRIS;
      saveMerchantSettings({ staticQris: SAMPLE_SANDBOX_QRIS });
      if (qrisConfigStatus) qrisConfigStatus.textContent = 'Contoh QRIS Sandbox tersimpan (siap konversi dinamis).';
    });
  }

  if (saveQrisBtn && staticQrisInput) {
    saveQrisBtn.addEventListener('click', () => {
      const val = staticQrisInput.value.trim();
      const parsed = parseEmvTlv(val);
      if (!parsed || parsed[0]?.tag !== '00') {
        showBoxFeedback(invoiceFeedback, 'Format string QRIS tidak valid (harus string TLV EMVCo diawali 000201...).', 'error');
        return;
      }
      clearBoxFeedback(invoiceFeedback);
      saveMerchantSettings({ staticQris: val });
      if (qrisConfigStatus) qrisConfigStatus.textContent = 'QRIS statis toko Anda berhasil disimpan.';
      showBoxFeedback(invoiceFeedback, 'String QRIS statis tersimpan dan siap digunakan untuk tagihan dinamis.', 'success');
    });
  }

  /* Unique Code Picker (avoid collisions with active PENDING invoices) */
  function pickUniqueCode(baseAmountPlusFee, invoices) {
    const usedTotals = new Set(
      invoices
        .filter((inv) => inv.status === 'PENDING')
        .map((inv) => Number(inv.totalAmount))
    );
    for (let attempt = 0; attempt < 150; attempt += 1) {
      const code = Math.floor(101 + Math.random() * 899);
      if (!usedTotals.has(baseAmountPlusFee + code)) {
        return code;
      }
    }
    return Math.floor(101 + Math.random() * 899);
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
      latestQrisStatus.textContent = inv.status;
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
        ? 'Tagihan sudah lunas. QR otomatis dinonaktifkan.'
        : 'QR tidak tersedia. Buka Detail untuk halaman bayar / struk.';
      latestQrisCanvasWrap.appendChild(note);
    }
  }

  /* Invoice Creation */
  if (invoiceForm) {
    invoiceForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!state.user) return;

      const provider = getSelectedProvider();
      const orderRef = (invRefInput?.value || '').trim();
      if (orderRef.length < 2) {
        showBoxFeedback(invoiceFeedback, 'Referensi / Nama Order minimal 2 karakter.', 'error');
        invRefInput?.focus();
        return;
      }

      const billing = getBillingSettings();
      const baseAmount = parseInt(invAmountInput?.value || '0', 10);
      const minNominal = provider === 'static' ? billing.minNominal : Math.max(100, billing.minNominal);
      if (Number.isNaN(baseAmount) || baseAmount < minNominal) {
        showBoxFeedback(invoiceFeedback, `Nominal pokok minimal ${formatRupiah(minNominal)}.`, 'error');
        invAmountInput?.focus();
        return;
      }

      const invoices = loadInvoices();
      const pendingCount = invoices.filter((i) => i.status === 'PENDING').length;
      if (!isPremium() && billing.regularMaxPending > 0 && pendingCount >= billing.regularMaxPending) {
        showBoxFeedback(
          invoiceFeedback,
          `Merchant Reguler dibatasi maksimal ${billing.regularMaxPending} invoice PENDING. Lunasi atau bersihkan invoice lama, atau gunakan akun Role Premium.`,
          'error'
        );
        return;
      }

      const fee = getFeeForAmount(baseAmount);

      if (provider === 'jagobayar-test' || provider === 'jagobayar-live') {
        const mode = provider === 'jagobayar-live' ? 'live' : 'test';
        if (createInvoiceBtn) {
          createInvoiceBtn.disabled = true;
          createInvoiceBtn.textContent = 'Menghubungi JagoBayar...';
        }
        try {
          clearBoxFeedback(invoiceFeedback);
          const refSlug = orderRef.replace(/[^a-zA-Z0-9._:#/-]/g, '-').slice(0, 48);
          const uniqueRef = `${refSlug}-${String(Date.now()).slice(-4)}`;
          const res = await callWorkerApi('/jagobayar/orders', {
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
        } catch (err) {
          showBoxFeedback(invoiceFeedback, err.message || 'Gagal membuat order JagoBayar melalui Worker.', 'error');
        } finally {
          if (createInvoiceBtn) {
            createInvoiceBtn.disabled = false;
            createInvoiceBtn.textContent = 'Buat Tagihan QRIS Dinamis';
          }
        }
        return;
      }

      const qrisStr = (staticQrisInput?.value || '').trim();
      const parsedQris = parseEmvTlv(qrisStr);
      if (!parsedQris || parsedQris[0]?.tag !== '00') {
        showBoxFeedback(invoiceFeedback, 'Isi atau klik "Pakai Contoh Sandbox" pada String QRIS Statis terlebih dahulu.', 'error');
        staticQrisInput?.focus();
        return;
      }

      const uniqueCode = invUniqueCheck?.checked ? pickUniqueCode(baseAmount + fee, invoices) : 0;
      const totalAmount = baseAmount + fee + uniqueCode;
      const dynamicQris = convertStaticQrisToDynamic(qrisStr, totalAmount);

      if (!dynamicQris) {
        showBoxFeedback(invoiceFeedback, 'Gagal mengonversi string QRIS ke mode dinamis.', 'error');
        return;
      }

      clearBoxFeedback(invoiceFeedback);
      saveMerchantSettings({ staticQris: qrisStr });

      const now = Date.now();
      const newInv = {
        id: 'INV-' + String(Math.floor(100000 + Math.random() * 900000)),
        orderRef,
        channel: (invChannelInput?.value || 'QRIS').trim(),
        baseAmount,
        fee,
        uniqueCode,
        totalAmount,
        dynamicQris,
        status: 'PENDING',
        createdAt: now,
        expiresAt: now + billing.invoiceExpiryMinutes * 60 * 1000,
        paidAt: null,
        paidByListener: ''
      };

      invoices.unshift(newInv);
      saveInvoices(invoices);
      syncInvoiceToRtdb(newInv);
      renderInvoices();
      await renderLatestQrisPreview(newInv);
      openInvoiceModal(newInv, createInvoiceBtn);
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

  /* Listener Signal Matcher */
  function matchIncomingListenerPayment(incomingAmount, senderLabel) {
    const amountNum = Number(incomingAmount);
    const invoices = loadInvoices();
    const matchIndex = invoices.findIndex(
      (inv) => inv.status === 'PENDING' && Number(inv.totalAmount) === amountNum
    );

    if (matchIndex === -1) {
      pushListenerLog({
        at: Date.now(),
        matched: false,
        amount: amountNum,
        message: `Tidak ada invoice PENDING dengan nominal persis ${formatRupiah(amountNum)} (${senderLabel}).`
      });
      return { matched: false };
    }

    const updated = {
      ...invoices[matchIndex],
      status: 'PAID',
      paidAt: Date.now(),
      paidByListener: senderLabel
    };
    invoices[matchIndex] = updated;
    saveInvoices(invoices);
    syncInvoiceToRtdb(updated);
    renderInvoices();
    if (state.latestInvoiceId === updated.id) {
      renderLatestQrisPreview(updated);
    }

    const settings = loadMerchantSettings();
    const callbackNote = settings.callbackUrl
      ? ` -> Callback siap dikirim ke ${settings.callbackUrl}`
      : '';
    pushListenerLog({
      at: Date.now(),
      matched: true,
      amount: amountNum,
      message: `${updated.id} (${updated.orderRef}) ditandai PAID oleh ${senderLabel}${callbackNote}.`
    });
    return { matched: true, invoice: updated };
  }

  if (listenerSimForm) {
    listenerSimForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const amount = parseInt(listenerAmountInput?.value || '0', 10);
      if (Number.isNaN(amount) || amount < 1) {
        showBoxFeedback(listenerFeedback, 'Masukkan nominal masuk yang valid.', 'error');
        return;
      }
      const sender = (listenerSenderInput?.value || 'QRIS Listener').trim();
      const res = matchIncomingListenerPayment(amount, sender);
      if (res.matched) {
        showBoxFeedback(
          listenerFeedback,
          `Cocok! ${res.invoice.id} (${formatRupiah(res.invoice.totalAmount)}) otomatis berubah menjadi PAID.`,
          'success'
        );
      } else {
        showBoxFeedback(
          listenerFeedback,
          `Tidak ditemukan invoice PENDING bernominal ${formatRupiah(amount)}. Pastikan menyertakan 3 digit kode unik.`,
          'error'
        );
      }
    });
  }

  if (fillLatestPendingBtn) {
    fillLatestPendingBtn.addEventListener('click', () => {
      const pending = loadInvoices().find((inv) => inv.status === 'PENDING');
      if (!pending) {
        showBoxFeedback(listenerFeedback, 'Belum ada invoice berstatus PENDING untuk diisi.', 'error');
        return;
      }
      if (listenerAmountInput) listenerAmountInput.value = String(pending.totalAmount);
      clearBoxFeedback(listenerFeedback);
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
      // Fallback: ignore if clipboard blocked
    }
  }

  if (copyJagoWebhookBtn && jagoWebhookInput) {
    copyJagoWebhookBtn.addEventListener('click', () => copyTextToClipboard(jagoWebhookInput.value, copyJagoWebhookBtn));
  }
  if (copyListenerUrlBtn && listenerEndpointInput) {
    copyListenerUrlBtn.addEventListener('click', () => copyTextToClipboard(listenerEndpointInput.value, copyListenerUrlBtn));
  }
  if (copyApiKeyBtn && merchantApiKeyInput) {
    copyApiKeyBtn.addEventListener('click', () => copyTextToClipboard(merchantApiKeyInput.value, copyApiKeyBtn));
  }
  if (regenApiKeyBtn && merchantApiKeyInput) {
    regenApiKeyBtn.addEventListener('click', () => {
      const nextKey = generateApiKey();
      saveMerchantSettings({ apiKey: nextKey });
      merchantApiKeyInput.value = nextKey;
    });
  }
  if (saveCallbackBtn && merchantCallbackInput && callbackStatus) {
    saveCallbackBtn.addEventListener('click', () => {
      const urlVal = merchantCallbackInput.value.trim();
      if (urlVal && !/^https?:\/\/.+/.test(urlVal)) {
        callbackStatus.textContent = 'URL callback harus diawali http:// atau https://';
        return;
      }
      saveMerchantSettings({ callbackUrl: urlVal });
      callbackStatus.textContent = urlVal
        ? `URL callback disimpan: ${urlVal}`
        : 'URL callback dikosongkan.';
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
      statusBadge.textContent = inv.status;

      meta.append(idBadge, statusBadge);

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
      viewBtn.textContent = 'Lihat QRIS';
      viewBtn.addEventListener('click', () => openInvoiceModal(inv, viewBtn));
      actions.appendChild(viewBtn);

      if (inv.status === 'PENDING' && inv.provider === 'jagobayar' && inv.jagoOrderId) {
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-mini';
        checkBtn.textContent = 'Cek Status';
        checkBtn.addEventListener('click', async () => {
          checkBtn.disabled = true;
          checkBtn.textContent = 'Cek...';
          try {
            const res = await callWorkerApi(`/jagobayar/orders/${encodeURIComponent(inv.jagoOrderId)}?mode=${inv.mode || 'test'}`);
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
          } catch (err) {
            showBoxFeedback(invoiceFeedback, err.message || 'Gagal cek status JagoBayar.', 'error');
          } finally {
            checkBtn.disabled = false;
            checkBtn.textContent = 'Cek Status';
          }
        });
        actions.appendChild(checkBtn);

        if (inv.mode === 'test') {
          const simBtn = document.createElement('button');
          simBtn.type = 'button';
          simBtn.className = 'btn-mini';
          simBtn.textContent = 'Simulasi Lunas';
          simBtn.addEventListener('click', async () => {
            simBtn.disabled = true;
            try {
              const res = await callWorkerApi(`/jagobayar/orders/${encodeURIComponent(inv.jagoOrderId)}/simulate`, { method: 'POST' });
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
            } catch (err) {
              showBoxFeedback(invoiceFeedback, err.message || 'Simulasi Sandbox gagal.', 'error');
            } finally {
              simBtn.disabled = false;
            }
          });
          actions.appendChild(simBtn);
        }
      } else if (inv.status === 'PENDING') {
        const markPaidBtn = document.createElement('button');
        markPaidBtn.type = 'button';
        markPaidBtn.className = 'btn-mini';
        markPaidBtn.textContent = 'Simulasi Lunas';
        markPaidBtn.addEventListener('click', () => {
          matchIncomingListenerPayment(inv.totalAmount, 'Simulasi Manual Dashboard');
        });
        actions.appendChild(markPaidBtn);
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

  if (clearInvoicesBtn) {
    clearInvoicesBtn.addEventListener('click', () => {
      saveInvoices([]);
      clearInvoicesInRtdb();
      state.latestInvoiceId = null;
      renderLatestQrisPreview(null);
      renderInvoices();
    });
  }

  /* Accessible Modal for Dynamic QRIS Detail */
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
    amountTitle.textContent = `Bayar Tepat: ${formatRupiah(inv.totalAmount)}`;

    const subInfo = document.createElement('p');
    subInfo.className = 'history-sub';
    subInfo.textContent = `Order: ${inv.orderRef} · Kode Unik: ${inv.uniqueCode}`;

    qrBox.append(statusBadge, qrWrap, amountTitle, subInfo);
    invoiceModalBody.append(qrBox);

    if (inv.checkoutUrl || inv.receiptUrl) {
      const linkRow = document.createElement('div');
      linkRow.style.display = 'flex';
      linkRow.style.gap = '8px';
      linkRow.style.flexWrap = 'wrap';
      if (inv.checkoutUrl) {
        const payLink = document.createElement('a');
        payLink.href = inv.checkoutUrl;
        payLink.target = '_blank';
        payLink.rel = 'noopener noreferrer';
        payLink.className = 'btn btn-primary';
        payLink.textContent = inv.status === 'PAID' ? 'Buka Halaman Struk' : 'Buka Halaman Bayar JagoBayar';
        linkRow.appendChild(payLink);
      }
      if (inv.receiptUrl) {
        const rcptLink = document.createElement('a');
        rcptLink.href = inv.receiptUrl;
        rcptLink.target = '_blank';
        rcptLink.rel = 'noopener noreferrer';
        rcptLink.className = 'btn btn-secondary';
        rcptLink.textContent = 'Lihat Bukti Struk';
        linkRow.appendChild(rcptLink);
      }
      invoiceModalBody.append(linkRow);
    }

    if (inv.dynamicQris) {
      const payloadLabel = document.createElement('span');
      payloadLabel.className = 'field-label';
      payloadLabel.textContent = 'String QRIS Dinamis (Tag 54 + CRC16):';

      const payloadCode = document.createElement('pre');
      payloadCode.className = 'code-block';
      payloadCode.textContent = inv.dynamicQris;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-secondary btn-full';
      copyBtn.textContent = 'Salin String QRIS Dinamis';
      copyBtn.addEventListener('click', () => copyTextToClipboard(inv.dynamicQris, copyBtn));

      invoiceModalBody.append(payloadLabel, payloadCode, copyBtn);
      openModal(invoiceModal, triggerEl);
      await renderQrCodeInto(qrWrap, inv.dynamicQris);
    } else {
      const note = document.createElement('p');
      note.className = 'promo-hint';
      note.style.margin = '0';
      note.textContent = inv.status === 'PAID'
        ? `Lunas${inv.paidByListener ? ` oleh ${inv.paidByListener}` : ''}. QR dinamis otomatis dihapus.`
        : 'String QRIS dinamis tidak lagi tersedia untuk status ini.';
      qrWrap.replaceChildren(note);
      openModal(invoiceModal, triggerEl);
    }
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
    if (event.key === 'Escape') closeModal(invoiceModal);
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

    if (premiumBanner && premiumBannerTitle && premiumBannerDesc) {
      const billing = getBillingSettings();
      const premRule = formatFeeTierSummary(billing.premiumFeeType, billing.premiumFeeValue);
      const regRule = formatFeeTierSummary(billing.regularFeeType, billing.regularFeeValue);
      const quotaText = billing.regularMaxPending === 0 ? 'tanpa batas' : `maksimal ${billing.regularMaxPending} invoice PENDING`;
      premiumBanner.classList.toggle('is-standard', !premiumActive);
      if (premiumActive) {
        premiumBannerTitle.textContent = isAdmin ? 'Status: Administrator Utama (Merchant Premium Aktif)' : 'Status: Merchant Premium Aktif';
        premiumBannerDesc.textContent = `Biaya layanan gateway ${premRule} per invoice, berlaku ${billing.invoiceExpiryMinutes} menit, kuota tagihan PENDING tanpa batas.`;
      } else if (isExpired) {
        premiumBannerTitle.textContent = 'Status Akun: Merchant Reguler (Masa Premium Berakhir)';
        premiumBannerDesc.textContent = `Timer masa aktif Premium habis. Tarif Reguler (${regRule} per invoice, ${quotaText}) berlaku hingga diperpanjang admin.`;
      } else {
        premiumBannerTitle.textContent = 'Status Akun: Merchant Reguler';
        premiumBannerDesc.textContent = `Biaya layanan ${regRule} per invoice (${quotaText}, berlaku ${billing.invoiceExpiryMinutes} menit). Merchant Premium mendapat tarif ${premRule}.`;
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
      if (!settings.apiKey) {
        settings.apiKey = generateApiKey();
        saveMerchantSettings({ apiKey: settings.apiKey });
      }
      if (staticQrisInput && settings.staticQris) {
        staticQrisInput.value = settings.staticQris;
        if (qrisConfigStatus) qrisConfigStatus.textContent = 'QRIS statis tersimpan dari sesi sebelumnya.';
      }
      if (merchantApiKeyInput) merchantApiKeyInput.value = settings.apiKey;
      if (merchantCallbackInput && settings.callbackUrl) merchantCallbackInput.value = settings.callbackUrl;

      const origin = window.location.origin && window.location.origin !== 'null'
        ? window.location.origin
        : 'https://zeroix-topup.vercel.app';
      const workerBase = (authApi.getWorkerUrl ? authApi.getWorkerUrl() : '') || '';
      if (jagoWebhookInput) {
        jagoWebhookInput.value = workerBase
          ? `${workerBase}/jagobayar/webhook`
          : 'Isi ZEROIX_WORKER_URL di firebase-config.js untuk mengaktifkan URL Webhook';
      }
      if (listenerEndpointInput) {
        listenerEndpointInput.value = workerBase
          ? `${workerBase}/qris-webhook`
          : `${origin}/api/qris-webhook`;
      }

      if (listenerPayloadSample) {
        listenerPayloadSample.textContent = JSON.stringify({
          secret: 'QRIS_LISTENER_SECRET',
          merchantUid: user.uid,
          amount: 26147,
          sender: 'DANA / QRIS',
          rawText: 'Dana masuk QRIS Rp26.147'
        }, null, 2);
      }

      if (merchantWebhookSample) {
        merchantWebhookSample.textContent = JSON.stringify({
          event: 'invoice.paid',
          invoiceId: 'INV-123456',
          orderRef: 'ORDER-MLBB-01',
          totalAmount: 26147,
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
    }

    const invoices = loadInvoices();
    renderInvoices();
    renderListenerLogs();
    renderLatestQrisPreview(invoices[0] || null);
    updateProviderUI();
    updateCountdownUI();
  }

  if (signoutBtn) {
    signoutBtn.addEventListener('click', async () => {
      signoutBtn.disabled = true;
      await authApi.signOutGoogle();
      window.location.replace('login.html');
    });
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
        authGateDesc.textContent = 'Dashboard Zeroix Gateway hanya dapat diakses setelah Anda masuk dengan akun Google.';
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
  });

  window.addEventListener('pagehide', () => {
    if (state.timerInterval) {
      window.clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  });
})();
