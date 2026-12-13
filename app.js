(() => {
  'use strict';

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
          { id: 'ml-706', label: '706 Diamonds', price: 179000 }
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
          { id: 'ff-member', label: 'Membership Mingguan', price: 28500 }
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
          { id: 'dt-50gb', label: '50GB / 30 Hari', price: 98000 }
        ]
      }
    ]
  };

  const CATEGORY_NAMES = {
    game: 'TopUp Game',
    pulsa: 'Pulsa Reguler',
    data: 'Paket Data'
  };

  const state = {
    service: 'game',
    productId: 'mlbb',
    nominalId: null,
    payment: 'QRIS',
    isSubmitting: false,
    lastTriggerEl: null
  };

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
    return product.nominals.find((n) => n.id === state.nominalId) || null;
  }

  /* 1. Mobile Navigation */
  const menuToggleBtn = document.getElementById('menu-toggle-btn');
  const mobileNav = document.getElementById('mobile-nav');

  function setMobileMenuOpen(isOpen) {
    if (!menuToggleBtn || !mobileNav) return;
    menuToggleBtn.setAttribute('aria-expanded', String(isOpen));
    mobileNav.hidden = !isOpen;
  }

  if (menuToggleBtn && mobileNav) {
    menuToggleBtn.addEventListener('click', () => {
      const expanded = menuToggleBtn.getAttribute('aria-expanded') === 'true';
      setMobileMenuOpen(!expanded);
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMobileMenuOpen(false));
    });
  }

  /* 2. Interactive 3D Isometric Cube */
  const heroCube = document.getElementById('hero-cube');
  const cubeStage = document.getElementById('cube-stage');
  const cubeFaceBtns = document.querySelectorAll('.cube-face-btn');
  const FACE_ROTATIONS = {
    front: { x: -14, y: -24 },
    right: { x: -14, y: -114 },
    back: { x: -14, y: -204 },
    left: { x: -14, y: 66 }
  };

  let rotX = -16;
  let rotY = -34;
  let dragging = false;
  let movedDuringDrag = false;
  let startX = 0;
  let startY = 0;

  function applyCubeRotation() {
    if (!heroCube) return;
    heroCube.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
  }

  function setActiveCubeButton(faceKey) {
    cubeFaceBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.face === faceKey);
    });
  }

  if (cubeStage && heroCube) {
    cubeStage.addEventListener('pointerdown', (event) => {
      dragging = true;
      movedDuringDrag = false;
      startX = event.clientX;
      startY = event.clientY;
      heroCube.classList.add('is-dragging');
      if (cubeStage.setPointerCapture) {
        cubeStage.setPointerCapture(event.pointerId);
      }
    });

    cubeStage.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        movedDuringDrag = true;
      }
      startX = event.clientX;
      startY = event.clientY;
      rotY += dx * 0.55;
      rotX = Math.max(-45, Math.min(35, rotX - dy * 0.45));
      applyCubeRotation();
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      heroCube.classList.remove('is-dragging');
    };

    cubeStage.addEventListener('pointerup', endDrag);
    cubeStage.addEventListener('pointercancel', endDrag);

    heroCube.addEventListener('keydown', (event) => {
      const step = 20;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        rotY += step;
        applyCubeRotation();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        rotY -= step;
        applyCubeRotation();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        rotX = Math.min(35, rotX + step);
        applyCubeRotation();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        rotX = Math.max(-45, rotX - step);
        applyCubeRotation();
      }
    });

    heroCube.querySelectorAll('.cube-face[data-category]').forEach((faceEl) => {
      faceEl.addEventListener('click', () => {
        if (movedDuringDrag) return;
        const cat = faceEl.dataset.category;
        if (cat === 'pembayaran') {
          document.getElementById('pembayaran')?.scrollIntoView({ behavior: 'smooth' });
        } else if (CATALOG[cat]) {
          switchService(cat);
          document.getElementById('order')?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }

  cubeFaceBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const face = btn.dataset.face;
      const preset = FACE_ROTATIONS[face];
      if (preset) {
        rotX = preset.x;
        rotY = preset.y;
        applyCubeRotation();
        setActiveCubeButton(face);
      }
      const jump = btn.dataset.jumpCategory;
      if (jump && CATALOG[jump]) {
        switchService(jump);
      }
    });
  });

  /* 3. Catalog Filtering & Empty State */
  const catalogSearch = document.getElementById('catalog-search');
  const filterBtns = document.querySelectorAll('.chip-filter');
  const catalogCards = document.querySelectorAll('.iso-card');
  const catalogEmpty = document.getElementById('catalog-empty');
  const resetCatalogBtn = document.getElementById('reset-catalog-btn');
  let activeCatalogFilter = 'all';

  function filterCatalog() {
    const query = (catalogSearch?.value || '').trim().toLowerCase();
    let visibleCount = 0;

    catalogCards.forEach((card) => {
      const cat = card.dataset.category || '';
      const keywords = (card.dataset.keywords || '').toLowerCase();
      const title = (card.querySelector('.iso-card-title')?.textContent || '').toLowerCase();

      const matchesCat = activeCatalogFilter === 'all' || cat === activeCatalogFilter;
      const matchesQuery = !query || keywords.includes(query) || title.includes(query);
      const isVisible = matchesCat && matchesQuery;

      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    if (catalogEmpty) {
      catalogEmpty.hidden = visibleCount > 0;
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCatalogFilter = btn.dataset.filter || 'all';
      filterBtns.forEach((item) => {
        const active = item === btn;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      filterCatalog();
    });
  });

  if (catalogSearch) {
    catalogSearch.addEventListener('input', filterCatalog);
  }

  if (resetCatalogBtn) {
    resetCatalogBtn.addEventListener('click', () => {
      if (catalogSearch) catalogSearch.value = '';
      activeCatalogFilter = 'all';
      filterBtns.forEach((item) => {
        const active = item.dataset.filter === 'all';
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      filterCatalog();
    });
  }

  catalogCards.forEach((card) => {
    card.addEventListener('click', () => {
      const cat = card.dataset.category;
      const pid = card.dataset.productId;
      catalogCards.forEach((c) => c.classList.remove('is-selected'));
      card.classList.add('is-selected');
      if (cat && CATALOG[cat]) {
        switchService(cat, pid);
        document.getElementById('order')?.scrollIntoView({ behavior: 'smooth' });
        document.getElementById('target-input')?.focus({ preventScroll: true });
      }
    });
  });

  /* 4. TopUp Order Workbench */
  const serviceTabs = document.querySelectorAll('.service-tab');
  const productSelect = document.getElementById('product-select');
  const productHint = document.getElementById('product-hint');
  const targetLabel = document.getElementById('target-label');
  const targetInput = document.getElementById('target-input');
  const zoneGroup = document.getElementById('zone-group');
  const zoneLabel = document.getElementById('zone-label');
  const zoneInput = document.getElementById('zone-input');
  const nominalGrid = document.getElementById('nominal-grid');
  const formFeedback = document.getElementById('form-feedback');
  const topupForm = document.getElementById('topup-form');
  const submitOrderBtn = document.getElementById('submit-order-btn');
  const resetOrderBtn = document.getElementById('reset-order-btn');

  const summaryCategory = document.getElementById('summary-category');
  const summaryProduct = document.getElementById('summary-product');
  const summaryTarget = document.getElementById('summary-target');
  const summaryNominal = document.getElementById('summary-nominal');
  const summaryPayment = document.getElementById('summary-payment');
  const summaryTotal = document.getElementById('summary-total');
  const summaryEmptyNote = document.getElementById('summary-empty-note');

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

    product.nominals.forEach((nom) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nominal-btn';
      btn.dataset.nominalId = nom.id;
      const isSelected = state.nominalId === nom.id;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));

      const nameSpan = document.createElement('span');
      nameSpan.className = 'nominal-name';
      nameSpan.textContent = nom.label;

      const priceSpan = document.createElement('span');
      priceSpan.className = 'nominal-price';
      priceSpan.textContent = formatRupiah(nom.price);

      btn.append(nameSpan, priceSpan);
      btn.addEventListener('click', () => {
        state.nominalId = nom.id;
        clearFormFeedback();
        renderNominals();
        updateSummary();
      });

      nominalGrid.appendChild(btn);
    });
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

    if (summaryCategory) summaryCategory.textContent = CATEGORY_NAMES[state.service] || '';
    if (summaryProduct) summaryProduct.textContent = product ? product.name : '-';

    let targetDisplay = 'Belum diisi';
    if (rawTarget) {
      targetDisplay = product?.hasZone && rawZone ? `${rawTarget} (${rawZone})` : rawTarget;
    }
    if (summaryTarget) summaryTarget.textContent = targetDisplay;

    if (summaryNominal) summaryNominal.textContent = nominal ? nominal.label : 'Belum dipilih';
    if (summaryPayment) summaryPayment.textContent = state.payment;
    if (summaryTotal) summaryTotal.textContent = nominal ? formatRupiah(nominal.price) : 'Rp0';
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

  serviceTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      switchService(tab.dataset.service);
    });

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
      if (state.isSubmitting) return;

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
        if (product.hasZone && !rawZone) {
          zoneInput?.focus();
        } else {
          targetInput?.focus();
        }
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
        openOrderReceiptModal({
          refCode: 'SIM-' + String(Math.floor(100000 + Math.random() * 900000)),
          category: CATEGORY_NAMES[state.service],
          product: product.name,
          target: product.hasZone && rawZone ? `${rawTarget} (${rawZone})` : rawTarget,
          nominal: nominal.label,
          payment: state.payment,
          total: formatRupiah(nominal.price)
        });
      }, 360);
    });
  }

  /* 5. Stacked 4-Layer Process Sync */
  const isoLayers = document.querySelectorAll('.iso-layer');
  const stepCards = document.querySelectorAll('.step-card');

  function activateProcessStep(stepNumber) {
    isoLayers.forEach((layer) => {
      layer.classList.toggle('is-active', layer.dataset.step === stepNumber);
    });
    stepCards.forEach((card) => {
      card.classList.toggle('is-active', card.dataset.step === stepNumber);
    });
  }

  [...isoLayers, ...stepCards].forEach((el) => {
    const step = el.dataset.step;
    el.addEventListener('click', () => activateProcessStep(step));
    el.addEventListener('mouseenter', () => activateProcessStep(step));
    el.addEventListener('focus', () => activateProcessStep(step));
  });

  /* 6. Payment & Operator Chips */
  const paymentChips = document.querySelectorAll('.tool-chip[data-payment]');
  paymentChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.payment = chip.dataset.payment || 'QRIS';
      paymentChips.forEach((item) => {
        const active = item === chip;
        item.classList.toggle('is-selected', active);
        item.setAttribute('aria-pressed', String(active));
      });
      updateSummary();
    });
  });

  const operatorJumpBtns = document.querySelectorAll('.operator-jump[data-prefix]');
  operatorJumpBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const prefix = btn.dataset.prefix || '0812';
      switchService('pulsa');
      if (targetInput) {
        targetInput.value = prefix;
        updateOperatorHint();
        updateSummary();
      }
      document.getElementById('order')?.scrollIntoView({ behavior: 'smooth' });
      targetInput?.focus({ preventScroll: true });
    });
  });

  /* 7. Accessible Order Modal */
  const orderModal = document.getElementById('order-modal');
  const orderModalBody = document.getElementById('order-modal-body');

  function openModal(modalEl, triggerEl) {
    if (!modalEl) return;
    state.lastTriggerEl = triggerEl || document.activeElement;
    modalEl.hidden = false;
    const focusTarget = modalEl.querySelector('button, input, textarea, [href]');
    focusTarget?.focus();
  }

  function closeModal(modalEl) {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    if (state.lastTriggerEl && typeof state.lastTriggerEl.focus === 'function') {
      state.lastTriggerEl.focus();
      state.lastTriggerEl = null;
    }
  }

  function openOrderReceiptModal(data) {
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
    note.textContent = 'Belum ada tagihan nyata yang dibuat. Tampilan ini siap dihubungkan ke endpoint backend atau provider TopUp Anda.';

    box.append(statusBadge, dl, note);
    orderModalBody.appendChild(box);
    openModal(orderModal, submitOrderBtn);
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-close-modal');
      closeModal(document.getElementById(targetId));
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        closeModal(backdrop);
      }
    });
  });

  const authModal = document.getElementById('auth-modal');

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeModal(orderModal);
      closeModal(authModal);
      setMobileMenuOpen(false);
    }
  });

  /* 8. Firebase Realtime Database: Komentar & Sistem Bintang */
  const firebaseCfg = window.ZEROIX_FIREBASE_CONFIG || {};
  const FIREBASE_DB_URL = (firebaseCfg.databaseURL || 'https://website--topup-default-rtdb.asia-southeast1.firebasedatabase.app').replace(/\/+$/, '');
  const FIREBASE_COMMENTS_ENDPOINT = `${FIREBASE_DB_URL}/comments.json`;

  const reviewForm = document.getElementById('review-form');
  const reviewNameInput = document.getElementById('review-name');
  const reviewCommentInput = document.getElementById('review-comment');
  const reviewFormFeedback = document.getElementById('review-form-feedback');
  const reviewSubmitBtn = document.getElementById('review-submit-btn');
  const starButtons = document.querySelectorAll('.star-btn');
  const starValueLabel = document.getElementById('star-value-label');
  const ratingSummaryText = document.getElementById('rating-summary-text');

  const reviewsLoading = document.getElementById('reviews-loading');
  const reviewsError = document.getElementById('reviews-error');
  const reviewsErrorMsg = document.getElementById('reviews-error-msg');
  const reviewsEmpty = document.getElementById('reviews-empty');
  const reviewsList = document.getElementById('reviews-list');
  const refreshReviewsBtn = document.getElementById('refresh-reviews-btn');
  const retryReviewsBtn = document.getElementById('retry-reviews-btn');

  let selectedRating = 5;
  let isPostingReview = false;
  let reviewsEventSource = null;

  function setStarRating(value) {
    selectedRating = Math.max(1, Math.min(5, Number(value) || 5));
    starButtons.forEach((btn) => {
      const starNum = Number(btn.dataset.star);
      const isFilled = starNum <= selectedRating;
      const isExact = starNum === selectedRating;
      btn.classList.toggle('is-active', isFilled);
      btn.setAttribute('aria-checked', String(isExact));
    });
    if (starValueLabel) {
      starValueLabel.textContent = `${selectedRating} / 5 bintang`;
    }
  }

  starButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      setStarRating(btn.dataset.star);
    });

    btn.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
        event.preventDefault();
        const nextIdx = Math.min(starButtons.length - 1, idx + 1);
        starButtons[nextIdx].focus();
        setStarRating(starButtons[nextIdx].dataset.star);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
        event.preventDefault();
        const prevIdx = Math.max(0, idx - 1);
        starButtons[prevIdx].focus();
        setStarRating(starButtons[prevIdx].dataset.star);
      }
    });
  });

  function showReviewFormFeedback(message, type) {
    if (!reviewFormFeedback) return;
    reviewFormFeedback.textContent = message;
    reviewFormFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    reviewFormFeedback.hidden = false;
  }

  function clearReviewFormFeedback() {
    if (!reviewFormFeedback) return;
    reviewFormFeedback.hidden = true;
    reviewFormFeedback.textContent = '';
  }

  function setReviewsViewState(mode, errorText) {
    if (reviewsLoading) reviewsLoading.hidden = mode !== 'loading';
    if (reviewsError) reviewsError.hidden = mode !== 'error';
    if (reviewsEmpty) reviewsEmpty.hidden = mode !== 'empty';
    if (reviewsList) reviewsList.hidden = mode !== 'list';
    if (mode === 'error' && reviewsErrorMsg) {
      reviewsErrorMsg.textContent = errorText || 'Gagal memuat komentar dari Firebase.';
    }
  }

  function formatCommentDate(timestamp) {
    if (!timestamp) return 'Baru saja';
    const d = new Date(Number(timestamp));
    if (Number.isNaN(d.getTime())) return 'Baru saja';
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function createMiniStarSvg(filled) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M12 2.5L14.9 8.4L21.4 9.3L16.7 13.9L17.8 20.4L12 17.3L6.2 20.4L7.3 13.9L2.6 9.3L9.1 8.4L12 2.5Z');
    path.setAttribute('fill', filled ? '#F6CF4E' : '#FFFFFF');
    path.setAttribute('stroke', '#16123B');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);
    return svg;
  }

  function renderReviewsData(rawObj) {
    const entries = rawObj && typeof rawObj === 'object'
      ? Object.entries(rawObj)
          .map(([id, item]) => ({ id, ...(item || {}) }))
          .filter((item) => item.name && item.comment)
          .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0))
      : [];

    if (entries.length === 0) {
      if (ratingSummaryText) ratingSummaryText.textContent = 'Belum ada rating';
      if (reviewsList) reviewsList.replaceChildren();
      setReviewsViewState('empty');
      return;
    }

    const totalStars = entries.reduce((sum, item) => {
      const r = Math.max(1, Math.min(5, Number(item.rating) || 5));
      return sum + r;
    }, 0);
    const avg = (totalStars / entries.length).toFixed(1);
    if (ratingSummaryText) {
      ratingSummaryText.textContent = `${avg} / 5 (${entries.length} ulasan)`;
    }

    if (reviewsList) {
      reviewsList.replaceChildren();
      entries.forEach((entry) => {
        const li = document.createElement('li');
        li.className = 'review-item';

        const top = document.createElement('div');
        top.className = 'review-item-top';

        const author = document.createElement('span');
        author.className = 'review-author';
        author.textContent = String(entry.name);

        const starsBox = document.createElement('span');
        starsBox.className = 'review-stars-display';
        const ratingVal = Math.max(1, Math.min(5, Number(entry.rating) || 5));
        for (let i = 1; i <= 5; i += 1) {
          starsBox.appendChild(createMiniStarSvg(i <= ratingVal));
        }
        const scoreText = document.createElement('span');
        scoreText.textContent = `${ratingVal}/5`;
        starsBox.appendChild(scoreText);

        top.append(author, starsBox);

        const text = document.createElement('p');
        text.className = 'review-item-text';
        text.textContent = String(entry.comment);

        const dateEl = document.createElement('span');
        dateEl.className = 'review-item-date';
        dateEl.textContent = formatCommentDate(entry.createdAt);

        li.append(top, text, dateEl);
        reviewsList.appendChild(li);
      });
    }

    setReviewsViewState('list');
  }

  function startRealtimeReviewsStream() {
    if (typeof window.EventSource !== 'function' || reviewsEventSource) return;
    try {
      reviewsEventSource = new window.EventSource(FIREBASE_COMMENTS_ENDPOINT);
      reviewsEventSource.addEventListener('put', () => {
        loadReviews({ silent: true });
      });
      reviewsEventSource.addEventListener('patch', () => {
        loadReviews({ silent: true });
      });
      reviewsEventSource.addEventListener('error', () => {
        reviewsEventSource?.close();
        reviewsEventSource = null;
      });
    } catch {
      reviewsEventSource = null;
    }
  }

  async function loadReviews(options = {}) {
    if (!options.silent) {
      setReviewsViewState('loading');
    }
    try {
      const response = await fetch(FIREBASE_COMMENTS_ENDPOINT, {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });

      if (!response.ok) {
        let reason = `Status HTTP ${response.status}`;
        try {
          const errBody = await response.json();
          if (errBody?.error) reason = `${errBody.error} (HTTP ${response.status})`;
        } catch {
          // ignore JSON parse failure on error body
        }
        if (ratingSummaryText) ratingSummaryText.textContent = 'Menunggu izin database';
        setReviewsViewState('error', `Tidak dapat memuat komentar: ${reason}.`);
        return;
      }

      const data = await response.json();
      renderReviewsData(data);
      startRealtimeReviewsStream();
    } catch {
      if (ratingSummaryText) ratingSummaryText.textContent = 'Offline / gagal terhubung';
      setReviewsViewState('error', 'Koneksi ke Firebase Realtime Database gagal. Periksa jaringan Anda.');
    }
  }

  if (refreshReviewsBtn) {
    refreshReviewsBtn.addEventListener('click', () => loadReviews());
  }

  if (retryReviewsBtn) {
    retryReviewsBtn.addEventListener('click', () => loadReviews());
  }

  if (reviewForm) {
    reviewForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (isPostingReview) return;

      const nameVal = (reviewNameInput?.value || '').trim();
      const commentVal = (reviewCommentInput?.value || '').trim();

      if (nameVal.length < 2) {
        showReviewFormFeedback('Nama pengunjung minimal 2 karakter.', 'error');
        reviewNameInput?.focus();
        return;
      }

      if (commentVal.length < 3) {
        showReviewFormFeedback('Tulis komentar minimal 3 karakter.', 'error');
        reviewCommentInput?.focus();
        return;
      }

      clearReviewFormFeedback();
      isPostingReview = true;
      if (reviewSubmitBtn) {
        reviewSubmitBtn.disabled = true;
        reviewSubmitBtn.textContent = 'Mengirim ke Firebase...';
      }

      try {
        const response = await fetch(FIREBASE_COMMENTS_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: nameVal,
            rating: selectedRating,
            comment: commentVal,
            createdAt: Date.now()
          })
        });

        if (!response.ok) {
          let errReason = `HTTP ${response.status}`;
          try {
            const errJson = await response.json();
            if (errJson?.error) errReason = `${errJson.error} (HTTP ${response.status})`;
          } catch {
            // ignore parse error
          }
          showReviewFormFeedback(
            `Gagal menyimpan komentar ke Firebase: ${errReason}. Periksa Rules Realtime Database node /comments.`,
            'error'
          );
          return;
        }

        reviewForm.reset();
        setStarRating(5);
        showReviewFormFeedback('Komentar dan rating bintang Anda berhasil tersimpan di Firebase.', 'success');
        await loadReviews();
      } catch {
        showReviewFormFeedback('Gagal mengirim komentar karena gangguan jaringan.', 'error');
      } finally {
        isPostingReview = false;
        if (reviewSubmitBtn) {
          reviewSubmitBtn.disabled = false;
          reviewSubmitBtn.textContent = 'Kirim Komentar';
        }
      }
    });
  }

  window.addEventListener('pagehide', () => {
    reviewsEventSource?.close();
    reviewsEventSource = null;
  });

  /* 9. Firebase Google Authentication & Simpan Data Gmail ke /users */
  const openAuthBtn = document.getElementById('open-auth-btn');
  const mobileAuthBtn = document.getElementById('mobile-auth-btn');
  const headerAuthLabel = document.getElementById('header-auth-label');
  const headerAuthAvatar = document.getElementById('header-auth-avatar');
  const headerAvatarImg = document.getElementById('header-avatar-img');
  const headerAuthIcon = document.getElementById('header-auth-icon');

  const authSignedOutView = document.getElementById('auth-signed-out-view');
  const authSignedInView = document.getElementById('auth-signed-in-view');
  const authConfigWarning = document.getElementById('auth-config-warning');
  const googleSignInBtn = document.getElementById('google-signin-btn');
  const googleSignInLabel = document.getElementById('google-signin-label');
  const googleSignOutBtn = document.getElementById('google-signout-btn');
  const authFeedback = document.getElementById('auth-feedback');

  const authProfileImg = document.getElementById('auth-profile-img');
  const authProfileInitials = document.getElementById('auth-profile-initials');
  const authProfileName = document.getElementById('auth-profile-name');
  const authProfileEmail = document.getElementById('auth-profile-email');
  const authSyncStatus = document.getElementById('auth-sync-status');

  const authState = {
    sdk: null,
    app: null,
    auth: null,
    user: null,
    busy: false
  };

  function hasValidAuthConfig(cfg) {
    if (!cfg || typeof cfg !== 'object') return false;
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

  function showAuthFeedback(message, type) {
    if (!authFeedback) return;
    authFeedback.textContent = message;
    authFeedback.className = `form-feedback ${type === 'error' ? 'is-error' : 'is-success'}`;
    authFeedback.hidden = false;
  }

  function clearAuthFeedback() {
    if (!authFeedback) return;
    authFeedback.hidden = true;
    authFeedback.textContent = '';
  }

  function renderAuthUI(user) {
    authState.user = user || null;
    const isConfigured = hasValidAuthConfig(firebaseCfg);

    if (authConfigWarning) {
      authConfigWarning.hidden = isConfigured || Boolean(user);
    }

    if (authSignedOutView) authSignedOutView.hidden = Boolean(user);
    if (authSignedInView) authSignedInView.hidden = !user;

    if (!user) {
      if (openAuthBtn) openAuthBtn.classList.remove('is-signed-in');
      if (headerAuthLabel) headerAuthLabel.textContent = 'Masuk';
      if (headerAuthAvatar) headerAuthAvatar.hidden = true;
      if (headerAuthIcon) headerAuthIcon.hidden = false;
      if (mobileAuthBtn) mobileAuthBtn.textContent = 'Masuk dengan Google';
      return;
    }

    const displayName = user.displayName || user.email || 'Akun Google';
    const shortName = displayName.split(' ')[0];
    const email = user.email || '-';
    const initialChar = (displayName.trim()[0] || 'G').toUpperCase();

    if (openAuthBtn) openAuthBtn.classList.add('is-signed-in');
    if (headerAuthLabel) headerAuthLabel.textContent = shortName;
    if (mobileAuthBtn) mobileAuthBtn.textContent = `Akun: ${email}`;

    if (user.photoURL && headerAvatarImg && headerAuthAvatar && headerAuthIcon) {
      headerAvatarImg.src = user.photoURL;
      headerAvatarImg.alt = displayName;
      headerAuthAvatar.hidden = false;
      headerAuthIcon.hidden = true;
      headerAvatarImg.onerror = () => {
        headerAuthAvatar.hidden = true;
        headerAuthIcon.hidden = false;
      };
    } else if (headerAuthAvatar && headerAuthIcon) {
      headerAuthAvatar.hidden = true;
      headerAuthIcon.hidden = false;
    }

    if (authProfileName) authProfileName.textContent = displayName;
    if (authProfileEmail) authProfileEmail.textContent = email;

    if (user.photoURL && authProfileImg && authProfileInitials) {
      authProfileImg.src = user.photoURL;
      authProfileImg.hidden = false;
      authProfileInitials.hidden = true;
      authProfileImg.onerror = () => {
        authProfileImg.hidden = true;
        authProfileInitials.hidden = false;
        authProfileInitials.textContent = initialChar;
      };
    } else if (authProfileImg && authProfileInitials) {
      authProfileImg.hidden = true;
      authProfileInitials.hidden = false;
      authProfileInitials.textContent = initialChar;
    }

    if (reviewNameInput && !reviewNameInput.value.trim()) {
      reviewNameInput.value = displayName;
    }
  }

  async function saveGmailUserToDatabase(user) {
    if (!user || !authSyncStatus) return;
    authSyncStatus.classList.remove('is-error');
    authSyncStatus.textContent = 'Menyimpan data Gmail ke Firebase Realtime Database...';

    try {
      const idToken = typeof user.getIdToken === 'function' ? await user.getIdToken() : '';
      const tokenQuery = idToken ? `?auth=${encodeURIComponent(idToken)}` : '';
      const userEndpoint = `${FIREBASE_DB_URL}/users/${encodeURIComponent(user.uid)}.json${tokenQuery}`;

      const payload = {
        uid: user.uid,
        name: user.displayName || 'Pengguna Google',
        email: user.email || '',
        photoUrl: user.photoURL || '',
        provider: 'google.com',
        lastLoginAt: Date.now()
      };

      const res = await fetch(userEndpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        let reason = `HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          if (errJson?.error) reason = `${errJson.error} (HTTP ${res.status})`;
        } catch {
          // ignore parse error
        }
        authSyncStatus.classList.add('is-error');
        authSyncStatus.textContent = `Login berhasil, tetapi gagal menulis ke /users: ${reason}.`;
        return;
      }

      authSyncStatus.textContent = `Data Gmail (${user.email}) tersimpan ke Firebase (/users).`;
    } catch {
      authSyncStatus.classList.add('is-error');
      authSyncStatus.textContent = 'Gagal menyinkronkan data Gmail ke Firebase karena gangguan jaringan.';
    }
  }

  async function ensureFirebaseAuth() {
    if (authState.auth && authState.sdk) {
      return authState;
    }
    const [appMod, authMod] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js')
    ]);
    const existingApps = appMod.getApps();
    const app = existingApps.length ? existingApps[0] : appMod.initializeApp(firebaseCfg);
    const auth = authMod.getAuth(app);
    authState.sdk = authMod;
    authState.app = app;
    authState.auth = auth;

    authMod.onAuthStateChanged(auth, async (user) => {
      renderAuthUI(user);
      if (user) {
        await saveGmailUserToDatabase(user);
      }
    });

    try {
      await authMod.getRedirectResult(auth);
    } catch {
      // ignore empty or cancelled redirect result
    }

    return authState;
  }

  function openAuthDialog(triggerEl) {
    setMobileMenuOpen(false);
    clearAuthFeedback();
    renderAuthUI(authState.user);
    openModal(authModal, triggerEl);
  }

  if (openAuthBtn) {
    openAuthBtn.addEventListener('click', () => openAuthDialog(openAuthBtn));
  }

  if (mobileAuthBtn) {
    mobileAuthBtn.addEventListener('click', () => openAuthDialog(mobileAuthBtn));
  }

  if (googleSignInBtn) {
    googleSignInBtn.addEventListener('click', async () => {
      if (authState.busy) return;
      clearAuthFeedback();

      if (window.location.protocol === 'file:') {
        showAuthFeedback('Login Google memerlukan server http://localhost atau https:// (tidak bisa melalui file://).', 'error');
        return;
      }

      if (!hasValidAuthConfig(firebaseCfg)) {
        showAuthFeedback('Isi apiKey dan appId di firebase-config.js terlebih dahulu agar terhubung ke Firebase Authentication.', 'error');
        return;
      }

      authState.busy = true;
      googleSignInBtn.disabled = true;
      if (googleSignInLabel) googleSignInLabel.textContent = 'Menghubungkan ke Google...';

      try {
        const { auth, sdk } = await ensureFirebaseAuth();
        const provider = new sdk.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });

        await sdk.signInWithPopup(auth, provider);
        showAuthFeedback('Login Google berhasil.', 'success');
      } catch (err) {
        const code = err?.code || '';
        if (code === 'auth/popup-blocked' && authState.sdk && authState.auth) {
          const provider = new authState.sdk.GoogleAuthProvider();
          provider.setCustomParameters({ prompt: 'select_account' });
          await authState.sdk.signInWithRedirect(authState.auth, provider);
          return;
        }
        if (code === 'auth/popup-closed-by-user') {
          showAuthFeedback('Jendela pilihan akun Google ditutup sebelum selesai.', 'error');
        } else if (code === 'auth/unauthorized-domain') {
          showAuthFeedback('Domain ini belum terdaftar di Authorized Domains Firebase Authentication.', 'error');
        } else if (code === 'auth/operation-not-allowed') {
          showAuthFeedback('Aktifkan provider Google di Firebase Console -> Authentication -> Sign-in method.', 'error');
        } else {
          showAuthFeedback(`Gagal login Google${code ? ` (${code})` : ''}. Periksa konfigurasi Firebase Anda.`, 'error');
        }
      } finally {
        authState.busy = false;
        googleSignInBtn.disabled = false;
        if (googleSignInLabel) googleSignInLabel.textContent = 'Lanjutkan dengan Google';
      }
    });
  }

  if (googleSignOutBtn) {
    googleSignOutBtn.addEventListener('click', async () => {
      clearAuthFeedback();
      if (!authState.auth || !authState.sdk) {
        renderAuthUI(null);
        return;
      }
      googleSignOutBtn.disabled = true;
      try {
        await authState.sdk.signOut(authState.auth);
        showAuthFeedback('Anda sudah keluar dari akun Google.', 'success');
      } catch {
        showAuthFeedback('Gagal keluar dari akun Google.', 'error');
      } finally {
        googleSignOutBtn.disabled = false;
      }
    });
  }

  /* Initial Render */
  switchService('game', 'mlbb');
  setStarRating(5);
  loadReviews();
  renderAuthUI(null);
  if (hasValidAuthConfig(firebaseCfg) && window.location.protocol !== 'file:') {
    ensureFirebaseAuth().catch(() => {
      // Keep UI usable even if offline when initializing optional Firebase Auth SDK
    });
  }
})();
