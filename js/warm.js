'use strict';
/* 셰이더 미리 만들기. 처음 만드는 셰이더는 개당 0.3초 넘게 화면을 멈추므로 시작할 때 모든 층의 재질을 한꺼번에(동시에) 만들고, 한 번 만든 것은 버리지 않는다 */
THREE.Material.prototype.dispose = function () { };      // 재질은 셰이더 말고는 차지하는 게 없어서 버릴 이유가 없음
const Warm = {
  done: false, t0: 0, hold: 0,
  left() { let n = 0; for (const p of Gfx.r.info.programs) if (!p.isReady()) n++; return n; },
  compile(o) { const r = Gfx.r, t = r.getRenderTarget(); r.setRenderTarget(Gfx.main); r.compile(o || Gfx.scene, Gfx.cam, o ? Gfx.scene : null); r.setRenderTarget(t); },
  /* 방이 바뀐 직후: 새 재질이 있으면 화면이 까만 동안 다 만들어질 때까지 기다림 */
  room() { if (!Gfx.r) return; this.compile(); this.hold = this.left() ? performance.now() : 0; },
  busy() { if (!this.hold) return false; if (this.left() && performance.now() - this.hold < 5000) return true; this.hold = 0; return false; },
  free(g) { g.traverse(o => { if (o.geometry && o.userData.own) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); },
  async boot(bar) {
    const nap = () => new Promise(r => setTimeout(r, 0)), all = new THREE.Group(), ms = [], T = performance.now(); let tot = 1;
    try {
      for (const k of Object.keys(MODEL)) { const m = getModel(k, 0xff4060, 0x334455); m.root.position.set(0, -40, 0); ms.push(m); } for (let c = 0; c < 3; c++) Mobs.warm(c); this.t1 = performance.now() - T; await nap();
      for (let b = 0; b < BIOMES.length; b++) { W.build('hall', b, {}); if (!b) this.extra(); const g = W.grp; Gfx.scene.remove(g); W.grp = null; all.add(g); this.compile(g); bar(.05 + b * .05); await nap(); }
      this.t2 = performance.now() - T; Main.title(); Mobs.draw(0); Gem.draw(); this.fx(true); this.compile(); tot = Math.max(1, this.left());
      while (this.left() && performance.now() - T < 25000) { bar(.5 + .45 * (1 - this.left() / tot)); await new Promise(r => setTimeout(r, 40)); }
      all.position.y = -60; const cull = v => ms.forEach(m => m.root.traverse(o => { if (o.isMesh) { if (!v) o.userData.fc = o.frustumCulled; o.frustumCulled = v ? o.userData.fc : false; } })); all.traverse(o => { o.frustumCulled = false; }); cull(false); Gfx.scene.add(all); Gfx.fc = 0; Gfx.render(0); Gfx.scene.remove(all); cull(true); this.fx(false); this.free(all);
    } catch (e) { console.warn(e); }
    ms.forEach(putModel); if (G.mode !== 'title' || !W.grp) Main.title(); bar(1); this.done = true; this.ms = Math.round(performance.now() - T);
  },
  /* 방을 돌아다니다 보면 나오는 것들: 문, 상점, 샘, 보상 구슬, 켜는 자리, 검기, 닻 사슬 */
  extra() { W.makeDoors([{ icon: 'shop', c: '#7ff0e0', sub: 'chest', sc: '#ffcf5a' }]); W.addStation('shop', -4, -1, 'shop', '#ffcf70', '', () => { }); W.addStation('spring', 4, -1, 'spring', '#7ff0e0', '', () => { }); W.spawnOrb({ icon: 'chest', c: '#ffcf5a' }); Run.zoneMesh({ x: 2, z: 2 }); Paint.init(); Cart.init(); Paint.on = Cart.on = false; Paint.m = Cart.g = null; const m = me(gBox(.5, .5, .5), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 0, 1, 0, { p: W.grp }); m.castShadow = true; },
  fx(on) { Evx.warm(on); if (on) { this.wv = Wave.get(); if (this.wv) this.wv.visible = true; Anch.get().visible = true; ARM.vis(0); Pal.vis(0); for (const k in PALS) Pal.mk(k); for (const k in PALS) Pal.gs[k].g.visible = true; Pal.sm.visible = true; ARM.g.forEach(g => { g.visible = true; }); ARM.ln.visible = true; ARM.ch.count = 1; ARM.ch.setMatrixAt(0, mx4(0, -60, 0)); } else { for (const k in PALS) Pal.gs[k].g.visible = false; Pal.sm.visible = false; ARM.g.forEach(g => { g.visible = false; }); ARM.ln.visible = false; ARM.ch.count = 0; if (this.wv) this.wv.visible = false; Anch.off(); } }
};
