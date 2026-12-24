/* The picture engine of the 3D stories. The scene is drawn once per frame at the size the graphics chip can keep smooth, each time shifted by a
   fraction of a pixel. The frames before it are moved along with the camera and added up, so edges and textures become as fine as in a film
   that was drawn many times over, at the full resolution of the screen (up to 4K) and at its full frame rate. Then a soft glow and a light sharpening. */
(function () {
  'use strict';
  window.DRLens = function (R, o) {
    o = o || {}; var T = window.THREE, coarse = matchMedia('(pointer:coarse)').matches, cam = new T.Camera(), sc = new T.Scene(), geo = new T.BufferGeometry(), V = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); var tri = new T.Mesh(geo); tri.frustumCulled = false; sc.add(tri);
    var HF = 'UNSIGNED_INT_2_10_10_10_REV'; /* ten bits a colour: as small as an ordinary picture, and no steps in soft light */
    function mat(f, u) { return new T.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false }); }
    function tgt(ty) { var t = new T.WebGLRenderTarget(4, 4, { depthBuffer: false, stencilBuffer: false, type: ty || T.UnsignedByteType, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); t.texture.encoding = T.LinearEncoding; if (ty === HF) t.texture.internalFormat = 'RGB10_A2'; return t; }
    var main = new T.WebGLRenderTarget(4, 4, { depthBuffer: true, stencilBuffer: true, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); main.texture.encoding = T.LinearEncoding; main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedInt248Type); main.depthTexture.format = T.DepthStencilFormat; main.depthTexture.minFilter = main.depthTexture.magFilter = T.NearestFilter;
    var hist = [tgt(HF), tgt(HF)], hi = 0, a = tgt(), b = tgt(), c = tgt(), g = tgt(), v2 = function () { return { value: new T.Vector2() }; };
    var CR = 'vec3 cr(sampler2D s,vec2 x,vec2 p){vec2 P=x/p,c=floor(P-.5)+.5,f=P-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,q=(c+w2/w)*p,l=(c-1.)*p,h=(c+2.)*p;float A=w.x*w0.y,B=w0.x*w.y,C=w.x*w.y,D=w3.x*w.y,E=w.x*w3.y;return max(vec3(0.),(texture2D(s,vec2(q.x,l.y)).rgb*A+texture2D(s,vec2(l.x,q.y)).rgb*B+texture2D(s,q).rgb*C+texture2D(s,vec2(h.x,q.y)).rgb*D+texture2D(s,vec2(q.x,h.y)).rgb*E)/(A+B+C+D+E));}';
    /* adds the new frame to the ones before it */
    var add = mat('uniform sampler2D s,h;uniform highp sampler2D d;uniform vec2 p,P,j;uniform mat4 rp;uniform float k,up;varying vec2 u;' + CR +
      'void main(){vec2 x=u-j;vec3 e=up>.5?cr(s,x,p):texture2D(s,x).rgb,n=texture2D(s,x+vec2(0.,p.y)).rgb,m=texture2D(s,x-vec2(0.,p.y)).rgb,r=texture2D(s,x+vec2(p.x,0.)).rgb,l=texture2D(s,x-vec2(p.x,0.)).rgb;' +
      'vec3 mu=(e+n+m+r+l)*.2,sg=sqrt(max(vec3(0.),(e*e+n*n+m*m+r*r+l*l)*.2-mu*mu)),lo=min(mu-sg*1.35,e),hi=max(mu+sg*1.35,e);' +
      'float z=texture2D(d,u).x;z=min(z,min(texture2D(d,u+p).x,texture2D(d,u-p).x));z=min(z,min(texture2D(d,u+vec2(p.x,-p.y)).x,texture2D(d,u+vec2(-p.x,p.y)).x));' +
      'vec4 q=rp*vec4(vec3(u,z)*2.-1.,1.);vec2 v=q.xy/q.w*.5+.5;float w=k;if(v.x<0.||v.y<0.||v.x>1.||v.y>1.||q.w<=0.)w=1.;vec3 g=e;if(w<1.){g=clamp(cr(h,v,P),lo,hi);}gl_FragColor=vec4(mix(g,e,w),1.);}',
      { s: { value: null }, h: { value: null }, d: { value: null }, p: v2(), P: v2(), j: v2(), rp: { value: new T.Matrix4() }, k: { value: .1 }, up: { value: 0 } });
    /* bright parts only, a quarter and then an eighth of the size, blurred in two directions */
    var dn = mat('uniform sampler2D s;uniform vec2 p;uniform float k;varying vec2 u;void main(){vec3 c=(texture2D(s,u+p*vec2(-1.,-1.)).rgb+texture2D(s,u+p*vec2(1.,-1.)).rgb+texture2D(s,u+p*vec2(-1.,1.)).rgb+texture2D(s,u+p).rgb)*.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*mix(1.,smoothstep(.74,1.,m),k),1.);}', { s: { value: null }, p: v2(), k: { value: 0 } });
    var bl = mat('uniform sampler2D s;uniform vec2 p;varying vec2 u;void main(){vec3 c=texture2D(s,u).rgb*.227;c+=(texture2D(s,u+p*1.385).rgb+texture2D(s,u-p*1.385).rgb)*.316;c+=(texture2D(s,u+p*3.231).rgb+texture2D(s,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { s: { value: null }, p: v2() });
    var fin = mat('uniform sampler2D s,b;uniform vec2 p;uniform float k,gl,vg,sd;varying vec2 u;float rn(vec2 c){return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}' +
      'void main(){vec3 e=texture2D(s,u).rgb,n=texture2D(s,u+vec2(0.,p.y)).rgb,m=texture2D(s,u-vec2(0.,p.y)).rgb,r=texture2D(s,u+vec2(p.x,0.)).rgb,l=texture2D(s,u-vec2(p.x,0.)).rgb,mn=min(e,min(min(n,m),min(r,l))),mx=max(e,max(max(n,m),max(r,l)));' +
      'vec3 w=-sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(.001)),0.,1.))*k,c=max(vec3(0.),((n+m+r+l)*w+e)/(1.+4.*w));c+=texture2D(b,u).rgb*gl*(1.-c);vec2 q=u-.5;c*=1.-vg*smoothstep(.18,.62,dot(q,q)*1.25);c+=(rn(gl_FragCoord.xy+sd)-.5)*.008;gl_FragColor=vec4(c,1.);}', { s: { value: null }, b: { value: null }, p: v2(), k: { value: .15 }, gl: { value: o.glow == null ? .34 : o.glow }, vg: { value: o.edge == null ? .20 : o.edge }, sd: { value: 0 } });
    function pass(m, to) { tri.material = m; R.setRenderTarget(to); R.render(sc, cam); }
    function hal(i, n) { var f = 1, r = 0; while (i > 0) { f /= n; r += f * (i % n); i = Math.floor(i / n); } return r - .5; } var HX = [], HY = []; for (var i = 1; i < 17; i++) { HX.push(hal(i, 2)); HY.push(hal(i, 3)); }
    var vp = new T.Matrix4(), old = new T.Matrix4(), inv = new T.Matrix4(), fresh = 1, nf = 0, au0;
    /* how long the graphics chip really works on a frame, where the browser can tell */
    var gl = R.getContext(), X = gl.getExtension('EXT_disjoint_timer_query_webgl2'), qy = null, busy = 0, ts = [];
    function ask() { if (!X || busy || nf % 3) return; if (qy) { if (!gl.getQueryParameter(qy, gl.QUERY_RESULT_AVAILABLE)) return; if (!gl.getParameter(X.GPU_DISJOINT_EXT)) { ts.push(gl.getQueryParameter(qy, gl.QUERY_RESULT) / 1e6); if (ts.length > 9) ts.shift(); } gl.deleteQuery(qy); qy = null; } qy = gl.createQuery(); gl.beginQuery(X.TIME_ELAPSED_EXT, qy); busy = 1; } function told() { if (busy) { gl.endQuery(X.TIME_ELAPSED_EXT); busy = 0; } }
    if (window.DRStory) DRStory.gpu = function () { if (ts.length < 7) return 0; var v = ts.slice().sort(function (a, b) { return a - b; }); return v[v.length >> 1]; };
    var L = { q: 1, scale: 1, h: 0, tris: 0, calls: 0, cut: function () { fresh = 1; },
      size: function (w, h, q) {
        if (q != null && q !== L.q) { L.q = q; ts = []; } var cap = o.cap || (coarse ? 2.6e6 : 8.4e6), d = Math.min(3, Math.max(window.devicePixelRatio || 1, window._dpr || 0)); d = Math.min(d, Math.sqrt(cap / (w * h))); R.setPixelRatio(d); R.setSize(w, h, false);
        var W0 = R.domElement.width, H0 = R.domElement.height, px = W0 * H0, bud = window._px || (coarse ? 1.5e6 : 3.7e6), s = Math.min(1, Math.sqrt(bud / px)) * L.q; if (s > .97) s = 1; var W = Math.max(2, Math.round(W0 * s)), H = Math.max(2, Math.round(H0 * s)); L.scale = s; L.h = H; L.css = H / h;
        if (main.width !== W || main.height !== H) main.setSize(W, H); if (a.width !== Math.ceil(W0 / 4) || a.height !== Math.ceil(H0 / 4)) { hist[0].setSize(W0, H0); hist[1].setSize(W0, H0); a.setSize(Math.ceil(W0 / 4), Math.ceil(H0 / 4)); b.setSize(Math.ceil(W0 / 8), Math.ceil(H0 / 8)); c.setSize(b.width, b.height); g.setSize(b.width, b.height); fresh = 1; }
        add.uniforms.p.value.set(1 / W, 1 / H); add.uniforms.P.value.set(1 / W0, 1 / H0); add.uniforms.up.value = s < 1 ? 1 : 0; fin.uniforms.p.value.set(1 / W0, 1 / H0); fin.uniforms.k.value = s < 1 ? .185 : .15;
      },
      render: function (S, C) {
        ask(); var W = main.width, H = main.height, e = C.projectionMatrix.elements, n = nf++ % (L.scale < 1 ? 16 : 8), jx = HX[n], jy = HY[n], e8 = e[8], e9 = e[9]; e[8] += 2 * jx / W; e[9] += 2 * jy / H;
        R.setRenderTarget(main); R.render(S, C); L.tris = R.info.render.triangles; L.calls = R.info.render.calls; e[8] = e8; e[9] = e9; au0 = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
        vp.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); inv.copy(vp).invert(); add.uniforms.rp.value.multiplyMatrices(fresh ? vp : old, inv); old.copy(vp);
        var all = fresh, to = hist[hi ^= 1], from = hist[hi ^ 1], U = add.uniforms; U.s.value = main.texture; U.d.value = main.depthTexture; U.h.value = from.texture; U.j.value.set(jx / W, jy / H); U.k.value = fresh ? 1 : L.scale < .8 ? .085 : .11; fresh = 0; pass(add, to);
        /* the glow changes slowly: half of its work in one frame, half in the next */
        if (all || nf & 1) { dn.uniforms.s.value = to.texture; dn.uniforms.p.value.set(1 / to.width, 1 / to.height); dn.uniforms.k.value = 1; pass(dn, a); dn.uniforms.s.value = a.texture; dn.uniforms.p.value.set(.5 / a.width, .5 / a.height); dn.uniforms.k.value = 0; pass(dn, b); }
        if (all || !(nf & 1)) { bl.uniforms.s.value = b.texture; bl.uniforms.p.value.set(1.6 / b.width, 0); pass(bl, c); bl.uniforms.s.value = c.texture; bl.uniforms.p.value.set(0, 1.6 / b.height); pass(bl, g); }
        fin.uniforms.s.value = to.texture; fin.uniforms.b.value = g.texture; fin.uniforms.sd.value = (fin.uniforms.sd.value + 1.37) % 50; pass(fin, null); R.shadowMap.autoUpdate = au0; told();
      } };
    return L;
  };
})();
