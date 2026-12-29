'use strict';
/* 업적, 의상, 방 평가, 함정 */
const ACH = [
  { id: 'room', n: '첫 불빛', d: '방을 하나 밝힌다', r: 5 }, { id: 'boss0', n: '온실의 새 주인', d: '늙은 온실지기를 쓰러뜨린다', r: 20 }, { id: 'boss1', n: '시간은 다시 흐른다', d: '태엽 재판관을 쓰러뜨린다', r: 30 }, { id: 'boss2', n: '점등', d: '일식을 쓰러뜨리고 탑을 밝힌다', r: 60 },
  { id: 'ch1', n: '제1장 완료', d: '제1장 꺼진 탑을 밝힌다', r: 20 }, { id: 'boss3', n: '등대를 되찾다', d: '집게 영감을 쓰러뜨린다', r: 25 }, { id: 'boss4', n: '가라앉은 닻', d: '잠수 대장을 쓰러뜨린다', r: 35 }, { id: 'boss5', n: '가장 깊은 불빛', d: '초롱 대감을 쓰러뜨린다', r: 60 }, { id: 'ch2', n: '제2장 완료', d: '제2장 바다 밑을 밝힌다', r: 40 }, { id: 'boss6', n: '구름 위의 산책', d: '구름고래를 쓰러뜨린다', r: 30 }, { id: 'boss7', n: '마지막 북소리', d: '천둥 북장이를 쓰러뜨린다', r: 40 }, { id: 'boss8', n: '긴 밤의 끝', d: '긴 밤을 쓰러뜨린다', r: 80 }, { id: 'ch3', n: '제3장 완료', d: '제3장 하늘 위를 밝힌다', r: 60 },
  { id: 'srank', n: '빈틈없는 손길', d: '방 평가에서 S를 받는다', r: 10 }, { id: 'srank5', n: '장인의 솜씨', d: '한 번 오르는 동안 S를 5번 받는다', r: 30 }, { id: 'horde', n: '이백 마리', d: '끊지 않고 200마리를 쓰러뜨린다', r: 25 }, { id: 'horde2', n: '오백 마리', d: '끊지 않고 500마리를 쓰러뜨린다', r: 50 }, { id: 'gold2', n: '줄줄이', d: '먼지공 한 번으로 8마리를 깔아뭉갠다', r: 20 }, { id: 'lv40', n: '한껏 타오르다', d: '한 번 오르는 동안 레벨 40이 된다', r: 40 }, { id: 'end25', n: '끝없는 탑', d: '끝없는 탑에서 25번째 방에 닿는다', r: 60 }, { id: 'fuse', n: '첫 합체', d: '기술 둘을 합체시킨다', r: 40 }, { id: 'king', n: '왕 위의 등불', d: '대왕을 쓰러뜨린다', r: 20 }, { id: 'daily', n: '오늘의 등지기', d: '오늘의 탑을 밝힌다', r: 30 }, { id: 'w_pan', n: '무쇠의 맛', d: '프라이팬으로 탑을 밝힌다', r: 30 }, { id: 'jack', n: '다섯 개 한꺼번에', d: '상자에서 5개가 한꺼번에 나온다', r: 20 }, { id: 'clean', n: '흠집 없는 승리', d: '보스를 한 대도 맞지 않고 쓰러뜨린다', r: 50 }, { id: 'perf', n: '찰나의 춤', d: '한 번 오르는 동안 찰나 회피 15번', r: 20 },
  { id: 'combo', n: '몰아치기', d: '200번 연속으로 때린다', r: 20 }, { id: 'braz3', n: '불꽃놀이', d: '화로 폭발 한 번으로 적 15마리를 맞힌다', r: 10 }, { id: 'wall', n: '밀어붙이기', d: '적을 벽에 300번 부딪힌다', r: 20, m: 300 }, { id: 'gold', n: '반짝이는 것', d: '황금 검댕이를 잡는다', r: 15 },
  { id: 'duo', n: '첫 진화', d: '기술을 하나 진화시킨다', r: 15 }, { id: 'leg', n: '진화의 끝', d: '한 번 오르는 동안 기술 3개를 진화시킨다', r: 15 }, { id: 'kill', n: '그을음 청소부', d: '적 10000마리를 쓰러뜨린다', r: 60, m: 10000 }, { id: 'fast', n: '번개 등정', d: '13분 안에 탑을 밝힌다', r: 40 },
  { id: 'w_hammer', n: '종소리', d: '종 망치로 탑을 밝힌다', r: 30 }, { id: 'w_needle', n: '바느질', d: '쌍침으로 탑을 밝힌다', r: 30 }, { id: 'w_rocket', n: '축제의 밤', d: '폭죽총으로 탑을 밝힌다', r: 30 }, { id: 'dark3', n: '어둠에 익숙한 눈', d: '암전 3단계 이상에서 탑을 밝힌다', r: 60 }
];
const Ach = {
  get(id) { if (G.sim) return; const s = Save.d; if (s.ach[id]) return; const a = ACH.find(a => a.id === id); if (!a) return; s.ach[id] = 1; s.shard += a.r; Save.write(); UI.tq.push(['업적: ' + a.n, `${a.d} · 별빛 조각 +${a.r}`, 'medal']); },
  add(id, n = 1) { if (G.sim) return; const s = Save.d, a = ACH.find(a => a.id === id); s.cnt[id] = (s.cnt[id] || 0) + n; if (s.cnt[id] >= a.m) this.get(id); }
};
/* 의상: 망토, 테두리, 목도리, 금속, 기본 불꽃 */
const SKINS = [
  { id: 'red', n: '진홍 망토', c: 0, k: [0xc2323a, 0xf0dfba, 0xf2a33a, 0xb9803a], f: [0xff6a14, 0xffd070] },
  { id: 'sea', n: '먼바다', c: 25, k: [0x1f6f86, 0xe8f2e8, 0xff7a5c, 0xc9a45a], f: [0x20b8d0, 0xc8fff4] },
  { id: 'snow', n: '눈토끼', c: 25, k: [0xeef0f4, 0xff9aa8, 0xe04a5a, 0xaab4c4], f: [0xff7a8a, 0xffe6e0] },
  { id: 'moss', n: '이끼 정원', c: 35, k: [0x4d7a3a, 0xf0e6b8, 0xffd060, 0x8a6a3a], f: [0x7ad040, 0xf4ffb0] },
  { id: 'cherry', n: '벚꽃길', c: 35, k: [0xf0a0b8, 0xfff4f0, 0x8a4a6a, 0xd8a080], f: [0xff60a0, 0xffd8e8] },
  { id: 'night', n: '자정', c: 50, k: [0x2a2450, 0xd8b860, 0x8a6aff, 0xd8b860], f: [0x8a5aff, 0xe0d0ff] },
  { id: 'duck', n: '오리', c: 60, k: [0xffd23a, 0xfff6d0, 0xff8a2a, 0xe87820], f: [0xff9a20, 0xfff0a0] },
  { id: 'post', n: '배달부', c: 60, k: [0x3a6ab8, 0xffe9a0, 0xe8a050, 0x9a6a3a], f: [0x4aa0ff, 0xe0f2ff] },
  { id: 'gold', n: '등대지기', need: 'boss2', nd: '탑을 한 번 밝히면 열린다', k: [0xe8b040, 0xfff6dc, 0xc2323a, 0xf4d488], f: [0xffa020, 0xfff0b0] },
  { id: 'soot', n: '그을음', need: 'dark3', nd: '암전 3단계 이상에서 탑을 밝히면 열린다', k: [0x1a1720, 0xff3b5c, 0xff3b5c, 0x4a4452], f: [0xff2048, 0xffc0c8] }
];
const Skin = {
  cur() { return SKINS.find(s => s.id === (Save.d.skin || 'red')) || SKINS[0]; }, own(s) { return s.need ? !!Save.d.ach[s.need] : !!Save.d.skins[s.id]; },
  apply(s) { const m = P.m; if (!m) return; s = s || this.cur(); m.mat.cloak.color.set(s.k[0]); m.mat.trim.color.set(s.k[1]); m.mat.scarf.color.set(s.k[2]).multiplyScalar(.62); m.mat.scarf.emissive.set(s.k[2]).multiplyScalar(.05); m.mat.brass.color.set(s.k[3]); const e = G.mode === 'play' ? Boon.mainEl() : null; m.flameCol(...(e ? FLC[e] : s.f)); }
};
/* 방 평가 */
const Rank = {
  start() { this.t = 0; this.h = Run.hits; },
  end() { const h = Run.hits - this.h; const r = h <= 1 ? 'S' : h <= 4 ? 'A' : h <= 9 ? 'B' : 'C'; Run.ranks = Run.ranks || {}; Run.ranks[r] = (Run.ranks[r] || 0) + 1; const c = { S: 22, A: 10, B: 4, C: 0 }[r]; for (let i = 0; i < Math.min(12, c); i++) W.drop('coin', P.x + rand(-1, 1), P.z + rand(-1, 1), c / Math.min(12, c)); if (r === 'S') { Run.shards += 1; Ach.get('srank'); if (Run.ranks.S >= 5) Ach.get('srank5'); } if (!G.sim) UI.rank(r, h === 0 ? '한 대도 안 맞음' : `맞은 횟수 ${h}`, `${Run.rk || 0}마리 · ${fmtTime(this.t)}`); return r; }
};
/* 함정: 층마다 모양만 다르고 규칙은 같음. 나도 적도 맞는다 */
const HZ = [{ n: '가시덤불', c: 0xff5a4a, on: .55, k: 0 }, { n: '증기', c: 0xbfe0ea, on: .9, k: 1 }, { n: '별기둥', c: 0xc8b0ff, on: .6, k: 2 }, { n: '성게밭', c: 0xff6a8a, on: .55, k: 0 }, { n: '물기둥', c: 0x9fe8ff, on: .9, k: 1 }, { n: '빛기둥', c: 0x5af0ff, on: .6, k: 2 }, { n: '돌풍', c: 0xf0f6ff, on: .9, k: 1 }, { n: '벼락 자리', c: 0xffe060, on: .55, k: 2 }, { n: '햇살 기둥', c: 0xffc070, on: .6, k: 2 }];
const Haz = {
  l: [], clear() { this.l = []; },
  place(n) { this.l = []; for (let k = 0; k < n; k++) for (let t = 0; t < 40; t++) { const i = randi(3, W.w - 4), j = randi(3, W.h - 4), x = W.cx(i), z = W.cz(j); if (W.at(i, j) !== 1 || !W.okProp(x, z, 1.6) || this.l.some(h => hyp(h.x - x, h.z - z) < 5.5)) continue; this.l.push({ x, z, r: 1.55, t: rand(1.5, 4), st: 0 }); break; } if (!G.sim) this.l.forEach(h => this.mesh(h)); },
  mesh(h) {
    const B = BIOMES[W.biome], Z = HZ[W.biome], g = grp(W.grp, h.x, 0, h.z); if (Z.k === 1) { const m = new THREE.MeshStandardMaterial({ color: 0x39464c, metalness: .7, roughness: .45 }); me(gCyl(1.3, 1.38, .08, 20), m, 0, .02, 0, { p: g, c: false }).receiveShadow = true; for (let i = -2; i < 3; i++) me(gBox(.12, .05, 2 * Math.sqrt(1.3 - i * i * .16)), new THREE.MeshBasicMaterial({ color: 0x0a1014 }), i * .42, .06, 0, { p: g, c: false }); }
    else if (Z.k === 0) { const m = new THREE.MeshStandardMaterial({ color: W.biome ? 0x3a2448 : 0x6b3a3c, roughness: .9, flatShading: true }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; me(gCone(.11, .42, 5), m, Math.sin(a) * 1.25, .1, Math.cos(a) * 1.25, { p: g, r: [Math.cos(a) * .7, 0, -Math.sin(a) * .7] }); } me(gTor(1.2, .07, 5, 26), m, 0, .04, 0, { p: g, r: [PI / 2, 0, 0], c: false }); }
    else { const m = new THREE.MeshBasicMaterial({ color: col(Z.c).multiplyScalar(.7) }); me(geo('hzs', () => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, r = i % 2 ? .5 : 1.3; i ? s.lineTo(Math.sin(a) * r, Math.cos(a) * r) : s.moveTo(Math.sin(a) * r, Math.cos(a) * r); } const q = new THREE.ShapeGeometry(s); q.rotateX(-PI / 2); return q; }), m, 0, .025, 0, { p: g, c: false }); me(geo('hzr', () => { const a = new THREE.RingGeometry(1.4, 1.5, 40); a.rotateX(-PI / 2); return a; }), m, 0, .025, 0, { p: g, c: false }); h.m = m; }
  },
  tick(dt) {
    if (!this.l.length) return; const Z = HZ[W.biome], live = Run.st === 'fight';
    for (const h of this.l) {
      h.t -= dt; if (h.t > 0 && h.st !== 2) continue;
      if (h.st === 0) { if (!live) { h.t = 1; continue; } h.st = 1; h.t = .95; h.tl = FX.tCircle(h.x, h.z, h.r, .95); if (hyp(P.x - h.x, P.z - h.z) < 6) Snd.p('wind'); }
      else if (h.st === 1) { h.st = 2; h.t = Z.on; h.q = 0; h.hit = new Set(); h.tl.kill(); Snd.p(Z.k === 0 ? 'slam' : Z.k === 1 ? 'steam' : 'zap', .5); if (!G.sim) { if (Z.k === 0) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = i % 3 === 0 ? .4 : 1.05; Spk.add(h.x + Math.sin(a) * r, h.z + Math.cos(a) * r, .8, 0x7a4a3a); } else if (Z.k === 2) { FX.ring(h.x, h.z, 2, Z.c, .4); FX.glow(h.x, 1.4, h.z, 3.4, Z.c, .3, 1.4); FX.bolt(h.x, 12, h.z, h.x, 0, h.z, Z.c, .8, .5, .15); L.add(h.x, 2, h.z, Z.c, 40, 8, .5); } } }
      else {
        if (!G.sim && Z.k === 1 && chance(dt * 45)) FX.p({ n: 1, x: h.x + rand(-.8, .8), y: .2, z: h.z + rand(-.8, .8), vx: rand(-.6, .6), vz: rand(-.6, .6), vy: rand(6, 10), c: Z.c, k: .8, L: rand(.4, .7), s: .6, s2: 2, ty: 2, a: .34, dr: 2, in: .1 }); if (!G.sim && Z.k === 2 && chance(dt * 40)) FX.embers(h.x, .2, h.z, 1, Z.c, 1.2, 8);
        if (!h.hit.has(P) && !P.dead && hyp(P.x - h.x, P.z - h.z) < h.r + .1) { if (hurtP(8 + Run.n * .8, h.x, h.z, { by: Z.n })) h.hit.add(P); }
        for (const e of En.l) if (!e.dead && !(e.born > 0) && !e.ghost && !h.hit.has(e) && hyp(e.x - h.x, e.z - h.z) < h.r + e.r * .6) { h.hit.add(e); const a = yawOf(e.x - h.x, e.z - h.z); hitEnemy(e, 24 * mobHp(), { np: 1, raw: 1, heavy: 1, kx: Math.sin(a) * 6, kz: Math.cos(a) * 6, c: Z.c }); if (!e.dead && !e.boss) stun(e, .4); }
        if (h.t <= 0) { h.st = 0; h.t = rand(3.2, 5); }
      }
    }
    if (!G.sim) for (const h of this.l) if (h.m) h.m.color.set(HZ[W.biome].c).multiplyScalar(h.st === 1 ? 2.2 : h.st === 2 ? 3 : .55 + Math.sin(G.t * 2 + h.x) * .12);
  }
};

/* 바닥에 놓이는 물건: 하트, 자석, 폭탄, 시계, 상자 */
const IT = { heart: ['heart', '#ff5a72', '하트'], mag: ['mag', '#ff6a6a', '자석'], bomb: ['bomb', '#ffb04a', '폭탄'], clock: ['time', '#8adcff', '시계'], chest: ['chest', '#ffcf5a', '상자'] };
const Item = {
  roll(x, z) { const k = 1 + ps('luck') + tr('luck'); if (chance(.0034 * k)) this.add('heart', x, z); else if (chance(.0028 * k)) { const l = ['mag', 'mag', 'bomb', 'clock']; const c = chance(.09) ? 'cake' : pick(l); if (!W.items.some(i => i.k === c)) this.add(c, x, z); } },
  add(k, x, z) { const p = { x, z }; W.collide(p, .8); if (!W.open(p.x, p.z)) W.rescue(p); const i = { k, x: p.x, z: p.z, t: 0 }; W.items.push(i); if (!G.sim) { const D = IT[k], g = i.g = grp(W.grp, p.x, 0, p.z); if (k === 'chest') { i.box = Item.box(g); FX.boom(p.x, p.z, 2.4, 0xffcf5a); Snd.p('chest'); } i.s = iconSprite(D[0], D[1], k === 'chest' ? .8 : 1.05); i.s.position.y = k === 'chest' ? 2.3 : 1.1; g.add(i.s); } return i; },
  box(g) { const U = mkU(0x664422), wd = charMat(0x9a4a34, U, { r: .6 }), gd = charMat(0xffc850, U, { r: .28, m: .8 }), b = grp(g); me(bevelBox(1.3, .7, .9, .06), wd, 0, .4, 0, { p: b }); me(gCyl(.45, .45, 1.3, 14), wd, 0, .74, 0, { p: b, r: [0, 0, PI / 2] }); [-.5, 0, .5].forEach(x => { me(gBox(.14, .78, .96), gd, x, .4, 0, { p: b }); me(gTor(.46, .06, 6, 18), gd, x, .74, 0, { p: b, r: [0, PI / 2, 0] }); }); me(gBox(.26, .3, .1), gd, 0, .66, .5, { p: b }); return b; },
  tick(dt) {
    for (let j = W.items.length - 1; j >= 0; j--) {
      const i = W.items[j]; i.t += dt; const d = hyp(P.x - i.x, P.z - i.z), pull = i.k !== 'chest' && (d < P.mg || (Run.st !== 'fight' && i.t > .8)); if (pull && i.t > .4) { const s = Math.min(d, 13 * dt); i.x += (P.x - i.x) / (d || 1) * s; i.z += (P.z - i.z) / (d || 1) * s; }
      if (i.g) { i.g.position.set(i.x, 0, i.z); const D = IT[i.k]; if (i.box) { i.box.rotation.y = Math.sin(i.t * 2) * .12; const q = easeBack(Math.min(1, i.t * 3)); i.box.scale.set(1.15 * q, 1.15 * q * (1 + Math.abs(Math.sin(i.t * 5)) * .06), 1.15 * q); i.s.position.y = 2.4 + Math.sin(i.t * 3) * .15; } else i.s.position.y = 1.1 + Math.sin(i.t * 3) * .14; Gfx.light(i.x, 1.6, i.z, D[1], i.k === 'chest' ? 34 : 14, i.k === 'chest' ? 9 : 6, .6); if (chance(dt * (i.k === 'chest' ? 24 : 7))) FX.embers(i.x, .3, i.z, 1, D[1], .7, 3.2); }
      if (i.t > .35 && d < (i.k === 'chest' ? 1.7 : 1) + P.r && !P.dead) { W.items.splice(j, 1); if (i.g) W.grp.remove(i.g); this.use(i.k, i); }
    }
  },
  use(k, i) {
    const D = IT[k]; if (k === 'chest') return Chest.open(i); Snd.p('pick'); if (!G.sim) Num.add(P.x, 3, P.z, D[2], D[1], 24, 1);
    if (k === 'heart') healP(P.maxHp * .14 * (1 + tr('heart'))); if (k === 'mag') { Gem.vac(); Snd.p('magnet'); if (!G.sim) FX.ring(P.x, P.z, 16, 0xff6a6a, .8, .06, 2); }
    if (k === 'bomb') { Snd.p('ultboom'); shake(.8); if (!G.sim) { Gfx.flash(0xffe0b0, .55); FX.boom(P.x, P.z, 8, 0xffb04a, { y: 1.4 }); FX.ring(P.x, P.z, 18, 0xffc060, .8, .08, 4); Gfx.shockwave(P.x, 1, P.z, .06, 1.6, .7); } for (const e of En.l.slice()) if (!e.dead && !(e.born > 0) && hyp(e.x - P.x, e.z - P.z) < 19) { const a = yawOf(e.x - P.x, e.z - P.z); hitEnemy(e, 62 * mobHp(), { np: 1, raw: 1, heavy: 1, kx: Math.sin(a) * 16, kz: Math.cos(a) * 16, c: 0xffc070 }); } }
    if (k === 'cake') Big.on();
    if (k === 'clock') { Snd.p('freeze'); if (!G.sim) { Gfx.flash(0xbfeaff, .3); FX.ring(P.x, P.z, 20, 0x8adcff, .9, .06, 3); } for (const e of En.l) if (!e.dead && !(e.born > 0)) { if (e.boss) stunB(e, 1.5); else freeze(e, 5, true); } const q = nearest(P.x, P.z, 9, e => e.mob); if (q) Say.maybe(q, 'freeze', 1); }
  }
};
const stunB = (e, t) => { e.frz = Math.max(e.frz || 0, t); };
/* 상자: 가진 것들 중에서 1, 3, 5개를 한꺼번에 올려 줌 */
const Chest = {
  /* 되도록 서로 다른 능력을 고르고, 고를 게 모자라 겹치면 한 장으로 합쳐 +2, +3으로 올린다 */
  gains(n) { const o = []; for (let i = 0; i < n; i++) { const p0 = Card.pool().filter(c => c.t === 'ev' || (c.t === 'sk' && sl(c.id)) || (c.t === 'ps' && P.ps[c.id]) || c.t === 'wp' || (c.t === 'el' && P.el)), q0 = p0.filter(c => !o.some(z => z.t === c.t && z.id === c.id)), p = q0.length ? q0 : p0; let c = p.find(c => c.t === 'fu') || p.find(c => c.t === 'ev') || (p.length ? wpick(p, a => a.t === 'sk' ? 3 : a.t === 'wp' ? 2 : 1.4) : { t: 'gold', id: 'x' }); c = Card.info(c); const s = o.find(z => z.t === c.t && z.id === c.id); if (s) { s.up++; s.lv = c.lv; s.d = c.d; s.tag = c.tag; } else { c.up = 1; c.from = c.lv - 1; o.push(c); } Card.take(c); } return o; },
  open(i) { const k = tr('box') + (ps('luck') + tr('luck')) * .35 + (Run.d && Run.d.box || 0), r = Math.random(), n = r < .035 + k * .16 ? 5 : r < .2 + k * .45 || rule('chest') ? 3 : 1; Run.chests = (Run.chests || 0) + 1; if (n === 5) Ach.get('jack'); Run.addCoin(n * 8); if (G.sim) return this.gains(n); const g = this.gains(n); UI.chest(g, n); }
};
