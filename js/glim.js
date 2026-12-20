// Glim's Night Garden: an original maze chase. A firefly gathers dewdrops in a
// hedge maze while garden pests hunt it. Every round grows a new maze.
'use strict';
(function () {
  const S = NA.sprite, K = '#0a0716';
  const T = 8, MW = 27, MH = 21, TOP = 12;
  const WALL = 1, DOT = 2, POWER = 3, GATE = 4, EMPTY = 0, NEST = 5;

  // ------------------------------------------------------------------ art
  const glimPal = { k: K, y: '#fff27a', Y: '#ffd23f', b: '#3a2a5a', w: '#d8f4ff', e: '#0a0716' };
  const glimF = [
    S([
      '..ww.ww..',
      '..wwkww..',
      '.kbbbbkk.',
      'kYYbbbebk',
      'kyyYbbbbk',
      'kYYbbbbk.',
      '.kkbbkk..',
      '...kk....',
    ], glimPal),
    S([
      '.........',
      '.wwwkwww.',
      '.kbbbbkk.',
      'kYYbbbebk',
      'kyyYbbbbk',
      'kYYbbbbk.',
      '.kkbbkk..',
      '...kk....',
    ], glimPal),
  ];
  const pest = (rows, pal) => S(rows, Object.assign({ k: K, w: '#fff', e: K }, pal));
  const PESTS = [
    { name: 'SPINDLE', col: '#ff4a6a', rows: [
      ['k.k.k.k.k', '.kkkkkkk.', 'kkrrrrrkk', '.krwerwek', 'kkrrrrrkk', '.krrRrrk.', 'k.kkkkk.k', '.k.....k.'],
      ['.k.k.k.k.', 'k.kkkkk.k', '.krrrrrk.', 'kkrwerwek', '.krrrrrk.', 'kkrrRrrkk', '.kkkkkkk.', 'k.......k'],
    ], pal: { r: '#ff4a6a', R: '#ffb0c0' } },
    { name: 'BUZZ', col: '#ffd23f', rows: [
      ['.ww...ww.', 'wwwkkkwww', '.kyyyyyk.', 'kyywyywyk', 'kkkekkkek', 'kyyyyyyyk', '.kkkkkkk.', '....k....'],
      ['.........', '.wwkkkww.', 'wkyyyyykw', 'kyywyywyk', 'kkkekkkek', 'kyyyyyyyk', '.kkkkkkk.', '....k....'],
    ], pal: { y: '#ffd23f' } },
    { name: 'GULP', col: '#5ad86a', rows: [
      ['.kk...kk.', 'kwek.kwek', 'kggkkkggk', 'kgggggggk', 'kgkkkkkgk', 'kgyyyyygk', '.kgggggk.', 'kgk...kgk'],
      ['.kk...kk.', 'kwek.kwek', 'kggkkkggk', 'kgggggggk', 'kggkkkggk', 'kgyyyyygk', '.kgggggk.', '.kgk.kgk.'],
    ], pal: { g: '#5ad86a', y: '#e8f0a0' } },
    { name: 'BURROW', col: '#c08a5a', rows: [
      ['..kkkkk..', '.kbbbbbk.', 'kbwebwebk', 'kbbbppbbk', 'kbbbbbbbk', 'kbbbbbbbk', '.kbkbkbk.', '.kkkkkkk.'],
      ['..kkkkk..', '.kbbbbbk.', 'kbwebwebk', 'kbbbppbbk', 'kbbbbbbbk', 'kbbbbbbbk', 'kbk.kbk.k', 'kk..kk...'],
    ], pal: { b: '#c08a5a', p: '#ff9aaa' } },
  ];
  for (const p of PESTS) p.img = p.rows.map((r) => pest(r, p.pal));
  const scared = [0, 1].map((f) => pest(f ? ['.........', '..kkkkk..', '.kccccck.', 'kcwcccwck', 'kccccccck', 'kckckckck', 'kkckckckk', '.k.k.k.k.'] :
    ['..kkkkk..', '.kccccck.', 'kcwcccwck', 'kccccccck', 'kckckckck', 'kkckckckk', '.k.k.k.k.', '.........'], { c: '#7a8aff' }));
  const scaredW = [0, 1].map((f) => pest(f ? ['.........', '..kkkkk..', '.kccccck.', 'kcwcccwck', 'kccccccck', 'kckckckck', 'kkckckckk', '.k.k.k.k.'] :
    ['..kkkkk..', '.kccccck.', 'kcwcccwck', 'kccccccck', 'kckckckck', 'kkckckckk', '.k.k.k.k.', '.........'], { c: '#ffffff', w: '#ff4a6a' }));
  const flower = S([
    '...pp...',
    '..pWWp..',
    '.ppWWpp.',
    '..pppp..',
    '...gg...',
    '.gggg...',
    '...g.gg.',
    '...g....',
  ], { p: '#c8a0ff', W: '#fff6a0', g: '#3a9a3a' });

  // ------------------------------------------------------------------ music
  const M = NA.mus;
  const music = {
    play: { bpm: 140, tracks: [
      { inst: 'pulse', vol: 0.07, notes: 'E5 . G5 . A5 - . G5 E5 . D5 . E5 - - - | C5 . E5 . G5 - . E5 D5 . C5 . D5 - - - | E5 . G5 . A5 - . B5 C6 . B5 . A5 - G5 - | A5 . G5 . E5 - D5 - E5 - - - . . . .' },
      { inst: 'triangle', vol: 0.22, notes: 'A2 . A3 . E3 . A3 . | F2 . F3 . C3 . F3 . | G2 . G3 . D3 . G3 . | E2 . E3 . B2 . E3 .' },
      { inst: 'drums', vol: 0.1, notes: 'k . h h s . h . k . h h s . h h' },
    ] },
    power: { bpm: 180, tracks: [
      { inst: 'pulse12', vol: 0.06, notes: 'A5 E5 A5 E5 B5 E5 B5 E5 C6 E5 C6 E5 B5 E5 B5 E5' },
      { inst: 'triangle', vol: 0.2, notes: 'A2 . A3 . A2 . A3 . A2 . A3 . G2 . G3 .' },
      { inst: 'drums', vol: 0.1, notes: 'k h k h s h k h k h k h s h s s' },
    ] },
    start: { bpm: 150, loop: false, tracks: [
      { inst: 'pulse', vol: 0.09, notes: 'A4 C5 E5 A5 - - G5 - E5 - G5 - A5 - - - - - - -' },
      { inst: 'triangle', vol: 0.24, notes: 'A2 - - - - - E3 - - - - - A2 - - - - - - -' },
    ] },
  };

  // ------------------------------------------------------------------ maze generation (mirrored, braided)
  function makeMaze(seed) {
    const r = NA.rng(seed * 7919 + 17);
    const g = new Uint8Array(MW * MH).fill(WALL);
    const at = (x, y) => g[y * MW + x];
    const set = (x, y, v) => { g[y * MW + x] = v; g[y * MW + (MW - 1 - x)] = v; };
    // cells at odd coords; left half cells x = 1..13
    const CX = 7, CY = 10; // cells: x = 1+2i (i<7), y = 1+2j (j<10)
    const inNest = (i, j) => i >= 5 && (j === 4 || j === 5);
    const seen = new Set();
    const stack = [[0, 0]];
    seen.add('0,0'); set(1, 1, EMPTY);
    while (stack.length) {
      const [i, j] = stack[stack.length - 1];
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b])
        .filter(([a, b]) => a >= 0 && a < CX && b >= 0 && b < CY && !inNest(a, b) && !seen.has(a + ',' + b));
      if (!nb.length) { stack.pop(); continue; }
      const [a, b] = nb[Math.floor(r() * nb.length)];
      seen.add(a + ',' + b);
      set(1 + 2 * a, 1 + 2 * b, EMPTY);
      set(1 + i + a, 1 + j + b, EMPTY); // wall between
      stack.push([a, b]);
    }
    // ring around the nest and the nest room
    for (let x = 9; x <= 17; x++) { set(x, 7, EMPTY); set(x, 13, EMPTY); }
    for (let y = 7; y <= 13; y++) { set(9, y, EMPTY); }
    for (let x = 10; x <= 16; x++) for (let y = 8; y <= 12; y++) set(x, y, WALL);
    for (let x = 11; x <= 15; x++) for (let y = 9; y <= 11; y++) set(x, y, NEST);
    set(13, 8, GATE);
    // braid: remove dead ends
    const open = (x, y) => x >= 0 && x < MW && y >= 0 && y < MH && at(x, y) !== WALL;
    for (let pass = 0; pass < 3; pass++)
      for (let y = 1; y < MH - 1; y += 2)
        for (let x = 1; x <= 13; x += 2) {
          if (at(x, y) !== EMPTY) continue;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          const exits = dirs.filter(([a, b]) => open(x + a, y + b)).length;
          if (exits >= 2) continue;
          const cand = dirs.filter(([a, b]) => {
            const wx = x + a, wy = y + b, nx = x + 2 * a, ny = y + 2 * b;
            return wx > 0 && wx < MW - 1 && wy > 0 && wy < MH - 1 && at(wx, wy) === WALL && nx > 0 && nx < MW - 1 && ny > 0 && ny < MH - 1 && at(nx, ny) !== WALL && at(nx, ny) !== NEST && at(nx, ny) !== GATE;
          });
          if (cand.length) { const [a, b] = cand[Math.floor(r() * cand.length)]; set(x + a, y + b, EMPTY); }
        }
    // a few extra loops
    for (let k = 0; k < 6; k++) {
      const x = 2 + 2 * Math.floor(r() * 6), y = 1 + 2 * Math.floor(r() * 9);
      if (at(x, y) === WALL && open(x - 1, y) && open(x + 1, y) && !(x >= 9 && y >= 7 && y <= 13)) set(x, y, EMPTY);
    }
    // centre column joins
    for (let y = 1; y < MH - 1; y += 2) if (y < 7 || y > 13) { if (r() < 0.5 || y === 1 || y === MH - 2) set(13, y, EMPTY); if (at(13, y) === EMPTY) { set(12, y, EMPTY); } }
    // tunnel
    const ty = 9;
    set(0, ty, EMPTY); set(1, ty, EMPTY);
    for (let x = 2; x <= 9; x++) if (at(x, ty) === WALL && (at(x - 1, ty) === EMPTY)) { set(x, ty, EMPTY); if (open(x + 1, ty) || open(x, ty - 1) || open(x, ty + 1)) break; }
    // dots
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (at(x, y) === EMPTY) g[y * MW + x] = DOT;
    for (const [x, y] of [[1, 3], [25, 3], [1, 17], [25, 17]]) g[y * MW + x] = POWER;
    for (const [x, y] of [[0, ty], [MW - 1, ty], [13, 15], [12, 15], [14, 15]]) if (g[y * MW + x] === DOT) g[y * MW + x] = EMPTY;
    // ensure the start tile exists
    if (at(13, 15) === WALL) { set(13, 15, EMPTY); set(12, 15, EMPTY); }
    return g;
  }
  // reachability check (used by tests): all dots reachable from start
  function checkMaze(g) {
    const q = [[13, 15]], seen = new Uint8Array(MW * MH);
    seen[15 * MW + 13] = 1;
    while (q.length) {
      const [x, y] = q.pop();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let nx = (x + a + MW) % MW, ny = y + b;
        if (ny < 0 || ny >= MH) continue;
        const t = g[ny * MW + nx];
        if (t === WALL || t === GATE || t === NEST || seen[ny * MW + nx]) continue;
        seen[ny * MW + nx] = 1; q.push([nx, ny]);
      }
    }
    let missing = 0, deadEnds = 0;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const t = g[y * MW + x];
      if ((t === DOT || t === POWER) && !seen[y * MW + x]) missing++;
      if (t !== WALL && t !== NEST && t !== GATE) {
        const ex = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => { const nx = (x + a + MW) % MW, ny = y + b; return ny >= 0 && ny < MH && g[ny * MW + nx] !== WALL && g[ny * MW + nx] !== NEST; }).length;
        if (ex < 2) deadEnds++;
      }
    }
    return { missing, deadEnds };
  }

  // ------------------------------------------------------------------ state
  let maze, wallImg, ox, round, score, lives, dotsLeft, dotsTotal, P, pests, state, stateT, powerT, flashes, flashFx, eatChain, pops, bonus, modeT, chaseMode, frightCount;
  const store = () => { if (!NA.save.glim) NA.save.glim = { hi: 0 }; return NA.save.glim; };
  const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  const tileAt = (x, y) => { x = (x + MW) % MW; if (y < 0 || y >= MH) return WALL; return maze[y * MW + x]; };
  const passable = (x, y, ghost) => { const t = tileAt(x, y); return t !== WALL && (ghost || (t !== GATE && t !== NEST)); };

  function newRound(r) {
    round = r;
    maze = makeMaze(r + (store().seedBase || 0));
    let tries = 0;
    while (checkMaze(maze).missing > 0 && tries++ < 20) maze = makeMaze(r * 31 + tries);
    dotsLeft = 0;
    for (const t of maze) if (t === DOT || t === POWER) dotsLeft++;
    dotsTotal = dotsLeft;
    buildWalls();
    flashes = 2;
    bonus = null;
    resetActors();
    state = 'ready'; stateT = 0;
    NA.stopMusic(); NA.playMusic(music.start);
  }
  function speedFor(kind) {
    const lv = Math.min(round, 8);
    if (kind === 'player') return 0.95 + lv * 0.03;
    if (kind === 'fright') return 0.5;
    if (kind === 'tunnel') return 0.45;
    return 0.8 + lv * 0.045;
  }
  function resetActors() {
    P = { x: 13 * T, y: 15 * T, dir: [-1, 0], want: [-1, 0], acc: 0, anim: 0, dead: 0 };
    pests = PESTS.map((p, i) => ({
      kind: i, x: (i === 0 ? 13 : 11 + i) * T, y: (i === 0 ? 7 : 10) * T, dir: [i % 2 ? 1 : -1, 0], acc: 0,
      inNest: i !== 0, release: 60 + i * 150, fright: false, stun: 0, eaten: 0, home: [[25, 0], [1, 0], [1, 20], [25, 20]][i],
    }));
    powerT = 0; eatChain = 0; pops = []; flashFx = 0; modeT = 0; chaseMode = false;
  }
  function buildWalls() {
    const [c, g] = NA.canvas2(MW * T, MH * T);
    const W = (x, y) => tileAt(x, y) === WALL && x >= 0 && x < MW;
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        if (maze[y * MW + x] !== WALL) continue;
        const px = x * T, py = y * T;
        g.fillStyle = '#16402a'; g.fillRect(px, py, T, T);
        g.fillStyle = '#245e34';
        g.fillRect(px + 1, py + 1, T - 2, T - 2);
        // leafy speckles
        for (let k = 0; k < 3; k++) { const h = NA.hash(x, y, k); g.fillStyle = h < 0.5 ? '#3a8a44' : '#1c4a2a'; g.fillRect(px + 1 + ((h * 60) | 0) % 6, py + 1 + ((h * 97) | 0) % 6, 1, 1); }
        // glowing edges where open space touches
        g.fillStyle = '#7fe08a';
        if (!W(x, y - 1)) g.fillRect(px, py, T, 1);
        if (!W(x, y + 1)) { g.fillStyle = '#0e2a1a'; g.fillRect(px, py + T - 1, T, 1); g.fillStyle = '#7fe08a'; }
        if (!W(x - 1, y)) g.fillRect(px, py, 1, T);
        if (!W(x + 1, y)) g.fillRect(px + T - 1, py, 1, T);
      }
    // nest
    g.fillStyle = '#1a1030'; g.fillRect(11 * T, 9 * T, 5 * T, 3 * T);
    g.fillStyle = '#ff9ac0'; g.fillRect(13 * T, 8 * T + 3, T, 2);
    wallImg = c;
  }

  // ------------------------------------------------------------------ movement
  const atCenter = (o) => o.x % T === 0 && o.y % T === 0;
  function stepMover(o, speed, decide) {
    o.acc += speed;
    while (o.acc >= 1) {
      o.acc -= 1;
      if (atCenter(o)) { if (!decide(o)) return; }
      o.x += o.dir[0]; o.y += o.dir[1];
      if (o.x < -4) o.x += MW * T; else if (o.x > (MW - 1) * T + 4) o.x -= MW * T;
    }
  }
  function playerDecide(o) {
    const tx = Math.round(o.x / T), ty = Math.round(o.y / T);
    eatAt(tx, ty);
    if (passable(tx + o.want[0], ty + o.want[1])) o.dir = o.want;
    if (!passable(tx + o.dir[0], ty + o.dir[1])) return false;
    return true;
  }
  function eatAt(x, y) {
    x = (x + MW) % MW;
    const t = maze[y * MW + x];
    if (t === DOT) { maze[y * MW + x] = EMPTY; score += 10; dotsLeft--; NA.sfx('pop'); }
    else if (t === POWER) {
      maze[y * MW + x] = EMPTY; score += 50; dotsLeft--;
      powerT = Math.max(180, 420 - round * 30); eatChain = 0; frightCount++;
      for (const p of pests) if (!p.eaten) { p.fright = true; if (!p.inNest) p.dir = [-p.dir[0], -p.dir[1]]; }
      NA.sfx('power'); NA.playMusic(music.power);
    }
    if (dotsTotal - dotsLeft === 70 && !bonus) bonus = { x: 13, y: 15, t: 600 };
    if (dotsLeft <= 0) { state = 'clear'; stateT = 0; NA.stopMusic(); NA.sfx('shard'); }
  }
  function pestTarget(p) {
    const px = Math.round(P.x / T), py = Math.round(P.y / T);
    if (p.eaten) return [13, 8];
    if (!chaseMode) return p.home;
    switch (p.kind) {
      case 0: return [px, py];
      case 1: return [px + P.dir[0] * 4, py + P.dir[1] * 4];
      case 2: { const d = Math.hypot(px - p.x / T, py - p.y / T); return d > 7 ? [px, py] : p.home; }
      default: return NA.hash(Math.floor(p.x / T), Math.floor(p.y / T), stateT >> 6) < 0.5 ? [px, py] : [Math.floor(NA.hash(stateT >> 7, 3) * MW), Math.floor(NA.hash(stateT >> 7, 4) * MH)];
    }
  }
  function pestDecide(p) {
    const tx = Math.round(p.x / T), ty = Math.round(p.y / T);
    if (p.eaten && tx === 13 && (ty === 8 || ty === 9)) { p.dir = [0, 1]; return true; }
    if (p.eaten && tx === 13 && ty === 10) { p.eaten = 0; p.fright = false; p.inNest = true; p.release = 90; return false; }
    const opts = [];
    for (const d of [[0, -1], [-1, 0], [0, 1], [1, 0]]) {
      if (d[0] === -p.dir[0] && d[1] === -p.dir[1]) continue;
      const nt = tileAt(tx + d[0], ty + d[1]);
      if (nt === WALL) continue;
      if ((nt === GATE || nt === NEST) && !p.eaten) continue;
      opts.push(d);
    }
    if (!opts.length) { p.dir = [-p.dir[0], -p.dir[1]]; return true; }
    if (p.fright) { p.dir = opts[Math.floor(Math.random() * opts.length)]; return true; }
    const [gx, gy] = pestTarget(p);
    let best = opts[0], bd = 1e9;
    for (const d of opts) { const dd = (tx + d[0] - gx) ** 2 + (ty + d[1] - gy) ** 2; if (dd < bd) { bd = dd; best = d; } }
    p.dir = best;
    return true;
  }
  function updatePest(p) {
    if (p.stun > 0) { p.stun--; return; }
    if (p.inNest) {
      // bob, then leave through the gate
      if (--p.release > 0) { p.y = 10 * T + Math.round(Math.sin(stateT / 8 + p.kind) * 2); return; }
      p.y = 10 * T;
      if (p.x !== 13 * T) { p.x += Math.sign(13 * T - p.x); return; }
      p.y -= 1; if (p.y > 7 * T) return;
      p.y = 7 * T; p.inNest = false; p.dir = [-1, 0]; p.acc = 0;
      return;
    }
    const ty = Math.round(p.y / T), tx = Math.round(p.x / T);
    let sp = p.eaten ? 2 : p.fright ? speedFor('fright') : (ty === 9 && (tx < 6 || tx > 20)) ? speedFor('tunnel') : speedFor('pest');
    stepMover(p, sp, pestDecide);
  }

  // ------------------------------------------------------------------ update
  function update() {
    const I = NA.input, Pr = I.pressed;
    stateT++;
    if (state === 'play' && Pr.start) { state = 'pause'; NA.sfx('pause'); return; }
    if (state === 'pause') { updatePause(); return; }
    if (state === 'ready') { if (stateT > 130) { state = 'play'; stateT = 0; NA.playMusic(music.play); } return; }
    if (state === 'dying') {
      if (stateT > 100) {
        lives--;
        if (lives <= 0) { state = 'over'; stateT = 0; const s = store(); if (score > s.hi) { s.hi = score; s.newHi = true; } else s.newHi = false; NA.persist(); return; }
        resetActors(); state = 'ready'; stateT = 40;
      }
      return;
    }
    if (state === 'clear') { if (stateT > 120) newRound(round + 1); return; }
    if (state === 'over') { updateOver(); return; }
    // input: buffered turn
    for (const k of ['left', 'right', 'up', 'down']) if (I.held[k]) { P.want = DIRS[k]; }
    // reverse instantly
    if (P.want[0] === -P.dir[0] && P.want[1] === -P.dir[1]) P.dir = P.want;
    stepMover(P, speedFor('player'), playerDecide);
    P.anim++;
    // flash
    if ((Pr.b || Pr.a) && flashes > 0) {
      flashes--; flashFx = 30; NA.sfx('bigjump');
      for (const p of pests) if (!p.inNest && !p.eaten && Math.hypot(p.x - P.x, p.y - P.y) < 4.5 * T) p.stun = 100;
    }
    if (flashFx > 0) flashFx--;
    // modes
    modeT++;
    const cyc = modeT % 1500;
    const nm = !(cyc < 360);
    if (nm !== chaseMode) { chaseMode = nm; for (const p of pests) if (!p.inNest && !p.fright) p.dir = [-p.dir[0], -p.dir[1]]; }
    if (powerT > 0) { powerT--; if (powerT === 0) { for (const p of pests) p.fright = false; NA.playMusic(music.play); } }
    for (const p of pests) updatePest(p);
    // bonus flower
    if (bonus) {
      bonus.t--;
      if (bonus.t <= 0) bonus = null;
      else if (Math.abs(P.x - bonus.x * T) < 5 && Math.abs(P.y - bonus.y * T) < 5) { score += 500; pops.push({ x: P.x, y: P.y, txt: '500', t: 0 }); NA.sfx('heart'); bonus = null; bonus = { done: true, t: 0 }; }
    }
    if (bonus && bonus.done) bonus = null;
    // collisions
    for (const p of pests) {
      if (p.inNest || p.eaten) continue;
      if (Math.abs(p.x - P.x) < 6 && Math.abs(p.y - P.y) < 6) {
        if (p.fright) {
          p.eaten = 1; p.fright = false; eatChain++;
          const pts = 100 * Math.pow(2, eatChain);
          score += pts; pops.push({ x: p.x, y: p.y, txt: String(pts), t: 0 }); NA.sfx('stomp');
        } else if (p.stun > 0) {
          // stunned pests are harmless
        } else { state = 'dying'; stateT = 0; NA.stopMusic(); NA.sfx('hurt'); return; }
      }
    }
    for (const p of pops) p.t++;
    pops = pops.filter((p) => p.t < 50);
  }

  // pause / game over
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
    NA.input.controls = false;
    const items = pauseItems(), Pr = NA.input.pressed;
    if (Pr.up) sel = (sel + items.length - 1) % items.length;
    if (Pr.down) sel = (sel + 1) % items.length;
    for (let i = 0; i < items.length; i++) if (NA.tapIn(pRect(i).x, pRect(i).y, 120, 16)) { NA.sfx('confirm'); items[i].act(); NA.input.clearTouches(); return; }
    if (Pr.a) { items[sel].act(); NA.input.clearTouches(); } else if (Pr.start) state = 'play';
  }
  function updateOver() {
    NA.input.controls = false;
    if (stateT < 60) return;
    const W = NA.W;
    if (NA.tapIn(W / 2 - 86, 130, 80, 18) || NA.input.pressed.a) { NA.sfx('confirm'); startGame(); }
    else if (NA.tapIn(W / 2 + 6, 130, 80, 18) || NA.input.pressed.b) { NA.sfx('confirm'); NA.setScreen(NA.menuScreen); }
  }
  function startGame() { score = 0; lives = 3; frightCount = 0; newRound(1); NA.input.controls = true; }

  // ------------------------------------------------------------------ draw
  function drawActor(c, img, x, y, dir, flipOnly) {
    const cx = ox + x + 4, cy = TOP + y + 4;
    c.save(); c.translate(Math.round(cx), Math.round(cy));
    if (!flipOnly) {
      if (dir[0] < 0) c.scale(-1, 1);
      else if (dir[1] < 0) c.rotate(-Math.PI / 2);
      else if (dir[1] > 0) c.rotate(Math.PI / 2);
    } else if (dir[0] > 0) c.scale(-1, 1);
    c.drawImage(img, -Math.floor(img.width / 2), -Math.floor(img.height / 2));
    c.restore();
  }
  function draw(c) {
    const W = NA.W;
    ox = Math.round((W - MW * T) / 2);
    c.fillStyle = '#070b1c'; c.fillRect(0, 0, W, NA.H);
    // stars in margins
    for (let i = 0; i < 30; i++) { c.fillStyle = (stateT + i * 13) % 90 < 45 ? '#3a4a8a' : '#8a9aff'; c.fillRect(NA.hash(i, 1) * W, 12 + NA.hash(i, 2) * 168, 1, 1); }
    const blink = state === 'clear' && (stateT >> 3) % 2;
    c.globalAlpha = blink ? 0.4 : 1;
    c.drawImage(wallImg, ox, TOP);
    c.globalAlpha = 1;
    // dots
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const t = maze[y * MW + x];
      if (t === DOT) { c.fillStyle = '#9ef0ff'; c.fillRect(ox + x * T + 3, TOP + y * T + 3, 2, 2); }
      else if (t === POWER && (stateT >> 3) % 4) {
        c.fillStyle = '#ff8a3d'; c.fillRect(ox + x * T + 1, TOP + y * T + 2, 6, 4); c.fillRect(ox + x * T + 2, TOP + y * T + 1, 4, 6);
        c.fillStyle = '#ffe0a0'; c.fillRect(ox + x * T + 2, TOP + y * T + 2, 2, 2);
      }
    }
    if (bonus && !bonus.done) c.drawImage(flower, ox + bonus.x * T, TOP + bonus.y * T);
    // glow under Glim
    if (state !== 'over') {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.18 + (powerT > 0 ? 0.12 : 0) + Math.sin(stateT / 6) * 0.04;
      const r = powerT > 0 ? 26 : 18;
      c.drawImage(NA.nibArt.light, ox + P.x + 4 - r, TOP + P.y + 4 - r, r * 2, r * 2);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      if (flashFx > 0) {
        c.strokeStyle = '#fff6a0'; c.globalAlpha = flashFx / 30;
        c.beginPath(); c.arc(ox + P.x + 4, TOP + P.y + 4, (30 - flashFx) * 1.4 + 4, 0, 7); c.stroke(); c.globalAlpha = 1;
      }
    }
    // pests
    for (const p of pests) {
      const f = (stateT >> 3) & 1;
      if (p.eaten) {
        c.fillStyle = '#ffffff'; c.globalAlpha = 0.6;
        c.fillRect(ox + p.x + 1, TOP + p.y + 3, 2, 2); c.fillRect(ox + p.x + 5, TOP + p.y + 3, 2, 2); c.globalAlpha = 1;
        continue;
      }
      let img = PESTS[p.kind].img[f];
      if (p.fright) img = powerT < 90 && (stateT >> 3) % 2 ? scaredW[f] : scared[f];
      drawActor(c, img, p.x, p.y, p.dir, true);
      if (p.stun > 0) { c.fillStyle = '#fff6a0'; const a = stateT / 6; for (let k = 0; k < 3; k++) c.fillRect(ox + p.x + 4 + Math.cos(a + k * 2.1) * 5, TOP + p.y - 1 + Math.sin(a + k * 2.1) * 2, 1, 1); }
    }
    // Glim
    if (state === 'dying') {
      const k = Math.min(1, stateT / 80);
      c.globalAlpha = 1 - k;
      drawActor(c, glimF[(stateT >> 2) & 1], P.x, P.y - k * 10, P.dir);
      c.globalAlpha = 1;
    } else if (state !== 'over') drawActor(c, glimF[(P.anim >> 2) & 1], P.x, P.y, P.dir);
    for (const p of pops) NA.text(c, p.txt, ox + p.x + 4, TOP + p.y - p.t * 0.3, '#fff6a0', { align: 'center', shadow: K });
    // HUD
    c.fillStyle = '#070b1c'; c.fillRect(0, 0, W, TOP);
    NA.text(c, 'SCORE ' + score, 4, 3, '#fff');
    NA.text(c, 'HI ' + Math.max(store().hi, score), W / 2, 3, '#ffd23f', { align: 'center' });
    NA.text(c, 'R' + round, W - 38, 3, '#9edcff');
    for (let i = 0; i < lives - 1; i++) c.drawImage(glimF[0], W - 92 + i * 10, 2, 8, 7);
    for (let i = 0; i < flashes; i++) { c.fillStyle = '#fff6a0'; c.fillRect(W - 60 + i * 5, 4, 3, 3); }
    if (state === 'ready') {
      NA.text(c, round === 1 && stateT < 130 ? 'READY?' : 'ROUND ' + round, W / 2, TOP + 15 * T - 10, '#ffd23f', { align: 'center', shadow: K });
      if (round === 1) NA.text(c, 'EAT ALL THE DEWDROPS. B = FLASH', W / 2, TOP + 17 * T + 1, '#9edcff', { align: 'center', shadow: K });
    }
    if (state === 'clear') NA.text(c, 'GARDEN CLEAR!', W / 2, TOP + 15 * T - 10, '#ffd23f', { align: 'center', shadow: K });
    if (state === 'pause') {
      c.fillStyle = '#000000a0'; c.fillRect(0, 0, W, NA.H);
      NA.ui.panel(c, W / 2 - 70, 30, 140, 132);
      NA.text(c, 'PAUSED', W / 2, 38, '#ffd23f', { align: 'center', scale: 2 });
      pauseItems().forEach((it, i) => NA.ui.button(c, Object.assign(pRect(i), { label: it.label }), i === sel));
    }
    if (state === 'over') {
      c.fillStyle = '#000000a0'; c.fillRect(0, 0, W, NA.H);
      NA.ui.panel(c, W / 2 - 100, 30, 200, 124);
      NA.text(c, 'GAME OVER', W / 2, 40, '#ff7a9a', { align: 'center', scale: 2 });
      NA.text(c, 'SCORE  ' + score, W / 2, 66, '#fff', { align: 'center' });
      NA.text(c, 'ROUND  ' + round, W / 2, 78, '#9edcff', { align: 'center' });
      NA.text(c, store().newHi ? 'NEW HIGH SCORE!' : 'HIGH SCORE ' + store().hi, W / 2, 96, '#ffd23f', { align: 'center' });
      if (stateT > 60) {
        NA.ui.button(c, { x: W / 2 - 86, y: 130, w: 80, h: 18, label: 'AGAIN  A' }, true);
        NA.ui.button(c, { x: W / 2 + 6, y: 130, w: 80, h: 18, label: 'ARCADE  B' }, false);
      }
    }
  }

  const playScreen = {
    enter() { startGame(); },
    update() { NA.input.controls = state !== 'over' && state !== 'pause'; update(); },
    draw,
    exit() { NA.stopMusic(); },
  };

  NA.registerGame({
    id: 'glim', title: "GLIM'S NIGHT GARDEN", genre: 'MAZE CHASE', colors: ['#0a1a3a', '#245e34'],
    screen: playScreen,
    art(c, x, y, w, h, t) {
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.fillStyle = '#070b1c'; c.fillRect(x, y, w, h);
      c.fillStyle = '#245e34';
      c.fillRect(x + 4, y + 8, w - 8, 4); c.fillRect(x + 4, y + h - 12, w - 8, 4); c.fillRect(x + 4, y + 8, 4, h - 16); c.fillRect(x + w - 8, y + 8, 4, h - 16);
      c.fillRect(x + 20, y + 24, w - 40, 4); c.fillRect(x + 20, y + 34, 18, 4); c.fillRect(x + w - 38, y + 34, 18, 4);
      c.fillStyle = '#9ef0ff';
      for (let i = 0; i < 9; i++) c.fillRect(x + 12 + i * 8, y + 17, 2, 2);
      const gx = x + 12 + ((t >> 1) % 70);
      c.drawImage(glimF[(t >> 2) & 1], gx, y + 14);
      c.drawImage(PESTS[0].img[(t >> 3) & 1], gx - 22, y + 14);
      c.drawImage(PESTS[1].img[(t >> 3) & 1], x + 30, y + h - 26);
      c.restore();
    },
  });
  NA.glim = { makeMaze, checkMaze, playScreen, get state() { return { maze, P, pests, state, score, dotsLeft }; } };
})();
