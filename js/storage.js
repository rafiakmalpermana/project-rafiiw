(function () {
  'use strict';

  const STORAGE_KEY = 'pira-otw-itebeh:v2';
  const LEGACY_KEY = 'utbk2027-runbook-v1';
  const SYNC_PIN_KEY = 'pira-otw-itebeh:sync-pin';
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

  function load() {
    const raw = readStoredValue(STORAGE_KEY);
    if (!raw) return normalizeState(migrateLegacy());
    const parsed = safeJson(raw, null);
    if (!parsed || parsed.version !== 2) return createDefaultState();
    return normalizeState(parsed);
  }

  let state = load();
  let lastSavedSnapshot = snapshotWithoutTimestamp(state);

  // =========================================================================
  // CLOUD SYNC ENGINE (Vercel /api/sync + Upstash Redis)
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

  function canUseNetworkSync() {
    if (typeof fetch !== 'function' || typeof window === 'undefined' || !window.location) return false;
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  }

  function getSavedPin() {
    return (readStoredValue(SYNC_PIN_KEY) || '').trim();
  }

  function isSyncEnabled() {
    return Boolean(getSavedPin() && canUseNetworkSync());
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
    updateSyncUI();
  }

  function persistLocalOnly(bumpTimestamp) {
    if (bumpTimestamp) {
      state.lastUpdated = new Date().toISOString();
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
    const hasExistingRaw = Boolean(readStoredValue(STORAGE_KEY));

    // Jangan ubah lastUpdated saat init() memanggil save() tanpa ada perubahan data,
    // agar perangkat baru tidak menimpa progres yang lebih baru di cloud.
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

  function applyCloudState(cloudState, updatedAt, options) {
    const opts = options || {};
    const prevState = state;
    const nextState = normalizeState(cloudState);
    if (updatedAt) nextState.lastUpdated = updatedAt;
    const changed = snapshotWithoutTimestamp(prevState) !== snapshotWithoutTimestamp(nextState);

    state = nextState;
    persistLocalOnly(false);
    setSyncState('synced', `Tersinkron (${formatSyncClock(state.lastUpdated || new Date().toISOString())})`, state.lastUpdated || new Date().toISOString());

    if (!changed) return false;

    const requireReload = needsFullReloadForDiff(prevState, nextState);
    if (requireReload) {
      if (isPracticeSessionActive()) {
        notifyUser('Progres terbaru dari cloud sudah diterima. Muat ulang halaman setelah sesi latihan selesai.', 'info');
        return true;
      }
      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(SYNC_FLASH_KEY, opts.flashMessage || 'Progres terbaru disinkronkan dari cloud.');
        }
      } catch (error) {
        // ignore
      }
      if (window.location && typeof window.location.reload === 'function') {
        window.location.reload();
        return true;
      }
    }

    // Pembaruan ringan (checklist, tanggal ujian/belajar, history) cukup re-render langsung tanpa reload
    if (window.PiraPlanner && typeof window.PiraPlanner.render === 'function') {
      window.PiraPlanner.render();
    }
    if (window.PiraApp && typeof window.PiraApp.refreshDashboard === 'function') {
      window.PiraApp.refreshDashboard();
    }
    if (!opts.silent) {
      notifyUser(opts.flashMessage || 'Progres terbaru disinkronkan dari cloud.', 'success');
    }
    return true;
  }

  async function requestSyncApi(method, pin, bodyPayload) {
    const headers = { 'x-sync-pin': pin };
    const fetchOpts = { method, headers, cache: 'no-store' };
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
    const pin = opts.pin || getSavedPin();
    if (!pin || !canUseNetworkSync()) return { ok: false, skipped: true };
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
      const res = await requestSyncApi('POST', pin, {
        state,
        force: Boolean(opts.force)
      });

      if (res.status === 401) {
        removeStoredValue(SYNC_PIN_KEY);
    removeStoredValue(SYNC_FORCE_PUSH_KEY);
        setSyncState('error', 'PIN Sync tidak cocok. Sambungkan ulang dengan PIN yang benar.');
        notifyUser('PIN Sync salah atau telah diubah di server.', 'error');
        return { ok: false, unauthorized: true };
      }

      if (res.status === 409 && res.data && res.data.state) {
        // Cloud ternyata punya data lebih baru dari perangkat lain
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
    const pin = opts.pin || getSavedPin();
    if (!pin || !canUseNetworkSync()) return { ok: false, skipped: true };
    if (syncInFlight) return { ok: false, busy: true };

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSyncState('offline', 'Sedang offline. Menggunakan data lokal.');
      return { ok: false, offline: true };
    }

    lastPullAttemptAt = Date.now();
    syncInFlight = true;
    setSyncState('syncing', 'Memeriksa data terbaru di cloud...');

    try {
      const res = await requestSyncApi('GET', pin);

      if (res.status === 401) {
        if (!opts.fromConnect) removeStoredValue(SYNC_PIN_KEY);
        const msg = (res.data && res.data.error) || 'PIN Sync salah.';
        setSyncState('error', msg);
        if (!opts.silent) notifyUser(msg, 'error');
        return { ok: false, unauthorized: true, error: msg };
      }

      if (!res.ok) {
        const msg = (res.data && res.data.error) || 'Gagal membaca data dari cloud.';
        setSyncState('error', msg);
        if (!opts.silent) notifyUser(msg, 'error');
        return { ok: false, error: msg };
      }

      if (opts.fromConnect) {
        writeStoredValue(SYNC_PIN_KEY, pin);
      }

      const cloudState = res.data && res.data.state;
      const cloudUpdatedAt = res.data && res.data.updatedAt;

      if (!cloudState) {
        // Cloud masih kosong -> otomatis unggah data lokal pertama kali
        syncInFlight = false;
        return await pushToCloud({ pin, force: true, silent: opts.silent });
      }

      const cloudTs = toTimestamp(cloudUpdatedAt || cloudState.lastUpdated);
      const localTs = toTimestamp(state.lastUpdated);
      const localHasData = hasMeaningfulData(state);
      const cloudDiffers = snapshotWithoutTimestamp(normalizeState(cloudState)) !== snapshotWithoutTimestamp(state);

      if (opts.forcePull || !localHasData || cloudTs > localTs) {
        if (cloudDiffers) {
          applyCloudState(cloudState, cloudUpdatedAt, {
            silent: opts.silent,
            flashMessage: opts.fromConnect
              ? 'Cloud Sync aktif! Progres dari perangkat lain berhasil dimuat.'
              : 'Progres terbaru disinkronkan dari cloud.'
          });
        } else {
          setSyncState('synced', `Tersinkron (${formatSyncClock(cloudUpdatedAt || new Date().toISOString())})`, cloudUpdatedAt || new Date().toISOString());
          if (!opts.silent) notifyUser('Progres sudah paling terbaru.', 'success');
        }
        return { ok: true, pulled: cloudDiffers };
      }

      if (localTs > cloudTs && cloudDiffers) {
        syncInFlight = false;
        return await pushToCloud({ pin, force: false, silent: opts.silent });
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

  async function connectSync(pinInput) {
    const cleanPin = String(pinInput || '').trim();
    if (!cleanPin) {
      notifyUser('Masukkan PIN Sync terlebih dahulu.', 'warning');
      return { ok: false };
    }
    if (!canUseNetworkSync()) {
      notifyUser('Cloud Sync hanya berjalan saat dibuka melalui web (Vercel/localhost).', 'warning');
      return { ok: false };
    }

    const result = await pullFromCloud({ pin: cleanPin, fromConnect: true, silent: false });
    if (result && result.ok) {
      writeStoredValue(SYNC_PIN_KEY, cleanPin);
      updateSyncUI();
    }
    return result;
  }

  function disconnectSync() {
    if (pushTimer) {
      window.clearTimeout(pushTimer);
      pushTimer = null;
    }
    syncMeta.pendingPush = false;
    removeStoredValue(SYNC_PIN_KEY);
    setSyncState('idle', 'Cloud Sync nonaktif. Progres hanya tersimpan di browser ini.');
    notifyUser('Cloud Sync diputuskan dari perangkat ini. Data lokal tetap aman.', 'info');
  }

  // =========================================================================
  // AUTO-MOUNTED CLOUD SYNC CARD INSIDE #settings (Lavender Garden Theme)
  // =========================================================================
  function ensureSyncStyles() {
    if (typeof document === 'undefined' || document.getElementById('piraCloudSyncStyles')) return;
    const style = document.createElement('style');
    style.id = 'piraCloudSyncStyles';
    style.textContent = [
      '.cloud-sync-card { margin-bottom: 12px; background: linear-gradient(135deg, rgba(246, 241, 250, 0.96), rgba(235, 227, 244, 0.92)); border: 1px solid rgba(114, 86, 145, 0.22); }',
      '.cloud-sync-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }',
      '.cloud-sync-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.01em; background: rgba(114, 86, 145, 0.12); color: var(--purple-dark, #4b3662); }',
      '.cloud-sync-badge[data-state="synced"] { background: rgba(58, 134, 96, 0.15); color: #225c3f; }',
      '.cloud-sync-badge[data-state="syncing"] { background: rgba(155, 127, 224, 0.2); color: #4b3662; }',
      '.cloud-sync-badge[data-state="error"], .cloud-sync-badge[data-state="offline"] { background: rgba(196, 84, 102, 0.15); color: #8c2d3f; }',
      '.cloud-sync-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; flex: 0 0 auto; }',
      '.cloud-sync-form { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 4px; }',
      '.cloud-sync-input { flex: 1 1 190px; min-width: 160px; max-width: 280px; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--line, rgba(101, 75, 130, 0.24)); background: rgba(255, 255, 255, 0.85); color: var(--ink, #2f233a); font: 500 13px var(--font-body, Inter, sans-serif); }',
      '.cloud-sync-input:focus { outline: 2px solid var(--purple, #7f62b5); outline-offset: 1px; }',
      '.cloud-sync-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 4px; }',
      '.cloud-sync-status { margin: 0; font-size: 11.5px; color: var(--muted, #625372); }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function mountSyncCard() {
    if (typeof document === 'undefined') return;
    const settingsSection = document.getElementById('settings');
    const settingsGrid = settingsSection && settingsSection.querySelector('.settings-grid');
    if (!settingsSection || !settingsGrid || document.getElementById('cloudSyncCard')) return;

    ensureSyncStyles();

    const card = document.createElement('div');
    card.className = 'panel settings-card cloud-sync-card';
    card.id = 'cloudSyncCard';
    card.innerHTML = `
      <div class="cloud-sync-top">
        <div class="settings-card-head">
          <span class="panel-icon icon-tint-purple" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>
          </span>
          <h3>Cloud Sync (HP ↔ Laptop)</h3>
        </div>
        <span class="cloud-sync-badge" id="cloudSyncBadge" data-state="idle">
          <span class="cloud-sync-dot" aria-hidden="true"></span>
          <span id="cloudSyncBadgeText">Belum aktif</span>
        </span>
      </div>
      <p>Masukkan 1 kode PIN rahasia di HP dan laptop supaya checklist, riwayat latihan, soal custom, dan jadwal tryout otomatis sinkron.</p>
      <form class="cloud-sync-form" id="cloudSyncConnectForm">
        <input class="cloud-sync-input" id="cloudSyncPinInput" type="password" autocomplete="off" placeholder="Masukkan PIN Sync..." aria-label="PIN Cloud Sync">
        <button class="button button-primary button-small" id="cloudSyncConnectBtn" type="submit">Sambungkan Cloud Sync</button>
      </form>
      <div class="cloud-sync-actions" id="cloudSyncConnectedActions" hidden>
        <button class="button button-primary button-small" id="cloudSyncNowBtn" type="button">Sinkronkan Sekarang</button>
        <button class="button button-secondary button-small" id="cloudSyncForcePushBtn" type="button">Unggah Data Perangkat Ini</button>
        <button class="button button-ghost button-small" id="cloudSyncDisconnectBtn" type="button">Putuskan</button>
      </div>
      <p class="cloud-sync-status" id="cloudSyncStatusText">Belum tersambung. Progres saat ini hanya tersimpan di browser ini.</p>
    `;

    settingsSection.insertBefore(card, settingsGrid);

    const form = document.getElementById('cloudSyncConnectForm');
    const pinInput = document.getElementById('cloudSyncPinInput');
    const syncNowBtn = document.getElementById('cloudSyncNowBtn');
    const forcePushBtn = document.getElementById('cloudSyncForcePushBtn');
    const disconnectBtn = document.getElementById('cloudSyncDisconnectBtn');

    if (form && pinInput) {
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const pin = pinInput.value.trim();
        const btn = document.getElementById('cloudSyncConnectBtn');
        if (btn) btn.disabled = true;
        const result = await connectSync(pin);
        if (btn) btn.disabled = false;
        if (result && result.ok) {
          pinInput.value = '';
        }
      });
    }

    if (syncNowBtn) {
      syncNowBtn.addEventListener('click', () => {
        pullFromCloud({ silent: false });
      });
    }

    if (forcePushBtn) {
      forcePushBtn.addEventListener('click', () => {
        if (typeof window.confirm === 'function' && !window.confirm('Ganti data di cloud dengan progres yang ada di perangkat ini?')) {
          return;
        }
        persistLocalOnly(true);
        pushToCloud({ force: true, silent: false });
      });
    }

    if (disconnectBtn) {
      disconnectBtn.addEventListener('click', () => {
        disconnectSync();
      });
    }

    updateSyncUI();
  }

  function updateSyncUI() {
    if (typeof document === 'undefined') return;
    const enabled = isSyncEnabled();
    const badge = document.getElementById('cloudSyncBadge');
    const badgeText = document.getElementById('cloudSyncBadgeText');
    const form = document.getElementById('cloudSyncConnectForm');
    const actions = document.getElementById('cloudSyncConnectedActions');
    const statusText = document.getElementById('cloudSyncStatusText');
    const storageNote = document.getElementById('storageNote');

    if (form) form.hidden = enabled;
    if (actions) actions.hidden = !enabled;

    if (badge && badgeText) {
      const visualState = enabled ? syncMeta.status : 'idle';
      badge.dataset.state = visualState;
      const labels = {
        idle: 'Belum aktif',
        syncing: 'Menyinkronkan...',
        synced: 'Tersinkron',
        error: 'Perlu cek',
        offline: 'Offline'
      };
      badgeText.textContent = labels[visualState] || 'Belum aktif';
    }

    if (statusText) {
      if (!enabled) {
        statusText.textContent = syncMeta.message || 'Belum tersambung. Progres saat ini hanya tersimpan di browser ini.';
      } else {
        statusText.textContent = syncMeta.message || 'Cloud Sync aktif. Perubahan otomatis dikirim ke cloud.';
      }
    }

    if (storageNote && enabled && syncMeta.status === 'synced') {
      storageNote.textContent = 'Tersimpan otomatis di browser ini & tersinkron ke Cloud Sync.';
    }
  }

  function bootCloudSync() {
    mountSyncCard();

    // Tampilkan notifikasi jika halaman baru saja di-reload karena tarik data cloud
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

    if (isSyncEnabled()) {
      if (readStoredValue(SYNC_FORCE_PUSH_KEY) === '1') {
        removeStoredValue(SYNC_FORCE_PUSH_KEY);
        pushToCloud({ force: true, silent: false });
      } else {
        // Tarik data terbaru dari cloud saat halaman dibuka
        pullFromCloud({ silent: true });
      }
    }

    // Otomatis cek cloud saat kembali membuka tab (misal habis centang di HP lalu buka laptop)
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

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('DOMContentLoaded', bootCloudSync);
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
    storageKey: STORAGE_KEY,
    sync: {
      isEnabled: isSyncEnabled,
      getStatus: () => Object.assign({}, syncMeta),
      connect: connectSync,
      disconnect: disconnectSync,
      pull: pullFromCloud,
      push: pushToCloud
    }
  };
})();
