(function () {
  'use strict';

  const STORAGE_HIDE_KEY = 'pira-otw-itebeh:mascot-hidden';
  const STORAGE_WALK_KEY = 'pira-otw-itebeh:mascot-walk-enabled';
  const STORAGE_POS_KEY = 'pira-otw-itebeh:mascot-pos';
  const STORAGE_SCALE_KEY = 'pira-otw-itebeh:mascot-scale';

  const BASE_SVG_W = 84;
  const BASE_SVG_H = 92;
  const SAFE_MARGIN = 12;

  // Cycle order: M -> L -> S -> M
  const SIZE_PRESETS = [
    { label: 'M', scale: 1 },
    { label: 'L', scale: 1.25 },
    { label: 'S', scale: 0.72 }
  ];

  const firaAndRafiMessages = [
    'Semangat terus ya Fira! Langkah kecil hari ini bakal bawa kamu makin dekat ke ITB 2027 ✨',
    'Fira hebat banget udah mau mulai belajar hari ini, Rafi ikut bangga loh!',
    'Titip pesan dari Rafi buat Fira: jangan lupa minum air dulu ya biar otak makin segar ✨',
    'Fira, kalau hari ini terasa berat nggak apa apa kok, tarik napas sebentar lalu lanjut pelan pelan ya!',
    'Rafi nitip semangat penuh buat Fira! Target 70 soal hari ini pasti bisa ditaklukin!',
    'Percaya sama prosesmu ya Fira! Setiap soal yang dipahami hari ini bikin peluang ke Ganesha makin besar ★',
    'Kalau mata mulai lelah, istirahat sebentar ya Fira. Kata Rafi kesehatan kamu tetap nomor satu!',
    'Keren banget Fira, konsisten terus ya! Nanti kalau progresnya naik kabarin Rafi ya ✨',
    'Pelan pelan aja Fira, nggak harus sempurna yang penting terus maju. Rafi selalu dukung kamu OTW Itebeh 2027!',
    'Fira pasti bisa! Salah satu atau dua soal itu wajar banget, yang penting ngerti pembahasannya ya!',
    'Jangan ragu sama kemampuanmu ya Fira, setiap latihan hari ini lagi ngebentuk versi terbaikmu ★',
    'Rafi bilang Fira udah jauh lebih kuat dari yang Fira kira. Yuk lanjut satu sesi lagi!',
    'Satu soal yang Fira pahami hari ini adalah satu langkah nyata menuju impian di ITB 2027 ✨',
    'Tetap tenang dan fokus ya Fira, Rafi yakin usaha kerasmu bakal terbayar manis!'
  ];

  const rafiExclusiveMessages = [
    'Titip pesan dari Rafi buat Fira: jangan lupa minum air dulu ya biar otak makin segar ✨',
    'Fira hebat banget udah mau mulai belajar hari ini, Rafi ikut bangga loh!',
    'Rafi nitip semangat penuh buat Fira! Target 70 soal hari ini pasti bisa ditaklukin!',
    'Kalau mata mulai lelah, istirahat sebentar ya Fira. Kata Rafi kesehatan kamu tetap nomor satu!',
    'Keren banget Fira, konsisten terus ya! Nanti kalau progresnya naik kabarin Rafi ya ✨',
    'Pelan pelan aja Fira, nggak harus sempurna yang penting terus maju. Rafi selalu dukung kamu OTW Itebeh 2027!',
    'Rafi bilang Fira udah jauh lebih kuat dari yang Fira kira. Yuk lanjut satu sesi lagi!',
    'Tetap tenang dan fokus ya Fira, Rafi yakin usaha kerasmu bakal terbayar manis!'
  ];

  const AFTER_WALK_POSES = ['wave', 'peek', 'stretch', 'sit'];

  let rootEl = null;
  let avatarBtn = null;
  let bubbleEl = null;
  let bubbleTextEl = null;
  let toggleBtn = null;
  let rafiBtn = null;
  let walkBtn = null;
  let sizeCycleBtn = null;
  let bubbleCloseBtn = null;

  let isRadioPlaying = false;
  let isHovered = false;
  let isDragging = false;
  let isEasterEggActive = false;
  let walkEnabled = true;
  let suppressNextClick = false;
  let hasMovedOnce = false;

  let currentSizeIdx = 0; // 0 = M (1), 1 = L (1.25), 2 = S (0.72)
  let currentScale = 1;
  let posX = 18;
  let posY = 0;

  let walkRaf = null;
  let walkTargetX = 18;
  let walkSpeed = 48;
  let lastFrameTime = 0;
  let lastArriveCallback = null;

  let patrolTimer = null;
  let poseResetTimer = null;
  let idleSitTimer = null;
  let bubbleTimer = null;
  let bubbleHideTimer = null;
  let moodResetTimer = null;

  let tapTimestamps = [];
  let lastRafiIdx = -1;
  let lastClickIdx = -1;
  let lastAfterWalkPose = '';

  function prefersReducedMotion() {
    return Boolean(window.PiraApp && window.PiraApp.prefersReducedMotion && window.PiraApp.prefersReducedMotion());
  }

  function getTimeGreeting() {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 11) {
      return 'Selamat pagi Fira! Hari baru, energi baru. Kata Rafi mulai pelan pelan aja yang penting konsisten ✨';
    }
    if (hour >= 11 && hour < 15) {
      return 'Selamat siang Fira! Jangan lupa makan dan minum air dulu ya, titip pesan dari Rafi biar tetap fokus ✨';
    }
    if (hour >= 15 && hour < 19) {
      return 'Selamat sore Fira! Kamu hebat udah bertahan sejauh ini, Rafi nitip semangat buat selesain target hari ini!';
    }
    return 'Selamat malam Fira! Keren banget usahamu hari ini, tapi jangan begadang ya. Kata Rafi kesehatan nomor satu!';
  }

  function pickNext(list, lastIndex) {
    if (list.length <= 1) return { text: list[0] || '', idx: 0 };
    let idx = Math.floor(Math.random() * list.length);
    if (idx === lastIndex) idx = (idx + 1) % list.length;
    return { text: list[idx], idx };
  }

  function getBaseMood() {
    return isRadioPlaying ? 'vibing' : 'idle';
  }

  function getDefaultMargin() {
    return window.innerWidth <= 760 ? 12 : 18;
  }

  function getMascotDims() {
    if (rootEl && rootEl.classList.contains('is-minimized')) {
      return { width: 44, height: 44 };
    }
    return {
      width: BASE_SVG_W * currentScale,
      height: BASE_SVG_H * currentScale
    };
  }

  function getDefaultPosition() {
    const margin = getDefaultMargin();
    const { height } = getMascotDims();
    return {
      x: margin,
      y: Math.max(SAFE_MARGIN, window.innerHeight - height - margin)
    };
  }

  function clampPosition(x, y) {
    const { width, height } = getMascotDims();
    const maxX = Math.max(SAFE_MARGIN, window.innerWidth - width - SAFE_MARGIN);
    const maxY = Math.max(SAFE_MARGIN, window.innerHeight - height - SAFE_MARGIN);
    return {
      x: Math.max(SAFE_MARGIN, Math.min(maxX, x)),
      y: Math.max(SAFE_MARGIN, Math.min(maxY, y))
    };
  }

  function savePosition() {
    try {
      localStorage.setItem(STORAGE_POS_KEY, JSON.stringify({
        x: Math.round(posX),
        y: Math.round(posY)
      }));
    } catch (error) {}
  }

  function loadSavedPosition() {
    try {
      const raw = localStorage.getItem(STORAGE_POS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
        return { x: parsed.x, y: parsed.y };
      }
    } catch (error) {}
    return null;
  }

  function applyPosition(x, y) {
    const clamped = clampPosition(x, y);
    posX = clamped.x;
    posY = clamped.y;
    if (rootEl) {
      rootEl.style.transform = `translate3d(${posX.toFixed(1)}px, ${posY.toFixed(1)}px, 0)`;
    }
    updateBubbleAlignment();
  }

  function updateBubbleAlignment() {
    if (!rootEl) return;
    const bubbleW = Math.min(window.innerWidth <= 760 ? 196 : 208, window.innerWidth - 24);
    const bubbleEstH = bubbleEl && !bubbleEl.hidden ? Math.max(96, bubbleEl.offsetHeight + 14) : 108;
    const wouldOverflowRight = (posX + bubbleW) > (window.innerWidth - SAFE_MARGIN);
    const wouldOverflowTop = posY < bubbleEstH;
    rootEl.classList.toggle('is-bubble-right', wouldOverflowRight);
    rootEl.classList.toggle('is-bubble-below', wouldOverflowTop);
  }

  function getMiniPlayerBlockBounds() {
    const radioPanel = document.getElementById('radioPlayerPanel');
    if (!radioPanel || !radioPanel.classList.contains('is-open')) return null;
    const rect = radioPanel.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const { height } = getMascotDims();
    const verticalOverlap = (posY + height) > (rect.top - 12) && posY < (rect.bottom + 12);
    return verticalOverlap ? rect : null;
  }

  function getSafePatrolBounds() {
    const { width } = getMascotDims();
    const isMobile = window.innerWidth <= 760;
    const minX = SAFE_MARGIN;
    const viewportMaxX = Math.max(minX, window.innerWidth - width - SAFE_MARGIN);

    let maxX = isMobile
      ? Math.max(minX, window.innerWidth - width - 16)
      : Math.min(viewportMaxX, Math.max(420, posX + 220));

    const playerRect = getMiniPlayerBlockBounds();
    if (playerRect) {
      const safeLeftOfPlayer = Math.max(minX, playerRect.left - 18 - width);
      maxX = Math.min(maxX, safeLeftOfPlayer);
    }

    return { minX, maxX: Math.max(minX, Math.round(maxX)) };
  }

  function findClosestSizeIndex(scale) {
    let bestIdx = 0;
    let bestDiff = Infinity;
    SIZE_PRESETS.forEach((preset, idx) => {
      const diff = Math.abs(preset.scale - scale);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  function updateSizeCycleUI() {
    if (!sizeCycleBtn) return;
    const preset = SIZE_PRESETS[currentSizeIdx] || SIZE_PRESETS[0];
    sizeCycleBtn.textContent = preset.label;
    sizeCycleBtn.setAttribute('aria-label', `Ubah ukuran maskot Pira, saat ini ${preset.label}`);
    sizeCycleBtn.title = `Ukuran ${preset.label} · klik untuk ganti ukuran`;
  }

  function applyScale(scale, options) {
    const opts = options || {};
    const idx = findClosestSizeIndex(Number(scale) || 1);
    const preset = SIZE_PRESETS[idx];
    const prevHeight = BASE_SVG_H * currentScale;
    const nextHeight = BASE_SVG_H * preset.scale;
    currentSizeIdx = idx;
    currentScale = preset.scale;

    if (rootEl) {
      rootEl.style.setProperty('--pira-scale', String(currentScale));
    }

    if (opts.keepBottomAnchor !== false && rootEl && !rootEl.classList.contains('is-minimized')) {
      applyPosition(posX, posY + (prevHeight - nextHeight));
      if (opts.persistPos) savePosition();
    }

    updateSizeCycleUI();
    if (opts.persist) {
      try { localStorage.setItem(STORAGE_SCALE_KEY, String(currentScale)); } catch (error) {}
    }
  }

  function cycleSize() {
    const nextIdx = (currentSizeIdx + 1) % SIZE_PRESETS.length;
    applyScale(SIZE_PRESETS[nextIdx].scale, { persist: true, persistPos: true, keepBottomAnchor: true });
    scheduleBubbleAutoHide(4200);
  }

  function resetPosition(showMessage) {
    stopWalking(false);
    clearPatrolTimer();
    try { localStorage.removeItem(STORAGE_POS_KEY); } catch (error) {}
    applyScale(1, { persist: true, keepBottomAnchor: false });
    const def = getDefaultPosition();
    if (rootEl) rootEl.dataset.facing = 'right';
    applyPosition(def.x, def.y);
    if (showMessage) {
      say('Pira udah balik ke pojok kiri bawah dan ukuran normal ya Fira ✨', {
        mood: 'happy',
        pose: 'wave',
        poseDuration: 2200,
        moodDuration: 2800,
        duration: 3600
      });
    } else if (canPatrolNow()) {
      scheduleNextPatrol();
    }
  }

  function isBubbleOpen() {
    return Boolean(bubbleEl && !bubbleEl.hidden && bubbleEl.classList.contains('is-open'));
  }

  function clearIdleSitTimer() {
    if (idleSitTimer) {
      window.clearTimeout(idleSitTimer);
      idleSitTimer = null;
    }
  }

  function scheduleIdleSit() {
    clearIdleSitTimer();
    if (!rootEl || prefersReducedMotion() || rootEl.classList.contains('is-minimized')) return;
    idleSitTimer = window.setTimeout(() => {
      if (!rootEl || rootEl.classList.contains('is-minimized') || walkRaf || isDragging || isBubbleOpen() || isHovered || isEasterEggActive) return;
      if (rootEl.dataset.mood === 'focus') return;
      setPose('sit', isRadioPlaying ? 9000 : 7000);
    }, isRadioPlaying ? 16000 : 24000);
  }

  function setPose(pose, durationMs, options) {
    if (!rootEl) return;
    const opts = options || {};
    if (poseResetTimer) {
      window.clearTimeout(poseResetTimer);
      poseResetTimer = null;
    }
    if (prefersReducedMotion()) {
      rootEl.dataset.pose = 'none';
      return;
    }
    rootEl.dataset.pose = pose || 'none';
    if (durationMs && durationMs > 0) {
      poseResetTimer = window.setTimeout(() => {
        if (rootEl && !walkRaf && !isDragging) {
          rootEl.dataset.pose = 'none';
          if (opts.onDone) opts.onDone();
          if (canPatrolNow()) scheduleNextPatrol();
          else scheduleIdleSit();
        }
        poseResetTimer = null;
      }, durationMs);
    }
  }

  function setMood(mood, durationMs) {
    if (!rootEl) return;
    if (moodResetTimer) {
      window.clearTimeout(moodResetTimer);
      moodResetTimer = null;
    }
    rootEl.dataset.mood = mood || getBaseMood();
    if (mood === 'focus') {
      stopWalking(true);
      if (rootEl.dataset.pose !== 'none' && !isDragging) rootEl.dataset.pose = 'none';
    }
    if (durationMs && durationMs > 0) {
      moodResetTimer = window.setTimeout(() => {
        if (rootEl) rootEl.dataset.mood = getBaseMood();
        moodResetTimer = null;
        if (canPatrolNow()) scheduleNextPatrol();
      }, durationMs);
    }
  }

  function stopWalking(keepCurrentPose) {
    if (walkRaf) {
      window.cancelAnimationFrame(walkRaf);
      walkRaf = null;
    }
    lastFrameTime = 0;
    lastArriveCallback = null;
    if (!keepCurrentPose && rootEl && rootEl.dataset.pose === 'walk') {
      rootEl.dataset.pose = 'none';
    }
  }

  function clearPatrolTimer() {
    if (patrolTimer) {
      window.clearTimeout(patrolTimer);
      patrolTimer = null;
    }
  }

  function canPatrolNow() {
    if (!rootEl || !walkEnabled || prefersReducedMotion()) return false;
    if (rootEl.classList.contains('is-minimized')) return false;
    if (isHovered || isDragging || isBubbleOpen() || isEasterEggActive) return false;
    if (rootEl.dataset.mood === 'focus') return false;
    if (document.hidden) return false;
    const bounds = getSafePatrolBounds();
    return (bounds.maxX - bounds.minX) >= 32;
  }

  function walkTo(targetX, options) {
    if (!rootEl || prefersReducedMotion() || rootEl.classList.contains('is-minimized') || isDragging) return;
    const opts = options || {};
    const bounds = getSafePatrolBounds();
    const clampedTarget = Math.max(bounds.minX, Math.min(bounds.maxX, targetX));
    if (Math.abs(clampedTarget - posX) < 3) {
      applyPosition(clampedTarget, posY);
      if (opts.onArrive) opts.onArrive();
      return;
    }

    stopWalking(true);
    clearPatrolTimer();
    clearIdleSitTimer();
    if (poseResetTimer) {
      window.clearTimeout(poseResetTimer);
      poseResetTimer = null;
    }

    walkTargetX = clampedTarget;
    walkSpeed = opts.speed || (44 + Math.random() * 14);
    lastArriveCallback = opts.onArrive || null;

    rootEl.dataset.facing = clampedTarget >= posX ? 'right' : 'left';
    rootEl.dataset.pose = 'walk';
    lastFrameTime = performance.now();

    const step = (now) => {
      if (!rootEl || rootEl.classList.contains('is-minimized') || prefersReducedMotion() || isDragging) {
        stopWalking(false);
        return;
      }

      const liveBounds = getSafePatrolBounds();
      if (walkTargetX > liveBounds.maxX) {
        walkTargetX = liveBounds.maxX;
        rootEl.dataset.facing = walkTargetX >= posX ? 'right' : 'left';
      }

      const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const delta = walkTargetX - posX;
      const move = walkSpeed * dt;

      if (Math.abs(delta) <= move || Math.abs(delta) < 1) {
        applyPosition(walkTargetX, posY);
        const cb = lastArriveCallback;
        stopWalking(false);
        if (cb) cb();
        return;
      }

      applyPosition(posX + Math.sign(delta) * move, posY);
      walkRaf = window.requestAnimationFrame(step);
    };

    walkRaf = window.requestAnimationFrame(step);
  }

  function performAfterWalkPose() {
    if (!rootEl || rootEl.classList.contains('is-minimized') || prefersReducedMotion()) return;
    if (isHovered || isDragging || isBubbleOpen() || rootEl.dataset.mood === 'focus') {
      scheduleNextPatrol();
      return;
    }
    const candidates = AFTER_WALK_POSES.filter((p) => p !== lastAfterWalkPose);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || 'peek';
    lastAfterWalkPose = chosen;
    const dur = 2000 + Math.random() * 1000;
    setPose(chosen, dur);
  }

  function startAutonomousPatrolStep() {
    if (!canPatrolNow()) {
      scheduleNextPatrol();
      return;
    }
    const bounds = getSafePatrolBounds();
    const span = bounds.maxX - bounds.minX;
    if (span < 32) {
      scheduleIdleSit();
      return;
    }

    let targetX = bounds.minX + Math.random() * span;
    if (Math.abs(targetX - posX) < 44) {
      targetX = posX > (bounds.minX + span / 2)
        ? bounds.minX + Math.random() * Math.max(12, span * 0.35)
        : bounds.maxX - Math.random() * Math.max(12, span * 0.35);
    }

    walkTo(targetX, { onArrive: performAfterWalkPose });
  }

  function scheduleNextPatrol(customDelayMs) {
    clearPatrolTimer();
    if (!rootEl || !walkEnabled || prefersReducedMotion() || rootEl.classList.contains('is-minimized')) {
      scheduleIdleSit();
      return;
    }
    const delay = typeof customDelayMs === 'number' ? customDelayMs : (6000 + Math.random() * 5000);
    patrolTimer = window.setTimeout(() => {
      patrolTimer = null;
      startAutonomousPatrolStep();
    }, delay);
  }

  function syncCollisionPosition() {
    if (!rootEl || rootEl.classList.contains('is-minimized') || isDragging) return;
    applyPosition(posX, posY);
    const playerRect = getMiniPlayerBlockBounds();
    if (!playerRect) return;
    const { width } = getMascotDims();
    const safeMaxX = Math.max(SAFE_MARGIN, playerRect.left - 18 - width);
    if (posX > safeMaxX) {
      if (walkEnabled && !prefersReducedMotion() && !isBubbleOpen() && !isHovered && rootEl.dataset.mood !== 'focus') {
        walkTo(safeMaxX, { speed: 72 });
      } else {
        stopWalking(false);
        applyPosition(safeMaxX, posY);
      }
    }
  }

  function updateWalkToggleUI() {
    if (!walkBtn) return;
    walkBtn.classList.toggle('is-active', walkEnabled);
    walkBtn.setAttribute('aria-pressed', String(walkEnabled));
    const label = walkEnabled
      ? 'Mode jalan aktif, klik untuk diam'
      : 'Mode diam aktif, klik untuk jalan';
    walkBtn.setAttribute('aria-label', label);
    walkBtn.title = label;
  }

  function setWalkEnabled(enabled, persist) {
    walkEnabled = Boolean(enabled);
    updateWalkToggleUI();
    if (persist) {
      try { localStorage.setItem(STORAGE_WALK_KEY, walkEnabled ? '1' : '0'); } catch (error) {}
    }
    if (walkEnabled && !prefersReducedMotion()) {
      scheduleNextPatrol(1200);
    } else {
      clearPatrolTimer();
      stopWalking(false);
      scheduleIdleSit();
    }
  }

  function hideBubble() {
    if (!bubbleEl || bubbleEl.hidden) return;
    if (bubbleTimer) {
      window.clearTimeout(bubbleTimer);
      bubbleTimer = null;
    }
    bubbleEl.classList.remove('is-open');
    if (bubbleHideTimer) window.clearTimeout(bubbleHideTimer);
    const delay = prefersReducedMotion() ? 0 : 135;
    if (delay === 0) {
      bubbleEl.hidden = true;
      if (canPatrolNow()) scheduleNextPatrol(2200);
    } else {
      bubbleHideTimer = window.setTimeout(() => {
        if (bubbleEl) bubbleEl.hidden = true;
        bubbleHideTimer = null;
        if (canPatrolNow()) scheduleNextPatrol(2200);
      }, delay);
    }
  }

  function scheduleBubbleAutoHide(durationMs) {
    if (bubbleTimer) window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => {
      hideBubble();
    }, durationMs || 5200);
  }

  function say(message, options) {
    if (!rootEl || !bubbleEl || !bubbleTextEl) return;
    if (rootEl.classList.contains('is-minimized')) return;
    const opts = options || {};

    stopWalking(false);
    clearPatrolTimer();
    clearIdleSitTimer();

    if (opts.mood) setMood(opts.mood, opts.moodDuration || 3600);
    if (opts.pose) setPose(opts.pose, opts.poseDuration || 2600);

    if (bubbleHideTimer) {
      window.clearTimeout(bubbleHideTimer);
      bubbleHideTimer = null;
    }
    bubbleTextEl.textContent = message;
    bubbleEl.hidden = false;
    updateBubbleAlignment();
    window.requestAnimationFrame(() => {
      updateBubbleAlignment();
      bubbleEl.classList.add('is-open');
    });
    scheduleBubbleAutoHide(opts.duration || 5200);
  }

  function sayRafiMessage() {
    const picked = pickNext(rafiExclusiveMessages, lastRafiIdx);
    lastRafiIdx = picked.idx;
    say(picked.text, { mood: 'happy', pose: 'wave', poseDuration: 2600, moodDuration: 3400, duration: 5600 });
  }

  function triggerEasterEgg() {
    if (!rootEl) return;
    isEasterEggActive = true;
    stopWalking(false);
    clearPatrolTimer();
    rootEl.classList.remove('is-easter-egg');
    void rootEl.offsetWidth;
    rootEl.classList.add('is-easter-egg');
    say(
      'Hehe ketemu easter egg nya Fira! Ruang belajar ini disiapin khusus biar Fira makin semangat OTW ITB 2027, dari Rafi ✦',
      { mood: 'proud', pose: 'cheer', poseDuration: 4200, moodDuration: 6200, duration: 6800 }
    );
    window.setTimeout(() => {
      isEasterEggActive = false;
      if (rootEl) rootEl.classList.remove('is-easter-egg');
    }, 6200);
  }

  function handleAvatarClick() {
    if (suppressNextClick) {
      suppressNextClick = false;
      return;
    }

    const now = Date.now();
    tapTimestamps = tapTimestamps.filter((t) => now - t <= 2500);
    tapTimestamps.push(now);

    if (tapTimestamps.length >= 5) {
      tapTimestamps = [];
      triggerEasterEgg();
      return;
    }

    const pool = [getTimeGreeting(), ...firaAndRafiMessages];
    const picked = pickNext(pool, lastClickIdx);
    lastClickIdx = picked.idx;
    say(picked.text, { mood: 'happy', pose: 'wave', poseDuration: 2300, moodDuration: 3200, duration: 5200 });
  }

  function attachDragControls() {
    if (!avatarBtn || !rootEl) return;
    let activePointerId = null;
    let startClientX = 0;
    let startClientY = 0;
    let startPosX = 0;
    let startPosY = 0;
    let lastClientX = 0;
    let dragged = false;

    avatarBtn.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if (rootEl.classList.contains('is-minimized')) return;

      activePointerId = event.pointerId;
      startClientX = event.clientX;
      startClientY = event.clientY;
      lastClientX = event.clientX;
      startPosX = posX;
      startPosY = posY;
      dragged = false;
    });

    avatarBtn.addEventListener('pointermove', (event) => {
      if (activePointerId === null || event.pointerId !== activePointerId) return;
      const dx = event.clientX - startClientX;
      const dy = event.clientY - startClientY;

      if (!dragged && Math.hypot(dx, dy) >= 6) {
        dragged = true;
        isDragging = true;
        suppressNextClick = true;
        try { avatarBtn.setPointerCapture(activePointerId); } catch (error) {}
        stopWalking(false);
        clearPatrolTimer();
        clearIdleSitTimer();
        hideBubble();
        rootEl.classList.add('is-dragging');
        if (!prefersReducedMotion()) rootEl.dataset.pose = 'drag';
      }

      if (!dragged) return;
      event.preventDefault();

      const velX = event.clientX - lastClientX;
      lastClientX = event.clientX;
      const tilt = Math.max(-14, Math.min(14, velX * 1.15));
      rootEl.style.setProperty('--pira-drag-tilt', `${tilt.toFixed(1)}deg`);
      if (Math.abs(velX) > 2) {
        rootEl.dataset.facing = velX >= 0 ? 'right' : 'left';
      }

      applyPosition(startPosX + dx, startPosY + dy);
    });

    const endDrag = (event) => {
      if (activePointerId === null || event.pointerId !== activePointerId) return;
      const wasDragged = dragged;
      try {
        if (avatarBtn.hasPointerCapture && avatarBtn.hasPointerCapture(activePointerId)) {
          avatarBtn.releasePointerCapture(activePointerId);
        }
      } catch (error) {}
      activePointerId = null;
      dragged = false;

      if (!wasDragged) return;
      isDragging = false;
      rootEl.classList.remove('is-dragging');
      rootEl.style.setProperty('--pira-drag-tilt', '0deg');
      if (rootEl.dataset.pose === 'drag') rootEl.dataset.pose = 'none';

      applyPosition(posX, posY);
      savePosition();

      window.setTimeout(() => { suppressNextClick = false; }, 120);

      if (!hasMovedOnce || Math.random() < 0.45) {
        hasMovedOnce = true;
        say('Wih tempat baru nih Fira, nyaman banget buat nemenin kamu belajar ✨', {
          mood: 'happy',
          pose: 'wave',
          poseDuration: 2200,
          moodDuration: 2800,
          duration: 4200
        });
      } else if (canPatrolNow()) {
        scheduleNextPatrol(3200);
      }
    };

    avatarBtn.addEventListener('pointerup', endDrag);
    avatarBtn.addEventListener('pointercancel', endDrag);
  }

  function applyMinimized(minimized, persist) {
    if (!rootEl || !toggleBtn) return;
    rootEl.classList.toggle('is-minimized', minimized);
    toggleBtn.setAttribute('aria-expanded', String(!minimized));
    toggleBtn.setAttribute('aria-label', minimized ? 'Tampilkan maskot Pira' : 'Sembunyikan maskot Pira');
    toggleBtn.title = minimized
      ? 'Tampilkan Pira · klik dua kali untuk reset posisi dan ukuran'
      : 'Sembunyikan Pira · klik dua kali untuk reset posisi dan ukuran';

    if (minimized) {
      stopWalking(false);
      clearPatrolTimer();
      clearIdleSitTimer();
      hideBubble();
      rootEl.dataset.facing = 'right';
      rootEl.dataset.pose = 'none';
      const margin = getDefaultMargin();
      applyPosition(margin, window.innerHeight - 44 - margin);
    } else {
      const saved = loadSavedPosition();
      const target = saved || getDefaultPosition();
      applyPosition(target.x, target.y);
      if (canPatrolNow()) scheduleNextPatrol(2600);
    }
    if (persist) {
      try { localStorage.setItem(STORAGE_HIDE_KEY, minimized ? '1' : '0'); } catch (error) {}
    }
  }

  // Public reaction hooks called safely by planner.js, practice.js, radio.js, app.js
  function onTaskChange(checked, completedCount, totalCount) {
    if (!checked) return;
    if (totalCount > 0 && completedCount >= totalCount) {
      say('Keren banget Fira, 3 dari 3 tugas selesai! Rafi pasti bangga banget lihat progresmu hari ini ★', {
        mood: 'proud',
        pose: 'cheer',
        poseDuration: 3600,
        moodDuration: 4800,
        duration: 5800
      });
    } else {
      const remaining = Math.max(0, totalCount - completedCount);
      say(`Satu tugas beres Fira! Sisa ${remaining} checklist lagi hari ini, semangat ✨`, {
        mood: 'happy',
        pose: 'wave',
        poseDuration: 2200,
        moodDuration: 3000,
        duration: 4600
      });
    }
  }

  function onPracticeStart() {
    stopWalking(false);
    clearPatrolTimer();
    say('Mode fokus aktif! Semangat Fira, Rafi dukung dari sini ✨', {
      mood: 'focus',
      pose: 'none',
      moodDuration: 4200,
      duration: 4600
    });
  }

  function onAnswerResult(isCorrect) {
    if (isCorrect) {
      say('Mantap Fira, jawabanmu tepat banget! Pertahanin fokusnya ya ★', {
        mood: 'happy',
        pose: 'cheer',
        poseDuration: 1800,
        moodDuration: 2600,
        duration: 4000
      });
    } else {
      say('Nggak apa apa salah Fira, kata Rafi catat pembahasannya terus coba lagi ya!', {
        mood: 'encourage',
        pose: 'peek',
        poseDuration: 2200,
        moodDuration: 3200,
        duration: 4800
      });
    }
  }

  function onSessionComplete(percentage) {
    if (percentage >= 70) {
      say('Gokil banget skornya Fira! Jangan lupa pamer ke Rafi ya ★', {
        mood: 'proud',
        pose: 'cheer',
        poseDuration: 3800,
        moodDuration: 5200,
        duration: 5800
      });
    } else {
      say('Progres bagus Fira! Evaluasi sedikit lagi, besok pasti makin jago!', {
        mood: 'encourage',
        pose: 'wave',
        poseDuration: 2200,
        moodDuration: 4400,
        duration: 5200
      });
    }
  }

  function onRadioState(playing) {
    isRadioPlaying = Boolean(playing);
    if (isRadioPlaying) {
      setMood('vibing', 0);
      syncCollisionPosition();
      say('Asik, Fira belajar ditemenin musik biar makin fokus!', {
        mood: 'vibing',
        pose: 'sit',
        poseDuration: 4200,
        duration: 4400
      });
    } else {
      setMood('idle', 0);
      if (rootEl && rootEl.dataset.pose === 'sit') setPose('none');
      if (canPatrolNow()) scheduleNextPatrol(3200);
    }
  }

  function onMiniPlayerChange() {
    window.requestAnimationFrame(() => {
      syncCollisionPosition();
    });
    window.setTimeout(() => {
      syncCollisionPosition();
    }, 260);
  }

  function init() {
    rootEl = document.getElementById('piraMascot');
    avatarBtn = document.getElementById('piraMascotBtn');
    bubbleEl = document.getElementById('piraMascotBubble');
    bubbleTextEl = document.getElementById('piraMascotText');
    toggleBtn = document.getElementById('piraMascotToggle');
    rafiBtn = document.getElementById('piraRafiBtn');
    walkBtn = document.getElementById('piraWalkToggleBtn');
    sizeCycleBtn = document.getElementById('piraSizeCycleBtn');
    bubbleCloseBtn = document.getElementById('piraBubbleCloseBtn');

    if (!rootEl || !avatarBtn) return;

    let savedScale = null;
    try {
      const rawScale = localStorage.getItem(STORAGE_SCALE_KEY);
      if (rawScale !== null && Number.isFinite(Number(rawScale))) savedScale = Number(rawScale);
    } catch (error) {}
    const defaultScale = window.innerWidth <= 760 ? 0.72 : 1;
    applyScale(savedScale !== null ? savedScale : defaultScale, { persist: false, keepBottomAnchor: false });

    let savedHidden = false;
    try { savedHidden = localStorage.getItem(STORAGE_HIDE_KEY) === '1'; } catch (error) {}
    try {
      const storedWalk = localStorage.getItem(STORAGE_WALK_KEY);
      walkEnabled = storedWalk === null ? true : storedWalk === '1';
    } catch (error) {
      walkEnabled = true;
    }

    updateWalkToggleUI();
    applyMinimized(savedHidden, false);
    setMood('idle', 0);
    if (rootEl) rootEl.dataset.pose = 'none';

    avatarBtn.addEventListener('click', handleAvatarClick);
    attachDragControls();

    rootEl.addEventListener('mouseenter', () => {
      isHovered = true;
      stopWalking(false);
      clearPatrolTimer();
      clearIdleSitTimer();
      if (!prefersReducedMotion() && !isDragging && !isEasterEggActive && rootEl.dataset.mood !== 'focus' && rootEl.dataset.pose === 'none') {
        rootEl.dataset.pose = 'peek';
      }
    });
    rootEl.addEventListener('mouseleave', () => {
      isHovered = false;
      if (rootEl && rootEl.dataset.pose === 'peek' && !poseResetTimer) {
        rootEl.dataset.pose = 'none';
      }
      if (canPatrolNow()) scheduleNextPatrol();
    });

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const nextMin = !rootEl.classList.contains('is-minimized');
        applyMinimized(nextMin, true);
        if (!nextMin) {
          say('Hai Fira, Pira siap nemenin kamu belajar lagi hari ini ✨', {
            mood: 'happy',
            pose: 'wave',
            poseDuration: 2400,
            moodDuration: 2800,
            duration: 4400
          });
        }
      });
      toggleBtn.addEventListener('dblclick', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (rootEl.classList.contains('is-minimized')) applyMinimized(false, true);
        resetPosition(true);
      });
    }

    if (sizeCycleBtn) {
      sizeCycleBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        cycleSize();
      });
    }

    if (walkBtn) {
      walkBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        const nextWalk = !walkEnabled;
        setWalkEnabled(nextWalk, true);
        if (nextWalk && !prefersReducedMotion()) {
          bubbleTextEl.textContent = 'Oke Fira, Pira jalan jalan santai di layar ya ✨';
          scheduleBubbleAutoHide(2400);
        } else {
          bubbleTextEl.textContent = 'Siap Fira, Pira duduk manis diam di sini dulu ya.';
          setPose('sit', 2800);
          scheduleBubbleAutoHide(2400);
        }
      });
    }

    if (rafiBtn) {
      rafiBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        sayRafiMessage();
      });
    }

    if (bubbleCloseBtn) {
      bubbleCloseBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        hideBubble();
      });
    }

    if (bubbleEl) {
      bubbleEl.addEventListener('mouseenter', () => {
        if (bubbleTimer) {
          window.clearTimeout(bubbleTimer);
          bubbleTimer = null;
        }
      });
      bubbleEl.addEventListener('mouseleave', () => {
        if (!bubbleEl.hidden && bubbleEl.classList.contains('is-open')) {
          scheduleBubbleAutoHide(3200);
        }
      });
    }

    window.addEventListener('resize', () => {
      if (rootEl && rootEl.classList.contains('is-minimized')) {
        const margin = getDefaultMargin();
        applyPosition(margin, window.innerHeight - 44 - margin);
      } else {
        syncCollisionPosition();
      }
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopWalking(false);
        clearPatrolTimer();
      } else if (canPatrolNow()) {
        scheduleNextPatrol();
      }
    });

    if (!savedHidden) {
      window.setTimeout(() => {
        if (rootEl && !rootEl.classList.contains('is-minimized') && !isDragging && bubbleEl && bubbleEl.hidden) {
          say(getTimeGreeting(), { mood: 'happy', pose: 'wave', poseDuration: 2600, moodDuration: 3000, duration: 4800 });
        } else if (canPatrolNow()) {
          scheduleNextPatrol(2200);
        }
      }, 1300);
    }
  }

  window.PiraMascot = {
    init,
    setMood,
    setPose,
    say,
    sayRafiMessage,
    setWalkEnabled,
    cycleSize,
    setScale: (s) => applyScale(s, { persist: true, persistPos: true, keepBottomAnchor: true }),
    resetPosition,
    walkTo,
    onTaskChange,
    onPracticeStart,
    onAnswerResult,
    onSessionComplete,
    onRadioState,
    onMiniPlayerChange
  };
})();
