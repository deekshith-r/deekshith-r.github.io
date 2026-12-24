/* Sound of the 3D films: the recorded voice and a club track in one mix, on one clock.
   The track has two layers that run together: the melody, and the drums with the bass. While a line is spoken the drums go behind a filter, as a DJ does;
   before a new scene they build up, and the scene changes exactly on the drop. The same clock moves the picture.
   DRSound.open(id, n) loads; .play(part) inside a tap; .pause(); .seek(part); .now() tells where the film is */
(function () {
  'use strict';
  var DIR = document.currentScript.src.replace(/dr-sound\.js.*$/, ''), VV = '?v=15', MV = '?v=2', X = null, G = {}, id = null, N = 0, J = null, M = null, buf = {}, src = [], line = [], state = 'off', mute = false, base = 0, wall = 0, held = 0, run = 0, BIG = {};
  function get(u) { return buf[u] = buf[u] || fetch(DIR + u).then(function (r) { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { X.decodeAudioData(b, ok, no); }); }).catch(function (e) { buf[u] = null; throw e; }); }
  function json(u) { return fetch(DIR + u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  function gain(to, v) { var g = X.createGain(); g.gain.value = v; g.connect(to); return g; }
  function build() {
    if (X) return true; var C = window.AudioContext || window.webkitAudioContext; if (!C) return false; try { X = new C({ latencyHint: 'playback' }); } catch (e) { try { X = new C(); } catch (x) { return false; } }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} /* iPhones: sound even when the ring switch is off */
    var out = X.createDynamicsCompressor(); out.threshold.value = -7; out.knee.value = 6; out.ratio.value = 8; out.attack.value = .003; out.release.value = .16; out.connect(X.destination);
    G.all = gain(out, mute ? 0 : 1); G.voice = gain(G.all, 1.12); G.mus = gain(G.all, 1); G.base = gain(G.mus, 0); G.lp = X.createBiquadFilter(); G.lp.type = 'lowpass'; G.lp.frequency.value = 300; G.lp.Q.value = 1.1; G.beat = gain(G.mus, 0); G.lp.connect(G.beat); G.dip = X.createBiquadFilter(); G.dip.type = 'peaking'; G.dip.frequency.value = 1900; G.dip.Q.value = .6; G.dip.connect(G.base); G.fx = gain(G.mus, 1); return true;
  }
  /* the plan of the film: when each part starts, when its line is spoken, and when the next part begins, always on a bar */
  function dur(i) { var d = J && J[id + '-' + i]; return d ? d.d : 6; }
  function plan(from) {
    var B = M.bar, b = B / 4, t = 0; line = []; for (var i = from; i < N; i++) { var first = i === from, last = i === N - 1, lead = first ? (i === 0 ? 2 * B : b * 2) : B, v = t + lead, e = v + dur(i), n = Math.ceil((e + (BIG[i] ? B : 0) + Math.max(.7, B * .42)) / B) * B; if (last) n = Math.ceil((e + .6) / B) * B + 4 * B; line[i] = { a: t, v: v, e: e, z: n, last: last }; t = n; }
  }
  function off() { src.forEach(function (s) { try { s.onended = null; s.stop(); } catch (e) {} }); src = []; }
  function put(b, to, at, o) { var s = X.createBufferSource(), k = Math.max(0, X.currentTime - at); s.buffer = b; s.connect(to); if (o && o.loop) { s.loop = true; s.loopStart = .2; s.loopEnd = .2 + M.len; s.start(Math.max(at, X.currentTime), .2 + k % M.len); } else { var h = (o && o.skip) || 0; if (h + k >= b.duration) return null; s.start(Math.max(at, X.currentTime), h + k); } src.push(s); return s; }
  function set(p, v, t, c) { p.setTargetAtTime(v, Math.max(X.currentTime, t), c); }
  /* the hand on the mixer */
  function mix(from) {
    var g = G.beat.gain, f = G.lp.frequency, h = G.base.gain, d = G.dip.gain, B = M.bar; [g, f, h, d].forEach(function (p) { p.cancelScheduledValues(0); }); g.setValueAtTime(0, X.currentTime); f.setValueAtTime(260, X.currentTime); h.setValueAtTime(0, X.currentTime);
    for (var i = from; i < N; i++) { var q = line[i], A = base + q.a, V = base + q.v, E = base + q.e, Z = base + q.z;
      if (i === from && i === 0) { set(h, .85, A, .25); set(g, .5, A, .4); f.setValueAtTime(240, A); f.exponentialRampToValueAtTime(15000, A + B * 1.65); set(g, .95, A + B, .3); } else { set(f, 17000, A, .012); set(g, 1.0, A, .012); set(h, .85, A, .03); }
      set(d, -8, V - .15, .12); set(h, .27, V - .20, .12); set(g, .42, V - .20, .10); set(f, 210, V - .28, .11);         /* the voice comes in: only the low pulse stays */
      set(h, .62, E + .02, .22); set(d, 0, E, .2);
      if (q.last) { set(f, 17000, E + .3, .10); set(g, 1, E + .3, .10); set(h, .9, E + .3, .2); set(h, 0, Z - 1.6, .55); set(g, 0, Z - 1.6, .45); set(f, 200, Z - 1.6, .5); }
      else { set(g, .62, E + .02, .2); var r = Math.max(E + .05, Z - B); f.setTargetAtTime(420, r, .1); f.setTargetAtTime(5200, r + (Z - r) * .35, (Z - r) * .34); set(g, 0, Z - .11, .012); }   /* builds up, a breath of silence, then the drop */
    }
  }
  function lines(from, my) { for (var i = from; i < N; i++) (function (i) { var q = line[i], wait = Math.max(0, (q.a - now().t - 14) * 1000); timers.push(setTimeout(function () { if (my !== run) return; get('voice/' + id + '-' + i + '.mp3' + VV).then(function (b) { if (my === run) put(b, G.voice, base + q.v); }).catch(function () {}); }, i < from + 2 ? 0 : wait)); })(i); }
  var timers = [];
  function begin(from, my) {
    var L = 'music/' + id; return Promise.all([get(L + '-base.mp3' + MV), get(L + '-beat.mp3' + MV), get(L + '-fill.mp3' + MV).catch(function () { return null; }), get('music/hit.mp3' + MV).catch(function () { return null; }), get('voice/' + id + '-' + from + '.mp3' + VV).catch(function () { return null; })]).then(function (b) {
      if (my !== run) return; plan(from); base = X.currentTime + .08; put(b[0], G.dip, base, { loop: 1 }); put(b[1], G.lp, base, { loop: 1 }); mix(from);
      for (var i = from; i < N; i++) { var q = line[i]; if (b[3] && (i > from || i > 0)) { var hg = gain(G.fx, i === from ? .5 : .85); put(b[3], hg, base + q.a, { skip: .2 }); } if (q.last) { if (b[3]) put(b[3], gain(G.fx, .8), base + q.e + .3, { skip: .2 }); continue; } if (b[2]) { var fg = gain(G.fx, .1); fg.gain.setTargetAtTime(.62, base + q.e, .1); put(b[2], fg, base + q.z - M.bar, { skip: .2 }); } }
      lines(from, my); state = 'on'; wall = 0;
    });
  }
  function clear() { run++; timers.forEach(clearTimeout); timers = []; }
  /* without sound (old browser, or files that do not load) the film still runs, on the clock of the computer */
  function dumb(from) { M = M || { bar: 2, len: 64 }; plan(from); state = 'on'; wall = performance.now() / 1000; }
  function start(from) { clear(); var my = run; if (X && src.length) off(); state = 'load'; held = 0; return Promise.all([J || json('voice/lines.json' + VV).then(function (j) { J = j; }), M && M.id === id || json('music/beats.json' + MV).then(function (j) { M = j[id]; M.id = id; })]).then(function () { if (my !== run) return; if (!X) throw 0; return Promise.race([begin(from, my), new Promise(function (o, no) { setTimeout(function () { if (state === 'load') no(new Error('slow')); }, 15000); })]); }).catch(function (e) { if (my === run) { clear(); dumb(from); } }); }
  function time() { return wall ? (held || performance.now() / 1000) - wall : X.currentTime - base; }
  function now() { if (state !== 'on' && state !== 'hold') return { t: 0, i: -1 }; var t = time(), i = line.findIndex(function (q) { return q; }), f = i; while (i < N - 1 && t >= line[i].z) i++; var q = line[i]; return { t: t, i: i, first: i === f, a: q.a, v: q.v, e: q.e, z: q.z, u: Math.max(0, Math.min(1, (t - q.a) / (q.z - q.a))), end: q.last && t >= q.z }; }
  window.DRSound = {
    unlock: function () { if (build() && X.state !== 'running') X.resume(); },
    open: function (k, n, big) { id = k; N = n; (big || []).forEach(function (i) { BIG[i] = 1; }); }, mute: function (m) { mute = m; if (X) G.all.gain.setTargetAtTime(m ? 0 : 1, X.currentTime, .05); },
    play: function (i) { if (build() && X.state !== 'running') X.resume(); return start(i); }, seek: function (i) { if (X && X.state !== 'running') X.resume(); return start(i); },
    pause: function () { if (state !== 'on') return; state = 'hold'; if (wall) held = performance.now() / 1000; else X.suspend(); }, resume: function () { if (state !== 'hold') return; state = 'on'; if (wall) { wall += performance.now() / 1000 - held; held = 0; } else X.resume(); },
    stop: function () { clear(); state = 'off'; if (X) { off(); X.suspend && X.suspend(); } }, now: now, total: function () { return line.length ? line[N - 1].z : 0; }, line: function (i) { return J && J[id + '-' + i]; }, plan: function () { return line; }, state: function () { return { s: state, ctx: X && X.state, wall: !!wall, beat: G.beat ? +G.beat.gain.value.toFixed(3) : 0, lp: G.lp ? Math.round(G.lp.frequency.value) : 0, base: G.base ? +G.base.gain.value.toFixed(3) : 0 }; },
    warm: function () { ['music/beats.json' + MV, 'voice/lines.json' + VV, 'music/' + id + '-base.mp3' + MV, 'music/' + id + '-beat.mp3' + MV, 'voice/' + id + '-0.mp3' + VV].forEach(function (u) { fetch(DIR + u).catch(function () {}); }); }
  };
  addEventListener('pagehide', function () { if (X && state !== 'off') { clear(); off(); state = 'off'; } });
})();
