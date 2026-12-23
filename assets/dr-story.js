/* 3D scroll stories: the page scroll moves the scene, and Play moves on by itself with the recorded voice.
   <body data-voice="drone"> uses the clips drone-0, drone-1 ... A page gives its scene with DRStory.scene({ draw: function (part, seconds, step) {}, quality: function (0..1) {} }) */
(function () {
  'use strict';
  var doc = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, S = [].slice.call(doc.querySelectorAll('main section')), N = S.length, $ = function (q) { return doc.querySelector(q); }, ID = doc.body.getAttribute('data-voice');
  /* ---------- pictures first: every part has a finished picture that shows at once; the live scene takes over when it is ready ---------- */
  var ST = doc.body.getAttribute('data-stills'), lost = $('.lost'), tall = innerWidth < innerHeight, pics = {}, shown = -1; function pic(i) { return ST + (tall ? 'p' : 'w') + i + '.webp?v=5'; }
  /* ---------- film: every part as a finished 4K picture that the scroll moves. Used wherever the live scene could not stay both sharp and smooth ---------- */
  var FILM = false, im = {}, SETN = tall ? 'm' : innerWidth * (window.devicePixelRatio || 1) > 2100 ? 'k' : 'h', LIVE = /[?&]live\b/.test(location.search), fp = -1;
  function strong() { try { var g = doc.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context').loseContext(); return /RTX|GTX 1[06-9]|Radeon.{0,6} RX|Arc\(TM\) [AB]\d|Apple M\d/i.test(n); } catch (e) { return false; } }
  /* each picture is fitted once to the exact pixels of the screen, away from the main thread; moving a ready-fitted picture is cheap on every graphics chip */
  var DIM = { m: [1200, 2450], k: [3840, 2160], h: [2560, 1440] }[SETN], vw = innerWidth, vh = innerHeight;
  function fit(src, w, h, c) { return fetch(src).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { var W = lost.clientWidth || innerWidth, H = lost.clientHeight || innerHeight, z = Math.min(1.07 * (window.devicePixelRatio || 1), Math.max(w / W, h / H)), k = Math.min(w / W, h / H), sw = Math.round(W * k), sh = Math.round(H * k); return createImageBitmap(b, Math.round((w - sw) / 2), Math.round((h - sh) / 2), sw, sh, { resizeWidth: Math.round(W * z), resizeHeight: Math.round(H * z), resizeQuality: 'high' }); }).then(function (q) { c.width = q.width; c.height = q.height; c.getContext('bitmaprenderer').transferFromImageBitmap(q); c._ok = 1; fp = -1; }); }
  function get(i) {
    if (i < 0 || i >= N || im[i]) return; var c = im[i] = doc.createElement('canvas'); c.style.zIndex = i; c.style.visibility = 'hidden'; lost.appendChild(c);
    fit(ST + SETN + i + '.webp?v=5', DIM[0], DIM[1], c).catch(function () { if (im[i] !== c) return; var m = im[i] = new Image(); m.alt = ''; m.decoding = 'async'; m.style.zIndex = i; m.style.visibility = 'hidden'; var old = 0; m.onerror = function () { if (!old) { old = 1; m.src = pic(i); } }; m.onload = function () { m._ok = 1; fp = -1; }; m.src = ST + SETN + i + '.webp?v=5'; c.remove(); lost.appendChild(m); });
  }
  addEventListener('resize', function () { if (!FILM || (innerWidth === vw && Math.abs(innerHeight - vh) < 120)) return; vw = innerWidth; vh = innerHeight; var old = im; im = {}; fp = -1; setTimeout(function () { Object.keys(old).forEach(function (k) { old[k].remove(); }); }, 900); });
  function film(p) {
    if (p === fp) return; fp = p; var a = Math.min(N - 2, Math.floor(p)), f = p - a, k = Math.round(p), e = Math.max(0, Math.min(1, (f - .28) / .44)); e = e * e * (3 - 2 * e);
    [k, k + 1, k - 1, k + 2].forEach(get); if (im[a + 1] && !im[a + 1]._ok) e = 0; if (im[a] && !im[a]._ok && im[a + 1] && im[a + 1]._ok) e = 1;
    Object.keys(im).forEach(function (i) { i = +i; var m = im[i]; if (Math.abs(i - k) > 4) { m.remove(); delete im[i]; return; } var o = !m._ok ? 0 : i === a ? (e < 1 ? 1 : 0) : i === a + 1 ? e : 0, v = o > 0 ? 'visible' : 'hidden'; if (m._v !== v) { m.style.visibility = v; m._v = v; } if (!o) return; m.style.opacity = o; m.style.transform = reduce ? 'none' : 'translateZ(0) scale(' + (1.035 + .035 * (p - i)).toFixed(5) + ')'; });
  }
  function toFilm() { if (FILM || !ST) return; FILM = true; draw = null; onq = null; Q = []; Object.keys(pics).forEach(function (k) { pics[k].remove(); }); pics = {}; doc.body.classList.remove('live'); doc.body.classList.add('film', 'ready'); window.DRStory.ready = true; }
  function still(i) { if (FILM) return; if (!ST || i === shown || doc.body.classList.contains('live')) return; shown = i; var m = pics[i]; if (!m) { m = pics[i] = new Image(); m.alt = ''; m.decoding = 'async'; m.src = pic(i); lost.appendChild(m); } function on() { if (shown !== i) return; Object.keys(pics).forEach(function (k) { pics[k].classList.toggle('on', +k === i); }); } if (m.complete) requestAnimationFrame(on); else m.onload = on; if (i + 1 < N && !pics[i + 1]) setTimeout(function () { if (!FILM && !pics[i + 1] && !doc.body.classList.contains('live')) { var q = pics[i + 1] = new Image(); q.alt = ''; q.src = pic(i + 1); lost.appendChild(q); } }, 250); }
  /* ---------- scroll position as a story position: 0 is the first part, N-1 the last ---------- */
  var tops = [], pos = 0, want = 0, seen = -1, line = $('.line'), dots = $('.dots');
  function measure() { tops = S.map(function (s) { return s.offsetTop + s.offsetHeight / 2 - innerHeight / 2; }); tops[0] = 0; tops[N - 1] = Math.min(tops[N - 1], doc.documentElement.scrollHeight - innerHeight); read(); }
  function read() { var y = scrollY, i = 0; while (i < N - 2 && y > tops[i + 1]) i++; want = Math.max(0, Math.min(N - 1, i + (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]))); line.style.transform = 'scaleX(' + (want / (N - 1)).toFixed(4) + ')'; var k = Math.round(want); if (k === seen && dots.children.length === N) return; seen = k; still(k); S.forEach(function (s, n) { s.classList.toggle('on', n === k); }); [].forEach.call(dots.children, function (b, n) { b.classList.toggle('on', n === k); if (n === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
  S.forEach(function (s, i) { var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', s.querySelector('h1,h2').textContent); b.addEventListener('click', function () { stop(); scrollTo({ top: tops[i], behavior: reduce ? 'auto' : 'smooth' }); }); dots.appendChild(b); });

  /* ---------- play: moves on by itself, with the voice ---------- */
  var MU = window.DRMusic, VO = window.DRVoice, playing = false, mute = false, run = 0, tm = 0, glide = null; try { mute = localStorage.getItem('dr-tour-mute') === '1'; } catch (e) {}
  function icons() { var p = $('#play'), m = $('#mute'); p.innerHTML = '<i class="fa-solid fa-' + (playing ? 'pause' : 'play') + '" aria-hidden="true"></i><span>' + (playing ? 'Pause' : 'Play') + '</span>'; m.firstChild.className = 'fa-solid fa-volume-' + (mute ? 'xmark' : 'high'); m.setAttribute('aria-label', mute ? 'Turn voice and music on' : 'Turn voice and music off'); m.hidden = !VO; }
  function hush() { run++; clearTimeout(tm); glide = null; if (VO) VO.stop(); }
  function stop() { if (!playing) return; playing = false; hush(); if (MU) MU.stop(); icons(); }
  function part(i, now) {
    var my = run, ms = Math.max(3800, 1200 + S[i].querySelector('.c').textContent.split(/\s+/).length * 300); if (Math.abs(scrollY - tops[i]) > 2) glide = { a: scrollY, b: tops[i], t: performance.now(), ms: reduce ? 1 : 2300 };
    function next() { if (my !== run) return; if (i >= N - 1) { stop(); return; } tm = setTimeout(function () { if (my === run) part(i + 1); }, 550); }
    if (mute || !VO) { tm = setTimeout(next, ms); return; }
    function say() { if (my !== run) return; VO.play(ID + '-' + i, { end: next, fail: function () { if (my === run) tm = setTimeout(next, ms); } }); if (i < N - 1) VO.warm(ID + '-' + (i + 1)); }
    if (now) say(); else tm = setTimeout(say, 1000); /* the first line starts inside the tap, so that phones allow the sound */
  }
  function play() { if (playing) { stop(); return; } hush(); playing = true; if (MU && !mute) MU.start(ID); icons(); var i = Math.round(want); if (i >= N - 1) i = 0; part(i, true); }
  $('#play').addEventListener('click', play); [].forEach.call(doc.querySelectorAll('[data-play]'), function (b) { b.addEventListener('click', play); }); [].forEach.call(doc.querySelectorAll('[data-again]'), function (b) { b.addEventListener('click', function () { stop(); scrollTo(0, 0); want = 0; play(); }); });
  $('#mute').addEventListener('click', function () { mute = !mute; try { localStorage.setItem('dr-tour-mute', mute ? '1' : '0'); } catch (e) {} icons(); if (playing) { hush(); if (MU) { if (mute) MU.stop(); else MU.start(ID); } part(Math.round(want), true); } });
  ['wheel', 'touchmove'].forEach(function (e) { addEventListener(e, stop, { passive: true }); }); addEventListener('keydown', function (e) { if (/Arrow|Page|Home|End/.test(e.key)) stop(); if (e.key === ' ' && e.target === doc.body) { e.preventDefault(); play(); } }); doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); });
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', measure); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure); addEventListener('load', measure); measure(); icons();

  /* ---------- one loop for everything; if a device is slow, the picture gets a little coarser instead of jumping ---------- */
  var draw = null, onq = null, q = 1, sum = 0, cnt = 0, t0 = performance.now(), lt = t0;
  /* measures the middle frame time, not the average, so one short pause while loading never makes the picture coarse; it also goes back up when there is room */
  var box = [], slow = 0, calm = 0, bad = 9, from = 0; function pace(n, raw) {
    if (!from) from = n + 2200; if (n < from || raw > 250) return; box.push(raw); if (box.length < 45) return; box.sort(function (a, b) { return a - b; }); var mid = box[22]; box = []; if (!onq) return;
    if (mid > 20.5 && !LIVE && slow > 0) { toFilm(); return; } if (mid > 20.5) { calm = 0; if (++slow > 1 && q > .42) { slow = 0; bad = q; q = Math.max(.42, q * (mid > 34 ? .70 : .85)); onq(q); from = n + 500; } }
    else { slow = 0; if (++calm > 7 && q < 1 && q * 1.12 < bad * .97) { calm = 0; q = Math.min(1, q * 1.12); onq(q); from = n + 500; } }
  }
  function frame(n) {
    var raw = n - lt, dt = Math.min(.05, raw / 1000); lt = n;
    if (glide) { var u = Math.min(1, (n - glide.t) / glide.ms), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; scrollTo(0, glide.a + (glide.b - glide.a) * e); if (u >= 1) glide = null; }
    pos += (want - pos) * (reduce ? 1 : 1 - Math.exp(-dt * (FILM ? 9 : 5.2))); if (Math.abs(want - pos) < .0004) pos = want;
    if (FILM) { film(pos); requestAnimationFrame(frame); return; } if (!window._hold) { if (draw && !doc.hidden) { draw(pos, reduce ? 0 : (n - t0) / 1000, dt); pace(n, raw); } requestAnimationFrame(frame); }
  }
  /* prepares one kind of material in each frame, so that the page never freezes */
  function warm(R, S, C, done) {
    var seen = {}, L = [], hid = [], sz = R.getPixelRatio(), auto = R.shadowMap.autoUpdate, need = R.shadowMap.needsUpdate; S.traverse(function (o) { if (!o.material || !o.visible) return; hid.push(o); var m = o.material, k = m.type + (m.customProgramCacheKey ? m.customProgramCacheKey() : '') + [m.transparent, !!m.map, m.vertexColors, m.side, o.isInstancedMesh, !!o.instanceColor, o.receiveShadow, m.alphaTest > 0].join(); if (!seen[k]) { seen[k] = 1; L.push(o); } });
    hid.forEach(function (o) { o.layers.disableAll(); }); R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false; var i = 0;
    (function next() { if (i) L[i - 1].layers.disableAll(); if (i >= L.length) { hid.forEach(function (o) { o.layers.set(0); }); R.shadowMap.autoUpdate = auto; R.shadowMap.needsUpdate = need || auto; done(); return; } L[i].layers.enable(0); i++; try { R.render(S, C); } catch (e) {} setTimeout(function () { requestAnimationFrame(next); }, 0); })();
  }
  window.DRStory = { N: N, reduce: reduce, scene: function (o) { var me = this; if (FILM) return; function go() { if (FILM) return; draw = o.draw; onq = o.quality; pos = want; me.ready = true; if (!window._hold) draw(pos, reduce ? 0 : (performance.now() - t0) / 1000, 0); doc.body.classList.add('ready'); setTimeout(function () { if (!FILM) doc.body.classList.add('live'); }, 1100); } if (o.warm && !window._hold) warm(o.warm[0], o.warm[1], o.warm[2], go); else go(); if (reduce) addEventListener('resize', function () { draw(want, 0, 0); }); }, fail: function (e) { if (!FILM && ST) toFilm(); doc.body.classList.add('nogl'); if (window.console) console.warn('story', e); }, draw: function (p, t, dt) { draw(p, t, dt); }, go: function (i) { scrollTo(0, tops[i]); }, state: function () { return { p: want, playing: playing, q: q, film: FILM }; }, ready: false };
  requestAnimationFrame(frame);
  /* the live scene loads after the page is already usable */
  var Q = (doc.body.getAttribute('data-load') || '').split(' ').filter(Boolean); function load() { if (!Q.length) return; var x = doc.createElement('script'); x.src = Q.shift(); x.onload = load; x.onerror = function () { DRStory.fail('script'); }; doc.body.appendChild(x); } if (ST && !LIVE && !window._hold && !strong()) { toFilm(); pos = want; film(pos); } else setTimeout(load, 80);
})();
