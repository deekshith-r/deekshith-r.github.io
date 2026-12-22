/* The recorded voice of the avatar and of the 3D stories: one player for every page.
   DRVoice.play('tour-0', { from: 0, mark: function (sentence) {}, level: function (0..1) {}, end: fn, fail: fn }) */
(function () {
  'use strict';
  var BASE = document.currentScript.src.replace(/dr-voice\.js.*$/, '') + 'voice/', V = '?v=10', D = null, got = null, A = null, now = null, raf = 0, warmed = {};
  function data() { return got = got || fetch(BASE + 'lines.json' + V).then(function (r) { if (!r.ok) throw new Error('lines'); return r.json(); }).then(function (j) { return D = j; }).catch(function (e) { got = null; throw e; }); }
  function el() {
    if (A) return A; A = new Audio(); A.preload = 'auto'; A.setAttribute('playsinline', '');
    A.addEventListener('ended', function () { finish('end'); }); A.addEventListener('error', function () { if (now && now.src) finish('fail'); }); A.addEventListener('playing', function () { if (now) { now.began = true; clearTimeout(now.tm); } }); return A;
  }
  function finish(k) { var n = now; if (!n) return; now = null; clearTimeout(n.tm); cancelAnimationFrame(raf); if (n.o.level) n.o.level(0); if (n.o[k]) n.o[k](); }
  function step() { var n = now; if (!n) return; raf = requestAnimationFrame(step); var d = D && D[n.id]; if (!d || !n.began) return; var t = A.currentTime, k = d.s.length - 1; while (k > 0 && t < d.s[k] - .06) k--; if (k !== n.k) { n.k = k; if (n.o.mark) n.o.mark(k); } if (n.o.level) { var x = t * 25, i = Math.floor(x), a = +d.e[i] || 0, b = +d.e[i + 1] || 0; n.o.level((a + (b - a) * (x - i)) / 9); } }
  function play(id, o) {
    stop(); var a = el(), n = now = { id: id, o: o || {}, k: -1, began: false }; n.src = true;
    if (a.dataset.id !== id) { a.dataset.id = id; a.src = BASE + id + '.mp3' + V; } /* started inside the visitor's tap, so that phones allow the sound */
    var from = n.o.from || 0; if (!from) { try { a.currentTime = 0; } catch (e) {} } else data().then(function (d) { if (now === n && d[id]) a.currentTime = d[id].s[from] || 0; });
    var p = a.play(); if (p && p.catch) p.catch(function (e) { if (now === n && e.name !== 'AbortError') finish('fail'); }); data().catch(function () {}); n.tm = setTimeout(function () { if (now === n && !n.began) finish('fail'); }, 7000); raf = requestAnimationFrame(step);
  }
  function stop() { var n = now; now = null; cancelAnimationFrame(raf); if (n) { clearTimeout(n.tm); if (n.o.level) n.o.level(0); } if (A && !A.paused) A.pause(); }
  function warm(id) { if (warmed[id]) return; warmed[id] = true; fetch(BASE + id + '.mp3' + V).catch(function () { warmed[id] = false; }); }
  addEventListener('pagehide', stop);
  window.DRVoice = { play: play, stop: stop, warm: warm, data: data, state: function () { return now ? { id: now.id, k: now.k, t: A.currentTime, began: now.began } : null; } };
})();
