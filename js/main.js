'use strict';
/* 시작, 메인 루프, 카메라 */
const Main = {
  init() {
    const bar = $('load').querySelector('i'); bar.style.width = '35%'; Gfx.init($('gl')); UI.init(); bar.style.width = '60%';
    P.m = buildPlayer(); Gfx.scene.add(P.m.root, P.m.scarf); P.m.setWeapon(Save.d.weapon); this.bind(); this.title();
    // 셰이더를 다 만든 뒤에 시작해서 도중에 끊기지 않게
    Warm.boot(k => { bar.style.width = 60 + k * 40 + '%'; }).then(() => { requestAnimationFrame(t => { this.last = t; this.frame(t); }); setTimeout(() => { $('load').classList.add('off'); }, 250); });
  },
  title() {
    G.mode = 'title'; G.trans = null; G.paused = false; G.slow = 0; G.ts = 1; G.hs = 0; Run.on = false; Run.boss = null; this.tch = Math.min(Save.d.ch || 0, Save.d.chap || 0); Run.ch = Run.ch0 = 0; Run.bi = this.tb = this.tch * 3 + 2; UI.boss(null); for (const e of En.l) if (e.m) { putModel(e.m); e.m = null; } En.l.length = En.b.length = 0; Ob.clear(); for (const p of Pj) if (p.m) p.m.visible = false; Pj.length = 0; FX.clear(); Num.l.length = 0; Gem.l.length = 0; Mobs.clear(); Ball.clear(); Mach.clear(); Ev.reset(); Run.rules = []; P.big = 0; Fin.clear(); Evx.clear(); ARM.reset(); Paint.on = Cart.on = false; Paint.m = Cart.g = null; Say.l.length = 0; Run.zones = []; Run.caps = []; Run.st = 'idle'; Run.mut = 'none'; Run.d = null; Run.dark = 0; W.items = []; G.light = G.lightTo = .22; G.winT = G.dieT = undefined;
    W.build('lobby', this.tb, { empty: true, nopots: true }); W.addBraz(-3.2, -.6); W.addBraz(3.4, -1.6); for (const b of W.braz) { W.brazMesh(W.grp, b, BIOMES[this.tb], p => new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff }, p))); b.st = 1; b.t = 1e9; b.free = true; }
    resetP(Save.d.weapon); P.sz = 1; P.x = 1.4; P.z = 1.2; P.yaw = -.35; P.m.root.visible = P.m.scarf.visible = true; Gfx.U.dark.value = 0; Gfx.U.desat.value = 0; Gfx.U.low.value = 0; Gfx.U.iris.value.z = 2; Music.set('title'); Music.level(.35); Skin.apply(); UI.title();
  },
  play(fn) { G.mode = 'play'; G.winT = G.dieT = undefined; P.m.root.visible = P.m.scarf.visible = true; document.body.classList.add('play'); fn(); },
  bind() {
    const c = $('gl'); const mm = e => { In.seen = 1; In.mx = e.clientX; In.my = e.clientY; In.nx = e.clientX / innerWidth * 2 - 1; In.ny = -(e.clientY / innerHeight) * 2 + 1; };
    const src = s => { if (In.src !== s) { In.src = s; document.body.classList.toggle('touch', s === 'touch'); $('touch').hidden = s !== 'touch' || G.mode !== 'play'; } };
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; mm(e); if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) src('mouse'); });
    c.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { Snd.resume(); src('touch'); this.tpt = performance.now(); } });
    // 버튼을 누른 채 다른 버튼을 눌러도 잡히도록 mousedown을 씀
    c.addEventListener('mousedown', e => { if (performance.now() - (this.tpt || -9e9) < 900) return; Snd.resume(); e.preventDefault(); window.focus(); src('mouse'); mm(e); if (G.modal || G.mode !== 'play') return; In.down('Mouse' + e.button); });
    addEventListener('mouseup', e => In.up('Mouse' + e.button)); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { In.clear(); if (G.mode === 'play' && !G.modal) UI.pause(); });
    addEventListener('keydown', e => {
      Snd.resume(); if (UI.cap) { e.preventDefault(); if (!e.repeat) UI.cap(e.code); return; } if (e.code === 'KeyM' && !e.repeat) { Snd.muted = !Snd.muted; Snd.vol(); UI.toast(Snd.muted ? '소리 끔' : '소리 켬', 'M 키로 다시 바꾼다'); }
      if (G.modal) { const A = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[e.code]; if (A && e.target.type !== 'range') { UI.nav(...A); e.preventDefault(); } if (UI.key && !e.repeat) UI.key(e); if (['Tab', 'Escape'].includes(e.code)) e.preventDefault(); return; } if (G.mode !== 'play') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'AltLeft'].includes(e.code)) e.preventDefault(); if (e.repeat) return; const a = In.down(e.code); if (a === 'atk' || a === 'spc') src('key'); if (!a && ['Escape', 'KeyP', 'Tab'].includes(e.code)) UI.pause();
    }); addEventListener('keyup', e => In.up(e.code));
    // 터치
    const j = $('joy'), ji = j.firstElementChild; let jid = null, jx = 0, jy = 0; const jm = e => { let dx = e.clientX - jx, dy = e.clientY - jy; const l = hyp(dx, dy), m = 46; if (l > m) { dx *= m / l; dy *= m / l; } ji.style.setProperty('--x', dx + 'px'); ji.style.setProperty('--y', dy + 'px'); const k = Math.min(1, l / 34); In.tx = l > 7 ? dx / Math.max(1, hyp(dx, dy)) * k : 0; In.tz = l > 7 ? dy / Math.max(1, hyp(dx, dy)) * k : 0; };
    j.addEventListener('pointerdown', e => { Snd.resume(); src('touch'); jid = e.pointerId; j.setPointerCapture(jid); jx = e.clientX; jy = e.clientY; const r = j.getBoundingClientRect(); ji.style.left = jx - r.left + 'px'; ji.style.bottom = r.bottom - jy - 112 + 56 + 'px'; jm(e); }); j.addEventListener('pointermove', e => { if (e.pointerId === jid) jm(e); }); const je = e => { if (e.pointerId !== jid) return; jid = null; In.tx = In.tz = 0; ji.style.setProperty('--x', '0px'); ji.style.setProperty('--y', '0px'); }; j.addEventListener('pointerup', je); j.addEventListener('pointercancel', je);
    for (const [id, k] of [['tA', 'atk'], ['tS', 'spc'], ['tD', 'dash'], ['tU', 'ult']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); Snd.resume(); src('touch'); b.classList.add('p'); In.press(k); if (k === 'atk') In.atk = true; }); const up = () => { b.classList.remove('p'); if (k === 'atk') In.atk = false; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); }
    document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play' && !G.modal) UI.pause(); });
  },
  held() { return (G.cine > 0 || Fin.st === 'go') && !G.sim; },      // 카메라가 보여 주는 동안은 주인공도 적도 기다림
  pk() { return G.witch > 0 ? clamp(.72 / Math.max(.12, G.ts), 1, 3.4) : 1; },
  step(dt) { G.t += dt; Orbs.l.length = 0; if (G.mode === 'play') { if (Fin.st === 'go') { P.vx = P.vz = 0; } else if (this.held()) { P.vx = P.vz = P.lx = P.lz = P.dash = 0; P.act = null; P.inv = Math.max(.8, Math.min(P.inv, .8)); } else { Run.tick(dt); if (!W.fin) { tickP(dt * this.pk()); Pal.tick(dt); Evx.tick(dt); } } tickE(dt); tickPj(dt); } Ob.tick(dt); W.tick(dt); G.dtv = dt; },
  frame(now) {
    requestAnimationFrame(t => this.frame(t)); const ms = Math.max(0, now - this.last); this.last = now; if (document.hidden) return; Gfx.perf(ms); this.run(Math.min(.1, ms / 1000));
  },
  run(raw) {
    if (Warm.busy()) return;
    G.rt += raw; if (Cut.on) { Cut.frame(raw); Gfx.render(raw); UI.draw(0); return; } let dt = raw; if (G.modal && G.modal !== 'title' && G.modal !== 'result') dt = 0; else if (!G.modal) In.tick(raw); In.poll(); if (G.witch > 0) { G.witch -= raw; if (G.witch <= 0) Snd.muffle(!!G.modal); }
    if (G.hs > 0) { G.hs -= raw; dt *= .03; } if (G.slow > 0) { G.slow -= raw; G.ts = damp(G.ts, G.slowTo, 28, raw); } else G.ts = damp(G.ts, 1, 7, raw); dt *= G.ts;
    Fin.tick(raw); if (G.trans) this.transit(raw); if (dt > 0) { const n = Math.ceil(dt / (1 / 60) - .01) || 1; for (let i = 0; i < n; i++) this.step(dt / n); }
    this.vis(dt, raw); Gfx.render(raw); if (G.mode === 'play') UI.hud(); UI.draw(G.modal === 'pause' ? 0 : Math.max(dt, raw * .25)); UI.flush();
  },
  transit(raw) { const T0 = G.trans; T0.t += raw; const p = Gfx.proj(P.x, 1, P.z), I = Gfx.U.iris.value; I.x = p[0] / Gfx.W; I.y = 1 - p[1] / Gfx.H; if (!T0.done) { I.z = Math.max(0, 1.35 * (1 - easeIn(T0.t / .42))); if (T0.bk) { T0.done = true; T0.t = 0; I.z = 0; T0.go(); this.cam(0, true); Warm.room(); } else if (T0.t > .42) T0.bk = 1; } else { I.z = 1.5 * easeIn((T0.t - .05) / .5); if (T0.t > .6) { I.z = 2; G.trans = null; } } },
  cam(raw, snap) {
    const C = Gfx.camT, c = Gfx.cam, s = Save.d.set.shake; if (G.mode === 'title') { const t = G.rt; c.position.set(-1.6 + Math.sin(t * .13) * .5, 2.5 + Math.sin(t * .17) * .15, 9.4); c.lookAt(W2wide() ? -.9 : 1.2, 2.0, 0); C.x = 0; C.z = 0; return; }
    let tx = P.x, tz = P.z - .4, dist = Run.boss ? 26 : Run.d && Run.d.type === 'rest' ? 20.6 : P.big > 0 ? 28 : Run.obj === 'king' ? 26 : 24.5, pit = .99; if (aimMouse() && !G.modal && !Run.over) { tx += clamp(In.nx, -1, 1) * 1.9; tz -= clamp(In.ny, -1, 1) * 1.5; } else if (!Run.over) { const q = P.act ? .5 : 1; C.lx = damp(C.lx || 0, clamp(P.vx / 8, -1, 1) * 1.5 * q, 2.6, raw); C.lz = damp(C.lz || 0, clamp(P.vz / 8, -1, 1) * 1.3 * q, 2.6, raw); tx += C.lx; tz += C.lz; } if (Run.boss && !Run.boss.dead) { tx = lerp(tx, Run.boss.x, .22); tz = lerp(tz, Run.boss.z, .22); } if (G.cine > 0) { G.cine -= raw; const e = Run.boss || G.cineAt || Run.caps[0]; if (e) { const k = smooth(Math.min(1, ((G.cineL || 2.2) - G.cine) * 1.6)) * smooth(G.cine * 1.8); G.cineK = Run.boss ? k : k * .5; tx = lerp(tx, e.x, k); tz = lerp(tz, e.z, k); dist = lerp(dist, Run.boss ? 16.5 : 17.5, k); pit = lerp(pit, Run.boss ? .42 : .6, k); } }
    if (Fin.ck > .01 && Fin.e) { const e = Fin.e, k = smooth(Fin.ck); tx = lerp(tx, lerp(P.x, e.x, .6), k); tz = lerp(tz, lerp(P.z, e.z, .6), k); dist = lerp(dist, 15.5, k); pit = lerp(pit, .6, k); }
    if (W.fin) { G.winT = (G.winT || 0) + raw; dist = 18; pit = .2; tx = 0; tz = 2.5; } if (P.dead) { G.dieT = (G.dieT || 0) + raw; dist = lerp(dist, 12, smooth(G.dieT / 2)); }
    if (!G.cine || G.cine <= 0) { const hw = (W.w - 4), z1 = W.cz(W.botJ) + 1, z0 = W.cz(W.topJ) - 1, fk = Fin.e ? smooth(Fin.ck) : 0, ax = Math.max(0, hw - 8.5 * Math.min(1.4, Gfx.W / Gfx.H)) + 6 * fk; tx = clamp(tx, -ax, ax); tz = clamp(tz, Math.min(z0 + 3.2, 0), Math.max(z1 - 6.2 + 5.4 * fk, 0)); } const k = snap ? 1 : 1 - Math.exp(-8.5 * raw); C.x = lerp(C.x, tx, k); C.z = lerp(C.z, tz, k); C.dist = lerp(C.dist, dist, snap ? 1 : 1 - Math.exp(-3 * raw)); C.pitch = lerp(C.pitch, pit, snap ? 1 : 1 - Math.exp(-4 * raw)); G.zoom = damp(G.zoom, 0, 6, raw); G.shake = Math.max(0, G.shake - raw * 1.9); const q = G.shake * G.shake * s, t = G.rt * 34, d = C.dist - G.zoom * .9 + (Gfx.W / Gfx.H < 1 ? 3 : 0);
    const ox = Math.sin(t * 1.1) * q * .75, oy = Math.sin(t * 1.37 + 1) * q * .6, oz = Math.cos(t * .93) * q * .6; c.position.set(C.x + ox, Math.sin(C.pitch) * d + oy, C.z + Math.cos(C.pitch) * d + oz); c.lookAt(C.x + ox * .7, (W.fin ? 4.2 * smooth((G.winT || 0) / 3) + .6 : .6 + (G.cine > 0 ? (G.cineK || 0) * 2.3 : 0) + (Fin.e ? smooth(Fin.ck) * .9 : 0)) + oy * .4, C.z + oz * .5); c.rotateZ(Math.sin(t * .8) * q * .022);
  },
  vis(dt, raw) {
    this.cam(raw); Gfx.cam.updateMatrixWorld(); G.light = damp(G.light, G.lightTo || 0, G.lightTo > .5 ? 1.6 : 6, raw); const m = P.m, hp = sat(P.hp / P.maxHp); if (P.dead) { m.root.visible = m.scarf.visible = false; } else { m.scarf.visible = true; Gfx.wv.value.set(G.t % 100, damp(Gfx.wv.value.y, sat(hyp(P.vx, P.vz) / 9) * (P.dash > 0 ? 1.6 : 1), 9, raw), 0); animPlayer(m, P, dt * this.pk()); this.szv = damp(this.szv || 1, P.sz, 9, raw); P.m.root.scale.setScalar(this.szv); } ARM.vis(dt); Pal.vis(dt); Evx.vis(dt);
    visE(dt); Paint.vis(dt); Cart.vis(dt); Mobs.draw(dt); Gem.draw(); Ball.draw(); FX.tick(dt); L.tick(dt); FX.bullets(En.b.concat(Pj.filter(p => !p.m && p.k !== 'wave')));
    // 등불 조명
    const B = BIOMES[W.biome], fl = 1 + Math.sin(G.t * 11) * .03 + Math.sin(G.t * 17.3) * .02, ov = P.over > 0 ? 1.5 : 1, on = P.dead ? .0 : 1, sp = Gfx.spot, dk = Math.max(Run.boss && Run.boss.darkOn ? 1 : 0, Fin.dim); this.dk = damp(this.dk || 0, dk, 4, raw); const mc = Boon.mainEl(); sp.color.set(B.lamp); if (mc) sp.color.lerp(_c.set(FLC[mc][1]), .35); sp.position.set(P.x, 9.2, P.z + .6); sp.target.position.set(P.x, 0, P.z); sp.intensity = damp(sp.intensity, (G.mode === 'title' ? 2.4 : 6.6) * fl * ov * on * lerp(.72, 1, hp) * (1 - this.dk * .45), 6, raw); sp.angle = lerp(1.13, .55, this.dk); if (on) Gfx.light(P.x + Math.sin(P.yaw) * .5, 1.75, P.z + Math.cos(P.yaw) * .5, mc ? FLC[mc][0] : 0xff8a34, 17 * fl * ov, 7.5, 2);
    if (this.dk > .01) { Gfx.hemi.intensity *= 1 - this.dk * .85; Gfx.amb.intensity *= 1 - this.dk * .85; Gfx.dir.intensity *= 1 - this.dk; } Gfx.flushLights();
    const U = Gfx.U; U.low.value = damp(U.low.value, G.mode === 'play' && !P.dead && hp < .3 ? .42 : 0, 4, raw); U.desat.value = damp(U.desat.value, P.dead ? .85 : 0, P.dead ? 1.5 : 3.2, raw); U.expo.value = 1.02; { const h = Run.st === 'fight' ? sat((Run.streak - 12) / 90) * .7 + sat(En.l.length / 70) * .3 : 0; Music.heat = damp(Music.heat || 0, h, .8, raw); } if (P.over > 0 && !P.dead && chance(dt * 30)) FX.embers(P.x, 1.4, P.z, 1, FLAME(), .5, 5); if (P.counter > 0 && chance(dt * 24)) FX.p({ x: P.x + rand(-.6, .6), y: rand(.4, 2), z: P.z + rand(-.6, .6), vy: 1.5, c: 0xbff4ff, k: 2, L: .35, s: .3, s2: .05, ty: 4 });
  }
};
const W2wide = () => innerWidth / innerHeight > 1.15;
if (!window.__sim) { try { Main.init(); } catch (e) { console.error(e); $('load').innerHTML = '<h1>점등사</h1><p>이 브라우저에서는 3D 화면을 켤 수 없으니 크롬이나 엣지 최신 버전에서 열어 줘</p>'; } }
