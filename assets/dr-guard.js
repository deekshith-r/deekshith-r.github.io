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

  /* offline mode: a helper saves the pages and files on this device, so they still open on a weak connection */
  if ('serviceWorker' in navigator && window.isSecureContext) addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function () { return navigator.serviceWorker.ready; }).then(function (r) {
      var o = location.origin, L = performance.getEntriesByType('resource').map(function (e) { return e.name; }).filter(function (u) { return u.indexOf(o) === 0 || /^https:\/\/(fonts\.g|cdnjs\.)/.test(u); });
      [].forEach.call(document.images, function (i) { var u = i.currentSrc || i.src; if (u && u.indexOf(o) === 0) L.push(u); });
      if (r.active) r.active.postMessage({ type: 'save', urls: [location.href].concat(L) });
    }).catch(function () {});
  });
})();
