(function () {
  'use strict';

  const AUTH_ENDPOINT = '/api/auth';
  const AUTH_HINT_KEY = 'pira-otw-itebeh:auth-hint';
  const LAST_USER_KEY = 'pira-otw-itebeh:last-user';
  const GUEST_MODE_KEY = 'pira-otw-itebeh:guest-mode';
  const USERNAME_REGEX = /^[a-z0-9_.-]{3,24}$/;

  const QUOTES = [
    'Konsisten yuk, katanya mau jadi anak Itebeh.',
    'Pelan nggak apa-apa, asal tetap jalan.',
    'Hari ini pahami satu konsep lebih dalam.',
    'Target 800+ dimulai dari satu sesi hari ini.',
    'Progres kecil tetap progres.'
  ];

  let currentUser = null;
  let isGuestMode = false;
  let currentMode = 'login'; // 'login' | 'update'
  let allowModalClose = false;
  let closeTimer = null;
  let svgUniqueCounter = 0;

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function canUseNetworkAuth() {
    if (typeof fetch !== 'function' || !window.location) return false;
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  }

  function readGuestFlag() {
    try {
      return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(GUEST_MODE_KEY) === '1';
    } catch (error) {
      return false;
    }
  }

  function writeGuestFlag(enabled) {
    try {
      if (typeof sessionStorage === 'undefined') return;
      if (enabled) sessionStorage.setItem(GUEST_MODE_KEY, '1');
      else sessionStorage.removeItem(GUEST_MODE_KEY);
    } catch (error) {
      // ignore
    }
  }

  function readAuthHint() {
    if (window.PiraStorage && window.PiraStorage.sync && typeof window.PiraStorage.sync.getAuthHint === 'function') {
      return window.PiraStorage.sync.getAuthHint();
    }
    try {
      const raw = localStorage.getItem(AUTH_HINT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.username === 'string' && parsed.username.trim()) {
          const clean = parsed.username.trim().toLowerCase();
          return {
            username: clean,
            displayName: (parsed.displayName && String(parsed.displayName).trim()) || clean
          };
        }
      }
      const fallback = (localStorage.getItem(LAST_USER_KEY) || '').trim().toLowerCase();
      if (fallback) {
        return {
          username: fallback,
          displayName: fallback.charAt(0).toUpperCase() + fallback.slice(1)
        };
      }
    } catch (error) {
      // ignore
    }
    return null;
  }

  function saveAuthHint(user) {
    if (!user || !user.username) return;
    if (window.PiraStorage && window.PiraStorage.sync && typeof window.PiraStorage.sync.setAuthHint === 'function') {
      window.PiraStorage.sync.setAuthHint(user);
      return;
    }
    try {
      const clean = String(user.username).trim().toLowerCase();
      const displayName = (user.displayName && String(user.displayName).trim()) || clean;
      localStorage.setItem(LAST_USER_KEY, clean);
      localStorage.setItem(AUTH_HINT_KEY, JSON.stringify({ username: clean, displayName }));
    } catch (error) {
      // ignore
    }
  }

  function clearAuthHint() {
    if (window.PiraStorage && window.PiraStorage.sync && typeof window.PiraStorage.sync.clearAuthHint === 'function') {
      window.PiraStorage.sync.clearAuthHint();
      return;
    }
    try {
      localStorage.removeItem(AUTH_HINT_KEY);
      localStorage.removeItem(LAST_USER_KEY);
    } catch (error) {
      // ignore
    }
  }

  function notifyUser(message, tone) {
    if (window.PiraApp && typeof window.PiraApp.notify === 'function') {
      window.PiraApp.notify(message, tone || 'info');
    }
  }

  function pickDailyQuote() {
    const idx = new Date().getDate() % QUOTES.length;
    return QUOTES[idx];
  }

  // =========================================================================
  // MONOGRAM "P" CLONER — 100% Identik dengan icon/logo di index.html
  // =========================================================================
  function getFallbackMonogramSvg() {
    const gradId = `piraAuthFallbackGrad${++svgUniqueCounter}`;
    return `
      <svg viewBox="0 0 64 64" width="54" height="54" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="${gradId}" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#6d4f94"/>
            <stop offset="100%" stop-color="#9b7fe0"/>
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#${gradId})"/>
        <path d="M22 46V18h12.2c6.4 0 10.6 3.5 10.6 9.1 0 5.7-4.2 9.2-10.6 9.2H28.3V46H22zm6.3-15.2h5.4c3 0 4.7-1.5 4.7-3.8 0-2.4-1.7-3.8-4.7-3.8h-5.4v7.6z" fill="#ffffff"/>
        <circle cx="44" cy="43" r="3.6" fill="#f7e8c8"/>
      </svg>
    `;
  }

  function rewriteSvgIds(svgEl) {
    const prefix = `pira-auth-logo-${++svgUniqueCounter}-`;
    const idMap = new Map();
    const withIds = svgEl.querySelectorAll('[id]');
    withIds.forEach((node) => {
      const oldId = node.getAttribute('id');
      if (!oldId) return;
      const newId = `${prefix}${oldId}`;
      idMap.set(oldId, newId);
      node.setAttribute('id', newId);
    });

    if (!idMap.size) return svgEl;

    const allNodes = [svgEl].concat(Array.from(svgEl.querySelectorAll('*')));
    allNodes.forEach((node) => {
      Array.from(node.attributes || []).forEach((attr) => {
        let val = attr.value;
        if (!val) return;
        let changed = false;

        if (val.includes('url(#')) {
          idMap.forEach((newId, oldId) => {
            const target = `url(#${oldId})`;
            if (val.includes(target)) {
              val = val.split(target).join(`url(#${newId})`);
              changed = true;
            }
          });
        }

        if ((attr.name === 'href' || attr.name === 'xlink:href') && val.startsWith('#')) {
          const refId = val.slice(1);
          if (idMap.has(refId)) {
            val = `#${idMap.get(refId)}`;
            changed = true;
          }
        }

        if (changed) {
          node.setAttribute(attr.name, val);
        }
      });
    });

    return svgEl;
  }

  function isTransparentColor(color) {
    if (!color) return true;
    const c = color.replace(/\s+/g, '').toLowerCase();
    return c === 'transparent' || c === 'rgba(0,0,0,0)' || c === 'hsla(0,0%,0%,0)';
  }

  function findIndexBrandLogo() {
    const selectors = [
      'header .brand-mark svg',
      'header .brand-logo svg',
      'header .brand-icon svg',
      'header .logo-mark svg',
      'header .brand svg',
      '.site-header .brand svg',
      '.header-inner .brand svg',
      '.header-inner > a svg',
      'header a svg'
    ];
    for (let i = 0; i < selectors.length; i += 1) {
      const candidates = document.querySelectorAll(selectors[i]);
      for (let j = 0; j < candidates.length; j += 1) {
        const el = candidates[j];
        if (!el.closest('#authGate') && !el.closest('#piraAuthHeaderSlot')) {
          return { type: 'svg', el };
        }
      }
    }

    const imgSelectors = [
      'header .brand-mark img',
      'header .brand-logo img',
      'header .brand img',
      '.header-inner > a img'
    ];
    for (let i = 0; i < imgSelectors.length; i += 1) {
      const img = document.querySelector(imgSelectors[i]);
      if (img && !img.closest('#authGate') && img.getAttribute('src')) {
        return { type: 'img', el: img };
      }
    }

    const favicon = document.querySelector('link[rel*="icon"][href]');
    if (favicon) {
      const href = favicon.getAttribute('href') || '';
      if (href) {
        return { type: 'favicon', href };
      }
    }

    return null;
  }

  function syncMonogramWithIndex(container) {
    if (!container) return;
    container.innerHTML = '';
    container.removeAttribute('style');
    container.classList.remove('auth-monogram--native');

    const found = findIndexBrandLogo();

    if (found && found.type === 'svg') {
      const sourceSvg = found.el;
      const cloned = rewriteSvgIds(sourceSvg.cloneNode(true));
      cloned.setAttribute('aria-hidden', 'true');
      cloned.removeAttribute('id');

      const parent = sourceSvg.parentElement;
      const parentStyle = parent && window.getComputedStyle ? window.getComputedStyle(parent) : null;
      const hasParentBg = Boolean(
        parentStyle &&
        ((parentStyle.backgroundImage && parentStyle.backgroundImage !== 'none') ||
          !isTransparentColor(parentStyle.backgroundColor))
      );

      const svgHasOwnBackground = Boolean(
        cloned.querySelector(':scope > rect, :scope > circle, :scope > g > rect')
      );

      if (svgHasOwnBackground && !hasParentBg) {
        container.classList.add('auth-monogram--native');
        cloned.setAttribute('width', '54');
        cloned.setAttribute('height', '54');
      } else if (hasParentBg && parentStyle) {
        if (parentStyle.backgroundImage && parentStyle.backgroundImage !== 'none') {
          container.style.backgroundImage = parentStyle.backgroundImage;
        }
        if (!isTransparentColor(parentStyle.backgroundColor)) {
          container.style.backgroundColor = parentStyle.backgroundColor;
        }
        if (parentStyle.borderRadius) container.style.borderRadius = parentStyle.borderRadius;
        if (parentStyle.border && parentStyle.borderStyle !== 'none') container.style.border = parentStyle.border;
        if (parentStyle.boxShadow && parentStyle.boxShadow !== 'none') container.style.boxShadow = parentStyle.boxShadow;
        if (parentStyle.color) container.style.color = parentStyle.color;
      } else {
        container.classList.add('auth-monogram--native');
        cloned.setAttribute('width', '54');
        cloned.setAttribute('height', '54');
      }

      container.appendChild(cloned);
      return;
    }

    if (found && found.type === 'img') {
      const clonedImg = document.createElement('img');
      clonedImg.src = found.el.currentSrc || found.el.getAttribute('src');
      clonedImg.alt = '';
      clonedImg.setAttribute('aria-hidden', 'true');
      container.classList.add('auth-monogram--native');
      container.appendChild(clonedImg);
      return;
    }

    if (found && found.type === 'favicon') {
      if (found.href.startsWith('data:image/svg+xml')) {
        try {
          const commaIdx = found.href.indexOf(',');
          const meta = found.href.slice(0, commaIdx).toLowerCase();
          const payload = found.href.slice(commaIdx + 1);
          const svgText = meta.includes(';base64') ? window.atob(payload) : decodeURIComponent(payload);
          const parsed = new DOMParser().parseFromString(svgText, 'image/svg+xml');
          const parsedSvg = parsed.querySelector('svg');
          if (parsedSvg) {
            const cleanSvg = rewriteSvgIds(parsedSvg);
            cleanSvg.setAttribute('aria-hidden', 'true');
            cleanSvg.setAttribute('width', '54');
            cleanSvg.setAttribute('height', '54');
            container.classList.add('auth-monogram--native');
            container.appendChild(cleanSvg);
            return;
          }
        } catch (error) {
          // fallback below
        }
      }
      const iconImg = document.createElement('img');
      iconImg.src = found.href;
      iconImg.alt = '';
      iconImg.setAttribute('aria-hidden', 'true');
      container.classList.add('auth-monogram--native');
      container.appendChild(iconImg);
      return;
    }

    container.classList.add('auth-monogram--native');
    container.innerHTML = getFallbackMonogramSvg();
  }

  function getEyeSvg(visible) {
    if (visible) {
      return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  }

  function getChevronSvg() {
    return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  }

  function getUserEditSvg() {
    return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>';
  }

  function getLockSvg() {
    return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
  }

  function bindPasswordToggle(toggleBtnId, inputId) {
    const toggleBtn = document.getElementById(toggleBtnId);
    const input = document.getElementById(inputId);
    if (!toggleBtn || !input) return;
    toggleBtn.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      toggleBtn.innerHTML = getEyeSvg(!showing);
      toggleBtn.setAttribute('aria-pressed', String(!showing));
      toggleBtn.setAttribute('aria-label', showing ? 'Tampilkan password' : 'Sembunyikan password');
    });
  }

  function resetPasswordField(inputId, toggleBtnId) {
    const input = document.getElementById(inputId);
    const toggleBtn = document.getElementById(toggleBtnId);
    if (input) {
      input.value = '';
      input.type = 'password';
    }
    if (toggleBtn) {
      toggleBtn.innerHTML = getEyeSvg(false);
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.setAttribute('aria-label', 'Tampilkan password');
    }
  }

  // =========================================================================
  // COLLAPSIBLE DRAWER / ACCORDION HELPERS
  // =========================================================================
  const DRAWER_MAP = {
    username: {
      rootId: 'authDrawerUsername',
      triggerId: 'authDrawerUsernameBtn',
      panelId: 'authDrawerUsernamePanel',
      badgeId: 'authDrawerUsernameBadge',
      focusId: 'authNewUsernameInput'
    },
    password: {
      rootId: 'authDrawerPassword',
      triggerId: 'authDrawerPasswordBtn',
      panelId: 'authDrawerPasswordPanel',
      badgeId: 'authDrawerPasswordBadge',
      focusId: 'authNewPasswordInput'
    }
  };

  function setDrawerOpen(name, open, options) {
    const cfg = DRAWER_MAP[name];
    if (!cfg) return;
    const opts = options || {};
    const root = document.getElementById(cfg.rootId);
    const trigger = document.getElementById(cfg.triggerId);
    const panel = document.getElementById(cfg.panelId);
    if (!root || !trigger || !panel) return;

    const isOpen = Boolean(open);
    root.classList.toggle('is-open', isOpen);
    trigger.setAttribute('aria-expanded', String(isOpen));
    panel.setAttribute('aria-hidden', String(!isOpen));

    if ('inert' in panel) {
      panel.inert = !isOpen;
    } else {
      if (isOpen) panel.removeAttribute('inert');
      else panel.setAttribute('inert', '');
    }

    // Fallback aksesibilitas keyboard bila browser belum mendukung atribut inert
    const focusables = panel.querySelectorAll('input, button, select, textarea, a[href]');
    focusables.forEach((el) => {
      if (isOpen) {
        if (el.dataset.prevTabindex !== undefined) {
          if (el.dataset.prevTabindex === '') el.removeAttribute('tabindex');
          else el.setAttribute('tabindex', el.dataset.prevTabindex);
          delete el.dataset.prevTabindex;
        } else if (el.getAttribute('tabindex') === '-1') {
          el.removeAttribute('tabindex');
        }
      } else {
        if (el.dataset.prevTabindex === undefined) {
          el.dataset.prevTabindex = el.getAttribute('tabindex') || '';
        }
        el.setAttribute('tabindex', '-1');
      }
    });

    if (isOpen && opts.autoFocus) {
      const curUserEl = document.getElementById('authCurrentUsernameInput');
      const curPwEl = document.getElementById('authCurrentPasswordInput');
      const verifiedFilled = Boolean(
        curUserEl && curUserEl.value.trim() && curPwEl && curPwEl.value
      );
      if (opts.forceFocus || verifiedFilled) {
        const focusEl = document.getElementById(cfg.focusId);
        if (focusEl) {
          window.setTimeout(() => focusEl.focus(), prefersReducedMotion() ? 0 : 90);
        }
      }
    }
  }

  function toggleDrawer(name) {
    const cfg = DRAWER_MAP[name];
    if (!cfg) return;
    const root = document.getElementById(cfg.rootId);
    if (!root) return;
    const nextOpen = !root.classList.contains('is-open');
    setDrawerOpen(name, nextOpen, { autoFocus: true });
  }

  function updateDrawerBadges() {
    const newUserEl = document.getElementById('authNewUsernameInput');
    const newPwEl = document.getElementById('authNewPasswordInput');
    const confirmPwEl = document.getElementById('authConfirmPasswordInput');
    const userBadge = document.getElementById('authDrawerUsernameBadge');
    const pwBadge = document.getElementById('authDrawerPasswordBadge');

    if (userBadge) {
      userBadge.hidden = !(newUserEl && newUserEl.value.trim().length > 0);
    }
    if (pwBadge) {
      const hasPw = Boolean(
        (newPwEl && newPwEl.value.length > 0) ||
        (confirmPwEl && confirmPwEl.value.length > 0)
      );
      pwBadge.hidden = !hasPw;
    }
  }

  function resetAllDrawers() {
    setDrawerOpen('username', false);
    setDrawerOpen('password', false);
    const newUserEl = document.getElementById('authNewUsernameInput');
    if (newUserEl) newUserEl.value = '';
    resetPasswordField('authNewPasswordInput', 'authToggleNewPwBtn');
    resetPasswordField('authConfirmPasswordInput', 'authToggleConfirmPwBtn');
    updateDrawerBadges();
  }

  // =========================================================================
  // 1. MOUNT FULL-SCREEN AUTH GATE (Mode Pribadi: Masuk & Ubah Akun Laci Lipat)
  // =========================================================================
  function mountAuthGate() {
    const existing = document.getElementById('authGate');
    if (existing) return existing;

    const gate = document.createElement('div');
    gate.id = 'authGate';
    gate.className = 'auth-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'authGateTitle');
    gate.hidden = true;

    gate.innerHTML = `
      <div class="auth-gate-sparkles" aria-hidden="true">
        <span class="auth-sparkle auth-sparkle--1">✦</span>
        <span class="auth-sparkle auth-sparkle--2">✧</span>
        <span class="auth-sparkle auth-sparkle--3">✦</span>
        <span class="auth-sparkle auth-sparkle--4">✧</span>
      </div>
      <div class="panel auth-card">
        <button class="auth-close-btn" id="authCloseBtn" type="button" aria-label="Tutup jendela akun" hidden>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>

        <div class="auth-brand">
          <div class="auth-monogram" id="authBrandMonogram"></div>
          <span class="auth-kicker">UTBK-SNBT 2027 · AKUN PRIBADI</span>
          <h1 class="auth-title" id="authGateTitle">Pira OTW Itebeh</h1>
          <p class="auth-subtitle" id="authGateSubtitle">Masuk untuk menyinkronkan progres belajarmu menuju ITB di HP dan laptop.</p>
        </div>

        <div class="auth-checking-box" id="authCheckingBox" hidden>
          <span class="auth-spinner" aria-hidden="true"></span>
          <span>Memeriksa sesi login...</span>
        </div>

        <div id="authFormContainer">
          <div class="auth-tabs" id="authModeTabs" role="tablist" aria-label="Mode akses akun">
            <button class="auth-tab-btn is-active" id="authTabLogin" type="button" role="tab" aria-selected="true" aria-controls="authLoginPane">Masuk</button>
            <button class="auth-tab-btn" id="authTabUpdate" type="button" role="tab" aria-selected="false" aria-controls="authUpdatePane">Ubah Akun</button>
          </div>

          <div class="auth-alert" id="authAlertBox" role="alert" hidden></div>

          <!-- PANE 1: MASUK -->
          <div class="auth-panel-pane" id="authLoginPane" role="tabpanel" aria-labelledby="authTabLogin">
            <form class="auth-form" id="authLoginForm" novalidate>
              <div class="auth-field">
                <label class="auth-label" for="authUsernameInput">Username</label>
                <div class="auth-input-wrap">
                  <input
                    class="auth-input"
                    id="authUsernameInput"
                    name="username"
                    type="text"
                    autocomplete="username"
                    autocapitalize="none"
                    spellcheck="false"
                    placeholder="Masukkan username..."
                    required
                  >
                </div>
              </div>

              <div class="auth-field">
                <label class="auth-label" for="authPasswordInput">Password</label>
                <div class="auth-input-wrap">
                  <input
                    class="auth-input auth-input--password"
                    id="authPasswordInput"
                    name="password"
                    type="password"
                    autocomplete="current-password"
                    placeholder="Masukkan password..."
                    required
                  >
                  <button
                    class="auth-toggle-pw"
                    id="authTogglePasswordBtn"
                    type="button"
                    aria-label="Tampilkan password"
                    aria-pressed="false"
                  >${getEyeSvg(false)}</button>
                </div>
              </div>

              <button class="button button-primary auth-submit-btn" id="authSubmitBtn" type="submit">
                <span id="authSubmitLabel">Masuk</span>
              </button>
            </form>

            <div class="auth-guest-wrap" id="authGuestWrap">
              <div class="auth-divider"><span>atau</span></div>
              <button class="button button-ghost auth-guest-btn" id="authGuestBtn" type="button">
                Lanjut tanpa akun (simpan lokal saja)
              </button>
            </div>
          </div>

          <!-- PANE 2: UBAH AKUN (KONSEP LACI LIPAT / COLLAPSIBLE DRAWER) -->
          <div class="auth-panel-pane" id="authUpdatePane" role="tabpanel" aria-labelledby="authTabUpdate" hidden>
            <form class="auth-form auth-form--compact" id="authUpdateForm" novalidate>
              <div class="auth-verify-group">
                <div class="auth-field">
                  <label class="auth-label" for="authCurrentUsernameInput">Username saat ini</label>
                  <div class="auth-input-wrap">
                    <input
                      class="auth-input"
                      id="authCurrentUsernameInput"
                      name="currentUsername"
                      type="text"
                      autocomplete="username"
                      autocapitalize="none"
                      spellcheck="false"
                      placeholder="Username aktif sekarang..."
                      required
                    >
                  </div>
                </div>

                <div class="auth-field">
                  <label class="auth-label" for="authCurrentPasswordInput">Password saat ini</label>
                  <div class="auth-input-wrap">
                    <input
                      class="auth-input auth-input--password"
                      id="authCurrentPasswordInput"
                      name="currentPassword"
                      type="password"
                      autocomplete="current-password"
                      placeholder="Masukkan password saat ini..."
                      required
                    >
                    <button
                      class="auth-toggle-pw"
                      id="authToggleCurrentPwBtn"
                      type="button"
                      aria-label="Tampilkan password"
                      aria-pressed="false"
                    >${getEyeSvg(false)}</button>
                  </div>
                </div>
              </div>

              <div class="auth-section-sep"><span>Pilih yang ingin diubah</span></div>

              <div class="auth-drawers">
                <!-- LACI 1: UBAH USERNAME -->
                <div class="auth-drawer" id="authDrawerUsername" data-drawer="username">
                  <button
                    class="auth-drawer-trigger"
                    id="authDrawerUsernameBtn"
                    type="button"
                    aria-expanded="false"
                    aria-controls="authDrawerUsernamePanel"
                  >
                    <span class="auth-drawer-lead">
                      <span class="auth-drawer-icon" aria-hidden="true">${getUserEditSvg()}</span>
                      <span class="auth-drawer-text">
                        <span class="auth-drawer-title">Ubah Username</span>
                        <span class="auth-drawer-sub">Ganti username login</span>
                      </span>
                    </span>
                    <span class="auth-drawer-meta">
                      <span class="auth-drawer-badge" id="authDrawerUsernameBadge" hidden>Diubah</span>
                      <span class="auth-drawer-chevron" aria-hidden="true">${getChevronSvg()}</span>
                    </span>
                  </button>
                  <div
                    class="auth-drawer-body"
                    id="authDrawerUsernamePanel"
                    role="region"
                    aria-labelledby="authDrawerUsernameBtn"
                    aria-hidden="true"
                    inert
                  >
                    <div class="auth-drawer-inner">
                      <div class="auth-drawer-content">
                        <div class="auth-field">
                          <label class="auth-label" for="authNewUsernameInput">Username baru</label>
                          <div class="auth-input-wrap">
                            <input
                              class="auth-input"
                              id="authNewUsernameInput"
                              name="newUsername"
                              type="text"
                              autocomplete="off"
                              autocapitalize="none"
                              spellcheck="false"
                              placeholder="Masukkan username baru..."
                            >
                          </div>
                          <p class="auth-helper">3–24 karakter: a-z, 0-9, ., _, -. Progres cloud ikut pindah.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- LACI 2: UBAH PASSWORD -->
                <div class="auth-drawer" id="authDrawerPassword" data-drawer="password">
                  <button
                    class="auth-drawer-trigger"
                    id="authDrawerPasswordBtn"
                    type="button"
                    aria-expanded="false"
                    aria-controls="authDrawerPasswordPanel"
                  >
                    <span class="auth-drawer-lead">
                      <span class="auth-drawer-icon" aria-hidden="true">${getLockSvg()}</span>
                      <span class="auth-drawer-text">
                        <span class="auth-drawer-title">Ubah Password</span>
                        <span class="auth-drawer-sub">Buat kata sandi baru</span>
                      </span>
                    </span>
                    <span class="auth-drawer-meta">
                      <span class="auth-drawer-badge" id="authDrawerPasswordBadge" hidden>Diubah</span>
                      <span class="auth-drawer-chevron" aria-hidden="true">${getChevronSvg()}</span>
                    </span>
                  </button>
                  <div
                    class="auth-drawer-body"
                    id="authDrawerPasswordPanel"
                    role="region"
                    aria-labelledby="authDrawerPasswordBtn"
                    aria-hidden="true"
                    inert
                  >
                    <div class="auth-drawer-inner">
                      <div class="auth-drawer-content">
                        <div class="auth-field">
                          <label class="auth-label" for="authNewPasswordInput">Password baru</label>
                          <div class="auth-input-wrap">
                            <input
                              class="auth-input auth-input--password"
                              id="authNewPasswordInput"
                              name="newPassword"
                              type="password"
                              autocomplete="new-password"
                              placeholder="Minimal 6 karakter"
                            >
                            <button
                              class="auth-toggle-pw"
                              id="authToggleNewPwBtn"
                              type="button"
                              aria-label="Tampilkan password"
                              aria-pressed="false"
                            >${getEyeSvg(false)}</button>
                          </div>
                        </div>

                        <div class="auth-field">
                          <label class="auth-label" for="authConfirmPasswordInput">Konfirmasi password baru</label>
                          <div class="auth-input-wrap">
                            <input
                              class="auth-input auth-input--password"
                              id="authConfirmPasswordInput"
                              name="confirmPassword"
                              type="password"
                              autocomplete="new-password"
                              placeholder="Ulangi password baru..."
                            >
                            <button
                              class="auth-toggle-pw"
                              id="authToggleConfirmPwBtn"
                              type="button"
                              aria-label="Tampilkan password"
                              aria-pressed="false"
                            >${getEyeSvg(false)}</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <button class="button button-primary auth-submit-btn" id="authUpdateSubmitBtn" type="submit">
                <span id="authUpdateSubmitLabel">Simpan Perubahan</span>
              </button>

              <button class="button button-ghost auth-secondary-link" id="authBackToLoginBtn" type="button">
                Kembali ke Masuk
              </button>
            </form>
          </div>

          <p class="auth-quote">“${pickDailyQuote()}”</p>
        </div>
      </div>
    `;

    document.body.appendChild(gate);
    syncMonogramWithIndex(document.getElementById('authBrandMonogram'));
    setDrawerOpen('username', false);
    setDrawerOpen('password', false);
    bindAuthGateEvents();
    return gate;
  }

  function showAuthAlert(message, tone) {
    const box = document.getElementById('authAlertBox');
    if (!box) return;
    box.classList.remove('auth-alert--info', 'auth-alert--success');
    if (!message) {
      box.hidden = true;
      box.textContent = '';
      return;
    }
    box.textContent = message;
    if (tone === 'info') box.classList.add('auth-alert--info');
    else if (tone === 'success') box.classList.add('auth-alert--success');
    box.hidden = false;
  }

  function setCheckingView(checking) {
    const checkBox = document.getElementById('authCheckingBox');
    const formWrap = document.getElementById('authFormContainer');
    if (checkBox) checkBox.hidden = !checking;
    if (formWrap) formWrap.hidden = checking;
  }

  function setAuthMode(mode, options) {
    const opts = options || {};
    currentMode = mode === 'update' ? 'update' : 'login';

    const loginTab = document.getElementById('authTabLogin');
    const updateTab = document.getElementById('authTabUpdate');
    const loginPane = document.getElementById('authLoginPane');
    const updatePane = document.getElementById('authUpdatePane');
    const subtitle = document.getElementById('authGateSubtitle');
    const backBtn = document.getElementById('authBackToLoginBtn');
    const tabsWrap = document.getElementById('authModeTabs');
    const guestWrap = document.getElementById('authGuestWrap');

    const isUpdate = currentMode === 'update';

    if (loginTab) {
      loginTab.classList.toggle('is-active', !isUpdate);
      loginTab.setAttribute('aria-selected', String(!isUpdate));
    }
    if (updateTab) {
      updateTab.classList.toggle('is-active', isUpdate);
      updateTab.setAttribute('aria-selected', String(isUpdate));
    }
    if (loginPane) loginPane.hidden = isUpdate;
    if (updatePane) updatePane.hidden = !isUpdate;

    if (tabsWrap) tabsWrap.hidden = Boolean(allowModalClose && currentUser);
    if (guestWrap) guestWrap.hidden = Boolean(currentUser);

    if (backBtn) {
      backBtn.textContent = allowModalClose && currentUser ? 'Batal / Tutup' : 'Kembali ke Masuk';
    }

    if (subtitle) {
      subtitle.textContent = isUpdate
        ? 'Verifikasi akun saat ini, lalu pilih bagian yang ingin diperbarui.'
        : 'Masuk untuk menyinkronkan progres belajarmu menuju ITB di HP dan laptop.';
    }

    if (!opts.preserveAlert) {
      showAuthAlert('');
    }

    if (isUpdate) {
      const curUserInput = document.getElementById('authCurrentUsernameInput');
      if (curUserInput && currentUser && currentUser.username && !curUserInput.value.trim()) {
        curUserInput.value = currentUser.username;
      }
      if (!opts.skipFocus) {
        const focusTarget =
          curUserInput && curUserInput.value.trim()
            ? document.getElementById('authCurrentPasswordInput')
            : curUserInput;
        if (focusTarget) focusTarget.focus();
      }
    } else if (!opts.skipFocus) {
      const userInput = document.getElementById('authUsernameInput');
      const pwInput = document.getElementById('authPasswordInput');
      const focusTarget = userInput && userInput.value.trim() ? pwInput : userInput;
      if (focusTarget) focusTarget.focus();
    }
  }

  function revealDashboardWithoutGate() {
    document.documentElement.classList.remove('pira-auth-checking');
    document.documentElement.classList.remove('pira-auth-locked');
    const gate = document.getElementById('authGate');
    if (gate) {
      gate.hidden = true;
      gate.classList.remove('is-visible', 'is-leaving');
    }
  }

  function openGate(options) {
    const opts = options || {};
    const gate = mountAuthGate();
    if (closeTimer) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }

    syncMonogramWithIndex(document.getElementById('authBrandMonogram'));

    allowModalClose = Boolean(opts.allowClose && currentUser);
    const closeBtn = document.getElementById('authCloseBtn');
    if (closeBtn) closeBtn.hidden = !allowModalClose;

    // Pastikan kedua laci selalu rapi tertutup saat jendela baru dibuka
    resetAllDrawers();

    setCheckingView(Boolean(opts.checking));
    setAuthMode(opts.mode || 'login', { preserveAlert: true, skipFocus: true });
    showAuthAlert(opts.reason || '', opts.tone || 'error');

    gate.hidden = false;
    gate.classList.remove('is-leaving');
    document.documentElement.classList.add('pira-auth-locked');
    document.documentElement.classList.remove('pira-auth-checking');

    window.requestAnimationFrame(() => {
      gate.classList.add('is-visible');
      if (!opts.checking) {
        setAuthMode(opts.mode || 'login', { preserveAlert: true, skipFocus: false });
      }
    });
  }

  function closeGate() {
    const gate = document.getElementById('authGate');
    allowModalClose = false;
    document.documentElement.classList.remove('pira-auth-checking');
    document.documentElement.classList.remove('pira-auth-locked');
    if (!gate || gate.hidden) return;

    resetPasswordField('authPasswordInput', 'authTogglePasswordBtn');
    resetPasswordField('authCurrentPasswordInput', 'authToggleCurrentPwBtn');
    resetAllDrawers();

    gate.classList.remove('is-visible');
    gate.classList.add('is-leaving');

    const finish = () => {
      gate.hidden = true;
      gate.classList.remove('is-leaving');
      closeTimer = null;
    };

    if (prefersReducedMotion()) {
      finish();
    } else {
      if (closeTimer) window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(finish, 145);
    }
  }

  function bindAuthGateEvents() {
    const loginTab = document.getElementById('authTabLogin');
    const updateTab = document.getElementById('authTabUpdate');
    const closeBtn = document.getElementById('authCloseBtn');
    const backBtn = document.getElementById('authBackToLoginBtn');
    const guestBtn = document.getElementById('authGuestBtn');
    const loginForm = document.getElementById('authLoginForm');
    const updateForm = document.getElementById('authUpdateForm');
    const userDrawerBtn = document.getElementById('authDrawerUsernameBtn');
    const pwDrawerBtn = document.getElementById('authDrawerPasswordBtn');
    const newUserEl = document.getElementById('authNewUsernameInput');
    const newPwEl = document.getElementById('authNewPasswordInput');
    const confirmPwEl = document.getElementById('authConfirmPasswordInput');

    bindPasswordToggle('authTogglePasswordBtn', 'authPasswordInput');
    bindPasswordToggle('authToggleCurrentPwBtn', 'authCurrentPasswordInput');
    bindPasswordToggle('authToggleNewPwBtn', 'authNewPasswordInput');
    bindPasswordToggle('authToggleConfirmPwBtn', 'authConfirmPasswordInput');

    if (userDrawerBtn) {
      userDrawerBtn.addEventListener('click', () => toggleDrawer('username'));
    }
    if (pwDrawerBtn) {
      pwDrawerBtn.addEventListener('click', () => toggleDrawer('password'));
    }

    if (newUserEl) newUserEl.addEventListener('input', updateDrawerBadges);
    if (newPwEl) newPwEl.addEventListener('input', updateDrawerBadges);
    if (confirmPwEl) confirmPwEl.addEventListener('input', updateDrawerBadges);

    if (loginTab) {
      loginTab.addEventListener('click', () => setAuthMode('login'));
    }

    if (updateTab) {
      updateTab.addEventListener('click', () => setAuthMode('update'));
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (allowModalClose) closeGate();
      });
    }

    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (allowModalClose && currentUser) {
          closeGate();
        } else {
          setAuthMode('login');
        }
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && allowModalClose) {
        const gate = document.getElementById('authGate');
        if (gate && !gate.hidden) {
          event.preventDefault();
          closeGate();
        }
      }
    });

    if (guestBtn) {
      guestBtn.addEventListener('click', () => {
        isGuestMode = true;
        currentUser = null;
        clearAuthHint();
        writeGuestFlag(true);
        if (window.PiraStorage && window.PiraStorage.sync) {
          window.PiraStorage.sync.clearAuthenticatedUser({ skipUiRefresh: false });
        }
        closeGate();
        renderHeaderAccount();
        renderCloudSyncCard();
        notifyUser('Mode tamu aktif. Progres hanya tersimpan di browser ini.', 'info');
      });
    }

    // --- SUBMIT LOGIN ---
    if (loginForm) {
      loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        showAuthAlert('');

        const userInput = document.getElementById('authUsernameInput');
        const pwInput = document.getElementById('authPasswordInput');
        const username = userInput ? userInput.value.trim() : '';
        const password = pwInput ? pwInput.value : '';

        if (!username) {
          showAuthAlert('Username wajib diisi.');
          if (userInput) userInput.focus();
          return;
        }
        if (!password) {
          showAuthAlert('Password wajib diisi.');
          if (pwInput) pwInput.focus();
          return;
        }

        const submitBtn = document.getElementById('authSubmitBtn');
        const submitLabel = document.getElementById('authSubmitLabel');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.dataset.loading = 'true';
        }
        if (submitLabel) submitLabel.textContent = 'Memeriksa akun...';

        try {
          const response = await fetch(AUTH_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            cache: 'no-store',
            body: JSON.stringify({ action: 'login', username, password })
          });

          if (response.status === 404) {
            showAuthAlert(
              'Endpoint /api/auth tidak tersedia di server statis lokal. Jalankan lewat Vercel atau pilih "Lanjut tanpa akun".',
              'info'
            );
            return;
          }

          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.ok) {
            showAuthAlert((data && data.error) || 'Gagal masuk. Periksa kembali username dan password.');
            return;
          }

          currentUser = data.user;
          isGuestMode = false;
          writeGuestFlag(false);
          saveAuthHint(currentUser);

          if (userInput) userInput.value = '';
          resetPasswordField('authPasswordInput', 'authTogglePasswordBtn');

          closeGate();
          renderHeaderAccount();
          renderCloudSyncCard();

          if (window.PiraStorage && window.PiraStorage.sync) {
            await window.PiraStorage.sync.setAuthenticatedUser(currentUser, {
              fromLogin: true,
              silent: false
            });
          } else {
            notifyUser(`Selamat datang kembali, ${currentUser.displayName}!`, 'success');
          }
        } catch (error) {
          showAuthAlert('Tidak dapat menghubungi server login. Pastikan koneksi internet aktif.');
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            delete submitBtn.dataset.loading;
          }
          if (submitLabel) submitLabel.textContent = 'Masuk';
        }
      });
    }

    // --- SUBMIT UBAH USERNAME / PASSWORD ---
    if (updateForm) {
      updateForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        showAuthAlert('');

        const curUserEl = document.getElementById('authCurrentUsernameInput');
        const curPwEl = document.getElementById('authCurrentPasswordInput');
        const newUserInput = document.getElementById('authNewUsernameInput');
        const newPwInput = document.getElementById('authNewPasswordInput');
        const confirmPwInput = document.getElementById('authConfirmPasswordInput');

        const currentUsername = curUserEl ? curUserEl.value.trim().toLowerCase() : '';
        const currentPassword = curPwEl ? curPwEl.value : '';
        const newUsername = newUserInput ? newUserInput.value.trim().toLowerCase() : '';
        const newPassword = newPwInput ? newPwInput.value : '';
        const confirmPassword = confirmPwInput ? confirmPwInput.value : '';

        if (!currentUsername) {
          showAuthAlert('Username saat ini wajib diisi.');
          if (curUserEl) curUserEl.focus();
          return;
        }
        if (!currentPassword) {
          showAuthAlert('Password saat ini wajib diisi untuk verifikasi.');
          if (curPwEl) curPwEl.focus();
          return;
        }

        const wantsUsernameChange = Boolean(newUsername && newUsername !== currentUsername);
        const wantsPasswordChange = Boolean(newPassword);

        if (newUsername && !USERNAME_REGEX.test(newUsername)) {
          showAuthAlert('Username baru harus 3–24 karakter dan hanya boleh huruf kecil, angka, titik (.), garis bawah (_), atau strip (-).');
          setDrawerOpen('username', true, { autoFocus: true, forceFocus: true });
          return;
        }

        if (!wantsUsernameChange && !wantsPasswordChange) {
          if (newUsername && newUsername === currentUsername) {
            showAuthAlert('Username baru sama dengan username saat ini. Isi username berbeda atau buka laci Ubah Password.');
            setDrawerOpen('username', true, { autoFocus: true, forceFocus: true });
          } else {
            showAuthAlert('Buka laci Ubah Username atau Ubah Password di atas lalu isi perubahan yang diinginkan.');
            if (userDrawerBtn) userDrawerBtn.focus();
          }
          return;
        }

        if (wantsPasswordChange) {
          if (newPassword.length < 6) {
            showAuthAlert('Password baru minimal 6 karakter.');
            setDrawerOpen('password', true, { autoFocus: true, forceFocus: true });
            return;
          }
          if (newPassword !== confirmPassword) {
            showAuthAlert('Konfirmasi password baru tidak cocok.');
            setDrawerOpen('password', true);
            if (confirmPwInput) {
              window.setTimeout(() => confirmPwInput.focus(), prefersReducedMotion() ? 0 : 90);
            }
            return;
          }
          if (!wantsUsernameChange && newPassword === currentPassword) {
            showAuthAlert('Password baru tidak boleh sama dengan password saat ini.');
            setDrawerOpen('password', true, { autoFocus: true, forceFocus: true });
            return;
          }
        }

        const submitBtn = document.getElementById('authUpdateSubmitBtn');
        const submitLabel = document.getElementById('authUpdateSubmitLabel');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.dataset.loading = 'true';
        }
        if (submitLabel) submitLabel.textContent = 'Menyimpan perubahan...';

        const keepSession = Boolean(currentUser && allowModalClose);

        try {
          const response = await fetch(AUTH_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            cache: 'no-store',
            body: JSON.stringify({
              action: 'update_credentials',
              currentUsername,
              currentPassword,
              newUsername: wantsUsernameChange ? newUsername : '',
              newPassword: wantsPasswordChange ? newPassword : '',
              keepSession
            })
          });

          if (response.status === 404) {
            showAuthAlert(
              'Endpoint /api/auth tidak tersedia di server statis lokal. Jalankan lewat Vercel untuk mengubah akun.',
              'info'
            );
            return;
          }

          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.ok) {
            showAuthAlert((data && data.error) || 'Gagal memperbarui akun. Periksa kembali data yang dimasukkan.');
            return;
          }

          // Tutup & bersihkan kedua laci + seluruh input password
          resetPasswordField('authCurrentPasswordInput', 'authToggleCurrentPwBtn');
          resetAllDrawers();
          if (curUserEl) curUserEl.value = '';

          if (
            data.usernameChanged &&
            data.user &&
            window.PiraStorage &&
            window.PiraStorage.sync &&
            typeof window.PiraStorage.sync.migrateLocalUsername === 'function'
          ) {
            window.PiraStorage.sync.migrateLocalUsername(
              data.previousUsername || currentUsername,
              data.user.username,
              data.user.displayName
            );
          }

          const changedParts = [];
          if (data.usernameChanged) changedParts.push('Username');
          if (data.passwordChanged) changedParts.push('Password');
          const changedLabel = changedParts.join(' & ') || 'Akun';

          if (keepSession && data.authenticated && data.user) {
            currentUser = data.user;
            saveAuthHint(currentUser);
            renderHeaderAccount();
            renderCloudSyncCard();
            showAuthAlert(
              `${changedLabel} berhasil diperbarui. Sesi perangkat lain otomatis berakhir demi keamanan.`,
              'success'
            );
            notifyUser(`${changedLabel} berhasil diperbarui.`, 'success');
            if (curUserEl) curUserEl.value = currentUser.username;
          } else {
            clearAuthHint();
            const loginUserEl = document.getElementById('authUsernameInput');
            if (loginUserEl && data.user && data.user.username) {
              loginUserEl.value = data.user.username;
            }
            setAuthMode('login', { preserveAlert: true, skipFocus: false });
            showAuthAlert(
              `${changedLabel} berhasil diperbarui. Silakan masuk dengan akun barumu.`,
              'success'
            );
          }
        } catch (error) {
          showAuthAlert('Tidak dapat menghubungi server. Pastikan koneksi internet aktif.');
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            delete submitBtn.dataset.loading;
          }
          if (submitLabel) submitLabel.textContent = 'Simpan Perubahan';
        }
      });
    }
  }

  // =========================================================================
  // 2. HEADER ACCOUNT CHIP + KELUAR / MASUK BUTTON
  // =========================================================================
  function mountHeaderAccount() {
    const headerInner = document.querySelector('.header-inner');
    if (!headerInner || document.getElementById('piraAuthHeaderSlot')) return;

    const slot = document.createElement('div');
    slot.id = 'piraAuthHeaderSlot';
    slot.className = 'pira-auth-header';
    slot.innerHTML = `
      <button class="pira-account-pill" id="piraAccountPillBtn" type="button" title="Lihat status Cloud Sync">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        <span class="pira-account-name" id="piraAccountName">Tamu</span>
        <span class="pira-sync-dot" id="piraHeaderSyncDot" data-state="idle" aria-hidden="true"></span>
      </button>
      <button class="button button-ghost pira-header-auth-btn" id="piraHeaderAuthActionBtn" type="button">Masuk</button>
    `;

    headerInner.appendChild(slot);

    const pillBtn = document.getElementById('piraAccountPillBtn');
    const actionBtn = document.getElementById('piraHeaderAuthActionBtn');

    if (pillBtn) {
      pillBtn.addEventListener('click', () => {
        const settingsEl = document.getElementById('settings');
        if (settingsEl && typeof settingsEl.scrollIntoView === 'function') {
          settingsEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      });
    }

    if (actionBtn) {
      actionBtn.addEventListener('click', () => {
        if (currentUser) {
          logout();
        } else {
          openGate({ checking: false, mode: 'login' });
        }
      });
    }
  }

  function renderHeaderAccount(syncSnapshot) {
    mountHeaderAccount();
    const nameEl = document.getElementById('piraAccountName');
    const dotEl = document.getElementById('piraHeaderSyncDot');
    const actionBtn = document.getElementById('piraHeaderAuthActionBtn');

    const status = syncSnapshot
      ? syncSnapshot.status
      : (window.PiraStorage && window.PiraStorage.sync ? window.PiraStorage.sync.getStatus().status : 'idle');

    if (nameEl) {
      nameEl.textContent = currentUser ? currentUser.displayName : 'Tamu';
    }
    if (dotEl) {
      dotEl.dataset.state = currentUser ? status : 'idle';
    }
    if (actionBtn) {
      actionBtn.textContent = currentUser ? 'Keluar' : 'Masuk';
      actionBtn.setAttribute('aria-label', currentUser ? 'Keluar dari akun' : 'Masuk ke akun');
    }
  }

  // =========================================================================
  // 3. SECTION 07 / DATA & BACKUP — CLOUD SYNC ACCOUNT CARD
  // =========================================================================
  function mountCloudSyncCard() {
    const settingsSection = document.getElementById('settings');
    const settingsGrid = settingsSection && settingsSection.querySelector('.settings-grid');
    if (!settingsSection || !settingsGrid || document.getElementById('cloudSyncCard')) return;

    const card = document.createElement('div');
    card.className = 'panel settings-card cloud-sync-card';
    card.id = 'cloudSyncCard';
    card.innerHTML = `
      <div class="cloud-sync-top">
        <div class="settings-card-head">
          <span class="panel-icon icon-tint-purple" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>
          </span>
          <h3>Akun &amp; Cloud Sync (HP ↔ Laptop)</h3>
        </div>
        <span class="cloud-sync-badge" id="cloudSyncBadge" data-state="idle">
          <span class="cloud-sync-dot" aria-hidden="true"></span>
          <span id="cloudSyncBadgeText">Mode Tamu</span>
        </span>
      </div>

      <p class="cloud-sync-account-meta" id="cloudSyncAccountMeta" hidden></p>
      <p id="cloudSyncDesc">Masuk ke akun pribadimu supaya checklist, riwayat latihan, soal custom, dan jadwal tryout otomatis sinkron antara HP dan laptop.</p>

      <div class="cloud-sync-actions" id="cloudSyncGuestActions">
        <button class="button button-primary button-small" id="cloudSyncOpenLoginBtn" type="button">Masuk untuk Aktifkan Cloud Sync</button>
      </div>

      <div class="cloud-sync-actions" id="cloudSyncLoggedActions" hidden>
        <button class="button button-primary button-small" id="cloudSyncNowBtn" type="button">Sinkronkan Sekarang</button>
        <button class="button button-secondary button-small" id="cloudSyncForcePushBtn" type="button">Unggah Data Perangkat Ini</button>
        <button class="button button-secondary button-small" id="cloudSyncChangeCredsBtn" type="button">Ubah Username / Password</button>
        <button class="button button-ghost button-small" id="cloudSyncLogoutBtn" type="button">Keluar</button>
      </div>

      <p class="cloud-sync-status" id="cloudSyncStatusText">Mode tamu aktif. Progres hanya tersimpan di browser ini.</p>
    `;

    settingsSection.insertBefore(card, settingsGrid);

    const openLoginBtn = document.getElementById('cloudSyncOpenLoginBtn');
    const syncNowBtn = document.getElementById('cloudSyncNowBtn');
    const forcePushBtn = document.getElementById('cloudSyncForcePushBtn');
    const changeCredsBtn = document.getElementById('cloudSyncChangeCredsBtn');
    const logoutBtn = document.getElementById('cloudSyncLogoutBtn');

    if (openLoginBtn) {
      openLoginBtn.addEventListener('click', () => openGate({ checking: false, mode: 'login' }));
    }

    if (syncNowBtn) {
      syncNowBtn.addEventListener('click', () => {
        if (window.PiraStorage && window.PiraStorage.sync) {
          window.PiraStorage.sync.pull({ silent: false });
        }
      });
    }

    if (forcePushBtn) {
      forcePushBtn.addEventListener('click', () => {
        if (!window.confirm('Ganti data di cloud dengan progres yang ada di perangkat ini?')) return;
        if (window.PiraStorage && window.PiraStorage.sync) {
          window.PiraStorage.sync.forcePushLocal();
        }
      });
    }

    if (changeCredsBtn) {
      changeCredsBtn.addEventListener('click', () => {
        openGate({ checking: false, mode: 'update', allowClose: true });
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => logout());
    }
  }

  function renderCloudSyncCard(syncSnapshot) {
    mountCloudSyncCard();
    const badge = document.getElementById('cloudSyncBadge');
    const badgeText = document.getElementById('cloudSyncBadgeText');
    const metaEl = document.getElementById('cloudSyncAccountMeta');
    const descEl = document.getElementById('cloudSyncDesc');
    const guestActions = document.getElementById('cloudSyncGuestActions');
    const loggedActions = document.getElementById('cloudSyncLoggedActions');
    const statusText = document.getElementById('cloudSyncStatusText');

    const syncInfo = syncSnapshot || (window.PiraStorage && window.PiraStorage.sync ? window.PiraStorage.sync.getStatus() : { status: 'idle', message: '' });
    const loggedIn = Boolean(currentUser);

    if (guestActions) guestActions.hidden = loggedIn;
    if (loggedActions) loggedActions.hidden = !loggedIn;

    if (metaEl) {
      metaEl.hidden = !loggedIn;
      if (loggedIn) {
        metaEl.textContent = `Terhubung sebagai ${currentUser.displayName} (@${currentUser.username})`;
      }
    }

    if (descEl) {
      descEl.textContent = loggedIn
        ? 'Setiap perubahan otomatis disimpan di perangkat ini lalu dikirim ke cloud agar selalu sama di HP dan laptop.'
        : 'Masuk ke akun pribadimu supaya checklist, riwayat latihan, soal custom, dan jadwal tryout otomatis sinkron antara HP dan laptop.';
    }

    if (badge && badgeText) {
      const visualState = loggedIn ? (syncInfo.status || 'synced') : 'idle';
      badge.dataset.state = visualState;
      const labels = {
        idle: loggedIn ? 'Aktif' : 'Mode Tamu',
        syncing: 'Menyinkronkan...',
        synced: 'Tersinkron',
        error: 'Perlu cek',
        offline: 'Offline'
      };
      badgeText.textContent = labels[visualState] || 'Mode Tamu';
    }

    if (statusText) {
      if (!loggedIn) {
        statusText.textContent = 'Mode tamu aktif. Progres hanya tersimpan di browser ini.';
      } else {
        statusText.textContent = syncInfo.message || 'Cloud Sync aktif. Perubahan otomatis dikirim ke cloud.';
      }
    }
  }

  // =========================================================================
  // 4. LOGOUT & OPTIMISTIC SILENT SESSION CHECK (ZERO FLASH ON RELOAD)
  // =========================================================================
  async function logout() {
    if (canUseNetworkAuth()) {
      try {
        await fetch(AUTH_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          cache: 'no-store',
          body: JSON.stringify({ action: 'logout' })
        });
      } catch (error) {
        // tetap bersihkan state klien walau offline
      }
    }

    currentUser = null;
    isGuestMode = false;
    clearAuthHint();
    writeGuestFlag(false);

    if (window.PiraStorage && window.PiraStorage.sync) {
      window.PiraStorage.sync.clearAuthenticatedUser({ skipUiRefresh: false });
    }

    renderHeaderAccount();
    renderCloudSyncCard();
    notifyUser('Kamu telah keluar dari akun.', 'info');
    openGate({ checking: false, mode: 'login' });
  }

  function handleExpiredOptimisticSession(reasonMessage) {
    currentUser = null;
    clearAuthHint();
    if (window.PiraStorage && window.PiraStorage.sync) {
      window.PiraStorage.sync.clearAuthenticatedUser({ skipUiRefresh: false });
    }
    renderHeaderAccount();
    renderCloudSyncCard();
    openGate({
      checking: false,
      mode: 'login',
      reason: reasonMessage || 'Sesi login berakhir. Silakan masuk kembali.'
    });
  }

  async function checkSessionOnBoot() {
    mountAuthGate();
    mountHeaderAccount();
    mountCloudSyncCard();

    if (window.PiraStorage && window.PiraStorage.sync && typeof window.PiraStorage.sync.onChange === 'function') {
      window.PiraStorage.sync.onChange((snapshot) => {
        renderHeaderAccount(snapshot);
        renderCloudSyncCard(snapshot);
      });
    }

    if (!canUseNetworkAuth()) {
      isGuestMode = true;
      revealDashboardWithoutGate();
      renderHeaderAccount();
      renderCloudSyncCard();
      return;
    }

    if (readGuestFlag()) {
      isGuestMode = true;
      revealDashboardWithoutGate();
      renderHeaderAccount();
      renderCloudSyncCard();
      return;
    }

    const authHint = readAuthHint();

    // KONDISI 1: OPTIMISTIC LOGGED-IN (Ada auth-hint -> langsung tampil dashboard tanpa flash!)
    if (authHint && authHint.username) {
      currentUser = {
        username: authHint.username,
        displayName: authHint.displayName || authHint.username
      };
      isGuestMode = false;
      revealDashboardWithoutGate();
      renderHeaderAccount();
      renderCloudSyncCard();

      // Verifikasi cookie sesi diam-diam di belakang layar
      try {
        const response = await fetch(AUTH_ENDPOINT, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store'
        });

        if (response.status === 404) {
          if (window.PiraStorage && window.PiraStorage.sync && typeof window.PiraStorage.sync.markOffline === 'function') {
            window.PiraStorage.sync.markOffline('Server lokal aktif (Cloud Sync hanya berjalan di Vercel).');
          }
          renderHeaderAccount();
          renderCloudSyncCard();
          return;
        }

        if (response.status === 401) {
          handleExpiredOptimisticSession('Sesi login berakhir. Silakan masuk kembali.');
          return;
        }

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          if (window.PiraStorage && window.PiraStorage.sync && typeof window.PiraStorage.sync.markOffline === 'function') {
            window.PiraStorage.sync.markOffline((data && data.error) || 'Server login sedang tidak dapat dijangkau. Menggunakan data lokal.');
          }
          renderHeaderAccount();
          renderCloudSyncCard();
          return;
        }

        if (data && data.authenticated && data.user) {
          currentUser = data.user;
          saveAuthHint(currentUser);
          renderHeaderAccount();
          renderCloudSyncCard();

          if (window.PiraStorage && window.PiraStorage.sync) {
            await window.PiraStorage.sync.setAuthenticatedUser(currentUser, {
              fromLogin: false,
              silent: true
            });
          }
          return;
        }

        // Server mengonfirmasi sesi sudah tidak aktif (expired / password baru diubah dari perangkat lain)
        handleExpiredOptimisticSession('Sesi login berakhir. Silakan masuk kembali.');
      } catch (error) {
        // Offline / jaringan putus -> tetap biarkan user memakai aplikasi local-first
        if (window.PiraStorage && window.PiraStorage.sync && typeof window.PiraStorage.sync.markOffline === 'function') {
          window.PiraStorage.sync.markOffline('Sedang offline. Progres aman di lokal & akan sinkron otomatis saat online.');
        }
        renderHeaderAccount();
        renderCloudSyncCard();
      }
      return;
    }

    // KONDISI 2: BELUM ADA AUTH-HINT (Pengunjung baru / sudah logout)
    // Background #d9cbe1 dijaga bersih oleh pira-auth-checking tanpa memperlihatkan dashboard
    try {
      const response = await fetch(AUTH_ENDPOINT, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store'
      });

      if (response.status === 404) {
        openGate({
          checking: false,
          mode: 'login',
          reason: 'Server login (/api/auth) hanya aktif di Vercel atau vercel dev. Di server lokal ini kamu bisa pilih "Lanjut tanpa akun".',
          tone: 'info'
        });
        renderHeaderAccount();
        renderCloudSyncCard();
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        openGate({
          checking: false,
          mode: 'login',
          reason: (data && data.error) || 'Layanan login belum siap. Periksa Environment Variables di Vercel.'
        });
        renderHeaderAccount();
        renderCloudSyncCard();
        return;
      }

      if (data && data.authenticated && data.user) {
        currentUser = data.user;
        isGuestMode = false;
        writeGuestFlag(false);
        saveAuthHint(currentUser);
        revealDashboardWithoutGate();
        renderHeaderAccount();
        renderCloudSyncCard();

        if (window.PiraStorage && window.PiraStorage.sync) {
          await window.PiraStorage.sync.setAuthenticatedUser(currentUser, {
            fromLogin: false,
            silent: true
          });
        }
        return;
      }

      // Belum login -> langsung tampilkan form Masuk tanpa spinner
      openGate({ checking: false, mode: 'login' });
      renderHeaderAccount();
      renderCloudSyncCard();
    } catch (error) {
      openGate({
        checking: false,
        mode: 'login',
        reason: 'Tidak dapat menghubungi server login. Kamu bisa coba lagi atau lanjut sementara tanpa akun.',
        tone: 'info'
      });
      renderHeaderAccount();
      renderCloudSyncCard();
    }
  }

  window.PiraAuth = {
    openGate,
    closeGate,
    logout,
    setMode: setAuthMode,
    toggleDrawer,
    getUser: () => (currentUser ? Object.assign({}, currentUser) : null),
    isGuest: () => isGuestMode
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkSessionOnBoot);
  } else {
    checkSessionOnBoot();
  }
})();
