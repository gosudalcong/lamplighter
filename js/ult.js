/* 점화가 다 찼을 때: 차는 순간 불기둥이 솟고, 쓰기 전까지 발밑 불고리와 머리 불꽃이 계속 탄다 */
const Ult = {
  on: false, t: 0, q: 0, a: 0,
  ready() {
    this.t = 0; Snd.p('ultrdy'); const x = P.x, z = P.z; Gfx.flash(0xffb050, .16); Gfx.shockwave(x, 1, z, .03, .8, .45); shake(.22); G.zoom = Math.max(G.zoom || 0, .5);
    FX.ring(x, z, 4.4, 0xffc050, .6, .09, 2.6); FX.ring(x, z, 2.6, 0xfff2c8, .42, .14, 2.4); FX.glow(x, 1.2, z, 5, 0xffa030, .28, 1.4); L.add(x, 3, z, 0xffa840, 130, 14, .5);
    for (let i = 0; i < 34; i++) { const a = rand(TAU), r = rand(.3, 1); FX.p({ x: x + Math.sin(a) * r, y: rand(.2), z: z + Math.cos(a) * r, vy: rand(5, 15), c: chance(.5) ? 0xff8a20 : 0xffd060, k: 2.6, L: rand(.3, .65), s: rand(.7, 1.3), s2: .08, ty: 2 }); }
    FX.embers(x, .4, z, 46, 0xffc050, 1.2, 9, 2.6);
    const e = $('ult'); e.classList.remove('rdy'); void e.offsetWidth; e.classList.add('rdy'); const v = $('ultv'); v.className = ''; void v.offsetWidth; v.className = 'on';
  },
  /* 터뜨린 뒤 바깥으로 번지는 불길 */
  burst(R) {
    const x = P.x, z = P.z; for (let k = 1; k < 5; k++) Ob.after(k * .055, () => { const r = R * k / 4.4, n = 9 + k * 6; for (let i = 0; i < n; i++) { const a = (i + rand(.6)) / n * TAU, s = Math.sin(a), c = Math.cos(a); FX.p({ x: x + s * r, y: .4, z: z + c * r, vx: s * 5, vz: c * 5, vy: rand(3, 7), c: chance(.6) ? 0xff7a1a : 0xffc850, k: 2.4, L: rand(.32, .6), s: rand(1.5, 2.6), s2: .15, ty: 2 }); } });
    for (let i = 0; i < 20; i++) FX.p({ x: x + rand(-.6, .6), y: rand(2), z: z + rand(-.6, .6), vy: rand(12, 26), c: 0xffe0a0, k: 3, L: rand(.3, .6), s: rand(1.4, 2.4), s2: .1, ty: 2 });
  },
  draw(c, u, dt) {
    const f = P.ult >= 100 && !P.dead && Run.on && !Run.over && !W.fin; if (f && !this.on && !G.modal && !G.trans) { this.on = true; this.ready(); } if (!f) { this.on = false; this.a = damp(this.a, 0, 12, dt); if (this.a < .02) return; } else this.a = damp(this.a, 1, 9, dt);
    const go = !G.modal && !(G.trans && !G.trans.done); if (go) this.t += dt; const sz = P.sz || 1, T = G.rt;
    if (f && go) { this.q -= dt; if (this.q <= 0) { this.q = .024; const a = rand(TAU), r = 1.3 * sz; FX.p({ x: P.x + Math.sin(a) * r, y: .1, z: P.z + Math.cos(a) * r, vy: rand(2.5, 6), c: chance(.6) ? 0xff8420 : 0xffc84a, k: 2.4, L: rand(.3, .6), s: rand(.5, .95), s2: .05, ty: 2, a: .95 }); FX.p({ x: P.x + rand(-.12, .12), y: 2.55 * sz, z: P.z + rand(-.12, .12), vy: rand(2.2, 4.4), c: chance(.5) ? 0xff8420 : 0xffd050, k: 2.8, L: rand(.24, .46), s: rand(.75, 1.25) * sz, s2: .08, ty: 2 }); } Gfx.light(P.x, 2.2, P.z, 0xffa040, 26 + Math.sin(T * 9) * 6, 8, .4); }
    if (G.modal) return; const p = Gfx.proj(P.x, .05, P.z), e = Gfx.proj(P.x + 1.35 * sz, .05, P.z), r = Math.max(16, e[0] - p[0]), k = this.t < .4 ? 1 + 1.6 * (1 - easeOut(this.t / .4)) : 1;
    c.save(); c.globalAlpha = this.a; c.translate(p[0], p[1]); c.scale(k, k * .82); c.lineCap = 'round'; const arc = (R, n, g, w, cl, sp) => { c.lineWidth = w; c.strokeStyle = cl; for (let i = 0; i < n; i++) { const a = T * sp + i / n * TAU; c.beginPath(); c.arc(0, 0, R, a, a + TAU / n * g); c.stroke(); } };
    arc(r, 3, .74, 13 * u, '#ff7a1a50', 1.9); arc(r, 3, .74, 5.5 * u, '#ffd257', 1.9); arc(r, 3, .5, 2 * u, '#fffbe6', 1.9); arc(r * 1.26, 8, .36, 3.4 * u, '#ffb23c', -1.3);
    c.fillStyle = '#ffd257'; for (let i = 0; i < 6; i++) { const a = -T * 1.3 + i / 6 * TAU, h = (13 + Math.sin(T * 13 + i * 2) * 5) * u; c.save(); c.rotate(a); c.beginPath(); c.moveTo(r * 1.33 + h, 0); c.lineTo(r * 1.33, -5 * u); c.lineTo(r * 1.33, 5 * u); c.fill(); c.restore(); } c.restore();
    // 막 찼을 때 누를 키를 머리 위에 잠깐
    if (f && In.src !== 'touch' && this.t < 2.8) { const h = Gfx.proj(P.x, 3.5 * sz, P.z), t = this.t, s = (t < .25 ? easeBack(t / .25) : 1) * (1 + Math.max(0, Math.sin(t * 8)) * .08), b = 17 * u, lb = Guide.lab('ult').split(' / ')[0]; c.save(); c.globalAlpha = Math.min(1, (2.8 - t) * 3); c.translate(h[0], h[1]); c.scale(s, s); c.font = `700 ${19 * u}px 'IBM Plex Sans KR',sans-serif`; const w = Math.max(b * 2, c.measureText(lb).width + 18 * u); c.fillStyle = '#1c0f08'; c.beginPath(); c.roundRect(-w / 2 - 3, -b - 3, w + 6, b * 2 + 9, 9 * u); c.fill(); c.fillStyle = '#ffd43b'; c.beginPath(); c.roundRect(-w / 2, -b, w, b * 2, 7 * u); c.fill(); c.fillStyle = '#241004'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lb, 0, 1.5 * u); c.restore(); }
  }
};
/* 상자에서 하나만 나왔을 때는 멈추지 않고 머리 위에 띄워 줌 */
const Got = {
  l: [], add(c) { this.l.push({ c, t: 0 }); Snd.p('pick'); FX.ring(P.x, P.z, 2.6, new Col(c.c).getHex(), .4, .1, 1.6); FX.embers(P.x, .6, P.z, 16, new Col(c.c).getHex(), .8, 6); },
  draw(c, u, dt) {
    if (G.modal || !this.l.length) return; const p = Gfx.proj(P.x, 3.2 * (P.sz || 1), P.z); this.l.forEach((g, i) => { if (i < 3) g.t += dt; }); this.l = this.l.filter(g => g.t < 2);
    this.l.slice(0, 3).forEach((g, i) => { const t = g.t, k = t < .22 ? easeBack(t / .22) : 1, h = 44 * u, tx = g.c.n, lv = g.c.t === 'gold' ? '' : `Lv ${g.c.lv}`; c.save(); c.globalAlpha = Math.min(1, (2 - t) * 4); c.font = `700 ${17 * u}px 'IBM Plex Sans KR',sans-serif`; const a = c.measureText(tx).width, b = lv ? c.measureText(lv).width + 8 * u : 0, w = a + b + 58 * u; c.translate(clamp(p[0], w / 2 + 8, innerWidth - w / 2 - 8), Math.max(150, p[1]) - 22 * u - i * 52 * u - easeOut(Math.min(1, t / 2)) * 12 * u); c.scale(k, k); c.fillStyle = '#140c09ee'; c.strokeStyle = g.c.c; c.lineWidth = 2.5; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 11 * u); c.fill(); c.stroke(); c.save(); c.translate(-w / 2 + 9 * u, -14 * u); c.scale(28 * u / 24, 28 * u / 24); c.fillStyle = g.c.c; c.fill(Guide.icon(g.c.ic)); c.restore(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff3cf'; c.fillText(tx, -w / 2 + 46 * u, 1.5 * u); c.fillStyle = '#ffd43b'; c.fillText(lv, -w / 2 + 54 * u + a, 1.5 * u); c.restore(); });
  }
};
