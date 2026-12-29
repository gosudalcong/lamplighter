'use strict';
/* 렌더러, 후처리, 조명 풀, 파티클, 이펙트 */
const V3 = THREE.Vector3, Col = THREE.Color;
const col = h => new Col(h);
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
varying float vFogDepth; varying vec3 vFogW;
#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
vFogDepth=-mvPosition.z;
vec4 fwp=vec4(transformed,1.0);
#ifdef USE_INSTANCING
fwp=instanceMatrix*fwp;
#endif
vFogW=(modelMatrix*fwp).xyz;
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying float vFogDepth; varying vec3 vFogW;
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
float ffy=1.0-smoothstep(-8.5,-0.55,vFogW.y);
float ffd=smoothstep(fogNear,fogFar,vFogDepth);
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,max(ffy,ffd));
#endif`;

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
`;

const Gfx = {
  wv: { value: new THREE.Vector3() }, ready: false, scale: 1, W: 1, H: 1, q: 2,
  init(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.debug.checkShaderErrors = location.hostname === 'localhost';
    { const g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), n = this.gpu = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); this.strong = /NVIDIA|GeForce|Radeon (RX|Pro)|Arc\(TM\) [AB]\d|Apple M\d+ (Pro|Max|Ultra)/i.test(n); }
    r.toneMapping = THREE.NoToneMapping; r.autoClear = false; r.info.autoReset = false;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x000000, 34, 62);
    this.scene.background = new Col(0x05070a);
    this.cam = new THREE.PerspectiveCamera(36, 1, .5, 120);
    this.camT = { x: 0, z: 0, y: 0, dist: 21, pitch: .96, yaw: 0 };
    // 조명
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 1); this.scene.add(this.hemi); this.amb = new THREE.AmbientLight(0xffffff, 0); this.scene.add(this.amb);
    this.dir = new THREE.DirectionalLight(0xffffff, 1); this.dir.position.set(-8, 14, 6); this.scene.add(this.dir);
    const sp = this.spot = new THREE.SpotLight(0xffc27a, 9, 40, 1.2, .75, .35);
    sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.camera.near = 1; sp.shadow.camera.far = 26; sp.shadow.bias = -.0006; sp.shadow.normalBias = .03; sp.shadow.radius = 3;
    this.scene.add(sp); this.scene.add(sp.target);
    this.pl = [];
    for (let i = 0; i < 6; i++) { const p = new THREE.PointLight(0xffffff, 0, 10, 1.5); this.scene.add(p); this.pl.push(p); }
    this.reqs = [];
    this.initPost(); FX.init(this.scene);
    this.ready = true; this.setQuality(Save.d.set.quality);
    addEventListener('resize', () => { const b = this.best(); this.scale = this.auto ? Math.min(b, this.scale / this.base * b) : b; this.base = b; this.resize(); });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); });
  },
  setQuality(q) {
    this.auto = q === 'auto'; AO.on = true; this.old = this.noGain = this.fn = 0;
    this.q = q === 'low' ? 0 : q === 'high' ? 2 : 1; this.scale = this.base = this.best(); this.spot.shadow.mapSize.set(this.q === 0 ? 512 : 1024, this.q === 0 ? 512 : 1024);
    if (this.spot.shadow.map) { this.spot.shadow.map.dispose(); this.spot.shadow.map = null; }
    this.resize();
  },
  /* 자동은 그래픽 카드에 맞춰 그리는 점 수를 정함 */
  best() { const d = window.devicePixelRatio || 1; return this.auto ? Math.min(d, 1.4, Math.sqrt((this.strong ? 2000000 : 1250000) / Math.max(1, innerWidth * innerHeight))) : this.q === 0 ? .6 : this.q === 1 ? Math.min(d, 1) * .85 : Math.min(d, 1.4); },
  fms: 16, fn: 0, bad: 0, fc: 0,
  perf(ms) {                      // 자동 품질: 프레임이 밀리면 해상도를 내리고, 내려도 소용없으면 되돌림
    if (!this.auto || ms > 200) return;
    this.fms = lerp(this.fms, Math.min(ms, 60), .06); if (++this.fn < 45) return;
    if (this.old) { if (this.fms > this.old * .94 && ++this.noGain >= 2) { this.auto = false; this.scale = this.base; this.old = 0; return this.resize(); } this.old = 0; }
    if (this.fms > 19.5) { if (++this.bad > 18) { this.bad = 0; this.fn = 0; if (AO.on) { AO.on = false; if (this.fms < 25) return; } if (this.scale > .5) { this.old = this.fms; this.scale = Math.max(.5, this.scale * clamp(Math.sqrt(16 / this.fms), .68, .88)); this.resize(); } } } else this.bad = 0;
  },
  old: 0, noGain: 0,
  resize() {
    const w = innerWidth, h = innerHeight; this.W = w; this.H = h;
    this.r.setPixelRatio(1); const rw = Math.max(320, Math.round(w * this.scale)), rh = Math.max(180, Math.round(h * this.scale));
    this.r.setSize(rw, rh, false); this.rw = rw; this.rh = rh;
    this.cam.aspect = w / h; this.cam.fov = w / h < .8 ? 52 : w / h < 1.2 ? 43 : 36; this.cam.updateProjectionMatrix();
    this.main.dispose(); this.main = this.mkRT(rw, rh, true); AO.size(rw, rh);
    for (const b of this.bl) b.dispose();
    this.bl = []; let bw = rw, bh = rh;
    for (let i = 0; i < 5; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); this.bl.push(this.mkRT(bw, bh, false)); }
    if (window.UI && UI.resize) UI.resize();
  },
  mkRT(w, h, depth) {
    return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: depth, samples: depth ? [0, 2, 4][this.q] : 0, generateMipmaps: false, depthTexture: depth && this.q > 0 ? new THREE.DepthTexture(w, h, THREE.UnsignedIntType) : null });
  },
  initPost() {
    this.main = this.mkRT(4, 4, true); this.bl = [];
    this.qs = new THREE.Scene(); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs.add(this.quad);
    const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const mk = (u, fs, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false }, o));
    this.mDown = mk({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, `
      varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;
      vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;if(!(c.r+c.g+c.b<1e5))c=vec3(0.);c=clamp(c,vec3(0.),vec3(16.));if(first>.5){float l=max(c.r,max(c.g,c.b));float k=smoothstep(.72,1.7,l);c*=k;c/=1.+l*.12;}return c;}
      void main(){vec3 c=s(vec2(0))*.25;c+=(s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)))*.125;c+=(s(vec2(2,0))+s(vec2(-2,0))+s(vec2(0,2))+s(vec2(0,-2)))*.0625;gl_FragColor=vec4(c,1.);}`);
    this.mUp = mk({ t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, `
      varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float k;
      vec3 s(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;}
      void main(){vec3 c=s(0.,0.)*4.+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.);gl_FragColor=vec4(c/16.*k,1.);}`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.U = {
      t: { value: null }, b: { value: null }, time: { value: 0 }, asp: { value: 1 }, sh: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) },
      ca: { value: 0 }, hurt: { value: 0 }, low: { value: 0 }, flash: { value: new THREE.Vector4(1, 1, 1, 0) }, desat: { value: 0 }, iris: { value: new THREE.Vector4(.5, .5, 2, 0) },
      lift: { value: new V3(0, 0, 0) }, gain: { value: new V3(1, 1, 1) }, expo: { value: 1 }, bk: { value: .9 }, vig: { value: 1 }, dark: { value: 0 }, ao: { value: null }, aok: { value: 0 }, hw: { value: new THREE.Vector4(0, 0, 1, 1) }, fk: { value: 1 }
    }; AO.init(mk);
    this.mComp = mk(this.U, NOISE + `
      varying vec2 vUv;uniform sampler2D t,b,ao;uniform float aok,time,asp,ca,hurt,low,desat,expo,bk,vig,dark;uniform vec4 sh[4];uniform vec4 flash,iris,hw;uniform vec3 lift,gain;uniform float fk;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){
        vec2 uv=vUv;
        for(int i=0;i<4;i++){vec4 s=sh[i];if(s.w>0.){vec2 d=(vUv-s.xy)*vec2(asp,1.);float l=length(d)+1e-4;float q=(l-s.z)*16.;float w=exp(-q*q);uv-=d/l*w*s.w*vec2(1./asp,1.);}}
        vec2 c=uv-.5;float r2=dot(c,c);
        vec2 o=c*(ca+r2*.0035);
        vec3 x=vec3(texture2D(t,uv+o).r,texture2D(t,uv).g,texture2D(t,uv-o).b);if(!(x.r+x.g+x.b<1e5))x=vec3(0.);
        if(aok>0.){float oc=texture2D(ao,uv).r;if(!(oc>=0.&&oc<=1.))oc=1.;oc=mix(1.,oc,aok*(1.-smoothstep(.75,2.2,max(x.r,max(x.g,x.b)))));x*=mix(vec3(.13,.09,.19),vec3(1.),oc);}
        vec3 bm=texture2D(b,uv).rgb*bk;bm*=(.5+.5*fk)*mix(hw.w,1.,smoothstep(.3,1.,length((vUv-hw.xy)*vec2(asp,.82))/hw.z));if(bm.r+bm.g+bm.b<200.)x+=bm;
        x*=expo*(.84+.16*fk);float pk=max(x.r,max(x.g,x.b));if(pk>1.35)x*=(1.35+(1.-exp(-(pk-1.35)*.42))*1.5)/pk;
        x=x*gain+lift*(1.-smoothstep(0.,.6,x));
        x=aces(max(x,0.));
        float g=dot(x,vec3(.3,.59,.11));x=max(mix(vec3(g),x,1.16),0.);
        x=mix(x,vec3(g),desat);
        x=pow(x,vec3(1./2.2));
        x=mix(x,x*x*(3.-2.*x),.35);
        float v=smoothstep(1.05,.32,length(c*vec2(1.05,1.25))*1.25);
        x*=mix(1.,.42+.58*v,vig);
        x=mix(x,vec3(.62,.02,.05)*(.6+.4*g),clamp((hurt+low*(.6+.4*sin(time*5.)))*smoothstep(.16,.62,r2*1.4),0.,.7));
        x=mix(x,flash.rgb,flash.a);
        x+=(h21(vUv*917.+fract(time)*31.)-.5)*.022;
        if(iris.z<1.9){vec2 d=(vUv-iris.xy)*vec2(asp,1.);float l=length(d);float e=l-iris.z;x*=1.-smoothstep(-.004,.012,e);x+=vec3(1.,.62,.24)*exp(-abs(e)*60.)*step(.001,iris.z)*.9;}
        x*=1.-dark;
        gl_FragColor=vec4(x,1.);}`);
  },
  pass(mat, dst) { this.quad.material = mat; this.r.setRenderTarget(dst); this.r.render(this.qs, this.qc); },
  shocks: [],
  shockwave(x, y, z, s = .035, spd = 1.1, life = .5) { if (G.sim) return; this.shocks.push({ x, y, z, s, spd, life, t: 0 }); if (this.shocks.length > 4) this.shocks.shift(); },
  flash(h, a) { if (G.sim || a <= this.U.flash.value.w) return; const c = new Col(h); this.U.flash.value.set(c.r, c.g, c.b, a); },
  _v: new V3(),
  proj(x, y, z) { const v = this._v.set(x, y, z).project(this.cam); return [(v.x * .5 + .5) * this.W, (-v.y * .5 + .5) * this.H, v.z]; },
  // 매 프레임 조명 신청을 받아서 가까운 것부터 배정
  light(x, y, z, h, i, r, pri = 0) { if (!G.sim) this.reqs.push([x, y, z, h, i, r, pri]); },
  flushLights() {
    const cx = this.camT.x, cz = this.camT.z, q = this.reqs;
    for (const a of q) a[7] = a[6] * 100 - hyp(a[0] - cx, a[2] - cz) + a[4] * .05;
    q.sort((a, b) => b[7] - a[7]);
    for (let i = 0; i < this.pl.length; i++) {
      const p = this.pl[i], a = q[i];
      if (a) { p.position.set(a[0], a[1], a[2]); p.color.set(a[3]); p.intensity = a[4] * .34; p.distance = a[5]; } else p.intensity = 0;
    }
    q.length = 0;
  },
  tickPost(dt) {
    const U = this.U; for (let i = this.shocks.length - 1; i >= 0; i--) { const s = this.shocks[i]; s.t += dt; if (s.t > s.life) this.shocks.splice(i, 1); }
    U.flash.value.w = Math.max(0, U.flash.value.w - dt * 3.2); U.hurt.value = Math.max(0, U.hurt.value - dt * 2.4); U.ca.value = damp(U.ca.value, 0, 7, dt);
  },
  render(dt) {
    const r = this.r, U = this.U; r.info.reset(); this.tickPost(dt);
    U.time.value = G.rt % 100; U.asp.value = this.W / this.H;
    for (let i = 0; i < 4; i++) { const s = this.shocks[i], v = U.sh.value[i]; if (s) { const p = this.proj(s.x, s.y, s.z), k = s.t / s.life; v.set(p[0] / this.W, 1 - p[1] / this.H, .02 + s.t * s.spd, s.s * (1 - k) * (1 - k)); } else v.set(0, 0, 0, 0); }
    if (this.q > 1 || !this.spot.shadow.map || !(this.fc++ & 1)) r.shadowMap.needsUpdate = true;      // 그림자는 두 프레임에 한 번
    { const h = HW.value; if (G.mode === 'play' && !P.dead && Fin.st !== 'go') { this.cam.updateMatrixWorld(); const s = this.main.width / this.W, y0 = P.y || 0, a = this.proj(P.x, .85 + y0, P.z), ax = a[0], ay = a[1], b = this.proj(P.x, 2.3 + y0, P.z); h.set(ax * s, this.main.height - ay * s, Math.max(8, Math.abs(b[1] - ay) * s * 1.7), .3); } else h.w = 1; U.hw.value.set(h.x / this.main.width, h.y / this.main.height, h.z / this.main.height * 1.15, h.w < 1 ? .25 : 1); U.fk.value = damp(U.fk.value, G.mode === 'play' ? sat((FX.K - .26) / .74) : 1, 6, dt); }
    r.setRenderTarget(this.main); r.clear(); r.render(this.scene, this.cam); AO.run();
    let src = this.main;
    for (let i = 0; i < this.bl.length; i++) { this.mDown.uniforms.t.value = src.texture; this.mDown.uniforms.px.value.set(1 / src.width, 1 / src.height); this.mDown.uniforms.first.value = i ? 0 : 1; this.pass(this.mDown, this.bl[i]); src = this.bl[i]; }
    for (let i = this.bl.length - 1; i > 0; i--) { this.mUp.uniforms.t.value = this.bl[i].texture; this.mUp.uniforms.px.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); this.mUp.uniforms.k.value = .92; this.pass(this.mUp, this.bl[i - 1]); }
    U.t.value = this.main.texture; U.b.value = this.bl[0].texture;
    this.pass(this.mComp, null);
  }
};

/* ---------- 재질 ---------- */
const Tex = {
  c: {},
  height(n, fn) { const a = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) a[y * n + x] = fn(x / n, y / n); return a; },
  normal(name, n, fn, k) {
    if (this.c[name]) return this.c[name];
    const h = this.height(n, fn), d = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * k, dy = (at(x, y - 1) - at(x, y + 1)) * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * n + x) * 4;
      d[i] = (dx * l * .5 + .5) * 255; d[i + 1] = (dy * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 255;
    }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    // 같은 굴곡에서 거칠기 맵도 뽑음: 닳은 튀어나온 곳은 매끈하고 파인 곳은 거칠다 (r은 높이)
    let lo = 1e9, hi = -1e9; for (const v of h) { if (v < lo) lo = v; if (v > hi) hi = v; } const e = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const v = (h[i] - lo) / (hi - lo || 1), x = i % n / n, y = (i / n | 0) / n, g = clamp(1.02 - v * .28 + (this.pn(x, y, 64, 7) - .5) * .12 + (this.pn(x, y, 5, 13) - .5) * .22, .45, 1); e[i * 4] = v * 255; e[i * 4 + 1] = g * 255; e[i * 4 + 2] = 255; e[i * 4 + 3] = 255; }
    const q = t.clone(); q.image = { data: e, width: n, height: n }; q.needsUpdate = true; t.rough = q;
    return this.c[name] = t;
  },
  // 이어 붙는 노이즈
  pn(x, y, f, s) { const h = (i, j) => { i = ((i % f) + f) % f; j = ((j % f) + f) % f; const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }; x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); },
  stone() { return this.normal('stone', 256, (x, y) => { let v = 0, a = .5; for (let f = 4, k = 0; k < 5; k++, f *= 2, a *= .55) v += a * this.pn(x, y, f, k + 1); const w = this.pn(x, y, 8, 21) * .16, c = Math.abs(this.pn(x + w, y + w, 4, 9) - .5) * 2, g = this.pn(x, y, 3, 33); return v * 1.05 - (c < .035 && g > .52 ? (.035 - c) * 9 : 0); }, 5); },
  metal() { return this.normal('metal', 256, (x, y) => { let v = this.pn(x, y, 48, 3) * .08 + this.pn(x, y, 6, 5) * .35; const e = Math.min(x, y, 1 - x, 1 - y); if (e < .035) v -= .5; for (const [a, b] of [[.12, .12], [.88, .12], [.12, .88], [.88, .88]]) { const d = hyp(x - a, y - b); if (d < .035) v += .5 * Math.sqrt(1 - (d / .035) ** 2); } return v; }, 5); }
};
const mkU = (rim = 0x334455) => ({ flash: { value: 0 }, dis: { value: 0 }, rim: { value: col(rim) }, tint: { value: new THREE.Vector4(0, 0, 0, 0) }, fade: { value: 0 } });
function charMat(c, U, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: o.r === undefined ? .75 : o.r, metalness: o.m || 0, flatShading: !!o.flat, emissive: o.e || 0, emissiveIntensity: o.ei === undefined ? 1 : o.ei, transparent: !!o.tr, opacity: o.op === undefined ? 1 : o.op, side: o.ds ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.uniforms.uFlash = U.flash; s.uniforms.uDis = U.dis; s.uniforms.uRim = U.rim; s.uniforms.uTint = U.tint; s.uniforms.uFade = U.fade;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlash,uDis,uFade;uniform vec3 uRim;uniform vec4 uTint;' + NOISE)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        float fr=pow(1.-saturate(dot(normalize(normal),normalize(vViewPosition))),2.6);
        gl_FragColor.rgb+=uRim*fr;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,uTint.rgb*(.45+fr*1.6),uTint.a);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.25,1.15,1.05),uFlash);
        if(uFade>.01){vec2 q=mod(floor(gl_FragCoord.xy),4.);float th=mod(q.x*2.+q.y*5.+floor(q.y*.5)*3.,8.)/8.;if(th<uFade)discard;}
        if(uDis>0.){float dn=fbm(vFogW.xz*2.3+vFogW.y*2.7);if(dn<uDis)discard;gl_FragColor.rgb+=vec3(3.,1.1,.3)*smoothstep(uDis+.09,uDis,dn);}`);
  };
  if (o.wave) { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.uniforms.uWv = Gfx.wv; s.vertexShader = 'uniform vec3 uWv;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat hh=clamp((1.1-position.y)*1.1,0.,1.);float an=atan(position.x,position.z);float wv=sin(an*3.+uWv.x*6.)*.05+sin(an*5.-uWv.x*9.)*.03*uWv.y;transformed.xz*=1.+wv*hh*hh*(1.+uWv.y);transformed.z-=hh*hh*uWv.y*.26;transformed.y+=hh*hh*max(0.,-cos(an))*uWv.y*.14;'); }; }
  m.customProgramCacheKey = () => o.wave ? 'chw' : 'ch';
  return m;
}
const glowMat = (c, k = 2) => { const m = new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k), fog: true }); return m; };

/* 불꽃: 노이즈로 흔들리는 판 */
const FLAME_VS = `varying vec2 vUv;uniform float uS;void main(){vUv=uv;
  #ifdef USE_INSTANCING
  mat4 mm=modelMatrix*instanceMatrix;
  #else
  mat4 mm=modelMatrix;
  #endif
  vec4 c=viewMatrix*mm*vec4(0.,0.,0.,1.);float sx=length(mm[0].xyz),sy=length(mm[1].xyz);
  vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  c.xyz+=vec3(1.,0.,0.)*position.x*sx+up*(position.y+.42)*sy;gl_Position=projectionMatrix*c;}`;
function flameMat(c1, c2) {
  return new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: col(c1) }, b: { value: col(c2) }, k: { value: 1 }, sd: { value: Math.random() * 50 }, uS: { value: 1 } }, vertexShader: FLAME_VS,
    fragmentShader: NOISE + `varying vec2 vUv;uniform float t,k,sd;uniform vec3 a,b;void main(){
      vec2 p=vUv*2.-1.;p.y=clamp(vUv.y,0.,1.);float n=fbm(vec2(p.x*1.8+sd,p.y*2.2-t*2.4));p.x+=(n-.5)*.9*p.y;
      float w=mix(.62,.0,pow(p.y,.85))*(.75+.5*n);float d=smoothstep(w,w*.35,abs(p.x))*smoothstep(0.,.09,p.y)*smoothstep(.98,.8,p.y);
      float core=smoothstep(w*.62,0.,abs(p.x))*smoothstep(.75,.05,p.y);
      vec3 c=mix(a,b,core)*(1.+core*2.2);gl_FragColor=vec4(c*d*k,d*k);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
}

/* ---------- 파티클 ---------- */
/* 주인공 둘레에서는 빛 효과를 옅게 해서 늘 보이게 함. uHW: 화면 자리 x,y, 반지름, 가운데 밝기 */
const HW = { value: new THREE.Vector4(0, 0, 1, 1) };
const heroWin = (m, a) => { m.uniforms.uHW = HW; const s = m.fragmentShader, i = s.lastIndexOf('}'); m.fragmentShader = 'uniform vec4 uHW;\n' + s.slice(0, i) + `gl_FragColor.${a ? 'a' : 'rgb'}*=mix(uHW.w,1.,smoothstep(.3,1.,length((gl_FragCoord.xy-uHW.xy)*vec2(1.,.82))/uHW.z));}`; return m; };
class Parts {
  constructor(n, add) {
    this.n = n; this.c = 0; this.d = [];
    const g = this.g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const at = (nm, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nm, a); return a; };
    this.aP = at('iP', 3); this.aC = at('iC', 4); this.aD = at('iD', 4); this.aV = at('iV', 3);
    g.instanceCount = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: `attribute vec3 iP,iV;attribute vec4 iC,iD;varying vec2 vUv;varying vec4 vC;varying float vT;void main(){vUv=uv;vC=iC;vT=iD.z;
        vec4 mv=viewMatrix*vec4(iP,1.);vec2 q=position.xy;
        if(iD.w>0.){vec3 v=(viewMatrix*vec4(iV,0.)).xyz;float l=length(v.xy);vec2 d=l>.001?v.xy/l:vec2(1.,0.);mv.xy+=d*q.x*iD.x*(1.+l*iD.w)+vec2(-d.y,d.x)*q.y*iD.x;}
        else{float s=sin(iD.y),c=cos(iD.y);mv.xy+=mat2(c,s,-s,c)*q*iD.x;}
        gl_Position=projectionMatrix*mv;}`,
      fragmentShader: NOISE + `varying vec2 vUv;varying vec4 vC;varying float vT;void main(){vec2 p=vUv*2.-1.;float r=length(p),a;
        if(vT<.5)a=pow(max(0.,1.-r),2.2);
        else if(vT<1.5)a=smoothstep(1.,.1,r);
        else if(vT<2.5){float n=fbm(vUv*2.6+vC.rg*9.);a=smoothstep(1.,.15,r+(n-.5)*1.1)*.8;}
        else if(vT<3.5)a=smoothstep(.72,.82,r)*smoothstep(1.,.9,r);
        else if(vT<4.5){vec2 q=abs(p);a=max(0.,1.-(q.x*q.y*26.+r));a=pow(a,1.2)*1.5;}
        else {a=step(abs(p.x)+abs(p.y)*1.6,.95);}
        if(a<.004)discard;gl_FragColor=vec4(vC.rgb,vC.a*a);}`,
      transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending
    }));
    this.m.frustumCulled = false; this.m.renderOrder = add ? 12 : 10;
  }
  add(p) { if (this.d.length >= this.n) this.d[Math.floor(Math.random() * this.n)] = p; else this.d.push(p); }
  tick(dt) {
    const d = this.d, P = this.aP.array, C = this.aC.array, D = this.aD.array, V = this.aV.array; let k = 0;
    for (let i = 0; i < d.length; i++) {
      const p = d[i]; p.t += dt;
      if (p.t >= p.L) { d[i] = d[d.length - 1]; d.pop(); i--; continue; }
      const dr = Math.exp(-p.dr * dt); p.vx *= dr; p.vy = p.vy * dr + p.g * dt; p.vz *= dr;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.fl && p.y < .06) { p.y = .06; p.vy *= -.35; p.vx *= .6; p.vz *= .6; }
      p.r += p.vr * dt;
      const u = p.t / p.L, a = p.a * (p.in ? Math.min(1, u / p.in) : 1) * (1 - Math.pow(u, p.fp || 2)), s = lerp(p.s, p.s2, p.eo ? easeOut(u) : u), j = k * 3, q = k * 4;
      P[j] = p.x; P[j + 1] = p.y; P[j + 2] = p.z; V[j] = p.vx; V[j + 1] = p.vy; V[j + 2] = p.vz;
      C[q] = p.cr; C[q + 1] = p.cg; C[q + 2] = p.cb; C[q + 3] = a; D[q] = s; D[q + 1] = p.r; D[q + 2] = p.ty; D[q + 3] = p.st; k++;
    }
    this.g.instanceCount = k; if (k) for (const a of [this.aP, this.aC, this.aD, this.aV]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = true; }
  }
}

/* ---------- 이펙트 ---------- */
const _c = new Col();
const FX = {
  K: 1,
  init(sc) {
    this.A = new Parts(1600, true); this.N = new Parts(700, false); sc.add(this.A.m, this.N.m); heroWin(this.A.m.material); heroWin(this.N.m.material, 1);
    // 베기 궤적
    const sg = new THREE.PlaneGeometry(1, 1, 44, 3);
    this.sl = []; for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(sg, new THREE.ShaderMaterial({
        uniforms: { p: { value: 0 }, arc: { value: 2 }, r0: { value: .6 }, r1: { value: 3 }, sg: { value: 1 }, c: { value: col(0xffa040) }, c2: { value: col(0xffffff) }, sd: { value: 0 }, k: { value: 1 } },
        vertexShader: `uniform float arc,r0,r1,sg;varying vec2 vUv;void main(){vUv=uv;float a=(uv.x-.5)*arc*sg;float r=mix(r0,r1,uv.y);vec3 q=vec3(sin(a)*r,0.,cos(a)*r);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
        fragmentShader: NOISE + `uniform float p,sd,k;uniform vec3 c,c2;varying vec2 vUv;void main(){
          vec2 u=clamp(vUv,0.,1.);float h=min(p*2.5,1.1);float d=(h-u.x)/.95;if(d<0.||d>1.)discard;
          float th=smoothstep(0.,.2,d)*pow(1.-d,.85);                    // 양 끝이 뾰족한 초승달 두께
          float inn=1.-.74*th;float v=u.y;float body=smoothstep(inn-.02,inn+.1,v)*smoothstep(1.,.975,v);
          float st=.62+.62*vn(vec2(u.x*4.+sd,v*26.+sd));float fade=1.-smoothstep(.36,1.,p);
          float er=smoothstep(p*1.2-.3,p*1.2+.05,vn(vec2(u.x*8.+sd,v*8.))+.32);
          float rim=smoothstep(.86,.97,v)*smoothstep(1.,.985,v);float lead=smoothstep(.34,0.,d)*th*1.6;
          gl_FragColor=vec4((c*body*st*er*(.72+lead*.7)+mix(c,c2,.5)*(rim*1.05+lead*.35)*body*er)*fade*k,1.);}`,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      })); m.visible = false; m.frustumCulled = false; m.renderOrder = 11; m.rotation.order = 'YXZ'; heroWin(m.material); sc.add(m); this.sl.push(m); m.userData = { t: 1, L: 1 };
    }
    // 바닥 고리
    const pg = new THREE.PlaneGeometry(2, 2); pg.rotateX(-PI / 2);
    this.rg = []; for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(pg, new THREE.ShaderMaterial({
        uniforms: { p: { value: 0 }, c: { value: col(0xffffff) }, w: { value: .1 }, k: { value: 1 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: NOISE + `varying vec2 vUv;uniform float p,w,k;uniform vec3 c;void main(){float r=length(vUv);float e=1.-pow(1.-p,3.);float d=r-e*.95;float a=smoothstep(w,0.,abs(d))*step(d,w)+smoothstep(.5,0.,-d)*step(d,0.)*.22;a*=1.-p;float n=.7+.6*vn(vec2(atan(vUv.y,vUv.x)*5.,p*4.));gl_FragColor=vec4(c*a*n*k,1.);}`,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      })); m.visible = false; m.renderOrder = 6; heroWin(m.material); sc.add(m); m.userData = { t: 1, L: 1 }; this.rg.push(m);
    }
    // 경고 표시
    this.tl = []; for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(pg, new THREE.ShaderMaterial({
        uniforms: { ty: { value: 0 }, p: { value: 0 }, sz: { value: new THREE.Vector2(1, 1) }, arc: { value: 1 }, c: { value: col(0xff2b4a) }, a: { value: 1 }, t: { value: 0 } },
        vertexShader: 'varying vec2 vP;uniform vec2 sz;void main(){vP=position.xz*sz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*sz.x,0.,position.z*sz.y,1.);}',
        fragmentShader: `varying vec2 vP;uniform float ty,p,arc,a,t;uniform vec2 sz;uniform vec3 c;void main(){float e,f;
          if(ty<.5){float r=length(vP);float d=sz.x-r;if(d<0.)discard;e=smoothstep(.16,.05,d);f=step(r,sz.x*p);}
          else if(ty<1.5){float d=min(sz.x-abs(vP.x),sz.y-abs(vP.y));e=smoothstep(.14,.04,d);f=step((vP.y+sz.y)/(2.*sz.y),p);}
          else if(ty<2.5){float r=length(vP);float an=abs(atan(vP.x,vP.y));float d=min(sz.x-r,(arc*.5-an)*r);if(d<0.)discard;e=smoothstep(.16,.05,d);f=step(r,sz.x*p);}
          else{float r=length(vP);float d=min(sz.x-r,r-arc);if(d<0.)discard;e=smoothstep(.16,.05,d);f=1.;}
          float s=.5+.5*sin((vP.x+vP.y)*5.-t*7.);
          float al=(.15+.05*s+f*.27+e*.85)*a;gl_FragColor=vec4(c*(.75+e*1.5+f*.5+smoothstep(.85,1.,p)*1.1),al);}`,
        transparent: true, depthWrite: false, blending: THREE.NormalBlending
      })); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; sc.add(m); this.tl.push(m); m.userData = { on: false };
    }
    // 번개
    this.bo = []; for (let i = 0; i < 18; i++) {
      const g = new THREE.BufferGeometry(), N = 15; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3)); const u = new Float32Array(N * 4), ix = [];
      for (let j = 0; j < N; j++) { u[j * 4] = u[j * 4 + 2] = j / (N - 1); u[j * 4 + 1] = 0; u[j * 4 + 3] = 1; if (j) { const a = j * 2; ix.push(a - 2, a - 1, a, a - 1, a + 1, a); } }
      g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(ix);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { c: { value: col(0xffe04d) }, k: { value: 1 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vUv;uniform vec3 c;uniform float k;void main(){float d=abs(vUv.y*2.-1.);float a=smoothstep(1.,.0,d);gl_FragColor=vec4((c*a*1.6+vec3(1.)*smoothstep(.4,0.,d)*2.6)*k,1.);}', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = 13; m.userData = { t: 1, L: .1 }; heroWin(m.material); sc.add(m); this.bo.push(m);
    }
    // 광선
    this.bm = []; const bg = new THREE.PlaneGeometry(1, 1); bg.rotateX(-PI / 2); bg.translate(0, 0, .5);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: { c: { value: col(0xff2b4a) }, k: { value: 1 }, t: { value: 0 }, l: { value: 1 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NOISE + 'varying vec2 vUv;uniform vec3 c;uniform float k,t,l;void main(){float d=abs(vUv.x*2.-1.);float n=vn(vec2(vUv.y*l*1.6+t*16.,vUv.x*4.));float a=smoothstep(1.,.25,d+n*.35);gl_FragColor=vec4((c*a*1.25+vec3(1.,.8,.78)*smoothstep(.34,.05,d+n*.12)*1.7)*k,1.);}', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.visible = false; m.renderOrder = 11; m.frustumCulled = false; m.userData = { on: false }; sc.add(m); this.bm.push(m);
    }
    // 바닥 얼룩
    const dg = new THREE.InstancedBufferGeometry(), dq = new THREE.PlaneGeometry(1, 1); dq.rotateX(-PI / 2); dg.index = dq.index; dg.setAttribute('position', dq.attributes.position); dg.setAttribute('uv', dq.attributes.uv);
    this.dN = 70; this.dI = 0; this.dP = new THREE.InstancedBufferAttribute(new Float32Array(this.dN * 4), 4); this.dC = new THREE.InstancedBufferAttribute(new Float32Array(this.dN * 4), 4); dg.setAttribute('iP', this.dP); dg.setAttribute('iC', this.dC);
    this.dm = new THREE.Mesh(dg, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec4 iP,iC;varying vec2 vUv;varying vec4 vC;varying float vR;void main(){vUv=uv;vC=iC;vR=iP.w;float s=sin(iP.w),c=cos(iP.w);vec2 q=mat2(c,s,-s,c)*position.xz*iP.z;gl_Position=projectionMatrix*viewMatrix*vec4(iP.x+q.x,.045,iP.y+q.y,1.);}', fragmentShader: NOISE + 'varying vec2 vUv;varying vec4 vC;varying float vR;uniform float t;void main(){vec2 p=vUv*2.-1.;float n=fbm(p*2.2+vR*7.);float a=smoothstep(.95,.35,length(p)+(n-.5)*1.1);float age=t-vC.a;float v=1.-abs(fbm(p*3.6+vR*3.)*2.-1.);v=v*v*v;v=v*v*v;float hot=exp(-age*1.1)*v*1.5+exp(-age*7.)*smoothstep(.4,.8,n+.2)*.8;a*=.5*(1.-smoothstep(6.,11.,age))*step(0.,age);gl_FragColor=vec4(vC.rgb*hot*3.+vec3(.022,.016,.018),min(1.,a+a*hot*1.4));}', transparent: true, depthWrite: false }));
    this.dm.frustumCulled = false; this.dm.renderOrder = 2; sc.add(this.dm); this.dC.array.fill(-999);
    // 탄
    const bgx = new THREE.InstancedBufferGeometry(), bq = new THREE.PlaneGeometry(1, 1); bgx.index = bq.index; bgx.setAttribute('position', bq.attributes.position); bgx.setAttribute('uv', bq.attributes.uv);
    this.bN = 420; this.bP = new THREE.InstancedBufferAttribute(new Float32Array(this.bN * 4), 4); this.bC = new THREE.InstancedBufferAttribute(new Float32Array(this.bN * 4), 4); bgx.setAttribute('iP', this.bP); bgx.setAttribute('iC', this.bC); bgx.instanceCount = 0; this.bg = bgx;
    this.bmesh = new THREE.Mesh(bgx, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec4 iP,iC;varying vec2 vUv;varying vec4 vC;void main(){vUv=uv;vC=iC;vec4 mv=viewMatrix*vec4(iP.xyz,1.);mv.xy+=position.xy*iP.w;gl_Position=projectionMatrix*mv;}', fragmentShader: 'varying vec2 vUv;varying vec4 vC;uniform float t;void main(){float r=length(vUv*2.-1.);if(r>1.)discard;float core=smoothstep(.27,.17,r);float ring=smoothstep(.6,.53,r);float edge=smoothstep(.76,.68,r);vec3 c=mix(vC.rgb*mix(1.,.55,smoothstep(.25,.55,r)),vC.rgb*.4+vec3(1.,.85,.75),core);c=mix(vec3(.03,.0,.02),c,ring);float a=max(edge*.8,ring);a=max(a,.0);gl_FragColor=vec4(c,a)+vec4(vC.rgb*.25*(1.-r)*(1.-ring),0.);}', transparent: true, depthWrite: false }));
    this.bmesh.frustumCulled = false; this.bmesh.renderOrder = 14; sc.add(this.bmesh);
  },
  clear() {
    if (G.sim) return;
    this.A.d.length = this.N.d.length = 0; for (const m of this.sl.concat(this.rg, this.bo)) { m.visible = false; m.userData.t = 9; }
    for (const m of this.tl.concat(this.bm)) { m.visible = false; m.userData.on = false; } this.dC.array.fill(-999); this.dC.needsUpdate = true; Num.l.length = 0;
  },
  tick(dt) {
    if (G.sim) return;
    this.A.tick(dt); this.N.tick(dt); { let n = this.A.d.length / 1000; for (const m of this.sl) if (m.visible) n += .05; for (const m of this.bo) if (m.visible) n += .05; for (const m of Wave.pool) if (m.visible) n += .035; this.K = damp(this.K, clamp(1.15 - n * 1.15, .26, 1), 12, dt); }   // 이펙트가 많을수록 하나하나는 어둡게
    for (const m of this.sl) if (m.visible) { const u = m.userData; u.t += dt; if (u.t >= u.L) m.visible = false; else { m.material.uniforms.p.value = u.t / u.L; if (u.f) m.position.set(u.f.x + u.ox, m.position.y, u.f.z + u.oz); } }
    for (const m of this.rg) if (m.visible) { const u = m.userData; u.t += dt; if (u.t >= u.L) m.visible = false; else m.material.uniforms.p.value = u.t / u.L; }
    for (const m of this.bo) if (m.visible) { const u = m.userData; u.t += dt; if (u.t >= u.L) m.visible = false; else m.material.uniforms.k.value = (1 - u.t / u.L) * this.K; }
    for (const m of this.tl) if (m.visible) { const u = m.userData, U = m.material.uniforms; u.t += dt; U.t.value += dt; if (!u.on) { U.a.value -= dt * 7; if (U.a.value <= 0) m.visible = false; } else { U.p.value = sat(u.t / u.d); U.a.value = Math.min(1, u.t * 9); m.position.set(u.x, .07, u.z); m.rotation.y = u.yaw; if (u.t > u.d + (u.hold || 0)) u.on = false; } }
    for (const m of this.bm) if (m.visible) { m.material.uniforms.t.value += dt; if (!m.userData.on) { m.material.uniforms.k.value -= dt * 7; if (m.material.uniforms.k.value <= 0) m.visible = false; } }
    this.dm.material.uniforms.t.value = G.t;
  },
  p(o) {
    if (G.sim) return;
    _c.set(o.c === undefined ? 0xffffff : o.c); const k = (o.k || 1) * (o.n ? 1 : this.K);
    (o.n ? this.N : this.A).add({ x: o.x, y: o.y || 0, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, L: o.L || .5, t: 0, s: o.s || .3, s2: o.s2 === undefined ? 0 : o.s2, r: o.r === undefined ? Math.random() * TAU : o.r, vr: o.vr || 0, g: o.g || 0, dr: o.dr || 0, a: o.a === undefined ? 1 : o.a, ty: o.ty || 0, st: o.st || 0, cr: _c.r * k, cg: _c.g * k, cb: _c.b * k, in: o.in || 0, fp: o.fp, fl: o.fl, eo: o.eo });
  },
  sparks(x, y, z, n, c, spd = 9, dir, spread = TAU, k = 2.4) {
    if (G.sim) return;
    for (let i = 0; i < n; i++) { const a = dir === undefined ? rand(TAU) : dir + rand(-spread, spread) * .5, s = spd * rand(.35, 1.15), u = rand(-.1, .75); this.p({ x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: u * spd * .75, c, k, L: rand(.18, .5), s: rand(.07, .16), s2: .02, ty: 1, st: .13, dr: 3.2, g: -16, fl: 1 }); }
  },
  embers(x, y, z, n, c, r = .5, up = 2, k = 2) { if (G.sim) return; for (let i = 0; i < n; i++) { const a = rand(TAU), q = rand(r); this.p({ x: x + Math.sin(a) * q, y: y + rand(.4), z: z + Math.cos(a) * q, vx: rand(-1, 1), vz: rand(-1, 1), vy: rand(.4, 1) * up, c, k, L: rand(.5, 1.3), s: rand(.06, .15), s2: 0, dr: .8, g: .6, ty: 1 }); } },
  smoke(x, y, z, n, c = 0x15131a, s = 1, spd = 2, a = .7) { if (G.sim) return; for (let i = 0; i < n; i++) { const q = rand(TAU), v = rand(spd); this.p({ n: 1, x: x + Math.sin(q) * s * .3, y: y + rand(s * .5), z: z + Math.cos(q) * s * .3, vx: Math.sin(q) * v, vz: Math.cos(q) * v, vy: rand(.3, 1.4), c, L: rand(.4, .95), s: s * rand(.5, .9), s2: s * rand(1.3, 2.1), ty: 2, vr: rand(-1, 1), dr: 2.6, a, in: .08, eo: 1 }); } },
  glow(x, y, z, s, c, L = .16, k = 2) { this.p({ x, y, z, s, s2: s * 1.5, c, k, L, ty: 0, fp: 1 }); },
  star(x, y, z, s, c, L = .16, k = 2.6) { this.p({ x, y, z, s, s2: s * .4, c, k, L, ty: 4, r: rand(-.4, .4), fp: 1 }); },
  slash(x, y, z, yaw, r0, r1, arc, sign, c, L = .24, o = {}) {
    if (G.sim) return; const m = this.sl.find(m => !m.visible) || this.sl[0], U = m.material.uniforms, u = m.userData;
    m.visible = true; m.position.set(x, y, z); m.rotation.set(o.tilt || 0, yaw, (o.roll || 0)); U.arc.value = arc; U.r0.value = r0; U.r1.value = r1; U.sg.value = sign; U.c.value.set(c); U.c2.value.set(o.c2 || 0xfff3d8); U.p.value = 0; U.sd.value = rand(40); U.k.value = (o.k || 1) * (.25 + .75 * this.K); u.t = 0; u.L = L; u.f = o.follow; if (o.follow) { u.ox = x - o.follow.x; u.oz = z - o.follow.z; }
  },
  ring(x, z, r, c, L = .45, w = .1, k = 2, y = .1) { if (G.sim) return; const m = this.rg.find(m => !m.visible) || this.rg[0], U = m.material.uniforms; m.visible = true; m.position.set(x, y, z); m.scale.set(r, 1, r); U.p.value = 0; U.c.value.set(c); U.w.value = w; U.k.value = Math.min(k, 2.2) * (.2 + .8 * this.K) * Math.min(1, Math.sqrt(9 / r)); m.userData.t = 0; m.userData.L = L; },
  _t(ty, x, z, yaw, a, b, d, arc, hold, c) {
    const h = { x, z, yaw, t: 0, d, on: true, hold, ty, a, b, arc, kill() { this.on = false; } }; if (G.bot) G.bot.tel.push(h); if (G.sim) return h;
    const m = this.tl.find(m => !m.visible); if (!m) return h; h.m = m; const U = m.material.uniforms; m.visible = true; m.userData = h; U.ty.value = ty; U.sz.value.set(a, b); U.arc.value = arc || 0; U.p.value = 0; U.a.value = 0; U.c.value.set(c || 0xff2b4a); m.position.set(x, .07, z); m.rotation.y = yaw; return h;
  },
  tCircle(x, z, r, d, hold, c) { return this._t(0, x, z, 0, r, r, d, 0, hold, c); },
  // 선: (x,z)에서 yaw 방향으로 len만큼. 핸들의 x,z는 중심점
  tLine(x, z, yaw, len, w, d, hold, c) { return this._t(1, x + Math.sin(yaw) * len / 2, z + Math.cos(yaw) * len / 2, yaw, w / 2, len / 2, d, 0, hold, c); },
  tCone(x, z, yaw, r, arc, d, hold) { return this._t(2, x, z, yaw, r, r, d, arc, hold); },
  tRing(x, z, r0, r1, d, hold) { return this._t(3, x, z, 0, r1, r1, d, r0, hold); },
  bolt(x1, y1, z1, x2, y2, z2, c = 0xffe04d, w = .22, L = .16, jag = .5) {
    if (G.sim) return; const m = this.bo.find(m => !m.visible) || this.bo[0], a = m.geometry.attributes.position.array, N = 15, dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, cp = Gfx.cam.position;
    let sx = dy * (cp.z - z1) - dz * (cp.y - y1), sy = dz * (cp.x - x1) - dx * (cp.z - z1), sz = dx * (cp.y - y1) - dy * (cp.x - x1), l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l;
    for (let i = 0; i < N; i++) { const t = i / (N - 1), e = Math.sin(t * PI), j = rand(-jag, jag) * e, h = rand(-jag, jag) * e * .5, ww = w * (.35 + .65 * e); const px = x1 + dx * t + sx * j, py = y1 + dy * t + sy * j + h, pz = z1 + dz * t + sz * j, k = i * 6; a[k] = px - sx * ww; a[k + 1] = py - sy * ww; a[k + 2] = pz - sz * ww; a[k + 3] = px + sx * ww; a[k + 4] = py + sy * ww; a[k + 5] = pz + sz * ww; }
    m.geometry.attributes.position.needsUpdate = true; m.visible = true; m.material.uniforms.c.value.set(c); m.material.uniforms.k.value = this.K; m.userData.t = 0; m.userData.L = L;
  },
  beam() { const bh = G.bot ? { on: true, t: 9, d: 99, ty: 1, x: 0, z: 0, yaw: 0, a: .5, b: 1 } : null; if (bh) G.bot.tel.push(bh); if (G.sim) return { on: true, set(x, y, z, yaw, len, w) { if (bh) { bh.x = x + Math.sin(yaw) * len / 2; bh.z = z + Math.cos(yaw) * len / 2; bh.yaw = yaw; bh.b = len / 2; bh.a = w / 2 + .5; } }, kill() { this.on = false; if (bh) bh.on = false; } }; const m = this.bm.find(m => !m.visible) || this.bm[0], U = m.material.uniforms; m.visible = true; const h = m.userData = { on: true, set(x, y, z, yaw, len, w, c, k = 1) { m.position.set(x, y, z); m.rotation.y = yaw; m.scale.set(w, 1, len); U.c.value.set(c || 0xff2b4a); U.k.value = k; U.l.value = len; }, kill() { this.on = false; } }; U.k.value = 0; return h; },
  decal(x, z, s, c = 0xff6a20) { if (G.sim) return; const i = this.dI; this.dI = (i + 1) % this.dN; _c.set(c); this.dP.array.set([x, z, s, rand(TAU)], i * 4); this.dC.array.set([_c.r, _c.g, _c.b, G.t], i * 4); this.dP.needsUpdate = this.dC.needsUpdate = true; },
  boom(x, z, r, c, o = {}) {      // 폭발 묶음
    if (G.sim) return; const y = o.y || .8, q0 = this.K; if (!Fxb.ok('boom', 6)) { this.glow(x, y, z, r * 1.6, c, .14, .8); return; }
    this.ring(x, z, r * 1.25, c, .5, .09, 1.6); this.glow(x, y, z, r * 2, c, .16, 1); this.star(x, y, z, r * 1.5, 0xfff2d6, .12, 1.5);
    this.sparks(x, y, z, Math.round((10 + r * 5) * q0), c, 6 + r * 3.2); this.embers(x, .3, z, Math.round((6 + r * 4) * q0), c, r * .7, 4); this.smoke(x, .4, z, Math.round((3 + r * 1.5) * (.4 + .6 * q0)), o.sm || 0x1a1518, r * .55, r * 1.6, .55);
    for (let i = 0; i < (5 + r * 2) * (.4 + .6 * q0); i++) { const a = rand(TAU), q = rand(.2, .75) * r; this.p({ x: x + Math.sin(a) * q * .4, y: y * rand(.4, 1.2), z: z + Math.cos(a) * q * .4, vx: Math.sin(a) * q * 4, vz: Math.cos(a) * q * 4, vy: rand(1, 4), c, k: 1.5, L: rand(.2, .42), s: r * rand(.35, .7), s2: r * .1, ty: 2, dr: 5, eo: 1 }); }
    this.decal(x, z, r * 1.7, c); Gfx.shockwave(x, y, z, .012 + r * .005, .55 + r * .1, .4);
    L.add(x, 1.4, z, c, 24 + r * 9, r * 3.2, .3);
  },
  bullets(list) {
    if (G.sim) return; const P = this.bP.array, C = this.bC.array; let k = 0;
    for (const b of list) { if (k >= this.bN) break; const i = k * 4; P[i] = b.x; P[i + 1] = b.y; P[i + 2] = b.z; P[i + 3] = b.vs || b.r * 3.4; _c.set(b.c); C[i] = _c.r; C[i + 1] = _c.g; C[i + 2] = _c.b; C[i + 3] = 1; k++; }
    this.bg.instanceCount = k; this.bP.needsUpdate = this.bC.needsUpdate = true;
  }
};
/* 순간 조명 */
const L = {
  l: [], add(x, y, z, c, i, r, T) { if (G.sim) return; this.l.push({ x, y, z, c, i: i * (.3 + .7 * FX.K), r, T, t: 0 }); },
  tick(dt) { for (let k = this.l.length - 1; k >= 0; k--) { const a = this.l[k]; a.t += dt; if (a.t >= a.T) { this.l.splice(k, 1); continue; } const u = 1 - a.t / a.T; Gfx.light(a.x, a.y, a.z, a.c, a.i * u * u, a.r, 1.2); } }
};
/* 피해 숫자 (2D 캔버스) */
const Num = {
  l: [],
  /* 피해 숫자는 글자마다 한 번만 그려 두고 그림으로 찍음 (테두리 글자를 매 프레임 새로 그리는 게 제일 비쌌음) */
  at: null, m: new Map(), S: 40, W: 44, H: 52,
  cell(ch, cl) {
    const k = ch + (cl || ''); let g = this.m.get(k); if (g) return g; const S = this.S, W = this.W, H = this.H;
    if (!this.at) { const v = this.at = document.createElement('canvas'); v.width = W * 23; v.height = H * 19; this.x = v.getContext('2d'); if (document.fonts) document.fonts.addEventListener('loadingdone', () => this.wipe()); }
    if (this.m.size >= 23 * 19) this.wipe(); const i = this.m.size, X = i % 23 * W, Y = Math.floor(i / 23) * H, x = this.x; x.font = `700 ${S}px 'IBM Plex Sans KR',sans-serif`; x.lineJoin = 'round'; x.textAlign = 'center'; const w = x.measureText(ch).width;
    if (cl) { x.fillStyle = cl; x.fillText(ch, X + W / 2, Y + 40); } else { x.lineWidth = S * .2; x.strokeStyle = '#140a08'; x.strokeText(ch, X + W / 2, Y + 40); } g = { X, Y, w }; this.m.set(k, g); return g;
  },
  wipe() { this.m.clear(); if (this.at) this.x.clearRect(0, 0, this.at.width, this.at.height); },
  draw(c, t, cl, px, py, s) {
    if (!/^[0-9.]+만?$/.test(t)) return false; const q = s / this.S, W = this.W, H = this.H; let w = 0; for (const ch of t) { this.cell(ch); w += this.cell(ch, cl).w; }
    for (const col2 of ['', cl]) { let x = px - w * q / 2; for (const ch of t) { const g = this.cell(ch, col2); c.drawImage(this.at, g.X, g.Y, W, H, x + (g.w - W) / 2 * q, py - 40 * q, W * q, H * q); x += g.w * q; } } return true;
  },
  add(x, y, z, txt, c = '#fff', s = 17, big = 0) { if (G.sim || !Save.d.set.dmgNum && !big) return; if (this.l.length > 70) this.l.shift(); const o = { x: x + rand(-.35, .35), y, z, txt: String(txt), c, s, big, t: 0, L: big ? 1.1 : .62, vx: rand(-.8, .8) }; this.l.push(o); return o; },
  f(n) { return n >= 10000 ? (n / 10000).toFixed(n >= 1e5 ? 0 : 1).replace('.0', '') + '만' : String(n); },
  /* 같은 적에게 연달아 들어간 피해는 숫자 하나로 합침 */
  hit(e, d, o, crit, main, big) {
    const n = Math.max(1, Math.round(d)), q = e.nm; if (q && !q.off && q.t < .4) { q.v += n; q.cr = q.cr || crit; q.txt = this.f(q.v); q.t = Math.min(q.t, .07); q.s = Math.min(q.cr ? 32 : 25, q.s + .7); if (q.cr) q.c = '#ffe27a'; return; }
    let k = 0; for (const p of this.l) if (!p.big) k++; if (big ? !Fxb.ok('numB', 6) || k > 34 : k >= (crit ? 13 : o.dot ? 3 : main ? 11 : 6) || !Fxb.ok('num', 2)) return;
    const p = this.add(e.x, e.D.h * e.sc + .2, e.z, this.f(n), crit ? '#ffe27a' : o.c ? '#' + new Col(o.c).getHexString() : '#ffffff', (o.dot ? 13 : crit ? 24 : o.heavy ? 19 : 16) + Math.min(6, d / 90)); if (p) { p.v = n; p.cr = crit; e.nm = p; }
  }
};
