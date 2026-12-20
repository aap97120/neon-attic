// Comet Courier: an original side-scrolling space shooter. A tiny mail ship
// fights through space swarms to deliver the post. Auto-fire; A or B drops a Stamp Bomb.
'use strict';
(function () {
  const S = NA.sprite, K = '#0a0716';
  // ------------------------------------------------------------------ art
  const ship = [0, 1].map((f) => S([
    '..kkk...........',
    '.kwwbk..........',
    '.kwbbbkk........',
    'kkkbbbbbkkkk....',
    (f ? 'oy' : 'yo') + 'kbbbbbbbbccck..',
    (f ? 'yo' : 'oy') + 'kbbrrbbbbcCck..',
    'kkkbbbbbbbbbbbk.',
    '.kwbbbkkkkkkkk..',
    '.kwwbk..........',
    '..kkk...........',
  ], { k: K, w: '#e8e8ff', b: '#4a8aff', r: '#ff4a6a', c: '#9ef0ff', C: '#ffffff', y: '#ffd23f', o: '#ff8a3d' }));
  const gnat = [0, 1].map((f) => S(f ? [
    '....kkk....',
    '..kkgggkk..',
    '.kggwegggk.',
    'kggggggggk.',
    '.kggggggk..',
    '..kkkkkk...',
    '...mmm.....',
  ] : [
    '..m........',
    '...mkkk....',
    '.kkgggggkk.',
    'kggwegggggk',
    '.kggggggk..',
    '..kkkkkk...',
    '...........',
  ], { k: K, g: '#5ad86a', w: '#fff', e: K, m: '#c8a0ff' }));
  const gnatR = gnat.map((im) => { const [c, g] = NA.canvas2(im.width, im.height); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ff4a6a80'; g.fillRect(0, 0, c.width, c.height); return c; });
  const diver = S([
    '......kkkk.',
    '....kkrrrrk',
    '..kkrrwerrk',
    'kkrrrrrrrk.',
    '..kkrrrrrrk',
    '....kkrrrrk',
    '......kkkk.',
  ], { k: K, r: '#ff6a3a', w: '#fff', e: K });
  const pod = S([
    '...kkkkkk...',
    '..kppppppk..',
    '.kpPPppppPk.',
    'kpppkkkkpppk',
    'kppkwwwekppk',
    'kppkwwwekppk',
    'kpppkkkkpppk',
    '.kpPppppPpk.',
    '..kppppppk..',
    '...kkkkkk...',
  ], { k: K, p: '#a86af0', P: '#e0c0ff', w: '#ffd23f', e: '#ff4a6a' });
  const mine = [0, 1].map((f) => S([
    '...k...',
    '..kmk..',
    '.kmmmk.',
    'kmm' + (f ? 'r' : 'R') + 'mmk',
    '.kmmmk.',
    '..kmk..',
    '...k...',
  ], { k: K, m: '#8a8aa0', r: '#ff4a6a', R: '#ffd0d0' }));
  function rockImg(r, seed) {
    const n = r * 2 + 2, [c, g] = NA.canvas2(n, n), rnd = NA.rng(seed);
    const pts = [];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, rr = r * (0.75 + rnd() * 0.25); pts.push([n / 2 + Math.cos(a) * rr, n / 2 + Math.sin(a) * rr]); }
    g.fillStyle = K; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.fillStyle = '#8a6a5a'; g.beginPath(); pts.forEach(([x, y], i) => { x = n / 2 + (x - n / 2) * 0.85; y = n / 2 + (y - n / 2) * 0.85; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill();
    g.fillStyle = '#b08a70'; g.fillRect(n / 2 - r * 0.4, n / 2 - r * 0.5, r * 0.4, r * 0.3);
    g.fillStyle = '#5a4038'; for (let i = 0; i < 3; i++) g.fillRect(n / 2 + (rnd() - 0.5) * r, n / 2 + (rnd() - 0.3) * r, 2, 2);
    return c;
  }
  const rocks = { big: [rockImg(9, 1), rockImg(9, 2)], small: [rockImg(5, 3), rockImg(5, 4)] };
  const capsule = (letter, col) => { const [c, g] = NA.canvas2(11, 9); g.fillStyle = K; g.fillRect(1, 0, 9, 9); g.fillRect(0, 1, 11, 7); g.fillStyle = col; g.fillRect(1, 1, 9, 7); g.fillStyle = '#ffffff80'; g.fillRect(2, 1, 6, 1); NA.text(g, letter, 4, 2, K); return c; };
  const CAPS = { P: capsule('P', '#ff8a3d'), S: capsule('S', '#3ee0ff'), B: capsule('B', '#ff3d7f') };
  // boss parts
  const bossHull = (() => {
    const [c, g] = NA.canvas2(56, 64);
    g.fillStyle = K; g.beginPath(); g.moveTo(10, 4); g.lineTo(56, 0); g.lineTo(56, 64); g.lineTo(10, 60); g.lineTo(0, 32); g.closePath(); g.fill();
    g.fillStyle = '#5a4a78'; g.beginPath(); g.moveTo(11, 6); g.lineTo(55, 2); g.lineTo(55, 62); g.lineTo(11, 58); g.lineTo(2, 32); g.closePath(); g.fill();
    g.fillStyle = '#7a6a9a'; g.fillRect(14, 8, 40, 3); g.fillRect(14, 53, 40, 3);
    g.fillStyle = '#3a2f5a'; for (let i = 0; i < 5; i++) g.fillRect(22 + i * 7, 14, 2, 36);
    g.fillStyle = '#ffd23f'; g.fillRect(50, 20, 4, 4); g.fillRect(50, 40, 4, 4);
    return c;
  })();
  const turretImg = S(['..kkkk..', '.kmmmmk.', 'kkmrrmmk', 'kmmrrmmk', '.kmmmmk.', '..kkkk..'], { k: K, m: '#a8a0c0', r: '#ff4a6a' });

  const music = {
    play: { bpm: 150, tracks: [
      { inst: 'pulse', vol: 0.07, notes: 'D5 - - . D5 . F5 . G5 - . A5 - - G5 . | F5 - - . F5 . E5 . D5 - . C5 - - . . | D5 - - . D5 . F5 . G5 - . A5 - - C6 . | A5 - - . G5 . F5 . E5 - - - . . . .' },
      { inst: 'triangle', vol: 0.23, notes: 'D2 D3 D2 D3 D2 D3 D2 D3 | Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 | C2 C3 C2 C3 C2 C3 C2 C3 | A1 A2 A1 A2 A1 A2 C2 C3' },
      { inst: 'pulse12', vol: 0.035, notes: NA.mus.arp([['D4', 'F4', 'A4'], ['Bb3', 'D4', 'F4'], ['C4', 'E4', 'G4'], ['A3', 'C#4', 'E4']], [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1]) },
      { inst: 'drums', vol: 0.12, notes: 'k . h . s . h k k . h . s . h h' },
    ] },
    boss: { bpm: 160, tracks: [
      { inst: 'square', vol: 0.05, notes: 'E4 . E4 F4 E4 . E4 G4 E4 . E4 F4 E4 . D4 . | E4 . E4 F4 E4 . E4 G4 A4 . G4 F4 E4 . B3 .' },
      { inst: 'triangle', vol: 0.24, notes: 'E2 E2 E3 E2 E2 E3 E2 E3 | E2 E2 E3 E2 F2 F3 F2 D3' },
      { inst: 'drums', vol: 0.13, notes: 'k k s . k k s . k k s . k s s s' },
    ] },
  };

  // ------------------------------------------------------------------ state
  let P, shots, enemies, ebul, items, parts, stars, wave, waveQ, waveGap, score, lives, bombs, state, stateT, kills, boss, bombFx, pops, shake;
  const store = () => { if (!NA.save.comet) NA.save.comet = { hi: 0 }; return NA.save.comet; };
  const TOPB = 11;

  function startGame() {
    P = { x: 40, y: 90, inv: 120, power: 1, shield: false, cool: 0 };
    shots = []; enemies = []; ebul = []; items = []; parts = []; pops = [];
    stars = Array.from({ length: 70 }, (_, i) => ({ x: Math.random() * 420, y: TOPB + Math.random() * (180 - TOPB), z: 0.3 + (i % 3) * 0.5 }));
    wave = 0; waveQ = []; waveGap = 90; score = 0; lives = 3; bombs = 2; kills = 0; boss = null; bombFx = 0; shake = 0;
    state = 'play'; stateT = 0;
    NA.playMusic(music.play);
  }
  const diff = () => 1 + Math.min(wave, 30) * 0.06;

  // ------------------------------------------------------------------ waves
  function queueWave() {
    wave++;
    const W = NA.W, H = NA.H, t0 = 0, list = [];
    if (wave % 6 === 0) { spawnBoss(); return; }
    const kinds = ['gnatsSine', 'gnatsV', 'divers', 'rocks', 'pods', 'mines', 'mix'];
    const pick = wave <= 3 ? ['gnatsSine', 'gnatsV', 'rocks'][(wave - 1) % 3] : kinds[Math.floor(Math.random() * kinds.length)];
    const y0 = () => TOPB + 20 + Math.random() * (H - TOPB - 40);
    switch (pick) {
      case 'gnatsSine': { const y = y0(); for (let i = 0; i < 6; i++) list.push({ t: i * 14, e: { kind: 'gnat', x: W + 8, y, by: y, ph: i * 0.6, hp: 1, red: i === 5 } }); break; }
      case 'gnatsV': for (let i = 0; i < 7; i++) list.push({ t: Math.abs(i - 3) * 12, e: { kind: 'gnat', x: W + 8, y: 30 + i * 20, by: 30 + i * 20, ph: 0, amp: 6, hp: 1, red: i === 3 } }); break;
      case 'divers': for (let i = 0; i < 4; i++) list.push({ t: i * 40, e: { kind: 'diver', x: W + 8, y: y0(), hp: 2 } }); break;
      case 'rocks': for (let i = 0; i < 5; i++) list.push({ t: i * 30, e: { kind: 'rock', size: 'big', x: W + 12, y: y0(), vx: -0.8 - Math.random() * 0.6, vy: (Math.random() - 0.5) * 0.6, hp: 3 } }); break;
      case 'pods': for (let i = 0; i < 2 + (wave > 8); i++) list.push({ t: i * 70, e: { kind: 'pod', x: W + 8, y: y0(), hp: 5 } }); break;
      case 'mines': for (let i = 0; i < 5; i++) list.push({ t: i * 25, e: { kind: 'mine', x: W + 8, y: y0(), hp: 2, fuse: 220 + i * 10 } }); break;
      default: {
        const y = y0();
        for (let i = 0; i < 5; i++) list.push({ t: i * 14, e: { kind: 'gnat', x: W + 8, y, by: y, ph: i * 0.6, hp: 1, red: i === 4 } });
        list.push({ t: 50, e: { kind: 'diver', x: W + 8, y: y0(), hp: 2 } });
        list.push({ t: 90, e: { kind: 'rock', size: 'big', x: W + 12, y: y0(), vx: -0.9, vy: 0.2, hp: 3 } });
      }
    }
    waveQ = list.map((l) => ({ t: l.t, e: Object.assign({ t: 0, w: 10, h: 7 }, l.e) }));
  }
  function spawnBoss() {
    const W = NA.W;
    boss = { x: W + 10, y: 58, tx: W - 70, t: 0, core: 30 + wave * 3, coreMax: 30 + wave * 3, turrets: [{ dy: 6, hp: 14 }, { dy: 29, hp: 14 }, { dy: 52, hp: 14 }], hitT: 0 };
    NA.playMusic(music.boss);
    pops.push({ x: NA.W / 2 - 40, y: 80, txt: 'WARNING: MAIL-MUNCHER!', t: 0, col: '#ff4a6a' });
  }

  // ------------------------------------------------------------------ helpers
  const hit = (a, ax, ay, aw, ah) => a.x < ax + aw && a.x + a.w > ax && a.y < ay + ah && a.y + a.h > ay;
  function boom(x, y, n, cols, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 7, s = Math.random() * (spd || 2);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 18 + Math.random() * 20, col: cols[i % cols.length] });
    }
  }
  function aimed(x, y, sp) { const dx = P.x + 8 - x, dy = P.y + 5 - y, d = Math.hypot(dx, dy) || 1; ebul.push({ x, y, vx: (dx / d) * sp, vy: (dy / d) * sp }); }
  function killEnemy(e) {
    e.dead = true; kills++;
    const pts = { gnat: 100, diver: 200, rock: 150, pod: 400, mine: 150 }[e.kind] || 100;
    score += pts;
    boom(e.x + e.w / 2, e.y + e.h / 2, 12, ['#fff6a0', '#ff8a3d', '#ff4a6a'], 2);
    NA.sfx('stomp');
    if (e.kind === 'rock' && e.size === 'big') {
      for (const s of [-1, 1]) enemies.push({ kind: 'rock', size: 'small', x: e.x + 4, y: e.y + 4, w: 10, h: 10, vx: e.vx * 1.2, vy: s * 0.8, hp: 1, t: 0 });
    }
    if (e.kind === 'mine') burst(e.x + 3, e.y + 3, 8, 1.2);
    if (e.red || kills % 14 === 0) dropItem(e.x, e.y);
  }
  function burst(x, y, n, sp) { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; ebul.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }); } }
  function dropItem(x, y) {
    const r = Math.random();
    const k = P.power < 4 && r < 0.6 ? 'P' : r < 0.8 ? 'S' : 'B';
    items.push({ k, x, y, by: y, t: 0, w: 11, h: 9 });
  }
  function hurtPlayer() {
    if (P.inv > 0 || state !== 'play') return;
    if (P.shield) { P.shield = false; P.inv = 60; NA.sfx('hurt'); boom(P.x + 8, P.y + 5, 10, ['#9ef0ff', '#fff'], 2); return; }
    lives--; P.power = Math.max(1, P.power - 1);
    boom(P.x + 8, P.y + 5, 30, ['#fff6a0', '#ff8a3d', '#4a8aff', '#fff'], 3); NA.sfx('boom'); shake = 12;
    if (lives <= 0) { state = 'over'; stateT = 0; NA.stopMusic(); const s = store(); s.newHi = score > s.hi; if (s.newHi) s.hi = score; NA.persist(); return; }
    P.x = 30; P.y = 90; P.inv = 150; ebul = [];
  }
  function useBomb() {
    if (bombs <= 0) return;
    bombs--; bombFx = 30; NA.sfx('boom'); shake = 10;
    ebul = [];
    for (const e of enemies) if (!e.dead && e.x < NA.W) { e.hp -= 6; if (e.hp <= 0) killEnemy(e); }
    if (boss && boss.x < NA.W) { for (const t of boss.turrets) t.hp -= 4; boss.core -= boss.turrets.every((t) => t.hp <= 0) ? 6 : 0; }
  }

  // ------------------------------------------------------------------ update
  function update() {
    const I = NA.input, Pr = I.pressed;
    stateT++;
    if (state === 'play' && Pr.start) { state = 'pause'; NA.sfx('pause'); return; }
    if (state === 'pause') { updatePause(); return; }
    for (const s of stars) { s.x -= s.z * (state === 'over' ? 0.3 : 1); if (s.x < 0) { s.x += NA.W; s.y = TOPB + Math.random() * (NA.H - TOPB); } }
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.life--; }
    parts = parts.filter((p) => p.life > 0);
    for (const p of pops) p.t++;
    pops = pops.filter((p) => p.t < 90);
    if (shake > 0) shake--;
    if (state === 'over') { updateOver(); return; }
    // player
    const sp = 1.9;
    let dx = (I.held.right ? 1 : 0) - (I.held.left ? 1 : 0), dy = (I.held.down ? 1 : 0) - (I.held.up ? 1 : 0);
    if (dx && dy) { dx *= 0.72; dy *= 0.72; }
    P.x = NA.clamp(P.x + dx * sp, 2, NA.W - 20);
    P.y = NA.clamp(P.y + dy * sp, TOPB + 1, NA.H - 11);
    if (P.inv > 0) P.inv--;
    if (Pr.a || Pr.b) useBomb();
    if (--P.cool <= 0) {
      P.cool = P.power >= 4 ? 6 : 8;
      const x = P.x + 15, y = P.y + 4;
      shots.push({ x, y, vx: 5, vy: 0 });
      if (P.power >= 2) { shots.push({ x: x - 2, y: y - 4, vx: 5, vy: 0 }); shots.push({ x: x - 2, y: y + 4, vx: 5, vy: 0 }); shots.splice(-3, 1); }
      if (P.power >= 3) { shots.push({ x, y, vx: 4.6, vy: -1.4 }); shots.push({ x, y, vx: 4.6, vy: 1.4 }); }
      if (P.power >= 4) shots.push({ x: P.x, y, vx: -4, vy: 0 });
      if (stateT % 2 === 0) NA.sfx('shoot');
    }
    for (const s of shots) { s.x += s.vx; s.y += s.vy; }
    shots = shots.filter((s) => s.x > -10 && s.x < NA.W + 10 && s.y > TOPB - 4 && s.y < NA.H + 4 && !s.dead);
    // waves
    if (!boss && !waveQ.length && !enemies.length) { if (--waveGap <= 0) { queueWave(); waveGap = 70; } }
    for (const q of waveQ) if (--q.t <= 0) { enemies.push(q.e); q.done = true; }
    waveQ = waveQ.filter((q) => !q.done);
    const D = diff();
    for (const e of enemies) {
      e.t++;
      switch (e.kind) {
        case 'gnat': e.x -= 1.1 * D; e.y = e.by + Math.sin(e.t * 0.06 + e.ph) * (e.amp || 24); if (e.t % Math.round(160 / D) === 80 && wave > 2) aimed(e.x, e.y + 3, 1.3); break;
        case 'diver':
          if (!e.dash) { e.x -= 1.2; if (e.x < NA.W - 60 - (e.t % 40)) { e.dash = 1; e.wait = 30; } }
          else if (e.wait > 0) { e.wait--; if (e.wait === 0) { const ddx = P.x - e.x, ddy = P.y - e.y, d = Math.hypot(ddx, ddy) || 1; e.vx = (ddx / d) * 2.6 * D; e.vy = (ddy / d) * 2.6 * D; } }
          else { e.x += e.vx; e.y += e.vy; }
          break;
        case 'rock': e.x += e.vx; e.y += e.vy; if (e.y < TOPB || e.y > NA.H - e.h) e.vy = -e.vy; e.w = e.h = e.size === 'big' ? 18 : 10; break;
        case 'pod': e.w = 12; e.h = 10; if (e.x > NA.W - 50) e.x -= 0.8; else { e.x -= 0.25; e.y += Math.sin(e.t * 0.03) * 0.5; } if (e.t % Math.round(110 / D) === 60) { aimed(e.x, e.y + 5, 1.5); if (wave > 7) { aimed(e.x, e.y + 5, 1.2); } } break;
        case 'mine': e.w = e.h = 7; e.x -= 0.6; e.y += Math.sin(e.t * 0.05) * 0.3; if (--e.fuse <= 0) { e.dead = true; burst(e.x + 3, e.y + 3, 8, 1.1); boom(e.x + 3, e.y + 3, 8, ['#ff4a6a', '#fff'], 1.5); } break;
      }
      if (e.x < -30 || e.y < -30 || e.y > NA.H + 30) e.dead = true;
      if (e.dead) continue;
      for (const s of shots) if (!s.dead && s.x > e.x - 4 && s.x < e.x + e.w && s.y > e.y - 1 && s.y < e.y + e.h + 1) { s.dead = true; e.hp--; e.flash = 4; if (e.hp <= 0) { killEnemy(e); break; } }
      if (!e.dead && P.inv <= 0 && hit({ x: P.x + 5, y: P.y + 3, w: 7, h: 4 }, e.x, e.y, e.w, e.h)) { hurtPlayer(); if (e.kind !== 'rock' || e.size === 'small') { e.hp = 0; killEnemy(e); } }
    }
    enemies = enemies.filter((e) => !e.dead);
    if (boss) updateBoss(D);
    // enemy bullets
    for (const b of ebul) { b.x += b.vx; b.y += b.vy; if (P.inv <= 0 && Math.abs(b.x - (P.x + 8)) < 4 && Math.abs(b.y - (P.y + 5)) < 3) { b.dead = true; hurtPlayer(); } }
    ebul = ebul.filter((b) => !b.dead && b.x > -6 && b.x < NA.W + 6 && b.y > TOPB - 4 && b.y < NA.H + 4);
    // items
    for (const it of items) {
      it.t++; it.x -= 0.7; it.y = it.by + Math.sin(it.t * 0.08) * 8;
      if (hit({ x: P.x, y: P.y, w: 16, h: 10 }, it.x, it.y, it.w, it.h)) {
        it.dead = true; NA.sfx('power'); score += 100;
        if (it.k === 'P') { P.power = Math.min(4, P.power + 1); pops.push({ x: it.x, y: it.y, txt: 'POWER UP', t: 0, col: '#ff8a3d' }); }
        if (it.k === 'S') { P.shield = true; pops.push({ x: it.x, y: it.y, txt: 'SHIELD', t: 0, col: '#9ef0ff' }); }
        if (it.k === 'B') { bombs = Math.min(5, bombs + 1); pops.push({ x: it.x, y: it.y, txt: '+1 STAMP BOMB', t: 0, col: '#ff7a9a' }); }
      }
      if (it.x < -12) it.dead = true;
    }
    items = items.filter((i) => !i.dead);
    if (bombFx > 0) bombFx--;
  }
  function updateBoss(D) {
    const b = boss;
    b.t++;
    if (b.x > b.tx) b.x -= 0.8; else b.y = 58 + Math.sin(b.t * 0.02) * 40;
    if (b.hitT > 0) b.hitT--;
    const alive = b.turrets.filter((t) => t.hp > 0);
    for (const t of b.turrets) {
      if (t.hp <= 0) continue;
      const tx = b.x + 4, ty = b.y + t.dy;
      if (b.x <= b.tx && (b.t + t.dy * 3) % Math.round(90 / D) === 0) { aimed(tx, ty + 3, 1.5); if (wave > 6) burst(tx, ty + 3, 5, 1.0); }
      for (const s of shots) if (!s.dead && s.x > tx - 2 && s.x < tx + 10 && s.y > ty - 2 && s.y < ty + 8) { s.dead = true; t.hp--; b.hitT = 3; if (t.hp <= 0) { boom(tx + 4, ty + 3, 16, ['#fff6a0', '#ff8a3d'], 2.5); NA.sfx('boom'); score += 500; } }
    }
    const open = alive.length === 0;
    if (open && b.t % 50 === 0) burst(b.x + 20, b.y + 32, 10 + (wave > 6 ? 4 : 0), 1.2);
    for (const s of shots) {
      if (s.dead) continue;
      if (s.x > b.x + 10 && s.x < b.x + 56 && s.y > b.y && s.y < b.y + 64) {
        s.dead = true;
        if (open && s.y > b.y + 24 && s.y < b.y + 40) { b.core--; b.hitT = 3; }
      }
    }
    if (hit({ x: P.x + 5, y: P.y + 3, w: 7, h: 4 }, b.x + 6, b.y + 4, 50, 56)) hurtPlayer();
    if (b.core <= 0) {
      for (let i = 0; i < 6; i++) boom(b.x + Math.random() * 50, b.y + Math.random() * 60, 16, ['#fff6a0', '#ff8a3d', '#ff4a6a', '#fff'], 3);
      NA.sfx('boom'); shake = 25; score += 5000;
      pops.push({ x: NA.W / 2 - 40, y: 80, txt: 'MAIL DELIVERED! +5000', t: 0, col: '#ffd23f' });
      dropItem(b.x, b.y + 20); dropItem(b.x, b.y + 40);
      boss = null; ebul = []; waveGap = 150; lives = Math.min(5, lives + 1);
      NA.playMusic(music.play);
    }
  }

  let sel = 0;
  const pauseItems = () => {
    const st = NA.save.settings;
    return [
      { label: 'RESUME', act: () => { state = 'play'; } },
      { label: 'MUSIC: ' + (st.music ? 'ON' : 'OFF'), act: () => NA.setMusicOn(!st.music) },
      { label: 'SOUNDS: ' + (st.sfx ? 'ON' : 'OFF'), act: () => NA.setSfxOn(!st.sfx) },
      { label: 'QUIT TO ARCADE', act: () => NA.setScreen(NA.menuScreen) },
    ];
  };
  const pRect = (i) => ({ x: NA.W / 2 - 60, y: 56 + i * 20, w: 120, h: 16 });
  function updatePause() {
    const items = pauseItems(), Pr = NA.input.pressed;
    if (Pr.up) sel = (sel + items.length - 1) % items.length;
    if (Pr.down) sel = (sel + 1) % items.length;
    for (let i = 0; i < items.length; i++) if (NA.tapIn(pRect(i).x, pRect(i).y, 120, 16)) { NA.sfx('confirm'); items[i].act(); NA.input.clearTouches(); return; }
    if (Pr.a) { items[sel].act(); NA.input.clearTouches(); } else if (Pr.start) state = 'play';
  }
  function updateOver() {
    if (stateT < 60) return;
    const W = NA.W;
    if (NA.tapIn(W / 2 - 86, 130, 80, 18) || NA.input.pressed.a) { NA.sfx('confirm'); startGame(); }
    else if (NA.tapIn(W / 2 + 6, 130, 80, 18) || NA.input.pressed.b) { NA.sfx('confirm'); NA.setScreen(NA.menuScreen); }
  }

  // ------------------------------------------------------------------ draw
  function draw(c) {
    const W = NA.W, H = NA.H;
    c.save();
    if (shake) c.translate(Math.round((Math.random() - 0.5) * shake * 0.5), Math.round((Math.random() - 0.5) * shake * 0.5));
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#05030f'); g.addColorStop(0.6, '#140a2a'); g.addColorStop(1, '#2a0a2a');
    c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    for (const s of stars) { c.fillStyle = s.z > 1 ? '#ffffff' : s.z > 0.5 ? '#9aa0ff' : '#4a4a8a'; c.fillRect(Math.round(s.x), Math.round(s.y), s.z > 1 ? 2 : 1, 1); }
    for (const it of items) c.drawImage(CAPS[it.k], Math.round(it.x), Math.round(it.y));
    for (const e of enemies) {
      let img;
      if (e.kind === 'gnat') img = (e.red ? gnatR : gnat)[(e.t >> 3) & 1];
      else if (e.kind === 'diver') img = diver;
      else if (e.kind === 'rock') img = rocks[e.size][(e.t >> 4) & 1];
      else if (e.kind === 'pod') img = pod;
      else img = mine[(e.t >> 3) & 1];
      if (e.flash > 0) { e.flash--; c.globalAlpha = 0.5; }
      c.drawImage(img, Math.round(e.x), Math.round(e.y));
      c.globalAlpha = 1;
    }
    if (boss) {
      const b = boss;
      if (b.hitT) c.globalAlpha = 0.7;
      c.drawImage(bossHull, Math.round(b.x), Math.round(b.y));
      c.globalAlpha = 1;
      const open = b.turrets.every((t) => t.hp <= 0);
      c.fillStyle = K; c.fillRect(b.x + 14, b.y + 24, 14, 16);
      c.fillStyle = open ? ((b.t >> 3) % 2 ? '#ff4a6a' : '#ffd23f') : '#3a2f5a'; c.fillRect(b.x + 16, b.y + 26, 10, 12);
      for (const t of b.turrets) if (t.hp > 0) c.drawImage(turretImg, Math.round(b.x + 2), Math.round(b.y + t.dy));
      c.fillStyle = '#3a2f5a'; c.fillRect(W / 2 - 50, 13, 100, 4);
      c.fillStyle = '#ff4a6a'; c.fillRect(W / 2 - 50, 13, Math.max(0, (b.core / b.coreMax) * 100), 4);
    }
    for (const s of shots) { c.fillStyle = s.vx < 0 ? '#ff8a3d' : '#fff6a0'; c.fillRect(Math.round(s.x), Math.round(s.y), 5, 2); c.fillStyle = '#ffffff'; c.fillRect(Math.round(s.x) + 3, Math.round(s.y), 2, 1); }
    for (const b of ebul) { c.fillStyle = (stateT >> 2) % 2 ? '#ff4a6a' : '#ff9ac0'; c.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 3, 3); c.fillStyle = '#fff'; c.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); }
    if (state !== 'over' && !(P.inv > 0 && (P.inv >> 2) % 2)) {
      c.drawImage(ship[(stateT >> 2) & 1], Math.round(P.x), Math.round(P.y));
      if (P.shield) { c.strokeStyle = '#9ef0ff'; c.globalAlpha = 0.6 + Math.sin(stateT / 5) * 0.2; c.beginPath(); c.arc(P.x + 8, P.y + 5, 11, 0, 7); c.stroke(); c.globalAlpha = 1; }
    }
    for (const p of parts) { c.globalAlpha = Math.min(1, p.life / 12); c.fillStyle = p.col; c.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
    c.globalAlpha = 1;
    if (bombFx > 0) { c.fillStyle = '#ffffff'; c.globalAlpha = bombFx / 40; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    for (const p of pops) NA.text(c, p.txt, p.x, p.y - p.t * 0.2, p.col || '#fff', { shadow: K });
    c.restore();
    // HUD
    c.fillStyle = '#05030fcc'; c.fillRect(0, 0, W, TOPB - 1);
    NA.text(c, 'SCORE ' + score, 4, 3, '#fff');
    NA.text(c, 'HI ' + Math.max(store().hi, score), W / 2 - 20, 3, '#ffd23f', { align: 'center' });
    NA.text(c, 'WAVE ' + wave, W / 2 + 34, 3, '#9edcff');
    for (let i = 0; i < lives; i++) c.drawImage(ship[0], W - 110 + i * 10, 2, 8, 5);
    for (let i = 0; i < bombs; i++) { c.fillStyle = '#ff3d7f'; c.fillRect(W - 58 + i * 5, 3, 3, 4); }
    for (let i = 0; i < 4; i++) { c.fillStyle = i < P.power ? '#ff8a3d' : '#3a2f5a'; c.fillRect(W - 50 + 16 + i * 3, 3, 2, 4); }
    if (wave <= 1 && stateT < 240 && state === 'play') {
      NA.text(c, 'DRAG LEFT THUMB TO FLY. FIRING IS AUTOMATIC.', W / 2, H - 52, '#9edcff', { align: 'center', shadow: K });
      NA.text(c, 'A OR B: STAMP BOMB (CLEARS THE SCREEN)', W / 2, H - 44, '#ff9ac0', { align: 'center', shadow: K });
    }
    if (state === 'pause') {
      c.fillStyle = '#000000a0'; c.fillRect(0, 0, W, H);
      NA.ui.panel(c, W / 2 - 70, 30, 140, 132);
      NA.text(c, 'PAUSED', W / 2, 38, '#ffd23f', { align: 'center', scale: 2 });
      pauseItems().forEach((it, i) => NA.ui.button(c, Object.assign(pRect(i), { label: it.label }), i === sel));
    }
    if (state === 'over') {
      c.fillStyle = '#000000a0'; c.fillRect(0, 0, W, H);
      NA.ui.panel(c, W / 2 - 100, 30, 200, 124);
      NA.text(c, 'GAME OVER', W / 2, 40, '#ff7a9a', { align: 'center', scale: 2 });
      NA.text(c, 'SCORE  ' + score, W / 2, 66, '#fff', { align: 'center' });
      NA.text(c, 'REACHED WAVE ' + wave, W / 2, 78, '#9edcff', { align: 'center' });
      NA.text(c, store().newHi ? 'NEW HIGH SCORE!' : 'HIGH SCORE ' + store().hi, W / 2, 96, '#ffd23f', { align: 'center' });
      if (stateT > 60) {
        NA.ui.button(c, { x: W / 2 - 86, y: 130, w: 80, h: 18, label: 'AGAIN  A' }, true);
        NA.ui.button(c, { x: W / 2 + 6, y: 130, w: 80, h: 18, label: 'ARCADE  B' }, false);
      }
    }
  }

  const playScreen = {
    enter() { startGame(); },
    update() { NA.input.controls = state === 'play'; update(); },
    draw,
    exit() { NA.stopMusic(); },
  };
  NA.registerGame({
    id: 'comet', title: 'COMET COURIER', genre: 'SPACE SHOOTER', colors: ['#140a2a', '#2a0a2a'], screen: playScreen,
    art(c, x, y, w, h, t) {
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.fillStyle = '#0a0618'; c.fillRect(x, y, w, h);
      for (let i = 0; i < 20; i++) { c.fillStyle = i % 3 ? '#6a6aaa' : '#fff'; c.fillRect(x + ((NA.hash(i, 5) * w - t * (1 + (i % 3))) % w + w) % w, y + NA.hash(i, 6) * h, 1, 1); }
      const sy = y + 26 + Math.round(Math.sin(t / 20) * 8);
      c.drawImage(ship[(t >> 2) & 1], x + 10, sy);
      c.fillStyle = '#fff6a0'; for (let i = 0; i < 3; i++) c.fillRect(x + 30 + ((t * 3 + i * 18) % 50), sy + 4, 4, 2);
      c.drawImage(gnat[(t >> 3) & 1], x + w - 22, y + 14 + Math.round(Math.sin(t / 12) * 6));
      c.drawImage(gnat[(t >> 3) & 1], x + w - 30, y + 36 + Math.round(Math.sin(t / 12 + 1) * 6));
      c.drawImage(rocks.big[0], x + w - 40, y + h - 22);
      c.restore();
    },
  });
  NA.comet = { playScreen, get state() { return { P, wave, score, lives, state, boss, enemies }; } };
})();
