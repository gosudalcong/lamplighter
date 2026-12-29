'use strict';
/* 새 돌발 사건: 청소차, 무대 조명, 폭죽 상자 */
Object.assign(ICON, {
  sweep: 'M4 9h9v7H4zM14 10h4l3.500 3.500V16H14zM6.500 5h2v3.500h-2zM7 16.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zm10.500 0a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM1 18h2.500v3H1zM5.500 2h4v2h-4z',
  stage: 'M8.500 1h7v4.500h-7zM10 6.500h4L19.500 19h-15zM3 20.500h18V23H3z',
  fwbox: 'M3 11h18v11H3zm7.800 0v11h2.400V11zM12 .5l1.300 3 3-1.200-1.200 3 3 1.300H5.900l3-1.300-1.200-3 3 1.200zM3 8h18v2H3z'
});
SFX.horn = s => { for (const d of [0, .17]) for (const f of [392, 494]) s.tone({ f, t: .13, v: .1, d, w: 'square', lp: 2400 }); }; SFX.horn.gap = .3;
SFX.putt = (s, k, r) => { s.tone({ f: 92 * r, f2: 58, t: .07, v: .2 * k, w: 'triangle' }); s.noise({ f: 420 * r, f2: 200, t: .06, v: .14 * k, q: 1 }); }; SFX.putt.gap = .06;
SFX.brush = (s, k, r) => s.noise({ f: 3400 * r, f2: 5200, t: .16, v: .07 * k, q: .7, a: .04 }); SFX.brush.gap = .1;
SFX.fuse = s => s.noise({ f: 5200, f2: 7400, t: .22, v: .14, q: 1.6, a: .02 }); SFX.fuse.gap = .05;

/* ---------- 청소차 ---------- */
const Ride = {
  T: 8.5, on: false, t: 0, v: 0, n: 0, hq: 0, hc: 0, bc: 0, pt: 0, pk: null, out: null, m: null, wb: 0,
  clear() { if (this.on) P.y = 0; this.on = false; this.pk = this.out = null; if (this.m) this.m.g.visible = false; },
  park(x, z) { this.pk = { x, z, r: 1.5, yaw: rand(TAU), t: 0, q: .4 }; if (!G.sim) { FX.smoke(x, .3, z, 8, 0xb0a8a0, 1.4, 4, .5); FX.ring(x, z, 3, 0xffb45a, .5, .1, 1.4); } Snd.p('horn'); },
  go() { const k = this.pk; this.pk = null; this.on = true; this.t = this.T; this.v = 7; this.n = 0; this.hq = this.hc = this.bc = this.pt = 0; ARM.reset(); P.act = null; P.dash = 0; P.yaw = k.yaw; P.x = k.x; P.z = k.z; P.inv = Math.max(P.inv, .6); In.buf.atk = In.buf.dash = In.buf.spc = 0; Snd.p('evolve'); Snd.p('horn'); if (!G.sim) { shake(.3); G.zoom = .6; Num.add(P.x, 4, P.z, '청소차', '#ffd08a', 36, 1); FX.ring(P.x, P.z, 7, 0xffb45a, .6, .06, 1.4); } },
  /* 운전: 누르는 쪽으로 미끄러지며 돌고, 벽에 부딪히면 튕긴다 */
  step(dt) {
    P.inv = Math.max(P.inv, .15); P.act = null; P.dash = 0; P.y = damp(P.y || 0, .74, 14, dt); this.wb = damp(this.wb, 0, 6, dt); const [ix, iz] = In.move(), il = hyp(ix, iz); this.hc -= dt; this.bc -= dt;
    if (il > .15) P.yaw = angTo(P.yaw, Math.atan2(ix, iz), 7 * dt); this.v = damp(this.v, il > .15 ? 14.5 : 8, 3, dt);
    if (In.buf.dash > 0 && this.bc <= 0) { In.eat('dash'); this.bc = .9; this.v = 27; Snd.p('dash'); if (!G.sim) FX.smoke(P.x - Math.sin(P.yaw) * 1.5, .5, P.z - Math.cos(P.yaw) * 1.5, 6, 0xd8d0c8, 1, 4, .5); }
    if ((In.buf.atk > 0 || In.buf.spc > 0) && this.hc <= 0) { In.buf.atk = In.buf.spc = 0; this.hc = .8; this.honk(); }
    const s = Math.sin(P.yaw), c = Math.cos(P.yaw), k = 1 - Math.exp(-7.5 * dt); P.vx += (s * this.v - P.vx) * k; P.vz += (c * this.v - P.vz) * k; P.x += P.vx * dt; P.z += P.vz * dt; if (!W.open(P.x, P.z)) W.rescue(P);
    const n = W.collide(P, .95); if (n) { const d = P.vx * n[0] + P.vz * n[1]; if (d < -4) { P.vx -= 1.75 * d * n[0]; P.vz -= 1.75 * d * n[1]; P.yaw = Math.atan2(P.vx, P.vz); this.wb = 1; Snd.p('clang'); shake(.22); if (!G.sim) FX.sparks(P.x - n[0], .8, P.z - n[1], 14, 0xffd890, 11); } }
    this.hq -= dt; if (this.hq <= 0) {
      this.hq = .05; const sp = hyp(P.vx, P.vz); let h = 0; for (const e of near(P.x + s * .8, P.z + c * .8, 1.75)) { if (e.dead || e.born > 0 || (e.rdT || 0) > G.t) continue; e.rdT = G.t + (e.mob ? .3 : .45); const a = yawOf(e.x - P.x, e.z - P.z), q = 13 + sp * .9; h++; hitEnemy(e, (e.mob ? 64 : 46) * mobHp(), { np: 1, raw: 1, heavy: 1, sid: 'ride', kx: (Math.sin(a) * .7 + s * .6) * q, kz: (Math.cos(a) * .7 + c * .6) * q, c: 0xffd27a }); }
      if (h) { this.n += h; shake(.05 + Math.min(.12, h * .02)); Snd.p('hitB', .5); this.wb = Math.min(1, this.wb + h * .1); }
      for (const p of W.pots) if (!p.dead && hyp(p.x - P.x, p.z - P.z) < 1.7) W.breakPot(p, P.yaw); for (const b of W.braz) if (b.st === 0 && hyp(b.x - P.x, b.z - P.z) < 2.3) W.igniteBraz(b); Crate.tryHit((x, z, r) => hyp(x - P.x, z - P.z) < 1.5 + r); for (const b of En.b) if (hyp(b.x - P.x, b.z - P.z) < 1.8) b.dead = true;
    }
    this.pt -= dt; if (this.pt <= 0) { this.pt = .12; Snd.p('putt', .8, 1 + this.v * .03); Snd.p('brush'); }
  },
  honk() { Snd.p('horn'); this.wb = .6; if (!G.sim) { FX.ring(P.x, P.z, 7.5, 0xffe0a0, .45, .07, 1.6); Num.add(P.x + rand(-.6, .6), 3.6, P.z, '빵빵', '#ffe27a', 26, 1); } aoe(P.x, P.z, 7, e => { const a = yawOf(e.x - P.x, e.z - P.z); if (e.mob) { stun(e, .8); e.kx = Math.sin(a) * 9; e.kz = Math.cos(a) * 9; } }); },
  /* 시간이 다 되면 뛰어내리고 청소차는 혼자 달려가서 터진다 */
  stop() {
    if (!this.on) return; this.on = false; this.out = { x: P.x, z: P.z, yaw: P.yaw, t: 0, v: 13 }; const s = Math.sin(P.yaw), c = Math.cos(P.yaw), q = { x: P.x - s * 1.2, z: P.z - c * 1.2 }; W.collide(q, P.r); if (W.open(q.x, q.z)) { P.x = q.x; P.z = q.z; } P.vx = P.vz = 0; P.lx = -s * 7; P.lz = -c * 7; P.y = 0; P.inv = Math.max(P.inv, 1.4); if (P.m) P.m.sq = -.9; Snd.p('dash'); if (!G.sim) FX.smoke(P.x, .2, P.z, 6, 0xb0a8a0, 1, 3, .4);
  },
  tick(dt) {
    const k = this.pk; if (k) { k.t += dt; if ((k.q -= dt) <= 0 && Run.st === 'fight') { k.q = 2.6; Snd.p('horn', .6); this.wb = .5; if (!G.sim) FX.ring(k.x, k.z, 3.2, 0xffb45a, .6, .08, 1); } if (!P.dead && k.t > .5 && hyp(P.x - k.x, P.z - k.z) < 1.9 && Run.st === 'fight' && !Fin.st && !(P.big > 0)) this.go(); }
    if (this.on) { this.t -= dt; if (this.t <= 0 || P.dead || Run.st !== 'fight' || Fin.st) this.stop(); }
    const o = this.out; if (o) { o.t += dt; o.x += Math.sin(o.yaw) * o.v * dt; o.z += Math.cos(o.yaw) * o.v * dt; if (o.t > .8 || !W.open(o.x + Math.sin(o.yaw) * 1.3, o.z + Math.cos(o.yaw) * 1.3)) { this.out = null; this.bang(o.x, o.z); } }
  },
  bang(x, z) { Snd.p('ultboom'); shake(.8); hitstop(.05); if (!G.sim) { FX.boom(x, z, 5, 0xff9a3a, { y: 1.2 }); FX.ring(x, z, 11, 0xffd090, .7, .07, 2.2); Gfx.shockwave(x, 1, z, .05, 1.3, .55); for (let i = 0; i < 16; i++) { const a = rand(TAU), q = rand(3, 9); FX.p({ n: 1, x, y: 1, z, vx: Math.sin(a) * q, vz: Math.cos(a) * q, vy: rand(6, 14), c: pick([0xd8483a, 0xf0b850, 0x4a4450]), L: rand(.7, 1.2), s: rand(.2, .5), s2: .15, ty: 5, g: -24, fl: 1, vr: rand(-12, 12) }); } } aoe(x, z, 5.6, e => { const a = yawOf(e.x - x, e.z - z); hitEnemy(e, 120 * mobHp(), { np: 1, raw: 1, heavy: 1, sid: 'ride', kx: Math.sin(a) * 22, kz: Math.cos(a) * 22, c: 0xffb060 }); }); },
  mk() {
    if (this.m) return this.m; const U = mkU(0x6a4030), g = grp(Gfx.scene), b = grp(g), rd = charMat(0xd8483a, U, { r: .38, m: .15 }), cr = charMat(0xfff0d4, U, { r: .6 }), br = charMat(0xe8b04a, U, { r: .3, m: .8 }), dk = charMat(0x2c2a34, U, { r: .7, m: .3 }), bs = charMat(0xf4c850, U, { r: .9, flat: 1 }), lm = new THREE.MeshBasicMaterial({ color: col(0xfff0b8).multiplyScalar(1.25) });
    me(bevelBox(1.5, .3, 2.7, .08), dk, 0, .46, 0, { p: b }); me(bevelBox(1.46, .92, 1.1, .2), rd, 0, 1.02, -.82, { p: b }); me(gBox(1.49, .12, 1.12), cr, 0, .92, -.82, { p: b }); me(bevelBox(1.26, .62, .78, .16), rd, 0, .88, .86, { p: b }); me(gBox(1.3, .1, .8), cr, 0, .78, .86, { p: b }); me(gBox(1.62, .13, .12), br, 0, .52, 1.36, { p: b }); me(gBox(1.62, .13, .12), br, 0, .52, -1.4, { p: b });
    for (const s of [-1, 1]) { me(gCyl(.17, .14, .16, 12), br, s * .4, .94, 1.27, { p: b, r: [PI / 2, 0, 0] }); me(gSph(.125, 10, 8), lm, s * .4, .94, 1.34, { p: b, c: false }); } me(gCyl(.13, .16, .8, 10), br, .48, 1.8, -1.06, { p: b }); me(gCyl(.2, .14, .14, 10), dk, .48, 2.24, -1.06, { p: b }); me(gCyl(.035, .035, .5, 6), br, 0, 1.36, .56, { p: b, r: [-.5, 0, 0] }); me(gTor(.2, .035, 6, 16), dk, 0, 1.56, .45, { p: b, r: [-1.1, 0, 0] });
    const wh = []; for (const [x, z] of [[-.78, .82], [.78, .82], [-.78, -.86], [.78, -.86]]) { const w = grp(g, x, .36, z); me(gCyl(.36, .36, .26, 14), dk, 0, 0, 0, { p: w, r: [0, 0, PI / 2] }); me(gCyl(.17, .17, .28, 8), br, 0, 0, 0, { p: w, r: [0, 0, PI / 2] }); wh.push(w); }
    const bq = []; for (const s of [-1, 1]) { const w = grp(g, s * .62, .24, 1.62); me(gCyl(.4, .66, .34, 11), bs, 0, 0, 0, { p: w }); me(gCyl(.2, .2, .4, 8), rd, 0, .06, 0, { p: w }); for (let i = 0; i < 5; i++) me(gBox(.1, .2, .5), bs, Math.sin(i / 5 * TAU) * .52, -.06, Math.cos(i / 5 * TAU) * .52, { p: w, r: [0, i / 5 * TAU, 0] }); bq.push([w, s]); }
    bakeG(g); const ic = iconSprite('sweep', '#ffb45a', 1.1); ic.position.y = 3.4; g.add(ic); g.scale.setScalar(1.12); g.visible = false; return this.m = { g, b, wh, bq, ic };
  },
  vis(dt) {
    const q = this.on ? P : this.out || this.pk; if (!q) { if (this.m) this.m.g.visible = false; return; } const m = this.mk(), sp = this.on ? hyp(P.vx, P.vz) : this.out ? 13 : 0, t = G.t; m.g.visible = !(P.dead && this.on); m.g.position.set(q.x, 0, q.z); m.g.rotation.y = q.yaw; m.ic.visible = q === this.pk; if (m.ic.visible) m.ic.position.y = 3.3 + Math.sin(t * 3) * .15;
    m.b.position.y = Math.sin(t * 38) * .018 + Math.abs(Math.sin(t * 13)) * .02 * sat(sp / 8); m.b.rotation.z = Math.sin(t * 24) * .07 * this.wb + (this.on ? clamp(angDiff(Math.atan2(P.vx, P.vz), P.yaw), -.8, .8) * .16 : 0); m.b.rotation.x = -.03 * sat(sp / 14); for (const w of m.wh) w.rotation.x += sp * dt * 2.6; for (const [w, s] of m.bq) w.rotation.y += s * dt * (sp > 1 ? 17 : 5);
    const s = Math.sin(q.yaw), c = Math.cos(q.yaw); if (dt > 0) { if (chance(dt * (sp > 1 ? 24 : 5))) FX.p({ n: 1, x: q.x - s * 1.2 + c * .52, y: 2.5, z: q.z - c * 1.2 - s * .52, vx: -s * 2, vz: -c * 2, vy: 1.8, c: 0xe8e2dc, L: rand(.5, .9), s: .35, s2: 1.2, ty: 2, a: .4 }); if (sp > 1) { const o = rand(-1.1, 1.1); FX.p({ x: q.x - s * 1.6 + c * o, y: .12, z: q.z - c * 1.6 - s * o, vy: rand(.4, 1.6), c: pick([0xffe6a0, 0xbfefff]), k: 2, L: rand(.4, .8), s: rand(.2, .42), s2: .04, ty: 4 }); } }
    Gfx.light(q.x + s * 3.2, 1.5, q.z + c * 3.2, 0xffe0a0, 11, 8, .8);
  }
};

/* ---------- 무대 조명 ---------- */
const Stage = {
  on: false, x: 0, z: 0, tx: 0, tz: 0, w: 0, t: 0, R: 4, k: 0, inn: false, say: 0, m: null,
  clear() { this.on = false; this.k = 0; this.inn = false; P.stg = 0; if (this.m) this.m.visible = false; },
  /* 되도록 방 안에 다 들어오는 자리 */
  seat(mn, x, z) { let b = null, bs = -1; for (let i = 0; i < 24; i++) { const s = W.spot(mn, x, z, 1.2); let n = 0; for (let a = 0; a < 8; a++) if (W.open(s.x + Math.sin(a / 8 * TAU) * 3.2, s.z + Math.cos(a / 8 * TAU) * 3.2)) n++; if (hyp(s.x - x, s.z - z) > 11) n -= 3; if (n > bs) { bs = n; b = s; } if (n === 8) break; } return b; },
  start() { const s = this.seat(3.5, P.x, P.z); this.on = true; this.t = 13; this.x = s.x; this.z = s.z; this.inn = false; this.say = 0; this.w = 2.2; this.tx = s.x; this.tz = s.z; },
  tick(dt) {
    if (!this.on) return; this.t -= dt; this.say -= dt; const dx = this.tx - this.x, dz = this.tz - this.z, l = hyp(dx, dz); if (l > .2) { const v = Math.min(l, 2.5 * dt); this.x += dx / l * v; this.z += dz / l * v; } else if ((this.w -= dt) <= 0) { this.w = .7; const s = this.seat(4, this.x, this.z); this.tx = s.x; this.tz = s.z; }
    const n = !P.dead && hyp(P.x - this.x, P.z - this.z) < this.R; if (n && !this.inn && this.say <= 0) { this.say = 3; Snd.p('ting'); if (!G.sim) { Num.add(P.x, 3.3, P.z, '피해 1.7배', '#ffe27a', 24, 1); FX.sparks(P.x, 1.6, P.z, 14, 0xffe27a, 8); } } this.inn = n; P.stg = n ? 1 : 0; if (this.t <= 0 || Run.st !== 'fight') { this.on = false; this.inn = false; P.stg = 0; }
  },
  mk() {
    if (this.m) return this.m; const g = grp(Gfx.scene), add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, u = this.u = { t: { value: 0 }, k: { value: 0 }, c: { value: col(0xffe0a0) }, d: { value: col(0xff8ad0) } };
    const dm = new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, u), vertexShader: 'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float t,k;uniform vec3 c,d;void main(){float r=length(v);if(r>1.)discard;float a=atan(v.y,v.x)+t*.5;float e=smoothstep(.9,.95,r)*smoothstep(1.,.97,r),dt=smoothstep(.5,.62,sin(a*16.))*smoothstep(.8,.82,r)*smoothstep(.89,.87,r);float s=abs(fract(a*5./6.2832)*2.-1.),w=mix(.2,.5,s*s*.55+s*.45);float st=smoothstep(w,w-.03,r)*smoothstep(w*.62,w*.62+.03,r);gl_FragColor=vec4((mix(c,d,.35+.35*sin(t*2.))*(.055+.05*r)+c*(e*.9+dt*.8)+d*st*.3)*k,1.);}' }, add)); heroWin(dm);
    const dg = geo('stgd', () => { const a = new THREE.PlaneGeometry(2, 2); a.rotateX(-PI / 2); return a; }), ds = new THREE.Mesh(dg, dm); ds.position.y = .07; ds.scale.set(this.R, 1, this.R); ds.renderOrder = 3; g.add(ds);
    const cm = new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, u), vertexShader: 'varying float h;varying vec3 n,e;void main(){h=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position.x+uv.y*uv.y*2.6,position.y,position.z-uv.y*uv.y*5.,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float h;varying vec3 n,e;uniform float t,k;uniform vec3 c,d;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),1.6);gl_FragColor=vec4(mix(c,d,.35+.35*sin(t*2.))*f*(1.-smoothstep(.0,.95,h))*.085*k,1.);}' }, add)); heroWin(cm);
    const cn = new THREE.Mesh(geo('stgc', () => { const a = new THREE.CylinderGeometry(.5, this.R, 13, 28, 6, true); a.translate(0, 6.5, 0); return a; }), cm); cn.renderOrder = 9; cn.frustumCulled = ds.frustumCulled = false; g.add(cn); g.visible = false; return this.m = g;
  },
  vis(dt) { this.k = damp(this.k, this.on ? Math.min(1, this.t * 1.5) : 0, 7, dt); if (this.k < .02) { if (this.m) this.m.visible = false; return; } const m = this.mk(), u = this.u; m.visible = true; m.position.set(this.x, 0, this.z); u.t.value = G.t % 1000; u.k.value = this.k * (this.inn ? 1.2 : .85); Gfx.light(this.x, 3.4, this.z, 0xffe8c0, 20 * this.k, 9, 1.4); if (this.on && chance(dt * 26)) { const a = rand(TAU), r = Math.sqrt(rand(1)) * this.R; FX.p({ n: 1, x: this.x + Math.sin(a) * r, y: rand(3, 6), z: this.z + Math.cos(a) * r, vx: rand(-1, 1), vy: -1.6, vz: rand(-1, 1), c: pick([0xff8ad0, 0xffe27a, 0x8ae0ff, 0x9affa0]), L: rand(1, 1.9), s: rand(.12, .22), s2: .1, ty: 5, vr: rand(-9, 9), dr: .5 }); } }
};

/* ---------- 폭죽 상자 ---------- */
MODEL.crate = (U, c) => { const root = grp(), rd = charMat(0xe0485a, U, { r: .5 }), gd = charMat(0xffcf5a, U, { r: .35, m: .6 }), wh = charMat(0xfff2dc, U, { r: .6 }), cs = [0xff8ad0, 0x6ad8ff, 0x9aff9a, 0xffd050]; me(bevelBox(1, .74, 1, .07), rd, 0, .4, 0, { p: root }); me(gBox(1.04, .78, .2), gd, 0, .4, 0, { p: root }); me(gBox(.2, .78, 1.04), gd, 0, .4, 0, { p: root }); me(bevelBox(1.1, .16, 1.1, .05), wh, 0, .8, 0, { p: root }); for (let i = 0; i < 5; i++) { const a = i / 4 * TAU, r = i < 4 ? .27 : 0, h = i < 4 ? .5 : .8, m = charMat(cs[i % 4], U, { r: .5 }); me(gCyl(.1, .1, h, 8), m, Math.sin(a) * r, .86 + h / 2, Math.cos(a) * r, { p: root }); me(gCone(.15, .2, 8), gd, Math.sin(a) * r, .96 + h, Math.cos(a) * r, { p: root }); } return { root }; };
const Crate = {
  l: [], clear() { this.l.length = 0; }, drop(x, z, d) { this.l.push({ x, z, y: 9, vy: 0, t: -d, st: 'fall', f: 0, yaw: rand(TAU), sq: 0 }); },
  tryHit(f) { for (const c of this.l) if (c.st === 'on' && f(c.x, c.z, .7)) this.lit(c, .14); }, lit(c, d) { if (c.st === 'lit' || c.st === 'fall') return; c.st = 'lit'; c.f = d; Snd.p('fuse'); Guide.learn('crate'); },
  bang(c) {
    const x = c.x, z = c.z, i = this.l.indexOf(c); if (i >= 0) this.l.splice(i, 1); Snd.p('boom', .9); shake(.32); hitstop(.025); const cl = pick([0xff6ac0, 0xffd050, 0x6ae0ff, 0x8aff8a, 0xff8a50, 0xb58cff]);
    if (!G.sim) { FX.boom(x, z, 3.6, cl, { y: 1.1 }); FX.ring(x, z, 6, 0xfff0c8, .5, .06, 1.5); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + rand(.5), q = pick([0xff6ac0, 0xffd050, 0x6ae0ff, 0x8aff8a]); let t = 0; const T1 = rand(.34, .5), r = rand(3, 5.5), h = rand(2.5, 5); Ob.add(dt => { t += dt; const u = t / T1, px = x + Math.sin(a) * r * u, py = 1 + Math.sin(u * PI * .62) * h, pz = z + Math.cos(a) * r * u; FX.p({ x: px, y: py, z: pz, c: q, k: 2, L: .26, s: .42, s2: .05, ty: 0 }); if (u < 1) return; FX.sparks(px, py, pz, 14, q, 10); FX.glow(px, py, pz, 2.2, q, .14, 1); return true; }); } }
    aoe(x, z, 4.4 * Math.min(1.3, P.ar), e => { const a = yawOf(e.x - x, e.z - z); hitEnemy(e, 110 * mobHp(), { np: 1, raw: 1, heavy: 1, sid: 'crate', kx: Math.sin(a) * 19, kz: Math.cos(a) * 19, c: cl }); }); for (const q of this.l) { const d = hyp(q.x - x, q.z - z); if (d < 7.5) this.lit(q, .1 + d * .035); } for (const p of W.pots) if (!p.dead && hyp(p.x - x, p.z - z) < 3.4) W.breakPot(p); for (const b of W.braz) if (b.st === 0 && hyp(b.x - x, b.z - z) < 3.8) W.igniteBraz(b); for (const b of En.b) if (hyp(b.x - x, b.z - z) < 4.4) b.dead = true;
  },
  tick(dt) {
    for (const c of this.l.slice()) {
      c.t += dt; if (c.t < 0) continue; c.sq = damp(c.sq, 0, 9, dt); if (c.st === 'fall') { c.vy -= 46 * dt; c.y += c.vy * dt; if (c.y <= 0) { c.y = 0; c.sq = 1; c.st = 'on'; Snd.p('slam', .5); shake(.08); if (!G.sim) FX.smoke(c.x, .2, c.z, 4, 0x9a9088, 1, 3, .4); } } else if (c.st === 'lit') { c.f -= dt; if (!G.sim && chance(dt * 60)) FX.sparks(c.x, 1.6, c.z, 2, 0xffe08a, 5); if (c.f <= 0) { this.bang(c); continue; } } else if (c.t > 10 || Run.st !== 'fight') this.lit(c, rand(.1, .8));
      if (!G.sim) { const k = c.st === 'lit' ? 1 + Math.sin(G.t * 60) * .07 : 1 + Math.sin(G.t * 5 + c.x) * .02 + c.sq * .25; Orbs.put('crate', c.x, c.y, c.z, c.yaw, k); }
    }
  }
};
Object.assign(Ev.L, {
  sweep: { n: '청소차', s: '올라타서 적을 쓸어버린다', ic: 'sweep', T: 1, on() { const s = W.spot(4.5, P.x, P.z, 1.7); Ride.park(s.x, s.z); } },
  stage: { n: '무대 조명', s: '불빛 안에서 싸우면 훨씬 세다', ic: 'stage', T: 13, on() { Stage.start(); } },
  crate: { n: '폭죽 상자', s: '때리면 줄줄이 터진다', ic: 'fwbox', T: 11, on() { const o = []; for (let i = 0; i < 8; i++) { let s = null; for (let k = 0; k < 8; k++) { s = W.spot(2.4, P.x, P.z, 1); if (hyp(s.x - P.x, s.z - P.z) < 12 && o.every(q => hyp(q.x - s.x, q.z - s.z) > 2.6)) break; } o.push(s); Crate.drop(s.x, s.z, .2 + i * .12); } } }
});
const Evx = {
  page() { const r = (i, n, s) => `<div>${svg(i)}</div><span><b>${n}</b>: ${s}</span>`; return `<div class="how gl">${r('altar', '화로', '공격하면 터지며 주변을 날려 버린다')}${r('orb', '먼지공', '때리거나 대시로 차면 굴러가며 다 깔아뭉갠다')}${r('mach', '뽑기 기계', '때리면 뭐든 나오고 꽝도 나온다')}${['crate', 'sweep', 'stage', 'cake', 'strike', 'civil', 'coins', 'parcel'].map(k => r(Ev.L[k].ic, Ev.L[k].n, Ev.L[k].s)).join('')}</div>`; },
  clear() { Ride.clear(); Stage.clear(); Crate.clear(); }, tick(dt) { Ride.tick(dt); Stage.tick(dt); Crate.tick(dt); }, vis(dt) { Ride.vis(dt); Stage.vis(dt); }, warm(on) { const a = Ride.mk(), b = Stage.mk(); a.g.visible = b.visible = on; } };
