// Jelly Jar: an original falling-pair puzzle. Drop jelly pairs into the jar; four or more
// touching jellies of one colour wobble away, and falling jellies can set off chains.
'use strict';
(function () {
  const K = '#0a0716';
  const COLS = 6, ROWS = 12, C = 13;
  const PAL = [null, ['#ff4a6a', '#ffb0c0', '#a8203a'], ['#3ec8ff', '#c0f0ff', '#1a6aa8'], ['#5ad86a', '#c8ffc0', '#2a8a3a'], ['#ffd23f', '#fff6c0', '#c08a10'], ['#b06af0', '#e8c8ff', '#6a2aa8']];
  const STAR = 9;
  const music = {
    play: { bpm: 120, tracks: [
      { inst: 'pulse', vol: 0.07, notes: 'C5 . E5 G5 . E5 C5 . | D5 . F5 A5 . F5 D5 . | E5 . G5 B5 . G5 E5 . | F5 E5 D5 C5 . . G4 .' },
      { inst: 'pulse12', vol: 0.035, notes: NA.mus.arp([['C4', 'E4', 'G4'], ['D4', 'F4', 'A4'], ['E4', 'G4', 'B4'], ['F4', 'A4', 'C5']], [0, -1, 1, -1, 2, -1, 1, -1]) },
      { inst: 'triangle', vol: 0.22, notes: 'C3 . . C3 G2 . . . | D3 . . D3 A2 . . . | E3 . . E3 B2 . . . | F3 . . F3 G2 . . .' },
      { inst: 'drums', vol: 0.1, notes: 'k . h . s . h . k k h . s . h .' },
    ] },
  };
  let grid, cur, next, state, stateT, score, level, popped, chain, dropT, pops, popping, settleAcc, pairsN, lockDelay, ox, oy;
  const store = () => { if (!NA.save.jelly) NA.save.jelly = { hi: 0 }; return NA.save.jelly; };
  const g = (x, y) => (x < 0 || x >= COLS || y >= ROWS ? -1 : y < 0 ? 0 : grid[y][x]);
  const OFF = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  function nColors() { return level >= 6 ? 5 : 4; }
  function newPair() {
    pairsN++;
    const nc = nColors(), rc = () => 1 + Math.floor(Math.random() * nc);
    return { a: rc(), b: pairsN % 22 === 0 ? STAR : rc() };
  }
  function startGame() {
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    score = 0; level = 1; popped = 0; pairsN = 0; pops = []; popping = null;
    next = newPair();
    spawn();
    NA.playMusic(music.play);
  }
  function spawn() {
    cur = { x: 2, y: 0, rot: 0, a: next.a, b: next.b, fy: 0 };
    next = newPair();
    chain = 0; lockDelay = 0;
    if (g(2, 0) || g(2, 1)) { state = 'over'; stateT = 0; NA.stopMusic(); NA.sfx('hurt'); const s = store(); s.newHi = score > s.hi; if (s.newHi) s.hi = score; NA.persist(); return; }
    state = 'fall'; stateT = 0;
  }
  const cells = (p) => [[p.x, p.y, p.a], [p.x + OFF[p.rot][0], p.y + OFF[p.rot][1], p.b]];
  const fits = (p) => cells(p).every(([x, y]) => x >= 0 && x < COLS && y < ROWS && (y < 0 || !grid[y][x]));
  function tryMove(dx, dy) { const n = Object.assign({}, cur, { x: cur.x + dx, y: cur.y + dy }); if (fits(n)) { cur = n; return true; } return false; }
  function tryRotate(d) {
    const n = Object.assign({}, cur, { rot: (cur.rot + d + 4) % 4 });
    for (const [kx, ky] of [[0, 0], [1, 0], [-1, 0], [0, -1]]) {
      const m = Object.assign({}, n, { x: n.x + kx, y: n.y + ky });
      if (fits(m)) { cur = m; NA.sfx('select'); return; }
    }
    // swap when boxed in vertically
    if (cur.rot % 2 === 0) { cur = Object.assign({}, cur, { a: cur.b, b: cur.a }); NA.sfx('select'); }
  }
  function lock() {
    for (const [x, y, c] of cells(cur)) if (y >= 0) grid[y][x] = c;
    cur = null;
    NA.sfx('bump');
    state = 'settle'; stateT = 0;
  }
  function settleStep() {
    // drop every unsupported jelly by one row; return true if anything moved
    let moved = false;
    for (let y = ROWS - 2; y >= 0; y--) for (let x = 0; x < COLS; x++) if (grid[y][x] && !grid[y + 1][x]) { grid[y + 1][x] = grid[y][x]; grid[y][x] = 0; moved = true; }
    return moved;
  }
  function findPops() {
    const seen = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    const out = [];
    // stars: clear every jelly of the colour they rest on (or touch)
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (grid[y][x] === STAR) {
      const below = g(x, y + 1) > 0 && g(x, y + 1) !== STAR ? g(x, y + 1) : [g(x - 1, y), g(x + 1, y), g(x, y - 1)].find((c) => c > 0 && c !== STAR);
      const list = [[x, y]];
      if (below) for (let yy = 0; yy < ROWS; yy++) for (let xx = 0; xx < COLS; xx++) if (grid[yy][xx] === below) list.push([xx, yy]);
      out.push({ list, star: true });
      return out;
    }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = grid[y][x];
      if (!c || seen[y][x]) continue;
      const list = [], st = [[x, y]];
      seen[y][x] = true;
      while (st.length) {
        const [cx, cy] = st.pop(); list.push([cx, cy]);
        for (const [dx, dy] of OFF) { const nx = cx + dx, ny = cy + dy; if (g(nx, ny) === c && ny >= 0 && !seen[ny][nx]) { seen[ny][nx] = true; st.push([nx, ny]); } }
      }
      if (list.length >= 4) out.push({ list });
    }
    return out;
  }

  function update() {
    const I = NA.input, Pr = I.pressed;
    stateT++;
    for (const p of pops) p.t++;
    pops = pops.filter((p) => p.t < 50);
    if ((state === 'fall' || state === 'settle' || state === 'pop') && Pr.start) { state = 'pause:' + state; NA.sfx('pause'); return; }
    if (state.startsWith('pause')) { updatePause(); return; }
    if (state === 'over') { updateOver(); return; }
    if (state === 'fall') {
      // repeat-move left/right
      for (const [k, dx] of [['left', -1], ['right', 1]]) {
        if (Pr[k]) { cur.rep = 0; if (tryMove(dx, 0)) NA.sfx('pop'); }
        else if (I.held[k]) { cur.rep = (cur.rep || 0) + 1; if (cur.rep > 12 && cur.rep % 4 === 0) tryMove(dx, 0); }
      }
      if (Pr.a || Pr.up) tryRotate(1);
      if (Pr.b) tryRotate(-1);
      const speed = I.held.down ? 0.35 : Math.min(0.2, 0.018 + level * 0.008);
      cur.fy += speed;
      while (cur.fy >= 1) {
        cur.fy -= 1;
        if (!tryMove(0, 1)) { cur.fy = 0; lockDelay++; if (lockDelay > (I.held.down ? 1 : 2)) { lock(); return; } break; }
        else { lockDelay = 0; if (I.held.down) score += 1; }
      }
      return;
    }
    if (state === 'settle') {
      if (stateT % 3 === 0 && !settleStep()) {
        const found = findPops();
        if (found.length) {
          chain++;
          let n = 0; const cols = new Set();
          for (const f of found) { n += f.list.length; for (const [x, y] of f.list) cols.add(grid[y][x]); }
          const mult = [0, 1, 4, 8, 16, 32][Math.min(chain, 5)] * (1 + (cols.size - 1) * 0.5);
          const pts = Math.round(n * 10 * mult);
          score += pts; popped += n;
          popping = found; state = 'pop'; stateT = 0;
          const [fx, fy] = found[0].list[0];
          pops.push({ x: fx, y: fy, txt: (chain > 1 ? chain + ' CHAIN! ' : '') + '+' + pts, t: 0 });
          NA.sfx(chain > 1 ? 'shard' : found[0].star ? 'power' : 'gem');
          const nl = 1 + Math.floor(popped / 40);
          if (nl > level) { level = nl; pops.push({ x: 0, y: 4, txt: 'LEVEL ' + level, t: 0 }); NA.sfx('check'); }
        } else spawn();
      }
      return;
    }
    if (state === 'pop') {
      if (stateT > 24) { for (const f of popping) for (const [x, y] of f.list) grid[y][x] = 0; popping = null; state = 'settle'; stateT = 0; }
    }
  }
  let sel = 0;
  const pauseItems = () => {
    const st = NA.save.settings;
    return [
      { label: 'RESUME', act: () => { state = state.slice(6); } },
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
    if (Pr.a) { items[sel].act(); NA.input.clearTouches(); } else if (Pr.start) state = state.slice(6);
  }
  function updateOver() {
    if (stateT < 60) return;
    const W = NA.W;
    if (NA.tapIn(W / 2 - 86, 130, 80, 18) || NA.input.pressed.a) { NA.sfx('confirm'); startGame(); }
    else if (NA.tapIn(W / 2 + 6, 130, 80, 18) || NA.input.pressed.b) { NA.sfx('confirm'); NA.setScreen(NA.menuScreen); }
  }

  // ------------------------------------------------------------------ draw
  function jelly(c, px, py, col, t, nb, wob) {
    if (col === STAR) {
      const hue = ['#ff4a6a', '#ffd23f', '#5ad86a', '#3ec8ff', '#b06af0'][(t >> 3) % 5];
      c.fillStyle = K; c.beginPath(); c.arc(px + 6.5, py + 6.5, 6.5, 0, 7); c.fill();
      c.fillStyle = hue; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 2.6 : 5.6; c.lineTo(px + 6.5 + Math.cos(a) * r, py + 6.5 + Math.sin(a) * r); }
      c.fill(); return;
    }
    const [m, l, d] = PAL[col];
    const sq = wob ? Math.sin(t * 0.6) * 1.5 : 0;
    c.fillStyle = K;
    c.fillRect(px + 1, py + 2 - sq, C - 2, C - 3 + sq);
    c.fillRect(px + 2, py + 1 - sq, C - 4, C - 1 + sq);
    // bridges to same-colour neighbours
    if (nb[1]) c.fillRect(px + C - 2, py + 3, 3, C - 6);
    if (nb[2]) c.fillRect(px + 3, py + C - 2, C - 6, 3);
    c.fillStyle = m;
    c.fillRect(px + 2, py + 2 - sq, C - 4, C - 4 + sq);
    if (nb[1]) c.fillRect(px + C - 2, py + 4, 4, C - 8);
    if (nb[2]) c.fillRect(px + 4, py + C - 2, C - 8, 4);
    c.fillStyle = d; c.fillRect(px + 2, py + C - 4, C - 4, 2);
    c.fillStyle = l; c.fillRect(px + 3, py + 3 - sq, 3, 2); c.fillRect(px + 3, py + 5 - sq, 1, 1);
    // face
    const blink = ((t + px * 7 + py * 3) % 200) < 6;
    c.fillStyle = K;
    if (blink) { c.fillRect(px + 4, py + 6, 2, 1); c.fillRect(px + 8, py + 6, 2, 1); }
    else { c.fillRect(px + 4, py + 5, 2, 2); c.fillRect(px + 8, py + 5, 2, 2); }
    if (wob) { c.fillRect(px + 5, py + 9, 3, 1); }
    else c.fillRect(px + 6, py + 9, 2, 1);
  }
  function draw(c) {
    const W = NA.W, H = NA.H;
    const t = NA.frame;
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#2a1048'); gr.addColorStop(1, '#0c0618');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    // bubbles
    for (let i = 0; i < 16; i++) { const x = NA.hash(i, 3) * W, y = (H - ((t * (0.2 + NA.hash(i, 4) * 0.4) + NA.hash(i, 5) * H) % (H + 20))); c.fillStyle = '#ffffff18'; c.beginPath(); c.arc(x, y, 2 + NA.hash(i, 6) * 4, 0, 7); c.fill(); }
    ox = Math.round(W / 2 - (COLS * C) / 2); oy = 12;
    // jar
    c.fillStyle = '#9ef0ff40'; c.fillRect(ox - 5, oy - 4, COLS * C + 10, ROWS * C + 9);
    c.fillStyle = '#100820'; c.fillRect(ox - 2, oy, COLS * C + 4, ROWS * C + 2);
    c.fillStyle = '#c8f6ff'; c.fillRect(ox - 5, oy - 6, COLS * C + 10, 3);
    c.fillStyle = '#ffffff30'; c.fillRect(ox - 4, oy, 2, ROWS * C);
    c.fillStyle = '#ff4a6a30'; c.fillRect(ox + 2 * C, oy, 2 * C, C * 2);
    // grid jellies
    const popSet = new Set();
    if (popping) for (const f of popping) for (const [x, y] of f.list) popSet.add(y * COLS + x);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const col = grid[y][x];
      if (!col) continue;
      const pop = popSet.has(y * COLS + x);
      if (pop && stateT > 14 && (stateT >> 1) % 2) continue;
      jelly(c, ox + x * C, oy + y * C, col, t, [0, g(x + 1, y) === col && col !== STAR, g(x, y + 1) === col && col !== STAR], pop);
    }
    // current pair + ghost
    if (cur && state === 'fall') {
      let gy = cur.y; const probe = Object.assign({}, cur);
      while (fits(Object.assign(probe, { y: gy + 1 }))) gy++;
      c.globalAlpha = 0.25;
      for (const [x, y, col] of cells(Object.assign({}, cur, { y: gy }))) if (y >= 0) jelly(c, ox + x * C, oy + y * C, col, t, [0, 0, 0]);
      c.globalAlpha = 1;
      const fy = Math.round(cur.fy * C * 0.6);
      for (const [x, y, col] of cells(cur)) if (y >= 0) jelly(c, ox + x * C, oy + y * C + fy, col, t, [0, 0, 0]);
    }
    // side panels
    const lx = ox - 70, rx = ox + COLS * C + 12;
    NA.text(c, 'JELLY JAR', lx, 3, '#ff9ac0');
    NA.text(c, 'NEXT', rx, 16, '#c8b8ff');
    c.fillStyle = '#100820'; c.fillRect(rx - 2, 24, 18, 32);
    if (next) { jelly(c, rx, 26, next.b, t, [0, 0, 0]); jelly(c, rx, 26 + C, next.a, t, [0, 0, 0]); }
    NA.text(c, 'SCORE', lx, 16, '#c8b8ff'); NA.text(c, String(score), lx, 24, '#fff');
    NA.text(c, 'BEST', lx, 38, '#c8b8ff'); NA.text(c, String(Math.max(store().hi, score)), lx, 46, '#ffd23f');
    NA.text(c, 'LEVEL', lx, 60, '#c8b8ff'); NA.text(c, String(level), lx, 68, '#9ef0ff');
    if (score === 0 && state === 'fall') {
      NA.text(c, 'MATCH 4', rx, 66, '#9edcff'); NA.text(c, 'A: TURN', rx, 76, '#9edcff'); NA.text(c, 'DOWN: DROP', rx, 86, '#9edcff');
      NA.text(c, 'STARS POP', rx, 100, '#ffd23f'); NA.text(c, 'A COLOUR', rx, 108, '#ffd23f');
    }
    for (const p of pops) NA.text(c, p.txt, ox + (COLS * C) / 2, oy + p.y * C - p.t * 0.4, '#fff6a0', { align: 'center', shadow: K });
    if (state.startsWith('pause')) {
      c.fillStyle = '#000000a0'; c.fillRect(0, 0, W, H);
      NA.ui.panel(c, W / 2 - 70, 30, 140, 132);
      NA.text(c, 'PAUSED', W / 2, 38, '#ffd23f', { align: 'center', scale: 2 });
      pauseItems().forEach((it, i) => NA.ui.button(c, Object.assign(pRect(i), { label: it.label }), i === sel));
    }
    if (state === 'over') {
      c.fillStyle = '#000000a0'; c.fillRect(0, 0, W, H);
      NA.ui.panel(c, W / 2 - 100, 30, 200, 124);
      NA.text(c, 'JAR FULL!', W / 2, 40, '#ff7a9a', { align: 'center', scale: 2 });
      NA.text(c, 'SCORE  ' + score, W / 2, 66, '#fff', { align: 'center' });
      NA.text(c, 'LEVEL  ' + level, W / 2, 78, '#9edcff', { align: 'center' });
      NA.text(c, store().newHi ? 'NEW BEST SCORE!' : 'BEST ' + store().hi, W / 2, 96, '#ffd23f', { align: 'center' });
      if (stateT > 60) {
        NA.ui.button(c, { x: W / 2 - 86, y: 130, w: 80, h: 18, label: 'AGAIN  A' }, true);
        NA.ui.button(c, { x: W / 2 + 6, y: 130, w: 80, h: 18, label: 'ARCADE  B' }, false);
      }
    }
  }
  const playScreen = {
    enter() { startGame(); },
    update() { NA.input.controls = state !== 'over' && !state.startsWith('pause'); update(); },
    draw, exit() { NA.stopMusic(); },
  };
  NA.registerGame({
    id: 'jelly', title: 'JELLY JAR', genre: 'BLOCK PUZZLE', colors: ['#2a1048', '#0c0618'], screen: playScreen,
    art(c, x, y, w, h, t) {
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.fillStyle = '#1a0a30'; c.fillRect(x, y, w, h);
      const cols = [[1, 1, 2, 3, 3, 4], [2, 1, 2, 2, 3, 4], [2, 4, 4, 1, 1, 3]];
      const bx = x + (w - 6 * C) / 2;
      cols.forEach((row, j) => row.forEach((col, i) => jelly(c, bx + i * C, y + h - (3 - j) * C - 2, col, t, [0, row[i + 1] === col, cols[j + 1] && cols[j + 1][i] === col])));
      const fy = (t * 0.5) % 24;
      jelly(c, bx + 2 * C, y + 2 + fy, 5, t, [0, 0, 0]); jelly(c, bx + 3 * C, y + 2 + fy, 1, t, [0, 0, 0]);
      c.restore();
    },
  });
  NA.jelly = { playScreen, get state() { return { grid, cur, state, score, level }; } };
})();
