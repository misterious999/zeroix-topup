(() => {
  'use strict';

  try {
    const savedTheme = String(window.localStorage.getItem('zeroix_theme_v1') || '').toLowerCase();
    const theme = savedTheme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  } catch {
    // ignore storage access error
  }

  const loadingCard = document.getElementById('pay-loading-card');
  const errorCard = document.getElementById('pay-error-card');
  const errorMsg = document.getElementById('pay-error-msg');
  const checkoutCard = document.getElementById('pay-checkout-card');

  const statusBadge = document.getElementById('pay-status-badge');
  const modeBadge = document.getElementById('pay-mode-badge');
  const countdownPill = document.getElementById('pay-countdown-pill');
  const orderTitle = document.getElementById('pay-order-title');
  const invoiceIdEl = document.getElementById('pay-invoice-id');
  const totalAmountEl = document.getElementById('pay-total-amount');
  const copyAmountBtn = document.getElementById('pay-copy-amount-btn');
  const breakdownText = document.getElementById('pay-breakdown-text');

  const qrSection = document.getElementById('pay-qr-section');
  const qrWrap = document.getElementById('pay-qr-wrap');
  const downloadQrBtn = document.getElementById('pay-download-qr-btn');
  const copyQrisBtn = document.getElementById('pay-copy-qris-btn');

  const paidSection = document.getElementById('pay-paid-section');
  const paidMeta = document.getElementById('pay-paid-meta');
  const printReceiptBtn = document.getElementById('pay-print-receipt-btn');
  const expiredSection = document.getElementById('pay-expired-section');
  const liveFeedback = document.getElementById('pay-live-feedback');
  const checkStatusBtn = document.getElementById('pay-check-status-btn');
  const merchantBadgeEl = document.getElementById('pay-merchant-badge');
  const csWaLink = document.getElementById('pay-cs-wa-link');

  const params = new URLSearchParams(window.location.search);
  const orderId = String(params.get('id') || '').trim();

  let currentPayment = null;
  let qrLib = null;
  let renderedQrisText = '';
  let pollTimer = null;
  let countdownTimer = null;

  function formatFriendlyStatus(status) {
    const s = String(status || '').trim().toUpperCase();
    if (s === 'PAID' || s === 'COMPLETED') return 'Lunas';
    if (s === 'PENDING') return 'Menunggu Bayar';
    if (s === 'EXPIRED') return 'Kedaluwarsa';
    if (s === 'CANCELLED') return 'Dibatalkan';
    return s || 'Menunggu Bayar';
  }

  function formatRupiah(val) {
    return 'Rp' + Math.round(Number(val || 0)).toLocaleString('id-ID');
  }

  let activeWorkerBase = '';

  function getWorkerCandidates() {
    const direct = String(window.ZEROIX_WORKER_URL || '').trim().replace(/\/+$/, '');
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

    if (activeWorkerBase) list.push(activeWorkerBase);
    if (proxyUrl && !list.includes(proxyUrl)) list.push(proxyUrl);
    if (direct && !list.includes(direct)) list.push(direct);
    return list;
  }

  async function fetchWorkerJsonWithFallback(path, timeoutMs = 9000) {
    const candidates = getWorkerCandidates();
    if (candidates.length === 0) return { missingWorker: true };
    let lastError = null;
    for (let i = 0; i < candidates.length; i += 1) {
      const base = candidates[i];
      const controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
      const timerId = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const res = await fetch(`${base}${path}`, {
          method: 'GET',
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          ...(controller ? { signal: controller.signal } : {})
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          activeWorkerBase = base;
          return { ok: true, res, data };
        }
        // Pada proxy 404 (mis. host non-Vercel), coba kandidat langsung; untuk error bisnis (404 order), teruskan
        if (i < candidates.length - 1 && (res.status === 404 || res.status >= 502) && !data?.ok && !data?.error) {
          continue;
        }
        return { ok: false, res, data };
      } catch (err) {
        lastError = err;
      } finally {
        if (timerId !== null) window.clearTimeout(timerId);
      }
    }
    throw lastError || new Error('Gagal terhubung ke server');
  }

  function showError(msg) {
    if (loadingCard) loadingCard.hidden = true;
    if (checkoutCard) checkoutCard.hidden = true;
    if (errorCard) errorCard.hidden = false;
    if (errorMsg) errorMsg.textContent = msg;
    stopTimers();
  }

  function showFeedback(message, type = 'success') {
    if (!liveFeedback) return;
    liveFeedback.textContent = message;
    liveFeedback.className = `form-feedback is-${type}`;
    liveFeedback.hidden = false;
  }

  async function renderQrCanvas(text) {
    if (!qrWrap || !text) return;
    if (renderedQrisText === text && qrWrap.querySelector('canvas')) return;
    renderedQrisText = text;
    qrWrap.replaceChildren();
    try {
      if (!qrLib) {
        qrLib = await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm');
      }
      const canvas = document.createElement('canvas');
      const isDark = document.documentElement.dataset.theme === 'dark';
      await qrLib.toCanvas(canvas, text, {
        width: 240,
        margin: 2,
        color: { dark: '#13141F', light: isDark ? '#C8CDE2' : '#FFFFFF' }
      });
      qrWrap.appendChild(canvas);
    } catch {
      const hint = document.createElement('p');
      hint.className = 'promo-hint';
      hint.textContent = 'Gambar QR tidak dapat dimuat offline; gunakan tombol Salin String QRIS di bawah.';
      qrWrap.appendChild(hint);
    }
  }

  function updateCountdown() {
    if (!countdownPill || !currentPayment) return;
    if (currentPayment.status === 'PAID') {
      countdownPill.textContent = 'LUNAS';
      countdownPill.classList.remove('is-expired');
      return;
    }
    if (currentPayment.status !== 'PENDING' || !currentPayment.expiresAt) {
      countdownPill.textContent = currentPayment.status || 'SELESAI';
      countdownPill.classList.add('is-expired');
      return;
    }
    const diffSec = Math.max(0, Math.floor((Number(currentPayment.expiresAt) - Date.now()) / 1000));
    const mm = String(Math.floor(diffSec / 60)).padStart(2, '0');
    const ss = String(diffSec % 60).padStart(2, '0');
    countdownPill.textContent = diffSec > 0 ? `Sisa ${mm}:${ss}` : 'Kedaluwarsa';
    countdownPill.classList.toggle('is-expired', diffSec <= 0);
  }

  function renderPayment(payment) {
    currentPayment = payment;
    if (loadingCard) loadingCard.hidden = true;
    if (errorCard) errorCard.hidden = true;
    if (checkoutCard) checkoutCard.hidden = false;

    const status = String(payment.status || 'PENDING').toUpperCase();
    if (statusBadge) {
      statusBadge.textContent = formatFriendlyStatus(status);
      statusBadge.className = `status-badge is-${status.toLowerCase()}`;
    }
    if (modeBadge) {
      modeBadge.textContent = payment.mode === 'test' ? 'MODE UJI COBA' : 'QRIS RESMI';
    }
    if (orderTitle) {
      orderTitle.textContent = payment.orderRef || 'Pembayaran Zeroix QRIS';
    }
    if (invoiceIdEl) {
      invoiceIdEl.textContent = `Invoice: ${payment.id}${payment.gatewayOrderId ? ` · Ref: ${payment.gatewayOrderId}` : ''}`;
    }
    const storeName = payment.merchant?.name || 'ZeroixID Merchant';
    const storeWa = String(payment.merchant?.whatsapp || '62895416479539').replace(/[^0-9]/g, '') || '62895416479539';
    if (merchantBadgeEl) {
      merchantBadgeEl.textContent = `Toko: ${storeName} · Owner: ${payment.merchant?.owner || 'Pstar7'}`;
    }
    if (csWaLink) {
      const msg = encodeURIComponent(
        `Halo CS ${storeName}, saya butuh bantuan untuk tagihan ${payment.id} senilai ${formatRupiah(payment.totalAmount)} (Status: ${formatFriendlyStatus(status)}).`
      );
      csWaLink.href = `https://wa.me/${storeWa}?text=${msg}`;
    }
    if (totalAmountEl) {
      totalAmountEl.textContent = formatRupiah(payment.totalAmount);
    }
    if (breakdownText) {
      breakdownText.textContent = `Pokok ${formatRupiah(payment.baseAmount)} + Biaya ${formatRupiah(payment.fee)} + Kode Unik ${Number(payment.uniqueCode || 0)}`;
    }

    updateCountdown();

    if (status === 'PAID') {
      if (qrSection) qrSection.hidden = true;
      if (expiredSection) expiredSection.hidden = true;
      if (paidSection) paidSection.hidden = false;
      if (checkStatusBtn) checkStatusBtn.hidden = true;
      if (paidMeta) {
        const paidTime = payment.paidAt
          ? `${new Date(payment.paidAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`
          : 'baru saja';
        paidMeta.textContent = `Dibayar lunas pada ${paidTime} senilai ${formatRupiah(payment.totalAmount)}.`;
      }
      stopTimers();
      return;
    }

    if (status === 'EXPIRED' || status === 'CANCELLED') {
      if (qrSection) qrSection.hidden = true;
      if (paidSection) paidSection.hidden = true;
      if (expiredSection) expiredSection.hidden = false;
      if (checkStatusBtn) checkStatusBtn.hidden = true;
      stopTimers();
      return;
    }

    if (qrSection) qrSection.hidden = false;
    if (paidSection) paidSection.hidden = true;
    if (expiredSection) expiredSection.hidden = true;
    if (checkStatusBtn) checkStatusBtn.hidden = false;
    if (payment.dynamicQris) {
      renderQrCanvas(payment.dynamicQris);
    }
  }

  async function fetchPaymentStatus(manual = false) {
    if (getWorkerCandidates().length === 0) {
      showError('Konfigurasi Cloudflare Worker belum disetel.');
      return;
    }
    if (!orderId) {
      showError('Parameter ?id= pembayaran tidak ditemukan pada tautan.');
      return;
    }

    if (manual && checkStatusBtn) {
      checkStatusBtn.disabled = true;
      checkStatusBtn.textContent = 'Memeriksa Status...';
    }

    try {
      const result = await fetchWorkerJsonWithFallback(`/gateway/public/orders/${encodeURIComponent(orderId)}`);
      if (result.missingWorker) {
        showError('Konfigurasi Cloudflare Worker belum disetel.');
        return;
      }
      const { res, data } = result;
      if (!res?.ok || !data?.ok || !data.payment) {
        if (!currentPayment) {
          showError(data?.error || 'Tagihan pembayaran tidak ditemukan.');
        } else if (manual) {
          showFeedback(data?.error || 'Gagal memperbarui status tagihan.', 'error');
        }
        return;
      }
      renderPayment(data.payment);
      if (manual) {
        showFeedback(
          data.payment.status === 'PAID'
            ? 'Pembayaran sudah Lunas!'
            : `Status saat ini masih: ${formatFriendlyStatus(data.payment.status)}.`,
          data.payment.status === 'PAID' ? 'success' : 'error'
        );
      }
    } catch {
      if (!currentPayment) {
        showError('Gagal terhubung ke server ZeroixID Merchant.');
      } else if (manual) {
        showFeedback('Koneksi gagal saat memeriksa status pembayaran.', 'error');
      }
    } finally {
      if (manual && checkStatusBtn) {
        checkStatusBtn.disabled = false;
        checkStatusBtn.textContent = 'Saya Sudah Bayar · Cek Status';
      }
    }
  }

  function stopTimers() {
    if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
    if (countdownTimer) {
      window.clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  async function copyText(text, btn) {
    if (!text || !btn) return;
    const orig = btn.textContent;
    try {
      await navigator.clipboard.writeText(String(text));
      btn.textContent = 'Tersalin!';
      window.setTimeout(() => { btn.textContent = orig; }, 1600);
    } catch {
      btn.textContent = 'Gagal salin';
      window.setTimeout(() => { btn.textContent = orig; }, 1600);
    }
  }

  if (copyAmountBtn) {
    copyAmountBtn.addEventListener('click', () => {
      if (currentPayment) copyText(String(currentPayment.totalAmount), copyAmountBtn);
    });
  }

  if (copyQrisBtn) {
    copyQrisBtn.addEventListener('click', () => {
      if (currentPayment?.dynamicQris) copyText(currentPayment.dynamicQris, copyQrisBtn);
    });
  }

  if (downloadQrBtn) {
    downloadQrBtn.addEventListener('click', () => {
      const canvas = qrWrap?.querySelector('canvas');
      if (!canvas) return;
      const link = document.createElement('a');
      link.download = `QRIS-${currentPayment?.id || 'Zeroix'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  }

  if (printReceiptBtn) {
    printReceiptBtn.addEventListener('click', () => window.print());
  }

  if (checkStatusBtn) {
    checkStatusBtn.addEventListener('click', () => fetchPaymentStatus(true));
  }

  function initPayStatusBox() {
    const headerActions = document.querySelector('.header-actions');
    if (!headerActions) return;

    const wrap = document.createElement('div');
    wrap.id = 'zx-site-status-wrap';
    wrap.className = 'zx-status-wrap';

    const btn = document.createElement('span');
    btn.id = 'zx-site-status-btn';
    btn.className = 'zx-status-box is-checking';
    btn.style.cursor = 'default';

    const dot = document.createElement('span');
    dot.className = 'zx-status-dot';
    dot.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.id = 'zx-site-status-label';
    label.textContent = 'Memeriksa...';

    btn.append(dot, label);
    wrap.appendChild(btn);
    headerActions.prepend(wrap);

    const applyPayStatus = (stateName) => {
      if (stateName === 'maintenance') {
        btn.className = 'zx-status-box is-maintenance';
        label.textContent = 'Maintenance';
      } else if (stateName === 'disconnected') {
        btn.className = 'zx-status-box is-disconnected';
        label.textContent = 'Terputus';
      } else {
        btn.className = 'zx-status-box is-connected';
        label.textContent = 'Terhubung';
      }
    };

    const checkPayHealth = async () => {
      if (getWorkerCandidates().length === 0 || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        applyPayStatus('disconnected');
        return;
      }
      try {
        const result = await fetchWorkerJsonWithFallback('/health');
        if (!result.ok || !result.data?.ok) {
          applyPayStatus('disconnected');
          return;
        }
        applyPayStatus(result.data.maintenance?.enabled ? 'maintenance' : 'connected');
      } catch {
        applyPayStatus('disconnected');
      }
    };

    checkPayHealth();
    window.addEventListener('online', checkPayHealth);
    window.addEventListener('offline', () => applyPayStatus('disconnected'));
  }

  initPayStatusBox();

  fetchPaymentStatus(false).then(() => {
    if (currentPayment && currentPayment.status === 'PENDING') {
      countdownTimer = window.setInterval(updateCountdown, 1000);
      pollTimer = window.setInterval(() => {
        if (!document.hidden && currentPayment?.status === 'PENDING') {
          fetchPaymentStatus(false);
        }
      }, 5000);
    }
  });

  window.addEventListener('pagehide', stopTimers);
})();
