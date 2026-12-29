/* 길잡이: 지금 뭘 해야 하는지가 화면에서 바로 보이게 */
(() => {
  // 둥지: 가시 덩어리, 등불: 가로등
  let s = ''; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 6.9 : 11.4; s += (i ? 'L' : 'M') + (12 + Math.cos(a) * r).toFixed(2) + ' ' + (12 + Math.sin(a) * r).toFixed(2); }
  ICON.nest = s + 'zM12 8.6a3.4 3.4 0 1 1 0 6.8 3.4 3.4 0 0 1 0-6.8z';
  ICON.zz = 'M4 3h10v2.800L8.200 12.500H14v2.800H4v-2.800L9.800 5.800H4zM14.500 12.500H21v2.200L17.600 18.800H21V21h-6.500v-2.200l3.400-4.100h-3.400z';
  ICON.lamp = 'M12 1l5.200 3.200v1.800H6.800V4.200zM7.600 7h8.800l-1.300 7H8.900zM11 14.800h2V20h3v2.500H8V20h3z';
  ICON.door = 'M5 22V9.500a7 7 0 0 1 14 0V22h-3.200V9.800a3.800 3.800 0 0 0-7.600 0V22zM10.200 22V10.200a1.800 1.800 0 0 1 3.600 0V22z';
  ICON.check = 'M4 12.500 6.300 10l3.900 3.900L17.800 5.500 20.200 7.900 10.200 19z';
  ICON.rest = 'M4 9h13v2h1.500a3.500 3.500 0 0 1 0 7H16.500a5 5 0 0 1-4 2h-3.500a5 5 0 0 1-5-5zM17 13v3h1.500a1.500 1.500 0 0 0 0-3zM7 2.500c1.500 1.500-1 2.500.5 4.500H6C4.500 5 7 4.200 6 2.500zM11.500 2.500c1.500 1.500-1 2.500.5 4.500h-1.500c-1.500-2 1-2.800 0-4.500z';
  const O = { kill: { n: '적 쓰러뜨리기', t: '적 쓰러뜨리기', s: '정해진 수만큼 쓰러뜨리면 끝난다' }, time: { t: '버티기', s: '시간이 다 될 때까지 죽지 않으면 된다' }, nest: { t: '둥지 부수기', s: '적이 계속 나오는 둥지를 때려서 전부 부순다', u: '둥지' }, zone: { n: '등불 켜기', t: '등불 켜기', s: '꺼진 등불 옆 원 안에 서 있으면 불이 켜진다', ic: 'lamp', u: '등불' }, hunt: { n: '대장 잡기', t: '대장 잡기', s: '표시된 대장만 전부 잡으면 끝난다', u: '대장' }, gold: { n: '황금 검댕이 잡기', t: '황금 검댕이 잡기', s: '도망치는 황금 검댕이를 때리면 금화가 쏟아진다' }, king: { t: '', s: '왕관 표시가 뜬 녀석만 쓰러뜨리면 끝난다' } };
  for (const k in O) Object.assign(OBJ[k] || {}, O[k]);
})();
const Guide = {
  C: '#ffd43b', age: new Map(), T: [], cur: null, idle: 0, pr: 0, ang: 0, ak: 0, at: 0, show: false, nag: 0, lb: null, kc: {}, pth: {},
  tip(k) { return Save.d.tips[k] || 0; }, learn(k) { if (!G.sim) Save.d.tips[k] = (Save.d.tips[k] || 0) + 1; },
  icon(n) { return this.pth[n] || (this.pth[n] = new Path2D(ICON[n] || ICON.relic)); },
  /* 방에 들어올 때 */
  enter(dl) {
    this.age.clear(); this.T = []; this.cur = null; this.idle = 0; this.pr = 0; this.ak = 0; this.nag = 0; this.lb = null; this.dn = null; this.kc = {}; G.cineAt = null; const d = Run.d, o = Run.obj; if (Save.d.runs > 4 && !this.tip('k')) this.learn('k'); if (Run.n > 0) this.learn('door');
    this.show = d.type === 'stage' && this.tip('h_' + o) < 2; this.dl = dl / 1000 + 3.1;
    // 처음 보는 목표는 카메라가 직접 가서 보여 줌
    if (d.type === 'stage' && (o === 'nest' || o === 'zone' || o === 'hunt') && !this.tip('s_' + o)) {
      const w = dl / 1000 + .25; Run.spT = Math.max(Run.spT, w + .3); P.inv = Math.max(P.inv, w + 3.2); Ob.after(w, () => { if (Run.d !== d || Run.st !== 'fight' || Run.over) return; const t = this.near(this.list()); if (!t) return; this.learn('s_' + o); this.age.clear(); const q = Gfx.proj(t.x, 1, t.z); if (q[0] > 60 && q[0] < innerWidth - 60 && q[1] > 170 && q[1] < innerHeight - 120) return; G.cineAt = { x: t.x, z: t.z }; G.cine = G.cineL = 2.5; });
    }
  },
  list() {
    const o = [], add = (x, z, h, ic, t, k, r, ex) => o.push(Object.assign({ x, z, h, ic, t, k, ref: r }, ex)); if (!Run.on || Run.over || W.fin || !Run.d) return o; const ob = Run.obj;
    if (Run.st === 'fight' && !Run.boss) {
      if (ob === 'nest' || ob === 'hunt' || ob === 'king') for (const e of Run.caps) if (!e.dead) add(e.x, e.z, e.D.h * e.sc + (ob === 'nest' ? .5 : .55), ob === 'nest' ? 'nest' : ob === 'king' ? 'king' : 'elite', ob === 'king' ? '' : OBJ[ob].u, 'main', e, { e, f: ob === 'nest' ? e.hp / e.maxHp : undefined, up: ob === 'nest' ? 0 : 32 });
      if (ob === 'zone') for (const z of Run.zones) if (!z.on) add(z.x, z.z, 3.5, 'lamp', '등불', 'main', z, { p: z.p, zn: z });
      if (ob === 'cart' && !Cart.done && !Cart.near) add(Cart.x, Cart.z, 3.9, 'cart', '수레', 'main', Cart); if (ob === 'paint') { const q = Paint.dark(); if (q) { this.pd = this.pd || {}; add(q.x, q.z, .3, 'tile', '어두운 곳', 'main', this.pd, { flat: 1 }); } }
      const few = ob === 'kill' && Run.goal - Run.rk < 12; if (few || ob === 'gold') for (const e of En.l) if (!e.dead && !(e.born > 0) && !e.inv && (few ? !e.D.stat && !e.opt : e.type === 'gold')) add(e.x, e.z, e.D.h * e.sc + .3, few ? 'skull' : 'coin', '', 'mini', e);
      if (ob !== 'hunt') for (const e of En.l) if (e.cap && !e.dead && !(e.born > 0)) add(e.x, e.z, e.D.h * e.sc + .55, 'chest', '', 'side', e, { up: 34 });
    }
    if (W.orb && Run.st !== 'fight') add(W.orb.x, W.orb.z, 3.3, W.orb.rw.icon, '', 'main', W.orb, { flat: 1 }); else if (Run.st !== 'fight') for (const q of W.doors) if (q.open) add(q.x, q.z, 4.4, 'door', '', 'main', q, { flat: 1 });
    for (const i of W.items) if (i.k === 'chest' || i.k === 'cake') add(i.x, i.z, 1.8, i.k === 'chest' ? 'chest' : 'heart', '', 'side', i, { flat: 1 }); return o;
  },
  near(T) { let b = null, bd = 1e9; for (const t of T) { if (t.k !== 'main') continue; const d = hyp(t.x - P.x, t.z - P.z) * (this.cur === t.ref ? .72 : 1); if (d < bd) { bd = d; b = t; } } this.cur = b ? b.ref : null; return b; },
  /* 벽을 돌아가야 하면 돌아가는 쪽을 가리킴 */
  way(t) { let x = t.x, z = t.z; if (t.flat && t.ic === 'door') z += 2.4; for (let i = 0; i < 90; i++) { if (hyp(x - P.x, z - P.z) < 3) break; const f = W.flowAt(x, z); if (!f || (!f[0] && !f[1])) break; x += f[0] * .8; z += f[1] * .8; } return yawOf(x - P.x, z - P.z); },
  /* 진행이 멈추면 다시 알려 줌 */
  tick(dt) {
    if (!Run.d) return; const ob = Run.obj, fight = Run.st === 'fight' && Run.d.type === 'stage';
    if (fight) {
      const p = Run.prog(); if (p > this.pr + .003 || p < this.pr - .02) { this.pr = p; this.idle = 0; } else if (!(G.cine > 0)) this.idle += dt; this.nag = (ob === 'nest' || ob === 'zone' || ob === 'hunt' || ob === 'cart' || ob === 'paint') && this.idle > (ob === 'cart' ? 7 : 13) ? 1 : 0;
      const n = ob === 'nest' ? Run.goal - Run.caps.length : ob === 'zone' ? Run.zones.filter(z => z.on).length : ob === 'hunt' ? Run.hk : ob === 'cart' ? Cart.k : null; if (n !== null) { if (this.dn !== null && n > this.dn) { const q = this.lb || P; Num.add(q.x, 3.6, q.z, `${OBJ[ob].u} ${n} / ${Run.goal}`, this.C, 30, 1); Snd.p('pick'); } this.dn = n; const t = this.T.find(t => t.k === 'main' && t.ref === this.cur); if (t) this.lb = { x: t.x, z: t.z }; }
      this.was = 1;
    } else { if (this.was && Run.st === 'clear') this.learn('h_' + ob); this.was = 0; this.nag = 0; }
    this.keys(dt);
  },
  /* 조작은 직접 해 보면 하나씩 지워짐 */
  KS: [['move', '이동'], ['atk', '공격'], ['dash', '대시'], ['spc', '특수 공격'], ['ult', '점화']], tB: { atk: 'tA', spc: 'tS', dash: 'tD', ult: 'tU' },
  lab(k) { if (In.src === 'pad') return { move: '왼쪽 스틱', atk: 'X', spc: 'Y', dash: 'A', ult: 'RT' }[k]; if (k === 'move') return ['up', 'left', 'down', 'right'].map(a => keyName(In.bind[a].find(Boolean))).join(' '); return In.bind[k].filter(Boolean).slice(0, 2).map(keyName).join(' / '); },
  keys(dt) {
    const h = $('hint'); if (this.tip('k') || (Run.d.type !== 'stage' && Run.d.type !== 'boss')) { if (this.kh) { this.kh = ''; h.classList.remove('on'); for (const k in this.tB) $(this.tB[k]).classList.remove('need'); $('joy').classList.remove('need'); } return; }
    const c = this.kc, a = P.act && P.act.k, e = (k, v, n) => { if (v && c['_' + k] !== v) { c[k] = (c[k] || 0) + 1; if (c[k] === n && !this.tip('k_' + k)) { this.learn('k_' + k); Snd.p('pick', .5); } } c['_' + k] = v; };
    c.mv = (c.mv || 0) + hyp(P.vx, P.vz) * dt; e('move', c.mv > 6 ? 1 : 0, 1); e('atk', a === 'atk' ? P.act : 0, 3); e('spc', a === 'spc' ? P.act : 0, 1); e('ult', a === 'ult' ? P.act : 0, 1); e('dash', P.dash > 0 ? 1 : 0, 1);
    const f = k => this.tip('k_' + k) > 0, one = f('move') && f('atk') && f('dash'), L = this.KS.filter(([k]) => k === 'spc' ? one : k === 'ult' ? P.ult >= 100 || f('ult') : !one || (c.onT = (c.onT || 0) + dt / 3) < 1.4); if (one && f('spc') && f('ult')) { c.end = (c.end || 0) + dt; if (c.end > 1.4) { this.learn('k'); return; } }
    const V = L.filter(([k]) => !f(k) || (c['z' + k] = (c['z' + k] || 0) + dt) < 1.4), sg = In.src + V.map(([k]) => k + f(k)); if (sg !== this.kh) { this.kh = sg; h.innerHTML = V.map(([k, n]) => `<span class="${f(k) ? 'ok' : ''}"><kbd>${this.lab(k)}</kbd>${n}</span>`).join(''); h.classList.toggle('on', V.length > 0); for (const k in this.tB) $(this.tB[k]).classList.toggle('need', V.some(q => q[0] === k && !f(k))); $('joy').classList.toggle('need', V.some(q => q[0] === 'move' && !f('move'))); }
  },
  /* 위쪽 목표 줄 */
  hud(S) {
    const el = $('goal'), d = Run.d; if (!d) return; const ob = Run.obj, O = OBJ[ob], g = Run.goal, st = Run.st, op = W.doors.some(q => q.open), boss = Run.boss && !Run.boss.dead; let ic = '', t = '', v = '', pp = null, bar = null, how = '', c = '';
    if (st === 'fight' && d.type === 'stage') {
      ic = O.ic; t = O.t; if (this.nag || (this.show && Run.rt > this.dl && (O.u ? !this.dn : Run.rt < this.dl + 8))) how = O.s;
      if (ob === 'kill') { v = `${Math.min(g, Run.rk)} / ${g}`; bar = Run.prog(); } else if (ob === 'time' || ob === 'gold') { v = Math.max(0, Math.ceil(g - Run.rt)) + '초'; bar = 1 - Run.prog(); }
      else if (ob === 'paint') { v = `${Math.floor(Paint.c / Math.max(1, Paint.n) * 100)}% / ${Math.round(g * 100)}%`; bar = Run.prog(); }
      else if (ob === 'king') { const e = Run.caps[0]; t = ED[KING[Run.bi]].n + ' 쓰러뜨리기'; bar = e ? e.hp / e.maxHp : 0; c = 'hp'; }
      else { const n = this.dn || 0; v = `${n} / ${g}`; const part = ob === 'cart' ? [clamp(Cart.s / Cart.len * 3 - Cart.k, 0, 1)] : ob === 'zone' ? Run.zones.filter(z => !z.on).map(z => z.p) : Run.caps.map(e => 1 - e.hp / e.maxHp); part.sort((a, b) => b - a); pp = Array.from({ length: g }, (_, i) => i < n ? 1 : Math.max(0, part[i - n] || 0)); }
    } else if (!boss && W.orb && W.orb.t > .2) { ic = d.type === 'rest' ? 'rest' : W.orb.rw.icon; t = d.type === 'rest' ? '쉬는 방' : W.orb.rw.k === 'relic' ? '유물 고르기' : '보상 받기'; if (d.type === 'rest') how = '유물과 샘과 상인을 들른 뒤 위쪽 문으로 나간다'; } else if (!boss && op && !W.orb) { ic = 'door'; t = W.doors.length > 1 ? '다음 방 고르기' : '문으로 들어가기'; if (W.doors.length > 1 && this.tip('door') < 3) how = '문마다 할 일과 보상이 다르다'; } else if (st === 'clear' && d.type === 'stage') { ic = 'check'; t = '밝혔다'; }
    S('g', 'h', !t, x => { el.hidden = x; }); if (!t) return; S('g', 't', ic + t + v, () => { el.children[0].innerHTML = `${svg(ic)}<b>${t}</b>${v ? `<em>${v}</em>` : ''}`; }); const dn = ic === 'door' && W.doors.some(q => hyp(q.x - P.x, q.z - P.z) < 9.5); S('g', 'c', c + (this.nag ? ' nag' : '') + (dn ? ' dn' : ''), x => { el.className = x; });
    S('g', 'n', pp ? pp.length + ic : bar !== null ? 'b' : '', x => { el.children[1].innerHTML = !x ? '' : x === 'b' ? '<div><i></i></div>' : Array.from({ length: pp.length }, () => `<u>${svg(ic)}<s>${svg(ic)}</s></u>`).join(''); this.last = {}; });
    if (bar !== null) S('g', 'w', Math.round(bar * 300), x => { el.children[1].firstElementChild.firstElementChild.style.width = x / 3 + '%'; }); if (pp) pp.forEach((k, i) => { const q = Math.round(k * 50) / 50; if (this.last[i] !== q) { this.last[i] = q; const u = el.children[1].children[i]; u.style.setProperty('--k', q); u.classList.toggle('on', q >= 1); } }); S('g', 'p', how, x => { if (x) el.children[2].textContent = x; el.children[2].classList.toggle('on', !!x); });
  },
  last: {},
  /* 표식 하나 */
  mark(c, x, y, r, ic, o = {}) {
    c.save(); c.translate(x, y); c.lineJoin = 'round'; const dark = '#1c0f08'; c.globalAlpha = o.a === undefined ? 1 : o.a;
    c.beginPath(); if (o.dir !== undefined) { const a = o.dir; c.moveTo(Math.cos(a) * r * 1.72, Math.sin(a) * r * 1.72); c.arc(0, 0, r, a + .62, a - .62 + TAU); c.closePath(); } else if (o.tail) { c.moveTo(0, r * 1.62); c.arc(0, 0, r, PI / 2 + .62, PI / 2 - .62 + TAU); c.closePath(); } else c.arc(0, 0, r, 0, TAU);
    c.lineWidth = Math.max(4, r * .34); c.strokeStyle = dark; c.stroke(); c.fillStyle = o.side ? '#2a1a12' : this.C; c.fill(); if (o.side) { c.lineWidth = 2; c.strokeStyle = '#ffe9c0'; c.stroke(); }
    if (o.p !== undefined) { c.beginPath(); c.arc(0, 0, r * 1.02, 0, TAU); c.fillStyle = '#3a2313'; c.fill(); if (o.p > 0) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 1.02, -PI / 2, -PI / 2 + TAU * o.p); c.closePath(); c.fillStyle = this.C; c.fill(); } c.lineWidth = 2.5; c.strokeStyle = this.C; c.beginPath(); c.arc(0, 0, r * 1.02, 0, TAU); c.stroke(); }
    const k = r * 1.32 / 24; c.scale(k, k); c.translate(-12, -12); if (o.p !== undefined) { c.lineWidth = 3; c.strokeStyle = dark; c.stroke(this.icon(ic)); } c.fillStyle = o.side ? '#ffcf5a' : o.p !== undefined ? '#fff3cf' : dark; c.fill(this.icon(ic)); c.restore();
  },
  txt(c, t, x, y, s, cl = '#fff3cf') { c.font = `700 ${s}px 'IBM Plex Sans KR',sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = s * .3; c.strokeStyle = '#140a08e6'; c.strokeText(t, x, y); c.fillStyle = cl; c.fillText(t, x, y); },
  /* 화면 글자와 겹치지 않게 비킬 자리 */
  rects(dt) { this.rT = (this.rT || 0) - dt; if (this.rT > 0 && this.R) return this.R; this.rT = .3; return this.R = ['goal', 'vit', 'res', 'bn', 'combo', 'boss'].map(k => [k, $(k)]).filter(([k, e]) => !e.hidden && (k !== 'combo' || e.classList.contains('on'))).map(([k, e]) => { const b = e.getBoundingClientRect(); return { x0: b.left, x1: b.right, y0: b.top, y1: b.bottom, w: b.width, k }; }).filter(b => b.w > 0); },
  hit(x, y, m) { for (const b of this.R) if (x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m) return b; return null; },
  draw(c, u, dt, W2, H) {
    const T = this.T = this.list(); if (G.modal || (G.trans && !G.trans.done)) return; const tch = In.src === 'touch', near = this.near(T), t0 = G.rt, L = { l: 40 * u + 6, r: W2 - 40 * u - 6, t: 40 * u + 8, b: H - (tch && W2 < 620 ? 250 : 36 * u + 8) }; this.rects(dt);
    const PN = [], pp = Gfx.proj(P.x, .6, P.z), ox = clamp(pp[0], L.l + 30, L.r - 30), oy = clamp(pp[1], L.t + 30, L.b - 30), out = []; let nv = false;
    for (const t of T) {
      const a = (this.age.get(t.ref) || 0) + Math.min(dt, .05); this.age.set(t.ref, a); const p = Gfx.proj(t.x, t.h, t.z), g = Gfx.proj(t.x, .4, t.z), d = hyp(t.x - P.x, t.z - P.z), h0 = this.hit(p[0], p[1] - (t.up || 0) * u - 30 * u, 24 * u), hb = h0 && h0.k !== 'combo' ? h0 : null, vis = !(hb && hb.y0 > H * .5) && p[0] > 34 * u && p[0] < W2 - 34 * u && g[1] > 50 && g[1] < H - 16 && (t.flat || (p[1] - (t.up || 0) * u > 62 * u && !(hb && g[1] < hb.y1 + 34 * u))); if (t.ref === this.cur) nv = vis;
      if (!vis) { out.push({ t, d, a, gx: g[0], gy: g[1] }); continue; } if (t.flat) continue;
      const sm = t.k !== 'main', cls = t.e && d < 4.2 ? .74 : 1, it = a < .5 ? 1 + 1.3 * (1 - easeOut(a / .5)) : 1, nag = this.nag && !sm ? 1 + Math.sin(t0 * 7) * .12 : 1, r = (sm ? 10 : 17) * u * cls * it * nag, bob = Math.sin(t0 * 3.4 + t.x) * 3 * u; let y = p[1] - (t.up || 0) * u; if (hb) y = hb.y1 + (t.t ? 78 : 58) * u;
      if (t.f !== undefined) { const w = 74 * u, h = 7 * u, x = p[0] - w / 2; t.e.lagH = Math.max(t.e.hp, damp(t.e.lagH === undefined ? t.e.maxHp : t.e.lagH, t.e.hp, 5, dt)); c.fillStyle = '#140a08e6'; c.beginPath(); c.roundRect(x - 2.5, y - 2.5, w + 5, h + 5, 5); c.fill(); c.fillStyle = '#fff3cf'; c.fillRect(x, y, w * sat(t.e.lagH / t.e.maxHp), h); c.fillStyle = '#ff5a4a'; c.fillRect(x, y, w * sat(t.f), h); y -= 7 * u; }
      if (a < 1.1 && !sm) { c.save(); c.globalAlpha = 1 - a / 1.1; c.lineWidth = 4 * u; c.strokeStyle = this.C; c.beginPath(); c.arc(p[0], y - r * 1.62, (20 + 90 * easeOut(a / 1.1)) * u, 0, TAU); c.stroke(); c.restore(); }
      const cy = y - r * 1.62 + bob - 3 * u; PN.push([p[0], cy - 8 * u, r + 8 * u]); this.mark(c, p[0], cy, r, t.ic, { tail: 1, side: t.k === 'side', p: t.p }); if (t.t && (d > 4.2 || t.zn)) this.txt(c, t.zn && t.p > 0 ? Math.floor(t.p * 100) + '%' : t.t, p[0], cy - r - 8 * u, 16 * u);
      if (t.zn && d < 9 && !this.tip('h_zone')) { const q = Gfx.proj(t.x, .1, t.z + 3.9), i = d < t.zn.r + .2; this.txt(c, i ? '불이 붙는 중' : '여기 서 있기', q[0], q[1] + 8 * u, 17 * u, i ? this.C : '#fff3cf'); }
    }
    this.props(c, u); if (G.cine > .3) return;
    // 화면 밖에 있는 건 가장자리에 붙여 둠
    const B = []; out.sort((a, b) => a.d - b.d); let nm = 0; for (const o of out) { if (o.t.k === 'mini' && ++nm > 3) continue; const an = Math.atan2(o.gy - oy, o.gx - ox), cs = Math.cos(an), sn = Math.sin(an), k = Math.min(cs > 0 ? (L.r - ox) / cs : cs < 0 ? (L.l - ox) / cs : 1e9, sn > 0 ? (L.b - oy) / sn : sn < 0 ? (L.t - oy) / sn : 1e9), x = ox + cs * k, y = oy + sn * k, m = o.t.k === 'main', nr = o.t.ref === this.cur, r = (m ? nr ? 19 : 15 : 11) * u; B.push({ x, y, r, an, o, m, nr, sx: y <= L.t + 1 || y >= L.b - 1 }); }
    for (let n = 0; n < 4; n++) for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], m = (a.r + b.r) * 1.25 + ((a.nr && a.o.t.t) || (b.nr && b.o.t.t) ? 20 * u : 0), dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy); if (d >= m) continue; const q = (m - d) / 2 + .5; if (a.sx && b.sx) { const s = dx < 0 ? -1 : 1; a.x -= s * q; b.x += s * q; } else { const s = dy < 0 ? -1 : 1; a.y -= s * q; b.y += s * q; } }
    for (let z = 0; z < 2; z++) {
      for (const b of B) for (let n = 0; n < 4; n++) { const m = b.r + 10 * u, h = this.hit(b.x, b.y, m); if (!h) break; { if (h.y0 < H * .3 && h.k !== 'combo') b.y = h.y1 + m; else if (h.k === 'combo') b.y = b.y < (h.y0 + h.y1) / 2 ? h.y0 - m : h.y1 + m; else b.y = h.y0 - m; } }
      for (const b of B) for (const [x, y, r] of PN) { const m = r + b.r * 1.5, dx = b.x - x, dy = b.y - y; if (Math.abs(dx) < m && Math.abs(dy) < m) { if (b.sx) b.x = x + (dx < 0 ? -m : m); else b.y = y + (dy < 0 ? -m : m); } }
    }
    for (let i = B.length - 1; i >= 0; i--) { const b = B[i], a = b.o.a, pu = b.nr ? 1 + Math.sin(t0 * (this.nag ? 9 : 4.5)) * (this.nag ? .14 : .06) : 1, x = clamp(b.x, L.l, L.r), y = clamp(b.y, L.t, L.b); if (a < .9 && b.m) { c.save(); c.globalAlpha = 1 - a / .9; c.lineWidth = 3; c.strokeStyle = this.C; c.beginPath(); c.arc(x, y, b.r + 50 * u * easeOut(a / .9), 0, TAU); c.stroke(); c.restore(); } this.mark(c, x, y, b.r * pu * (a < .3 ? easeBack(a / .3) : 1), b.o.t.ic, { dir: b.an, side: b.o.t.k === 'side', p: b.o.t.p }); if (b.nr && b.o.t.t) this.txt(c, b.o.t.t, x - Math.cos(b.an) * 0, y + (Math.sin(b.an) < -.5 ? b.r + 21 * u : -b.r - 9 * u), 15 * u); }
    // 발밑에서 갈 쪽으로 흘러가는 화살표
    let want = 0; if (near && !P.dead && !(near.zn && hyp(near.x - P.x, near.z - P.z) < near.zn.r + .4)) { const d = hyp(near.x - P.x, near.z - P.z); want = (!nv || d > 8 || this.nag) && d > 4 ? 1 : 0; if (want) { const w = this.way(near); this.ang = this.ak < .05 ? w : angTo(this.ang, w, dt * 9); } } this.ak = damp(this.ak, want, want ? 7 : 12, dt);
    if (this.ak > .03) { const s = Math.sin(this.ang), q = Math.cos(this.ang), pt = (f, r) => { const v = Gfx.proj(P.x + s * f + q * r, .08, P.z + q * f - s * r); return [v[0], v[1]]; }; this.at = (this.at + dt * 1.5) % 1; c.save(); c.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const k = (i + this.at) / 3, f = 1.35 + k * 2.3, al = Math.sin(Math.min(1, k * 1.08) * PI) * this.ak, z = .42 + k * .12, pts = [pt(f + .42, 0), pt(f - .12, z), pt(f - .4, z), pt(f + .1, 0), pt(f - .4, -z), pt(f - .12, -z)]; c.globalAlpha = al; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.lineWidth = 5; c.strokeStyle = '#1c0f08'; c.stroke(); c.fillStyle = this.C; c.fill(); } c.restore(); }
  },
  /* 문 앞 바닥에 그 방에서 할 일과 보상 */
  doors(c, u) {
    const D = W.doors.filter(q => q.open); if (!D.length || W.orb && Run.d.type !== 'rest') return; let nb = null, bd = 5.2; for (const q of D) { const d = hyp(P.x - q.x, P.z - q.z); if (d < bd) { bd = d; nb = q; } } const gap = D.length > 1 ? Math.abs(Gfx.proj(D[1].x, 0, D[1].z)[0] - Gfx.proj(D[0].x, 0, D[0].z)[0]) - 12 : 420;
    for (const q of D) { const p = Gfx.proj(q.x, 0, q.z + 1.7); if (p[1] < 60 || p[0] < 0 || p[0] > innerWidth) continue; const on = q === nb || D.length < 2, L = [[q.d.t, 18, q.d.c, 700], [q.d.s2, 15, q.d.sc, 700], [on ? q.d.s : '', 15, '#fff3cf', 600]]; let y = p[1]; for (const [t, s0, cl, w] of L) { if (!t) continue; let s = s0 * u; c.font = `${w} ${s}px 'IBM Plex Sans KR',sans-serif`; const mw = c.measureText(t).width, lim = on && w === 600 ? gap * 1.6 : gap; if (mw > lim) s = Math.max(10.5, s * lim / mw); this.txt(c, t, clamp(p[0], mw * s / (s0 * u) / 2 + 8, innerWidth - mw * s / (s0 * u) / 2 - 8), y, s, cl || '#fff3cf'); y += (s0 + 6) * u; } }
  },
  page() { return `<div class="how gl">${['kill', 'time', 'nest', 'zone', 'paint', 'cart', 'hunt', 'king', 'gold'].map(k => `<div>${svg(OBJ[k].ic)}</div><span><b>${OBJ[k].t || '대왕 쓰러뜨리기'}</b>: ${OBJ[k].s}</span>`).join('')}<div>${svg('door')}</div><span><b>문</b>: 문 위 큰 그림이 할 일이고 작은 그림이 보상이다</span></div>`; },
  /* 만질 수 있는 물건은 두 번 써 볼 때까지만 알려 줌 */
  props(c, u) {
    if (Run.st !== 'fight' || G.cine > 0) return; let b = null, bd = 4.6; const f = (l, k, t, h) => { if (this.tip(k) > 1) return; for (const q of l) { const d = hyp(q.x - P.x, q.z - P.z); if (d < bd) { bd = d; b = [q.x, h, q.z, t]; } } };
    f(W.braz.filter(q => q.st === 0), 'braz', '때리면 터진다', 2.3); f(Ball.l.filter(q => !(q.y > 0) && !q.k), 'ball', '때리면 굴러간다', 3.4); f(Mach.l, 'mach', '때리면 뭔가 나온다', 3.9); f(Crate.l.filter(q => q.st === 'on'), 'crate', '때리면 터진다', 2.6); if (!b) return; const p = Gfx.proj(b[0], b[1], b[2]); this.txt(c, b[3], p[0], p[1], 16 * u);
  },
  /* 목표 등불의 모양 */
  lamp(z) {
    const g = grp(z.g), U = mkU(0x6a5030), ir = charMat(0x3a3440, U, { r: .5, m: .5 }), cp = charMat(0x5a4a3c, U, { r: .5, m: .4 }); me(gCyl(.42, .52, .26, 8), ir, 0, .13, 0, { p: g }); me(gCyl(.1, .15, 1.5, 8), ir, 0, .95, 0, { p: g }); me(gCyl(.36, .22, .14, 6), cp, 0, 1.72, 0, { p: g });
    const gl = new THREE.MeshBasicMaterial({ color: col(0x3a4a60) }); me(gCyl(.42, .3, .66, 6), gl, 0, 2.1, 0, { p: g, c: false }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6; me(gCyl(.03, .03, .7, 4), cp, Math.sin(a) * .37, 2.1, Math.cos(a) * .37, { p: g, r: [Math.cos(a) * .17, 0, -Math.sin(a) * .17] }); } me(gCone(.56, .42, 6), cp, 0, 2.62, 0, { p: g }); me(gSph(.09, 8, 6), cp, 0, 2.88, 0, { p: g });
    const fm = flameMat(0xff5a10, 0xffc050), f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fm); f.position.y = 1.86; f.scale.set(.001, .001, 1); f.renderOrder = 8; g.add(f); z.lm = { gl, fm, f, k: 0 };
  },
  lampTick(z, dt) { const m = z.lm; if (!m) return; m.k = damp(m.k, z.on ? 1.35 : z.p * .85, 6, dt); m.gl.color.set(0x3a4a60).lerp(this._w || (this._w = col(0xffb040).multiplyScalar(2.1)), sat(m.k)); m.fm.uniforms.t.value = G.t; m.fm.uniforms.k.value = Math.min(1.2, m.k * 1.4); m.f.scale.set(1.15 * m.k + .001, 1.9 * m.k + .001, 1); }
};
