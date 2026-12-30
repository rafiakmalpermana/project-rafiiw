(function () {
  'use strict';

  let activeSortMode = 'default'; // 'default' | 'highest' | 'lowest'
  let sortBound = false;

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  }

  function percent(correct, total) {
    return total ? Math.round((correct / total) * 100) : 0;
  }

  function collectSubjectStats(history) {
    const stats = Object.fromEntries(window.PiraData.subjects.map((subject) => [subject.id, { correct: 0, total: 0, seconds: 0 }]));
    history.forEach((session) => {
      Object.entries(session.stats || session.subjectResults || {}).forEach(([subjectId, result]) => {
        if (!stats[subjectId]) return;
        stats[subjectId].correct += Number(result.correct) || 0;
        stats[subjectId].total += Number(result.total) || 0;
        stats[subjectId].seconds += Number(result.seconds) || 0;
      });
    });
    return stats;
  }

  function attachSortControls() {
    if (sortBound) return;
    const bar = document.getElementById('analyticsSortBar');
    if (!bar) return;
    sortBound = true;
    bar.querySelectorAll('[data-sort-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSortMode = btn.dataset.sortMode;
        bar.querySelectorAll('[data-sort-mode]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        render();
      });
    });
  }

  function render() {
    attachSortControls();
    const state = window.PiraStorage.getState();
    const history = state.history.slice().sort((a, b) => a.date.localeCompare(b.date));
    const stats = collectSubjectStats(history);
    const allCorrect = Object.values(stats).reduce((sum, item) => sum + item.correct, 0);
    const allTotal = Object.values(stats).reduce((sum, item) => sum + item.total, 0);
    const allSeconds = Object.values(stats).reduce((sum, item) => sum + item.seconds, 0);
    const accuracy = percent(allCorrect, allTotal);
    const avgSeconds = allTotal ? Math.round(allSeconds / allTotal) : 0;

    const accEl = document.getElementById('overallAccuracy');
    if (allTotal) {
      if (window.PiraApp && window.PiraApp.animateNumber) window.PiraApp.animateNumber(accEl, accuracy, { suffix: '%' });
      else accEl.textContent = `${accuracy}%`;
    } else {
      delete accEl.dataset.rollValue;
      accEl.textContent = '—';
    }

    // Update SVG Circular Accuracy Ring (r = 14 -> circumference = 87.9646)
    const ringEl = document.getElementById('accuracyRingFill');
    if (ringEl) {
      const circumference = 2 * Math.PI * 14;
      const offset = allTotal ? circumference * (1 - accuracy / 100) : circumference;
      ringEl.style.strokeDasharray = circumference.toFixed(2);
      ringEl.style.strokeDashoffset = offset.toFixed(2);
    }

    document.getElementById('overallAnswered').textContent = `${allTotal} soal tercatat`;
    document.getElementById('overallTime').textContent = allTotal ? `${Math.floor(avgSeconds / 60)}:${String(avgSeconds % 60).padStart(2, '0')}` : '—';
    document.getElementById('overallSessions').textContent = `${history.length} sesi`;

    const orderedSubjects = window.PiraData.subjects.slice();
    if (activeSortMode === 'highest') {
      orderedSubjects.sort((a, b) => {
        const sa = stats[a.id];
        const sb = stats[b.id];
        const pa = sa.total ? percent(sa.correct, sa.total) : -1;
        const pb = sb.total ? percent(sb.correct, sb.total) : -1;
        return pb - pa;
      });
    } else if (activeSortMode === 'lowest') {
      orderedSubjects.sort((a, b) => {
        const sa = stats[a.id];
        const sb = stats[b.id];
        const pa = sa.total ? percent(sa.correct, sa.total) : 101;
        const pb = sb.total ? percent(sb.correct, sb.total) : 101;
        return pa - pb;
      });
    }

    document.getElementById('subjectAnalytics').innerHTML = orderedSubjects.map((subject) => {
      const value = stats[subject.id];
      const score = percent(value.correct, value.total);
      const time = value.total ? Math.round(value.seconds / value.total) : 0;
      return `<div class="analytics-row">
        <div class="analytics-label"><b>${subject.id}</b><span>${subject.name}</span><strong>${value.total ? `${score}%` : '—'}</strong></div>
        <div class="meter"><span style="width:${score}%"></span></div>
        <small>${value.correct}/${value.total} benar · ${value.total ? `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')} per soal` : 'Belum ada data'}</small>
      </div>`;
    }).join('');

    const attempted = window.PiraData.subjects
      .map((subject) => ({ ...subject, ...stats[subject.id], accuracy: percent(stats[subject.id].correct, stats[subject.id].total) }))
      .filter((subject) => subject.total > 0)
      .sort((a, b) => a.accuracy - b.accuracy);
    document.getElementById('weakSubjectList').innerHTML = attempted.length
      ? attempted.slice(0, 3).map((subject) => `<div class="weak-row"><span class="weak-code">${subject.id}</span><span>${subject.name}</span><b>${subject.accuracy}%</b></div>`).join('')
      : '<p class="muted">Belum ada cukup data. Mulai satu sesi latihan untuk membangun analitik.</p>';

    const daily = new Map();
    history.forEach((entry) => {
      const items = entry.stats && Object.values(entry.stats);
      if (items && !items.length) return;
      const session = items ? { date: entry.date, correct: items.reduce((n, i) => n + i.correct, 0), total: items.reduce((n, i) => n + i.total, 0) } : entry;
      const value = daily.get(session.date) || { correct: 0, total: 0 };
      value.correct += session.correct;
      value.total += session.total;
      daily.set(session.date, value);
    });
    const recentDays = [...daily.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-7);
    document.getElementById('trendChart').innerHTML = recentDays.length
      ? recentDays.map(([date, value]) => {
        const rate = percent(value.correct, value.total);
        const label = window.PiraPlanner.formatDate(date, { day: 'numeric', month: 'short' });
        const tip = `${value.correct}/${value.total} benar`;
        return `<div class="trend-column" tabindex="0" aria-label="${label}: ${rate}% (${tip})">
          <div class="trend-bar" style="height:${Math.max(rate, 6)}%" data-tooltip="${tip}"></div>
          <b>${rate}%</b>
          <small>${label}</small>
        </div>`;
      }).join('')
      : '<p class="muted">Grafik akan muncul setelah ada sesi latihan.</p>';

    document.getElementById('historyTable').innerHTML = history.length
      ? history.slice().reverse().slice(0, 12).map((session) => `<tr>
          <td>${window.PiraPlanner.formatDate(session.date, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
          <td>${escapeHtml(session.title || (session.mode === 'simulation' ? 'Simulasi penuh' : 'Latihan'))}</td>
          <td>${session.correct}/${session.total}</td>
          <td>${percent(session.correct, session.total)}%</td>
          <td>${Math.floor(session.seconds / 60)} mnt</td>
        </tr>`).join('')
      : '<tr><td colspan="5" class="empty-cell">Belum ada riwayat. Selesaikan sesi latihan pertama.</td></tr>';
  }

  window.PiraAnalytics = { render, collectSubjectStats };
})();
