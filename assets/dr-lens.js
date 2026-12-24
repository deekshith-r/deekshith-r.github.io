/* The last step of every 3D picture on this site. The scene is drawn at the size the device can keep smooth, then enlarged to the full
   resolution of the screen (up to 4K) with a sharp filter, a soft glow around bright lights, and the slight fall-off of a real lens. */
(function () {
  'use strict';
  window.DRLens = function (R, o) {
    o = o || {}; var T = window.THREE, coarse = matchMedia('(pointer:coarse)').matches, cam = new T.Camera(), sc = new T.Scene(), geo = new T.BufferGeometry(), V = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); var tri = new T.Mesh(geo); tri.frustumCulled = false; sc.add(tri);
    function mat(f, u) { return new T.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false }); }
    function tgt(n, dep) { var t = new T.WebGLRenderTarget(4, 4, { samples: n, depthBuffer: !!dep, stencilBuffer: !!dep,  generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); t.texture.encoding = T.LinearEncoding; return t; }
    var main = tgt(4, 1), a = tgt(0), b = tgt(0), c = tgt(0), v2 = function () { return { value: new T.Vector2() }; };
    /* bright parts only, a quarter and then an eighth of the size, blurred in two directions */
    var dn = mat('uniform sampler2D s;uniform vec2 p;uniform float k;varying vec2 u;void main(){vec3 c=(texture2D(s,u+p*vec2(-1.,-1.)).rgb+texture2D(s,u+p*vec2(1.,-1.)).rgb+texture2D(s,u+p*vec2(-1.,1.)).rgb+texture2D(s,u+p).rgb)*.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*mix(1.,smoothstep(.74,1.,m),k),1.);}', { s: { value: null }, p: v2(), k: { value: 0 } });
    var bl = mat('uniform sampler2D s;uniform vec2 p;varying vec2 u;void main(){vec3 c=texture2D(s,u).rgb*.227;c+=(texture2D(s,u+p*1.385).rgb+texture2D(s,u-p*1.385).rgb)*.316;c+=(texture2D(s,u+p*3.231).rgb+texture2D(s,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { s: { value: null }, p: v2() });
    var fin = mat('uniform sampler2D s,b;uniform vec2 p;uniform float up,k,gl,vg,sd;varying vec2 u;float rn(vec2 c){return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}' +
      'vec3 cr(vec2 x){vec2 P=x/p,c=floor(P-.5)+.5,f=P-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,q=(c+w2/w)*p,l=(c-1.)*p,h=(c+2.)*p;float A=w.x*w0.y,B=w0.x*w.y,C=w.x*w.y,D=w3.x*w.y,E=w.x*w3.y;return max(vec3(0.),(texture2D(s,vec2(q.x,l.y)).rgb*A+texture2D(s,vec2(l.x,q.y)).rgb*B+texture2D(s,q).rgb*C+texture2D(s,vec2(h.x,q.y)).rgb*D+texture2D(s,vec2(q.x,h.y)).rgb*E)/(A+B+C+D+E));}' +
      'void main(){vec3 e=up>.5?cr(u):texture2D(s,u).rgb,n=texture2D(s,u+vec2(0.,p.y)).rgb,m=texture2D(s,u-vec2(0.,p.y)).rgb,r=texture2D(s,u+vec2(p.x,0.)).rgb,l=texture2D(s,u-vec2(p.x,0.)).rgb,mn=min(min(n,m),min(r,l)),mx=max(max(n,m),max(r,l));mn=min(mn,e);mx=max(mx,e);' +
      'vec3 w=-sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(.001)),0.,1.))*k,c=clamp(((n+m+r+l)*w+e)/(1.+4.*w),mn,mx);c+=texture2D(b,u).rgb*gl*(1.-c);vec2 q=u-.5;c*=1.-vg*smoothstep(.18,.62,dot(q,q)*1.25);c+=(rn(gl_FragCoord.xy+sd)-.5)*.011;gl_FragColor=vec4(c,1.);}', { s: { value: null }, b: { value: null }, p: v2(), up: { value: 0 }, k: { value: .17 }, gl: { value: o.glow == null ? .34 : o.glow }, vg: { value: o.edge == null ? .20 : o.edge }, sd: { value: 0 } });
    function pass(m, to) { tri.material = m; R.setRenderTarget(to); R.render(sc, cam); }
    var L = { q: 1, scale: 1, h: 0, tris: 0, calls: 0,
      size: function (w, h, q) { if (q != null) L.q = q; var d = Math.min(3, Math.max(window.devicePixelRatio || 1, o.ss || 1)); /* small views are drawn finer than the screen and scaled down, for clean edges */ d = Math.min(d, Math.sqrt(8.3e6 / (w * h))); R.setPixelRatio(d); R.setSize(w, h, false); var px = w * d * h * d, bud = window._px || o.budget || (coarse ? 1.55e6 : 3.3e6), s = Math.min(1, Math.sqrt(bud / px)) * L.q; if (px * s * s < 4.2e5) s = Math.min(1, Math.sqrt(4.2e5 / px)); if (s > .97) s = 1; var W = Math.max(2, Math.round(w * d * s)), H = Math.max(2, Math.round(h * d * s)); L.scale = s; L.h = H; L.css = H / h; if (main.width !== W || main.height !== H) { main.setSize(W, H); a.setSize(Math.ceil(W / 4), Math.ceil(H / 4)); b.setSize(Math.ceil(W / 8), Math.ceil(H / 8)); c.setSize(Math.ceil(W / 8), Math.ceil(H / 8)); } fin.uniforms.p.value.set(1 / W, 1 / H); fin.uniforms.up.value = s < 1 ? 1 : 0; fin.uniforms.k.value = s < 1 ? .185 : .11; },
      render: function (S, C) {
        R.setRenderTarget(main); R.render(S, C); L.tris = R.info.render.triangles; L.calls = R.info.render.calls; var au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
        dn.uniforms.s.value = main.texture; dn.uniforms.p.value.set(1 / main.width, 1 / main.height); dn.uniforms.k.value = 1; pass(dn, a); dn.uniforms.s.value = a.texture; dn.uniforms.p.value.set(.5 / a.width, .5 / a.height); dn.uniforms.k.value = 0; pass(dn, b);
        bl.uniforms.s.value = b.texture; bl.uniforms.p.value.set(1.6 / b.width, 0); pass(bl, c); bl.uniforms.s.value = c.texture; bl.uniforms.p.value.set(0, 1.6 / b.height); pass(bl, b);
        fin.uniforms.s.value = main.texture; fin.uniforms.b.value = b.texture; fin.uniforms.sd.value = (fin.uniforms.sd.value + 1.37) % 50; pass(fin, null); R.shadowMap.autoUpdate = au;
      } };
    return L;
  };
})();
