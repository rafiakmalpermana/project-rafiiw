(function () {
  'use strict';

  const baseItems = window.PiraData.radio;
  let activeCategory = 'Semua';
  let activeMood = 'all';
  let selectedId = '';

  const defaultMoodTags = {
    perunggu: ['energy', 'chill'],
    'perunggu-riuh': ['energy', 'chill'],
    'bruno-mars': ['energy', 'chill'],
    'tulus-hati-hati': ['chill'],
    'nadin-bertaut': ['chill'],
    'hindia-evaluasi': ['energy', 'chill'],
    fstvlst: ['energy'],
    lofi: ['focus', 'chill'],
    'lofi-night': ['focus', 'chill'],
    'dj-slow': ['energy', 'chill'],
    'dj-breakbeat-medan': ['energy']
  };

  const SVGS = {
    ytSmall: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.52A3.01 3.01 0 0 0 .5 6.2C0 8.08 0 12 0 12s0 3.92.5 5.8a3.01 3.01 0 0 0 2.12 2.13c1.88.52 9.38.52 9.38.52s7.5 0 9.38-.52a3.01 3.01 0 0 0 2.12-2.13C24 15.92 24 12 24 12s0-3.92-.5-5.8ZM9.6 15.57V8.43L15.84 12 9.6 15.57Z"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.53.85l10.8-6.86a1 1 0 0 0 0-1.7L9.53 4.29A1 1 0 0 0 8 5.14Z"/></svg>',
    playlist: '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M3 6h14v2H3V6Zm0 5h14v2H3v-2Zm0 5h10v2H3v-2Zm13 0v5l5-2.5L16 16Z"/></svg>',
    video: '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7-11-7Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>'
  };

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  function safeExternal(url) {
    return /^https:\/\//.test(url || '') ? url : '#';
  }

  function notify(message, type) {
    if (window.PiraApp && window.PiraApp.notify) window.PiraApp.notify(message, type);
  }

  function getCustomItems() {
    const state = window.PiraStorage.getState();
    return Array.isArray(state.customRadio) ? state.customRadio : [];
  }

  function getHiddenRadioIds() {
    const state = window.PiraStorage.getState();
    return Array.isArray(state.hiddenRadio) ? state.hiddenRadio : [];
  }

  function getAllItems() {
    const hidden = new Set(getHiddenRadioIds());
    return [...getCustomItems(), ...baseItems.filter((item) => !hidden.has(item.id))];
  }

  function updateRestoreRadioButton() {
    const btn = document.getElementById('restoreRadioBtn');
    const label = document.getElementById('restoreRadioLabel');
    if (!btn) return;
    const count = getHiddenRadioIds().length;
    btn.hidden = count === 0;
    if (label) label.textContent = `Pulihkan bawaan (${count})`;
  }

  function getItemMoods(item) {
    if (Array.isArray(item.moods) && item.moods.length) return item.moods;
    return defaultMoodTags[item.id] || ['chill'];
  }

  function parseYouTubeUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!/^https:\/\//i.test(trimmed)) {
      throw new Error('URL harus diawali https:// dan berasal dari YouTube.');
    }
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch (error) {
      throw new Error('Format URL tidak valid. Salin tautan langsung dari YouTube.');
    }

    const host = parsed.hostname.toLowerCase();
    const allowedHosts = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'];
    if (!allowedHosts.includes(host)) {
      throw new Error('Hanya tautan dari domain YouTube (youtube.com, music.youtube.com, youtu.be) yang didukung.');
    }

    const listParam = parsed.searchParams.get('list');
    const cleanList = listParam && /^[A-Za-z0-9_-]{10,}$/.test(listParam) ? listParam : null;
    let videoId = null;

    if (host === 'youtu.be') {
      const seg = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (/^[A-Za-z0-9_-]{11}$/.test(seg)) videoId = seg;
    } else {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam)) {
        videoId = vParam;
      } else {
        const pathMatch = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
        if (pathMatch) videoId = pathMatch[1];
      }
    }

    // Pure playlist URL (/playlist?list=...)
    if (parsed.pathname.startsWith('/playlist') && cleanList) {
      return {
        type: 'playlist',
        videoId: null,
        listId: cleanList,
        embed: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(cleanList)}`,
        canonicalUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(cleanList)}`
      };
    }

    if (videoId) {
      return {
        type: 'video',
        videoId,
        listId: cleanList,
        embed: `https://www.youtube.com/embed/${videoId}`,
        canonicalUrl: trimmed
      };
    }

    if (cleanList) {
      return {
        type: 'playlist',
        videoId: null,
        listId: cleanList,
        embed: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(cleanList)}`,
        canonicalUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(cleanList)}`
      };
    }

    throw new Error('Tidak ditemukan ID video atau playlist YouTube yang valid pada tautan tersebut.');
  }

  const oembedThumbCache = new Map();

  function extractVideoIdForThumb(item) {
    if (item.thumbVideoId && /^[A-Za-z0-9_-]{11}$/.test(item.thumbVideoId)) return item.thumbVideoId;
    if (item.videoId && /^[A-Za-z0-9_-]{11}$/.test(item.videoId)) return item.videoId;
    const sources = [item.url, item.embed];
    for (const src of sources) {
      if (!src) continue;
      try {
        const parsed = new URL(src);
        const host = parsed.hostname.toLowerCase();
        if (host === 'youtu.be') {
          const seg = parsed.pathname.replace(/^\/+/, '').split('/')[0];
          if (/^[A-Za-z0-9_-]{11}$/.test(seg)) return seg;
        }
        const v = parsed.searchParams.get('v');
        if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
        const m = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
        if (m) return m[1];
      } catch (error) {
        // ignore invalid URL
      }
    }
    return null;
  }

  function buildThumbCandidates(item) {
    const urls = [];
    const customThumb = item.thumbnail && /^https:\/\//.test(item.thumbnail) ? item.thumbnail : null;
    const cachedThumb = oembedThumbCache.get(item.id);
    if (customThumb) urls.push(customThumb);
    if (cachedThumb && !urls.includes(cachedThumb)) urls.push(cachedThumb);

    const videoId = extractVideoIdForThumb(item);
    if (videoId) {
      const variants = [
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
        `https://i.ytimg.com/vi/${videoId}/0.jpg`,
        `https://i.ytimg.com/vi/${videoId}/hqdefault_live.jpg`
      ];
      variants.forEach((u) => {
        if (!urls.includes(u)) urls.push(u);
      });
    }
    return urls;
  }

  async function fetchOembedThumbnail(item) {
    if (!item || !item.url || !/^https:\/\//.test(item.url)) return null;
    if (oembedThumbCache.has(item.id)) return oembedThumbCache.get(item.id);
    try {
      const response = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(item.url)}&format=json`);
      if (!response.ok) return null;
      const data = await response.json();
      if (data && typeof data.thumbnail_url === 'string' && /^https:\/\//.test(data.thumbnail_url)) {
        oembedThumbCache.set(item.id, data.thumbnail_url);
        if (item.isCustom) {
          const state = window.PiraStorage.getState();
          const target = Array.isArray(state.customRadio)
            ? state.customRadio.find((entry) => entry.id === item.id)
            : null;
          if (target && !target.thumbnail) {
            target.thumbnail = data.thumbnail_url;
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

  function applyCoverPhoto(cover, item, thumbUrl) {
    if (!cover || !cover.isConnected) return;
    const vinyl = cover.querySelector('.radio-vinyl-stage');
    if (vinyl) vinyl.remove();
    const existingImg = cover.querySelector('.radio-cover-img');
    if (existingImg) {
      existingImg.src = thumbUrl;
      return;
    }
    cover.insertAdjacentHTML(
      'afterbegin',
      `<img class="radio-cover-img" src="${escapeHtml(thumbUrl)}" loading="lazy" alt="Thumbnail ${escapeHtml(item.title)}"><span class="radio-cover-scrim" aria-hidden="true"></span><span class="radio-cover-play" aria-hidden="true">${SVGS.play}</span>`
    );
  }

  function swapToVinylFallback(cover, item) {
    if (!cover || !cover.isConnected) return;
    const img = cover.querySelector('.radio-cover-img');
    const scrim = cover.querySelector('.radio-cover-scrim');
    const playBtn = cover.querySelector('.radio-cover-play');
    if (img) img.remove();
    if (scrim) scrim.remove();
    if (playBtn) playBtn.remove();
    if (!cover.querySelector('.radio-vinyl-stage') && item) {
      cover.insertAdjacentHTML('afterbegin', buildVinylStageHtml(item));
    }
  }

  function getMonogram(title) {
    const words = String(title || '').replace(/[·\-–—]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return (words[0] || 'SR').slice(0, 2).toUpperCase();
  }

  function buildVinylStageHtml(item) {
    const label = item.type === 'playlist' ? 'PLAYLIST' : 'VINYL MIX';
    return `
      <div class="radio-vinyl-stage">
        <div class="vinyl-pack" aria-hidden="true">
          <div class="vinyl-sleeve">
            <span>${label}</span>
            <strong>${escapeHtml(getMonogram(item.title))}</strong>
          </div>
          <div class="vinyl-disc"></div>
        </div>
      </div>`;
  }

  function syncOnAirState() {
    const section = document.getElementById('radio');
    const textEl = document.getElementById('studioOnAirText');
    const navDot = document.getElementById('navRadioDot');
    const isPlaying = Boolean(selectedId);
    if (section) section.classList.toggle('is-on-air', isPlaying);
    if (textEl) textEl.textContent = isPlaying ? 'ON AIR' : 'STANDBY';
    if (navDot) navDot.hidden = !isPlaying;
  }

  function getCategories() {
    const dynamicCats = [...new Set(getAllItems().map((item) => item.category).filter(Boolean))];
    return ['Semua', '★ Favorit', 'Lagu Saya', ...dynamicCats];
  }

  function populateCategorySelect() {
    const select = document.getElementById('radioAddCategory');
    if (!select) return;
    const baseCats = [...new Set(getAllItems().map((item) => item.category).filter(Boolean))];
    const currentVal = select.value;
    select.innerHTML = [
      ...baseCats.map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`),
      '<option value="__custom__">Kustom / Lainnya...</option>'
    ].join('');
    if (currentVal && [...select.options].some((o) => o.value === currentVal)) {
      select.value = currentVal;
    }
  }

  function isFavorite(id) {
    return window.PiraStorage.getState().radioFavorites.includes(id);
  }

  function renderFilters() {
    const container = document.getElementById('radioFilters');
    if (!container) return;
    const cats = getCategories();
    if (!cats.includes(activeCategory)) activeCategory = 'Semua';
    const customCount = getCustomItems().length;

    container.innerHTML = cats.map((category) => {
      const isSpecial = category === '★ Favorit' || category === 'Lagu Saya';
      const label = category === 'Lagu Saya' && customCount > 0 ? `Lagu Saya (${customCount})` : category;
      return `<button type="button" class="filter-chip ${isSpecial ? 'is-special' : ''} ${category === activeCategory ? 'is-active' : ''}" data-radio-category="${escapeHtml(category)}" aria-pressed="${category === activeCategory}">${escapeHtml(label)}</button>`;
    }).join('');

    container.querySelectorAll('[data-radio-category]').forEach((button) => {
      button.addEventListener('click', () => {
        activeCategory = button.dataset.radioCategory;
        renderFilters();
        renderCards();
      });
    });
  }

  function renderCards(options) {
    const shouldAnimate = !(options && options.animate === false);
    const list = document.getElementById('radioList');
    if (!list) return;
    const allItems = getAllItems();
    const filtered = allItems.filter((item) => {
      let matchesCategory = true;
      if (activeCategory === '★ Favorit') matchesCategory = isFavorite(item.id);
      else if (activeCategory === 'Lagu Saya') matchesCategory = Boolean(item.isCustom);
      else if (activeCategory !== 'Semua') matchesCategory = item.category === activeCategory;
      const matchesMood = activeMood === 'all' || getItemMoods(item).includes(activeMood);
      return matchesCategory && matchesMood;
    });

    if (!filtered.length) {
      const msg = activeCategory === 'Lagu Saya'
        ? 'Belum ada lagu tambahan. Klik tombol "+ Tambah Lagu" di kanan atas untuk menempel link YouTube favoritmu.'
        : (activeCategory === '★ Favorit'
          ? 'Belum ada lagu favorit. Klik ikon ★ pada kartu musik untuk menyimpannya ke favorit.'
          : 'Tidak ada lagu yang cocok dengan filter kategori dan suasana ini.');
      list.innerHTML = `<div class="radio-empty-state">${msg}</div>`;
      return;
    }

    list.innerHTML = filtered.map((item, idx) => {
      const playing = selectedId === item.id;
      const fav = isFavorite(item.id);
      const candidates = buildThumbCandidates(item);
      const href = safeExternal(item.url);
      const coverMedia = candidates.length
        ? `<img class="radio-cover-img" src="${escapeHtml(candidates[0])}" data-thumb-idx="0" loading="lazy" alt="Thumbnail ${escapeHtml(item.title)}"><span class="radio-cover-scrim" aria-hidden="true"></span><span class="radio-cover-play" aria-hidden="true">${SVGS.play}</span>`
        : buildVinylStageHtml(item);
      const typeLabel = item.type === 'playlist' ? 'Playlist' : (item.type === 'video' ? 'Video mix' : 'Kanal');
      const typeIcon = item.type === 'playlist' ? SVGS.playlist : SVGS.video;

      return `
      <article class="radio-card ${playing ? 'is-selected' : ''}${shouldAnimate ? ' stagger-item' : ''}"${shouldAnimate ? ` style="--stagger-i:${idx}"` : ''}>
        <div class="radio-cover" data-cover-play="${escapeHtml(item.id)}" role="button" tabindex="0" aria-label="Putar ${escapeHtml(item.title)}">
          ${coverMedia}
          <div class="radio-cover-top">
            <span class="radio-category-pill">${escapeHtml(item.category)}</span>
            <div class="radio-cover-top-right">
              ${playing ? '<span class="radio-onair-badge"><span class="eq-bars" aria-hidden="true"><i></i><i></i><i></i></span>ON AIR</span>' : ''}
              <button class="favorite-button ${fav ? 'is-favorite' : ''}" type="button" data-favorite="${escapeHtml(item.id)}" aria-label="${fav ? 'Hapus favorit' : 'Tambah favorit'}" title="${fav ? 'Hapus favorit' : 'Simpan favorit'}">${fav ? '★' : '☆'}</button>
            </div>
          </div>
        </div>

        <div class="radio-card-body">
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.source || 'Tautan YouTube pilihanmu')}</p>
          <div class="radio-meta-tags">
            <span class="radio-type-pill">${typeIcon}<span>${typeLabel}</span></span>
            ${item.isCustom ? '<span class="radio-custom-pill">Custom</span>' : ''}
          </div>
          <div class="radio-card-actions">
            ${item.embed
              ? `<button type="button" class="button ${playing ? 'button-secondary' : 'button-primary'} button-small radio-play-cta" data-play-radio="${escapeHtml(item.id)}">${SVGS.ytSmall}<span>${playing ? 'Putar ulang' : 'Putar'}</span></button>`
              : `<a class="button button-secondary button-small radio-play-cta" href="${href}" target="_blank" rel="noopener">${SVGS.ytSmall}<span>Buka YouTube</span></a>`}
            <a class="radio-icon-action is-youtube" href="${href}" target="_blank" rel="noopener" title="Buka langsung di YouTube" aria-label="Buka ${escapeHtml(item.title)} di YouTube">${SVGS.ytSmall}</a>
            <button type="button" class="radio-icon-action is-delete" data-delete-radio="${escapeHtml(item.id)}" title="${item.isCustom ? 'Hapus lagu custom ini' : 'Hapus lagu ini dari daftar'}" aria-label="Hapus ${escapeHtml(item.title)}">${SVGS.trash}</button>
          </div>
        </div>
      </article>`;
    }).join('');

    // Smart cascading fallback + 120x90 grey YouTube placeholder detection + oEmbed fallback
    list.querySelectorAll('.radio-cover-img').forEach((img) => {
      const cover = img.closest('.radio-cover');
      if (!cover) return;
      const item = allItems.find((entry) => entry.id === cover.dataset.coverPlay);
      if (!item) return;
      const candidates = buildThumbCandidates(item);
      let triedOembed = false;

      const tryNextFallback = async () => {
        const nextIdx = Number(img.dataset.thumbIdx || '0') + 1;
        if (nextIdx < candidates.length) {
          img.dataset.thumbIdx = String(nextIdx);
          img.src = candidates[nextIdx];
          return;
        }
        if (!triedOembed) {
          triedOembed = true;
          const oembedUrl = await fetchOembedThumbnail(item);
          if (oembedUrl && img.isConnected && img.src !== oembedUrl) {
            img.src = oembedUrl;
            return;
          }
        }
        swapToVinylFallback(cover, item);
      };

      img.addEventListener('error', () => {
        tryNextFallback();
      });

      img.addEventListener('load', () => {
        // Detect YouTube's default 120x90 grey placeholder thumbnail
        if (img.naturalWidth === 120 && img.naturalHeight === 90) {
          tryNextFallback();
        }
      });
    });

    // Auto-fetch thumbnail via YouTube oEmbed for playlist/custom cards without thumbVideoId
    list.querySelectorAll('.radio-cover').forEach((cover) => {
      if (cover.querySelector('.radio-cover-img')) return;
      const item = allItems.find((entry) => entry.id === cover.dataset.coverPlay);
      if (!item || !item.url) return;
      fetchOembedThumbnail(item).then((thumbUrl) => {
        if (thumbUrl) applyCoverPhoto(cover, item, thumbUrl);
      });
    });

    list.querySelectorAll('[data-play-radio]').forEach((button) => {
      button.addEventListener('click', () => playItem(button.dataset.playRadio));
    });
    list.querySelectorAll('[data-cover-play]').forEach((cover) => {
      cover.addEventListener('click', (event) => {
        if (event.target.closest('[data-favorite]')) return;
        playItem(cover.dataset.coverPlay);
      });
      cover.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          playItem(cover.dataset.coverPlay);
        }
      });
    });
    list.querySelectorAll('[data-favorite]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        toggleFavorite(button.dataset.favorite);
      });
    });
    list.querySelectorAll('[data-delete-radio]').forEach((button) => {
      button.addEventListener('click', () => deleteRadioItem(button.dataset.deleteRadio));
    });
  }

  function playItem(id) {
    const item = getAllItems().find((entry) => entry.id === id);
    if (!item || !item.embed) return;
    selectedId = id;
    syncOnAirState();

    const player = document.getElementById('radioPlayer');
    const embedUrl = new URL(item.embed);
    embedUrl.searchParams.set('autoplay', '1');
    embedUrl.searchParams.set('playsinline', '1');
    embedUrl.searchParams.set('controls', '1');
    embedUrl.searchParams.set('rel', '0');
    embedUrl.searchParams.set('enablejsapi', '1');
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      embedUrl.searchParams.set('origin', window.location.origin);
    }

    player.replaceChildren();
    const iframe = document.createElement('iframe');
    iframe.title = `${item.title} YouTube player`;
    iframe.src = embedUrl.toString();
    iframe.loading = 'eager';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    player.append(iframe);

    const fallback = document.createElement('p');
    fallback.className = 'player-fallback';
    fallback.textContent = 'Jika video tidak dapat diputar di dalam situs, ';
    const fallbackLink = document.createElement('a');
    fallbackLink.href = safeExternal(item.url);
    fallbackLink.target = '_blank';
    fallbackLink.rel = 'noopener noreferrer';
    fallbackLink.textContent = 'buka langsung di YouTube';
    fallback.append(fallbackLink, document.createTextNode('.'));
    player.append(fallback);

    const status = window.location.protocol === 'file:'
      ? ' · Buka lewat Live Server atau HTTPS agar pemutar YouTube mendapat alamat halaman.'
      : '';
    document.getElementById('radioNowPlaying').textContent = `${item.title} · ${item.type === 'playlist' ? 'Playlist YouTube' : 'Video YouTube'}${status}`;
    renderCards({ animate: false });
    if (window.PiraApp && window.PiraApp.openRadioMiniPlayer) window.PiraApp.openRadioMiniPlayer();
    if (window.PiraMascot) window.PiraMascot.onRadioState(true, item.title);
  }

  function stopPlayback() {
    selectedId = '';
    syncOnAirState();
    renderCards({ animate: false });
    if (window.PiraMascot) window.PiraMascot.onRadioState(false);
  }

  function toggleFavorite(id) {
    const state = window.PiraStorage.getState();
    if (state.radioFavorites.includes(id)) state.radioFavorites = state.radioFavorites.filter((value) => value !== id);
    else state.radioFavorites.push(id);
    window.PiraStorage.save();
    renderCards({ animate: activeCategory === '★ Favorit' });
  }

  function deleteRadioItem(id) {
    const state = window.PiraStorage.getState();
    const item = getAllItems().find((entry) => entry.id === id);
    if (!item) return;
    const promptMsg = item.isCustom
      ? `Hapus permanen "${item.title}" dari Study Radio?`
      : `Hapus "${item.title}" dari daftar Study Radio? (Bisa dipulihkan kapan saja)`;
    if (!window.confirm(promptMsg)) return;

    if (item.isCustom) {
      state.customRadio = (state.customRadio || []).filter((entry) => entry.id !== id);
    } else {
      if (!Array.isArray(state.hiddenRadio)) state.hiddenRadio = [];
      if (!state.hiddenRadio.includes(id)) state.hiddenRadio.push(id);
    }
    state.radioFavorites = (state.radioFavorites || []).filter((favId) => favId !== id);
    window.PiraStorage.save();

    if (selectedId === id) {
      if (window.PiraApp && window.PiraApp.closeRadioMiniPlayer) {
        window.PiraApp.closeRadioMiniPlayer();
      } else {
        stopPlayback();
      }
    }

    populateCategorySelect();
    updateRestoreRadioButton();
    renderFilters();
    renderCards();
    if (window.PiraApp && window.PiraApp.renderLocalDataSummary) window.PiraApp.renderLocalDataSummary();
    notify(item.isCustom ? 'Lagu custom berhasil dihapus.' : 'Lagu bawaan dihapus dari daftar.', 'info');
  }

  function restoreHiddenRadio() {
    const state = window.PiraStorage.getState();
    if (!Array.isArray(state.hiddenRadio) || !state.hiddenRadio.length) return;
    state.hiddenRadio = [];
    window.PiraStorage.save();
    populateCategorySelect();
    updateRestoreRadioButton();
    renderFilters();
    renderCards();
    if (window.PiraApp && window.PiraApp.renderLocalDataSummary) window.PiraApp.renderLocalDataSummary();
    notify('Semua lagu bawaan Study Radio berhasil dipulihkan.', 'success');
  }

  function attachAddForm() {
    const toggleBtn = document.getElementById('toggleAddRadioBtn');
    const closeBtn = document.getElementById('closeAddRadioBtn');
    const cancelBtn = document.getElementById('cancelAddRadioBtn');
    const panel = document.getElementById('radioAddPanel');
    const form = document.getElementById('radioAddForm');
    const catSelect = document.getElementById('radioAddCategory');
    const customCatWrap = document.getElementById('radioCustomCatWrap');
    const customCatInput = document.getElementById('radioAddCustomCategory');

    if (!toggleBtn || !panel || !form) return;

    let panelCloseTimer = null;
    const isReduced = () => Boolean(window.PiraApp && window.PiraApp.prefersReducedMotion && window.PiraApp.prefersReducedMotion());

    const setPanelOpen = (open) => {
      if (panelCloseTimer) {
        window.clearTimeout(panelCloseTimer);
        panelCloseTimer = null;
      }
      toggleBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        panel.hidden = false;
        populateCategorySelect();
        window.requestAnimationFrame(() => {
          panel.classList.add('is-open');
          const urlInput = document.getElementById('radioAddUrl');
          if (urlInput) urlInput.focus();
        });
      } else {
        panel.classList.remove('is-open');
        const delay = isReduced() ? 0 : 135;
        if (delay === 0) {
          panel.hidden = true;
        } else {
          panelCloseTimer = window.setTimeout(() => {
            panel.hidden = true;
            panelCloseTimer = null;
          }, delay);
        }
      }
    };

    toggleBtn.addEventListener('click', () => setPanelOpen(panel.hidden || !panel.classList.contains('is-open')));
    if (closeBtn) closeBtn.addEventListener('click', () => setPanelOpen(false));
    if (cancelBtn) cancelBtn.addEventListener('click', () => { form.reset(); if (customCatWrap) customCatWrap.hidden = true; setPanelOpen(false); });

    if (catSelect && customCatWrap) {
      catSelect.addEventListener('change', () => {
        const isCustom = catSelect.value === '__custom__';
        customCatWrap.hidden = !isCustom;
        if (isCustom && customCatInput) customCatInput.focus();
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const rawUrl = (document.getElementById('radioAddUrl').value || '').trim();
      const title = (document.getElementById('radioAddTitle').value || '').trim();
      const note = (document.getElementById('radioAddNote').value || '').trim();
      const autoplay = Boolean(document.getElementById('radioAddAutoplay').checked);
      const selectedMoods = [...form.querySelectorAll('input[name="radioAddMood"]:checked')].map((el) => el.value);

      if (!rawUrl || !title) {
        notify('URL YouTube dan judul lagu wajib diisi.', 'error');
        return;
      }

      let parsed;
      try {
        parsed = parseYouTubeUrl(rawUrl);
      } catch (error) {
        notify(error.message, 'error');
        return;
      }

      let category = catSelect ? catSelect.value : 'Lagu Saya';
      if (category === '__custom__') {
        category = (customCatInput ? customCatInput.value : '').trim() || 'Koleksi Pribadi';
      }

      const newItem = {
        id: `custom-${Date.now()}`,
        title,
        category,
        type: parsed.type,
        source: note || 'Ditambahkan sendiri ke Study Radio',
        embed: parsed.embed,
        url: parsed.canonicalUrl,
        videoId: parsed.videoId,
        moods: selectedMoods.length ? selectedMoods : ['focus', 'chill'],
        isCustom: true
      };

      const state = window.PiraStorage.getState();
      if (!Array.isArray(state.customRadio)) state.customRadio = [];
      state.customRadio.unshift(newItem);
      window.PiraStorage.save();

      form.reset();
      if (customCatWrap) customCatWrap.hidden = true;
      setPanelOpen(false);

      activeCategory = 'Semua';
      activeMood = 'all';
      const moodSelect = document.getElementById('radioMoodSelect');
      if (moodSelect) moodSelect.value = 'all';

      populateCategorySelect();
      renderFilters();
      renderCards();
      if (window.PiraApp && window.PiraApp.renderLocalDataSummary) window.PiraApp.renderLocalDataSummary();
      notify(`"${newItem.title}" ditambahkan ke Study Radio!`, 'success');
      if (autoplay) playItem(newItem.id);
    });
  }

  function init() {
    document.getElementById('radioMoodSelect').addEventListener('change', (event) => {
      activeMood = event.target.value;
      renderCards();
    });
    const restoreBtn = document.getElementById('restoreRadioBtn');
    if (restoreBtn) restoreBtn.addEventListener('click', restoreHiddenRadio);
    populateCategorySelect();
    updateRestoreRadioButton();
    attachAddForm();
    renderFilters();
    renderCards();
    syncOnAirState();
  }

  window.PiraRadio = { init, playItem, stopPlayback, parseYouTubeUrl };
})();
