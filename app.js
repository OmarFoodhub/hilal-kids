/* HILAL KIDS - Islamic kids video catalogue, YouTube-style */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var viewEl = $('view'), chipBar = $('chipBar'), appbar = $('appbar');

  var DATA = { rows: [], shows: [], all: [], series: {}, byYt: {} };
  var FAV_KEY = 'hk_favs', BROKEN_KEY = 'hk_broken';
  var favs = loadList(FAV_KEY), brokenSet = loadList(BROKEN_KEY);
  var CATS = [];
  var lastRoute = '';

  function loadList(k) { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } }
  function saveList(k, a) { try { localStorage.setItem(k, JSON.stringify(a)); } catch (e) {} }
  function isFav(yt) { return favs.indexOf(yt) !== -1; }
  function isBroken(it) { return !!(it && (it.br || brokenSet.indexOf(it.yt) !== -1)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function thumb(it) { return it.p || ('https://i.ytimg.com/vi/' + it.yt + '/mqdefault.jpg'); }
  function daysAgo(d) {
    if (!d) return 9999;
    var t = Date.parse(d + 'T00:00:00Z');
    return isNaN(t) ? 9999 : (Date.now() - t) / 86400000;
  }
  function ago(d) {
    var n = daysAgo(d);
    if (n === 9999) return '';
    if (n < 1) return 'today';
    if (n < 2) return 'yesterday';
    if (n < 7) return Math.round(n) + ' days ago';
    if (n < 31) return Math.round(n / 7) + (Math.round(n / 7) === 1 ? ' week ago' : ' weeks ago');
    if (n < 365) return Math.round(n / 30) + (Math.round(n / 30) === 1 ? ' month ago' : ' months ago');
    return Math.round(n / 365) + (Math.round(n / 365) === 1 ? ' year ago' : ' years ago');
  }
  function heartSvg(on) {
    return on
      ? '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M12 20s-7-4.4-7-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7 2.8C19 15.6 12 20 12 20Z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M12 20s-7-4.4-7-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7 2.8C19 15.6 12 20 12 20Z"/></svg>';
  }
  function toggleFav(it) {
    var i = favs.indexOf(it.yt);
    if (i === -1) favs.push(it.yt); else favs.splice(i, 1);
    saveList(FAV_KEY, favs);
    document.querySelectorAll('[data-fav="' + it.yt + '"]').forEach(function (b) {
      b.setAttribute('aria-pressed', isFav(it.yt) ? 'true' : 'false');
      b.innerHTML = heartSvg(isFav(it.yt));
    });
  }
  function markBroken(it) {
    if (!it || brokenSet.indexOf(it.yt) !== -1) return;
    brokenSet.push(it.yt); saveList(BROKEN_KEY, brokenSet);
    document.querySelectorAll('[data-card="' + it.yt + '"]').forEach(function (n) { paintBroken(n, true); });
  }
  function paintBroken(node, on) {
    if (!on) return;
    var b = node.querySelector('.badge');
    if (b) { b.className = 'badge broken'; b.textContent = 'BROKEN LINK'; }
    node.classList.add('is-broken');
  }

  /* ---------- cards ---------- */
  var cardSeq = 0;
  function makeCard(it) {
    var frag = $('cardTpl').content.cloneNode(true);
    var a = frag.querySelector('.vcard');
    a.dataset.card = it.yt || ('s:' + it.ch);
    a.href = it.k === 's' ? ('#/series/' + encodeURIComponent(it.ch)) : ('#/watch/' + it.yt);
    var img = frag.querySelector('img');
    img.src = thumb(it); img.alt = it.t;
    if (cardSeq < 8) { img.loading = 'eager'; img.setAttribute('fetchpriority', 'high'); }
    cardSeq++;
    img.addEventListener('error', function () {
      if (img.dataset.fb) return; img.dataset.fb = '1';
      img.src = 'https://i.ytimg.com/vi/' + it.yt + '/mqdefault.jpg';
    });
    frag.querySelector('.vtitle').textContent = it.t;
    var sub = it.k === 's'
      ? ((it.n || 0) + ' episodes · ' + (it.c || 'Series'))
      : ((it.ch || '') + (it.d ? ' · ' + ago(it.d) : ''));
    frag.querySelector('.vsub').textContent = sub;
    var fav = frag.querySelector('.fav');
    fav.dataset.fav = it.yt || '';
    if (it.k === 's') { fav.style.display = 'none'; }
    else {
      fav.setAttribute('aria-pressed', isFav(it.yt) ? 'true' : 'false');
      fav.innerHTML = heartSvg(isFav(it.yt));
      fav.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); toggleFav(it); });
    }
    if (it.k === 's') { var b = frag.querySelector('.badge'); b.className = 'badge eps'; b.textContent = (it.n || 0) + ' EPISODES'; }
    else if (isBroken(it)) paintBroken(a, true);
    else if (daysAgo(it.d) <= 5) { var nb = frag.querySelector('.badge'); nb.className = 'badge new'; nb.textContent = 'NEW'; }
    return a;
  }

  function makeRow(it) {
    var frag = $('listTpl').content.cloneNode(true);
    var a = frag.querySelector('.vrow');
    a.dataset.card = it.yt;
    a.href = '#/watch/' + it.yt;
    var img = frag.querySelector('img');
    img.src = thumb(it); img.alt = it.t;
    img.addEventListener('error', function () {
      if (img.dataset.fb) return; img.dataset.fb = '1';
      img.src = 'https://i.ytimg.com/vi/' + it.yt + '/mqdefault.jpg';
    });
    frag.querySelector('.vtitle').textContent = it.t;
    frag.querySelector('.vsub').textContent = (it.ch || '') + (it.d ? ' · ' + ago(it.d) : '');
    if (isBroken(it)) paintBroken(a, true);
    return a;
  }

  /* ---------- chips ---------- */
  function buildChips(active) {
    var html = '<button class="chip' + (active === '' ? ' on' : '') + '" type="button" data-cat="">All</button>';
    CATS.forEach(function (c) {
      html += '<button class="chip' + (active === c ? ' on' : '') + '" type="button" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    });
    html += '<button class="chip' + (active === '__series' ? ' on' : '') + '" type="button" data-cat="__series">Series</button>';
    chipBar.innerHTML = html;
  }
  chipBar.addEventListener('click', function (ev) {
    var b = ev.target.closest('.chip');
    if (!b) return;
    var c = b.dataset.cat;
    if (!c) location.hash = '#/';
    else if (c === '__series') location.hash = '#/series';
    else location.hash = '#/cat/' + encodeURIComponent(c);
  });

  /* ---------- home ---------- */
  function renderHome() {
    buildChips('');
    var html = '';
    DATA.rows.forEach(function (row) {
      html += '<section class="section"><div class="section-head"><h2>' + esc(row.title) + '</h2>' +
        '<button class="more" type="button" data-row="' + esc(row.slug) + '">Show all</button></div>' +
        '<div class="rail-wrap"><div class="rail"></div></div></section>';
    });
    html += '<p class="foot-note">Hilal Kids collects Islamic videos for children from the channels that make them. ' +
      'Every video plays through the channel\'s own YouTube player. Anything that stops playing is marked BROKEN LINK.</p>';
    viewEl.innerHTML = html;
    var rails = viewEl.querySelectorAll('.rail');
    DATA.rows.forEach(function (row, i) {
      var rail = rails[i];
      row.items.slice(0, 20).forEach(function (it) { rail.appendChild(makeCard(it)); });
    });
    viewEl.querySelectorAll('.more').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = '#/row/' + b.dataset.row; });
    });
  }

  function renderSeriesGrid() {
    buildChips('__series');
    var items = DATA.shows[0] ? DATA.shows[0].items : [];
    var html = '<div class="page-head"><h1>Series</h1><p>' + items.length + ' channels, each with its seasons and episodes</p></div>' +
      '<div class="vgrid" id="grid"></div>';
    viewEl.innerHTML = html;
    var grid = $('grid');
    items.forEach(function (it) { grid.appendChild(makeCard(it)); });
  }

  function renderResults(title, items, sub) {
    var html = '<div class="page-head"><h1>' + esc(title) + '</h1><p>' + esc(sub || (items.length + ' videos')) + '</p></div>' +
      '<div class="vgrid" id="grid"></div>';
    viewEl.innerHTML = html;
    var grid = $('grid');
    if (!items.length) { grid.innerHTML = '<p class="empty">Nothing here yet.</p>'; return; }
    items.forEach(function (it) { grid.appendChild(makeCard(it)); });
  }

  function openRow(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    if (!row) { location.hash = '#/'; return; }
    var render = function (items) {
      buildChips(row.title.indexOf('From ') === 0 ? '' : row.title);
      renderResults(row.title, items, items.length + ' videos');
    };
    if (row.items.length >= (row.total || row.items.length)) { render(row.items); return; }
    fetch('data/rowdata/' + slug + '.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : row.items; })
      .then(render).catch(function () { render(row.items); });
  }

  /* ---------- watch ---------- */
  var ytApi = null, ytPlayer = null;
  function loadYtApi() {
    if (ytApi) return ytApi;
    ytApi = new Promise(function (resolve) {
      if (window.YT && window.YT.Player) { resolve(); return; }
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { if (prev) prev(); resolve(); };
      var s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    });
    return ytApi;
  }

  function related(it) {
    var pool = DATA.all.filter(function (x) { return x.yt !== it.yt; });
    var sameCat = pool.filter(function (x) { return x.c === it.c; });
    var sameCh = pool.filter(function (x) { return x.ch === it.ch && x.c !== it.c; });
    var seen = {}, out = [];
    sameCat.concat(sameCh, pool).forEach(function (x) {
      if (out.length >= 14 || seen[x.yt]) return;
      seen[x.yt] = 1; out.push(x);
    });
    return out;
  }

  function renderWatch(yt) {
    var it = DATA.byYt[yt];
    if (!it) { location.hash = '#/'; return; }
    buildChips(it.c || '');
    var rel = related(it);
    viewEl.innerHTML =
      '<div class="watch">' +
        '<div class="watch-main">' +
          '<div class="player-stage" id="stage"></div>' +
          '<div class="watch-body">' +
            '<h1 class="watch-title">' + esc(it.t) + '</h1>' +
            '<div class="watch-row">' +
              '<span class="avatar">' + esc((it.ch || '?').slice(0, 1)) + '</span>' +
              '<span class="watch-channel"><b>' + esc(it.ch) + '</b><span>' + esc(it.c || '') + (it.d ? ' · ' + ago(it.d) : '') + '</span></span>' +
              '<button class="pill" type="button" id="watchFav" data-fav="' + it.yt + '" aria-pressed="' + (isFav(it.yt) ? 'true' : 'false') + '">' +
                (isFav(it.yt) ? 'In favourites' : 'Favourite') + '</button>' +
            '</div>' +
            '<div class="player-controls" id="controls">' +
              '<button class="pill on" type="button" id="btnPlay">Pause</button>' +
              '<button class="pill" type="button" id="btnMute">Mute</button>' +
              '<button class="pill" type="button" id="btnRestart">Start again</button>' +
            '</div>' +
            '<div class="pill-row">' +
              '<a class="pill" href="https://www.youtube.com/watch?v=' + encodeURIComponent(it.yt) + '" target="_blank" rel="noopener">Open on YouTube</a>' +
              '<button class="pill" type="button" id="moreFromChannel">More from ' + esc(it.ch) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="upnext"><h2>Up next</h2><div class="vlist" id="rel"></div></div>' +
      '</div>';
    var relEl = $('rel');
    rel.forEach(function (r) { relEl.appendChild(makeRow(r)); });

    var btnPlay = $('btnPlay'), btnMute = $('btnMute'), btnRestart = $('btnRestart');
    function playerState() { try { return ytPlayer && ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1; } catch (e) { return -1; } }
    function syncControls() {
      var st = playerState();
      btnPlay.textContent = (st === 1) ? 'Pause' : 'Play';
      btnPlay.classList.toggle('on', st === 1);
      try { btnMute.textContent = (ytPlayer && ytPlayer.isMuted && ytPlayer.isMuted()) ? 'Sound on' : 'Mute'; } catch (e) {}
    }
    window.__syncControls = syncControls;
    btnPlay.addEventListener('click', function () {
      var st = playerState();
      if (st === 1) { try { ytPlayer.pauseVideo(); } catch (e) {} } else { try { ytPlayer.playVideo(); } catch (e) {} }
      setTimeout(syncControls, 260);
    });
    btnMute.addEventListener('click', function () {
      try {
        if (ytPlayer.isMuted()) { ytPlayer.unMute(); }
        else { ytPlayer.mute(); }
      } catch (e) {}
      setTimeout(syncControls, 200);
    });
    btnRestart.addEventListener('click', function () { try { ytPlayer.seekTo(0); ytPlayer.playVideo(); } catch (e) {} });
    var favBtn = $('watchFav');
    favBtn.addEventListener('click', function () {
      toggleFav(it);
      favBtn.textContent = isFav(it.yt) ? 'In favourites' : 'Favourite';
      favBtn.setAttribute('aria-pressed', isFav(it.yt) ? 'true' : 'false');
    });
    $('moreFromChannel').addEventListener('click', function () {
      location.hash = '#/channel/' + encodeURIComponent(it.ch);
    });
    play(it);
    if (keyNav) setTimeout(function () { var b = document.getElementById('btnPlay'); if (b) b.focus(); }, 120);
  }

  function play(it) {
    var stage = $('stage');
    stage.innerHTML = '';
    if (isBroken(it)) { showBroken(stage, it); return; }
    var holder = document.createElement('div');
    holder.id = 'ytHolder';
    stage.appendChild(holder);
    loadYtApi().then(function () {
      try { if (ytPlayer && ytPlayer.destroy) ytPlayer.destroy(); } catch (e) {}
      ytPlayer = new window.YT.Player(holder, {
        videoId: it.yt,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1, origin: location.origin },
        events: {
          onError: function () { markBroken(it); showBroken(stage, it); },
          onStateChange: function () { if (window.__syncControls) window.__syncControls(); },
          onReady: function (e) {
            try { var fr = e.target.getIframe(); if (fr) fr.setAttribute('tabindex', '-1'); } catch (err) {}
            if (window.__syncControls) window.__syncControls();
            try { e.target.unMute(); } catch (err) {}
            try { e.target.playVideo(); } catch (err) {}
            [1600, 4500].forEach(function (ms) {
              setTimeout(function () {
                try {
                  var st = e.target.getPlayerState ? e.target.getPlayerState() : -1;
                  if (st !== 1) armFirstGesture();
                } catch (err) { armFirstGesture(); }
              }, ms);
            });
          }
        }
      });
    });
  }
  /* The browser only allows sound after the person has touched the page or pressed a
     key. If the video could not start with sound, the first tap or Enter starts it. */
  function armFirstGesture() {
    if (window.__gestureArmed) return;
    window.__gestureArmed = true;
    function go(ev) {
      if (ev && ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
      document.removeEventListener('pointerdown', go, true);
      document.removeEventListener('keydown', go, true);
      window.__gestureArmed = false;
      try { if (ytPlayer) { ytPlayer.unMute(); ytPlayer.playVideo(); } } catch (e) {}
    }
    document.addEventListener('pointerdown', go, true);
    document.addEventListener('keydown', go, true);
  }
  function showBroken(stage, it) {
    stage.innerHTML = '<div class="broken-note"><b>BROKEN LINK</b><span>This one will not play here any more.</span>' +
      '<a href="https://www.youtube.com/watch?v=' + encodeURIComponent(it.yt) + '" target="_blank" rel="noopener">Open it on YouTube</a></div>';
  }

  /* ---------- series sheet ---------- */
  function openSeries(ch) {
    var s = DATA.series[ch];
    if (!s) { location.hash = '#/series'; return; }
    $('sheetTitle').textContent = s.t;
    var body = $('sheetBody');
    body.innerHTML = '<div class="season-tabs" id="seasonTabs"></div><div id="epList"></div>';
    var tabs = $('seasonTabs'), list = $('epList');
    s.seasons.forEach(function (se, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip' + (i === 0 ? ' on' : ''); b.textContent = se.name;
      b.addEventListener('click', function () {
        tabs.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('on'); });
        b.classList.add('on'); paint(se);
      });
      tabs.appendChild(b);
    });
    function paint(se) {
      list.innerHTML = '';
      se.episodes.forEach(function (ep) {
        var it = { t: ep.t, ch: s.t, y: (ep.d || '').slice(0, 4), d: ep.d, yt: ep.yt, c: s.c, p: 'https://i.ytimg.com/vi/' + ep.yt + '/mqdefault.jpg' };
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'ep'; b.dataset.card = ep.yt;
        b.innerHTML = '<span class="ep-num">' + ep.e + '</span>' +
          '<span class="ep-thumb"><img loading="lazy" alt="" src="' + thumb(it) + '"></span>' +
          '<span class="ep-text"><span class="ep-title">' + esc(ep.t) + '</span>' +
          '<span class="ep-date">' + esc(ep.d || '') + '</span></span>';
        if (isBroken(it)) paintBroken(b, true);
        b.addEventListener('click', function () { $('sheet').hidden = true; location.hash = '#/watch/' + ep.yt; });
        list.appendChild(b);
      });
    }
    paint(s.seasons[0]);
    $('sheet').hidden = false;
  }

  /* ---------- routing ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/').map(decodeURIComponent);
    window.scrollTo(0, 0);
    if (ytPlayer) { try { ytPlayer.destroy(); } catch (e) {} ytPlayer = null; }
    $('sheet').hidden = true;
    var key = parts[0] || 'home';
    if (key === 'watch' && parts[1]) { renderWatch(parts[1]); }
    else if (key === 'cat' && parts[1]) {
      buildChips(parts[1]);
      renderResults(parts[1], DATA.all.filter(function (x) { return x.c === parts[1]; }));
    }
    else if (key === 'row' && parts[1]) { openRow(parts[1]); }
    else if (key === 'channel' && parts[1]) {
      buildChips('');
      var items = DATA.all.filter(function (x) { return x.ch === parts[1]; });
      renderResults(parts[1], items, items.length + ' videos from ' + parts[1]);
    }
    else if (key === 'search') {
      var q = (parts[1] || '').toLowerCase();
      buildChips('');
      var hits = DATA.all.filter(function (x) { return (x.t + ' ' + x.ch + ' ' + (x.c || '')).toLowerCase().indexOf(q) !== -1; });
      renderResults('Search: ' + parts[1], hits);
    }
    else if (key === 'favs') {
      buildChips('');
      var f = DATA.all.filter(function (x) { return isFav(x.yt); });
      renderResults('Favourites', f, f.length + ' saved');
    }
    else if (key === 'series') { renderSeriesGrid(); }
    else {
      if (parts[0] && parts[0].indexOf('series/') === 0) {}
      renderHome();
    }
    if (key === 'series' && parts[1]) openSeries(parts[1]);
    lastRoute = key;
  }

  window.addEventListener('hashchange', route);

  /* ---------- search ---------- */
  function wireSearch() {
    $('searchBtn').addEventListener('click', function () {
      $('searchSheet').classList.add('open');
      setTimeout(function () { $('searchInputMobile').focus(); }, 60);
    });
    $('closeSearch').addEventListener('click', function () { $('searchSheet').classList.remove('open'); });
    $('searchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var q = $('searchInput').value.trim();
      if (q) location.hash = '#/search/' + encodeURIComponent(q);
    });
    $('searchFormMobile').addEventListener('submit', function (e) {
      e.preventDefault();
      var q = $('searchInputMobile').value.trim();
      $('searchSheet').classList.remove('open');
      if (q) location.hash = '#/search/' + encodeURIComponent(q);
    });
  }

  /* ---------- TV remote: arrow keys move focus, Enter opens, Back goes back ---------- */
  var keyNav = false;
  function focusables() {
    return Array.prototype.slice.call(document.querySelectorAll('a[href], button, input, [tabindex]'))
      .filter(function (el) {
        return el.tabIndex >= 0 && !el.disabled && el.offsetParent !== null && el.getAttribute('aria-hidden') !== 'true';
      });
  }
  function moveFocus(dir) {
    var items = focusables();
    if (!items.length) return;
    var cur = document.activeElement;
    if (!cur || items.indexOf(cur) === -1) { items[0].focus(); items[0].scrollIntoView({ block: 'nearest', inline: 'nearest' }); return; }
    var r = cur.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var best = null, bestScore = Infinity;
    items.forEach(function (el) {
      if (el === cur) return;
      var b = el.getBoundingClientRect();
      var x = b.left + b.width / 2, y = b.top + b.height / 2;
      var dx = x - cx, dy = y - cy;
      var primary, secondary;
      if (dir === 'left') { if (dx > -8) return; primary = -dx; secondary = Math.abs(dy); }
      else if (dir === 'right') { if (dx < 8) return; primary = dx; secondary = Math.abs(dy); }
      else if (dir === 'up') { if (dy > -8) return; primary = -dy; secondary = Math.abs(dx); }
      else { if (dy < 8) return; primary = dy; secondary = Math.abs(dx); }
      var score = primary + secondary * 2.4;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (best) {
      best.focus();
      best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  document.addEventListener('keydown', function (ev) {
    var k = ev.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
      ev.preventDefault();
      keyNav = true;
      moveFocus({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[k]);
      return;
    }
    if (k === 'Enter') {
      var el = document.activeElement;
      if (el && el.tagName === 'A') { ev.preventDefault(); el.click(); }
      return;
    }
    if (k === 'Escape' || k === 'Backspace') {
      if (document.getElementById('sheet') && !document.getElementById('sheet').hidden) { document.getElementById('sheet').hidden = true; ev.preventDefault(); return; }
      if (location.hash && location.hash !== '#/') { ev.preventDefault(); history.back(); }
      return;
    }
    if (k === ' ' || k === 'Spacebar') {
      var bp = document.getElementById('btnPlay');
      if (bp && document.querySelector('.player-stage')) { ev.preventDefault(); bp.click(); }
    }
  });
  window.addEventListener('keyup', function () { keyNav = true; });

  /* ---------- boot ---------- */
  function getJSON(url) { return fetch(url, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  Promise.all([getJSON('data/rows.json'), getJSON('data/shows.json'), getJSON('data/all.json'), getJSON('data/series.json')])
    .then(function (res) {
      DATA.rows = res[0] || [];
      DATA.shows = res[1] || [];
      DATA.all = res[2] || [];
      DATA.series = res[3] || {};
      DATA.all.forEach(function (it) { DATA.byYt[it.yt] = it; });
      var seen = {};
      DATA.rows.forEach(function (r) {
        if (['NEW', 'Little favourites', 'Short clips'].indexOf(r.title) === -1 && r.title.indexOf('From ') !== 0 && !seen[r.title]) {
          seen[r.title] = 1; CATS.push(r.title);
        }
      });
      wireSearch();
      $('favBtn').addEventListener('click', function () { location.hash = '#/favs'; });
      $('sheetClose').addEventListener('click', function () { $('sheet').hidden = true; });
      $('sheet').addEventListener('click', function (e) { if (e.target === $('sheet')) $('sheet').hidden = true; });
      window.addEventListener('scroll', function () {
        appbar.classList.toggle('raised', window.scrollY > 6);
      }, { passive: true });
      route();
    });
})();
