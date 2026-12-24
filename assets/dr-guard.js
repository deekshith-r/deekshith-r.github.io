/* Content protection for every page of the site.
   A web page cannot fully stop screenshots or screen recording: phones and computers take them outside the browser.
   This makes copying hard: no right-click, saving, printing, dragging or selecting, and the page is covered
   when a capture key is pressed or the window loses focus (as it does when a snipping or recording tool opens). */
(function () {
  'use strict';
  if (window.__drGuard) return; window.__drGuard = 1;
  var doc = document, root = doc.documentElement, mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  function field(t) { return t && t.closest && t.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"]'); }

  var css = doc.createElement('style');
  css.textContent = 'html{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'input,textarea,select,[contenteditable]{-webkit-user-select:text;user-select:text}' +
    'img,video,canvas,svg{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none}' +
    '.dr-veil{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;background:#05080f;color:#cbd5e1;font:600 15px/1.4 Inter,system-ui,sans-serif;text-align:center;padding:24px}' +
    '.dr-veil.on{display:flex}' +
    '@media print{html,body{display:none!important}}';
  (doc.head || root).appendChild(css);

  var veil = null, timer = 0, keep = false;
  function make() { if (veil) return veil; veil = doc.createElement('div'); veil.className = 'dr-veil'; veil.setAttribute('aria-hidden', 'true'); veil.textContent = 'This content is protected.'; (doc.body || root).appendChild(veil); return veil; }
  function cover(ms) { make().classList.add('on'); clearTimeout(timer); if (ms) timer = setTimeout(uncover, ms); }
  function uncover() { if (keep || !doc.hasFocus()) return; if (veil) veil.classList.remove('on'); }
  function wipe() { try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('').catch(function () {}); } catch (e) {} }

  ['contextmenu', 'dragstart'].forEach(function (n) { doc.addEventListener(n, function (e) { if (!field(e.target)) e.preventDefault(); }, true); });
  ['copy', 'cut', 'selectstart'].forEach(function (n) { doc.addEventListener(n, function (e) { if (!field(e.target)) e.preventDefault(); }, true); });

  doc.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase(), c = e.ctrlKey || e.metaKey;
    if (k === 'printscreen' || k === 'snapshot') { cover(1500); wipe(); e.preventDefault(); return; }
    if (k === 'f12' || (c && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) || (c && (k === 's' || k === 'p' || k === 'u'))) { e.preventDefault(); e.stopPropagation(); if (k === 'p') cover(1500); return; }
    /* Windows: Win+Shift+S opens the snipping tool; Mac: Cmd+Shift+3/4/5 take screenshots */
    if (e.shiftKey && (e.metaKey || k === 'meta' || k === 'os') && (k === 's' || k === '3' || k === '4' || k === '5' || k === 'meta' || k === 'os')) { keep = true; cover(); }
    if (mac && e.metaKey && e.shiftKey) { keep = true; cover(); }
  }, true);
  doc.addEventListener('keyup', function (e) {
    var k = (e.key || '').toLowerCase();
    if (k === 'printscreen' || k === 'snapshot') { cover(1500); wipe(); }
    if (k === 'meta' || k === 'os' || k === 'shift') { keep = false; setTimeout(uncover, 900); }
  }, true);

  /* capture and recording tools take the focus when they open: cover the page until it comes back */
  addEventListener('blur', function () { cover(); });
  addEventListener('focus', function () { setTimeout(uncover, 250); });
  doc.addEventListener('visibilitychange', function () { if (doc.hidden) cover(); else setTimeout(uncover, 250); });
  addEventListener('beforeprint', function () { cover(); });
  addEventListener('afterprint', function () { setTimeout(uncover, 300); });

  /* offline mode: the whole site is saved on this device after the first visit, so it opens without a connection */
  if ('serviceWorker' in navigator && window.isSecureContext) addEventListener('load', function () {
    var pill = null;
    function show(html, ms) { if (!pill) { pill = doc.createElement('div'); pill.setAttribute('role', 'status'); pill.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483600;display:flex;align-items:center;gap:10px;padding:9px 14px;border-radius:999px;background:rgba(12,17,28,.9);color:#e8edf7;font:500 13px/1.3 Inter,system-ui,sans-serif;border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 30px rgba(0,0,0,.3);backdrop-filter:blur(10px);transition:opacity .4s'; (doc.body || root).appendChild(pill); } pill.innerHTML = html; pill.style.opacity = 1; clearTimeout(pill.t); if (ms) pill.t = setTimeout(function () { pill.style.opacity = 0; setTimeout(function () { if (pill && pill.style.opacity === '0') { pill.remove(); pill = null; } }, 500); }, ms); }
    var big = false, mb = function (b) { return Math.round(b / 1048576); };
    navigator.serviceWorker.addEventListener('message', function (e) { var d = e.data || {}; if (d.type !== 'offline') return;
      if (d.state === 'start') { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (x) {} big = d.total > 4e6; if (big) show('Saving the site for offline use… 0%'); }
      if (d.state === 'progress' && big) show('Saving the site for offline use… ' + Math.min(99, Math.round(d.done / Math.max(1, d.total) * 100)) + '% <span style="opacity:.6">(' + mb(d.done) + ' of ' + mb(d.total) + ' MB)</span>');
      if (d.state === 'ready') { var had = localStorage.getItem('dr-offline'); try { localStorage.setItem('dr-offline', d.v); } catch (x) {} if (pill || had !== d.v && had) show('&#10003; Saved: the whole site now works offline', 3500); else if (!had) show('&#10003; The whole site now works offline', 3500); }
    });
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function () { return navigator.serviceWorker.ready; }).then(function (r) {
      var o = location.origin, L = performance.getEntriesByType('resource').map(function (e) { return e.name; }).filter(function (u) { return u.indexOf(o) !== 0; }), w = r.active;
      if (!w) return; w.postMessage({ type: 'save', urls: L });
      var want = matchMedia('(orientation: portrait)').matches || innerWidth < 760 ? 'm' : 'h', c = navigator.connection || {};
      function go() { w.postMessage({ type: 'full', want: want }); }
      /* on mobile data or data saver, ask before a large download */
      if ((c.saveData || c.type === 'cellular') && !localStorage.getItem('dr-offline')) {
        show('Save the whole site for offline use (about 80 MB)? <button type="button" style="margin-left:4px;padding:6px 12px;border-radius:999px;border:0;background:#e8edf7;color:#0b1220;font:600 12.5px Inter,sans-serif;cursor:pointer">Save</button>');
        pill.querySelector('button').addEventListener('click', go);
      } else { /* first what the visitor looks at, then the saving */ var gone = 0, once = function () { if (!gone) { gone = 1; go(); } }; addEventListener('drmap', function () { setTimeout(once, 4000); }); setTimeout(once, 25000); }
    }).catch(function () {});
  });
})();
/* justified text without gaps, and the answer of the buttons to a tap */
(function () { var s = document.createElement('script'); s.src = '/assets/dr-feel.js?v=3'; s.defer = true; (document.head || document.documentElement).appendChild(s); })();
