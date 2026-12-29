'use strict';
/* 플레이어: 이동, 공격, 회피, 능력 발동 */
const WEAPONS = {
  sword: {
    n: '등검', d: '균형 잡힌 3연격, 마지막 타가 넓게 돌며 적 탄을 지운다', sp: '초승달 베기: 적을 꿰뚫는 빛의 칼날', cost: 0, ic: 'sword', c: 0xff9a3a, bars: [3, 3, 3],
    combo: [{ dur: .30, hit: .075, arc: 2.5, range: 3.5, dmg: 15, kb: 7, sw: 1 }, { dur: .30, hit: .075, arc: 2.5, range: 3.5, dmg: 15, kb: 7, sw: -1 }, { dur: .48, hit: .13, arc: TAU * .98, range: 4.05, dmg: 32, kb: 15, sw: 1, heavy: 1, fin: 1 }],
    dash: { dur: .34, hit: .06, arc: 2.0, range: 4.3, dmg: 26, kb: 11, sw: 1, heavy: 1 }
  },
  hammer: {
    n: '종 망치', d: '느리지만 한 방이 무거워 적을 벽까지 날려 보낸다', sp: '울림: 주변을 밀어내고 기절시키는 종소리', cost: 40, ic: 'hammer', c: 0xffc04a, bars: [5, 1, 2],
    combo: [{ dur: .53, hit: .2, arc: 2.9, range: 3.85, dmg: 38, kb: 17, sw: 1, heavy: 1 }, { dur: .53, hit: .2, arc: 2.9, range: 3.85, dmg: 38, kb: 17, sw: -1, heavy: 1 }, { dur: .76, hit: .34, slam: 1, range: 4.05, off: 1.9, dmg: 80, kb: 20, heavy: 1, fin: 1 }],
    dash: { dur: .5, hit: .13, arc: 3.6, range: 4.2, dmg: 44, kb: 20, sw: 1, heavy: 1 }
  },
  needle: {
    n: '쌍침', d: '아주 빠른 5연속 찌르기, 붙어서 몰아칠수록 강하다', sp: '바늘비: 부채꼴로 바늘 5개', cost: 70, ic: 'needle', c: 0xffd070, bars: [1, 5, 2],
    combo: [{ dur: .175, hit: .05, arc: 1.05, range: 3.45, dmg: 9, kb: 2.5, sw: 1, stab: 1 }, { dur: .175, hit: .05, arc: 1.05, range: 3.45, dmg: 9, kb: 2.5, sw: -1, stab: 1 }, { dur: .175, hit: .05, arc: 1.05, range: 3.45, dmg: 9, kb: 2.5, sw: 1, stab: 1 }, { dur: .175, hit: .05, arc: 1.05, range: 3.45, dmg: 9, kb: 2.5, sw: -1, stab: 1 }, { dur: .34, hit: .09, arc: 1.3, range: 4.05, dmg: 25, kb: 12, sw: 1, stab: 1, both: 1, heavy: 1, fin: 1 }],
    dash: { dur: .28, hit: .05, arc: 1.4, range: 4.3, dmg: 22, kb: 8, sw: 1, stab: 1, both: 1, heavy: 1 }
  },
  rocket: {
    n: '폭죽총', d: '멀리서 쏘는 폭죽, 세 번째 발은 크게 터진다', sp: '지뢰 폭죽: 던져 두면 잠시 뒤 대폭발', cost: 110, ic: 'rocket', c: 0xff8ad0, bars: [2, 3, 5],
    combo: [{ dur: .27, hit: .05, shot: 1, dmg: 11.5, kb: 4, spd: 25 }, { dur: .27, hit: .05, shot: 1, dmg: 11.5, kb: 4, spd: 25 }, { dur: .52, hit: .1, shot: 2, dmg: 22.5, kb: 12, spd: 20, heavy: 1, fin: 1 }],
    dash: { dur: .36, hit: .05, shot: 3, dmg: 9.5, kb: 6, spd: 24 }
  },
  pan: {
    n: '프라이팬', d: '맞은 적이 야구공처럼 날아가 뒤에 있는 적까지 쓰러뜨리고 적 탄도 받아친다', sp: '달걀 폭탄: 앞쪽 적을 공중으로 튀겨 올렸다가 터뜨린다', cost: 90, ic: 'pan', c: 0xffd8a0, bars: [4, 2, 2],
    combo: [{ dur: .38, hit: .11, arc: 2.6, range: 3.45, dmg: 22, kb: 23, sw: 1, heavy: 1, pan: 1 }, { dur: .38, hit: .11, arc: 2.6, range: 3.45, dmg: 22, kb: 23, sw: -1, heavy: 1, pan: 1 }, { dur: .56, hit: .2, arc: TAU * .98, range: 3.95, dmg: 42, kb: 32, sw: 1, heavy: 1, fin: 1, pan: 1 }],
    dash: { dur: .42, hit: .08, arc: 2.2, range: 4.3, dmg: 34, kb: 30, sw: 1, heavy: 1, pan: 1 }
  }
};
const P = { x: 0, z: 0, vx: 0, vz: 0, lx: 0, lz: 0, yaw: PI, aim: PI, hp: 100, maxHp: 100, b: {}, sk: {}, ps: {}, st: {}, wl: 1, el: null, elv: 0, lv: 1, xp: 0, ar: 1, rg: 1, cd: 1, cn: 0, mg: 3, wm: 1, crit: .05, cdm: 0, arm: 0, sz: 1, w: 'sword', r: .42, dash: 0, act: null, m: null };
function resetP(w) {
  ARM.reset();
  Object.assign(P, { vx: 0, vz: 0, lx: 0, lz: 0, yaw: PI, aim: PI, b: {}, sk: {}, ps: {}, st: {}, wl: 1 + tr('wst'), el: null, elv: 0, lv: 1, xp: 0, lim: 0, big: 0, duckT: undefined, w, act: null, dash: 0, dashN: 2, dashCd: 0, sinceDash: 9, ammo: 3, ammoT: 0, ult: 0, over: 0, gust: 0, storm: 0, stormT: 0, inv: 0, hurtT: 0, hurtB: 0, tgt: null, ci: 0, ciT: 0, combo: 0, comboT: 0, counter: 0, dodge: 0, perfDone: false, starDash: 0, stat: 0, dead: false, hpAdd: 0, rev: tr('rev'), lrev: 0, orbA: 0, stepT: 0, dashBuff: 0, coin: 0, kill: 0, stg: 0, y: 0 });
  calcP(); P.hp = P.maxHp; P.ammo = P.ammoMax; P.dashN = P.dashMax; if (P.m) { P.m.setWeapon(w); Skin.apply(); }
}
function calcP() {
  let h = 100 + tr('hp') + ps('hp') + (P.lv - 1) * 2 + (has('fat') ? 60 : 0) + (P.hpAdd || 0) - (Run.dark >= 7 ? 25 : 0); if (P.b.Lglass !== undefined) h *= .65; P.maxHp = Math.max(20, Math.round(h)); P.hp = Math.min(P.hp, P.maxHp);
  P.dashMax = 2 + tr('dash') + (P.b.gD !== undefined ? 1 : 0); P.ammoMax = 3 + bv('ammo') + tr('ammo'); P.burnMax = P.b.Lfire !== undefined ? 20 : 8; P.chillMax = P.b.Lfrost !== undefined ? 4 : 6;
  P.ar = 1 + ps('area') + tr('area'); P.rg = 1 + (P.wl > 1 ? .18 : 0) + (P.wl > 4 ? .18 : 0) + (P.ar - 1) * .5; P.cd = Math.max(.35, 1 - ps('cdr') - tr('cdr')); P.cn = Math.round(ps('cnt')) + tr('cnt') + (has('twin') ? 1 : 0); P.mg = 3.1 * (1 + ps('mag') + tr('mag')); P.wm = (1 + .16 * (P.wl - 1)) * (P.wl > 3 ? 1.2 : 1);
  if (rule('heart1')) { P.maxHp = Math.round(P.maxHp * .5); P.hp = Math.min(P.hp, P.maxHp); } if (rule('dash1')) P.dashMax = 1;
  P.crit = .05 + ps('crit') + tr('crit'); P.cdm = (P.ps.crit || 0) * .12 + tr('cdm'); P.arm = Math.min(.7, ps('armor') + tr('arm')); P.sz = has('fat') ? 1.4 : has('tiny') ? .7 : 1; P.r = .42 * Math.min(1.15, P.sz); if (P.big > 0) { P.sz *= 2.4; P.rg *= 1.75; P.ar *= 1.25; P.r = .7; } if (P.m) for (const k in P.m.weps) { const s = 1 + .05 * (P.wl - 1) + (P.wl > 6 ? .22 : 0); P.m.weps[k].scale.setScalar(s); if (P.m.weps[k].userData.o) P.m.weps[k].userData.o.scale.setScalar(s); }
}
const has = id => P.b[id] !== undefined;
const atkSpd = () => 1 + ps('haste') + tr('as') + (P.wl > 5 ? .15 : 0) + (P.gust > 0 ? bv('gU') : 0) + (P.over > 0 ? .1 : 0) + (P.stg ? .3 : 0);
const movSpd = () => 8.5 * ((MUT[Run.mut] || MUT.none).pm || 1) * (1 + ps('move') + tr('move') + (has('tiny') ? .16 : 0) + (P.gust > 0 ? bv('gU') : 0));
function dmgMul() {
  let s = 1 + ps('pow') + tr('atk') + (has('fat') ? .2 : 0) + bv('Lglass') + bv('greed') * Math.floor((Run.coin || 0) / 50) + bv('combo') * Math.min(40, P.combo); const h = P.hp / P.maxHp;
  if (h < .4) s += bv('low'); if (h > .8) s += bv('full'); if (P.over > 0) s += .3; if (P.lit) s += .25; s *= (1 + .03 * (P.lv - 1)) * (1 + .07 * (P.lim || 0)) * (P.big > 0 ? 1.7 : 1) * (P.stg ? 1.7 : 1) * ((MUT[Run.mut] || MUT.none).pd || 1); if (has('dice')) s *= rand(.3, 3); return s;
}
/* 일정 시간 살아 있는 것들: fn(dt)가 true를 주면 끝 */
const Ob = { l: [], add(fn, end) { this.l.push({ fn, end }); }, tick(dt) { for (let i = this.l.length - 1; i >= 0; i--) { const o = this.l[i]; if (o && o.fn(dt)) { const k = this.l.indexOf(o); if (k >= 0) this.l.splice(k, 1); if (o.end) o.end(); } } }, clear() { for (const o of this.l) if (o.end) o.end(); this.l = []; }, after(t, fn) { this.add(dt => { t -= dt; if (t <= 0) { fn(); return true; } }); } };
const Pj = [];
/* 초승달 칼날 그림 */
const Wave = { pool: [], get() { if (G.sim) return null; let m = this.pool.find(m => !m.visible); if (!m && this.pool.length > 44) return null; if (!m) { const g = geo('wv', () => { const a = new THREE.PlaneGeometry(2, 2); a.rotateX(-PI / 2); return a; }); m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { c: { value: new Col() }, k: { value: 1 }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NOISE + 'varying vec2 u;uniform vec3 c;uniform float k,t;void main(){float a=length(u),b=length(u+vec2(0.,.42));float m=smoothstep(1.,.93,a)*smoothstep(.93,1.12,b);float e=smoothstep(.8,.97,a)*m;float n=.6+.6*vn(vec2(u.x*5.,u.y*4.-t*9.));gl_FragColor=vec4((c*m*n*1.35+mix(c,vec3(1.,.96,.88),.6)*e*1.7)*k,1.);}', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.renderOrder = 11; m.frustumCulled = false; heroWin(m.material); this.pool.push(m); Gfx.scene.add(m); } m.visible = true; return m; } };

/* 조준 */
const _ray = !window.THREE ? null : new THREE.Raycaster(), _pl = new THREE.Plane(new V3(0, 1, 0), -.9), _nd = new THREE.Vector2(), _pt = new V3();
function nearest(x, z, max = 99, f) { let b = null, d = max; for (const e of En.l) { if (e.dead || e.born > 0 || (f && !f(e))) continue; const q = hyp(e.x - x, e.z - z) - e.r; if (q < d) { d = q; b = e; } } return b; }
const aimMouse = () => Save.d.set.aim === 'mouse' && In.src === 'mouse' && !G.bot;
/* 기본은 캐릭터가 보는 쪽. 방향키를 누르고 있으면 그 방향이 곧 보는 쪽 */
function updAim() {
  if (G.bot && !G.bot.face) { P.aim = G.bot.aim; return; }
  if (!aimMouse()) { const [x, z] = In.move(); P.aim = hyp(x, z) > .2 ? Math.atan2(x, z) : P.yaw; return; }
  _nd.set(In.nx, In.ny); _ray.setFromCamera(_nd, Gfx.cam); if (_ray.ray.intersectPlane(_pl, _pt)) { const dx = _pt.x - P.x, dz = _pt.z - P.z; if (hyp(dx, dz) > .2) P.aim = Math.atan2(dx, dz); P.ax = _pt.x; P.az = _pt.z; }
}
/* 보는 쪽 부채꼴 안에 든 적에게만 살짝 맞춰 줌. 등 뒤 적으로는 절대 돌지 않음 */
function assist(yaw, rng, w, prop) {
  P.tgt = null; if (G.bot && !G.bot.face) return yaw; if (aimMouse()) w *= .5; else if (In.src === 'touch') w *= 1.4; let b = null, bs = 1;
  for (const e of En.l) { if (e.dead || e.born > 0 || e.inv) continue; const d = hyp(e.x - P.x, e.z - P.z) - e.r; if (d > rng) continue; const a = Math.abs(angDiff(yawOf(e.x - P.x, e.z - P.z), yaw)) - Math.min(.35, e.r / Math.max(1, d + e.r) * .6), s = Math.max(0, a) / w * .72 + Math.max(0, d) / rng * .28; if (a < w && s < bs) { bs = s; b = e; } }
  if (b) { P.tgt = b; return yawOf(b.x - P.x, b.z - P.z); }
  if (prop) for (const q of W.braz.concat(W.pots)) { if (q.dead || (q.k === 'braz' && q.st !== 0)) continue; const d = hyp(q.x - P.x, q.z - P.z), a = Math.abs(angDiff(yawOf(q.x - P.x, q.z - P.z), yaw)); if (d < 3.4 && a < w * .8 && a / w < bs) { bs = a / w; b = q; } }
  return b ? yawOf(b.x - P.x, b.z - P.z) : yaw;
}

function tickP(dt) {
  if (P.dead) return; const dec = k => { if (P[k] > 0) P[k] -= dt; }; ['inv', 'hurtT', 'hurtB', 'over', 'gust', 'counter', 'dodge', 'starDash', 'dashBuff', 'storm'].forEach(dec);
  P.sinceDash += dt; if (P.ciT > 0) { P.ciT -= dt; if (P.ciT <= 0) P.ci = 0; } if (P.comboT > 0) { P.comboT -= dt; if (P.comboT <= 0) P.combo = 0; }
  if (P.dashN < P.dashMax) { P.dashCd -= dt * (1 + (has('gP2') ? .2 : 0)) * (has('Lgale') ? 2 : 1); if (P.dashCd <= 0) { P.dashN++; P.dashCd = .82; } }
  if (P.ammo < P.ammoMax) { P.ammoT += dt * (1 + tr('ammo') * .2 + (has('ammo') ? .3 : 0)) / (3.6 * P.cd); if (P.ammoT >= 1) { P.ammoT = 0; P.ammo++; } }
  P.lit = W.inLight(P.x, P.z); { const rg = ps('regen') + tr('regen'); if (rg && P.hp < P.maxHp && Run.st === 'fight') P.hp = Math.min(P.maxHp, P.hp + rg * dt * (Run.dark >= 4 ? .65 : 1)); } if (has('Lsun') && En.l.length) P.ult = Math.min(100, P.ult + 3 * dt);
  Big.tick(dt); updAim(); if (Ride.on) { Ride.step(dt); return tickSkills(dt); } if (ARM[P.w]) ARM[P.w].step(dt); const [ix, iz] = In.move(), il = hyp(ix, iz);
  // 대시
  if (In.buf.dash > 0 && P.dashN > 0 && P.dash <= .03 && !(P.act && P.act.k === 'ult')) { In.eat('dash'); startDash(il > .1 ? Math.atan2(ix, iz) : P.yaw); }
  if (P.dash > 0) {
    P.dash -= dt; const s = P.dashSpd * lerp(.62, 1.42, sat(P.dash / P.dashT)); P.vx = Math.sin(P.dashYaw) * s; P.vz = Math.cos(P.dashYaw) * s; P.yaw = P.dashYaw;
    if (has('fD') || G.sim === false) { P.stepT -= dt; if (P.stepT <= 0) { P.stepT = .035; if (has('fD')) firePatch(P.x, P.z, 1.05, bv('fD'), 3); if (!G.sim) { FX.p({ x: P.x, y: .8, z: P.z, c: FLAME(), k: 1.1, L: .3, s: 1.7, s2: .5, ty: 0 }); FX.smoke(P.x, .2, P.z, 1, 0x554a44, .7, 1, .3); } } }
    if (has('gD')) for (const e of En.l) if (!e.dead && !(e.born > 0) && !P.dashHit.has(e) && hyp(e.x - P.x, e.z - P.z) < e.r + 1.1) { P.dashHit.add(e); hitEnemy(e, bv('gD'), { src: 'dash', np: 1, kx: P.vx * .3, kz: P.vz * .3, c: 0x6ff0b0 }); }
    if (P.dash <= 0) { const q = il > .1 ? movSpd() * 1.12 : movSpd() * .35, y = il > .1 ? Math.atan2(ix, iz) : P.dashYaw; P.vx = Math.sin(y) * q; P.vz = Math.cos(y) * q; P.sinceDash = 0; if (has('sD')) { const d = bv('sD'); aoe(P.x, P.z, 3.4, e => { zapHit(e, d); if (!e.boss) stun(e, .5); }); if (!G.sim) { FX.ring(P.x, P.z, 3.4, 0xffe04d, .35); Snd.p('zap'); for (let i = 0; i < 6; i++) { const a = rand(TAU); FX.bolt(P.x, .8, P.z, P.x + Math.sin(a) * 3.2, .2, P.z + Math.cos(a) * 3.2, 0xffe04d, .14, .18, .5); } } } }
  } else {
    // 점화 / 특수 / 공격
    const a = P.act;
    if (In.buf.ult > 0 && P.ult >= 100 && !(a && a.k === 'ult')) { In.eat('ult'); P.act = { k: 'ult', t: 0, dur: .46 }; P.inv = 1.1; Snd.p('ultgo'); if (!G.sim) { Gfx.flash(0xffc070, .25); slowmo(.4, .4); FX.ring(P.x, P.z, 5, 0xffa040, .4, .2, 2); } }
    else if (!a || (a.k === 'atk' && a.t / a.dur > (a.c.heavy ? .72 : .56)) || (a.k === 'spc' && a.t / a.dur > .6) || (a.hold && In.buf.spc > 0 && P.ammo > 0)) {
      if (In.buf.spc > 0 && P.ammo > 0) { In.eat('spc'); P.ammo--; const y = assist(P.aim, 14, .55, true); P.act = { k: 'spc', t: 0, dur: P.w === 'hammer' ? .4 : .28, yaw: y }; P.yaw = y; P.ci = 0; }
      else if (In.buf.spc > .22 && P.ammo <= 0) { In.eat('spc'); Snd.p('deny'); }
      else if (In.buf.atk > 0 || In.atk || In.patk) { In.eat('atk'); startAtk(); } else if (a && a.t >= a.dur) P.act = null;
    }
    const b = P.act, wantAtk = In.atk || In.patk || In.buf.atk > 0;
    if (b) {
      b.t += dt; if (b.k === 'atk') tickAtk(b, dt); else if (b.k === 'spc') { if (!b.done && b.t > (P.w === 'hammer' ? .15 : .06)) { b.done = true; special(b.yaw); } } else if (b.k === 'ult') { if (!b.done && b.t > .36) { b.done = true; ultimate(); } }
      // 때린 뒤에는 움직이기만 해도 후딜이 끊김
      if (P.act === b && b.done && b.k !== 'ult' && il > .1 && !wantAtk && b.t > (b.hitT || .06) + (b.k === 'spc' ? .1 : b.c.heavy ? .13 : .06)) P.act = null;
      else if (b.t >= b.dur && P.act === b && !(wantAtk && b.k === 'atk')) P.act = null;
    }
    const c = P.act, mv = !c ? 1 : c.k === 'ult' ? 0 : c.k === 'spc' ? .55 : P.w === 'rocket' ? .82 : c.arm && ARM[P.w] ? ARM[P.w].mv(c.c) : (c.done ? { sword: .84, hammer: .7, needle: .9, pan: .8 } : { sword: .6, hammer: .5, needle: .76, pan: .58 })[P.w], sp = movSpd() * mv * (En.l.length || Run.st === 'fight' ? 1 : 1.25);
    const ac = il > .1 ? 30 : 24; P.vx = damp(P.vx, ix * sp, ac, dt); P.vz = damp(P.vz, iz * sp, ac, dt);
    if (!c && il > .1) P.yaw = angTo(P.yaw, Math.atan2(ix, iz), 34 * dt); else if (!c && aimMouse() && En.l.length) P.yaw = angTo(P.yaw, P.aim, 18 * dt);
  }
  const k = Math.exp(-9 * dt); P.lx *= k; P.lz *= k; if (P.pull) { P.x += P.pull[0] * dt; P.z += P.pull[1] * dt; P.pull = null; }
  P.x += (P.vx + P.lx) * dt; P.z += (P.vz + P.lz) * dt; if (!W.open(P.x, P.z)) W.rescue(P); W.collide(P, P.r);
  for (const e of En.l) if (!e.dead && !(e.born > 0) && P.dash <= 0 && !e.ghost) { const dx = P.x - e.x, dz = P.z - e.z; if (dx > 3 || dx < -3 || dz > 3 || dz < -3) continue; const d = hyp(dx, dz) || .01, q = e.r * .85 + P.r; if (d < q) { const m = q - d, k = e.mob ? .06 : .4; P.x += dx / d * m * k; P.z += dz / d * m * k; if (e.mob && !e.D.stat) { e.x -= dx / d * m * .55; e.z -= dz / d * m * .55; if (has('fat')) { e.kx = -dx / d * 9; e.kz = -dz / d * 9; } } } } W.collide(P, P.r);
  if (has('sP2')) { P.stat = Math.min(16, P.stat + hyp(P.vx, P.vz) * dt); if (P.stat >= 16 && !G.sim && chance(dt * 12)) { const a = rand(TAU); FX.bolt(P.x, 1, P.z, P.x + Math.sin(a), rand(2), P.z + Math.cos(a), 0xffe04d, .06, .1, .3); } }
  tickSkills(dt); if (has('orb')) { P.orbA += dt * 3.4; for (let i = 0; i < 2; i++) { const a = P.orbA + i * PI, x = P.x + Math.sin(a) * 2.5, z = P.z + Math.cos(a) * 2.5; for (const e of En.l) if (!e.dead && !(e.born > 0) && (e.orbT || 0) < G.t && hyp(e.x - x, e.z - z) < e.r + .45) { e.orbT = G.t + .55; hitEnemy(e, bv('orb'), { np: 1, kx: Math.sin(a) * 5, kz: Math.cos(a) * 5, c: 0xffc070 }); } if (!G.sim) { FX.p({ x, y: 1, z, c: 0xffa040, k: 2.4, L: .16, s: .62, s2: .1, ty: 0 }); if (chance(dt * 20)) FX.embers(x, 1, z, 1, 0xffa040, .1, 1); if (i === 0) Gfx.light(x, 1.2, z, 0xffa040, 10, 5, .1); } } }
  if (P.storm > 0) { P.stormT -= dt; if (P.stormT <= 0) { P.stormT = .26; const l = En.l.filter(e => !e.dead && !(e.born > 0)); if (l.length) { const e = pick(l); strike(e.x, e.z); zapHit(e, bv('sU')); } } }
}
const FLAME = () => { const e = Boon.mainEl(); return e ? FLC[e][0] : 0xff8a30; };
function startDash(yaw) {
  P.act = null; P.dashN--; if (P.dashCd <= 0 || P.dashN === P.dashMax - 1) P.dashCd = .82; const len = 5.1 * (1 + bv('dash1') * .6); P.dash = P.dashT = .17; P.dashSpd = len / .17; P.dashYaw = yaw; P.dodge = .24 + (has('per') ? .1 : 0) + tr('perf'); P.inv = Math.max(P.inv, .25); P.perfDone = false; P.dashHit = new Set(); P.ciT = .5; if (sl('mine')) mines(); P.lx = P.lz = 0; P.stepT = 0; if (has('tD')) P.starDash = 1.2; if (has('dash1')) P.dashBuff = 1.5; Snd.p('dash');
  if (P.m) P.m.sq = -.8; if (!G.sim) { FX.smoke(P.x, .2, P.z, 4, 0x6a5e54, .7, 3, .4); FX.ring(P.x, P.z, 1.5, FLAME(), .25, .2, 1); }
  if (has('Lgale')) windBlade(P.x, P.z, yaw, 22);
  if (has('iD')) { const x = P.x, z = P.z, d = bv('iD'); if (!G.sim) FX.p({ x, y: 1, z, c: 0x74d4ff, k: 1.2, L: .75, s: 2.2, s2: 2.6, ty: 4, r: 0 }); Ob.after(.7, () => { aoe(x, z, 3.1, e => { hitEnemy(e, d, { np: 1, c: 0x74d4ff }); chill(e, 3); }); if (!G.sim) { FX.boom(x, z, 2.4, 0x74d4ff, { sm: 0x9fc8e0 }); Snd.p('freeze'); } }); }
}
const ATKW = { pan: [5.2, .82], sword: [5.2, .82], hammer: [5.4, .82], needle: [5, .72], rocket: [15, .42] };
function startAtk() {
  if (ARM[P.w]) return ARM[P.w].start();
  const Wp = WEAPONS[P.w]; let c; if (P.sinceDash < .22) { c = Wp.dash; P.ci = 0; } else { c = Wp.combo[P.ci]; P.ci = (P.ci + 1) % Wp.combo.length; } P.ciT = .85;
  const y = assist(P.aim, ...ATKW[P.w], true), as = atkSpd(); P.act = { k: 'atk', c, t: 0, dur: c.dur / as, hitT: c.hit / as, yaw: y, done: false, last: c.fin }; P.yaw = y;
}
function tickAtk(a, dt) {
  if (a.arm) return ARM[P.w] && ARM[P.w].tick(a, dt);
  if (a.done) return; const c = a.c;
  if (a.t < a.hitT) { const w = assist(P.aim, ...ATKW[P.w], true), y = angTo(a.yaw, w, 26 * dt); if (y !== a.yaw) a.yaw = P.yaw = y; return; }
  a.done = true; onSwing(c, a.yaw); if (c.shot) return fireShot(c, a.yaw); melee(c, a.yaw); if (c.fin && has('gA')) windBlade(P.x, P.z, a.yaw, bv('gA'));
}
const FXC = () => { const id = Boon.slotOf('atk'); return id ? EL[BID[id].el].h : WEAPONS[P.w].c; };
function melee(c, yaw) {
  const c0 = c; c = Object.assign({}, c, { range: c.range * P.rg }); if (P.w === 'sword' && P.wl > 6 && !c.slam) { c.arc = TAU * .98; c.range *= 1.12; } wpBonus(c0, yaw);
  const cl = FXC(), px = P.x, pz = P.z; let n = 0, ox = 0, oz = 0; if (c.slam) { ox = Math.sin(yaw) * c.off; oz = Math.cos(yaw) * c.off; }
  Snd.p(c.heavy ? 'slashB' : 'slash', P.w === 'needle' && !c.heavy ? .7 : 1);
  if (!G.sim) {
    if (c.slam) { FX.boom(px + ox, pz + oz, c.range * .8, cl); shake(.42); Snd.p('slam'); }
    else if (c.stab) { const off = c.both ? [-.22, .22] : [c.sw * -.22]; for (const o of off) { const sx = px + Math.cos(yaw) * o, sz = pz - Math.sin(yaw) * o; for (let i = 0; i < (c.both ? 7 : 4); i++) FX.p({ x: sx + Math.sin(yaw) * (.8 + i * .42), y: .95 + rand(-.05, .05), z: sz + Math.cos(yaw) * (.8 + i * .42), vx: Math.sin(yaw) * 22, vz: Math.cos(yaw) * 22, c: i % 2 ? 0xfff0d0 : cl, k: 2.2, L: .13 + i * .01, s: .2, s2: .02, ty: 1, st: .2, dr: 9 }); FX.star(sx + Math.sin(yaw) * c.range * .92, .95, sz + Math.cos(yaw) * c.range * .92, c.both ? 1.6 : .9, cl, .12); } if (c.both) FX.slash(px, .95, pz, yaw, 1.2, c.range + .3, 1.1, 1, cl, .2, { follow: P }); }
    else { const full = c.arc > 5; FX.slash(px, .95, pz, yaw, full ? .9 : .7, c.range + .35, c.arc + .35, c.sw * -1, cl, full ? .36 : .25, { tilt: full ? .04 : .1, roll: full ? 0 : c.sw * .22, follow: P }); if (c.heavy) FX.slash(px, .7, pz, yaw + .2, .5, c.range * .85, c.arc, c.sw * -1, 0xffe2b0, .3, { k: .5, follow: P }); L.add(px + Math.sin(yaw) * 1.6, 1.4, pz + Math.cos(yaw) * 1.6, cl, c.heavy ? 60 : 30, 8, .16); }
  }
  for (const e of En.l.slice()) { if (e.dead || e.born > 0) continue; const dx = e.x - px - ox, dz = e.z - pz - oz, d = hyp(dx, dz); if (d - e.r > c.range) continue; if (!c.slam && c.arc < 6) { const w = c.arc / 2 + Math.asin(Math.min(1, e.r / Math.max(d, e.r))); if (Math.abs(angDiff(Math.atan2(dx, dz), yaw)) > w) continue; } const ky = c.arc > 5 || c.slam ? Math.atan2(e.x - px, e.z - pz) : lerp(0, angDiff(Math.atan2(dx, dz), yaw), .5) + yaw; if (hitEnemy(e, c.dmg, { src: 'atk', heavy: c.heavy, fin: c.fin, pan: c.pan, kx: Math.sin(ky) * c.kb, kz: Math.cos(ky) * c.kb, yaw, sw: c.sw })) n++; }
  if (!G.sim) W.cutGrass(px + ox, pz + oz, c.range + .2, c.slam || c.arc > 6 ? null : yaw, c.arc);
  const inA = (x, z, r) => { const dx = x - px - ox, dz = z - pz - oz, d = hyp(dx, dz); return d - r < c.range && (c.slam || c.arc > 6 || Math.abs(angDiff(Math.atan2(dx, dz), yaw)) < c.arc / 2 + .35); }; Ball.tryHit(inA, yaw, c.heavy); Mach.tryHit(inA); Crate.tryHit(inA); Cart.tryHit(inA, yaw, c.heavy);
  if (c.pan) { let k = 0; for (const b of En.b) if (!b.dead && inA(b.x, b.z, b.r + .4)) { b.dead = true; k++; const y = yaw + rand(-.25, .25); Pj.push({ x: b.x, z: b.z, y: 1, vx: Math.sin(y) * 26, vz: Math.cos(y) * 26, r: .4, dmg: 34, L: .8, src: 'atk', c: 0xffe0a0, k: 'shot', kb: 14, heavy: 1, hit: new Set(), vs: .8, nof: 1, pierce: true }); } if (n) Snd.p('pan', Math.min(1.3, .7 + n * .06)); if (k) { Snd.p('pan', 1.4); if (!G.sim) Num.add(px, 3, pz, '받아침', '#ffe27a', 22, 1); P.ult = Math.min(100, P.ult + k); } }
  for (const p of W.pots) if (!p.dead && inA(p.x, p.z, p.r)) W.breakPot(p, yaw); for (const b of W.braz) if (b.st === 0 && inA(b.x, b.z, b.r)) W.igniteBraz(b);
  if (c.fin) for (const b of En.b) if (inA(b.x, b.z, b.r)) { b.dead = true; FX.star(b.x, b.y, b.z, 1, b.c, .15); }
  if (n) onMeleeHit(n, c); useCounter();
}
function useCounter() { if (P.cUsed) { P.cUsed = false; P.counter = 0; } if (P.sUsed) { P.sUsed = false; P.starDash = 0; } }
function onMeleeHit(n, c) { hitstop(c.heavy ? .06 : P.w === 'needle' ? .014 : .026); shake(c.heavy ? .24 : .07); In.rumble(c.heavy ? .7 : .3, c.heavy ? 90 : 45); G.zoom = Math.max(G.zoom, c.heavy ? .5 : .12); if (P.ammo < P.ammoMax) P.ammoT = Math.min(1, P.ammoT + (P.w === 'needle' ? .05 : .085) * Math.min(3, n)); P.inv = Math.max(P.inv, 0); }
function bumpCombo() { P.combo++; P.comboT = 2.8; if (P.combo > Run.maxCombo) Run.maxCombo = P.combo; if (P.combo === 200) Ach.get('combo'); }
/* 폭죽 */
function fireShot(c, yaw) {
  const cl = FXC(), y0 = 1, x = P.x + Math.sin(yaw) * 1.1, z = P.z + Math.cos(yaw) * 1.1; Snd.p('shoot'); shake(c.heavy ? .22 : .07); if (!G.sim) { FX.star(x, y0, z, 1.1, cl, .09); FX.sparks(x, y0, z, 5, cl, 8, yaw, .8); L.add(x, 1.4, z, cl, 30, 7, .1); }
  const mk = (yw, d, sp, big) => Pj.push({ x, z, y: y0, vx: Math.sin(yw) * sp, vz: Math.cos(yw) * sp, r: big ? .42 : .28, dmg: d, L: big ? .75 : .7, src: 'atk', c: cl, k: 'shot', big, kb: c.kb, heavy: c.heavy, fin: c.fin, vs: big ? 1.15 : .7, hit: new Set() });
  if (c.shot === 1) { if (P.wl > 2) { mk(yaw - .07, c.dmg * .8, c.spd); mk(yaw + .07, c.dmg * .8, c.spd); } else mk(yaw + rand(-.03, .03), c.dmg, c.spd); } else if (c.shot === 2) mk(yaw, c.dmg, c.spd, true); else for (let i = -2; i < 3; i++) mk(yaw + i * .16, c.dmg, c.spd);
  if (c.fin && has('gA')) windBlade(P.x, P.z, yaw, bv('gA'));
}
/* 무기 레벨 보너스 */
function wpBonus(c, yaw) {
  const w = P.w, L7 = P.wl > 6; if (P.wl < 3) return; const sh = (y, d, sp, L2, k) => Pj.push({ x: P.x, z: P.z, y: .95, vx: Math.sin(y) * sp, vz: Math.cos(y) * sp, r: .32, dmg: d, L: L2, src: 'atk', c: FXC(), k, kb: 4, hit: new Set(), vs: .55, pierce: L7, nof: 1 });
  if (w === 'sword') { if (L7) for (let i = 0; i < 2; i++) sunBlade(yaw + (i ? .32 : -.32), c.dmg * .75); else if (c.fin) sunBlade(yaw, c.dmg * .8); }
  else if (w === 'pan') { if (L7) { const x = P.x, z = P.z; Ob.after(.13, () => { const cx = x + Math.sin(yaw) * 4.6, cz = z + Math.cos(yaw) * 4.6, r = 3.1 * P.ar; Snd.p('pan', 1.2); Snd.p('slam', .7); shake(.2); if (!G.sim) { FX.slash(x, 1, z, yaw, 2, 7.6 * P.ar, 1.9, -(c.sw || 1), FXC(), .26, { k: .8 }); FX.ring(cx, cz, r, 0xffd8a0, .35, .1, 1.4); } aoe(cx, cz, r, e => { hitEnemy(e, c.dmg * .8, { src: 'atk', np: 1, heavy: 1, sid: 'wp', pan: 1, kx: Math.sin(yaw) * 26, kz: Math.cos(yaw) * 26 }); }); }); } }
  else if (w === 'needle') { if (L7) for (let i = -1; i < 2; i++) sh(yaw + i * .17, c.dmg * .8, 27, .42, 'needle'); else if (c.fin) sh(yaw, c.dmg, 27, .4, 'needle'); }
  else if (w === 'hammer') { if (L7) { for (let i = 1; i < 6; i++) Ob.after(i * .05, () => { const x = P.x + Math.sin(yaw) * (1.4 + i * 1.7), z = P.z + Math.cos(yaw) * (1.4 + i * 1.7); if (!W.open(x, z)) return; FX.boom(x, z, 1.7 * P.ar, 0xffb050); if (i % 2) Snd.p('slam', .5); shake(.12); aoe(x, z, 1.8 * P.ar, e => { hitEnemy(e, c.dmg * .6, { src: 'atk', np: 1, heavy: 1, sid: 'wp', kx: Math.sin(yaw) * 10, kz: Math.cos(yaw) * 10 }); }); }); } if (c.fin) { const x = P.x, z = P.z, r = 5.4 * P.ar; Ob.after(.36 * 0 + .02, () => { FX.ring(x, z, r, 0xffc04a, .5, .1, 3); aoe(x, z, r, e => { const a = yawOf(e.x - x, e.z - z); hitEnemy(e, c.dmg * .4, { src: 'atk', np: 1, heavy: 1, sid: 'wp', kx: Math.sin(a) * 14, kz: Math.cos(a) * 14 }); }); }); } }
}
function sunBlade(yaw, d) { const x = P.x, z = P.z; Pj.push({ x, z, y: .9, vx: Math.sin(yaw) * 20, vz: Math.cos(yaw) * 20, r: 1.15 * P.ar, dmg: d, L: .5, src: 'atk', c: FXC(), k: 'wave', yaw, pierce: true, kb: 6, hit: new Set(), m: Wave.get(), sc: 1.35 * P.ar, nof: 1 }); }
function mines() { const ev = sl('mine') > 5, n = scn('mine', 0), x0 = P.x, z0 = P.z, d = sv('mine', 1), r = (ev ? 2.9 : 2.2) * P.ar; for (let i = 0; i < n; i++) { const a = rand(TAU), q = ev ? rand(1, 5.5) : rand(.3, 2.2), p = { x: x0 + Math.sin(a) * q, z: z0 + Math.cos(a) * q }; W.collide(p, .4); if (!W.open(p.x, p.z)) continue; const cl = pick([0xff6ac0, 0xffd050, 0x6ae0ff, 0x8aff8a, 0xff8a50]); let t = 0; const T0 = .55 + i * .06; Ob.add(dt => { t += dt; if (!G.sim && t < .3) { const u = t / .3; FX.p({ x: lerp(x0, p.x, u), y: .3 + Math.sin(u * PI) * 1.6, z: lerp(z0, p.z, u), c: cl, k: 2, L: .14, s: .5, s2: .1, ty: 0 }); } else if (!G.sim && chance(dt * 40)) FX.sparks(p.x, .4, p.z, 1, cl, 3); if (t > T0) { FX.boom(p.x, p.z, r * .85, cl); if (!G.sim) FX.sparks(p.x, 1, p.z, 10, cl, 12); Snd.p('boom', .55); shake(.08); aoe(p.x, p.z, r, e => { const k = yawOf(e.x - p.x, e.z - p.z); skHit(e, d, 'mine', { heavy: 1, kx: Math.sin(k) * 9, kz: Math.cos(k) * 9 }); }); return true; } }); } }
/* 특수 공격 */
function special(yaw) {
  if (ARM[P.w]) { Snd.p('spc'); return ARM[P.w].spc(yaw); }
  Snd.p('spc'); const cast = {}, id = Boon.slotOf('spc'), cl = id ? EL[BID[id].el].h : 0xffb050, w = P.w; if (P.w !== 'hammer') { P.lx = -Math.sin(yaw) * 3; P.lz = -Math.cos(yaw) * 3; }
  if (w === 'sword') { Pj.push({ x: P.x, z: P.z, y: .9, vx: Math.sin(yaw) * 21, vz: Math.cos(yaw) * 21, r: 1.5 * P.ar, dmg: 34, L: .62, src: 'spc', c: cl, k: 'wave', yaw, pierce: true, kb: 9, hit: new Set(), cast, m: Wave.get(), sc: 1.75 * P.ar, heavy: 1 }); shake(.12); }
  else if (w === 'needle') { for (let i = -2; i < 3; i++) Pj.push({ x: P.x, z: P.z, y: .95, vx: Math.sin(yaw + i * .15) * 27, vz: Math.cos(yaw + i * .15) * 27, r: .34, dmg: 15, L: .55, pierce: true, src: 'spc', c: cl, k: 'needle', kb: 4, hit: new Set(), cast, vs: .5 }); }
  else if (w === 'hammer') { Snd.p('bell', 1); shake(.3); if (!G.sim) { FX.ring(P.x, P.z, 5.2, cl, .5, .12, 3); FX.ring(P.x, P.z, 3.6, 0xfff0c0, .4, .1, 2); Gfx.shockwave(P.x, 1, P.z, .035, 1.1, .45); L.add(P.x, 2, P.z, cl, 80, 12, .3); } aoe(P.x, P.z, 5, e => { const a = yawOf(e.x - P.x, e.z - P.z); hitEnemy(e, 32, { src: 'spc', heavy: 1, kx: Math.sin(a) * 15, kz: Math.cos(a) * 15, cast }); if (!e.boss) stun(e, .85); }); for (const b of En.b) if (hyp(b.x - P.x, b.z - P.z) < 5) b.dead = true; for (const b of W.braz) if (b.st === 0 && hyp(b.x - P.x, b.z - P.z) < 5) W.igniteBraz(b); for (const p of W.pots) if (hyp(p.x - P.x, p.z - P.z) < 5) W.breakPot(p); }
  else if (w === 'pan') { const x = P.x + Math.sin(yaw) * 2.6, z = P.z + Math.cos(yaw) * 2.6, r = 3.6 * P.ar; Snd.p('pan', 1.2); shake(.2); if (!G.sim) { FX.ring(x, z, r, cl, .4, .1, 1.6); FX.sparks(x, .5, z, 16, 0xffe0a0, 9); } const up = near(x, z, r).filter(e => !e.boss && !e.king && !e.D.stat).slice(0, 24); for (const e of up) { stun(e, .75); e.up = .55; e.kx = (x - e.x) * 2.6; e.kz = (z - e.z) * 2.6; } Ob.after(.55, () => { FX.boom(x, z, r * .9, 0xffe08a); if (!G.sim) FX.boom(x, z, r * .5, 0xffffff); Snd.p('boom'); shake(.4); hitstop(.05); aoe(x, z, r + .4, e => { const a = yawOf(e.x - x, e.z - z); hitEnemy(e, 62, { src: 'spc', heavy: 1, pan: 1, kx: Math.sin(a) * 24, kz: Math.cos(a) * 24, cast }); }); for (const b of W.braz) if (b.st === 0 && hyp(b.x - x, b.z - z) < r + .5) W.igniteBraz(b); }); }
  else { const d = clamp(aimMouse() ? hyp(P.ax - P.x, P.az - P.z) : P.tgt ? hyp(P.tgt.x - P.x, P.tgt.z - P.z) : 6, 2, 11); let tx = P.x + Math.sin(yaw) * d, tz = P.z + Math.cos(yaw) * d, t = 0; const sx = P.x, sz = P.z; const tl = FX.tCircle(tx, tz, 3.9, .95, 0, 0xff9ad0); Ob.add(dt => { t += dt; const u = Math.min(1, t / .35), x = lerp(sx, tx, u), z = lerp(sz, tz, u), y = .3 + Math.sin(u * PI) * 2.4; if (!G.sim) { FX.p({ x, y, z, c: cl, k: 2.6, L: .12, s: .9 + Math.sin(t * 40) * .15, s2: .3, ty: 0 }); FX.sparks(x, y, z, 1, 0xffd080, 3); } if (t > .85) { tl.kill(); FX.boom(tx, tz, 3.9, cl); FX.boom(tx, tz, 2.4, 0xffe0a0); Snd.p('boom'); shake(.45); hitstop(.05); aoe(tx, tz, 3.9, e => { const a = yawOf(e.x - tx, e.z - tz); hitEnemy(e, 58, { src: 'spc', heavy: 1, kx: Math.sin(a) * 14, kz: Math.cos(a) * 14, cast }); }); for (const b of W.braz) if (b.st === 0 && hyp(b.x - tx, b.z - tz) < 4) W.igniteBraz(b); for (const p of W.pots) if (hyp(p.x - tx, p.z - tz) < 4) W.breakPot(p); return true; } }); }
}
/* 점화 */
function ultimate() {
  P.ult = 0; P.over = (has('Lsun') ? 11 : 5.5) + tr('over'); const R = 11 * Math.min(1.5, P.ar); Run.ults = (Run.ults || 0) + 1; Snd.p('ultboom'); shake(1); G.zoom = 1.4; En.b.forEach(b => b.dead = true);
  if (!G.sim) { Gfx.flash(0xffe2b0, .75); FX.boom(P.x, P.z, 6.5, 0xff8a30, { y: 1.4 }); FX.ring(P.x, P.z, R * 1.15, 0xffc060, .8, .14, 4); FX.ring(P.x, P.z, R * .8, 0xffffff, .5, .1, 3); Gfx.shockwave(P.x, 1, P.z, .07, 1.5, .7); FX.embers(P.x, .5, P.z, 60, 0xffa040, 6, 7, 2.6); L.add(P.x, 4, P.z, 0xffb060, 320, 30, .9); hitstop(.12); Ult.burst(R); }
  aoe(P.x, P.z, R, e => { const a = yawOf(e.x - P.x, e.z - P.z); hitEnemy(e, 105, { src: 'ult', heavy: 1, kx: Math.sin(a) * 20, kz: Math.cos(a) * 20 }); if (e.dead) return; if (has('fU')) { e.bx = { d: bv('fU') * 5, t: 6 }; } if (has('iU')) freeze(e, bv('iU') * (e.boss ? .5 : 1), true); });
  Crate.tryHit((x, z, r) => hyp(x - P.x, z - P.z) < R + r); for (const b of W.braz) if (b.st !== 1 && !b.free) { b.st = 0; W.igniteBraz(b); } if (has('gU')) P.gust = 7; if (has('sU')) { P.storm = 6; P.stormT = 0; } if (has('tU')) for (let i = 0; i < 12; i++) Ob.after(.15 + i * .13, () => { const e = nearest(P.x + rand(-6, 6), P.z + rand(-6, 6), 30); if (e) meteor(e.x, e.z, bv('tU')); });
}
/* 능력 효과 모음 */
function aoe(x, z, r, fn) { for (const e of near(x, z, r)) if (!e.dead) fn(e); }
function burn(e, n) { if (e.dead) return; e.burn = Math.min(P.burnMax, (e.burn || 0) + n); e.burnT = 4; }
function chill(e, n) { if (e.dead || e.iceImm > 0) return; e.chill = Math.min(P.chillMax, (e.chill || 0) + n); e.chillT = 3.2; if (e.chill >= P.chillMax) freeze(e, e.boss ? .9 : 1.7); }
function freeze(e, t, force) { if (e.dead || (e.iceImm > 0 && !force)) return; if (e.king) { if (e.iceImm > 0) return; t = Math.min(t, .9); } e.chill = 0; e.frz = Math.max(e.frz || 0, t); e.iceImm = t + (e.boss || e.king ? 7 : 2.2); Snd.p('freeze'); if (!G.sim && Fxb.ok('frz', 4)) { FX.sparks(e.x, 1, e.z, 10, 0x9fe4ff, 6); FX.ring(e.x, e.z, e.r + 1.2, 0x74d4ff, .4); } if (e.burn > 0 && has('Dsteam')) { const x = e.x, z = e.z; FX.boom(x, z, 3.4, 0xbfe8ff, { sm: 0xc8d8e0 }); Snd.p('boom', .7); aoe(x, z, 3.4, q => hitEnemy(q, bv('Dsteam'), { np: 1, c: 0xffd0b0, heavy: 1 })); } }
function stun(e, t) { if (e.dead || e.boss || e.king) return; interrupt(e); e.stun = Math.max(e.stun || 0, t); }
function strike(x, z, c = 0xffe04d) { if (G.sim) return; FX.bolt(x + rand(-1, 1), 13, z - 3, x, .1, z, c, .4, .22, 1.3); FX.glow(x, .5, z, 3.6, c, .16); FX.sparks(x, .3, z, 9, c, 8); FX.decal(x, z, 1.6, c); L.add(x, 2, z, c, 70, 9, .16); Snd.p('zap', 1.3); }
function zapHit(e, d) { if (e.dead) return; d *= 1 + (has('sP1') ? .2 : 0); if (has('Dplas')) d *= 1 + .12 * (e.burn || 0); if (has('Dsuper') && e.chill > 0) { d *= 1.5; chill(e, 1); } hitEnemy(e, d, { np: 1, c: 0xffe04d }); if (has('Lstorm')) Ob.after(.12, () => { if (!e.dead) { strike(e.x, e.z); hitEnemy(e, d, { np: 1, c: 0xffe04d }); } }); }
function zap(x, z, d, n, skip) { let cx = x, cz = z, cy = 1; const s = new Set(skip ? [skip] : []); Snd.p('zap'); n += bv('sP1'); for (let i = 0; i < n; i++) { const e = nearest(cx, cz, 6.5, q => !s.has(q)); if (!e) break; s.add(e); FX.bolt(cx, cy, cz, e.x, 1, e.z, 0xffe04d, .17, .2, .55); FX.sparks(e.x, 1, e.z, 4, 0xffe04d, 6); cx = e.x; cz = e.z; zapHit(e, d); } }
function firePatch(x, z, r, dps, t, sid) { let q = 0, T0 = t; const hot = sid && sl('trail') > 5; Ob.add(dt => { t -= dt; q -= dt; if (!G.sim && chance(dt * 26)) { const a = rand(TAU), s = rand(r); FX.p({ x: x + Math.sin(a) * s, y: .15, z: z + Math.cos(a) * s, vy: rand(1, 2.4), c: chance(.5) ? 0xff7a2a : 0xffb040, k: 1.7, L: rand(.3, .6), s: rand(.3, .6), s2: .06, ty: 2, a: .8 }); } if (q <= 0) { q = .3; aoe(x, z, r, e => { if ((e.fpT || 0) > G.t) return; e.fpT = G.t + .28; hitEnemy(e, dps * .3, { np: 1, c: 0xff7a33, dot: 1, sid }); }); } return t <= 0; }); if (!G.sim && chance(hot ? .8 : .3)) FX.decal(x, z, r * 2, 0xff6a20); }
function vortex(x, z, d) { let t = 0, q = 0; Snd.p('dash'); Ob.add(dt => { t += dt; q -= dt; for (const e of En.l) { if (e.dead || e.born > 0 || e.boss) continue; const dx = x - e.x, dz = z - e.z, l = hyp(dx, dz); if (l < 5 && l > .4) { const k = 15 * dt * (e.kbR || 1); e.kx += dx / l * k * 4; e.kz += dz / l * k * 4; } } if (q <= 0) { q = .3; aoe(x, z, 2.6, e => { hitEnemy(e, d * .3, { np: 1, c: 0x6ff0b0, dot: 1 }); if (has('Dwild')) burn(e, 1); }); if (has('Deye')) { const e = nearest(x, z, 5); if (e) { strike(e.x, e.z); zapHit(e, bv('Deye') * .7); } } } if (!G.sim) { for (let i = 0; i < 2; i++) { const a = rand(TAU), r = rand(1, 3.2); FX.p({ x: x + Math.sin(a) * r, y: rand(.2, 2.2), z: z + Math.cos(a) * r, vx: Math.cos(a) * 9 - Math.sin(a) * r * 2, vz: -Math.sin(a) * 9 - Math.cos(a) * r * 2, vy: 1.5, c: 0x6ff0b0, k: 1.3, L: .32, s: .12, s2: .02, ty: 1, st: .22 }); } if (chance(dt * 9)) FX.ring(x, z, 3, 0x6ff0b0, .4, .1, .9); } return t > 1.7; }); }
function windBlade(x, z, yaw, d, sid) { Pj.push({ x, z, y: .8, sid, vx: Math.sin(yaw) * 17, vz: Math.cos(yaw) * 17, r: 1.05 * P.ar, dmg: d, L: .75, src: 'fx', c: 0x6ff0b0, k: 'wave', yaw, pierce: true, kb: 5, hit: new Set(), m: Wave.get(), sc: 1.2 * P.ar, wind: 1 }); }
function starShard(x, z, d, sid) { const a = rand(TAU); Pj.push({ sid, x, z, y: 1.1, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, r: .3, dmg: d * (has('Dcomet') ? 1.25 : 1), L: 1.6, src: 'fx', c: 0xff9ae0, k: 'star', kb: 1, hit: new Set(), home: 1, vs: .55, t: 0 }); }
function meteor(x, z, d) { let t = 0; const ox = rand(-3, 3); d *= has('Dcomet') ? 1.25 : 1; Ob.add(dt => { t += dt; const u = t / .42; if (!G.sim) { const px = x + ox * (1 - u) * 1.6, py = 13 * (1 - u) + .4, pz = z - 5 * (1 - u); FX.p({ x: px, y: py, z: pz, c: 0xff9ae0, k: 2.2, L: .22, s: 1, s2: .1, ty: 0 }); FX.p({ x: px, y: py, z: pz, c: 0xfff0ff, k: 2.6, L: .12, s: .5, s2: .1, ty: 1 }); } if (u >= 1) { FX.boom(x, z, 2.1, 0xff9ae0); Snd.p('boom', .55); shake(.14); aoe(x, z, 2.2, e => { hitEnemy(e, d, { np: 1, c: 0xffb0e8 }); if (has('Dcomet')) burn(e, 2); }); return true; } }); }
function healP(v, quiet) { if (P.dead) return; if (Run.dark >= 4) v *= .65; v = Math.min(v, P.maxHp - P.hp); if (v <= 0) return; P.hp += v; if (!quiet) { Num.add(P.x, 2.6, P.z, '+' + Math.max(1, Math.round(v)), '#7dffa0', 19); Snd.p('heal'); FX.embers(P.x, .6, P.z, 10, 0x7dffa0, .7, 3); } }

/* 투사체 */
function tickPj(dt) {
  useCounter();
  for (let i = Pj.length - 1; i >= 0; i--) {
    const p = Pj[i]; p.L -= dt; if (p.home) { p.t += dt; if (p.t > .18) { const e = nearest(p.x, p.z, 14, q => !p.hit.has(q)); if (e) { const dx = e.x - p.x, dz = e.z - p.z, l = hyp(dx, dz) || 1, k = 1 - Math.exp(-9 * dt); p.vx = lerp(p.vx, dx / l * 21, k); p.vz = lerp(p.vz, dz / l * 21, k); } } }
    p.x += p.vx * dt; p.z += p.vz * dt; let end = p.L <= 0;
    if (!G.sim) { const yw = Math.atan2(p.vx, p.vz); if (p.m) { p.m.position.set(p.x, p.y, p.z); p.m.rotation.y = yw; const s = p.sc * (1 + (p.wind ? .1 : .3) * (1 - p.L / .62)); p.m.scale.set(s, 1, s); p.m.material.uniforms.c.value.set(p.c); p.m.material.uniforms.k.value = Math.min(1, p.L * 7) * (p.src === 'fx' ? .62 : .85) * (.3 + .7 * FX.K); p.m.material.uniforms.t.value = G.t; Gfx.light(p.x, 1.3, p.z, p.c, 24, 7, .3); if (chance(dt * 60)) FX.embers(p.x + rand(-1, 1) * Math.cos(yw), .8, p.z - rand(-1, 1) * Math.sin(yw), 1, p.c, .3, 1.5); } else if (p.k === 'arrow') ARM.bow.trail(p); else if (p.k !== 'wave') { FX.p({ x: p.x, y: p.y, z: p.z, vx: p.vx * .1, vz: p.vz * .1, c: p.c, k: 1.6, L: p.big ? .3 : .2, s: p.big ? .8 : .42, s2: .04, ty: 0 }); if (p.k === 'needle') FX.p({ x: p.x, y: p.y, z: p.z, vx: p.vx, vz: p.vz, c: 0xfff4dc, k: 2.4, L: .05, s: .16, s2: .1, ty: 1, st: .17 }); if (p.big) FX.sparks(p.x, p.y, p.z, 1, 0xffd080, 3); } }
    if (Ball.l.length && p.src !== 'fx') for (const b of Ball.l) if (!p.hit.has(b) && hyp(b.x - p.x, b.z - p.z) < b.r + p.r) { p.hit.add(b); Ball.kick(b, Math.atan2(p.vx, p.vz), p.heavy ? 26 : 16); if (!p.pierce) end = true; }
    if (Mach.l.length && p.src !== 'fx') for (const m of Mach.l.slice()) if (!p.hit.has(m) && hyp(m.x - p.x, m.z - p.z) < m.r + p.r) { p.hit.add(m); Mach.hit(m); if (!p.pierce) end = true; }
    if (Crate.l.length && p.src !== 'fx') for (const q of Crate.l) if (q.st === 'on' && !p.hit.has(q) && hyp(q.x - p.x, q.z - p.z) < .75 + p.r) { p.hit.add(q); Crate.lit(q, .14); if (!p.pierce) end = true; }
    for (const e of near(p.x, p.z, p.r)) { if (e.dead || p.hit.has(e)) continue; { p.hit.add(e); const y = Math.atan2(p.vx, p.vz); hitEnemy(e, p.dmg, { src: p.src, np: p.src === 'fx' || p.nof, sid: p.sk || p.sid, heavy: p.heavy, fin: p.fin, pan: P.w === 'pan', kx: Math.sin(y) * p.kb, kz: Math.cos(y) * p.kb, cast: p.cast, c: p.src === 'fx' ? p.c : undefined, yaw: y }); if (p.src !== 'fx' && !p.nof) { hitstop(p.src === 'spc' ? .03 : .014); shake(p.src === 'spc' ? .15 : .04); } if (p.src === 'atk' && P.ammo < P.ammoMax) P.ammoT = Math.min(1, P.ammoT + .06); if (p.wind) { if (has('Dwild')) burn(e, 2); if (has('Deye')) { strike(e.x, e.z); zapHit(e, bv('Deye')); } } if (p.k === 'star' && has('Dcomet')) burn(e, 2); if (p.ice) chill(e, 1); if (!p.pierce) { end = true; break; } } }
    if (!end || p.big) { for (const b of W.braz) if (b.st === 0 && hyp(b.x - p.x, b.z - p.z) < b.r + p.r + .1) { if (p.src !== 'fx' || p.wind) W.igniteBraz(b); if (!p.pierce) end = true; } for (const q of W.pots) if (!q.dead && hyp(q.x - p.x, q.z - p.z) < q.r + p.r) { W.breakPot(q); if (!p.pierce) end = true; } if (!p.home && W.blocked(p.x, p.z, true) && !p.pierce) end = true; if (p.pierce && W.blocked(p.x, p.z, true) && !W.open(p.x, p.z)) end = true; }
    if (end) { if (p.src === 'atk' && p.k === 'shot' && P.wl > 6 && !p.spl) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + p.x; Pj.push({ x: p.x, z: p.z, y: 1, vx: Math.sin(a) * 15, vz: Math.cos(a) * 15, r: .28, dmg: p.dmg * .55, L: .26, src: 'atk', c: pick([0xff6ac0, 0xffd050, 0x6ae0ff, 0x8aff8a]), k: 'shot', kb: 4, hit: new Set(p.hit), vs: .6, nof: 1, spl: 1 }); }
      if (!p.big && p.src === 'atk' && p.k === 'shot' && !p.spl) { const r = 1.25 * P.rg; if (!G.sim && Fxb.ok('rk', 4)) FX.boom(p.x, p.z, r * .8, p.c); aoe(p.x, p.z, r, e => { if (!p.hit.has(e)) hitEnemy(e, p.dmg * .8, { src: 'atk', np: 1, kx: p.vx * .2, kz: p.vz * .2 }); }); }
      if (p.big) { const BR = 2.7 * P.rg; FX.boom(p.x, p.z, BR, p.c); FX.sparks(p.x, 1, p.z, 16, 0xfff0a0, 12); Snd.p('boom', .75); shake(.25); aoe(p.x, p.z, BR, e => { if (!p.hit.has(e)) { const a = yawOf(e.x - p.x, e.z - p.z); hitEnemy(e, p.dmg, { src: 'atk', heavy: 1, kx: Math.sin(a) * 9, kz: Math.cos(a) * 9 }); } else hitEnemy(e, p.dmg * .7, { np: 1 }); }); for (const b of En.b) if (hyp(b.x - p.x, b.z - p.z) < 2.7) b.dead = true; } else if (!p.pierce) FX.sparks(p.x, p.y, p.z, 5, p.c, 5); if (p.m) p.m.visible = false; Pj.splice(i, 1); }
  }
}
/* 피격 */
function hurtP(d, x, z, o = {}) {
  if (P.dead || G.mode !== 'play' || Run.over) return false; if (P.inv > 0 || P.dash > 0) { if (P.dodge > 0 && !P.perfDone && !o.np) perfect(); return false; } if (Pal.guard(x, z)) return false;
  d *= 1 - P.arm; d = Math.max(1, Math.round(d)); P.hp -= d; Run.dmgIn += d; Run.hits++; Run.streakHit(); if (Run.log) Run.log[o.by || '?'] = (Run.log[o.by || '?'] || 0) + d; P.inv = .85; P.hurtB = .85; P.hurtT = .3; P.combo = 0; P.act = P.act && P.act.k === 'ult' ? P.act : null; const a = x === undefined ? P.yaw + PI : yawOf(P.x - x, P.z - z); P.lx = Math.sin(a) * 9; P.lz = Math.cos(a) * 9; Snd.p('hurt'); hitstop(.09); shake(.55); if (P.m) P.m.sq = 1; In.rumble(1, 180);
  if (!G.sim) { Gfx.U.hurt.value = .75; Gfx.U.ca.value = .009; Num.add(P.x, 2.7, P.z, '-' + d, '#ff5468', 24, 1); FX.sparks(P.x, 1.3, P.z, 16, 0xffb060, 9); FX.embers(P.x, 1.3, P.z, 10, 0xff9040, .3, 3); }
  if (has('thorn')) { FX.boom(P.x, P.z, 3.4, 0xffe0b0); aoe(P.x, P.z, 3.6, e => { const k = yawOf(e.x - P.x, e.z - P.z); hitEnemy(e, bv('thorn'), { np: 1, heavy: 1, kx: Math.sin(k) * 14, kz: Math.cos(k) * 14 }); }); }
  if (P.hp <= 0) { const L2 = has('Lrev') && !P.lrev; if (L2 || P.rev > 0) { if (L2) { P.lrev = 1; P.hp = P.maxHp * .5; } else { P.rev--; P.hp = P.maxHp * .4; } P.inv = 2.5; Snd.p('ultboom'); if (!G.sim) { Gfx.flash(0xffd090, .8); FX.boom(P.x, P.z, 6, 0xff8a30); FX.ring(P.x, P.z, 9, 0xffc060, .8, .12, 4); slowmo(.9, .25); Num.add(P.x, 3.3, P.z, '부활', '#ffc060', 28, 1); } En.b.forEach(b => b.dead = true); aoe(P.x, P.z, 8, e => { const k = yawOf(e.x - P.x, e.z - P.z); hitEnemy(e, (L2 ? 120 : 70) * mobHp(), { raw: 1, np: 1, heavy: 1, kx: Math.sin(k) * 20, kz: Math.cos(k) * 20 }); }); } else { P.hp = 0; Run.die(o.by); } }
  return true;
}
function perfect() {
  P.perfDone = true; P.counter = 2.4; Run.perfects++; P.ult = Math.min(100, P.ult + 9 * (1 + ps('ult') + tr('ultc'))); if (P.dashN < P.dashMax) P.dashN++; Snd.p('perfect'); slowmo(.7, .2); if (!G.sim) { G.witch = .7; In.rumble(.4, 120); Snd.muffle(true); Num.add(P.x, 3, P.z, '찰나', '#bff4ff', 27, 1); FX.ring(P.x, P.z, 4, 0xbff4ff, .6, .08, 2.5); Gfx.shockwave(P.x, 1, P.z, .03, .9, .5); FX.p({ x: P.x, y: 1, z: P.z, c: 0xbff4ff, k: 1.3, L: .5, s: 2.6, s2: 3.4, ty: 4, r: 0 }); Gfx.U.desat.value = .75; }
  if (has('perw')) { FX.boom(P.x, P.z, 4.6, 0xbff4ff); aoe(P.x, P.z, 5, e => { const a = yawOf(e.x - P.x, e.z - P.z); hitEnemy(e, bv('perw'), { np: 1, heavy: 1, kx: Math.sin(a) * 12, kz: Math.cos(a) * 12, c: 0xbff4ff }); }); }
}
