/* 3D scroll stories: the page scroll moves the scene, and Play moves on by itself with the recorded voice.
   <body data-voice="drone"> uses the clips drone-0, drone-1 ... A page gives its scene with DRStory.scene({ draw: function (part, seconds, step) {}, quality: function (0..1) {} }) */
(function () {
  'use strict';
  var doc = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, S = [].slice.call(doc.querySelectorAll('main section')), N = S.length, $ = function (q) { return doc.querySelector(q); }, ID = doc.body.getAttribute('data-voice');
  /* ---------- scroll position as a story position: 0 is the first part, N-1 the last ---------- */
  var tops = [], pos = 0, want = 0, dots = $('.dots');
  function measure() { tops = S.map(function (s) { return s.offsetTop + s.offsetHeight / 2 - innerHeight / 2; }); tops[0] = 0; tops[N - 1] = Math.min(tops[N - 1], doc.documentElement.scrollHeight - innerHeight); read(); }
  function read() { var y = scrollY, i = 0; while (i < N - 2 && y > tops[i + 1]) i++; want = Math.max(0, Math.min(N - 1, i + (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]))); $('.line').style.transform = 'scaleX(' + (want / (N - 1)).toFixed(4) + ')'; var k = Math.round(want); S.forEach(function (s, n) { s.classList.toggle('on', n === k); }); [].forEach.call(dots.children, function (b, n) { b.classList.toggle('on', n === k); if (n === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
  S.forEach(function (s, i) { var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', s.querySelector('h1,h2').textContent); b.addEventListener('click', function () { stop(); scrollTo({ top: tops[i], behavior: reduce ? 'auto' : 'smooth' }); }); dots.appendChild(b); });

  /* ---------- play: moves on by itself, with the voice ---------- */
  var VO = window.DRVoice, playing = false, mute = false, run = 0, tm = 0, glide = null; try { mute = localStorage.getItem('dr-tour-mute') === '1'; } catch (e) {}
  function icons() { var p = $('#play'), m = $('#mute'); p.innerHTML = '<i class="fa-solid fa-' + (playing ? 'pause' : 'play') + '" aria-hidden="true"></i><span>' + (playing ? 'Pause' : 'Play') + '</span>'; m.firstChild.className = 'fa-solid fa-volume-' + (mute ? 'xmark' : 'high'); m.setAttribute('aria-label', mute ? 'Turn voice on' : 'Turn voice off'); m.hidden = !VO; }
  function hush() { run++; clearTimeout(tm); glide = null; if (VO) VO.stop(); }
  function stop() { if (!playing) return; playing = false; hush(); icons(); }
  function part(i, now) {
    var my = run, ms = Math.max(3800, 1200 + S[i].querySelector('.c').textContent.split(/\s+/).length * 300); if (Math.abs(scrollY - tops[i]) > 2) glide = { a: scrollY, b: tops[i], t: performance.now(), ms: reduce ? 1 : 2300 };
    function next() { if (my !== run) return; if (i >= N - 1) { stop(); return; } tm = setTimeout(function () { if (my === run) part(i + 1); }, 550); }
    if (mute || !VO) { tm = setTimeout(next, ms); return; }
    function say() { if (my !== run) return; VO.play(ID + '-' + i, { end: next, fail: function () { if (my === run) tm = setTimeout(next, ms); } }); if (i < N - 1) VO.warm(ID + '-' + (i + 1)); }
    if (now) say(); else tm = setTimeout(say, 1000); /* the first line starts inside the tap, so that phones allow the sound */
  }
  function play() { if (playing) { stop(); return; } hush(); playing = true; icons(); var i = Math.round(want); if (i >= N - 1) i = 0; part(i, true); }
  $('#play').addEventListener('click', play); [].forEach.call(doc.querySelectorAll('[data-play]'), function (b) { b.addEventListener('click', play); }); [].forEach.call(doc.querySelectorAll('[data-again]'), function (b) { b.addEventListener('click', function () { stop(); scrollTo(0, 0); want = 0; play(); }); });
  $('#mute').addEventListener('click', function () { mute = !mute; try { localStorage.setItem('dr-tour-mute', mute ? '1' : '0'); } catch (e) {} icons(); if (playing) { hush(); part(Math.round(want), true); } });
  ['wheel', 'touchmove'].forEach(function (e) { addEventListener(e, stop, { passive: true }); }); addEventListener('keydown', function (e) { if (/Arrow|Page|Home|End/.test(e.key)) stop(); if (e.key === ' ' && e.target === doc.body) { e.preventDefault(); play(); } }); doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); });
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', measure); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure); addEventListener('load', measure); measure(); icons();

  /* ---------- one loop for everything; if a device is slow, the picture gets a little coarser instead of jumping ---------- */
  var draw = null, onq = null, q = 1, sum = 0, cnt = 0, t0 = performance.now(), lt = t0;
  function frame(n) {
    var raw = n - lt, dt = Math.min(.05, raw / 1000); lt = n;
    if (glide) { var u = Math.min(1, (n - glide.t) / glide.ms), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; scrollTo(0, glide.a + (glide.b - glide.a) * e); if (u >= 1) glide = null; }
    pos += (want - pos) * (reduce ? 1 : Math.min(1, dt * 5)); if (Math.abs(want - pos) < .0004) pos = want;
    if (!window._hold) { if (draw && !doc.hidden) { draw(pos, reduce ? 0 : (n - t0) / 1000, dt); if (raw < 160) { sum += raw; cnt++; } if (cnt >= 50) { var av = sum / cnt; sum = cnt = 0; if (av > 23 && q > .56 && onq) { q = Math.max(.55, q * .82); onq(q); } } } requestAnimationFrame(frame); }
  }
  window.DRStory = { N: N, reduce: reduce, scene: function (o) { draw = o.draw; onq = o.quality; pos = want; doc.body.classList.add('ready'); this.ready = true; if (reduce) addEventListener('resize', function () { draw(want, 0, 0); }); }, fail: function (e) { doc.body.classList.add('nogl'); if (window.console) console.warn('story', e); }, draw: function (p, t, dt) { draw(p, t, dt); }, go: function (i) { scrollTo(0, tops[i]); }, state: function () { return { p: want, playing: playing, q: q }; }, ready: false };
  requestAnimationFrame(frame);
})();
