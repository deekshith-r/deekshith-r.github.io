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
  var HERE = doc.currentScript && /assets\/dr-ui\.js/.test(doc.currentScript.src) ? doc.currentScript.src.replace(/assets\/dr-ui\.js.*$/, '') : SITE + '/'; /* where the shared files are */
  var site = (doc.body && doc.body.getAttribute('data-dr-site')) || 'other';
  var AVATAR = SITE + '/images/avatar.png';

  /* ---------- shared bits ---------- */
  var DEFS = '<svg class="dr-svg-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><linearGradient id="drTopGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset=".55" stop-color="#818cf8"/><stop offset="1" stop-color="#c084fc"/></linearGradient></defs></svg>';
  function replay(el, cls) { if (!el) return; cls = cls || 'go'; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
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

  /* ---------- 1. 3D avatar: the whole avatar is a lit 3D relief that turns, floats and greets ---------- */
  var VS = 'attribute vec2 aUv;attribute float aZ;attribute vec3 aN;uniform mat3 uR;uniform vec3 uT;uniform vec2 uS;uniform float uAmp,uAsp,uD;uniform vec4 uP;varying vec2 vUv;varying vec3 vN;' +
    'void main(){vUv=aUv;vec3 p=vec3((aUv.x-.5)*2.*uAsp*uS.x,(.5-aUv.y)*2.*uS.y,(aZ-.45)*uAmp);p=uR*p+uT;vN=uR*aN;float w=uD-p.z;gl_Position=vec4(p.x*uP.x+uP.z*w,p.y*uP.y+uP.w*w,-p.z*.2*w,w);}';
  var FS = 'precision mediump float;uniform sampler2D uTex;uniform vec4 uM;uniform float uH;varying vec2 vUv;varying vec3 vN;' +
    'void main(){vec4 c=texture2D(uTex,vUv,-.7);if(c.a<.03)discard;' +
    'if(uM.w>.5){vec2 f=vec2(gl_FragCoord.x,uH-gl_FragCoord.y);float k=step(distance(f,uM.xy),uM.z);if(uM.w>1.5)k=max(k,step(f.y,uM.y));if(k<.5)discard;}' +
    'vec3 n=normalize(vN);float d=max(dot(n,normalize(vec3(-.35,.55,.75))),0.);float r=pow(1.-clamp(n.z,0.,1.),2.4);' +
    'gl_FragColor=vec4(c.rgb*(.82+.3*d)+vec3(.35,.62,1.)*r*.3*c.a,c.a);}';
  function loadImg(src) { return new Promise(function (ok, no) { var i = new Image(); i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  function avatar3d(box) {
    var mode = box.getAttribute('data-dr-3d'), fb = box.querySelector('img');
    var src = box.getAttribute('data-img') || (fb && fb.getAttribute('src')), dsrc = box.getAttribute('data-depth');
    if (!src || !dsrc || reduce) return;
    var cv = doc.createElement('canvas'); cv.className = 'dr-3d-cv'; cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return;
    /* canvas margins around the box, as fractions of the box (left, right, top, bottom) */
    var M = mode === 'full' ? [0.16, 0.16, 0.07, 0.07] : mode === 'pop' ? [0.12, 0.12, 0.55, 0] : [0, 0, 0, 0];
    cv.style.cssText = 'position:absolute;pointer-events:none;left:' + (-M[0] * 100) + '%;width:' + ((1 + M[0] + M[1]) * 100) + '%;top:' + (-M[2] * 100) + '%;height:' + ((1 + M[2] + M[3]) * 100) + '%';
    var amp = +(box.getAttribute('data-amp') || (mode === 'full' ? 0.3 : 0.46)), base = mode === 'circle' ? 0.93 : 1;
    var host = box.closest(box.getAttribute('data-host') || 'section') || box;
    Promise.all([loadImg(src), loadImg(dsrc)]).then(function (im) {
      var img = im[0], dep = im[1], asp = img.naturalWidth / img.naturalHeight;
      /* depth from the height map, sampled on the CPU (works on every GPU) */
      var dc = doc.createElement('canvas'); dc.width = dep.naturalWidth; dc.height = dep.naturalHeight;
      var dx = dc.getContext('2d'); dx.drawImage(dep, 0, 0); var dd = dx.getImageData(0, 0, dc.width, dc.height).data, DW = dc.width, DH = dc.height;
      function zAt(u, v) { var x = Math.min(DW - 1, Math.max(0, Math.round(u * (DW - 1)))), y = Math.min(DH - 1, Math.max(0, Math.round(v * (DH - 1)))); return dd[(y * DW + x) * 4] / 255; }
      var NX = Math.round(Math.min(140, Math.max(48, 120 * Math.sqrt(asp)))), NY = Math.min(Math.floor(60000 / NX), Math.round(NX / asp));
      var n = NX * NY, uv = new Float32Array(n * 2), zz = new Float32Array(n), nn = new Float32Array(n * 3), i, j, k = 0;
      for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) { var u = i / (NX - 1), v = j / (NY - 1); uv[k * 2] = u; uv[k * 2 + 1] = v; zz[k] = zAt(u, v); k++; }
      var du = 1 / (NX - 1), dv = 1 / (NY - 1);
      for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) {
        k = j * NX + i;
        var zl = zz[j * NX + Math.max(0, i - 1)], zr = zz[j * NX + Math.min(NX - 1, i + 1)], zu = zz[Math.max(0, j - 1) * NX + i], zd = zz[Math.min(NY - 1, j + 1) * NX + i];
        var gx = (zr - zl) * amp / (2 * du * 2 * asp), gy = (zu - zd) * amp / (2 * dv * 2), L = Math.sqrt(gx * gx + gy * gy + 1);
        nn[k * 3] = -gx / L; nn[k * 3 + 1] = -gy / L; nn[k * 3 + 2] = 1 / L;
      }
      var idx = new Uint16Array((NX - 1) * (NY - 1) * 6), q = 0;
      for (j = 0; j < NY - 1; j++) for (i = 0; i < NX - 1; i++) { var a = j * NX + i; idx[q++] = a; idx[q++] = a + 1; idx[q++] = a + NX; idx[q++] = a + 1; idx[q++] = a + NX + 1; idx[q++] = a + NX; }
      function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
      var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(pr);
      function buf(data, name, size) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); var l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); }
      buf(uv, 'aUv', 2); buf(zz, 'aZ', 1); buf(nn, 'aN', 3);
      var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      /* power-of-two copy so the large picture can use mipmaps: sharp at every size, no shimmer */
      var pc = doc.createElement('canvas'), mx = gl.getParameter(gl.MAX_TEXTURE_SIZE); function pot(v) { return Math.min(mx, Math.pow(2, Math.ceil(Math.log(v) / Math.LN2 - .1))); }
      pc.width = pot(img.naturalWidth); pc.height = pot(img.naturalHeight); var pcx = pc.getContext('2d'); pcx.imageSmoothingQuality = 'high'; pcx.drawImage(img, 0, 0, pc.width, pc.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pc); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var U = {}; ['uR', 'uT', 'uS', 'uAmp', 'uAsp', 'uD', 'uP', 'uM', 'uH', 'uTex'].forEach(function (nm) { U[nm] = gl.getUniformLocation(pr, nm); });
      gl.uniform1f(U.uAmp, amp); gl.uniform1f(U.uAsp, asp); gl.uniform1i(U.uTex, 0);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      var D = 6, W = 0, H = 0;
      function size() {
        var r = cv.getBoundingClientRect(), dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
        W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr)); cv.width = W; cv.height = H; gl.viewport(0, 0, W, H);
        var hw = 1 / (1 + M[0] + M[1]), hh = 1 / (1 + M[2] + M[3]), ox = (M[0] - M[1]) / (1 + M[0] + M[1]), oy = (M[3] - M[2]) / (1 + M[2] + M[3]);
        gl.uniform4f(U.uP, hw * D / asp, hh * D, ox, oy); gl.uniform1f(U.uD, D); gl.uniform1f(U.uH, H);
        var bw = W / (1 + M[0] + M[1]), bh = H / (1 + M[2] + M[3]), cx = W * M[0] / (1 + M[0] + M[1]) + bw / 2, cy = H - bh / 2;
        if (mode === 'circle') gl.uniform4f(U.uM, W / 2, H / 2, Math.min(W, H) / 2 - 1, 1);
        else if (mode === 'pop') gl.uniform4f(U.uM, cx, cy, bw / 2 - 1, 2);
        else gl.uniform4f(U.uM, 0, 0, 0, 0);
      }
      box.appendChild(cv); size(); box.classList.add('dr-3d-on');
      if (window.ResizeObserver) new ResizeObserver(size).observe(box); else addEventListener('resize', size);
      /* motion: springs toward a target pose; idle sway, look at the pointer, whole-body greeting */
      var st = { yaw: 0, pitch: 0, vy: 0, vp: 0 }, tgt = { yaw: 0, pitch: 0 }, lastPtr = -1e9, gStart = -1e9, t0 = performance.now(), last = t0, vis = true, raf = 0;
      var yawMax = mode === 'full' ? 0.55 : 0.5, pitchMax = 0.22;
      if (fine) host.addEventListener('pointermove', function (e) {
        var r = box.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / Math.max(320, innerWidth / 2), dy = (e.clientY - (r.top + r.height / 2)) / Math.max(320, innerHeight / 2);
        tgt.yaw = Math.max(-1, Math.min(1, dx)) * yawMax; tgt.pitch = Math.max(-1, Math.min(1, dy)) * pitchMax; lastPtr = performance.now();
      }, { passive: true });
      if (!fine && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
        var b0 = null; addEventListener('deviceorientation', function (e) { if (e.gamma == null) return; if (b0 === null) b0 = e.beta || 45; tgt.yaw = Math.max(-1, Math.min(1, e.gamma / 30)) * yawMax; tgt.pitch = Math.max(-1, Math.min(1, ((e.beta || 0) - b0) / 30)) * pitchMax; lastPtr = performance.now(); });
      }
      function greet() { var now = performance.now(); if (now - gStart > 1300) gStart = now; }
      box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') greet(); });
      box.addEventListener('click', function () { greet(); st.vy += 3; });
      box.style.pointerEvents = 'auto'; box.style.cursor = 'pointer';
      function bump(g, a, b) { var x = (g - a) / (b - a); return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI); }
      function frame(now) {
        raf = 0; if (!vis) return;
        var dt = Math.min(0.05, (now - last) / 1000), t = (now - t0) / 1000; last = now;
        var idle = now - lastPtr > 2500, ty = idle ? Math.sin(t * 0.42) * 0.2 : tgt.yaw, tp = idle ? Math.sin(t * 0.63 + 1) * 0.045 : tgt.pitch;
        var g = (now - gStart) / 1100, hop = 0, sq = 0, nod = 0, wig = 0;
        if (g >= 0 && g <= 1) { hop = g < 0.55 ? Math.sin(g / 0.55 * Math.PI) : 0; sq = 0.05 * bump(g, 0, 0.14) + 0.07 * bump(g, 0.52, 0.7); nod = 0.24 * bump(g, 0.58, 1); wig = 0.16 * Math.sin(g * Math.PI * 2) * (1 - g); }
        st.vy += ((ty + wig) - st.yaw) * 38 * dt; st.vy *= Math.pow(0.0018, dt); st.yaw += st.vy * dt;
        st.vp += ((tp + nod) - st.pitch) * 38 * dt; st.vp *= Math.pow(0.0018, dt); st.pitch += st.vp * dt;
        st.yaw = Math.max(-0.7, Math.min(0.7, st.yaw));
        var fl = (mode === 'full' ? 0.035 : 0.018) * Math.sin(t * 1.15), br = 0.007 * Math.sin(t * 1.8), up = hop * (mode === 'pop' ? 0.46 : mode === 'circle' ? 0.08 : 0.13);
        var cyw = Math.cos(st.yaw), syw = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch), rl = 0.025 * Math.sin(t * 0.5), cr = Math.cos(rl), sr = Math.sin(rl);
        /* R = Ry(yaw) * Rx(pitch) * Rz(roll), column-major */
        var a00 = cyw * cr + syw * sp * sr, a01 = -cyw * sr + syw * sp * cr, a02 = syw * cp;
        var a10 = cp * sr, a11 = cp * cr, a12 = -sp;
        var a20 = -syw * cr + cyw * sp * sr, a21 = syw * sr + cyw * sp * cr, a22 = cyw * cp;
        gl.uniformMatrix3fv(U.uR, false, [a00, a10, a20, a01, a11, a21, a02, a12, a22]);
        gl.uniform3f(U.uT, 0, fl + up - sq * 0.6, 0);
        gl.uniform2f(U.uS, base * (1 + sq * 0.6), base * (1 + br - sq));
        if (box.drShadow) { var s = 1 - (fl + up) * 1.6; box.drShadow.style.transform = 'translateX(-50%) scale(' + s.toFixed(3) + ')'; box.drShadow.style.opacity = (0.55 * s).toFixed(2); }
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
        raf = requestAnimationFrame(frame);
      }
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }).observe(box);
      doc.addEventListener('visibilitychange', function () { vis = !doc.hidden; if (vis && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } });
      raf = requestAnimationFrame(frame);
      if (mode !== 'circle') setTimeout(greet, 900);
    }).catch(function () { if (cv.parentNode) cv.remove(); box.classList.remove('dr-3d-on'); });
  }
  /* ---------- 1b. 360-degree avatar: a full 3D figure with sides and back that can turn, look, blink, speak and change outfit ---------- */
  var VS3 = 'attribute vec4 aP,aN;attribute vec2 aT;uniform vec3 uLo,uSz,uT;uniform vec2 uS;uniform mat3 uR,uH;uniform vec4 uP;uniform float uD,uJ;varying vec2 vT;varying vec3 vN,vQ;varying float vA;' +
    'void main(){vec3 p=uLo+aP.xyz*uSz;vQ=vec3(p.x*1078.+17.,1078.-p.y*1078.,p.z*1078.-20.);float u=vQ.x/82.,l=max(0.,1.-u*u),y=560.-16.*min(u*u,1.3);' + /* vQ: place on the face, measured from the mouth */
    'float j=max(sqrt(l)*clamp((vQ.y-y)/6.5,0.,1.),smoothstep(575.,625.,vQ.y)*(1.-smoothstep(95.,185.,abs(vQ.x))))*smoothstep(40.,95.,vQ.z)*aP.w;p.y-=uJ*j;p.z-=uJ*j*.3;' +
    'vec3 h=vec3(-.002,.36,-.02),n=mix(aN.xyz,uH*aN.xyz,aP.w);p=mix(p,uH*(p-h)+h,aP.w);p=uR*(p*vec3(uS.x,uS.y,uS.x))+uT;vT=aT;vN=uR*n;vA=aN.w;float w=uD-p.z;gl_Position=vec4(p.x*uP.x+uP.z*w,p.y*uP.y+uP.w*w,-p.z*.2*w,w);}';
  var FS3 = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform sampler2D uTex;uniform float uJ,uB;varying vec2 vT;varying vec3 vN,vQ;varying float vA;' +
    'vec3 lid(vec3 c,float x,float w,float b,float s){float u=(vQ.x-x)/w,a=1.-u*u;if(a<=0.)return c;float q=pow(a,.7),t=b-s*u-57.*q,e=b-s*u+13.*q,l=mix(t,e-2.,uB),h=4.+7.*a;' +
    'return mix(c,mix(vec3(.975,.705,.55)*(.94+.08*(vQ.y-t)/70.),vec3(.085,.09,.14),smoothstep(l-h-1.5,l-h+1.,vQ.y)),smoothstep(t-1.5,t+1.,vQ.y)*(1.-smoothstep(l-1.,l+1.,vQ.y)));}' +
    'void main(){vec3 c=texture2D(uTex,vT,-.6).rgb;if(vQ.z>40.){if(uB>.01&&vQ.y<400.){c=lid(c,-98.,66.,370.,0.);c=lid(c,105.,71.,363.5,3.5);}' +
    'float u=vQ.x/82.;if(uJ>.0004&&abs(u)<1.){float t=(vQ.y-560.+16.*u*u)/6.5;c=mix(c,mix(vec3(.15,.035,.045),vec3(.66,.27,.27),smoothstep(.5,.95,t)*.85),smoothstep(-.02,.09,t)*(1.-smoothstep(.93,1.02,t))*smoothstep(0.,.25,1.-abs(u))*smoothstep(.0004,.004,uJ));}}' +
    'vec3 n=normalize(vN);float d=max(dot(n,vec3(-.352,.553,.755)),0.);float r=pow(1.-clamp(n.z,0.,1.),2.4)*clamp(vA*1.7-.6,0.,1.);gl_FragColor=vec4(c*(.82+.3*d)+vec3(.35,.62,1.)*r*.26,1.);}';
  /* the same figure with real light: sky light stored in the surface, a key light with soft shadows, skin that lets light in, cloth with threads, shiny eyes, hair and leather (needs WebGL 2; older devices keep the simple version) */
  var BODY = '#version 300 es\nprecision highp float;in vec4 aP,aN;in vec2 aT;uniform vec3 uLo,uSz,uT,uL,uLx,uLy;uniform vec4 uC,uP;uniform vec2 uS;uniform mat3 uR,uH;uniform float uD,uJ;out vec2 vT;out vec3 vN,vQ,vW;' +
    'vec3 body(){vec3 p=uLo+aP.xyz*uSz;vQ=vec3(p.x*1078.+17.,1078.-p.y*1078.,p.z*1078.-20.);float u=vQ.x/82.,l=max(0.,1.-u*u),y=560.-16.*min(u*u,1.3);' +
    'float j=max(sqrt(l)*clamp((vQ.y-y)/6.5,0.,1.),smoothstep(575.,625.,vQ.y)*(1.-smoothstep(95.,185.,abs(vQ.x))))*smoothstep(40.,95.,vQ.z)*aP.w;p.y-=uJ*j;p.z-=uJ*j*.3;' +
    'vec3 h=vec3(-.002,.36,-.02),n=mix(aN.xyz,uH*aN.xyz,aP.w);p=mix(p,uH*(p-h)+h,aP.w);p=uR*(p*vec3(uS.x,uS.y,uS.x))+uT;vT=aT;vN=uR*n;vW=p;return p;}';
  var VS4 = BODY + 'void main(){vec3 p=body();float w=uD-p.z;gl_Position=vec4(p.x*uP.x+uP.z*w,p.y*uP.y+uP.w*w,-p.z*.2*w,w);}';
  var VSS = BODY + 'void main(){vec3 p=body()-uC.xyz;gl_Position=vec4(dot(p,uLx)/uC.w,dot(p,uLy)/uC.w,-dot(p,uL)/1.6,1.);}', FSS = '#version 300 es\nprecision mediump float;void main(){}';
  var FS4 = '#version 300 es\nprecision highp float;precision highp sampler2DShadow;uniform sampler2D uTex,uMat;uniform sampler2DShadow uSh;uniform vec3 uL,uLx,uLy;uniform vec4 uC;uniform mat3 uR;uniform float uD,uJ,uB;in vec2 vT;in vec3 vN,vQ,vW;out vec4 o;' +
    'vec3 li(vec3 c){return pow(c,vec3(2.2));}float ha(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}' +
    'float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ha(i),ha(i+vec3(1,0,0)),f.x),mix(ha(i+vec3(0,1,0)),ha(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha(i+vec3(0,0,1)),ha(i+vec3(1,0,1)),f.x),mix(ha(i+vec3(0,1,1)),ha(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
    'vec3 bump(vec3 n,float h){vec3 a=dFdx(vW),b=dFdy(vW),r=cross(b,n),s=cross(n,a);float d=dot(a,r);return normalize(abs(d)*n-sign(d)*(dFdx(h)*r+dFdy(h)*s));}' +
    'float weave(vec2 p){return sin((p.x+p.y)*3.14159)*.55+sin(p.x*6.28318)*sin(p.y*6.28318)*.45;}' +
    'float lt;vec3 lid(vec3 c,float x,float w,float b,float s){float u=(vQ.x-x)/w,a=1.-u*u;if(a<=0.)return c;float q=pow(a,.7),t=b-s*u-57.*q,e=b-s*u+13.*q,l=mix(t,e-2.,uB),h=4.+7.*a;' +
    'if(vQ.y>t&&vQ.y<e)c*=mix(.52,1.,smoothstep(l-2.,l+26.,vQ.y));return mix(c,mix(li(vec3(.975,.705,.55)*(.94+.08*(vQ.y-t)/70.)),vec3(.006,.007,.017),smoothstep(l-h-1.5,l-h+1.,vQ.y)),smoothstep(t-1.5,t+1.,vQ.y)*(1.-smoothstep(l-1.,l+1.,vQ.y))*step(.01,uB));}' +
    /* what shines back: a room with a tall window on the left, a soft lamp on the right and a warm floor */
    'vec3 room(vec3 r,float k){vec3 c=mix(vec3(.16,.12,.10),vec3(.30,.34,.40),smoothstep(-.35,.6,r.y));vec3 d=normalize(vec3(-.62,.42,.66)),x=normalize(cross(vec3(0,1,0),d)),y=cross(d,x);float f=max(.02,dot(r,d)),b=mix(.02,.9,k);vec2 q=vec2(dot(r,x),dot(r,y))/f;' +
    'float w=smoothstep(.46+b,.46-b,abs(q.x))*smoothstep(.62+b,.62-b,abs(q.y))*step(.02,dot(r,d));w*=1.-.85*(1.-k)*max(1.-smoothstep(.02,.03+b,abs(q.x)),1.-smoothstep(.02,.03+b,abs(q.y)));c+=vec3(4.6,5.1,5.8)*w/(1.+b*3.);' +
    'd=normalize(vec3(.86,.25,.30));x=normalize(cross(vec3(0,1,0),d));y=cross(d,x);f=max(.02,dot(r,d));q=vec2(dot(r,x),dot(r,y))/f;c+=vec3(2.6,2.1,1.7)*smoothstep(.2+b,.2-b,abs(q.x))*smoothstep(.8+b,.8-b,abs(q.y))*step(.02,dot(r,d))/(1.+b*3.);return c;}' +
    'float shade(vec3 n){vec3 p=vW+n*.006+uL*.004-uC.xyz;vec3 s=vec3(dot(p,uLx)/uC.w,dot(p,uLy)/uC.w,-dot(p,uL)/1.6)*.5+.5;float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28318,v=0.;for(int i=0;i<16;i++){float r=sqrt((float(i)+.5)/16.)*.0135/uC.w,t=a+float(i)*2.39996;v+=texture(uSh,vec3(s.xy+vec2(cos(t),sin(t))*r,s.z-.0016));}return v/16.;}' +
    'vec3 tone(vec3 c){float x=min(c.r,min(c.g,c.b)),f=x<.08?x-6.25*x*x:.04;c-=f;float p=max(c.r,max(c.g,c.b));if(p>.76){float n=1.-.0576/(p+.24-.76);c*=n/p;c=mix(c,vec3(n),1.-1./(.15*(p-n)+1.));}return c;}' +
    'void main(){vec3 c=texture(uTex,vT,-.7).rgb,m=texture(uMat,vT).rgb;float sk=clamp(m.b*2.-1.,0.,1.),cl=clamp(1.-m.b*2.,0.,1.),ro=m.g,lu=dot(c,vec3(.3,.59,.11));' +
    'if(vQ.z>40.){if(vQ.y<400.){c=lid(c,-98.,66.,370.,0.);c=lid(c,105.,71.,363.5,3.5);}float u=vQ.x/82.;if(uJ>.0004&&abs(u)<1.){float t=(vQ.y-560.+16.*u*u)/6.5;c=mix(c,li(mix(vec3(.15,.035,.045),vec3(.66,.27,.27),smoothstep(.5,.95,t)*.85)),smoothstep(-.02,.09,t)*(1.-smoothstep(.93,1.02,t))*smoothstep(0.,.25,1.-abs(u))*smoothstep(.0004,.004,uJ));}}' +
    'c=mix(c,mix(vec3(dot(c,vec3(.3,.59,.11))),c,.86)*vec3(.98,1.,1.03),sk);vec3 n0=normalize(vN),V=normalize(vec3(0.,0.,uD)-vW),q=vQ;float px=max(length(dFdx(vQ)),length(dFdy(vQ))),hd=step(q.y,700.)*step(.3,1.-cl);' +
    'vec3 ob=abs(transpose(uR)*n0);vec2 wv=ob.x>ob.z?q.zy:q.xy;if(ob.y>.8)wv=q.xz;float h=0.;h+=cl*weave(wv/9.)*.30*(1.-smoothstep(1.3,2.7,px));h+=cl*(vn(q*.055)-.5)*2.2;h+=sk*((vn(q*.42)-.5)*.5*(1.-smoothstep(.9,2.4,px))+(vn(q*.10)-.5)*.35);' +
    'float dk=(1.-smoothstep(.02,.10,lu))*(1.-cl)*step(.2,ro);h+=dk*(lu*26.+(vn(q*vec3(.5,.12,.12))-.5)*.9*(1.-smoothstep(1.,3.,px)));vec3 n=bump(n0,h/1078.);n=normalize(mix(n0,n,.9));if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.02);' +
    'float nv=clamp(dot(n,V),.02,1.),nl=dot(n,uL),sh=nl>-.35?shade(n0):0.,ao=m.r*1.05;vec3 wr=vec3(.24,.10,.06)*sk+vec3(.10)*cl,df=clamp((vec3(nl)+wr)/(1.+wr),0.,1.);vec3 sv=mix(vec3(sh),pow(vec3(sh),vec3(.62,.92,1.)),sk);' +
    'vec3 am=mix(vec3(1.10,.96,.86),vec3(.84,.95,1.12),clamp(.5-.5*n.x,0.,1.))*(.80+.26*n.z)*ao,key=vec3(1.,.925,.82)*1.92;c*=mix(1.,.965+.07*vn(q*.9),cl);vec3 L=c*(am*.60+key*df*sv);L+=c*sk*vec3(.055,.012,.005)*smoothstep(.45,.0,abs(nl+.02))*sh;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.);' +
    'vec3 R=reflect(-V,n),H=normalize(uL+V);float al=ro*ro,nh=max(dot(n,H),0.),d=nh*nh*(al*al-1.)+1.,D=al*al/(3.14159*d*d),fr=.04+.96*pow(1.-max(dot(V,H),0.),5.);float eye=1.-smoothstep(.06,.2,ro);vec3 so=vec3(min(D*.25,30.)*fr*max(nl,0.)*sh)*key*mix(1.,.55,cl);' +
    'vec4 z=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(z.x*z.x,exp2(-9.28*nv))*z.x+z.y;vec2 ab=vec2(-1.04,1.04)*a4+z.zw;so+=room(R,ro)*(.04*ab.x+ab.y)*smoothstep(.1,.6,ao)*mix(1.,.6,cl)*mix(1.,.14,eye);' +
    'so+=c*cl*pow(1.-nv,3.)*(am+key*sh*max(nl+.3,0.))*.55;' +
    'if(q.y<430.&&dk>.01){vec3 t=normalize(uR*vec3(q.x*.0012,.35,-1.));t=normalize(t-n*dot(t,n));float s1=dot(normalize(t+n*(.10+lu*2.2)),H),s2=dot(normalize(t-n*(.12-lu*2.)),H);so+=dk*sh*key*(vec3(.075)*pow(max(0.,1.-s1*s1),70.)+vec3(.10,.062,.042)*pow(max(0.,1.-s2*s2),16.))*smoothstep(-.2,.4,nl);}' +
    'L+=so;float ri=pow(1.-nv,3.)*smoothstep(-.1,.7,dot(n,normalize(vec3(.7,.3,-.65))))*smoothstep(.2,.7,ao);L+=(c+.05)*ri*vec3(.7,.95,1.3)*1.25;L=tone(L*1.04);o=vec4(pow(max(L,0.),vec3(1./2.2)),1.);}';
  var VIEWS = { full: null, bust: [-6, -34, 716, 1000], talk: [-56, -52, 766, 1120], stand: [-62, -44, 738, 2186] }; /* part of the figure that is shown, in the pixels of the original picture */
  function outfitName() { try { return localStorage.getItem('dr-outfit') === 'casual' ? 'casual' : 'formal'; } catch (e) { return 'formal'; } }
  function avatar360(box, opt) {
    opt = opt || {}; var cv = doc.createElement('canvas'), GO = { alpha: true, premultipliedAlpha: true, antialias: true }, gl = cv.getContext('webgl2', GO), real = !!gl, view = VIEWS[opt.view || box.getAttribute('data-view') || 'full'];
    if (!gl) gl = cv.getContext('webgl', GO); if (!gl || !window.fetch) { if (!opt.view) avatar3d(box); return; }
    cv.className = 'dr-3d-cv'; cv.setAttribute('aria-hidden', 'true');
    var M = view ? [0, 0, 0, 0] : [0.2, 0.2, 0.07, 0.07], D = 6, TAU = Math.PI * 2, host = box.closest('section') || box;
    cv.style.cssText = 'position:absolute;pointer-events:none;left:' + (-M[0] * 100) + '%;width:' + ((1 + M[0] + M[1]) * 100) + '%;top:' + (-M[2] * 100) + '%;height:' + ((1 + M[2] + M[3]) * 100) + '%';
    var calm = reduce, FILES = { formal: 'images/avatar-formal', casual: 'images/avatar-360' }, SETS = {}, cur = null, PR = [], fb = null, SN = 1024, now0 = outfitName();
    function files(k) { return Promise.all([fetch(HERE + FILES[k] + '.bin').then(function (q) { if (!q.ok) throw new Error(q.status); return q.arrayBuffer(); }), loadImg(HERE + FILES[k] + '.webp')].concat(real ? [loadImg(HERE + FILES[k] + '-m.webp')] : [])); }
    function pic(im, unit, srgb) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (real) { var an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); } return t; }
    function each(f) { PR.forEach(function (q) { gl.useProgram(q.p); f(q.u); }); }
    function outfit(k) {
      if (!SETS[k]) SETS[k] = files(k).then(function (a) {
        var buf = a[0], h = new DataView(buf), n = h.getUint32(4, true), ni = h.getUint32(8, true), f = [], i, o = 36, vb = [];
        if (h.getUint32(0) !== 0x44523344) throw new Error('model');
        for (i = 0; i < 6; i++) f.push(h.getFloat32(12 + i * 4, true));
        [8, 4, 4].forEach(function (b) { var B = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, B); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, o, n * b), gl.STATIC_DRAW); vb.push(B); o += n * b; });
        var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, o, ni * 2), gl.STATIC_DRAW); if (cur) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cur.ib);
        var tx = pic(a[1], 0, real), mx = real ? pic(a[2], 1) : null; if (cur) bindTex(cur);
        return { vb: vb, ib: ib, tx: tx, mx: mx, ni: ni, f: f, k: k };
      });
      return SETS[k];
    }
    function bindTex(s) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.tx); if (real) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.mx); } }
    function wear(s) {
      cur = s; [[4, gl.UNSIGNED_SHORT, 8], [4, gl.BYTE, 4], [2, gl.UNSIGNED_SHORT, 4]].forEach(function (a, i) { gl.bindBuffer(gl.ARRAY_BUFFER, s.vb[i]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[0], a[1], true, a[2], 0); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.ib); bindTex(s); each(function (u) { gl.uniform3f(u.uLo, s.f[0], s.f[1], s.f[2]); gl.uniform3f(u.uSz, s.f[3], s.f[4], s.f[5]); });
    }
    outfit(now0).then(function (first) {
      function sh(t, src) { var x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
      function prog(v, f) { var p = gl.createProgram(), u = {}; gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); ['aP', 'aN', 'aT'].forEach(function (n, i) { gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link ' + gl.getProgramInfoLog(p)); ['uLo', 'uSz', 'uT', 'uS', 'uR', 'uH', 'uP', 'uD', 'uJ', 'uB', 'uL', 'uLx', 'uLy', 'uC', 'uTex', 'uMat', 'uSh'].forEach(function (x) { u[x] = gl.getUniformLocation(p, x); }); PR.push({ p: p, u: u }); }
      if (real) { /* a picture of the figure as the lamp sees it tells which places are in shadow */
        prog(VS4, FS4); prog(VSS, FSS); fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SN, SN); [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.polygonOffset(1.6, 3);
        var nz = function (v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }, L = nz([-.62, .60, .50]), X = nz([L[2], 0, -L[0]]), Y = [L[1] * X[2] - L[2] * X[1], L[2] * X[0] - L[0] * X[2], L[0] * X[1] - L[1] * X[0]];
        each(function (u) { gl.uniform3fv(u.uL, L); gl.uniform3fv(u.uLx, X); gl.uniform3fv(u.uLy, Y); var bust = view && view[3] < 1500; gl.uniform4f(u.uC, 0, bust ? .52 : 0, 0, bust ? .8 : 1.14); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uMat, 1); gl.uniform1i(u.uSh, 2); });
      } else prog(VS3, FS3);
      each(function (u) { gl.uniform1f(u.uD, D); }); wear(first);
      function paint(Z) {
        each(function (u) { gl.uniformMatrix3fv(u.uR, false, Z.R); gl.uniformMatrix3fv(u.uH, false, Z.H); gl.uniform1f(u.uJ, Z.J); gl.uniform1f(u.uB, Z.B); gl.uniform3f(u.uT, Z.T[0], Z.T[1], 0); gl.uniform2f(u.uS, Z.S[0], Z.S[1]); });
        if (real) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SN, SN); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.drawElements(gl.TRIANGLES, cur.ni, gl.UNSIGNED_SHORT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(PR[0].p); }
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, cur.ni, gl.UNSIGNED_SHORT, 0);
      }
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
      /* the pose: home is the front; "free" means the visitor has turned it */
      var yaw = 0, pitch = 0, vy = 0, vp = 0, home = 0, free = false, drag = null, lastTouch = -1e9, lastPtr = -1e9, look = [0, 0], spin = null, hop = -1e9, t0 = performance.now(), last = t0, vis = true, raf = 0, hint = box.querySelector('.dr-turn');
      var hy = 0, hp = 0, jaw = 0, talking = false, lvl = null, blink = t0 + 2200, aim = null, dead = false, pose = null;
      function size() {
        var r = cv.getBoundingClientRect(), dpr = Math.min(real && !fine ? 2.4 : 3, Math.max(2, window.devicePixelRatio || 1)), asp = 704 / 2156, P4; if (!r.width) return;
        cv.width = Math.max(2, Math.round(cv.offsetWidth * dpr)); cv.height = Math.max(2, Math.round(cv.offsetHeight * dpr)); gl.viewport(0, 0, cv.width, cv.height);
        if (view) { var w = view[2] - view[0], q = view[3] - view[1], a = cv.width / cv.height, k; if (w / q < a) w = q * a; else q = w / a; k = (view[0] + view[2]) / 2; P4 = [D * 2156 / w, D * 2156 / q, (338 - k) * 2 / w, ((opt.top == null ? view[1] : opt.top) + q / 2 - 1078) * 2 / q]; }
        else P4 = [D / asp / (1 + M[0] + M[1]), D / (1 + M[2] + M[3]), (M[0] - M[1]) / (1 + M[0] + M[1]), (M[3] - M[2]) / (1 + M[2] + M[3])]; each(function (u) { gl.uniform4fv(u.uP, P4); }); kick();
      }
      function bump(g, x, y) { var q = (g - x) / (y - x); return q <= 0 || q >= 1 ? 0 : Math.sin(q * Math.PI); }
      function side() { if (view) return; var d = Math.round(((yaw % TAU) + TAU) % TAU * 180 / Math.PI) % 360; box.setAttribute('aria-valuenow', d); box.setAttribute('aria-valuetext', d < 45 || d > 315 ? 'Front' : d < 135 ? 'Right side' : d < 225 ? 'Back' : 'Left side'); }
      function turn(by, ms, half) { spin = { from: yaw, by: by, t: performance.now(), ms: ms, half: half }; free = false; vy = 0; home = yaw + by; kick(); }
      function whole(ms, half) { turn((Math.round(yaw / TAU) + 1) * TAU - yaw, ms, half); } /* one turn that always ends facing the front */
      function used() { lastTouch = performance.now(); if (hint) hint.classList.add('off'); }
      function draw(now) {
        raf = 0; if (!vis || dead) return; var dt = Math.min(0.05, (now - last) / 1000), t = (now - t0) / 1000, moving = !calm; last = now;
        if (spin) { var q = Math.min(1, (now - spin.t) / spin.ms), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; yaw = spin.from + spin.by * e; pitch *= .94; moving = true; if (spin.half && e >= .5) { spin.half(); spin.half = null; } if (q >= 1) { spin = null; vy = vp = 0; side(); } }
        else if (drag) moving = true;
        else if (free) {
          yaw += vy * dt; vy *= Math.pow(.06, dt); pitch += (0 - pitch) * Math.min(1, dt * 1.6); if (Math.abs(vy) > .02 || Math.abs(pitch) > .002) moving = true;
          if (!calm && now - lastTouch > 6000) { free = false; home = Math.round(yaw / TAU) * TAU; vy = vp = 0; }
        } else if (!calm) { /* near the front: small sway, or a glance toward the pointer */
          var idle = now - lastPtr > 2500, ty = home + (aim ? aim[0] : idle ? Math.sin(t * .42) * .2 : look[0] * .72), tp = aim ? aim[1] : idle ? Math.sin(t * .63 + 1) * .035 : look[1] * .6, far = Math.min(1, .6 / Math.max(.001, Math.abs(ty - yaw)));
          vy += (ty - yaw) * 34 * far * dt; vy *= Math.pow(.0018, dt); yaw += vy * dt; vp += (tp - pitch) * 38 * dt; vp *= Math.pow(.0018, dt); pitch += vp * dt;
        }
        /* head, jaw and eyelids */
        var ho = !calm && !free && !drag && !spin, hy1 = 0, hp1 = 0, j1 = 0, bl = 0;
        if (ho) { hy1 = aim ? aim[0] * .7 : now - lastPtr > 2500 ? Math.sin(t * .31 + 2) * .1 : look[0] * .55; hp1 = aim ? aim[1] : now - lastPtr > 2500 ? 0 : look[1]; }
        if (talking && !calm) { hp1 += .035 * Math.sin(t * 4.3) + .02 * Math.sin(t * 7.7); hy1 += .05 * Math.sin(t * 1.9); j1 = lvl == null ? Math.max(0, .5 * Math.sin(t * 17) + .34 * Math.sin(t * 26.3 + 1) + .3 * Math.sin(t * 5.1)) * .021 : lvl * .0195; }
        hy += (hy1 - hy) * Math.min(1, dt * 7); hp += (hp1 - hp) * Math.min(1, dt * 8); jaw += (Math.min(.018, j1) - jaw) * Math.min(1, dt * 26); if (jaw > .0002 || talking) moving = true;
        if (!calm) { if (now > blink + 190) blink = now + 1800 + Math.random() * 3600; bl = bump(now, blink, blink + 190); }
        var g = (now - hop) / 1100, up = 0, sq = 0; if (g >= 0 && g <= 1) { up = g < .55 ? Math.sin(g / .55 * Math.PI) * .1 : 0; sq = .035 * bump(g, 0, .14) + .05 * bump(g, .52, .7); moving = true; }
        var fl = calm || view ? 0 : .028 * Math.sin(t * 1.15), br = calm ? 0 : .005 * Math.sin(t * 1.8), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), a = Math.cos(hy), b = Math.sin(hy), c = Math.cos(hp), d = Math.sin(hp);
        var Z = { R: [cy, -sp * -sy, cp * -sy, 0, cp, sp, sy, -sp * cy, cp * cy], H: [a, d * b, -c * b, 0, c, d, b, -d * a, c * a], J: jaw, B: Math.pow(bl, .6), T: [-.013, fl + up - sq * .6], S: [1 + sq * .6, 1 + br - sq] }; pose = Z;
        if (box.drShadow) { var z = 1 - (fl + up) * 1.6; box.drShadow.style.transform = 'translateX(-50%) scale(' + z.toFixed(3) + ')'; box.drShadow.style.opacity = (.55 * z).toFixed(2); }
        paint(Z);
        if (moving) raf = requestAnimationFrame(draw);
      }
      function kick() { if (!raf && vis && !dead) { last = performance.now(); raf = requestAnimationFrame(draw); } }
      box.appendChild(cv); size(); box.classList.add('dr-3d-on', 'dr-360');
      if (window.ResizeObserver) new ResizeObserver(size).observe(box); else addEventListener('resize', size);
      if (!view) {
        box.addEventListener('pointerdown', function (e) { if (e.button || e.target.closest('button,a')) return; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), yaw: yaw, pitch: pitch, far: false }; spin = null; vy = vp = 0; try { box.setPointerCapture(e.pointerId); } catch (x) {} box.classList.add('grab'); kick(); });
        box.addEventListener('pointermove', function (e) {
          if (!drag) return; var now = performance.now(), w = Math.max(200, box.offsetWidth * 1.6), dx = e.clientX - drag.x, dt = Math.max(8, now - drag.t);
          if (!drag.far && Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 5) return; drag.far = true;
          yaw = drag.yaw + (e.clientX - drag.x0) / w * Math.PI; if (e.pointerType === 'mouse') pitch = Math.max(-.32, Math.min(.32, drag.pitch + (e.clientY - drag.y0) / w * 1.1));
          vy = vy * .6 + dx / w * Math.PI / dt * 1000 * .4; drag.x = e.clientX; drag.t = now; used();
        });
        var drop = function (e) {
          if (!drag) return; var d = drag; drag = null; box.classList.remove('grab');
          if (d.far) { if (performance.now() - d.t > 90) vy = 0; vy = Math.max(-9, Math.min(9, vy)); free = true; used(); side(); } else if (e.type === 'pointerup') { whole(1900); hop = performance.now(); used(); }
          kick();
        };
        ['pointerup', 'pointercancel'].forEach(function (x) { box.addEventListener(x, drop); }); box.addEventListener('dragstart', function (e) { e.preventDefault(); });
        box.addEventListener('keydown', function (e) {
          if (e.target !== box) return; var k = e.key; if (k === 'ArrowLeft' || k === 'ArrowRight') { var b = k === 'ArrowLeft' ? -1 : 1; spin = { from: yaw, by: b * Math.PI / 6, t: performance.now(), ms: 260 }; free = true; vy = 0; } else if (k === 'Home') turn(Math.round(yaw / TAU) * TAU - yaw, 500); else if (k === 'Enter' || k === ' ') { whole(1900); hop = performance.now(); } else return;
          e.preventDefault(); used(); kick();
        });
        box.setAttribute('tabindex', '0'); box.setAttribute('role', 'slider'); box.setAttribute('aria-label', '3D avatar of Deekshith R. Use the left and right arrow keys to turn it.'); box.setAttribute('aria-valuemin', '0'); box.setAttribute('aria-valuemax', '359'); side();
      }
      if (fine && !opt.still) host.addEventListener('pointermove', function (e) { var r = box.getBoundingClientRect(); look = [Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / Math.max(320, innerWidth / 2))) * .5, Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * (view ? .4 : .22)) / Math.max(320, innerHeight / 2))) * .2]; lastPtr = performance.now(); }, { passive: true });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting && !doc.hidden; kick(); }).observe(box);
      doc.addEventListener('visibilitychange', function () { vis = !doc.hidden; kick(); });
      box.dr360 = {
        turnTo: function (deg) { spin = null; free = true; vy = 0; pitch = 0; yaw = deg * Math.PI / 180; lastTouch = performance.now() + 1e9; kick(); },
        front: function () { free = false; home = Math.round(yaw / TAU) * TAU; kick(); }, face: function (a) { aim = a; kick(); }, talk: function (on) { talking = !!on; kick(); }, level: function (v) { lvl = v; }, hop: function () { hop = performance.now(); kick(); },
        still: function (o) { calm = true; vis = true; jaw = o.jaw || 0; hy = o.hy || 0; hp = o.hp || 0; yaw = o.yaw || 0; pitch = 0; draw(performance.now()); pose.B = o.blink || 0; pose.J = o.jaw || 0; paint(pose); return cv; },
        outfit: function (k) { return outfit(k).then(function (s) { if (s === cur) return; if (calm || view) { wear(s); kick(); } else whole(1500, function () { wear(s); }); }); },
        snap: function () { if (raf) cancelAnimationFrame(raf); var w = vis; vis = true; draw(performance.now()); vis = w; return cv; },
        end: function () { dead = true; var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); cv.remove(); }
      };
      doc.addEventListener('dr-outfit', function (e) { if (!dead) box.dr360.outfit(e.detail); });
      kick(); if (opt.ready) opt.ready(box.dr360); if (!calm && !view) setTimeout(function () { if (!drag && !free && !spin) whole(2600); }, 1100); /* one full turn on arrival shows that it is a real 3D figure */
    }).catch(function () { if (cv.parentNode) cv.remove(); box.classList.remove('dr-3d-on', 'dr-360'); if (!opt.view) avatar3d(box); });
  }
  function stage(box) {
    if (box.getAttribute('data-dr-3d') !== 'full') return;
    var pad = doc.createElement('div'); pad.className = 'dr-pad'; pad.setAttribute('aria-hidden', 'true'); pad.innerHTML = '<i></i>';
    var shd = doc.createElement('div'); shd.className = 'dr-shadow'; shd.setAttribute('aria-hidden', 'true');
    box.appendChild(pad); box.appendChild(shd); box.drShadow = shd;
    if (box.hasAttribute('data-model')) box.insertAdjacentHTML('beforeend', '<span class="dr-turn" aria-hidden="true"><i class="fa-solid fa-rotate"></i> Drag to turn 360&deg;</span>');
  }

  /* ---------- 3. About: skills orbit the avatar in 3D ---------- */
  function skillsOrbit(el) {
    var skills = [['fa-microchip', 'Edge AI'], ['fa-brain', 'Deep Learning'], ['fa-database', 'Data Engineering'], ['fa-network-wired', 'Computer Networks'], ['fa-eye', 'Computer Vision'], ['fa-satellite-dish', 'Sensor Fusion']];
    var chips = skills.map(function (s) { var c = doc.createElement('span'); c.className = 'dr-skill'; c.title = s[1]; c.innerHTML = '<i class="fa-solid ' + s[0] + '" aria-hidden="true"></i><span class="lb">' + s[1] + '</span>'; el.appendChild(c); return c; });
    var mono = el.querySelector('.mono'); if (mono) mono.style.zIndex = 2;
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
    card.addEventListener('pointerenter', function () { target = 3; });
    card.addEventListener('pointerleave', function () { target = 1; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); } }).observe(card);
    else raf = requestAnimationFrame(frame);
  }

  /* ---------- 4. Chat avatars: static picture with an online status dot ---------- */
  function chatAvatar(av) {
    if (!av || av.classList.contains('dr-chat-av')) return;
    av.classList.add('dr-chat-av');
    av.insertAdjacentHTML('beforeend', '<span class="dr-ping" aria-hidden="true"></span>');
  }
  function widgetChat() {
    var P = doc.getElementById('drc-panel'); if (!P) return;
    var img = P.querySelector('.hd img'); if (!img || img.parentElement.classList.contains('dr-chat-av')) return;
    var w = doc.createElement('span'); w.style.cssText = 'display:inline-block;width:42px;height:42px;flex:none;border-radius:50%';
    img.parentNode.insertBefore(w, img); w.appendChild(img);
    chatAvatar(w);
  }

  /* ---------- 5. Chat button: keep the back-to-top button clear of it ---------- */
  function launcherOffset() {
    if (doc.getElementById('drc-launch')) doc.body.classList.add('dr-has-launcher');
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
    },
    echo: { /* the co-authors are students, so they stay "et al." here */
      venue: 'IJRPR, Vol. 7, Issue 12, December 2026', page: SITE + '/publications/echo-2026/', key: 'deekshith2026echo',
      apa: 'Deekshith, R., et al. (2026). ECHO: A AI companion for text, voice, and video-based interaction. International Journal of Research Publication and Reviews, 7(12), 7004\u20137014.',
      bib: '@article{deekshith2026echo,\n  title   = {{ECHO}: A {AI} Companion for Text, Voice, and Video-Based Interaction},\n  author  = {{Deekshith R} and others},\n  journal = {International Journal of Research Publication and Reviews (IJRPR)},\n  volume  = {7},\n  number  = {12},\n  pages   = {7004--7014},\n  year    = {2026},\n  month   = dec,\n  issn    = {2582-7421}\n}',
      plain: 'Deekshith R et al., "ECHO: A AI Companion for Text, Voice, and Video-Based Interaction," International Journal of Research Publication and Reviews (IJRPR), vol. 7, no. 12, pp. 7004\u20137014, Dec. 2026.'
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
      '<div class="ac"><button type="button" class="dr-btn pri" data-a="copy"><i class="fa-regular fa-copy"></i> Copy</button><button type="button" class="dr-btn" data-a="bib"><i class="fa-solid fa-download"></i> Download .bib</button><a class="dr-btn" href="' + c.page + '"><i class="fa-solid fa-file-lines"></i> Paper page</a></div></div>', function (o) {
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
      var id = box.getAttribute('data-paper') || '';
      if (!CITE[id]) return;
      var a = doc.createElement('a'); a.href = '#cite'; a.setAttribute('role', 'button'); a.className = 'dr-cite-btn'; a.dataset.cite = id;
      a.innerHTML = '<i class="fa-solid fa-quote-left"></i> Cite';
      box.appendChild(a);
    });
    doc.addEventListener('click', function (e) { var b = e.target.closest('[data-cite]'); if (b) { e.preventDefault(); cite(b.dataset.cite); } });
  }

  /* ---------- 7. Command palette (Ctrl+K, / or the search button) ---------- */
  var PROJECTS = [{"t": "Edge AI Crop Health Drone", "d": "Research | M.Tech", "u": "https://deekshith-r.github.io/Projects/apps/drone-crop-health/", "i": "helicopter", "k": "Edge AI Sensor Fusion Canvas research"}, {"t": "VisionRouteX Smart Mobility", "d": "Research | Internship", "u": "https://deekshith-r.github.io/Projects/apps/visionroutex/", "i": "route", "k": "A* Search Forecasting Simulation research"}, {"t": "Stock Price Forecasting Lab", "d": "Research | IEEE ICHORA 2024", "u": "https://deekshith-r.github.io/Projects/apps/stock-forecast/", "i": "chart-line", "k": "LSTM TensorFlow.js NLP research"}, {"t": "Edge AI Image Classifier", "d": "AI | Edge inference", "u": "https://deekshith-r.github.io/Projects/apps/edge-ai-classifier/", "i": "microchip", "k": "MobileNet TensorFlow.js WebGL ai"}, {"t": "Face Recognition Attendance", "d": "AI | Computer vision", "u": "https://deekshith-r.github.io/Projects/apps/face-attendance/", "i": "user-check", "k": "Face Recognition Embeddings Webcam ai"}, {"t": "Computer Networks Lab Toolkit", "d": "Teaching tool | Computer Networks", "u": "https://deekshith-r.github.io/Projects/apps/cn-lab-toolkit/", "i": "network-wired", "k": "Subnetting CRC Routing teaching"}, {"t": "ADA Visualizer", "d": "Teaching tool | Algorithms", "u": "https://deekshith-r.github.io/Projects/apps/ada-visualizer/", "i": "diagram-project", "k": "Sorting Dijkstra Knapsack N-Queens Algorithms teaching"}, {"t": "File Structures Visualizer", "d": "Teaching tool | File Structures", "u": "https://deekshith-r.github.io/Projects/apps/file-structures-visualizer/", "i": "folder-tree", "k": "B-Tree Hashing Visualization teaching"}, {"t": "MapReduce Simulator", "d": "Teaching tool | Big Data Analytics", "u": "https://deekshith-r.github.io/Projects/apps/mapreduce-simulator/", "i": "database", "k": "MapReduce Hadoop Big Data teaching"}, {"t": "Stream Processing Dashboard", "d": "Teaching tool | Real-Time Data Processing", "u": "https://deekshith-r.github.io/Projects/apps/stream-processing-dashboard/", "i": "bolt", "k": "Streaming Windows Anomaly Detection teaching"}, {"t": "Library Management System", "d": "Application | Rebuilt from Python", "u": "https://deekshith-r.github.io/Projects/apps/library-management/", "i": "book", "k": "CRUD Analytics Local Storage apps"}, {"t": "Criminal Record Management System", "d": "Application | Rebuilt from PHP and MySQL", "u": "https://deekshith-r.github.io/Projects/apps/criminal-records/", "i": "scale-balanced", "k": "Role-Based Access Audit Log CSV apps"}, {"t": "Password Generator & Strength Lab", "d": "Application | Security", "u": "https://deekshith-r.github.io/Projects/apps/password-generator/", "i": "key", "k": "Web Crypto Entropy Security apps"}, {"t": "Secure Auth Portal", "d": "Application | Security", "u": "https://deekshith-r.github.io/Projects/apps/auth-portal/", "i": "lock", "k": "PBKDF2 Validation UX apps"}, {"t": "Scientific Calculator", "d": "Application", "u": "https://deekshith-r.github.io/Projects/apps/calculator/", "i": "calculator", "k": "Parsing Plotting Keyboard apps"}, {"t": "Focus Timer Suite", "d": "Application", "u": "https://deekshith-r.github.io/Projects/apps/timer/", "i": "stopwatch", "k": "Pomodoro Web Audio Notifications apps"}, {"t": "Academic Portfolio", "d": "Web", "u": "https://deekshith-r.github.io/", "i": "globe", "k": "Canvas 3D Animation Responsive web"}, {"t": "Digital Profile Card", "d": "Web", "u": "https://deekshith-r.github.io/profilecard.github.io/", "i": "id-card", "k": "3D CSS vCard Web Share web"}];
  function items() {
    var P = SITE, L = [];
    function add(g, t, d, u, i, k, a) { L.push({ g: g, t: t, d: d, u: u, i: i, k: k || '', a: a }); }
    add('Pages', 'Portfolio home', 'Teaching, research and leadership', P + '/', 'fa-house', 'home main portfolio');
    add('Pages', 'About me', 'Background and education', P + '/#about', 'fa-user', 'about bio education degree');
    add('Pages', 'Research and publications', 'Papers and research focus', P + '/#research', 'fa-flask', 'research papers publications');
    add('Pages', 'Teaching', 'Courses I teach', P + '/#teaching', 'fa-chalkboard-user', 'teaching courses subjects');
    add('Pages', 'Skills', 'Every skill with the work behind it', P + '/#skills', 'fa-layer-group', 'skills map edge ai deep learning');
    add('Pages', 'My 3D desk', 'Pick an object to open a section', P + '/#desk', 'fa-laptop', 'desk 3d menu explore');
    add('Pages', 'Leadership and service', 'Coordinator roles and volunteering', P + '/#leadership', 'fa-people-group', 'leadership volunteering coordinator service ignitron');
    add('Pages', 'Journey', 'Experience and education timeline', P + '/#journey', 'fa-route', 'journey experience education timeline internship');
    add('Pages', 'Guided projects', 'Project-based and final-year work', P + '/#student-projects', 'fa-user-graduate', 'student projects guided mentoring pbl final year batch echo');
    add('Pages', 'Certifications', 'Programmes and courses completed', P + '/#certs', 'fa-certificate', 'certifications certificates courses');
    add('Pages', 'Contact', 'Send a message or email', P + '/#contact', 'fa-envelope', 'contact email message chat');
    add('Pages', 'All projects', 'Research demos, teaching tools and apps', P + '/Projects/', 'fa-layer-group', 'projects work apps');
    add('Pages', 'Digital profile card', 'Quick contact card', P + '/profilecard.github.io/', 'fa-id-card', 'card profile contact vcard');
    add('Papers', 'ECHO: AI Companion', 'IJRPR, December 2026', P + '/publications/echo-2026/', 'fa-file-lines', 'ijrpr echo ai companion text voice video paper journal published');
    add('Papers', 'Edge AI for Agricultural Drones', 'IJERT 2026 journal article', P + '/publications/ijert-2026/', 'fa-file-lines', 'ijert drone edge ai paper journal mobilenet lidar');
    add('Papers', 'Stock Price Forecasting with LSTM', 'IEEE ICHORA 2024 conference paper', P + '/publications/ieee-hora-2024/', 'fa-file-lines', 'ieee ichora stock lstm paper conference sentiment');
    add('Actions', 'Send me a message', 'Opens the chat', '', 'fa-comments', 'message chat contact talk', 'chat');
    add('Actions', 'Take the guided tour', 'My avatar shows you around', P + '/?tour=1', 'fa-circle-play', 'tour avatar guide voice talk');
    add('Stories', 'VisionRouteX', '3D story, about a minute', P + '/stories/visionroutex/', 'fa-film', '3d story film animation voice visionroutex');
    add('Stories', 'Stock price forecasting', '3D story, about a minute', P + '/stories/stock-forecast/', 'fa-film', '3d story film animation voice stock forecast');
    add('Stories', 'Face recognition attendance', '3D story, about a minute', P + '/stories/face-attendance/', 'fa-film', '3d story film animation voice face attendance');
    add('Stories', 'Library management system', '3D story, about a minute', P + '/stories/library/', 'fa-film', '3d story film animation voice library management');
    add('Stories', 'Criminal record management', '3D story, about a minute', P + '/stories/case-records/', 'fa-film', '3d story film animation voice criminal records');
    add('Stories', 'All 3D stories', 'My projects, one minute each', P + '/stories/', 'fa-film', '3d stories films projects');
    add('Papers', 'The drone paper as a 3D story', 'Paper and M.Tech project, scroll to fly', P + '/publications/ijert-2026/story/', 'fa-helicopter', 'drone story 3d ijert coconut animation');
    add('Actions', 'Switch light or dark theme', 'Shortcut: T', '', 'fa-circle-half-stroke', 'theme dark light mode', 'theme');
    add('Actions', 'Cite the ECHO paper', 'APA, BibTeX or plain text', '', 'fa-quote-left', 'cite citation bibtex apa ijrpr echo companion', 'cite:echo');
    add('Actions', 'Cite the IJERT 2026 paper', 'APA, BibTeX or plain text', '', 'fa-quote-left', 'cite citation bibtex apa ijert drone', 'cite:ijert');
    add('Actions', 'Cite the IEEE ICHORA 2024 paper', 'APA, BibTeX or plain text', '', 'fa-quote-left', 'cite citation bibtex apa ieee ichora stock', 'cite:ichora');
    pageEmails().forEach(function (m) { add('Actions', 'Copy email address', m, '', 'fa-envelope', 'email copy mail address', 'copy:' + m); });
    add('Actions', 'Save my contact card', 'Downloads a vCard', '', 'fa-address-card', 'vcard contact save download', 'vcard');
    add('Actions', 'Share this page', 'Share or copy the link', '', 'fa-share-nodes', 'share link copy', 'share');
    add('Links', 'LinkedIn', 'linkedin.com/in/r-deekshith', 'https://www.linkedin.com/in/r-deekshith/', 'fa-brands fa-linkedin-in', 'linkedin social connect');
    add('Links', 'GitHub', 'github.com/deekshith-r', 'https://github.com/deekshith-r', 'fa-brands fa-github', 'github code source');
    add('Links', 'Google Scholar', 'My papers and citations', 'https://scholar.google.com/citations?user=rjuhgoMAAAAJ', 'fa-graduation-cap', 'google scholar citations papers profile');
    add('Links', 'ORCID', '0009-0001-4119-7677', 'https://orcid.org/0009-0001-4119-7677', 'fa-brands fa-orcid', 'orcid researcher id profile');
    add('Links', 'VIDWAN', 'National Expert Database, ID 645582', 'https://vidwan.inflibnet.ac.in/profile/645582', 'fa-user-graduate', 'vidwan expert database inflibnet id profile');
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

  /* ---------- 10. Depth field: a star field with real depth. Scrolling flies through it, the pointer shifts the view ---------- */
  function light() { return html.dataset.theme === 'light'; }
  function animate(cv, draw) { /* runs only while the canvas is on screen and the tab is open */
    var raf = 0, vis = true, last = 0;
    function f(now) { raf = 0; if (!vis || doc.hidden) return; draw(now, Math.min(50, now - (last || now))); last = now; raf = requestAnimationFrame(f); }
    function go() { if (!raf && vis && !doc.hidden) { last = 0; raf = requestAnimationFrame(f); } }
    if (reduce) { draw(0, 0); doc.addEventListener('themechange', function () { draw(0, 0); }); return; }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; go(); }).observe(cv);
    doc.addEventListener('visibilitychange', go); go();
  }
  function fit(cv, ctx) { var d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); return [w, h]; }
  function depthField() {
    var cv = doc.createElement('canvas'), ctx = cv.getContext('2d'); if (!ctx) return;
    cv.className = 'dr-field'; cv.setAttribute('aria-hidden', 'true'); doc.body.insertBefore(cv, doc.body.firstChild);
    var S = fit(cv, ctx), n = innerWidth < 700 ? 80 : 190, P = [], mx = 0, my = 0, px = 0, py = 0, sy = scrollY, z0 = 0;
    for (var i = 0; i < n; i++) P.push([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random(), i % 3]);
    var C = ['125,211,252', '129,140,248', '192,132,252'], CL = ['2,132,199', '79,70,229', '147,51,234'];
    if (fine) addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
    function draw(now, dt) {
      var w = S[0], h = S[1], L = light(), c = L ? CL : C;
      px += (mx - px) * .05; py += (my - py) * .05; var ds = (scrollY - sy) * .08; sy += ds; var warp = Math.max(-.05, Math.min(.05, ds * .0016)); z0 = now * .000012 + sy * .00022;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < n; i++) {
        var p = P[i], z = 1 - (((p[2] + z0) % 1) + 1) % 1, k = 1 / (.25 + z * 1.5);
        var x = w / 2 + (p[0] * .62 - px * .12) * w * k * .75, y = h / 2 + (p[1] * .62 - py * .12) * h * k * .75;
        if (x < -9 || y < -9 || x > w + 9 || y > h + 9) continue;
        var a = Math.min(1, (1 - z) * 1.4) * Math.min(1, z * 7) * (L ? .5 : .8);
        ctx.fillStyle = 'rgba(' + c[p[3]] + ',' + a.toFixed(3) + ')'; if (Math.abs(warp) > .004) { /* fast scroll: draw a light trail along the direction of travel */
          var k2 = 1 / (.25 + Math.max(.02, z + warp) * 1.5), g = k2 / k, x2 = w / 2 + (x - w / 2) * g, y2 = h / 2 + (y - h / 2) * g;
          ctx.strokeStyle = 'rgba(' + c[p[3]] + ',' + (a * .45).toFixed(3) + ')'; ctx.lineWidth = .5 + k * .45; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(x, y, .55 + k * .7, 0, 6.283); ctx.fill();
      }
    }
    addEventListener('resize', function () { S = fit(cv, ctx); if (reduce) draw(0, 0); });
    animate(cv, draw);
  }

  /* ---------- 11. Previews: certificates and papers open on the page ----------
     A web page cannot fully block screenshots. This deters copying: no link or image element to save, no right-click,
     drag, print or save, and the preview hides when the window loses focus or a capture key is pressed. */
  function box() { return doc.querySelector('.dr-cert'); }
  function hide(on) { var b = box(); if (b) b.classList.toggle('hid', on); }
  function guard() {
    if (!doc.querySelector('[data-cert],[data-preview]')) return;
    ['contextmenu', 'dragstart', 'copy', 'selectstart'].forEach(function (n) { doc.addEventListener(n, function (e) { if (box()) e.preventDefault(); }); });
    addEventListener('blur', function () { hide(true); });
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) hide(true); });
    doc.addEventListener('keydown', function (e) {
      if (!box()) return; var k = (e.key || '').toLowerCase();
      if (k === 'printscreen' || k === 'meta' || k === 'os') hide(true);
      if ((e.ctrlKey || e.metaKey) && (k === 's' || k === 'p' || k === 'c')) { e.preventDefault(); e.stopPropagation(); hide(true); }
    }, true);
    doc.addEventListener('keyup', function (e) { if (box() && (e.key || '').toLowerCase() === 'printscreen') { hide(true); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('').catch(function () {}); } }, true);
  }
  function dragPan(sc, on) { /* drag with the mouse to move around; returns a test for "that was a drag, not a click" */
    var from = null, moved = false;
    sc.addEventListener('pointerdown', function (e) { moved = false; from = on() && e.pointerType === 'mouse' ? [e.clientX, e.clientY, sc.scrollLeft, sc.scrollTop] : null; });
    sc.addEventListener('pointermove', function (e) { if (!from) return; if (Math.abs(e.clientX - from[0]) + Math.abs(e.clientY - from[1]) > 5) moved = true; sc.scrollLeft = from[2] - e.clientX + from[0]; sc.scrollTop = from[3] - e.clientY + from[1]; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { sc.addEventListener(n, function () { from = null; }); });
    return function () { return moved; };
  }
  function certificates() {
    if (!doc.querySelector('[data-cert]')) return;
    doc.addEventListener('click', function (e) {
      var a = e.target.closest('[data-cert]'); if (!a) return;
      var t = a.getAttribute('data-t') || a.querySelector('b').textContent, by = a.getAttribute('data-by') || a.querySelector('b + span').textContent;
      openOverlay('<div class="dr-modal dr-cert" role="dialog" aria-modal="true" aria-label="' + esc(t) + '"><div class="hd"><div><b>' + esc(t) + '</b><small>' + esc(by) + '</small></div><button class="x z" type="button" aria-label="Zoom in" aria-pressed="false"><i class="fa-solid fa-magnifying-glass-plus" aria-hidden="true"></i></button><button class="x c" type="button" aria-label="Close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div><div class="pic"><div class="sc"><canvas role="img" aria-label="Certificate: ' + esc(t) + ', ' + esc(by) + '"></canvas></div><button type="button" class="cover">Preview hidden. Select to show it again.</button></div><div class="nt">Preview only. Select the certificate to zoom.</div></div>', function (o) {
        var x = o.querySelector('.c'), zb = o.querySelector('.z'), sc = o.querySelector('.sc'), cv = o.querySelector('canvas'), im = new Image(), big = false;
        x.addEventListener('click', function () { closeOverlay(); a.focus(); }); x.focus();
        o.querySelector('.cover').addEventListener('click', function () { hide(false); });
        /* drawn at the exact size of the screen's pixels, so the text stays sharp */
        function paint() {
          if (!im.naturalWidth || !cv.isConnected) return;
          var d = Math.max(1, window.devicePixelRatio || 1), nw = im.naturalWidth, nh = im.naturalHeight, room = Math.min(innerWidth * .96, 1240) - 28, tall = innerHeight * .95 - (innerWidth < 600 ? 190 : 130);
          var w = big ? Math.max(nw / (innerWidth < 600 ? 1.7 : 1), room * 1.5) : Math.min(room, tall * nw / nh, nw);
          var pw = Math.min(nw, Math.round(w * d)), ph = Math.round(pw * nh / nw), g;
          cv.width = pw; cv.height = ph; cv.style.width = Math.round(w) + 'px'; cv.style.height = Math.round(w * nh / nw) + 'px';
          g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, pw, ph);
        }
        function zoom(on, fx, fy) {
          big = on; sc.classList.toggle('big', on); zb.setAttribute('aria-pressed', on); zb.setAttribute('aria-label', on ? 'Zoom out' : 'Zoom in');
          zb.firstChild.className = 'fa-solid fa-magnifying-glass-' + (on ? 'minus' : 'plus'); paint();
          if (on) { sc.scrollLeft = cv.offsetWidth * fx - sc.clientWidth / 2; sc.scrollTop = cv.offsetHeight * fy - sc.clientHeight / 2; }
        }
        zb.addEventListener('click', function () { zoom(!big, .5, .4); });
        var moved = dragPan(sc, function () { return big; });
        cv.addEventListener('click', function (e) { if (moved()) return; var r = cv.getBoundingClientRect(); zoom(!big, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
        addEventListener('resize', function f() { if (!cv.isConnected) { removeEventListener('resize', f); return; } paint(); });
        im.onload = function () { cv.setAttribute('data-ready', ''); paint(); };
        im.onerror = function () { o.querySelector('.nt').textContent = 'The preview could not load. Please check your connection and try again.'; };
        im.src = '/images/certs/' + a.getAttribute('data-cert') + '-hd.webp';
      });
    });
  }

  /* papers: every page in one scrolling preview, drawn only while it is near the screen */
  var PAPERS = {
    ijert: { t: 'Edge AI for Autonomous Agricultural Drone Data Processing', by: 'IJERT, Vol. 15, Issue 11, November 2026', dir: 'ijert-2026', n: 11, nt: 'Deekshith R and Pooja M V. Creative Commons Attribution 4.0 licence.' },
    ichora: { t: 'Forecasting Financial Frontiers: Stock Price Prediction', by: 'IEEE ICHORA 2024, Istanbul', dir: 'ieee-hora-2024', n: 1, nt: 'Summary page. The full paper is published by IEEE.' },
    echo: { t: 'ECHO: AI Companion', by: 'IJRPR, Vol. 7, Issue 12, December 2026', dir: 'echo-2026', n: 1, nt: 'Summary page. The paper is published in IJRPR.' }
  };
  function papers() {
    if (!doc.querySelector('[data-preview]')) return;
    var NW = 1594, NH = 2254, GAP = 12;
    doc.addEventListener('click', function (e) {
      var a = e.target.closest('[data-preview]'), P = a && PAPERS[a.getAttribute('data-preview')]; if (!P) return; e.preventDefault();
      var h = '', i; for (i = 1; i <= P.n; i++) h += '<canvas role="img" aria-label="' + (P.n > 1 ? 'Page ' + i + ' of ' + P.n : 'Summary page') + '" data-i="' + i + '"></canvas>';
      openOverlay('<div class="dr-modal dr-cert dr-paper" role="dialog" aria-modal="true" aria-label="Preview: ' + esc(P.t) + '"><div class="hd"><div><b>' + esc(P.t) + '</b><small>' + esc(P.by) + '</small></div>' + (P.n > 1 ? '<span class="pg">1 / ' + P.n + '</span>' : '') + '<button class="x z" type="button" aria-label="Zoom in" aria-pressed="false"><i class="fa-solid fa-magnifying-glass-plus" aria-hidden="true"></i></button><button class="x c" type="button" aria-label="Close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div><div class="pic"><div class="sc" tabindex="0" role="group" aria-label="Paper pages, scroll to read"><div class="pgs">' + h + '</div></div><button type="button" class="cover">Preview hidden. Select to show it again.</button></div><div class="nt">' + esc(P.nt) + '</div></div>', function (o) {
        var sc = o.querySelector('.sc'), zb = o.querySelector('.z'), pg = o.querySelector('.pg'), C = [].slice.call(o.querySelectorAll('canvas')), im = {}, near = {}, big = false, w = 0, ph = 0;
        o.querySelector('.c').addEventListener('click', function () { closeOverlay(); a.focus(); }); sc.focus();
        o.querySelector('.cover').addEventListener('click', function () { hide(false); sc.focus(); });
        function draw(cv) {
          var n = +cv.getAttribute('data-i'), I = im[n];
          if (!I) { I = im[n] = new Image(); I.onload = function () { if (near[n]) draw(cv); }; I.onerror = function () { delete im[n]; o.querySelector('.nt').textContent = 'A page could not load. Please check your connection and try again.'; }; I.src = '/images/papers/' + P.dir + '/' + (n < 10 ? '0' : '') + n + '.webp?v=2'; return; }
          if (!I.naturalWidth) return;
          var pw = Math.min(NW, Math.round(w * Math.max(1, window.devicePixelRatio || 1))), g; cv.width = pw; cv.height = Math.round(pw * NH / NW);
          g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(I, 0, 0, cv.width, cv.height); cv.setAttribute('data-ready', '');
        }
        function layout() {
          var phone = innerWidth < 600, fitw = Math.min(sc.clientWidth, 940); w = Math.round(big ? Math.max(NW / (phone ? 1.7 : 1), fitw * 1.5) : fitw); ph = Math.round(w * NH / NW);
          C.forEach(function (c) { c.style.width = w + 'px'; c.style.height = ph + 'px'; if (near[c.getAttribute('data-i')]) draw(c); });
        }
        function zoom(on, x, y) { /* keep the point that was selected in the middle of the view */
          var W = sc.scrollWidth, fx = (sc.scrollLeft + x) / W, page = Math.min(P.n - 1, Math.floor((sc.scrollTop + y) / (ph + GAP))), fy = Math.min(1, (sc.scrollTop + y - page * (ph + GAP)) / ph);
          big = on; sc.classList.toggle('big', on); zb.setAttribute('aria-pressed', on); zb.setAttribute('aria-label', on ? 'Zoom out' : 'Zoom in'); zb.firstChild.className = 'fa-solid fa-magnifying-glass-' + (on ? 'minus' : 'plus');
          layout(); sc.scrollLeft = fx * sc.scrollWidth - sc.clientWidth / 2; sc.scrollTop = page * (ph + GAP) + fy * ph - sc.clientHeight / 2;
        }
        zb.addEventListener('click', function () { zoom(!big, sc.clientWidth / 2, sc.clientHeight * .4); });
        var moved = dragPan(sc, function () { return true; });
        sc.addEventListener('click', function (ev) { if (moved() || !ev.target.closest('canvas')) return; var r = sc.getBoundingClientRect(); zoom(!big, ev.clientX - r.left, ev.clientY - r.top); });
        if (pg) sc.addEventListener('scroll', function () { pg.textContent = Math.min(P.n, Math.max(1, Math.floor((sc.scrollTop + sc.clientHeight / 2) / (ph + GAP)) + 1)) + ' / ' + P.n; }, { passive: true });
        layout();
        var io = new IntersectionObserver(function (es) { es.forEach(function (x) { var n = x.target.getAttribute('data-i'); near[n] = x.isIntersecting; if (x.isIntersecting) draw(x.target); else { x.target.width = x.target.height = 1; x.target.removeAttribute('data-ready'); } }); }, { root: sc, rootMargin: '900px 0px' });
        C.forEach(function (c) { io.observe(c); });
        addEventListener('resize', function f() { if (!sc.isConnected) { removeEventListener('resize', f); io.disconnect(); return; } layout(); });
      });
    });
  }

  /* ---------- 12. Hero layers: text, tags and avatar sit at different depths and shift with the pointer ---------- */
  function heroDepth() {
    var hero = doc.querySelector('.hero'); if (!hero || !fine || reduce) return;
    var x = 0, y = 0, gx = 0, gy = 0, raf = 0;
    function f() { x += (gx - x) * .09; y += (gy - y) * .09; hero.style.setProperty('--dx', x.toFixed(4)); hero.style.setProperty('--dy', y.toFixed(4)); raf = Math.abs(gx - x) + Math.abs(gy - y) > .002 ? requestAnimationFrame(f) : 0; }
    hero.addEventListener('pointermove', function (e) { gx = e.clientX / innerWidth - .5; gy = e.clientY / innerHeight - .5; if (!raf) raf = requestAnimationFrame(f); }, { passive: true });
    hero.addEventListener('pointerleave', function () { gx = gy = 0; if (!raf) raf = requestAnimationFrame(f); });
  }

  /* ---------- start ---------- */
  function init() {
    doc.body.insertAdjacentHTML('afterbegin', DEFS);
    doc.querySelectorAll('[data-dr-3d]').forEach(function (b) { stage(b); if (b.hasAttribute('data-model')) avatar360(b); else avatar3d(b); });
    doc.querySelectorAll('[data-dr-orbit]').forEach(skillsOrbit);
    var cav = doc.querySelector('.chat .av'); if (cav) chatAvatar(cav);
    widgetChat(); launcherOffset(); citeButtons(); searchButton(); keys(); backToTop(); localTime(); headingLinks(); phoneTilt(); depthField(); guard(); certificates(); papers(); heroDepth();
  }
  window.DRUI = { _avatar: avatar360, projects: PROJECTS, palette: palette, cite: cite, toast: toast };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
