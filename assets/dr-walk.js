/* Street view of the campuses on the journey: whole campuses at real size, walked round in 3D.
   The light in them was calculated once by a film renderer (Blender Cycles) and is stored in the surfaces; reflections, moving parts and the view are drawn live. Needs three.js (MIT licence, assets/lib). */
(function () {
  'use strict';
  var T = window.THREE, doc = document, html = doc.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches, PI = Math.PI;
  T.ColorManagement.legacyMode = false; T.ColorManagement.enabled = true;
  var DIR = doc.currentScript.src.replace(/dr-walk\.js.*$/, '');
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
  var VQ = '?v=11'; /* changes when a scene is made again, so that its files always fit together */
  function image(u) { return new Promise(function (ok, no) { var i = new Image(); i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = no; i.src = DIR + u + VQ; }); }
  function bytes(u) { return fetch(DIR + u + VQ).then(function (r) { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }); }
  function shapes(d) { if (window.DecompressionStream) return fetch(DIR + d + 'shape.gz.bin' + VQ).then(function (r) { if (!r.ok) throw new Error('shapes'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).catch(function () { return bytes(d + 'shape.bin'); }); return bytes(d + 'shape.bin'); }

  function room(R, im) { /* a picture of a room, turned into light */
    var c = doc.createElement('canvas'), w = im.naturalWidth, h = im.naturalHeight, x, y, i; c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); var d = g.getImageData(0, 0, w, h).data, f = new Float32Array(w * h * 4); for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var s = (y * w + x) * 4, t = ((h - 1 - y) * w + x) * 4; for (i = 0; i < 3; i++) { var v = Math.min(d[s + i] / 255, .985); v = v * v; f[t + i] = v / (1 - v); } f[t + 3] = 1; }
    var m = new T.DataTexture(f, w, h, T.RGBAFormat, T.FloatType); m.mapping = T.EquirectangularReflectionMapping; m.magFilter = m.minFilter = T.LinearFilter; m.needsUpdate = true; return new T.PMREMGenerator(R).fromEquirectangular(m).texture;
  }

  /* opens one stored scene on one canvas; it draws only while it is on the screen */
  function real(el, d, o) {
    var cv = doc.createElement('canvas'), R; cv.setAttribute('aria-hidden', 'true'); try { R = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false }); } catch (e) { return Promise.reject(e); }
    var big = Math.min(R.capabilities.maxTextureSize, 4096) >= 4096 && el.clientWidth * (devicePixelRatio || 1) > (o.big || 1000) ? 4096 : 2048;
    return Promise.all([bytes(d + 'shape.json').then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }), shapes(d), image(d + 'things-' + big + '.webp'), image(d + 'room-' + big + '.webp'), image(d + 'mirror.webp')]).then(function (a) {
      var G = a[0], buf = a[1], S = new T.Scene(), C = new T.PerspectiveCamera(30, 1, .5, 90), I = {}, M = [], A = { el: el, cv: cv, R: R, S: S, C: C, I: I, G: G, big: big, w: 0, h: 0, vis: false, loop: true, lens: window.DRLens(R, { glow: o.glow, edge: o.edge, ss: 1.5 }) }; R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping; R.setClearColor(o.bg || 0x1c1a19, 1);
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
      Object.keys(G.spots || {}).forEach(function (k) { var b = G.spots[k], H = new T.Group(); new T.Matrix4().set(b[0][0], b[0][2], -b[0][1], b[0][3], b[2][0], b[2][2], -b[2][1], b[2][3], -b[1][0], -b[1][2], b[1][1], -b[1][3], 0, 0, 0, 1).decompose(H.position, H.quaternion, H.scale); S.add(H); I[k] = { g: H, y: H.position.y, up: 0 }; });
      /* the room: flat pieces that carry the rest of the picture, continued to both sides */
      var ap = [], an = [], au = [], af = [], ai = []; G.room.forEach(function (q, n) { var u = q.uv, uv = [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]; for (var k = 0; k < 4; k++) { ap.push(q.p[k][0], q.p[k][1], q.p[k][2], q.r); an.push(q.n[0], q.n[1], q.n[2], .4); au.push(uv[k][0], uv[k][1]); af.push(q.f, q.f, q.f, 1); } ai.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 2, n * 4 + 3, n * 4); });
      var rm = new T.Mesh(geo(fa(ap, 4), fa(an, 4), fa(au, 2), fa(af, 4), ai), mat(rest, [0, 0, 0], [1, 1, 1], false, o.floor || .5)); rm.frustumCulled = false; S.add(rm);

      var raf = 0, last = 0, t0 = performance.now(); A.t0 = t0; A.draw = function () {}; A.resize = function () {};
      var fq = [], qq = 1; /* keeps the frame rate of the screen: draws finer than the screen where the graphics chip has room, and a little coarser where it has not */
      function frame(n) { raf = 0; if (!A.vis || !A.loop) return; var raw = n - last, dt = Math.min(.05, raw / 1000); last = n; if (raw > 3 && raw < 120) { fq.push(raw); if (fq.length > 30) { fq.sort(function (a, b) { return a - b; }); var md = fq[15]; fq = []; var nq = md > 15.5 ? Math.max(.45, qq * (md > 24 ? .72 : .86)) : md < 12 ? Math.min(1, qq * 1.05) : qq; if (Math.abs(nq - qq) > .01 && A.w) { qq = nq; A.lens.size(A.w, A.h, qq); } } } A.draw((n - t0) / 1000, dt); if (!reduce) raf = requestAnimationFrame(frame); }
      A.kick = function () { if (reduce) { if (A.vis) A.draw(1, 0); return; } if (!raf && A.vis && A.loop) { last = performance.now(); raf = requestAnimationFrame(frame); } };
      A.size = function () { var w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; A.w = w; A.h = h; A.lens.size(w, h); C.aspect = w / h; A.resize(w, h); C.updateProjectionMatrix(); A.draw(reduce ? 1 : (performance.now() - t0) / 1000, 0); };
      A.start = function () { el.insertBefore(cv, el.firstChild); A.size(); if (window.ResizeObserver) new ResizeObserver(A.size).observe(el); else addEventListener('resize', A.size); new IntersectionObserver(function (es) { A.vis = es[0].isIntersecting && !doc.hidden; A.kick(); }, { rootMargin: '80px' }).observe(el); doc.addEventListener('visibilitychange', function () { var r = el.getBoundingClientRect(); A.vis = !doc.hidden && r.bottom > 0 && r.top < innerHeight; A.kick(); }); el.classList.add('ready'); };
      A.hook = function (x) { el.dr3 = Object.assign({ draw: function (t) { A.draw(t, 0); }, hold: function () { A.loop = false; }, info: function () { return { tris: A.lens.tris, calls: A.lens.calls, big: big, scale: A.lens.scale, px: R.domElement.width }; } }, x); };
      return A;
    });
  }

  /* ---------- a whole room: soft stored light, sharp repeating surfaces ---------- */
  var HVS = 'attribute vec4 aP,aN,aF,aC;attribute vec2 aU,aT;uniform vec3 uLo,uSz;varying vec3 vP,vN,vF,vC;varying vec2 vU,vR,vT;varying float vY,vE;void main(){vec4 w=modelMatrix*vec4(uLo+aP.xyz*uSz,1.);vP=w.xyz;vN=aN.xyz;vF=aF.rgb;vC=pow(aC.rgb,vec3(2.2));vE=aC.a*31.875;vY=aF.a*255.;vT=aT;vU=aU;vR=vec2(aP.w,max(aN.w,0.));gl_Position=projectionMatrix*viewMatrix*w;}';
  var HFS = 'uniform sampler2D map,envMap,own;uniform highp sampler2DArray tl;uniform float uS,uEx,uDim,uMs;uniform vec3 uSun,uSunC,uEm;uniform vec4 uFog;varying vec3 vP,vN,vF,vC;varying vec2 vU,vR,vT;varying float vY,vE;\n#define ENVMAP_TYPE_CUBE_UV\n#include <common>\n#include <cube_uv_reflection_fragment>\n' + AGX +
    'vec3 soft(vec2 x){vec2 P=x*uMs,c=floor(P-.5)+.5,f=P-c,f2=f*f,f3=f2*f,w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3,l=(c-1.+w1/a)/uMs,h=(c+1.+w3/b)/uMs;return (texture2D(map,l).rgb*a.x+texture2D(map,vec2(h.x,l.y)).rgb*b.x)*a.y+(texture2D(map,vec2(l.x,h.y)).rgb*a.x+texture2D(map,h).rgb*b.x)*b.y;}void main(){vec3 l=mix(texture2D(map,vU).rgb,soft(vU),.7);l=l*l*uS*uDim;vec3 a=texture(tl,vec3(vT,floor(vY+.5))).rgb;a=min(a*a*(a*.305+.695)*2.*vC,vec3(1.));\n#ifdef OWN\na=dec(texture2D(own,vT).rgb);\n#endif\n\n#ifdef LEAF\nfloat la=1.;vec3 lc=vec3(.115,.245,.034);if(LEAF==1){float v=abs(vT.y-.5)*2.,s=vT.x*24.-v*2.4,f=abs(fract(s)-.5)*2.,w=fwidth(s)*2.;la=mix((mix(.98,.22,v*v)-f)/max(w,.001)+.5,.97,smoothstep(.5,1.6,w));if(v<.07)la=1.;lc*=mix(1.12,.86,v)*(.9+.2*fract(sin(floor(s)*7.1)*91.));}else{vec2 g=vT*4.,o=floor(g),q=fract(g)-.5;float h=fract(sin(dot(o,vec2(12.9,78.2)))*437.5),an=h*6.28;q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;float e=length(q*vec2(1.15,2.5))-.5;la=.5-e/max(fwidth(e),.001);la=mix(la,.55,smoothstep(.35,1.1,fwidth(g.x)*2.));lc*=vec3(.72,.74,.8)*(.75+.5*h);}if(la<.12)discard;a=lc;l=l+vec3(.09,.10,.08)*uDim;\n#endif\nvec3 c=l*a+vC*vE*uEm;float r=vR.x;if(r<.72){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float nv=clamp(dot(N,V),.001,1.);vec3 e=textureCubeUV(envMap,reflect(-V,N),r).rgb;vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float k=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*k+q.zw;c+=e*(vF*ab.x+ab.y)*mix(.35,1.,smoothstep(.05,.4,vR.y))*uDim;' +
    'float s=uSunC.r;if(s>0.){vec3 H=normalize(V+uSun);float nh=max(dot(N,H),0.),al=max(r*r,.004),d=nh*nh*(al*al-1.)+1.;c+=uSunC*min(al*al/(PI*d*d)*.25,30.)*max(dot(N,uSun),0.)*.05*smoothstep(.55,.8,vR.y);}}vec3 o_=agx(c*uEx);if(uFog.w>0.){float fd=1.-exp(-length(vP-cameraPosition)*uFog.w);o_=mix(o_,uFog.rgb,fd);}\n#ifdef LEAF\ngl_FragColor=vec4(o_,clamp(la,0.,1.));\n#else\ngl_FragColor=vec4(o_+(rand(gl_FragCoord.xy)-.5)/255.,1.);\n#endif\n}';
  function hall(el, d, o) {
    var cv = doc.createElement('canvas'), R; cv.setAttribute('aria-hidden', 'true'); try { R = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!R.capabilities.isWebGL2) throw new Error('WebGL2'); } catch (e) { return Promise.reject(e); }
    var hi = el.clientWidth * (devicePixelRatio || 1) > 1400;
    return Promise.all([bytes(d + 'shape.json').then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }), shapes(d), image('stories/tiles.webp'), image(d + 'mirror.webp'), o.printed ? image(typeof o.printed === 'string' ? o.printed : d + 'printed.webp') : null, o.own ? image(o.own) : null]).then(function (a) { var big = hi && a[0].size > 2048; return image(d + 'light-' + (big ? 'hi' : 'lo') + '.webp').then(function (im) {
      var G = a[0], buf = a[1], S = new T.Scene(), C = new T.PerspectiveCamera(30, 1, .06, 60), I = {}, A = { el: el, cv: cv, R: R, S: S, C: C, I: I, G: G, big: im.naturalWidth, w: 0, h: 0, lens: window.DRLens(R, { glow: o.glow, edge: o.edge }) }; R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping; R.setClearColor(o.bg || 0x0b0d11, 1);
      var lt = new T.Texture(im); lt.encoding = T.LinearEncoding; lt.anisotropy = 4; lt.needsUpdate = true; var env = room(R, a[3]), eh = env.image.height, mm = Math.log2(eh) - 2;
      /* the repeating surfaces, one per layer */
      var P = [a[2]].concat(a[4] ? [a[4]] : []), n = 0, c = doc.createElement('canvas'); c.width = c.height = 1024; var g2 = c.getContext('2d', { willReadFrequently: true }), rows = []; P.forEach(function (p) { for (var y = 0; y < p.naturalHeight; y += 1024) rows.push([p, y]); }); var px = new Uint8Array(rows.length * 1024 * 1024 * 4); rows.forEach(function (r) { g2.drawImage(r[0], 0, -r[1]); px.set(g2.getImageData(0, 0, 1024, 1024).data, n++ * 4194304); });
      var ta = new T.DataArrayTexture(px, 1024, 1024, rows.length); ta.format = T.RGBAFormat; ta.type = T.UnsignedByteType; ta.wrapS = ta.wrapT = T.RepeatWrapping; ta.minFilter = T.LinearMipmapLinearFilter; ta.magFilter = T.LinearFilter; ta.generateMipmaps = true; ta.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); ta.needsUpdate = true; ta.onUpdate = function () { ta.image.data = null; ta.onUpdate = null; };
      var U = A.U = { map: { value: lt }, envMap: { value: env }, tl: { value: ta }, uS: { value: G.scale }, uEx: { value: o.ex || 1.12 }, uDim: { value: 1 }, uMs: { value: im.naturalWidth }, uEm: { value: new T.Vector3(1, 1, 1) }, uSun: { value: new T.Vector3().fromArray(G.sun).normalize() }, uSunC: { value: new T.Color().fromArray(G.sunc) }, uSp: { value: new T.Vector4(0, 0, 0, 1) }, uSpC: { value: new T.Vector3() }, uFog: { value: new T.Vector4(0, 0, 0, 0) } }, DEF = { CUBEUV_TEXEL_WIDTH: (1 / (3 * Math.max(Math.pow(2, mm), 112))).toFixed(10), CUBEUV_TEXEL_HEIGHT: (1 / eh).toFixed(10), CUBEUV_MAX_MIP: mm.toFixed(1) };
      var ow = null; if (a[5]) { ow = new T.Texture(a[5]); ow.flipY = false; ow.encoding = T.LinearEncoding; ow.anisotropy = 8; ow.needsUpdate = true; }
      Object.keys(G.groups).forEach(function (k) {
        var q = G.groups[k], f = q.off, n = q.n, g = new T.BufferGeometry(); function at(nm, K, s, nrm) { g.setAttribute(nm, new T.BufferAttribute(new K(buf, f, n * s), s, nrm)); f += n * s * K.BYTES_PER_ELEMENT; }
        at('aP', Uint16Array, 4, true); at('aN', Int8Array, 4, true); at('aU', Uint16Array, 2, true); at('aF', Uint8Array, 4, true); at('aC', Uint8Array, 4, true); at('aT', Float32Array, 2, false); g.setIndex(new T.BufferAttribute(q.big ? new Uint32Array(buf, f, q.i) : new Uint16Array(buf, f, q.i), 1));
        var m = new T.ShaderMaterial({ defines: Object.assign(k === 'figure' ? { OWN: 1 } : k === 'leaf' ? { LEAF: 1 } : k === 'leafc' ? { LEAF: 2 } : {}, DEF), uniforms: Object.assign({ own: { value: ow }, uLo: { value: new T.Vector3().fromArray(q.lo) }, uSz: { value: new T.Vector3().fromArray(q.sz) } }, U), vertexShader: HVS, fragmentShader: HFS, side: k.indexOf('leaf') === 0 ? T.DoubleSide : T.FrontSide, alphaToCoverage: k.indexOf('leaf') === 0 }), M = new T.Mesh(g, m); M.frustumCulled = false; M.renderOrder = k === 'floor' ? -20 : 0; S.add(M); I[k] = { g: M, m: m };
      }); return A;
    }); });
  }

  /* ---------- street view: walk round a campus at real size (models built from photos and the satellite view) ---------- */
  var EYE = 1.65, CAMPUS = {
    aiet: {
      dir: 'campus/aiet/', name: "Alva's Institute of Engineering & Technology", place: 'Shobhavana campus, Mijar, Moodbidri',
      /* places to stand: x east, y north, ground height; and the point to look at (metres) */
      stops: [
        { n: 'Courtyard', p: [-40, 0, 0], l: [20, 0, 11] },
        { n: 'Main entrance', p: [4, -3, 0], l: [20, 0, 9] },
        { n: 'Parking', p: [-83.3, 4, -1.5], l: [20, 0, 10] },
        { n: 'Gate on NH 169', p: [-103, -2, -2.0], l: [0, 0, 8] },
        { n: 'North lawn', p: [10, 54, 0], l: [-34, 34, 9] },
        { n: 'Drone view', fly: { c: [-25, 0, 4], r: 165, h: 74, a: -1.0 } }
      ],
      /* where you can walk: [x0, y0, x1, y1, height at x0, height at x1] */
      walk: [[-100, -44, -64, 36, -1.5, -1.5], [-64, -8, -58, 8, -1.5, 0], [-64, -44, -58, 36, -1.5, -1.5], [-58, -60, 80, 64, 0, 0], [-112, -12, -100, 12, -2.0, -1.5]],
      block: [[-58.3, -57.4, -44, -8], [-58.3, -57.4, 8, 36]]
    },
    gmu: {
      dir: 'campus/gmu/', name: 'GM University', place: 'Engineering Block, P.B. Road, Davanagere',
      stops: [
        { n: 'Fountain', p: [0, -42, 0], l: [0, 6, 15] },
        { n: 'Entrance', p: [0, -15, 0], l: [0, 6, 21] },
        { n: 'Main gate', p: [0, -76, 0], l: [0, 8, 13] },
        { n: 'Front lawn', p: [-40, -32, 0], l: [0, 8, 12] },
        { n: 'Courtyard', p: [-12, 66, 0], l: [0, 120, 20] },
        { n: 'Drone view', fly: { c: [0, 40, 6], r: 210, h: 95, a: -.6 } }
      ],
      walk: [[-70, -84, 70, 150, 0, 0]],
      block: []
    },
    mahesh: {
      dir: 'campus/mahesh/', name: 'Mahesh PU College', place: 'Basaveshwara Talkies Road, Vijayanagar, Chitradurga',
      stops: [
        { n: 'Front', p: [24, -15.8, .12], l: [10.5, 2, 6] },
        { n: 'Corner', p: [-11, -2.6, .12], l: [12, 7, 6] },
        { n: 'Gate', p: [36, -3, .12], l: [16, -1, 5.5] },
        { n: 'Courtyard', p: [40, 22, .05], l: [6, 30, 6] },
        { n: 'Drone view', fly: { c: [25, 15, 4], r: 115, h: 58, a: -.5 } }
      ],
      walk: [[-160, -16.8, 160, -1.3, .1, .1], [16, 14, 56, 32, .05, .05], [-2, -.8, 58, 0, .04, .04]],
      block: []
    }
  };
  var CSS = '.dw{position:fixed;inset:0;z-index:2147483000;background:#bcd3ea;color:#fff;font:500 14px/1.35 Inter,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:contain}' +
    '.dw-view{position:absolute;inset:0}.dw-view canvas{display:block;width:100%;height:100%}' +
    '.dw-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;gap:12px;padding:max(12px,env(safe-area-inset-top)) 14px 28px;background:linear-gradient(rgba(8,14,24,.62),rgba(8,14,24,0));pointer-events:none}' +
    '.dw-title{flex:1;min-width:0}.dw-title b{display:block;font:700 16px/1.25 Poppins,Inter,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.45)}.dw-title span{display:block;opacity:.9;font-size:12.5px;margin-top:2px;text-shadow:0 1px 3px rgba(0,0,0,.45)}' +
    '.dw button{font:inherit;color:inherit;cursor:pointer;pointer-events:auto}.dw-x{width:44px;height:44px;flex:none;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(10,16,28,.55);font-size:22px!important;line-height:1}' +
    '.dw-bar{position:absolute;left:0;right:0;bottom:0;padding:26px 10px max(10px,env(safe-area-inset-bottom));background:linear-gradient(rgba(8,14,24,0),rgba(8,14,24,.66));display:flex;flex-direction:column;gap:8px;pointer-events:none}' +
    '.dw-stops{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:2px 4px;pointer-events:auto;touch-action:pan-x}.dw-stops::-webkit-scrollbar{display:none}' +
    '.dw-stops button,.dw-tool{flex:none;min-height:40px;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.32);background:rgba(10,16,28,.58);white-space:nowrap}' +
    '.dw-stops button[aria-pressed=true]{background:#fff;color:#0d1b2e;border-color:#fff;font-weight:600}.dw-row{display:flex;gap:8px;align-items:center;padding:0 4px}.dw-note{flex:1;font-size:11.5px;opacity:.82;text-shadow:0 1px 2px rgba(0,0,0,.5)}' +
    '.dw-hint{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:10px 16px;border-radius:12px;background:rgba(10,16,28,.62);font-size:13.5px;text-align:center;pointer-events:none;transition:opacity .6s;max-width:80vw}' +
    '.dw-load{position:absolute;inset:0;display:grid;place-items:center;background:#bcd3ea;color:#0d1b2e;font-weight:600;transition:opacity .5s}.dw-load i{display:block;width:34px;height:34px;margin:0 auto 10px;border-radius:50%;border:3px solid rgba(13,27,46,.2);border-top-color:#0d1b2e;animation:dwspin 1s linear infinite}' +
    '@keyframes dwspin{to{transform:rotate(1turn)}}@media (prefers-reduced-motion:reduce){.dw-load i{animation:none}.dw-hint{transition:none}}.dw :focus-visible{outline:3px solid #ffd166;outline-offset:2px}';
  var open = null;
  function walk(key, from) {
    var K = CAMPUS[key]; if (!K || open) return Promise.resolve(); if (!doc.getElementById('dw-css')) { var st = doc.createElement('style'); st.id = 'dw-css'; st.textContent = CSS; doc.head.appendChild(st); }
    var el = doc.createElement('div'); el.className = 'dw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Street view of ' + K.name);
    el.innerHTML = '<div class="dw-view"></div><div class="dw-top"><div class="dw-title"><b></b><span></span></div><button class="dw-x" type="button" aria-label="Close street view">\u00d7</button></div>' +
      '<div class="dw-hint" aria-hidden="true">' + (fine ? 'Drag to look around \u00b7 Click the ground to walk \u00b7 Arrow keys move' : 'Drag to look around \u00b7 Tap the ground to walk') + '</div>' +
      '<div class="dw-bar"><div class="dw-stops" role="toolbar" aria-label="Places on the campus"></div><div class="dw-row"><div class="dw-note">3D model made from photos and the satellite view. Sizes are close, not exact.</div></div></div><div class="dw-load" role="status"><div><i></i>Loading the campus\u2026</div></div>';
    el.querySelector('.dw-title b').textContent = K.name; el.querySelector('.dw-title span').textContent = K.place + ' \u00b7 street view';
    doc.body.appendChild(el); var prevOverflow = doc.body.style.overflow; doc.body.style.overflow = 'hidden'; var view = el.querySelector('.dw-view'), xb = el.querySelector('.dw-x'), hint = el.querySelector('.dw-hint'), load = el.querySelector('.dw-load'), bar = el.querySelector('.dw-stops');
    var A = null, alive = true, raf = 0, last = 0, t0 = performance.now(), live = 0, q = innerWidth < 760 ? .8 : 1, ft = [], rest = 0, keys = {}, gy = null, size = function () { }, onR = function () { size(); };
    open = { close: close };
    function close() {
      if (!alive) return; alive = false; open = null; cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('resize', onR); if (gy) removeEventListener('deviceorientation', gy);
      if (A) { try { A.R.dispose(); A.R.forceContextLoss(); } catch (e) { } } el.remove(); doc.body.style.overflow = prevOverflow; if (from && from.focus) from.focus();
    }
    xb.addEventListener('click', close); xb.focus();
    function kd(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') { var f = [].slice.call(el.querySelectorAll('button')), i = f.indexOf(doc.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } return; }
      var k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].indexOf(k) >= 0 && !(doc.activeElement && doc.activeElement.closest && doc.activeElement.closest('.dw-stops'))) { keys[k] = 1; e.preventDefault(); kick(); }
    }
    function ku(e) { keys[e.key.toLowerCase()] = 0; }
    addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
    return hall(view, K.dir, { ex: 1.06, bg: 0xbcd3ea, printed: 'campus/tiles.webp', glow: .5 }).then(function (a) {
      if (!alive) { try { a.R.dispose(); } catch (e) { } return; } A = a; var R = A.R, S = A.S, C = A.C, G = A.G, U = A.U; view.appendChild(A.cv); C.fov = 64; C.near = .12; C.far = 2400; C.rotation.order = 'YXZ';
      U.uFog.value.set(.80, .87, .94, .0008);
      /* the sky: soft gradient, the sun and slow clouds */
      var sd = new T.Vector3().fromArray(G.sun).normalize(), skyU = { uSun: { value: sd }, uT: { value: 0 } };
      var sky = new T.Mesh(new T.SphereGeometry(1000, 40, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: skyU,
        vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=vec4(p.xy,p.w*.9999,p.w);}',
        fragmentShader: 'uniform vec3 uSun;uniform float uT;varying vec3 vD;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}' +
          'void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 hor=vec3(.80,.87,.94),zen=vec3(.27,.51,.86);vec3 c=mix(hor,zen,pow(y,.5));float s=max(dot(d,uSun),0.);c+=vec3(1.,.93,.80)*(pow(s,900.)*3.+pow(s,24.)*.16+pow(s,4.)*.05);' +
          'if(d.y>.005){vec2 uv=d.xz/(d.y+.10)*1.15+vec2(uT*.006,uT*.002);float f=fb(uv),cl=smoothstep(.50,.82,f)*smoothstep(.0,.22,d.y);vec3 cc=mix(vec3(.80,.83,.88),vec3(1.),smoothstep(.5,1.,fb(uv*1.7+1.3)));c=mix(c,cc,cl*.9);}' +
          'if(d.y<0.)c=mix(hor,vec3(.62,.68,.62),min(1.,-d.y*6.));gl_FragColor=vec4(c,1.);}' }));
      sky.renderOrder = -1000; sky.frustumCulled = false; S.add(sky);
      /* name boards drawn sharp, as they read on the buildings */
      function board(s) {
        var W = 1024, H2 = Math.max(64, Math.round(W * s.h / s.w)), c = doc.createElement('canvas'); c.width = W; c.height = H2; var g = c.getContext('2d');
        if (s.t === 'EMBLEM') { c.height = H2 = W; var r = W / 2; g.clearRect(0, 0, W, W); g.fillStyle = '#efd9b8'; g.beginPath(); g.arc(r, r, r * .98, 0, PI * 2); g.fill(); g.fillStyle = '#c98a2a'; for (var i = 0; i < 24; i++) { var a = i / 24 * PI * 2; g.beginPath(); g.moveTo(r + Math.cos(a - .07) * r * .55, r + Math.sin(a - .07) * r * .55); g.lineTo(r + Math.cos(a) * r * .92, r + Math.sin(a) * r * .92); g.lineTo(r + Math.cos(a + .07) * r * .55, r + Math.sin(a + .07) * r * .55); g.fill(); } g.fillStyle = '#a8322c'; g.beginPath(); g.arc(r, r, r * .5, 0, PI * 2); g.fill(); g.fillStyle = '#f0c45a'; g.beginPath(); g.arc(r, r, r * .3, 0, PI * 2); g.fill(); }
        else { g.fillStyle = s.bg; g.fillRect(0, 0, W, H2); var L = s.t.split('|'); g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
          L.forEach(function (x, k) { var big = L.length > 1 && k === 0, px = Math.round(H2 * (L.length > 1 ? (big ? .5 : .2) : .6)); g.font = (big ? '800 ' : '700 ') + px + 'px "Times New Roman",Georgia,serif'; while (g.measureText(x).width > W * .92 && px > 8) { px -= 2; g.font = (big ? '800 ' : '700 ') + px + 'px "Times New Roman",Georgia,serif'; } g.fillText(x, W / 2, L.length > 1 ? H2 * (big ? .38 : .8) : H2 * .54); }); }
        var t = new T.CanvasTexture(c); t.encoding = T.LinearEncoding; t.anisotropy = 8; var m = new T.Mesh(new T.PlaneGeometry(s.w, s.t === 'EMBLEM' ? s.w : s.h), new T.ShaderMaterial({ transparent: s.t === 'EMBLEM', uniforms: { m: { value: t } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D m;varying vec2 vU;void main(){vec4 t=texture2D(m,vU);gl_FragColor=vec4(t.rgb*.95,t.a);}' }));
        m.position.fromArray(s.p); m.lookAt(m.position.x + s.n[0], m.position.y + s.n[1], m.position.z + s.n[2]); m.position.x += s.n[0] * .03; m.position.z += s.n[2] * .03; S.add(m);
      }
      ((G.extra && G.extra.signs) || []).forEach(board);
      /* the ring that shows where a tap will take you */
      var ring = new T.Mesh(new T.RingGeometry(.42, .58, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -PI / 2; ring.renderOrder = 5; S.add(ring);
      /* where you are, which way you look */
      var P = new T.Vector3(), yaw = 0, pit = 0, fov = 64, mode = 'walk', orb = { c: new T.Vector3(), r: 170, h: 70, a: 0, e: .4 }, tw = null, bob = 0;
      function W3(v) { return new T.Vector3(v[0], v[2], -v[1]); }
      function ground(x, z) { var y = -z, best = null; K.walk.forEach(function (w) { if (x >= w[0] && x <= w[2] && y >= w[1] && y <= w[3]) { var h = w[4] + (w[5] - w[4]) * (x - w[0]) / (w[2] - w[0]); if (best === null || h > best) best = h; } }); return best; }
      function blocked(x, z) { var y = -z, m = .6; return (G.extra.coll || []).concat(K.block).some(function (b) { return x > b[0] - m && x < b[1] + m && y > b[2] - m && y < b[3] + m; }); }
      function aim(Lp) { var d = Lp.clone().sub(P); yaw = Math.atan2(-d.x, -d.z); pit = Math.atan2(d.y, Math.hypot(d.x, d.z)); }
      function stand(s, now) {
        bar.querySelectorAll('button').forEach(function (b, i) { b.setAttribute('aria-pressed', K.stops[i] === s ? 'true' : 'false'); });
        if (s.fly) { var f = s.fly, c = W3(f.c), from = { p: C.position.clone(), q: C.quaternion.clone() }; mode = 'fly'; orb.c.copy(c); orb.r = f.r; orb.h = f.h; orb.a = f.a; orb.e = Math.atan2(f.h, f.r); tw = now ? null : { t: performance.now(), d: 1800, from: from, fly: 1 }; kick(); return; }
        var to = W3([s.p[0], s.p[1], s.p[2] + EYE]), L = W3(s.l), Pn = to.clone(), yp = Math.atan2(-(L.x - Pn.x), -(L.z - Pn.z)), pp = Math.atan2(L.y - Pn.y, Math.hypot(L.x - Pn.x, L.z - Pn.z));
        if (now || reduce) { mode = 'walk'; P.copy(to); yaw = yp; pit = pp; tw = null; } else tw = { t: performance.now(), d: mode === 'fly' ? 1800 : 1100, from: { p: C.position.clone(), q: C.quaternion.clone() }, to: to, yaw: yp, pit: pp };
        mode = 'walk'; kick();
      }
      K.stops.forEach(function (s, i) { var b = doc.createElement('button'); b.type = 'button'; b.textContent = s.n; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', function () { stand(s); }); bar.appendChild(b); });
      /* walking to a tapped point: straight line, stops short of walls */
      function goTo(x, z) {
        var h0 = ground(P.x, P.z); if (h0 === null) return; var dx = x - P.x, dz = z - P.z, L = Math.hypot(dx, dz); if (L < .4) return; var n = Math.ceil(L / .5), ok = 0;
        for (var i = 1; i <= n; i++) { var u = i / n, px = P.x + dx * u, pz = P.z + dz * u; if (blocked(px, pz) || ground(px, pz) === null) break; ok = u; }
        if (ok * L < .6) return; var tx = P.x + dx * ok, tz = P.z + dz * ok; tw = { t: performance.now(), d: Math.max(700, ok * L / 5.5 * 1000), from: { p: P.clone() }, to: new T.Vector3(tx, ground(tx, tz) + EYE, tz), yaw: yaw, pit: pit, walk: 1 }; ring.position.set(tx, ground(tx, tz) + .03, tz); ring.material.opacity = .9; kick();
      }
      var ray = new T.Raycaster(), nd = new T.Vector2();
      function pick(cx, cy) {
        var r = view.getBoundingClientRect(); nd.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(nd, C); var o = ray.ray.origin, d = ray.ray.direction, best = null;
        K.walk.forEach(function (w) {
          if (d.y > -1e-4) return; var h = w[4];
          for (var it = 0; it < 5; it++) { var t = (h - o.y) / d.y; if (t <= 0 || t > 160) return; var x = o.x + d.x * t, y = -(o.z + d.z * t), hn = w[4] + (w[5] - w[4]) * Math.min(1, Math.max(0, (x - w[0]) / (w[2] - w[0])));
            if (Math.abs(hn - h) < .01) { if (x >= w[0] && x <= w[2] && y >= w[1] && y <= w[3] && (best === null || t < best.t)) best = { t: t, x: x, z: -y, h: hn }; return; } h = hn; }
        });
        return best;
      }
      /* pointer: drag to look (or to fly round in the drone view), tap to walk, pinch to zoom */
      var pts = {}, drag = null, pinch = 0;
      view.addEventListener('pointerdown', function (e) { view.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var ks = Object.keys(pts); if (ks.length === 2) { var a1 = pts[ks[0]], b1 = pts[ks[1]]; pinch = Math.hypot(a1.x - b1.x, a1.y - b1.y); drag = null; } else drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), m: 0 }; hint.style.opacity = 0; kick(); });
      view.addEventListener('pointermove', function (e) {
        if (!pts[e.pointerId]) { if (fine && mode === 'walk' && !tw) { var b = pick(e.clientX, e.clientY); if (b) { ring.position.set(b.x, b.h + .03, b.z); ring.material.opacity = .55; } else ring.material.opacity = 0; kick(); } return; }
        pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var ks = Object.keys(pts);
        if (ks.length === 2 && pinch) { var a1 = pts[ks[0]], b1 = pts[ks[1]], d = Math.hypot(a1.x - b1.x, a1.y - b1.y); if (mode === 'fly') orb.r = Math.max(50, Math.min(320, orb.r * pinch / d)); else fov = Math.max(36, Math.min(76, fov * pinch / d)); pinch = d; kick(); return; }
        if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m = Math.max(drag.m, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy)); var k = fov * PI / 180 / Math.max(300, view.clientHeight);
        if (mode === 'fly') { orb.a -= dx * .006; orb.e = Math.max(.12, Math.min(1.3, orb.e + dy * .004)); } else { yaw += dx * k; pit = Math.max(-1.2, Math.min(1.2, pit + dy * k)); }
        if (tw && !tw.walk) { if (mode === 'walk') { e3.setFromQuaternion(C.quaternion, 'YXZ'); P.copy(C.position); yaw = e3.y; pit = e3.x; } tw = null; } kick();
      });
      function up(e) { var was = drag; delete pts[e.pointerId]; if (Object.keys(pts).length < 2) pinch = 0; if (was && was.m < 7 && performance.now() - was.t < 450 && mode === 'walk') { var b = pick(e.clientX, e.clientY); if (b) goTo(b.x, b.z); } drag = null; }
      view.addEventListener('pointerup', up); view.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; drag = null; pinch = 0; });
      view.addEventListener('wheel', function (e) { e.preventDefault(); if (mode === 'fly') orb.r = Math.max(50, Math.min(320, orb.r * (1 + e.deltaY * .001))); else fov = Math.max(36, Math.min(76, fov * (1 + e.deltaY * .0008))); kick(); }, { passive: false });
      /* moving the phone turns the view (where the phone allows it) */
      if (!fine && window.DeviceOrientationEvent) {
        var gb = doc.createElement('button'); gb.type = 'button'; gb.className = 'dw-tool'; gb.textContent = 'Move phone to look'; gb.setAttribute('aria-pressed', 'false'); el.querySelector('.dw-row').appendChild(gb); var base = null, y0 = 0, p0 = 0;
        gb.addEventListener('click', function () {
          if (gy) { removeEventListener('deviceorientation', gy); gy = null; gb.setAttribute('aria-pressed', 'false'); return; }
          function on() { base = null; gy = function (e) { if (e.alpha == null) return; if (!base) { base = { a: e.alpha, b: e.beta }; y0 = yaw; p0 = pit; } var da = e.alpha - base.a; if (da > 180) da -= 360; if (da < -180) da += 360; yaw = y0 + da * PI / 180; pit = Math.max(-1.2, Math.min(1.2, p0 + (e.beta - base.b) * PI / 180)); kick(); }; addEventListener('deviceorientation', gy); gb.setAttribute('aria-pressed', 'true'); }
          if (DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') on(); }).catch(function () { }); else on();
        });
      }
      /* drawing */
      var fq = new T.Quaternion(), e3 = new T.Euler(0, 0, 0, 'YXZ');
      function draw(n) {
        raf = 0; if (!alive) return; var raw = n - last, dt = Math.min(.05, raw / 1000 || .016); last = n; var tm = (n - t0) / 1000; skyU.uT.value = tm;
        if (mode === 'walk' && !tw) { var f = (keys.arrowup || keys.w ? 1 : 0) - (keys.arrowdown || keys.s ? 1 : 0), tr = (keys.arrowleft || keys.a ? 1 : 0) - (keys.arrowright || keys.d ? 1 : 0); if (tr) yaw += tr * dt * 1.4; if (f) { var nx = P.x - Math.sin(yaw) * f * dt * 4.2, nz = P.z - Math.cos(yaw) * f * dt * 4.2, h = ground(nx, nz); if (h !== null && !blocked(nx, nz)) { P.set(nx, h + EYE, nz); bob += dt * 9; } } if (f || tr) live = n; }
        if (tw) {
          var u = Math.min(1, (n - tw.t) / tw.d), s = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; live = n;
          if (tw.fly) { orbit(C); var qa = tw.from.q.clone(), pa = tw.from.p.clone(), pb = C.position.clone(), qb = C.quaternion.clone(); C.position.lerpVectors(pa, pb, s); C.position.y += Math.sin(s * PI) * 25; C.quaternion.copy(qa).slerp(qb, s); }
          else { if (tw.walk) { P.lerpVectors(tw.from.p, tw.to, s); P.y = (ground(P.x, P.z) || 0) + EYE; bob += dt * 9; ring.material.opacity = .9 * (1 - u); } else { P.lerpVectors(tw.from.p, tw.to, s); if (tw.from.q) { e3.set(tw.pit, tw.yaw, 0); fq.setFromEuler(e3); } } }
          if (u >= 1) { if (!tw.fly && !tw.walk) { yaw = tw.yaw; pit = tw.pit; } tw = null; }
        }
        if (mode === 'fly' && !tw) orbit(C);
        else if (mode === 'walk') { if (tw && !tw.walk && tw.from.q) { var u2 = Math.min(1, (n - tw.t) / tw.d), s2 = u2 < .5 ? 2 * u2 * u2 : 1 - Math.pow(-2 * u2 + 2, 2) / 2; C.position.copy(P); C.position.y += Math.sin(s2 * PI) * (tw.d > 1500 ? 30 : 4); e3.set(tw.pit, tw.yaw, 0); C.quaternion.copy(tw.from.q).slerp(fq.setFromEuler(e3), s2); } else { C.position.copy(P); C.position.y += Math.sin(bob) * .025; C.rotation.set(pit, yaw, 0, 'YXZ'); } }
        if (Math.abs(C.fov - fov) > .01) { C.fov = fov; C.updateProjectionMatrix(); }
        sky.position.copy(C.position); C.updateMatrixWorld(); A.lens.render(S, C);
        /* while the view moves, the picture is as large as this device can keep smooth; as soon as it rests, one frame is drawn in full */
        if (raw > 4 && raw < 250 && !rest) { ft.push(raw); if (ft.length > 20) { ft.sort(function (a, b) { return a - b; }); var md = ft[10]; ft = []; var q2 = md > 19 ? Math.max(.5, q * (md > 34 ? .72 : .86)) : md < 14.5 ? Math.min(1, q * 1.06) : q; if (Math.abs(q2 - q) > .02) { q = q2; size(); } } }
        if (rest) return; if (gy || drag || tw || n - live < 450 || Object.keys(keys).some(function (k) { return keys[k]; })) raf = requestAnimationFrame(draw);
        else if (q < 1) { rest = 1; A.lens.size(view.clientWidth, view.clientHeight, 1); raf = requestAnimationFrame(draw); }
      }
      function orbit(cam) { var c = orb.c; cam.position.set(c.x + Math.sin(orb.a) * Math.cos(orb.e) * orb.r, c.y + Math.sin(orb.e) * orb.r, c.z + Math.cos(orb.a) * Math.cos(orb.e) * orb.r); cam.lookAt(c); }
      function kick() { if (rest) { rest = 0; A.lens.size(view.clientWidth, view.clientHeight, q); } live = performance.now(); if (!raf && alive) { last = performance.now(); raf = requestAnimationFrame(draw); } }
      size = function () { var w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; A.lens.size(w, h, q); C.aspect = w / h; C.updateProjectionMatrix(); kick(); };
      addEventListener('resize', onR); size(); stand(K.stops[0], true);
      /* show the picture once the first frame is ready */
      requestAnimationFrame(function () { draw(performance.now()); load.style.opacity = 0; setTimeout(function () { load.remove(); }, 520); setTimeout(function () { hint.style.opacity = 0; }, 4200); });
    }).catch(function (e) { load.innerHTML = '<div style="max-width:80vw;text-align:center">This phone or browser could not draw the 3D campus.<br><button type="button" class="dw-tool" style="margin-top:12px;color:#0d1b2e;border-color:#0d1b2e;background:#fff">Close</button></div>'; load.querySelector('button').addEventListener('click', close); if (window.console) console.warn('street view', e); });
  }

  window.DRWalk = { open: walk, has: function (k) { return !!CAMPUS[k]; } };
})();
