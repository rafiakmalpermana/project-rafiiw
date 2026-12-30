(function () {
  'use strict';

  const STORAGE_KEY = 'pira-otw-itebeh:v2';
  const LEGACY_KEY = 'utbk2027-runbook-v1';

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

  function load() {
    const raw = readStoredValue(STORAGE_KEY);
    if (!raw) return normalizeState(migrateLegacy());
    const parsed = safeJson(raw, null);
    if (!parsed || parsed.version !== 2) return createDefaultState();
    return normalizeState(parsed);
  }

  let state = load();

  function save() {
    state.lastUpdated = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn('Penyimpanan lokal gagal:', error);
      return false;
    }
  }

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
    return save();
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
    storageKey: STORAGE_KEY
  };
})();
