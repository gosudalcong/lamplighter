'use strict';
/* 적: 능력치, 피해 처리, AI. AI는 제너레이터로 써서 한 프레임마다 이어감 */
const En = { l: [], b: [], tok: { m: 0, r: 0 } };
const ED = {
  soot: { n: '검댕이', hp: 40, r: .55, sp: 5.3, dmg: 9, cost: 1, h: 1.5 },
  mini: { n: '검댕 조각', hp: 16, r: .4, sp: 6.4, dmg: 6, cost: .5, h: 1.1, m: 'soot', sc: .68 },
  spit: { n: '그을음 나팔', hp: 34, r: .5, sp: 3.6, dmg: 8, cost: 1.4, h: 1.9 },
  puff: { n: '부풀이', hp: 22, r: .52, sp: 5.9, dmg: 17, cost: 1.2, h: 1.6 },
  shield: { n: '방패벌레', hp: 74, r: .72, sp: 3.3, dmg: 13, cost: 2.4, h: 1.7, kbR: .55, armor: 1 },
  ram: { n: '들이받이', hp: 88, r: .8, sp: 3.7, dmg: 17, cost: 2.6, h: 2, kbR: .5, armor: 1 },
  turret: { n: '태엽눈', hp: 78, r: .6, sp: 0, dmg: 9.5, cost: 2.4, h: 2.2, kbR: .12, armor: 1 },
  bell: { n: '종지기', hp: 58, r: .6, sp: 3.6, dmg: 0, cost: 2, h: 2.2 },
  blob: { n: '덩어리', hp: 125, r: .95, sp: 3.4, dmg: 16, cost: 3, h: 2.2, kbR: .45, armor: 1 },
  weaver: { n: '밤실잣이', hp: 66, r: .5, sp: 3, dmg: 10, cost: 2.6, h: 2.8 },
  sniper: { n: '별사냥꾼', hp: 50, r: .5, sp: 4.2, dmg: 21, cost: 2.4, h: 2.2 },
  duel: { n: '그림자 기사', hp: 108, r: .58, sp: 5.6, dmg: 14, cost: 3.2, h: 2.4, kbR: .7, armor: 1 }
};
const ELITE = { swift: ['날쌘', 0x7dffc0], giant: ['거대한', 0xffb060], bomb: ['터지는', 0xff6a3a], ward: ['감싸인', 0x8ac8ff], frenzy: ['광란의', 0xff5a9a] };
const darkHp = () => (1 + Run.dark * .35) * CHP[Run.ch0].hp, darkDm = () => (1 + Run.dark * .15) * CHP[Run.ch0].dm;
const mobHp = () => BAL.hp0 * Math.pow(BAL.hpG, Math.min(Run.n, 14)) * Math.pow(BAL.hpE, Math.max(0, Run.n - 14)) * darkHp();   // 떼거리 체력 배율
const hpMul = () => mobHp() * BAL.heavy;
const dmMul = () => (1 + Run.n * BAL.dmG) * darkDm();
const BAL = { hp0: 1.7, hpG: 1.55, hpE: 1.32, heavy: 1.4, dmG: .2, bite: 9, xpG: .03, boss: [6.5, 22, 70] };

function spawn(type, x, z, o = {}) {
  if (MD[type]) return spawnMob(type, x, z, o);
  const D = ED[type] || BD[type], B = BIOMES[W.biome]; const e = {
    type, D, x, z, vx: 0, vz: 0, kx: 0, kz: 0, yaw: yawOf(P.x - x, P.z - z), r: D.r * (o.sc || 1), hp: 1, maxHp: 1, sp: D.sp, dmg: D.dmg, kbR: D.kbR === undefined ? 1 : D.kbR, armor: D.armor, boss: !!D.boss,
    at: rand(20), an: 'idle', ap: 0, dt: 0, stun: 0, frz: 0, chill: 0, burn: 0, burnT: 0, mark: 0, sh: 0, born: o.born === undefined ? .75 : o.born, tel: [], subs: [], elite: o.elite, ph: 1, poise: 0, hitT: 0, sq: 0, tk: null, dead: false
  };
  let hp = D.hp * (D.boss ? darkHp() * (Run.rush ? Rush.hp[Math.min(8, Run.fl)] : BAL.boss[BOSS.indexOf(type) % 3]) * (Run.n > 14 ? Math.pow(BAL.hpE, Run.n - 14) * [5, 2.4, 1.2][BOSS.indexOf(type) % 3] : 1) : hpMul()); if (e.elite) { hp *= (e.elite === 'giant' ? 3.3 : 2.6) * (o.cap ? 1.5 : 1); e.cap = o.cap; e.armor = 2; e.kbR *= .5; if (e.elite === 'giant') { e.r *= 1.35; e.dmg *= 1.25; } if (e.elite === 'swift') e.sp *= 1.35; if (e.elite === 'ward') e.sh = hp * .35; }
  e.hp = e.maxHp = Math.round(hp); e.dmg = e.dmg * (D.boss ? 1.25 * darkDm() * (Run.n > 14 ? 1 + (Run.n - 14) * .05 : 1) : dmMul()); e.sc = (D.sc || 1) * (e.elite === 'giant' ? 1.4 : e.elite ? 1.12 : 1); e.gen = AI[type](e);
  if (!G.sim) { e.m = getModel(D.m || type, B.eye, B.rim); e.m.root.position.set(x, 0, z); e.m.root.scale.setScalar(e.sc); e.m.U.dis.value = e.born > 0 ? 1 : 0; if (e.elite) e.m.U.rim.value.set(ELITE[e.elite][1]).multiplyScalar(1.3); if (e.born > 0 && !D.boss) { FX.ring(x, z, 1.5, B.eye, .7, .2, 1.4); FX.smoke(x, .1, z, 5, 0x0e0b14, 1, 1.6, .8); } Snd.p('spawn'); }
  En.l.push(e); return e;
}
function release(e) { if (e.tk) { En.tok[e.tk]--; e.tk = null; } }
function interrupt(e) { for (const t of e.tel) t.kill(); e.tel.length = 0; release(e); if (e.mob) { if (e.bt) { e.bt = 0; Bite.n--; } e.ms = 0; e.fuse = 0; return; } e.subs.length = 0; e.gen = AI[e.type](e); e.an = 'idle'; e.ap = 0; e.ghost = false; e.chg = false; e.y = 0; e.vuln = 0; }
/* ---- 피해 ---- */
function hitEnemy(e, base, o = {}) {
  if (!isFinite(base) || e.dead || e.born > 0 || e.inv) return 0; const src = o.src || 'fx', main = src === 'atk' || src === 'spc' || src === 'ult' || src === 'dash';
  if (e.guard && main && src !== 'ult' && !(e.broken > 0) && !(e.frz > 0) && !(e.stun > 0)) { const a = Math.abs(angDiff(yawOf(P.x - e.x, P.z - e.z), e.yaw)); if (a < 1.15) { if (o.heavy) { e.broken = 2.4; interrupt(e); e.stun = 1.1; Snd.p('clang'); Snd.p('boom', .5); if (!G.sim) { FX.sparks(e.x + Math.sin(e.yaw), 1, e.z + Math.cos(e.yaw), 22, 0xffd090, 11); Num.add(e.x, 2.6, e.z, '방패 깨짐', '#ffd090', 20, 1); shake(.25); } } else { Snd.p('clang'); if (!G.sim) FX.sparks(e.x + Math.sin(e.yaw), 1, e.z + Math.cos(e.yaw), 9, 0xffe0b0, 9); e.kx += (o.kx || 0) * .3; e.kz += (o.kz || 0) * .3; hitstop(.03); if (!e.gN) { e.gN = 1; } base *= .15; o = Object.assign({}, o, { np: 1, blk: 1 }); } } }
  if (src === 'atk' || src === 'spc') base *= P.wm * (src === 'spc' ? 1 + tr('spcd') : 1); else if (src === 'ult') base *= 1 + (P.ps.ult || 0) * .1 + tr('ultp');
  const mob = e.mob; let m = o.raw ? 1 : dmgMul(), crit = false; if (!o.raw) { if (e.frz > 0 || e.chill > 0) m *= 1 + bv('iP2'); if (e.boss || e.elite || e.D.stat) m *= 1 + bv('big') + tr('boss'); if (e.mark > 0) m *= 1 + e.markV; if (e.boss && e.stun > 0) m *= 1.3; if (e.frz > 0 && has('Lfrost')) m *= 2; } if (e.vuln) m *= e.vuln; if (e.boss && Run.rt > 50) { m *= 1 + (Run.rt - 50) / 22; if (!e.tire && Run.rt > 66) { e.tire = 1; if (!G.sim) { Num.add(e.x, 5.4, e.z, '지치기 시작했다', '#a8dcff', 28, 1); Snd.p('wind'); } } } /* 보스전이 늘어지면 점점 잘 닳게 */
  if (!o.blk && !o.raw && !o.dot) { let c = P.crit + (src === 'atk' ? bv('tA') : 0), cm = 1.6 + P.cdm + bv('tP1'); if (P.counter > 0 && (src === 'atk' || src === 'spc')) { c = 1; cm += .4 + bv('per'); P.cUsed = true; } if (P.starDash > 0 && src === 'atk') { c = 1; cm += bv('tD'); P.sUsed = true; } if (chance(c)) { crit = true; m *= cm; } }
  let d = base * m * (G.sim ? 1 : rand(.94, 1.06)); if (e.sh > 0) { const s = Math.min(e.sh, d); e.sh -= s; d -= s; if (e.sh <= 0) { Snd.p('pot'); FX.ring(e.x, e.z, 2, 0x8ac8ff, .3); } if (d <= 0) { flashE(e, .5); return s; } }
  e.hp -= d; const dd = Math.min(d, d + e.hp); Run.dmgOut += dd; { const k = o.sid || (src === 'atk' || src === 'spc' ? 'wp' : src === 'ult' ? 'ult' : src === 'braz' ? 'braz' : o.raw ? 'etc' : P.el ? 'el' : 'etc'); Run.skd[k] = (Run.skd[k] || 0) + dd; } e.hitT = G.t; if (main && !o.echo) bumpCombo(); if (!mob && src !== 'ult' && G.mode === 'play') P.ult = Math.min(100, P.ult + (e.boss ? dd / e.maxHp * 330 : dd / e.maxHp * 2) * (1 + ps('ult') + tr('ultc')));
  // 연출: 많을 때는 한 프레임에 보여 줄 양을 줄임
  if (!G.sim) {
    const big = !mob || e.D.stat; if (mob) e.fl = Math.max(e.fl, o.dot ? .2 : main ? 1 : .5); else flashE(e, o.dot ? .15 : main ? 1 : .3);
    if (!o.dot) { e.sq = Math.min(1, e.sq + (o.heavy ? .9 : .55)); const a = o.yaw, cl = o.c || (main ? FXC() : 0xffc070); if (Fxb.ok('sprk', big ? 14 : 7)) FX.sparks(e.x, 1, e.z, crit ? 12 : o.heavy ? 8 : 5, cl, o.heavy ? 12 : 9, a, 1.9); if (main && Fxb.ok('star', big ? 8 : 4)) { FX.star(e.x + rand(-.3, .3), 1.1, e.z + rand(-.3, .3), (crit ? 3 : o.heavy ? 2.4 : 1.5) + e.r * .4, crit ? 0xfff0c0 : cl, .12); if (big) FX.smoke(e.x, .8, e.z, 2, 0x18141e, .6, 3, .7); } if (main) Snd.p(o.heavy ? 'hitB' : 'hit', e.boss ? 1 : .9); else Snd.p('tick', .7); if (crit && main) Snd.p('crit'); }
    Num.hit(e, d, o, crit, main, big);
  }
  const kb = (1 + (has('gP1') ? .3 : 0)) * e.kbR * (mob ? 1.15 : 1); if (!e.D.stat && (o.kx || o.kz)) { e.kx = o.kx * kb + e.kx * .3; e.kz = o.kz * kb + e.kz * .3; }
  if (e.boss) { if (!(e.stun > 0)) { e.poise += d * (o.heavy ? 1.5 : 1); if (e.poise > e.maxHp * .25) { e.poise = 0; bossBreak(e); } } } else if (mob) { if (o.heavy || (main && !(e.D.pz && e.ms))) { if (!(e.fuse > 0)) interrupt(e); e.stun = Math.max(e.stun, e.D.stat ? 0 : o.heavy ? .4 : .22); } } else if (main && (!e.armor || (o.heavy && e.armor === 1 && !e.chg))) { if (e.type !== 'puff' || e.an !== 'fuse') { interrupt(e); e.stun = Math.max(e.stun, o.heavy ? .42 : .24); } }
  // 능력 발동
  if (main && !o.np) {
    if (src === 'atk') {
      const k = o.fin ? 2 : 1; if (has('fA')) burn(e, k); if (has('iA')) chill(e, k); if (has('sA') && G.t > (P.zapT || 0) && chance(P.w === 'needle' ? .3 : P.w === 'hammer' ? .7 : .45)) { P.zapT = G.t + .12; zap(P.x, P.z, bv('sA'), 4); }
      if (has('sP2') && P.stat >= 16) { P.stat = 0; strike(e.x, e.z); zapHit(e, bv('sP2')); } if (has('Lecho') && !o.echo && (!mob || e.hp > 0)) Ob.after(.18, () => { if (!e.dead) { if (!G.sim) FX.slash(e.x - Math.sin(o.yaw || 0) * 1.6, 1, e.z - Math.cos(o.yaw || 0) * 1.6, o.yaw || 0, .8, 2.6, 2, o.sw || 1, 0xcfe0ff, .2, { k: .7 }); hitEnemy(e, base * .55, { src: 'atk', echo: 1, np: 1, yaw: o.yaw }); } });
    } else if (src === 'spc') {
      const x = e.x, z = e.z, c = o.cast || {}; if (has('fS') && (c.fn = (c.fn || 0) + 1) < 6) { FX.boom(x, z, 2.5, 0xff7a33); Snd.p('boom', .6); aoe(x, z, 2.6, q => { if (q !== e || !e.dead) hitEnemy(q, bv('fS'), { np: 1, c: 0xff7a33 }); }); } if (has('sS') && (c.sn = (c.sn || 0) + 1) < 8) { strike(x, z); zapHit(e, bv('sS')); }
      if (has('iS') && (c.in = (c.in || 0) + 1) < 5) { const n0 = rand(TAU); for (let i = 0; i < 6; i++) { const a = n0 + i / 6 * TAU, h = new Set([e]); Pj.push({ x, z, y: 1, vx: Math.sin(a) * 19, vz: Math.cos(a) * 19, r: .3, dmg: bv('iS'), L: .5, src: 'fx', c: 0x74d4ff, k: 'needle', kb: 2, hit: h, vs: .5, ice: 1 }); } chill(e, 1); } if (has('gS') && !c.v) { c.v = 1; vortex(x, z, bv('gS')); } if (has('tS')) { e.mark = 6; e.markV = bv('tS'); }
    }
  }
  if (crit && main) { if (has('tP2') && chance(.35)) starShard(e.x, e.z, bv('tP2')); if (has('Lstar') && chance(.12)) meteor(e.x, e.z, 60); }
  if (has('exec') && !e.boss && !e.king && e.hp > 0 && e.hp < e.maxHp * bv('exec')) { e.hp = 0; if (!G.sim && !mob) Num.add(e.x, 2.8, e.z, '마무리', '#ff9a9a', 17); }
  if (e.hp <= 0 && !(e.boss && Fin.hold(e))) killE(e, o); return d;
}
function flashE(e, v) { if (e.boss) v *= .3; if (e.m) e.m.U.flash.value = Math.max(e.m.U.flash.value, v); }
function bossBreak(e) { interrupt(e); e.stun = 2.7; e.kx = e.kz = 0; Snd.p('clang'); Snd.p('bell'); shake(.6); slowmo(.35, .3); if (!G.sim) { Num.add(e.x, 5, e.z, '무력화', '#ffe27a', 32, 1); FX.ring(e.x, e.z, 7, 0xffe27a, .7, .1, 3); FX.sparks(e.x, 2.5, e.z, 40, 0xffe27a, 15); } }
function killE(e, o = {}) {
  if (e.dead) return; e.dead = true; e.hp = 0; for (const t of e.tel) t.kill(); release(e); for (const s of e.cleanup || []) s(); Run.kills++; P.kill++; if (e.bt) { e.bt = 0; Bite.n--; }
  if (e.boss) return Run.bossDown(e); const M = MUT[Run.mut] || MUT.none, mob = e.mob, x = e.x, z = e.z;
  const k = En.l.indexOf(e); if (k >= 0) En.l.splice(k, 1); Snd.p('kill', mob ? .75 : 1); Run.onKill(e, o);
  // 불씨(경험치)와 금화
  const xp = (Ev.is('strike') ? 1.5 : 1) * (mob ? e.D.xp : (e.D.cost || 1) * 4 * (e.elite ? 5 : 1)) * (M.xp || 1) * (1 + Run.n * BAL.xpG); if (mob && !e.D.stat) Gem.add(x, z, xp); else { const q = e.D.stat ? 12 : e.elite ? 14 : 5; for (let i = 0; i < q; i++) Gem.add(x, z, xp / q); }
  const cn = mob ? (chance((e.type === 'gold' ? 1 : .085) * (M.coin || 1)) ? 1 : 0) : Math.round((e.D.cost || 1) * (e.elite ? 5 : 1) * rand(.6, 1.5)); for (let i = 0; i < cn; i++) W.drop('coin', x, z, M.coin && chance(.5) ? 2 : 1); if (mob) Item.roll(x, z); else if (chance(e.elite ? .5 : .06)) Item.add('heart', x, z);
  P.ult = Math.min(100, P.ult + (mob ? .2 : 2) * (1 + ps('ult') + tr('ultc'))); if (has('leech') && P.kill % 25 === 0) healP(4, true); if (e.cap) Item.add('chest', x, z);
  if (!G.sim) {
    const c = BIOMES[W.biome].eye; if (mob) { if (Fxb.ok('kl', 6)) { FX.smoke(x, .8, z, 3, 0x0f0c14, .9 * e.sc, 4, .7); FX.sparks(x, 1, z, 7, c, 10); FX.glow(x, 1, z, 2.4 * e.sc, 0xffa050, .12); } if (Fxb.ok('dc', 1)) FX.decal(x, z, 1.5 * e.sc, 0xff8a30); if (!e.D.stat) Mobs.corpse(e, o); else { FX.boom(x, z, 4, c); Snd.p('boom'); shake(.5); FX.ring(x, z, 7, 0xffc070, .7); } }
    else { FX.smoke(x, .8, z, 9, 0x0f0c14, 1.1 * e.sc, 4, .85); FX.sparks(x, 1, z, 14, c, 10); FX.embers(x, .7, z, 12, 0xffa040, .5, 4); FX.glow(x, 1, z, 3 * e.sc, c, .16); FX.decal(x, z, 2.2 * e.sc, 0xff8a30); L.add(x, 1.5, z, 0xffa050, 34, 7, .25); shake(e.elite ? .5 : .16); corpse(e, o); souls(x, z, e.elite ? 7 : 3); if (e.elite) { hitstop(.08); FX.boom(x, z, 3.4, 0xffb050); } } Ach.add('kill');
  } else if (mob && !e.D.stat) Mobs.corpse(e, o);
  if (e.type === 'gold') { for (let i = 0; i < 14; i++) W.drop('coin', x, z, 1.6 + Run.n * .12); if (chance(.35)) W.drop('shard', x, z, 1); Ach.get('gold'); if (!G.sim) { Snd.p('pick'); FX.boom(x, z, 2.2, 0xffd860); } }
  if (e.type === 'parcel') { Item.add('chest', x, z); if (!G.sim) Num.add(x, 3, z, '되찾았다', '#ffcf5a', 28, 1); }
  if (e.king) { shake(1); hitstop(.14); slowmo(1.1, .2); if (!G.sim) { Gfx.flash(0xffe0b0, .5); FX.boom(x, z, 6, 0xffb050, { y: 2 }); FX.ring(x, z, 14, 0xffd090, .9, .07, 3); Gfx.shockwave(x, 1, z, .06, 1.5, .7); Snd.p('ultboom'); } for (let i = 0; i < 26; i++) W.drop('coin', x, z, 1.6 + Run.n * .1); Ach.get('king'); }
  // 쓰러진 자리에서 터지는 것들
  if (sl('festival') && !(o.ch && chance(.5)) && chance(sv('festival', 0)) && Fxb.ok('fws', 5)) firework(x, z);
  if (sl('boomk')) { const ev = sl('boomk') > 5; if ((ev || !o.ch) && chance(sv('boomk', 0) * (o.ch ? .8 : 1)) && Fxb.ok('chn', 14)) Ob.after(ev ? .07 : .1, () => { const r = sv('boomk', 2) * P.ar; if (!G.sim && Fxb.ok('bmk', 4)) { FX.boom(x, z, r * .8, 0xffa040); Snd.p('boom', .5); shake(.07); } aoe(x, z, r, q => { const a = yawOf(q.x - x, q.z - z); hitEnemy(q, sv('boomk', 1), { np: 1, sid: 'boomk', c: 0xffb060, ch: 1, kx: Math.sin(a) * 7, kz: Math.cos(a) * 7 }); }); }); }
  if (has('fP2') && e.burn > 0 && Fxb.ok('fp2', 5)) for (const q of near(x, z, 4).slice(0, 7)) { burn(q, bv('fP2')); FX.bolt(x, .8, z, q.x, .8, q.z, 0xff7a33, .15, .25, .3); }
  if (has('iP1') && e.frz > 0 && Fxb.ok('ip1', 5)) { FX.boom(x, z, 3, 0x9fe4ff, { sm: 0x9fc8e0 }); Snd.p('freeze'); Ob.after(.05, () => aoe(x, z, 3.1, q => { hitEnemy(q, bv('iP1'), { np: 1, c: 0x9fe4ff }); chill(q, 2); })); }
  if (e.type === 'blob' && Run.st === 'fight') for (let i = 0; i < 5; i++) { const a = rand(TAU), q = { x: x + Math.sin(a) * .6, z: z + Math.cos(a) * .6 }; W.collide(q, .4); const c = spawnMob('mini', q.x, q.z, { born: .01 }); c.kx = Math.sin(a) * 9; c.kz = Math.cos(a) * 9; c.stun = .5; }
  if (e.D.bomb && !e.boomed) Ob.after(.16, () => { if (!G.sim && Fxb.ok('pf', 5)) FX.boom(x, z, 2.8, 0xff8a3a); Snd.p('boom', .8); shake(.16); aoe(x, z, 2.9, q => { const a = yawOf(q.x - x, q.z - z); hitEnemy(q, 26 * mobHp(), { np: 1, raw: 1, heavy: 1, bl: 1, sid: 'etc', kx: Math.sin(a) * 13, kz: Math.cos(a) * 13, c: 0xffa050 }); }); }); if (e.elite === 'bomb') for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; delayBlast(x + Math.sin(a) * 2.6, z + Math.cos(a) * 2.6, 1.9, .9, 14 * dmMul(), '터지는 정예'); }
  Run.check(e);
}
/* 쓰러진 적에게서 빠져나온 불씨가 등불로 돌아옴 */
function souls(x, z, n) { for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(4, 8); let px = x, py = 1, pz = z, vx = Math.sin(a) * s, vz = Math.cos(a) * s, vy = rand(2, 5), t = 0; const c = FLAME(); Ob.add(dt => { t += dt; const dx = P.x - px, dy = 1.7 - py, dz = P.z - pz, d = Math.hypot(dx, dy, dz) || 1, k = t < .22 ? 0 : (t - .22) * 95; vx = vx * Math.exp(-3.4 * dt) + dx / d * k * dt; vy = vy * Math.exp(-3.4 * dt) + dy / d * k * dt; vz = vz * Math.exp(-3.4 * dt) + dz / d * k * dt; if (t > .5) { const v = Math.hypot(vx, vy, vz), w = Math.min(1, dt * 9); vx = lerp(vx, dx / d * v, w); vy = lerp(vy, dy / d * v, w); vz = lerp(vz, dz / d * v, w); } px += vx * dt; py += vy * dt; pz += vz * dt; FX.p({ x: px, y: py, z: pz, c, k: 1.7, L: .2, s: .3, s2: .03, ty: 0 }); if (d < .7 && t > .3) { P.ult = Math.min(100, P.ult + .35); if (P.m) P.m.pop = Math.min(1, (P.m.pop || 0) + .35); FX.star(P.x, 1.7, P.z, .8, c, .12); return true; } return t > 2.4; }); } }
/* 쓰러지는 모습 */
function corpse(e, o) { const m = e.m; if (!m) return; e.m = null; let t = 0, x = e.x, z = e.z, kx = e.kx * .8 + (o.kx || 0) * .3, kz = e.kz * .8 + (o.kz || 0) * .3; m.U.flash.value = 1; Ob.add(dt => { t += dt; x += kx * dt; z += kz * dt; kx *= Math.exp(-5 * dt); kz *= Math.exp(-5 * dt); m.root.position.set(x, Math.sin(Math.min(1, t / .3) * PI) * .7, z); m.root.rotation.x -= dt * 5; m.U.flash.value = Math.max(0, 1 - t * 7); m.U.dis.value = sat(t / .42) * 1.02; return t > .42; }, () => putModel(m)); }

/* ---- 매 프레임 ---- */
function tickE(dt) {
  const hold = Main.held();
  Hash.build(); Bite.mx = BAL.bite + Math.floor(Run.n / 3); const hv = [];
  for (const e of En.l.slice()) {
    if (e.mob) { if (!e.dead && !hold) tickMob(e, dt); continue; } hv.push(e);
    if (e.dead && !e.boss) continue; if (e.dead) { e.at += dt * .3; continue; } e.at += dt * (e.frz > 0 ? 0 : 1);
    if (e.born > 0) { e.born -= dt; if (e.m) { e.m.U.dis.value = sat(e.born / .5); } continue; }
    if (e.burn > 0) { e.bq = (e.bq || 0) + dt; if (e.bq >= .5) { e.bq = 0; hitEnemy(e, e.burn * bv('fA') * .5 * (1 + bv('fP1')) || e.burn * 1.5, { np: 1, c: 0xff7a33, dot: 1 }); if (e.dead) continue; } if (!has('Lfire')) { e.burnT -= dt; if (e.burnT <= 0) e.burn = 0; } if (!G.sim && chance(dt * (5 + e.burn * 2))) FX.p({ x: e.x + rand(-.5, .5) * e.r * 1.6, y: rand(.3, e.D.h * .8), z: e.z + rand(-.5, .5) * e.r * 1.6, vy: 2.4, c: 0xff7a2a, k: 1.8, L: .4, s: .5, s2: .05, ty: 2, a: .8 }); }
    if (e.bx) { e.bx.t -= dt; e.bx.q = (e.bx.q || 0) - dt; if (e.bx.q <= 0) { e.bx.q = .5; hitEnemy(e, e.bx.d * .5, { np: 1, c: 0xff5a1a, dot: 1 }); if (e.dead) continue; } if (e.bx && e.bx.t <= 0) e.bx = null; }
    if (e.chill > 0) { e.chillT -= dt; if (e.chillT <= 0) e.chill = 0; if (!G.sim && chance(dt * 7)) FX.p({ x: e.x + rand(-.6, .6), y: rand(.2, 1.6), z: e.z + rand(-.6, .6), vy: -.5, c: 0xbfeaff, k: 1.4, L: .6, s: .14, s2: .04, ty: 4 }); } if (e.iceImm > 0) e.iceImm -= dt; if (e.mark > 0) { e.mark -= dt; if (!G.sim && chance(dt * 8)) FX.p({ x: e.x + rand(-.5, .5), y: e.D.h + rand(.3), z: e.z, c: 0xff9ae0, k: 2, L: .4, s: .4, s2: .1, ty: 4 }); } if (e.broken > 0) e.broken -= dt; if (e.shT > 0) { e.shT -= dt; if (e.shT <= 0) e.sh = 0; }
    let k = 1 - Math.min(.65, (e.chill || 0) * (bv('iA') || .06)); if (e.boss) k = 1 - (1 - k) * .45; if (e.elite === 'swift') k *= 1.2; if (e.elite === 'frenzy') k *= 1 + .55 * (1 - e.hp / e.maxHp); if (e.boss && Run.dark >= 6) k *= 1.15; e.dt = dt * k;
    if (e.frz > 0) { e.frz -= dt; e.vx = e.vz = 0; } else if (e.stun > 0) { e.stun -= dt; e.vx = damp(e.vx, 0, 12, dt); e.vz = damp(e.vz, 0, 12, dt); e.an = 'stun'; if (e.stun <= 0) e.an = 'idle'; }
    else if (hold) e.vx = e.vz = 0;
    else { const r = e.gen.next(); if (r.done && !e.dead) e.gen = AI[e.type](e); for (let i = e.subs.length - 1; i >= 0; i--) if (e.subs[i].next().done) e.subs.splice(i, 1); if (e.dead) continue; }
    if (e.dead) continue; for (let i = e.tel.length - 1; i >= 0; i--) if (!e.tel[i].on) e.tel.splice(i, 1);
    // 이동과 충돌
    const ks = hyp(e.kx, e.kz); e.x += (e.vx * k + e.kx) * dt; e.z += (e.vz * k + e.kz) * dt; const q = Math.exp(-7.5 * dt); e.kx *= q; e.kz *= q;
    if (!e.ghost) { if (!W.open(e.x, e.z)) W.rescue(e); const h = W.collide(e, e.r); if (h) { const im = -(e.kx * h[0] + e.kz * h[1]); if (im > 7.5 && !e.boss && G.t - (e.slT || -9) > .6) { e.slT = G.t; e.kx = h[0] * 3; e.kz = h[1] * 3; Snd.p('slam', .6); Ach.add('wall'); if (!G.sim) { FX.sparks(e.x - h[0] * e.r, 1, e.z - h[1] * e.r, 14, 0xffe0b0, 9); FX.smoke(e.x - h[0] * e.r, .5, e.z - h[1] * e.r, 5, 0x5a5048, .8, 3, .5); shake(.18); } const sd = 17 * mobHp() * (1 + bv('gP1')); interrupt(e); e.stun = Math.max(e.stun, .7); hitEnemy(e, sd, { np: 1, raw: 1, c: 0xffd9a0 }); if (has('gP1')) { const ex = e.x, ez = e.z; FX.ring(ex, ez, 3, 0x6ff0b0, .35); aoe(ex, ez, 3, o2 => { if (o2 !== e) hitEnemy(o2, sd * .6, { np: 1, raw: 1, c: 0x6ff0b0 }); }); } if (e.dead) continue; } e.wall = h; } else e.wall = null; }
  }
  // 서로 밀어내기
  sepMobs(); Mobs.tickCor(dt); const l = hv; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j]; if (a.dead || b.dead || a.ghost || b.ghost || a.born > 0 || b.born > 0) continue; const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || .01, q = (a.r + b.r) * 1.08; if (d < q) { const m = (q - d) * .5, ma = a.boss || a.type === 'turret' ? 0 : b.boss || b.type === 'turret' ? 2 : 1, mb = 2 - ma; a.x -= dx / d * m * ma; a.z -= dz / d * m * ma; b.x += dx / d * m * mb; b.z += dz / d * m * mb; if (hyp(b.kx, b.kz) < 4 && hyp(a.kx, a.kz) > 9) { b.kx += a.kx * .5; b.kz += a.kz * .5; } } }
  // 탄
  for (let i = En.b.length - 1; i >= 0; i--) { const b = En.b[i]; if (!b.dead) { b.t += dt; if (b.fn) b.fn(b, dt); if (b.home) { const dx = P.x - b.x, dz = P.z - b.z, s = hyp(b.vx, b.vz), y = angTo(Math.atan2(b.vx, b.vz), Math.atan2(dx, dz), b.home * dt); b.vx = Math.sin(y) * s; b.vz = Math.cos(y) * s; } b.x += b.vx * dt; b.z += b.vz * dt; b.L -= dt; if (b.L <= 0 || (!b.wall && W.blocked(b.x, b.z, true))) { b.dead = true; if (!G.sim) FX.sparks(b.x, b.y, b.z, 3, b.c, 3); } else if (!P.dead && hyp(b.x - P.x, b.z - P.z) < b.r + P.r * .72) { if (hurtP(b.dmg, b.x, b.z, { by: b.by })) b.dead = true; } } if (b.dead) En.b.splice(i, 1); }
}
function visE(dt) {
  for (const e of En.l) { const m = e.m; if (!m) continue; const U = m.U; m.root.position.set(e.x, e.y || 0, e.z); m.root.rotation.set(0, e.yaw, 0); if (e.frz > 0) m.root.position.x += Math.sin(G.rt * 50) * .015; e.sq = damp(e.sq, 0, 13, dt); const s = e.sc * (e.born > 0 ? 1 : 1); m.root.scale.set(s * (1 + e.sq * .16), s * (1 - e.sq * .2), s * (1 + e.sq * .16)); m.anim(e, e.frz > 0 ? 0 : dt); U.flash.value = Math.max(0, U.flash.value - dt * 8.5); const T4 = U.tint.value; if (e.frz > 0) T4.set(.45, .85, 1.25, .72); else if (e.chill > 0) T4.set(.35, .7, 1.1, .12 * e.chill * .8); else if (e.burn > 0) T4.set(1.1, .35, .08, Math.min(e.boss ? .1 : .28, .045 * e.burn)); else if (e.type === 'gold') T4.set(1.7, 1.1, .22, .8); else T4.w = damp(T4.w, 0, 10, dt); if (e.type === 'gold') Gfx.light(e.x, 1.4, e.z, 0xffd050, 16, 7, .4); if (e.elite && !(e.born > 0) && chance(dt * 14)) FX.embers(e.x, .2, e.z, 1, ELITE[e.elite][1], e.r, 3); if (e.boss && !e.dead) Gfx.light(e.x, 3, e.z + 1.5, BIOMES[W.biome].glow, 9, 9, .4); if (e.boss) { const dx = P.x - e.x, dz = P.z - e.z; U.fade.value = damp(U.fade.value, dz < -.6 && dz > -6 && Math.abs(dx) < 2.6 ? .62 : 0, 9, dt); } if (e.sh > 0 && !G.sim) FX.p({ x: e.x, y: e.D.h * .5 * e.sc, z: e.z, c: 0x6ab0ff, k: .5, L: .05, s: (e.r * 2 + 1.4), s2: e.r * 2 + 1.4, ty: 3, r: 0 }); }
}
/* ---- AI 도우미 ---- */
const dP = e => hyp(P.x - e.x, P.z - e.z), yP = e => yawOf(P.x - e.x, P.z - e.z), see = e => W.los(e.x, e.z, P.x, P.z), sees = e => W.los(e.x, e.z, P.x, P.z, true);
const face = (e, k = 8) => { e.yaw = angTo(e.yaw, yP(e), k * e.dt); };
const brake = (e, k = 10) => { e.vx = damp(e.vx, 0, k, e.dt); e.vz = damp(e.vz, 0, k, e.dt); };
function go(e, dx, dz, s, k = 7) { e.vx = damp(e.vx, dx * s, k, e.dt); e.vz = damp(e.vz, dz * s, k, e.dt); if (hyp(e.vx, e.vz) > .4) e.yaw = angTo(e.yaw, Math.atan2(e.vx, e.vz), 9 * e.dt); }
function chase(e, k = 1) { const [x, z] = W.dirTo(e); e.wob = (e.wob || rand(TAU)) + e.dt * 1.3; const w = Math.sin(e.wob) * .35; go(e, x + z * w, z - x * w, e.sp * k); }
function orbit(e, near, far, k = 1) { const d = dP(e), dx = (P.x - e.x) / d, dz = (P.z - e.z) / d; e.od = e.od || (chance(.5) ? 1 : -1); if (e.wall && chance(.05)) e.od *= -1; let x = dz * e.od * .7, z = -dx * e.od * .7; if (d < near) { x -= dx * 1.3; z -= dz * 1.3; } else if (d > far) { const f = W.dirTo(e); x += f[0] * 1.2; z += f[1] * 1.2; } if (e.wall) { x += e.wall[0]; z += e.wall[1]; } const l = hyp(x, z) || 1; e.vx = damp(e.vx, x / l * e.sp * k, 5, e.dt); e.vz = damp(e.vz, z / l * e.sp * k, 5, e.dt); face(e, 7); }
function tok(e, k) { const mx = k === 'm' ? 2 + Math.floor(Run.n / 4) + (Run.dark >= 5 ? 1 : 0) : 2 + Math.floor(Run.n / 2.5); if (e.tk) return true; if (En.tok[k] >= mx || P.dead) return false; if (!G.sim && !e.boss) { const p = Gfx.proj(e.x, 1, e.z); if (p[0] < -30 || p[0] > Gfx.W + 30 || p[1] < -30 || p[1] > Gfx.H + 30) return false; } /* 화면 밖에서는 공격을 시작하지 않음 */ En.tok[k]++; e.tk = k; return true; }
function shot(e, x, z, yaw, sp, dmg, o = {}) { sp *= Run.dark >= 3 ? 1.15 : 1; const b = Object.assign({ x, z, y: .95, vx: Math.sin(yaw) * sp, vz: Math.cos(yaw) * sp, r: .3, dmg, L: 5, c: 0xff2f55, t: 0, by: e.D.n }, o); En.b.push(b); return b; }
const hitC = (e, x, z, r, d, by) => { if (!P.dead && hyp(P.x - x, P.z - z) < r + P.r * .7) return hurtP(d === undefined ? e.dmg : d, x, z, { by: by || e.D.n }); return false; };
function hitCone(e, r, arc, d) { const q = dP(e); if (q < r + P.r && Math.abs(angDiff(yP(e), e.yaw)) < arc / 2 + .12) return hurtP(d === undefined ? e.dmg : d, e.x, e.z, { by: e.D.n }); return false; }
function hitLine(x, z, yaw, len, w, d, by) { const dx = P.x - x, dz = P.z - z, a = dx * Math.sin(yaw) + dz * Math.cos(yaw), b = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)); if (a > -.2 && a < len + P.r && b < w / 2 + P.r * .7) return hurtP(d, x + Math.sin(yaw) * (a - 1), z + Math.cos(yaw) * (a - 1), { by }); return false; }
function* wait(e, s, f) { for (let t = 0; t < s; t += e.dt) { f ? f(t / s) : brake(e); yield; } }
const GLINT = { wind: 1, fuse: 1, slamw: 1, sweepw: 1 };
function* phase(e, n, d, f) { e.an = n; if (GLINT[n] && !G.sim) { const h = e.D.h * e.sc * .75; FX.p({ x: e.x + Math.sin(e.yaw) * e.r, y: h, z: e.z + Math.cos(e.yaw) * e.r, c: 0xffd0d8, k: 2.6, L: .26, s: e.boss ? 3.6 : 1.9, s2: .2, ty: 4, r: rand(-.3, .3), vr: 5, fp: 1 }); } for (let t = 0; t < d; t += e.dt) { e.ap = t / d; f ? f(e.ap) : brake(e); yield; } e.ap = 1; }
const tele = (e, h) => { e.tel.push(h); return h; };
function delayBlast(x, z, r, t, d, by, o = {}) { const h = FX.tCircle(x, z, r, t); let q = t; Ob.add(dt => { q -= dt; if (o.fall && !G.sim && q < .45) { const u = q / .45; FX.p({ x: x + u * 2, y: u * 12 + .5, z: z - u * 3, c: 0xff3a5a, k: 2.2, L: .2, s: r * .55, s2: .1, ty: 0 }); } if (q <= 0) { h.kill(); if (!G.sim) { FX.boom(x, z, r * .95, o.c || 0xff3f5e); Snd.p('boom', .6 + r * .1); shake(Math.min(.3, r * .07)); } if (!P.dead && hyp(P.x - x, P.z - z) < r + P.r * .6) hurtP(d, x, z, { by }); if (o.end) o.end(); return true; } }, () => h.kill()); }
/* 퍼지는 충격파: 대시로 통과 */
function ringWave(x, z, R, sp, d, by, o = {}) { let r = o.r0 || 1.2, hit = false; const h = FX.tRing(x, z, r - .7, r, 99), c = o.c || 0xff3f5e; sp *= Run.dark >= 3 ? 1.1 : 1; Ob.add(dt => { r += sp * dt; if (h.m) { const U = h.m.material.uniforms; U.sz.value.set(r, r); U.arc.value = Math.max(0, r - .8); } if (!G.sim) for (let i = 0; i < 3; i++) { const a = rand(TAU), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (W.open(px, pz)) FX.p({ x: px, y: .15, z: pz, vy: rand(1, 4), vx: Math.sin(a) * 3, vz: Math.cos(a) * 3, c, k: 1.8, L: .3, s: .3, s2: .05, ty: 1 }); } const q = hyp(P.x - x, P.z - z); if (!hit && q < r + .1 && q > r - .9) { if (hurtP(d, x, z, { by })) hit = true; } return r > R; }, () => h.kill()); }
/* 솟아오르는 가시 */
const Spk = { l: [], add(x, z, s = 1, c = 0x6a4a34) { if (G.sim) return; let m = this.l.find(m => !m.visible); if (!m) { if (this.l.length > 60) return; m = new THREE.Mesh(gCone(.32, 1.9, 6), new THREE.MeshStandardMaterial({ color: c, roughness: .8, flatShading: true, emissive: 0x500818, emissiveIntensity: .35 })); m.castShadow = true; Gfx.scene.add(m); this.l.push(m); } m.visible = true; m.material.color.set(c); m.position.set(x, -1, z); m.rotation.set(rand(-.3, .3), rand(TAU), rand(-.3, .3)); m.scale.setScalar(s * rand(.8, 1.2)); let t = 0; Ob.add(dt => { t += dt; m.position.y = t < .5 ? lerp(-1, .75 * s, easeOut(t / .1)) : lerp(.75 * s, -1.2, sat((t - .5) / .25)); return t > .75; }, () => { m.visible = false; }); } };

/* ---- 잡몹 AI ---- */
const AI = {
  *soot(e) {
    const R = e.type === 'mini' ? 3.4 : 4.4; yield* wait(e, rand(.1, .5), () => chase(e));
    while (true) {
      while (!(dP(e) < R && see(e) && tok(e, 'm'))) { if (dP(e) < 2.6 && !e.tk) orbit(e, 3.6, 6, .8); else chase(e); yield; }
      const d = e.type === 'mini' ? .36 : .46; let y = yP(e); Snd.p('wind'); const h = tele(e, FX.tLine(e.x, e.z, y, 4.7, 1.15, d));
      yield* phase(e, 'wind', d, u => { brake(e, 14); if (u < .55) { face(e, 14); y = e.yaw; h.yaw = y; h.x = e.x + Math.sin(y) * 2.35; h.z = e.z + Math.cos(y) * 2.35; } }); h.kill();
      let hit = false; yield* phase(e, 'leap', .26, () => { e.vx = Math.sin(y) * 17; e.vz = Math.cos(y) * 17; if (!hit) hit = hitC(e, e.x, e.z, e.r + .25); }); release(e); e.an = 'idle'; yield* wait(e, rand(.55, .9)); yield* wait(e, rand(.3, .9), () => orbit(e, 4, 6.5, .8));
    }
  },
  *spit(e) {
    yield* wait(e, rand(.4, 1.2), () => orbit(e, 7, 10));
    while (true) {
      let t = 0; while (!(t > .3 && dP(e) < 13 && sees(e) && tok(e, 'r'))) { t += e.dt; orbit(e, 6.5, 10); yield; }
      Snd.p('wind'); yield* phase(e, 'wind', .55, () => { brake(e); face(e, 6); }); const n = Run.n > 6 ? 5 : 3; if (!G.sim) { Snd.p('shoot'); FX.star(e.x + Math.sin(e.yaw) * .7, 1.2, e.z + Math.cos(e.yaw) * .7, 1.3, 0xff3f5e, .12); } for (let i = 0; i < n; i++) shot(e, e.x + Math.sin(e.yaw) * .7, e.z + Math.cos(e.yaw) * .7, e.yaw + (i - (n - 1) / 2) * .21, 8.6 + Run.n * .12, e.dmg);
      yield* phase(e, 'act', .25); release(e); e.an = 'idle'; yield* wait(e, rand(1.2, 2), () => orbit(e, 6.5, 10));
    }
  },
  *puff(e) {
    while (true) {
      while (dP(e) > 2.3) { chase(e); yield; } Snd.p('warn'); const h = tele(e, FX.tCircle(e.x, e.z, 3.1, .72)); yield* phase(e, 'fuse', .72, u => { h.x = e.x; h.z = e.z; if (u < .5) chase(e, .55); else brake(e); });
      e.boomed = true; if (!G.sim) { FX.boom(e.x, e.z, 3.1, 0xff5a3a); Snd.p('boom'); shake(.35); } hitC(e, e.x, e.z, 3.1); aoe(e.x, e.z, 3, q => { if (q !== e) { const a = yawOf(q.x - e.x, q.z - e.z); hitEnemy(q, 30 * hpMul(), { np: 1, heavy: 1, kx: Math.sin(a) * 11, kz: Math.cos(a) * 11, c: 0xffa050 }); } }); killE(e); return;
    }
  },
  *shield(e) {
    e.guard = true; while (true) {
      while (!(dP(e) < 2.9 && Math.abs(angDiff(yP(e), e.yaw)) < .5 && tok(e, 'm'))) { const [x, z] = W.dirTo(e), s = e.broken > 0 ? 1.6 : 1; e.vx = damp(e.vx, x * e.sp * s, 5, e.dt); e.vz = damp(e.vz, z * e.sp * s, 5, e.dt); if (dP(e) < 1.9) brake(e); e.yaw = angTo(e.yaw, yP(e), 2.4 * e.dt); yield; }
      Snd.p('wind'); const h = tele(e, FX.tCone(e.x, e.z, e.yaw, 3.6, 1.7, .55)); yield* phase(e, 'wind', .55, () => { brake(e, 14); h.x = e.x; h.z = e.z; h.yaw = e.yaw; }); h.kill(); Snd.p('slashB'); if (!G.sim) FX.slash(e.x, .8, e.z, e.yaw, 1, 3.7, 1.8, 1, 0xff3f5e, .22); e.vx = Math.sin(e.yaw) * 9; e.vz = Math.cos(e.yaw) * 9; hitCone(e, 3.6, 1.7); yield* phase(e, 'act', .3); release(e); e.an = 'idle'; yield* wait(e, .8);
    }
  },
  *ram(e) {
    yield* wait(e, rand(.3, 1), () => orbit(e, 6, 10)); while (true) {
      let t = 0; while (!(t > .4 && dP(e) < 14 && dP(e) > 2.5 && see(e) && tok(e, 'm'))) { t += e.dt; orbit(e, 5, 9); yield; }
      Snd.p('warn'); let y = yP(e), len = Math.min(17, W.ray(e.x, e.z, y)); const h = tele(e, FX.tLine(e.x, e.z, y, len, 1.7, .85)); yield* phase(e, 'wind', .85, u => { brake(e); if (u < .62) { face(e, 9); y = e.yaw; len = Math.min(17, W.ray(e.x, e.z, y)); h.yaw = y; h.x = e.x + Math.sin(y) * len / 2; h.z = e.z + Math.cos(y) * len / 2; if (h.m) h.m.material.uniforms.sz.value.set(.85, len / 2); } }); h.kill(); release(e);
      e.an = 'charge'; e.chg = true; Snd.p('dash'); let hit = false, stuck = false; for (let q = 0; q < 1.15; q += e.dt) { e.vx = Math.sin(y) * 19; e.vz = Math.cos(y) * 19; if (!hit) hit = hitC(e, e.x, e.z, e.r + .3); for (const o of En.l) if (o !== e && !o.dead && !(o.born > 0) && !o.boss && hyp(o.x - e.x, o.z - e.z) < o.r + e.r && G.t - (o.rmT || -9) > .6) { o.rmT = G.t; hitEnemy(o, 26 * hpMul(), { np: 1, kx: Math.sin(y) * 14, kz: Math.cos(y) * 14 }); } if (!G.sim && chance(e.dt * 40)) FX.smoke(e.x, .2, e.z, 1, 0x5a5048, .8, 1, .45); if (e.wall && q > .06 && -(Math.sin(y) * e.wall[0] + Math.cos(y) * e.wall[1]) > .45) { stuck = true; break; } yield; }
      e.chg = false; if (stuck) { Snd.p('slam'); shake(.35); if (!G.sim) { FX.smoke(e.x, .5, e.z, 9, 0x6a6058, 1, 4, .6); FX.sparks(e.x + Math.sin(y), 1, e.z + Math.cos(y), 14, 0xffd0a0, 10); } e.vx = -Math.sin(y) * 5; e.vz = -Math.cos(y) * 5; e.vuln = 1.35; yield* wait(e, .05); e.an = 'stun'; const st = 1.5; for (let q = 0; q < st; q += e.dt) { brake(e); yield; } e.vuln = 0; } else yield* wait(e, .55); e.an = 'idle'; yield* wait(e, rand(.5, 1.1), () => orbit(e, 5, 9));
    }
  },
  *turret(e) {
    yield* wait(e, rand(.5, 1.3), () => { brake(e); face(e, 3); }); while (true) {
      while (!(dP(e) < 15 && sees(e) && tok(e, 'r'))) { brake(e); face(e, 3); yield; }
      const s = chance(.5) ? 1 : -1; let y = yP(e) - s * .95; Snd.p('warn'); const h = tele(e, FX.tLine(e.x, e.z, y, W.ray(e.x, e.z, y), .5, .8)); yield* phase(e, 'wind', .8, () => { brake(e); e.yaw = angTo(e.yaw, y, 8 * e.dt); }); h.kill();
      const b = tele(e, FX.beam()); e.an = 'act'; for (let q = 0; q < 2.1; q += e.dt) { y += s * (.92 + Run.n * .012) * e.dt; e.yaw = y; const len = W.ray(e.x, e.z, y); b.set(e.x, 1.2, e.z, y, len, .75, 0xff2f55, Math.min(1, q * 8)); Snd.p('beam'); hitLine(e.x, e.z, y, len, .55, e.dmg, e.D.n); if (!G.sim) { const ex = e.x + Math.sin(y) * len, ez = e.z + Math.cos(y) * len; if (chance(e.dt * 40)) FX.sparks(ex, 1, ez, 2, 0xff5a6a, 7); Gfx.light(ex, 1.2, ez, 0xff3050, 16, 6, .1); } yield; } b.kill(); release(e); e.an = 'idle'; yield* wait(e, rand(1.3, 2.1), () => { brake(e); face(e, 2); });
    }
  },
  *bell(e) {
    while (true) {
      yield* wait(e, rand(1.8, 2.6), () => En.l.length > 1 ? orbit(e, 8, 12) : brake(e)); const l = En.l.filter(q => q !== e && !q.dead && !(q.born > 0) && q.type !== 'bell' && hyp(q.x - e.x, q.z - e.z) < 13).sort((a, b) => a.sh - b.sh).slice(0, 3); if (!l.length) { if (En.l.every(q => q.type === 'bell' || q.dead)) yield* wait(e, .5, () => { brake(e); face(e); }); else yield* wait(e, .5, () => orbit(e, 8, 12)); continue; }
      yield* phase(e, 'wind', .9, () => brake(e)); Snd.p('bell', .4); if (!G.sim) FX.ring(e.x, e.z, 4, 0x6ab0ff, .5); for (const q of l) if (!q.dead) { q.sh = Math.max(q.sh, 34 * hpMul()); q.shT = 7; if (!G.sim) FX.bolt(e.x, 1.4, e.z, q.x, 1, q.z, 0x8ac8ff, .2, .35, .2); } e.an = 'idle'; yield* wait(e, 1.2, () => orbit(e, 8, 12));
    }
  },
  *blob(e) {
    while (true) {
      while (!(dP(e) < 5.4 && see(e) && tok(e, 'm'))) { chase(e); yield; }
      const tx = P.x + P.vx * .22, tz = P.z + P.vz * .22, q = { x: tx, z: tz }; W.collide(q, 1); Snd.p('wind'); const h = tele(e, FX.tCircle(q.x, q.z, 2.9, .95)); yield* phase(e, 'wind', .5, () => { brake(e); face(e); }); const sx = e.x, sz = e.z; e.ghost = true; yield* phase(e, 'leap', .45, u => { e.vx = e.vz = 0; e.x = lerp(sx, q.x, u); e.z = lerp(sz, q.z, u); }); e.ghost = false; h.kill(); e.sq = 1; Snd.p('slam'); shake(.3); if (!G.sim) { FX.boom(e.x, e.z, 2.6, 0xff3f5e); } hitC(e, e.x, e.z, 2.9); release(e); e.an = 'idle'; yield* wait(e, rand(.9, 1.4));
    }
  },
  *weaver(e) {
    const tp = function* () { if (!G.sim) { FX.smoke(e.x, 1, e.z, 8, 0x1a1430, 1.1, 3, .8); FX.ring(e.x, e.z, 1.6, 0xb48aff, .35); } e.inv = true; if (e.m) e.m.root.visible = false; yield* wait(e, .38); const s = W.spot(6, P.x, P.z, .8); e.x = s.x; e.z = s.z; e.inv = false; e.yaw = yP(e); if (e.m) { e.m.root.visible = true; } if (!G.sim) { FX.smoke(e.x, 1, e.z, 8, 0x1a1430, 1.1, 3, .8); FX.star(e.x, 1.3, e.z, 2.2, 0xb48aff, .2); Snd.p('dash'); } };
    if (e.inv) { e.inv = false; if (e.m) e.m.root.visible = true; } yield* wait(e, rand(.4, .9), () => orbit(e, 7, 11)); while (true) {
      let t = 0; while (!(sees(e) && tok(e, 'r'))) { t += e.dt; orbit(e, 7, 11); if (t > 2.4) break; yield; } if (!e.tk) { yield* tp(); continue; } const k = chance(.5); Snd.p('wind'); yield* phase(e, 'wind', .7, () => { brake(e); face(e, 6); }); Snd.p('shoot');
      if (k) { for (let i = 0; i < 4; i++) { shot(e, e.x, e.z, e.yaw + (i - 1.5) * .7, 7.4, e.dmg, { home: 1.5, r: .36, L: 3.6, c: 0xd050ff }); yield* wait(e, .11); } } else { const n = 13, o = rand(TAU); for (let w = 0; w < 2; w++) { for (let i = 0; i < n; i++) shot(e, e.x, e.z, o + (i + w * .5) / n * TAU, 6.6, e.dmg, {}); Snd.p('shoot'); yield* wait(e, .42); } } release(e); e.an = 'idle'; yield* wait(e, rand(.7, 1.1), () => orbit(e, 7, 11, .6)); yield* tp();
    }
  },
  *sniper(e) {
    yield* wait(e, rand(.4, 1.4), () => orbit(e, 9, 14)); while (true) {
      while (!(sees(e) && tok(e, 'r'))) { orbit(e, 9, 14); yield; } Snd.p('warn'); let y = yP(e); const h = tele(e, FX.tLine(e.x, e.z, y, 22, .34, 1)); yield* phase(e, 'wind', 1, u => { brake(e); if (u < .74) { y = angTo(y, yP(e), 3.4 * e.dt + .02); e.yaw = y; } const len = W.ray(e.x, e.z, y); h.yaw = y; h.x = e.x + Math.sin(y) * len / 2; h.z = e.z + Math.cos(y) * len / 2; if (h.m) h.m.material.uniforms.sz.value.set(u < .74 ? .1 : .24, len / 2); }); h.kill();
      const len = W.ray(e.x, e.z, y); Snd.p('laser'); hitLine(e.x, e.z, y, len, .62, e.dmg, e.D.n); if (!G.sim) { const b = FX.beam(); let t = 0; Ob.add(dt => { t += dt; b.set(e.x, 1.35, e.z, y, len, .8 * (1 - t / .2), 0xff2f55, 1); return t > .19; }, () => b.kill()); FX.sparks(e.x + Math.sin(y) * len, 1.2, e.z + Math.cos(y) * len, 12, 0xff5a6a, 9); shake(.12); } e.kx = -Math.sin(y) * 6; e.kz = -Math.cos(y) * 6; release(e); yield* phase(e, 'act', .3); e.an = 'idle'; yield* wait(e, rand(1.4, 2.2), () => orbit(e, 9, 14, 1.1));
    }
  },
  *duel(e) {
    let cd = 0; while (true) {
      while (!(dP(e) < 5.6 && see(e) && tok(e, 'm'))) { cd -= e.dt; if (dP(e) < 4 && !e.tk) orbit(e, 5, 7); else chase(e); if (P.act && P.act.k === 'atk' && dP(e) < 3.8 && cd <= 0 && chance(e.dt * 5)) { cd = 2.2; const a = yP(e) + PI + pick([-.9, .9]); e.kx = Math.sin(a) * 17; e.kz = Math.cos(a) * 17; Snd.p('dash'); if (!G.sim) FX.smoke(e.x, .5, e.z, 5, 0x2a2440, .8, 2, .6); yield* wait(e, .25); } yield; }
      const n = Run.n > 16 ? 3 : 2; for (let i = 0; i < n; i++) { e.sw = i % 2 ? -1 : 1; const d = i ? .32 : .46; Snd.p('wind'); const h = tele(e, FX.tCone(e.x, e.z, e.yaw, 4.1, 1.9, d)); yield* phase(e, 'wind', d, u => { brake(e, 14); if (u < .6) face(e, 9); h.x = e.x; h.z = e.z; h.yaw = e.yaw; }); h.kill(); Snd.p('slashB'); if (!G.sim) FX.slash(e.x + Math.sin(e.yaw) * .8, 1, e.z + Math.cos(e.yaw) * .8, e.yaw, .8, 3.6, 2.1, e.sw, 0xff3f5e, .22, { follow: e }); e.vx = Math.sin(e.yaw) * 13; e.vz = Math.cos(e.yaw) * 13; let hit = false; yield* phase(e, 'act', .2, u => { if (!hit && u < .6) hit = hitCone(e, 3.4, 2); e.vx *= .93; e.vz *= .93; }); } release(e); e.an = 'idle'; yield* wait(e, .75); yield* wait(e, rand(.5, 1), () => orbit(e, 5, 8, .8));
    }
  }
};
AI.mini = AI.soot;
