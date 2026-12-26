(() => {
  'use strict';

  const authApi = window.ZeroixAuth;
  if (!authApi) return;

  const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
  const WIB_MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const authGate = document.getElementById('stats-auth-gate');
  const authGateTitle = document.getElementById('stats-gate-title');
  const authGateDesc = document.getElementById('stats-gate-desc');
  const authGateActions = document.getElementById('stats-gate-actions');
  const authGateLoginLink = document.getElementById('stats-gate-login-link');
  const workspace = document.getElementById('stats-workspace');

  const merchantNameEl = document.getElementById('stats-merchant-name');
  const merchantEmailEl = document.getElementById('stats-merchant-email');
  const wibClockEl = document.getElementById('stats-wib-clock');
  const refreshBtn = document.getElementById('stats-refresh-btn');
  const feedbackEl = document.getElementById('stats-feedback');

  const todayAmountEl = document.getElementById('stats-today-amount');
  const todaySubEl = document.getElementById('stats-today-sub');
  const monthAmountEl = document.getElementById('stats-month-amount');
  const monthSubEl = document.getElementById('stats-month-sub');
  const yearAmountEl = document.getElementById('stats-year-amount');
  const yearSubEl = document.getElementById('stats-year-sub');
  const totalAmountEl = document.getElementById('stats-total-amount');
  const totalSubEl = document.getElementById('stats-total-sub');

  const chartTitleEl = document.getElementById('stats-chart-title');
  const chartSubtitleEl = document.getElementById('stats-chart-subtitle');
  const periodTabs = document.querySelectorAll('.stats-period-tab[data-period]');
  const dailyRangeGroup = document.getElementById('stats-daily-range-group');
  const dailyRangeBtns = document.querySelectorAll('.stats-range-btn[data-days]');
  const canvasEl = document.getElementById('stats-revenue-canvas');
  const tooltipEl = document.getElementById('stats-chart-tooltip');
  const peakLabelEl = document.getElementById('stats-peak-label');

  const tableTitleEl = document.getElementById('stats-table-title');
  const periodTotalBadgeEl = document.getElementById('stats-period-total-badge');
  const exportCsvBtn = document.getElementById('stats-export-csv-btn');
  const breakdownEmptyEl = document.getElementById('stats-breakdown-empty');
  const breakdownListEl = document.getElementById('stats-breakdown-list');

  const state = {
    user: null,
    period: 'daily',
    dailyDays: 14,
    analytics: null,
    barHitboxes: [],
    activeBarIdx: -1,
    clockTimer: null,
    lastWibDayKey: '',
    loading: false
  };

  function formatRupiah(val) {
    return 'Rp' + Math.round(Number(val || 0)).toLocaleString('id-ID');
  }

  function formatCompactRupiah(val) {
    const n = Number(val || 0);
    if (n >= 1000000000) return `Rp${(n / 1000000000).toFixed(1).replace('.0', '')}M`;
    if (n >= 1000000) return `Rp${(n / 1000000).toFixed(1).replace('.0', '')}jt`;
    if (n >= 1000) return `Rp${Math.round(n / 1000)}rb`;
    return `Rp${Math.round(n)}`;
  }

  function getWibParts(ts = Date.now()) {
    const num = Number(ts);
    const safeMs = Number.isFinite(num) && num > 0 ? num : Date.now();
    const d = new Date(safeMs + WIB_OFFSET_MS);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mi = String(d.getUTCMinutes()).padStart(2, '0');
    const ss = String(d.getUTCSeconds()).padStart(2, '0');
    return {
      year,
      month,
      day,
      dayKey: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      monthKey: `${year}-${String(month).padStart(2, '0')}`,
      yearKey: String(year),
      dayLabel: `${day} ${WIB_MONTH_SHORT[month - 1]}`,
      dateText: `${day} ${WIB_MONTH_SHORT[month - 1]} ${year}`,
      clockText: `${hh}:${mi}:${ss} WIB`
    };
  }

  function showFeedback(message, type = 'error') {
    if (!feedbackEl) return;
    if (!message) {
      feedbackEl.hidden = true;
      feedbackEl.textContent = '';
      feedbackEl.className = 'form-feedback';
      return;
    }
    feedbackEl.hidden = false;
    feedbackEl.textContent = message;
    feedbackEl.className = `form-feedback is-${type}`;
  }

  async function callWorkerApi(endpointPath, forceRefresh = false) {
    const workerUrl = authApi.getWorkerUrl ? authApi.getWorkerUrl() : '';
    if (!workerUrl) throw new Error('URL Cloudflare Worker belum diisi.');
    if (!state.user || typeof state.user.getIdToken !== 'function') {
      throw new Error('Sesi login belum siap.');
    }
    const idToken = await state.user.getIdToken(forceRefresh);
    const res = await fetch(`${workerUrl}${endpointPath}`, {
      method: 'GET',
      cache: 'no-store',
      headers: { Authorization: `Bearer ${idToken}`, Accept: 'application/json' }
    });
    if (res.status === 401 && !forceRefresh) {
      return await callWorkerApi(endpointPath, true);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok === false) {
      const err = new Error(data?.error || `Gateway HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function buildAnalyticsFromInvoices(invoicesMap) {
    const nowMs = Date.now();
    const nowParts = getWibParts(nowMs);
    const dedupe = new Map();

    Object.entries(invoicesMap || {}).forEach(([key, inv]) => {
      if (!inv || String(inv.status || '').trim().toUpperCase() !== 'PAID') return;
      if (String(inv.mode || '').trim().toLowerCase() === 'test') return;
      const explicitBase = Number(inv.baseAmount);
      const netAmt = (Number.isFinite(explicitBase) && explicitBase > 0)
        ? explicitBase
        : Math.max(0, (Number(inv.totalAmount || 0) - Number(inv.fee || 0) - Number(inv.uniqueCode || 0)) || 0);
      const paidTs = Number(inv.paidAt || inv.updatedAt || inv.createdAt || 0) || 0;
      dedupe.set(String(inv.id || key), { amount: netAmt, paidAt: paidTs });
    });

    const dailyTotals = new Map();
    const monthlyTotals = new Map();
    const yearlyTotals = new Map();
    let todayAmount = 0;
    let todayCount = 0;
    let monthAmount = 0;
    let monthCount = 0;
    let yearAmount = 0;
    let yearCount = 0;
    let totalAmount = 0;
    let totalCount = 0;
    let minYear = nowParts.year;

    const addBucket = (map, key, amt) => {
      const cur = map.get(key) || { amount: 0, count: 0 };
      cur.amount += amt;
      cur.count += 1;
      map.set(key, cur);
    };

    dedupe.forEach((entry) => {
      totalAmount += entry.amount;
      totalCount += 1;
      if (!entry.paidAt) return;
      const p = getWibParts(entry.paidAt);
      if (p.year < minYear) minYear = p.year;
      addBucket(dailyTotals, p.dayKey, entry.amount);
      addBucket(monthlyTotals, p.monthKey, entry.amount);
      addBucket(yearlyTotals, p.yearKey, entry.amount);
      if (p.dayKey === nowParts.dayKey) { todayAmount += entry.amount; todayCount += 1; }
      if (p.monthKey === nowParts.monthKey) { monthAmount += entry.amount; monthCount += 1; }
      if (p.yearKey === nowParts.yearKey) { yearAmount += entry.amount; yearCount += 1; }
    });

    const daily = [];
    for (let i = 29; i >= 0; i -= 1) {
      const p = getWibParts(nowMs - i * 86400000);
      const hit = dailyTotals.get(p.dayKey) || { amount: 0, count: 0 };
      daily.push({ key: p.dayKey, label: p.dayLabel, amount: hit.amount, count: hit.count });
    }

    const monthly = [];
    for (let i = 11; i >= 0; i -= 1) {
      const totalMonths = nowParts.year * 12 + (nowParts.month - 1) - i;
      const yr = Math.floor(totalMonths / 12);
      const mo = (totalMonths % 12) + 1;
      const mKey = `${yr}-${String(mo).padStart(2, '0')}`;
      const hit = monthlyTotals.get(mKey) || { amount: 0, count: 0 };
      monthly.push({
        key: mKey,
        label: `${WIB_MONTH_SHORT[mo - 1]} ${String(yr).slice(-2)}`,
        fullLabel: `${WIB_MONTH_SHORT[mo - 1]} ${yr}`,
        amount: hit.amount,
        count: hit.count
      });
    }

    const startYear = Math.min(minYear, nowParts.year - 4);
    const yearly = [];
    for (let yr = startYear; yr <= nowParts.year; yr += 1) {
      const yKey = String(yr);
      const hit = yearlyTotals.get(yKey) || { amount: 0, count: 0 };
      yearly.push({ key: yKey, label: yKey, amount: hit.amount, count: hit.count });
    }

    return {
      summary: {
        todayLivePaidNet: todayAmount,
        todayTransactionCount: todayCount,
        monthLivePaidNet: monthAmount,
        monthTransactionCount: monthCount,
        yearLivePaidNet: yearAmount,
        yearTransactionCount: yearCount,
        totalLivePaidNet: totalAmount,
        totalTransactionCount: totalCount,
        averageTransaction: totalCount > 0 ? Math.round(totalAmount / totalCount) : 0,
        todayWibDate: nowParts.dayKey,
        todayWibLabel: nowParts.dateText
      },
      daily,
      monthly,
      yearly
    };
  }

  async function fetchFallbackAnalyticsFromRtdb() {
    const uid = state.user?.uid;
    const remoteMap = {};
    try {
      const raw = window.localStorage.getItem(`zeroix_gw_invoices_${uid || 'guest'}`);
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list)) {
        list.forEach((inv) => {
          if (inv && inv.id && !remoteMap[inv.id]) remoteMap[inv.id] = inv;
        });
      }
    } catch {
      // abaikan
    }
    return buildAnalyticsFromInvoices(remoteMap);
  }

  function getActiveSeries() {
    const a = state.analytics;
    if (!a) return [];
    if (state.period === 'monthly') return Array.isArray(a.monthly) ? a.monthly : [];
    if (state.period === 'yearly') return Array.isArray(a.yearly) ? a.yearly : [];
    const daily = Array.isArray(a.daily) ? a.daily : [];
    return state.dailyDays === 14 ? daily.slice(-14) : daily;
  }

  function renderKpiSummary() {
    const s = state.analytics?.summary || {};
    const wib = getWibParts();
    if (todayAmountEl) todayAmountEl.textContent = formatRupiah(s.todayLivePaidNet || 0);
    if (todaySubEl) {
      todaySubEl.textContent = `${Number(s.todayTransactionCount || 0)} transaksi · ${wib.dateText} (reset 00.00 WIB)`;
    }
    if (monthAmountEl) monthAmountEl.textContent = formatRupiah(s.monthLivePaidNet || 0);
    if (monthSubEl) monthSubEl.textContent = `${Number(s.monthTransactionCount || 0)} transaksi bulan ini`;
    if (yearAmountEl) yearAmountEl.textContent = formatRupiah(s.yearLivePaidNet || 0);
    if (yearSubEl) yearSubEl.textContent = `${Number(s.yearTransactionCount || 0)} transaksi tahun ini`;
    if (totalAmountEl) totalAmountEl.textContent = formatRupiah(s.totalLivePaidNet || 0);
    if (totalSubEl) {
      totalSubEl.textContent = `${Number(s.totalTransactionCount || 0)} transaksi · Rata-rata ${formatRupiah(s.averageTransaction || 0)}`;
    }
  }

  function drawRevenueChart() {
    if (!canvasEl) return;
    const series = getActiveSeries();
    const shell = canvasEl.parentElement;
    const cssWidth = Math.max(280, Math.floor(shell ? shell.clientWidth : 640));
    const cssHeight = cssWidth < 520 ? 250 : 320;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    canvasEl.width = cssWidth * dpr;
    canvasEl.height = cssHeight * dpr;
    canvasEl.style.width = `${cssWidth}px`;
    canvasEl.style.height = `${cssHeight}px`;

    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const padLeft = cssWidth < 520 ? 52 : 68;
    const padRight = 18;
    const padTop = 22;
    const padBottom = 42;
    const plotW = Math.max(80, cssWidth - padLeft - padRight);
    const plotH = Math.max(80, cssHeight - padTop - padBottom);

    const maxAmt = Math.max(10000, ...series.map((p) => Number(p.amount || 0)));
    const gridSteps = 4;
    const isDark = document.documentElement.dataset.theme === 'dark';
    const baseLineColor = isDark ? '#3B3F5E' : '#16123B';
    const gridLineColor = isDark ? 'rgba(228, 230, 242, 0.12)' : 'rgba(22, 18, 59, 0.14)';
    const yLabelColor = isDark ? '#9EA3BF' : '#4B4572';
    const xLabelColor = isDark ? '#D9DCEF' : '#16123B';
    const activeBarColor = isDark ? '#D9B74A' : '#F6CF4E';
    const filledBarColor = isDark ? '#685DD1' : '#5B46E5';
    const zeroBarColor = isDark ? 'rgba(228, 230, 242, 0.12)' : 'rgba(22, 18, 59, 0.15)';
    const barStrokeColor = isDark ? '#0B0C16' : '#16123B';

    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= gridSteps; i += 1) {
      const ratio = i / gridSteps;
      const y = padTop + plotH - ratio * plotH;
      const gridVal = Math.round(maxAmt * ratio);

      ctx.strokeStyle = i === 0 ? baseLineColor : gridLineColor;
      ctx.lineWidth = i === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();

      ctx.fillStyle = yLabelColor;
      ctx.textAlign = 'right';
      ctx.fillText(formatCompactRupiah(gridVal), padLeft - 8, y);
    }

    state.barHitboxes = [];
    if (series.length === 0) return;

    const slotW = plotW / series.length;
    const barW = Math.max(6, Math.min(44, slotW * 0.62));
    const linePoints = [];
    const labelStep = series.length > 20 ? 4 : series.length > 12 ? 2 : 1;

    series.forEach((item, idx) => {
      const val = Math.max(0, Number(item.amount || 0));
      const barH = val > 0 ? Math.max(5, (val / maxAmt) * plotH) : 2;
      const x = padLeft + idx * slotW + (slotW - barW) / 2;
      const y = padTop + plotH - barH;
      const cx = x + barW / 2;
      const cy = val > 0 ? y : padTop + plotH;
      linePoints.push({ x: cx, y: cy });

      const isActive = idx === state.activeBarIdx;
      ctx.fillStyle = isActive ? activeBarColor : (val > 0 ? filledBarColor : zeroBarColor);
      ctx.strokeStyle = barStrokeColor;
      ctx.lineWidth = isActive ? 2.4 : 1.6;
      const radius = Math.min(6, barW / 2);

      ctx.beginPath();
      ctx.moveTo(x, padTop + plotH);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.lineTo(x + barW - radius, y);
      ctx.quadraticCurveTo(x + barW, y, x + barW, y + radius);
      ctx.lineTo(x + barW, padTop + plotH);
      ctx.closePath();
      ctx.fill();
      if (val > 0 || isActive) ctx.stroke();

      state.barHitboxes.push({ x: padLeft + idx * slotW, w: slotW, cx, cy: Math.max(padTop + 10, cy), item, idx });

      if (idx % labelStep === 0 || idx === series.length - 1) {
        ctx.fillStyle = xLabelColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(String(item.label || item.key), cx, padTop + plotH + 10);
      }
    });

    if (linePoints.length > 1) {
      ctx.strokeStyle = '#FF7854';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      linePoints.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      linePoints.forEach((pt, idx) => {
        const isActive = idx === state.activeBarIdx;
        ctx.fillStyle = isActive ? activeBarColor : (isDark ? '#181438' : '#FFFFFF');
        ctx.strokeStyle = '#FF7854';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isActive ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }
  }

  function updateTooltipForIndex(idx) {
    if (!tooltipEl || idx < 0 || idx >= state.barHitboxes.length) {
      if (tooltipEl) tooltipEl.hidden = true;
      return;
    }
    const box = state.barHitboxes[idx];
    const label = box.item.fullLabel || box.item.label || box.item.key;
    tooltipEl.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = label;
    const valLine = document.createElement('span');
    valLine.textContent = `${formatRupiah(box.item.amount)} · ${Number(box.item.count || 0)} transaksi`;
    tooltipEl.append(title, valLine);
    tooltipEl.hidden = false;
    const shellW = canvasEl?.parentElement?.clientWidth || 320;
    const leftPx = Math.max(8, Math.min(shellW - 185, box.cx - 85));
    const topPx = Math.max(8, box.cy - 54);
    tooltipEl.style.left = `${leftPx}px`;
    tooltipEl.style.top = `${topPx}px`;
  }

  function renderBreakdown() {
    const series = getActiveSeries();
    const periodLabel = state.period === 'monthly'
      ? 'Bulanan (12 Bulan Terakhir · WIB)'
      : state.period === 'yearly'
        ? 'Tahunan (WIB)'
        : `Harian (${state.dailyDays} Hari Terakhir · WIB)`;

    if (chartTitleEl) chartTitleEl.textContent = `Grafik Pendapatan ${periodLabel}`;
    if (tableTitleEl) tableTitleEl.textContent = `Rincian Pendapatan ${periodLabel}`;
    if (chartSubtitleEl) {
      chartSubtitleEl.textContent = 'Menampilkan total transaksi Mode Live berstatus PAID (reset harian setiap pukul 00.00 WIB)';
    }
    if (dailyRangeGroup) dailyRangeGroup.hidden = state.period !== 'daily';

    const totalPeriod = series.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    if (periodTotalBadgeEl) periodTotalBadgeEl.textContent = `Total Periode: ${formatRupiah(totalPeriod)}`;

    const peakItem = series.reduce((best, cur) => (
      Number(cur.amount || 0) > Number(best?.amount || -1) ? cur : best
    ), null);
    if (peakLabelEl) {
      peakLabelEl.textContent = peakItem && Number(peakItem.amount || 0) > 0
        ? `Puncak periode: ${peakItem.fullLabel || peakItem.label} (${formatRupiah(peakItem.amount)})`
        : 'Puncak periode: Rp0';
    }

    if (!breakdownListEl || !breakdownEmptyEl) return;
    breakdownListEl.replaceChildren();
    const nonZeroOrRecent = [...series].reverse();
    const hasRevenue = nonZeroOrRecent.some((x) => Number(x.amount || 0) > 0);
    if (!hasRevenue && nonZeroOrRecent.length === 0) {
      breakdownEmptyEl.hidden = false;
      breakdownListEl.hidden = true;
      return;
    }
    breakdownEmptyEl.hidden = hasRevenue;
    breakdownListEl.hidden = false;

    const maxAmt = Math.max(1, ...series.map((x) => Number(x.amount || 0)));
    nonZeroOrRecent.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'stats-breakdown-row';

      const head = document.createElement('div');
      head.className = 'stats-breakdown-head';

      const lbl = document.createElement('strong');
      lbl.textContent = item.fullLabel || item.label || item.key;

      const meta = document.createElement('span');
      meta.className = 'stats-breakdown-val';
      meta.textContent = `${formatRupiah(item.amount)} (${Number(item.count || 0)} trx)`;

      head.append(lbl, meta);

      const barTrack = document.createElement('div');
      barTrack.className = 'stats-progress-track';
      const barFill = document.createElement('div');
      barFill.className = 'stats-progress-fill';
      const pct = Number(item.amount || 0) > 0 ? Math.max(4, Math.round((Number(item.amount) / maxAmt) * 100)) : 0;
      barFill.style.width = `${pct}%`;
      barTrack.appendChild(barFill);

      li.append(head, barTrack);
      breakdownListEl.appendChild(li);
    });
  }

  function renderAll() {
    renderKpiSummary();
    renderBreakdown();
    state.activeBarIdx = -1;
    if (tooltipEl) tooltipEl.hidden = true;
    drawRevenueChart();
  }

  async function loadAnalytics() {
    if (!state.user || state.loading) return;
    state.loading = true;
    showFeedback('');
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = 'Memuat...';
    }

    try {
      const data = await callWorkerApi('/gateway/analytics');
      state.analytics = data;
      if (data.warning) showFeedback(data.warning, 'error');
      renderAll();
    } catch (err) {
      try {
        state.analytics = await fetchFallbackAnalyticsFromRtdb();
        renderAll();
        if (err?.status !== 404) {
          showFeedback(`${err?.message || 'Gagal sinkronisasi Worker'}. Menampilkan data langsung dari database/lokal.`, 'error');
        }
      } catch {
        showFeedback(err?.message || 'Gagal memuat statistik pendapatan.', 'error');
      }
    } finally {
      state.loading = false;
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = 'Muat Ulang Data';
      }
    }
  }

  function tickWibClock() {
    const nowWib = getWibParts();
    if (wibClockEl) {
      wibClockEl.textContent = `WIB: ${nowWib.dateText} · ${nowWib.clockText}`;
    }
    if (state.lastWibDayKey && state.lastWibDayKey !== nowWib.dayKey) {
      state.lastWibDayKey = nowWib.dayKey;
      loadAnalytics();
    } else if (!state.lastWibDayKey) {
      state.lastWibDayKey = nowWib.dayKey;
    }
  }

  periodTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.period = tab.dataset.period || 'daily';
      periodTabs.forEach((btn) => {
        const active = btn === tab;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      renderAll();
    });
  });

  dailyRangeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.dailyDays = Number(btn.dataset.days) === 30 ? 30 : 14;
      dailyRangeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderAll();
    });
  });

  if (canvasEl) {
    const handlePointer = (clientX) => {
      const rect = canvasEl.getBoundingClientRect();
      const x = clientX - rect.left;
      const found = state.barHitboxes.findIndex((b) => x >= b.x && x <= b.x + b.w);
      if (found !== state.activeBarIdx) {
        state.activeBarIdx = found;
        drawRevenueChart();
        updateTooltipForIndex(found);
      }
    };
    canvasEl.addEventListener('mousemove', (e) => handlePointer(e.clientX));
    canvasEl.addEventListener('click', (e) => handlePointer(e.clientX));
    canvasEl.addEventListener('mouseleave', () => {
      if (state.activeBarIdx !== -1) {
        state.activeBarIdx = -1;
        drawRevenueChart();
        updateTooltipForIndex(-1);
      }
    });
  }

  window.addEventListener('resize', () => {
    if (state.analytics) {
      drawRevenueChart();
      updateTooltipForIndex(-1);
    }
  });

  window.addEventListener('zeroix:themechange', () => {
    if (state.analytics) {
      drawRevenueChart();
    }
  });

  if (refreshBtn) {
    refreshBtn.addEventListener('click', loadAnalytics);
  }

  function escapeCsvCell(val) {
    const str = String(val ?? '').replace(/\r?\n/g, ' ');
    if (/[",]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  }

  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      const series = getActiveSeries();
      if (!series || series.length === 0) {
        showFeedback('Belum ada data statistik pada periode ini untuk di-export.', 'error');
        return;
      }
      const header = ['Kode Periode', 'Label Periode', 'Jumlah Transaksi', 'Pendapatan Bersih (Rp)'];
      const rows = series.slice().reverse().map((p) => [
        p.key || '',
        p.label || p.key || '',
        Number(p.count || 0),
        Number(p.amount || 0)
      ].map(escapeCsvCell).join(','));
      const csv = '\uFEFF' + [header.map(escapeCsvCell).join(','), ...rows].join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zeroix-statistik-${state.period}-${getWibParts().dayKey}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  authApi.subscribe((user, resolved) => {
    if (!resolved) {
      if (authGate) authGate.hidden = false;
      if (workspace) workspace.hidden = true;
      return;
    }

    if (!user) {
      state.user = null;
      if (workspace) workspace.hidden = true;
      if (authGate) authGate.hidden = false;
      if (authGateTitle) authGateTitle.textContent = 'Login Diperlukan untuk Statistik Pendapatan';
      if (authGateDesc) {
        authGateDesc.textContent = 'Statistik Pendapatan merchant hanya dapat diakses setelah masuk dengan akun Google.';
      }
      const loginDest = 'login.html?reason=auth-required&next=statistik.html';
      if (authGateLoginLink) authGateLoginLink.href = loginDest;
      if (authGateActions) authGateActions.hidden = false;
      if (window.location.protocol !== 'file:') {
        window.location.replace(loginDest);
      }
      return;
    }

    state.user = user;
    if (authGate) authGate.hidden = true;
    if (workspace) workspace.hidden = false;
    if (merchantNameEl) merchantNameEl.textContent = `Statistik · ${user.displayName || user.email || 'Merchant'}`;
    if (merchantEmailEl) merchantEmailEl.textContent = user.email || '-';
    tickWibClock();
    if (!state.clockTimer) {
      state.clockTimer = window.setInterval(tickWibClock, 1000);
    }
    loadAnalytics();
  });

  window.addEventListener('pagehide', () => {
    if (state.clockTimer) {
      window.clearInterval(state.clockTimer);
      state.clockTimer = null;
    }
  });
})();
