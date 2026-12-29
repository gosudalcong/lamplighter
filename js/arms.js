'use strict';
/* 새 무기 둘: 닻은 누르고 있으면 돌고 놓으면 날아간다. 활은 당겼다가 반짝일 때 놓는다 */
ICON.bow = 'M5.200 2.200C13 3.600 18.900 8.300 20.600 15.200l1.200 3.600-3.600-1.200C16.500 10.800 12 6.500 5 5.200zM4.200 3.400l.900 1.200 13.300 13.300-1.300 1.300L3.800 5.900zM3 13.500l3.200-.7 5 5-.7 3.200-2.900-2.900-3.400 3.400-1.400-1.400 3.200-3.300z';
Object.assign(WEAPONS, {
  anchor: { n: '닻', d: '누르고 있으면 점점 크게 돌고 손을 떼면 날아가서 적을 끌고 온다', sp: '닻 내리기: 하늘에서 닻이 떨어지고 주변 적이 빨려 든다', cost: 60, ic: 'anchor', c: 0x58d6e6, bars: [4, 2, 4], combo: [], dash: {} },
  bow: { n: '등대 활', d: '당겼다가 반짝이는 순간에 놓으면 줄지어 선 적을 한 번에 꿰뚫는다', sp: '화살비: 적이 몰린 곳에 화살을 퍼붓는다', cost: 80, ic: 'bow', c: 0x9fdcff, bars: [5, 2, 5], combo: [], dash: {} }
});
WLV.anchor = ['도는 범위 +18%', '던진 닻이 끝에서 물기둥을 일으킨다', '피해 +20%', '도는 범위 +18%', '공격 속도 +15%', '각성: 닻 두 개가 함께 돈다'];
WLV.bow = ['화살 굵기 +18%', '끝까지 당기면 화살이 세 갈래로 나간다', '피해 +20%', '화살 굵기 +18%', '공격 속도 +15%', '각성: 화살이 지나간 자리가 빛으로 터진다'];
WEV.anchor = '심해의 닻'; WEV.bow = '새벽빛 활';
ACH.push({ id: 'w_anchor', n: '닻을 올려라', d: '닻으로 탑을 밝힌다', r: 30 }, { id: 'w_bow', n: '백발백중', d: '등대 활로 탑을 밝힌다', r: 30 }, { id: 'pf10', n: '숨을 고르고', d: '반짝일 때 놓기를 열 번 연속으로 해낸다', r: 20 });
SFX.chain = (s, k, r) => { for (let i = 0; i < 3; i++) s.tone({ f: (2100 + i * 460) * r, f2: 1800 + i * 380, t: .07, v: .035 * k, d: i * .024, w: 'square', lp: 6000 }); s.noise({ f: 5200, f2: 3000, t: .07, v: .11 * k, q: 1.4 }); }; SFX.chain.gap = .06;
SFX.whirl = (s, k, r) => { s.noise({ f: 260 * r, f2: 1500 * r, t: .24, v: .42 * k, q: .9, a: .07 }); s.tone({ f: 88 * r, f2: 150, t: .2, v: .2 * k, w: 'triangle', a: .05 }); }; SFX.whirl.gap = .09;
SFX.draw = (s, k, r) => { s.tone({ f: 150 * r, f2: 420 * r, ft: .5, t: .5, v: .07, w: 'sawtooth', lp: 900, a: .06 }); s.noise({ f: 900, f2: 2600, t: .45, v: .07, q: 3, a: .12 }); };
SFX.ting = s => { s.tone({ f: 1975, t: .3, v: .16, w: 'triangle', r: 1 }); s.tone({ f: 2960, t: .4, v: .09, d: .015, r: 1 }); };
SFX.loose = (s, k, r) => { s.tone({ f: 330 * r, f2: 95, t: .16, v: .3 * k, w: 'triangle' }); s.noise({ f: 5200 * r, f2: 900, t: .2, v: .45 * k, q: .8 }); s.tone({ f: 1200 * k, f2: 300, t: .1, v: .08 * k, w: 'square', lp: 3000 }); }; SFX.loose.gap = .05;

/* 휘두를 때 같이 터지는 능력(칼바람, 분신)에 넘길 동작 */
const SWG = { dur: .3, hit: .07, arc: 2.6, range: 3.4, dmg: 15, kb: 6, sw: 1 };
const An = { m: 'idle', ang: 0, R: 1, st: 0, t: 0, x: 0, z: 0, y: .9, w: 9, ht: 0, kt: -9, kv: 0, hit: new Map(), n: 0 };
const ARM = {
  /* 무기를 못 쓰는 곳에서도 부르는 것들 */
  reset() { An.m = 'idle'; An.t = An.st = 0; An.kt = -9; An.hit.clear(); An.grab = []; P.pfN = 0; },
  props(x, z, r, yaw, heavy) {
    const f = (a, b, c) => hyp(a - x, b - z) < r + c; Ball.tryHit(f, yaw, heavy); Mach.tryHit(f); Crate.tryHit(f); Cart.tryHit(f, yaw, heavy); for (const p of W.pots) if (!p.dead && f(p.x, p.z, p.r)) W.breakPot(p, yaw); for (const b of W.braz) if (b.st === 0 && f(b.x, b.z, b.r)) W.igniteBraz(b); if (!G.sim) W.cutGrass(x, z, r, null, 9);
  },
  /* ---------- 닻 ---------- */
  anchor: {
    R: [2.75, 3.55, 4.35], W: [9.5, 12, 14.5], D: [14, 20, 28], T: [.62, 1.35],
    mv: c => c.arm === 'spin' ? .84 : 1,
    start() {
      if (An.m === 'out' || An.m === 'back') { In.buf.atk = Math.max(In.buf.atk, .1); return; }
      const keep = G.t - An.kt < .5; An.m = 'spin'; An.t = keep ? An.kv : P.sinceDash < .22 ? .3 : 0; An.st = keep ? An.st : 0; if (!keep) { An.ang = P.yaw - 2.2; An.R = 1; An.w = 7; An.ht = 0; } P.act = { k: 'atk', hold: 1, arm: 1, c: { arm: 'spin', arc: 6.2 }, t: 0, dur: 1e9, done: false, yaw: P.yaw }; Snd.p('chain');
    },
    tick(a, dt) {
      if (a.c.arm !== 'spin') return; const as = atkSpd(), want = In.atk || In.patk || In.buf.atk > 0 || a.t < .22; An.t += dt * as;
      const st = An.t > this.T[1] ? 2 : An.t > this.T[0] ? 1 : 0; if (st !== An.st) { An.st = st; Snd.p('chain', 1.6); Snd.p('bell', st > 1 ? 1.2 : .9); if (!G.sim) { FX.ring(P.x, P.z, this.R[st] * P.rg + .5, FXC(), .34, .1, 1.5); P.m.pop = .7; shake(.12); } }
      An.R = damp(An.R, this.R[st] * P.rg, 9, dt); An.w = damp(An.w, this.W[st] * (.78 + .22 * as), 7, dt); const da = An.w * dt, tw = P.wl > 6 ? 2 : 1, cd = PI / An.w * (tw > 1 ? .95 : 1.7); let n = 0;
      for (const e of near(P.x, P.z, An.R + .5)) {
        if (e.dead || e.born > 0 || (An.hit.get(e) || 0) > G.t) continue; const dx = e.x - P.x, dz = e.z - P.z, d = hyp(dx, dz) || .01, w = Math.asin(Math.min(1, (e.r + .3) / Math.max(d, e.r + .3))), t = Math.atan2(dx, dz); let ok = false;
        for (let i = 0; i < tw; i++) { const q = ((t - An.ang - i * PI) % TAU + TAU) % TAU; if (q < da + w || q > TAU - w) ok = true; } if (!ok) continue;
        An.hit.set(e, G.t + cd); const far = d > An.R * .5, y = An.ang + PI / 2; if (hitEnemy(e, this.D[st] * (far ? 1 : .7), { src: 'atk', heavy: st > 1 && far, fin: st > 1, kx: Math.sin(y) * 8 + dx / d * 5, kz: Math.cos(y) * 8 + dz / d * 5, yaw: y })) n++;
      }
      if (st) for (const b of En.b) { if (b.dead) continue; const d = hyp(b.x - P.x, b.z - P.z); if (d > An.R + .4) continue; const q = ((Math.atan2(b.x - P.x, b.z - P.z) - An.ang) % TAU + TAU) % TAU; if (q < da + .35 || q > TAU - .35) { b.dead = true; FX.star(b.x, b.y, b.z, 1, b.c, .12); } }
      if (n) { hitstop(st > 1 ? .02 : .01); shake(.05 + st * .03); In.rumble(.25 + st * .15, 40); if (P.ammo < P.ammoMax) P.ammoT = Math.min(1, P.ammoT + .045 * Math.min(4, n)); }
      An.ang += da; An.ht += da; if (An.ht > PI) { An.ht -= PI; this.half(st); } if (An.hit.size > 300) An.hit.clear();
      a.yaw = P.yaw = angTo(P.yaw, P.aim, 15 * dt); An.x = P.x + Math.sin(An.ang) * An.R; An.z = P.z + Math.cos(An.ang) * An.R; useCounter(); if (!want) this.toss();
    },
    /* 반 바퀴마다 */
    half(st) {
      An.n++; Snd.p('whirl', .8 + st * .2); if (An.n % 2) Snd.p('chain', .6); ARM.props(P.x, P.z, An.R + .3, An.ang, st > 1); if (An.n % 2 === 0) onSwing(Object.assign({}, SWG, { sw: 1, fin: st > 1 }), P.aim);
      if (!G.sim) { const L = PI / An.w / .4 * 1.05, k = .5 + st * .2; for (let i = 0; i < (P.wl > 6 ? 2 : 1); i++) FX.slash(P.x, .85, P.z, An.ang + PI / 2 + i * PI, An.R * .55, An.R + .55, PI * 1.08, 1, FXC(), L, { k, follow: P, tilt: .03 }); if (st > 1 && Fxb.ok('ansp', 1)) FX.ring(P.x, P.z, An.R + 1, FXC(), .3, .05, .7); }
    },
    toss() {
      const s = An.st, y = assist(P.aim, 10, .6, true); An.m = 'out'; An.yaw = y; An.d = An.R * .6; An.D = [5, 7.4, 9.8][s] * Math.sqrt(P.rg); An.v = [30, 36, 42][s]; An.dm = [24, 44, 76][s]; An.hs = new Set(); An.s0 = s; An.x0 = P.x; An.z0 = P.z; An.k = .85 + s * .25; An.kt = -9; An.t = An.st = 0; An.grab = [];
      P.yaw = y; P.act = { k: 'atk', arm: 1, c: { arm: 'toss' }, t: 0, dur: .3 / atkSpd(), done: true, yaw: y }; Snd.p('slashB', 1.1); Snd.p('chain', 1.5); shake(.1 + s * .08); onSwing(Object.assign({}, SWG, { fin: 1, heavy: 1, dmg: 26 }), y); if (!G.sim) FX.slash(P.x, .9, P.z, y, .6, 2.6 + s * .5, 2.4, 1, FXC(), .22, { k: .9 });
    },
    /* 끝까지 날아간 뒤 */
    land() {
      An.m = 'back'; An.v = 4; const x = An.x, z = An.z; Snd.p('slam', .7); shake(.12 + An.s0 * .08); if (!G.sim) { FX.sparks(x, .5, z, 12, 0xffe0b0, 9); FX.smoke(x, .1, z, 4, 0x6a6a72, 1, 3, .4); FX.ring(x, z, 2.4, FXC(), .3, .1, 1.3); }
      if (P.wl > 2) { const r = 2.7 * P.ar, d = An.dm * .9; if (!G.sim) { spout(x, z, r, FXC()); Snd.p('splash', .7); } aoe(x, z, r, e => { const a = yawOf(e.x - x, e.z - z); hitEnemy(e, d, { src: 'atk', np: 1, heavy: 1, sid: 'wp', kx: Math.sin(a) * 6, kz: Math.cos(a) * 6 }); }); }
    },
    step(dt) {
      if (An.m === 'spin' && !(P.act && P.act.c && P.act.c.arm === 'spin')) { An.m = 'idle'; An.kt = G.t; An.kv = An.t; }
      if (An.m === 'out') {
        An.v = Math.max(10, An.v - 52 * dt); An.d += An.v * dt; An.x = An.x0 + Math.sin(An.yaw) * An.d; An.z = An.z0 + Math.cos(An.yaw) * An.d; let n = 0;
        for (const e of near(An.x, An.z, 1.05 * An.k)) if (!e.dead && !(e.born > 0) && !An.hs.has(e)) { An.hs.add(e); if (hitEnemy(e, An.dm, { src: 'atk', heavy: An.s0 > 0, fin: An.s0 > 1, kx: Math.sin(An.yaw) * 5, kz: Math.cos(An.yaw) * 5, yaw: An.yaw })) n++; } if (n) { hitstop(.02 + An.s0 * .01); shake(.06); }
        ARM.props(An.x, An.z, .9 * An.k, An.yaw, true); if (!G.sim) { FX.p({ x: An.x, y: .8, z: An.z, c: FXC(), k: 1, L: .22, s: 1.5 * An.k, s2: .3, ty: 0 }); Gfx.light(An.x, 1.2, An.z, FXC(), 18, 6, .5); } if (An.d >= An.D || W.blocked(An.x, An.z, true)) this.land();
      } else if (An.m === 'back') {
        An.v = Math.min(36, An.v + 95 * dt); const dx = P.x - An.x, dz = P.z - An.z, l = hyp(dx, dz) || .01, s = Math.min(l, An.v * dt); An.x += dx / l * s; An.z += dz / l * s;
        for (const e of near(An.x, An.z, 1.35 * An.k)) if (!e.dead && !(e.born > 0) && e.mob && !e.D.stat && An.grab.length < 20 && !An.grab.some(g => g.e === e)) { An.grab.push({ e, x: rand(-1, 1), z: rand(-1, 1) }); hitEnemy(e, An.dm * .22, { src: 'atk', np: 1, yaw: An.yaw + PI }); }
        An.grab = An.grab.filter(g => { const e = g.e; if (e.dead) return false; const k = 1 - Math.exp(-20 * dt); if (hyp(e.x - P.x, e.z - P.z) > 1.5) { e.x = lerp(e.x, An.x + g.x, k); e.z = lerp(e.z, An.z + g.z, k); W.collide(e, e.r * .7); } e.kx = e.kz = 0; e.stun = Math.max(e.stun, .5); return true; });
        if (l < 1.15) { An.m = 'idle'; An.grab = []; Snd.p('clang', .6); Snd.p('chain'); if (P.m) P.m.sq = .5; if (!G.sim) FX.sparks(P.x, 1, P.z, 5, 0xffe0b0, 5); }
      }
    },
    spc(yaw) {
      const t = P.tgt && !P.tgt.dead ? P.tgt : null, q = t && hyp(t.x - P.x, t.z - P.z) < 8 ? { x: t.x, z: t.z } : { x: P.x + Math.sin(yaw) * 4, z: P.z + Math.cos(yaw) * 4 }; if (!W.open(q.x, q.z)) W.rescue(q); const { x, z } = q, R = 5 * P.ar, cast = {}, cl = FXC(); An.dr = { x, z, t: 0 }; Snd.p('chain', 1.6); if (!G.sim) FX.ring(x, z, R, cl, .4, .06, .9);
      Ob.after(.2, () => { Snd.p('slam', 1.2); Snd.p('splash'); shake(.5); hitstop(.05); if (!G.sim) { FX.boom(x, z, 3.6, cl); spout(x, z, 3, cl); FX.ring(x, z, R * 1.2, cl, .5, .1, 2.6); Gfx.shockwave(x, 1, z, .04, 1.2, .5); } aoe(x, z, R * .8, e => { hitEnemy(e, 40, { src: 'spc', heavy: 1, cast }); if (!e.boss) stun(e, .5); }); for (const b of En.b) if (hyp(b.x - x, b.z - z) < R) b.dead = true; ARM.props(x, z, R * .7, yaw, true); });
      let u = 0; Ob.add(dt => { u += dt; if (u < .22) return; for (const e of near(x, z, R * 1.5)) { if (e.dead || e.born > 0 || e.boss || e.D.stat) continue; const dx = x - e.x, dz = z - e.z, l = hyp(dx, dz); if (l > .7) { const k = 26 * (e.kbR || 1) * (e.mob ? 1 : .4); e.kx = damp(e.kx, dx / l * k * Math.min(1, l / 2), 9, dt); e.kz = damp(e.kz, dz / l * k * Math.min(1, l / 2), 9, dt); } } if (!G.sim && chance(dt * 60)) { const a = rand(TAU), r = rand(2, R * 1.2); FX.p({ x: x + Math.sin(a) * r, y: .3, z: z + Math.cos(a) * r, vx: -Math.sin(a) * r * 3 + Math.cos(a) * 5, vz: -Math.cos(a) * r * 3 - Math.sin(a) * 5, c: cl, k: 1.8, L: .3, s: .22, s2: .04, ty: 1, st: .1 }); } return u > .75; });
    },
    pose(a, m, t) {
      if (a.c.arm === 'spin') { m.spin = An.ang - P.yaw; const s = An.st; return { r: [.02, .1, 0], r2: [.02, -.16, 0], hz: .66, hz2: .6, lx: -.1 - s * .05, sy: 1 + Math.sin(t * 20) * .012 }; }
      m.spin = 0; const u = sat(a.t / a.dur); return { r: [-.1 + .4 * u, lerp(-.5, .1, u), 0], r2: [.3, .5, 0], hz: lerp(.85, .6, u), hz2: .5, lx: .2 * (1 - u) };
    }
  },
  /* ---------- 등대 활 ---------- */
  bow: {
    F: .5, PW: .2, mv: c => c.arm === 'draw' ? .74 : .95,
    start() { P.act = { k: 'atk', hold: 1, arm: 1, c: { arm: 'draw' }, t: P.sinceDash < .25 ? .22 : 0, dur: 1e9, done: false, yaw: assist(P.aim, 17, .4, true), u: 0 }; P.yaw = P.act.yaw; Snd.p('draw'); },
    full() { return this.F / atkSpd(); },
    tick(a, dt) {
      if (a.c.arm !== 'draw') return; const F = this.full(), want = In.atk || In.patk || In.buf.atk > 0; a.u = Math.min(1, a.t / F); a.yaw = P.yaw = angTo(a.yaw, assist(P.aim, 17, .4, true), 22 * dt);
      if (a.u >= 1 && !a.f) { a.f = 1; Snd.p('ting'); if (!G.sim) { const s = Math.sin(P.yaw), c = Math.cos(P.yaw); FX.star(P.x + s * 1.2, 1, P.z + c * 1.2, 2.2, 0xfff4d8, .16, 1.8); FX.ring(P.x, P.z, 1.5, 0xffe2a0, .2, .1, .8); } }
      if (!want && a.t > .07) this.fire(a, F, true); else if (a.t > F + .62) this.fire(a, F, false);
    },
    fire(a, F, rel) {
      const u = a.u, pf = rel && a.t >= F && a.t < F + this.PW, fl = u >= 1, y = assist(P.aim, 17, .4, true), cl = pf ? 0xfff0b8 : FXC(); P.pfN = pf ? (P.pfN || 0) + 1 : 0; if (P.pfN >= 10) Ach.get('pf10');
      const d = pf ? 98 * (1 + .08 * Math.min(6, P.pfN - 1)) : fl ? 62 : 11 + 32 * u * u, sp = 26 + 24 * u + (pf ? 8 : 0), mk = (yw, dm, k) => Pj.push({ x: P.x + Math.sin(yw) * .8, z: P.z + Math.cos(yw) * .8, y: 1, vx: Math.sin(yw) * sp, vz: Math.cos(yw) * sp, r: (.36 + .3 * u + (pf ? .3 : 0)) * k * P.rg, dmg: dm, L: (8 + 10 * u) / sp, src: 'atk', c: cl, k: 'arrow', kb: 3 + 7 * u, heavy: fl, fin: fl && k === 1, pierce: u > .5, hit: new Set(), vs: (.35 + .3 * u) * k, pf, u: u * k });
      mk(y, d, 1); if (fl && P.wl > 2) for (const s of [-.17, .17]) mk(y + s, d * .55, .75); P.yaw = y; P.act = { k: 'atk', arm: 1, c: { arm: 'loose', u }, t: 0, dur: .2 / atkSpd(), done: true, yaw: y }; Snd.p('loose', .7 + u * .4 + (pf ? .2 : 0)); if (pf) Snd.p('crit'); hitstop(pf ? .045 : 0); shake(.04 + u * .1 + (pf ? .16 : 0)); In.rumble(.2 + u * .4, 50); onSwing(Object.assign({}, SWG, { shot: 1, fin: fl, heavy: fl, dmg: 14 + 14 * u }), y);
      if (fl) aoe(P.x, P.z, 2.5, e => { const a = yawOf(e.x - P.x, e.z - P.z), k = Math.abs(angDiff(a, y)) < 1.5 ? 1 : .55; hitEnemy(e, d * .3, { src: 'atk', np: 1, heavy: 1, kx: Math.sin(a) * 15 * k, kz: Math.cos(a) * 15 * k, yaw: a }); });      /* 놓는 순간 코앞의 적은 밀려남 */
      if (fl && P.wl > 6) { const x0 = P.x, z0 = P.z; for (let i = 1; i < 8; i++) Ob.after(.04 * i + .05, () => { const x = x0 + Math.sin(y) * i * 2.15, z = z0 + Math.cos(y) * i * 2.15; if (!W.open(x, z)) return; const r = 1.75 * P.ar; if (!G.sim) { FX.glow(x, .6, z, r * 2.6, cl, .16, 1); FX.ring(x, z, r, cl, .3, .14, 1.8); FX.sparks(x, .6, z, 7, cl, 8); } if (i % 2) Snd.p('boom', .4); aoe(x, z, r, e => hitEnemy(e, d * .4, { src: 'atk', np: 1, sid: 'wp', kx: Math.sin(y) * 4, kz: Math.cos(y) * 4 })); }); }
      if (G.sim) return; const s = Math.sin(y), c = Math.cos(y), L = pf ? 17 : fl ? 13 : 0; FX.star(P.x + s * 1.2, 1, P.z + c * 1.2, 1 + u * 1.4, cl, .1); FX.sparks(P.x + s, 1, P.z + c, 4 + Math.round(u * 7), cl, 9, y, .7);
      if (L) { const b = FX.beam(), x = P.x + s * .9, z = P.z + c * .9; let t = 0; const T = pf ? .2 : .12; Ob.add(dt => { t += dt; const k = 1 - t / T; if (k <= 0) { b.kill(); return true; } b.set(x, 1, z, y, L, (pf ? .8 : .45) * k * P.rg, cl, (pf ? .75 : .42) * k); }, () => b.kill()); }
      if (pf) { Num.add(P.x, 3.1, P.z, P.pfN > 1 ? `정확 ×${P.pfN}` : '정확', '#fff0b8', 23 + Math.min(8, P.pfN), 1); Guide.learn('bow'); FX.ring(P.x, P.z, 2.2, 0xffd890, .24, .1, .9); G.zoom = Math.max(G.zoom, .45); }
    },
    /* 날아가는 화살 */
    trail(p) { const k = p.u, y = Math.atan2(p.vx, p.vz); FX.p({ x: p.x, y: 1, z: p.z, vx: p.vx * .9, vz: p.vz * .9, c: 0xffffff, k: 2, L: .05, s: .2 + k * .14, s2: .1, ty: 1, st: .11 + k * .07 }); FX.p({ x: p.x - Math.sin(y) * .5, y: 1, z: p.z - Math.cos(y) * .5, vx: p.vx * .12, vz: p.vz * .12, c: p.c, k: 1.3 + (p.pf ? .7 : 0), L: .16 + k * .14, s: (.4 + k * .5) * (p.pf ? 1.5 : 1), s2: .04, ty: 0 }); if (p.pf) { FX.sparks(p.x, 1, p.z, 1, 0xfff0b8, 5); Gfx.light(p.x, 1.3, p.z, p.c, 26, 8, .6); } },
    step() { }, spc(yaw) {
      const t = P.tgt && !P.tgt.dead ? P.tgt : null, q = t && t.D ? { x: t.x, z: t.z } : { x: P.x + Math.sin(yaw) * 6.5, z: P.z + Math.cos(yaw) * 6.5 }; if (!W.open(q.x, q.z)) W.rescue(q); const R = 3.7 * P.ar, cl = FXC(), cast = {}; let u = -.18, n = 0; Snd.p('loose', 1); if (!G.sim) { FX.ring(q.x, q.z, R, cl, 1.2, .05, 1); for (let i = 0; i < 7; i++) FX.p({ x: P.x + rand(-.3, .3), y: 1.4, z: P.z + rand(-.3, .3), vy: 30, vx: (q.x - P.x) * .8, vz: (q.z - P.z) * .8, c: cl, k: 2.2, L: .22, s: .3, s2: .1, ty: 1, st: .06 }); }
      Ob.add(dt => { u += dt; while (u > n * .042) { n++; const a = rand(TAU), r = Math.sqrt(Math.random()) * R, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; if (!G.sim) { FX.p({ x: x - .6, y: 6, z: z - 1.2, vx: 4, vy: -40, vz: 8, c: cl, k: 2.4, L: .15, s: .34, s2: .2, ty: 1, st: .06 }); FX.sparks(x, .2, z, 3, cl, 6); FX.ring(x, z, 1.1, cl, .22, .16, 1.1); } Snd.p('cut'); aoe(x, z, 1.35, e => hitEnemy(e, 13, { src: 'spc', cast, np: n % 4 ? 1 : 0, kx: rand(-3, 3), kz: rand(-3, 3) })); for (const b of W.braz) if (b.st === 0 && hyp(b.x - x, b.z - z) < 1.5) W.igniteBraz(b); if (n > 23) return true; } });
    },
    pose(a, m, t) { const d = a.c.arm === 'draw', k = d ? a.u : 0, u = d ? 0 : sat(a.t / a.dur), sh = k >= 1 ? Math.sin(t * 60) * .012 : 0; return { r: [.0, -.1 + sh, 0], r2: [-.02, .06, 0], hz: d ? .5 - k * .46 : lerp(-.1, .3, u), hz2: .7 + (d ? 0 : .1 * (1 - u)), lx: d ? -.12 * k : .1 * (1 - u), tw: d ? -.5 * k : -.2 * (1 - u), sy: 1 }; }
  },
  /* ---------- 모양 ---------- */
  anc(p, ir, brass, ed) { me(gCyl(.055, .075, .95, 8), ir, 0, 0, .56, { p, r: [PI / 2, 0, 0] }); me(gTor(.12, .035, 6, 14), brass, 0, 0, .02, { p, r: [0, PI / 2, 0] }); me(gCyl(.05, .05, .62, 8), brass, 0, 0, .2, { p, r: [0, 0, PI / 2] }); for (const s of [-1, 1]) me(gSph(.075, 8, 6), brass, s * .31, 0, .2, { p }); me(gTor(.43, .078, 8, 20, PI), ir, 0, 0, .66, { p, r: [PI / 2, 0, 0] }); for (const s of [-1, 1]) { me(gCone(.17, .36, 4), ir, s * .44, 0, .55, { p, r: [-PI / 2, 0, -s * .35], s: [1, 1, .5] }); me(gCone(.075, .3, 4), ed, s * .44, .06, .55, { p, r: [-PI / 2, 0, -s * .35], c: false }); } me(gCone(.12, .26, 6), ir, 0, 0, 1.2, { p, r: [PI / 2, 0, 0] }); me(gSph(.09, 10, 8), ed, 0, .05, .66, { p, c: false }); },
  build(weps, wh, wh2, M) {
    const U = M.U, ir = charMat(0x5c6b80, U, { r: .3, m: .8 });
    { const g = grp(wh), ed = new THREE.MeshBasicMaterial({ color: col(0x58d6e6).multiplyScalar(2) }), a = grp(g, 0, 0, .3); a.scale.setScalar(1.15); this.anc(a, ir, M.brass, ed); for (let i = 0; i < 5; i++) me(gTor(.062, .02, 5, 10), ir, 0, 0, -.12 + i * .085, { p: g, r: [i % 2 ? PI / 2 : 0, PI / 2, 0] }); weps.anchor = g; g.userData.ed = ed; }
    { const g = grp(wh2), o = grp(wh), ed = new THREE.MeshBasicMaterial({ color: col(0x9fdcff).multiplyScalar(2) }), wd = charMat(0x7a4326, U, { r: .5 }), b = grp(g); b.rotation.z = -.5; b.scale.setScalar(1.35);
      const lim = (r, t) => geo('limb' + r + t, () => { const q = new THREE.TorusGeometry(r, t, 6, 26, 2.2); q.rotateZ(PI / 2 - 1.1); q.rotateX(PI / 2); q.translate(0, 0, -r); return q; }); me(lim(.82, .045), wd, 0, 0, 0, { p: b }); me(lim(.76, .018), ed, 0, .035, -.05, { p: b, c: false }); me(gCyl(.06, .06, .3, 8), M.glove, 0, 0, 0, { p: b, r: [0, 0, PI / 2] }); const tx = Math.sin(1.1) * .82, tz = Math.cos(1.1) * .82 - .82; for (const s of [-1, 1]) { me(gSph(.07, 8, 6), M.brass, s * tx, 0, tz, { p: b }); me(gCone(.05, .2, 5), M.brass, s * (tx + .05), 0, tz - .09, { p: b, r: [-PI / 2, 0, -s * .5] }); } me(gCyl(.09, .11, .14, 6), M.brass, 0, .1, .02, { p: b }); me(gSph(.075, 10, 8), ed, 0, .2, .02, { p: b, c: false });
      const sm = new THREE.MeshBasicMaterial({ color: col(0xfff0d0).multiplyScalar(1.3) }), st = [-1, 1].map(() => me(gBox(.018, .018, 1), sm, 0, 0, 0, { p: b, c: false })), ar = grp(b); me(gCyl(.02, .02, 1.05, 6), wd, 0, 0, .5, { p: ar, r: [PI / 2, 0, 0], c: false }); me(gCone(.075, .26, 4), ed, 0, 0, 1.14, { p: ar, r: [PI / 2, 0, 0], c: false }); for (let i = 0; i < 3; i++) me(gBox(.012, .13, .2), M.trim, Math.sin(i / 3 * TAU) * .055, Math.cos(i / 3 * TAU) * .055, .08, { p: ar, r: [0, 0, -i / 3 * TAU], c: false }); weps.bow = g; g.userData.ed = ed; g.userData.o = o; g.userData.b = { st, ar, tx, tz, d: 0, v: 0 }; }
  },
  mesh() {
    const U = mkU(0x3a1f10), ir = charMat(0x5c6b80, U, { r: .3, m: .8 }), br = charMat(0xb9803a, U, { r: .35, m: .75 }); this.ed = new THREE.MeshBasicMaterial({ color: col(0x58d6e6).multiplyScalar(2) }); this.g = [0, 1, 2].map(() => { const g = grp(Gfx.scene), k = grp(g, 0, 0, -.1); this.anc(k, ir, br, this.ed); g.visible = false; return g; });
    this.N = 30; const im = this.ch = new THREE.InstancedMesh(gTor(.075, .024, 5, 9), ir, this.N * 2); im.frustumCulled = false; im.castShadow = true; im.count = 0; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); Gfx.scene.add(im);
    const lm = this.ln = new THREE.Mesh(geo('aim', () => { const q = new THREE.PlaneGeometry(1, 1); q.rotateX(-PI / 2); q.translate(0, 0, .5); return q; }), new THREE.ShaderMaterial({ uniforms: { u: { value: 0 }, f: { value: 0 }, t: { value: 0 }, l: { value: 1 }, c: { value: new Col() } }, vertexShader: 'varying vec2 v;void main(){v=vec2(position.x*2.,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float u,f,t,l;uniform vec3 c;void main(){float e=smoothstep(1.,.2,abs(v.x));float d=smoothstep(.35,.5,abs(fract(v.y*l*.55-t*2.2)-.5)*2.);float k=(1.-v.y)*smoothstep(0.,.06,v.y);gl_FragColor=vec4(mix(c,vec3(1.,.95,.8),f)*e*k*(.16+.5*u*mix(d,1.,f)+f*1.3),1.);}', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); lm.frustumCulled = false; lm.renderOrder = 5; lm.visible = false; Gfx.scene.add(lm);
  },
  /* 사슬 한 줄 */
  link(k, x0, y0, z0, x1, y1, z1, n, sag) { for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = Math.atan2(x1 - x0, z1 - z0); this.ch.setMatrixAt(k + i, mx4(lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(u * PI) * sag, lerp(z0, z1, u), i % 2 ? PI / 2 : 0, y + PI / 2, 0, 1.25)); } return k + n; },
  vis(dt) {
    const m = P.m; if (!m) return; if (!this.g) this.mesh(); const pl = G.mode === 'play' && !P.dead, an = pl && P.w === 'anchor', fly = an && An.m !== 'idle', sz = P.sz || 1; if (P.w === 'anchor') m.weps.anchor.visible = !fly; this.ed.color.copy(m.weps.anchor.userData.ed.color);
    let k = 0; const [A, B, D] = this.g; A.visible = fly; B.visible = an && An.m === 'spin' && P.wl > 6; D.visible = false;
    if (fly) { const lv = 1 + .05 * (P.wl - 1), sp = An.m === 'spin', s = (sp ? [1.55, 1.95, 2.4][An.st] : 1.55 + An.s0 * .42) * lv * Math.min(1.5, sz); this.sc = damp(this.sc || 1, s, 10, dt); const y = sp ? .95 + Math.sin(An.ang * 2) * .08 : .75, a = Math.atan2(An.x - P.x, An.z - P.z), hx = P.x + Math.sin(sp ? An.ang : P.yaw) * .62 * sz, hz = P.z + Math.cos(sp ? An.ang : P.yaw) * .62 * sz, d = hyp(An.x - hx, An.z - hz); A.position.set(An.x, y, An.z); A.scale.setScalar(this.sc); A.rotation.set(0, a, sp ? .5 : 0); k = this.link(k, hx, .98, hz, An.x, y, An.z, Math.max(2, Math.min(this.N, Math.round(d / .16))), sp ? .05 : .2);
      if (B.visible) { const x = 2 * P.x - An.x, z = 2 * P.z - An.z; B.position.set(x, y, z); B.scale.setScalar(this.sc); B.rotation.set(0, a + PI, .5); k = this.link(k, 2 * P.x - hx, .98, 2 * P.z - hz, x, y, z, Math.max(2, Math.min(this.N, Math.round(d / .16))), .05); }
      if (sp && An.st && chance(dt * 40)) FX.p({ x: An.x, y: .8, z: An.z, vy: 1, c: FXC(), k: 1.6, L: .3, s: .2, s2: .03, ty: 1 }); if (sp) Gfx.light(An.x, 1.3, An.z, FXC(), 14 + An.st * 8, 6, .5); }
    if (An.dr) { const q = An.dr; q.t += dt; const u = Math.min(1, q.t / .2); D.visible = q.t < 1.05 && an; D.position.set(q.x, lerp(13, 1.75, u * u), q.z); D.rotation.set(PI / 2, 0, 0); D.scale.setScalar(2.4 * (q.t > .85 ? 1 - (q.t - .85) / .2 : 1)); if (q.t > 1.05) An.dr = null; }
    this.ch.count = k; if (k) this.ch.instanceMatrix.needsUpdate = true;
    { /* 활시위 */ const b = m.weps.bow.userData.b, a = P.act, dr = P.w === 'bow' && a && a.arm && a.c.arm === 'draw' ? a : null; if (P.w === 'bow') { if (dr) { b.d = dr.u; b.v = 0; } else { b.v += (-b.d * 900 - b.v * 14) * Math.min(dt, .02); b.d = clamp(b.d + b.v * Math.min(dt, .02), -.2, 1); } const z = b.tz - .52 * b.d; b.st.forEach((s, i) => { const x = (i ? 1 : -1) * b.tx, l = hyp(x, b.tz - z); s.position.set(x / 2, 0, (z + b.tz) / 2); s.scale.z = l; s.rotation.y = Math.atan2(x, b.tz - z); }); b.ar.visible = !!dr || !pl; b.ar.position.z = z; }
      const ln = this.ln, on = !!dr && pl && !G.modal; ln.visible = on; if (on) { const F = this.bow.full(), pf = dr.t >= F && dr.t < F + this.bow.PW ? 1 : 0, U = ln.material.uniforms, L = 6 + 11 * dr.u; ln.position.set(P.x, .08, P.z); ln.rotation.y = dr.yaw; ln.scale.set(.5 + (.35 + pf * .5) * dr.u, 1, L); U.u.value = dr.u; U.f.value = damp(U.f.value, pf, pf ? 60 : 16, dt); U.t.value = G.t % 50; U.l.value = L; U.c.value.set(FXC()); m.pop = Math.max(m.pop, pf * .6); } }
  },
  /* 처음 몇 번은 어떻게 쓰는지 적어 줌 */
  hint(c, u) { const w = P.w; if (!ARM[w] || Run.st !== 'fight' || G.cine > 0 || P.dead) return; const p = Gfx.proj(P.x, 2.9 * (P.sz || 1), P.z), a = P.act, d = a && a.arm; let t = ''; if (w === 'bow' && Guide.tip('bow') < 5) { const F = this.bow.full(); t = d && a.c.arm === 'draw' ? (a.t >= F && a.t < F + this.bow.PW ? '지금 놓기' : a.u < 1 ? '당기는 중' : '') : '누르고 있기'; } if (w === 'anchor' && Guide.tip('anc') < 4) { t = An.m === 'spin' ? (An.st > 1 ? '손을 떼면 날아간다' : '계속 누르고 있기') : An.m === 'idle' ? '누르고 있기' : ''; if (An.m === 'out' && this.lm !== 'out' && An.s0 > 1) Guide.learn('anc'); this.lm = An.m; } if (t) Guide.txt(c, t, p[0], p[1] - 6 * u, 18 * u, t === '지금 놓기' ? '#fff' : Guide.C); }
};
/* 물기둥 */
function spout(x, z, r, c) { if (G.sim) return; for (let i = 0; i < 22; i++) { const a = rand(TAU), q = rand(r * .35); FX.p({ x: x + Math.sin(a) * q, y: .2, z: z + Math.cos(a) * q, vx: Math.sin(a) * rand(1, 4), vz: Math.cos(a) * rand(1, 4), vy: rand(7, 17), c: i % 3 ? c : 0xeaffff, k: 1.3, L: rand(.4, .75), s: rand(.25, .6), s2: .08, g: -26, ty: i % 2 ? 1 : 2, a: .9 }); } FX.ring(x, z, r * 1.1, c, .4, .12, 1.8); FX.smoke(x, .3, z, 4, 0xbfe6f0, r * .4, r, .3); }
{ const gp = Guide.props; Guide.props = function (c, u) { gp.call(this, c, u); ARM.hint(c, u); }; }
