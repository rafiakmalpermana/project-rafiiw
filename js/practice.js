(function () {
  'use strict';

  const SUBJECT_IDS = window.PiraData.subjects.map((subject) => subject.id);
  const SPACED_INTERVALS = [1, 3, 7, 14];
  let session = null;
  let timerHandle = null;
  let questionStartedAt = 0;
  const ACTIVE_KEY = 'pira-otw-itebeh:active-session';

  function today() {
    return window.PiraPlanner.toISO(new Date());
  }

  // Acak opsi; kunci dan alasan pengecoh ikut pindah.
  function shuffleOptions(question) {
    const order = [0, 1, 2, 3];
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return Object.assign({}, question, {
      options: order.map((i) => question.options[i]),
      whyWrong: order.map((i) => question.whyWrong[i]),
      answer: order.indexOf(question.answer)
    });
  }

  function persistSession() {
    try {
      if (session && !session.finished) localStorage.setItem(ACTIVE_KEY, JSON.stringify(session));
      else localStorage.removeItem(ACTIVE_KEY);
    } catch (error) { console.warn('Sesi aktif tidak tersimpan:', error); }
  }

  function restoreSession() {
    try { session = JSON.parse(localStorage.getItem(ACTIVE_KEY)); } catch (error) { session = null; }
    if (!session || !Array.isArray(session.questions) || !session.questions[session.position]) { session = null; return; }
    showWorkspace();
  }

  function showWorkspace() {
    document.getElementById('practiceWorkspace').hidden = false;
    document.getElementById('practiceIntro').hidden = true;
    questionStartedAt = Date.now();
    renderQuestion();
    timerHandle = window.setInterval(updateTimer, 1000);
  }

  // Catat waktu saat meninggalkan soal (latihan: hanya yang belum dijawab).
  function leaveQuestion() {
    const question = getCurrentQuestion();
    if (session.mode === 'simulation' || session.answers[question.id] === undefined) recordQuestionDuration(question);
    questionStartedAt = Date.now();
  }

  function getPackForDate(date) {
    const state = window.PiraStorage.getState();
    if (date === window.PiraQuestionBank.starterPack.date) return window.PiraQuestionBank.starterPack;
    return state.questionPacks[date] || null;
  }

  function findQuestion(questionId, packDate) {
    const state = window.PiraStorage.getState();
    if (packDate === 'custom') {
      const list = Array.isArray(state.customQuestions) ? state.customQuestions : [];
      return list.find((question) => question.id === questionId) || null;
    }
    const pack = packDate === 'simulation'
      ? state.simulationPack
      : (packDate === window.PiraQuestionBank.starterPack.date
        ? window.PiraQuestionBank.starterPack
        : state.questionPacks[packDate]);
    return pack ? pack.questions.find((question) => question.id === questionId) || null : null;
  }

  function getDueReviews(date) {
    const state = window.PiraStorage.getState();
    return Object.values(state.reviewQueue).filter((review) => review.dueDate <= date)
      .map((review) => ({ review, question: findQuestion(review.questionId, review.packDate) }))
      .filter((entry) => entry.question);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function isValidISODate(value) {
    if (!/^20\d\d-\d\d-\d\d$/.test(value || '')) return false;
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }

  function promptKey(question) {
    return `${question.context || ''} ${question.prompt}`.toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function validateQuestion(question) {
    return question && typeof question.id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{2,79}$/.test(question.id) &&
      SUBJECT_IDS.includes(question.subject) && typeof question.prompt === 'string' &&
      question.prompt.trim() && Array.isArray(question.options) && question.options.length === 4 &&
      question.options.every((option) => typeof option === 'string' && option.trim()) &&
      new Set(question.options.map((option) => option.trim())).size === 4 &&
      Number.isInteger(question.answer) && question.answer >= 0 && question.answer < 4 &&
      typeof question.explanation === 'string' && question.explanation.trim() && Array.isArray(question.whyWrong) &&
      question.whyWrong.length === 4 && question.whyWrong.every((reason) => typeof reason === 'string' && reason.trim()) &&
      typeof question.skill === 'string' && question.skill.trim();
  }

  function validatePack(payload) {
    if (!payload || !Array.isArray(payload.questions)) throw new Error('Paket harus memiliki properti questions berupa array.');
    const ids = new Set();
    const prompts = new Set();
    payload.questions.forEach((question, index) => {
      if (!validateQuestion(question)) throw new Error(`Format soal nomor ${index + 1} belum lengkap atau ID/opsinya tidak valid.`);
      if (ids.has(question.id)) throw new Error(`ID soal duplikat: ${question.id}`);
      ids.add(question.id);
      const key = promptKey(question);
      if (prompts.has(key)) throw new Error(`Soal nomor ${index + 1} mengulang konteks dan pertanyaan dalam paket yang sama.`);
      prompts.add(key);
    });

    if (payload.type === 'simulation') {
      const knownIds = new Set(window.PiraQuestionBank.starterPack.questions.map((question) => question.id));
      const knownPrompts = new Set();
      const addKnownPack = (pack) => pack.questions.forEach((question) => {
        knownIds.add(question.id);
        knownPrompts.add(promptKey(question));
      });
      addKnownPack(window.PiraQuestionBank.starterPack);
      Object.values(window.PiraStorage.getState().questionPacks).forEach(addKnownPack);
      payload.questions.forEach((question) => {
        if (knownIds.has(question.id)) throw new Error(`ID ${question.id} sudah dipakai dalam paket harian.`);
        if (knownPrompts.has(promptKey(question))) throw new Error(`Soal ${question.id} mengulang konteks dan pertanyaan dari paket harian.`);
      });
      const counts = Object.fromEntries(SUBJECT_IDS.map((id) => [id, 0]));
      payload.questions.forEach((question) => { counts[question.subject] += 1; });
      const required = { PU: 30, PPU: 20, PBM: 20, PK: 20, LIP: 30, LBE: 20, PM: 20 };
      const validCounts = SUBJECT_IDS.every((id) => counts[id] === required[id]);
      if (payload.questions.length !== 160 || !validCounts) {
        throw new Error('Simulasi penuh harus berisi 160 soal dengan komposisi resmi: PU 30, PPU 20, PBM 20, PK 20, LIP 30, LBE 20, PM 20.');
      }
      return { type: 'simulation', title: payload.title || 'Simulasi UTBK', questions: payload.questions };
    }

    if (payload.type !== 'daily') throw new Error('Jenis paket harus daily atau simulation.');
    if (!isValidISODate(payload.date)) throw new Error('Paket harian harus memiliki tanggal kalender yang valid dengan format YYYY-MM-DD.');
    const state = window.PiraStorage.getState();
    const lastStudyDate = window.PiraPlanner.addDays(state.examDate, -1);
    if (payload.date < window.PiraData.startDate || payload.date > lastStudyDate) {
      throw new Error(`Tanggal paket harus berada dalam periode ${window.PiraData.startDate} sampai ${lastStudyDate} (H-1).`);
    }
    const counts = Object.fromEntries(SUBJECT_IDS.map((id) => [id, 0]));
    payload.questions.forEach((question) => { counts[question.subject] += 1; });
    if (payload.questions.length !== 70 || !SUBJECT_IDS.every((id) => counts[id] === 10)) {
      throw new Error('Paket harian harus berisi tepat 70 soal: 10 soal untuk masing-masing dari 7 subtes.');
    }
    return {
      id: payload.id || `daily-${payload.date}`,
      date: payload.date,
      title: payload.title || `Paket Harian ${payload.date}`,
      note: payload.note || 'Paket latihan orisinal.',
      questions: payload.questions
    };
  }

  function importPack(payload) {
    const validated = validatePack(payload);
    if (validated.type === 'simulation') {
      window.PiraStorage.setSimulationPack(validated);
      renderBankStatus();
      return 'Paket simulasi 160 soal berhasil dimuat.';
    }
    const state = window.PiraStorage.getState();
    const starterDate = window.PiraQuestionBank.starterPack.date;
    if (validated.date === starterDate) throw new Error('Tanggal awal sudah memakai paket bawaan. Pilih tanggal lain untuk paket baru.');
    const existing = state.questionPacks[validated.date];
    if (existing && !window.confirm(`Paket ${validated.date} sudah ada. Ganti dengan file baru?`)) return 'Impor dibatalkan.';
    const allIds = new Set(window.PiraQuestionBank.starterPack.questions.map((question) => question.id));
    Object.entries(state.questionPacks).forEach(([date, pack]) => {
      if (date !== validated.date) pack.questions.forEach((question) => allIds.add(question.id));
    });
    const existingPrompts = new Set();
    const collectPrompts = (pack) => pack.questions.forEach((question) => {
      existingPrompts.add(promptKey(question));
    });
    collectPrompts(window.PiraQuestionBank.starterPack);
    Object.entries(state.questionPacks).forEach(([date, pack]) => { if (date !== validated.date) collectPrompts(pack); });
    for (const question of validated.questions) {
      if (allIds.has(question.id)) throw new Error(`ID ${question.id} pernah digunakan. Gunakan ID yang benar-benar baru.`);
      const normalized = promptKey(question);
      if (existingPrompts.has(normalized)) throw new Error(`Soal ${question.id} memiliki konteks dan pertanyaan yang sama dengan paket sebelumnya.`);
      existingPrompts.add(normalized);
    }
    const replacementIds = new Set(validated.questions.map((question) => question.id));
    Object.entries(state.reviewQueue).forEach(([questionId, review]) => {
      if (review.packDate === validated.date && !replacementIds.has(questionId)) delete state.reviewQueue[questionId];
    });
    window.PiraStorage.addQuestionPack(validated);
    state.selectedDate = validated.date;
    window.PiraStorage.save();
    window.PiraApp.refreshDashboard();
    window.PiraPlanner.render();
    return `Paket tanggal ${validated.date} berhasil ditambahkan.`;
  }

  function getAllQuestionPacks() {
    const state = window.PiraStorage.getState();
    return [window.PiraQuestionBank.starterPack, ...Object.values(state.questionPacks)];
  }

  function startDailySession(subjectId) {
    const state = window.PiraStorage.getState();
    const chosen = document.getElementById('practicePack').value;
    const pack = getPackForDate(chosen) || getPackForDate(state.selectedDate) || window.PiraQuestionBank.starterPack;
    const questions = subjectId ? pack.questions.filter((question) => question.subject === subjectId) : pack.questions.slice();
    if (questions.length === 0) return;
    beginSession({ mode: 'practice', date: pack.date, packId: pack.id, questions, title: subjectId ? `Latihan ${subjectId}` : 'Latihan 70 Soal Harian' });
  }

  function startDueReview() {
    const date = today();
    const due = getDueReviews(date);
    if (!due.length) {
      window.PiraApp.notify('Belum ada soal ulang yang jatuh tempo.', 'info');
      return;
    }
    beginSession({
      mode: 'review',
      date,
      title: 'Ulangi Kesalahan',
      questions: due.map((entry) => entry.question),
      reviewItems: due.map((entry) => entry.review)
    });
  }

  function startSimulation() {
    const pack = window.PiraStorage.getState().simulationPack;
    if (!pack || pack.questions.length !== 160) {
      window.PiraApp.notify('Simulasi penuh belum tersedia. Impor dulu paket berisi 160 soal dengan komposisi lengkap.', 'warning');
      return;
    }
    beginSession({ mode: 'simulation', date: window.PiraStorage.getState().selectedDate, title: pack.title, questions: SUBJECT_IDS.flatMap((id) => pack.questions.filter((question) => question.subject === id)), remainingSeconds: 195 * 60 });
  }

  function beginSession(config) {
    stopTimer();
    session = Object.assign({ position: 0, answers: {}, flagged: {}, questionSeconds: {}, startedAt: Date.now(), finished: false }, config);
    session.questions = session.questions.map(shuffleOptions);
    document.getElementById('questionWorkspace').hidden = false;
    document.getElementById('sessionResult').hidden = true;
    showWorkspace();
    document.getElementById('practiceWorkspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.PiraMascot) window.PiraMascot.onPracticeStart(config.mode);
  }

  function stopTimer() {
    if (timerHandle) window.clearInterval(timerHandle);
    timerHandle = null;
  }

  function updateTimer() {
    if (!session || session.finished) return;
    const timer = document.getElementById('sessionTimer');
    const elapsed = Math.floor((Date.now() - session.startedAt) / 1000);
    let seconds = session.mode === 'simulation' ? Math.max(0, session.remainingSeconds - elapsed) : elapsed;
    if (session.mode === 'simulation' && seconds === 0) {
      submitSession(true);
      return;
    }
    if (session.mode === 'simulation') {
      const block = currentBlock();
      if (getCurrentQuestion().subject !== block.id) {
        const first = session.questions.findIndex((question) => question.subject === block.id);
        if (first >= 0) {
          recordQuestionDuration(getCurrentQuestion());
          session.position = first;
          renderQuestion();
          return;
        }
      }
      seconds = block.left;
    }
    if (timer) timer.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function recordQuestionDuration(question) {
    const seconds = Math.max(0, Math.round((Date.now() - questionStartedAt) / 1000));
    session.questionSeconds[question.id] = (session.questionSeconds[question.id] || 0) + seconds;
  }

  // Blok waktu per subtes (kerangka UTBK 2026).
  function currentBlock() {
    const elapsed = (Date.now() - session.startedAt) / 1000;
    let end = 0;
    for (const subject of window.PiraData.subjects) {
      end += subject.minutes * 60;
      if (elapsed < end) return { id: subject.id, left: Math.ceil(end - elapsed) };
    }
    return { id: 'PM', left: 0 };
  }

  function canOpen(index) {
    if (session.mode !== 'simulation' || session.questions[index].subject === currentBlock().id) return true;
    window.PiraApp.notify('Di simulasi hanya subtes yang sedang berjalan yang bisa dibuka.', 'info');
    return false;
  }

  function getCurrentQuestion() {
    return session.questions[session.position];
  }

  function renderNavigator() {
    const nav = document.getElementById('questionNavigator');
    if (!nav) return;
    persistSession();
    nav.innerHTML = session.questions.map((question, index) => {
      const answered = Object.prototype.hasOwnProperty.call(session.answers, question.id);
      const flagged = Boolean(session.flagged[question.id]);
      const classes = ['question-number', index === session.position ? 'is-current' : '', answered ? 'is-answered' : '', flagged ? 'is-flagged' : ''].filter(Boolean).join(' ');
      return `<button class="${classes}" data-question-index="${index}" type="button" aria-label="Buka soal ${index + 1}">${index + 1}</button>`;
    }).join('');
    nav.querySelectorAll('[data-question-index]').forEach((button) => {
      button.addEventListener('click', () => moveToQuestion(Number(button.dataset.questionIndex)));
    });
  }

  function renderQuestion() {
    if (!session || session.finished) return;
    const question = getCurrentQuestion();
    const existingAnswer = session.answers[question.id];
    const title = document.getElementById('sessionTitle');
    title.textContent = session.title;
    document.getElementById('sessionProgress').textContent = `Soal ${session.position + 1} dari ${session.questions.length} · ${question.subject} · ${question.level || 'Latihan'}`;
    const progFill = document.getElementById('sessionProgressFill');
    if (progFill && session.questions.length) {
      progFill.style.width = `${Math.round(((session.position + 1) / session.questions.length) * 100)}%`;
    }
    document.getElementById('sessionTimerLabel').textContent = session.mode === 'simulation' ? 'Sisa waktu subtes' : 'Waktu berjalan';
    document.getElementById('questionContext').textContent = question.context || '';
    document.getElementById('questionPrompt').textContent = question.prompt;
    document.getElementById('questionSkill').textContent = question.skill || 'Latihan penalaran';
    document.getElementById('questionOptions').innerHTML = question.options.map((option, index) => `
      <label class="answer-option ${existingAnswer === index ? 'is-chosen' : ''}">
        <input type="radio" name="currentAnswer" value="${index}" ${existingAnswer === index ? 'checked' : ''} ${session.mode !== 'simulation' && existingAnswer !== undefined ? 'disabled' : ''}>
        <span class="option-letter">${String.fromCharCode(65 + index)}</span><span>${escapeHtml(option)}</span>
      </label>`).join('');

    const feedback = document.getElementById('questionFeedback');
    if (session.mode === 'simulation') {
      feedback.hidden = true;
      feedback.innerHTML = '';
    } else if (existingAnswer !== undefined) {
      feedback.hidden = false;
      feedback.innerHTML = buildFeedback(question, existingAnswer);
    } else {
      feedback.hidden = true;
      feedback.innerHTML = '';
    }

    document.getElementById('answerButton').hidden = session.mode === 'simulation' || existingAnswer !== undefined;
    document.getElementById('nextQuestionButton').textContent = session.position === session.questions.length - 1 ? 'Selesaikan sesi' : 'Soal berikutnya';
    document.getElementById('previousQuestionButton').disabled = session.position === 0;
    document.getElementById('flagQuestionButton').textContent = session.flagged[question.id] ? 'Lepas tanda' : 'Tandai untuk kembali';
    document.getElementById('flagQuestionButton').setAttribute('aria-pressed', String(Boolean(session.flagged[question.id])));
    document.getElementById('answerButton').disabled = true;
    document.querySelectorAll('input[name="currentAnswer"]').forEach((input) => {
      input.addEventListener('change', () => {
        document.querySelectorAll('.answer-option').forEach((label) => label.classList.remove('is-chosen'));
        input.closest('.answer-option').classList.add('is-chosen');
        if (session.mode === 'simulation') {
          session.answers[question.id] = Number(input.value);
          renderNavigator();
        } else {
          document.getElementById('answerButton').disabled = false;
        }
      });
    });
    renderNavigator();
    questionStartedAt = Date.now();
    updateTimer();
  }

  function buildFeedback(question, chosen) {
    const correct = chosen === question.answer;
    const distractors = question.options.map((option, index) => ({ option, index }))
      .filter((entry) => entry.index !== question.answer);
    return `<div class="feedback-card ${correct ? 'feedback-correct' : 'feedback-wrong'}">
      <strong>${correct ? 'Jawaban benar' : 'Belum tepat'} · Kunci ${String.fromCharCode(65 + question.answer)}</strong>
      <p>${escapeHtml(question.explanation)}</p>
      <details class="distractor-details"><summary>Kenapa opsi lain tidak tepat?</summary>
        <ul>${distractors.map((entry) => `<li><b>${String.fromCharCode(65 + entry.index)}.</b> ${escapeHtml(question.whyWrong[entry.index])}</li>`).join('')}</ul>
      </details>
    </div>`;
  }

  function submitAnswer() {
    if (!session || session.mode === 'simulation') return;
    const question = getCurrentQuestion();
    const selected = document.querySelector('input[name="currentAnswer"]:checked');
    if (!selected) return;
    const answer = Number(selected.value);
    recordQuestionDuration(question);
    session.answers[question.id] = answer;
    if (session.mode === 'practice') updateReviewQueue(question, answer === question.answer);
    if (session.mode === 'review') updateReviewQueue(question, answer === question.answer, true);
    renderQuestion();
    document.getElementById('questionFeedback').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (window.PiraMascot) window.PiraMascot.onAnswerResult(answer === question.answer);
  }

  function updateReviewQueue(question, correct, isReview) {
    const state = window.PiraStorage.getState();
    const questionId = question.id;
    const existingReview = state.reviewQueue[questionId];
    const packDate = (isReview && existingReview ? existingReview.packDate : (session.mode === 'simulation' ? 'simulation' : session.date)) || window.PiraQuestionBank.starterPack.date;
    if (!correct) {
      state.reviewQueue[questionId] = {
        questionId,
        packDate,
        subject: question.subject,
        intervalIndex: 0,
        dueDate: window.PiraPlanner.addDays(today(), 1),
        lastAttempt: today()
      };
    } else if (isReview && state.reviewQueue[questionId]) {
      const review = state.reviewQueue[questionId];
      const nextIndex = review.intervalIndex + 1;
      if (nextIndex >= SPACED_INTERVALS.length) {
        delete state.reviewQueue[questionId];
      } else {
        review.intervalIndex = nextIndex;
        review.dueDate = window.PiraPlanner.addDays(today(), SPACED_INTERVALS[nextIndex]);
        review.lastAttempt = today();
      }
    }
    window.PiraStorage.save();
  }

  function moveToQuestion(index) {
    if (!session || index < 0 || index >= session.questions.length || !canOpen(index)) return;
    leaveQuestion();
    session.position = index;
    renderQuestion();
    if (window.PiraApp && window.PiraApp.closeNavigatorDrawer) window.PiraApp.closeNavigatorDrawer();
  }

  function nextQuestion() {
    if (!session) return;
    if (session.position < session.questions.length - 1 && !canOpen(session.position + 1)) return;
    leaveQuestion();
    if (session.position < session.questions.length - 1) {
      session.position += 1;
      renderQuestion();
      return;
    }
    collectSession();
  }

  function collectSession() {
    if (!session || session.finished) return;
    if (session.mode !== 'simulation') return finishPractice();
    const unanswered = session.questions.filter((question) => session.answers[question.id] === undefined).length;
    if (unanswered && !window.confirm(`Masih ada ${unanswered} soal kosong. Tetap kumpulkan simulasi?`)) return;
    submitSession(false);
  }

  function previousQuestion() {
    if (session && session.position > 0 && canOpen(session.position - 1)) {
      leaveQuestion();
      session.position -= 1;
      renderQuestion();
    }
  }

  function toggleFlag() {
    if (!session) return;
    leaveQuestion();
    const id = getCurrentQuestion().id;
    session.flagged[id] = !session.flagged[id];
    if (!session.flagged[id]) delete session.flagged[id];
    renderQuestion();
  }

  function calculateResults() {
    const subjectResults = {};
    session.questions.forEach((question) => {
      const subject = question.subject;
      if (!subjectResults[subject]) subjectResults[subject] = { correct: 0, total: 0, seconds: 0 };
      subjectResults[subject].total += 1;
      subjectResults[subject].seconds += session.questionSeconds[question.id] || 0;
      if (session.answers[question.id] === question.answer) subjectResults[subject].correct += 1;
    });
    const seen = window.PiraStorage.getState().seen;
    const stats = {};
    session.questions.forEach((question) => {
      if (session.answers[question.id] === undefined || seen[question.id]) return;
      seen[question.id] = true;
      const item = stats[question.subject] || (stats[question.subject] = { correct: 0, total: 0, seconds: 0 });
      item.total += 1;
      item.seconds += session.questionSeconds[question.id] || 0;
      if (session.answers[question.id] === question.answer) item.correct += 1;
    });
    const correct = Object.values(subjectResults).reduce((total, item) => total + item.correct, 0);
    const total = session.questions.length;
    const seconds = Math.floor((Date.now() - session.startedAt) / 1000);
    return { subjectResults, stats, correct, total, seconds };
  }

  function saveResults(results) {
    const state = window.PiraStorage.getState();
    state.history.push({
      id: `session-${Date.now()}`,
      date: today(),
      subjectResults: results.subjectResults,
      stats: results.stats,
      correct: results.correct,
      total: results.total,
      seconds: results.seconds,
      mode: session.mode,
      title: session.title
    });
    window.PiraStorage.save();
    window.PiraApp.refreshDashboard();
  }

  function finishPractice() {
    const unanswered = session.questions.filter((question) => session.answers[question.id] === undefined);
    if (unanswered.length && !window.confirm(`Masih ada ${unanswered.length} soal belum dijawab. Kumpulkan sesi sekarang? Soal kosong akan masuk daftar review.`)) return;
    if (session.mode !== 'review') {
      unanswered.forEach((question) => updateReviewQueue(question, false));
    }
    const results = calculateResults();
    saveResults(results);
    stopTimer();
    session.finished = true;
    persistSession();
    renderResult(results, false);
  }

  function submitSession(timeExpired) {
    if (!session || session.finished) return;
    if (session.mode !== 'simulation') return finishPractice();
    recordQuestionDuration(getCurrentQuestion());
    session.questions.forEach((question) => {
      const correct = session.answers[question.id] === question.answer;
      updateReviewQueue(question, correct);
    });
    const results = calculateResults();
    saveResults(results);
    stopTimer();
    session.finished = true;
    persistSession();
    renderResult(results, timeExpired);
  }

  function renderResult(results, timeExpired) {
    document.getElementById('questionWorkspace').hidden = true;
    document.getElementById('sessionResult').hidden = false;
    const percentage = Math.round((results.correct / results.total) * 100);
    const breakdown = Object.entries(results.subjectResults).map(([subjectId, item]) => {
      const subject = window.PiraData.subjects.find((entry) => entry.id === subjectId);
      return `<div class="result-subject"><span><b>${subjectId}</b> ${subject.name}</span><strong>${item.correct}/${item.total}</strong></div>`;
    }).join('');
    document.getElementById('resultSummary').innerHTML = `
      <div class="result-score"><strong id="resultScoreCount">${results.correct}/${results.total}</strong><span id="resultScorePercent">${percentage}% benar</span></div>
      <p>${timeExpired ? 'Waktu simulasi selesai.' : 'Sesi latihan tersimpan.'} Durasi ${Math.floor(results.seconds / 60)} menit ${results.seconds % 60} detik. Persentase ini adalah akurasi latihan, bukan prediksi skor UTBK.</p>
      <div class="result-breakdown">${breakdown}</div>
      <p class="muted">${Object.keys(results.subjectResults).length === 7 ? 'Evaluasi subtes dapat dilihat pada panel Analytics.' : 'Teruskan dengan subtes lain agar gambaran kemampuan lebih lengkap.'}</p>`;
    if (window.PiraApp && window.PiraApp.animateNumber) {
      window.PiraApp.animateNumber(document.getElementById('resultScoreCount'), results.correct, { from: 0, suffix: `/${results.total}`, duration: 460 });
      window.PiraApp.animateNumber(document.getElementById('resultScorePercent'), percentage, { from: 0, suffix: '% benar', duration: 480 });
    }
    if (window.PiraMascot) window.PiraMascot.onSessionComplete(percentage);
  }

  function exitSession() {
    if (!session || session.finished || window.confirm('Keluar dari sesi? Jawaban sesi ini tidak akan masuk ke riwayat.')) {
      stopTimer();
      session = null;
      persistSession();
      document.getElementById('practiceWorkspace').hidden = true;
      document.getElementById('practiceIntro').hidden = false;
      document.getElementById('questionWorkspace').hidden = false;
      document.getElementById('sessionResult').hidden = true;
      if (window.PiraApp && window.PiraApp.closeNavigatorDrawer) window.PiraApp.closeNavigatorDrawer();
    }
  }

  function renderBankStatus() {
    const state = window.PiraStorage.getState();
    const packs = getAllQuestionPacks();
    const select = document.getElementById('practicePack');
    const chosen = select.value;
    const fallback = getPackForDate(state.selectedDate) ? state.selectedDate : window.PiraQuestionBank.starterPack.date;
    select.innerHTML = packs.map((pack) => `<option value="${pack.date}">Paket ${pack.date}</option>`).join('');
    select.value = packs.some((pack) => pack.date === chosen) ? chosen : fallback;
    const days = new Set(packs.map((pack) => pack.date)).size;
    document.getElementById('bankAvailability').textContent = `${days} tanggal paket harian tersedia · ${packs.reduce((sum, pack) => sum + pack.questions.length, 0)} soal unik tersimpan`;
    const reviewCount = getDueReviews(today()).length;
    document.getElementById('dueReviewCount').textContent = String(reviewCount);
    const navBadge = document.getElementById('navReviewBadge');
    if (navBadge) {
      navBadge.textContent = String(reviewCount);
      navBadge.hidden = reviewCount <= 0;
    }
    const customList = Array.isArray(state.customQuestions) ? state.customQuestions : [];
    const totalUnique = packs.reduce((sum, pack) => sum + pack.questions.length, 0) + customList.length;
    document.getElementById('bankAvailability').textContent = customList.length
      ? `${days} tanggal paket harian tersedia · ${totalUnique} soal unik (${customList.length} soal saya)`
      : `${days} tanggal paket harian tersedia · ${totalUnique} soal unik tersimpan`;

    const delPackBtn = document.getElementById('deletePackButton');
    if (delPackBtn) {
      const isStarter = select.value === window.PiraQuestionBank.starterPack.date;
      delPackBtn.disabled = isStarter || !state.questionPacks[select.value];
    }

    document.getElementById('simulationStatus').textContent = state.simulationPack
      ? 'Paket simulasi penuh 160 soal siap digunakan.'
      : 'Simulasi penuh terkunci sampai paket 160 soal lengkap diimpor.';
    document.getElementById('startSimulationButton').disabled = !state.simulationPack;
    const delSimBtn = document.getElementById('deleteSimulationButton');
    if (delSimBtn) delSimBtn.hidden = !state.simulationPack;

    renderCustomQuestionsUI();
  }

  function renderReviewSummary() {
    const state = window.PiraStorage.getState();
    const reviews = Object.values(state.reviewQueue).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const summary = reviews.length
      ? reviews.slice(0, 5).map((review) => `<span class="review-chip">${review.subject} · ${review.dueDate}</span>`).join('')
      : '<span class="muted">Belum ada soal yang perlu diulang.</span>';
    document.getElementById('reviewQueueList').innerHTML = summary;
  }

  function attachEvents() {
    document.getElementById('startDailyButton').addEventListener('click', () => startDailySession(null));
    document.getElementById('startSubjectButton').addEventListener('click', () => startDailySession(document.getElementById('practiceSubject').value));
    document.getElementById('startReviewButton').addEventListener('click', startDueReview);
    document.getElementById('startSimulationButton').addEventListener('click', startSimulation);
    document.getElementById('submitSessionButton').addEventListener('click', collectSession);
    document.getElementById('answerButton').addEventListener('click', submitAnswer);
    document.getElementById('nextQuestionButton').addEventListener('click', nextQuestion);
    document.getElementById('previousQuestionButton').addEventListener('click', previousQuestion);
    document.getElementById('flagQuestionButton').addEventListener('click', toggleFlag);
    document.getElementById('exitSessionButton').addEventListener('click', exitSession);
    document.getElementById('restartPracticeButton').addEventListener('click', () => {
      document.getElementById('practiceWorkspace').hidden = true;
      document.getElementById('practiceIntro').hidden = false;
      document.getElementById('questionWorkspace').hidden = false;
      document.getElementById('sessionResult').hidden = true;
      session = null;
      renderBankStatus();
      renderReviewSummary();
    });
    document.getElementById('questionPackInput').addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const payload = JSON.parse(await file.text());
        const message = importPack(payload);
        window.PiraApp.notify(message, 'success');
      } catch (error) {
        window.PiraApp.notify(error.message, 'error');
      } finally {
        event.target.value = '';
      }
    });
  }

  let editingQuestionId = null;
  let setCustomQuestionPanelOpen = null;

  const PENCIL_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const TRASH_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>';

  function getCustomQuestions() {
    const state = window.PiraStorage.getState();
    return Array.isArray(state.customQuestions) ? state.customQuestions : [];
  }

  function resetQuestionEditMode(options) {
    const opts = options || {};
    editingQuestionId = null;
    const form = document.getElementById('customQuestionForm');
    const titleEl = document.getElementById('cqFormTitle');
    const pillEl = document.getElementById('cqEditPill');
    const submitBtn = document.getElementById('cqSubmitBtn');
    const subjectEl = document.getElementById('cqSubject');
    const keepSubject = opts.preserveSubject && subjectEl ? subjectEl.value : null;

    if (form && opts.resetForm !== false) form.reset();
    if (keepSubject && subjectEl) subjectEl.value = keepSubject;
    if (titleEl) titleEl.textContent = 'Tambah & Kelola Soal Sendiri';
    if (pillEl) pillEl.hidden = true;
    if (submitBtn) submitBtn.textContent = 'Simpan Soal';
    if (opts.render !== false) renderCustomQuestionsUI();
  }

  function startEditCustomQuestion(id) {
    const q = getCustomQuestions().find((item) => item.id === id);
    if (!q) return;

    editingQuestionId = q.id;
    const subjectEl = document.getElementById('cqSubject');
    const levelEl = document.getElementById('cqLevel');
    const contextEl = document.getElementById('cqContext');
    const promptEl = document.getElementById('cqPrompt');
    const optA = document.getElementById('cqOptionA');
    const optB = document.getElementById('cqOptionB');
    const optC = document.getElementById('cqOptionC');
    const optD = document.getElementById('cqOptionD');
    const answerEl = document.getElementById('cqAnswer');
    const expEl = document.getElementById('cqExplanation');

    if (subjectEl) subjectEl.value = q.subject;
    if (levelEl) levelEl.value = q.level || 'HOTS';
    if (contextEl) contextEl.value = q.context || '';
    if (promptEl) promptEl.value = q.prompt || '';
    if (optA) optA.value = (q.options && q.options[0]) || '';
    if (optB) optB.value = (q.options && q.options[1]) || '';
    if (optC) optC.value = (q.options && q.options[2]) || '';
    if (optD) optD.value = (q.options && q.options[3]) || '';
    if (answerEl) answerEl.value = String(Number.isInteger(q.answer) ? q.answer : 0);
    if (expEl) expEl.value = q.explanation || '';

    const titleEl = document.getElementById('cqFormTitle');
    const pillEl = document.getElementById('cqEditPill');
    const submitBtn = document.getElementById('cqSubmitBtn');
    if (titleEl) titleEl.textContent = 'Edit Soal Pribadi';
    if (pillEl) pillEl.hidden = false;
    if (submitBtn) submitBtn.textContent = 'Simpan Perubahan';

    renderCustomQuestionsUI();

    const panel = document.getElementById('customQuestionPanel');
    if (setCustomQuestionPanelOpen) setCustomQuestionPanelOpen(true);
    if (panel) {
      const reduced = Boolean(window.PiraApp && window.PiraApp.prefersReducedMotion && window.PiraApp.prefersReducedMotion());
      panel.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
    }
    if (promptEl) promptEl.focus();
  }

  function startCustomQuestionsSession() {
    const customList = getCustomQuestions();
    if (!customList.length) {
      window.PiraApp.notify('Belum ada soal buatan sendiri. Tambahkan dulu lewat tombol Tambah Soal.', 'warning');
      return;
    }
    beginSession({
      mode: 'practice',
      date: 'custom',
      packId: 'custom-bank',
      questions: customList.slice(),
      title: `Latihan Soal Saya (${customList.length} soal)`
    });
  }

  function deleteCustomQuestion(id) {
    const state = window.PiraStorage.getState();
    const list = getCustomQuestions();
    const target = list.find((q) => q.id === id);
    if (!target) return;
    if (!window.confirm(`Hapus soal ${target.subject} ini dari Bank Soal pribadi?`)) return;
    state.customQuestions = list.filter((q) => q.id !== id);
    if (state.reviewQueue && state.reviewQueue[id]) delete state.reviewQueue[id];
    if (editingQuestionId === id) {
      resetQuestionEditMode({ render: false });
    }
    window.PiraStorage.save();
    window.PiraApp.refreshDashboard();
    window.PiraApp.notify('Soal pribadi berhasil dihapus.', 'info');
  }

  function renderCustomQuestionsUI() {
    const customList = getCustomQuestions();
    const countEl = document.getElementById('customQuestionCount');
    const panelCountEl = document.getElementById('customQuestionListCount');
    const startBtn = document.getElementById('startCustomQuestionsBtn');
    const panelStartBtn = document.getElementById('startCustomFromPanelBtn');
    const listEl = document.getElementById('customQuestionList');

    if (countEl) countEl.textContent = String(customList.length);
    if (panelCountEl) panelCountEl.textContent = String(customList.length);
    if (startBtn) startBtn.disabled = customList.length === 0;
    if (panelStartBtn) panelStartBtn.disabled = customList.length === 0;

    if (!listEl) return;
    if (!customList.length) {
      listEl.innerHTML = '<p class="muted" style="margin:4px 0;font-size:12px;">Belum ada soal buatan sendiri. Isi form di atas untuk menyimpan soal latihanmu.</p>';
      return;
    }

    listEl.innerHTML = customList.map((q) => `
      <div class="custom-q-item ${editingQuestionId === q.id ? 'is-editing' : ''}">
        <div class="custom-q-info">
          <span class="custom-q-code">${escapeHtml(q.subject)}</span>
          <span class="custom-q-prompt" title="${escapeHtml(q.prompt)}">${escapeHtml(q.prompt)}</span>
        </div>
        <div class="custom-q-actions">
          <button class="crud-icon-edit crud-icon-delete-sm" type="button" data-edit-custom-q="${escapeHtml(q.id)}" aria-label="Edit soal ini" title="Edit soal ini">${PENCIL_SVG}</button>
          <button class="crud-icon-delete crud-icon-delete-sm" type="button" data-delete-custom-q="${escapeHtml(q.id)}" aria-label="Hapus soal ini" title="Hapus soal ini">${TRASH_SVG}</button>
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('[data-edit-custom-q]').forEach((btn) => {
      btn.addEventListener('click', () => startEditCustomQuestion(btn.dataset.editCustomQ));
    });
    listEl.querySelectorAll('[data-delete-custom-q]').forEach((btn) => {
      btn.addEventListener('click', () => deleteCustomQuestion(btn.dataset.deleteCustomQ));
    });
  }

  function deleteSelectedPack() {
    const select = document.getElementById('practicePack');
    if (!select) return;
    const packDate = select.value;
    if (!packDate || packDate === window.PiraQuestionBank.starterPack.date) {
      window.PiraApp.notify('Paket soal bawaan tidak bisa dihapus.', 'warning');
      return;
    }
    if (!window.confirm(`Hapus paket harian impor tanggal ${packDate}? Antrean review dari paket ini juga akan dibersihkan.`)) return;
    if (window.PiraStorage.removeQuestionPack(packDate)) {
      window.PiraApp.refreshDashboard();
      if (window.PiraPlanner && window.PiraPlanner.render) window.PiraPlanner.render();
      window.PiraApp.notify(`Paket harian ${packDate} berhasil dihapus.`, 'info');
    }
  }

  function deleteSimulationPack() {
    const state = window.PiraStorage.getState();
    if (!state.simulationPack) return;
    if (!window.confirm('Hapus paket simulasi penuh 160 soal yang sudah diimpor?')) return;
    if (window.PiraStorage.clearSimulationPack()) {
      window.PiraApp.refreshDashboard();
      window.PiraApp.notify('Paket simulasi 160 soal berhasil dihapus.', 'info');
    }
  }

  function attachCustomQuestionControls() {
    const cqSubject = document.getElementById('cqSubject');
    if (cqSubject) {
      cqSubject.innerHTML = window.PiraData.subjects
        .map((subject) => `<option value="${subject.id}">${subject.id} · ${subject.name}</option>`).join('');
    }

    const packSelect = document.getElementById('practicePack');
    const delPackBtn = document.getElementById('deletePackButton');
    if (packSelect && delPackBtn) {
      packSelect.addEventListener('change', () => {
        const state = window.PiraStorage.getState();
        delPackBtn.disabled = packSelect.value === window.PiraQuestionBank.starterPack.date || !state.questionPacks[packSelect.value];
      });
      delPackBtn.addEventListener('click', deleteSelectedPack);
    }

    const delSimBtn = document.getElementById('deleteSimulationButton');
    if (delSimBtn) delSimBtn.addEventListener('click', deleteSimulationPack);

    const startCustomBtn = document.getElementById('startCustomQuestionsBtn');
    const startPanelBtn = document.getElementById('startCustomFromPanelBtn');
    if (startCustomBtn) startCustomBtn.addEventListener('click', startCustomQuestionsSession);
    if (startPanelBtn) startPanelBtn.addEventListener('click', startCustomQuestionsSession);

    const panel = document.getElementById('customQuestionPanel');
    const toggleBtn = document.getElementById('toggleCustomQuestionBtn');
    const closeBtn = document.getElementById('closeCustomQuestionBtn');
    const cancelBtn = document.getElementById('cancelCustomQuestionBtn');
    const form = document.getElementById('customQuestionForm');
    if (!panel || !toggleBtn || !form) return;

    setCustomQuestionPanelOpen = (window.PiraApp && window.PiraApp.bindCollapsiblePanel)
      ? window.PiraApp.bindCollapsiblePanel({
        panel,
        toggleBtn,
        closeBtn,
        cancelBtn,
        form,
        focusEl: document.getElementById('cqPrompt'),
        onClose: () => {
          if (editingQuestionId) resetQuestionEditMode();
        }
      })
      : ((open) => {
        panel.hidden = !open;
        toggleBtn.setAttribute('aria-expanded', String(open));
        if (!open && editingQuestionId) resetQuestionEditMode();
      });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const subject = (document.getElementById('cqSubject').value || '').trim();
      const level = (document.getElementById('cqLevel').value || 'HOTS').trim();
      const context = (document.getElementById('cqContext').value || '').trim();
      const prompt = (document.getElementById('cqPrompt').value || '').trim();
      const options = [
        (document.getElementById('cqOptionA').value || '').trim(),
        (document.getElementById('cqOptionB').value || '').trim(),
        (document.getElementById('cqOptionC').value || '').trim(),
        (document.getElementById('cqOptionD').value || '').trim()
      ];
      const answer = Number(document.getElementById('cqAnswer').value);
      const explanation = (document.getElementById('cqExplanation').value || '').trim();

      if (!prompt || !explanation || options.some((opt) => !opt)) {
        window.PiraApp.notify('Pertanyaan, keempat opsi A–D, dan pembahasan wajib diisi.', 'error');
        return;
      }
      if (new Set(options.map((o) => o.toLowerCase())).size < 4) {
        window.PiraApp.notify('Keempat opsi jawaban A–D harus berbeda satu sama lain.', 'error');
        return;
      }
      if (!Number.isInteger(answer) || answer < 0 || answer > 3) {
        window.PiraApp.notify('Pilih kunci jawaban yang valid (A–D).', 'error');
        return;
      }

      const letters = ['A', 'B', 'C', 'D'];
      const whyWrong = options.map((_, idx) => (
        idx === answer
          ? 'Ini merupakan jawaban yang benar sesuai pembahasan.'
          : `Opsi ${letters[idx]} kurang tepat; perhatikan kembali pembahasan untuk jawaban yang benar.`
      ));

      const state = window.PiraStorage.getState();
      if (!Array.isArray(state.customQuestions)) state.customQuestions = [];

      if (editingQuestionId) {
        const idx = state.customQuestions.findIndex((item) => item.id === editingQuestionId);
        if (idx !== -1) {
          const existing = state.customQuestions[idx];
          state.customQuestions[idx] = {
            ...existing,
            id: existing.id,
            subject,
            level,
            skill: existing.skill || 'Soal pribadi',
            context,
            prompt,
            options,
            answer,
            explanation,
            whyWrong,
            isCustom: true
          };
          if (state.reviewQueue && state.reviewQueue[existing.id]) {
            state.reviewQueue[existing.id].subject = subject;
          }
          window.PiraStorage.save();
          resetQuestionEditMode({ preserveSubject: true, render: false });
          window.PiraApp.refreshDashboard();
          window.PiraApp.notify('Perubahan soal pribadi disimpan.', 'success');
          if (setCustomQuestionPanelOpen) setCustomQuestionPanelOpen(true);
          return;
        }
        resetQuestionEditMode({ render: false });
      }

      const newQuestion = {
        id: `custom-q-${Date.now()}`,
        subject,
        level,
        skill: 'Soal pribadi',
        context,
        prompt,
        options,
        answer,
        explanation,
        whyWrong,
        isCustom: true
      };

      state.customQuestions.unshift(newQuestion);
      window.PiraStorage.save();

      form.reset();
      if (cqSubject) cqSubject.value = subject;
      window.PiraApp.refreshDashboard();
      window.PiraApp.notify(`Soal ${subject} berhasil ditambahkan ke Bank Soal pribadi.`, 'success');
      if (setCustomQuestionPanelOpen) setCustomQuestionPanelOpen(true);
    });
  }

  function syncQuickSubtestChips(activeId) {
    document.querySelectorAll('[data-quick-subject]').forEach((chip) => {
      const active = chip.dataset.quickSubject === activeId;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    });
  }

  function attachQuickSubtestPicker() {
    const select = document.getElementById('practiceSubject');
    if (!select) return;
    select.addEventListener('change', () => syncQuickSubtestChips(select.value));
    document.querySelectorAll('[data-quick-subject]').forEach((chip) => {
      chip.addEventListener('click', () => {
        select.value = chip.dataset.quickSubject;
        syncQuickSubtestChips(select.value);
      });
    });
    syncQuickSubtestChips(select.value);
  }

  function init() {
    document.getElementById('practiceSubject').innerHTML = window.PiraData.subjects
      .map((subject) => `<option value="${subject.id}">${subject.id} · ${subject.name}</option>`).join('');
    attachEvents();
    attachQuickSubtestPicker();
    attachCustomQuestionControls();
    renderBankStatus();
    renderReviewSummary();
    restoreSession();
  }

  window.PiraPractice = {
    init,
    renderBankStatus,
    renderReviewSummary,
    startDailySession,
    importPack,
    validatePack,
    getDueReviews
  };
})();
