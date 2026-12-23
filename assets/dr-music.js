/* Soft music for the 3D stories: one original piece for each project. It follows the recorded voice: quiet while a line is spoken,
   a little fuller in the pauses, and it stops with the story. DRMusic.start(id) inside a tap, DRMusic.stop() */
(function () {
  'use strict';
  var BASE = document.currentScript.src.replace(/dr-music\.js.*$/, '') + 'music/', V = '?v=1', LEN = { drone: 58.1818, stock: 62.6087, face: 48, library: 56.8421, records: 49.6552, route: 55.3846 };
  var X = null, vol = null, dip = null, src = null, id = null, buf = {}, tm = 0, on = false, run = 0, lines = null, LOW = .15, HIGH = .50;
  function data(k) { return buf[k] = buf[k] || fetch(BASE + k + '.mp3' + V).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { X.decodeAudioData(b, ok, no); }); }).catch(function (e) { buf[k] = null; throw e; }); }
  /* is a line being spoken now, or in the next moment? The stored loudness of the voice tells it before it is heard */
  function talking() { var s = window.DRVoice && DRVoice.state(); if (!s) return 0; if (!s.began) return 1; var d = lines && lines[s.id]; if (!d) return 1; for (var i = Math.max(0, Math.floor((s.t - .10) * 25)), n = Math.floor((s.t + .45) * 25); i <= n; i++) if ((+d.e[i] || 0) > 0) return 1; return s.t < d.d - .3 ? .72 : 0; }
  function follow() { if (!on) return; var t = X.currentTime, k = talking(), g = HIGH + (LOW - HIGH) * k; vol.gain.setTargetAtTime(g, t, g < (follow.g || HIGH) ? .06 : .55); dip.gain.setTargetAtTime(-9 * k, t, .2); follow.g = g; }
  function start(k) {
    if (!LEN[k]) return; on = true; var my = ++run; if (!X) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; X = new C(); dip = X.createBiquadFilter(); dip.type = 'peaking'; dip.frequency.value = 1900; dip.Q.value = .6; vol = X.createGain(); vol.gain.value = 0; dip.connect(vol); vol.connect(X.destination); }
    if (X.state === 'suspended') X.resume(); if (window.DRVoice) DRVoice.data().then(function (d) { lines = d; }).catch(function () {});
    clearInterval(tm); tm = setInterval(follow, 60); if (src && id === k) return;
    data(k).then(function (b) { if (my !== run || !on || src) return; id = k; src = X.createBufferSource(); src.buffer = b; src.loop = true; src.loopStart = .2; src.loopEnd = .2 + LEN[k]; var f = X.createGain(); f.gain.setValueAtTime(0, X.currentTime); f.gain.linearRampToValueAtTime(1, X.currentTime + 1.6); src.connect(f); f.connect(dip); src.start(0, .2); }).catch(function () {});
  }
  function stop() { if (!on) return; on = false; var my = ++run, s = src; clearInterval(tm); if (!X) return; vol.gain.cancelScheduledValues(X.currentTime); vol.gain.setTargetAtTime(0, X.currentTime, .28); setTimeout(function () { if (my !== run) return; if (s) { try { s.stop(); } catch (e) {} src = null; } if (X.suspend) X.suspend(); }, 1500); }
  function warm(k) { if (LEN[k]) fetch(BASE + k + '.mp3' + V).catch(function () {}); }
  addEventListener('pagehide', function () { if (src) try { src.stop(); } catch (e) {} });
  window.DRMusic = { start: start, stop: stop, warm: warm, state: function () { return { on: on, id: id, playing: !!src, gain: vol ? +vol.gain.value.toFixed(3) : 0, ctx: X && X.state }; } };
})();
