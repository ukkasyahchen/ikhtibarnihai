document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  /* ========== Motion preference ========== */
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ========== Data (static manifest — no image probing) ========== */
  const CONTENT_DIR = 'جدول الاختبارات النهائية لقسم الشريعة للفصل الدراسي الأول من العام الجامعي ١٤٤٨ ٥';
  const THUMBS_DIR = 'thumbs'; /* 700px-class cards; originals stay for lightbox + download */

  const VARIANTS = {
    kufi:   { dir: 'بالكوفي',     label: 'بالكوفي' },
    nokufi: { dir: 'بدون الكوفي', label: 'بدون الكوفي' }
  };

  const LEVELS = [
    { id: 'mustawa-1', dir: 'المستوى الأول',  ar: 'المستوى الأول' },
    { id: 'mustawa-2', dir: 'المستوى الثاني', ar: 'المستوى الثاني' },
    { id: 'mustawa-3', dir: 'المستوى الثالث', ar: 'المستوى الثالث' },
    { id: 'mustawa-4', dir: 'المستوى الرابع', ar: 'المستوى الرابع' },
    { id: 'mustawa-5', dir: 'المستوى الخامس', ar: 'المستوى الخامس' },
    { id: 'mustawa-6', dir: 'المستوى السادس', ar: 'المستوى السادس' },
    { id: 'mustawa-7', dir: 'المستوى السابع', ar: 'المستوى السابع' },
    { id: 'mustawa-8', dir: 'المستوى الثامن', ar: 'المستوى الثامن' }
  ];

  /* colors kept only to describe each poster's look in image alt text */
  const COLORS = [
    { n: '01', ar: 'أسود' },
    { n: '02', ar: 'أزرق' },
    { n: '03', ar: 'بني' },
    { n: '04', ar: 'بنفسجي' },
    { n: '05', ar: 'وردي' },
    { n: '06', ar: 'برتقالي' },
    { n: '07', ar: 'خوخي' },
    { n: '08', ar: 'أخضر' },
    { n: '09', ar: 'أصفر' },
    { n: '10', ar: 'أحمر' }
  ];

  const levelById = Object.fromEntries(LEVELS.map(l => [l.id, l]));

  /* ========== DOM ========== */
  const gallery = document.getElementById('gallery');
  const filtersEl = document.getElementById('filters');
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');
  const searchHint = document.getElementById('search-hint');
  const searchLive = document.getElementById('search-live');
  const emptyState = document.getElementById('empty-state');
  const emptyTitle = document.getElementById('empty-title');
  const emptyDesc = document.getElementById('empty-desc');
  const emptyReset = document.getElementById('empty-reset');
  const countNum = document.getElementById('gallery-count-num');
  const variantSwitch = document.getElementById('variant-switch');
  const galleryStatus = document.getElementById('gallery-status');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbCounter = document.getElementById('lightbox-counter');
  const lbName = document.getElementById('lightbox-name');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');
  const lbBackdrop = document.getElementById('lightbox-backdrop');
  const lbDownload = document.getElementById('lightbox-download');
  const lbError = document.getElementById('lightbox-error');
  const lbRetry = document.getElementById('lightbox-retry');

  /* ========== State ========== */
  let activeVariant = 'kufi';
  let activeLevel = 'all';
  let searchQuery = '';
  let cards = [];
  let lbIndex = -1;
  let lastFocused = null;
  let lbCurrentFull = '';   /* original URL shown in the lightbox right now */
  let lbFailedUrl = null;   /* original that failed — busted on next render */

  /* ========== Helpers ========== */
  /* accepts both Latin (03) and Arabic-Indic (٠٣) digits */
  function normalize(q) {
    return q
      .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
      .replace(/[^0-9]/g, '');
  }

  function downloadName(card) {
    return `jadwal-ikhtibar-${card.dataset.variant}-${card.dataset.level}-${card.dataset.num}.jpg`;
  }

  /* staggered entrance — transform/opacity only, capped cascade */
  function staggerShow(elements, baseDelay = 0) {
    if (reducedMotion.matches || !elements.length) return;
    elements.forEach((el, i) => {
      el.animate(
        [
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        {
          duration: 460,
          delay: baseDelay + Math.min(i * 24, 360),
          easing: 'cubic-bezier(.22,1,.36,1)',
          fill: 'backwards'
        }
      );
    });
  }

  /* ========== Build: level filter chips ========== */
  function buildFilters() {
    const items = [{ id: 'all', ar: 'الكل' }, ...LEVELS];
    filtersEl.innerHTML = items.map((item, i) => `
      <button
        class="filter-btn reveal${item.id === activeLevel ? ' active' : ''}"
        type="button"
        data-level="${item.id}"
        aria-pressed="${item.id === activeLevel}"
        style="animation-delay:${(0.2 + i * 0.035).toFixed(3)}s"
      >${item.ar}</button>
    `).join('');
  }

  /* ========== Build: all 160 cards once ========== */
  function buildGallery() {
    const fragment = document.createDocumentFragment();

    Object.entries(VARIANTS).forEach(([variantId, variant]) => {
      LEVELS.forEach(level => {
        COLORS.forEach(color => {
          const src = `${CONTENT_DIR}/${variant.dir}/${level.dir}/${color.n}.jpg`;
          const thumb = `${THUMBS_DIR}/${variant.dir}/${level.dir}/${color.n}.jpg`;
          const alt = `جدول الاختبارات: ${level.ar}، ${color.ar}، رقم ${color.n} — ${variant.label}`;
          const card = document.createElement('article');
          card.className = 'card';
          card.dataset.variant = variantId;
          card.dataset.level = level.id;
          card.dataset.num = color.n;
          card.innerHTML = `
            <div class="card__frame">
              <img class="card__img" src="${thumb}" data-full="${src}" data-state="thumb" alt="${alt}" loading="lazy" decoding="async">
              <span class="card__num">#${color.n}</span>
              <span class="card__level">${level.ar}</span>
              <button class="card__open" type="button" aria-label="عرض الجدول — ${level.ar}، رقم ${color.n}"></button>
              <a class="card__dl" href="${src}" download="${downloadName({ dataset: { variant: variantId, level: level.id, num: color.n } })}" aria-label="تنزيل الجدول — ${level.ar}، رقم ${color.n}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M5 21h14"/></svg>
              </a>
              <div class="card__error" hidden>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>
                <p class="card__error-msg">تعذّر تحميل الصورة</p>
                <button class="card__retry" type="button">إعادة المحاولة</button>
              </div>
            </div>
          `;
          fragment.appendChild(card);
        });
      });
    });

    gallery.appendChild(fragment);
    cards = Array.from(gallery.querySelectorAll('.card'));

    /* image lifecycle: thumb → original fallback → visible error with retry.
       Never a silent removal, never a dead frame. */
    gallery.querySelectorAll('.card__img').forEach(img => {
      const card = img.closest('.card');
      const showError = () => {
        card.classList.add('is-error');
        card.querySelector('.card__error').hidden = false;
      };
      img.addEventListener('load', () => img.classList.add('is-loaded'));
      img.addEventListener('error', () => {
        if (img.dataset.state === 'thumb') {
          img.dataset.state = 'full';           /* thumb missing → try the original */
          img.src = img.dataset.full;
        } else {
          img.classList.remove('is-loaded');
          showError();
        }
      });
      if (img.complete) {
        if (img.naturalWidth > 0) img.classList.add('is-loaded');
        else img.dispatchEvent(new Event('error'));
      }
    });
  }

  /* ========== Filtering ========== */
  function applyFilters({ stagger = false, announce = false } = {}) {
    const q = normalize(searchQuery);
    const visible = [];

    cards.forEach(card => {
      const variantOk = card.dataset.variant === activeVariant;
      const levelOk = activeLevel === 'all' || card.dataset.level === activeLevel;
      const num = card.dataset.num;
      const numOk = !q || num.includes(q) || String(parseInt(num, 10)).includes(q);
      const show = variantOk && levelOk && numOk;
      card.classList.toggle('is-hidden', !show);
      if (show) visible.push(card);
    });

    gallery.classList.toggle('is-single-level', activeLevel !== 'all');

    /* empty state — only a search miss can produce it (every level always has 01–10) */
    const isEmpty = visible.length === 0;
    emptyState.classList.toggle('is-visible', isEmpty);
    gallery.style.display = isEmpty ? 'none' : '';
    if (isEmpty) {
      if (q) {
        emptyTitle.innerHTML = `لا توجد جداول بالرقم <span class="num-inline">#${q}</span>`;
        emptyDesc.textContent = 'أرقام الجداول من 01 إلى 10 — جرّب رقمًا في هذا النطاق.';
      } else {
        emptyTitle.textContent = 'لا توجد جداول';
        emptyDesc.textContent = 'غيّر المستوى أو الصيغة أو امسح البحث.';
      }
    }

    if (stagger) staggerShow(visible);
    if (announce || isEmpty) {
      galleryStatus.textContent = isEmpty ? 'لا توجد نتائج' : `${visible.length} جدول معروض`;
    }

    /* visible count — the gallery never leaves you guessing (n = shown, d = in this scope) */
    const scopeTotal = cards.filter(c => c.dataset.variant === activeVariant &&
      (activeLevel === 'all' || c.dataset.level === activeLevel)).length;
    if (countNum) countNum.textContent = `${visible.length} / ${scopeTotal}`;

    /* letters-only query can never match a number — warn instead of a silent no-op */
    const typed = searchQuery.trim();
    const warn = typed.length > 0 && !q;
    if (warn) {
      searchHint.textContent = 'أرقام فقط';
      searchHint.classList.add('search__hint--warn');
      searchLive.textContent = 'البحث بالأرقام فقط — الجداول من 01 إلى 10';
    } else {
      if (searchHint.classList.contains('search__hint--warn')) {
        searchHint.textContent = '#';
        searchHint.classList.remove('search__hint--warn');
      }
      if (searchLive.textContent) searchLive.textContent = '';
    }

    if (searchClear) searchClear.hidden = !searchQuery;
    return visible;
  }

  /* ========== Variant switch ========== */
  variantSwitch.addEventListener('click', e => {
    const btn = e.target.closest('.variant-switch__btn');
    if (!btn || btn.dataset.variant === activeVariant) return;
    activeVariant = btn.dataset.variant;
    variantSwitch.querySelectorAll('.variant-switch__btn').forEach(b => {
      const on = b.dataset.variant === activeVariant;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    /* keep the user's level — comparing the two scripts of one level is a core job */
    applyFilters({ stagger: true, announce: true });
  });

  /* ========== Level filters ========== */
  filtersEl.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    activeLevel = btn.dataset.level;
    filtersEl.querySelectorAll('.filter-btn').forEach(b => {
      const on = b.dataset.level === activeLevel;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    applyFilters({ stagger: true, announce: true });
  });

  /* ========== Search ========== */
  function setSearch(value) {
    searchQuery = value;
    if (searchInput && searchInput.value !== value) searchInput.value = value;
    applyFilters({ announce: true });
  }
  searchInput.addEventListener('input', e => {
    searchQuery = e.target.value;
    applyFilters(); /* typing stays instant — no per-keystroke animation */
  });
  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Escape') { setSearch(''); searchInput.blur(); }
  });
  searchClear.addEventListener('click', () => { setSearch(''); searchInput.focus(); });
  emptyReset.addEventListener('click', () => {
    setSearch('');
    activeLevel = 'all';
    filtersEl.querySelectorAll('.filter-btn').forEach(b => {
      const on = b.dataset.level === 'all';
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    applyFilters({ stagger: true, announce: true });
    searchInput.focus();
  });

  /* ========== Lightbox ========== */
  function lbList() {
    return cards.filter(c => !c.classList.contains('is-hidden'));
  }

  function renderLightbox() {
    const list = lbList();
    const card = list[lbIndex];
    if (!card) { closeLightbox(); return; }

    const img = card.querySelector('.card__img');
    const level = levelById[card.dataset.level];
    const full = img.dataset.full || img.src;

    /* clear any previous error; re-fetch with a bust if this exact original failed */
    lbError.hidden = true;
    lbImg.classList.remove('is-broken');
    lbCurrentFull = full;
    const bust = lbFailedUrl === full;
    if (bust) lbFailedUrl = null;
    lbImg.src = bust ? full + (full.includes('?') ? '&' : '?') + 'r=' + Date.now() : full;
    lbImg.alt = img.alt;
    lbCounter.textContent = `${lbIndex + 1} / ${list.length}`;
    lbName.innerHTML = `${level.ar} · <bdi dir="ltr">#${card.dataset.num}</bdi>`;
    lbDownload.href = full;
    lbDownload.setAttribute('download', downloadName(card));

    if (!reducedMotion.matches) {
      lbImg.animate(
        [{ opacity: 0, transform: 'scale(.975)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 300, easing: 'cubic-bezier(.25,1,.5,1)' }
      );
      lbName.parentElement.animate(
        [{ opacity: 0, transform: 'translateX(-50%) translateY(8px)' },
         { opacity: 1, transform: 'translateX(-50%) translateY(0)' }],
        { duration: 360, delay: 60, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }
      );
    }
  }

  function openLightbox(card) {
    const list = lbList();
    const index = list.indexOf(card);
    if (index === -1) return;
    lastFocused = document.activeElement;
    lbIndex = index;
    renderLightbox();
    lightbox.classList.add('is-active');
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('is-active');
    document.body.style.overflow = '';
    if (lastFocused && lastFocused.isConnected) lastFocused.focus();
    lbIndex = -1;
  }

  function stepLightbox(delta) {
    const list = lbList();
    if (!list.length) return;
    lbIndex = (lbIndex + delta + list.length) % list.length;
    renderLightbox();
  }

  gallery.addEventListener('click', e => {
    if (e.target.closest('.card__dl')) return; /* native download link */

    /* image error → retry reloads the original, clears the error state */
    const retry = e.target.closest('.card__retry');
    if (retry) {
      const card = retry.closest('.card');
      const img = card.querySelector('.card__img');
      card.classList.remove('is-error');
      card.querySelector('.card__error').hidden = true;
      img.dataset.state = 'full';
      img.classList.remove('is-loaded');
      img.src = img.dataset.full + (img.dataset.full.includes('?') ? '&' : '?') + 'r=' + Date.now();
      return;
    }

    const openBtn = e.target.closest('.card__open');
    if (!openBtn) return;
    openLightbox(openBtn.closest('.card'));
  });

  lbClose.addEventListener('click', closeLightbox);
  lbBackdrop.addEventListener('click', closeLightbox);
  lbNext.addEventListener('click', () => stepLightbox(1));
  lbPrev.addEventListener('click', () => stepLightbox(-1));

  /* original failed to load → visible, retryable state (never a blank frame) */
  lbImg.addEventListener('error', () => {
    if (!lbImg.getAttribute('src')) return;
    lbFailedUrl = lbCurrentFull;
    lbImg.classList.add('is-broken');
    lbError.hidden = false;
  });
  lbRetry.addEventListener('click', () => {
    if (!lbCurrentFull) return;
    lbFailedUrl = null;
    lbError.hidden = true;
    lbImg.classList.remove('is-broken');
    lbImg.src = lbCurrentFull + (lbCurrentFull.includes('?') ? '&' : '?') + 'r=' + Date.now();
  });

  document.addEventListener('keydown', e => {
    if (!lightbox.classList.contains('is-active')) return;
    if (e.key === 'Escape') { closeLightbox(); return; }
    /* sequence runs left→right: advancing moves rightward */
    if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
    if (e.key === 'Tab') {
      const focusables = [lbClose, lbPrev, lbNext, lbDownload];
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ========== Boot ========== */
  buildFilters();
  buildGallery();
  const initial = applyFilters();
  staggerShow(initial, 300); /* page-load choreography: chrome reveals first, then the grid cascades */
  galleryStatus.textContent = `${initial.length} جدول معروض`;
});
