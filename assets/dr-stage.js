/* Real-looking 3D scenes for the project stories.
   The light in them was calculated once by a film renderer (Blender Cycles) and is stored in the surfaces; reflections, moving parts and the view are drawn live. Needs three.js (MIT licence, assets/lib). */
(function () {
  'use strict';
  var T = window.THREE, doc = document, html = doc.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches, PI = Math.PI;
  T.ColorManagement.legacyMode = false; T.ColorManagement.enabled = true;
  var DIR = doc.currentScript.src.replace(/dr-stage\.js.*$/, '');
  var VS = 'attribute vec4 aP,aN,aF;attribute vec2 aU;uniform vec3 uLo,uSz;varying vec3 vP,vN,vF;varying vec2 vU,vR;void main(){vec4 w=modelMatrix*vec4(uLo+aP.xyz*uSz,1.);vP=w.xyz;vN=mat3(modelMatrix)*aN.xyz;vF=aF.rgb;vU=aU;vR=vec2(aP.w,max(aN.w,0.));gl_Position=projectionMatrix*viewMatrix*w;}';
  var AGX = 'vec3 dec(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}' +
    'vec3 agx(vec3 c){c=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956)*c;c=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859)*c;c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);' +
    'vec3 a=c*c,b=a*a;c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;float l=dot(c,vec3(.2126,.7152,.0722));c=l+(pow(max(c,0.),vec3(1.16))-l)*1.2;c=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405)*c;c=pow(max(vec3(0.),c),vec3(2.2));' +
    'c=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187)*c;return enc(clamp(c,0.,1.));}';
  var FS = 'uniform sampler2D map,envMap;uniform float uS,uHi,uEx,uOnly,uEnv,uEv;uniform vec3 uSun,uSunC,uSpC;uniform vec4 uSp;varying vec3 vP,vN,vF;varying vec2 vU,vR;\n#define ENVMAP_TYPE_CUBE_UV\n#include <common>\n#include <cube_uv_reflection_fragment>\n' + AGX +
    'void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);float nv=clamp(dot(N,V),.001,1.),r=vR.x,oc=vR.y;vec3 L=uOnly>.5?vec3(0.):dec(texture2D(map,vU).rgb)*uS;vec3 e=textureCubeUV(envMap,reflect(-V,N),r).rgb*uEnv*uEv;' +
    'vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*a+q.zw;vec3 S=e*(vF*ab.x+ab.y)*mix(.3,1.,smoothstep(.08,.42,oc));' +
    'vec3 H=normalize(V+uSun);float nh=max(dot(N,H),0.),al=max(r*r,.004),d=nh*nh*(al*al-1.)+1.;S+=uSunC*min(al*al/(PI*d*d)*.25,40.)*max(dot(N,uSun),0.)*(vF+(1.-vF)*pow(1.-max(dot(V,H),0.),5.))*smoothstep(.55,.8,oc);' +
    'vec3 sp=vP-uSp.xyz;L*=1.+uSpC*exp(-dot(sp,sp)/uSp.w);' +
    'if(uOnly>.5){vec3 c=enc(clamp(S*uEx,0.,1.));gl_FragColor=vec4(c,1.);}else gl_FragColor=vec4(agx((L*uHi+S)*uEx)+(rand(gl_FragCoord.xy)-.5)/255.,1.);}';
  function image(u) { return new Promise(function (ok, no) { var i = new Image(); i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = no; i.src = DIR + u; }); }
  function bytes(u) { return fetch(DIR + u).then(function (r) { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }); }
  function shapes(d) { if (window.DecompressionStream) return fetch(DIR + d + 'shape.gz.bin').then(function (r) { if (!r.ok) throw new Error('shapes'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).catch(function () { return bytes(d + 'shape.bin'); }); return bytes(d + 'shape.bin'); }

  function room(R, im) { /* a picture of a room, turned into light */
    var c = doc.createElement('canvas'), w = im.naturalWidth, h = im.naturalHeight, x, y, i; c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); var d = g.getImageData(0, 0, w, h).data, f = new Float32Array(w * h * 4); for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var s = (y * w + x) * 4, t = ((h - 1 - y) * w + x) * 4; for (i = 0; i < 3; i++) { var v = Math.min(d[s + i] / 255, .985); v = v * v; f[t + i] = v / (1 - v); } f[t + 3] = 1; }
    var m = new T.DataTexture(f, w, h, T.RGBAFormat, T.FloatType); m.mapping = T.EquirectangularReflectionMapping; m.magFilter = m.minFilter = T.LinearFilter; m.needsUpdate = true; return new T.PMREMGenerator(R).fromEquirectangular(m).texture;
  }

  /* opens one stored scene on one canvas; it draws only while it is on the screen */
  function real(el, d, o) {
    var cv = doc.createElement('canvas'), R; cv.setAttribute('aria-hidden', 'true'); try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false }); } catch (e) { return Promise.reject(e); }
    var big = Math.min(R.capabilities.maxTextureSize, 4096) >= 4096 && el.clientWidth * (devicePixelRatio || 1) > (o.big || 1000) ? 4096 : 2048;
    return Promise.all([bytes(d + 'shape.json').then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }), shapes(d), image(d + 'things-' + big + '.webp'), image(d + 'room-' + big + '.webp'), image(d + 'mirror.webp')]).then(function (a) {
      var G = a[0], buf = a[1], S = new T.Scene(), C = new T.PerspectiveCamera(30, 1, .5, 90), I = {}, M = [], A = { el: el, cv: cv, R: R, S: S, C: C, I: I, G: G, big: big, w: 0, h: 0, vis: false, loop: true }; R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping; R.setClearColor(o.bg || 0x1c1a19, 1);
      function tex(im, mir) { var t = new T.Texture(im); t.encoding = T.LinearEncoding; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); if (mir) t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.needsUpdate = true; return t; }
      var things = tex(a[2]), rest = tex(a[3], 1);
      /* what the shiny things reflect: a picture of the room itself, with its bright window */
      var i, env = room(R, a[4]), eh = env.image.height, mm = Math.log2(eh) - 2;
      var DEF = { CUBEUV_TEXEL_WIDTH: (1 / (3 * Math.max(Math.pow(2, mm), 112))).toFixed(10), CUBEUV_TEXEL_HEIGHT: (1 / eh).toFixed(10), CUBEUV_MAX_MIP: mm.toFixed(1) }, U = A.U = { envMap: { value: env }, uS: { value: G.scale }, uEx: { value: o.ex || 1.12 }, uEnv: { value: 1 }, uSun: { value: new T.Vector3().fromArray(G.sun).normalize() }, uSunC: { value: new T.Color().fromArray(G.sunc) }, uSp: { value: new T.Vector4(0, 0, 0, 1) }, uSpC: { value: new T.Vector3() } };
      function mat(map, lo, sz, only, ev) { var m = new T.ShaderMaterial({ defines: Object.assign({}, DEF), uniforms: Object.assign({ map: { value: map }, uHi: { value: 1 }, uEv: { value: ev == null ? 1 : ev }, uOnly: { value: only ? 1 : 0 }, uLo: { value: new T.Vector3().fromArray(lo) }, uSz: { value: new T.Vector3().fromArray(sz) } }, U), vertexShader: VS, fragmentShader: FS, side: T.DoubleSide }); if (only) { m.transparent = true; m.depthWrite = false; m.blending = T.AdditiveBlending; } M.push(m); return m; }
      function geo(P, N, U, F, ix) { var g = new T.BufferGeometry(); g.setAttribute('aP', P); g.setAttribute('aN', N); g.setAttribute('aU', U); g.setAttribute('aF', F); g.setIndex(ix); return g; }
      function fa(c, l) { return new T.BufferAttribute(new Float32Array(c), l); }
      Object.keys(G.groups).forEach(function (k) {
        var q = G.groups[k], o = q.off, n = q.n, P = new T.BufferAttribute(new Uint16Array(buf, o, n * 4), 4, true); o += n * 8; var N = new T.BufferAttribute(new Int8Array(buf, o, n * 4), 4, true); o += n * 4; var V = new T.BufferAttribute(new Uint16Array(buf, o, n * 2), 2, true); o += n * 4; var F = new T.BufferAttribute(new Uint8Array(buf, o, n * 4), 4, true); o += n * 4;
        var g = geo(P, N, V, F, new T.BufferAttribute(q.big ? new Uint32Array(buf, o, q.i) : new Uint16Array(buf, o, q.i), 1)), Q = mat(things, q.lo, q.sz), m = new T.Mesh(g, Q), H = new T.Group(), b = q.m, e = new T.Matrix4().set(b[0][0], b[0][2], -b[0][1], b[0][3], b[2][0], b[2][2], -b[2][1], b[2][3], -b[1][0], -b[1][2], b[1][1], -b[1][3], 0, 0, 0, 1); m.frustumCulled = false; e.decompose(H.position, H.quaternion, H.scale); H.add(m); S.add(H);
        var bx = new T.Mesh(new T.BoxGeometry(q.sz[0], q.sz[1], q.sz[2])); bx.position.set(q.lo[0] + q.sz[0] / 2, q.lo[1] + q.sz[1] / 2, q.lo[2] + q.sz[2] / 2); bx.visible = false; bx.userData.k = k; H.add(bx); I[k] = { g: H, m: Q, box: bx, y: H.position.y, up: 0 };
        if (G.panes[k]) { var pv = G.panes[k], pg = new T.BufferGeometry(), v3 = function (n) { return new T.Vector3().fromArray(pv[n]); }, nn = v3(1).sub(v3(0)).cross(v3(2).sub(v3(0))).normalize(); if (nn.z < 0) nn.negate(); pg.setAttribute('aP', fa(pv.reduce(function (z, p) { return z.concat(p, [.03]); }, []), 4)); pg.setAttribute('aN', fa([0, 1, 2, 3].reduce(function (z) { return z.concat([nn.x, nn.y, nn.z, .62]); }, []), 4)); pg.setAttribute('aU', fa([0, 0, 0, 0, 0, 0, 0, 0], 2)); pg.setAttribute('aF', fa([0, 1, 2, 3].reduce(function (z) { return z.concat([.045, .045, .045, 1]); }, []), 4)); pg.setIndex([0, 1, 2, 2, 3, 0]); var pm = new T.Mesh(pg, mat(things, [0, 0, 0], [1, 1, 1], true)); pm.frustumCulled = false; pm.renderOrder = 3; H.add(pm); }
      });
      /* the room: flat pieces that carry the rest of the picture, continued to both sides */
      var ap = [], an = [], au = [], af = [], ai = []; G.room.forEach(function (q, n) { var u = q.uv, uv = [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]; for (var k = 0; k < 4; k++) { ap.push(q.p[k][0], q.p[k][1], q.p[k][2], q.r); an.push(q.n[0], q.n[1], q.n[2], .4); au.push(uv[k][0], uv[k][1]); af.push(q.f, q.f, q.f, 1); } ai.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 2, n * 4 + 3, n * 4); });
      var rm = new T.Mesh(geo(fa(ap, 4), fa(an, 4), fa(au, 2), fa(af, 4), ai), mat(rest, [0, 0, 0], [1, 1, 1], false, o.floor || .5)); rm.frustumCulled = false; S.add(rm);

      var raf = 0, last = 0, t0 = performance.now(); A.t0 = t0; A.draw = function () {}; A.resize = function () {};
      function frame(n) { raf = 0; if (!A.vis || !A.loop) return; var dt = Math.min(.05, (n - last) / 1000); last = n; A.draw((n - t0) / 1000, dt); if (!reduce) raf = requestAnimationFrame(frame); }
      A.kick = function () { if (reduce) { if (A.vis) A.draw(1, 0); return; } if (!raf && A.vis && A.loop) { last = performance.now(); raf = requestAnimationFrame(frame); } };
      A.size = function () { var w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; A.w = w; A.h = h; R.setPixelRatio(Math.min(w / h > 1.5 ? 1.75 : 2, devicePixelRatio || 1)); R.setSize(w, h, false); C.aspect = w / h; A.resize(w, h); C.updateProjectionMatrix(); A.draw(reduce ? 1 : (performance.now() - t0) / 1000, 0); };
      A.start = function () { el.insertBefore(cv, el.firstChild); A.size(); if (window.ResizeObserver) new ResizeObserver(A.size).observe(el); else addEventListener('resize', A.size); new IntersectionObserver(function (es) { A.vis = es[0].isIntersecting && !doc.hidden; A.kick(); }, { rootMargin: '80px' }).observe(el); doc.addEventListener('visibilitychange', function () { var r = el.getBoundingClientRect(); A.vis = !doc.hidden && r.bottom > 0 && r.top < innerHeight; A.kick(); }); el.classList.add('ready'); };
      A.hook = function (x) { el.dr3 = Object.assign({ draw: function (t) { A.draw(t, 0); }, hold: function () { A.loop = false; }, info: function () { return { tris: R.info.render.triangles, calls: R.info.render.calls, big: big }; } }, x); };
      return A;
    });
  }

  /* ---------- a full-page scene for the project stories: the stored room plus live things that share its light ---------- */
  function stage(dir, o) {
    var host = doc.getElementById('sky'); return real(host, dir, { big: 900, ex: o.ex || 1.12, bg: o.bg || 0x1d1713, floor: o.floor }).then(function (A) {
      var R = A.R, S = A.S, C = A.C, G = A.G, sd = new T.Vector3().fromArray(G.sun).normalize(), sc = G.sunc; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; host.insertBefore(A.cv, host.firstChild); C.fov = o.fov || 34;
      var sun = A.sun = new T.DirectionalLight(new T.Color(sc[0], sc[1], sc[2]).multiplyScalar(1 / Math.max(sc[0], sc[1], sc[2])), Math.max(sc[0], sc[1], sc[2]) * (o.sun == null ? 1 : o.sun)), sh = sun.shadow, at = o.at || [0, 0, 0], r = o.range || 7; sun.position.set(at[0], at[1], at[2]).addScaledVector(sd, 20); sun.target.position.set(at[0], at[1], at[2]); sun.castShadow = true; var ms = innerWidth < 760 ? 1024 : 2048; sh.mapSize.set(ms, ms); sh.camera.left = sh.camera.bottom = -r; sh.camera.right = sh.camera.top = r; sh.camera.near = 4; sh.camera.far = 40; sh.bias = -.0004; sh.normalBias = .012; sh.radius = 3; S.add(sun, sun.target); S.environment = A.U.envMap.value;
      var amb = new T.HemisphereLight(o.sky || 0xbfd4f2, o.gnd || 0x8a6a4c, o.amb == null ? .9 : o.amb); S.add(amb);
      function patch(m, key, end) { m.onBeforeCompile = function (s) { s.uniforms.uEx = A.U.uEx; s.fragmentShader = 'uniform float uEx;\n' + AGX + '\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', end); if (m.userData.more) m.userData.more(s); }; m.customProgramCacheKey = function () { return key + (m.userData.key || ''); }; return m; }
      A.lit = function (p) { var k = p.physical; delete p.physical; return patch(new (k ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)(Object.assign({ envMapIntensity: 1 }, p)), 'lit', 'gl_FragColor.rgb=agx(gl_FragColor.rgb*uEx);'); };
      A.flat = function (p) { return patch(new T.MeshBasicMaterial(p), 'flat', 'gl_FragColor.rgb=enc(clamp(gl_FragColor.rgb,0.,1.));'); };
      A.glow = function (c, op) { return A.flat({ color: c, transparent: true, opacity: op == null ? 1 : op, blending: T.AdditiveBlending, depthWrite: false }); };
      A.shade = function (w, d, x, y, z, k) { var m = new T.Mesh(new T.PlaneGeometry(w, d), new T.ShadowMaterial({ color: 0x0a0604, opacity: k || .5, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; m.renderOrder = 1; S.add(m); return m; };
      A.blob = function () { var c = doc.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.45, 'rgba(0,0,0,.62)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); };
      A.spark = function () { var c = doc.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.16, 'rgba(255,255,255,.72)'); q.addColorStop(.46, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); };
      A.spot = function (x, y, z, r2, c, k) { A.U.uSp.value.set(x, y, z, r2); A.U.uSpC.value.set(c[0], c[1], c[2]).multiplyScalar(k); };
      A.move = function (n, x, y, z, rx, ry, rz) { var g = A.I[n].g; if (!A.I[n].p0) { A.I[n].p0 = g.position.clone(); A.I[n].q0 = g.quaternion.clone(); } g.position.copy(A.I[n].p0); g.position.x += x || 0; g.position.y += y || 0; g.position.z += z || 0; g.quaternion.copy(A.I[n].q0); if (rx || ry || rz) g.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0))); };
      /* the camera for each part: where it stands, what it looks at */
      var ea = new T.Vector3(), eb = new T.Vector3(), la = new T.Vector3(), lb = new T.Vector3(), asp = 1, N = o.film.length;
      function place(k, e, l) { var K = o.film[k], f = asp < 1 ? 1 + (1 - asp) * (K.m == null ? .62 : K.m) : asp < 1.45 ? 1 + (1.45 - asp) * .3 : 1; l.fromArray(K.l); e.fromArray(K.e).sub(l).multiplyScalar(f).add(l); }
      A.view = function (p, t, live) {
        var a = Math.max(0, Math.min(N - 2, Math.floor(p))), f = p - a, e = ss(.12, .88, f), sw = reduce ? 0 : 1; place(a, ea, la); place(a + 1, eb, lb); if (live) live(a, ea, la, eb, lb); C.position.lerpVectors(ea, eb, e); C.position.y += Math.sin(e * PI) * (o.lift == null ? .5 : o.lift); la.lerp(lb, e); var d = C.position.distanceTo(la); C.position.x += Math.sin(t * .17) * d * .022 * sw; C.position.y += Math.sin(t * .23 + 1) * d * .010 * sw; C.lookAt(la); C.updateMatrixWorld();
        var w = A.w, h = A.h; if (asp > 1.15) { var s = function (n) { return n === 0 ? .55 : n % 2 ? -1 : 1; }; C.setViewOffset(w, h, -mix(s(a), s(a + 1), e) * .165 * w, 0, w, h); } else C.setViewOffset(w, h, 0, h * (p < .5 ? -.06 : .17), w, h);
      };
      A.size = function () { var w = innerWidth, h = host.clientHeight || innerHeight; A.w = w; A.h = h; asp = w / h; R.setPixelRatio(Math.min(w < 760 ? 1.7 : 1.5, devicePixelRatio || 1) * (A.q || 1)); R.setSize(w, h, false); C.aspect = asp; C.fov = (o.fov || 34) * (asp < 1 ? 1.12 : 1); C.updateProjectionMatrix(); };
      /* small labels that stay on their object */
      var tg = doc.getElementById('tags'), pool = [], V = new T.Vector3(); A.tag = function (n, x, y, z, txt, bg, op, dark) { var q = pool[n]; if (!q) { q = pool[n] = doc.createElement('span'); tg.appendChild(q); } if (!(op > .01)) { if (q._o) { q.style.opacity = 0; q._o = 0; } return; } V.set(x, y, z).project(C); if (V.z > 1) op = 0; if (q._t !== txt) { q.textContent = txt; q._t = txt; } q.style.background = bg || '#fff'; q.style.color = dark ? '#fff' : '#06121f'; q.style.opacity = op; q._o = op; var hw = (q._w && q._wt === txt ? q._w : (q._wt = txt, q._w = q.offsetWidth)) / 2 + 8, tx = (V.x + 1) / 2 * A.w; if (tx > -20 && tx < A.w + 20) tx = Math.max(hw, Math.min(A.w - hw, tx)); q.style.transform = 'translate(-50%,-100%) translate(' + tx.toFixed(1) + 'px,' + ((1 - V.y) / 2 * A.h > 0 ? Math.max(104, (1 - V.y) / 2 * A.h) : -40).toFixed(1) + 'px)'; }; A.untag = function (from) { for (var i = from || 0; i < pool.length; i++) if (pool[i] && pool[i]._o) { pool[i].style.opacity = 0; pool[i]._o = 0; } };
      A.size(); addEventListener('resize', A.size); A.info = function () { return { tris: R.info.render.triangles, calls: R.info.render.calls, big: A.big, pr: R.getPixelRatio() }; };
      A.run = function (draw) { DRStory.scene({ warm: [R, S, C], draw: function (p, t, dt) { draw(p, t, dt); R.render(S, C); }, quality: function (q) { A.q = q; A.size(); } }); DRStory.stats = A.info; }; return A;
    }).catch(function (e) { DRStory.fail(e); throw e; });
  }
  function ss(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); } function mix(a, b, t) { return a + (b - a) * t; }

  window.DRStage = { stage: stage, ss: ss, mix: mix, T: T };
})();
