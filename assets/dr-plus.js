/* Main site extras: avatar tools (tour, outfit, room view), the talking tour, the skills map, and the loader for the 3D desk and journey map. */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement, SITE = 'https://deekshith-r.github.io', reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var HERE = doc.currentScript.src.replace(/assets\/dr-plus\.js.*$/, ''), $ = function (s, r) { return (r || doc).querySelector(s); };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function outfit() { try { return localStorage.getItem('dr-outfit') === 'casual' ? 'casual' : 'formal'; } catch (e) { return 'formal'; } }
  function go(el, pad) { if (!el) return; var y = el.getBoundingClientRect().top + scrollY - (pad == null ? 70 : pad); scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' }); }

  /* ---------- 1. buttons under the avatar ---------- */
  function tools() {
    var w = $('.globe-wrap'), st = $('.dr-stage'); if (!w || !st) return;
    var b = doc.createElement('div'); b.className = 'dr-tools'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Avatar');
    b.innerHTML = '<button type="button" class="pri" data-t="tour"><i class="fa-solid fa-circle-play" aria-hidden="true"></i> Take the tour</button><button type="button" data-t="outfit"><i class="fa-solid fa-shirt" aria-hidden="true"></i> <span></span></button><button type="button" data-t="room"><i class="fa-solid fa-cube" aria-hidden="true"></i> In your room</button>';
    w.appendChild(b); var lb = $('[data-t="outfit"] span', b);
    function label() { lb.textContent = outfit() === 'formal' ? 'Casual look' : 'Formal look'; }
    label();
    b.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return; t = t.getAttribute('data-t');
      if (t === 'tour') tour.start(); else if (t === 'room') room();
      else { var k = outfit() === 'formal' ? 'casual' : 'formal'; try { localStorage.setItem('dr-outfit', k); } catch (x) {} label(); doc.dispatchEvent(new CustomEvent('dr-outfit', { detail: k })); }
    });
  }

  /* ---------- 2. the avatar in the visitor's room (Android: Scene Viewer, iPhone: AR Quick Look) ---------- */
  var UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), DROID = /Android/.test(UA);
  function place() {
    var f = SITE + '/assets/ar/deekshith-' + outfit();
    if (IOS) { var a = doc.createElement('a'); if (!a.relList || !a.relList.supports || !a.relList.supports('ar')) return false; a.rel = 'ar'; a.href = f + '.usdz#allowsContentScaling=1'; a.appendChild(new Image()); a.style.display = 'none'; doc.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 1000); return true; }
    if (DROID) { location.href = 'intent://arvr.google.com/scene-viewer/1.0?file=' + encodeURIComponent(f + '.glb') + '&mode=ar_preferred&resizable=true&title=' + encodeURIComponent('Deekshith R') + '#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=' + encodeURIComponent(SITE + '/?room=help') + ';end;'; return true; }
    return false;
  }
  function room(mode) {
    var phone = IOS || DROID; if (phone && !mode && place()) return;
    var h = mode === 'open' && phone ? '<p>Point your camera at the floor or a table. The avatar appears there, and you can move it, turn it and resize it.</p><button type="button" class="dr-btn pri big" data-place><i class="fa-solid fa-cube" aria-hidden="true"></i> Place Deekshith in my room</button>'
      : mode === 'help' || phone ? '<p>This phone or browser could not open the room view. Please try again in Chrome on Android or Safari on iPhone. You can still turn the avatar on the page with your finger.</p>'
        : '<div class="dr-qr"><img src="' + HERE + 'assets/ar/qr.svg" width="196" height="196" alt="QR code that opens the room view on a phone"><div><p><b>Scan this with your phone camera.</b></p><p>Then tap the button that appears, and point the camera at the floor or a table. The avatar stands there at about 1 metre tall. You can move it, turn it and resize it.</p><p class="s">Works on most recent Android phones and iPhones.</p></div></div>';
    dialog('Deekshith in your room', h, function (o, close) { var p = $('[data-place]', o); if (p) p.addEventListener('click', function () { if (place()) close(); else { close(); room('help'); } }); });
  }
  function dialog(title, inner, ready) {
    var last = doc.activeElement, o = doc.createElement('div'); o.className = 'dr-sheet'; o.innerHTML = '<div class="bx" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="hd"><b>' + esc(title) + '</b><button type="button" class="x" aria-label="Close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div><div class="bd">' + inner + '</div></div>';
    doc.body.appendChild(o); requestAnimationFrame(function () { o.classList.add('on'); });
    function key(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Tab') { var f = o.querySelectorAll('button,a[href]'); if (e.shiftKey && doc.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && doc.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } } }
    function close() { doc.removeEventListener('keydown', key, true); o.classList.remove('on'); setTimeout(function () { o.remove(); }, 220); if (last && last.focus) last.focus({ preventScroll: true }); }
    doc.addEventListener('keydown', key, true); o.addEventListener('click', function (e) { if (e.target === o || e.target.closest('.x')) close(); }); ($('[data-place]', o) || $('.x', o)).focus(); if (ready) ready(o, close);
  }

  /* ---------- 3. the talking tour ---------- */
  var STOPS = [
    { s: '#home', t: 'Hello, and welcome! I am Deekshith, Assistant Professor of Information Science and Engineering at GM University, Davanagere. Let me show you around. It takes about a minute.' },
    { s: '#about', t: 'I teach every topic from the basics up. My research is in edge AI: making deep learning small enough to run on a drone or a tiny device.' },
    { s: '#skills', t: 'This is my skills map. Tap any skill, and you will see the paper, project or certificate behind it.' },
    { s: '#research', h: '#research .pub', t: 'These are my papers. The latest one checks the health of crops from a drone. You can read a preview here, or watch it as a 3D story.' },
    { s: '#teaching', t: 'I teach networks, algorithms, file structures, big data and real-time data. For these courses I built tools that let students see each idea working.' },
    { s: '#student-projects', t: 'These are projects by students I guided. Their final-year work, ECHO, has a paper accepted for publication.' },
    { s: '#leadership', t: 'Outside the classroom, I coordinate student chapters, hackathons, industrial visits and alumni meets.' },
    { s: '#live', t: 'Here you can try eighteen live projects. They all run in your browser, with nothing to install.' },
    { s: '#journey', t: 'My path began in Chitradurga, passed through Moodbidri and Bengaluru, and brought me to Davanagere.' },
    { s: '#contact', t: 'That is the tour. You can ask me a question right here, or leave a message and I will reply. Thank you for visiting!' }];
  var tour = (function () {
    var box, av, A = null, i = -1, on = false, paused = false, mute = false, tm = 0, cur = null, run = 0, V = null, SY = window.speechSynthesis;
    try { mute = localStorage.getItem('dr-tour-mute') === '1'; } catch (e) {}
    function voice() { /* a male Indian English voice where the device has one, then other male English voices */
      if (V) return V; var L = SY ? SY.getVoices() : [], R = [/prabhat|ravi|rishi|hemant|madhur/i, /google uk english male|daniel|microsoft (ryan|george|guy|andrew|brian|christopher|eric|mark|david)|\b(aaron|arthur|gordon|alex|fred|tom)\b/i], k, f;
      for (k = 0; k < 2; k++) { f = L.filter(function (v) { return /^en/i.test(v.lang) && R[k].test(v.name); }); if (f.length) return V = f.filter(function (v) { return /natural|enhanced|premium/i.test(v.name); })[0] || f[0]; }
      f = L.filter(function (v) { return /^en[-_]IN/i.test(v.lang); }); if (!f.length) f = L.filter(function (v) { return /^en/i.test(v.lang); }); return V = f[0] || null;
    }
    if (SY) { voice(); if (SY.addEventListener) SY.addEventListener('voiceschanged', function () { V = null; voice(); }); }
    function build() {
      box = doc.createElement('div'); box.className = 'dr-tour'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Guided tour');
      box.innerHTML = '<div class="fig"><div class="av" data-dr-3d="tour"></div></div><div class="say"><div class="tx" aria-live="polite"></div><div class="bar"><i></i></div><div class="ct"><button type="button" data-c="back" aria-label="Previous stop"><i class="fa-solid fa-backward-step" aria-hidden="true"></i></button><button type="button" data-c="play" class="pri" aria-label="Pause"><i class="fa-solid fa-pause" aria-hidden="true"></i></button><button type="button" data-c="next" aria-label="Next stop"><i class="fa-solid fa-forward-step" aria-hidden="true"></i></button><button type="button" data-c="mute" aria-label="Turn voice off"><i class="fa-solid fa-volume-high" aria-hidden="true"></i></button><span class="n"></span><button type="button" data-c="end" class="end">End tour</button></div></div>';
      doc.body.appendChild(box); av = $('.av', box); if (window.DRUI && DRUI._avatar) DRUI._avatar(av, { view: 'talk', still: true, ready: function (a) { A = a; if (cur) { a.level(0); a.talk(true); } } });
      box.addEventListener('click', function (e) { var b = e.target.closest('button'), c = b && b.getAttribute('data-c'); if (!c) return; if (c === 'end') end(); else if (c === 'back') show(i - 1); else if (c === 'next') i >= STOPS.length - 1 ? end() : show(i + 1); else if (c === 'mute') { mute = !mute; try { localStorage.setItem('dr-tour-mute', mute ? '1' : '0'); } catch (x) {} icons(); if (!paused) speak(cur ? cur.n : 0); } else if (c === 'play') { if (i >= STOPS.length - 1 && !cur && !paused) { show(0); return; } paused = !paused; icons(); if (paused) hush(); else speak(cur ? cur.n : 0); } else if (c === 'ask') { end(); if (window.DRChat) DRChat.open(); } });
    }
    function icons() { var p = $('[data-c="play"]', box), m = $('[data-c="mute"]', box), done = i >= STOPS.length - 1 && !cur && !paused; p.firstChild.className = 'fa-solid fa-' + (done ? 'rotate-left' : paused ? 'play' : 'pause'); p.setAttribute('aria-label', done ? 'Play again' : paused ? 'Continue' : 'Pause'); m.firstChild.className = 'fa-solid fa-volume-' + (mute ? 'xmark' : 'high'); m.setAttribute('aria-label', mute ? 'Turn voice on' : 'Turn voice off'); m.hidden = !SY && !window.DRVoice; }
    function hush() { run++; clearTimeout(tm); if (window.DRVoice) DRVoice.stop(); if (SY) SY.cancel(); if (A) { A.level(null); A.talk(false); } }
    function sentences(t) { return t.match(/[^.!?]+[.!?]+/g).map(function (x) { return x.trim(); }); }
    function speak(from) { /* one sentence at a time, so that long texts never stop half way */
      hush(); var my = run, L = sentences(STOPS[i].t), tx = $('.tx', box); tx.innerHTML = L.map(function (x) { return '<span>' + esc(x) + ' </span>'; }).join(''); icons();
      function mark(n) { [].forEach.call(tx.children, function (c, k) { c.className = k === n ? 'on' : k < n ? 'ok' : ''; }); if (tx.children[n] && tx.scrollHeight > tx.clientHeight) tx.scrollTop = tx.children[n].offsetTop - 8; $('.bar i', box).style.width = ((i + Math.min(1, (n + .5) / L.length)) / STOPS.length * 100) + '%'; }
      function one(n) {
        if (my !== run || !on) return; if (n >= L.length) { cur = null; if (A) A.talk(false); tx.className = 'tx all'; $('.bar i', box).style.width = ((i + 1) / STOPS.length * 100) + '%'; if (i < STOPS.length - 1) tm = setTimeout(function () { if (my === run) show(i + 1); }, 700); else { icons(); tx.insertAdjacentHTML('beforeend', '<button type="button" class="ask" data-c="ask">Ask a question</button>'); } return; }
        cur = { n: n }; mark(n); tx.className = 'tx'; var words = L[n].split(' ').length, ms = 600 + words * 330, done = false, began = false;
        function fin() { if (done || my !== run) return; done = true; clearTimeout(tm); if (A) A.talk(false); setTimeout(function () { one(n + 1); }, 160); }
        function silent() { if (began || my !== run) return; began = true; if (A && !reduce) A.talk(true); clearTimeout(tm); tm = setTimeout(fin, ms); }
        if (mute || !SY) { silent(); return; }
        var u = new SpeechSynthesisUtterance(L[n].replace(/\bAI\b/g, 'A I').replace(/\b3D\b/g, '3 D')), v = voice(); window._drU = u; if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN'; u.rate = 1; u.pitch = .95;
        u.onstart = function () { if (my !== run) return; began = true; if (A) A.talk(true); clearTimeout(tm); tm = setTimeout(function () { SY.cancel(); fin(); }, ms * 2.6 + 2500); }; u.onend = fin; u.onerror = function (e) { if (my !== run) return; if (began) fin(); else silent(); };
        SY.speak(u); tm = setTimeout(function () { if (!began) { SY.cancel(); silent(); } }, 2600);
      }
      if (!mute && window.DRVoice) { /* the recorded voice; the device's own voice is only the spare */
        cur = { n: from || 0 }; mark(cur.n); tx.className = 'tx'; if (A) { A.level(0); A.talk(true); }
        DRVoice.play('tour-' + i, { from: cur.n, mark: function (n) { if (my !== run) return; cur = { n: n }; mark(n); }, level: function (v) { if (my === run && A) A.level(v); }, end: function () { if (my === run) one(L.length); }, fail: function () { if (my !== run) return; if (A) { A.level(null); A.talk(false); } one(cur ? cur.n : 0); } });
        if (i < STOPS.length - 1) DRVoice.warm('tour-' + (i + 1)); return;
      }
      one(from || 0);
    }
    function show(n) {
      i = Math.max(0, Math.min(STOPS.length - 1, n)); paused = false; cur = null; var S = STOPS[i], el = $(S.s); [].forEach.call(doc.querySelectorAll('.dr-lit'), function (x) { x.classList.remove('dr-lit'); });
      $('.n', box).textContent = (i + 1) + ' / ' + STOPS.length; $('[data-c="back"]', box).disabled = i === 0;
      if (i === 0) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); else go(el, innerWidth < 700 ? 56 : 40); if (S.h && $(S.h)) $(S.h).classList.add('dr-lit'); if (A && !reduce) { A.face([innerWidth < 700 ? .06 : .16, -.05]); A.hop(); } speak(0);
    }
    function key(e) { if (e.key === 'Escape') end(); else if (!/INPUT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'ArrowRight') { e.preventDefault(); $('[data-c="next"]', box).click(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); if (i) show(i - 1); } } }
    function start() { if (on) return; on = true; if (window.DRChat) DRChat.close(); if (SY) { SY.cancel(); if (SY.resume) SY.resume(); } build(); html.classList.add('dr-touring'); requestAnimationFrame(function () { box.classList.add('on'); }); doc.addEventListener('keydown', key); show(0); $('[data-c="play"]', box).focus({ preventScroll: true }); }
    function end() { if (!on) return; on = false; hush(); cur = null; doc.removeEventListener('keydown', key); html.classList.remove('dr-touring'); [].forEach.call(doc.querySelectorAll('.dr-lit'), function (x) { x.classList.remove('dr-lit'); }); var b = box, a = A; A = null; b.classList.remove('on'); setTimeout(function () { if (a) a.end(); b.remove(); }, 380); var t = $('.dr-tools .pri'); if (t && scrollY < innerHeight) t.focus({ preventScroll: true }); }
    addEventListener('pagehide', function () { if (SY) SY.cancel(); }); doc.addEventListener('visibilitychange', function () { if (doc.hidden && on && !paused) { paused = true; hush(); icons(); } });
    return { start: start, end: end, show: show, state: function () { return { on: on, i: i, cur: cur, voice: V && V.name }; } };
  })();
  window.DRTour = tour;

  /* ---------- 4. skills map: every skill with the work that proves it ---------- */
  var APP = SITE + '/Projects/apps/', PR = {
    ijert: ['paper', 'Edge AI for agricultural drones', 'IJERT, November 2026', 'ijert'], ichora: ['paper', 'Stock price prediction with LSTM', 'IEEE ICHORA 2024', 'ichora'], echo: ['paper', 'ECHO, an AI companion', 'Accepted by IJRPR', 'echo'],
    drone: ['app', 'Crop health drone simulator', 'Research project', 'drone-crop-health'], edge: ['app', 'Edge AI image classifier', 'Runs a neural network on your device', 'edge-ai-classifier'], stock: ['app', 'Stock price forecasting lab', 'Trains an LSTM in your browser', 'stock-forecast'], face: ['app', 'Face recognition attendance', 'Works with your webcam', 'face-attendance'], route: ['app', 'VisionRouteX smart mobility', 'M.Tech internship project', 'visionroutex'], mr: ['app', 'MapReduce simulator', 'Teaching tool', 'mapreduce-simulator'], stream: ['app', 'Stream processing dashboard', 'Teaching tool', 'stream-processing-dashboard'], cn: ['app', 'CN Lab Toolkit', 'Teaching tool', 'cn-lab-toolkit'], ada: ['app', 'ADA Visualizer', 'Teaching tool', 'ada-visualizer'], fsv: ['app', 'File Structures Visualizer', 'Teaching tool', 'file-structures-visualizer'], lib: ['app', 'Library Management System', 'Web application', 'library-management'], auth: ['app', 'Secure Auth Portal', 'Web application', 'auth-portal'], pwd: ['app', 'Password Strength Lab', 'Web application', 'password-generator'],
    cog: ['cert', 'Artificial Intelligence Virtual Experience Program', 'Cognizant, on Forage, Mar 2023', 'cognizant'], fsp: ['cert', 'Basic Certificate Course in Artificial Intelligence', 'FutureSkills Prime (NASSCOM), Aug 2023', 'futureskills'], um: ['cert', 'Programming for Everybody (Getting Started with Python)', 'University of Michigan, Feb 2021', 'michigan'], az: ['cert', 'Introduction to Microsoft Azure Cloud Services', 'Microsoft, Jun 2021', 'azure'], hk: ['cert', 'Front-End Web UI Frameworks and Tools: Bootstrap 4', 'The Hong Kong University of Science and Technology, Jun 2021', 'hkust'], nyu: ['cert', 'Introduction to Cyber Attacks', 'New York University, Jun 2021', 'nyu'], arc: ['cert', 'Foundation Level Threat Intelligence Analyst', 'arcX, Mar 2023', 'arcx'], atal: ['cert', 'AICTE ATAL Faculty Development Programme: AI for Teaching, Research and Innovation', 'AICTE Training and Learning (ATAL) Academy, Dec 2025', 'atal'], fos: ['cert', 'FacultyOS: Universal Faculty Readiness and Excellence Platform (72-hour FDP)', 'GM University, Feb 2026', 'facultyos'], gar: ['cert', 'Introduction to Augmented Reality and ARCore', 'Google, Jun 2021', 'google-ar'], ui: ['cert', 'Automation Explorer Training', 'UiPath Academy, Dec 2023 (valid to Dec 2025)', 'uipath'],
    mtech: ['step', 'M.Tech in Data Engineering', 'GM University, grade Outstanding', '#journey'], be: ['step', 'B.E. in AI and Machine Learning', 'Alva\'s Institute of Engineering and Technology', '#journey'], cBDA: ['course', 'Big Data Analytics', 'Course at GMU', '#teaching'], cRT: ['course', 'Real-Time Data Processing', 'Course at GMU', '#teaching'], cCN: ['course', 'Computer Networks, theory and lab', 'Course at GMIT', '#teaching'], cFCN: ['course', 'Fundamentals of Computer Networks', 'Course at GMU', '#teaching'], cADA: ['course', 'Analysis and Design of Algorithms', 'Course at GMIT', '#teaching'], cFS: ['course', 'File Structures', 'Course at GMU', '#teaching'], oasis: ['step', 'Web development internship', 'Oasis Infobyte, 2023', '#journey'], ybi: ['step', 'Machine learning internship', 'YBI Foundation, 2023', '#journey'], stu: ['step', 'Student projects guided', 'Final-year and project-based learning', '#student-projects'], rm: ['room', 'My avatar in your room', 'Uses your phone camera', '']
  };
  var SK = [
    ['Edge AI', 'microchip', 'Running neural networks on small, low-power devices.', 'ijert drone edge'], ['Deep Learning', 'brain', 'Training networks such as MobileNetV3 and LSTM.', 'ijert ichora stock be cog'], ['Computer Vision', 'eye', 'Understanding pictures and video.', 'ijert face edge'], ['Sensor Fusion', 'satellite-dish', 'Combining camera and LiDAR into one answer.', 'ijert drone'],
    ['Data Engineering', 'database', 'Building pipelines for large and fast data.', 'mtech mr stream cBDA cRT'], ['Computer Networks', 'network-wired', 'From subnetting to routing, in theory and lab.', 'cCN cFCN cn'], ['Algorithms', 'diagram-project', 'Designing and explaining efficient solutions.', 'cADA ada fsv cFS'], ['Forecasting', 'chart-line', 'Predicting what comes next in a series.', 'ichora stock route'],
    ['Conversational AI', 'comments', 'Talking with computers by text, voice and video.', 'echo stu'], ['Python and ML', 'code', 'Machine learning in practice.', 'um ybi fsp ijert'], ['Web Development', 'laptop-code', 'Fast, clear apps that run in the browser.', 'hk oasis lib auth'], ['Cyber Security', 'shield-halved', 'Knowing how attacks work, and how to stop them.', 'nyu arc auth pwd'],
    ['Cloud', 'cloud', 'Running services on Microsoft Azure.', 'az'], ['Teaching', 'chalkboard-user', 'Outcome-based courses and project-based learning.', 'atal fos cADA cCN stu'], ['AR and 3D', 'cube', 'Bringing 3D into the browser and the room.', 'gar rm'], ['Automation', 'robot', 'Letting software do the repeated work.', 'ui']];
  var TY = { paper: ['file-lines', 'Paper', 'Preview'], app: ['play', 'Project', 'Open'], cert: ['certificate', 'Certificate', 'View'], course: ['book-open', 'Course', 'See'], step: ['route', 'Background', 'See'], room: ['cube', 'Try it', 'Open'] };
  function skills() {
    var S = $('#skills'); if (!S) return; var g = $('.sk-map', S), cv = $('canvas', g), c = cv.getContext('2d'), pn = $('.sk-panel', S), N = SK.length, P = [], B = [], sel = 0, yaw = .5, pit = -.12, ty = null, tp = null, vy = .1, drag = null, vis = false, raf = 0, last = 0, W = 0, H = 0, L = [], G3 = null;
    SK.forEach(function (s, i) { var y = 1 - (i + .5) * 2 / N, r = Math.sqrt(1 - y * y), a = i * 2.399963; P.push([Math.cos(a) * r, y * .92, Math.sin(a) * r]); var b = doc.createElement('button'); b.type = 'button'; b.className = 'sk'; b.innerHTML = '<i class="fa-solid fa-' + s[1] + '" aria-hidden="true"></i>' + s[0]; b.addEventListener('click', function () { if (drag && drag.far) return; pick(i, true); }); b.addEventListener('focus', function () { if (b.matches(':focus-visible')) turn(i); }); g.appendChild(b); B.push(b); });
    for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) { var a = SK[i][3].split(' '), q = SK[j][3].split(' ').filter(function (x) { return a.indexOf(x) >= 0; }).length; if (q) L.push([i, j, q]); }
    function turn(i) { var p = P[i]; ty = Math.atan2(-p[0], p[2]); tp = Math.asin(Math.max(-1, Math.min(1, p[1]))) * .8; while (ty - yaw > Math.PI) ty -= Math.PI * 2; while (ty - yaw < -Math.PI) ty += Math.PI * 2; if (reduce) { yaw = ty; pit = tp; ty = null; draw(); } else kick(); }
    function pick(i, user) {
      sel = i; B.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i); b.classList.toggle('lk', L.some(function (l) { return (l[0] === i && l[1] === k) || (l[1] === i && l[0] === k); })); }); turn(i); var s = SK[i], pr = s[3].split(' ');
      pn.innerHTML = '<div class="top"><span class="ic"><i class="fa-solid fa-' + s[1] + '" aria-hidden="true"></i></span><div><h3>' + s[0] + '</h3><p>' + s[2] + '</p></div></div><div class="cnt">' + pr.length + (pr.length > 1 ? ' pieces' : ' piece') + ' of proof</div><ul>' + pr.map(function (k, n) { var p = PR[k], t = TY[p[0]], att = p[0] === 'paper' ? 'data-preview="' + p[3] + '"' : p[0] === 'cert' ? 'data-cert="' + p[3] + '"' : p[0] === 'app' ? 'href="' + APP + p[3] + '/"' : p[0] === 'room' ? 'data-room' : 'href="' + p[3] + '"', tag = /^href/.test(att) ? 'a' : 'button type="button"'; return '<li style="--n:' + n + '"><' + tag + ' class="pf t-' + p[0] + '" ' + att + '><i class="fa-solid fa-' + t[0] + '" aria-hidden="true"></i><span class="tx"><em>' + t[1] + '</em><b>' + esc(p[1]) + '</b><span>' + esc(p[2]) + '</span></span><span class="go2">' + t[2] + '</span></' + tag.split(' ')[0] + '></li>'; }).join('') + '</ul>';
      if (user && innerWidth < 900) { var r = pn.getBoundingClientRect(); if (r.top > innerHeight * .62) go(pn, Math.round(innerHeight * .3)); }
    }
    pn.addEventListener('click', function (e) { if (e.target.closest('[data-room]')) room(); });
    function size() { var r = g.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; if (G3) G3.size(W, H); else { cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); } B.forEach(function (b) { b._w = b.offsetWidth; b._h = b.offsetHeight; }); draw(); }
    function draw(dt) {
      if (!W) return;
      if (G3) { G3.draw(yaw, pit, sel, dt > 0 && dt < 1 ? dt : 0).forEach(function (q, i) { var b = B[i], k = (q[2] + 1) / 2, s = .8 + .2 * k, x = Math.max(b._w * s / 2 + 6, Math.min(W - b._w * s / 2 - 6, q[0])); b.style.transform = 'translate(' + (x - b._w / 2).toFixed(1) + 'px,' + (q[1] + q[4] + 5 - b._h * (1 - s) / 2).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')'; b.style.opacity = i === sel ? 1 : (.3 + .7 * k).toFixed(2); b.style.zIndex = i === sel ? 30 : Math.round(k * 20) + 1; }); return; }
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), R = Math.min(W * .5 - (W < 520 ? 58 : 84), H * .5 - 34), Rx = Math.min(W * .5 - (W < 520 ? 62 : 90), R * 1.35), Q = P.map(function (p) { var x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1] * cp - z * sp; z = p[1] * sp + z * cp; var k = 3.2 / (3.2 - z); return [W / 2 + x * Rx * k * .86, H / 2 - y * R * k * .86, z, k]; }), lt = html.getAttribute('data-theme') === 'light';
      c.clearRect(0, 0, W, H); var gr = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, R * 1.2); gr.addColorStop(0, lt ? 'rgba(79,70,229,.10)' : 'rgba(99,102,241,.20)'); gr.addColorStop(1, 'rgba(56,189,248,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      for (var a = 0; a < 3; a++) { c.beginPath(); for (var t = 0; t <= 64; t++) { var th = t / 64 * Math.PI * 2, X = Math.cos(th), Y = 0, Z = Math.sin(th), u = a * 1.047, x1 = X, y1 = Y * Math.cos(u) - Z * Math.sin(u), z1 = Y * Math.sin(u) + Z * Math.cos(u), x = x1 * cy + z1 * sy, z = -x1 * sy + z1 * cy, y = y1 * cp - z * sp; z = y1 * sp + z * cp; var k = 3.2 / (3.2 - z); c[t ? 'lineTo' : 'moveTo'](W / 2 + x * Rx * k * .86, H / 2 - y * R * k * .86); } c.strokeStyle = lt ? 'rgba(79,70,229,.13)' : 'rgba(129,140,248,.16)'; c.lineWidth = 1; c.stroke(); }
      L.forEach(function (l) { var p = Q[l[0]], q = Q[l[1]], on = l[0] === sel || l[1] === sel, d = (p[2] + q[2]) / 2; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); if (on) { var g2 = c.createLinearGradient(p[0], p[1], q[0], q[1]); g2.addColorStop(0, '#38bdf8'); g2.addColorStop(1, '#a855f7'); c.strokeStyle = g2; c.globalAlpha = .9; c.lineWidth = 2; } else { c.strokeStyle = lt ? '#475569' : '#94a3b8'; c.globalAlpha = .07 + .1 * (d + 1) / 2; c.lineWidth = 1; } c.stroke(); c.globalAlpha = 1; });
      B.forEach(function (b, i) { var q = Q[i], k = (q[2] + 1) / 2, s = .74 + .3 * k; b.style.transform = 'translate(' + (q[0] - b._w / 2).toFixed(1) + 'px,' + (q[1] - b._h / 2).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')'; b.style.opacity = i === sel ? 1 : (.34 + .66 * k).toFixed(2); b.style.zIndex = i === sel ? 30 : Math.round(k * 20) + 1; });
    }
    function frame(now) { raf = 0; if (!vis) return; var dt = Math.min(.05, (now - last) / 1000), mv = false; last = now; if (ty != null) { yaw += (ty - yaw) * Math.min(1, dt * 5); pit += (tp - pit) * Math.min(1, dt * 5); mv = true; if (Math.abs(ty - yaw) + Math.abs(tp - pit) < .004) { ty = null; vy = 0; } } else if (!drag && Math.abs(vy) > .01) { yaw += vy * dt; vy *= Math.pow(.2, dt); mv = true; } else if (drag) mv = true; draw(dt); if (mv || G3 && G3.busy) raf = requestAnimationFrame(frame); }
    function kick() { if (!raf && vis && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } else if (reduce) draw(); }
    g.addEventListener('pointerdown', function (e) { if (e.button) return; drag = { x: e.clientX, y: e.clientY, y0: yaw, p0: pit, t: performance.now(), lx: e.clientX, far: false }; vy = 0; ty = null; });
    addEventListener('pointermove', function (e) { if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.far && Math.abs(dx) + Math.abs(dy) < 6) return; if (!drag.far) { drag.far = true; g.classList.add('drag'); } yaw = drag.y0 + dx / W * 3.4; if (e.pointerType === 'mouse') pit = Math.max(G3 ? -.2 : -.9, Math.min(G3 ? .8 : .9, drag.p0 + dy / H * 2.4)); var n = performance.now(); vy = (e.clientX - drag.lx) / W * 3.4 / Math.max(.008, (n - drag.t) / 1000); drag.lx = e.clientX; drag.t = n; kick(); });
    ['pointerup', 'pointercancel'].forEach(function (x) { addEventListener(x, function () { if (!drag) return; var d = drag; g.classList.remove('drag'); if (performance.now() - d.t > 90) vy = 0; vy = Math.max(-3, Math.min(3, vy)); setTimeout(function () { drag = null; kick(); }, 0); }); });
    doc.addEventListener('themechange', draw); new MutationObserver(draw).observe(html, { attributes: true, attributeFilter: ['data-theme'] }); new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) { size(); kick(); } }).observe(g); if (window.ResizeObserver) new ResizeObserver(size).observe(g); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(size);
    pick(0); size();
    /* the same map as a real object, drawn when the visitor comes near */
    if ('IntersectionObserver' in window) { var near = new IntersectionObserver(function (es) { if (!es[0].isIntersecting) return; near.disconnect(); lib().then(function () { return window.DRWorld.balls(g, P, L); }).then(function (a) { G3 = a; if (pit < 0) pit = .1; g.insertBefore(a.cv, g.firstChild); cv.style.display = 'none'; g.classList.add('real'); size(); kick(); }).catch(function (e) { if (window.console) console.warn('skills', e); }); }, { rootMargin: '300px 0px' }); near.observe(g); }
    /* the skills that circle the avatar in About open the same map */
    [].forEach.call(doc.querySelectorAll('.dr-skill'), function (x) { var n = SK.findIndex(function (s) { return s[0] === x.title; }); if (n < 0) return; x.setAttribute('role', 'button'); x.setAttribute('tabindex', '0'); x.style.cursor = 'pointer'; x.style.pointerEvents = 'auto'; function f() { pick(n); go(S); } x.addEventListener('click', f); x.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); });
    window.DRSkills = { pick: pick };
  }

  /* ---------- 5. the 3D desk and the journey map load only when someone scrolls near them ---------- */
  function add(src) { return new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = HERE + src; s.onload = ok; s.onerror = no; doc.head.appendChild(s); }); }
  var got = null; function lib() { return got = got || add('assets/lib/three.min.js').then(function () { return add('assets/dr-world.js'); }).then(function () { return add('assets/dr-real.js'); }); }
  function world() {
    var L = [].slice.call(doc.querySelectorAll('[data-world]')); if (!L.length) return; var gl = doc.createElement('canvas').getContext('webgl'); if (!gl) return; var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); lib().then(function () { window.DRWorld[e.target.getAttribute('data-world')](e.target); }).catch(function () { e.target.classList.add('off'); }); }); }, { rootMargin: '260px 0px' });
    L.forEach(function (e) { io.observe(e); });
  }
  function init() {
    tools(); skills(); world();
    var q = location.search; if (/[?&]room=/.test(q)) { room(/room=help/.test(q) ? 'help' : 'open'); history.replaceState(null, '', location.pathname + location.hash); }
    if (/[?&]tour=1/.test(q)) { history.replaceState(null, '', location.pathname); dialog('A short tour', '<p>My avatar can walk you through this site in about a minute, with voice and captions.</p><button type="button" class="dr-btn pri big" data-place><i class="fa-solid fa-circle-play" aria-hidden="true"></i> Start the tour</button>', function (o, close) { $('[data-place]', o).addEventListener('click', function () { close(); tour.start(); }); }); }
    doc.addEventListener('click', function (e) { if (e.target.closest('[data-tour]')) { e.preventDefault(); tour.start(); } });
  }
  window.DRPlus = { room: room, go: go };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
