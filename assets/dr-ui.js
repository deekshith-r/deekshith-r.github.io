/* dr-ui.js: shared avatar animations, command palette, citations and small tools
   for every Deekshith R site (portfolio, Projects, profile card, paper pages).
   Contact details are read from the page's own mailto links, never hard-coded here. */
(function () {
  'use strict';
  if (window.DRUI) return;
  var doc = document, html = doc.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var SITE = 'https://deekshith-r.github.io';
  var site = (doc.body && doc.body.getAttribute('data-dr-site')) || 'other';
  var AVATAR = SITE + '/images/avatar.png';

  /* ---------- shared bits ---------- */
  var DEFS = '<svg class="dr-svg-defs" aria-hidden="true" focusable="false"><defs>' +
    '<linearGradient id="drSkin" gradientUnits="userSpaceOnUse" x1="6" y1="4" x2="52" y2="70"><stop offset="0" stop-color="#ffdcc2"/><stop offset=".55" stop-color="#f4b48c"/><stop offset="1" stop-color="#dc8f62"/></linearGradient>' +
    '<radialGradient id="drPalm" cx=".45" cy=".55" r=".6"><stop offset="0" stop-color="#ffe6d3" stop-opacity=".9"/><stop offset="1" stop-color="#ffe6d3" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="drTopGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset=".55" stop-color="#818cf8"/><stop offset="1" stop-color="#c084fc"/></linearGradient>' +
    '</defs><symbol id="dr-hand-sym" viewBox="0 0 64 72">' +
    '<g fill="url(#drSkin)" stroke="#b9714b" stroke-width="1.1" stroke-linejoin="round">' +
    '<path d="M13.5 41.5c-4.3-3.6-8.9-5.2-10.6-2.9-1.8 2.4 1 5.9 5.3 9.8l9.6 8.6z"/>' +
    '<rect x="16.5" y="12" width="7.6" height="30" rx="3.8" transform="rotate(-9 20 27)"/>' +
    '<rect x="25.5" y="6" width="7.8" height="34" rx="3.9" transform="rotate(-3 29 23)"/>' +
    '<rect x="34.6" y="7.5" width="7.6" height="33" rx="3.8" transform="rotate(4 38 24)"/>' +
    '<rect x="43" y="14" width="7" height="27" rx="3.5" transform="rotate(11 46 27)"/></g>' +
    '<path d="M15 36c0-3.2 2.3-5 5.5-5h21.2c4.3 0 7.8 3.4 7.8 7.7v8.8c0 11-8.1 19.5-18.3 19.5-9.4 0-16.2-7.1-16.2-16.6z" fill="url(#drSkin)"/>' +
    '<path d="M49.5 38.7v8.8c0 11-8.1 19.5-18.3 19.5-9.4 0-16.2-7.1-16.2-16.6V37" fill="none" stroke="#b9714b" stroke-width="1.1"/>' +
    '<path d="M19 41c5-2 17-2 25 1" fill="none" stroke="#c98560" stroke-width="1" stroke-linecap="round" opacity=".5"/>' +
    '<ellipse cx="31" cy="51" rx="11" ry="9" fill="url(#drPalm)"/></symbol></svg>';
  function hand(cls) { return '<svg class="dr-hand' + (cls ? ' ' + cls : '') + '" viewBox="0 0 64 72" aria-hidden="true" focusable="false"><use href="#dr-hand-sym"/></svg>'; }
  function replay(el, cls) { if (!el) return; cls = cls || 'go'; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function once(key) { try { if (sessionStorage.getItem(key)) return false; sessionStorage.setItem(key, '1'); } catch (e) {} return true; }
  var toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = doc.createElement('div'); toastEl.className = 'dr-toast'; toastEl.setAttribute('role', 'status'); doc.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }
  function copy(text, ok) {
    function fb() { var a = doc.createElement('textarea'); a.value = text; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;opacity:0'; doc.body.appendChild(a); a.select(); try { doc.execCommand('copy'); toast(ok || 'Copied'); } catch (e) { toast('Copy failed'); } a.remove(); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { toast(ok || 'Copied'); }, fb); else fb();
  }
  function srcOf(el) { var i = el && el.querySelector('img'); return i ? i.getAttribute('src') : AVATAR; }
  function pageEmails() {
    var seen = {}, out = [];
    doc.querySelectorAll('a[href^="mailto:"]').forEach(function (a) { var m = a.getAttribute('href').slice(7).split('?')[0]; if (m && !seen[m]) { seen[m] = 1; out.push(m); } });
    return out;
  }

  /* ---------- 1. Navbar avatar: 3D coin that flips to wave Hi ---------- */
  function navAvatar(el) {
    if (el.classList.contains('dr-nav-av')) return;
    var img = el.querySelector('img'), alt = img ? (img.getAttribute('alt') || '') : '';
    el.classList.add('dr-nav-av');
    el.innerHTML = '<span class="dr-coin"><span class="dr-face dr-front"><img src="' + srcOf(el) + '" alt="' + esc(alt) + '"></span><span class="dr-face dr-back" aria-hidden="true">' + hand() + 'Hi!</span></span>';
    if (reduce) return;
    el.drHi = function () { replay(el, 'dr-hi'); setTimeout(function () { el.classList.remove('dr-hi'); }, 1900); };
    if (once('dr-nav-hi')) setTimeout(el.drHi, 1300);
  }

  /* ---------- 2a. Main page hero: avatar in a glass orb, pops out and says Hi ---------- */
  function heroAvatar(el) {
    var src = el.getAttribute('data-src') || AVATAR;
    el.innerHTML = '<div class="dr-hero-tilt"><div class="dr-orb"></div><div class="dr-hring r2"></div><div class="dr-popclip"><img src="' + src + '" alt=""></div><div class="dr-hring"><i></i></div><div class="dr-gloss"></div></div>' +
      '<div class="dr-bubble">' + hand() + '<div class="dr-btext"><span class="dr-bt"></span><small class="dr-bs"></small></div></div>';
    var bt = el.querySelector('.dr-bt'), bs = el.querySelector('.dr-bs'), h = el.querySelector('.dr-bubble .dr-hand'), t1 = 0, t2 = 0;
    var L1 = el.getAttribute('data-hi') || "Hi, I'm Deekshith!", L2 = el.getAttribute('data-sub') || 'Welcome to my portfolio';
    function greet() {
      clearTimeout(t1); clearInterval(t2); el.classList.add('dr-popped'); replay(h); bs.textContent = '';
      if (reduce) { bt.textContent = L1; bs.textContent = L2; }
      else { var i = 0; bt.textContent = ''; bt.classList.add('dr-caret'); t2 = setInterval(function () { i++; bt.textContent = L1.slice(0, i); if (i >= L1.length) { clearInterval(t2); bt.classList.remove('dr-caret'); bs.textContent = L2; } }, 42); }
      t1 = setTimeout(function () { el.classList.remove('dr-popped'); }, 4600);
    }
    el.addEventListener('click', greet);
    if (fine) el.addEventListener('pointerenter', greet);
    var host = el.closest('section') || doc.body;
    if (fine && !reduce) {
      host.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
        el.style.setProperty('--ry', Math.max(-18, Math.min(18, dx * 36)).toFixed(2) + 'deg');
        el.style.setProperty('--rx', Math.max(-14, Math.min(14, -dy * 28)).toFixed(2) + 'deg');
      }, { passive: true });
      host.addEventListener('pointerleave', function () { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    }
    setTimeout(greet, 1800);
    /* when the visitor scrolls past the hero, the navbar avatar waves once */
    if ('IntersectionObserver' in window) {
      var waved = false;
      new IntersectionObserver(function (es) { if (!es[0].isIntersecting && !waved) { waved = true; var n = doc.querySelector('.dr-nav-av'); if (n && n.drHi) n.drHi(); } }, { threshold: 0 }).observe(host);
    }
  }

  /* ---------- 2b. Profile card: avatar pops out of the ring and says Hi ---------- */
  function cardAvatar(el) {
    var span = el.querySelector('span'), src = srcOf(el);
    if (!span) return;
    el.classList.add('dr-card-av');
    span.innerHTML = '<div class="dr-popclip"><img src="' + src + '" alt="Deekshith R avatar"></div>';
    el.insertAdjacentHTML('beforeend', '<div class="dr-bubble">' + hand() + '<div class="dr-btext">Hi there!<small>Nice to meet you</small></div></div>');
    var h = el.querySelector('.dr-bubble .dr-hand'), t = 0;
    function greet() { clearTimeout(t); el.classList.add('dr-popped'); replay(h); t = setTimeout(function () { el.classList.remove('dr-popped'); }, 3400); }
    el.addEventListener('click', greet);
    if (fine) el.addEventListener('pointerenter', greet);
    setTimeout(greet, 1500);
  }

  /* ---------- 3. About: skills orbit the avatar in 3D ---------- */
  function skillsOrbit(el) {
    var skills = [['fa-microchip', 'Edge AI'], ['fa-brain', 'Deep Learning'], ['fa-database', 'Data Engineering'], ['fa-network-wired', 'Computer Networks'], ['fa-eye', 'Computer Vision'], ['fa-satellite-dish', 'Sensor Fusion']];
    var chips = skills.map(function (s) { var c = doc.createElement('span'); c.className = 'dr-skill'; c.title = s[1]; c.innerHTML = '<i class="fa-solid ' + s[0] + '" aria-hidden="true"></i><span class="lb">' + s[1] + '</span>'; el.appendChild(c); return c; });
    var mono = el.querySelector('.mono'); if (mono) { mono.style.zIndex = 2; mono.insertAdjacentHTML('beforeend', '<span class="dr-scan"></span>'); }
    var card = el.closest('.idcard') || el.parentElement, rx = 150, ry = 48, cx = 0, cy = 0, ang = 0, speed = 1, target = 1, last = 0, visible = true, raf = 0;
    function layout() {
      var cw = card.getBoundingClientRect().width, ow = el.offsetWidth, maxw = 0;
      chips.forEach(function (c) { maxw = Math.max(maxw, c.offsetWidth); });
      cx = ow / 2; cy = el.offsetHeight * 0.56;
      rx = Math.max(96, Math.min(170, cw / 2 - 34)); ry = rx * 0.42;
    }
    function place() {
      var n = chips.length, front = 0, best = -2, ws = chips.map(function (c) { return [c.offsetWidth, c.offsetHeight]; });
      chips.forEach(function (c, i) { var d = Math.sin(ang + i * (Math.PI * 2 / n)); if (d > best) { best = d; front = i; } });
      chips.forEach(function (c, i) {
        var a = ang + i * (Math.PI * 2 / n), d = Math.sin(a), k = (d + 1) / 2;
        var x = cx + Math.cos(a) * rx - ws[i][0] / 2, y = cy + d * ry - ws[i][1] / 2;
        c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + (0.74 + 0.26 * k).toFixed(3) + ')';
        c.style.opacity = (0.4 + 0.6 * k).toFixed(2); c.style.zIndex = d > 0 ? 5 : 1;
        c.classList.toggle('on', i === front && d > 0.55);
      });
    }
    function frame(ts) { raf = 0; if (!visible) return; var dt = Math.min(50, ts - (last || ts)); last = ts; speed += (target - speed) * 0.06; ang += dt * 0.00028 * speed; place(); raf = requestAnimationFrame(frame); }
    layout(); place();
    addEventListener('resize', function () { layout(); place(); });
    if (reduce) return;
    card.addEventListener('pointerenter', function () { target = 3; replay(el, 'dr-sweep'); });
    card.addEventListener('pointerleave', function () { target = 1; });
    card.addEventListener('click', function () { replay(el, 'dr-sweep'); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); } }).observe(card);
    else raf = requestAnimationFrame(frame);
  }

  /* ---------- 4. Chat avatars: talk while typing, nod at replies, wave on hover ---------- */
  function chatAvatar(av, list, typingSel, userSel) {
    if (!av || !list || av.classList.contains('dr-chat-av')) return;
    av.classList.add('dr-chat-av');
    av.insertAdjacentHTML('beforeend', '<span class="dr-ping" aria-hidden="true"></span><span class="dr-mini-hand" aria-hidden="true">' + hand() + '</span>');
    if (reduce) return;
    new MutationObserver(function (ms) {
      av.classList.toggle('dr-talking', !!list.querySelector(typingSel));
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && n.matches && n.matches(userSel)) { av.classList.remove('dr-nod'); void av.offsetWidth; av.classList.add('dr-nod'); } }); });
    }).observe(list, { childList: true });
  }
  function widgetChat() {
    var P = doc.getElementById('drc-panel'); if (!P) return;
    var img = P.querySelector('.hd img'); if (!img || img.parentElement.classList.contains('dr-chat-av')) return;
    var w = doc.createElement('span'); w.style.cssText = 'display:inline-block;width:42px;height:42px;flex:none;border-radius:50%';
    img.parentNode.insertBefore(w, img); w.appendChild(img);
    chatAvatar(w, P.querySelector('.ms'), '.ty', '.b.me');
  }

  /* ---------- 5. Launcher greeting: the avatar peeks up next to the chat button ---------- */
  function launcherGreeting() {
    var L = doc.getElementById('drc-launch'); if (!L) return;
    doc.body.classList.add('dr-has-launcher');
    if (!once('dr-greeted')) return;
    var g = doc.createElement('div'); g.className = 'dr-greet'; g.setAttribute('role', 'status');
    g.innerHTML = '<div class="msg"><button class="x" type="button" aria-label="Dismiss"><i class="fa-solid fa-xmark"></i></button><b>Hi, I\'m Deekshith</b>Questions about my research, teaching or projects? I\'m one message away.<div class="row"><button class="yes" type="button">Message me</button><button class="no" type="button">Maybe later</button></div></div><div class="peek" aria-hidden="true"><img src="' + srcOf(L) + '" alt="">' + hand() + '</div>';
    var hideT = 0;
    function hide() { clearTimeout(hideT); g.classList.remove('on'); doc.body.classList.remove('dr-greeting'); setTimeout(function () { g.remove(); }, 450); }
    g.querySelector('.yes').addEventListener('click', function () { hide(); L.click(); });
    g.querySelector('.no').addEventListener('click', hide);
    g.querySelector('.x').addEventListener('click', hide);
    L.addEventListener('click', hide);
    setTimeout(function () {
      var P = doc.getElementById('drc-panel'); if (P && P.classList.contains('open')) return;
      doc.body.appendChild(g); doc.body.classList.add('dr-greeting'); requestAnimationFrame(function () { requestAnimationFrame(function () { g.classList.add('on'); }); });
      hideT = setTimeout(hide, 12000);
    }, 4500);
  }

  /* ---------- 6. Citations (exact data from the published papers) ---------- */
  var CITE = {
    ijert: {
      venue: 'IJERT, Vol. 15, Issue 11, November 2026', doi: 'https://doi.org/10.5281/zenodo.24305974', page: SITE + '/publications/ijert-2026/', key: 'deekshith2026edgeai',
      apa: 'Deekshith, R., & Pooja, M. V. (2026). Edge AI for autonomous agricultural drone data processing: Onboard real-time MobileNetV3 inference with RPLiDAR sensor fusion for instant in-flight crop health monitoring. International Journal of Engineering Research & Technology, 15(11). https://doi.org/10.5281/zenodo.24305974',
      bib: '@article{deekshith2026edgeai,\n  title   = {Edge {AI} for Autonomous Agricultural Drone Data Processing: Onboard Real-Time {MobileNetV3} Inference with {RPLiDAR} Sensor Fusion for Instant In-Flight Crop Health Monitoring},\n  author  = {{Deekshith R} and {Pooja M V}},\n  journal = {International Journal of Engineering Research \\& Technology (IJERT)},\n  volume  = {15},\n  number  = {11},\n  year    = {2026},\n  month   = nov,\n  issn    = {2278-0181},\n  note    = {Paper ID IJERTV15IS110602},\n  doi     = {10.5281/zenodo.24305974}\n}',
      plain: 'Deekshith R and Pooja M V, "Edge AI for Autonomous Agricultural Drone Data Processing: Onboard Real-Time MobileNetV3 Inference with RPLiDAR Sensor Fusion for Instant In-Flight Crop Health Monitoring," International Journal of Engineering Research & Technology (IJERT), vol. 15, no. 11, Nov. 2026, doi: 10.5281/zenodo.24305974.'
    },
    ichora: {
      venue: 'IEEE ICHORA 2024, Istanbul, Turkey', doi: 'https://doi.org/10.1109/HORA61326.2024.10550829', page: SITE + '/publications/ieee-hora-2024/', key: 'khalifa2024forecasting',
      apa: 'Khalifa, A. A., Ramesh, G., Deekshith, R., Harsha, K., & Shreyas, J. (2024). Forecasting financial frontiers: Real-time insights in stock price prediction through LSTM, linear regression, and sentiment analysis. In 2024 6th International Congress on Human-Computer Interaction, Optimization and Robotic Applications (ICHORA). IEEE. https://doi.org/10.1109/HORA61326.2024.10550829',
      bib: '@inproceedings{khalifa2024forecasting,\n  title     = {Forecasting Financial Frontiers: Real-time Insights in Stock Price Prediction through {LSTM}, Linear Regression, and Sentiment Analysis},\n  author    = {Khalifa, Ahmed A. and Ramesh, G. and {Deekshith R} and Harsha, K. and Shreyas, J.},\n  booktitle = {2024 6th International Congress on Human-Computer Interaction, Optimization and Robotic Applications (ICHORA)},\n  address   = {Istanbul, Turkey},\n  publisher = {IEEE},\n  year      = {2024},\n  month     = may,\n  doi       = {10.1109/HORA61326.2024.10550829}\n}',
      plain: 'Ahmed A. Khalifa, G. Ramesh, Deekshith R, K. Harsha and J. Shreyas, "Forecasting Financial Frontiers: Real-time Insights in Stock Price Prediction through LSTM, Linear Regression, and Sentiment Analysis," in 2024 6th International Congress on Human-Computer Interaction, Optimization and Robotic Applications (ICHORA), Istanbul, Turkey, May 2024, doi: 10.1109/HORA61326.2024.10550829.'
    }
  };
  var overlay, lastFocus;
  function openOverlay(inner, onOpen) {
    closeOverlay(true);
    lastFocus = doc.activeElement;
    overlay = doc.createElement('div'); overlay.className = 'dr-overlay'; overlay.innerHTML = inner; doc.body.appendChild(overlay);
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) closeOverlay(); });
    requestAnimationFrame(function () { if (overlay) { overlay.classList.add('open'); if (onOpen) onOpen(overlay); } });
  }
  function closeOverlay(now) {
    if (!overlay) return; var o = overlay; overlay = null; o.classList.remove('open');
    setTimeout(function () { o.remove(); }, now ? 0 : 220);
    if (lastFocus && lastFocus.focus && !now) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  function cite(id) {
    var c = CITE[id]; if (!c) return;
    var fmt = 'apa';
    openOverlay('<div class="dr-modal" role="dialog" aria-modal="true" aria-label="Cite this paper"><div class="hd"><div><b>Cite this paper</b><small>' + esc(c.venue) + '</small></div><button class="x" type="button" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<div class="dr-tabs" role="tablist"><button type="button" class="on" data-f="apa">APA</button><button type="button" data-f="bib">BibTeX</button><button type="button" data-f="plain">Plain text</button></div><pre tabindex="0"></pre>' +
      '<div class="ac"><button type="button" class="dr-btn pri" data-a="copy"><i class="fa-regular fa-copy"></i> Copy</button><button type="button" class="dr-btn" data-a="bib"><i class="fa-solid fa-download"></i> Download .bib</button><a class="dr-btn" href="' + c.doi + '" target="_blank" rel="noopener"><i class="fa-solid fa-link"></i> DOI</a><a class="dr-btn" href="' + c.page + '"><i class="fa-solid fa-file-lines"></i> Paper page</a></div></div>', function (o) {
      var pre = o.querySelector('pre');
      function show() { pre.textContent = c[fmt]; o.querySelectorAll('.dr-tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.f === fmt); }); }
      show();
      o.querySelector('.dr-tabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { fmt = b.dataset.f; show(); } });
      o.querySelector('.x').addEventListener('click', function () { closeOverlay(); });
      o.querySelector('[data-a="copy"]').addEventListener('click', function () { copy(c[fmt], 'Citation copied'); });
      o.querySelector('[data-a="bib"]').addEventListener('click', function () { var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([c.bib + '\n'], { type: 'application/x-bibtex' })); a.download = c.key + '.bib'; doc.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 400); toast('BibTeX downloaded'); });
      o.querySelector('[data-a="copy"]').focus();
    });
  }
  function citeButtons() {
    doc.querySelectorAll('.acts').forEach(function (box) {
      if (box.querySelector('[data-cite]')) return;
      var id = box.querySelector('a[href*="zenodo.24305974"]') ? 'ijert' : box.querySelector('a[href*="HORA61326"]') ? 'ichora' : '';
      if (!id) return;
      var a = doc.createElement('a'); a.href = '#cite'; a.setAttribute('role', 'button'); a.className = 'dr-cite-btn'; a.dataset.cite = id;
      a.innerHTML = '<i class="fa-solid fa-quote-left"></i> Cite';
      box.appendChild(a);
    });
    doc.addEventListener('click', function (e) { var b = e.target.closest('[data-cite]'); if (b) { e.preventDefault(); cite(b.dataset.cite); } });
  }

  /* ---------- 7. Command palette (Ctrl+K, / or the search button) ---------- */
  var PROJECTS = [{"t": "Edge AI Crop Health Drone", "d": "Research | M.Tech", "u": "https://deekshith-r.github.io/Projects/apps/drone-crop-health/", "i": "helicopter", "k": "Edge AI Sensor Fusion Canvas research"}, {"t": "VisionRouteX Smart Mobility", "d": "Research | Internship", "u": "https://deekshith-r.github.io/Projects/apps/visionroutex/", "i": "route", "k": "A* Search Forecasting Simulation research"}, {"t": "Stock Price Forecasting Lab", "d": "Research | IEEE ICHORA 2024", "u": "https://deekshith-r.github.io/Projects/apps/stock-forecast/", "i": "chart-line", "k": "LSTM TensorFlow.js NLP research"}, {"t": "Edge AI Image Classifier", "d": "AI | Edge inference", "u": "https://deekshith-r.github.io/Projects/apps/edge-ai-classifier/", "i": "microchip", "k": "MobileNet TensorFlow.js WebGL ai"}, {"t": "Face Recognition Attendance", "d": "AI | Computer vision", "u": "https://deekshith-r.github.io/Projects/apps/face-attendance/", "i": "user-check", "k": "Face Recognition Embeddings Webcam ai"}, {"t": "Computer Networks Lab Toolkit", "d": "Teaching tool | Computer Networks", "u": "https://deekshith-r.github.io/Projects/apps/cn-lab-toolkit/", "i": "network-wired", "k": "Subnetting CRC Routing teaching"}, {"t": "File Structures Visualizer", "d": "Teaching tool | File Structures", "u": "https://deekshith-r.github.io/Projects/apps/file-structures-visualizer/", "i": "folder-tree", "k": "B-Tree Hashing Visualization teaching"}, {"t": "MapReduce Simulator", "d": "Teaching tool | Big Data Analytics", "u": "https://deekshith-r.github.io/Projects/apps/mapreduce-simulator/", "i": "database", "k": "MapReduce Hadoop Big Data teaching"}, {"t": "Stream Processing Dashboard", "d": "Teaching tool | Real-Time Data Processing", "u": "https://deekshith-r.github.io/Projects/apps/stream-processing-dashboard/", "i": "bolt", "k": "Streaming Windows Anomaly Detection teaching"}, {"t": "Library Management System", "d": "Application | Rebuilt from Python", "u": "https://deekshith-r.github.io/Projects/apps/library-management/", "i": "book", "k": "CRUD Analytics Local Storage apps"}, {"t": "Criminal Record Management System", "d": "Application | Rebuilt from PHP and MySQL", "u": "https://deekshith-r.github.io/Projects/apps/criminal-records/", "i": "scale-balanced", "k": "Role-Based Access Audit Log CSV apps"}, {"t": "Password Generator & Strength Lab", "d": "Application | Security", "u": "https://deekshith-r.github.io/Projects/apps/password-generator/", "i": "key", "k": "Web Crypto Entropy Security apps"}, {"t": "Secure Auth Portal", "d": "Application | Security", "u": "https://deekshith-r.github.io/Projects/apps/auth-portal/", "i": "lock", "k": "PBKDF2 Validation UX apps"}, {"t": "Scientific Calculator", "d": "Application", "u": "https://deekshith-r.github.io/Projects/apps/calculator/", "i": "calculator", "k": "Parsing Plotting Keyboard apps"}, {"t": "Focus Timer Suite", "d": "Application", "u": "https://deekshith-r.github.io/Projects/apps/timer/", "i": "stopwatch", "k": "Pomodoro Web Audio Notifications apps"}, {"t": "Academic Portfolio", "d": "Web", "u": "https://deekshith-r.github.io/", "i": "globe", "k": "Canvas 3D Animation Responsive web"}, {"t": "Digital Profile Card", "d": "Web", "u": "https://deekshith-r.github.io/profilecard.github.io/", "i": "id-card", "k": "3D CSS vCard Web Share web"}];
  function items() {
    var P = SITE, L = [];
    function add(g, t, d, u, i, k, a) { L.push({ g: g, t: t, d: d, u: u, i: i, k: k || '', a: a }); }
    add('Pages', 'Portfolio home', 'Teaching, research and leadership', P + '/', 'fa-house', 'home main portfolio');
    add('Pages', 'About me', 'Background and education', P + '/#about', 'fa-user', 'about bio education degree');
    add('Pages', 'Research and publications', 'Papers and research focus', P + '/#research', 'fa-flask', 'research papers publications');
    add('Pages', 'Teaching', 'Courses I teach', P + '/#teaching', 'fa-chalkboard-user', 'teaching courses subjects');
    add('Pages', 'Leadership and service', 'Coordinator roles and volunteering', P + '/#leadership', 'fa-people-group', 'leadership volunteering coordinator service ignitron');
    add('Pages', 'Journey', 'Experience and education timeline', P + '/#journey', 'fa-route', 'journey experience education timeline internship');
    add('Pages', 'Certifications', 'Programmes and courses completed', P + '/#certs', 'fa-certificate', 'certifications certificates courses');
    add('Pages', 'Contact', 'Send a message or email', P + '/#contact', 'fa-envelope', 'contact email message chat');
    add('Pages', 'All projects', 'Research demos, teaching tools and apps', P + '/Projects/', 'fa-layer-group', 'projects work apps');
    add('Pages', 'Digital profile card', 'Quick contact card', P + '/profilecard.github.io/', 'fa-id-card', 'card profile contact vcard');
    add('Papers', 'Edge AI for Agricultural Drones', 'IJERT 2026 journal article', P + '/publications/ijert-2026/', 'fa-file-lines', 'ijert drone edge ai paper journal mobilenet lidar');
    add('Papers', 'Stock Price Forecasting with LSTM', 'IEEE ICHORA 2024 conference paper', P + '/publications/ieee-hora-2024/', 'fa-file-lines', 'ieee ichora stock lstm paper conference sentiment');
    add('Actions', 'Send me a message', 'Opens the chat', '', 'fa-comments', 'message chat contact talk', 'chat');
    add('Actions', 'Switch light or dark theme', 'Shortcut: T', '', 'fa-circle-half-stroke', 'theme dark light mode', 'theme');
    add('Actions', 'Cite the IJERT 2026 paper', 'APA, BibTeX or plain text', '', 'fa-quote-left', 'cite citation bibtex apa ijert drone', 'cite:ijert');
    add('Actions', 'Cite the IEEE ICHORA 2024 paper', 'APA, BibTeX or plain text', '', 'fa-quote-left', 'cite citation bibtex apa ieee ichora stock', 'cite:ichora');
    pageEmails().forEach(function (m) { add('Actions', 'Copy email address', m, '', 'fa-envelope', 'email copy mail address', 'copy:' + m); });
    add('Actions', 'Save my contact card', 'Downloads a vCard', '', 'fa-address-card', 'vcard contact save download', 'vcard');
    add('Actions', 'Share this page', 'Share or copy the link', '', 'fa-share-nodes', 'share link copy', 'share');
    add('Links', 'LinkedIn', 'linkedin.com/in/r-deekshith', 'https://www.linkedin.com/in/r-deekshith/', 'fa-brands fa-linkedin-in', 'linkedin social connect');
    add('Links', 'GitHub', 'github.com/deekshith-r', 'https://github.com/deekshith-r', 'fa-brands fa-github', 'github code source');
    PROJECTS.forEach(function (p) { add('Projects', p.t, p.d, p.u, 'fa-' + p.i, p.k); });
    return L;
  }
  function run(it) {
    closeOverlay(true);
    if (it.a) {
      var a = it.a;
      if (a === 'theme') { var tb = doc.getElementById('themeBtn'); if (tb) tb.click(); return; }
      if (a === 'chat') {
        var L = doc.getElementById('drc-launch'); if (L) { L.click(); return; }
        var c = doc.getElementById('contact');
        if (c && doc.querySelector('.chat')) { c.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); var ci = doc.getElementById('chatIn'), cf = doc.getElementById('chatForm'); if (ci && cf && !cf.hidden) setTimeout(function () { ci.focus({ preventScroll: true }); }, 650); return; }
        location.href = SITE + '/#contact'; return;
      }
      if (a.indexOf('cite:') === 0) { cite(a.slice(5)); return; }
      if (a.indexOf('copy:') === 0) { copy(a.slice(5), 'Email address copied'); return; }
      if (a === 'vcard') { var vb = doc.getElementById('vcard') || doc.getElementById('save'); if (vb) vb.click(); else location.href = SITE + '/profilecard.github.io/'; return; }
      if (a === 'share') { var d = { title: doc.title, url: location.href }; if (navigator.share) navigator.share(d).catch(function () {}); else copy(location.href, 'Link copied'); return; }
      return;
    }
    var u = it.u;
    if (/^https?:\/\/(?!deekshith-r\.github\.io)/.test(u)) { window.open(u, '_blank', 'noopener'); return; }
    var hashI = u.indexOf('#');
    if (hashI > 0 && site === 'main') {
      var el = doc.getElementById(u.slice(hashI + 1));
      if (el) { el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); history.replaceState(null, '', u.slice(hashI)); return; }
    }
    location.href = u;
  }
  function score(it, q) {
    if (!q) return 1;
    var hay = (it.t + ' ' + it.d + ' ' + it.k + ' ' + it.g).toLowerCase(), toks = q.split(/\s+/).filter(Boolean), s = 0;
    for (var i = 0; i < toks.length; i++) { var p = hay.indexOf(toks[i]); if (p < 0) return 0; s += p === 0 ? 4 : (hay.indexOf(' ' + toks[i]) >= 0 ? 2 : 1); }
    if (it.t.toLowerCase().indexOf(q) === 0) s += 5;
    return s;
  }
  function palette(prefill) {
    var all = items(), sel = 0, shown = [];
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    var order = { Actions: 0, Pages: 1, Papers: 2, Projects: 3, Links: 4 };
    openOverlay('<div class="dr-pal" role="dialog" aria-modal="true" aria-label="Search the site"><div class="in"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input type="text" placeholder="Search pages, papers, projects and actions" aria-label="Search" autocomplete="off" spellcheck="false"><span class="dr-kbd">Esc</span></div><ul role="listbox" aria-label="Results"></ul>' +
      '<div class="ft"><span><span class="dr-kbd">&uarr;</span><span class="dr-kbd">&darr;</span> move</span><span><span class="dr-kbd">Enter</span> open</span><span><span class="dr-kbd">' + (mac ? 'Cmd' : 'Ctrl') + '</span><span class="dr-kbd">K</span> search</span><span><span class="dr-kbd">T</span> theme</span><span><span class="dr-kbd">M</span> message</span></div></div>', function (o) {
      var inp = o.querySelector('input'), ul = o.querySelector('ul');
      function render() {
        var q = inp.value.trim().toLowerCase();
        shown = all.map(function (it) { return { it: it, s: score(it, q) }; }).filter(function (x) { return x.s > 0; });
        if (q) shown.sort(function (a, b) { return b.s - a.s; });
        else shown.sort(function (a, b) { return order[a.it.g] - order[b.it.g]; });
        sel = Math.min(sel, Math.max(0, shown.length - 1));
        var h = '', g = '';
        shown.slice(0, 60).forEach(function (x, i) {
          if (x.it.g !== g) { g = x.it.g; h += '<li class="h" role="presentation">' + g + '</li>'; }
          var ic = x.it.i.indexOf('fa-brands') === 0 ? x.it.i : 'fa-solid ' + x.it.i;
          h += '<li class="o' + (i === sel ? ' sel' : '') + '" role="option" data-i="' + i + '" aria-selected="' + (i === sel) + '"><span class="ic"><i class="' + ic + '" aria-hidden="true"></i></span><span class="tx"><b>' + esc(x.it.t) + '</b><small>' + esc(x.it.d) + '</small></span></li>';
        });
        ul.innerHTML = h || '<li class="none">No results. Try "drone", "cite" or "networks".</li>';
      }
      function move(d) { if (!shown.length) return; sel = (sel + d + shown.length) % shown.length; ul.querySelectorAll('li.o').forEach(function (li) { var on = +li.dataset.i === sel; li.classList.toggle('sel', on); li.setAttribute('aria-selected', on); if (on) li.scrollIntoView({ block: 'nearest' }); }); }
      inp.addEventListener('input', function () { sel = 0; render(); });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
        else if (e.key === 'Enter') { e.preventDefault(); if (shown[sel]) run(shown[sel].it); }
        else if (e.key === 'Tab') { e.preventDefault(); move(e.shiftKey ? -1 : 1); }
      });
      ul.addEventListener('click', function (e) { var li = e.target.closest('li.o'); if (li) run(shown[+li.dataset.i].it); });
      ul.addEventListener('mousemove', function (e) { var li = e.target.closest('li.o'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; ul.querySelectorAll('li.o').forEach(function (x) { x.classList.toggle('sel', +x.dataset.i === sel); }); } });
      if (prefill) inp.value = prefill;
      render(); inp.focus();
    });
  }
  function searchButton() {
    var tb = doc.getElementById('themeBtn'); if (!tb || doc.querySelector('.dr-search-btn')) return;
    var b = doc.createElement('button'); b.type = 'button'; b.className = 'theme-btn dr-search-btn'; b.setAttribute('aria-label', 'Search the site (Ctrl+K)'); b.title = 'Search (Ctrl+K)';
    b.innerHTML = '<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>';
    b.addEventListener('click', function () { palette(); });
    tb.parentNode.insertBefore(b, tb);
  }
  function keys() {
    doc.addEventListener('keydown', function (e) {
      var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key && e.key.toLowerCase() === 'k') { e.preventDefault(); if (overlay) closeOverlay(); else palette(); return; }
      if (e.key === 'Escape' && overlay) { e.preventDefault(); closeOverlay(); return; }
      if (typing || e.ctrlKey || e.metaKey || e.altKey || overlay) return;
      if (e.key === '/') { e.preventDefault(); palette(); }
      else if (e.key === 't' || e.key === 'T') { var tb = doc.getElementById('themeBtn'); if (tb) tb.click(); }
      else if (e.key === 'm' || e.key === 'M') { run({ a: 'chat' }); }
    });
  }

  /* ---------- 8. Back to top with scroll progress ---------- */
  function backToTop() {
    if (site === 'card') return;
    var b = doc.createElement('button'); b.type = 'button'; b.className = 'dr-top'; b.setAttribute('aria-label', 'Back to top');
    var C = 2 * Math.PI * 21;
    b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="bg" cx="24" cy="24" r="21"/><circle class="fg" cx="24" cy="24" r="21" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '"/></svg><i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
    doc.body.appendChild(b);
    var fg = b.querySelector('.fg'), tick = 0;
    function upd() { tick = 0; var h = html.scrollHeight - html.clientHeight, p = h > 0 ? html.scrollTop / h : 0; fg.style.strokeDashoffset = (C * (1 - p)).toFixed(1); b.classList.toggle('on', html.scrollTop > 700); }
    addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(upd); }, { passive: true }); upd();
    b.addEventListener('click', function () { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  }

  /* ---------- 9. Local time, section links, phone tilt ---------- */
  function localTime() {
    var els = doc.querySelectorAll('[data-dr-time]'); if (!els.length) return;
    var f; try { f = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }); } catch (e) { return; }
    function upd() { var t = f.format(new Date()).toUpperCase(); els.forEach(function (el) { el.classList.add('dr-time'); el.innerHTML = '<span class="dot" aria-hidden="true"></span>My local time in Davanagere: <b>' + t + '</b> IST'; }); }
    upd(); setInterval(upd, 20000);
  }
  function headingLinks() {
    if (site !== 'main' && site !== 'projects') return;
    doc.querySelectorAll('section[id] .head h2').forEach(function (h) {
      var id = h.closest('section').id, b = doc.createElement('button'); b.type = 'button'; b.className = 'dr-anchor'; b.setAttribute('aria-label', 'Copy link to this section');
      b.innerHTML = '<i class="fa-solid fa-link" aria-hidden="true"></i>';
      b.addEventListener('click', function () { copy(location.href.split('#')[0] + '#' + id, 'Section link copied'); });
      h.appendChild(b);
    });
  }
  function phoneTilt() {
    var scene = doc.getElementById('scene'), card = doc.getElementById('card');
    if (!scene || !card || fine || reduce || !window.DeviceOrientationEvent) return;
    var base0 = null, pause = 0, on = false;
    ['toQR', 'toFront'].forEach(function (id) { var b = doc.getElementById(id); if (b) b.addEventListener('click', function () { pause = Date.now() + 1000; card.style.transform = ''; }); });
    function h(e) {
      if (Date.now() < pause || e.gamma == null) return;
      if (base0 === null) base0 = e.beta || 45;
      var g = Math.max(-22, Math.min(22, e.gamma)), bt = Math.max(-22, Math.min(22, (e.beta || 0) - base0)), flip = scene.classList.contains('flipped') ? 180 : 0;
      card.style.transition = 'transform .25s ease-out';
      card.style.transform = 'rotateY(' + (flip + g * 0.55).toFixed(1) + 'deg) rotateX(' + (-bt * 0.45).toFixed(1) + 'deg)';
    }
    function start() { if (on) return; on = true; addEventListener('deviceorientation', h); }
    if (typeof DeviceOrientationEvent.requestPermission === 'function') scene.addEventListener('click', function () { DeviceOrientationEvent.requestPermission().then(function (s) { if (s === 'granted') start(); }).catch(function () {}); }, { once: true });
    else start();
  }

  /* ---------- start ---------- */
  function init() {
    doc.body.insertAdjacentHTML('afterbegin', DEFS);
    doc.querySelectorAll('[data-dr-avatar="nav"]').forEach(navAvatar);
    doc.querySelectorAll('[data-dr-avatar="hero"]').forEach(heroAvatar);
    doc.querySelectorAll('[data-dr-avatar="card"]').forEach(cardAvatar);
    doc.querySelectorAll('[data-dr-orbit]').forEach(skillsOrbit);
    var cav = doc.querySelector('.chat .av'); if (cav) chatAvatar(cav, doc.getElementById('msgs'), '.typing', '.bub.you');
    widgetChat(); launcherGreeting(); citeButtons(); searchButton(); keys(); backToTop(); localTime(); headingLinks(); phoneTilt();
  }
  window.DRUI = { palette: palette, cite: cite, toast: toast };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
