(function () {
  'use strict';

  const BASE_STORAGE_KEY = 'pira-otw-itebeh:v2';
  const LEGACY_KEY = 'utbk2027-runbook-v1';
  const LAST_USER_KEY = 'pira-otw-itebeh:last-user';
  const AUTH_HINT_KEY = 'pira-otw-itebeh:auth-hint';
  const GUEST_MODE_KEY = 'pira-otw-itebeh:guest-mode';
  const SYNC_FLASH_KEY = 'pira-otw-itebeh:sync-flash';
  const SYNC_FORCE_PUSH_KEY = 'pira-otw-itebeh:sync-force-push';
  const SYNC_ENDPOINT = '/api/sync';
  const PUSH_DEBOUNCE_MS = 1200;
  const VISIBILITY_PULL_COOLDOWN_MS = 8000;

  function createDefaultState() {
    return {
      version: 2,
      examDate: window.PiraData.defaultExamDate,
      selectedDate: window.PiraData.startDate,
      tasks: {},
      questionPacks: {},
      simulationPack: null,
      history: [],
      reviewQueue: {},
      seen: {},
      milestones: {},
      joinedTryouts: {},
      customTryouts: [],
      hiddenTryouts: [],
      tryoutOverrides: {},
      customQuestions: [],
      customLibrary: [],
      hiddenLibrary: [],
      radioFavorites: [],
      customRadio: [],
      hiddenRadio: [],
      lastUpdated: null
    };
  }

  function safeJson(value, fallback) {
    try { return JSON.parse(value); } catch (error) { return fallback; }
  }

  function isValidISODate(value) {
    if (!/^20\d\d-\d\d-\d\d$/.test(value || '')) return false;
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }

  function addDaysISO(value, amount) {
    const date = new Date(`${value}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + amount);
    return date.toISOString().slice(0, 10);
  }

  function readStoredValue(key) {
    try { return localStorage.getItem(key); } catch (error) { return null; }
  }

  function writeStoredValue(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  function removeStoredValue(key) {
    try {
      if (typeof localStorage.removeItem === 'function') localStorage.removeItem(key);
    } catch (error) {
      // ignore
    }
  }

  function sanitizeUsername(username) {
    return String(username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  }

  function getUserStorageKey(username) {
    const clean = sanitizeUsername(username);
    return clean ? `${BASE_STORAGE_KEY}:${clean}` : `${BASE_STORAGE_KEY}:guest`;
  }

  function readAuthHint() {
    const raw = readStoredValue(AUTH_HINT_KEY);
    if (raw) {
      const parsed = safeJson(raw, null);
      const clean = sanitizeUsername(parsed && parsed.username);
      if (clean) {
        const displayName =
          typeof parsed.displayName === 'string' && parsed.displayName.trim()
            ? parsed.displayName.trim()
            : clean.charAt(0).toUpperCase() + clean.slice(1);
        return { username: clean, displayName };
      }
    }
    const fallbackUser = sanitizeUsername(readStoredValue(LAST_USER_KEY));
    if (fallbackUser) {
      return {
        username: fallbackUser,
        displayName: fallbackUser.charAt(0).toUpperCase() + fallbackUser.slice(1)
      };
    }
    return null;
  }

  function writeAuthHint(user) {
    const clean = sanitizeUsername(user && user.username);
    if (!clean) return false;
    const displayName =
      typeof user.displayName === 'string' && user.displayName.trim()
        ? user.displayName.trim()
        : clean.charAt(0).toUpperCase() + clean.slice(1);
    writeStoredValue(LAST_USER_KEY, clean);
    return writeStoredValue(AUTH_HINT_KEY, JSON.stringify({ username: clean, displayName }));
  }

  function clearAuthHint() {
    removeStoredValue(AUTH_HINT_KEY);
    removeStoredValue(LAST_USER_KEY);
  }

  function migrateLegacy() {
    const oldState = safeJson(readStoredValue(LEGACY_KEY), null);
    const next = createDefaultState();
    if (!oldState || typeof oldState !== 'object') return next;

    if (typeof oldState.examDate === 'string') next.examDate = oldState.examDate;
    if (oldState.done && typeof oldState.done === 'object') {
      Object.entries(oldState.done).forEach(([key, value]) => {
        if (value) next.tasks[key] = true;
      });
    }
    if (oldState.milestones && typeof oldState.milestones === 'object') {
      next.milestones = oldState.milestones;
    }
    const oldHistory = oldState.quiz && Array.isArray(oldState.quiz.history)
      ? oldState.quiz.history : [];
    next.history = oldHistory.map((entry, index) => ({
      id: `legacy-${index + 1}`,
      date: typeof entry.dateISO === 'string' ? entry.dateISO : new Date().toISOString().slice(0, 10),
      subject: entry.sub === 'Campuran' ? 'Campuran' : (entry.sub || 'Campuran'),
      subjectResults: ['PU', 'PPU', 'PBM', 'PK', 'LIP', 'LBE', 'PM'].includes(entry.sub)
        ? { [entry.sub]: { correct: Number(entry.correct) || 0, total: Number(entry.total) || 0, seconds: Number(entry.seconds) || 0 } } : {},
      correct: Number(entry.correct) || 0,
      total: Number(entry.total) || 0,
      seconds: Number(entry.seconds) || 0,
      source: 'Latihan versi sebelumnya'
    }));
    return next;
  }

  function normalizeState(source) {
    const normalized = Object.assign(createDefaultState(), source || {});
    if (!Array.isArray(normalized.history)) normalized.history = [];
    if (!normalized.tasks || typeof normalized.tasks !== 'object' || Array.isArray(normalized.tasks)) normalized.tasks = {};
    if (!normalized.questionPacks || typeof normalized.questionPacks !== 'object' || Array.isArray(normalized.questionPacks)) normalized.questionPacks = {};
    if (!normalized.reviewQueue || typeof normalized.reviewQueue !== 'object' || Array.isArray(normalized.reviewQueue)) normalized.reviewQueue = {};
    if (!normalized.seen || typeof normalized.seen !== 'object' || Array.isArray(normalized.seen)) normalized.seen = {};
    if (!normalized.milestones || typeof normalized.milestones !== 'object' || Array.isArray(normalized.milestones)) normalized.milestones = {};
    if (!normalized.joinedTryouts || typeof normalized.joinedTryouts !== 'object' || Array.isArray(normalized.joinedTryouts)) normalized.joinedTryouts = {};
    if (!Array.isArray(normalized.radioFavorites)) normalized.radioFavorites = [];
    if (!Array.isArray(normalized.customRadio)) normalized.customRadio = [];
    normalized.customRadio = normalized.customRadio.filter((item) => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.url === 'string' && /^https:\/\//.test(item.url));
    if (!Array.isArray(normalized.hiddenRadio)) normalized.hiddenRadio = [];
    normalized.hiddenRadio = normalized.hiddenRadio.filter((id) => typeof id === 'string');

    if (!Array.isArray(normalized.customTryouts)) normalized.customTryouts = [];
    normalized.customTryouts = normalized.customTryouts.filter((item) =>
      item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.provider === 'string' &&
      isValidISODate(item.start) && isValidISODate(item.end) &&
      (!item.url || /^https:\/\//.test(item.url))
    );
    if (!Array.isArray(normalized.hiddenTryouts)) normalized.hiddenTryouts = [];
    normalized.hiddenTryouts = normalized.hiddenTryouts.filter((id) => typeof id === 'string');

    if (!normalized.tryoutOverrides || typeof normalized.tryoutOverrides !== 'object' || Array.isArray(normalized.tryoutOverrides)) {
      normalized.tryoutOverrides = {};
    } else {
      const cleanOverrides = {};
      Object.entries(normalized.tryoutOverrides).forEach(([id, item]) => {
        if (
          typeof id === 'string' && item && typeof item === 'object' &&
          typeof item.title === 'string' && item.title.trim() &&
          typeof item.provider === 'string' && item.provider.trim() &&
          isValidISODate(item.start) && isValidISODate(item.end) && item.end >= item.start &&
          (!item.url || /^https:\/\//.test(item.url))
        ) {
          cleanOverrides[id] = {
            id,
            provider: item.provider.trim(),
            title: item.title.trim(),
            start: item.start,
            end: item.end,
            status: typeof item.status === 'string' ? item.status : 'scheduled',
            url: item.url || '',
            detail: typeof item.detail === 'string' ? item.detail : ''
          };
        }
      });
      normalized.tryoutOverrides = cleanOverrides;
    }

    const validSubjects = new Set(window.PiraData.subjects.map((s) => s.id));
    if (!Array.isArray(normalized.customQuestions)) normalized.customQuestions = [];
    normalized.customQuestions = normalized.customQuestions.filter((q) =>
      q && typeof q.id === 'string' && validSubjects.has(q.subject) &&
      typeof q.prompt === 'string' && q.prompt.trim() &&
      Array.isArray(q.options) && q.options.length === 4 &&
      Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4 &&
      typeof q.explanation === 'string'
    );

    if (!Array.isArray(normalized.customLibrary)) normalized.customLibrary = [];
    normalized.customLibrary = normalized.customLibrary.filter((item) =>
      item && typeof item.id === 'string' && validSubjects.has(item.subject) &&
      typeof item.title === 'string' && typeof item.url === 'string' && /^https:\/\//.test(item.url)
    );
    if (!Array.isArray(normalized.hiddenLibrary)) normalized.hiddenLibrary = [];
    normalized.hiddenLibrary = normalized.hiddenLibrary.filter((key) => typeof key === 'string');

    const examDateValid = isValidISODate(normalized.examDate) &&
      normalized.examDate >= window.PiraData.examWindow.start && normalized.examDate <= window.PiraData.examWindow.end;
    if (!examDateValid) normalized.examDate = window.PiraData.defaultExamDate;
    const selectedDateValid = isValidISODate(normalized.selectedDate);
    if (!selectedDateValid) normalized.selectedDate = window.PiraData.startDate;
    const lastStudyDate = addDaysISO(normalized.examDate, -1);
    Object.entries(normalized.questionPacks).forEach(([date, pack]) => {
      const inStudyWindow = isValidISODate(date) && date >= window.PiraData.startDate &&
        date <= lastStudyDate && date === (pack && pack.date);
      if (!inStudyWindow || !Array.isArray(pack.questions) || pack.questions.length !== 70) {
        delete normalized.questionPacks[date];
      }
    });
    if (!normalized.simulationPack || !Array.isArray(normalized.simulationPack.questions)) normalized.simulationPack = null;
    return normalized;
  }

  function snapshotWithoutTimestamp(target) {
    const copy = Object.assign({}, target, { lastUpdated: null });
    return JSON.stringify(copy);
  }

  function hasMeaningfulData(target) {
    if (!target) return false;
    return (
      Object.values(target.tasks || {}).some(Boolean) ||
      (target.history && target.history.length > 0) ||
      Object.keys(target.questionPacks || {}).length > 0 ||
      Boolean(target.simulationPack) ||
      Object.keys(target.reviewQueue || {}).length > 0 ||
      Object.values(target.milestones || {}).some(Boolean) ||
      Object.values(target.joinedTryouts || {}).some(Boolean) ||
      (target.customTryouts && target.customTryouts.length > 0) ||
      (target.hiddenTryouts && target.hiddenTryouts.length > 0) ||
      Object.keys(target.tryoutOverrides || {}).length > 0 ||
      (target.customQuestions && target.customQuestions.length > 0) ||
      (target.customLibrary && target.customLibrary.length > 0) ||
      (target.hiddenLibrary && target.hiddenLibrary.length > 0) ||
      (target.radioFavorites && target.radioFavorites.length > 0) ||
      (target.customRadio && target.customRadio.length > 0) ||
      (target.hiddenRadio && target.hiddenRadio.length > 0)
    );
  }

  function toTimestamp(iso) {
    if (typeof iso !== 'string' || !iso) return 0;
    const parsed = Date.parse(iso);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function loadFromKey(storageKey, allowLegacyFallback) {
    const raw = readStoredValue(storageKey);
    if (raw) {
      const parsed = safeJson(raw, null);
      if (parsed && parsed.version === 2) return normalizeState(parsed);
    }
    if (allowLegacyFallback) {
      const baseRaw = readStoredValue(BASE_STORAGE_KEY);
      if (baseRaw) {
        const parsedBase = safeJson(baseRaw, null);
        if (parsedBase && parsedBase.version === 2) return normalizeState(parsedBase);
      }
      return normalizeState(migrateLegacy());
    }
    return createDefaultState();
  }

  // Isolasi localStorage per akun (tetap kompatibel dengan smoke-test.js)
  const initialHint = readAuthHint();
  const initialLastUser = initialHint ? initialHint.username : '';
  let activeUser = null;
  let activeStorageKey = initialLastUser
    ? getUserStorageKey(initialLastUser)
    : (typeof document === 'undefined' ? BASE_STORAGE_KEY : `${BASE_STORAGE_KEY}:guest`);

  let state = loadFromKey(activeStorageKey, true);
  let lastSavedSnapshot = snapshotWithoutTimestamp(state);

  // =========================================================================
  // CLOUD SYNC ENGINE (Session Cookie HttpOnly + /api/sync + Upstash Redis)
  // =========================================================================
  const syncMeta = {
    status: 'idle', // idle | syncing | synced | error | offline
    message: '',
    lastSyncedAt: null,
    pendingPush: false
  };

  let pushTimer = null;
  let syncInFlight = false;
  let lastPullAttemptAt = 0;
  const syncListeners = new Set();

  function canUseNetworkSync() {
    if (typeof fetch !== 'function' || typeof window === 'undefined' || !window.location) return false;
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  }

  function isSyncEnabled() {
    return Boolean(activeUser && activeUser.username && canUseNetworkSync());
  }

  function emitSyncChange() {
    const snapshot = Object.assign({}, syncMeta, {
      enabled: isSyncEnabled(),
      user: activeUser ? Object.assign({}, activeUser) : null
    });
    syncListeners.forEach((listener) => {
      try { listener(snapshot); } catch (error) { /* ignore */ }
    });
    if (typeof document !== 'undefined') {
      const storageNote = document.getElementById('storageNote');
      if (storageNote && snapshot.enabled && snapshot.status === 'synced') {
        storageNote.textContent = `Tersimpan otomatis di browser ini & tersinkron ke akun ${activeUser.displayName}.`;
      }
    }
  }

  function formatSyncClock(iso) {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(iso));
    } catch (error) {
      return iso.slice(0, 16).replace('T', ' ');
    }
  }

  function notifyUser(message, tone) {
    if (window.PiraApp && typeof window.PiraApp.notify === 'function') {
      window.PiraApp.notify(message, tone || 'info');
    }
  }

  function isPracticeSessionActive() {
    if (typeof document === 'undefined') return false;
    const ws = document.getElementById('practiceWorkspace');
    const qws = document.getElementById('questionWorkspace');
    return Boolean(ws && !ws.hidden && qws && !qws.hidden);
  }

  function setSyncState(status, message, syncedIso) {
    syncMeta.status = status;
    if (typeof message === 'string') syncMeta.message = message;
    if (syncedIso) syncMeta.lastSyncedAt = syncedIso;
    emitSyncChange();
  }

  function persistLocalOnly(bumpTimestamp) {
    if (bumpTimestamp) {
      state.lastUpdated = new Date().toISOString();
    }
    try {
      localStorage.setItem(activeStorageKey, JSON.stringify(state));
      lastSavedSnapshot = snapshotWithoutTimestamp(state);
      return true;
    } catch (error) {
      console.warn('Penyimpanan lokal gagal:', error);
      return false;
    }
  }

  function save(options) {
    const opts = options || {};
    const currentSnapshot = snapshotWithoutTimestamp(state);
    const hasChanged = currentSnapshot !== lastSavedSnapshot;
    const hasExistingRaw = Boolean(readStoredValue(activeStorageKey));

    if (hasChanged || opts.forceTimestamp) {
      state.lastUpdated = new Date().toISOString();
    }

    let ok = true;
    if (hasChanged || !hasExistingRaw || opts.forceWrite) {
      ok = persistLocalOnly(false);
    }

    if (ok && hasChanged && !opts.skipCloud && isSyncEnabled()) {
      scheduleCloudPush();
    }
    return ok;
  }

  function scheduleCloudPush() {
    if (!isSyncEnabled() || typeof window.setTimeout !== 'function') return;
    syncMeta.pendingPush = true;
    if (pushTimer) window.clearTimeout(pushTimer);
    setSyncState('syncing', 'Menyiapkan sinkronisasi ke cloud...');
    pushTimer = window.setTimeout(() => {
      pushTimer = null;
      pushToCloud({ silent: true });
    }, PUSH_DEBOUNCE_MS);
  }

  function needsFullReloadForDiff(prevState, nextState) {
    const keysNeedingReload = [
      'milestones',
      'joinedTryouts',
      'customTryouts',
      'hiddenTryouts',
      'tryoutOverrides',
      'customQuestions',
      'customLibrary',
      'hiddenLibrary',
      'radioFavorites',
      'customRadio',
      'hiddenRadio',
      'questionPacks',
      'simulationPack'
    ];
    return keysNeedingReload.some(
      (key) => JSON.stringify(prevState[key]) !== JSON.stringify(nextState[key])
    );
  }

  function applyStateToUI(prevState, nextState, options) {
    const opts = options || {};
    const changed = snapshotWithoutTimestamp(prevState) !== snapshotWithoutTimestamp(nextState);
    if (!changed) return false;

    const requireReload = needsFullReloadForDiff(prevState, nextState);
    if (requireReload) {
      if (isPracticeSessionActive()) {
        notifyUser('Progres terbaru sudah diterima. Muat ulang halaman setelah sesi latihan selesai.', 'info');
        return true;
      }
      try {
        if (typeof sessionStorage !== 'undefined' && opts.flashMessage) {
          sessionStorage.setItem(SYNC_FLASH_KEY, opts.flashMessage);
        }
      } catch (error) {
        // ignore
      }
      if (window.location && typeof window.location.reload === 'function') {
        window.location.reload();
        return true;
      }
    }

    if (window.PiraPlanner && typeof window.PiraPlanner.render === 'function') {
      window.PiraPlanner.render();
    }
    if (window.PiraApp && typeof window.PiraApp.refreshDashboard === 'function') {
      window.PiraApp.refreshDashboard();
    }
    if (!opts.silent && opts.flashMessage) {
      notifyUser(opts.flashMessage, 'success');
    }
    return true;
  }

  function applyCloudState(cloudState, updatedAt, options) {
    const opts = options || {};
    const prevState = state;
    const nextState = normalizeState(cloudState);
    if (updatedAt) nextState.lastUpdated = updatedAt;

    state = nextState;
    persistLocalOnly(false);
    const stamp = state.lastUpdated || new Date().toISOString();
    setSyncState('synced', `Tersinkron (${formatSyncClock(stamp)})`, stamp);

    return applyStateToUI(prevState, nextState, {
      silent: opts.silent,
      flashMessage: opts.flashMessage || 'Progres terbaru disinkronkan dari cloud.'
    });
  }

  async function requestSyncApi(method, bodyPayload) {
    const headers = {};
    const fetchOpts = {
      method,
      headers,
      cache: 'no-store',
      credentials: 'same-origin'
    };
    if (bodyPayload !== undefined) {
      headers['Content-Type'] = 'application/json';
      fetchOpts.body = JSON.stringify(bodyPayload);
    }
    const response = await fetch(SYNC_ENDPOINT, fetchOpts);
    const data = await response.json().catch(() => ({}));
    return { status: response.status, ok: response.ok, data };
  }

  async function pushToCloud(options) {
    const opts = options || {};
    if (!isSyncEnabled()) return { ok: false, skipped: true };
    if (syncInFlight && !opts.force) {
      syncMeta.pendingPush = true;
      return { ok: false, busy: true };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSyncState('offline', 'Sedang offline. Perubahan aman di lokal & akan dikirim saat online.');
      return { ok: false, offline: true };
    }

    syncInFlight = true;
    syncMeta.pendingPush = false;
    setSyncState('syncing', 'Mengunggah progres ke cloud...');

    try {
      if (!state.lastUpdated) {
        persistLocalOnly(true);
      }
      const res = await requestSyncApi('POST', {
        state,
        force: Boolean(opts.force)
      });

      if (res.status === 401) {
        activeUser = null;
        clearAuthHint();
        setSyncState('error', 'Sesi login berakhir. Silakan masuk kembali untuk melanjutkan sinkronisasi.');
        notifyUser('Sesi login kedaluwarsa. Silakan masuk kembali.', 'warning');
        if (window.PiraAuth && typeof window.PiraAuth.openGate === 'function') {
          window.PiraAuth.openGate({ reason: 'Sesi login berakhir. Silakan masuk kembali.' });
        }
        return { ok: false, unauthorized: true };
      }

      if (res.status === 409 && res.data && res.data.state) {
        applyCloudState(res.data.state, res.data.updatedAt, {
          silent: false,
          flashMessage: 'Data cloud lebih baru dari perangkat lain, tampilan diperbarui otomatis.'
        });
        return { ok: true, resolvedFromCloud: true };
      }

      if (!res.ok) {
        const msg = (res.data && res.data.error) || 'Gagal mengunggah ke cloud.';
        setSyncState('error', msg);
        if (!opts.silent) notifyUser(msg, 'error');
        return { ok: false, error: msg };
      }

      const syncedAt = (res.data && res.data.updatedAt) || new Date().toISOString();
      state.lastUpdated = syncedAt;
      persistLocalOnly(false);
      setSyncState('synced', `Tersinkron (${formatSyncClock(syncedAt)})`, syncedAt);
      if (!opts.silent) notifyUser('Progres berhasil diunggah ke cloud.', 'success');
      return { ok: true, updatedAt: syncedAt };
    } catch (error) {
      setSyncState('error', 'Koneksi cloud bermasalah. Data tetap aman tersimpan di lokal.');
      if (!opts.silent) notifyUser('Gagal menghubungi server Cloud Sync.', 'warning');
      return { ok: false, error: error.message };
    } finally {
      syncInFlight = false;
      if (syncMeta.pendingPush && isSyncEnabled()) {
        scheduleCloudPush();
      }
    }
  }

  async function pullFromCloud(options) {
    const opts = options || {};
    if (!isSyncEnabled()) return { ok: false, skipped: true };
    if (syncInFlight) return { ok: false, busy: true };

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSyncState('offline', 'Sedang offline. Menggunakan data lokal.');
      return { ok: false, offline: true };
    }

    lastPullAttemptAt = Date.now();
    syncInFlight = true;
    setSyncState('syncing', 'Memeriksa data terbaru di cloud...');

    try {
      const res = await requestSyncApi('GET');

      if (res.status === 401) {
        activeUser = null;
        clearAuthHint();
        const msg = (res.data && res.data.error) || 'Sesi login berakhir.';
        setSyncState('error', msg);
        if (!opts.silent) notifyUser(msg, 'warning');
        return { ok: false, unauthorized: true, error: msg };
      }

      if (!res.ok) {
        const msg = (res.data && res.data.error) || 'Gagal membaca data dari cloud.';
        setSyncState('error', msg);
        if (!opts.silent) notifyUser(msg, 'error');
        return { ok: false, error: msg };
      }

      const cloudState = res.data && res.data.state;
      const cloudUpdatedAt = res.data && res.data.updatedAt;

      if (!cloudState) {
        syncInFlight = false;
        return await pushToCloud({ force: true, silent: opts.silent });
      }

      const cloudTs = toTimestamp(cloudUpdatedAt || cloudState.lastUpdated);
      const localTs = toTimestamp(state.lastUpdated);
      const localHasData = hasMeaningfulData(state);
      const cloudDiffers = snapshotWithoutTimestamp(normalizeState(cloudState)) !== snapshotWithoutTimestamp(state);

      if (opts.forcePull || !localHasData || cloudTs > localTs) {
        if (cloudDiffers) {
          applyCloudState(cloudState, cloudUpdatedAt, {
            silent: opts.silent,
            flashMessage: opts.flashMessage || 'Progres terbaru disinkronkan dari cloud.'
          });
        } else {
          const stamp = cloudUpdatedAt || new Date().toISOString();
          setSyncState('synced', `Tersinkron (${formatSyncClock(stamp)})`, stamp);
          if (!opts.silent) notifyUser('Progres sudah paling terbaru.', 'success');
        }
        return { ok: true, pulled: cloudDiffers };
      }

      if (localTs > cloudTs && cloudDiffers) {
        syncInFlight = false;
        return await pushToCloud({ force: false, silent: opts.silent });
      }

      const syncedLabelTime = cloudUpdatedAt || state.lastUpdated || new Date().toISOString();
      setSyncState('synced', `Tersinkron (${formatSyncClock(syncedLabelTime)})`, syncedLabelTime);
      if (!opts.silent) notifyUser('Progres sudah paling terbaru.', 'success');
      return { ok: true, upToDate: true };
    } catch (error) {
      setSyncState('error', 'Tidak bisa menjangkau server Cloud Sync.');
      if (!opts.silent) notifyUser('Gagal memeriksa Cloud Sync.', 'warning');
      return { ok: false, error: error.message };
    } finally {
      syncInFlight = false;
    }
  }

  async function setAuthenticatedUser(user, options) {
    const opts = options || {};
    const cleanUsername = sanitizeUsername(user && user.username);
    if (!cleanUsername) return { ok: false };

    const prevState = state;
    activeUser = {
      username: cleanUsername,
      displayName: (user && user.displayName) || cleanUsername
    };
    writeAuthHint(activeUser);

    const nextKey = getUserStorageKey(cleanUsername);
    if (activeStorageKey !== nextKey) {
      activeStorageKey = nextKey;
      let loaded = loadFromKey(nextKey, false);

      // Migrasi aman data lokal sebelumnya jika akun ini belum punya data lokal
      if (!hasMeaningfulData(loaded)) {
        const legacyBase = loadFromKey(BASE_STORAGE_KEY, false);
        const guestData = loadFromKey(`${BASE_STORAGE_KEY}:guest`, false);
        if (hasMeaningfulData(legacyBase)) {
          loaded = legacyBase;
        } else if (hasMeaningfulData(guestData)) {
          loaded = guestData;
        }
      }

      state = loaded;
      persistLocalOnly(false);
    }

    emitSyncChange();

    // Tampilkan data lokal akun terlebih dahulu sambil menyinkronkan cloud
    applyStateToUI(prevState, state, { silent: true });

    if (readStoredValue(SYNC_FORCE_PUSH_KEY) === '1') {
      removeStoredValue(SYNC_FORCE_PUSH_KEY);
      return await pushToCloud({ force: true, silent: false });
    }

    return await pullFromCloud({
      silent: Boolean(opts.silent),
      flashMessage: opts.fromLogin
        ? `Selamat datang kembali, ${activeUser.displayName}! Progres tersinkron.`
        : 'Progres terbaru disinkronkan dari cloud.'
    });
  }

  function migrateLocalUsername(oldUsername, newUsername, nextDisplayName) {
    const oldClean = sanitizeUsername(oldUsername);
    const newClean = sanitizeUsername(newUsername);
    if (!newClean) return false;

    const oldKey = oldClean ? getUserStorageKey(oldClean) : '';
    const newKey = getUserStorageKey(newClean);

    if (oldKey && oldKey !== newKey) {
      const oldRaw = readStoredValue(oldKey);
      const newRaw = readStoredValue(newKey);
      if (oldRaw && !newRaw) {
        writeStoredValue(newKey, oldRaw);
      }
    }

    const existingHint = readAuthHint();
    if (
      (existingHint && existingHint.username === oldClean) ||
      readStoredValue(LAST_USER_KEY) === oldClean ||
      (activeUser && activeUser.username === oldClean)
    ) {
      writeAuthHint({
        username: newClean,
        displayName:
          nextDisplayName ||
          (activeUser && activeUser.displayName) ||
          (existingHint && existingHint.displayName) ||
          newClean
      });
    }

    if (activeUser && (!oldClean || activeUser.username === oldClean || activeUser.username === newClean)) {
      activeUser = {
        username: newClean,
        displayName: nextDisplayName || activeUser.displayName || newClean
      };
      activeStorageKey = newKey;
      persistLocalOnly(false);
      emitSyncChange();
    } else if (activeStorageKey === oldKey) {
      activeStorageKey = newKey;
    }

    return true;
  }

  function clearAuthenticatedUser(options) {
    const opts = options || {};
    if (pushTimer) {
      window.clearTimeout(pushTimer);
      pushTimer = null;
    }
    syncMeta.pendingPush = false;
    activeUser = null;
    clearAuthHint();
    removeStoredValue(SYNC_FORCE_PUSH_KEY);

    const prevState = state;
    activeStorageKey = `${BASE_STORAGE_KEY}:guest`;
    state = loadFromKey(activeStorageKey, false);
    lastSavedSnapshot = snapshotWithoutTimestamp(state);

    setSyncState('idle', 'Mode tamu aktif. Progres hanya tersimpan di browser ini.');
    if (!opts.skipUiRefresh) {
      applyStateToUI(prevState, state, { silent: true });
    }
  }

  function onSyncChange(listener) {
    if (typeof listener !== 'function') return () => {};
    syncListeners.add(listener);
    return () => syncListeners.delete(listener);
  }

  // =========================================================================
  // AUTO-BOOTSTRAP AUTH ASSETS (Agar tetap berjalan tanpa wajib edit index.html)
  // =========================================================================
  function bootstrapAuthAssets() {
    if (typeof document === 'undefined' || !canUseNetworkSync()) return;

    const isGuestSession = (() => {
      try {
        return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(GUEST_MODE_KEY) === '1';
      } catch (error) {
        return false;
      }
    })();

    const hasAuthHint = Boolean(readAuthHint());

    // Optimistic Session Boot:
    // Jika sudah ada auth-hint (pernah login) atau mode tamu, langsung tampilkan dashboard
    // tanpa kedipan layar masuk. Hanya sembunyikan dashboard jika pengunjung baru / sudah logout.
    if (!isGuestSession && !hasAuthHint && document.documentElement) {
      document.documentElement.classList.add('pira-auth-checking');
      if (!document.getElementById('piraAuthBootGuard')) {
        const bootStyle = document.createElement('style');
        bootStyle.id = 'piraAuthBootGuard';
        bootStyle.textContent = 'html.pira-auth-checking body > *:not(#authGate) { visibility: hidden !important; } html.pira-auth-checking body { background-color: #d9cbe1 !important; }';
        (document.head || document.documentElement).appendChild(bootStyle);
      }
      // Safety fallback agar layar tidak pernah terkunci bila jaringan bermasalah
      if (typeof window.setTimeout === 'function') {
        window.setTimeout(() => {
          if (document.documentElement.classList.contains('pira-auth-checking') && !window.PiraAuth) {
            document.documentElement.classList.remove('pira-auth-checking');
          }
        }, 4500);
      }
    }

    const head = document.head || document.documentElement;
    if (head && !document.querySelector('link[href*="css/auth.css"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'css/auth.css';
      head.appendChild(link);
    }

    if (head && !window.PiraAuth && !document.querySelector('script[src*="js/auth.js"]')) {
      const script = document.createElement('script');
      script.src = 'js/auth.js';
      script.defer = true;
      head.appendChild(script);
    }
  }

  function bootStorageEvents() {
    // Tampilkan notifikasi flash setelah reload dari sinkronisasi cloud
    try {
      if (typeof sessionStorage !== 'undefined') {
        const flash = sessionStorage.getItem(SYNC_FLASH_KEY);
        if (flash) {
          sessionStorage.removeItem(SYNC_FLASH_KEY);
          window.setTimeout(() => notifyUser(flash, 'success'), 350);
        }
      }
    } catch (error) {
      // ignore
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && isSyncEnabled()) {
          if (Date.now() - lastPullAttemptAt >= VISIBILITY_PULL_COOLDOWN_MS) {
            pullFromCloud({ silent: true });
          }
        }
      });
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('online', () => {
        if (!isSyncEnabled()) return;
        if (syncMeta.pendingPush) pushToCloud({ silent: true });
        else pullFromCloud({ silent: true });
      });
    }
  }

  bootstrapAuthAssets();
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('DOMContentLoaded', bootStorageEvents);
  }

  // =========================================================================
  // EXISTING STORAGE EXPORTS (100% Kompatibel dengan seluruh modul & smoke test)
  // =========================================================================
  function exportState() {
    const payload = {
      app: 'Pira OTW Itebeh',
      exportVersion: 1,
      exportedAt: new Date().toISOString(),
      state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `pira-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importBackup(payload) {
    if (!payload || payload.app !== 'Pira OTW Itebeh' || !payload.state || payload.state.version !== 2) {
      throw new Error('File bukan backup Pira yang valid.');
    }
    const imported = payload.state;
    if (!Array.isArray(imported.history) || !imported.tasks || typeof imported.tasks !== 'object' ||
        Array.isArray(imported.tasks) || !imported.questionPacks || typeof imported.questionPacks !== 'object' ||
        Array.isArray(imported.questionPacks) || !isValidISODate(imported.examDate) ||
        imported.examDate < window.PiraData.examWindow.start || imported.examDate > window.PiraData.examWindow.end ||
        !isValidISODate(imported.selectedDate) || imported.selectedDate < window.PiraData.startDate ||
        imported.selectedDate > addDaysISO(imported.examDate, -1)) {
      throw new Error('Struktur backup tidak lengkap atau tanggalnya tidak valid.');
    }
    state = normalizeState(imported);
    const saved = save({ forceTimestamp: true, forceWrite: true, skipCloud: true });
    if (saved && isSyncEnabled()) {
      writeStoredValue(SYNC_FORCE_PUSH_KEY, '1');
    }
    return saved;
  }

  function getState() { return state; }

  function addQuestionPack(pack) {
    state.questionPacks[pack.date] = pack;
    save();
  }

  function setSimulationPack(pack) {
    state.simulationPack = pack;
    Object.keys(state.reviewQueue).forEach((questionId) => {
      if (state.reviewQueue[questionId].packDate === 'simulation') delete state.reviewQueue[questionId];
    });
    save();
  }

  function removeQuestionPack(packDate) {
    if (!state.questionPacks || !state.questionPacks[packDate]) return false;
    delete state.questionPacks[packDate];
    Object.keys(state.reviewQueue).forEach((questionId) => {
      if (state.reviewQueue[questionId].packDate === packDate) delete state.reviewQueue[questionId];
    });
    save();
    return true;
  }

  function clearSimulationPack() {
    if (!state.simulationPack) return false;
    state.simulationPack = null;
    Object.keys(state.reviewQueue).forEach((questionId) => {
      if (state.reviewQueue[questionId].packDate === 'simulation') delete state.reviewQueue[questionId];
    });
    save();
    return true;
  }

  window.PiraStorage = {
    getState,
    save,
    exportState,
    importBackup,
    addQuestionPack,
    removeQuestionPack,
    setSimulationPack,
    clearSimulationPack,
    get storageKey() { return activeStorageKey; },
    sync: {
      isEnabled: isSyncEnabled,
      getUser: () => (activeUser ? Object.assign({}, activeUser) : null),
      getStatus: () => Object.assign({}, syncMeta),
      getAuthHint: readAuthHint,
      setAuthHint: writeAuthHint,
      clearAuthHint,
      markOffline: (message) => {
        setSyncState('offline', message || 'Sedang offline. Menggunakan data lokal di perangkat ini.');
      },
      setAuthenticatedUser,
      migrateLocalUsername,
      clearAuthenticatedUser,
      onChange: onSyncChange,
      pull: pullFromCloud,
      push: pushToCloud,
      forcePushLocal: () => {
        persistLocalOnly(true);
        return pushToCloud({ force: true, silent: false });
      }
    }
  };
})();
