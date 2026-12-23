/* Offline mode for deekshith-r.github.io.
   Pages: the newest copy from the network when it answers within a few seconds, otherwise the saved copy.
   Pictures, scripts and styles: the saved copy at once, refreshed in the background.
   Very large files (3D scenes, videos) are not saved, so a phone's storage is not filled. */
var V = 'dr-v1', PAGES = V + '-pages', FILES = V + '-files', MAX = 6e6, KEEP = 400;
var CORE = ['/', '/offline.html', '/assets/dr-guard.js?v=2', '/assets/dr-ui.css', '/assets/dr-ui.js', '/assets/dr-plus.css', '/images/avatar.png'];
var CDN = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)\//;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(PAGES).then(function (c) { return Promise.all(CORE.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf(V) !== 0; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});

function small(r) { var n = +r.headers.get('content-length'); return r.ok && r.status === 200 && (!n || n < MAX) && !/^(video|audio)\//.test(r.headers.get('content-type') || ''); }
function put(name, req, res) { if (!res || !(small(res) || res.type === 'opaque')) return; caches.open(name).then(function (c) { c.put(req, res).then(function () { trim(c); }); }); }
var trimming = 0; function trim(c) { if (trimming++ % 20) return; c.keys().then(function (k) { k.slice(0, Math.max(0, k.length - KEEP)).forEach(function (r) { c.delete(r); }); }); }

self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.headers.has('range')) return;
  var same = u.origin === self.location.origin;
  if (!same && !CDN.test(r.url)) return;
  if (r.mode === 'navigate') {
    e.respondWith(new Promise(function (ok) {
      var done = false, t = setTimeout(function () { caches.match(r, { ignoreSearch: true }).then(function (c) { if (c && !done) { done = true; ok(c); } }); }, 3500);
      fetch(r).then(function (res) { clearTimeout(t); put(PAGES, r, res.clone()); if (!done) { done = true; ok(res); } }).catch(function () {
        clearTimeout(t); caches.match(r, { ignoreSearch: true }).then(function (c) { if (!done) { done = true; ok(c || caches.match('/offline.html')); } });
      });
    }));
    return;
  }
  e.respondWith(caches.match(r).then(function (c) {
    var net = fetch(r).then(function (res) { put(FILES, r, res.clone()); return res; }).catch(function () { return c; });
    return c || net;
  }));
});

/* the page sends the files it already loaded before this helper started, so they are saved too */
self.addEventListener('message', function (e) {
  var d = e.data || {}; if (d.type !== 'save' || !d.urls) return;
  e.waitUntil(caches.open(FILES).then(function (c) {
    return Promise.all(d.urls.slice(0, 150).map(function (u) { return c.match(u).then(function (h) { if (h) return; return fetch(u).then(function (res) { if (small(res) || res.type === 'opaque') return c.put(u, res); }).catch(function () {}); }); }));
  }));
});
