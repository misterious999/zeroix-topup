(() => {
  'use strict';

  const authApi = window.ZeroixAuth;
  if (!authApi) return;

  const adminGate = document.getElementById('admin-auth-gate');
  const adminGateTitle = document.getElementById('admin-gate-title');
  const adminGateDesc = document.getElementById('admin-gate-desc');
  const adminGateActions = document.getElementById('admin-gate-actions');
  const adminGatePrimary = document.getElementById('admin-gate-primary');
  const adminWorkspace = document.getElementById('admin-workspace');

  const adminAvatarImg = document.getElementById('admin-avatar-img');
  const adminAvatarInitials = document.getElementById('admin-avatar-initials');
  const adminName = document.getElementById('admin-name');
  const adminEmail = document.getElementById('admin-email');
  const adminSignoutBtn = document.getElementById('admin-signout-btn');

  const addPremiumForm = document.getElementById('add-premium-form');
  const premiumEmailInput = document.getElementById('premium-email-input');
  const premiumDaysInput = document.getElementById('premium-days-input');
  const durationChips = document.querySelectorAll('.duration-chip[data-days]');
  const premiumExpiryPreview = document.getElementById('premium-expiry-preview');
  const premiumNoteInput = document.getElementById('premium-note-input');
  const adminFormFeedback = document.getElementById('admin-form-feedback');
  const addPremiumBtn = document.getElementById('add-premium-btn');

  const premiumCountPill = document.getElementById('premium-count-pill');
  const refreshPremiumBtn = document.getElementById('refresh-premium-btn');
  const retryPremiumBtn = document.getElementById('retry-premium-btn');
  const premiumSearch = document.getElementById('premium-search');
  const premiumLoading = document.getElementById('premium-loading');
  const premiumError = document.getElementById('premium-error');
  const premiumErrorMsg = document.getElementById('premium-error-msg');
  const premiumEmpty = document.getElementById('premium-empty');
  const premiumList = document.getElementById('premium-list');

  const billingForm = document.getElementById('billing-settings-form');
  const cfgRegularFeeType = document.getElementById('cfg-regular-fee-type');
  const cfgRegularFeeValue = document.getElementById('cfg-regular-fee-value');
  const cfgPremiumFeeType = document.getElementById('cfg-premium-fee-type');
  const cfgPremiumFeeValue = document.getElementById('cfg-premium-fee-value');
  const cfgRegularWdFee = document.getElementById('cfg-regular-wd-fee');
  const cfgPremiumWdFee = document.getElementById('cfg-premium-wd-fee');
  const cfgRegularMaxPending = document.getElementById('cfg-regular-max-pending');
  const cfgExpiryMinutes = document.getElementById('cfg-expiry-minutes');
  const cfgMinNominal = document.getElementById('cfg-min-nominal');
  const cfgPremPrice7 = document.getElementById('cfg-prem-price-7');
  const cfgPremPrice30 = document.getElementById('cfg-prem-price-30');
  const cfgPremPrice90 = document.getElementById('cfg-prem-price-90');
  const billingPreviewText = document.getElementById('billing-preview-text');
  const billingFeedback = document.getElementById('billing-form-feedback');
  const saveBillingBtn = document.getElementById('save-billing-btn');
  const resetBillingBtn = document.getElementById('reset-billing-btn');

  const adminWdCountPill = document.getElementById('admin-wd-count-pill');
  const refreshAdminWdBtn = document.getElementById('refresh-admin-wd-btn');
  const adminWdFilterBtns = document.querySelectorAll('.wd-filter[data-wd-filter]');
  const adminWdNoteInput = document.getElementById('admin-wd-note-input');
  const adminWdFeedback = document.getElementById('admin-wd-feedback');
  const adminWdLoading = document.getElementById('admin-wd-loading');
  const adminWdEmpty = document.getElementById('admin-wd-empty');
  const adminWdList = document.getElementById('admin-wd-list');

  const broadcastForm = document.getElementById('broadcast-form');
  const broadcastTitleInput = document.getElementById('broadcast-title-input');
  const broadcastLevelSelect = document.getElementById('broadcast-level-select');
  const broadcastDurationSelect = document.getElementById('broadcast-duration-select');
  const broadcastMessageInput = document.getElementById('broadcast-message-input');
  const broadcastCharCount = document.getElementById('broadcast-char-count');
  const broadcastFormFeedback = document.getElementById('broadcast-form-feedback');
  const sendBroadcastBtn = document.getElementById('send-broadcast-btn');
  const broadcastCountPill = document.getElementById('broadcast-count-pill');
  const refreshBroadcastBtn = document.getElementById('refresh-broadcast-btn');
  const broadcastFeedback = document.getElementById('broadcast-feedback');
  const broadcastLoading = document.getElementById('broadcast-loading');
  const broadcastEmpty = document.getElementById('broadcast-empty');
  const broadcastList = document.getElementById('broadcast-list');

  const admKpiMembers = document.getElementById('adm-kpi-members');
  const admKpiPremSub = document.getElementById('adm-kpi-prem-sub');
  const admKpiTodayVol = document.getElementById('adm-kpi-today-vol');
  const admKpiTotalVol = document.getElementById('adm-kpi-total-vol');
  const admKpiFees = document.getElementById('adm-kpi-fees');
  const admKpiTxSub = document.getElementById('adm-kpi-tx-sub');
  const admKpiWdPending = document.getElementById('adm-kpi-wd-pending');
  const admKpiTgSub = document.getElementById('adm-kpi-tg-sub');
  const admMaintBadge = document.getElementById('adm-maint-badge');
  const admMaintBadgeText = document.getElementById('adm-maint-badge-text');
  const admMaintMsgInput = document.getElementById('adm-maint-msg');
  const admMaintOnBtn = document.getElementById('adm-maint-on-btn');
  const admMaintOffBtn = document.getElementById('adm-maint-off-btn');
  const admMaintFeedback = document.getElementById('adm-maint-feedback');
  const adminMembersCountPill = document.getElementById('admin-members-count-pill');
  const refreshAdminMembersBtn = document.getElementById('refresh-admin-members-btn');
  const adminMemberSearch = document.getElementById('admin-member-search');
  const adminMembersFeedback = document.getElementById('admin-members-feedback');
  const adminMembersLoading = document.getElementById('admin-members-loading');
  const adminMembersEmpty = document.getElementById('admin-members-empty');
  const adminMembersList = document.getElementById('admin-members-list');

  const adminAuditCountPill = document.getElementById('admin-audit-count-pill');
  const refreshAdminAuditBtn = document.getElementById('refresh-admin-audit-btn');
  const adminAuditLoading = document.getElementById('admin-audit-loading');
  const adminAuditEmpty = document.getElementById('admin-audit-empty');
  const adminAuditList = document.getElementById('admin-audit-list');

  const admAccModal = document.getElementById('admin-account-modal');
  const admAccModalSub = document.getElementById('adm-acc-modal-sub');
  const admAccCloseBtn = document.getElementById('adm-acc-close-btn');
  const admAccFooterCloseBtn = document.getElementById('adm-acc-footer-close-btn');
  const admAccLoading = document.getElementById('adm-acc-loading');
  const admAccError = document.getElementById('adm-acc-error');
  const admAccContent = document.getElementById('adm-acc-content');
  const admAccName = document.getElementById('adm-acc-name');
  const admAccRoleBadge = document.getElementById('adm-acc-role-badge');
  const admAccMeta = document.getElementById('adm-acc-meta');
  const admAccBotMeta = document.getElementById('adm-acc-bot-meta');
  const admAccRefreshBtn = document.getElementById('adm-acc-refresh-btn');
  const admAccTotalIn = document.getElementById('adm-acc-total-in');
  const admAccAvailable = document.getElementById('adm-acc-available');
  const admAccToday = document.getElementById('adm-acc-today');
  const admAccWithdrawn = document.getElementById('adm-acc-withdrawn');
  const admAccTabInv = document.getElementById('adm-acc-tab-inv');
  const admAccTabWd = document.getElementById('adm-acc-tab-wd');
  const admAccInvTools = document.getElementById('adm-acc-inv-tools');
  const admAccFilterBtns = document.querySelectorAll('.adm-acc-filter[data-acc-filter]');
  const admAccExportCsvBtn = document.getElementById('adm-acc-export-csv-btn');
  const admAccEmpty = document.getElementById('adm-acc-empty');
  const admAccHistoryList = document.getElementById('adm-acc-history-list');

  let currentAdminUser = null;
  let cachedRecords = [];
  let cachedWithdrawals = [];
  let cachedBroadcasts = [];
  let cachedMembers = [];
  let activeAccountDetail = null;
  let activeAccountTab = 'invoices';
  let activeAccountInvFilter = 'all';
  let wdFilter = 'all';
  let isMutating = false;
  let isBroadcastMutating = false;
  let isMaintMutating = false;
  let pendingDeleteKey = '';
  let pendingDeleteBroadcastId = '';
  let pendingWdAction = null;
  let countdownInterval = null;

  function getSelectedDays() {
    const raw = parseInt(premiumDaysInput?.value || '30', 10);
    if (Number.isNaN(raw) || raw < 1) return 0;
    return Math.min(3650, raw);
  }

  function updateDurationUI() {
    const days = getSelectedDays();
    durationChips.forEach((chip) => {
      chip.classList.toggle('is-active', Number(chip.dataset.days) === days);
    });
    if (premiumExpiryPreview) {
      if (days < 1) {
        premiumExpiryPreview.textContent = 'Masukkan minimal 1 hari durasi aktif.';
      } else {
        const expDate = new Date(Date.now() + days * 86400000);
        premiumExpiryPreview.textContent = `Berakhir pada: ${expDate.toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })}`;
      }
    }
  }

  durationChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      if (premiumDaysInput) {
        premiumDaysInput.value = chip.dataset.days || '30';
        updateDurationUI();
      }
    });
  });

  if (premiumDaysInput) {
    premiumDaysInput.addEventListener('input', updateDurationUI);
  }

  function showFormFeedback(message, type) {
    if (!adminFormFeedback) return;
    adminFormFeedback.textContent = message;
    adminFormFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    adminFormFeedback.hidden = false;
  }

  function clearFormFeedback() {
    if (!adminFormFeedback) return;
    adminFormFeedback.hidden = true;
    adminFormFeedback.textContent = '';
  }

  function showBillingFeedback(message, type) {
    if (!billingFeedback) return;
    billingFeedback.textContent = message;
    billingFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    billingFeedback.hidden = false;
  }

  function readBillingFormValues() {
    return authApi.normalizeGatewaySettings({
      regularFeeType: cfgRegularFeeType?.value || 'fixed',
      regularFeeValue: cfgRegularFeeValue?.value,
      premiumFeeType: cfgPremiumFeeType?.value || 'fixed',
      premiumFeeValue: cfgPremiumFeeValue?.value,
      regularWithdrawFee: cfgRegularWdFee?.value,
      premiumWithdrawFee: cfgPremiumWdFee?.value,
      regularMaxPending: cfgRegularMaxPending?.value,
      invoiceExpiryMinutes: cfgExpiryMinutes?.value,
      minNominal: cfgMinNominal?.value,
      premiumPrice7d: cfgPremPrice7?.value,
      premiumPrice30d: cfgPremPrice30?.value,
      premiumPrice90d: cfgPremPrice90?.value
    });
  }

  function updateBillingPreview() {
    if (!billingPreviewText) return;
    const s = readBillingFormValues();
    const sampleBase = 50000;
    const regFee = authApi.calculateFeeAmount(sampleBase, s.regularFeeType, s.regularFeeValue);
    const premFee = authApi.calculateFeeAmount(sampleBase, s.premiumFeeType, s.premiumFeeValue);
    const regTotal = sampleBase + regFee;
    const premTotal = sampleBase + premFee;
    const quotaText = s.regularMaxPending === 0 ? 'Tanpa batas' : `${s.regularMaxPending} PENDING`;
    const regWdText = s.regularWithdrawFee > 0 ? `Rp${s.regularWithdrawFee.toLocaleString('id-ID')}` : 'Gratis';
    const premWdText = s.premiumWithdrawFee > 0 ? `Rp${s.premiumWithdrawFee.toLocaleString('id-ID')}` : 'Rp0 (Gratis)';
    billingPreviewText.textContent =
      `Invoice Reguler: +Rp${regFee.toLocaleString('id-ID')} (Total Rp${regTotal.toLocaleString('id-ID')}, kuota ${quotaText}) · ` +
      `Invoice Premium: +Rp${premFee.toLocaleString('id-ID')} (Total Rp${premTotal.toLocaleString('id-ID')}) · ` +
      `Admin Tarik E-Wallet: Biasa ${regWdText}, Premium ${premWdText} · ` +
      `Berlaku ${s.invoiceExpiryMinutes} menit · Min. Rp${s.minNominal.toLocaleString('id-ID')}`;
  }

  function populateBillingForm(settings) {
    const s = authApi.normalizeGatewaySettings(settings);
    if (cfgRegularFeeType) cfgRegularFeeType.value = s.regularFeeType;
    if (cfgRegularFeeValue) cfgRegularFeeValue.value = String(s.regularFeeValue);
    if (cfgPremiumFeeType) cfgPremiumFeeType.value = s.premiumFeeType;
    if (cfgPremiumFeeValue) cfgPremiumFeeValue.value = String(s.premiumFeeValue);
    if (cfgRegularWdFee) cfgRegularWdFee.value = String(s.regularWithdrawFee);
    if (cfgPremiumWdFee) cfgPremiumWdFee.value = String(s.premiumWithdrawFee);
    if (cfgRegularMaxPending) cfgRegularMaxPending.value = String(s.regularMaxPending);
    if (cfgExpiryMinutes) cfgExpiryMinutes.value = String(s.invoiceExpiryMinutes);
    if (cfgMinNominal) cfgMinNominal.value = String(s.minNominal);
    if (cfgPremPrice7) cfgPremPrice7.value = String(s.premiumPrice7d);
    if (cfgPremPrice30) cfgPremPrice30.value = String(s.premiumPrice30d);
    if (cfgPremPrice90) cfgPremPrice90.value = String(s.premiumPrice90d);
    updateBillingPreview();
  }

  [
    cfgRegularFeeType, cfgRegularFeeValue,
    cfgPremiumFeeType, cfgPremiumFeeValue,
    cfgRegularWdFee, cfgPremiumWdFee,
    cfgRegularMaxPending, cfgExpiryMinutes, cfgMinNominal,
    cfgPremPrice7, cfgPremPrice30, cfgPremPrice90
  ].forEach((el) => {
    el?.addEventListener('input', updateBillingPreview);
    el?.addEventListener('change', updateBillingPreview);
  });

  if (resetBillingBtn) {
    resetBillingBtn.addEventListener('click', () => {
      populateBillingForm(authApi.defaultGatewaySettings);
      if (billingFeedback) billingFeedback.hidden = true;
    });
  }

  async function loadBillingSettingsForm() {
    if (!currentAdminUser) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) {
      const res = await authApi.loadGatewaySettings(currentAdminUser);
      populateBillingForm(res.settings);
      return;
    }
    try {
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/settings`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && data.settings) {
        authApi.setGatewaySettingsLocal(data.settings);
        populateBillingForm(data.settings);
        return;
      }
    } catch {
      // fallback ke sesi cache
    }
    const res = await authApi.loadGatewaySettings(currentAdminUser);
    populateBillingForm(res.settings);
  }

  if (billingForm) {
    billingForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!currentAdminUser || isMutating) return;

      const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
      if (!workerUrl) {
        showBillingFeedback('URL Cloudflare Worker belum dikonfigurasi.', 'error');
        return;
      }

      const s = readBillingFormValues();
      const payload = {
        ...s,
        updatedAt: Date.now(),
        updatedBy: currentAdminUser.email || authApi.adminEmail
      };

      if (billingFeedback) billingFeedback.hidden = true;
      isMutating = true;
      if (saveBillingBtn) {
        saveBillingBtn.disabled = true;
        saveBillingBtn.textContent = 'Menyimpan Pengaturan...';
      }

      try {
        const token = await currentAdminUser.getIdToken();
        const res = await fetch(`${workerUrl}/gateway/admin/settings`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok) {
          showBillingFeedback(`Gagal menyimpan aturan tagihan: ${data?.error || `HTTP ${res.status}`}.`, 'error');
          return;
        }
        const saved = data.settings || payload;
        authApi.setGatewaySettingsLocal(saved);
        populateBillingForm(saved);
        showBillingFeedback('Pengaturan tagihan per invoice berhasil disimpan dan langsung berlaku untuk semua merchant.', 'success');
        loadAdminAuditLogs();
      } catch {
        showBillingFeedback('Gagal terhubung ke server saat menyimpan pengaturan tagihan.', 'error');
      } finally {
        isMutating = false;
        if (saveBillingBtn) {
          saveBillingBtn.disabled = false;
          saveBillingBtn.textContent = 'Simpan Pengaturan Tagihan';
        }
      }
    });
  }

  function setListViewState(mode, errorText) {
    if (premiumLoading) premiumLoading.hidden = mode !== 'loading';
    if (premiumError) premiumError.hidden = mode !== 'error';
    if (premiumEmpty) premiumEmpty.hidden = mode !== 'empty';
    if (premiumList) premiumList.hidden = mode !== 'list';
    if (mode === 'error' && premiumErrorMsg) {
      premiumErrorMsg.textContent = errorText || 'Gagal memuat daftar akun Premium.';
    }
  }

  async function getAuthQuery() {
    if (!currentAdminUser || typeof currentAdminUser.getIdToken !== 'function') return '';
    const token = await currentAdminUser.getIdToken();
    return token ? `?auth=${encodeURIComponent(token)}` : '';
  }

  function renderPremiumList() {
    if (!premiumList || !premiumCountPill) return;
    const query = (premiumSearch?.value || '').trim().toLowerCase();

    premiumCountPill.textContent = `${cachedRecords.length} akun`;

    const filtered = cachedRecords.filter((item) => {
      if (!query) return true;
      return (
        String(item.email || '').toLowerCase().includes(query) ||
        String(item.note || '').toLowerCase().includes(query)
      );
    });

    premiumList.replaceChildren();
    if (filtered.length === 0) {
      setListViewState('empty');
      return;
    }

    filtered.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'admin-item';

      const info = document.createElement('div');
      const emailEl = document.createElement('p');
      emailEl.className = 'admin-item-email';
      emailEl.textContent = item.email;

      const metaEl = document.createElement('p');
      metaEl.className = 'admin-item-meta';
      const dateStr = item.addedAt
        ? new Date(Number(item.addedAt)).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
        : '-';
      const expStr = item.expiresAt
        ? ` · Berakhir ${new Date(Number(item.expiresAt)).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}`
        : '';
      metaEl.textContent = item.note
        ? `${item.note} · Ditambahkan ${dateStr}${expStr}`
        : `Ditambahkan ${dateStr}${expStr}`;

      const timerPill = document.createElement('span');
      const countdown = authApi.formatRemainingCountdown(item.expiresAt);
      timerPill.className = `timer-pill${countdown.expired ? ' is-expired' : ''}`;
      if (item.expiresAt) {
        timerPill.dataset.expiresAt = String(item.expiresAt);
      }
      timerPill.textContent = countdown.text;

      info.append(emailEl, metaEl, timerPill);

      const actions = document.createElement('div');
      actions.className = 'admin-item-actions';

      if (pendingDeleteKey === item.key) {
        const confirmBtn = document.createElement('button');
        confirmBtn.type = 'button';
        confirmBtn.className = 'btn-danger-mini';
        confirmBtn.textContent = 'Konfirmasi Hapus';
        confirmBtn.disabled = isMutating;
        confirmBtn.addEventListener('click', () => deletePremiumAccount(item.key, item.email));

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-mini';
        cancelBtn.textContent = 'Batal';
        cancelBtn.disabled = isMutating;
        cancelBtn.addEventListener('click', () => {
          pendingDeleteKey = '';
          renderPremiumList();
        });

        actions.append(confirmBtn, cancelBtn);
      } else {
        const extendBtn = document.createElement('button');
        extendBtn.type = 'button';
        extendBtn.className = 'btn-mini';
        extendBtn.textContent = '+30 Hari';
        extendBtn.disabled = isMutating;
        extendBtn.addEventListener('click', () => extendPremiumAccount(item, 30));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn-danger-mini';
        delBtn.textContent = 'Hapus Role';
        delBtn.addEventListener('click', () => {
          pendingDeleteKey = item.key;
          renderPremiumList();
        });
        actions.append(extendBtn, delBtn);
      }

      li.append(info, actions);
      premiumList.appendChild(li);
    });

    setListViewState('list');
  }

  async function loadPremiumAccounts() {
    if (!currentAdminUser) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) {
      setListViewState('error', 'URL Cloudflare Worker belum dikonfigurasi.');
      return;
    }
    setListViewState('loading');
    try {
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/premium`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setListViewState('error', `Gagal membaca data Premium: ${data?.error || `HTTP ${res.status}`}.`);
        return;
      }

      cachedRecords = Array.isArray(data.records)
        ? data.records.filter((item) => item && item.email)
        : [];
      renderPremiumList();
    } catch {
      setListViewState('error', 'Koneksi ke server gagal. Periksa jaringan Anda.');
    }
  }

  async function extendPremiumAccount(item, addDays) {
    if (!currentAdminUser || isMutating) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) return;
    isMutating = true;
    clearFormFeedback();
    try {
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/premium/${encodeURIComponent(item.key)}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({ addDays })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        showFormFeedback(`Gagal memperpanjang ${item.email}: ${data?.error || `HTTP ${res.status}`}.`, 'error');
        return;
      }
      showFormFeedback(`Durasi Premium ${item.email} ditambah ${addDays} hari.`, 'success');
      await Promise.all([loadPremiumAccounts(), loadAdminAuditLogs()]);
    } catch {
      showFormFeedback('Gagal memperpanjang durasi karena gangguan jaringan.', 'error');
    } finally {
      isMutating = false;
      renderPremiumList();
    }
  }

  async function deletePremiumAccount(emailKey, emailLabel) {
    if (!currentAdminUser || isMutating) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) return;
    isMutating = true;
    clearFormFeedback();
    try {
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/premium/${encodeURIComponent(emailKey)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json'
        }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        showFormFeedback(`Gagal menghapus ${emailLabel}: ${data?.error || `HTTP ${res.status}`}.`, 'error');
        return;
      }
      pendingDeleteKey = '';
      showFormFeedback(`Role Premium untuk ${emailLabel} telah dihapus.`, 'success');
      await Promise.all([loadPremiumAccounts(), loadAdminAuditLogs()]);
    } catch {
      showFormFeedback('Gagal menghapus akun karena gangguan jaringan.', 'error');
    } finally {
      isMutating = false;
      renderPremiumList();
    }
  }

  if (addPremiumForm) {
    addPremiumForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!currentAdminUser || isMutating) return;

      const rawEmail = authApi.normalizeEmail(premiumEmailInput?.value || '');
      const note = (premiumNoteInput?.value || '').trim();
      const durationDays = getSelectedDays();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
        showFormFeedback('Masukkan alamat email Google yang valid.', 'error');
        premiumEmailInput?.focus();
        return;
      }

      if (durationDays < 1) {
        showFormFeedback('Durasi aktif Premium minimal 1 hari.', 'error');
        premiumDaysInput?.focus();
        return;
      }

      if (rawEmail === authApi.adminEmail) {
        showFormFeedback('Akun administrator utama sudah memiliki hak akses penuh dan Premium secara otomatis.', 'error');
        return;
      }

      const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
      if (!workerUrl) {
        showFormFeedback('URL Cloudflare Worker belum dikonfigurasi.', 'error');
        return;
      }

      clearFormFeedback();
      isMutating = true;
      if (addPremiumBtn) {
        addPremiumBtn.disabled = true;
        addPremiumBtn.textContent = 'Menyimpan...';
      }

      try {
        const token = await currentAdminUser.getIdToken();
        const res = await fetch(`${workerUrl}/gateway/admin/premium`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            email: rawEmail,
            note,
            durationDays
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok) {
          showFormFeedback(`Gagal menambahkan role Premium: ${data?.error || `HTTP ${res.status}`}.`, 'error');
          return;
        }

        addPremiumForm.reset();
        if (premiumDaysInput) premiumDaysInput.value = '30';
        updateDurationUI();
        showFormFeedback(`Akun ${rawEmail} ditandai sebagai Akun Premium selama ${durationDays} hari.`, 'success');
        await Promise.all([loadPremiumAccounts(), loadAdminAuditLogs()]);
      } catch {
        showFormFeedback('Gagal menghubungi server saat menyimpan akun Premium.', 'error');
      } finally {
        isMutating = false;
        if (addPremiumBtn) {
          addPremiumBtn.disabled = false;
          addPremiumBtn.textContent = 'Tambahkan Role Premium';
        }
        renderPremiumList();
      }
    });
  }

  if (premiumSearch) {
    premiumSearch.addEventListener('input', renderPremiumList);
  }
  if (refreshPremiumBtn) {
    refreshPremiumBtn.addEventListener('click', loadPremiumAccounts);
  }
  if (retryPremiumBtn) {
    retryPremiumBtn.addEventListener('click', loadPremiumAccounts);
  }

  if (adminSignoutBtn) {
    adminSignoutBtn.addEventListener('click', async () => {
      adminSignoutBtn.disabled = true;
      await authApi.signOutGoogle();
      window.location.replace('login.html');
    });
  }

  function renderAdminHeader(user) {
    const displayName = user.displayName || 'Administrator Utama';
    const initialChar = (displayName.trim()[0] || 'A').toUpperCase();
    if (adminName) adminName.textContent = displayName;
    if (adminEmail) adminEmail.textContent = user.email || authApi.adminEmail;

    if (user.photoURL && adminAvatarImg && adminAvatarInitials) {
      adminAvatarImg.src = user.photoURL;
      adminAvatarImg.hidden = false;
      adminAvatarInitials.hidden = true;
      adminAvatarImg.onerror = () => {
        adminAvatarImg.hidden = true;
        adminAvatarInitials.hidden = false;
        adminAvatarInitials.textContent = initialChar;
      };
    } else if (adminAvatarImg && adminAvatarInitials) {
      adminAvatarImg.hidden = true;
      adminAvatarInitials.hidden = false;
      adminAvatarInitials.textContent = initialChar;
    }
  }

  /* Kelola Penarikan Saldo E-Wallet Merchant */
  function showAdminWdFeedback(message, type) {
    if (!adminWdFeedback) return;
    adminWdFeedback.textContent = message;
    adminWdFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    adminWdFeedback.hidden = false;
  }

  function renderAdminWithdrawals() {
    if (!adminWdList || !adminWdEmpty || !adminWdLoading) return;
    adminWdLoading.hidden = true;

    const pendingCount = cachedWithdrawals.filter((w) => w.status === 'PENDING').length;
    if (adminWdCountPill) adminWdCountPill.textContent = `${pendingCount} pending`;

    const filtered = cachedWithdrawals.filter((w) => wdFilter === 'all' || w.status === wdFilter);
    adminWdList.replaceChildren();
    if (filtered.length === 0) {
      adminWdList.hidden = true;
      adminWdEmpty.hidden = false;
      return;
    }

    adminWdEmpty.hidden = true;
    adminWdList.hidden = false;

    filtered.forEach((wd) => {
      const li = document.createElement('li');
      li.className = 'admin-item';

      const info = document.createElement('div');
      info.className = 'admin-item-info';

      const topRow = document.createElement('div');
      topRow.style.display = 'flex';
      topRow.style.flexWrap = 'wrap';
      topRow.style.alignItems = 'center';
      topRow.style.gap = '8px';
      topRow.style.marginBottom = '4px';

      const idEl = document.createElement('span');
      idEl.className = 'history-ref';
      idEl.textContent = wd.id;

      const statusEl = document.createElement('span');
      statusEl.className = `status-badge is-${String(wd.status || 'PENDING').toLowerCase()}`;
      statusEl.textContent = wd.status;

      const ewEl = document.createElement('span');
      ewEl.className = 'ewallet-pill';
      ewEl.textContent = wd.ewallet || 'E-WALLET';

      topRow.append(idEl, statusEl, ewEl);

      const grossAmt = Number(wd.amount || 0);
      const wdFee = Math.max(0, Number(wd.fee || 0));
      const netAmt = Math.max(0, Number(wd.netAmount ?? (grossAmt - wdFee)));

      const titleEl = document.createElement('p');
      titleEl.className = 'admin-item-email';
      titleEl.textContent = wdFee > 0
        ? `Transfer Rp${netAmt.toLocaleString('id-ID')} -> ${wd.accountName} (${wd.accountNumber})`
        : `Rp${netAmt.toLocaleString('id-ID')} -> ${wd.accountName} (${wd.accountNumber})`;

      const metaEl = document.createElement('p');
      metaEl.className = 'admin-item-meta';
      const createdTxt = wd.createdAt
        ? new Date(Number(wd.createdAt)).toLocaleString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })
        : '-';
      const feeSummary = wdFee > 0
        ? `Tarik Rp${grossAmt.toLocaleString('id-ID')} (Admin Rp${wdFee.toLocaleString('id-ID')})`
        : 'Gratis biaya admin';
      const metaParts = [`Merchant: ${wd.email || wd.uid}`, feeSummary, createdTxt];
      if (wd.transferRef) metaParts.push(`Ref: ${wd.transferRef}`);
      if (wd.adminNote) metaParts.push(wd.adminNote);
      if (wd.status === 'PENDING') {
        metaParts.push('Tinjau riwayat transaksi merchant sebelum konfirmasi 20.00 WIB');
      }
      metaEl.textContent = metaParts.join(' · ');

      info.append(topRow, titleEl, metaEl);

      const actions = document.createElement('div');
      actions.className = 'admin-item-actions';

      const copyPhoneBtn = document.createElement('button');
      copyPhoneBtn.type = 'button';
      copyPhoneBtn.className = 'btn-mini';
      copyPhoneBtn.textContent = 'Salin Nomor';
      copyPhoneBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(String(wd.accountNumber || ''));
          copyPhoneBtn.textContent = 'Tersalin';
          window.setTimeout(() => { copyPhoneBtn.textContent = 'Salin Nomor'; }, 1200);
        } catch {
          // ignore
        }
      });
      actions.appendChild(copyPhoneBtn);

      if (wd.status === 'PENDING') {
        const isApproveConfirm = Boolean(
          pendingWdAction &&
          pendingWdAction.id === wd.id &&
          pendingWdAction.uid === wd.uid &&
          pendingWdAction.action === 'complete'
        );
        const isRejectConfirm = Boolean(
          pendingWdAction &&
          pendingWdAction.id === wd.id &&
          pendingWdAction.uid === wd.uid &&
          pendingWdAction.action === 'reject'
        );

        const approveBtn = document.createElement('button');
        approveBtn.type = 'button';
        approveBtn.className = 'btn-mini';
        approveBtn.textContent = isApproveConfirm ? 'Konfirmasi Selesai?' : 'Tandai Selesai';
        approveBtn.addEventListener('click', () => {
          if (isApproveConfirm) {
            pendingWdAction = null;
            processWithdrawalAction(wd, 'complete', actions);
            return;
          }
          pendingWdAction = { id: wd.id, uid: wd.uid, action: 'complete' };
          renderAdminWithdrawals();
        });

        const rejectBtn = document.createElement('button');
        rejectBtn.type = 'button';
        rejectBtn.className = 'btn-danger-mini';
        rejectBtn.textContent = isRejectConfirm ? 'Konfirmasi Tolak?' : 'Tolak';
        rejectBtn.addEventListener('click', () => {
          if (isRejectConfirm) {
            pendingWdAction = null;
            processWithdrawalAction(wd, 'reject', actions);
            return;
          }
          pendingWdAction = { id: wd.id, uid: wd.uid, action: 'reject' };
          renderAdminWithdrawals();
        });

        actions.append(approveBtn, rejectBtn);
      }

      li.append(info, actions);
      adminWdList.appendChild(li);
    });
  }

  async function processWithdrawalAction(wd, action, actionsEl) {
    if (!currentAdminUser) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) {
      showAdminWdFeedback('URL Cloudflare Worker belum dikonfigurasi.', 'error');
      return;
    }
    const rowButtons = actionsEl ? Array.from(actionsEl.querySelectorAll('button')) : [];
    rowButtons.forEach((btn) => { btn.disabled = true; });
    try {
      const token = await currentAdminUser.getIdToken();
      const noteText = (adminWdNoteInput?.value || '').trim();
      const res = await fetch(
        `${workerUrl}/gateway/admin/withdrawals/${encodeURIComponent(wd.uid)}/${encodeURIComponent(wd.id)}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            action,
            transferRef: action === 'complete' ? (noteText || `TRF-${wd.ewallet}-${String(Date.now()).slice(-4)}`) : '',
            adminNote: action === 'complete'
              ? 'Transfer E-Wallet selesai dikirim admin'
              : (noteText || 'Ditolak oleh admin utama')
          })
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Gagal memperbarui penarikan (HTTP ${res.status})`);
      }
      if (adminWdNoteInput) adminWdNoteInput.value = '';
      showAdminWdFeedback(
        action === 'complete'
          ? `Penarikan ${wd.id} (${wd.ewallet}) ditandai COMPLETED.`
          : `Penarikan ${wd.id} ditolak dan saldo merchant otomatis kembali.`,
        'success'
      );
      await loadAdminWithdrawals();
    } catch (err) {
      showAdminWdFeedback(err?.message || 'Gagal memproses penarikan.', 'error');
      rowButtons.forEach((btn) => { btn.disabled = false; });
      renderAdminWithdrawals();
    }
  }

  async function loadAdminWithdrawals() {
    if (!currentAdminUser) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) {
      if (adminWdLoading) adminWdLoading.hidden = true;
      if (adminWdEmpty) adminWdEmpty.hidden = false;
      return;
    }
    if (adminWdLoading) adminWdLoading.hidden = false;
    try {
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/withdrawals`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      cachedWithdrawals = Array.isArray(data.withdrawals) ? data.withdrawals : [];
      pendingWdAction = null;
      renderAdminWithdrawals();
    } catch (err) {
      if (adminWdLoading) adminWdLoading.hidden = true;
      showAdminWdFeedback(err?.message || 'Gagal memuat daftar penarikan merchant.', 'error');
    }
  }

  if (refreshAdminWdBtn) {
    refreshAdminWdBtn.addEventListener('click', loadAdminWithdrawals);
  }

  adminWdFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      wdFilter = btn.dataset.wdFilter || 'all';
      pendingWdAction = null;
      adminWdFilterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderAdminWithdrawals();
    });
  });

  /* Broadcast Notifikasi Member (Khusus sayasukaduid@gmail.com) */
  function showBroadcastFormFeedback(message, type) {
    if (!broadcastFormFeedback) return;
    broadcastFormFeedback.textContent = message;
    broadcastFormFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    broadcastFormFeedback.hidden = false;
  }

  function clearBroadcastFormFeedback() {
    if (!broadcastFormFeedback) return;
    broadcastFormFeedback.hidden = true;
    broadcastFormFeedback.textContent = '';
  }

  function showBroadcastListFeedback(message, type) {
    if (!broadcastFeedback) return;
    broadcastFeedback.textContent = message;
    broadcastFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    broadcastFeedback.hidden = false;
  }

  function formatWibDateTime(ts) {
    if (!ts) return '-';
    return `${new Date(ts).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })} WIB`;
  }

  function getBroadcastLevelLabel(level) {
    if (level === 'promo') return 'PROMO';
    if (level === 'warning') return 'PENTING';
    return 'INFO';
  }

  function renderAdminBroadcasts() {
    if (!broadcastList || !broadcastEmpty || !broadcastLoading) return;
    broadcastLoading.hidden = true;

    const now = Date.now();
    const activeCount = cachedBroadcasts.filter((item) => !item.expiresAt || Number(item.expiresAt) > now).length;
    if (broadcastCountPill) {
      broadcastCountPill.textContent = `${activeCount} aktif`;
    }

    broadcastList.replaceChildren();
    if (cachedBroadcasts.length === 0) {
      broadcastList.hidden = true;
      broadcastEmpty.hidden = false;
      return;
    }

    broadcastEmpty.hidden = true;
    broadcastList.hidden = false;

    cachedBroadcasts.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'admin-item';

      const info = document.createElement('div');
      info.className = 'admin-item-info';

      const headerRow = document.createElement('div');
      headerRow.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;';

      const levelPill = document.createElement('span');
      levelPill.className = `zx-bc-level-pill is-${item.level || 'info'}`;
      levelPill.textContent = getBroadcastLevelLabel(item.level);

      const titleEl = document.createElement('p');
      titleEl.className = 'admin-item-email';
      titleEl.style.margin = '0';
      titleEl.textContent = item.title;

      headerRow.append(levelPill, titleEl);

      const msgEl = document.createElement('p');
      msgEl.className = 'admin-item-note';
      msgEl.style.whiteSpace = 'pre-line';
      msgEl.textContent = item.message;

      const metaEl = document.createElement('p');
      metaEl.className = 'admin-item-meta';
      const isExpired = Boolean(item.expiresAt && Number(item.expiresAt) <= now);
      const expText = !item.expiresAt
        ? 'Tayang permanen'
        : isExpired
          ? `Kedaluwarsa: ${formatWibDateTime(item.expiresAt)}`
          : `Aktif s/d ${formatWibDateTime(item.expiresAt)}`;
      metaEl.textContent = `Dikirim: ${formatWibDateTime(item.createdAt)} · ${expText}`;

      info.append(headerRow, msgEl, metaEl);

      const actions = document.createElement('div');
      actions.className = 'admin-item-actions';

      if (pendingDeleteBroadcastId === item.id) {
        const confirmBtn = document.createElement('button');
        confirmBtn.type = 'button';
        confirmBtn.className = 'btn-mini is-danger';
        confirmBtn.textContent = 'Konfirmasi Hapus';
        confirmBtn.addEventListener('click', () => deleteAdminBroadcast(item.id));

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-mini';
        cancelBtn.textContent = 'Batal';
        cancelBtn.addEventListener('click', () => {
          pendingDeleteBroadcastId = '';
          renderAdminBroadcasts();
        });

        actions.append(confirmBtn, cancelBtn);
      } else {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn-mini is-danger';
        delBtn.textContent = 'Hapus';
        delBtn.addEventListener('click', () => {
          pendingDeleteBroadcastId = item.id;
          renderAdminBroadcasts();
        });
        actions.appendChild(delBtn);
      }

      li.append(info, actions);
      broadcastList.appendChild(li);
    });
  }

  async function loadAdminBroadcasts() {
    if (!currentAdminUser) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) {
      if (broadcastLoading) broadcastLoading.hidden = true;
      if (broadcastEmpty) broadcastEmpty.hidden = false;
      return;
    }
    if (broadcastLoading) broadcastLoading.hidden = false;
    if (broadcastFeedback) broadcastFeedback.hidden = true;
    try {
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/broadcasts`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      cachedBroadcasts = Array.isArray(data.broadcasts) ? data.broadcasts : [];
      pendingDeleteBroadcastId = '';
      renderAdminBroadcasts();
    } catch (err) {
      if (broadcastLoading) broadcastLoading.hidden = true;
      showBroadcastListFeedback(err?.message || 'Gagal memuat riwayat broadcast.', 'error');
    }
  }

  async function deleteAdminBroadcast(id) {
    if (!currentAdminUser || isBroadcastMutating) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) return;
    isBroadcastMutating = true;
    try {
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/broadcasts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Gagal menghapus broadcast (HTTP ${res.status})`);
      }
      pendingDeleteBroadcastId = '';
      showBroadcastListFeedback('Broadcast berhasil dihapus.', 'success');
      await loadAdminBroadcasts();
      if (typeof authApi.refreshBroadcasts === 'function') {
        authApi.refreshBroadcasts().catch(() => {});
      }
    } catch (err) {
      showBroadcastListFeedback(err?.message || 'Gagal menghapus broadcast.', 'error');
    } finally {
      isBroadcastMutating = false;
    }
  }

  if (broadcastMessageInput && broadcastCharCount) {
    broadcastMessageInput.addEventListener('input', () => {
      broadcastCharCount.textContent = `${broadcastMessageInput.value.length}/500`;
    });
  }

  if (refreshBroadcastBtn) {
    refreshBroadcastBtn.addEventListener('click', loadAdminBroadcasts);
  }

  /* Ringkasan Platform & Daftar Member */
  function showAdminMembersFeedback(message, type) {
    if (!adminMembersFeedback) return;
    adminMembersFeedback.textContent = message;
    adminMembersFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    adminMembersFeedback.hidden = false;
  }

  function renderAdminOverviewSummary(summary) {
    const s = summary || {};
    const fmtRp = (v) => 'Rp' + Math.round(Number(v || 0)).toLocaleString('id-ID');
    if (admKpiMembers) admKpiMembers.textContent = String(Number(s.totalMembers || 0));
    if (admKpiPremSub) admKpiPremSub.textContent = `${Number(s.activePremiumCount || 0)} Merchant Premium aktif`;
    if (admKpiTodayVol) admKpiTodayVol.textContent = fmtRp(s.todayWibVolume || 0);
    if (admKpiTotalVol) admKpiTotalVol.textContent = `Total kumulatif: ${fmtRp(s.totalLiveVolume || 0)}`;
    if (admKpiFees) admKpiFees.textContent = fmtRp(s.totalPlatformFees || 0);
    if (admKpiTxSub) admKpiTxSub.textContent = `${Number(s.totalLiveTransactions || 0)} transaksi Live PAID`;
    if (admKpiWdPending) {
      admKpiWdPending.textContent = `${Number(s.pendingWithdrawalsCount || 0)} (${fmtRp(s.pendingWithdrawalsAmount || 0)})`;
    }
    if (admKpiTgSub) {
      admKpiTgSub.textContent = s.adminTelegramAlert
        ? 'Notif Telegram Admin: Aktif'
        : 'Notif Telegram Admin: Opsional (belum disetel)';
    }
  }

  function renderAdminMembersList() {
    if (!adminMembersList || !adminMembersEmpty || !adminMembersLoading) return;
    adminMembersLoading.hidden = true;
    const query = (adminMemberSearch?.value || '').trim().toLowerCase();
    const filtered = cachedMembers.filter((m) => {
      if (!query) return true;
      return (
        String(m.name || '').toLowerCase().includes(query) ||
        String(m.email || '').toLowerCase().includes(query) ||
        String(m.effectiveRole || '').toLowerCase().includes(query)
      );
    });

    if (adminMembersCountPill) {
      adminMembersCountPill.textContent = `${filtered.length} member`;
    }

    adminMembersList.replaceChildren();
    if (filtered.length === 0) {
      adminMembersList.hidden = true;
      adminMembersEmpty.hidden = false;
      return;
    }

    adminMembersEmpty.hidden = true;
    adminMembersList.hidden = false;

    filtered.forEach((m) => {
      const li = document.createElement('li');
      li.className = 'admin-item';

      const info = document.createElement('div');
      info.className = 'admin-item-info';

      const head = document.createElement('div');
      head.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;';

      const nameEl = document.createElement('p');
      nameEl.className = 'admin-item-email';
      nameEl.style.margin = '0';
      nameEl.textContent = m.name || m.email || m.uid;

      const roleBadge = document.createElement('span');
      const roleClass = m.effectiveRole === 'admin' ? 'is-admin' : m.effectiveRole === 'premium' ? 'is-premium' : '';
      roleBadge.className = `role-badge role-badge-inline ${roleClass}`;
      roleBadge.textContent = m.effectiveRole === 'admin'
        ? 'ADMIN'
        : m.effectiveRole === 'premium'
          ? 'PREMIUM'
          : 'MEMBER';

      head.append(nameEl, roleBadge);

      const hasPendingWd = Number(m.pendingWithdrawTotal || 0) > 0;
      const hasHighBalance = Number(m.availableBalance || 0) >= 1000000;
      if (hasPendingWd || hasHighBalance) {
        const riskBadge = document.createElement('span');
        riskBadge.className = 'role-badge role-badge-inline is-risk-review';
        riskBadge.textContent = hasPendingWd
          ? 'ANTREAN CAIR · TINJAU AKUN'
          : 'SALDO TINGGI · TINJAU';
        head.appendChild(riskBadge);
      }

      const emailEl = document.createElement('p');
      emailEl.className = 'admin-item-note';
      emailEl.textContent = `${m.email || '-'} · UID: ${m.uid}`;

      const fmtRp = (v) => 'Rp' + Math.round(Number(v || 0)).toLocaleString('id-ID');
      const saldoEl = document.createElement('p');
      saldoEl.className = 'admin-item-note';
      saldoEl.style.fontWeight = '700';
      saldoEl.style.color = 'var(--color-indigo)';
      saldoEl.textContent = `Saldo Siap Tarik: ${fmtRp(m.availableBalance || 0)} · Masuk Live: ${fmtRp(m.totalLivePaidNet || 0)} · Cair/Antrean: ${fmtRp((m.pendingWithdrawTotal || 0) + (m.completedWithdrawTotal || 0))} · ${Number(m.invoiceCount || 0)} transaksi`;

      const metaEl = document.createElement('p');
      metaEl.className = 'admin-item-meta';
      const lastLoginText = m.lastLoginAt ? `Login terakhir: ${formatWibDateTime(m.lastLoginAt)}` : 'Login terakhir: -';
      const premText = m.premiumExpiresAt ? ` · Premium s/d ${formatWibDateTime(m.premiumExpiresAt)}` : '';
      metaEl.textContent = `${lastLoginText}${premText}`;

      info.append(head, emailEl, saldoEl, metaEl);

      const actions = document.createElement('div');
      actions.className = 'admin-item-actions';

      const viewAccBtn = document.createElement('button');
      viewAccBtn.type = 'button';
      viewAccBtn.className = 'btn-mini';
      viewAccBtn.style.background = '#F6CF4E';
      viewAccBtn.textContent = 'Lihat Akun & Saldo';
      viewAccBtn.addEventListener('click', () => openAdminAccountModal(m.uid));
      actions.appendChild(viewAccBtn);

      if (m.email && m.effectiveRole !== 'admin') {
        const pickBtn = document.createElement('button');
        pickBtn.type = 'button';
        pickBtn.className = 'btn-mini';
        pickBtn.textContent = m.effectiveRole === 'premium' ? 'Perpanjang Premium' : 'Pilih Premium';
        pickBtn.addEventListener('click', () => {
          if (premiumEmailInput) {
            premiumEmailInput.value = m.email;
            premiumEmailInput.focus();
          }
          addPremiumForm?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        actions.appendChild(pickBtn);
      }

      li.append(info, actions);
      adminMembersList.appendChild(li);
    });
  }

  /* Modal Detail Akun, Saldo & Riwayat Transaksi Member */
  function closeAdminAccountModal() {
    if (admAccModal) admAccModal.hidden = true;
  }

  function renderAdminAccountHistory() {
    if (!admAccHistoryList || !admAccEmpty || !activeAccountDetail) return;
    const fmtRp = (v) => 'Rp' + Math.round(Number(v || 0)).toLocaleString('id-ID');
    const invoices = Array.isArray(activeAccountDetail.invoices) ? activeAccountDetail.invoices : [];
    const withdrawals = Array.isArray(activeAccountDetail.withdrawals) ? activeAccountDetail.withdrawals : [];

    if (admAccTabInv) {
      admAccTabInv.textContent = `Riwayat Transaksi QRIS (${invoices.length})`;
      const isInv = activeAccountTab === 'invoices';
      admAccTabInv.classList.toggle('is-active', isInv);
      admAccTabInv.setAttribute('aria-selected', String(isInv));
    }
    if (admAccTabWd) {
      admAccTabWd.textContent = `Riwayat Penarikan E-Wallet (${withdrawals.length})`;
      const isWd = activeAccountTab === 'withdrawals';
      admAccTabWd.classList.toggle('is-active', isWd);
      admAccTabWd.setAttribute('aria-selected', String(isWd));
    }
    if (admAccInvTools) {
      admAccInvTools.hidden = activeAccountTab !== 'invoices';
    }

    admAccHistoryList.replaceChildren();

    if (activeAccountTab === 'invoices') {
      const filtered = invoices.filter((inv) => activeAccountInvFilter === 'all' || inv.status === activeAccountInvFilter);
      if (filtered.length === 0) {
        admAccHistoryList.hidden = true;
        admAccEmpty.hidden = false;
        return;
      }
      admAccEmpty.hidden = true;
      admAccHistoryList.hidden = false;

      filtered.forEach((inv) => {
        const li = document.createElement('li');
        li.className = 'admin-item';

        const info = document.createElement('div');
        info.className = 'admin-item-info';

        const head = document.createElement('div');
        head.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;';

        const stBadge = document.createElement('span');
        stBadge.className = `status-badge is-${String(inv.status || 'pending').toLowerCase()}`;
        stBadge.textContent = inv.status === 'PAID'
          ? 'Lunas'
          : inv.status === 'PENDING'
            ? 'Menunggu Bayar'
            : inv.status === 'EXPIRED'
              ? 'Kedaluwarsa'
              : inv.status === 'CANCELLED'
                ? 'Dibatalkan'
                : inv.status;

        const modePill = document.createElement('span');
        modePill.className = 'role-badge role-badge-inline';
        modePill.textContent = inv.mode === 'test' ? 'UJI COBA' : 'ASLI';

        const idEl = document.createElement('strong');
        idEl.style.fontSize = '0.88rem';
        idEl.textContent = inv.id;

        head.append(stBadge, modePill, idEl);

        const titleEl = document.createElement('p');
        titleEl.className = 'admin-item-note';
        titleEl.textContent = `${inv.orderRef || '-'} · Total ${fmtRp(inv.totalAmount)} (Pokok ${fmtRp(inv.baseAmount)}, Biaya ${fmtRp(inv.fee)})`;

        const metaEl = document.createElement('p');
        metaEl.className = 'admin-item-meta';
        metaEl.textContent = `Dibuat: ${formatWibDateTime(inv.createdAt)}${inv.paidAt ? ` · Lunas: ${formatWibDateTime(inv.paidAt)}` : ''}${inv.paidBy ? ` · Via ${inv.paidBy}` : ''}`;

        info.append(head, titleEl, metaEl);
        li.appendChild(info);
        admAccHistoryList.appendChild(li);
      });
      return;
    }

    if (withdrawals.length === 0) {
      admAccHistoryList.hidden = true;
      admAccEmpty.hidden = false;
      return;
    }
    admAccEmpty.hidden = true;
    admAccHistoryList.hidden = false;

    withdrawals.forEach((wd) => {
      const li = document.createElement('li');
      li.className = 'admin-item';

      const info = document.createElement('div');
      info.className = 'admin-item-info';

      const head = document.createElement('div');
      head.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;';

      const stBadge = document.createElement('span');
      stBadge.className = `status-badge is-${wd.status === 'COMPLETED' ? 'paid' : wd.status === 'PENDING' ? 'pending' : 'expired'}`;
      stBadge.textContent = wd.status === 'COMPLETED'
        ? 'Selesai'
        : wd.status === 'PENDING'
          ? 'Menunggu Proses'
          : wd.status === 'REJECTED'
            ? 'Ditolak'
            : wd.status === 'CANCELLED'
              ? 'Dibatalkan'
              : wd.status;

      const wdGross = Number(wd.amount || 0);
      const wdFee = Math.max(0, Number(wd.fee || 0));
      const wdNet = Math.max(0, Number(wd.netAmount ?? (wdGross - wdFee)));

      const titleEl = document.createElement('strong');
      titleEl.style.fontSize = '0.88rem';
      titleEl.textContent = `${wd.ewallet} · ${fmtRp(wdGross)} (Diterima ${fmtRp(wdNet)})`;

      head.append(stBadge, titleEl);

      const detailEl = document.createElement('p');
      detailEl.className = 'admin-item-note';
      const feeInfo = wdFee > 0 ? `Admin ${fmtRp(wdFee)}` : 'Gratis Admin';
      detailEl.textContent = `Tujuan: ${wd.accountNumber} (${wd.accountName}) · ${feeInfo}${wd.transferRef ? ` · Ref: ${wd.transferRef}` : ''}`;

      const metaEl = document.createElement('p');
      metaEl.className = 'admin-item-meta';
      metaEl.textContent = `ID ${wd.id} · Diajukan: ${formatWibDateTime(wd.createdAt)}${wd.processedAt ? ` · Diproses: ${formatWibDateTime(wd.processedAt)}` : ''}`;

      info.append(head, detailEl, metaEl);
      li.appendChild(info);
      admAccHistoryList.appendChild(li);
    });
  }

  function populateAdminAccountModal(detail) {
    activeAccountDetail = detail;
    const acc = detail.account || {};
    const sum = detail.summary || {};
    const fmtRp = (v) => 'Rp' + Math.round(Number(v || 0)).toLocaleString('id-ID');

    if (admAccModalSub) admAccModalSub.textContent = acc.email || acc.uid || '-';
    if (admAccName) admAccName.textContent = acc.name || acc.email || acc.uid || 'Merchant';
    if (admAccRoleBadge) {
      const rc = acc.effectiveRole === 'admin' ? 'is-admin' : acc.effectiveRole === 'premium' ? 'is-premium' : '';
      admAccRoleBadge.className = `role-badge role-badge-inline ${rc}`;
      admAccRoleBadge.textContent = String(acc.effectiveRole || 'member').toUpperCase();
    }
    if (admAccMeta) {
      const premTxt = acc.premiumExpiresAt ? ` · Premium s/d ${formatWibDateTime(acc.premiumExpiresAt)}` : '';
      admAccMeta.textContent = `Email: ${acc.email || '-'} · UID: ${acc.uid || '-'} · Login terakhir: ${formatWibDateTime(acc.lastLoginAt)}${premTxt}`;
    }
    if (admAccBotMeta) {
      admAccBotMeta.textContent = acc.hasBotKey
        ? `API Key Bot: Aktif (${acc.botLabel || 'Bot Node.js'})${acc.callbackUrl ? ` · Callback: ${acc.callbackUrl}` : ''}`
        : 'API Key Bot: Belum dibuat / Nonaktif';
    }

    if (admAccTotalIn) admAccTotalIn.textContent = fmtRp(sum.totalLivePaidNet || 0);
    if (admAccAvailable) admAccAvailable.textContent = fmtRp(sum.availableBalance || 0);
    if (admAccToday) admAccToday.textContent = fmtRp(sum.todayLivePaidNet || 0);
    if (admAccWithdrawn) {
      admAccWithdrawn.textContent = `${fmtRp(sum.pendingWithdrawTotal || 0)} / ${fmtRp(sum.completedWithdrawTotal || 0)}`;
    }

    renderAdminAccountHistory();
  }

  async function openAdminAccountModal(uid) {
    if (!currentAdminUser || !uid || !admAccModal) return;
    admAccModal.hidden = false;
    if (admAccLoading) admAccLoading.hidden = false;
    if (admAccError) admAccError.hidden = true;
    if (admAccContent) admAccContent.hidden = true;
    if (admAccModalSub) admAccModalSub.textContent = `UID: ${uid}`;

    try {
      const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
      if (!workerUrl) throw new Error('URL Cloudflare Worker belum disetel.');
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/users/${encodeURIComponent(uid)}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Gagal memuat detail akun (HTTP ${res.status})`);
      }
      if (admAccLoading) admAccLoading.hidden = true;
      if (admAccContent) admAccContent.hidden = false;
      populateAdminAccountModal(data);
    } catch (err) {
      if (admAccLoading) admAccLoading.hidden = true;
      if (admAccError) {
        admAccError.textContent = err?.message || 'Gagal memuat detail akun dan riwayat transaksi.';
        admAccError.hidden = false;
      }
    }
  }

  if (admAccCloseBtn) admAccCloseBtn.addEventListener('click', closeAdminAccountModal);
  if (admAccFooterCloseBtn) admAccFooterCloseBtn.addEventListener('click', closeAdminAccountModal);
  if (admAccModal) {
    admAccModal.addEventListener('click', (e) => {
      if (e.target === admAccModal) closeAdminAccountModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && admAccModal && !admAccModal.hidden) closeAdminAccountModal();
  });

  if (admAccRefreshBtn) {
    admAccRefreshBtn.addEventListener('click', () => {
      if (activeAccountDetail?.account?.uid) {
        openAdminAccountModal(activeAccountDetail.account.uid);
      }
    });
  }

  [admAccTabInv, admAccTabWd].forEach((tabBtn) => {
    tabBtn?.addEventListener('click', () => {
      activeAccountTab = tabBtn.dataset.accTab || 'invoices';
      renderAdminAccountHistory();
    });
  });

  admAccFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeAccountInvFilter = btn.dataset.accFilter || 'all';
      admAccFilterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderAdminAccountHistory();
    });
  });

  if (admAccExportCsvBtn) {
    admAccExportCsvBtn.addEventListener('click', () => {
      if (!activeAccountDetail?.invoices?.length) return;
      const esc = (v) => {
        const s = String(v ?? '').replace(/\r?\n/g, ' ');
        return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const header = ['ID Invoice', 'Order Ref', 'Mode', 'Status', 'Pokok (Rp)', 'Biaya (Rp)', 'Total (Rp)', 'Dibuat (WIB)', 'Lunas (WIB)'];
      const rows = activeAccountDetail.invoices.map((inv) => [
        inv.id, inv.orderRef || '', inv.mode || 'live', inv.status || 'PENDING',
        inv.baseAmount || 0, inv.fee || 0, inv.totalAmount || 0,
        formatWibDateTime(inv.createdAt), inv.paidAt ? formatWibDateTime(inv.paidAt) : '-'
      ].map(esc).join(','));
      const csv = '\uFEFF' + [header.map(esc).join(','), ...rows].join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const slug = String(activeAccountDetail.account?.email || activeAccountDetail.account?.uid || 'akun').replace(/[^a-zA-Z0-9._-]/g, '_');
      a.download = `zeroix-akun-${slug}-transaksi.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  async function loadAdminOverview() {
    if (!currentAdminUser) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) {
      if (adminMembersLoading) adminMembersLoading.hidden = true;
      if (adminMembersEmpty) adminMembersEmpty.hidden = false;
      return;
    }
    if (adminMembersLoading) adminMembersLoading.hidden = false;
    if (adminMembersFeedback) adminMembersFeedback.hidden = true;
    try {
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/overview`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      renderAdminOverviewSummary(data.summary);
      cachedMembers = Array.isArray(data.members) ? data.members : [];
      renderAdminMembersList();
    } catch (err) {
      if (adminMembersLoading) adminMembersLoading.hidden = true;
      showAdminMembersFeedback(err?.message || 'Gagal memuat ringkasan platform & daftar member.', 'error');
    }
  }

  if (adminMemberSearch) {
    adminMemberSearch.addEventListener('input', renderAdminMembersList);
  }
  if (refreshAdminMembersBtn) {
    refreshAdminMembersBtn.addEventListener('click', loadAdminOverview);
  }

  /* Riwayat Aktivitas Admin (Audit Log) */
  function renderAdminAuditLogs(logs) {
    if (!adminAuditList || !adminAuditEmpty || !adminAuditLoading) return;
    adminAuditLoading.hidden = true;
    const list = Array.isArray(logs) ? logs : [];
    if (adminAuditCountPill) adminAuditCountPill.textContent = `${list.length} catatan`;
    adminAuditList.replaceChildren();
    if (list.length === 0) {
      adminAuditList.hidden = true;
      adminAuditEmpty.hidden = false;
      return;
    }
    adminAuditEmpty.hidden = true;
    adminAuditList.hidden = false;
    list.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'admin-item';
      const info = document.createElement('div');
      info.className = 'admin-item-info';

      const head = document.createElement('div');
      head.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;';
      const actBadge = document.createElement('span');
      actBadge.className = 'role-badge role-badge-inline';
      actBadge.textContent = item.action || 'aksi';
      const targetEl = document.createElement('strong');
      targetEl.style.fontSize = '0.88rem';
      targetEl.textContent = item.target || '-';
      head.append(actBadge, targetEl);

      const detailEl = document.createElement('p');
      detailEl.className = 'admin-item-note';
      detailEl.textContent = item.detail || '-';

      const metaEl = document.createElement('p');
      metaEl.className = 'admin-item-meta';
      metaEl.textContent = `Oleh: ${item.actor || authApi.adminEmail} · ${formatWibDateTime(item.at)}`;

      info.append(head, detailEl, metaEl);
      li.appendChild(info);
      adminAuditList.appendChild(li);
    });
  }

  async function loadAdminAuditLogs() {
    if (!currentAdminUser || !adminAuditList) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) {
      if (adminAuditLoading) adminAuditLoading.hidden = true;
      if (adminAuditEmpty) adminAuditEmpty.hidden = false;
      return;
    }
    if (adminAuditLoading) adminAuditLoading.hidden = false;
    try {
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/audit-logs`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        renderAdminAuditLogs([]);
        return;
      }
      renderAdminAuditLogs(data.logs || []);
    } catch {
      renderAdminAuditLogs([]);
    }
  }

  if (refreshAdminAuditBtn) {
    refreshAdminAuditBtn.addEventListener('click', loadAdminAuditLogs);
  }

  if (broadcastForm) {
    broadcastForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!currentAdminUser || isBroadcastMutating) return;
      clearBroadcastFormFeedback();

      const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
      if (!workerUrl) {
        showBroadcastFormFeedback('URL Cloudflare Worker belum dikonfigurasi.', 'error');
        return;
      }

      const title = String(broadcastTitleInput?.value || '').replace(/\s+/g, ' ').trim();
      const message = String(broadcastMessageInput?.value || '').trim();
      const level = broadcastLevelSelect?.value || 'info';
      const durationDays = parseInt(broadcastDurationSelect?.value ?? '7', 10);

      if (title.length < 3 || title.length > 80) {
        showBroadcastFormFeedback('Judul broadcast minimal 3 karakter dan maksimal 80 karakter.', 'error');
        broadcastTitleInput?.focus();
        return;
      }
      if (message.length < 3 || message.length > 500) {
        showBroadcastFormFeedback('Isi pesan broadcast minimal 3 karakter dan maksimal 500 karakter.', 'error');
        broadcastMessageInput?.focus();
        return;
      }

      isBroadcastMutating = true;
      if (sendBroadcastBtn) {
        sendBroadcastBtn.disabled = true;
        sendBroadcastBtn.textContent = 'Mengirim Broadcast...';
      }

      try {
        const token = await currentAdminUser.getIdToken();
        const res = await fetch(`${workerUrl}/gateway/admin/broadcasts`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            title,
            message,
            level,
            durationDays: Number.isNaN(durationDays) ? 7 : durationDays
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          throw new Error(data.error || `Gagal mengirim broadcast (HTTP ${res.status})`);
        }

        if (broadcastTitleInput) broadcastTitleInput.value = '';
        if (broadcastMessageInput) broadcastMessageInput.value = '';
        if (broadcastCharCount) broadcastCharCount.textContent = '0/500';
        showBroadcastFormFeedback('Broadcast berhasil dikirim dan langsung aktif untuk seluruh member.', 'success');
        await loadAdminBroadcasts();
        if (typeof authApi.refreshBroadcasts === 'function') {
          authApi.refreshBroadcasts().catch(() => {});
        }
      } catch (err) {
        showBroadcastFormFeedback(err?.message || 'Gagal mengirim broadcast.', 'error');
      } finally {
        isBroadcastMutating = false;
        if (sendBroadcastBtn) {
          sendBroadcastBtn.disabled = false;
          sendBroadcastBtn.textContent = 'Kirim Broadcast ke Semua Member';
        }
      }
    });
  }

  /* Kontrol Mode Maintenance Website (Khusus sayasukaduid@gmail.com) */
  function renderAdminMaintenanceUI(maint) {
    const enabled = Boolean(maint?.enabled);
    if (admMaintBadge && admMaintBadgeText) {
      admMaintBadge.className = `zx-status-box ${enabled ? 'is-maintenance' : 'is-connected'}`;
      admMaintBadgeText.textContent = enabled ? 'Maintenance Aktif' : 'Normal (Terhubung)';
    }
    if (admMaintMsgInput && maint && typeof maint.message === 'string') {
      admMaintMsgInput.value = maint.message;
    }
    if (admMaintOnBtn) admMaintOnBtn.disabled = isMaintMutating || enabled;
    if (admMaintOffBtn) admMaintOffBtn.disabled = isMaintMutating || !enabled;
  }

  function showAdminMaintFeedback(message, type) {
    if (!admMaintFeedback) return;
    admMaintFeedback.textContent = message;
    admMaintFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    admMaintFeedback.hidden = false;
  }

  async function loadAdminMaintenance() {
    if (!currentAdminUser || !admMaintBadge) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) return;
    try {
      const token = await currentAdminUser.getIdToken();
      const res = await fetch(`${workerUrl}/gateway/admin/maintenance`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && data.maintenance) {
        renderAdminMaintenanceUI(data.maintenance);
      }
    } catch {
      // Abaikan jika gagal memuat awal
    }
  }

  async function updateAdminMaintenance(enabled) {
    if (!currentAdminUser || isMaintMutating) return;
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) {
      showAdminMaintFeedback('URL Cloudflare Worker belum dikonfigurasi.', 'error');
      return;
    }
    if (admMaintFeedback) admMaintFeedback.hidden = true;
    isMaintMutating = true;
    if (admMaintOnBtn) admMaintOnBtn.disabled = true;
    if (admMaintOffBtn) admMaintOffBtn.disabled = true;

    try {
      const token = await currentAdminUser.getIdToken();
      const message = String(admMaintMsgInput?.value || '').trim().slice(0, 200);
      const res = await fetch(`${workerUrl}/gateway/admin/maintenance`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({ enabled: Boolean(enabled), message })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || `Gagal memperbarui status maintenance (HTTP ${res.status})`);
      }
      renderAdminMaintenanceUI(data.maintenance);
      showAdminMaintFeedback(
        enabled
          ? 'Mode Maintenance berhasil DIAKTIFKAN di seluruh halaman website.'
          : 'Mode Maintenance DINONAKTIFKAN. Status website kembali normal.',
        'success'
      );
      if (typeof authApi.refreshSiteStatus === 'function') {
        authApi.refreshSiteStatus().catch(() => {});
      }
      loadAdminAuditLogs();
    } catch (err) {
      showAdminMaintFeedback(err?.message || 'Gagal memperbarui mode maintenance.', 'error');
    } finally {
      isMaintMutating = false;
      loadAdminMaintenance();
    }
  }

  if (admMaintOnBtn) {
    admMaintOnBtn.addEventListener('click', () => updateAdminMaintenance(true));
  }
  if (admMaintOffBtn) {
    admMaintOffBtn.addEventListener('click', () => updateAdminMaintenance(false));
  }

  authApi.subscribe((user, resolved, role) => {
    if (!resolved) {
      if (adminGate) adminGate.hidden = false;
      if (adminWorkspace) adminWorkspace.hidden = true;
      return;
    }

    if (!user) {
      currentAdminUser = null;
      if (adminWorkspace) adminWorkspace.hidden = true;
      if (adminGate) adminGate.hidden = false;
      if (adminGateTitle) adminGateTitle.textContent = 'Login Diperlukan';
      if (adminGateDesc) {
        adminGateDesc.textContent = 'Silakan masuk menggunakan akun administrator utama terlebih dahulu.';
      }
      if (adminGateActions) adminGateActions.hidden = false;
      if (window.location.protocol !== 'file:') {
        window.location.replace('login.html?reason=auth-required&next=admin.html');
      }
      return;
    }

    if (role !== 'admin' || !authApi.isAdminUser(user)) {
      currentAdminUser = null;
      if (adminWorkspace) adminWorkspace.hidden = true;
      if (adminGate) adminGate.hidden = false;
      if (adminGateTitle) adminGateTitle.textContent = 'Akses Ditolak';
      if (adminGateDesc) {
        adminGateDesc.textContent = 'Halaman Administrator ini hanya dapat dibuka oleh akun pemilik utama website.';
      }
      if (adminGatePrimary) {
        adminGatePrimary.href = 'dashboard.html';
        adminGatePrimary.textContent = 'Buka Dashboard Gateway';
      }
      if (adminGateActions) adminGateActions.hidden = false;
      return;
    }

    const firstUnlock = !currentAdminUser || currentAdminUser.uid !== user.uid;
    currentAdminUser = user;
    if (adminGate) adminGate.hidden = true;
    if (adminWorkspace) adminWorkspace.hidden = false;
    renderAdminHeader(user);
    updateDurationUI();
    if (!countdownInterval) {
      countdownInterval = window.setInterval(() => {
        document.querySelectorAll('.timer-pill[data-expires-at]').forEach((el) => {
          const countdown = authApi.formatRemainingCountdown(Number(el.dataset.expiresAt));
          el.textContent = countdown.text;
          el.classList.toggle('is-expired', countdown.expired);
        });
      }, 1000);
    }
    if (firstUnlock) {
      loadAdminMaintenance();
      loadAdminOverview();
      loadPremiumAccounts();
      loadAdminBroadcasts();
      loadBillingSettingsForm();
      loadAdminWithdrawals();
      loadAdminAuditLogs();
    }
  });

  window.addEventListener('pagehide', () => {
    if (countdownInterval) {
      window.clearInterval(countdownInterval);
      countdownInterval = null;
    }
  });
})();
