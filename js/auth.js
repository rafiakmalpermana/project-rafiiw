(function () {
  'use strict';

  const AUTH_ENDPOINT = '/api/auth';
  const GUEST_MODE_KEY = 'pira-otw-itebeh:guest-mode';

  const QUOTES = [
    'Konsisten yuk, katanya mau jadi anak Itebeh.',
    'Pelan nggak apa-apa, asal tetap jalan.',
    'Hari ini pahami satu konsep lebih dalam.',
    'Target 800+ dimulai dari satu sesi hari ini.',
    'Progres kecil tetap progres.'
  ];

  let currentUser = null;
  let isGuestMode = false;
  let closeTimer = null;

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

  function notifyUser(message, tone) {
    if (window.PiraApp && typeof window.PiraApp.notify === 'function') {
      window.PiraApp.notify(message, tone || 'info');
    }
  }

  function pickDailyQuote() {
    const idx = new Date().getDate() % QUOTES.length;
    return QUOTES[idx];
  }

  function getMonogramSvg() {
    // Selaras dengan logo monogram SVG Lavender Garden di header/favicon
    return `
      <svg viewBox="0 0 40 40" width="30" height="30" fill="none" aria-hidden="true">
        <path d="M13 30V10.5h8.4c4.3 0 7.1 2.4 7.1 6.2 0 3.9-2.8 6.3-7.1 6.3H17.2V30H13zm4.2-10.5h3.9c2.1 0 3.2-1.1 3.2-2.8 0-1.7-1.1-2.7-3.2-2.7h-3.9v5.5z" fill="currentColor"/>
        <circle cx="28.5" cy="27.5" r="2.6" fill="#f7e8c8"/>
      </svg>
    `;
  }

  function getEyeSvg(visible) {
    if (visible) {
      return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  }

  // =========================================================================
  // 1. MOUNT FULL-SCREEN AUTH GATE (Mode Pribadi — Hanya Form Masuk)
  // =========================================================================
  function mountAuthGate() {
    if (document.getElementById('authGate')) return document.getElementById('authGate');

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
        <div class="auth-brand">
          <div class="auth-monogram">${getMonogramSvg()}</div>
          <span class="auth-kicker">UTBK-SNBT 2027 · AKUN PRIBADI</span>
          <h1 class="auth-title" id="authGateTitle">Pira OTW Itebeh</h1>
          <p class="auth-subtitle">Masuk untuk menyinkronkan progres belajarmu menuju ITB di HP dan laptop.</p>
        </div>

        <div class="auth-checking-box" id="authCheckingBox">
          <span class="auth-spinner" aria-hidden="true"></span>
          <span>Memeriksa sesi login...</span>
        </div>

        <div id="authFormContainer" hidden>
          <div class="auth-alert" id="authErrorBox" role="alert" hidden></div>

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

          <div class="auth-divider"><span>atau</span></div>

          <button class="button button-ghost auth-guest-btn" id="authGuestBtn" type="button">
            Lanjut tanpa akun (simpan lokal saja)
          </button>

          <p class="auth-quote">“${pickDailyQuote()}”</p>
        </div>
      </div>
    `;

    document.body.appendChild(gate);
    bindAuthGateEvents();
    return gate;
  }

  function showAuthAlert(message, tone) {
    const box = document.getElementById('authErrorBox');
    if (!box) return;
    if (!message) {
      box.hidden = true;
      box.textContent = '';
      box.classList.remove('auth-alert--info');
      return;
    }
    box.textContent = message;
    box.classList.toggle('auth-alert--info', tone === 'info');
    box.hidden = false;
  }

  function setCheckingView(checking) {
    const checkBox = document.getElementById('authCheckingBox');
    const formWrap = document.getElementById('authFormContainer');
    if (checkBox) checkBox.hidden = !checking;
    if (formWrap) formWrap.hidden = checking;
  }

  function openGate(options) {
    const opts = options || {};
    const gate = mountAuthGate();
    if (closeTimer) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }

    setCheckingView(Boolean(opts.checking));
    showAuthAlert(opts.reason || '', opts.tone || 'error');

    gate.hidden = false;
    gate.classList.remove('is-leaving');
    document.documentElement.classList.add('pira-auth-locked');
    document.documentElement.classList.remove('pira-auth-checking');

    window.requestAnimationFrame(() => {
      gate.classList.add('is-visible');
      if (!opts.checking) {
        const input = document.getElementById('authUsernameInput');
        if (input) input.focus();
      }
    });
  }

  function closeGate() {
    const gate = document.getElementById('authGate');
    document.documentElement.classList.remove('pira-auth-checking');
    document.documentElement.classList.remove('pira-auth-locked');
    if (!gate || gate.hidden) return;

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
    const form = document.getElementById('authLoginForm');
    const userInput = document.getElementById('authUsernameInput');
    const pwInput = document.getElementById('authPasswordInput');
    const toggleBtn = document.getElementById('authTogglePasswordBtn');
    const guestBtn = document.getElementById('authGuestBtn');

    if (toggleBtn && pwInput) {
      toggleBtn.addEventListener('click', () => {
        const showing = pwInput.type === 'text';
        pwInput.type = showing ? 'password' : 'text';
        toggleBtn.innerHTML = getEyeSvg(!showing);
        toggleBtn.setAttribute('aria-pressed', String(!showing));
        toggleBtn.setAttribute('aria-label', showing ? 'Tampilkan password' : 'Sembunyikan password');
      });
    }

    if (guestBtn) {
      guestBtn.addEventListener('click', () => {
        isGuestMode = true;
        currentUser = null;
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

    if (form && userInput && pwInput) {
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        showAuthAlert('');

        const username = userInput.value.trim();
        const password = pwInput.value;

        if (!username) {
          showAuthAlert('Username wajib diisi.');
          userInput.focus();
          return;
        }
        if (!password) {
          showAuthAlert('Password wajib diisi.');
          pwInput.focus();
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
          pwInput.value = '';
          userInput.value = '';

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
          openGate({ checking: false });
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
        <button class="button button-ghost button-small" id="cloudSyncLogoutBtn" type="button">Keluar</button>
      </div>

      <p class="cloud-sync-status" id="cloudSyncStatusText">Mode tamu aktif. Progres hanya tersimpan di browser ini.</p>
    `;

    settingsSection.insertBefore(card, settingsGrid);

    const openLoginBtn = document.getElementById('cloudSyncOpenLoginBtn');
    const syncNowBtn = document.getElementById('cloudSyncNowBtn');
    const forcePushBtn = document.getElementById('cloudSyncForcePushBtn');
    const logoutBtn = document.getElementById('cloudSyncLogoutBtn');

    if (openLoginBtn) {
      openLoginBtn.addEventListener('click', () => openGate({ checking: false }));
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
  // 4. LOGOUT & INITIAL SESSION CHECK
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
    writeGuestFlag(false);

    if (window.PiraStorage && window.PiraStorage.sync) {
      window.PiraStorage.sync.clearAuthenticatedUser({ skipUiRefresh: false });
    }

    renderHeaderAccount();
    renderCloudSyncCard();
    notifyUser('Kamu telah keluar dari akun.', 'info');
    openGate({ checking: false });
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
      closeGate();
      renderHeaderAccount();
      renderCloudSyncCard();
      return;
    }

    if (readGuestFlag()) {
      isGuestMode = true;
      closeGate();
      renderHeaderAccount();
      renderCloudSyncCard();
      return;
    }

    // Tampilkan overlay pengecekan sesi agar bebas FOUC
    openGate({ checking: true });

    try {
      const response = await fetch(AUTH_ENDPOINT, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store'
      });

      if (response.status === 404) {
        // Server statis lokal (misal python -m http.server / Live Server)
        openGate({
          checking: false,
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
        closeGate();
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

      // Belum login -> tampilkan form Masuk
      openGate({ checking: false });
      renderHeaderAccount();
      renderCloudSyncCard();
    } catch (error) {
      openGate({
        checking: false,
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
    getUser: () => (currentUser ? Object.assign({}, currentUser) : null),
    isGuest: () => isGuestMode
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkSessionOnBoot);
  } else {
    checkSessionOnBoot();
  }
})();
