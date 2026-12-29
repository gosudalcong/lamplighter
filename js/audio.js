'use strict';
/* 소리: 전부 WebAudio로 합성. 음원 파일 없음 */
const Snd = {
  ctx: null, last: {}, muted: false,
  init() {
    if (this.ctx || G.sim) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .16;
    this.master.connect(comp); comp.connect(c.destination);
    this.sfx = c.createGain(); this.bgm = c.createGain();
    this.duckG = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000;
    this.sfx.connect(this.master);
    this.bgm.connect(this.lp); this.lp.connect(this.duckG); this.duckG.connect(this.master);
    // 잔향
    const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    this.rev = c.createConvolver(); this.rev.buffer = ir;
    this.revS = c.createGain(); this.revS.gain.value = .35; this.rev.connect(this.revS);
    this.revS.connect(this.master);
    this.revM = c.createGain(); this.revM.gain.value = .5; this.revM.connect(this.rev);
    const nl = c.sampleRate * 2; this.nb = c.createBuffer(1, nl, c.sampleRate);
    const nd = this.nb.getChannelData(0); for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;
    this.vol();
    Music.start();
  },
  resume() { this.init(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  vol() {
    if (!this.ctx) return;
    const s = Save.d.set, m = this.muted ? 0 : 1, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(m * .9, t, .02);
    this.sfx.gain.setTargetAtTime(s.sfx * .9, t, .02);
    this.bgm.gain.setTargetAtTime(s.bgm * 1.25, t, .05);
  },
  muffle(on) { if (this.ctx) this.lp.frequency.setTargetAtTime(on ? 700 : 18000, this.ctx.currentTime, .12); },
  ok(n, gap) { if (!this.ctx || G.sim) return false; const t = this.ctx.currentTime; if (t - (this.last[n] || -9) < gap) return false; this.last[n] = t; return true; },
  tone(o) {
    const c = this.ctx, t = c.currentTime + (o.d || 0), g = c.createGain(), os = c.createOscillator();
    os.type = o.w || 'sine'; os.frequency.setValueAtTime(o.f, t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.ft || o.t));
    const v = o.v || .2, a = o.a || .003;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + a + o.t);
    let n = os;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + o.t); n.connect(f); n = f; }
    n.connect(g); g.connect(o.out || this.sfx); if (o.r) g.connect(this.rev);
    os.start(t); os.stop(t + a + o.t + .03);
  },
  noise(o) {
    const c = this.ctx, t = c.currentTime + (o.d || 0), g = c.createGain(), s = c.createBufferSource(), f = c.createBiquadFilter();
    s.buffer = this.nb; s.loop = true;
    f.type = o.w || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t + (o.ft || o.t));
    const v = o.v || .2, a = o.a || .002;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + a + o.t);
    s.connect(f); f.connect(g); g.connect(o.out || this.sfx); if (o.r) g.connect(this.rev);
    s.start(t, Math.random() * 1.5); s.stop(t + a + o.t + .03);
  },
  p(n, k = 1) {
    if (!this.ctx || G.sim) return;
    const f = SFX[n]; if (!f) return;
    if (!this.ok(n, f.gap || .035)) return;
    try { f(this, k, .94 + Math.random() * .12); } catch (e) { }
  }
};
const SFX = {
  slash: (s, k, r) => { s.noise({ f: 1500 * r, f2: 5200 * r, t: .13, v: .42 * k, q: 1.1, a: .012 }); s.tone({ f: 520 * r, f2: 210, t: .08, v: .035 * k, w: 'triangle' }); },
  slashB: (s, k, r) => { s.noise({ f: 600 * r, f2: 3600 * r, t: .24, v: .46 * k, q: .8, a: .03 }); s.noise({ f: 200, f2: 700, t: .2, v: .2, q: .8, a: .03 }); },
  hit: (s, k, r) => { s.noise({ f: 1900 * r, f2: 320, t: .075, v: .75 * k, q: .7 }); s.tone({ f: 215 * r, f2: 62, t: .11, v: .6 * k, w: 'triangle' }); },
  hitB: (s, k, r) => { s.noise({ f: 1100 * r, f2: 130, t: .17, v: .7 * k, q: .5, w: 'lowpass' }); s.tone({ f: 165 * r, f2: 38, t: .26, v: .62 * k }); s.noise({ f: 4200, f2: 1500, t: .06, v: .3, q: .8 }); },
  crit: (s, k, r) => { s.tone({ f: 1480 * r, f2: 980, t: .16, v: .12, w: 'triangle', r: 1 }); s.tone({ f: 2220 * r, f2: 1700, t: .12, v: .07, w: 'square', lp: 5000 }); s.noise({ f: 5500, t: .06, v: .22, q: .7 }); },
  kill: (s, k, r) => { s.noise({ f: 900 * r, f2: 90, t: .3, v: .38, q: .6, w: 'lowpass' }); s.tone({ f: 330 * r, f2: 82, t: .22, v: .16, w: 'triangle' }); s.tone({ f: 880 * r, f2: 1320, t: .12, v: .05, d: .04, r: 1 }); },
  dash: (s, k, r) => { s.noise({ f: 500 * r, f2: 2600 * r, t: .17, v: .5, q: .9, a: .02 }); },
  perfect: (s) => { s.tone({ f: 1318, t: .7, v: .16, r: 1 }); s.tone({ f: 1975, t: .9, v: .12, d: .04, r: 1 }); s.tone({ f: 2637, t: 1, v: .07, d: .08, r: 1 }); s.noise({ f: 7000, f2: 900, t: .5, v: .14, q: 1.4 }); },
  hurt: (s, k, r) => { s.tone({ f: 190 * r, f2: 46, t: .3, v: .6, w: 'sawtooth', lp: 900, lp2: 140 }); s.noise({ f: 2600, f2: 400, t: .16, v: .4, q: .6 }); s.tone({ f: 1250, f2: 820, t: .25, v: .06, w: 'triangle', r: 1 }); },
  shoot: (s, k, r) => { s.tone({ f: 640 * r, f2: 190, t: .16, v: .15, w: 'triangle' }); s.noise({ f: 1500, f2: 500, t: .1, v: .14, q: 1 }); },
  spc: (s, k, r) => { s.tone({ f: 300 * r, f2: 950, t: .14, v: .14, w: 'sawtooth', lp: 2600 }); s.noise({ f: 800, f2: 4200, t: .24, v: .48, q: .8, a: .02 }); },
  boom: (s, k, r) => { s.noise({ f: 1400 * r, f2: 55, t: .55 * k, v: .6 * k, q: .4, w: 'lowpass', r: 1 }); s.tone({ f: 118 * r, f2: 26, t: .5, v: .5 * k }); s.noise({ f: 3800, f2: 900, t: .1, v: .3, q: .5 }); },
  zap: (s, k, r) => { s.noise({ f: 4600 * r, f2: 1700, t: .12, v: .42 * k, q: 2.4 }); s.tone({ f: 1500 * r, f2: 180, t: .1, v: .12 * k, w: 'square', lp: 4200 }); },
  freeze: (s, k, r) => { for (let i = 0; i < 4; i++) s.tone({ f: (1700 + i * 520) * r, f2: 1500 + i * 480, t: .3, v: .05, d: i * .022, w: 'triangle', r: 1 }); s.noise({ f: 6500, t: .1, v: .15, q: 1 }); },
  brazier: (s, k, r) => { s.noise({ f: 260, f2: 2200, t: .5, v: .55, q: .5, a: .03, r: 1 }); s.tone({ f: 98, f2: 40, t: .5, v: .6 }); s.tone({ f: 523 * r, t: .5, v: .07, d: .05, r: 1 }); },
  clang: (s, k, r) => { s.tone({ f: 1150 * r, f2: 1090, t: .2, v: .14, w: 'square', lp: 5200 }); s.tone({ f: 1730 * r, t: .26, v: .1, w: 'triangle', r: 1 }); s.noise({ f: 5200, t: .05, v: .3, q: .8 }); },
  slam: (s, k, r) => { s.tone({ f: 90 * r, f2: 28, t: .4, v: .6 * k }); s.noise({ f: 700, f2: 70, t: .36, v: .5 * k, q: .4, w: 'lowpass', r: 1 }); },
  wind: (s, k, r) => { s.tone({ f: 360 * r, f2: 520 * r, t: .13, v: .09, w: 'triangle' }); },
  warn: (s, k, r) => { s.tone({ f: 880, t: .09, v: .11, w: 'square', lp: 2600 }); s.tone({ f: 880, t: .09, v: .07, d: .12, w: 'square', lp: 2600 }); },
  laser: (s, k, r) => { s.tone({ f: 1700 * r, f2: 130, t: .34, v: .2, w: 'sawtooth', lp: 5200, lp2: 500 }); s.noise({ f: 3200, f2: 600, t: .22, v: .3, q: .8 }); },
  beam: (s) => { s.tone({ f: 128, f2: 122, t: .22, v: .1, w: 'sawtooth', lp: 1400 }); s.tone({ f: 257, t: .2, v: .04, w: 'square', lp: 1800 }); },
  coin: (s, k, r) => { s.tone({ f: 1180 * r, t: .07, v: .05, w: 'triangle' }); s.tone({ f: 1770 * r, t: .13, v: .05, d: .045, w: 'triangle' }); },
  pick: (s) => { [523, 659, 784, 1046].forEach((f, i) => s.tone({ f, t: .5, v: .11, d: i * .06, w: 'triangle', r: 1 })); },
  card: (s, k, r) => { s.noise({ f: 2400 * r, f2: 5000, t: .08, v: .12, q: 1.2 }); s.tone({ f: 620 * r, t: .09, v: .05, w: 'triangle' }); },
  hover: (s, k, r) => { s.tone({ f: 880 * r, t: .04, v: .035, w: 'triangle' }); },
  click: (s) => { s.tone({ f: 660, t: .06, v: .08, w: 'triangle' }); s.tone({ f: 990, t: .1, v: .06, d: .04, w: 'triangle' }); },
  deny: (s) => { s.tone({ f: 210, t: .12, v: .12, w: 'square', lp: 900 }); s.tone({ f: 160, t: .18, v: .12, d: .09, w: 'square', lp: 900 }); },
  door: (s) => { s.noise({ f: 180, f2: 1400, t: .9, v: .3, q: .6, a: .15, r: 1 }); s.tone({ f: 196, f2: 392, t: .8, v: .1, r: 1 }); },
  clear: (s) => { [392, 494, 587, 784, 988].forEach((f, i) => s.tone({ f, t: 1.5, v: .1, d: i * .085, w: 'triangle', r: 1 })); s.tone({ f: 98, t: 1.6, v: .3 }); s.noise({ f: 400, f2: 6000, t: .9, v: .16, q: .5, a: .3 }); },
  heal: (s) => { [659, 880, 1175].forEach((f, i) => s.tone({ f, t: .6, v: .09, d: i * .09, r: 1 })); },
  roar: (s, k, r) => { s.tone({ f: 105 * r, f2: 52, t: 1.1, v: .4, w: 'sawtooth', lp: 900, lp2: 180, a: .08, r: 1 }); s.tone({ f: 111 * r, f2: 49, t: 1.1, v: .33, w: 'sawtooth', lp: 700, lp2: 160, a: .08 }); s.noise({ f: 700, f2: 160, t: 1.1, v: .5, q: .5, a: .08, r: 1 }); },
  bell: (s, k, r) => { [220, 441, 662, 1108, 1490].forEach((f, i) => s.tone({ f: f * r, t: 2.2 / (1 + i * .5), v: .22 / (1 + i * .8), r: 1 })); },
  ultrdy: (s) => { s.noise({ f: 200, f2: 5200, t: .55, v: .3, q: .7, a: .22 }); [392, 587, 784, 1175].forEach((f, i) => { s.tone({ f, t: .7, v: .15, d: .1 + i * .06, w: 'triangle', r: 1 }); s.tone({ f: f * 2, t: .5, v: .05, d: .1 + i * .06, r: 1 }); }); s.tone({ f: 70, f2: 150, t: .45, v: .5, a: .04 }); s.noise({ f: 6000, t: .7, v: .1, q: .5, w: 'highpass', d: .3 }); },
  ultgo: (s) => { s.tone({ f: 110, f2: 880, t: .4, v: .3, w: 'sawtooth', lp: 500, lp2: 6000, a: .05 }); s.noise({ f: 300, f2: 7000, t: .42, v: .3, q: .7, a: .15 }); },
  ultboom: (s) => { s.noise({ f: 5000, f2: 50, t: 1.4, v: .7, q: .3, w: 'lowpass', r: 1 }); s.tone({ f: 150, f2: 24, t: 1, v: .65 }); [523, 784, 1046, 1568].forEach((f, i) => s.tone({ f, t: 1.8, v: .1, d: .05 * i, w: 'triangle', r: 1 })); },
  die: (s) => { [440, 370, 311, 220].forEach((f, i) => s.tone({ f, f2: f * .94, t: 1.3, v: .16, d: i * .22, w: 'triangle', r: 1 })); s.noise({ f: 1800, f2: 80, t: 1.6, v: .3, q: .5, r: 1 }); },
  pot: (s, k, r) => { s.noise({ f: 2700 * r, f2: 900, t: .09, v: .4, q: 1.1 }); s.tone({ f: 940 * r, f2: 420, t: .1, v: .12, w: 'triangle' }); },
  steam: (s, k, r) => { s.noise({ f: 3200 * r, f2: 1400, t: .8, v: .22, q: .5, a: .04 }); },
  step: (s, k, r) => { s.noise({ f: 420 * r, f2: 180, t: .05, v: .1 * k, q: .8, w: 'lowpass' }); },
  cut: (s, k, r) => { s.noise({ f: 5200 * r, f2: 2600, t: .09, v: .16, q: 1.2 }); },
  pan: (s, k, r) => { const f = 690 * r * (k > 1 ? 1.12 : 1); s.noise({ f: 3400, f2: 1200, t: .05, v: .5 * k, q: .7 }); for (const [m, t, v] of [[1, .55, .2], [1.52, .4, .13], [2.31, .3, .09], [3.4, .18, .06]]) s.tone({ f: f * m, f2: f * m * .985, t, v: v * k, w: 'triangle', r: 1 }); s.tone({ f: 170 * r, f2: 60, t: .12, v: .4 * k }); },
  gem: (s, k) => { const P5 = [0, 2, 4, 7, 9], n = Math.min(34, k), f = 523 * Math.pow(2, (P5[n % 5] + 12 * Math.floor(n / 5) * .5) / 12); s.tone({ f: Math.min(3200, f), t: .09, v: .055, w: 'triangle' }); s.tone({ f: Math.min(4800, f * 2), t: .06, v: .018, d: .01 }); },
  lvl: (s) => { [523, 659, 784, 1046, 1318].forEach((f, i) => { s.tone({ f, t: .5, v: .13, d: i * .05, w: 'triangle', r: 1 }); s.tone({ f: f * 2, t: .3, v: .04, d: i * .05, r: 1 }); }); s.noise({ f: 1200, f2: 9000, t: .5, v: .16, q: .6, a: .1 }); },
  streak: (s, k) => { [392, 523, 659, 784].forEach((f, i) => s.tone({ f: f * k, t: .3, v: .12, d: i * .055, w: 'square', lp: 3400, r: 1 })); s.tone({ f: 98 * k, f2: 49, t: .4, v: .4 }); s.noise({ f: 7000, t: .5, v: .12, q: .5, w: 'highpass' }); },
  quack: (s, k, r) => { for (const d of [0, .16]) { s.tone({ f: 620 * r, f2: 330 * r, t: .13, v: .28, d, w: 'sawtooth', lp: 1900 }); s.tone({ f: 930 * r, f2: 520 * r, t: .11, v: .12, d, w: 'square', lp: 2400 }); } },
  bounce: (s, k, r) => { s.tone({ f: 190 * r, f2: 74, t: .2, v: .4, w: 'triangle' }); s.tone({ f: 300 * r, f2: 520 * r, t: .12, v: .08, d: .05 }); },
  chest: (s) => { [659, 988, 1318].forEach((f, i) => s.tone({ f, t: .5, v: .11, d: i * .08, w: 'triangle', r: 1 })); s.noise({ f: 500, f2: 200, t: .16, v: .3, q: .8 }); },
  reel: (s, k, r) => { s.tone({ f: 900 + k * 60, t: .035, v: .06, w: 'square', lp: 4200 }); },
  jack: (s, k) => { const l = [523, 659, 784, 1046, 1318, 1568]; for (let i = 0; i < 4 + k * 2; i++) s.tone({ f: l[i % 6] * (i > 5 ? 2 : 1), t: .4, v: .12, d: i * .07, w: 'square', lp: 4000, r: 1 }); s.tone({ f: 65, t: .8, v: .5 }); s.noise({ f: 8000, t: 1.2, v: .14, q: .4, w: 'highpass' }); },
  evolve: (s) => { s.noise({ f: 300, f2: 8000, t: .7, v: .35, q: .6, a: .35 }); s.tone({ f: 130, f2: 1046, t: .6, v: .22, w: 'sawtooth', lp: 700, lp2: 7000, a: .1 }); [523, 784, 1046, 1318, 1568, 2093].forEach((f, i) => s.tone({ f, t: 1.6, v: .11, d: .55 + i * .05, w: 'triangle', r: 1 })); s.tone({ f: 65, f2: 32, t: 1.2, v: .6, d: .55 }); s.noise({ f: 5000, f2: 80, t: 1.1, v: .5, q: .3, w: 'lowpass', d: .55, r: 1 }); },
  magnet: (s) => { s.tone({ f: 220, f2: 1400, t: .5, v: .16, w: 'triangle', a: .05, r: 1 }); s.noise({ f: 400, f2: 5000, t: .5, v: .2, q: .8, a: .1 }); },
  tick: (s, k, r) => { s.noise({ f: 1500 * r, f2: 500, t: .045, v: .2 * k, q: .8 }); s.tone({ f: 240 * r, f2: 110, t: .05, v: .12 * k, w: 'triangle' }); },
  spawn: (s, k, r) => { s.tone({ f: 70 * r, f2: 180, t: .4, v: .16, w: 'triangle', a: .1 }); s.noise({ f: 240, f2: 900, t: .4, v: .12, q: 1, a: .12 }); }
};
SFX.drum = (s, k, r) => { s.tone({ f: 128 * r, f2: 46, ft: .16, t: .5, v: .75 * k }); s.tone({ f: 210 * r, f2: 90, t: .16, v: .3 * k, w: 'triangle' }); s.noise({ f: 900, f2: 160, t: .2, v: .4 * k, q: .5, w: 'lowpass', r: 1 }); }; SFX.drum.gap = .08;
SFX.wave = (s, k, r) => { s.noise({ f: 320 * r, f2: 1100 * r, ft: 1.3, t: 2.6, v: .2 * k, q: .5, a: 1.1, w: 'lowpass', r: 1 }); s.noise({ f: 2600, f2: 900, t: 2, v: .045 * k, q: .6, a: 1.3 }); }; SFX.wave.gap = .6;
SFX.gull = (s, k, r) => { for (const d of [0, .26, .5]) { s.tone({ f: 1250 * r, f2: 1750 * r, ft: .07, t: .2, v: .045 * k, d, w: 'triangle', r: 1 }); s.tone({ f: 1700 * r, f2: 1050 * r, t: .22, v: .035 * k, d: d + .06, w: 'triangle', r: 1 }); } };
SFX.splash = (s, k, r) => { s.noise({ f: 2400, f2: 300, t: 1.3, v: .55 * k, q: .4, a: .01, r: 1 }); s.tone({ f: 130, f2: 40, t: .6, v: .45 * k }); for (let i = 0; i < 7; i++) s.tone({ f: rand(500, 1500), f2: rand(300, 700), t: .09, v: .05, d: .15 + i * .09 }); };
SFX.type = (s, k, r) => { s.tone({ f: 740 * r, t: .03, v: .018, w: 'triangle' }); }; SFX.type.gap = .05;
SFX.coin.gap = .05; SFX.beam.gap = .17; SFX.wind.gap = .09; SFX.slam.gap = .08; SFX.boom.gap = .06; SFX.spawn.gap = .12; SFX.zap.gap = .05; SFX.kill.gap = .05; SFX.warn.gap = .3; SFX.crit.gap = .06;

/* 음악: 코드 진행 위에 층을 쌓는 방식. 전투 강도에 따라 층이 켜짐 */
const _ = null;
SFX.gem.gap = .028; SFX.pan.gap = .07; SFX.tick.gap = .05; SFX.kill.gap = .055; SFX.boom.gap = .07; SFX.zap.gap = .06; SFX.reel.gap = .02; SFX.magnet.gap = .3; SFX.freeze.gap = Math.max(SFX.freeze.gap || 0, .1); SFX.pop = SFX.tick;
const THEMES = {
  title: {
    bpm: 74, root: 50, swing: 0, ch: [[0, 7, 12, 15], [-4, 3, 8, 15], [-9, 3, 10, 14], [-2, 5, 10, 17]],
    arp: [0, _, 2, _, 3, _, 2, 1, _, 2, _, 3, _, 2, _, 1], arpV: .05, arpW: 'triangle',
    mel: [19, _, _, _, _, _, 17, _, 15, _, _, _, _, _, 12, _, 15, _, _, _, _, _, 14, _, 12, _, _, _, 10, _, _, _, 12, _, _, _, _, _, 14, _, 15, _, _, _, 17, _, _, _, 17, _, _, _, 14, _, _, _, 10, _, _, _, _, _, _, _],
    melW: 'sine', melV: .09, soft: 1, bass: [0, _, _, _, _, _, _, _, 0, _, _, _, _, _, _, _]
  },
  b0: {
    bpm: 124, root: 45, ch: [[0, 7, 12, 16], [5, 9, 12, 17], [-3, 4, 9, 12], [-5, 2, 7, 11]].map(c => c), scaleFix: 1,
    arp: [0, 2, 3, 2, 1, 2, 3, 2, 0, 2, 3, 2, 1, 3, 2, 1], arpV: .045, arpW: 'triangle',
    mel: [16, _, 19, _, 21, _, 19, _, 16, _, _, 14, 12, _, _, _, 17, _, 21, _, 24, _, 21, _, 19, _, _, 17, 16, _, _, _, 12, _, 16, _, 21, _, 19, _, 16, _, 14, _, 12, _, _, _, 14, _, _, _, 11, _, 14, _, 19, _, _, _, _, _, _, _],
    melW: 'triangle', melV: .06,
    bass: [0, _, _, 0, _, _, 12, _, 0, _, _, 0, 7, _, 12, _], kick: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], hat: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1]
  },
  b1: {
    bpm: 132, root: 43, ch: [[0, 7, 10, 15], [-2, 5, 10, 14], [-4, 3, 8, 12], [-5, 2, 7, 11]],
    arp: [0, 3, 2, 3, 1, 3, 2, 3, 0, 3, 2, 3, 1, 2, 3, 2], arpV: .035, arpW: 'square',
    mel: [12, _, _, 15, _, _, 19, _, 17, _, 15, _, 14, _, 15, _, 14, _, _, 17, _, _, 22, _, 19, _, _, _, 17, _, _, _, 15, _, _, 12, _, _, 15, _, 20, _, 19, _, 17, _, 15, _, 14, _, _, _, 11, _, 14, _, 19, _, _, _, _, _, _, _],
    melW: 'square', melV: .032,
    bass: [0, _, 0, _, 12, _, 0, _, 0, _, 0, 7, 12, _, 10, _], kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1], sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1], tick: 1
  },
  b2: {
    bpm: 138, root: 41, ch: [[0, 7, 12, 14], [-4, 3, 8, 15], [3, 7, 10, 15], [-2, 5, 10, 14]],
    arp: [3, 2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 2, 3, 2, 1, 2], arpV: .04, arpW: 'triangle',
    mel: [24, _, _, 22, _, _, 19, _, 15, _, 17, _, 19, _, _, _, 20, _, _, 19, _, _, 15, _, 12, _, _, _, 15, _, _, _, 22, _, _, 19, _, _, 15, _, 19, _, 22, _, 24, _, _, _, 26, _, _, 24, _, _, 22, _, 17, _, _, _, 14, _, _, _],
    melW: 'triangle', melV: .06,
    bass: [0, _, 0, 0, _, 0, _, 0, 0, _, 0, 0, _, 0, 12, 7], kick: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0], sn: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0], hat: [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1]
  },
  boss: {
    bpm: 150, root: 40, ch: [[0, 7, 12, 15], [1, 8, 13, 17], [-2, 5, 10, 13], [0, 7, 11, 16]],
    arp: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 3, 2, 1, 0], arpV: .035, arpW: 'sawtooth',
    mel: [12, _, 12, _, 15, _, 19, _, 18, _, _, 15, _, _, 12, _, 13, _, 13, _, 17, _, 20, _, 19, _, _, 17, _, _, 13, _, 10, _, 10, _, 13, _, 17, _, 22, _, _, 20, _, _, 17, _, 16, _, _, _, 19, _, _, _, 23, _, _, _, 24, _, _, _],
    melW: 'sawtooth', melV: .036, dbl: 1,
    bass: [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 7, 0, 10, 12], kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], hat: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1]
  }
};
/* 제2장, 제3장, 컷신 */
Object.assign(THEMES, {
  b3: { bpm: 122, root: 48, ch: [[0, 7, 12, 16], [-3, 4, 9, 12], [5, 9, 12, 17], [-5, 2, 7, 11]], arp: [0, _, 2, 3, _, 2, 1, _, 0, _, 2, 3, _, 1, 2, _], arpV: .06, arpW: 'triangle', mel: [12, _, 16, _, _, 19, _, 16, _, _, 14, _, 12, _, _, _, 9, _, 12, _, _, 16, _, 14, _, _, 12, _, 9, _, _, _, 17, _, _, 16, _, _, 14, _, 12, _, 14, _, 16, _, _, _, 14, _, 11, _, 14, _, 19, _, _, _, 17, _, 14, _, _, _], melW: 'triangle', melV: .07, bass: [0, _, _, 0, _, _, 7, _, 0, _, 12, _, 7, _, 0, _], kick: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0], sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1] },
  b4: { bpm: 130, root: 38, ch: [[0, 7, 12, 15], [-2, 5, 10, 14], [-4, 3, 8, 12], [-5, 2, 7, 11]], arp: [0, 2, _, 3, 2, _, 1, 2, _, 3, 2, _, 0, 2, 3, 2], arpV: .045, arpW: 'square', mel: [12, _, 12, 14, 15, _, 12, _, 19, _, _, 17, 15, _, 14, _, 14, _, 14, 15, 17, _, 14, _, 10, _, _, 12, 14, _, _, _, 12, _, 12, 14, 15, _, 17, _, 20, _, _, 19, 17, _, 15, _, 14, _, 11, _, 14, _, 17, _, 19, _, _, _, 7, _, 11, _], melW: 'square', melV: .036, bass: [0, _, 0, _, 7, _, 0, _, 0, _, 0, _, 7, _, 12, _], kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0], sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1], hat: [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0] },
  b5: { bpm: 136, root: 40, ch: [[0, 7, 10, 15], [-4, 3, 8, 12], [-7, 0, 5, 8], [-2, 5, 8, 14]], arp: [3, _, 1, 2, _, 3, _, 1, 2, _, 3, _, 1, 2, _, 0], arpV: .05, arpW: 'triangle', mel: [15, _, _, _, 14, _, _, 10, _, _, 12, _, _, _, _, _, 20, _, _, _, 19, _, _, 15, _, _, 12, _, _, _, _, _, 17, _, _, 15, _, _, 12, _, 8, _, _, _, 12, _, _, _, 14, _, _, 17, _, _, 20, _, 22, _, _, _, 14, _, _, _], melW: 'triangle', melV: .06, bass: [0, _, _, 0, 0, _, _, 0, _, _, 0, _, 0, _, 12, _], kick: [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0], sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0], hat: [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1] },
  b6: { bpm: 128, root: 50, ch: [[0, 7, 12, 16], [-5, 2, 7, 11], [-3, 4, 9, 12], [5, 9, 12, 17]], arp: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 2, 1], arpV: .042, arpW: 'triangle', mel: [16, _, _, 14, _, _, 12, _, 14, _, 16, _, 19, _, _, _, 14, _, _, 11, _, _, 7, _, 11, _, 14, _, _, _, _, _, 12, _, _, 11, _, _, 12, _, 16, _, 14, _, 12, _, _, _, 17, _, _, 16, _, _, 14, _, 12, _, _, _, 14, _, _, _], melW: 'triangle', melV: .066, bass: [0, _, 12, _, 0, _, 12, _, 0, _, 12, _, 0, _, 12, 7], kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], hat: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1] },
  b7: { bpm: 142, root: 42, ch: [[0, 7, 12, 15], [0, 7, 10, 14], [-4, 3, 8, 12], [-2, 5, 10, 13]], arp: [0, 0, 3, 0, 0, 2, 0, 0, 3, 0, 0, 2, 0, 1, 2, 3], arpV: .036, arpW: 'sawtooth', mel: [12, _, 12, _, _, 15, _, _, 17, _, _, 15, 12, _, 10, _, 12, _, 12, _, _, 15, _, _, 19, _, _, 17, 15, _, 17, _, 20, _, _, 19, _, _, 15, _, 12, _, 15, _, 19, _, _, _, 17, _, _, 15, _, _, 13, _, 10, _, 13, _, 17, _, _, _], melW: 'square', melV: .034, bass: [0, _, 0, 0, _, 0, 12, _, 0, _, 0, 0, _, 10, 12, _], kick: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0], sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1], hat: [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1], tick: 1 },
  b8: { bpm: 138, root: 45, ch: [[0, 7, 12, 15], [-4, 3, 8, 12], [3, 7, 10, 15], [-2, 5, 10, 14]], arp: [0, 1, 2, 3, 1, 2, 3, 2, 0, 1, 2, 3, 3, 2, 1, 2], arpV: .044, arpW: 'triangle', mel: [12, _, _, 15, _, _, 19, _, _, _, 17, _, 15, _, 14, _, 15, _, _, 12, _, _, 8, _, 12, _, 15, _, _, _, _, _, 19, _, _, 22, _, _, 24, _, _, _, 22, _, 19, _, 15, _, 17, _, _, 14, _, _, 17, _, 22, _, _, _, 26, _, 24, _], melW: 'triangle', melV: .07, bass: [0, _, 0, 0, 12, _, 0, _, 0, _, 0, 0, 12, _, 7, _], kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], sn: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1], hat: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1] },
  boss2: { bpm: 148, root: 38, ch: [[0, 7, 12, 15], [-4, 3, 8, 12], [1, 8, 13, 17], [-5, 2, 7, 11]], arp: [0, 2, 3, 2, 1, 2, 3, 2, 0, 2, 3, 2, 1, 3, 2, 1], arpV: .035, arpW: 'sawtooth', mel: [12, _, _, 15, _, _, 14, _, 12, _, 7, _, _, _, 12, _, 15, _, _, 20, _, _, 19, _, 15, _, 12, _, _, _, _, _, 17, _, _, 20, _, _, 25, _, 24, _, 20, _, 17, _, _, _, 14, _, 11, _, 14, _, 19, _, 23, _, _, _, 19, _, 14, _], melW: 'sawtooth', melV: .036, dbl: 1, bass: [0, _, 0, 0, _, 0, 0, _, 0, 0, _, 0, 7, _, 12, 0], kick: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0], sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], hat: [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1] },
  boss3: { bpm: 158, root: 41, ch: [[0, 7, 12, 15], [3, 10, 15, 19], [-4, 3, 8, 12], [-2, 5, 10, 14]], arp: [0, 1, 2, 3, 0, 1, 2, 3, 3, 2, 1, 0, 1, 2, 3, 2], arpV: .035, arpW: 'sawtooth', mel: [19, _, _, _, 15, _, 12, _, 14, _, 15, _, 17, _, _, _, 22, _, _, _, 19, _, 15, _, 17, _, 19, _, 22, _, _, _, 24, _, _, 20, _, _, 15, _, 12, _, 15, _, 20, _, 19, _, 17, _, _, 14, _, _, 10, _, 14, _, 17, _, 22, _, 26, _], melW: 'sawtooth', melV: .038, dbl: 1, bass: [0, 0, 12, 0, 0, 12, 0, 0, 12, 0, 0, 12, 0, 0, 12, 7], kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1], hat: [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1] },
  cut1: { bpm: 70, root: 50, soft: 1, ch: [[0, 7, 12, 15], [-4, 3, 8, 12], [3, 7, 10, 15], [-2, 5, 10, 14]], arp: [0, _, 1, _, 2, _, 3, _, 2, _, 3, _, 2, _, 1, _], arpV: .06, arpW: 'triangle', mel: [_, _, _, _, 12, _, 14, _, 15, _, _, _, _, _, 19, _, 17, _, _, _, 15, _, _, _, 12, _, _, _, _, _, _, _, _, _, _, _, 15, _, 17, _, 19, _, _, _, 22, _, _, _, 21, _, _, _, 17, _, _, _, 14, _, _, _, _, _, _, _], melW: 'sine', melV: .12, bass: [0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _] },
  cut2: { bpm: 66, root: 45, soft: 1, ch: [[0, 7, 12, 16], [-1, 7, 11, 14], [-3, 4, 9, 12], [5, 9, 12, 17]], arp: [0, _, _, 2, _, _, 3, _, _, 2, _, _, 1, _, _, _], arpV: .07, arpW: 'triangle', mel: [16, _, _, _, _, _, 14, _, 12, _, _, _, 7, _, _, _, 14, _, _, _, _, _, 11, _, 7, _, _, _, _, _, _, _, 12, _, _, _, _, _, 11, _, 12, _, _, _, 16, _, _, _, 17, _, _, _, 16, _, _, _, 14, _, _, _, 12, _, _, _], melW: 'sine', melV: .12, bass: [0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _] },
  cut3: { bpm: 74, root: 48, soft: 1, ch: [[0, 7, 12, 16], [-5, 2, 7, 11], [-3, 4, 9, 12], [5, 9, 12, 17]], arp: [0, 1, 2, 3, 2, 3, 2, 1, 0, 1, 2, 3, 2, 3, 2, 1], arpV: .052, arpW: 'triangle', mel: [19, _, _, _, 16, _, 17, _, 19, _, _, _, 24, _, _, _, 23, _, _, _, 19, _, _, _, 14, _, _, _, 16, _, 17, _, 19, _, _, _, 16, _, _, _, 12, _, 14, _, 16, _, _, _, 17, _, _, _, 16, _, 14, _, 12, _, _, _, 14, _, _, _], melW: 'sine', melV: .13, bass: [0, _, _, _, _, _, 7, _, 12, _, _, _, 7, _, _, _] }
});
const Music = {
  th: null, name: '', step: 0, next: 0, lvl: 0, want: 0, bar: 0,
  start() { if (this.tm) return; this.tm = setInterval(() => this.run(), 50); if (this.name) this.set(this.name, true); },
  set(n, force) { if (this.name === n && !force) return; this.name = n; this.pend = THEMES[n]; if (!this.th) { this.th = this.pend; this.pend = null; } else this.swap = true; },
  level(v) { this.want = v; },
  run() {
    const c = Snd.ctx; if (!c || c.state !== 'running' || !this.th) return;
    if (document.hidden) { this.next = 0; return; }
    if (this.swap) { this.th = this.pend; this.pend = null; this.swap = false; this.step = 0; this.next = c.currentTime + .08; }
    if (this.next < c.currentTime - .3) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .16) {
      this.play(this.step, this.next);
      this.next += 60 / this.th.bpm / 4; this.step = (this.step + 1) % 128;
    }
  },
  play(st, t) {
    const T = this.th, s = Snd, c = s.ctx, d = t - c.currentTime, i = st % 16, bar = Math.floor(st / 16) % 4, ch = T.ch[bar];
    this.lvl += (this.want - this.lvl) * .06;
    const L = this.lvl, hz = n => 440 * Math.pow(2, (T.root + n - 69) / 12), out = s.bgm, sp = 60 / T.bpm / 4;
    // 패드
    if (i === 0) for (let k = 0; k < 3; k++) {
      for (const det of [-1, 1]) {
        const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = hz(ch[k] + 12) * (1 + det * .0028); f.type = 'lowpass'; f.frequency.setValueAtTime(320 + L * 380, t); f.frequency.linearRampToValueAtTime(620 + L * 700, t + sp * 8); f.frequency.linearRampToValueAtTime(320, t + sp * 17);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.038, t + sp * 3); g.gain.setValueAtTime(.038, t + sp * 12); g.gain.linearRampToValueAtTime(0, t + sp * 18);
        o.connect(f); f.connect(g); g.connect(out); g.connect(s.revM); o.start(t); o.stop(t + sp * 18.2);
      }
    }
    const a = T.arp[i];
    if (a !== null && a !== undefined) s.tone({ f: hz(ch[a] + 24), t: sp * 2.2, v: T.arpV * (.75 + .25 * (i % 4 === 0)), w: T.arpW, d, out, lp: 2600, r: i % 4 === 2 });
    const m = T.mel[st % 64];
    if (m !== null && m !== undefined && (L > .35 || T.soft || st >= 64)) { s.tone({ f: hz(m + 12), t: sp * 5, v: T.melV * (.7 + L * .4), w: T.melW, d, out, lp: 3200, a: .012, r: 1 }); if (T.dbl) s.tone({ f: hz(m) * 1.004, t: sp * 4, v: T.melV, w: 'sawtooth', d, out, lp: 1800 }); }
    const b = T.bass[i];
    if (b !== null && b !== undefined && (L > .25 || T.soft)) s.tone({ f: hz(ch[0] % 12 - 12 + b), t: sp * (T.soft ? 7 : 1.7), v: T.soft ? .16 : .2, w: T.soft ? 'sine' : 'sawtooth', lp: 380 + L * 380, lp2: 150, d, out, a: .006 });
    if (L > .3 && T.kick) {
      const dv = Math.min(1, L * 1.2);
      if (T.kick[i]) s.tone({ f: 150, f2: 42, ft: .09, t: .2, v: .5 * dv, d, out });
      if (T.sn[i]) { s.noise({ f: 1900, t: .13, v: .2 * dv, q: .6, d, out }); s.tone({ f: 210, f2: 140, t: .08, v: .14 * dv, w: 'triangle', d, out }); }
      if (T.hat[i]) s.noise({ f: 9000, t: i % 4 === 2 ? .07 : .03, v: .06 * dv, q: .8, w: 'highpass', d, out });
    }
    // 싸움이 뜨거워지면 카우벨과 네 박자 킥이 얹힘
    const H = Music.heat || 0; if (T.kick && L > .5 && H > .25) { const hv = Math.min(1, (H - .25) * 1.8); if (i % 4 === 0) s.tone({ f: 170, f2: 40, ft: .1, t: .22, v: .42 * hv, d, out }); if (i % 4 === 2) s.noise({ f: 8000, t: .09, v: .085 * hv, q: .7, w: 'highpass', d, out }); const cb = [0, _, _, 0, _, _, 1, _, 0, _, 2, _, 1, _, 0, _][i]; if (cb !== null && cb !== undefined) { const f = hz(ch[cb] + 24); s.tone({ f, t: .14, v: .055 * hv, w: 'square', lp: 3600, d, out }); s.tone({ f: f * 1.48, t: .1, v: .04 * hv, w: 'square', lp: 4200, d, out }); } if (H > .55 && m !== null && m !== undefined) { const f2 = hz(m + 12), k2 = Math.min(1, (H - .55) * 3); s.tone({ f: f2, t: .2, v: .06 * k2, w: 'square', lp: 3000, d, out, r: 1 }); s.tone({ f: f2 * 1.48, t: .16, v: .045 * k2, w: 'square', lp: 3600, d, out }); } if (H > .6 && i === 12) s.tone({ f: hz(ch[0] % 12 - 12) * 1.5, f2: hz(ch[0] % 12 - 12) * .5, ft: .3, t: .34, v: .2 * hv, w: 'sine', d, out }); if (i === 0 || i === 6 || i === 10) s.tone({ f: hz(ch[0] % 12 - 12), f2: hz(ch[0] % 12 - 12) * .98, t: .24, v: .17 * hv, w: 'sawtooth', lp: 900, lp2: 180, d, out }); }
    if (T.tick && i % 4 === 0) s.tone({ f: i % 8 ? 1900 : 2500, t: .025, v: .035, w: 'square', d, out, lp: 5000, r: 1 });
    if (st === 0 && L > .5) s.noise({ f: 6000, t: 1.1, v: .1, q: .4, w: 'highpass', d, out });
  }
};
