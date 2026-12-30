(function () {
  'use strict';

  const quotes = [
    'Konsisten yuk, katanya mau jadi anak Itebeh.',
    'Pelan nggak apa-apa, asal tetap jalan.',
    'Hari ini pahami satu konsep lebih dalam.',
    'Salah soal? Catat, pelajari, ulangi.',
    'Target 800+ dimulai dari satu sesi hari ini.',
    'Belajar fokus, bukan sekadar banyak.',
    'Progres kecil tetap progres.'
  ];

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function animateNumber(element, targetValue, options) {
    if (!element) return;
    const opts = options || {};
    const prefix = opts.prefix || '';
    const suffix = opts.suffix || '';
    const duration = opts.duration || 420;
    const target = Number(targetValue);
    if (!Number.isFinite(target)) {
      delete element.dataset.rollValue;
      element.textContent = `${prefix}${targetValue}${suffix}`;
      return;
    }

    const prevRaw = element.dataset.rollValue;
    const hasPrev = prevRaw !== undefined && prevRaw !== '' && Number.isFinite(Number(prevRaw));
    const from = hasPrev ? Number(prevRaw) : (opts.from !== undefined ? Number(opts.from) : 0);

    if (element._rollRaf) {
      window.cancelAnimationFrame(element._rollRaf);
      element._rollRaf = null;
    }

    if ((hasPrev && from === target) || prefersReducedMotion()) {
      element.dataset.rollValue = String(target);
      element.textContent = `${prefix}${Math.round(target)}${suffix}`;
      return;
    }

    element.dataset.rollValue = String(target);
    const startTime = performance.now();
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const current = Math.round(from + (target - from) * easeOutCubic(progress));
      element.textContent = `${prefix}${current}${suffix}`;
      if (progress < 1) {
        element._rollRaf = window.requestAnimationFrame(step);
      } else {
        element._rollRaf = null;
        element.textContent = `${prefix}${Math.round(target)}${suffix}`;
      }
    };
    element._rollRaf = window.requestAnimationFrame(step);
  }

  function notify(message, type) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast is-visible ${type || 'info'}`;
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => { toast.className = 'toast'; }, 3600);
  }

  function safeExternal(url) {
    return /^https:\/\//.test(url || '') ? url : '#';
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  const TRASH_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>';
  const PENCIL_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>';

  function bindCollapsiblePanel(config) {
    const { panel, toggleBtn, closeBtn, cancelBtn, form, focusEl, onOpen, onClose } = config;
    if (!panel || !toggleBtn) return () => {};
    let closeTimer = null;

    const setOpen = (open) => {
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
      toggleBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        panel.hidden = false;
        if (onOpen) onOpen();
        window.requestAnimationFrame(() => {
          panel.classList.add('is-open');
          if (focusEl) focusEl.focus();
        });
      } else {
        panel.classList.remove('is-open');
        if (onClose) onClose();
        const delay = prefersReducedMotion() ? 0 : 135;
        if (delay === 0) {
          panel.hidden = true;
        } else {
          closeTimer = window.setTimeout(() => {
            panel.hidden = true;
            closeTimer = null;
          }, delay);
        }
      }
    };

    toggleBtn.addEventListener('click', () => setOpen(panel.hidden || !panel.classList.contains('is-open')));
    if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        if (form) form.reset();
        setOpen(false);
      });
    }
    return setOpen;
  }

  function renderMilestones() {
    const state = window.PiraStorage.getState();
    document.getElementById('milestoneList').innerHTML = window.PiraMilestones.map((milestone) => `
      <label class="milestone-row ${state.milestones[milestone.id] ? 'is-done' : ''}">
        <input type="checkbox" data-milestone="${milestone.id}" ${state.milestones[milestone.id] ? 'checked' : ''}>
        <span><strong>${milestone.title}</strong><small>${window.PiraPlanner.formatDate(milestone.date, { day: 'numeric', month: 'long', year: 'numeric' })} · ${milestone.detail}</small></span>
      </label>`).join('');
    document.querySelectorAll('[data-milestone]').forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        state.milestones[checkbox.dataset.milestone] = checkbox.checked;
        window.PiraStorage.save();
        checkbox.closest('.milestone-row').classList.toggle('is-done', checkbox.checked);
        renderCalendarSidePanel();
      });
    });
  }

  // =========================================================================
  // INTERACTIVE TO CALENDAR STATE & HELPERS
  // =========================================================================
  const calendarUI = {
    view: 'calendar', // 'calendar' | 'list'
    provider: 'Semua',
    showMilestones: true,
    viewYear: 2026,
    viewMonth: 11, // 0-indexed (11 = Desember)
    selectedDate: null,
    lastMonthKey: '',
    lastSideKey: ''
  };

  function getISOFromYMD(year, monthIndex, day) {
    return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function parseISO(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }

  function getTryoutStatusMeta(event, today) {
    const expired = event.end < today;
    const tentative = event.status === 'tentative';
    const recurring = event.status === 'recurring';
    const registration = event.status === 'registration';
    const registrationOpening = event.status === 'registration-opening';
    let statusText = 'Sedang berlangsung';
    if (expired) statusText = registration ? 'Pendaftaran tutup' : 'Periode lewat';
    else if (tentative) statusText = 'Tentatif';
    else if (recurring) statusText = 'Mingguan · Sab–Min';
    else if (registrationOpening) statusText = today < event.start ? 'Jadwal buka pendaftaran' : 'Buka pendaftaran';
    else if (registration) statusText = today < event.start ? 'Pendaftaran segera dibuka' : 'Pendaftaran dibuka';
    else if (today < event.start) statusText = 'Akan datang';
    const badgeClass = expired ? 'status-muted' : (tentative ? 'status-warning' : 'status-success');
    return { expired, statusText, badgeClass };
  }

  function isTryoutOnDate(event, iso) {
    if (event.status === 'recurring') {
      if (iso < event.start || iso > event.end) return false;
      const dow = parseISO(iso).getDay(); // 0 = Min, 6 = Sab
      return dow === 0 || dow === 6;
    }
    if (event.status === 'registration-opening') {
      return iso === event.start;
    }
    return iso >= event.start && iso <= event.end;
  }

  let editingTryoutId = null;
  let setCalAddPanelOpen = null;

  function getAllTryouts() {
    const state = window.PiraStorage.getState();
    const hidden = new Set(Array.isArray(state.hiddenTryouts) ? state.hiddenTryouts : []);
    const overrides = (state.tryoutOverrides && typeof state.tryoutOverrides === 'object') ? state.tryoutOverrides : {};
    const custom = Array.isArray(state.customTryouts) ? state.customTryouts : [];
    const base = window.PiraData.tryouts
      .filter((event) => !hidden.has(event.id))
      .map((event) => {
        const ov = overrides[event.id];
        if (!ov) return event;
        return {
          ...event,
          ...ov,
          id: event.id,
          dateLabel: null,
          isCustom: false,
          isEdited: true
        };
      });
    return [...custom, ...base].sort((a, b) => a.start.localeCompare(b.start));
  }

  function updateRestoreTryoutsButton() {
    const btn = document.getElementById('restoreTryoutsBtn');
    const label = document.getElementById('restoreTryoutsLabel');
    if (!btn) return;
    const state = window.PiraStorage.getState();
    const hiddenList = Array.isArray(state.hiddenTryouts) ? state.hiddenTryouts : [];
    const overrideIds = (state.tryoutOverrides && typeof state.tryoutOverrides === 'object')
      ? Object.keys(state.tryoutOverrides)
      : [];
    const count = new Set([...hiddenList, ...overrideIds]).size;
    btn.hidden = count === 0;
    if (label) label.textContent = `Pulihkan bawaan (${count})`;
  }

  function getFilteredTryouts() {
    const events = getAllTryouts();
    if (calendarUI.provider === 'Semua') return events;
    return events.filter((event) => event.provider === calendarUI.provider);
  }

  function getAgendasForDate(iso) {
    const tryouts = getFilteredTryouts().filter((event) => isTryoutOnDate(event, iso));
    const milestones = calendarUI.showMilestones
      ? window.PiraMilestones.filter((m) => m.date === iso)
      : [];
    const state = window.PiraStorage.getState();
    const isExamDay = iso === state.examDate;
    return { tryouts, milestones, isExamDay };
  }

  function findNextAgendasAfter(fromIso, limit) {
    const results = [];
    const seen = new Set();
    const state = window.PiraStorage.getState();
    const tryouts = getFilteredTryouts();

    // Candidate single/start dates from tryouts, milestones, examDate
    const candidates = [];
    tryouts.forEach((event) => {
      if (event.status === 'recurring') {
        // Find next Sat or Sun after fromIso within [start, end]
        let probe = window.PiraPlanner.addDays(fromIso, 1);
        if (probe < event.start) probe = event.start;
        for (let i = 0; i < 14 && probe <= event.end; i += 1) {
          const dow = parseISO(probe).getDay();
          if (dow === 0 || dow === 6) {
            candidates.push({ date: probe, label: `${event.provider} · ${event.title}`, kind: 'Mingguan' });
            break;
          }
          probe = window.PiraPlanner.addDays(probe, 1);
        }
      } else if (event.start > fromIso) {
        candidates.push({ date: event.start, label: `${event.provider} · ${event.title}`, kind: event.status === 'tentative' ? 'Tentatif' : 'Tryout' });
      }
    });

    if (calendarUI.showMilestones) {
      window.PiraMilestones.forEach((m) => {
        if (m.date > fromIso) {
          candidates.push({ date: m.date, label: m.title, kind: 'SNPMB 2027' });
        }
      });
    }

    if (state.examDate > fromIso) {
      candidates.push({ date: state.examDate, label: 'Hari Pelaksanaan UTBK Pilihanmu', kind: 'Hari UTBK' });
    }

    candidates.sort((a, b) => a.date.localeCompare(b.date));
    for (const item of candidates) {
      const key = `${item.date}|${item.label}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push(item);
      if (results.length >= limit) break;
    }
    return results;
  }

  function toggleJoinTryout(tryoutId) {
    const state = window.PiraStorage.getState();
    if (!state.joinedTryouts || typeof state.joinedTryouts !== 'object') state.joinedTryouts = {};
    const next = !state.joinedTryouts[tryoutId];
    if (next) state.joinedTryouts[tryoutId] = true;
    else delete state.joinedTryouts[tryoutId];
    window.PiraStorage.save();
    renderTryouts();
    renderDashboard();
    notify(next ? 'Tryout ditandai akan diikuti.' : 'Tanda ikut tryout dilepas.', 'info');
  }

  function jumpCalendarToDate(iso) {
    const dt = parseISO(iso);
    calendarUI.viewYear = dt.getFullYear();
    calendarUI.viewMonth = dt.getMonth();
    calendarUI.selectedDate = iso;
    renderTryoutCalendar();
  }

  function renderProviderFilters() {
    const container = document.getElementById('calProviderFilters');
    if (!container) return;
    const allEvents = getAllTryouts();
    const providers = ['Semua', ...new Set(allEvents.map((e) => e.provider))];
    if (!providers.includes(calendarUI.provider)) calendarUI.provider = 'Semua';
    container.innerHTML = providers.map((provider) => `
      <button type="button" class="cal-filter-pill ${calendarUI.provider === provider ? 'is-active' : ''}" data-cal-provider="${escapeHtml(provider)}" aria-pressed="${calendarUI.provider === provider}">${escapeHtml(provider)}</button>
    `).join('');
    container.querySelectorAll('[data-cal-provider]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calendarUI.provider = btn.dataset.calProvider;
        renderTryouts();
      });
    });
    updateRestoreTryoutsButton();
  }

  function resetTryoutEditMode(options) {
    const opts = options || {};
    editingTryoutId = null;
    const form = document.getElementById('calAddForm');
    const titleEl = document.getElementById('calFormTitle');
    const pillEl = document.getElementById('calEditPill');
    const submitBtn = document.getElementById('calSubmitBtn');
    if (form && opts.resetForm !== false) form.reset();
    if (titleEl) titleEl.textContent = 'Tambah Tryout ke Kalender';
    if (pillEl) pillEl.hidden = true;
    if (submitBtn) submitBtn.textContent = 'Simpan Tryout';
  }

  function startEditTryout(id) {
    const event = getAllTryouts().find((e) => e.id === id);
    if (!event) return;

    editingTryoutId = event.id;
    const titleInput = document.getElementById('calAddTitle');
    const providerInput = document.getElementById('calAddProvider');
    const startInput = document.getElementById('calAddStart');
    const endInput = document.getElementById('calAddEnd');
    const statusInput = document.getElementById('calAddStatus');
    const urlInput = document.getElementById('calAddUrl');
    const detailInput = document.getElementById('calAddDetail');

    if (titleInput) titleInput.value = event.title || '';
    if (providerInput) providerInput.value = event.provider || '';
    if (startInput) startInput.value = event.start || '';
    if (endInput) endInput.value = event.end || event.start || '';
    if (statusInput) statusInput.value = ['scheduled', 'registration', 'tentative', 'recurring'].includes(event.status) ? event.status : 'scheduled';
    if (urlInput) urlInput.value = event.url || '';
    if (detailInput) detailInput.value = event.detail || '';

    const titleEl = document.getElementById('calFormTitle');
    const pillEl = document.getElementById('calEditPill');
    const submitBtn = document.getElementById('calSubmitBtn');
    if (titleEl) titleEl.textContent = 'Edit Jadwal Tryout';
    if (pillEl) pillEl.hidden = false;
    if (submitBtn) submitBtn.textContent = 'Simpan Perubahan';

    const panel = document.getElementById('calAddPanel');
    if (setCalAddPanelOpen) setCalAddPanelOpen(true);
    if (panel) {
      panel.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
    }
    if (titleInput) titleInput.focus();
  }

  function deleteTryout(id) {
    const state = window.PiraStorage.getState();
    const target = getAllTryouts().find((e) => e.id === id);
    if (!target) return;
    const msg = target.isCustom
      ? `Hapus permanen jadwal tryout "${target.title}"?`
      : `Hapus "${target.title}" dari TO Calendar? (Bisa dipulihkan kapan saja)`;
    if (!window.confirm(msg)) return;

    if (target.isCustom) {
      state.customTryouts = (state.customTryouts || []).filter((e) => e.id !== id);
    } else {
      if (!Array.isArray(state.hiddenTryouts)) state.hiddenTryouts = [];
      if (!state.hiddenTryouts.includes(id)) state.hiddenTryouts.push(id);
      if (state.tryoutOverrides && state.tryoutOverrides[id]) delete state.tryoutOverrides[id];
    }
    if (state.joinedTryouts && state.joinedTryouts[id]) delete state.joinedTryouts[id];
    if (editingTryoutId === id) {
      resetTryoutEditMode();
      if (setCalAddPanelOpen) setCalAddPanelOpen(false);
    }
    window.PiraStorage.save();
    renderTryouts();
    renderDashboard();
    renderLocalDataSummary();
    notify(target.isCustom ? 'Jadwal tryout custom dihapus.' : 'Jadwal tryout bawaan disembunyikan.', 'info');
  }

  function restoreHiddenTryouts() {
    const state = window.PiraStorage.getState();
    const hasHidden = Array.isArray(state.hiddenTryouts) && state.hiddenTryouts.length > 0;
    const hasOverrides = state.tryoutOverrides && Object.keys(state.tryoutOverrides).length > 0;
    if (!hasHidden && !hasOverrides) return;
    state.hiddenTryouts = [];
    state.tryoutOverrides = {};
    if (editingTryoutId && window.PiraData.tryouts.some((e) => e.id === editingTryoutId)) {
      resetTryoutEditMode();
      if (setCalAddPanelOpen) setCalAddPanelOpen(false);
    }
    window.PiraStorage.save();
    renderTryouts();
    renderDashboard();
    renderLocalDataSummary();
    notify('Semua jadwal tryout bawaan berhasil dipulihkan ke versi awal.', 'success');
  }

  function renderCalendarSidePanel(forceAnimate) {
    const heading = document.getElementById('calSelectedDateHeading');
    const countEl = document.getElementById('calAgendaCount');
    const bodyEl = document.getElementById('calAgendaList');
    if (!heading || !countEl || !bodyEl) return;

    const iso = calendarUI.selectedDate;
    const today = window.PiraPlanner.toISO(new Date());
    const state = window.PiraStorage.getState();
    const { tryouts, milestones, isExamDay } = getAgendasForDate(iso);
    const totalCount = tryouts.length + milestones.length + (isExamDay ? 1 : 0);

    heading.textContent = window.PiraPlanner.formatDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    countEl.textContent = `${totalCount} agenda`;
    const sideKey = `${iso}|${calendarUI.provider}|${calendarUI.showMilestones}`;
    const shouldAnimate = Boolean(forceAnimate || calendarUI.lastSideKey !== sideKey);
    calendarUI.lastSideKey = sideKey;

    if (totalCount === 0) {
      const upcoming = findNextAgendasAfter(iso, 3);
      bodyEl.innerHTML = `
        <div class="cal-empty-state">
          <p class="cal-empty-msg">Tidak ada agenda tryout atau milestone pada tanggal ini.</p>
          ${upcoming.length ? `
            <span class="cal-upcoming-title">3 Agenda Terdekat Berikutnya</span>
            <div class="cal-upcoming-list">
              ${upcoming.map((item, idx) => `
                <button class="cal-upcoming-btn${shouldAnimate ? ' stagger-item' : ''}"${shouldAnimate ? ` style="--stagger-i:${idx}"` : ''} type="button" data-jump-date="${item.date}">
                  <div>
                    <strong>${escapeHtml(item.label)}</strong>
                    <small>${window.PiraPlanner.formatDate(item.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${item.kind}</small>
                  </div>
                  <span class="cal-upcoming-arrow" aria-hidden="true">→</span>
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
      bodyEl.querySelectorAll('[data-jump-date]').forEach((btn) => {
        btn.addEventListener('click', () => jumpCalendarToDate(btn.dataset.jumpDate));
      });
      return;
    }

    const parts = [];

    if (isExamDay) {
      parts.push(`
        <article class="cal-agenda-card is-exam">
          <div class="cal-agenda-meta"><span>SESI UJIAN PRIBADI</span><span class="status status-success">Hari UTBK</span></div>
          <h4>Hari Pelaksanaan UTBK-SNBT 2027</h4>
          <p class="cal-agenda-desc">Tanggal sesi yang kamu pilih di Planner. Pastikan kartu peserta, identitas, dan lokasi sudah dicek sejak H-1.</p>
        </article>
      `);
    }

    milestones.forEach((m) => {
      const done = Boolean(state.milestones[m.id]);
      parts.push(`
        <article class="cal-agenda-card is-milestone">
          <div class="cal-agenda-meta"><span>SNPMB 2027</span><span class="status status-warning">Milestone Resmi</span></div>
          <h4>${m.title}</h4>
          <p class="cal-agenda-desc">${m.detail}</p>
          <div class="cal-agenda-actions">
            <label class="cal-milestone-check">
              <input type="checkbox" data-cal-milestone="${m.id}" ${done ? 'checked' : ''}>
              <span>${done ? 'Sudah selesai' : 'Tandai selesai'}</span>
            </label>
          </div>
        </article>
      `);
    });

    tryouts.forEach((event) => {
      const meta = getTryoutStatusMeta(event, today);
      const joined = Boolean(state.joinedTryouts && state.joinedTryouts[event.id]);
      const extUrl = event.url ? safeExternal(event.url) : '#';
      const dateStr = event.dateLabel || (event.start === event.end
        ? window.PiraPlanner.formatDate(event.start, { day: 'numeric', month: 'short', year: 'numeric' })
        : `${window.PiraPlanner.formatDate(event.start, { day: 'numeric', month: 'short', year: 'numeric' })} – ${window.PiraPlanner.formatDate(event.end, { day: 'numeric', month: 'short', year: 'numeric' })}`);
      parts.push(`
        <article class="cal-agenda-card ${joined ? 'is-joined' : ''}">
          <div class="cal-agenda-meta"><span>${escapeHtml(event.provider)}${event.isCustom ? '<span class="cal-custom-badge">Custom</span>' : ''}</span><span class="status ${meta.badgeClass}">${meta.statusText}</span></div>
          <h4>${escapeHtml(event.title)}</h4>
          <p class="cal-agenda-date">${escapeHtml(dateStr)}</p>
          ${event.detail ? `<p class="cal-agenda-desc">${escapeHtml(event.detail)}</p>` : ''}
          <div class="cal-agenda-actions">
            <button class="cal-join-btn ${joined ? 'is-joined' : ''}" type="button" data-join-tryout="${escapeHtml(event.id)}" aria-pressed="${joined}">
              ${joined ? '✓ Ditandai Ikut' : '+ Tandai Ikut'}
            </button>
            <div class="cal-agenda-right-actions">
              ${extUrl !== '#' ? `<a class="text-link" href="${extUrl}" target="_blank" rel="noopener">Penyelenggara ↗</a>` : ''}
              <button class="crud-icon-edit crud-icon-delete-sm" type="button" data-edit-tryout="${escapeHtml(event.id)}" aria-label="Edit ${escapeHtml(event.title)}" title="Edit jadwal tryout ini">${PENCIL_SVG}</button>
              <button class="crud-icon-delete crud-icon-delete-sm" type="button" data-delete-tryout="${escapeHtml(event.id)}" aria-label="Hapus ${escapeHtml(event.title)}" title="Hapus jadwal tryout ini">${TRASH_SVG}</button>
            </div>
          </div>
        </article>
      `);
    });

    bodyEl.innerHTML = parts.join('');
    if (shouldAnimate) {
      bodyEl.querySelectorAll('.cal-agenda-card').forEach((card, idx) => {
        card.classList.add('stagger-item');
        card.style.setProperty('--stagger-i', String(idx));
      });
    }

    bodyEl.querySelectorAll('[data-join-tryout]').forEach((btn) => {
      btn.addEventListener('click', () => toggleJoinTryout(btn.dataset.joinTryout));
    });

    bodyEl.querySelectorAll('[data-edit-tryout]').forEach((btn) => {
      btn.addEventListener('click', () => startEditTryout(btn.dataset.editTryout));
    });
    bodyEl.querySelectorAll('[data-delete-tryout]').forEach((btn) => {
      btn.addEventListener('click', () => deleteTryout(btn.dataset.deleteTryout));
    });

    bodyEl.querySelectorAll('[data-cal-milestone]').forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        state.milestones[checkbox.dataset.calMilestone] = checkbox.checked;
        window.PiraStorage.save();
        renderMilestones();
        renderCalendarSidePanel();
      });
    });
  }

  function renderTryoutCalendar() {
    const grid = document.getElementById('calDaysGrid');
    const monthLabel = document.getElementById('calMonthLabel');
    if (!grid || !monthLabel) return;

    const today = window.PiraPlanner.toISO(new Date());
    const state = window.PiraStorage.getState();

    if (!calendarUI.selectedDate) {
      calendarUI.selectedDate = today >= window.PiraData.startDate ? today : window.PiraData.startDate;
      const dt = parseISO(calendarUI.selectedDate);
      calendarUI.viewYear = dt.getFullYear();
      calendarUI.viewMonth = dt.getMonth();
    }

    const firstDayOfMonth = new Date(calendarUI.viewYear, calendarUI.viewMonth, 1, 12, 0, 0);
    monthLabel.textContent = firstDayOfMonth.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

    // Monday-first grid offset (Sen=0 .. Min=6)
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(calendarUI.viewYear, calendarUI.viewMonth + 1, 0).getDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    const cellsHtml = [];
    for (let i = 0; i < totalCells; i += 1) {
      const cellDate = new Date(calendarUI.viewYear, calendarUI.viewMonth, 1 - startOffset + i, 12, 0, 0);
      const iso = getISOFromYMD(cellDate.getFullYear(), cellDate.getMonth(), cellDate.getDate());
      const isOutside = cellDate.getMonth() !== calendarUI.viewMonth;
      const isToday = iso === today;
      const isSelected = iso === calendarUI.selectedDate;
      const { tryouts, milestones, isExamDay } = getAgendasForDate(iso);

      const hasScheduled = tryouts.some((e) => e.status !== 'recurring' && e.status !== 'tentative');
      const hasRecurring = tryouts.some((e) => e.status === 'recurring');
      const hasTentative = tryouts.some((e) => e.status === 'tentative');
      const hasMilestone = milestones.length > 0;
      const hasJoined = tryouts.some((e) => state.joinedTryouts && state.joinedTryouts[e.id]);

      const dots = [];
      if (hasScheduled) dots.push('<i class="cal-dot dot-scheduled" title="Tryout terjadwal"></i>');
      if (hasRecurring) dots.push('<i class="cal-dot dot-recurring" title="Tryout mingguan"></i>');
      if (hasTentative) dots.push('<i class="cal-dot dot-tentative" title="Tryout tentatif"></i>');
      if (hasMilestone) dots.push('<i class="cal-dot dot-milestone" title="Milestone SNPMB"></i>');

      const classes = [
        'cal-day-cell',
        isOutside ? 'is-outside' : '',
        isToday ? 'is-today' : '',
        isSelected ? 'is-selected' : '',
        isExamDay ? 'is-exam-day' : ''
      ].filter(Boolean).join(' ');

      const ariaCount = tryouts.length + milestones.length + (isExamDay ? 1 : 0);
      cellsHtml.push(`
        <button class="${classes}" type="button" role="gridcell" data-cal-date="${iso}"
          tabindex="${isSelected ? '0' : '-1'}"
          aria-selected="${isSelected}"
          aria-label="${window.PiraPlanner.formatDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${ariaCount ? `, ${ariaCount} agenda` : ''}">
          ${hasJoined ? '<span class="cal-joined-mark" aria-hidden="true">✓</span>' : ''}
          <span class="cal-day-num">${cellDate.getDate()}</span>
          ${isExamDay ? '<span class="cal-exam-tag">UTBK</span>' : `<span class="cal-dots" aria-hidden="true">${dots.join('')}</span>`}
        </button>
      `);
    }

    grid.innerHTML = cellsHtml.join('');
    const monthKey = `${calendarUI.viewYear}-${calendarUI.viewMonth}`;
    if (calendarUI.lastMonthKey && calendarUI.lastMonthKey !== monthKey && !prefersReducedMotion()) {
      grid.classList.remove('is-month-entering');
      void grid.offsetWidth;
      grid.classList.add('is-month-entering');
    }
    calendarUI.lastMonthKey = monthKey;

    grid.querySelectorAll('[data-cal-date]').forEach((cell) => {
      cell.addEventListener('click', () => {
        const clickedIso = cell.dataset.calDate;
        const dt = parseISO(clickedIso);
        calendarUI.selectedDate = clickedIso;
        if (dt.getMonth() !== calendarUI.viewMonth || dt.getFullYear() !== calendarUI.viewYear) {
          calendarUI.viewYear = dt.getFullYear();
          calendarUI.viewMonth = dt.getMonth();
        }
        renderTryoutCalendar();
      });

      cell.addEventListener('keydown', (event) => {
        const deltaMap = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
        if (!(event.key in deltaMap)) return;
        event.preventDefault();
        const nextIso = window.PiraPlanner.addDays(cell.dataset.calDate, deltaMap[event.key]);
        jumpCalendarToDate(nextIso);
        const target = grid.querySelector(`[data-cal-date="${nextIso}"]`);
        if (target) target.focus();
      });
    });

    renderCalendarSidePanel();
  }

  function renderTryouts() {
    const today = window.PiraPlanner.toISO(new Date());
    const state = window.PiraStorage.getState();
    const filtered = getFilteredTryouts();
    const active = filtered.filter((event) => event.end >= today || event.status === 'recurring');
    const list = document.getElementById('tryoutList');

    list.innerHTML = active.length
      ? active.map((event) => {
        const meta = getTryoutStatusMeta(event, today);
        const joined = Boolean(state.joinedTryouts && state.joinedTryouts[event.id]);
        const extUrl = event.url ? safeExternal(event.url) : '#';
        const dateStr = event.dateLabel || (event.start === event.end
          ? window.PiraPlanner.formatDate(event.start, { day: 'numeric', month: 'short', year: 'numeric' })
          : `${window.PiraPlanner.formatDate(event.start, { day: 'numeric', month: 'short', year: 'numeric' })} – ${window.PiraPlanner.formatDate(event.end, { day: 'numeric', month: 'short', year: 'numeric' })}`);
        return `<article class="event-card ${meta.expired ? 'is-expired' : ''}">
          <div class="event-meta"><span>${escapeHtml(event.provider)}${event.isCustom ? '<span class="cal-custom-badge">Custom</span>' : ''}</span><span class="status ${meta.badgeClass}">${meta.statusText}</span></div>
          <h3>${escapeHtml(event.title)}</h3>
          <p class="event-date">${escapeHtml(dateStr)}</p>
          <p>${escapeHtml(event.detail || 'Jadwal tryout tambahan.')}</p>
          <div class="event-card-foot">
            <button class="cal-join-btn ${joined ? 'is-joined' : ''}" type="button" data-list-join="${escapeHtml(event.id)}" aria-pressed="${joined}">${joined ? '✓ Ikut' : '+ Tandai Ikut'}</button>
            <div class="cal-agenda-right-actions">
              ${extUrl !== '#' ? `<a class="text-link" href="${extUrl}" target="_blank" rel="noopener">Penyelenggara ↗</a>` : ''}
              <button class="crud-icon-edit crud-icon-delete-sm" type="button" data-list-edit-tryout="${escapeHtml(event.id)}" aria-label="Edit ${escapeHtml(event.title)}" title="Edit jadwal tryout ini">${PENCIL_SVG}</button>
              <button class="crud-icon-delete crud-icon-delete-sm" type="button" data-list-delete-tryout="${escapeHtml(event.id)}" aria-label="Hapus ${escapeHtml(event.title)}" title="Hapus jadwal tryout ini">${TRASH_SVG}</button>
            </div>
          </div>
        </article>`;
      }).join('')
      : '<p class="muted">Tidak ada tryout aktif untuk filter ini.</p>';

    list.querySelectorAll('[data-list-join]').forEach((btn) => {
      btn.addEventListener('click', () => toggleJoinTryout(btn.dataset.listJoin));
    });
    list.querySelectorAll('[data-list-edit-tryout]').forEach((btn) => {
      btn.addEventListener('click', () => startEditTryout(btn.dataset.listEditTryout));
    });
    list.querySelectorAll('[data-list-delete-tryout]').forEach((btn) => {
      btn.addEventListener('click', () => deleteTryout(btn.dataset.listDeleteTryout));
    });

    document.getElementById('tryoutCheckedDate').textContent = `Status dihitung dari tanggal perangkat (${window.PiraPlanner.formatDate(today, { day: 'numeric', month: 'long', year: 'numeric' })}). Informasi jadwal terakhir ditinjau 27 Desember 2026 dan dapat berubah; konfirmasi lagi di situs penyelenggara.`;

    renderProviderFilters();
    renderTryoutCalendar();
  }

  function attachCalendarControls() {
    const prevBtn = document.getElementById('calPrevMonth');
    const nextBtn = document.getElementById('calNextMonth');
    const todayBtn = document.getElementById('calTodayBtn');
    const examBtn = document.getElementById('calExamMonthBtn');
    const milestoneToggle = document.getElementById('calShowMilestones');
    const viewCalBtn = document.getElementById('calViewCalendarBtn');
    const viewListBtn = document.getElementById('calViewListBtn');
    const calView = document.getElementById('calCalendarView');
    const listView = document.getElementById('calListView');
    const monthNav = document.getElementById('calMonthNav');

    const syncView = () => {
      const isCal = calendarUI.view === 'calendar';
      if (calView) calView.hidden = !isCal;
      if (listView) listView.hidden = isCal;
      if (monthNav) monthNav.hidden = !isCal;
      if (viewCalBtn) {
        viewCalBtn.classList.toggle('is-active', isCal);
        viewCalBtn.setAttribute('aria-pressed', String(isCal));
      }
      if (viewListBtn) {
        viewListBtn.classList.toggle('is-active', !isCal);
        viewListBtn.setAttribute('aria-pressed', String(!isCal));
      }
    };

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        calendarUI.viewMonth -= 1;
        if (calendarUI.viewMonth < 0) {
          calendarUI.viewMonth = 11;
          calendarUI.viewYear -= 1;
        }
        renderTryoutCalendar();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        calendarUI.viewMonth += 1;
        if (calendarUI.viewMonth > 11) {
          calendarUI.viewMonth = 0;
          calendarUI.viewYear += 1;
        }
        renderTryoutCalendar();
      });
    }

    if (todayBtn) {
      todayBtn.addEventListener('click', () => {
        jumpCalendarToDate(window.PiraPlanner.toISO(new Date()));
      });
    }

    if (examBtn) {
      examBtn.addEventListener('click', () => {
        const state = window.PiraStorage.getState();
        jumpCalendarToDate(state.examDate || '2027-04-20');
      });
    }

    if (milestoneToggle) {
      milestoneToggle.addEventListener('change', () => {
        calendarUI.showMilestones = milestoneToggle.checked;
        renderTryoutCalendar();
      });
    }

    if (viewCalBtn) {
      viewCalBtn.addEventListener('click', () => {
        calendarUI.view = 'calendar';
        syncView();
      });
    }

    if (viewListBtn) {
      viewListBtn.addEventListener('click', () => {
        calendarUI.view = 'list';
        syncView();
      });
    }

    const restoreTryoutsBtn = document.getElementById('restoreTryoutsBtn');
    if (restoreTryoutsBtn) restoreTryoutsBtn.addEventListener('click', restoreHiddenTryouts);

    const calAddPanel = document.getElementById('calAddPanel');
    const toggleAddBtn = document.getElementById('toggleAddTryoutBtn');
    const closeAddBtn = document.getElementById('closeAddTryoutBtn');
    const cancelAddBtn = document.getElementById('cancelAddTryoutBtn');
    const calAddForm = document.getElementById('calAddForm');
    if (calAddPanel && toggleAddBtn && calAddForm) {
      setCalAddPanelOpen = bindCollapsiblePanel({
        panel: calAddPanel,
        toggleBtn: toggleAddBtn,
        closeBtn: closeAddBtn,
        cancelBtn: cancelAddBtn,
        form: calAddForm,
        focusEl: document.getElementById('calAddTitle'),
        onOpen: () => {
          const startInput = document.getElementById('calAddStart');
          if (!editingTryoutId && startInput && !startInput.value) {
            startInput.value = calendarUI.selectedDate || window.PiraPlanner.toISO(new Date());
          }
        },
        onClose: () => {
          if (editingTryoutId) resetTryoutEditMode();
        }
      });

      calAddForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const title = (document.getElementById('calAddTitle').value || '').trim();
        const provider = (document.getElementById('calAddProvider').value || '').trim();
        const start = (document.getElementById('calAddStart').value || '').trim();
        const endRaw = (document.getElementById('calAddEnd').value || '').trim();
        const end = endRaw || start;
        const status = (document.getElementById('calAddStatus').value || 'scheduled').trim();
        const url = (document.getElementById('calAddUrl').value || '').trim();
        const detail = (document.getElementById('calAddDetail').value || '').trim();

        if (!title || !provider || !/^20\d\d-\d\d-\d\d$/.test(start)) {
          notify('Judul tryout, penyelenggara, dan tanggal mulai wajib diisi.', 'error');
          return;
        }
        if (!/^20\d\d-\d\d-\d\d$/.test(end) || end < start) {
          notify('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.', 'error');
          return;
        }
        if (url && !/^https:\/\//i.test(url)) {
          notify('Tautan penyelenggara harus diawali https://', 'error');
          return;
        }

        const state = window.PiraStorage.getState();
        if (!Array.isArray(state.customTryouts)) state.customTryouts = [];
        if (!state.tryoutOverrides || typeof state.tryoutOverrides !== 'object' || Array.isArray(state.tryoutOverrides)) {
          state.tryoutOverrides = {};
        }

        if (editingTryoutId) {
          const targetId = editingTryoutId;
          const customIdx = state.customTryouts.findIndex((item) => item.id === targetId);
          if (customIdx !== -1) {
            state.customTryouts[customIdx] = {
              ...state.customTryouts[customIdx],
              id: targetId,
              provider,
              title,
              start,
              end,
              status,
              url: url || '',
              detail: detail || 'Jadwal tryout tambahan pribadi.',
              isCustom: true
            };
          } else {
            state.tryoutOverrides[targetId] = {
              id: targetId,
              provider,
              title,
              start,
              end,
              status,
              url: url || '',
              detail: detail || 'Jadwal tryout diperbarui.'
            };
          }

          window.PiraStorage.save();
          resetTryoutEditMode();
          if (setCalAddPanelOpen) setCalAddPanelOpen(false);
          calendarUI.provider = 'Semua';
          jumpCalendarToDate(start);
          renderTryouts();
          renderDashboard();
          renderLocalDataSummary();
          notify('Jadwal tryout berhasil diperbarui.', 'success');
          return;
        }

        const newTryout = {
          id: `custom-to-${Date.now()}`,
          provider,
          title,
          start,
          end,
          status,
          url: url || '',
          detail: detail || 'Jadwal tryout tambahan pribadi.',
          isCustom: true
        };

        state.customTryouts.unshift(newTryout);
        window.PiraStorage.save();

        calAddForm.reset();
        if (setCalAddPanelOpen) setCalAddPanelOpen(false);
        calendarUI.provider = 'Semua';
        jumpCalendarToDate(start);
        renderTryouts();
        renderDashboard();
        renderLocalDataSummary();
        notify(`"${newTryout.title}" ditambahkan ke TO Calendar!`, 'success');
      });
    }

    syncView();
  }

  let activeLibraryGroup = 'Semua';
  const libOembedCache = new Map();

  const LIBRARY_SVGS = {
    ytIcon: '<svg class="resource-cta-yt" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.52A3.01 3.01 0 0 0 .5 6.2C0 8.08 0 12 0 12s0 3.92.5 5.8a3.01 3.01 0 0 0 2.12 2.13c1.88.52 9.38.52 9.38.52s7.5 0 9.38-.52a3.01 3.01 0 0 0 2.12-2.13C24 15.92 24 12 24 12s0-3.92-.5-5.8ZM9.6 15.57V8.43L15.84 12 9.6 15.57Z"/></svg>',
    playTriangle: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.53.85l10.8-6.86a1 1 0 0 0 0-1.7L9.53 4.29A1 1 0 0 0 8 5.14Z"/></svg>',
    badgeVideo: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7-11-7Z"/></svg>',
    badgePlaylist: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M3 6h14v2H3V6Zm0 5h14v2H3v-2Zm0 5h10v2H3v-2Zm13 0v5l5-2.5L16 16Z"/></svg>',
    playlistBig: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3 6h14v2H3V6Zm0 5h14v2H3v-2Zm0 5h10v2H3v-2Zm13 0v5l5-2.5L16 16Z"/></svg>',
    badgeChannel: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="14" rx="2.5"/><path d="m8 2 4 4 4-4"/></svg>',
    verified: '<svg class="yt-verified-icon" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm-1.1 14.2-3.6-3.6 1.4-1.4 2.2 2.2 4.8-4.8 1.4 1.4-6.2 6.2Z"/></svg>',
    externalArrow: '<svg class="resource-cta-arrow" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>',
    linkIcon: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l2.83-2.83a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.54-.54l-2.83 2.83a5 5 0 0 0 7.07 7.07l1.5-1.5"/></svg>'
  };

  function getResourceKey(resource) {
    return resource.id || `${resource.subject}::${resource.url}`;
  }

  function getAllLibraryResources() {
    const state = window.PiraStorage.getState();
    const hidden = new Set(Array.isArray(state.hiddenLibrary) ? state.hiddenLibrary : []);
    const custom = Array.isArray(state.customLibrary) ? state.customLibrary : [];
    const base = window.PiraData.learningResources.filter((r) => !hidden.has(getResourceKey(r)));
    return [...custom, ...base];
  }

  function extractYouTubeId(url) {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      if (host === 'youtu.be') {
        const id = parsed.pathname.replace(/^\//, '').split('/')[0];
        return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (host.includes('youtube.com')) {
        const v = parsed.searchParams.get('v');
        if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
        const m = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
        if (m) return m[1];
      }
    } catch (error) {
      return null;
    }
    return null;
  }

  function validateLibraryYouTubeUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!/^https:\/\//i.test(trimmed)) {
      throw new Error('URL materi harus diawali https:// dan berasal dari YouTube.');
    }
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch (error) {
      throw new Error('Format URL YouTube tidak valid.');
    }
    const host = parsed.hostname.toLowerCase();
    const allowedHosts = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'];
    if (!allowedHosts.includes(host)) {
      throw new Error('Hanya tautan domain YouTube (youtube.com, music.youtube.com, youtu.be) yang didukung.');
    }
    const videoId = extractYouTubeId(trimmed);
    const listId = parsed.searchParams.get('list');
    let detectedKind = 'Video pembahasan';
    if (parsed.pathname.startsWith('/playlist') || (!videoId && listId)) detectedKind = 'Playlist';
    else if (/\/(@|channel\/|c\/|user\/)/.test(parsed.pathname)) detectedKind = 'Kanal';
    return { url: trimmed, videoId, kind: detectedKind };
  }

  function extractYouTubeHandle(url) {
    const match = String(url || '').match(/\/(@[A-Za-z0-9._-]+)/);
    return match ? match[1] : null;
  }

  function getInitials(label, fallback) {
    const words = String(label || '').trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase();
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return fallback || 'YT';
  }

  function getResourceTypeMeta(resource) {
    const url = resource.url || '';
    const kindLower = (resource.kind || '').toLowerCase();
    if (/\/playlist\?list=/.test(url) || kindLower === 'playlist') {
      return { kind: 'playlist', badgeLabel: 'Playlist', badgeIcon: LIBRARY_SVGS.badgePlaylist, ctaLabel: 'Buka Playlist' };
    }
    if (/\/(@|channel\/|c\/)/.test(url) || kindLower.includes('kanal')) {
      const isOfficial = kindLower.includes('resmi');
      return { kind: 'channel', isOfficial, badgeLabel: isOfficial ? 'Kanal Resmi' : 'Kanal', badgeIcon: LIBRARY_SVGS.badgeChannel, ctaLabel: 'Buka Kanal' };
    }
    return { kind: 'video', badgeLabel: 'Video', badgeIcon: LIBRARY_SVGS.badgeVideo, ctaLabel: 'Tonton Video' };
  }

  async function fetchLibraryOembedThumb(resource) {
    const key = getResourceKey(resource);
    if (libOembedCache.has(key)) return libOembedCache.get(key);
    try {
      const resp = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(resource.url)}&format=json`);
      if (!resp.ok) return null;
      const data = await resp.json();
      if (data && typeof data.thumbnail_url === 'string' && /^https:\/\//.test(data.thumbnail_url)) {
        libOembedCache.set(key, data.thumbnail_url);
        if (resource.isCustom) {
          const state = window.PiraStorage.getState();
          const found = (state.customLibrary || []).find((item) => item.id === resource.id);
          if (found && !found.thumbnail) {
            found.thumbnail = data.thumbnail_url;
            window.PiraStorage.save();
          }
        }
        return data.thumbnail_url;
      }
    } catch (error) {
      return null;
    }
    return null;
  }

  function buildRichMediaFallback(resource, subject, meta) {
    const topics = (subject && Array.isArray(subject.topics)) ? subject.topics : [];

    if (meta.kind === 'channel') {
      const handle = extractYouTubeHandle(resource.url) || `@${resource.subject.toLowerCase()}`;
      const channelName = resource.channel || resource.title;
      const initials = getInitials(channelName, resource.subject);
      const chips = topics.slice(0, 2);
      return `
        <div class="yt-preview-channel">
          <div class="yt-ch-banner"></div>
          <div class="yt-ch-content">
            <div class="yt-ch-avatar" aria-hidden="true">${escapeHtml(initials)}</div>
            <div class="yt-ch-info">
              <strong class="yt-ch-name">${escapeHtml(channelName)}${meta.isOfficial ? LIBRARY_SVGS.verified : ''}</strong>
              <span class="yt-ch-handle">${escapeHtml(handle)} · YouTube</span>
              <div class="yt-ch-chips">
                ${chips.map((t) => `<span>${escapeHtml(t)}</span>`).join('')}
              </div>
            </div>
          </div>
        </div>`;
    }

    if (meta.kind === 'playlist') {
      const items = topics.slice(0, 3);
      return `
        <div class="yt-preview-playlist">
          <div class="yt-pl-main">
            <span class="yt-pl-creator">${LIBRARY_SVGS.ytIcon} ${escapeHtml(resource.channel || 'YouTube Playlist')}</span>
            <strong class="yt-pl-title">${escapeHtml(subject ? subject.name : resource.title)}</strong>
            <ol class="yt-pl-tracks">
              ${items.map((t, i) => `<li><span>0${i + 1}</span><b>${escapeHtml(t)}</b></li>`).join('')}
            </ol>
          </div>
          <div class="yt-pl-rail" aria-hidden="true">
            ${LIBRARY_SVGS.playlistBig}
            <strong>PLAYLIST</strong>
            <small>${topics.length || 4} topik</small>
          </div>
        </div>`;
    }

    return `
      <div class="yt-preview-video-fallback">
        <div class="yt-vf-inner">
          <span class="yt-vf-sub">${escapeHtml(subject ? subject.name : resource.subject)}</span>
          <strong class="yt-vf-title">${escapeHtml(resource.title)}</strong>
          <span class="yt-vf-cta">${LIBRARY_SVGS.ytIcon} Putar di YouTube</span>
        </div>
      </div>`;
  }

  function updateLibraryHeaderMeta() {
    const state = window.PiraStorage.getState();
    const customCount = Array.isArray(state.customLibrary) ? state.customLibrary.length : 0;
    const hiddenCount = Array.isArray(state.hiddenLibrary) ? state.hiddenLibrary.length : 0;

    const customChip = document.getElementById('libFilterCustomChip');
    if (customChip) {
      customChip.textContent = customCount > 0 ? `Materi Saya (${customCount})` : 'Materi Saya';
    }
    const restoreBtn = document.getElementById('restoreLibraryBtn');
    const restoreLabel = document.getElementById('restoreLibraryLabel');
    if (restoreBtn) {
      restoreBtn.hidden = hiddenCount === 0;
      if (restoreLabel) restoreLabel.textContent = `Pulihkan bawaan (${hiddenCount})`;
    }
  }

  function deleteLibraryItem(resourceKey) {
    const state = window.PiraStorage.getState();
    const target = getAllLibraryResources().find((r) => getResourceKey(r) === resourceKey);
    if (!target) return;
    const msg = target.isCustom
      ? `Hapus permanen materi "${target.title}"?`
      : `Hapus "${target.title}" dari YouTube Learning Library? (Bisa dipulihkan kapan saja)`;
    if (!window.confirm(msg)) return;

    if (target.isCustom) {
      state.customLibrary = (state.customLibrary || []).filter((r) => r.id !== target.id);
    } else {
      if (!Array.isArray(state.hiddenLibrary)) state.hiddenLibrary = [];
      if (!state.hiddenLibrary.includes(resourceKey)) state.hiddenLibrary.push(resourceKey);
    }
    window.PiraStorage.save();
    renderLibrary();
    renderLocalDataSummary();
    notify(target.isCustom ? 'Materi custom dihapus.' : 'Materi bawaan disembunyikan dari daftar.', 'info');
  }

  function restoreHiddenLibrary() {
    const state = window.PiraStorage.getState();
    if (!Array.isArray(state.hiddenLibrary) || !state.hiddenLibrary.length) return;
    state.hiddenLibrary = [];
    window.PiraStorage.save();
    renderLibrary();
    renderLocalDataSummary();
    notify('Semua materi bawaan Learning Library berhasil dipulihkan.', 'success');
  }

  function renderLibrary() {
    const container = document.getElementById('learningLibrary');
    if (!container) return;
    updateLibraryHeaderMeta();

    const subjects = Object.fromEntries(window.PiraData.subjects.map((subject) => [subject.id, subject]));
    const allResources = getAllLibraryResources();
    const filtered = allResources.filter((resource) => {
      if (activeLibraryGroup === 'Semua') return true;
      if (activeLibraryGroup === 'Custom') return Boolean(resource.isCustom);
      const subject = subjects[resource.subject];
      return subject && subject.group === activeLibraryGroup;
    });

    if (!filtered.length) {
      const emptyMsg = activeLibraryGroup === 'Custom'
        ? 'Belum ada materi buatan sendiri. Klik tombol "+ Tambah Materi" untuk menyimpan video, playlist, atau kanal YouTube favoritmu.'
        : 'Tidak ada materi belajar pada filter ini.';
      container.innerHTML = `<div class="library-empty-state">${emptyMsg}</div>`;
      return;
    }

    container.innerHTML = filtered.map((resource, idx) => {
      const key = getResourceKey(resource);
      const subject = subjects[resource.subject];
      const href = safeExternal(resource.url);
      const videoId = resource.thumbVideoId || extractYouTubeId(href);
      const customThumb = (resource.thumbnail && /^https:\/\//.test(resource.thumbnail))
        ? resource.thumbnail
        : libOembedCache.get(key);
      const thumbSrc = customThumb || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null);
      const meta = getResourceTypeMeta(resource);
      const hasPhoto = Boolean(thumbSrc);

      const mediaContent = hasPhoto
        ? `
          <img class="resource-thumb-img" src="${escapeHtml(thumbSrc)}" loading="lazy" alt="Thumbnail ${escapeHtml(resource.title)}">
          <span class="resource-scrim" aria-hidden="true"></span>
          <span class="resource-play-btn" aria-hidden="true">${LIBRARY_SVGS.playTriangle}</span>
        `
        : buildRichMediaFallback(resource, subject, meta);

      return `
      <article class="resource-card stagger-item" style="--stagger-i:${idx}" data-lib-key="${escapeHtml(key)}">
        <a class="resource-thumb ${hasPhoto ? 'is-photo' : `is-rich-${meta.kind}`}" href="${href}" target="_blank" rel="noopener" aria-label="${meta.ctaLabel}: ${escapeHtml(resource.title)}">
          ${mediaContent}
          <div class="resource-thumb-top">
            <span class="resource-code-pill">${escapeHtml(resource.subject)}</span>
            <span class="resource-type-badge">${meta.badgeIcon}<span>${meta.badgeLabel}</span></span>
          </div>
        </a>
        <div class="resource-body">
          <h3>${escapeHtml(resource.title)}</h3>
          <small class="resource-meta">${escapeHtml(subject ? subject.name : resource.subject)} · ${escapeHtml(resource.channel || resource.kind)}${resource.isCustom ? '<span class="resource-custom-badge">Custom</span>' : ''}</small>
          <p class="resource-note">${escapeHtml(resource.note || 'Materi belajar tambahan dari YouTube.')}</p>
          <div class="resource-cta-row">
            <a class="resource-cta" href="${href}" target="_blank" rel="noopener">
              <span class="resource-cta-left">${LIBRARY_SVGS.ytIcon}<span>${meta.ctaLabel}</span></span>
              ${LIBRARY_SVGS.externalArrow}
            </a>
            <button class="crud-icon-delete" type="button" data-delete-lib="${escapeHtml(key)}" aria-label="Hapus ${escapeHtml(resource.title)}" title="${resource.isCustom ? 'Hapus materi custom ini' : 'Hapus materi ini dari daftar'}">${TRASH_SVG}</button>
          </div>
        </div>
      </article>`;
    }).join('');

    container.querySelectorAll('.resource-thumb-img').forEach((img) => {
      img.addEventListener('error', () => {
        const card = img.closest('.resource-card');
        const thumbLink = img.closest('.resource-thumb');
        if (!card || !thumbLink) return;
        const resource = allResources.find((r) => getResourceKey(r) === card.dataset.libKey);
        if (!resource) { img.remove(); return; }
        const subject = subjects[resource.subject];
        const meta = getResourceTypeMeta(resource);
        const topBar = thumbLink.querySelector('.resource-thumb-top');
        thumbLink.classList.remove('is-photo');
        thumbLink.classList.add(`is-rich-${meta.kind}`);
        thumbLink.innerHTML = buildRichMediaFallback(resource, subject, meta) + (topBar ? topBar.outerHTML : '');
      });
    });

    container.querySelectorAll('[data-delete-lib]').forEach((btn) => {
      btn.addEventListener('click', () => deleteLibraryItem(btn.dataset.deleteLib));
    });

    container.querySelectorAll('.resource-card').forEach((card) => {
      const thumbLink = card.querySelector('.resource-thumb');
      if (!thumbLink || thumbLink.querySelector('.resource-thumb-img')) return;
      const resource = allResources.find((r) => getResourceKey(r) === card.dataset.libKey);
      if (!resource || !resource.isCustom) return;
      const meta = getResourceTypeMeta(resource);
      if (meta.kind !== 'playlist') return;
      fetchLibraryOembedThumb(resource).then((thumbUrl) => {
        if (!thumbUrl || !thumbLink.isConnected) return;
        const topBar = thumbLink.querySelector('.resource-thumb-top');
        thumbLink.classList.remove('is-rich-playlist');
        thumbLink.classList.add('is-photo');
        thumbLink.innerHTML = `
          <img class="resource-thumb-img" src="${escapeHtml(thumbUrl)}" loading="lazy" alt="Thumbnail ${escapeHtml(resource.title)}">
          <span class="resource-scrim" aria-hidden="true"></span>
          <span class="resource-play-btn" aria-hidden="true">${LIBRARY_SVGS.playTriangle}</span>
          ${topBar ? topBar.outerHTML : ''}`;
      });
    });
  }

  function attachLibraryFilters() {
    const bar = document.getElementById('libraryFilters');
    if (bar) {
      bar.querySelectorAll('[data-lib-group]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeLibraryGroup = btn.dataset.libGroup;
          bar.querySelectorAll('[data-lib-group]').forEach((chip) => {
            const active = chip === btn;
            chip.classList.toggle('is-active', active);
            chip.setAttribute('aria-pressed', String(active));
          });
          renderLibrary();
        });
      });
    }

    const restoreBtn = document.getElementById('restoreLibraryBtn');
    if (restoreBtn) restoreBtn.addEventListener('click', restoreHiddenLibrary);

    const subjectSelect = document.getElementById('libAddSubject');
    if (subjectSelect) {
      subjectSelect.innerHTML = window.PiraData.subjects
        .map((subject) => `<option value="${subject.id}">${subject.id} · ${subject.name}</option>`).join('');
    }

    const panel = document.getElementById('libAddPanel');
    const toggleBtn = document.getElementById('toggleAddLibraryBtn');
    const closeBtn = document.getElementById('closeAddLibraryBtn');
    const cancelBtn = document.getElementById('cancelAddLibraryBtn');
    const form = document.getElementById('libAddForm');
    if (panel && toggleBtn && form) {
      const setOpen = bindCollapsiblePanel({
        panel,
        toggleBtn,
        closeBtn,
        cancelBtn,
        form,
        focusEl: document.getElementById('libAddUrl')
      });

      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const rawUrl = (document.getElementById('libAddUrl').value || '').trim();
        const title = (document.getElementById('libAddTitle').value || '').trim();
        const subject = (document.getElementById('libAddSubject').value || '').trim();
        const channel = (document.getElementById('libAddChannel').value || '').trim();
        const note = (document.getElementById('libAddNote').value || '').trim();

        if (!rawUrl || !title || !subject) {
          notify('URL YouTube, judul materi, dan subtes wajib diisi.', 'error');
          return;
        }

        let parsed;
        try {
          parsed = validateLibraryYouTubeUrl(rawUrl);
        } catch (error) {
          notify(error.message, 'error');
          return;
        }

        const newResource = {
          id: `custom-lib-${Date.now()}`,
          subject,
          title,
          channel: channel || parsed.kind,
          kind: parsed.kind,
          url: parsed.url,
          thumbVideoId: parsed.videoId || null,
          note: note || 'Materi belajar pilihan sendiri.',
          isCustom: true
        };

        const state = window.PiraStorage.getState();
        if (!Array.isArray(state.customLibrary)) state.customLibrary = [];
        state.customLibrary.unshift(newResource);
        window.PiraStorage.save();

        form.reset();
        setOpen(false);
        activeLibraryGroup = 'Semua';
        if (bar) {
          bar.querySelectorAll('[data-lib-group]').forEach((chip) => {
            const active = chip.dataset.libGroup === 'Semua';
            chip.classList.toggle('is-active', active);
            chip.setAttribute('aria-pressed', String(active));
          });
        }
        renderLibrary();
        renderLocalDataSummary();
        notify(`"${newResource.title}" ditambahkan ke Learning Library!`, 'success');
      });
    }
  }

  function renderSources() {
    document.getElementById('sourceList').innerHTML = window.PiraSources.map((source) => `
      <li>
        <a class="source-chip-link" href="${safeExternal(source.url)}" target="_blank" rel="noopener">
          ${LIBRARY_SVGS.linkIcon}
          <span>${source.label}</span>
          ${LIBRARY_SVGS.externalArrow}
        </a>
      </li>`).join('');
  }

  function getNearestTryoutReminder(state, today) {
    const all = getAllTryouts().filter((event) => event.end >= today);
    if (!all.length) return null;
    const joinedMap = (state.joinedTryouts && typeof state.joinedTryouts === 'object') ? state.joinedTryouts : {};
    const joinedList = all.filter((event) => Boolean(joinedMap[event.id]));
    const pool = joinedList.length ? joinedList : all;
    const pick = pool.slice().sort((a, b) => {
      const da = a.start >= today ? a.start : today;
      const db = b.start >= today ? b.start : today;
      return da.localeCompare(db);
    })[0];
    if (!pick) return null;
    const targetDate = pick.start >= today ? pick.start : pick.end;
    const dateLabel = window.PiraPlanner.formatDate(targetDate, { day: 'numeric', month: 'short' });
    const prefix = joinedList.length ? 'Tryout diikuti' : 'Tryout terdekat';
    return `${prefix}: ${pick.title} (${dateLabel})`;
  }

  function renderQuoteMarquee(state, today, difference, doneCount) {
    const primaryEl = document.getElementById('dailyQuote');
    const cloneEl = document.getElementById('dailyQuoteClone');
    const trackEl = document.getElementById('dailyQuoteTrack');
    if (!primaryEl) return;

    const quoteIndex = Math.floor(Date.now() / 86400000) % quotes.length;
    const items = [];

    // 1. Quote Harian + 2 quote penyemangat tambahan
    items.push(quotes[quoteIndex]);
    items.push(quotes[(quoteIndex + 1) % quotes.length]);

    // 2. Pengingat Target Checklist Harian
    items.push(
      doneCount >= 3
        ? 'Checklist harian 3/3 tuntas, keren banget konsistensinya'
        : `Checklist hari ini ${doneCount}/3 selesai, yuk tuntaskan pelan pelan`
    );

    // 3. Pengingat Countdown UTBK
    items.push(`H-${difference} menuju UTBK 2027, satu sesi fokus hari ini berarti banget`);

    // 4. Pengingat Spaced Repetition (Kondisional)
    const dueReviews = (window.PiraPractice && window.PiraPractice.getDueReviews)
      ? window.PiraPractice.getDueReviews(today).length
      : 0;
    if (dueReviews > 0) {
      items.push(`Ada ${dueReviews} soal review jatuh tempo di Bank Soal, yuk evaluasi`);
    }

    // 5. Pengingat Tryout Terdekat / Diikuti (Kondisional)
    const tryoutNote = getNearestTryoutReminder(state, today);
    if (tryoutNote) {
      items.push(tryoutNote);
    }

    // 1 quote penutup tambahan agar rotasi terasa kaya
    items.push(quotes[(quoteIndex + 2) % quotes.length]);

    const tickerKey = items.join('||');
    if (trackEl && trackEl.dataset.tickerKey === tickerKey) return;

    const markup = items.map((text) => (
      `<span class="quote-ticker-item">${escapeHtml(text)}</span><span class="quote-ticker-sep" aria-hidden="true">✦</span>`
    )).join('');

    primaryEl.innerHTML = markup;
    if (cloneEl) cloneEl.innerHTML = markup;

    if (trackEl) {
      const totalChars = items.reduce((sum, text) => sum + text.length, 0);
      const durationSec = Math.max(28, Math.min(38, Math.round(totalChars * 0.088)));
      trackEl.style.setProperty('--marquee-duration', `${durationSec}s`);
      trackEl.dataset.tickerKey = tickerKey;
    }
  }

  function renderDashboard() {
    const state = window.PiraStorage.getState();
    const today = window.PiraPlanner.toISO(new Date());
    const difference = Math.max(0, Math.round((new Date(`${state.examDate}T12:00:00`) - new Date(`${today}T12:00:00`)) / 86400000));
    const focus = window.PiraPlanner.getWeekInfo(state.selectedDate);
    const doneCount = window.PiraPlanner.getTasksForDate(state.selectedDate).filter((task) => state.tasks[task.id]).length;
    renderQuoteMarquee(state, today, difference, doneCount);
    document.getElementById('heroFocus').textContent = `${focus.subject.id} · ${focus.subject.name}`;
    document.getElementById('heroFocusTopic').textContent = focus.topic;
    animateNumber(document.getElementById('dashboardDaysLeft'), difference);
    document.getElementById('dashboardExamDate').textContent = window.PiraPlanner.formatDate(state.examDate, { day: 'numeric', month: 'long', year: 'numeric' });
    const pct = Math.round((doneCount / 3) * 100);
    document.getElementById('dashboardDailyProgress').textContent = `${doneCount}/3`;
    const pctEl = document.getElementById('dashboardDailyPct');
    if (pctEl) pctEl.textContent = `${pct}%`;
    const barEl = document.getElementById('dashboardDailyBar');
    if (barEl) barEl.style.width = `${pct}%`;
    const availablePacks = 1 + Object.keys(state.questionPacks).length;
    document.getElementById('dashboardPackCount').textContent = `${availablePacks} hari`;
    const latest = state.history[state.history.length - 1];
    document.getElementById('dashboardLastResult').textContent = latest ? `${latest.correct}/${latest.total} · ${Math.round(latest.correct / latest.total * 100)}%` : 'Belum ada';
  }

  function renderLocalDataSummary() {
    const container = document.getElementById('localDataSummary');
    if (!container) return;
    const state = window.PiraStorage.getState();
    const sessionsCount = Array.isArray(state.history) ? state.history.length : 0;
    const packsCount = 1 + Object.keys(state.questionPacks || {}).length;
    const customItemsCount =
      (Array.isArray(state.customQuestions) ? state.customQuestions.length : 0) +
      (Array.isArray(state.customTryouts) ? state.customTryouts.length : 0) +
      (Array.isArray(state.customLibrary) ? state.customLibrary.length : 0) +
      (Array.isArray(state.customRadio) ? state.customRadio.length : 0);

    let sizeBytes = 0;
    try {
      const raw = localStorage.getItem(window.PiraStorage.storageKey);
      sizeBytes = raw ? new Blob([raw]).size : new Blob([JSON.stringify(state)]).size;
    } catch (error) {
      sizeBytes = new Blob([JSON.stringify(state)]).size;
    }
    const sizeKb = (sizeBytes / 1024).toFixed(1);

    let updatedLabel = 'Baru saja';
    if (state.lastUpdated) {
      const dt = new Date(state.lastUpdated);
      if (!Number.isNaN(dt.getTime())) {
        updatedLabel = dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      }
    }

    container.innerHTML = `
      <div class="local-stat-item"><span>Sesi</span><strong>${sessionsCount}</strong></div>
      <div class="local-stat-item"><span>Paket</span><strong>${packsCount}</strong></div>
      <div class="local-stat-item"><span>Item Custom</span><strong>${customItemsCount}</strong></div>
      <div class="local-stat-item"><span>Ukuran</span><strong>${sizeKb} KB</strong></div>
      <div class="local-stat-item local-stat-wide"><span>Terakhir disimpan</span><strong>${updatedLabel}</strong></div>
    `;
  }

  function buildProgressSummaryText() {
    const state = window.PiraStorage.getState();
    const today = window.PiraPlanner.toISO(new Date());
    const daysLeft = Math.max(0, Math.round((new Date(`${state.examDate}T12:00:00`) - new Date(`${today}T12:00:00`)) / 86400000));
    const tasks = window.PiraPlanner.getTasksForDate(state.selectedDate);
    const doneTasks = tasks.filter((t) => state.tasks[t.id]).length;
    const stats = window.PiraAnalytics.collectSubjectStats(state.history || []);
    const allCorrect = Object.values(stats).reduce((sum, item) => sum + item.correct, 0);
    const allTotal = Object.values(stats).reduce((sum, item) => sum + item.total, 0);
    const acc = allTotal ? `${Math.round((allCorrect / allTotal) * 100)}% (${allCorrect}/${allTotal})` : 'Belum ada data';
    return [
      'Ringkasan Progres — Pira OTW Itebeh (UTBK 2027)',
      `• Countdown UTBK: H-${daysLeft} (${window.PiraPlanner.formatDate(state.examDate, { day: 'numeric', month: 'long', year: 'numeric' })})`,
      `• Checklist (${state.selectedDate}): ${doneTasks}/${tasks.length} tugas selesai`,
      `• Sesi latihan tercatat: ${(state.history || []).length} sesi`,
      `• Akurasi keseluruhan: ${acc}`,
      `• Paket soal tersimpan: ${1 + Object.keys(state.questionPacks || {}).length} hari`
    ].join('\n');
  }

  function refreshDashboard() {
    renderDashboard();
    renderTryoutCalendar();
    renderLocalDataSummary();
    window.PiraAnalytics.render();
    window.PiraPractice.renderBankStatus();
    window.PiraPractice.renderReviewSummary();
  }

  function attachNavigation() {
    const menuButton = document.getElementById('menuToggle');
    const nav = document.getElementById('primaryNav');
    menuButton.addEventListener('click', () => {
      const expanded = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!expanded));
      nav.classList.toggle('is-open', !expanded);
    });
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      menuButton.setAttribute('aria-expanded', 'false');
    }));
  }

  // Tandai menu sesuai bagian yang sedang dilihat.
  function attachScrollSpy() {
    const links = [...document.querySelectorAll('#primaryNav a')];
    const update = () => {
      let current = null;
      links.forEach((link) => {
        const section = document.querySelector(link.getAttribute('href'));
        if (section && section.getBoundingClientRect().top <= 140) current = link;
      });
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = links[links.length - 1];
      links.forEach((link) => {
        link.classList.toggle('is-active', link === current);
        if (link === current) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  function attachBackup() {
    document.getElementById('exportBackupButton').addEventListener('click', () => {
      window.PiraStorage.exportState();
      notify('Backup progres diunduh.', 'success');
    });
    document.getElementById('importBackupInput').addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const payload = JSON.parse(await file.text());
        if (!window.confirm('Impor backup akan mengganti data lokal saat ini. Lanjutkan?')) return;
        const saved = window.PiraStorage.importBackup(payload);
        if (!saved) {
          notify('Backup dibaca, tetapi browser menolak penyimpanan. Ekspor backup atau aktifkan penyimpanan lokal sebelum memuat ulang.', 'warning');
          return;
        }
        notify('Backup berhasil dipulihkan.', 'success');
        window.location.reload();
      } catch (error) {
        notify(error.message, 'error');
      } finally {
        event.target.value = '';
      }
    });

    const copyBtn = document.getElementById('copyProgressSummaryBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const text = buildProgressSummaryText();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
          }
          notify('Ringkasan progres disalin ke clipboard.', 'success');
        } catch (error) {
          notify('Gagal menyalin ringkasan ke clipboard.', 'warning');
        }
      });
    }
  }


  let radioCloseTimer = null;
  let drawerCloseTimer = null;

  function openRadioMiniPlayer() {
    const panel = document.getElementById('radioPlayerPanel');
    const minBtn = document.getElementById('radioMinimizeBtn');
    if (!panel) return;
    if (radioCloseTimer) {
      window.clearTimeout(radioCloseTimer);
      radioCloseTimer = null;
    }
    panel.classList.add('is-open');
    panel.classList.remove('is-minimized');
    panel.setAttribute('aria-hidden', 'false');
    if (minBtn) {
      minBtn.textContent = '—';
      minBtn.setAttribute('aria-label', 'Perkecil pemutar');
    }
    if (window.PiraMascot && window.PiraMascot.onMiniPlayerChange) window.PiraMascot.onMiniPlayerChange();
  }

  function closeRadioMiniPlayer() {
    const radioPanel = document.getElementById('radioPlayerPanel');
    if (radioPanel) {
      radioPanel.classList.remove('is-open', 'is-minimized');
      radioPanel.setAttribute('aria-hidden', 'true');
    }
    if (window.PiraRadio && window.PiraRadio.stopPlayback) window.PiraRadio.stopPlayback();
    if (window.PiraMascot && window.PiraMascot.onMiniPlayerChange) window.PiraMascot.onMiniPlayerChange();
    if (radioCloseTimer) window.clearTimeout(radioCloseTimer);
    const cleanupPlayer = () => {
      const player = document.getElementById('radioPlayer');
      if (player) {
        player.innerHTML = '<div class="player-placeholder"><span>♫</span><strong>Your study soundtrack</strong><small>Pilih Putar di sini pada daftar Study Radio.</small></div>';
      }
      const now = document.getElementById('radioNowPlaying');
      if (now) now.textContent = 'Pilih playlist atau mix untuk memulai.';
      radioCloseTimer = null;
    };
    const delay = prefersReducedMotion() ? 0 : 145;
    if (delay === 0) cleanupPlayer();
    else radioCloseTimer = window.setTimeout(cleanupPlayer, delay);
  }

  function openNavigatorDrawer() {
    const panel = document.getElementById('navigatorPanel');
    const backdrop = document.getElementById('navigatorBackdrop');
    const toggleBtn = document.getElementById('toggleNavigatorBtn');
    if (!panel || !backdrop) return;
    if (drawerCloseTimer) {
      window.clearTimeout(drawerCloseTimer);
      drawerCloseTimer = null;
    }
    backdrop.hidden = false;
    window.requestAnimationFrame(() => {
      backdrop.classList.add('is-visible');
      panel.classList.add('is-open');
    });
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
  }

  function closeNavigatorDrawer() {
    const panel = document.getElementById('navigatorPanel');
    const backdrop = document.getElementById('navigatorBackdrop');
    const toggleBtn = document.getElementById('toggleNavigatorBtn');
    if (panel) panel.classList.remove('is-open');
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
    if (backdrop && !backdrop.hidden) {
      backdrop.classList.remove('is-visible');
      if (drawerCloseTimer) window.clearTimeout(drawerCloseTimer);
      const delay = prefersReducedMotion() ? 0 : 145;
      if (delay === 0) {
        backdrop.hidden = true;
      } else {
        drawerCloseTimer = window.setTimeout(() => {
          backdrop.hidden = true;
          drawerCloseTimer = null;
        }, delay);
      }
    }
  }

  function attachCompactUI() {
    // 1. Compact Floating YouTube Mini-Player Controls (Minimize preserves iframe audio; Close uses fast exit animation)
    const radioPanel = document.getElementById('radioPlayerPanel');
    const minBtn = document.getElementById('radioMinimizeBtn');
    const closeBtn = document.getElementById('radioCloseBtn');
    const expandArea = document.getElementById('radioMiniExpandArea');

    const toggleMinimize = () => {
      if (!radioPanel || !radioPanel.classList.contains('is-open')) return;
      const minimized = radioPanel.classList.toggle('is-minimized');
      if (minBtn) {
        minBtn.textContent = minimized ? '▢' : '—';
        minBtn.setAttribute('aria-label', minimized ? 'Perbesar pemutar' : 'Perkecil pemutar');
        minBtn.title = minimized ? 'Perbesar pemutar' : 'Perkecil (musik tetap jalan)';
      }
      if (window.PiraMascot && window.PiraMascot.onMiniPlayerChange) window.PiraMascot.onMiniPlayerChange();
    };

    if (minBtn) minBtn.addEventListener('click', toggleMinimize);
    if (expandArea) {
      expandArea.addEventListener('click', () => {
        if (radioPanel && radioPanel.classList.contains('is-minimized')) toggleMinimize();
      });
    }
    if (closeBtn && radioPanel) {
      closeBtn.addEventListener('click', closeRadioMiniPlayer);
    }

    // 2. Slide-over Navigator Drawer for Practice Workspace
    const toggleNav = document.getElementById('toggleNavigatorBtn');
    const closeNav = document.getElementById('closeNavigatorBtn');
    const navPanel = document.getElementById('navigatorPanel');
    const navBackdrop = document.getElementById('navigatorBackdrop');
    if (toggleNav && navPanel && navBackdrop) {
      toggleNav.addEventListener('click', () => {
        if (navPanel.classList.contains('is-open')) closeNavigatorDrawer();
        else openNavigatorDrawer();
      });
      if (closeNav) closeNav.addEventListener('click', closeNavigatorDrawer);
      navBackdrop.addEventListener('click', closeNavigatorDrawer);
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && navPanel.classList.contains('is-open')) closeNavigatorDrawer();
      });
    }
  }

  function init() {
    attachNavigation();
    attachCompactUI();
    attachCalendarControls();
    attachLibraryFilters();
    attachScrollSpy();
    attachBackup();
    renderDashboard();
    renderMilestones();
    renderTryouts();
    renderLibrary();
    renderSources();
    window.PiraPlanner.init();
    window.PiraPractice.init();
    window.PiraRadio.init();
    if (window.PiraMascot) window.PiraMascot.init();
    window.PiraAnalytics.render();
    document.getElementById('footerYear').textContent = String(new Date().getFullYear());
    const storageStatus = window.PiraStorage.save()
      ? 'Tersimpan otomatis di browser ini. Ekspor backup sebelum berganti perangkat.'
      : 'Penyimpanan browser tidak tersedia. Gunakan fitur ekspor backup.';
    document.getElementById('storageNote').textContent = storageStatus;
    renderLocalDataSummary();
  }

  window.PiraApp = { init, notify, refreshDashboard, openRadioMiniPlayer, closeRadioMiniPlayer, closeNavigatorDrawer, animateNumber, prefersReducedMotion, renderLocalDataSummary, bindCollapsiblePanel };
  document.addEventListener('DOMContentLoaded', init);
})();
