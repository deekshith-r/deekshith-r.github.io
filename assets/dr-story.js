/* 3D films of the projects. Scrolling moves through the parts; Play runs the whole film by itself: the 3D scene is drawn live at the full frame rate of the
   screen, the camera keeps moving, and voice, music and scene changes follow one clock (dr-sound.js). Captions are off until they are asked for.
   A page gives its scene with DRStory.scene({ draw: function (part, seconds, step) {}, quality: function (0..1) {} }) */
(function () {
  'use strict';
  var doc = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, S = [].slice.call(doc.querySelectorAll('main section')), N = S.length, $ = function (q) { return doc.querySelector(q); }, ID = doc.body.getAttribute('data-voice');
  /* ---------- pictures first: every part has a finished picture that shows at once; the live scene takes over when it is ready ---------- */
  var ST = doc.body.getAttribute('data-stills'), lost = $('.lost'), tall = innerWidth < innerHeight, pics = {}, shown = -1; function pic(i) { return ST + (tall ? 'p' : 'w') + i + '.webp?v=5'; }
  /* ---------- film: every part as a finished 4K picture that the scroll moves. Used wherever the live scene could not stay both sharp and smooth ---------- */
  var FILM = false, im = {}, SETN = tall ? 'm' : innerWidth * (window.devicePixelRatio || 1) > 2100 ? 'k' : 'h', fp = -1;
  function weak() { if (/[?&]pictures\b/.test(location.search)) return true; try { return !doc.createElement('canvas').getContext('webgl2'); } catch (e) { return true; } }
  /* how the camera moves inside a part: u goes from 0 to 1 while the part plays (and slowly there and back when nothing plays); side makes room for the text card */
  var mood = { side: 1, U: [], u: function (k) { var x = mood.U[k]; return x == null ? .5 : x; } };
  /* each picture is fitted once to the exact pixels of the screen, away from the main thread; moving a ready-fitted picture is cheap on every graphics chip */
  var DIM = { m: [1200, 2450], k: [3840, 2160], h: [2560, 1440] }[SETN], vw = innerWidth, vh = innerHeight;
  function fit(src, w, h, c) { return fetch(src).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { var W = lost.clientWidth || innerWidth, H = lost.clientHeight || innerHeight, z = Math.min(1.07 * (window.devicePixelRatio || 1), Math.max(w / W, h / H)), k = Math.min(w / W, h / H), sw = Math.round(W * k), sh = Math.round(H * k); return createImageBitmap(b, Math.round((w - sw) / 2), Math.round((h - sh) / 2), sw, sh, { resizeWidth: Math.round(W * z), resizeHeight: Math.round(H * z), resizeQuality: 'high' }); }).then(function (q) { c.width = q.width; c.height = q.height; c.getContext('bitmaprenderer').transferFromImageBitmap(q); c._ok = 1; fp = -1; }); }
  function get(i) {
    if (i < 0 || i >= N || im[i]) return; var c = im[i] = doc.createElement('canvas'); c.style.zIndex = i; c.style.visibility = 'hidden'; lost.appendChild(c);
    fit(ST + SETN + i + '.webp?v=5', DIM[0], DIM[1], c).catch(function () { if (im[i] !== c) return; var m = im[i] = new Image(); m.alt = ''; m.decoding = 'async'; m.style.zIndex = i; m.style.visibility = 'hidden'; var old = 0; m.onerror = function () { if (!old) { old = 1; m.src = pic(i); } }; m.onload = function () { m._ok = 1; fp = -1; }; m.src = ST + SETN + i + '.webp?v=5'; c.remove(); lost.appendChild(m); });
  }
  addEventListener('resize', function () { if (!FILM || (innerWidth === vw && Math.abs(innerHeight - vh) < 120)) return; vw = innerWidth; vh = innerHeight; var old = im; im = {}; fp = -1; setTimeout(function () { Object.keys(old).forEach(function (k) { old[k].remove(); }); }, 900); });
  function film(p) {
    fp = p; var a = Math.min(N - 2, Math.floor(p)), f = p - a, k = Math.round(p), e = Math.max(0, Math.min(1, (f - .28) / .44)); e = e * e * (3 - 2 * e);
    [k, k + 1, k - 1, k + 2].forEach(get); if (im[a + 1] && !im[a + 1]._ok) e = 0; if (im[a] && !im[a]._ok && im[a + 1] && im[a + 1]._ok) e = 1;
    Object.keys(im).forEach(function (i) { i = +i; var m = im[i]; if (Math.abs(i - k) > 4) { m.remove(); delete im[i]; return; } var o = !m._ok ? 0 : i === a ? (e < 1 ? 1 : 0) : i === a + 1 ? e : 0, v = o > 0 ? 'visible' : 'hidden'; if (m._v !== v) { m.style.visibility = v; m._v = v; } if (!o) return; m.style.opacity = o; var u = mood.u(i) - .5, d = i % 2 ? -1 : 1; m.style.transform = reduce ? 'none' : 'translate3d(' + (u * 3.4 * d).toFixed(3) + '%,' + (u * 1.2).toFixed(3) + '%,0) scale(' + (1.085 + .05 * (p - i) + u * .05).toFixed(5) + ')'; });
  }
  function toFilm() { if (FILM || !ST) return; window.DRStory.film = true; FILM = true; draw = null; onq = null; Q = []; Object.keys(pics).forEach(function (k) { pics[k].remove(); }); pics = {}; doc.body.classList.remove('live'); doc.body.classList.add('film', 'ready'); window.DRStory.ready = true; }
  function still(i) { if (FILM) return; if (!ST || i === shown || doc.body.classList.contains('live')) return; shown = i; var m = pics[i]; if (!m) { m = pics[i] = new Image(); m.alt = ''; m.decoding = 'async'; m.src = pic(i); lost.appendChild(m); } function on() { if (shown !== i) return; Object.keys(pics).forEach(function (k) { pics[k].classList.toggle('on', +k === i); }); } if (m.complete) requestAnimationFrame(on); else m.onload = on; if (i + 1 < N && !pics[i + 1]) setTimeout(function () { if (!FILM && !pics[i + 1] && !doc.body.classList.contains('live')) { var q = pics[i + 1] = new Image(); q.alt = ''; q.src = pic(i + 1); lost.appendChild(q); } }, 250); }
  /* ---------- scroll position as a story position: 0 is the first part, N-1 the last ---------- */
  var playing = false, tops = [], pos = 0, want = 0, seen = -1, line = $('.line'), dots = $('.dots');
  function measure() { tops = S.map(function (s) { return s.offsetTop + s.offsetHeight / 2 - innerHeight / 2; }); tops[0] = 0; tops[N - 1] = Math.min(tops[N - 1], doc.documentElement.scrollHeight - innerHeight); read(); }
  function read() { if (playing) return; var y = scrollY, i = 0; while (i < N - 2 && y > tops[i + 1]) i++; want = Math.max(0, Math.min(N - 1, i + (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]))); line.style.transform = 'scaleX(' + (want / (N - 1)).toFixed(4) + ')'; var k = Math.round(want); if (k === seen && dots.children.length === N) return; seen = k; still(k); S.forEach(function (s, n) { s.classList.toggle('on', n === k); }); [].forEach.call(dots.children, function (b, n) { b.classList.toggle('on', n === k); if (n === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
  S.forEach(function (s, i) { var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', s.querySelector('h1,h2').textContent); b.addEventListener('click', function () { stop(); scrollTo({ top: tops[i], behavior: reduce ? 'auto' : 'smooth' }); }); dots.appendChild(b); });

  /* ---------- play: the film ---------- */
  var SD = window.DRSound, mute = false, cc = false, held = false, wait = false, GL = 2.3, bar = null, U = {}, idle = 0, shownCap = '', chap = -1, big = (doc.body.getAttribute('data-big') || '').split(' ').filter(Boolean).map(Number);
  try { mute = localStorage.getItem('dr-tour-mute') === '1'; cc = localStorage.getItem('dr-captions') === '1'; } catch (e) {} if (SD) { SD.open(ID, N, big); SD.mute(mute); }
  function ic(n) { return '<i class="fa-solid fa-' + n + '" aria-hidden="true"></i>'; } function keep(k, v) { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) {} }
  function mk(tag, cls, html, lab, fn) { var e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (lab) { e.setAttribute('aria-label', lab); e.title = lab; } if (fn) e.addEventListener('click', function (x) { x.stopPropagation(); fn(x); wake(); }); return e; }
  function name(i) { var n = S[i].querySelector('.n'); return n ? n.textContent : S[i].querySelector('h1,h2').textContent; }
  function player() {
    if (bar) return; bar = mk('div', 'pb'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Film controls'); U.cap = mk('div', 'cc'); U.cap.setAttribute('aria-live', 'off'); U.load = mk('div', 'pl', '<span></span>');
    U.tr = mk('div', 'tr'); U.tr.setAttribute('role', 'slider'); U.tr.tabIndex = 0; U.tr.setAttribute('aria-label', 'Parts of the film'); U.tr.setAttribute('aria-valuemin', 1); U.tr.setAttribute('aria-valuemax', N); U.seg = S.map(function (x, i) { var e = mk('i', '', '<b></b>', name(i), function () { seek(i); }); U.tr.appendChild(e); return e.firstChild; });
    U.p = mk('button', 'b i', '', 'Pause', hold); U.pv = mk('button', 'b i', ic('backward-step'), 'Previous part', function () { step(-1); }); U.nx = mk('button', 'b i', ic('forward-step'), 'Next part', function () { step(1); }); U.n = mk('span', 'nm'); U.cc = mk('button', 'b cb', '<b>CC</b><span></span>', '', function () { cc = !cc; keep('dr-captions', cc); icons(); }); U.m = mk('button', 'b i', '', '', sound); U.f = mk('button', 'b i', ic('expand'), 'Full screen', full); U.x = mk('button', 'b i', ic('xmark'), 'Close the film', stop); if (!doc.documentElement.requestFullscreen && !doc.documentElement.webkitRequestFullscreen) U.f.hidden = true;
    var row = mk('div', 'rw'); [U.pv, U.p, U.nx, U.n, U.cc, U.m, U.f, U.x].forEach(function (b) { if (b.tagName === 'BUTTON') b.type = 'button'; row.appendChild(b); }); bar.appendChild(U.tr); bar.appendChild(row); doc.body.appendChild(U.cap); doc.body.appendChild(U.load); doc.body.appendChild(bar);
    doc.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') wake(); }, { passive: true }); doc.addEventListener('click', function (e) { if (!playing || (e.target.closest && e.target.closest('.pb,.dr-veil,button,a'))) return; if (doc.body.classList.contains('quiet') && matchMedia('(pointer:coarse)').matches) { wake(); return; } hold(); wake(); });
  }
  function wake() { if (!playing) return; doc.body.classList.remove('quiet'); clearTimeout(idle); idle = setTimeout(function () { if (playing && !held && !(bar && bar.contains(doc.activeElement) && matchMedia('(pointer:fine)').matches && bar.matches(':hover'))) doc.body.classList.add('quiet'); }, 2600); }
  function icons() {
    doc.body.classList.toggle('cc-on', cc);
    var p = $('#play'), m = $('#mute'); p.innerHTML = ic('play') + '<span>Play film</span>'; m.innerHTML = ic('volume-' + (mute ? 'xmark' : 'high')); m.setAttribute('aria-label', mute ? 'Turn voice and music on' : 'Turn voice and music off'); m.hidden = !SD; if (!bar) return;
    U.p.innerHTML = ic(held ? 'play' : 'pause'); U.p.title = held ? 'Play' : 'Pause'; U.p.setAttribute('aria-label', U.p.title); U.m.innerHTML = ic('volume-' + (mute ? 'xmark' : 'high')); U.m.title = mute ? 'Sound on' : 'Sound off'; U.m.setAttribute('aria-label', U.m.title); U.cc.classList.toggle('on', cc); U.cc.lastChild.textContent = cc ? 'On' : 'Off'; U.cc.title = cc ? 'Hide captions' : 'Show captions'; U.cc.setAttribute('aria-label', U.cc.title); U.cc.setAttribute('aria-pressed', cc ? 'true' : 'false'); doc.body.classList.toggle('held', held);
  }
  function sound() { mute = !mute; keep('dr-tour-mute', mute); if (SD) SD.mute(mute); icons(); }
  function full() { var d = doc.documentElement; if (doc.fullscreenElement || doc.webkitFullscreenElement) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); else { var r = (d.requestFullscreen || d.webkitRequestFullscreen).call(d); if (r && r.catch) r.catch(function () {}); } }
  function play(from) {
    if (!SD) return; if (playing) { hold(); return; } player(); playing = true; held = false; wait = true; SD.unlock(); doc.body.classList.add('playing', 'wait'); icons(); wake(); var i = typeof from === 'number' ? from : Math.round(want); if (i >= N - 1) i = 0; var t = performance.now();
    (function go() { if (!playing) return; if (!window.DRStory.ready && performance.now() - t < 14000) { setTimeout(go, 120); return; } SD.play(i).then(function () { wait = false; doc.body.classList.remove('wait'); }); })();
  }
  function seek(i) { i = Math.max(0, Math.min(N - 1, i)); if (!playing) return; held = false; wait = true; icons(); SD.seek(i).then(function () { wait = false; doc.body.classList.remove('wait'); }); }
  function step(d) { var n = SD.now(); if (n.i >= 0) seek(n.i + d); }
  function hold() { if (!playing || wait) return; held = !held; if (held) SD.pause(); else SD.resume(); icons(); }
  function stop() { if (!playing) return; var i = Math.round(want); playing = held = wait = false; SD.stop(); clearTimeout(idle); doc.body.classList.remove('playing', 'quiet', 'wait', 'held'); if (U.cap) U.cap.textContent = shownCap = ''; if (doc.fullscreenElement) doc.exitFullscreen().catch(function () {}); measure(); scrollTo(0, tops[i]); read(); icons(); }
  function cap(n) { var L = cc && n.i >= 0 && SD.line(n.i), x = ''; if (L && n.t >= n.v - .05 && n.t <= n.e + .25) { var k = L.s.length - 1, q = n.t - n.v; while (k > 0 && q < L.s[k] - .05) k--; var T = L._t = L._t || (Array.isArray(L.t) ? L.t[0] : L.t).split(/(?<=[.!?])\s+/); x = T[k] || ''; } if (x !== shownCap) { shownCap = x; U.cap.textContent = x; U.cap.classList.toggle('on', !!x); } }
  function reel(dt) { /* where the film is now */
    var n = SD.now(); if (n.i < 0) return; if (n.end) { stop(); return; } var g = n.first ? 1 : Math.min(1, (n.t - n.a) / GL); g = 1 - (1 - g) * (1 - g); want = n.first ? n.i : n.i - 1 + g; pos = want; still(n.i);
    for (var k = 0; k < N; k++) { if (k < n.i) continue; var x = k === n.i ? n.u : 0, y = mood.U[k] == null ? x : mood.U[k]; mood.U[k] = y + (x - y) * (1 - Math.exp(-dt * 4)); } cap(n);
    U.seg.forEach(function (e, k) { var v = k < n.i ? 1 : k > n.i ? 0 : n.u; if (e._v !== v) { e._v = v; e.style.transform = 'scaleX(' + v.toFixed(4) + ')'; } }); if (chap !== n.i) { chap = n.i; U.n.textContent = name(n.i); U.tr.setAttribute('aria-valuenow', n.i + 1); U.tr.setAttribute('aria-valuetext', name(n.i)); S.forEach(function (s, q) { s.classList.toggle('on', q === n.i); }); }
  }
  $('#play').addEventListener('click', function () { play(); }); [].forEach.call(doc.querySelectorAll('[data-play]'), function (b) { b.addEventListener('click', function () { play(0); }); }); [].forEach.call(doc.querySelectorAll('[data-again]'), function (b) { b.addEventListener('click', function () { stop(); play(0); }); });
  $('#mute').addEventListener('click', sound); function eat(e) { if (playing && e.cancelable) e.preventDefault(); } addEventListener('wheel', eat, { passive: false }); addEventListener('touchmove', eat, { passive: false });
  addEventListener('keydown', function (e) { var k = e.key, on = e.target; if (on && on.closest && on.closest('input,textarea,select')) return; if (!playing) { if (k === ' ' && on === doc.body) { e.preventDefault(); play(); } return; } if (e.ctrlKey || e.metaKey || e.altKey) return; var act = { ' ': hold, k: hold, ArrowRight: function () { step(1); }, ArrowLeft: function () { step(-1); }, m: sound, c: function () { U.cc.click(); }, f: full, Escape: stop }[k]; if (act && !(k === ' ' && on && on.tagName === 'BUTTON')) { e.preventDefault(); act(); wake(); } else if (/Arrow|Page|Home|End/.test(k)) e.preventDefault(); });
  doc.addEventListener('visibilitychange', function () { if (doc.hidden && playing && !held) hold(); });
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', measure); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure); addEventListener('load', measure); measure(); icons(); if (SD) addEventListener('load', function () { setTimeout(SD.warm, 3500); });

  /* ---------- one loop for everything; if a device is slow, the picture gets a little coarser instead of jumping ---------- */
  var draw = null, onq = null, q = 1, t0 = performance.now(), lt = t0;
  /* keeps the full frame rate of the screen: when frames are missed the scene is drawn a little coarser (the picture engine fills in the detail over time), and finer again
     when there is room. If drawing coarser does not help, the scene is not the reason, and it goes back to fine. */
  var win = [], per = 16.8, from = 0, okc = 0, top = 1, lock = 0, was = null, half = 1, dead = 0; function setq(x, n) { q = x; onq(q); from = n + 350; win = []; }
  function pace(n, raw) {
    if (!from) from = n + 1600; if (raw > 2.5 && raw < per) { pace.c = (pace.c || 0) + (raw < per * .93 ? 1 : 0); if (pace.c > 25) { per = Math.max(6.9, per * .93); pace.c = 0; } } if (n < from || raw > 250 || !onq) return; win.push(raw); if (win.length < 54) return;
    var lim = per * half * 1.5, bad = win.filter(function (x) { return x > lim; }).length / win.length, mean = win.reduce(function (a, b) { return a + b; }, 0) / win.length; win = []; pace.bad = bad; pace.mean = mean;
    if (bad > .13) { okc = 0; if (n < lock) return; if (was && q <= was.q * .82 && bad > was.bad * .8) { var back = was.q; was = null; lock = n + 20000; top = 1; setq(back, n); return; } if (!was) was = { q: q, bad: bad }; if (q > .56) { top = q; setq(Math.max(.55, q * (bad > .5 ? .82 : .91)), n); } else if (per < 11 && half === 1) { half = Math.max(1, 16.8 / per); was = null; } else if (mean > 60 && ++dead > 5) toFilm(); }
    else { dead = 0; if (bad < .05) { was = null; if (++okc > 3 && q < 1 && (q * 1.07 < top || okc > 14)) { okc = 0; setq(Math.min(1, q * 1.07), n); } } }
  }
  function frame(n) {
    var raw = n - lt, dt = Math.min(.05, raw / 1000); lt = n;
    if (playing) reel(dt); else { var T0 = (n - t0) / 1000; for (var k = Math.max(0, Math.floor(pos) - 1); k < Math.min(N, pos + 2); k++) { var y = mood.U[k] == null ? .5 : mood.U[k]; mood.U[k] = y + (.5 + .5 * Math.sin(T0 * .24 + k * 1.7) - y) * (1 - Math.exp(-dt * .9)); } } mood.side += ((playing ? 0 : 1) - mood.side) * (1 - Math.exp(-dt * 1.9));
    if (!playing) pos += (want - pos) * (reduce ? 1 : 1 - Math.exp(-dt * 6)); if (Math.abs(want - pos) < .0004) pos = want;
    if (FILM) { film(pos); requestAnimationFrame(frame); return; } if (!window._hold) { if (draw && !doc.hidden) { draw(pos, reduce ? 0 : (n - t0) / 1000, dt); pace(n, raw); } requestAnimationFrame(frame); }
  }
  /* prepares one kind of material in each frame, so that the page never freezes */
  function warm(R, S, C, done) {
    var seen = {}, L = [], hid = [], sz = R.getPixelRatio(), auto = R.shadowMap.autoUpdate, need = R.shadowMap.needsUpdate; S.traverse(function (o) { if (!o.material || !o.visible) return; hid.push(o); var m = o.material, k = m.type + (m.isShaderMaterial ? m.fragmentShader.length + JSON.stringify(m.defines || {}) : '') + (m.customProgramCacheKey ? m.customProgramCacheKey() : '') + [m.transparent, !!m.map, m.vertexColors, m.side, o.isInstancedMesh, !!o.instanceColor, o.receiveShadow, m.alphaTest > 0].join(); if (!seen[k]) { seen[k] = 1; L.push(o); } });
    hid.forEach(function (o) { o.layers.disableAll(); }); R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false; var i = 0;
    (function next() { if (i) L[i - 1].layers.disableAll(); if (i >= L.length) { hid.forEach(function (o) { o.layers.set(0); }); R.shadowMap.autoUpdate = auto; R.shadowMap.needsUpdate = need || auto; done(); return; } L[i].layers.enable(0); i++; try { R.render(S, C); } catch (e) {} setTimeout(function () { requestAnimationFrame(next); }, 0); })();
  }
  window.DRStory = { N: N, reduce: reduce, scene: function (o) { var me = this; if (FILM) return; function go() { if (FILM) return; draw = o.draw; onq = o.quality; pos = want; me.ready = true; if (!window._hold) draw(pos, reduce ? 0 : (performance.now() - t0) / 1000, 0); doc.body.classList.add('ready'); setTimeout(function () { if (!FILM) doc.body.classList.add('live'); }, 1100); } if (o.warm && !window._hold) warm(o.warm[0], o.warm[1], o.warm[2], go); else go(); if (reduce) addEventListener('resize', function () { draw(want, 0, 0); }); }, fail: function (e) { if (!FILM && ST) toFilm(); doc.body.classList.add('nogl'); if (window.console) console.warn('story', e); }, draw: function (p, t, dt) { draw(p, t, dt); }, go: function (i) { scrollTo(0, tops[i]); }, state: function () { return { p: want, playing: playing, held: held, q: q, film: FILM, per: per, bad: pace.bad, mean: pace.mean, half: half }; }, mood: mood, ready: false };
  requestAnimationFrame(frame);
  /* the live scene loads after the page is already usable */
  var Q = (doc.body.getAttribute('data-load') || '').split(' ').filter(Boolean); function load() { if (!Q.length) return; var x = doc.createElement('script'); x.src = Q.shift(); x.onload = load; x.onerror = function () { DRStory.fail('script'); }; doc.body.appendChild(x); } if (ST && !window._hold && weak()) { toFilm(); pos = want; film(pos); } else setTimeout(load, 80);
})();
