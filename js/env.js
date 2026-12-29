/* 재질과 빛: 층마다 다른 하늘(HDRI) 반사, 거칠기 맵과 물기, 화면 공간 AO */
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getAmbientLightIrradiance( ambientLightColor )', 'vec3( 0.0 )'); // 주변광 값은 반사 세기를 넘기는 통로로 씀
THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', 'iblIrradiance += getIBLIrradiance( geometryNormal ) * ambientLightColor * .3;').replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', 'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * ambientLightColor;');
const Env = {
  c: {}, W: 256, H: 128, K: [1, 1, .9, .85, 1, 1, .5, 1, .65],
  n(x, y) { const i = Math.floor(x), j = Math.floor(y), h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }; let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); },
  f(x, y) { return this.n(x, y) * .5 + this.n(x * 2.1 + 5, y * 2.1 + 3) * .3 + this.n(x * 4.3 + 9, y * 4.3 + 1) * .2; },
  /* 방향 하나의 밝기. 카메라가 위에서 내려다봐서 바닥에는 뒤쪽 위(-z, 높이 35~75도) 하늘이 비친다 */
  ray(b, B, x, y, z, o) {
    const q = this.q, up = Math.max(0, y), st = sstep(0, .75, up), add = (c, k) => { o[0] += c.r * k; o[1] += c.g * k; o[2] += c.b * k; }; o[0] = o[1] = o[2] = 0;
    if (y < 0) add(q.fl, .16 * (1 + y * .6)); else { add(q.mist, .55 * (1 - st)); add(q.fog, 1.1 * st); }
    const az = Math.atan2(x, -z), pl = up > .05 ? [x / up, z / up] : [9, 9], p0 = pl[0], p1 = pl[1];
    if (y > .02 && y < .5 && b < 3) { const w = Math.abs(((az * 5 / PI) % 1 + 1) % 1 - .5), h = (y - .1) / .32; if (w < .17 && h > 0 && h < 1 - w * w * 9 && Math.abs(w) > .012 && Math.abs(h - .5) > .03) add(q.win, 3.2); }
    if (b === 0) { if (up > .3) { const gx = Math.abs((p0 * 2.2 % 1 + 1) % 1 - .5), gz = Math.abs((p1 * 2.2 % 1 + 1) % 1 - .5), k = gx < .44 && gz < .44 ? .55 + .9 * this.f(p0 * 3, p1 * 3) : .04; add(q.win, k * 2.6); } }
    else if (b === 1) { const d = hyp(x, y - .82, (z + .57) * 1), r = d / .3; if (r < 1) add(q.lamp, r > .84 ? 7 : Math.abs(x) < .018 && y > .8 ? 6 : Math.abs((Math.atan2(x, y - .82) * 6 / PI % 1 + 1) % 1 - .5) < .09 && r > .62 ? 5 : 1.3); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, e = hyp(x - Math.sin(a) * .8, y - .55, z + Math.cos(a) * .8); if (e < .09) add(q.lamp, 11); } }
    else if (b === 2 || b === 6) { const d = hyp(x - .16, y - .8, z + .57), e = hyp(x - .24, y - .84, z + .52); if (d < .15 && (b === 6 || e > .13)) add(q.win, 15); else if (d < .3) add(q.win, .9 * (1 - (d - .15) / .15)); if (up > .1) { const s = this.n(p0 * 26, p1 * 26); if (s > .93) add(q.win, (s - .93) * 130); add(q.rim, Math.max(0, this.f(p0 * 1.6 + 4, p1 * 1.6) - .45) * 3.4); } if (b === 6 && up > .05) add(q.mist, sstep(.5, .7, this.f(p0 * 1.1, p1 * 1.1 + 8)) * 1.6); }
    else if (b < 6) { const k = b === 3 ? 4.2 : b === 4 ? 2.6 : .5; if (up > .12) { const w = this.f(p0 * 2.4, p1 * 2.4), v = 1 - Math.abs(this.f(p0 * 3.2 + w * 1.6, p1 * 3.2 - w) * 2 - 1); add(q.win, Math.pow(v, 9) * k * 3 + sstep(.4, 1, up) * k * .28); } if (b === 5) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .25 + (i % 4) * .17, e = hyp(x - Math.sin(a) * r, y - .8 + r * .3, z + .4 + Math.cos(a) * r * .5); if (e < .07) add(i % 2 ? q.glow : q.rim, 9); } }
    else if (b === 7) { if (up > .03) { const c = this.f(p0 * 1.3 + 2, p1 * 1.3); add(q.mist, sstep(.35, .75, c) * 1.5); add(q.win, sstep(.62, .7, c) * 1.6); } for (let i = 0; i < 7; i++) { const a = i * .9, e = hyp(x - Math.sin(a) * .7, y - .62, z + Math.cos(a) * .7); if (e < .07) add(q.lamp, 10); } }
    else { const d = hyp(x + .25, y - .45, z + .86); if (d < .16) add(q.lamp, 16); else add(q.lamp, 1.8 * Math.max(0, 1 - d / 1.1)); if (up > .05) add(q.mist, sstep(.42, .68, this.f(p0 * 1.2 + 6, p1 * 1.2)) * 1.7); }
  },
  get(b) {
    if (this.c[b]) return this.c[b]; const B = BIOMES[b], C = h => new Col(h), W = this.W, H = this.H, d = new Uint16Array(W * H * 4), o = [0, 0, 0], hf = THREE.DataUtils.toHalfFloat; this.q = { fl: C(B.floor[0]), mist: C(B.mist), fog: C(B.fog), win: C(B.win || B.lamp), lamp: C(B.lamp), rim: C(B.rim), glow: C(B.glow) };
    for (let j = 0; j < H; j++) { const e = ((j + .5) / H - .5) * PI, y = Math.sin(e), r = Math.cos(e); for (let i = 0; i < W; i++) { const a = ((i + .5) / W - .5) * TAU; this.ray(b, B, Math.cos(a) * r, y, Math.sin(a) * r, o); const k = (j * W + i) * 4; d[k] = hf(Math.min(60, o[0])); d[k + 1] = hf(Math.min(60, o[1])); d[k + 2] = hf(Math.min(60, o[2])); d[k + 3] = hf(1); } }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; if (!this.pm) this.pm = new THREE.PMREMGenerator(Gfx.r); const rt = this.pm.fromEquirectangular(t); t.dispose(); return this.c[b] = rt.texture;
  },
  set(b) { if (G.sim || !Gfx.ready) return; Gfx.scene.environment = this.get(b); },
  /* 바닥 무늬용 노이즈: 셰이더에서 매번 계산하는 대신 16칸마다 반복되는 그림으로 구워 둠 (r은 fbm, g는 한 겹) */
  NZ: 'uniform sampler2D uNz;\nfloat h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat fbm(vec2 p){return texture2D(uNz,p*.0625).r;}\nfloat vn(vec2 p){return texture2D(uNz,p*.0625).g;}\n',
  nz() {
    if (this._nz) return this._nz; const N = 512, d = new Uint16Array(N * N * 2), hf = THREE.DataUtils.toHalfFloat, L = [1, 2, 4, 8].map((f, k) => { const n = 16 * f, a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) { const v = Math.sin((i % n) * 127.1 + (i / n | 0) * 311.7 + k * 74.7) * 43758.5453; a[i] = v - Math.floor(v); } return [n, a]; });
    const at = ([n, a], x, y) => { const i = Math.floor(x), j = Math.floor(y), i1 = (i + 1) % n, j1 = (j + 1) % n; let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(a[j * n + i], a[j * n + i1], u), lerp(a[j1 * n + i], a[j1 * n + i1], u), v); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * 16, v = y / N * 16, a = at(L[0], u, v), i = (y * N + x) * 2; d[i] = hf(a * .5 + at(L[1], u * 2, v * 2) * .25 + at(L[2], u * 4, v * 4) * .125 + at(L[3], u * 8, v * 8) * .0625); d[i + 1] = hf(a); }
    const t = new THREE.DataTexture(d, N, N, THREE.RGFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return this._nz = { value: t };
  },
  /* 바닥 물기: [웅덩이 기준(낮을수록 많음), 마른 데 거칠기 배수, 젖은 데 어두워짐] */
  WET: [[.56, 1, .5], [.6, .85, .45], [.63, .7, .14], [.5, .9, .4], [.5, .95, .5], [.55, .8, .45], [.64, .85, .07], [.52, .95, .45], [.61, .85, .1]],
  wet(s, b) {
    const w = this.WET[b]; s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float wH=texelRoughness.r,wN=fbm(vFogW.xz*.31+${(b * 7.3 + 1.7).toFixed(1)});float wet=smoothstep(${(w[0]).toFixed(3)},${(w[0] + .1).toFixed(3)},wN+(.5-wH)*.05);
      roughnessFactor=clamp(roughnessFactor*mix(${(w[1] * .62).toFixed(3)},${(w[1] * 1.1).toFixed(3)},smoothstep(.2,.75,vn(vFogW.xz*.55+4.)*.88+wH*.12)),.05,1.);
      roughnessFactor=mix(roughnessFactor,.09,wet);diffuseColor.rgb*=1.-${w[2].toFixed(2)}*wet;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n      normal=normalize(mix(normal,nonPerturbedNormal,wet*.96));');
  }
};
const sstep = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- AO ---------- */
const AO = {
  on: true, k: 1,
  init(mk) {
    const n = () => ({ value: null }), v2 = () => ({ value: new THREE.Vector2() });
    this.m = mk({ d: n(), px: v2(), nf: v2(), p: v2(), yr: { value: new THREE.Vector4() }, up: { value: new V3() } }, `
      varying vec2 vUv;uniform sampler2D d;uniform vec2 px,nf,p;uniform vec4 yr;uniform vec3 up;
      float Z(vec2 u){return nf.x*nf.y/((nf.y-nf.x)*texture2D(d,u).r-nf.y);}
      vec3 P(vec2 u){float z=Z(u);return vec3((u*2.-1.)/p*-z,z);}
      void main(){
        if(texture2D(d,vUv).r>.99999){gl_FragColor=vec4(1.,-200.,0.,1.);return;}
        vec3 c=P(vUv),a=P(vUv+vec2(px.x*2.,0.))-c,b=c-P(vUv-vec2(px.x*2.,0.)),e=P(vUv+vec2(0.,px.y*2.))-c,f=c-P(vUv-vec2(0.,px.y*2.));
        vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(e.z)<abs(f.z)?e:f);n/=max(length(n),1e-7);
        float wy=dot(yr,vec4(c,1.));if(abs(wy)<.16){n=up;c-=up*wy;} /* 바닥 타일 틈은 평평한 것으로 봄 */
        const float R=1.15;float r=min(.16,R*p.y*.5/-c.z);vec2 q=mod(floor(gl_FragCoord.xy),4.);float t=(mod(q.x*5.+q.y*7.+floor(q.y*.5)*3.,16.)+.5)/16.;float o=0.;
        for(int i=0;i<12;i++){float s=(float(i)+t)/12.;float g=float(i)*2.39996+t*6.2831;vec3 v=P(vUv+vec2(cos(g)*p.x/p.y,sin(g))*r*(s*.92+.03))-c;float l=dot(v,v);o+=max(0.,dot(v,n)-.09)/(l+.04)*max(0.,1.-l/(R*R*1.4));}
        gl_FragColor=vec4(pow(clamp(1.-o/12.*2.4,0.,1.),1.25),c.z,0.,1.);}`);
    this.b = mk({ t: n(), px: v2() }, `
      varying vec2 vUv;uniform sampler2D t;uniform vec2 px;
      void main(){vec4 c=texture2D(t,vUv);float s=c.r*1.2,w=1.2;for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=texture2D(t,vUv+px*float(i));float k=max(0.,1.-abs(q.g-c.g)*1.6);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
  },
  size(w, h) { for (const r of this.rt || []) r.dispose(); const W = Math.max(2, w >> 1), H = Math.max(2, h >> 1); this.rt = [0, 1].map(() => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false })); },
  run() {
    const U = Gfx.U, on = this.on && Gfx.q > 0 && G.mode !== 'cut' && !!Gfx.main.depthTexture; U.aok.value = on ? this.k : 0; if (!on) return;
    const c = Gfx.cam, m = this.m.uniforms, [a, b] = this.rt; m.d.value = Gfx.main.depthTexture; m.px.value.set(1 / Gfx.rw, 1 / Gfx.rh); m.nf.value.set(c.near, c.far); m.p.value.set(c.projectionMatrix.elements[0], c.projectionMatrix.elements[5]); const e = c.matrixWorld.elements, f = c.matrixWorldInverse.elements; m.yr.value.set(e[1], e[5], e[9], e[13]); m.up.value.set(f[4], f[5], f[6]); Gfx.pass(this.m, a);
    this.b.uniforms.t.value = a.texture; this.b.uniforms.px.value.set(1 / a.width, 0); Gfx.pass(this.b, b); this.b.uniforms.t.value = b.texture; this.b.uniforms.px.value.set(0, 1 / a.height); Gfx.pass(this.b, a); U.ao.value = a.texture;
  }
};
