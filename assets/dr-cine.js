/* The six project films as real video files: drawn beforehand from the 3D scenes at 60 frames a second, so they play sharp and smooth on every computer and phone.
   While somebody reads and scrolls, the video of the part in view runs silently behind the text and flies on to the next part; Play runs the whole film with its sound track,
   which is the clock that the pictures follow. Gives the story player the same functions as dr-sound.js. If a device cannot play the files, or is offline, the 3D scene is drawn live. */
(function () {
  'use strict';
  var doc = document, body = doc.body, id = body.getAttribute('data-voice'), DIR = doc.currentScript.src.replace(/dr-cine\.js.*$/, ''), VV = '?v=16', GL = 2.6;
  if (/[?&]live\b/.test(location.search) || window._hold) return;
  var tv = doc.createElement('video'), can = { w: tv.canPlayType && tv.canPlayType('video/mp4; codecs="hvc1.2.4.L153.B0"'), p: tv.canPlayType && tv.canPlayType('video/mp4; codecs="avc1.64002a"') }; if (!can.w && !can.p || navigator.onLine === false) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, box = doc.createElement('div'), V = [], A = null, act = 0, P = null, F = [0], J = null, N = 0, cur = -1, mode = 'read', mute = false, shape = '', dead = false, began = false, loop = 0, onbad = null, swap = 0, held = false, lead = 0; box.id = 'film'; box.setAttribute('aria-hidden', 'true');
  function sh() { var s = innerWidth < innerHeight ? 'p' : 'w', c = matchMedia('(pointer:coarse)').matches; if (s === 'p' && !(P.p && can.p)) s = ''; if (s === 'w' && !(P.v && can.w)) s = c && P.p && can.p ? 'p' : ''; return s; }
  /* the files of a film: the opening with the name of the project, the film itself in one or more pieces, and the closing */
  function url(n) { return (shape === 'p' ? '/Projects/films/' : DIR + 'films/') + (shape === 'p' ? P.np : P.nw)[n] + '.mp4?v=' + P.v; }
  function file(T) { var n = 0; while (n < F.length - 1 && T >= F[n + 1] - .001) n++; return n; }
  function mk(k) { var v = doc.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.n = -1; ['playsinline', 'muted', 'disablepictureinpicture'].forEach(function (a) { v.setAttribute(a, ''); }); v.setAttribute('controlslist', 'nodownload noremoteplayback'); v.disableRemotePlayback = true; v.preload = 'auto'; v.style.zIndex = 2 - k; v.style.opacity = k ? 0 : 1; v.addEventListener('error', function () { if (v.n >= 0) fail(); }); box.appendChild(v); return v; }
  function fail() { if (dead) return; dead = true; V.forEach(function (v) { v.n = -1; v.removeAttribute('src'); v.load(); }); if (A) A.pause(); box.remove(); body.classList.remove('cine', 'rolling'); if (onbad) onbad(); }
  function run(v) { if (still && mode === 'read') return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function at(v) { return v.currentTime + (F[Math.max(0, v.n)] || 0); }
  /* brings a video to a time of the film and calls back when its picture is there */
  function place(v, T, f) {
    var n = file(T), my = v.my = (v.my || 0) + 1, t = T - F[n], done = 0; function ok() { if (done++ || my !== v.my || dead) return; clearTimeout(tm); if (f) f(); } var tm = setTimeout(ok, 9000);
    function go() { if (my !== v.my) return; v.addEventListener('seeked', function s() { v.removeEventListener('seeked', s); if (v.requestVideoFrameCallback && !v.paused) { v.requestVideoFrameCallback(ok); setTimeout(ok, 350); } else ok(); }); v.currentTime = t + .0005; }
    if (v.n !== n) { v.n = n; v.src = url(n); v.addEventListener('loadedmetadata', function one() { v.removeEventListener('loadedmetadata', one); go(); }); } else go();
  }
  /* the second video starts at the new place and comes in over the first one */
  function show(b, ms) { var a = V[1 - V.indexOf(b)]; b.style.transition = 'none'; b.style.opacity = ms ? 0 : 1; b.style.zIndex = 2; a.style.zIndex = 1; if (ms) { b.offsetWidth; b.style.transition = 'opacity ' + ms + 'ms linear'; b.style.opacity = 1; } act = V.indexOf(b); loop = 0; setTimeout(function () { if (V[act] === b) { a.pause(); a.style.transition = 'none'; a.style.opacity = 0; } }, ms + 70); }
  function fade(T, ms) { var my = ++swap, b = V[1 - act]; b.playbackRate = 1; place(b, T, function () { if (my === swap) show(b, ms); }); run(b); if (b.paused || b.readyState < 2) b.addEventListener('canplay', function c() { b.removeEventListener('canplay', c); if (my === swap) run(b); }); }
  function side(i) { var W = innerWidth, H = innerHeight, up = shape === 'p'; box.classList.toggle('fit', up); if (up) { var w = Math.min(W, H * 9 / 16), h; if (mode !== 'play' && W < H) w = W; h = w * 16 / 9; V.forEach(function (v) { v.style.width = w + 'px'; v.style.height = h + 'px'; v.style.left = (W - w) / 2 + 'px'; v.style.top = (mode === 'play' ? Math.max(0, (H - h) / 2) : i === 0 || i === N - 1 ? Math.min(0, H - h) / 2 : 0) + 'px'; }); box.style.transform = 'none'; glow(); return; } V.forEach(function (v) { v.style.width = v.style.height = v.style.left = v.style.top = ''; }); var s = i === 0 ? .55 : i % 2 ? -1 : 1; box.style.transform = mode === 'play' ? 'none' : 'translateX(' + (s * 16.5).toFixed(1) + '%) scale(' + (i === 0 ? 1.19 : 1.34) + ')'; }
  /* above and below the picture its own colours go on, very soft */
  var gc = null, gt = 0; function glow() { if (!gc) { gc = doc.createElement('canvas'); gc.width = 18; gc.height = 32; gc.className = 'gl'; box.insertBefore(gc, box.firstChild); } var n = performance.now(); if (n - gt < 180) return; gt = n; var v = V[act]; if (v && v.readyState > 1) try { gc.getContext('2d').drawImage(v, 0, 0, 18, 32); } catch (e) {} }
  /* while somebody reads, the opening and the closing of the film are left out */
  function lo(i) { return i ? P.parts[i].a + GL : P.r || .3; } function hi(i) { return i === N - 1 && P.o ? P.o : P.parts[i].z; }
  function part(i) { if (i === cur) return; var up = i === cur + 1 && cur >= 0; cur = i; side(i); if (!began) return; var q = P.parts[i]; fade(up ? q.a + .05 : lo(i), up ? 260 : 420); }
  function snd() { if (A) return; A = doc.createElement('audio'); A.preload = 'auto'; A.src = DIR + 'films/' + P.snd + '.m4a?v=' + P.v; A.addEventListener('error', function () { A.bad = 1; }); }
  function clock() { return mode === 'play' && A && !A.bad && !lead ? A.currentTime : at(V[act]); }
  /* starts sound and picture together at one time of the film */
  function begin(T) { var v = V[act], my = ++lead; swap++; held = false; v.playbackRate = 1; v.style.transition = 'none'; v.style.opacity = 1; V[1 - act].pause(); V[1 - act].style.opacity = 0; if (A && !A.paused) A.pause();
    return new Promise(function (ok) { place(v, T, function () { if (my !== lead || mode !== 'play') { ok(); return; } function on() { if (my !== lead) return; lead = 0; if (held) { v.pause(); A.pause(); } ok(); } if (A.bad) { on(); return; } A.currentTime = at(v) + .03; var p = A.play(); if (p && p.then) p.then(on, function () { A.bad = 1; on(); }); else on(); }); run(v); if (v.readyState < 2) v.addEventListener('canplay', function c() { v.removeEventListener('canplay', c); if (!held) run(v); }); }); }
  var C = window.DRCine = {
    ok: function () { return !dead; },
    start: function (n, ready, bad) { /* n parts; ready() when the first picture is there, bad() when video does not work here */
      N = n; onbad = bad; V = [mk(0), mk(1)]; body.insertBefore(box, body.firstChild); body.classList.add('cine'); fetch(DIR + 'voice/lines.json' + VV).then(function (r) { return r.json(); }).then(function (j) { J = j; }).catch(function () {});
      fetch(DIR + 'films/plan.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { P = j[id]; if (!P || !P.v || P.parts.length !== N || !sh()) throw 0; shape = sh(); F = shape === 'p' ? P.fp || [0] : P.f || [0]; var i = Math.max(0, cur), v = V[0]; began = true; place(v, lo(i), function () { body.classList.add('rolling'); ready(); setTimeout(snd, 1500); }); run(v); v.addEventListener('canplay', function c() { v.removeEventListener('canplay', c); run(v); }); setTimeout(function () { if (v.readyState < 2) fail(); }, 20000); }).catch(fail);
      addEventListener('resize', function () { if (!dead && began) side(cur); if (dead || !began || !sh() || sh() === shape) return; var T = clock(); shape = sh(); F = shape === 'p' ? P.fp || [0] : P.f || [0]; V.forEach(function (v) { v.n = -1; }); side(cur); if (mode === 'play') { var h = held; begin(T).then(function () { if (h) C.pause(); }); } else fade(T, 200); });
      doc.addEventListener('visibilitychange', function () { if (dead || !began || mode === 'play') return; if (doc.hidden) V.forEach(function (v) { v.pause(); }); else run(V[act]); });
    },
    /* called in every frame */
    tick: function (want) {
      if (dead || !began) { cur = Math.max(0, Math.min(N - 1, Math.round(want))); return; } if (shape === 'p') glow(); var v = V[act], o = V[1 - act];
      if (mode === 'read') { part(Math.max(0, Math.min(N - 1, Math.round(want)))); var q = P.parts[cur], t = at(v), h = hi(cur), z = Math.min(h, F[v.n + 1] || 1e9); if (!loop && !still && (t > z - .9 && t < h + 2 || v.ended)) { loop = 1; fade(lo(cur), 700); } return; }
      if (held || lead || !A || A.bad) return; var a = A.currentTime, nx = F[v.n + 1];
      if (nx && a > nx - (v.n ? 3 : 5) && o.n !== v.n + 1) { o.pause(); place(o, nx); } if (nx && a >= nx - .05 && o.n === v.n + 1 && !o.on) { o.on = 1; o.playbackRate = 1; run(o); var g = function () { o.on = 0; if (mode === 'play') show(o, 0); }; if (o.requestVideoFrameCallback) o.requestVideoFrameCallback(g); else setTimeout(g, 40); return; }
      if (v.seeking || v.readyState < 3 || o.on) return; var d = at(v) - a; if (Math.abs(d) > .4) { place(v, a + .12); run(v); } else if (Math.abs(d) > .05) { var r = d > 0 ? .95 : 1.05; if (v.playbackRate !== r) v.playbackRate = r; } else if (v.playbackRate !== 1 && Math.abs(d) < .012) v.playbackRate = 1;
    },
    /* inside the tap: phones allow sound only from here on */
    unlock: function () { if (!P) return; snd(); A.muted = mute; var p = A.play(); if (p && p.then) p.then(function () { if (lead || mode === 'read') A.pause(); }, function () {}); },
    open: function () {}, warm: function () {}, mute: function (m) { mute = m; if (A) A.muted = m; },
    play: function (i) { mode = 'play'; cur = i; side(i); return begin(i ? P.parts[i].a : 0); },
    seek: function (i) { cur = i; return begin(P.parts[i].a); },
    pause: function () { held = true; V[act].pause(); if (A) A.pause(); }, resume: function () { held = false; run(V[act]); if (A && !A.bad) { var p = A.play(); if (p && p.catch) p.catch(function () {}); } },
    stop: function () { var i = C.now().i; mode = 'read'; lead++; lead = 0; held = false; if (A) A.pause(); cur = i < 0 ? 0 : i; V[act].playbackRate = 1; side(cur); fade(lo(cur), 300); },
    now: function () { if (!P || !began) return { t: 0, i: -1 }; var t = clock(), i = 0; while (i < N - 1 && t >= P.parts[i].z - .001) i++; var q = P.parts[i]; return { t: t, i: i, first: false, a: q.a, v: q.v, e: q.e, z: q.z, u: Math.max(0, Math.min(1, (t - q.a) / (q.z - q.a))), end: mode === 'play' && !lead && (t >= P.total - .1 || A && A.ended) }; },
    total: function () { return P ? P.total : 0; }, line: function (i) { return P && P.lines ? P.lines[i] : J && J[id + '-' + i]; }, plan: function () { return P ? P.parts : []; },
    state: function () { var v = V[act], k = v && v.getVideoPlaybackQuality && v.getVideoPlaybackQuality(); return { mode: mode, act: act, file: v && v.n, t: v && +at(v).toFixed(2), snd: A && +A.currentTime.toFixed(2), paused: v && v.paused, rate: v && v.playbackRate, w: v && v.videoWidth, h: v && v.videoHeight, dead: dead, bad: A && A.bad, drop: k ? [k.droppedVideoFrames, k.totalVideoFrames] : null }; }
  };
})();
