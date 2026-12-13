(() => {
  'use strict';

  const authApi = window.ZeroixAuth;
  if (!authApi) return;

  const CATALOG = {
    game: [
      {
        id: 'mlbb',
        name: 'Mobile Legends',
        targetLabel: 'User ID Akun',
        targetPlaceholder: 'Contoh: 123456789',
        hasZone: true,
        zoneLabel: 'Zone ID (4 digit)',
        zonePlaceholder: 'Contoh: 2045',
        hint: 'Masukkan User ID dan Zone ID dari profil Mobile Legends.',
        validator: (target, zone) => {
          if (!/^\d{5,12}$/.test(target)) {
            return 'User ID Mobile Legends harus berupa 5 sampai 12 digit angka.';
          }
          if (!/^\d{3,6}$/.test(zone)) {
            return 'Zone ID Mobile Legends harus berupa 3 sampai 6 digit angka.';
          }
          return '';
        },
        nominals: [
          { id: 'ml-86', label: '86 Diamonds', price: 22500 },
          { id: 'ml-172', label: '172 Diamonds', price: 44000 },
          { id: 'ml-257', label: '257 Diamonds', price: 66500 },
          { id: 'ml-wdp', label: 'Weekly Diamond Pass', price: 27500 },
          { id: 'ml-514', label: '514 Diamonds', price: 131000 },
          { id: 'ml-706', label: '706 Diamonds', price: 179000 },
          { id: 'ml-vip', label: 'Starlight + 500 Diamonds', price: 165000, premiumOnly: true }
        ]
      },
      {
        id: 'freefire',
        name: 'Free Fire',
        targetLabel: 'Player ID Free Fire',
        targetPlaceholder: 'Contoh: 2345678901',
        hasZone: false,
        hint: 'Cukup masukkan Player ID angka tanpa Zone ID.',
        validator: (target) => {
          if (!/^\d{6,12}$/.test(target)) {
            return 'Player ID Free Fire harus berupa 6 sampai 12 digit angka.';
          }
          return '';
        },
        nominals: [
          { id: 'ff-70', label: '70 Diamonds', price: 10000 },
          { id: 'ff-140', label: '140 Diamonds', price: 19500 },
          { id: 'ff-355', label: '355 Diamonds', price: 48000 },
          { id: 'ff-720', label: '720 Diamonds', price: 95000 },
          { id: 'ff-member', label: 'Membership Mingguan', price: 28500 },
          { id: 'ff-vip', label: 'Booyah Pass + 500 Diamonds', price: 82000, premiumOnly: true }
        ]
      },
      {
        id: 'valorant',
        name: 'Valorant',
        targetLabel: 'Riot ID (Nama#Tag)',
        targetPlaceholder: 'Contoh: PlayerID#ID01',
        hasZone: false,
        hint: 'Gunakan format Nama#Tag sesuai akun Riot Anda.',
        validator: (target) => {
          if (!/^[^#\s]{2,20}#[^#\s]{2,8}$/.test(target)) {
            return 'Format Riot ID harus menyertakan tanda # (contoh: Nama#ID01).';
          }
          return '';
        },
        nominals: [
          { id: 'val-475', label: '475 VP', price: 55000 },
          { id: 'val-1000', label: '1000 VP', price: 112000 },
          { id: 'val-2050', label: '2050 VP', price: 224000 },
          { id: 'val-3650', label: '3650 VP', price: 389000 }
        ]
      },
      {
        id: 'genshin',
        name: 'Genshin Impact',
        targetLabel: 'UID Genshin Impact',
        targetPlaceholder: 'Contoh: 801234567',
        hasZone: true,
        zoneLabel: 'Server (Asia / America / Europe)',
        zonePlaceholder: 'Contoh: Asia',
        hint: 'Masukkan 9 digit UID beserta nama server tujuan.',
        validator: (target, zone) => {
          if (!/^\d{9,10}$/.test(target)) {
            return 'UID Genshin Impact harus berupa 9 sampai 10 digit angka.';
          }
          if (!zone) {
            return 'Isi nama server terlebih dahulu (misalnya Asia).';
          }
          return '';
        },
        nominals: [
          { id: 'gi-welkin', label: 'Welkin Moon', price: 72000 },
          { id: 'gi-300', label: '300+30 Genesis Crystal', price: 72000 },
          { id: 'gi-980', label: '980+110 Genesis Crystal', price: 229000 },
          { id: 'gi-1980', label: '1980+260 Genesis Crystal', price: 449000 }
        ]
      }
    ],
    pulsa: [
      {
        id: 'pulsa-all',
        name: 'Pulsa Semua Operator',
        targetLabel: 'Nomor HP Tujuan',
        targetPlaceholder: 'Contoh: 081234567890',
        hasZone: false,
        hint: 'Masukkan nomor 08xx untuk mendeteksi operator otomatis.',
        validator: (target) => {
          if (!/^08\d{8,11}$/.test(target)) {
            return 'Nomor HP Indonesia harus diawali 08 dan terdiri dari 10 sampai 13 digit.';
          }
          return '';
        },
        nominals: [
          { id: 'pls-10', label: 'Pulsa Rp10.000', price: 11200 },
          { id: 'pls-25', label: 'Pulsa Rp25.000', price: 25800 },
          { id: 'pls-50', label: 'Pulsa Rp50.000', price: 50500 },
          { id: 'pls-100', label: 'Pulsa Rp100.000', price: 99500 }
        ]
      }
    ],
    data: [
      {
        id: 'data-all',
        name: 'Paket Data Internet',
        targetLabel: 'Nomor HP Tujuan',
        targetPlaceholder: 'Contoh: 081234567890',
        hasZone: false,
        hint: 'Masukkan nomor 08xx untuk memilih kuota harian atau bulanan.',
        validator: (target) => {
          if (!/^08\d{8,11}$/.test(target)) {
            return 'Nomor HP tujuan kuota harus diawali 08 (10 sampai 13 digit).';
          }
          return '';
        },
        nominals: [
          { id: 'dt-5gb', label: '5GB / 7 Hari', price: 18000 },
          { id: 'dt-12gb', label: '12GB / 14 Hari', price: 34000 },
          { id: 'dt-25gb', label: '25GB / 30 Hari', price: 62000 },
          { id: 'dt-50gb', label: '50GB / 30 Hari', price: 98000 },
          { id: 'dt-vip', label: 'Kuota Unlimited 30 Hari', price: 120000, premiumOnly: true }
        ]
      }
    ]
  };

  const CATEGORY_NAMES = {
    game: 'TopUp Game',
    pulsa: 'Pulsa Reguler',
    data: 'Paket Data'
  };

  const authGate = document.getElementById('topup-auth-gate');
  const authGateTitle = document.getElementById('auth-gate-title');
  const authGateDesc = document.getElementById('auth-gate-desc');
  const authGateActions = document.getElementById('auth-gate-actions');
  const authGateLoginLink = document.getElementById('auth-gate-login-link');
  const topupWorkspace = document.getElementById('topup-workspace');

  const memberAvatarImg = document.getElementById('member-avatar-img');
  const memberAvatarInitials = document.getElementById('member-avatar-initials');
  const memberName = document.getElementById('member-name');
  const memberEmail = document.getElementById('member-email');
  const memberRoleBadge = document.getElementById('member-role-badge');
  const topupAdminLink = document.getElementById('topup-admin-link');
  const premiumBanner = document.getElementById('premium-banner');
  const premiumBannerTitle = document.getElementById('premium-banner-title');
  const premiumBannerDesc = document.getElementById('premium-banner-desc');
  const premiumCountdownBadge = document.getElementById('premium-countdown-badge');
  const topupSignoutBtn = document.getElementById('topup-signout-btn');

  const serviceTabs = document.querySelectorAll('.service-tab');
  const productSelect = document.getElementById('product-select');
  const productHint = document.getElementById('product-hint');
  const targetLabel = document.getElementById('target-label');
  const targetInput = document.getElementById('target-input');
  const zoneGroup = document.getElementById('zone-group');
  const zoneLabel = document.getElementById('zone-label');
  const zoneInput = document.getElementById('zone-input');
  const nominalGrid = document.getElementById('nominal-grid');
  const paymentOptionBtns = document.querySelectorAll('.payment-option-btn');
  const promoInput = document.getElementById('promo-input');
  const applyPromoBtn = document.getElementById('apply-promo-btn');
  const clearPromoBtn = document.getElementById('clear-promo-btn');
  const promoStatus = document.getElementById('promo-status');
  const formFeedback = document.getElementById('form-feedback');
  const topupForm = document.getElementById('topup-form');
  const submitOrderBtn = document.getElementById('submit-order-btn');
  const resetOrderBtn = document.getElementById('reset-order-btn');

  const summaryBuyer = document.getElementById('summary-buyer');
  const summaryCategory = document.getElementById('summary-category');
  const summaryProduct = document.getElementById('summary-product');
  const summaryTarget = document.getElementById('summary-target');
  const summaryNominal = document.getElementById('summary-nominal');
  const summaryPayment = document.getElementById('summary-payment');
  const summaryPremiumRow = document.getElementById('summary-premium-row');
  const summaryPremiumDiscount = document.getElementById('summary-premium-discount');
  const summaryDiscountRow = document.getElementById('summary-discount-row');
  const summaryDiscount = document.getElementById('summary-discount');
  const summaryTotal = document.getElementById('summary-total');
  const summaryEmptyNote = document.getElementById('summary-empty-note');

  const historySearch = document.getElementById('history-search');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const historyEmpty = document.getElementById('history-empty');
  const historyList = document.getElementById('history-list');

  const orderModal = document.getElementById('order-modal');
  const orderModalBody = document.getElementById('order-modal-body');

  const state = {
    user: null,
    role: 'member',
    service: 'game',
    productId: 'mlbb',
    nominalId: null,
    payment: 'QRIS',
    promoCode: '',
    isSubmitting: false,
    lastTriggerEl: null,
    initializedForm: false
  };

  function isCurrentUserPremium() {
    return authApi.isPremiumRole(state.role);
  }

  function formatRupiah(value) {
    return 'Rp' + Number(value || 0).toLocaleString('id-ID');
  }

  function detectOperator(phone) {
    const clean = phone.replace(/\s+/g, '');
    if (/^08(11|12|13|21|22|23|51|52|53)/.test(clean)) return 'Telkomsel';
    if (/^08(14|15|16|55|56|57|58)/.test(clean)) return 'Indosat Ooredoo';
    if (/^08(17|18|19|59|77|78)/.test(clean)) return 'XL Axiata';
    if (/^08(31|32|33|38)/.test(clean)) return 'Axis';
    if (/^08(95|96|97|98|99)/.test(clean)) return 'Tri (3)';
    if (/^08(81|82|83|84|85|86|87|88|89)/.test(clean)) return 'Smartfren';
    return '';
  }

  function getActiveProduct() {
    const list = CATALOG[state.service] || [];
    return list.find((item) => item.id === state.productId) || list[0];
  }

  function getActiveNominal() {
    const product = getActiveProduct();
    if (!product || !state.nominalId) return null;
    const found = product.nominals.find((n) => n.id === state.nominalId) || null;
    if (found && found.premiumOnly && !isCurrentUserPremium()) return null;
    return found;
  }

  function computePremiumDiscount(subtotal) {
    if (!isCurrentUserPremium() || subtotal <= 0) return 0;
    return Math.round(subtotal * 0.05);
  }

  function computePromoDiscount(subtotal) {
    if (state.promoCode === 'ZEROIX5' && subtotal >= 15000) {
      return 2000;
    }
    return 0;
  }

  function showFormFeedback(message, type) {
    if (!formFeedback) return;
    formFeedback.textContent = message;
    formFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    formFeedback.hidden = false;
  }

  function clearFormFeedback() {
    if (!formFeedback) return;
    formFeedback.hidden = true;
    formFeedback.textContent = '';
  }

  function renderProductOptions() {
    if (!productSelect) return;
    const products = CATALOG[state.service] || [];
    productSelect.replaceChildren();
    products.forEach((product) => {
      const opt = document.createElement('option');
      opt.value = product.id;
      opt.textContent = product.name;
      productSelect.appendChild(opt);
    });
    if (!products.some((p) => p.id === state.productId)) {
      state.productId = products[0]?.id || '';
    }
    productSelect.value = state.productId;
  }

  function renderProductFields() {
    const product = getActiveProduct();
    if (!product) return;

    if (targetLabel) targetLabel.textContent = product.targetLabel;
    if (targetInput) {
      targetInput.placeholder = product.targetPlaceholder;
      targetInput.inputMode = state.service === 'pulsa' || state.service === 'data' ? 'tel' : 'text';
    }
    if (productHint) productHint.textContent = product.hint;

    if (zoneGroup && zoneLabel && zoneInput) {
      zoneGroup.hidden = !product.hasZone;
      if (product.hasZone) {
        zoneLabel.textContent = product.zoneLabel || 'Server / Zone ID';
        zoneInput.placeholder = product.zonePlaceholder || '';
      } else {
        zoneInput.value = '';
      }
    }
  }

  function renderNominals() {
    if (!nominalGrid) return;
    const product = getActiveProduct();
    nominalGrid.replaceChildren();
    if (!product) return;

    const userIsPremium = isCurrentUserPremium();

    product.nominals.forEach((nom) => {
      const isLocked = Boolean(nom.premiumOnly && !userIsPremium);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nominal-btn';
      if (isLocked) btn.classList.add('is-locked');
      btn.dataset.nominalId = nom.id;
      btn.disabled = isLocked;

      const isSelected = !isLocked && state.nominalId === nom.id;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));

      const nameSpan = document.createElement('span');
      nameSpan.className = 'nominal-name';
      nameSpan.textContent = nom.label;

      const priceSpan = document.createElement('span');
      priceSpan.className = 'nominal-price';
      priceSpan.textContent = formatRupiah(nom.price);

      btn.append(nameSpan, priceSpan);

      if (nom.premiumOnly) {
        const tagSpan = document.createElement('span');
        tagSpan.className = 'nominal-tag';
        tagSpan.textContent = isLocked ? 'Khusus Akun Premium' : 'Eksklusif Premium';
        btn.appendChild(tagSpan);
      }

      if (!isLocked) {
        btn.addEventListener('click', () => {
          state.nominalId = nom.id;
          clearFormFeedback();
          renderNominals();
          updateSummary();
        });
      }

      nominalGrid.appendChild(btn);
    });
  }

  function selectPaymentMethod(paymentName) {
    state.payment = paymentName || 'QRIS';
    paymentOptionBtns.forEach((btn) => {
      const active = btn.dataset.payment === state.payment;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    updateSummary();
  }

  function updateOperatorHint() {
    if (!productHint) return;
    const product = getActiveProduct();
    if (!product) return;

    if (state.service === 'pulsa' || state.service === 'data') {
      const op = detectOperator(targetInput?.value || '');
      productHint.textContent = op ? `Operator terdeteksi: ${op}` : product.hint;
    } else {
      productHint.textContent = product.hint;
    }
  }

  function updateSummary() {
    const product = getActiveProduct();
    const nominal = getActiveNominal();
    const rawTarget = (targetInput?.value || '').trim();
    const rawZone = (zoneInput?.value || '').trim();

    if (summaryBuyer) {
      summaryBuyer.textContent = state.user?.email || state.user?.displayName || '-';
    }
    if (summaryCategory) summaryCategory.textContent = CATEGORY_NAMES[state.service] || '';
    if (summaryProduct) summaryProduct.textContent = product ? product.name : '-';

    let targetDisplay = 'Belum diisi';
    if (rawTarget) {
      targetDisplay = product?.hasZone && rawZone ? `${rawTarget} (${rawZone})` : rawTarget;
    }
    if (summaryTarget) summaryTarget.textContent = targetDisplay;

    if (summaryNominal) summaryNominal.textContent = nominal ? nominal.label : 'Belum dipilih';
    if (summaryPayment) summaryPayment.textContent = state.payment;

    const subtotal = nominal ? nominal.price : 0;
    const premiumDiscount = computePremiumDiscount(subtotal);
    const promoDiscount = computePromoDiscount(subtotal);
    const finalTotal = Math.max(0, subtotal - premiumDiscount - promoDiscount);

    if (summaryPremiumRow && summaryPremiumDiscount) {
      summaryPremiumRow.hidden = premiumDiscount === 0;
      summaryPremiumDiscount.textContent = `-${formatRupiah(premiumDiscount)}`;
    }
    if (summaryDiscountRow && summaryDiscount) {
      summaryDiscountRow.hidden = promoDiscount === 0;
      summaryDiscount.textContent = `-${formatRupiah(promoDiscount)}`;
    }
    if (summaryTotal) summaryTotal.textContent = nominal ? formatRupiah(finalTotal) : 'Rp0';
    if (summaryEmptyNote) summaryEmptyNote.hidden = Boolean(nominal);
  }

  function switchService(newService, optionalProductId) {
    if (!CATALOG[newService]) return;
    state.service = newService;
    state.productId = optionalProductId || CATALOG[newService][0].id;
    state.nominalId = null;

    serviceTabs.forEach((tab) => {
      const active = tab.dataset.service === newService;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    clearFormFeedback();
    renderProductOptions();
    renderProductFields();
    renderNominals();
    updateOperatorHint();
    updateSummary();
  }

  /* Promo Handling */
  if (applyPromoBtn && promoInput && promoStatus) {
    applyPromoBtn.addEventListener('click', () => {
      const code = promoInput.value.trim().toUpperCase();
      if (!code) {
        promoStatus.textContent = 'Masukkan kode promo terlebih dahulu (contoh: ZEROIX5).';
        return;
      }
      if (code === 'ZEROIX5') {
        state.promoCode = 'ZEROIX5';
        promoInput.value = 'ZEROIX5';
        if (clearPromoBtn) clearPromoBtn.hidden = false;
        promoStatus.textContent = 'Kode ZEROIX5 aktif: potongan Rp2.000 untuk transaksi minimal Rp15.000.';
      } else {
        state.promoCode = '';
        if (clearPromoBtn) clearPromoBtn.hidden = true;
        promoStatus.textContent = `Kode "${code}" tidak dikenali. Gunakan kode contoh ZEROIX5.`;
      }
      updateSummary();
    });
  }

  if (clearPromoBtn && promoInput && promoStatus) {
    clearPromoBtn.addEventListener('click', () => {
      state.promoCode = '';
      promoInput.value = '';
      clearPromoBtn.hidden = true;
      promoStatus.textContent = 'Gunakan kode contoh ZEROIX5 untuk potongan Rp2.000 pada transaksi minimal Rp15.000.';
      updateSummary();
    });
  }

  /* Per-User Order History */
  function getHistoryStorageKey() {
    const uid = state.user?.uid || 'guest';
    return `zeroix_orders_${uid}`;
  }

  function loadHistoryItems() {
    try {
      const raw = window.localStorage.getItem(getHistoryStorageKey());
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistoryItem(item) {
    const items = loadHistoryItems();
    items.unshift(item);
    try {
      window.localStorage.setItem(getHistoryStorageKey(), JSON.stringify(items.slice(0, 20)));
    } catch {
      // Ignore storage quota issues
    }
    renderHistory();
  }

  function renderHistory() {
    if (!historyList || !historyEmpty) return;
    const query = (historySearch?.value || '').trim().toLowerCase();
    const allItems = loadHistoryItems();
    const filtered = allItems.filter((item) => {
      if (!query) return true;
      return (
        String(item.refCode || '').toLowerCase().includes(query) ||
        String(item.product || '').toLowerCase().includes(query) ||
        String(item.target || '').toLowerCase().includes(query)
      );
    });

    historyList.replaceChildren();
    if (filtered.length === 0) {
      historyList.hidden = true;
      historyEmpty.hidden = false;
      return;
    }

    historyEmpty.hidden = true;
    historyList.hidden = false;

    filtered.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'history-item';

      const left = document.createElement('div');
      const meta = document.createElement('div');
      meta.className = 'history-item-meta';

      const refBadge = document.createElement('span');
      refBadge.className = 'history-ref';
      refBadge.textContent = item.refCode;

      const dateSpan = document.createElement('span');
      dateSpan.className = 'review-item-date';
      dateSpan.textContent = new Date(item.createdAt).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });

      meta.append(refBadge, dateSpan);

      const title = document.createElement('p');
      title.className = 'history-title';
      title.textContent = `${item.product} (${item.nominal})`;

      const sub = document.createElement('p');
      sub.className = 'history-sub';
      sub.textContent = `Tujuan: ${item.target} · Bayar: ${item.payment}`;

      left.append(meta, title, sub);

      const right = document.createElement('div');
      right.className = 'history-item-right';

      const price = document.createElement('span');
      price.className = 'history-price';
      price.textContent = item.total;

      const actions = document.createElement('div');
      actions.className = 'history-item-actions';

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'btn-mini';
      viewBtn.textContent = 'Lihat Nota';
      viewBtn.addEventListener('click', () => openOrderReceiptModal(item, viewBtn));

      const repeatBtn = document.createElement('button');
      repeatBtn.type = 'button';
      repeatBtn.className = 'btn-mini';
      repeatBtn.textContent = 'Pesan Lagi';
      repeatBtn.addEventListener('click', () => {
        if (item.service && CATALOG[item.service]) {
          switchService(item.service, item.productId);
          if (item.nominalId) {
            state.nominalId = item.nominalId;
            renderNominals();
          }
          if (targetInput && item.rawTarget) targetInput.value = item.rawTarget;
          if (zoneInput && item.rawZone) zoneInput.value = item.rawZone;
          if (item.payment) selectPaymentMethod(item.payment);
          updateOperatorHint();
          updateSummary();
          document.getElementById('order')?.scrollIntoView({ behavior: 'smooth' });
        }
      });

      actions.append(viewBtn, repeatBtn);
      right.append(price, actions);
      li.append(left, right);
      historyList.appendChild(li);
    });
  }

  if (historySearch) {
    historySearch.addEventListener('input', renderHistory);
  }

  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener('click', () => {
      try {
        window.localStorage.removeItem(getHistoryStorageKey());
      } catch {
        // Ignore storage error
      }
      renderHistory();
    });
  }

  /* Accessible Receipt Modal */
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

  function openOrderReceiptModal(data, triggerEl) {
    if (!orderModal || !orderModalBody) return;
    orderModalBody.replaceChildren();

    const box = document.createElement('div');
    box.className = 'receipt-box';

    const statusBadge = document.createElement('span');
    statusBadge.className = 'receipt-status';
    statusBadge.textContent = 'Simulasi Berhasil (Data Contoh)';

    const dl = document.createElement('dl');
    dl.className = 'summary-list';

    const rows = [
      ['Kode Referensi', data.refCode],
      ['Akun Pembeli', data.buyerEmail || state.user?.email || '-'],
      ['Role Akun', authApi.getRoleLabel(state.role)],
      ['Kategori', data.category],
      ['Produk', data.product],
      ['Tujuan', data.target],
      ['Nominal', data.nominal],
      ['Metode Bayar', data.payment],
      ['Total Simulasi', data.total]
    ];

    rows.forEach(([label, val]) => {
      const row = document.createElement('div');
      row.className = 'summary-row';
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = val;
      row.append(dt, dd);
      dl.appendChild(row);
    });

    const note = document.createElement('p');
    note.className = 'summary-hint';
    note.style.marginBottom = '0';
    note.textContent = 'Belum ada tagihan nyata yang dibuat. Riwayat simulasi tersimpan pada akun Anda di browser ini.';

    box.append(statusBadge, dl, note);
    orderModalBody.appendChild(box);
    openModal(orderModal, triggerEl || submitOrderBtn);
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-close-modal');
      closeModal(document.getElementById(targetId));
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) closeModal(backdrop);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeModal(orderModal);
  });

  /* Form Event Listeners */
  serviceTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => switchService(tab.dataset.service));
    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const dir = event.key === 'ArrowRight' ? 1 : -1;
        const nextIndex = (index + dir + serviceTabs.length) % serviceTabs.length;
        const nextTab = serviceTabs[nextIndex];
        nextTab.focus();
        switchService(nextTab.dataset.service);
      }
    });
  });

  if (productSelect) {
    productSelect.addEventListener('change', () => {
      state.productId = productSelect.value;
      state.nominalId = null;
      clearFormFeedback();
      renderProductFields();
      renderNominals();
      updateOperatorHint();
      updateSummary();
    });
  }

  if (targetInput) {
    targetInput.addEventListener('input', () => {
      clearFormFeedback();
      updateOperatorHint();
      updateSummary();
    });
  }

  if (zoneInput) {
    zoneInput.addEventListener('input', () => {
      clearFormFeedback();
      updateSummary();
    });
  }

  paymentOptionBtns.forEach((btn) => {
    btn.addEventListener('click', () => selectPaymentMethod(btn.dataset.payment));
  });

  if (resetOrderBtn) {
    resetOrderBtn.addEventListener('click', () => {
      if (targetInput) targetInput.value = '';
      if (zoneInput) zoneInput.value = '';
      state.nominalId = null;
      clearFormFeedback();
      renderNominals();
      updateOperatorHint();
      updateSummary();
    });
  }

  if (topupForm) {
    topupForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (state.isSubmitting || !state.user) return;

      const product = getActiveProduct();
      const nominal = getActiveNominal();
      const rawTarget = (targetInput?.value || '').trim();
      const rawZone = (zoneInput?.value || '').trim();

      if (!rawTarget) {
        showFormFeedback(`Mohon isi ${product.targetLabel} terlebih dahulu.`, 'error');
        targetInput?.focus();
        return;
      }

      const validationMsg = product.validator(rawTarget, rawZone);
      if (validationMsg) {
        showFormFeedback(validationMsg, 'error');
        if (product.hasZone && !rawZone) zoneInput?.focus();
        else targetInput?.focus();
        return;
      }

      if (!nominal) {
        showFormFeedback('Pilih salah satu nominal terlebih dahulu.', 'error');
        nominalGrid?.querySelector('.nominal-btn')?.focus();
        return;
      }

      clearFormFeedback();
      state.isSubmitting = true;
      if (submitOrderBtn) {
        submitOrderBtn.disabled = true;
        submitOrderBtn.textContent = 'Memproses simulasi...';
      }

      window.setTimeout(() => {
        state.isSubmitting = false;
        if (submitOrderBtn) {
          submitOrderBtn.disabled = false;
          submitOrderBtn.textContent = 'Buat Pesanan Simulasi';
        }
        const premiumDiscount = computePremiumDiscount(nominal.price);
        const promoDiscount = computePromoDiscount(nominal.price);
        const totalPaid = Math.max(0, nominal.price - premiumDiscount - promoDiscount);
        const receipt = {
          refCode: 'SIM-' + String(Math.floor(100000 + Math.random() * 900000)),
          buyerEmail: state.user?.email || '-',
          service: state.service,
          productId: product.id,
          nominalId: nominal.id,
          rawTarget,
          rawZone,
          category: CATEGORY_NAMES[state.service],
          product: product.name,
          target: product.hasZone && rawZone ? `${rawTarget} (${rawZone})` : rawTarget,
          nominal: nominal.label,
          payment: state.payment,
          total: formatRupiah(totalPaid),
          createdAt: Date.now()
        };
        saveHistoryItem(receipt);
        openOrderReceiptModal(receipt, submitOrderBtn);
      }, 360);
    });
  }

  /* Auth Guard & Initial Query Params */
  function hydrateFromQueryParams() {
    if (state.initializedForm) return;
    state.initializedForm = true;
    const params = new URLSearchParams(window.location.search);
    const serviceParam = params.get('service');
    const productParam = params.get('product');
    const prefixParam = params.get('prefix');
    const paymentParam = params.get('payment');

    if (serviceParam && CATALOG[serviceParam]) {
      switchService(serviceParam, productParam || undefined);
    } else {
      switchService('game', 'mlbb');
    }

    if (prefixParam && targetInput && (state.service === 'pulsa' || state.service === 'data')) {
      targetInput.value = prefixParam;
      updateOperatorHint();
      updateSummary();
    }

    if (paymentParam) {
      selectPaymentMethod(paymentParam);
    }
  }

  let memberTimerInterval = null;

  function updateTopupCountdownBadge() {
    if (!premiumCountdownBadge) return;
    const role = state.role;
    const exp = authApi.getPremiumExpiresAt ? authApi.getPremiumExpiresAt() : null;
    const isExpired = authApi.isPremiumExpired ? authApi.isPremiumExpired() : false;

    if (role === 'admin') {
      premiumCountdownBadge.hidden = false;
      premiumCountdownBadge.className = 'timer-pill';
      premiumCountdownBadge.textContent = 'Permanen (Pemilik Mutlak)';
      return;
    }

    if (role === 'premium') {
      const countdown = authApi.formatRemainingCountdown(exp);
      premiumCountdownBadge.hidden = false;
      premiumCountdownBadge.className = `timer-pill${countdown.expired ? ' is-expired' : ''}`;
      premiumCountdownBadge.textContent = countdown.text;
      if (countdown.expired) {
        authApi.refreshUserRole();
      }
      return;
    }

    if (isExpired && exp) {
      premiumCountdownBadge.hidden = false;
      premiumCountdownBadge.className = 'timer-pill is-expired';
      premiumCountdownBadge.textContent = 'Masa aktif Premium habis';
      return;
    }

    premiumCountdownBadge.hidden = true;
  }

  function renderMemberBar(user, role) {
    const displayName = user.displayName || user.email || 'Pengguna Google';
    const email = user.email || '-';
    const initialChar = (displayName.trim()[0] || 'G').toUpperCase();
    const isAdmin = role === 'admin' && authApi.isAdminUser(user);
    const isPremium = authApi.isPremiumRole(role);
    const isExpired = authApi.isPremiumExpired ? authApi.isPremiumExpired() : false;

    if (memberName) memberName.textContent = `Halo, ${displayName}`;
    if (memberEmail) memberEmail.textContent = email;

    if (memberRoleBadge) {
      memberRoleBadge.textContent = authApi.getRoleLabel(role);
      memberRoleBadge.className = `role-badge${isAdmin ? ' is-admin' : isPremium ? ' is-premium' : ''}`;
    }

    if (topupAdminLink) {
      topupAdminLink.hidden = !isAdmin;
    }

    if (premiumBanner && premiumBannerTitle && premiumBannerDesc) {
      premiumBanner.classList.toggle('is-standard', !isPremium);
      if (isPremium) {
        premiumBannerTitle.textContent = isAdmin ? 'Status: Administrator Utama (Premium Aktif)' : 'Status: Role Premium Aktif';
        premiumBannerDesc.textContent = 'Anda mendapat diskon otomatis 5% untuk semua nominal serta akses paket eksklusif Premium.';
      } else if (isExpired) {
        premiumBannerTitle.textContent = 'Status Akun: Reguler (Masa Premium Berakhir)';
        premiumBannerDesc.textContent = 'Timer masa aktif Premium Anda telah habis. Hubungi administrator untuk memperpanjang durasi hari.';
      } else {
        premiumBannerTitle.textContent = 'Status Akun: Reguler';
        premiumBannerDesc.textContent = 'Akun yang ditandai sebagai Role Premium oleh administrator mendapat diskon otomatis 5% serta akses paket eksklusif.';
      }
    }

    updateTopupCountdownBadge();
    if (!memberTimerInterval && role === 'premium') {
      memberTimerInterval = window.setInterval(updateTopupCountdownBadge, 1000);
    } else if (memberTimerInterval && role !== 'premium') {
      window.clearInterval(memberTimerInterval);
      memberTimerInterval = null;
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
  }

  window.addEventListener('pagehide', () => {
    if (memberTimerInterval) {
      window.clearInterval(memberTimerInterval);
      memberTimerInterval = null;
    }
  });

  if (topupSignoutBtn) {
    topupSignoutBtn.addEventListener('click', async () => {
      topupSignoutBtn.disabled = true;
      await authApi.signOutGoogle();
      window.location.replace('login.html');
    });
  }

  authApi.subscribe((user, resolved, role) => {
    if (!resolved) {
      if (authGate) authGate.hidden = false;
      if (topupWorkspace) topupWorkspace.hidden = true;
      return;
    }

    if (!user) {
      state.user = null;
      state.role = 'guest';
      if (topupWorkspace) topupWorkspace.hidden = true;
      if (authGate) authGate.hidden = false;
      if (authGateTitle) authGateTitle.textContent = 'Login Diperlukan untuk Halaman TopUp';
      if (authGateDesc) {
        authGateDesc.textContent = 'Halaman TopUp hanya dapat diakses setelah Anda masuk dengan akun Google.';
      }
      const nextTarget = 'topup.html' + (window.location.search || '');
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
    if (topupWorkspace) topupWorkspace.hidden = false;
    renderMemberBar(user, state.role);
    hydrateFromQueryParams();
    renderNominals();
    updateSummary();
    renderHistory();
  });
})();
