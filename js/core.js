// Neon Attic Arcade: shared engine (screen, input, touch controls, font, sprites, audio, saves).
'use strict';
const NA = (window.NA = {});
NA.VERSION = '1.2.0';
NA.H = 180;
NA.W = 320;
NA.frame = 0;

// ---------------------------------------------------------------- screen
const cv = document.getElementById('screen');
const ctx = cv.getContext('2d');
NA.ctx = ctx;
NA.canvas = cv;

function resize() {
  const wrap = document.getElementById('wrap');
  const w = wrap.clientWidth, h = wrap.clientHeight;
  document.body.classList.toggle('portrait', h > w * 1.05);
  let lw = Math.round((NA.H * w) / h);
  lw = Math.max(256, Math.min(400, lw));
  if (lw % 2) lw++;
  NA.W = lw;
  cv.width = lw;
  cv.height = NA.H;
  const scale = Math.min(w / lw, h / NA.H);
  cv.style.width = Math.floor(lw * scale) + 'px';
  cv.style.height = Math.floor(NA.H * scale) + 'px';
  ctx.imageSmoothingEnabled = false;
  if (NA.screen && NA.screen.resize) NA.screen.resize();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

// ---------------------------------------------------------------- rng / utils
NA.rng = function (seed) {
  let s = seed >>> 0 || 1;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
};
NA.hash = function (x, y, z) {
  let h = (x * 374761393 + y * 668265263 + (z || 0) * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
NA.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------- saves
const SAVE_KEY = 'neonattic.v1';
NA.save = (function () {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) { d = {}; }
  d.settings = Object.assign({ music: true, sfx: true }, d.settings || {});
  return d;
})();
NA.persist = function () {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(NA.save)); } catch (e) {}
};

// ---------------------------------------------------------------- font (3x5 pixel glyphs)
const GLYPHS = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100110101010', 7: '111001010010010',
  8: '010101010101010', 9: '010101011001110',
  '.': '000000000000010', ',': '000000000010100', '!': '010010010000010', '?': '110001010000010',
  ':': '000010000010000', '-': '000000111000000', '+': '000010111010000', '/': '001001010100100',
  "'": '010010000000000', '(': '001010010010001', ')': '100010010010100', '%': '101001010100101',
  '>': '100010001010100', '<': '001010100010001', '=': '000111000111000', '&': '010101010101011',
  '*': '000101010101000', '#': '000101111111010', ' ': '000000000000000',
};
NA.textWidth = (s, sc) => (sc || 1) * (String(s).length * 4 - 1);
NA.text = function (c, str, x, y, color, opts) {
  opts = opts || {};
  const sc = opts.scale || 1;
  str = String(str).toUpperCase();
  const w = NA.textWidth(str, sc);
  if (opts.align === 'center') x -= Math.floor(w / 2);
  else if (opts.align === 'right') x -= w;
  x = Math.round(x); y = Math.round(y);
  const draw = (ox, oy, col) => {
    c.fillStyle = col;
    for (let i = 0; i < str.length; i++) {
      const g = GLYPHS[str[i]] || GLYPHS['?'];
      for (let p = 0; p < 15; p++) {
        if (g.charCodeAt(p) === 49) c.fillRect(ox + i * 4 * sc + (p % 3) * sc, oy + ((p / 3) | 0) * sc, sc, sc);
      }
    }
  };
  if (opts.shadow) draw(x + sc, y + sc, opts.shadow);
  draw(x, y, color);
  return w;
};

// ---------------------------------------------------------------- sprites from strings
// rows: array of strings; pal: {char: '#rrggbb'}; '.' is transparent
NA.sprite = function (rows, pal) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++)
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch === '.' || ch === ' ' || !pal[ch]) continue;
      g.fillStyle = pal[ch];
      g.fillRect(x, y, 1, 1);
    }
  return c;
};
NA.flip = function (img) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d');
  g.translate(img.width, 0); g.scale(-1, 1); g.drawImage(img, 0, 0);
  return c;
};
NA.canvas2 = function (w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
};

// ---------------------------------------------------------------- input
const BTNS = ['left', 'right', 'up', 'down', 'a', 'b', 'start'];
const input = (NA.input = {
  held: {}, pressed: {}, released: {}, taps: [], touchMode: false,
  stick: null, controls: false, padHint: null,
});
const kbHeld = {};
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down', KeyZ: 'a', Space: 'a', KeyK: 'a', KeyX: 'b', ShiftLeft: 'b',
  KeyJ: 'b', Enter: 'start', Escape: 'start', KeyP: 'start',
};
window.addEventListener('keydown', (e) => {
  NA.unlockAudio();
  const b = KEYMAP[e.code];
  if (b) { kbHeld[b] = true; e.preventDefault(); input.touchMode = false; }
});
window.addEventListener('keyup', (e) => { const b = KEYMAP[e.code]; if (b) kbHeld[b] = false; });
window.addEventListener('blur', () => { for (const k in kbHeld) kbHeld[k] = false; touches.clear(); });

// touch: map logical coords
const touches = new Map();
function toLogical(t) {
  const r = cv.getBoundingClientRect();
  return { x: ((t.clientX - r.left) / r.width) * NA.W, y: ((t.clientY - r.top) / r.height) * NA.H };
}
NA.btnPos = function () {
  return { a: { x: NA.W - 30, y: NA.H - 42, r: 17 }, b: { x: NA.W - 70, y: NA.H - 26, r: 14 }, start: { x: NA.W - 16, y: 14, r: 10 } };
};
function classify(p) {
  if (!input.controls) return { kind: 'tap' };
  const bp = NA.btnPos();
  if (p.y < 30 && p.x > NA.W - 34) return { kind: 'btn', btn: 'start' };
  if (p.x < NA.W * 0.45) return { kind: 'stick', ax: p.x, ay: p.y };
  const da = Math.hypot(p.x - bp.a.x, p.y - bp.a.y), db = Math.hypot(p.x - bp.b.x, p.y - bp.b.y);
  return { kind: 'btn', btn: da * 0.85 < db ? 'a' : 'b' };
}
function onTouch(e) {
  e.preventDefault();
  input.touchMode = true;
  for (const t of e.changedTouches) {
    const p = toLogical(t);
    if (e.type === 'touchstart') {
      const c = classify(p);
      c.sx = p.x; c.sy = p.y; c.x = p.x; c.y = p.y; c.t = performance.now();
      touches.set(t.identifier, c);
    } else if (e.type === 'touchmove') {
      const c = touches.get(t.identifier);
      if (!c) continue;
      c.x = p.x; c.y = p.y;
      if (c.kind === 'stick') {
        const dx = c.x - c.ax, dy = c.y - c.ay, d = Math.hypot(dx, dy), max = 20;
        if (d > max) { c.ax = c.x - (dx / d) * max; c.ay = c.y - (dy / d) * max; }
      } else if (c.kind === 'btn' && c.btn !== 'start' && input.controls) {
        const n = classify(p);
        if (n.kind === 'btn' && n.btn !== 'start') c.btn = n.btn;
      }
    } else {
      const c = touches.get(t.identifier);
      if (c && c.kind === 'tap' && Math.hypot(c.x - c.sx, c.y - c.sy) < 12) input.taps.push({ x: c.x, y: c.y });
      if (c && c.kind === 'tap' && Math.abs(c.x - c.sx) > 30 && Math.abs(c.x - c.sx) > Math.abs(c.y - c.sy))
        input.swipe = c.x > c.sx ? 1 : -1;
      touches.delete(t.identifier);
    }
  }
  if (e.type === 'touchend') NA.unlockAudio();
}
['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach((n) =>
  document.addEventListener(n, onTouch, { passive: false }));
// mouse = taps (desktop testing)
cv.addEventListener('mousedown', (e) => {
  NA.unlockAudio();
  const p = toLogical(e);
  if (!input.controls) input.taps.push(p);
});

const prevHeld = {};
input.update = function () {
  const h = {};
  for (const b of BTNS) h[b] = !!kbHeld[b];
  input.stick = null;
  for (const c of touches.values()) {
    if (c.kind === 'btn') h[c.btn] = true;
    else if (c.kind === 'stick') {
      const dx = c.x - c.ax, dy = c.y - c.ay;
      if (dx < -5) h.left = true;
      if (dx > 5) h.right = true;
      if (dy > 9 && Math.abs(dy) > Math.abs(dx) * 0.7) h.down = true;
      if (dy < -11 && Math.abs(dy) > Math.abs(dx) * 0.7) h.up = true;
      input.stick = c;
    }
  }
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const gp of pads) {
    if (!gp) continue;
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, bt = (i) => gp.buttons[i] && gp.buttons[i].pressed;
    if (ax < -0.4 || bt(14)) h.left = true;
    if (ax > 0.4 || bt(15)) h.right = true;
    if (ay < -0.5 || bt(12)) h.up = true;
    if (ay > 0.5 || bt(13)) h.down = true;
    if (bt(0)) h.a = true;
    if (bt(1) || bt(2)) h.b = true;
    if (bt(9)) h.start = true;
  }
  for (const b of BTNS) {
    input.pressed[b] = h[b] && !prevHeld[b];
    input.released[b] = !h[b] && prevHeld[b];
    input.held[b] = h[b];
    prevHeld[b] = h[b];
  }
};
input.endFrame = function () { input.taps.length = 0; input.swipe = 0; };
input.clearTouches = function () { touches.clear(); };
// a tap inside rect?
NA.tapIn = function (x, y, w, h) {
  for (const t of input.taps) if (t.x >= x && t.x < x + w && t.y >= y && t.y < y + h) return true;
  return false;
};

NA.drawControls = function (c) {
  if (!input.touchMode || !input.controls) return;
  const bp = NA.btnPos();
  c.save();
  const ring = (x, y, r, fill, label, on) => {
    c.globalAlpha = on ? 0.55 : 0.28;
    c.fillStyle = fill;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.globalAlpha = on ? 0.9 : 0.5;
    c.strokeStyle = '#fff'; c.lineWidth = 1;
    c.beginPath(); c.arc(x, y, r - 0.5, 0, 7); c.stroke();
    c.globalAlpha = 0.85;
    NA.text(c, label, x + 1, y - 2, '#fff', { align: 'center' });
  };
  ring(bp.a.x, bp.a.y, bp.a.r, '#ff3d7f', 'A', input.held.a);
  ring(bp.b.x, bp.b.y, bp.b.r, '#2ec4ff', 'B', input.held.b);
  // pause
  c.globalAlpha = 0.45; c.fillStyle = '#000';
  c.fillRect(bp.start.x - 8, bp.start.y - 7, 16, 14);
  c.globalAlpha = 0.85; c.fillStyle = '#fff';
  c.fillRect(bp.start.x - 4, bp.start.y - 4, 2, 8); c.fillRect(bp.start.x + 2, bp.start.y - 4, 2, 8);
  // stick
  const s = input.stick;
  const ax = s ? s.ax : 40, ay = s ? s.ay : NA.H - 38;
  c.globalAlpha = s ? 0.35 : 0.2; c.fillStyle = '#000';
  c.beginPath(); c.arc(ax, ay, 22, 0, 7); c.fill();
  c.globalAlpha = s ? 0.7 : 0.35; c.strokeStyle = '#fff';
  c.beginPath(); c.arc(ax, ay, 21.5, 0, 7); c.stroke();
  // dpad arrows
  c.fillStyle = '#fff';
  const arrow = (dx, dy, on) => {
    c.globalAlpha = on ? 0.95 : s ? 0.45 : 0.3;
    const x = ax + dx * 14, y = ay + dy * 14;
    c.beginPath();
    if (dx) { c.moveTo(x + dx * 4, y); c.lineTo(x - dx * 2, y - 4); c.lineTo(x - dx * 2, y + 4); }
    else { c.moveTo(x, y + dy * 4); c.lineTo(x - 4, y - dy * 2); c.lineTo(x + 4, y - dy * 2); }
    c.fill();
  };
  arrow(-1, 0, input.held.left); arrow(1, 0, input.held.right); arrow(0, -1, input.held.up); arrow(0, 1, input.held.down);
  if (s) {
    c.globalAlpha = 0.75; c.fillStyle = '#fff';
    c.beginPath(); c.arc(s.x, s.y, 7, 0, 7); c.fill();
  }
  c.restore();
};

// ---------------------------------------------------------------- audio
const AU = (NA.audio = { ctx: null });
let noiseBuf = null, pulseWaves = {};
NA.unlockAudio = function () {
  try {
    if (!AU.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      AU.ctx = new AC();
      AU.master = AU.ctx.createGain(); AU.master.gain.value = 0.8; AU.master.connect(AU.ctx.destination);
      AU.musicBus = AU.ctx.createGain(); AU.musicBus.gain.value = NA.save.settings.music ? 0.5 : 0; AU.musicBus.connect(AU.master);
      AU.sfxBus = AU.ctx.createGain(); AU.sfxBus.gain.value = NA.save.settings.sfx ? 0.7 : 0; AU.sfxBus.connect(AU.master);
      const len = AU.ctx.sampleRate;
      noiseBuf = AU.ctx.createBuffer(1, len, AU.ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      for (const duty of [0.125, 0.25, 0.5]) {
        const n = 64, re = new Float32Array(n), im = new Float32Array(n);
        for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
        pulseWaves[duty] = AU.ctx.createPeriodicWave(re, im);
      }
      // play a silent buffer to fully unlock iOS
      const b = AU.ctx.createBuffer(1, 1, 22050), s = AU.ctx.createBufferSource();
      s.buffer = b; s.connect(AU.ctx.destination); s.start(0);
      if (pendingSong) { const p = pendingSong; pendingSong = null; NA.playMusic(p); }
    }
    if (AU.ctx.state !== 'running') AU.ctx.resume();
  } catch (e) {}
};
document.addEventListener('visibilitychange', () => {
  if (!AU.ctx) return;
  if (document.hidden) AU.ctx.suspend(); else AU.ctx.resume();
});
NA.setMusicOn = function (on) {
  NA.save.settings.music = on; NA.persist();
  if (AU.musicBus) AU.musicBus.gain.value = on ? 0.5 : 0;
};
NA.setSfxOn = function (on) {
  NA.save.settings.sfx = on; NA.persist();
  if (AU.sfxBus) AU.sfxBus.gain.value = on ? 0.7 : 0;
};
const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteFreq(tok) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(tok);
  if (!m) return 0;
  let n = NOTE_IDX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (n - 69) / 12);
}
NA.noteFreq = noteFreq;
function makeOsc(kind, t) {
  const o = AU.ctx.createOscillator();
  if (kind === 'pulse' || kind === 'pulse25') o.setPeriodicWave(pulseWaves[0.25]);
  else if (kind === 'pulse12') o.setPeriodicWave(pulseWaves[0.125]);
  else if (kind === 'square') o.setPeriodicWave(pulseWaves[0.5]);
  else o.type = kind; // triangle, sawtooth, sine
  return o;
}
function playNoise(bus, t, dur, vol, hp, lp) {
  const s = AU.ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = AU.ctx.createBiquadFilter();
  f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || lp || 8000;
  const g = AU.ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function playTone(bus, kind, t, dur, f0, f1, vol, decay) {
  const o = makeOsc(kind, t), g = AU.ctx.createGain();
  o.frequency.setValueAtTime(f0, t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.005);
  if (decay) g.gain.linearRampToValueAtTime(vol * decay, t + Math.min(dur, 0.12));
  g.gain.setValueAtTime(vol * (decay || 1), t + Math.max(0.01, dur - 0.03));
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus);
  o.start(t); o.stop(t + dur + 0.02);
}
// sound effects: list of parts {w,f:[from,to],d,v,t} or {n:1,d,v,hp,lp,t}
const SFX = {
  jump: [{ w: 'pulse', f: [260, 620], d: 0.13, v: 0.22 }],
  bigjump: [{ w: 'pulse', f: [200, 900], d: 0.28, v: 0.22 }],
  gem: [{ w: 'square', f: [1046, 1046], d: 0.05, v: 0.14 }, { w: 'square', f: [1568, 1568], d: 0.16, v: 0.14, t: 0.05 }],
  stomp: [{ w: 'square', f: [420, 90], d: 0.13, v: 0.22 }, { n: 1, d: 0.09, v: 0.25, lp: 1800 }],
  hurt: [{ w: 'sawtooth', f: [520, 70], d: 0.4, v: 0.18 }, { n: 1, d: 0.2, v: 0.15, lp: 900 }],
  bump: [{ w: 'triangle', f: [180, 120], d: 0.08, v: 0.3 }],
  block: [{ w: 'square', f: [523, 523], d: 0.06, v: 0.14 }, { w: 'square', f: [784, 784], d: 0.06, v: 0.14, t: 0.06 }, { w: 'square', f: [1046, 1046], d: 0.12, v: 0.14, t: 0.12 }],
  power: [0, 1, 2, 3, 4, 5].map((i) => ({ w: 'pulse', f: [392 * Math.pow(1.26, i), 392 * Math.pow(1.26, i)], d: 0.07, v: 0.16, t: i * 0.06 })),
  shard: [0, 1, 2, 3].map((i) => ({ w: 'pulse12', f: [1318 * Math.pow(1.19, i), 1318 * Math.pow(1.19, i)], d: 0.12, v: 0.14, t: i * 0.07 })),
  heart: [{ w: 'triangle', f: [660, 660], d: 0.08, v: 0.3 }, { w: 'triangle', f: [880, 880], d: 0.16, v: 0.3, t: 0.08 }],
  spring: [{ w: 'triangle', f: [150, 700], d: 0.25, v: 0.35 }],
  ember: [{ w: 'square', f: [900, 300], d: 0.08, v: 0.12 }, { n: 1, d: 0.06, v: 0.1, hp: 3000 }],
  fizz: [{ n: 1, d: 0.15, v: 0.15, hp: 2000 }],
  check: [{ w: 'pulse', f: [659, 659], d: 0.08, v: 0.16 }, { w: 'pulse', f: [988, 988], d: 0.2, v: 0.16, t: 0.08 }],
  crumble: [{ n: 1, d: 0.25, v: 0.2, lp: 700 }],
  select: [{ w: 'square', f: [880, 880], d: 0.05, v: 0.12 }],
  confirm: [{ w: 'square', f: [660, 660], d: 0.06, v: 0.14 }, { w: 'square', f: [1320, 1320], d: 0.12, v: 0.14, t: 0.06 }],
  pause: [{ w: 'square', f: [1200, 1200], d: 0.05, v: 0.12 }, { w: 'square', f: [800, 800], d: 0.08, v: 0.12, t: 0.06 }],
  boom: [{ n: 1, d: 0.5, v: 0.35, lp: 1200 }, { w: 'triangle', f: [200, 40], d: 0.4, v: 0.3 }],
  shoot: [{ w: 'pulse12', f: [1400, 500], d: 0.07, v: 0.09 }],
  pop: [{ w: 'square', f: [300, 1200], d: 0.06, v: 0.12 }],
};
NA.SFX = SFX;
const sfxLast = {};
NA.sfx = function (name) {
  if (!AU.ctx || !NA.save.settings.sfx) return;
  const now = AU.ctx.currentTime;
  if (sfxLast[name] && now - sfxLast[name] < 0.03) return;
  sfxLast[name] = now;
  for (const p of SFX[name] || []) {
    const t = now + (p.t || 0);
    if (p.n) playNoise(AU.sfxBus, t, p.d, p.v, p.hp, p.lp);
    else playTone(AU.sfxBus, p.w, t, p.d, p.f[0], p.f[1], p.v);
  }
};

// music: song = {bpm, loop, tracks:[{inst, vol, notes:'C4 - . E4 |...'}]}
let curSong = null, pendingSong = null, schedTimer = null;
function parseTrack(str) {
  const toks = str.replace(/\|/g, ' ').trim().split(/\s+/);
  const ev = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === '-' || t === '.') continue;
    let len = 1;
    while (i + len < toks.length && toks[i + len] === '-') len++;
    ev.push({ step: i, tok: t, len });
  }
  return { len: toks.length, ev };
}
NA.playMusic = function (song) {
  if (curSong && curSong.src === song) return;
  NA.stopMusic();
  if (!song) return;
  if (!AU.ctx) { pendingSong = song; return; }
  const parsed = song.tracks.map((tr) => Object.assign({}, tr, parseTrack(tr.notes)));
  const total = Math.max(...parsed.map((p) => p.len));
  curSong = { src: song, parsed, total, step: 0, next: AU.ctx.currentTime + 0.08, stepDur: 60 / song.bpm / 4, gain: AU.ctx.createGain() };
  curSong.gain.connect(AU.musicBus);
  const s = curSong;
  const tick = () => {
    if (curSong !== s) return;
    while (s.next < AU.ctx.currentTime + 0.15) {
      if (s.step >= s.total) {
        if (song.loop === false) { if (song.onEnd) setTimeout(song.onEnd, 300); curSong = null; return; }
        s.step = 0;
      }
      for (const tr of s.parsed) {
        const local = song.loop === false ? s.step : s.step % tr.len;
        if (song.loop === false && s.step >= tr.len) continue;
        for (const e of tr.ev) {
          if (e.step !== local) continue;
          const dur = e.len * s.stepDur;
          if (tr.inst === 'drums') {
            if (e.tok === 'k') playTone(s.gain, 'triangle', s.next, 0.12, 160, 40, tr.vol * 1.6);
            else if (e.tok === 's') playNoise(s.gain, s.next, 0.12, tr.vol * 0.8, 1200);
            else if (e.tok === 'h') playNoise(s.gain, s.next, 0.04, tr.vol * 0.4, 7000);
          } else {
            const f = noteFreq(e.tok);
            if (f) playTone(s.gain, tr.inst, s.next, dur * (tr.gate || 0.92), f, f, tr.vol, tr.decay || 0.7);
          }
        }
      }
      s.step++;
      s.next += s.stepDur;
    }
  };
  tick();
  schedTimer = setInterval(tick, 30);
};
NA.stopMusic = function () {
  pendingSong = null;
  if (schedTimer) clearInterval(schedTimer);
  schedTimer = null;
  if (curSong) {
    const g = curSong.gain;
    try { g.gain.setTargetAtTime(0, AU.ctx.currentTime, 0.03); setTimeout(() => g.disconnect(), 400); } catch (e) {}
  }
  curSong = null;
};
// helpers for composing
NA.mus = {
  arp(chords, pattern, octaveNotes) {
    // chords: array of arrays of note names; pattern: indices per 16 steps
    return chords.map((ch) => pattern.map((i) => (i < 0 ? '.' : ch[i % ch.length])).join(' ')).join(' | ');
  },
  bass(roots) {
    // roots: [[root, fifth, approach], ...] per bar
    return roots.map(([r, f, a]) => `${r} - . ${r} ${f} - . ${f} ${r} - . ${r} ${f} - ${a} -`).join(' | ');
  },
};

// ---------------------------------------------------------------- screens & loop
NA.setScreen = function (s, arg) {
  if (NA.screen && NA.screen.exit) NA.screen.exit();
  NA.screen = s;
  input.controls = false;
  input.clearTouches();
  if (s.enter) s.enter(arg);
};
let last = performance.now(), acc = 0;
const STEP = 1000 / 60;
function loop(now) {
  requestAnimationFrame(loop);
  if (NA._paused) { last = now; return; }
  let dt = now - last;
  last = now;
  if (dt > 250) dt = STEP;
  acc += dt;
  let n = 0;
  while (acc >= STEP && n < 4) {
    input.update();
    if (NA.screen && NA.screen.update) NA.screen.update();
    input.endFrame();
    NA.frame++;
    acc -= STEP;
    n++;
  }
  if (n === 4) acc = 0;
  if (n > 0 && NA.screen && NA.screen.draw) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    NA.screen.draw(ctx);
    NA.drawControls(ctx);
  }
}
NA.start = function (first) {
  resize();
  NA.setScreen(first);
  requestAnimationFrame((t) => { last = t; loop(t); });
};
NA.games = [];
NA.registerGame = (g) => NA.games.push(g);

// test hook: step the simulation without rAF
NA._step = function (frames) {
  for (let i = 0; i < frames; i++) {
    input.update();
    if (NA.screen.update) NA.screen.update();
    input.endFrame();
    NA.frame++;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  NA.screen.draw(ctx);
  NA.drawControls(ctx);
};
NA._kb = kbHeld;
