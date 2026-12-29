'use strict';
/* 코드로 만든 3D 모델과 움직임 */
const GC = {};
const geo = (k, f) => GC[k] || (GC[k] = f());
const gBox = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const gSph = (r, a = 16, b = 12) => geo(`s${r},${a},${b}`, () => new THREE.SphereGeometry(r, a, b));
const gCyl = (a, b, h, n = 12, o = false) => geo(`c${a},${b},${h},${n},${o}`, () => new THREE.CylinderGeometry(a, b, h, n, 1, o));
const gCone = (r, h, n = 10) => geo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n));
const gTor = (r, t, a = 8, b = 24, arc = TAU) => geo(`t${r},${t},${a},${b},${arc}`, () => new THREE.TorusGeometry(r, t, a, b, arc));
const gIco = (r, d = 0) => geo(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d));
const gOct = r => geo(`o${r}`, () => new THREE.OctahedronGeometry(r));
const gLathe = (k, pts, n = 14) => geo('l' + k + n, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n));
// 윗모서리를 깎은 상자
function bevelBox(w, h, d, b) {
  return geo(`v${w},${h},${d},${b}`, () => {
    const x = w / 2, y = h / 2, z = d / 2, P = [], N = [], U = [];
    const q = (a, b2, c, e, n) => { for (const [p, u] of [[a, [0, 0]], [b2, [1, 0]], [c, [1, 1]], [a, [0, 0]], [c, [1, 1]], [e, [0, 1]]]) { P.push(...p); N.push(...n); U.push(...u); } };
    const s = Math.SQRT1_2, xi = x - b, zi = z - b, yi = y - b;
    q([-xi, y, zi], [xi, y, zi], [xi, y, -zi], [-xi, y, -zi], [0, 1, 0]);
    q([-x, yi, z], [x, yi, z], [xi, y, zi], [-xi, y, zi], [0, s, s]); q([x, yi, -z], [-x, yi, -z], [-xi, y, -zi], [xi, y, -zi], [0, s, -s]);
    q([x, yi, z], [x, yi, -z], [xi, y, -zi], [xi, y, zi], [s, s, 0]); q([-x, yi, -z], [-x, yi, z], [-xi, y, zi], [-xi, y, -zi], [-s, s, 0]);
    q([-x, -y, z], [x, -y, z], [x, yi, z], [-x, yi, z], [0, 0, 1]); q([x, -y, -z], [-x, -y, -z], [-x, yi, -z], [x, yi, -z], [0, 0, -1]);
    q([x, -y, z], [x, -y, -z], [x, yi, -z], [x, yi, z], [1, 0, 0]); q([-x, -y, -z], [-x, -y, z], [-x, yi, z], [-x, yi, -z], [-1, 0, 0]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
  });
}
function me(g, m, x = 0, y = 0, z = 0, o = {}) {
  const a = new THREE.Mesh(g, m); a.position.set(x, y, z); if (o.r) a.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? a.scale.set(...o.s) : a.scale.setScalar(o.s); a.castShadow = o.c !== false; if (o.p) o.p.add(a); return a;
}
/* 안 움직이는 조각은 재질별로 하나로 합쳐서 그리는 횟수를 줄임. keep: 따로 움직이는 조각 */
function bakeG(g, keep = []) {
  const K = new Set(keep), L2 = []; g.traverse(o => { if (!o.isMesh) L2.push(o); });
  for (const n of L2) {
    const by = new Map(); for (const m of n.children) { if (!m.isMesh || m.isInstancedMesh || m.children.length || K.has(m) || !m.visible || !m.geometry.attributes.normal) continue; const k = m.material.uuid + (m.castShadow ? 1 : 0) + m.renderOrder; if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
    for (const l of by.values()) { if (l.length < 2) continue; const A = [], N = []; for (const m of l) { m.updateMatrix(); const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(m.matrix); const a = q.attributes.position.array, b = q.attributes.normal.array, f = m.matrix.determinant() < 0; for (let i = 0; i < a.length; i += 9) for (const v of f ? [0, 6, 3] : [0, 3, 6]) { A.push(a[i + v], a[i + v + 1], a[i + v + 2]); N.push(b[i + v], b[i + v + 1], b[i + v + 2]); } n.remove(m); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const r = new THREE.Mesh(b, l[0].material); r.castShadow = l[0].castShadow; r.receiveShadow = l[0].receiveShadow; r.renderOrder = l[0].renderOrder; n.add(r); }
  } return g;
}
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
function gearGeo(r, n, t, h) {
  return geo(`g${r},${n},${t},${h}`, () => {
    const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = i / n * TAU, w = TAU / n; const pt = (b, q) => [Math.cos(a + w * b) * q, Math.sin(a + w * b) * q]; const l = [[0, r], [.12, r + t], [.38, r + t], [.5, r]]; l.forEach(([b, q], j) => { const p = pt(b, q); (i || j) ? s.lineTo(...p) : s.moveTo(...p); }); }
    s.closePath(); const hole = new THREE.Path(); hole.absarc(0, 0, r * .32, 0, TAU, true); s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 1, curveSegments: 10 }); g.rotateX(-PI / 2); g.translate(0, -h / 2, 0); return g;
  });
}

/* ---------- 플레이어: 랜턴 머리 점등사 ---------- */
/* 어두운 테두리: 이펙트가 겹쳐도 주인공 모양이 또렷하게 */
const hullM = w => { const m = new THREE.MeshBasicMaterial({ color: 0x140810, side: THREE.BackSide, fog: false }); m.onBeforeCompile = s => { if (w) s.uniforms.uWv = Gfx.wv; s.vertexShader = (w ? 'uniform vec3 uWv;\n' : '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*.045;' + (w ? 'float hh=clamp((1.1-position.y)*1.1,0.,1.);float an=atan(position.x,position.z);float wv=sin(an*3.+uWv.x*6.)*.05+sin(an*5.-uWv.x*9.)*.03*uWv.y;transformed.xz*=1.+wv*hh*hh*(1.+uWv.y);transformed.z-=hh*hh*uWv.y*.26;transformed.y+=hh*hh*max(0.,-cos(an))*uWv.y*.14;' : '')); }; m.customProgramCacheKey = () => 'hull' + (w ? 1 : 0); return m; };
function buildPlayer() {
  const U = mkU(0x3a1f10), root = grp(), body = grp(root);
  const brass = charMat(0xb9803a, U, { r: .35, m: .75 }), dark = charMat(0x2b2230, U, { r: .8 }), cloak = charMat(0xc2323a, U, { r: .85, ds: 1, wave: 1 }), trim = charMat(0xf0dfba, U, { r: .8 }), glove = charMat(0x3b2a2a, U, { r: .7 });
  const legs = [-1, 1].map(s => { const g = grp(root, s * .17, .42, 0); me(gCyl(.09, .1, .36, 8), dark, 0, -.16, 0, { p: g }); me(gSph(.15, 10, 8), glove, 0, -.33, .06, { p: g, s: [1, .75, 1.4] }); return g; });
  const ck = grp(body, 0, 0, 0);
  me(gLathe('ck', [[.04, 1.24], [.2, 1.2], [.32, 1.02], [.42, .74], [.54, .44], [.6, .3], [.56, .28]], 16), cloak, 0, 0, 0, { p: ck });
  me(gTor(.585, .035, 6, 20), trim, 0, .3, 0, { p: ck, r: [PI / 2, 0, 0] });
  me(gLathe('col', [[.12, 1.3], [.3, 1.26], [.4, 1.08], [.36, 1.02]], 14), trim, 0, 0, 0, { p: ck });
  me(gSph(.075, 10, 8), brass, 0, 1.1, .37, { p: ck });
  const hu = hullM(1), h2 = hullM(0), hul = (g, m, p, x = 0, y = 0, z = 0, s = 1) => me(g, m, x, y, z, { p, s, c: false }); hul(mergeG('hub', () => [[gLathe('hck', [[.6, .27], [.54, .44], [.42, .74], [.32, 1.02], [.2, 1.2], [.04, 1.24]], 16), mx4(0, 0, 0)], [gLathe('hcol', [[.4, 1.05], [.3, 1.26], [.12, 1.3]], 14), mx4(0, 0, 0)]]), hu, ck);
  // 머리
  const head = grp(body, 0, 1.28, 0); hul(mergeG('huh', () => [[gCyl(.36, .345, .7, 12), mx4(0, .36, 0)], [gCyl(.08, .39, .32, 10), mx4(0, .84, 0)], [gSph(.12, 8, 6), mx4(0, 1.08, 0)]]), h2, head);
  me(gCyl(.3, .36, .1, 8), brass, 0, .05, 0, { p: head });
  me(gCyl(.38, .33, .09, 8), brass, 0, .66, 0, { p: head });
  me(gLathe('cap', [[.38, .7], [.3, .8], [.14, .9], [.09, .98], [0, 1]], 8), brass, 0, 0, 0, { p: head });
  const hring = me(gTor(.13, .03, 6, 16), brass, 0, 1.08, 0, { p: head });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; me(gCyl(.026, .026, .54, 5), brass, Math.sin(a) * .335, .36, Math.cos(a) * .335, { p: head }); }
  const gl = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff8a2a, emissiveIntensity: .55, transparent: true, opacity: .3, roughness: .1, depthWrite: false });
  me(gCyl(.31, .29, .54, 12), gl, 0, .37, 0, { p: head, c: false });
  const fm = flameMat(0xff6a14, 0xffd070), fl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fm); fl.scale.set(.62, .74, 1); fl.position.y = .16; fl.renderOrder = 8; head.add(fl);
  const core = new THREE.Mesh(gSph(.17, 12, 10), new THREE.MeshBasicMaterial({ color: col(0xffb050).multiplyScalar(2.1) })); core.position.y = .3; core.scale.y = 1.15; head.add(core);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x1c0903 }), eyes = [-1, 1].map(s => { const e = new THREE.Mesh(gSph(.056, 8, 8), eyeM); e.scale.set(.85, 1.7, .5); e.position.set(s * .105, .37, .3); e.renderOrder = 9; head.add(e); return e; });
  // 손 (몸에서 떨어진 손)
  const wp = grp(body, 0, .86, 0), wh = grp(wp, 0, 0, .62), hr = me(gSph(.13, 10, 8), glove, 0, 0, 0, { p: wh }); hul(gSph(.13, 10, 8), h2, wh);
  const wp2 = grp(body, 0, .86, 0), wh2 = grp(wp2, 0, 0, .55), hl = me(gSph(.13, 10, 8), glove, 0, 0, 0, { p: wh2 }); hul(gSph(.13, 10, 8), h2, wh2);
  const weps = {};
  { // 등검
    const g = grp(wh); const bl = charMat(0xe8e2d2, U, { r: .25, m: .6 }), ed = new THREE.MeshBasicMaterial({ color: col(0xff9a3a).multiplyScalar(2) });
    me(gCyl(.045, .05, .34, 8), glove, 0, 0, 0, { p: g, r: [PI / 2, 0, 0] }); me(gBox(.42, .07, .1), brass, 0, 0, .2, { p: g }); me(gSph(.075, 8, 8), brass, 0, 0, -.2, { p: g });
    const s = new THREE.Shape(); s.moveTo(-.1, 0); s.lineTo(-.125, 1.25); s.lineTo(0, 1.62); s.lineTo(.125, 1.25); s.lineTo(.1, 0); const bg = geo('blade', () => { const g2 = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .02, bevelThickness: .025, bevelSegments: 1 }); g2.rotateX(PI / 2); return g2; });
    me(bg, bl, 0, 0, .24, { p: g }); me(gBox(.05, .1, 1.18), ed, 0, 0, .86, { p: g, c: false }); weps.sword = g; g.userData.ed = ed;
  }
  { // 종 망치
    const g = grp(wh); const ed = new THREE.MeshBasicMaterial({ color: col(0xffb050).multiplyScalar(2) });
    me(gCyl(.05, .06, 1.7, 8), glove, 0, 0, .55, { p: g, r: [PI / 2, 0, 0] });
    const hd = grp(g, 0, 0, 1.45); me(gLathe('bell', [[.02, .52], [.2, .5], [.3, .34], [.35, 0], [.46, -.32], [.5, -.42], [.4, -.42], [.3, -.2], [0, .3]], 14), brass, 0, 0, 0, { p: hd }); me(gTor(.43, .04, 6, 20), ed, 0, -.34, 0, { p: hd, r: [PI / 2, 0, 0], c: false }); me(gSph(.13, 8, 8), ed, 0, -.36, 0, { p: hd, c: false }); me(gTor(.11, .035, 6, 12), brass, 0, .58, 0, { p: hd }); weps.hammer = g; g.userData.ed = ed;
  }
  { // 쌍침
    const g = grp(wh), g2 = grp(wh2); const ed = new THREE.MeshBasicMaterial({ color: col(0xffc060).multiplyScalar(2) }), bl = charMat(0xd9d4e6, U, { r: .2, m: .8 });
    for (const q of [g, g2]) { me(gCyl(.04, .045, .26, 8), glove, 0, 0, 0, { p: q, r: [PI / 2, 0, 0] }); me(gTor(.1, .025, 6, 14), brass, 0, 0, .18, { p: q, r: [PI / 2, 0, 0] }); me(gCone(.075, 1.15, 4), bl, 0, 0, .82, { p: q, r: [PI / 2, 0, 0], s: [1, 1, .45] }); me(gBox(.025, .05, .7), ed, 0, 0, .66, { p: q, c: false }); }
    weps.needle = g; g.userData.ed = ed; g.userData.o = g2;
  }
  { // 폭죽총
    const g = grp(wh); const ed = new THREE.MeshBasicMaterial({ color: col(0xff8ad0).multiplyScalar(2) }), red = charMat(0xb82f3c, U, { r: .6 });
    me(gCyl(.13, .13, .95, 10), red, 0, .06, .35, { p: g, r: [PI / 2, 0, 0] }); me(gCyl(.21, .14, .22, 10, true), brass, 0, .06, .9, { p: g, r: [PI / 2, 0, 0] }); me(gTor(.135, .025, 6, 16), brass, 0, .06, .1, { p: g }); me(gTor(.135, .025, 6, 16), trim, 0, .06, .5, { p: g }); me(gBox(.08, .28, .14), glove, 0, -.12, 0, { p: g, r: [-.3, 0, 0] }); me(gSph(.08, 8, 8), ed, 0, .06, .9, { p: g, c: false }); weps.rocket = g; g.userData.ed = ed;
  }
  { // 프라이팬
    const g = grp(wh); const ed = new THREE.MeshBasicMaterial({ color: col(0xffd8a0).multiplyScalar(2) }), ir = charMat(0x3a3a44, U, { r: .35, m: .75 }), wd = charMat(0x8a4a2a, U, { r: .6 });
    me(gCyl(.05, .06, .62, 8), wd, 0, 0, .18, { p: g, r: [PI / 2, 0, 0] }); me(gCyl(.03, .03, .3, 6), ir, 0, 0, .6, { p: g, r: [PI / 2, 0, 0] }); const hd = grp(g, 0, 0, 1.15); hd.rotation.z = PI / 2; me(gCyl(.5, .42, .13, 22), ir, 0, 0, 0, { p: hd }); me(gCyl(.43, .4, .03, 22), charMat(0x22222a, U, { r: .5, m: .4 }), 0, .065, 0, { p: hd }); me(gTor(.49, .035, 6, 26), ed, 0, .06, 0, { p: hd, r: [PI / 2, 0, 0], c: false }); weps.pan = g; g.userData.ed = ed;
  }
  ARM.build(weps, wh, wh2, { U, brass, glove, trim, dark });
  // 목도리
  const SN = 11, sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 6), 3)); sg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(SN * 6).map((v, i) => i % 3 === 1 ? 1 : 0), 3)); const ix = []; for (let i = 1; i < SN; i++) { const a = i * 2; ix.push(a - 2, a - 1, a, a - 1, a + 1, a); } sg.setIndex(ix);
  const scarf = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0xf2a33a, roughness: .9, side: THREE.DoubleSide, emissive: 0x7a2c06, emissiveIntensity: .5 })); scarf.frustumCulled = false; scarf.castShadow = true; scarf.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(0.,1.,.3,0.)).xyz);'); }; scarf.material.customProgramCacheKey = () => 'scarf';
  const sp = Array.from({ length: SN }, () => ({ x: 0, y: 1.2, z: 0, px: 0, py: 1.2, pz: 0 }));
  const arrow = new THREE.Mesh(geo('arw', () => { const s = new THREE.Shape(); s.moveTo(0, .34); s.lineTo(.3, -.1); s.lineTo(.17, -.13); s.lineTo(0, .1); s.lineTo(-.17, -.13); s.lineTo(-.3, -.1); s.closePath(); const q = new THREE.ShapeGeometry(s); q.rotateX(-PI / 2); q.rotateY(PI); return q; }), new THREE.MeshBasicMaterial({ color: 0xffd090, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, fog: false })); arrow.position.set(0, .06, 1.25); arrow.renderOrder = 5; root.add(arrow);
  const mdl = { root, arrow, mat: { cloak, trim, brass, glove, scarf: scarf.material }, body, legs, ck, head, fm, fl, core, eyes, wp, wh, wp2, wh2, weps, scarf, sp, U, hring, gl, run: 0, blink: 2, sq: 0, hx: 0, hz: 0 };
  bakeG(head, [hring, core].concat(eyes)); bakeG(ck);
  mdl.setWeapon = w => { for (const k in weps) { weps[k].visible = k === w; if (weps[k].userData.o) weps[k].userData.o.visible = k === w; } mdl.w = w; };
  mdl.flameCol = (a, b) => { fm.uniforms.a.value.set(a); fm.uniforms.b.value.set(b); core.material.color.set(b).multiplyScalar(2.1); gl.emissive.set(a); for (const k in weps) weps[k].userData.ed.color.set(b).lerp(col(a), .4).multiplyScalar(2); };
  return mdl;
}
function animPlayer(m, P, dt) {
  const spd = Ride.on ? 0 : hyp(P.vx, P.vz), t = G.t, mv = sat(spd / 7);
  m.root.position.set(P.x, P.y || 0, P.z); m.root.rotation.y = P.yaw;
  m.run += dt * (3 + spd * 1.55) * (mv > .05 ? 1 : 0);
  const fw = (P.vx * Math.sin(P.yaw) + P.vz * Math.cos(P.yaw)) / 8, sd = (P.vx * Math.cos(P.yaw) - P.vz * Math.sin(P.yaw)) / 8;
  if (mv > .5 && dt > 0 && !(P.dash > 0)) { const st = Math.floor(m.run / PI); if (st !== m.st) { m.st = st; Snd.p('step'); FX.smoke(P.x - Math.sin(P.yaw) * .2, .08, P.z - Math.cos(P.yaw) * .2, 1, 0x6a6054, .42, .6, .26); } }
  m.legs.forEach((l, i) => { const a = Math.sin(m.run + i * PI) * mv; l.rotation.x = a * .95 * (fw < -.2 ? -1 : 1); l.rotation.z = a * sd * .5; l.position.y = .42 + Math.max(0, Math.cos(m.run + i * PI)) * .1 * mv; });
  const bob = Math.abs(Math.sin(m.run)) * .09 * mv + Math.sin(t * 2.2) * .015;
  m.hx = damp(m.hx, clamp(fw, -1.4, 1.8) * .24, 12, dt); m.hz = damp(m.hz, -clamp(sd, -1.5, 1.5) * .2, 12, dt);
  let tw = 0, lx = 0, sy = 1; const a = P.act;
  const wp = m.wp, wp2 = m.wp2; let r = [1.05, -.95, 0], r2 = [.9, .75, 0], hz = .52, hz2 = .5, wy = .86;
  if (P.w === 'rocket') { r = [-.05, -.22, 0]; hz = .45; r2 = [.1, .3, 0]; hz2 = .6; }
  if (P.w === 'hammer') { r = [.55, -2.5, 0]; r2 = [.6, -.6, 0]; }
  if (P.w === 'needle') { r = [.75, -.8, 0]; r2 = [.75, .8, 0]; }
  if (P.w === 'bow') { r = [.45, -.75, 0]; r2 = [.12, .5, 0]; hz2 = .58; } if (P.w === 'anchor') { r = [.42, -2.45, 0]; r2 = [.6, -.6, 0]; }
  if (a && a.arm && ARM[P.w]) { const q = ARM[P.w].pose(a, m, t); r = q.r; r2 = q.r2; hz = q.hz; hz2 = q.hz2; lx = q.lx || 0; sy = q.sy || 1; tw = q.tw || 0; }
  else if (a && a.k === 'atk') {
    const c = a.c, u = a.t / a.dur, h = c.hit / c.dur, w = u < h ? easeOut(u / h) : 1, s = u < h ? 0 : easeOut((u - h) / (.32)), back = sat((u - .72) / .28);
    if (c.slam) { const up = lerp(1, -1.9, w); const dn = lerp(-1.9, .32, Math.min(1, s * 1.5)); r = [u < h ? up : dn, 0, 0]; hz = .7; lx = u < h ? -.3 * w : .42 * s * (1 - back); r2 = r; hz2 = .5; sy = u < h ? 1 + .1 * w : 1 - .16 * s * (1 - back); }
    else if (c.shot) { r = [-.06 - (1 - easeOut(u * 1.6)) * .55 * (u > h * .5 ? 1 : 0), 0, 0]; hz = .55 - (1 - easeOut(u * 2)) * .2; lx = -.14 * (1 - easeOut(u * 2)); r2 = [.1, .3, 0]; }
    else if (c.stab) { const L2 = c.sw < 0, th = u < h ? -.3 * w : lerp(-.3, .85, Math.min(1, s * 1.8)) * (1 - back * .8); const pr = [0.02, L2 ? .12 : -.12, 0]; if (L2) { r2 = pr; hz2 = .5 + th; r = [.5, -.9, 0]; } else { r = pr; hz = .5 + th; r2 = [.5, .9, 0]; } if (c.both) { r = [.02, -.1, 0]; r2 = [.02, .1, 0]; hz = hz2 = .5 + th; } tw = (L2 ? .35 : -.35) * s * (1 - back); lx = .22 * s * (1 - back); }
    else { const A = c.arc * .5 + .25, sg = c.sw; const an = u < h ? lerp(sg * A * .55, sg * A * 1.15, w) : lerp(sg * A * 1.15, -sg * A, s); r = [lerp(.05, .1, s), -an, 0]; r[1] = an; hz = .74; tw = an * .32; lx = .16 * s * (1 - back); r2 = [.8, sg * 1.3, 0]; if (c.arc > 5) { tw = 0; m.spin = u >= h ? -sg * TAU * s : 0; } }
  } else if (a && a.k === 'spc') { const u = a.t / a.dur, e = Math.sin(sat(u) * PI); if (P.w === 'hammer') { r = [-1.6 + e * 1.2, 0, 0]; hz = .5; sy = 1 + e * .1; } else { r = [-.1, lerp(1.1, -.6, easeOut(u * 2)), 0]; hz = .7; tw = -.3 * e; } }
  else if (a && a.k === 'ult') { const u = a.t / a.dur; r = [-1.3 * easeOut(u * 2), -.5, 0]; r2 = [-1.3 * easeOut(u * 2), .5, 0]; sy = 1 + .12 * easeOut(u * 2); }
  if (!(a && a.k === 'atk' && a.c.arc > 5)) m.spin = 0;
  if (P.dash > 0) { lx = .75; r = [.3, -2.6, 0]; r2 = [.3, 2.6, 0]; sy = .86; }
  const k = a || P.dash > 0 ? 46 : 14;
  wp.rotation.x = damp(wp.rotation.x, r[0], k, dt); wp.rotation.y = a && a.k === 'atk' ? r[1] : damp(wp.rotation.y, r[1], k, dt); m.wh.position.z = damp(m.wh.position.z, hz, k, dt);
  wp2.rotation.x = damp(wp2.rotation.x, r2[0], k, dt); wp2.rotation.y = damp(wp2.rotation.y, r2[1], k, dt); m.wh2.position.z = damp(m.wh2.position.z, hz2, k, dt);
  wp.position.x = -.3 * (a && a.k === 'atk' && !a.c.stab ? 0 : 1) * (P.w === 'rocket' ? .4 : 1); wp2.position.x = .3; if (a && a.c && a.c.stab) { wp.position.x = -.24; wp2.position.x = .24; }
  m.sq = damp(m.sq, 0, 12, dt); m.pop = damp(m.pop || 0, 0, 9, dt); const q = sy * (1 - m.sq * .22) * (1 + m.pop * .07);
  const sh = G.mode === 'play' && !G.modal && !W.fin && !P.dead; m.arrow.visible = sh; if (sh) { const hot = P.counter > 0 ? 1 : 0; m.arrow.material.color.set(hot ? 0xbff4ff : FLAME()).multiplyScalar(1.5); m.arrow.material.opacity = (a && a.k === 'atk' ? .85 : .42) + hot * .3; m.arrow.position.z = 1.22 + (a && a.k === 'atk' ? .22 * (1 - sat(a.t / a.dur)) : Math.sin(t * 4) * .03); }
  m.root.visible = !(P.inv > 0 && P.hurtT <= 0 && P.hurtB > 0 && Math.floor(G.rt * 22) % 3 === 0);
  m.body.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); m.body.position.y = bob; m.body.rotation.set(m.hx + lx, tw * .6 + (m.spin || 0), m.hz);
  m.ck.rotation.x = -m.hx * .45 + Math.sin(m.run * 2) * .04 * mv; { const g = P.tgt && !P.tgt.dead ? P.tgt : null, w = g ? clamp(angDiff(yawOf(g.x - P.x, g.z - P.z), P.yaw), -.8, .8) : 0; m.hy = damp(m.hy || 0, w - tw * .3, 10, dt); } m.head.rotation.set(-m.hx * .5 - lx * .5, m.hy, -m.hz * .6 + Math.sin(t * 1.7) * .02); m.hring.rotation.y = t;
  // 불꽃 얼굴
  const hp = P.hp / P.maxHp, fl = .82 + Math.sin(t * 13) * .05 + Math.sin(t * 7.3) * .06, ov = P.over > 0 ? 1.45 : 1;
  m.fm.uniforms.t.value = t; m.fm.uniforms.k.value = (.7 + hp * .5) * ov; m.fl.scale.set((.62 + (m.pop || 0) * .16) * ov, .74 * fl * (.7 + .3 * hp) * ov, 1); m.core.scale.set(1, 1.15 * fl, 1).multiplyScalar((.72 + .28 * hp));
  m.blink -= dt; if (m.blink < -.1) m.blink = rand(1.5, 4.5); const ey = m.blink < 0 ? .15 : P.hurtT > 0 ? .5 : a ? 1.15 : 1.7; for (const e of m.eyes) e.scale.y = ey;
  m.U.flash.value = P.inv > 0 && P.hurtT > 0 ? .75 * P.hurtT / .3 : Math.max(0, m.U.flash.value - dt * 6);
  // 목도리 물리
  const sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), s0 = m.sp[0]; const ax = P.x - sn * .3, az = P.z - cs * .3, ay = 1.22 + bob + (P.y || 0);
  if (hyp(s0.x - ax, s0.z - az) > 6) for (const s of m.sp) { s.x = s.px = ax; s.z = s.pz = az; s.y = s.py = ay; }
  s0.x = ax; s0.y = ay; s0.z = az; const dd = Math.min(dt, .033);
  if (dt > 0) for (let i = 1; i < m.sp.length; i++) { const s = m.sp[i], vx = (s.x - s.px) * .9, vy = (s.y - s.py) * .9, vz = (s.z - s.pz) * .9; s.px = s.x; s.py = s.y; s.pz = s.z; const wv = Math.sin(t * 5 - i * .8) * .5; s.x += vx + (-sn * 7 + cs * wv * 6) * dd * dd * 5; s.y += vy - 11 * dd * dd * 1.3; s.z += vz + (-cs * 7 - sn * wv * 6) * dd * dd * 5; }
  for (let it = 0; it < 3; it++) for (let i = 1; i < m.sp.length; i++) { const p = m.sp[i - 1], s = m.sp[i]; let dx = s.x - p.x, dy = s.y - p.y, dz = s.z - p.z; const l = Math.hypot(dx, dy, dz) || 1, L2 = .165; dx *= L2 / l; dy *= L2 / l; dz *= L2 / l; s.x = p.x + dx; s.y = Math.max(.12, p.y + dy); s.z = p.z + dz; }
  const pa = m.scarf.geometry.attributes.position.array; for (let i = 0; i < m.sp.length; i++) { const s = m.sp[i], p = m.sp[Math.max(0, i - 1)], n = m.sp[Math.min(m.sp.length - 1, i + 1)]; let dx = n.x - p.x, dz = n.z - p.z; const l = hyp(dx, dz) || 1, w = .1 + i * .007; dx /= l; dz /= l; pa.set([s.x - dz * w, s.y, s.z + dx * w, s.x + dz * w, s.y, s.z - dx * w], i * 6); } m.scarf.geometry.attributes.position.needsUpdate = true;
}

/* ---------- 적 ---------- */
const SOOT = 0x25202e;
const eyeMat = c => new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(2.6) });
const blobShadow = () => null;
function spd2(e) { return sat(hyp(e.vx, e.vz) / 4); }
const MODEL = {
  // 검댕이
  soot(U, c) {
    const root = grp(), b = grp(root, 0, .55, 0), m = charMat(SOOT, U, { flat: 1 }), ey = eyeMat(c);
    me(gIco(.52, 1), m, 0, 0, 0, { p: b, s: [1, .92, 1] }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, y = i % 2 ? .28 : .1; me(gCone(.13, .42, 5), m, Math.sin(a) * .4, y, Math.cos(a) * .4 - .08, { p: b, r: [Math.cos(a) * .9, 0, -Math.sin(a) * .9] }); } me(gCone(.15, .5, 5), m, 0, .55, -.05, { p: b, r: [-.25, 0, 0] });
    const es = [-1, 1].map(s => me(gSph(.1, 8, 6), ey, s * .19, .1, .44, { p: b, s: [1, 1.25, .5], c: false })); const ft = [-1, 1].map(s => me(gSph(.15, 8, 6), m, s * .24, .12, .05, { p: root, s: [1, .7, 1.4] }));
    return { root, anim(e, dt) { const mv = spd2(e), t = e.at * 13; let sy = 1 + Math.sin(e.at * 4) * .03, y = .55; if (e.an === 'wind') { sy = 1 - .38 * e.ap; y = .42; } else if (e.an === 'leap') { sy = .85; y = .55 + Math.sin(e.ap * PI) * 1.1; } else y += Math.abs(Math.sin(t)) * .22 * mv; b.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); b.position.y = y; b.rotation.x = e.an === 'leap' ? .5 : mv * .18; ft.forEach((f, i) => { f.position.y = .12 + Math.max(0, Math.sin(t + i * PI)) * .2 * mv; f.position.z = .05 + Math.cos(t + i * PI) * .2 * mv; }); es.forEach(q => q.scale.y = e.an === 'wind' ? .6 : 1.25); } };
  },
  // 그을음 나팔
  spit(U, c) {
    const root = grp(), b = grp(root), m = charMat(SOOT, U, { flat: 1 }), m2 = charMat(0x3a2f45, U, { flat: 1 }), ey = eyeMat(c);
    me(gCone(.42, .5, 7), m, 0, .25, 0, { p: b }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; me(gCone(.12, .55, 4), m, Math.sin(a) * .42, .12, Math.cos(a) * .42, { p: b, r: [Math.cos(a) * 1.3, 0, -Math.sin(a) * 1.3] }); }
    const nk = grp(b, 0, .45, 0); me(gCyl(.13, .2, .75, 7), m, 0, .3, 0, { p: nk }); const hd = grp(nk, 0, .78, 0); me(gLathe('horn', [[.12, -.25], [.2, -.05], [.26, .2], [.46, .42], [.42, .44], [.2, .18], [0, .1]], 9), m2, 0, 0, 0, { p: hd, r: [PI / 2, 0, 0] }); const mo = me(gSph(.19, 10, 8), ey, 0, 0, .2, { p: hd, c: false }); [-1, 1].forEach(s => me(gSph(.08, 8, 6), ey, s * .2, .2, .02, { p: hd, c: false }));
    return { root, anim(e, dt) { const w = e.an === 'wind' ? e.ap : 0, r = e.an === 'act' ? 1 - e.ap : 0; nk.rotation.x = -.35 * w + .4 * r + Math.sin(e.at * 2.4) * .06; nk.scale.y = 1 + .15 * w - .2 * r; mo.scale.setScalar(1 + w * .9); b.rotation.z = Math.sin(e.at * 9) * .06 * spd2(e); b.position.y = Math.abs(Math.sin(e.at * 9)) * .1 * spd2(e); } };
  },
  // 부풀이
  puff(U, c) {
    const root = grp(), b = grp(root, 0, .7, 0), m = charMat(0x2e2530, U), ey = eyeMat(c), hot = new THREE.MeshBasicMaterial({ color: col(0xff5a1a).multiplyScalar(2) });
    me(gSph(.5, 14, 10), m, 0, 0, 0, { p: b }); for (let i = 0; i < 3; i++) me(gTor(.505, .035, 5, 24), hot, 0, 0, 0, { p: b, r: [i * 1.05 + .4, i * 2, 0], c: false }); me(gCyl(.12, .16, .16, 8), charMat(0x6b5a4a, U, { m: .5 }), 0, .5, 0, { p: b }); const fz = me(gSph(.09, 8, 6), hot, .1, .72, 0, { p: b, c: false }); [-1, 1].forEach(s => me(gSph(.09, 8, 6), ey, s * .17, .08, .43, { p: b, s: [1, 1.3, .5], c: false })); const ft = [-1, 1].map(s => me(gSph(.13, 8, 6), m, s * .22, .12, 0, { p: root, s: [1, .7, 1.4] }));
    return { root, anim(e, dt) { const f = e.an === 'fuse' ? e.ap : 0, t = e.at * 15, mv = spd2(e), k = 1 + f * .45 + Math.sin(e.at * (10 + f * 45)) * (.02 + f * .07); b.scale.setScalar(k); b.position.y = .7 + Math.abs(Math.sin(t)) * .16 * mv; U.flash.value = Math.max(U.flash.value, f * (.5 + .5 * Math.sin(e.at * (20 + f * 40))) * .7); hot.color.set(0xff5a1a).multiplyScalar(1.5 + f * 3 + Math.sin(e.at * 9) * .4); fz.position.x = .1 + Math.sin(e.at * 7) * .04; ft.forEach((q, i) => { q.position.y = .12 + Math.max(0, Math.sin(t + i * PI)) * .2 * mv; q.position.z = Math.cos(t + i * PI) * .2 * mv; }); if (!G.sim && chance(dt * 20)) FX.sparks(e.x, 1.4, e.z, 1, 0xffa030, 3); } };
  },
  // 방패벌레
  shield(U, c) {
    const root = grp(), b = grp(root, 0, .6, 0), m = charMat(SOOT, U, { flat: 1 }), sh = charMat(0x7c6a58, U, { r: .4, m: .7, flat: 1 }), ey = eyeMat(c);
    me(gSph(.62, 10, 8), m, 0, .1, -.1, { p: b, s: [1, .8, 1.15] }); me(gSph(.32, 8, 6), m, 0, .12, .55, { p: b }); [-1, 1].forEach(s => { me(gSph(.075, 8, 6), ey, s * .13, .24, .8, { p: b, c: false }); me(gCone(.06, .4, 5), m, s * .13, .5, .7, { p: b, r: [.5, 0, -s * .4] }); }); const lg = []; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; lg.push(me(gCyl(.05, .03, .6, 5), m, s * .6, -.25, (Math.floor(i / 2) - 1) * .42, { p: b, r: [0, 0, s * .7] })); }
    const sg = grp(b, 0, .2, .95); me(geo('shl', () => { const s = new THREE.Shape(); s.moveTo(-.62, .62); s.quadraticCurveTo(0, .86, .62, .62); s.lineTo(.6, -.15); s.quadraticCurveTo(.5, -.7, 0, -.85); s.quadraticCurveTo(-.5, -.7, -.6, -.15); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); }), sh, 0, .15, 0, { p: sg }); const rn = me(gTor(.22, .045, 6, 20), ey, 0, .15, .17, { p: sg, c: false }); me(gBox(.07, .8, .05), ey, 0, .1, .17, { p: sg, c: false });
    return { root, anim(e, dt) { const w = e.an === 'wind' ? e.ap : 0, a = e.an === 'act' ? 1 - e.ap : 0, br = e.broken > 0; sg.position.z = .95 - w * .35 + a * .7; sg.rotation.x = br ? 1.2 : -.08 + w * -.2; sg.position.y = br ? -.2 : .2; b.position.y = .6 + Math.sin(e.at * 11) * .04 * spd2(e); lg.forEach((l, i) => { l.rotation.x = Math.sin(e.at * 12 + i * 2) * .5 * spd2(e); }); rn.rotation.z = e.at; } };
  },
  // 들이받이
  ram(U, c) {
    const root = grp(), b = grp(root, 0, .85, 0), m = charMat(SOOT, U, { flat: 1 }), hn = charMat(0xd8c8a8, U, { r: .5, flat: 1 }), ey = eyeMat(c);
    me(gIco(.7, 1), m, 0, .05, -.25, { p: b, s: [.95, .9, 1.35] }); const hd = grp(b, 0, .1, .7); me(gIco(.42, 1), m, 0, 0, 0, { p: hd, s: [1, .95, 1.1] }); [-1, 1].forEach(s => { me(gTor(.32, .1, 6, 10, 3.6), hn, s * .4, .16, -.05, { p: hd, r: [0, s * 1.35, s > 0 ? .4 : .4] }); me(gSph(.075, 8, 6), ey, s * .2, .12, .37, { p: hd, c: false }); }); for (let i = 0; i < 4; i++) me(gCone(.14, .4, 5), m, 0, .62, .25 - i * .35, { p: b, r: [-.5, 0, 0] });
    const lg = [[-1, .35], [1, .35], [-1, -.75], [1, -.75]].map(([s, z]) => { const g = grp(root, s * .38, .7, z); me(gCyl(.13, .09, .7, 6), m, 0, -.32, 0, { p: g }); return g; });
    return { root, anim(e, dt) { const w = e.an === 'wind' ? e.ap : 0, ch = e.an === 'charge', t = e.at * (ch ? 26 : 11), mv = ch ? 1 : spd2(e); hd.rotation.x = .15 + w * .55 + (ch ? .5 : 0); b.rotation.x = -w * .16 + (ch ? .1 : 0); b.position.z = -w * .4; b.position.y = .85 + Math.abs(Math.sin(t)) * .1 * mv; lg.forEach((l, i) => l.rotation.x = w > 0 && i === 1 ? Math.sin(e.at * 18) * .7 : Math.sin(t + (i === 0 || i === 3 ? 0 : PI)) * .8 * mv); b.rotation.z = e.stun > 0 ? Math.sin(e.at * 14) * .15 : 0; } };
  },
  // 태엽눈 (포탑)
  turret(U, c) {
    const root = grp(), m = charMat(0x3a3038, U, { r: .5, m: .6, flat: 1 }), br = charMat(0xa8683a, U, { r: .35, m: .8 }), ey = eyeMat(c);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; me(gCyl(.07, .05, 1.1, 5), m, Math.sin(a) * .45, .45, Math.cos(a) * .45, { p: root, r: [-Math.cos(a) * .6, 0, Math.sin(a) * .6] }); } const g1 = me(gearGeo(.5, 10, .14, .16), br, 0, .95, 0, { p: root }); const h = grp(root, 0, 1.35, 0); me(gSph(.42, 14, 10), m, 0, 0, 0, { p: h }); me(gTor(.42, .07, 6, 22), br, 0, 0, .06, { p: h }); const ir = me(gSph(.25, 12, 10), ey, 0, 0, .28, { p: h, c: false }); me(gCone(.12, .4, 6), br, 0, .5, 0, { p: h });
    return { root, anim(e, dt) { g1.rotation.y += dt * (e.an === 'act' ? 9 : 1.5); h.position.y = 1.35 + Math.sin(e.at * 2) * .05; const w = e.an === 'wind' ? e.ap : e.an === 'act' ? 1 : 0; ir.scale.setScalar(.7 + w * .55 + (e.an === 'act' ? Math.sin(e.at * 40) * .08 : 0)); } };
  },
  // 종지기
  bell(U, c) {
    const root = grp(), b = grp(root, 0, 1.25, 0), br = charMat(0x8f7440, U, { r: .35, m: .8 }), m = charMat(SOOT, U), ey = eyeMat(c);
    me(gLathe('bl2', [[0, .62], [.16, .6], [.3, .42], [.36, .05], [.5, -.35], [.56, -.45], [.46, -.45], [.3, -.1], [0, .3]], 16), br, 0, 0, 0, { p: b }); me(gSph(.26, 12, 8), m, 0, -.2, 0, { p: b }); [-1, 1].forEach(s => me(gSph(.065, 8, 6), ey, s * .11, -.2, .24, { p: b, c: false })); const ck = me(gSph(.12, 8, 8), ey, 0, -.55, 0, { p: b, c: false }); const hl = me(gTor(.7, .03, 6, 32), ey, 0, .3, 0, { p: b, r: [PI / 2, 0, 0], c: false }); [-1, 1].forEach(s => me(gCone(.1, .5, 5), m, s * .5, -.1, 0, { p: b, r: [0, 0, s * 2.2] }));
    return { root, anim(e, dt) { b.position.y = 1.25 + Math.sin(e.at * 2.6) * .14; b.rotation.z = Math.sin(e.at * (e.an === 'wind' ? 22 : 2)) * (e.an === 'wind' ? .35 : .1); ck.position.x = Math.sin(e.at * (e.an === 'wind' ? 22 : 2) + 1) * .15; hl.rotation.z = e.at; hl.scale.setScalar(1 + Math.sin(e.at * 3) * .06); } };
  },
  // 덩어리
  blob(U, c) {
    const root = grp(), b = grp(root, 0, .85, 0), m = charMat(0x2a2333, U, { r: .2, tr: 1, op: .8 }), ey = eyeMat(c), inn = new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(1.2) });
    me(gSph(.95, 18, 14), m, 0, 0, 0, { p: b, s: [1, .88, 1] }); const cs = [0, 1, 2].map(i => me(gIco(.24, 0), inn, Math.sin(i * 2.1) * .36, -.05 + i * .12, Math.cos(i * 2.1) * .36, { p: b, c: false })); [-1, 1].forEach(s => me(gSph(.12, 8, 6), ey, s * .28, .2, .8, { p: b, s: [1, 1.3, .5], c: false }));
    return { root, anim(e, dt) { let sy = 1 + Math.sin(e.at * 5) * .05, y = .85; const mv = spd2(e); if (e.an === 'wind') { sy = 1 - .35 * e.ap; } else if (e.an === 'leap') { sy = 1.12; y += Math.sin(e.ap * PI) * 2; } else { sy += Math.sin(e.at * 9) * .13 * mv; y += Math.max(0, Math.sin(e.at * 9)) * .25 * mv; } b.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); b.position.y = y * Math.min(1, sy + .1); cs.forEach((q, i) => { q.rotation.x += dt; q.position.y = -.05 + i * .12 + Math.sin(e.at * 2 + i) * .12; }); } };
  },
  // 밤실잣이 (마법)
  weaver(U, c) {
    const root = grp(), b = grp(root, 0, .3, 0), m = charMat(0x2d2540, U, { ds: 1 }), tr = charMat(0xcfc4e8, U, { r: .5 }), ey = eyeMat(c);
    me(gLathe('rb', [[.05, 1.35], [.2, 1.25], [.27, .9], [.4, .4], [.56, .05], [.5, 0]], 12), m, 0, 0, 0, { p: b }); me(gTor(.27, .03, 6, 18), tr, 0, .95, 0, { p: b, r: [PI / 2, 0, 0] }); me(gSph(.26, 12, 10), charMat(0x120e1a, U), 0, 1.45, 0, { p: b }); [-1, 1].forEach(s => me(gSph(.055, 8, 6), ey, s * .1, 1.47, .23, { p: b, s: [1.5, .7, .5], c: false })); const ht = grp(b, 0, 1.6, 0); me(gCyl(.02, .5, .1, 14), m, 0, 0, 0, { p: ht }); me(gCone(.28, .85, 10), m, 0, .42, -.05, { p: ht, r: [-.2, 0, .12] }); me(gTor(.27, .035, 6, 18), tr, 0, .08, 0, { p: ht, r: [PI / 2, 0, 0] });
    const sh = [0, 1, 2, 3].map(i => me(gOct(.14), ey, 0, 1, 0, { p: root, c: false }));
    return { root, anim(e, dt) { const w = e.an === 'wind' ? e.ap : 0; b.position.y = .3 + Math.sin(e.at * 2.4) * .12 + w * .3; b.rotation.x = -.12 * w; sh.forEach((s, i) => { const a = e.at * (1.6 + w * 9) + i * TAU / 4, r = .95 + w * .3; s.position.set(Math.sin(a) * r, 1.1 + Math.sin(e.at * 3 + i) * .15 + w * .5, Math.cos(a) * r); s.scale.set(.7, 1.5, .7); }); } };
  },
  // 별사냥꾼 (저격)
  sniper(U, c) {
    const root = grp(), b = grp(root, 0, 1.25, 0), m = charMat(SOOT, U, { flat: 1 }), br = charMat(0xb89a5a, U, { r: .3, m: .8 }), ey = eyeMat(c);
    const lg = [0, 1, 2].map(i => { const a = i / 3 * TAU, g = grp(root, Math.sin(a) * .2, 1.15, Math.cos(a) * .2); me(gCyl(.05, .035, 1.25, 5), m, Math.sin(a) * .28, -.55, Math.cos(a) * .28, { p: g, r: [-Math.cos(a) * .48, 0, Math.sin(a) * .48] }); return g; }); me(gSph(.3, 10, 8), m, 0, 0, 0, { p: b, s: [1, 1.2, 1] }); const tb = grp(b, 0, .38, 0); me(gCyl(.13, .19, .8, 10), br, 0, 0, .25, { p: tb, r: [PI / 2, 0, 0] }); me(gCyl(.23, .19, .2, 12), br, 0, 0, .7, { p: tb, r: [PI / 2, 0, 0] }); const ln = me(gSph(.19, 12, 8), ey, 0, 0, .78, { p: tb, s: [1, 1, .35], c: false }); me(gCyl(.08, .08, .3, 8), br, 0, 0, -.25, { p: tb, r: [PI / 2, 0, 0] });
    return { root, anim(e, dt) { const w = e.an === 'wind' ? e.ap : 0, r = e.an === 'act' ? 1 - e.ap : 0; tb.position.z = -r * .4; ln.scale.set(1 + w * .5, 1 + w * .5, .35); b.position.y = 1.25 + Math.sin(e.at * 10) * .05 * spd2(e); lg.forEach((l, i) => l.rotation.x = Math.sin(e.at * 11 + i * 2.1) * .3 * spd2(e)); } };
  },
  // 그림자 기사
  duel(U, c) {
    const root = grp(), b = grp(root), m = charMat(0x221d33, U, { r: .4, m: .5, flat: 1 }), tr = charMat(0x8f86b8, U, { r: .3, m: .8, flat: 1 }), ey = eyeMat(c), bl = new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(1.7) });
    const lg = [-1, 1].map(s => { const g = grp(root, s * .2, .75, 0); me(gCyl(.12, .07, .75, 6), m, 0, -.36, 0, { p: g }); return g; }); me(gCyl(.36, .2, .7, 7), m, 0, 1.15, 0, { p: b }); [-1, 1].forEach(s => me(gSph(.2, 8, 6), tr, s * .42, 1.45, 0, { p: b, s: [1.1, .8, 1] })); const hd = grp(b, 0, 1.72, 0); me(gCyl(.17, .21, .36, 7), tr, 0, 0, 0, { p: hd }); me(gBox(.3, .06, .1), ey, 0, .03, .15, { p: hd, c: false }); me(gCone(.07, .6, 4), ey, 0, .4, -.1, { p: hd, r: [-.5, 0, 0], c: false });
    const ws = [-1, 1].map(s => { const g = grp(b, s * .45, 1.25, .1); me(gBox(.07, .03, 1.45), bl, 0, 0, .75, { p: g, c: false }); me(gBox(.3, .06, .07), tr, 0, 0, .06, { p: g }); return g; });
    return { root, anim(e, dt) { const w = e.an === 'wind' ? e.ap : 0, a = e.an === 'act' ? easeOut(e.ap * 1.6) : 0, mv = spd2(e), s = e.sw || 1; b.rotation.x = .12 + mv * .15 - w * .1 + a * .25; ws[0].rotation.set(.5 - w * .5, .5 + (s > 0 ? w * 1.6 - a * 3 : 0), 0); ws[1].rotation.set(.5 - w * .5, -.5 - (s < 0 ? w * 1.6 - a * 3 : 0), 0); b.rotation.y = s * (w * .5 - a * .9); lg.forEach((l, i) => l.rotation.x = Math.sin(e.at * 12 + i * PI) * .8 * mv); b.position.y = Math.abs(Math.sin(e.at * 12)) * .06 * mv; } };
  },
  /* ----- 보스 ----- */
  warden(U, c) {        // 늙은 온실지기
    const root = grp(), b = grp(root, 0, 0, 0), bark = charMat(0x4a3728, U, { flat: 1, r: .95 }), dk = charMat(0x2c211c, U, { flat: 1 }), moss = charMat(0x5d8a3a, U, { flat: 1, r: 1 }), fl = charMat(0xff6f91, U, { r: .7, e: 0x7a1030, ei: .6 }), ey = eyeMat(c), core = new THREE.MeshBasicMaterial({ color: col(0xffb040).multiplyScalar(1.6) });
    const tr = grp(b, 0, 2.1, 0); me(geo('trk', () => { const g = new THREE.CylinderGeometry(1.25, 1.75, 3, 11, 5); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + Math.sin(a * 5 + y) * .09 + Math.sin(y * 3 + a * 2) * .05; p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g; }), bark, 0, 0, 0, { p: tr });
    const co = me(gIco(.5, 1), core, 0, -.15, 1.25, { p: tr, c: false }); me(gTor(.62, .15, 6, 14), dk, 0, -.15, 1.32, { p: tr }); [-1, 1].forEach(s => { me(gSph(.17, 10, 8), ey, s * .5, .85, 1.18, { p: tr, s: [1.35, .8, .6], c: false }); me(gBox(.62, .17, .3), dk, s * .5, 1.1, 1.22, { p: tr, r: [0, 0, -s * .3] }); });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; me(gIco(.5, 0), moss, Math.sin(a) * 1.05, 1.55 + (i % 2) * .2, Math.cos(a) * 1.05, { p: tr, s: [1.2, .7, 1.2] }); } me(gIco(1.05, 1), moss, 0, 1.75, 0, { p: tr, s: [1, .6, 1] }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3, g = grp(tr, Math.sin(a) * .95, 2.05, Math.cos(a) * .95); for (let j = 0; j < 5; j++) me(gSph(.17, 8, 6), fl, Math.sin(j / 5 * TAU) * .2, 0, Math.cos(j / 5 * TAU) * .2, { p: g, s: [1, .5, 1] }); me(gSph(.11, 8, 6), core, 0, .06, 0, { p: g, c: false }); } for (let i = 0; i < 3; i++) me(gCone(.18, 1.3, 5), bark, (i - 1) * .7, 2.7, -.3, { p: tr, r: [-.2, 0, -(i - 1) * .5] });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .4; me(gCone(.4, 1.5, 6), bark, Math.sin(a) * 1.6, .35, Math.cos(a) * 1.6, { p: b, r: [Math.cos(a) * 1.15, 0, -Math.sin(a) * 1.15] }); }
    const arms = [-1, 1].map(s => { const g = grp(tr, s * 1.45, .75, .2), e1 = grp(g, 0, 0, 0); me(gCyl(.34, .28, 1.5, 7), bark, 0, -.7, 0, { p: e1 }); const f = grp(e1, 0, -1.45, 0); me(gCyl(.3, .42, 1.3, 7), bark, 0, -.55, 0, { p: f }); me(gIco(.68, 1), dk, 0, -1.3, 0, { p: f, s: [1, .85, 1] }); for (let i = 0; i < 4; i++) me(gCone(.16, .6, 5), bark, Math.sin(i * 1.57) * .5, -1.65, Math.cos(i * 1.57) * .5, { p: f, r: [Math.cos(i * 1.57) * .5 + PI, 0, Math.sin(i * 1.57) * .5] }); me(gIco(.45, 0), moss, 0, .1, 0, { p: e1, s: [1.2, .8, 1.2] }); return { g, f }; });
    return { root, h: 5, anim(e, dt) { const p = e.ap, t = e.at, n = e.an; tr.rotation.set(Math.sin(t * 1.3) * .03, 0, Math.sin(t * .9) * .03); tr.position.y = 2.1 + Math.sin(t * 1.6) * .05; let A = [[.25, .1], [.25, .1]], F = [.35, .35]; if (n === 'slamw') { A = [[-2.6 * easeOut(p), .3], [-2.6 * easeOut(p), .3]]; F = [-.3, -.3]; tr.rotation.x = -.25 * p; } else if (n === 'slam') { const q = easeOut(p * 3); A = [[lerp(-2.6, -.75, q), .1], [lerp(-2.6, -.75, q), .1]]; F = [-.2, -.2]; tr.rotation.x = .4 * q * (1 - sat((p - .5) * 2)); } else if (n === 'sweepw') { A = [[-1.1, 1.3 * p], [.3, .1]]; tr.rotation.y = -.9 * easeOut(p); } else if (n === 'sweep') { A = [[-1.4, .6], [.3, .1]]; tr.rotation.y = lerp(-.9, 1.7, easeOut(p * 1.4)); } else if (n === 'cast') { A = [[-1.9, .5], [-1.9, .5]]; F = [-.5, -.5]; tr.rotation.z += Math.sin(t * 20) * .02; } else if (n === 'roar') { A = [[-.5, 1.4], [-.5, 1.4]]; tr.rotation.x = -.3; tr.position.x = Math.sin(t * 50) * .05; } arms.forEach((a, i) => { const s = i ? 1 : -1; a.g.rotation.x = damp(a.g.rotation.x, A[i][0], 18, dt); a.g.rotation.z = damp(a.g.rotation.z, s * A[i][1], 14, dt); a.f.rotation.x = damp(a.f.rotation.x, -F[i], 14, dt); }); core.color.set(e.ph > 1 ? 0xff4a20 : 0xffb040).multiplyScalar(1.4 + Math.sin(t * (3 + e.ph * 3)) * .5 + (n === 'cast' ? 1.5 : 0)); co.rotation.y = t; b.rotation.z = e.stun > 0 ? Math.sin(t * 10) * .04 : 0; } };
  },
  judge(U, c) {         // 태엽 재판관
    const root = grp(), b = grp(root, 0, 2.6, 0), br = charMat(0xb0713a, U, { r: .3, m: .85 }), dk = charMat(0x2b3338, U, { r: .5, m: .7, flat: 1 }), fc = charMat(0xf2e6c8, U, { r: .6, e: 0x5a4422, ei: .5 }), ey = eyeMat(c), bk = new THREE.MeshBasicMaterial({ color: 0x15100c });
    const g0 = me(gearGeo(1.75, 16, .3, .5), br, 0, 0, 0, { p: b, r: [PI / 2, 0, 0] }); const fg = grp(b, 0, 0, .3); me(gCyl(1.45, 1.45, .25, 32), fc, 0, 0, 0, { p: fg, r: [PI / 2, 0, 0] }); me(gTor(1.45, .13, 8, 40), br, 0, 0, .1, { p: fg }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; me(gBox(.08, i % 3 ? .16 : .3, .05), bk, Math.sin(a) * 1.2, Math.cos(a) * 1.2, .14, { p: fg, r: [0, 0, -a], c: false }); }
    [-1, 1].forEach(s => me(gSph(.2, 10, 8), ey, s * .5, .32, .12, { p: fg, s: [1.2, .75, .5], c: false })); const h1 = grp(fg, 0, 0, .2), h2 = grp(fg, 0, 0, .22); me(gBox(.1, .85, .05), bk, 0, .4, 0, { p: h1 }); me(gCone(.14, .3, 4), bk, 0, .92, 0, { p: h1, s: [1, 1, .3] }); me(gBox(.07, 1.15, .05), ey, 0, .55, 0, { p: h2, c: false }); me(gSph(.13, 8, 8), br, 0, 0, .24, { p: fg });
    const cr = grp(b, 0, 1.9, 0); me(gCyl(.75, .9, .3, 8), br, 0, 0, 0, { p: cr }); for (let i = 0; i < 5; i++) me(gCone(.14, .7, 4), br, Math.sin(i / 5 * TAU) * .68, .4, Math.cos(i / 5 * TAU) * .68, { p: cr });
    const gs = grp(root, 0, .55, 0); const g1 = me(gearGeo(1.1, 12, .24, .3), br, 0, 0, 0, { p: gs }), g2 = me(gearGeo(.7, 10, .2, .3), dk, 0, .45, 0, { p: gs }); me(gCyl(.2, .3, 1.6, 8), dk, 0, .7, 0, { p: gs });
    const hs = [-1, 1].map(s => { const g = grp(b, s * 2.5, -.3, .4); me(gCyl(.28, .28, 1.2, 8), dk, 0, .5, 0, { p: g }); me(gBox(.85, .8, .85), br, 0, -.35, 0, { p: g }); me(gBox(.95, .22, .95), dk, 0, -.75, 0, { p: g }); me(gTor(.3, .06, 6, 16), ey, 0, -.3, .44, { p: g, c: false }); return g; });
    return { root, h: 5.2, anim(e, dt) { const t = e.at, n = e.an, p = e.ap; g0.rotation.y += dt * (n === 'beam' ? 3 : .5) * (e.ph > 1 ? 1.8 : 1); g1.rotation.y += dt * 2; g2.rotation.y -= dt * 3; b.position.y = 2.6 + Math.sin(t * 1.8) * .13; h1.rotation.z = -(t * .4) % TAU; h2.rotation.z = -(n === 'freeze' ? 0 : t * 2.2) % TAU; let y = [-.3, -.3], z = [.4, .4], x = [2.5, 2.5]; b.rotation.set(0, 0, Math.sin(t * 1.1) * .03); if (n === 'slamw') { y = [1.8 * easeOut(p), 1.8 * easeOut(p)]; z = [1, 1]; b.rotation.x = -.2 * p; } else if (n === 'slam') { const q = easeOut(p * 4); y = [lerp(1.8, -1.7, q), lerp(1.8, -1.7, q)]; z = [1.9, 1.9]; b.rotation.x = .3 * q; } else if (n === 'cast' || n === 'freeze') { y = [.9, .9]; x = [2.1, 2.1]; z = [.9, .9]; } else if (n === 'beam') { x = [3.1, 3.1]; y = [.2, .2]; } else if (n === 'roar') { b.position.x = Math.sin(t * 60) * .07; y = [1.2, 1.2]; x = [3, 3]; } else b.position.x = 0; hs.forEach((h, i) => { const s = i ? 1 : -1; h.position.y = damp(h.position.y, y[i] + Math.sin(t * 2 + i) * .1, 16, dt); h.position.z = damp(h.position.z, z[i], 14, dt); h.position.x = damp(h.position.x, s * x[i], 12, dt); }); cr.rotation.y = t * .3; fc.emissiveIntensity = .5 + (e.ph > 1 ? .5 : 0) + (n === 'beam' ? 1 : 0); } };
  },
  eclipse(U, c) {       // 일식
    const root = grp(), b = grp(root, 0, 3, 0), blk = new THREE.MeshBasicMaterial({ color: 0x020104 }), rg = charMat(0xd9c48a, U, { r: .25, m: .9 }), ey = eyeMat(c), hm = charMat(0x17121f, U, { flat: 1, r: .5 });
    const cm = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: col(0xff8a30) }, b: { value: col(0xfff0c0) }, k: { value: 1 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy;c.z-=.3;gl_Position=projectionMatrix*c;}', fragmentShader: NOISE + 'varying vec2 vUv;uniform float t,k;uniform vec3 a,b;void main(){float r=length(vUv)*3.2,an=atan(vUv.y,vUv.x);float n=fbm(vec2(an*2.2+sin(an)*.6,r*1.3-t*.9))*.9+fbm(vec2(an*6.,r*3.-t*1.6))*.4;float f=smoothstep(3.1,1.1,r+n*1.0)*step(.8,r);float rim=smoothstep(1.55,1.18,r)*smoothstep(.9,1.15,r);vec3 c=a*f*.62+b*rim*1.35;gl_FragColor=vec4(c*k,1.);}', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const cg = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), cm); cg.renderOrder = 7; b.add(cg);
    me(gSph(1.78, 32, 24), blk, 0, 0, 0, { p: b }); const eg = grp(b), e1 = me(gSph(.5, 16, 12), ey, 0, 0, 1.55, { p: eg, s: [1.5, .8, .5], c: false }), pu = me(gSph(.22, 12, 10), blk, 0, 0, 1.78, { p: eg, s: [.7, 1.5, .4], c: false }); const r1 = me(gTor(2.7, .07, 8, 60), rg, 0, 0, 0, { p: b }), r2 = me(gTor(3.15, .05, 8, 60), rg, 0, 0, 0, { p: b }); for (let i = 0; i < 6; i++) me(gOct(.2), ey, Math.sin(i / 6 * TAU) * 2.7, Math.cos(i / 6 * TAU) * 2.7, 0, { p: r1, c: false });
    const hs = [-1, 1].map(s => { const g = grp(root, s * 4, 2, 1); me(gIco(.75, 1), hm, 0, 0, 0, { p: g, s: [1, .6, 1.1] }); for (let i = 0; i < 4; i++) me(gCone(.2, 1, 5), hm, (i - 1.5) * .42, -.1, .95, { p: g, r: [PI / 2 + .35, 0, 0] }); me(gCone(.2, .8, 5), hm, -s * .75, -.1, .35, { p: g, r: [PI / 2, 0, s * .8] }); me(gTor(.5, .04, 6, 20), ey, 0, .28, 0, { p: g, r: [PI / 2, 0, 0], c: false }); return g; });
    return { root, h: 5.4, hands: hs, cm, anim(e, dt) { const t = e.at, n = e.an; cm.uniforms.t.value = t; cm.uniforms.k.value = damp(cm.uniforms.k.value, n === 'dark' ? .12 : n === 'cast' || n === 'beam' ? 1.3 : 1, 5, dt); cm.uniforms.a.value.set(e.ph > 2 ? 0xff2050 : e.ph > 1 ? 0xff5030 : 0xff8a30); b.position.y = 3 + Math.sin(t * 1.4) * .2; r1.rotation.set(t * .7, t * .4, 0); r2.rotation.set(-t * .5, t * .3, 1); const dx = P.x - e.x, dz = P.z - e.z; eg.rotation.y = damp(eg.rotation.y, angDiff(Math.atan2(dx, dz), e.yaw), 6, dt); eg.rotation.x = .45; e1.scale.y = n === 'dark' ? .25 : (Math.sin(t * .8) > .985 ? .1 : .8); hs.forEach((h, i) => { const H = e.hand && e.hand[i], s = i ? 1 : -1; if (H && H.on) { h.position.set(damp(h.position.x, H.x, 24, dt), damp(h.position.y, H.y, 30, dt), damp(h.position.z, H.z, 24, dt)); } else { h.position.set(damp(h.position.x, s * (3.9 + Math.sin(t) * .2), 5, dt), damp(h.position.y, 2.2 + Math.sin(t * 1.7 + i) * .3, 5, dt), damp(h.position.z, 1.2, 5, dt)); } h.rotation.x = H && H.on ? damp(h.rotation.x, H.y < 1.2 ? 0 : -.5, 12, dt) : .2 + Math.sin(t * 2 + i) * .1; }); } };
  }
};
const MPool = {};
function getModel(k, c, rim) {
  const pool = MPool[k] || (MPool[k] = []); let m = pool.pop();
  if (!m) { const U = mkU(rim); m = MODEL[k](U, c); m.U = U; m.k = k; }
  m.U.flash.value = 0; m.U.dis.value = 0; m.U.tint.value.set(0, 0, 0, 0); m.U.fade.value = 0; m.U.rim.value.set(rim); m.root.scale.setScalar(1); m.root.rotation.set(0, 0, 0); m.root.visible = true; Gfx.scene.add(m.root); return m;
}
function putModel(m) { if (!m) return; Gfx.scene.remove(m.root); if (MPool[m.k].length < 10) MPool[m.k].push(m); }
