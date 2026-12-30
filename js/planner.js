(function () {
  'use strict';

  const data = window.PiraData;
  const subjectById = Object.fromEntries(data.subjects.map((subject) => [subject.id, subject]));
  const focusOrder = data.weeklyFocus;

  function parseDate(value) {
    const parts = value.split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  }

  function toISO(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }

  function addDays(value, amount) {
    const date = parseDate(value);
    date.setDate(date.getDate() + amount);
    return toISO(date);
  }

  function dayDifference(start, end) {
    return Math.round((parseDate(end) - parseDate(start)) / 86400000);
  }

  function formatDate(value, options) {
    return parseDate(value).toLocaleDateString('id-ID', options || { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function clampSelectedDate() {
    const state = window.PiraStorage.getState();
    const latest = addDays(state.examDate, -1);
    if (state.selectedDate < data.startDate) state.selectedDate = data.startDate;
    if (state.selectedDate > latest) state.selectedDate = latest;
    if (state.selectedDate < data.startDate) state.selectedDate = data.startDate;
  }

  function getWeekInfo(value) {
    const offset = Math.max(0, dayDifference(data.startDate, value));
    const weekIndex = Math.floor(offset / 7);
    const weekStart = addDays(data.startDate, weekIndex * 7);
    const subjectId = focusOrder[weekIndex % focusOrder.length];
    const cycle = Math.floor(weekIndex / focusOrder.length);
    const subject = subjectById[subjectId];
    const topics = subject.topics;
    const topic = cycle === 0
      ? topics[offset % topics.length]
      : (cycle === 1 ? topics[(offset + 1) % topics.length] : 'Latihan campuran HOTS, evaluasi strategi, dan retest ' + subject.name);
    return {
      weekIndex,
      weekNumber: weekIndex + 1,
      weekStart,
      weekEnd: addDays(weekStart, 6),
      subject,
      topic,
      cycleLabel: cycle === 0 ? 'Fondasi konsep' : (cycle === 1 ? 'Penguatan dan variasi' : 'Pemantapan dan evaluasi')
    };
  }

  function getTasksForDate(value) {
    const focus = getWeekInfo(value);
    return [
      { id: `${value}:focus`, title: `Pelajari fokus utama: ${focus.topic}`, detail: `Subtes utama minggu ini: ${focus.subject.name}.` },
      { id: `${value}:practice`, title: 'Target 70 soal baru', detail: '10 soal untuk masing-masing dari 7 subtes. Gunakan paket tanggal ini, jangan mengulang soal sebagai soal baru.' },
      { id: `${value}:review`, title: 'Evaluasi dan ulangi kesalahan yang jatuh tempo', detail: 'Baca pembahasan, catat pola keliru, lalu kerjakan ulang sesuai jadwal review.' }
    ];
  }

  function renderWeekStrip() {
    const state = window.PiraStorage.getState();
    const info = getWeekInfo(state.selectedDate);
    const strip = document.getElementById('weekStrip');
    if (!strip) return;
    strip.innerHTML = Array.from({ length: 7 }, (_, index) => {
      const date = addDays(info.weekStart, index);
      const selected = date === state.selectedDate;
      const isToday = date === toISO(new Date());
      const shortDay = parseDate(date).toLocaleDateString('id-ID', { weekday: 'short' });
      const dayNumber = parseDate(date).getDate();
      const outsidePlan = date < data.startDate || date > addDays(window.PiraStorage.getState().examDate, -1);
      return `<button class="day-chip ${selected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''}" type="button" data-select-date="${date}" aria-pressed="${selected}" ${outsidePlan ? 'disabled' : ''}>
        <span>${shortDay}</span><strong>${dayNumber}</strong><small>${selected ? 'Dipilih' : (isToday ? 'Hari ini' : '&nbsp;')}</small>
      </button>`;
    }).join('');
    strip.querySelectorAll('[data-select-date]').forEach((button) => {
      button.addEventListener('click', () => {
        state.selectedDate = button.dataset.selectDate;
        window.PiraStorage.save();
        render();
      });
    });
  }

  function render() {
    clampSelectedDate();
    const state = window.PiraStorage.getState();
    const selectedDate = state.selectedDate;
    const info = getWeekInfo(selectedDate);
    const tasks = getTasksForDate(selectedDate);
    const completed = tasks.filter((task) => state.tasks[task.id]).length;
    const packExists = selectedDate === window.PiraQuestionBank.starterPack.date || Boolean(state.questionPacks[selectedDate]);
    const subjectTargets = data.subjects.map((subject) => `<button type="button" class="target-pill target-pill-btn" data-jump-subtest="${subject.id}" title="Latihan 10 soal ${subject.name}"><b>${subject.id}</b><span>10 soal</span></button>`).join('');

    document.getElementById('selectedDateLabel').textContent = formatDate(selectedDate);
    document.getElementById('focusSubjectName').textContent = info.subject.name;
    document.getElementById('focusSubjectCode').textContent = info.subject.id;
    document.getElementById('focusTopic').textContent = info.topic;
    document.getElementById('focusCycle').textContent = `Pekan ${info.weekNumber} · ${info.cycleLabel}`;
    document.getElementById('weekRange').textContent = `${formatDate(info.weekStart, { day: 'numeric', month: 'short' })} – ${formatDate(info.weekEnd, { day: 'numeric', month: 'short', year: 'numeric' })}`;
    document.getElementById('plannerProgressText').textContent = `${completed} dari ${tasks.length} tugas selesai`;
    document.getElementById('plannerProgressFill').style.width = `${Math.round((completed / tasks.length) * 100)}%`;
    const taskCountEl = document.getElementById('plannerTaskCount');
    if (taskCountEl) {
      const allDone = completed === tasks.length && tasks.length > 0;
      taskCountEl.textContent = allDone ? `${completed}/${tasks.length} Selesai ✓` : `${completed}/${tasks.length} tugas`;
      taskCountEl.classList.toggle('is-complete', allDone);
    }

    document.getElementById('dailyTaskList').innerHTML = tasks.map((task) => {
      const done = Boolean(state.tasks[task.id]);
      return `
      <label class="task-row ${done ? 'is-done' : ''}">
        <input class="task-native-check" type="checkbox" data-task-id="${task.id}" ${done ? 'checked' : ''}>
        <span class="task-check-box" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </span>
        <span class="task-copy"><strong>${task.title}</strong><small>${task.detail}</small></span>
        <span class="task-status-badge ${done ? 'is-done' : ''}">${done ? 'Selesai' : 'Aktif'}</span>
      </label>`;
    }).join('');
    document.getElementById('dailyTargets').innerHTML = subjectTargets;
    document.getElementById('packAvailability').innerHTML = packExists
      ? `<span class="status status-success">Paket soal tersedia</span><p>Paket berisi 70 soal baru untuk tanggal ini.</p>`
      : `<span class="status status-warning">Paket belum tersedia</span><p>Belum ada paket unik untuk tanggal ${formatDate(selectedDate, { day: 'numeric', month: 'long', year: 'numeric' })}. Impor paket JSON baru, atau latihan ulang memakai paket yang ada di Bank Soal.</p>`;

    const dateInput = document.getElementById('selectedDateInput');
    dateInput.value = selectedDate;
    dateInput.min = data.startDate;
    dateInput.max = addDays(state.examDate, -1);

    const examInput = document.getElementById('examDateInput');
    examInput.value = state.examDate;
    examInput.min = data.examWindow.start;
    examInput.max = data.examWindow.end;

    const daysLeft = dayDifference(toISO(new Date()), state.examDate);
    const daysLeftEl = document.getElementById('daysLeftValue');
    const safeDaysLeft = Math.max(0, daysLeft);
    if (window.PiraApp && window.PiraApp.animateNumber) window.PiraApp.animateNumber(daysLeftEl, safeDaysLeft);
    else daysLeftEl.textContent = safeDaysLeft;
    document.getElementById('h1DateValue').textContent = formatDate(addDays(state.examDate, -1), { day: 'numeric', month: 'short', year: 'numeric' });

    renderWeekStrip();
    document.querySelectorAll('[data-task-id]').forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        state.tasks[checkbox.dataset.taskId] = checkbox.checked;
        window.PiraStorage.save();
        const doneAfter = tasks.filter((task) => state.tasks[task.id]).length;
        render();
        window.PiraApp.refreshDashboard();
        if (window.PiraMascot) window.PiraMascot.onTaskChange(checkbox.checked, doneAfter, tasks.length);
      });
    });
    document.querySelectorAll('[data-jump-subtest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const subId = btn.dataset.jumpSubtest;
        const subjectSelect = document.getElementById('practiceSubject');
        if (subjectSelect) {
          subjectSelect.value = subId;
          subjectSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const practiceEl = document.getElementById('practice');
        if (practiceEl) practiceEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (window.PiraApp && window.PiraApp.notify) {
          window.PiraApp.notify(`Subtes ${subId} dipilih di Bank Soal.`, 'info');
        }
      });
    });
  }

  function attachControls() {
    const todayBtn = document.getElementById('plannerTodayBtn');
    if (todayBtn) {
      todayBtn.addEventListener('click', () => {
        const state = window.PiraStorage.getState();
        const todayIso = toISO(new Date());
        const latest = addDays(state.examDate, -1);
        state.selectedDate = todayIso < data.startDate ? data.startDate : (todayIso > latest ? latest : todayIso);
        window.PiraStorage.save();
        render();
        if (window.PiraApp && window.PiraApp.refreshDashboard) window.PiraApp.refreshDashboard();
      });
    }
    document.getElementById('selectedDateInput').addEventListener('change', (event) => {
      if (!/^20\d\d-\d\d-\d\d$/.test(event.target.value)) return;
      const state = window.PiraStorage.getState();
      state.selectedDate = event.target.value;
      window.PiraStorage.save();
      render();
    });
    document.getElementById('examDateInput').addEventListener('change', (event) => {
      if (!/^20\d\d-\d\d-\d\d$/.test(event.target.value)) return;
      const state = window.PiraStorage.getState();
      if (event.target.value < data.examWindow.start || event.target.value > data.examWindow.end) return;
      state.examDate = event.target.value;
      if (state.selectedDate > addDays(state.examDate, -1)) state.selectedDate = addDays(state.examDate, -1);
      window.PiraStorage.save();
      render();
      window.PiraApp.refreshDashboard();
    });
  }

  function init() {
    const state = window.PiraStorage.getState();
    const today = toISO(new Date());
    if (today >= data.startDate && today <= addDays(state.examDate, -1)) state.selectedDate = today;
    attachControls();
    render();
  }

  window.PiraPlanner = { init, render, getWeekInfo, getTasksForDate, addDays, toISO, formatDate };
})();
