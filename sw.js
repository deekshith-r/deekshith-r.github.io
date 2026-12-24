/* Offline mode for deekshith-r.github.io: the whole site, saved on the device.
   After the first visit the helper downloads every page, story, voice, music track, 3D model and picture listed in
   /offline.json (story pictures only in the size this device uses). With a good connection pages come from the
   network as usual; with no connection, or one too slow to answer, the saved copy is used. */
var SITE = 'dr-site', CDN = 'dr-cdn', META = 'dr-meta', SLOW = 3500;
var CORE = ['/', '/offline.html', '/assets/dr-guard.js', '/assets/dr-ui.css', '/assets/dr-ui.js', '/assets/dr-plus.css', '/assets/dr-plus.js', '/images/avatar.png'];
var CDNRX = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)\//;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SITE).then(function (c) { return Promise.all(CORE.map(function (u) { return fetch(u, { cache: 'reload' }).then(function (r) { if (r.ok) return c.put(u, r); }).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return [SITE, CDN, META].indexOf(n) < 0; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});

function key(u) { u = new URL(u, self.location.origin); return u.pathname; }
function saved(path) {
  var tries = [path]; if (/\/$/.test(path)) tries.push(path + 'index.html'); if (/\/index\.html$/.test(path)) tries.push(path.replace(/index\.html$/, '')); else if (!/\.[a-z0-9]+$/i.test(path)) tries.push(path + '/', path + '/index.html');
  var m = path.match(/^(.*\/still-)([khmwp])(\d+\.webp)$/); /* a missing picture size: use the nearest saved one */
  if (m) ({ k: ['h', 'm', 'w'], h: ['k', 'm', 'w'], m: ['h', 'p'], w: ['h', 'm'], p: ['m', 'h'] })[m[2]].forEach(function (s) { tries.push(m[1] + s + m[3]); });
  return caches.open(SITE).then(function (c) { return tries.reduce(function (p, t) { return p.then(function (r) { return r || c.match(t); }); }, Promise.resolve(null)); });
}
function partial(req, res) { /* audio and video ask for parts of a file */
  var h = req.headers.get('range'); if (!h || !res) return res;
  return res.arrayBuffer().then(function (b) { var m = /bytes=(\d*)-(\d*)/.exec(h) || [], s = +m[1] || 0, e = m[2] ? +m[2] : b.byteLength - 1; e = Math.min(e, b.byteLength - 1); return new Response(b.slice(s, e + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream', 'Content-Range': 'bytes ' + s + '-' + e + '/' + b.byteLength, 'Content-Length': String(e - s + 1), 'Accept-Ranges': 'bytes' } }); });
}
function timed(p, ms) { return new Promise(function (ok, no) { var t = setTimeout(function () { no(new Error('slow')); }, ms); p.then(function (r) { clearTimeout(t); ok(r); }, function (e) { clearTimeout(t); no(e); }); }); }

self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (CDNRX.test(r.url)) { /* fonts and icons: the saved copy first */
    e.respondWith(caches.open(CDN).then(function (c) { return c.match(r).then(function (h) { return h || fetch(r).then(function (res) { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }); }); }));
    return;
  }
  if (u.origin !== self.location.origin || u.pathname === '/offline.json') return;
  if (/^\/(assets|Projects)\/films\//.test(u.pathname) && !/\.json$/.test(u.pathname)) return; /* the project films come straight from the network; offline the 3D scene is drawn live */
  var path = key(r.url), nav = r.mode === 'navigate', net = fetch(r);
  e.respondWith((self.navigator && self.navigator.onLine === false ? Promise.reject(new Error('offline')) : timed(net, nav ? SLOW : SLOW + 2500)).then(function (res) {
    if (nav && res.ok) caches.open(SITE).then(function (c) { c.put(path, res.clone()); });
    if (!res.ok && res.status !== 304) return saved(path).then(function (h) { return h ? partial(r, h) : res; });
    return res;
  }).catch(function () {
    return saved(path).then(function (h) {
      if (h) return partial(r, h);
      if (nav) return net.catch(function () { return caches.open(SITE).then(function (c) { return c.match('/offline.html'); }); });
      return net;
    });
  }));
});

/* the full download, started by the page */
var running = null;
function tell(m) { self.clients.matchAll({ includeUncontrolled: true }).then(function (cs) { cs.forEach(function (c) { c.postMessage(m); }); }); }
function full(want) {
  if (running) return running;
  running = fetch('/offline.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (M) {
    return caches.open(META).then(function (mc) {
      return mc.match('/state').then(function (s) { return s ? s.json() : { v: '', h: {} }; }).then(function (st) {
        var list = M.files.filter(function (f) { return f[3] !== 'alias' && (!f[3] || f[3] === want); }), need = [], total = 0, done = 0, bytes = 0;
        return caches.open(SITE).then(function (c) {
          return Promise.all(list.map(function (f) { return (st.h[f[0]] === f[2] ? c.match(f[0]) : Promise.resolve(null)).then(function (h) { if (!h) { need.push(f); total += f[1]; } }); })).then(function () {
            if (!need.length) { tell({ type: 'offline', state: 'ready', v: M.v }); return; }
            tell({ type: 'offline', state: 'start', total: total, n: need.length });
            var i = 0, last = 0;
            function one() { var f = need[i++]; if (!f) return Promise.resolve(); return fetch(f[0], { cache: 'no-cache' }).then(function (res) { if (res.ok) return c.put(f[0], res).then(function () { st.h[f[0]] = f[2]; }); }).catch(function () {}).then(function () { done++; bytes += f[1]; var now = Date.now(); if (now - last > 400) { last = now; tell({ type: 'offline', state: 'progress', done: bytes, total: total }); } if (done % 40 === 0) mc.put('/state', new Response(JSON.stringify(st))); return one(); }); }
            return Promise.all([one(), one(), one(), one()]).then(function () {
              /* remove files the site no longer has */
              var keep = {}; M.files.forEach(function (f) { keep[f[0]] = 1; }); CORE.forEach(function (u) { keep[u] = 1; });
              return c.keys().then(function (ks) { return Promise.all(ks.map(function (q) { var p = key(q.url); if (!keep[p] && !keep[p + 'index.html']) return c.delete(q); })); });
            }).then(function () { st.v = M.v; return mc.put('/state', new Response(JSON.stringify(st))); }).then(function () { tell({ type: 'offline', state: 'ready', v: M.v }); });
          });
        });
      });
    });
  }).catch(function () { tell({ type: 'offline', state: 'paused' }); }).then(function () { running = null; });
  return running;
}
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'full') e.waitUntil(full(d.want === 'm' ? 'm' : 'h'));
  if (d.type === 'save' && d.urls) e.waitUntil(caches.open(CDN).then(function (c) { return Promise.all(d.urls.filter(function (u) { return CDNRX.test(u); }).slice(0, 60).map(function (u) { return c.match(u).then(function (h) { if (!h) return fetch(u, { mode: /\.(woff2?|ttf|otf|eot)(\?|#|$)/.test(u) || /fonts\.gstatic/.test(u) ? 'cors' : 'no-cors' }).then(function (res) { return c.put(u, res); }).catch(function () {}); }); })); }));
});
