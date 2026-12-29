'use strict';
/* 점등사 — 공용 도구, 입력, 저장 */
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = t => { t = sat(t); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - Math.pow(1 - sat(t), 3);
const easeIn = t => { t = sat(t); return t * t * t; };
const easeBack = t => { t = sat(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const chance = p => Math.random() < p;
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = (arr, w) => { let s = 0; for (const x of arr) s += w(x); let r = Math.random() * s; for (const x of arr) { r -= w(x); if (r <= 0) return x; } return arr[arr.length - 1]; };
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const angTo = (a, b, m) => a + clamp(angDiff(b, a), -m, m);
const hyp = Math.hypot;
const yawOf = (dx, dz) => Math.atan2(dx, dz);
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const fmtTime = s => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* 전역 게임 상태 */
const G = {
  sim: false,           // true면 그래픽 없이 계산만 (밸런스 테스트용)
  t: 0, rt: 0,          // 게임 시간, 실제 시간
  hs: 0,                // 히트스톱 남은 시간
  slow: 0, slowTo: 1, ts: 1,
  mode: 'title',        // title | play
  modal: null, paused: false,
  shake: 0, kickX: 0, kickZ: 0, zoom: 0,
  light: 0,             // 방이 밝혀진 정도 0~1
  witch: 0,             // 찰나 회피 뒤 나만 빠른 시간
};
const hitstop = t => { if (!G.sim) G.hs = Math.max(G.hs, t); };
const shake = v => { G.shake = Math.min(1.15, G.shake + v); };
const slowmo = (t, to = .25) => { if (G.sim) return; G.slow = Math.max(G.slow, t); G.slowTo = to; };

/* 저장 */
const SAVE_KEY = 'lamplighter.v1';
const Save = {
  d: null,
  def() {
    return {
      shard: 0, up: {}, ch: 0, chap: 0, cleared: {}, weapons: { sword: 1 }, weapon: 'sword', dark: 0, darkMax: 0, clears: 0, runs: 0,
      best: null, kills: 0, clearsBy: {}, seen: {}, tips: {}, bossKills: {}, run: null, ach: {}, cnt: {}, skins: { red: 1 }, skin: 'red', pal: 'cat', pals: { cat: 1 },
      set: { sfx: .8, bgm: .6, shake: window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches ? .2 : 1, quality: 'auto', aim: 'face', keys: null, rumble: true, dmgNum: true }
    };
  },
  load() {
    const d = this.def();
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (s) { Object.assign(d, s); if (s.chap === undefined) { d.chap = s.clears > 0 ? 1 : 0; d.cleared = s.clears > 0 ? { 0: 1 } : {}; } d.set = Object.assign(this.def().set, s.set || {}); d.skins = Object.assign({ red: 1 }, d.skins); }
    } catch (e) { }
    this.d = d;
  },
  write() { if (G.sim) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); } catch (e) { } }
};
Save.load();

/* 입력: 키 배치는 설정에서 바꿀 수 있음 */
const KEYDEF = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  atk: ['Mouse0', 'KeyJ', 'KeyZ'], spc: ['Mouse2', 'KeyK', 'KeyX'], dash: ['Space', 'ShiftLeft', 'KeyC'], ult: ['KeyQ', 'KeyL', 'KeyV']
};
const KEYACT = { up: '위로', down: '아래로', left: '왼쪽으로', right: '오른쪽으로', atk: '공격', spc: '특수 공격', dash: '대시', ult: '점화' };
const keyName = k => ({ Mouse0: '왼쪽 클릭', Mouse1: '휠 클릭', Mouse2: '오른쪽 클릭', Space: 'Space', ShiftLeft: '왼쪽 Shift', ShiftRight: '오른쪽 Shift', ControlLeft: '왼쪽 Ctrl', ControlRight: '오른쪽 Ctrl', AltLeft: '왼쪽 Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', Semicolon: ';', Comma: ',', Period: '.', Slash: '/' }[k] || (k || '').replace(/^Key|^Digit/, '').replace(/^Numpad/, '숫자판 '));
const In = {
  mx: 0, my: 0, nx: 0, ny: 0, keys: {}, atk: false,
  buf: { atk: 0, spc: 0, dash: 0, ult: 0 },
  src: 'mouse',         // mouse | key | touch | pad
  tx: 0, tz: 0,         // 터치 조이스틱
  px: 0, pz: 0, pad: null, pb: [],
  map: {},
  remap() { const k = Object.assign({}, KEYDEF, Save.d.set.keys || {}); this.bind = k; this.map = {}; for (const a in k) for (const c of k[a]) if (c) this.map[c] = a; },
  move() {
    const k = this.keys; let x = (k.right ? 1 : 0) - (k.left ? 1 : 0), z = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    if (this.tx || this.tz) { x = this.tx; z = this.tz; } else if (this.px || this.pz) { x = this.px; z = this.pz; }
    const l = hyp(x, z); if (l > 1) { x /= l; z /= l; } return [x, z];
  },
  // 눌린 키를 코드별로 세서, 같은 동작에 키 두 개를 눌러도 꼬이지 않게 함
  held: {},
  down(code) { const a = this.map[code]; if (!a) return null; this.held[code] = a; this.keys[a] = 1; if (a in this.buf) { this.press(a); if (a === 'atk') this.atk = true; } return a; },
  up(code) { const a = this.held[code]; if (!a) return; delete this.held[code]; for (const c in this.held) if (this.held[c] === a) return; this.keys[a] = 0; if (a === 'atk') this.atk = false; },
  press(n) { this.buf[n] = n === 'dash' ? .2 : n === 'ult' ? .4 : .28; },
  eat(n) { if (this.buf[n] > 0) { this.buf[n] = 0; return true; } return false; },
  tick(dt) { const hold = P.dash > 0; for (const k in this.buf) if (this.buf[k] > 0 && !(hold && k !== 'dash')) this.buf[k] -= dt; },
  clear() { this.keys = {}; this.held = {}; this.atk = false; this.tx = this.tz = this.px = this.pz = 0; for (const k in this.buf) this.buf[k] = 0; },
  // 게임패드
  poll() {
    let g = null; try { for (const q of navigator.getGamepads ? navigator.getGamepads() : []) if (q && q.connected) { g = q; break; } } catch (e) { this.poll = () => { }; return; }
    this.pad = g; if (!g) return; const b = g.buttons.map(q => q.pressed || q.value > .5), was = this.pb; this.pb = b; const hit = i => b[i] && !was[i];
    let x = g.axes[0] || 0, z = g.axes[1] || 0; const l = hyp(x, z); if (l < .28) x = z = 0; else { const k = Math.min(1, (l - .2) / .7) / l; x *= k; z *= k; } if (b[14]) x = -1; if (b[15]) x = 1; if (b[12]) z = -1; if (b[13]) z = 1;
    if (x || z || b.some(v => v)) { if (this.src !== 'pad') { this.src = 'pad'; document.body.classList.remove('touch'); $('touch').hidden = true; } Snd.resume(); }
    if (G.modal) { this.px = this.pz = 0; this.navT = (this.navT || 0) - 1 / 60; const m = Math.abs(x) > .6 || Math.abs(z) > .6; if (m && this.navT <= 0) { UI.nav(Math.abs(x) > Math.abs(z) ? Math.sign(x) : 0, Math.abs(z) >= Math.abs(x) ? Math.sign(z) : 0); this.navT = .2; } if (!m) this.navT = 0; if (hit(0)) { const f = document.activeElement; if (f && f.tagName === 'BUTTON') f.click(); else UI.nav(0, 0); } if (hit(1) || hit(9)) { UI.key && UI.key({ code: 'Escape', preventDefault() { } }); } return; }
    this.px = x; this.pz = z; if (hit(2)) this.press('atk'); this.patk = b[2]; if (hit(3) || hit(1)) this.press('spc'); if (hit(0) || hit(5)) this.press('dash'); if (hit(7) || hit(4) || hit(6)) this.press('ult'); if (hit(9)) UI.pause();
  },
  rumble(s, t) { if (!this.pad || this.src !== 'pad' || !Save.d.set.rumble) return; try { const v = this.pad.vibrationActuator; v && v.playEffect('dual-rumble', { duration: t, strongMagnitude: s, weakMagnitude: s * .7 }); } catch (e) { } }
};
In.remap();

/* 아이콘 (24x24 경로) — DOM과 3D 간판에서 같이 씀 */
const ICON = {
  fire: 'M12 1.5c1.2 4.2 6.8 6.4 6.8 12.6A6.8 6.8 0 0 1 12 21.8a6.8 6.8 0 0 1-6.8-7.7c.2-2.7 1.7-4 2.4-6 1.1.7 1.8 1.700 1.900 2.900C11.300 8.500 12.300 5.300 12 1.500zm.2 11.300c-.7 1.800-2.500 2.500-2.500 4.500a2.500 2.500 0 0 0 5 0c0-1.900-1.900-2.600-2.500-4.500z',
  storm: 'M14.500 1.500 4.500 13.800h6L8.700 22.500 19.500 9.700h-6.300z',
  frost: 'M11 1.500h2v4l2.500-2 1.200 1.600L13 8.100v2.200l2-1.100.7-4.600 2 .3-.4 3.200 3.500-2 1 1.700-3.500 2 3 1.200-.8 1.900-4.300-1.700L14 12l2.200 1.300 4.300-1.700.8 1.900-3 1.200 3.500 2-1 1.700-3.500-2 .4 3.200-2 .3-.7-4.600-2-1.100v2.200l3.700 3-1.200 1.600-2.500-2v4h-2v-4l-2.500 2-1.200-1.600 3.700-3v-2.200l-2 1.100-.7 4.600-2-.3.4-3.200-3.500 2-1-1.700 3.500-2-3-1.200.8-1.900 4.300 1.700L10 12l-2.200-1.300-4.300 1.700-.8-1.900 3-1.200-3.500-2 1-1.700 3.500 2L6.300 4.900l2-.3.7 4.600 2 1.100V8.100l-3.700-3 1.200-1.600 2.500 2z',
  gale: 'M2 8.500h11.500a2 2 0 1 0-2-2.400l-2.300-.5A4.300 4.300 0 1 1 13.500 11H2zm0 4.300h16.200a3.900 3.900 0 1 1-3.800 4.700l2.300-.5a1.500 1.500 0 1 0 1.500-1.800H2zm0 4.300h8.300a3 3 0 1 1-2.900 3.700l2.200-.6a.8.8 0 1 0 .7-.7H2z',
  star: 'M12 1.500l2.600 7.200 7.600.3-6 4.700 2.100 7.300-6.300-4.200-6.300 4.200 2.100-7.300-6-4.700 7.600-.3z',
  relic: 'M7 3h10l5 6.300L12 21.500 2 9.300zm1 2L5.300 8.500h3.500L10.300 5zm5.700 0 1.500 3.500h3.500L16 5zM5.800 10.500 10.300 16l-1.700-5.500zm5 0L12 15.300l1.200-4.800zm4.600 0L13.700 16l4.500-5.500z',
  up: 'M12 2l7.500 8h-4.200v5H8.700v-5H4.500zM8.700 17h6.600v2H8.700zm0 3.200h6.600V22H8.700z',
  heart: 'M12 21.500C5 16 2 12.300 2 8.300A5.200 5.200 0 0 1 7.200 3c2 0 3.700 1 4.800 2.700C13.100 4 14.800 3 16.800 3A5.200 5.200 0 0 1 22 8.300c0 4-3 7.700-10 13.200z',
  coin: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2.300a7.700 7.700 0 1 0 0 15.400 7.700 7.700 0 0 0 0-15.400zM12 6.500l4 5.500-4 5.500L8 12z',
  shard: 'M12 1.500l3 7.500 7.500 3-7.500 3-3 7.500-3-7.500-7.500-3 7.500-3z',
  shop: 'M4 8h16l-1.300 13.500H5.300zm4.500-1.300a3.500 3.500 0 0 1 7 0V8h-2V6.700a1.500 1.500 0 0 0-3 0V8h-2z',
  spring: 'M12 1.500c4 5.300 7 8.800 7 12.800a7 7 0 0 1-14 0c0-4 3-7.500 7-12.800zM8.300 14a3.800 3.800 0 0 0 3.500 4v-1.800A2.200 2.200 0 0 1 10 14z',
  altar: 'M12 2c2 2.500 3 4 3 5.500a3 3 0 0 1-6 0C9 6 10 4.500 12 2zM5 12h14v2.500h-2V19h2.500v3h-15v-3H7v-4.500H5z',
  boss: 'M2.500 6l5 4.500L12 3l4.500 7.500 5-4.500-2 13h-15zM5 20.500h14V22H5z',
  elite: 'M12 6c4 0 6.500 2.800 6.500 6.500 0 2.500-1.200 4.200-3 5.200V21h-7v-3.300c-1.800-1-3-2.700-3-5.200C5.500 8.800 8 6 12 6zM9.300 11.500a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zm5.400 0a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM2 2c.5 3 2 4.800 4.700 5.300L5 9.500C2.300 8.500 1 5.500 2 2zm20 0c-.5 3-2 4.800-4.700 5.300L19 9.500c2.700-1 4-4 3-7.500z',
  atk: 'M20.500 2 22 3.500 11.500 15.800l1.700 1.700-1.600 1.600-2-2L5.300 21.500 2.500 18.700l4.400-4.300-2-2 1.600-1.600 1.700 1.700z',
  spc: 'M3 13l8-2-3-8 6 7 7-3-6 6 5 8-7.500-5L7 21l1-6.500z',
  dash: 'M9 5l9 7-9 7v-4.500H2v-5h7zM19 5h3v14h-3z',
  ult: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 4c-3 3.500-4.500 5-4.500 7.500a4.500 4.500 0 0 0 9 0C16.500 11 15 9.500 12 6z',
  sword: 'M20.500 2 22 3.500 11.500 15.800l1.700 1.700-1.600 1.600-2-2L5.300 21.500 2.500 18.700l4.400-4.300-2-2 1.600-1.600 1.700 1.700z',
  hammer: 'M7 2h10l2 7H5zM10.500 9h3l.8 13H9.700zM4 9.500h16V12H4z',
  needle: 'M4 2l7 15 1-4.500zM20 2l-7 15-1-4.500zM10.500 17.500h3l-1.500 4.500z',
  rocket: 'M12 1.500c3 2.500 4 5.500 4 9l3 3.500v4l-4-2H9l-4 2v-4l3-3.500c0-3.500 1-6.500 4-9zM12 7a1.800 1.800 0 1 0 0 3.600A1.800 1.800 0 0 0 12 7zM9.500 17.500h5L12 22.500z',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10zm2.300 0h5.400V7a2.700 2.700 0 0 0-5.400 0z',
  next: 'M12 2l8 9h-5v11H9V11H4z',
  coat: 'M8.500 2 12 4.500 15.500 2 22 6l-2.500 5-2-1V22h-11V10l-2 1L2 6z',
  medal: 'M7 1.500h3.500L12 5l1.500-3.500H17l-2.600 6.200a7.200 7.200 0 1 1-4.800 0zM12 10.500l1.200 2.600 2.800.3-2.100 1.900.6 2.800-2.500-1.400-2.500 1.400.6-2.800L8 13.400l2.800-.3z',
  skull: 'M12 2a9 9 0 0 1 9 9c0 3-1.300 5.200-3.500 6.600V22h-11v-4.400C4.300 16.200 3 14 3 11a9 9 0 0 1 9-9zM8.500 9.500a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zm7 0a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400z'
};
const svg = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n] || ICON.relic}"/></svg>`;
const EL = {
  fire: { n: '화염', c: '#ff7a33', h: 0xff7a33 },
  storm: { n: '번개', c: '#ffe04d', h: 0xffe04d },
  frost: { n: '서리', c: '#74d4ff', h: 0x74d4ff },
  gale: { n: '바람', c: '#6ff0b0', h: 0x6ff0b0 },
  star: { n: '별빛', c: '#ff9ae0', h: 0xff9ae0 },
  none: { n: '유물', c: '#f1e4c8', h: 0xf1e4c8 }
};
