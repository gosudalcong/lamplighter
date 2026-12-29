'use strict';
/* 보스 연속전: 아홉 보스를 쉬지 않고 차례로. 묶음 하나를 골라서 바로 싸우고, 하나 쓰러뜨릴 때마다 상자와 유물로 크게 자란다 */
const Rush = {
  /* 보스마다 체력 배율과 떼거리 세기 */
  hp: [2.8, 3.2, 2.8, 22, 14, 16, 115, 95, 72], n: [3, 5, 7, 8, 10, 11, 12, 13, 14],
  B: [
    { n: '별똥별 묶음', el: 'fire', sk: { comet: 4, boomk: 3 }, ps: { pow: 2, area: 1 }, ic: 'comet' }, { n: '벼락 묶음', el: 'storm', sk: { bolt: 4, orb: 3 }, ps: { crit: 2, area: 1 }, ic: 'bolt' }, { n: '겨울 묶음', el: 'frost', sk: { nova: 4, blade: 3 }, ps: { hp: 2, haste: 1 }, ic: 'nova' },
    { n: '별빛 묶음', el: 'star', sk: { star: 4, orb: 3 }, ps: { cdr: 2, area: 1 }, ic: 'star' }, { n: '회오리 묶음', el: 'gale', sk: { blade: 4, trail: 3 }, ps: { haste: 2, move: 1 }, ic: 'blade' }, { n: '불길 묶음', el: 'fire', sk: { trail: 4, comet: 3 }, ps: { move: 2, pow: 1 }, ic: 'trail' }
  ],
  open() { return Object.keys(Save.d.bossKills || {}).length >= 2; }, rec() { return Save.d.rush || { n: 0, t: 0, won: 0 }; },
  cards() { return shuffle(this.B.slice()).slice(0, 3).map(b => ({ b, t: 'bun', id: b.ic, n: b.n, ic: b.ic, c: '#' + new Col(SK[b.ic].c).getHexString(), tag: EL[b.el].n + '의 불꽃', d: Object.keys(b.sk).map(k => `${SK[k].n} <b>${b.sk[k]}</b>`).join(', ') + '<br>' + Object.keys(b.ps).map(k => `${PS[k].n} <b>${b.ps[k]}</b>`).join(', '), lv: 0, mx: 0, hint: '' })); },
  begin() {
    const l = this.cards(), go = c => { const b = c.b; P.el = b.el; P.elv = Math.max(2, P.elv || 0); for (const k in b.sk) { P.sk[k] = Math.max(sl(k), b.sk[k]); P.st[k] = { t: .4 }; } for (const k in b.ps) P.ps[k] = Math.max(P.ps[k] || 0, b.ps[k]); P.wl = Math.max(P.wl, 3); P.lv = Math.max(P.lv, 12); Boon.setEl(); calcP(); P.hp = P.maxHp; if (P.m) Skin.apply(); Run.enter({ type: 'boss', rw: null }, true); };
    if (G.sim) return go(pick(l)); UI.pick(l, '시작 묶음을 고른다', '보스 아홉이 차례로 기다린다', i => go(l[i]));
  },
  /* 다음 보스 앞으로 */
  step(first) { const R = Run; if (!first) R.fl++; R.ri = RPB - 1; R.bi = R.fl % 9; R.ch = Math.floor(R.bi / 3); R.n = this.n[Math.min(8, R.fl)]; },
  doors() { return Run.fl >= 8 ? [] : [{ type: 'boss', icon: 'boss', c: '#ff4a62', t: BD[BOSS[Run.fl + 1]].n, s: `${Run.fl + 2}번째 보스`, rw: null }]; },
  end(w) { const s = Save.d, r = this.rec(), k = Run.fl + (w ? 1 : 0); Run.dBest = k > r.n || (w && (!r.won || Run.time < r.t)); if (Run.dBest) s.rush = { n: k, t: Math.round(Run.time), won: w ? 1 : r.won }; if (w) Ach.get('rush'); if (k >= 5) Ach.get('rush5'); }
};
ACH.push({ id: 'rush5', n: '반환점', d: '보스 연속전에서 다섯을 쓰러뜨린다', r: 25 }, { id: 'rush', n: '아홉 개의 왕관', d: '보스 연속전을 끝까지 밝힌다', r: 80 });
