'use strict';
/* 새 방 목표 둘: 바닥 밝히기, 수레 밀기 */
(() => {
  ICON.tile = 'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8zM14.800 14.800v4.400h4.400v-4.400z';
  ICON.cart = 'M12 1.200l4.600 2.600v1.200H7.400V3.800zM8.400 6h7.200v5.200H8.400zM3.500 12.200h17l-1.500 5.600H5zM7.800 18.800a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800zM16.200 18.800a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800z';
  OBJ.paint = { n: '바닥 밝히기', t: '바닥 밝히기', s: '돌아다닌 자리와 적을 쓰러뜨린 자리가 밝아진다', ic: 'tile', h: '밝힌 바닥' };
  OBJ.cart = { n: '수레 밀기', t: '수레 밀기', s: '수레 곁에 있으면 굴러가고 수레를 때리면 더 빨리 간다', ic: 'cart', u: '가로등', h: '켠 가로등' };
})();

SFX.tile = (s, k) => { const P5 = [0, 2, 4, 7, 9], n = Math.floor(k), f = 392 * Math.pow(2, (P5[n % 5] + 12 * Math.floor(n / 5)) / 12); s.tone({ f, t: .22, v: .05, w: 'triangle', r: 1 }); s.tone({ f: f * 3, t: .05, v: .012 }); }; SFX.tile.gap = .07;
SFX.roll = (s, k, r) => { s.noise({ f: 210 * r, f2: 150, t: .16, v: .16 * k, q: 1.2 }); s.tone({ f: 640 * r, f2: 600, t: .05, v: .025 * k, w: 'triangle' }); }; SFX.roll.gap = .1;

/* ---------- 바닥 밝히기 ---------- */
const Paint = {
  on: false, n: 0, c: 0, goal: .7,
  init() {
    const N = W.w * W.h; this.on = true; this.l = new Uint8Array(N); this.a = new Float32Array(N); this.v = new Float32Array(N); this.p = new Float32Array(N); this.ix = []; this.n = this.c = 0; this.wv = null; this.m = null; this.sn = 0; this.miles = 0;
    for (let j = 0; j < W.h; j++) for (let i = 0; i < W.w; i++) if (W.at(i, j) === 1) this.ix.push(j * W.w + i); this.n = this.ix.length; this.goal = Run.n < 3 ? .7 : .8; if (!G.sim) this.mesh();
  },
  mesh() {
    const g = geo('ptile', () => { const q = new THREE.PlaneGeometry(1.94, 1.94); q.rotateX(-PI / 2); return q; }).clone(), m = this.m = new THREE.InstancedMesh(g, this.mat || (this.mat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec2 iL;varying vec2 u;varying vec2 vL;varying vec2 w;void main(){u=uv*2.-1.;vL=iL;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: NOISE + `varying vec2 u,vL,w;uniform float t;void main(){if(vL.x<.004)discard;vec2 q=abs(u);float b=max(q.x,q.y),r=length(max(q-.8,0.))/.2;float k=1.-smoothstep(.84,1.,max(b-.02,r*.98));
        float e=smoothstep(vL.x*1.15,vL.x*1.15-.12,b);float rim=smoothstep(.72,.9,b)*k;float n=vn(w*1.1+vec2(t*.25,-t*.18));
        vec3 c=mix(vec3(1.,.36,.03),vec3(1.,.70,.16),.3+.7*n)*(.86+.62*rim+.14*sin(t*2.+w.x*.6+w.y*.4));c+=vec3(1.,.9,.62)*vL.y*1.5;
        gl_FragColor=vec4(c,(.66+.26*rim+.3*vL.y)*k*e);}`, transparent: true, depthWrite: false })), this.n), E = new THREE.Matrix4();
    this.ix.forEach((k, i) => { E.makeTranslation(W.cx(k % W.w), .036, W.cz(Math.floor(k / W.w))); m.setMatrixAt(i, E); }); this.iL = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 2), 2); this.iL.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iL', this.iL); m.frustumCulled = false; m.renderOrder = 2; m.userData.own = 1; W.grp.add(m);
  },
  lit(k, pop = 1) { if (this.l[k]) { this.a[k] = Math.max(0, this.a[k] - .5); return false; } this.l[k] = 1; this.a[k] = 0; this.c++; this.p[k] = pop; return true; },
  /* 둥근 자리를 밝힘 */
  at(x, z, r) {
    if (!this.on) return 0; let n = 0; const i0 = W.ci(x - r), i1 = W.ci(x + r), j0 = W.cj(z - r), j1 = W.cj(z + r); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (W.at(i, j) === 1 && (hyp(W.cx(i) - x, W.cz(j) - z) < r || (i === W.ci(x) && j === W.cj(z))) && this.lit(j * W.w + i)) n++;
    if (n && !G.sim) { this.sn = Math.min(12, this.sn + n * .5); if (Fxb.ok('ptile', 1)) Snd.p('tile', this.sn); } return n;
  },
  kill(e) { if (this.on) this.at(e.x, e.z, e.mob ? .8 : 3.2); },
  prog() { return Math.min(1, this.c / Math.max(1, this.n) / this.goal); },
  tick(dt) {
    if (!this.on) return; this.sn = Math.max(0, this.sn - dt * 6); if (Run.st === 'fight') G.lightTo = .02 + this.prog() * .55;
    if (Run.st === 'fight') {
      if (!P.dead) this.at(P.x, P.z, Ride.on ? 2.3 : 1.42 * Math.min(1.7, P.sz)); const f = .15 + Math.min(.1, Run.n * .007);
      for (const e of En.l) { if (e.dead || e.born > 0 || e.frz > 0 || e.stun > 0 || e.D.stat || e.D.fly || e.type === 'gold') continue; const i = W.ci(e.x), j = W.cj(e.z); if (W.at(i, j) !== 1) continue; const k = j * W.w + i; if (!this.l[k]) continue; this.a[k] += dt * (e.mob ? f : f * 4); if (this.a[k] >= 1) { this.l[k] = 0; this.a[k] = 0; this.c--; if (!G.sim && Fxb.ok('poff', 3)) FX.smoke(W.cx(i), .1, W.cz(j), 1, 0x2a2430, .8, 1, .4); } }
      const m = Math.floor(this.c / this.n / this.goal * 4); if (m > this.miles && m < 4) { this.miles = m; if (!G.sim) { Num.add(P.x, 3.6, P.z, `${Math.round(m * this.goal * 25)}%`, Guide.C, 30, 1); Snd.p('brazier'); } }
    } else if (!this.wv) this.wv = { x: P.x, z: P.z, r: 0 };
    if (this.wv) { this.wv.r += dt * 26; for (const k of this.ix) if (!this.l[k] && hyp(W.cx(k % W.w) - this.wv.x, W.cz(Math.floor(k / W.w)) - this.wv.z) < this.wv.r) this.lit(k); }
  },
  vis(dt) {
    if (!this.m || !this.m.parent) return; this.mat.uniforms.t.value = G.t % 200; const A = this.iL.array; for (let i = 0; i < this.n; i++) { const k = this.ix[i]; this.v[k] = damp(this.v[k], this.l[k] ? 1 - this.a[k] * .35 : 0, this.l[k] ? 13 : 8, dt); this.p[k] = Math.max(0, this.p[k] - dt * 2.6); A[i * 2] = this.v[k]; A[i * 2 + 1] = this.p[k] * this.p[k]; } this.iL.needsUpdate = true;
  },
  /* 가장 가까운 어두운 무리 */
  dark() {
    if (this.dT > G.t && this.dP && G.t > 0) return this.dP; this.dT = G.t + .4; let b = null, bs = 1e9; const L = (i, j) => W.at(i, j) === 1 && !this.l[j * W.w + i] ? 1 : 0;
    for (const k of this.ix) { if (this.l[k]) continue; const i = k % W.w, j = Math.floor(k / W.w), x = W.cx(i), z = W.cz(j), c = L(i - 1, j) + L(i + 1, j) + L(i, j - 1) + L(i, j + 1) + L(i - 1, j - 1) + L(i + 1, j + 1) + L(i + 1, j - 1) + L(i - 1, j + 1); if (c < 3) continue; const d = hyp(x - P.x, z - P.z) - c * 1.1; if (d < bs) { bs = d; b = { x, z }; } } return this.dP = b;
  }
};

/* ---------- 수레 밀기 ---------- */
const Cart = {
  on: false, k: 0, s: 0, len: 1, R: 4.8,
  /* 벽과 기둥에서 떨어져서 가는 길 */
  route(a, b) {
    const w = W.w, h = W.h, N = w * h, D = new Float32Array(N).fill(1e9), Pv = new Int32Array(N).fill(-1), s = W.cj(a.z) * w + W.ci(a.x), e = W.cj(b.z) * w + W.ci(b.x), q = new Set([s]); D[s] = 0;
    const cost = (i, j) => { let c = 1; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const v = W.at(i + x, j + y); if (v !== 1) c += v === 2 ? 5 : 1.6; } return c; };
    while (q.size) { let u = -1, bd = 1e9; for (const k of q) if (D[k] < bd) { bd = D[k]; u = k; } q.delete(u); if (u === e) break; const i = u % w, j = (u - i) / w; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const I = i + x, J = j + y; if (W.at(I, J) !== 1 || (x && y && (W.at(I, j) !== 1 || W.at(i, J) !== 1))) continue; const k = J * w + I, d = D[u] + cost(I, J) * (x && y ? 1.42 : 1); if (d < D[k]) { D[k] = d; Pv[k] = u; q.add(k); } } }
    const o = []; for (let k = e; k >= 0; k = Pv[k]) o.push([W.cx(k % w), W.cz(Math.floor(k / w))]); return o.reverse();
  },
  init() {
    const ok = (i, j) => W.at(i, j) === 1 && W.free(W.cx(i), W.cz(j), 1.3), C = []; for (let j = 2; j < W.h - 2; j++) for (let i = 2; i < W.w - 2; i++) if (ok(i, j)) C.push([W.cx(i), W.cz(j)]); const pk = f => C.reduce((b, c) => { const v = f(c); return v > b[0] ? [v, c] : b; }, [-1e9, [0, 0]])[1], sd = chance(.5) ? 1 : -1, hw = W.w - 6, hh = W.h - 6;
    const A = { x: W.entry.x, z: W.entry.z - 4 }, a = pk(c => -Math.abs(c[0] - A.x) - Math.abs(c[1] - A.z)), b = pk(c => c[0] * sd - Math.abs(c[1] - hh * .28) * .9 + rand(1.5)), d = pk(c => -c[0] * sd - Math.abs(c[1] + hh * .18) * .9 + rand(1.5)), z1 = W.cz(W.topJ) + 4, ex = W.topRow.length / 6 * 2 * (chance(.5) ? 1 : -1), e = pk(c => -Math.abs(c[0] - ex) - Math.abs(c[1] - z1) * 1.4), o = q => ({ x: q[0], z: q[1] });
    let p = []; [[a, b], [b, d], [d, e]].forEach(([u, v], i) => { const r = this.route(o(u), o(v)); p = p.concat(i ? r.slice(1) : r); }); for (let n = 0; n < 3; n++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1]; q.push([lerp(x0, x1, .25), lerp(y0, y1, .25)], [lerp(x0, x1, .75), lerp(y0, y1, .75)]); } q.push(p[p.length - 1]); p = q; }
    this.L = [0]; for (let i = 1; i < p.length; i++) this.L.push(this.L[i - 1] + hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.p = p; this.len = this.L[p.length - 1] || 1; Object.assign(this, { on: true, s: 0, v: 0, b: 0, k: 0, near: false, wh: 0, hz: 0, sw: 0, done: false, idle: 0, sol: { x: 0, z: 0, r: 1.05, k: 'cart' }, hitT: 0, g: null }); this.v0 = clamp(this.len / 34, 1, 1.9);
    this.pos(); W.solids.push(this.sol); this.st = [1 / 3, 2 / 3, 1].map(u => { const q = this.at(u * this.len), nx = Math.cos(q.yaw), nz = -Math.sin(q.yaw); let r = null; for (const f of [2.3, -2.3, 2.9, -2.9]) { const x = q.x + nx * f, z = q.z + nz * f; if (W.open(x, z) && W.free(x, z, 1)) { r = { x, z }; break; } } r = r || { x: q.x + nx * 2.3, z: q.z + nz * 2.3 }; return { x: r.x, z: r.z, r: 3, p: 0, on: false, s: u * this.len }; });
    for (const z of this.st) W.solids.push({ x: z.x, z: z.z, r: .4, k: 'lamp' }); if (!G.sim) { this.mesh(); for (const m of W.rails || []) if (m) m.visible = false; }
  },
  at(s) { const L = this.L, p = this.p; s = clamp(s, 0, this.len); let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= s) a = m; else b = m; } const u = (s - L[a]) / Math.max(1e-4, L[b] - L[a]), x = lerp(p[a][0], p[b][0], u), z = lerp(p[a][1], p[b][1], u); return { x, z, yaw: Math.atan2(p[b][0] - p[a][0], p[b][1] - p[a][1]) }; },
  pos() { const q = this.at(this.s), f = this.at(Math.min(this.len, this.s + .9)), r = this.at(Math.max(0, this.s - .9)); this.x = q.x; this.z = q.z; this.yaw = this.s > .1 && this.s < this.len - .1 ? Math.atan2(f.x - r.x, f.z - r.z) : q.yaw; this.sol.x = q.x; this.sol.z = q.z; },
  prog() { return this.s / this.len; },
  /* 때리면 튀어 나감 */
  tryHit(inA, yaw, heavy) { if (!this.on || this.done || Run.st !== 'fight' || !inA(this.x, this.z, 1.2)) return; this.shove(heavy ? 1.5 : .8, this.x - Math.sin(yaw) * .9, this.z - Math.cos(yaw) * .9); },
  shove(k, x, z) { if (this.hitT > G.t) return; this.hitT = G.t + .12; this.b = Math.min(3.2, this.b + k); this.sw = 1; this.idle = 0; if (!G.sim) { Snd.p('hit', .8); FX.sparks(x, 1.1, z, 9, 0xffd080, 8); FX.star(x, 1.2, z, 1, 0xffe0a0, .1); shake(.08); } },
  tick(dt) {
    if (!this.on) return; const fight = Run.st === 'fight'; this.near = !P.dead && hyp(P.x - this.x, P.z - this.z) < this.R; if (this.sw > 0) this.sw = Math.max(0, this.sw - dt * 2.2);
    if (fight && !this.done) {
      const f = this.at(Math.min(this.len, this.s + 1.6)); let bl = 0; for (const e of near(f.x, f.z, 1.5)) if (!e.dead && !(e.born > 0)) bl += e.mob ? 1 : 3; this.bl = bl;
      for (const p of Pj) if (p.src === 'atk' && !p.hit.has(this) && hyp(p.x - this.x, p.z - this.z) < 1.2 + p.r) { p.hit.add(this); this.shove(p.heavy ? 1.2 : .55, p.x, p.z); if (!p.pierce) p.L = 0; }
      this.b = Math.max(0, this.b - dt * (1.1 + this.b * .5)); const want = this.near ? this.v0 * (1 - Math.min(.6, bl * .07)) + this.b : this.b * .5; this.v = damp(this.v, want, want > this.v ? 7 : 4, dt); if (this.v < .02) this.v = 0; this.s = Math.min(this.len, this.s + this.v * dt); this.wh += this.v * dt; this.idle = this.v > .2 ? 0 : this.idle + dt; this.pos();
      /* 치이면 깔림 */
      this.hz -= dt; if (this.hz <= 0 && this.v > .4) { this.hz = .22; const s = Math.sin(this.yaw), c = Math.cos(this.yaw); for (const e of near(this.x + s * .7, this.z + c * .7, 1.25)) { if (e.dead || e.born > 0) continue; const sd = (e.x - this.x) * c - (e.z - this.z) * s < 0 ? -1 : 1, h = .5 + this.v * .4; hitEnemy(e, 15 * mobHp() * h, { np: 1, raw: 1, heavy: this.v > 1.6 ? 1 : 0, sid: 'braz', kx: c * sd * 11 + s * 5, kz: -s * sd * 11 + c * 5, c: 0xffc060 }); } }
      while (this.k < 3 && this.s >= this.st[this.k].s - .05) this.light(this.st[this.k++]);
      if (this.k >= 3) { this.done = true; this.sol.r = .8; if (G.sim) W.solids.splice(W.solids.indexOf(this.sol), 1); if (!G.sim) { FX.boom(this.x, this.z, 6, 0xffa040, { y: 2 }); for (let i = 0; i < 5; i++) Ob.after(i * .16, () => { FX.sparks(this.x, 4 + i * .5, this.z, 26, pick([0xffd050, 0xff8a40, 0xfff0c0]), 13); Snd.p('boom', .6); }); } }
    }
  },
  light(z) {
    z.on = true; z.p = 1; Snd.p('brazier'); Snd.p('boom'); shake(.5); FX.boom(z.x, z.z, 5, 0xff8a2a, { y: 1.2 }); FX.ring(z.x, z.z, 10, 0xffc060, .7, .1, 3); healP(P.maxHp * .08, true);
    aoe(z.x, z.z, 8.5, e => { const q = yawOf(e.x - z.x, e.z - z.z); hitEnemy(e, 46 * mobHp(), { np: 1, raw: 1, heavy: 1, sid: 'braz', kx: Math.sin(q) * 17, kz: Math.cos(q) * 17, c: 0xffa040 }); });
  },
  mesh() {
    const U = this.U = mkU(0x4a2a12), g = this.g = grp(W.grp, 0, 0, 0), wood = charMat(0x8a5230, U, { r: .8 }), wd2 = charMat(0x5e3620, U, { r: .85 }), brass = charMat(0xd09a4a, U, { r: .3, m: .8 }), iron = charMat(0x3a3a46, U, { r: .45, m: .7 }), red = charMat(0xb8343e, U, { r: .7 });
    const b = this.gb = grp(g); me(geo('tray', () => { const s = new THREE.Shape(); s.moveTo(-.62, 0); s.lineTo(-.82, .52); s.lineTo(.82, .52); s.lineTo(.62, 0); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 1 }); q.translate(0, 0, -.95); return q; }), wood, 0, .42, 0, { p: b });
    for (const z of [-.98, 0, .98]) { me(gBox(1.74, .1, .1), brass, 0, .96, z, { p: b }); for (const s of [-1, 1]) me(gBox(.08, .56, .09), brass, s * .77, .7, z, { p: b, r: [0, 0, -s * .36] }); } me(gBox(1.5, .1, 2.02), wd2, 0, .98, 0, { p: b }); for (const s of [-1, 1]) me(gBox(.1, .12, 2.1), brass, s * .83, .97, 0, { p: b });
    this.wl = []; for (const s of [-1, 1]) for (const z of [-.62, .62]) { const w = grp(b, s * .72, .34, z); me(gCyl(.34, .34, .12, 16), iron, 0, 0, 0, { p: w, r: [0, 0, PI / 2] }); me(gCyl(.12, .12, .17, 8), brass, 0, 0, 0, { p: w, r: [0, 0, PI / 2] }); for (let i = 0; i < 4; i++) me(gBox(.13, .5, .06), brass, 0, 0, 0, { p: w, r: [i * PI / 4, 0, 0] }); this.wl.push(w); }
    /* 큰 등불 */
    const l = this.lp = grp(b, 0, 1.02, 0); me(gCyl(.62, .74, .16, 8), brass, 0, .08, 0, { p: l }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; me(gCyl(.04, .04, 1.12, 5), brass, Math.sin(a) * .55, .7, Math.cos(a) * .55, { p: l }); } me(gCyl(.68, .6, .14, 8), brass, 0, 1.28, 0, { p: l }); me(gLathe('ccap', [[.68, 1.34], [.5, 1.56], [.22, 1.72], [.12, 1.9], [0, 1.94]], 8), red, 0, 0, 0, { p: l }); me(gTor(.17, .04, 6, 16), brass, 0, 2.06, 0, { p: l });
    const gl = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff8a2a, emissiveIntensity: .7, transparent: true, opacity: .3, roughness: .1, depthWrite: false }); me(gCyl(.52, .52, 1.06, 12), gl, 0, .7, 0, { p: l, c: false }); this.fm = flameMat(0xff6a14, 0xffd070); const f = this.f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.fm); f.scale.set(1, 1.35, 1); f.position.y = .3; f.renderOrder = 8; l.add(f); me(gSph(.26, 12, 10), new THREE.MeshBasicMaterial({ color: col(0xffb050).multiplyScalar(2.1) }), 0, .55, 0, { p: l, c: false });
    /* 레일 */
    const n = Math.floor(this.len / .82), sm = new THREE.InstancedMesh(gBox(1.75, .07, .26), new THREE.MeshStandardMaterial({ color: 0x6a4630, roughness: .9 }), n), rm = new THREE.InstancedMesh(gBox(.09, .09, .92), new THREE.MeshStandardMaterial({ color: 0xc9b08a, roughness: .35, metalness: .75 }), n * 2); for (let i = 0; i < n; i++) { const q = this.at((i + .5) * .82); sm.setMatrixAt(i, mx4(q.x, .03, q.z, 0, q.yaw)); for (const s of [-1, 1]) rm.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), mx4(q.x + Math.cos(q.yaw) * .72 * s, .09, q.z - Math.sin(q.yaw) * .72 * s, 0, q.yaw)); } for (const m of [sm, rm]) { m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; W.grp.add(m); }
    const mk = (a, r, k) => { const m = new THREE.Mesh(geo('cr' + a + r, () => { const q = new THREE.RingGeometry(a, r, 64); q.rotateX(-PI / 2); return q; }), new THREE.MeshBasicMaterial({ color: col(0xffa040).multiplyScalar(k), transparent: true, opacity: k > 1 ? .8 : .16, depthWrite: false, blending: THREE.AdditiveBlending })); m.renderOrder = 3; m.position.y = .05; g.add(m); return m; }; this.rg = mk(this.R - .09, this.R, 1.01); this.fi = mk(0.01, this.R - .1, .5);
    for (const z of this.st) { z.g = grp(W.grp, z.x, 0, z.z); Guide.lamp(z); }
  },
  vis(dt) {
    if (!this.g || !this.g.parent) return; if (this.v > .25 && Math.floor(this.wh / .82) !== this.rs) { this.rs = Math.floor(this.wh / .82); Snd.p('roll', Math.min(1.4, .5 + this.v * .35)); } const sw = this.sw, j = Math.abs(Math.sin(this.wh * 5)) * .025 * sat(this.v); this.g.position.set(this.x, 0, this.z); this.gb.rotation.set(Math.sin(sw * 9) * sw * .05, this.yaw, Math.sin(this.wh * 3.1) * .012 * sat(this.v)); this.gb.position.y = j + sw * .06; for (const w of this.wl) w.rotation.x = this.wh / .34; this.lp.rotation.z = Math.sin(G.t * 2.1) * .02 + Math.sin(sw * 14) * sw * .1; this.lp.rotation.x = -clamp(this.v * .03, 0, .1);
    const k = 1 + this.k * .14 + sw * .25; this.fm.uniforms.t.value = G.t; this.fm.uniforms.k.value = k; this.f.scale.set(.95 * k, 1.35 * k, 1); const on = this.near && !this.done ? 1 : 0; this.rk = damp(this.rk || 0, on, 8, dt); this.rg.material.color.set(0xffa040).multiplyScalar(.3 + this.rk * .5); this.fi.material.opacity = .05 + this.rk * .13; this.rg.visible = this.fi.visible = !this.done; Gfx.light(this.x, 2, this.z, 0xff9a40, 30 + this.k * 6, 12, 1); for (const z of this.st) { Guide.lampTick(z, dt); if (z.on) Gfx.light(z.x, 1.8, z.z, 0xff9a40, 26, 9, .4); } if (this.v > .8 && chance(dt * 14 * this.v)) FX.sparks(this.x + rand(-.7, .7), .12, this.z + rand(-.6, .6), 1, 0xffb050, 4);
  }
};

/* 밝힌 바닥 위와 수레 곁은 화로 곁처럼 불빛 안으로 침 */
{
  const il = W.inLight; W.inLight = function (x, z) { return il.call(this, x, z) || (Cart.on && !Cart.done && Cart.near) || (Paint.on && !!Paint.l[W.cj(z) * W.w + W.ci(x)]); };
  /* 처음 두 번은 수레 밑에 어떻게 하는지 적어 줌 */
  const gp = Guide.props; Guide.props = function (c, u) { gp.call(this, c, u); if (!Cart.on || Cart.done || Run.st !== 'fight' || G.cine > 0 || this.tip('h_cart') > 1) return; const q = Gfx.proj(Cart.x, .1, Cart.z + 1.9); if (q[1] > 60 && q[1] < innerHeight - 30) this.txt(c, Cart.near ? '때리면 더 빨리 간다' : '곁에 있으면 굴러간다', q[0], q[1] + 10 * u, 17 * u, Cart.near ? this.C : '#fff3cf'); };
}
