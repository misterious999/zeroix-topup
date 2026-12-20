(() => {
  'use strict';

  const authApi = window.ZeroixAuth;

  /* 0. Landing Page Logo Intro Animation */
  function initLandingLogoIntro() {
    const intro = document.getElementById('zx-logo-intro');
    if (!intro) return;

    const prefersReduced = typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || window.location.hash) {
      intro.remove();
      return;
    }

    document.body.classList.add('is-hero-entering');
    let dismissed = false;
    let timerId = null;

    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      if (timerId) window.clearTimeout(timerId);
      intro.classList.add('is-leaving');
      document.body.classList.add('is-hero-entered');
      window.setTimeout(() => {
        intro.remove();
        document.body.classList.remove('is-hero-entering', 'is-hero-entered');
      }, 420);
    };

    intro.addEventListener('click', dismiss);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') dismiss();
    }, { once: true });

    timerId = window.setTimeout(dismiss, 1350);
  }

  initLandingLogoIntro();

  async function resolveCommentsEndpoint() {
    if (authApi?.ensureFirebaseAuth) {
      await authApi.ensureFirebaseAuth();
    }
    const base = String(authApi?.dbUrl || '').trim().replace(/\/+$/, '');
    return base ? `${base}/comments.json` : '';
  }

  function navigateToDashboard(params = {}) {
    const dest = authApi ? authApi.buildDashboardUrl(params) : 'dashboard.html';
    window.location.href = dest;
  }

  function syncProtectedLinks() {
    document.querySelectorAll('[data-dashboard-link="true"]').forEach((link) => {
      link.setAttribute('href', authApi ? authApi.buildDashboardUrl() : 'dashboard.html');
    });
  }

  /* 1. Interactive 3D Isometric Cube */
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

    heroCube.querySelectorAll('.cube-face[data-tab]').forEach((faceEl) => {
      faceEl.addEventListener('click', () => {
        if (movedDuringDrag) return;
        navigateToDashboard({ tab: faceEl.dataset.tab });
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
    });
  });

  /* 2. Module Filtering, Empty State, and Route to Dashboard */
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
      if (card.dataset.href) {
        window.location.href = card.dataset.href;
        return;
      }
      navigateToDashboard({ tab: card.dataset.tab || 'invoice' });
    });
  });

  /* 3. Stacked 4-Layer Process Sync */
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

  /* 4. Payment Channel Chips Route to Dashboard Invoice Builder */
  document.querySelectorAll('.channel-route-chip[data-channel]').forEach((chip) => {
    chip.addEventListener('click', () => {
      navigateToDashboard({ tab: 'invoice', channel: chip.dataset.channel });
    });
  });

  /* 4b. Beginner FAQ Accordion */
  document.querySelectorAll('.faq-trigger[aria-controls]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const panelId = trigger.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;
      const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
      const nextExpanded = !isExpanded;
      trigger.setAttribute('aria-expanded', String(nextExpanded));
      panel.hidden = !nextExpanded;
      const icon = trigger.querySelector('.faq-icon');
      if (icon) icon.textContent = nextExpanded ? '−' : '+';
    });
  });

  /* 5. Firebase Realtime Database: Komentar & Sistem Bintang */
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
    btn.addEventListener('click', () => setStarRating(btn.dataset.star));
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
      reviewsErrorMsg.textContent = errorText || 'Gagal memuat komentar.';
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

  let lastCommentsData;
  let pendingDeleteCommentId = '';
  let isDeletingComment = false;

  function isAdminReviewer() {
    const user = authApi?.getUser?.();
    const role = authApi?.getRole?.();
    return Boolean(user && role === 'admin' && authApi.isAdminUser(user));
  }

  async function deleteReviewComment(commentId) {
    if (!isAdminReviewer() || isDeletingComment) return;
    const user = authApi.getUser();
    if (!user || typeof user.getIdToken !== 'function') return;

    const base = String(authApi?.dbUrl || '').trim().replace(/\/+$/, '');
    if (!base) {
      showReviewFormFeedback('Konfigurasi database belum tersedia untuk menghapus komentar.', 'error');
      return;
    }

    clearReviewFormFeedback();
    isDeletingComment = true;
    try {
      const idToken = await user.getIdToken();
      const targetUrl = `${base}/comments/${encodeURIComponent(commentId)}.json?auth=${encodeURIComponent(idToken)}`;
      const res = await fetch(targetUrl, { method: 'DELETE' });
      if (!res.ok) {
        showReviewFormFeedback(
          `Gagal menghapus komentar (HTTP ${res.status}). Pastikan rules comments mengizinkan akun admin menghapus.`,
          'error'
        );
        return;
      }
      pendingDeleteCommentId = '';
      showReviewFormFeedback('Komentar berhasil dihapus oleh Administrator.', 'success');
      await loadReviews({ silent: true });
    } catch {
      showReviewFormFeedback('Gagal menghapus komentar karena gangguan jaringan.', 'error');
    } finally {
      isDeletingComment = false;
      if (lastCommentsData !== undefined) {
        renderReviewsData(lastCommentsData);
      }
    }
  }

  function renderReviewsData(rawObj) {
    lastCommentsData = rawObj;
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

    const canDelete = isAdminReviewer();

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

        const footer = document.createElement('div');
        footer.className = 'review-item-footer';

        const dateEl = document.createElement('span');
        dateEl.className = 'review-item-date';
        dateEl.textContent = formatCommentDate(entry.createdAt);
        footer.appendChild(dateEl);

        if (canDelete) {
          const actions = document.createElement('div');
          actions.className = 'review-item-actions';

          if (pendingDeleteCommentId === entry.id) {
            const confirmBtn = document.createElement('button');
            confirmBtn.type = 'button';
            confirmBtn.className = 'btn-danger-mini';
            confirmBtn.textContent = isDeletingComment ? 'Menghapus...' : 'Konfirmasi Hapus';
            confirmBtn.disabled = isDeletingComment;
            confirmBtn.addEventListener('click', () => deleteReviewComment(entry.id));

            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'btn-mini';
            cancelBtn.textContent = 'Batal';
            cancelBtn.disabled = isDeletingComment;
            cancelBtn.addEventListener('click', () => {
              pendingDeleteCommentId = '';
              renderReviewsData(lastCommentsData);
            });

            actions.append(confirmBtn, cancelBtn);
          } else {
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn-danger-mini';
            delBtn.textContent = 'Hapus Komentar';
            delBtn.setAttribute('aria-label', `Hapus komentar dari ${entry.name}`);
            delBtn.addEventListener('click', () => {
              pendingDeleteCommentId = entry.id;
              renderReviewsData(lastCommentsData);
            });
            actions.appendChild(delBtn);
          }

          footer.appendChild(actions);
        }

        li.append(top, text, footer);
        reviewsList.appendChild(li);
      });
    }

    setReviewsViewState('list');
  }

  async function startRealtimeReviewsStream() {
    if (typeof window.EventSource !== 'function' || reviewsEventSource) return;
    const endpoint = await resolveCommentsEndpoint();
    if (!endpoint) return;
    try {
      reviewsEventSource = new window.EventSource(endpoint);
      reviewsEventSource.addEventListener('put', () => loadReviews({ silent: true }));
      reviewsEventSource.addEventListener('patch', () => loadReviews({ silent: true }));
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
      const endpoint = await resolveCommentsEndpoint();
      if (!endpoint) {
        if (ratingSummaryText) ratingSummaryText.textContent = 'Menunggu URL Worker Cloudflare';
        setReviewsViewState('error', 'Isi ZEROIX_WORKER_URL di firebase-config.js untuk memuat ulasan secara aman.');
        return;
      }
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });

      if (!response.ok) {
        let reason = `Status HTTP ${response.status}`;
        try {
          const errBody = await response.json();
          if (errBody?.error) reason = `${errBody.error} (HTTP ${response.status})`;
        } catch {
          // ignore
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
      setReviewsViewState('error', 'Koneksi ke database ulasan gagal. Periksa jaringan Anda.');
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
        reviewSubmitBtn.textContent = 'Mengirim...';
      }

      try {
        const endpoint = await resolveCommentsEndpoint();
        if (!endpoint) {
          showReviewFormFeedback('Hubungkan ZEROIX_WORKER_URL di firebase-config.js terlebih dahulu.', 'error');
          return;
        }
        const response = await fetch(endpoint, {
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
          showReviewFormFeedback(`Gagal menyimpan komentar (HTTP ${response.status}).`, 'error');
          return;
        }

        reviewForm.reset();
        setStarRating(5);
        showReviewFormFeedback('Komentar dan rating bintang Anda berhasil tersimpan.', 'success');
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

  if (authApi) {
    authApi.subscribe((user) => {
      syncProtectedLinks();
      if (user && reviewNameInput && !reviewNameInput.value.trim()) {
        reviewNameInput.value = user.displayName || '';
      }
      if (lastCommentsData !== undefined) {
        renderReviewsData(lastCommentsData);
      }
    });
  }

  syncProtectedLinks();
  setStarRating(5);
  loadReviews();
})();
