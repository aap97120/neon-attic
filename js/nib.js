// Nib's Lantern Quest: an original side-scrolling platformer.
'use strict';
(function () {
  const A = NA.nibArt, LV = NA.nibLevels;
  const T = 16, ROWS = 13, LH = ROWS * T;
  const EMPTY = 0, GROUND = 1, BRICK = 2, ONEWAY = 3, SPIKES = 4, QGEM = 5, QBERRY = 6, QHEART = 7, USED = 8, LAVA = 9;
  const isSolid = (t) => t === GROUND || t === BRICK || (t >= QGEM && t <= USED);
  const MAXH = 5;
  const EXTRA = 26; // camera may look below the level so the hero sits above the thumbs

  function store() {
    if (!NA.save.nib) NA.save.nib = { unlocked: 1, shards: {}, best: {}, done: {}, seenIntro: false };
    return NA.save.nib;
  }
  const fmtTime = (f) => { const s = Math.floor(f / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // ------------------------------------------------------------------ level building
  function buildLevel(idx) {
    const def = LV.list[idx];
    const rows = Array.from({ length: ROWS }, () => []);
    for (const name of def.chunks) {
      const ch = LV.chunks[name];
      if (!ch) throw new Error('missing chunk ' + name);
      const w = Math.max(...ch.map((r) => r.length));
      const pad = ROWS - ch.length;
      for (let r = 0; r < ROWS; r++) {
        const src = r < pad ? '' : ch[r - pad];
        for (let c = 0; c < w; c++) rows[r].push(src[c] || '.');
      }
    }
    const W = rows[0].length;
    const tiles = new Uint8Array(W * ROWS);
    const L = { def, idx, W, PW: W * T, tiles, ents: [], decor: [], start: { x: 32, y: 150 }, theme: def.theme, nShard: 0 };
    let hint = 0, mCount = 0;
    const tmap = { '#': GROUND, B: BRICK, '=': ONEWAY, '^': SPIKES, '?': QGEM, R: QBERRY, H: QHEART, L: LAVA };
    for (let c = 0; c < W; c++) {
      for (let r = 0; r < ROWS; r++) {
        const ch = rows[r][c];
        const x = c * T, y = r * T;
        if (tmap[ch] !== undefined) { tiles[r * W + c] = tmap[ch]; continue; }
        let e = null;
        let kind = ch;
        if (kind === 'e') { const s = def.enemies; kind = s[Math.floor(NA.hash(c, r, idx) * s.length)]; }
        switch (kind) {
          case 'P': L.start = { x: x + 3, y: y + T - 13 }; break;
          case 'o': e = { type: 'gem', x: x + 4, y: y + 4, w: 8, h: 8 }; break;
          case 'S': e = { type: 'shard', x: x + 2, y: y + 2, w: 12, h: 12, id: L.nShard++ }; break;
          case 'h': e = { type: 'heart', x: x + 3, y: y + 4, w: 10, h: 9 }; break;
          case 'T': e = { type: 'spring', x, y, w: 16, h: 16, sq: 0 }; break;
          case 'x': e = { type: 'crumble', x, y, w: 16, h: 10, ox: x, oy: y, t: 0, st: 0, vy: 0 }; break;
          case 'm': e = { type: 'plat', x, y, w: 48, h: 9, ox: x, oy: y, ax: 1, ay: 0, range: 80, t: (mCount++ % 2) * 159, dx: 0, dy: 0 }; break;
          case 'v': e = { type: 'plat', x, y, w: 48, h: 9, ox: x, oy: y, ax: 0, ay: -1, range: 112, t: ((c * 7) % 3) * 70, dx: 0, dy: 0 }; break;
          case 'w': e = enemy('grub', x, y); break;
          case 'f': e = enemy('frog', x, y); break;
          case 'b': e = enemy('moth', x, y); break;
          case 'k': e = enemy('thistle', x, y); break;
          case 'C': e = { type: 'post', x: x + 3, y: y + T - 30, w: 10, h: 30, lit: false }; break;
          case 'G': e = { type: 'gate', x: x - 8, y: y + T - 48, w: 32, h: 48, lit: false }; break;
          case 'I': e = { type: 'sign', x: x + 1, y: y + 6, w: 14, h: 10, text: def.hints[hint++] || '' }; break;
        }
        if (e) L.ents.push(e);
      }
    }
    // decor on ground tops
    for (let c = 0; c < W; c++)
      for (let r = 1; r < ROWS; r++) {
        if (tiles[r * W + c] === GROUND && tiles[(r - 1) * W + c] === EMPTY && rows[r - 1][c] === '.') {
          const h = NA.hash(c, r, 99);
          if (h < 0.3) L.decor.push({ x: c * T + ((h * 40) % 10) + 2, y: r * T, k: Math.floor(h * 1000) % 4 });
        }
      }
    return L;
  }
  function enemy(kind, x, y) {
    const dims = { grub: [14, 8], frog: [12, 9], moth: [14, 7], thistle: [13, 9] }[kind];
    const e = { type: 'enemy', kind, w: dims[0], h: dims[1], x: x + (16 - dims[0]) / 2, y: y + T - dims[1], vx: 0, vy: 0, t: 0, dead: 0, act: false };
    if (kind === 'grub') e.vx = -0.45;
    if (kind === 'thistle') e.vx = -0.35;
    if (kind === 'frog') e.timer = 60;
    if (kind === 'moth') { e.bx = e.x; e.by = y; e.y = y; }
    return e;
  }

  // ------------------------------------------------------------------ game state
  let L, P, cam, ents, parts, embers, pops, bumps, state, stateT, gemsLvl, shardsGot, check, timeF, banner, falls, dark, dctx;

  function tileAt(c, r) {
    if (c < 0 || c >= L.W) return GROUND;
    if (r < 0 || r >= ROWS) return EMPTY;
    return L.tiles[r * L.W + c];
  }
  function setTile(c, r, v) { L.tiles[r * L.W + c] = v; }

  function startLevel(idx) {
    L = buildLevel(idx);
    ents = L.ents;
    parts = []; embers = []; pops = []; bumps = {};
    P = { x: L.start.x, y: L.start.y, w: 10, h: 13, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, buf: 0, inv: 0, hearts: 3, power: false, anim: 0, land: 0, standOn: null, springLift: false };
    check = { x: L.start.x, y: L.start.y };
    cam = { x: 0, y: LH - NA.H + EXTRA, look: 0 };
    gemsLvl = 0; shardsGot = [false, false, false]; timeF = 0; falls = 0;
    state = 'play'; stateT = 0;
    banner = 150;
    snapCam();
    NA.playMusic(A.music[L.theme]);
  }
  function snapCam() {
    cam.x = NA.clamp(P.x - NA.W / 2, 0, Math.max(0, L.PW - NA.W));
    cam.y = NA.clamp(P.y - 100, 0, LH - NA.H + EXTRA);
  }

  // ------------------------------------------------------------------ physics helpers
  function moveX(o) {
    o.x += o.vx;
    o.hitWall = false;
    const top = Math.floor(o.y / T), bot = Math.floor((o.y + o.h - 0.01) / T);
    if (o.vx > 0) {
      const c = Math.floor((o.x + o.w - 0.01) / T);
      for (let r = top; r <= bot; r++) if (isSolid(tileAt(c, r))) { o.x = c * T - o.w; o.hitWall = true; break; }
    } else if (o.vx < 0) {
      const c = Math.floor(o.x / T);
      for (let r = top; r <= bot; r++) if (isSolid(tileAt(c, r))) { o.x = (c + 1) * T; o.hitWall = true; break; }
    }
    if (o.hitWall) o.vx = 0;
  }
  function moveY(o, oneway) {
    const prevBot = o.y + o.h;
    o.y += o.vy;
    o.landed = false; o.headHit = null;
    const l = Math.floor(o.x / T), rr = Math.floor((o.x + o.w - 0.01) / T);
    if (o.vy > 0) {
      const r = Math.floor((o.y + o.h - 0.01) / T);
      for (let c = l; c <= rr; c++) {
        const t = tileAt(c, r);
        if (isSolid(t) || (oneway && t === ONEWAY && prevBot <= r * T + 0.5)) { o.y = r * T - o.h; o.vy = 0; o.landed = true; break; }
      }
    } else if (o.vy < 0) {
      const r = Math.floor(o.y / T);
      let hit = [];
      for (let c = l; c <= rr; c++) if (isSolid(tileAt(c, r))) hit.push(c);
      if (hit.length) {
        o.y = (r + 1) * T; o.vy = 0;
        const mid = Math.floor((o.x + o.w / 2) / T);
        o.headHit = { c: hit.includes(mid) ? mid : hit[0], r };
      }
    }
  }
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function puff(x, y, n, col, spd) {
    for (let i = 0; i < n; i++)
      parts.push({ x, y, vx: (Math.random() - 0.5) * (spd || 1.5), vy: -Math.random() * (spd || 1.5), life: 20 + Math.random() * 15, col: col || '#fff', g: 0.05 });
  }
  function popText(x, y, txt, col) { pops.push({ x, y, txt, col: col || '#fff', t: 0 }); }

  function addGems(n, x, y) {
    gemsLvl += n;
    const s = store();
    s.gemBank = (s.gemBank || 0) + n;
    if (s.gemBank >= 50) {
      s.gemBank -= 50;
      if (P.hearts < MAXH) { P.hearts++; popText(x, y - 10, '+1 HEART', '#ff7a9a'); NA.sfx('heart'); }
    }
  }

  // ------------------------------------------------------------------ player
  function hurt(force) {
    if (P.inv > 0 && !force) return;
    if (P.power && !force) {
      P.power = false; P.inv = 90; NA.sfx('hurt');
      puff(P.x + 5, P.y + 6, 10, '#ff8a3d', 2);
      return;
    }
    P.hearts--; P.inv = 90;
    NA.sfx('hurt');
    P.vy = -3; P.vx = -P.face * 1.8;
    if (P.hearts <= 0) die();
  }
  function die() {
    state = 'dying'; stateT = 0; falls++;
    P.vy = -5; P.vx = 0;
    NA.stopMusic();
  }
  function lostToPit() {
    falls++;
    P.hearts--;
    NA.sfx('hurt');
    if (P.hearts <= 0) { die(); return; }
    respawn(false);
  }
  function respawn(full) {
    P.x = check.x; P.y = check.y; P.vx = 0; P.vy = 0; P.inv = 90; P.standOn = null;
    if (full) { P.hearts = 3; P.power = false; }
    embers = [];
    snapCam();
    // reset enemies nearby to their spawns is unnecessary; crumbles restore
    for (const e of ents) if (e.type === 'crumble') { e.st = 0; e.t = 0; e.x = e.ox; e.y = e.oy; e.vy = 0; }
  }

  function updatePlayer() {
    const I = NA.input.held, Pr = NA.input.pressed;
    const locked = state === 'goal';
    const dir = locked ? 1 : (I.right ? 1 : 0) - (I.left ? 1 : 0);
    const max = locked ? 0.9 : I.b ? 2.3 : 1.45;
    if (dir) {
      if (dir * P.vx < 0 && P.onGround) P.vx += dir * 0.3;
      else P.vx += dir * (P.onGround ? 0.14 : 0.1);
      if (Math.abs(P.vx) > max) P.vx += (dir * max - P.vx) * 0.12;
      P.face = dir;
    } else {
      P.vx *= P.onGround ? 0.78 : 0.97;
      if (Math.abs(P.vx) < 0.05) P.vx = 0;
    }
    if (!locked && Pr.a) P.buf = 7; else if (P.buf > 0) P.buf--;
    if (P.onGround) P.coyote = 6; else if (P.coyote > 0) P.coyote--;
    if (P.buf > 0 && P.coyote > 0) {
      P.vy = -5.0 - Math.abs(P.vx) * 0.18;
      P.buf = 0; P.coyote = 0; P.onGround = false; P.standOn = null;
      NA.sfx('jump');
      puff(P.x + 5, P.y + P.h, 4, '#ffffffa0', 1);
    }
    const g = P.vy < 0 && (I.a || P.springLift) ? 0.22 : 0.45;
    if (P.vy >= 0) P.springLift = false;
    P.vy = Math.min(P.vy + g, 5.5);

    // embers
    if (!locked && P.power && Pr.b && embers.length < 2) {
      embers.push({ x: P.x + (P.face > 0 ? P.w : -6), y: P.y + 3, w: 6, h: 6, vx: 3.2 * P.face, vy: 1, t: 0 });
      NA.sfx('ember');
    }

    // carried by platform
    if (P.standOn && (P.standOn.type === 'plat')) {
      P.x += P.standOn.dx;
      P.y = P.standOn.y - P.h;
    }
    const wasGround = P.onGround;
    moveX(P);
    if (P.x < 0) { P.x = 0; P.vx = 0; }
    if (P.x > L.PW - P.w) { P.x = L.PW - P.w; P.vx = 0; }
    const prevBot = P.y + P.h;
    moveY(P, true);
    P.onGround = P.landed;
    P.standOn = null;
    // solid entities: platforms, crumbles, springs
    if (P.vy >= 0) {
      for (const e of ents) {
        if (e.type !== 'plat' && e.type !== 'crumble' && e.type !== 'spring') continue;
        if (e.type === 'crumble' && e.st >= 3) continue;
        const top = e.type === 'spring' ? e.y + 6 : e.y;
        if (P.x + P.w <= e.x + 1 || P.x >= e.x + e.w - 1) continue;
        if (prevBot <= top + 1 + Math.max(0, e.dy || 0) + (e.type === 'crumble' && e.st === 2 ? e.vy : 0) && P.y + P.h >= top) {
          if (e.type === 'spring') {
            P.y = top - P.h; P.vy = -7.2; P.springLift = true; e.sq = 12; P.onGround = false;
            NA.sfx('spring'); puff(e.x + 8, top, 6, '#ffffff', 1.5);
            continue;
          }
          P.y = top - P.h; P.vy = 0; P.onGround = true; P.standOn = e;
          if (e.type === 'crumble' && e.st === 0) { e.st = 1; e.t = 0; }
        }
      }
    }
    if (P.headHit) {
      const { c, r } = P.headHit;
      const t = tileAt(c, r);
      bumps[r * L.W + c] = 8;
      if (t >= QGEM && t <= QHEART) {
        setTile(c, r, USED);
        if (t === QGEM) {
          NA.sfx('gem'); addGems(1, c * T, r * T);
          parts.push({ x: c * T + 4, y: r * T - 8, vx: 0, vy: -3, life: 24, img: A.gem, g: 0.25 });
        } else {
          NA.sfx('block');
          ents.push({ type: t === QBERRY ? 'berry' : 'heart', x: c * T + 3, y: r * T - 10, w: 10, h: 10, rise: 10 });
        }
      } else NA.sfx('bump');
      // knock enemies standing on the block
      for (const e of ents) if (e.type === 'enemy' && !e.dead && Math.abs(e.y + e.h - r * T) < 3 && e.x + e.w > c * T && e.x < c * T + T) killEnemy(e, 'flip');
    }
    if (P.onGround && !wasGround) { P.land = 6; if (prevBot < P.y + P.h - 0) {} puff(P.x + 5, P.y + P.h, 3, '#ffffff80', 0.8); }
    if (P.land > 0) P.land--;
    if (P.inv > 0) P.inv--;
    P.anim += Math.abs(P.vx) * 0.12;

    // hazards
    const cx0 = Math.floor((P.x + 1) / T), cx1 = Math.floor((P.x + P.w - 1) / T);
    const ry0 = Math.floor((P.y + 2) / T), ry1 = Math.floor((P.y + P.h - 1) / T);
    for (let c = cx0; c <= cx1; c++)
      for (let r = ry0; r <= ry1; r++) {
        const t = tileAt(c, r);
        if (t === SPIKES && P.y + P.h > r * T + 7) { if (P.inv <= 0) { hurt(); P.vy = -4.5; } }
        if (t === LAVA && P.y + P.h > r * T + 5) { puff(P.x + 5, P.y + 10, 12, '#ff8a3d', 2.5); lostToPit(); return; }
      }
    if (P.y > LH + 44) lostToPit();
  }

  function killEnemy(e, how) {
    if (e.dead) return;
    e.dead = how === 'stomp' ? 1 : 2;
    e.dt = 0;
    if (how !== 'stomp') { e.vy = -3; e.vx = (Math.random() - 0.5) * 2; }
    NA.sfx('stomp');
    puff(e.x + e.w / 2, e.y + e.h / 2, 6, '#ffffff', 1.5);
    addGems(0);
    popText(e.x, e.y - 6, '100', '#fff6a0');
  }

  // ------------------------------------------------------------------ entities
  function updateEnts() {
    const actL = cam.x - 48, actR = cam.x + NA.W + 48;
    for (const e of ents) {
      switch (e.type) {
        case 'plat': {
          e.t++;
          const span = e.range, mv = span / 0.7, dw = 45, per = (mv + dw) * 2;
          const tt = e.t % per;
          const off = tt < mv ? (tt / mv) * span : tt < mv + dw ? span : tt < mv * 2 + dw ? (1 - (tt - mv - dw) / mv) * span : 0;
          const nx = e.ox + e.ax * off, ny = e.oy + e.ay * off;
          e.dx = nx - e.x; e.dy = ny - e.y; e.x = nx; e.y = ny;
          break;
        }
        case 'crumble':
          if (e.st === 1) { e.t++; if (e.t > 26) { e.st = 2; NA.sfx('crumble'); } }
          else if (e.st === 2) { e.t++; if (e.t > 40) { e.vy = Math.min(e.vy + 0.3, 5); e.y += e.vy; if (e.y > LH + 20) { e.st = 3; e.t = 0; } } }
          else if (e.st === 3) { e.t++; if (e.t > 200) { e.st = 0; e.x = e.ox; e.y = e.oy; e.vy = 0; e.t = 0; if (overlap(e, P)) e.st = 3; } }
          break;
        case 'spring': if (e.sq > 0) e.sq--; break;
        case 'enemy': updateEnemy(e, actL, actR); break;
        case 'berry': case 'heart': if (e.rise > 0) { e.rise--; } break;
      }
    }
    // collisions with player
    if (state !== 'play') return;
    for (const e of ents) {
      if (e.gone) continue;
      if (e.type === 'enemy') {
        if (e.dead || !overlap(P, e)) continue;
        const stompable = e.kind !== 'thistle';
        if (stompable && P.vy > 0 && P.y + P.h - P.vy <= e.y + 5) {
          killEnemy(e, 'stomp');
          P.vy = NA.input.held.a ? -5.4 : -3.8;
          P.springLift = NA.input.held.a;
        } else hurt();
      } else if (e.type === 'gem' && overlap(P, e)) {
        e.gone = true; NA.sfx('gem'); addGems(1, e.x, e.y); puff(e.x + 4, e.y + 4, 4, '#b8f6ff', 1);
      } else if (e.type === 'shard' && overlap(P, e)) {
        e.gone = true; shardsGot[e.id] = true; NA.sfx('shard');
        popText(e.x - 20, e.y - 8, 'STAR SHARD!', '#ffd23f'); puff(e.x + 6, e.y + 6, 14, '#ffd23f', 2.5);
      } else if (e.type === 'heart' && !e.rise && overlap(P, e)) {
        e.gone = true; NA.sfx('heart'); if (P.hearts < MAXH) P.hearts++; popText(e.x - 10, e.y - 6, '+1 HEART', '#ff7a9a');
      } else if (e.type === 'berry' && !e.rise && overlap(P, e)) {
        e.gone = true; NA.sfx('power'); P.power = true; popText(e.x - 30, e.y - 6, 'EMBERS! PRESS B', '#ff8a3d');
        puff(P.x + 5, P.y + 6, 16, '#ffd23f', 2.5);
      } else if (e.type === 'post' && !e.lit && P.x + P.w > e.x && P.x < e.x + e.w) {
        e.lit = true; check = { x: e.x, y: e.y + e.h - P.h }; NA.sfx('check'); puff(e.x + 5, e.y + 4, 12, '#ffd23f', 2);
        popText(e.x - 22, e.y - 10, 'LANTERN LIT', '#ffd23f');
      } else if (e.type === 'gate' && P.x + P.w > e.x + 12) {
        state = 'goal'; stateT = 0; e.lit = true;
        NA.stopMusic(); NA.playMusic(A.music.clear);
        puff(e.x + 16, e.y + 12, 30, '#ffd23f', 3);
      }
    }
    ents = ents.filter((e) => !e.gone);
    L.ents = ents;
  }

  function updateEnemy(e, actL, actR) {
    if (e.dead) {
      e.dt++;
      if (e.dead === 2) { e.vy += 0.3; e.y += e.vy; e.x += e.vx; if (e.y > LH + 30) e.gone = true; }
      else if (e.dt > 24) e.gone = true;
      return;
    }
    if (!e.act) { if (e.x < actR && e.x + e.w > actL) e.act = true; else return; }
    e.t++;
    // embers
    for (const m of embers) if (!m.dead && overlap(m, e)) { m.dead = true; killEnemy(e, 'flip'); return; }
    switch (e.kind) {
      case 'grub':
      case 'thistle': {
        e.vy = Math.min(e.vy + 0.3, 5);
        moveX(e);
        if (e.hitWall) e.vx = e.kind === 'grub' ? (e.lastDir || -1) * -0.45 : (e.lastDir || -1) * -0.35;
        moveY(e, true);
        if (e.landed) {
          const fx = e.vx < 0 ? e.x - 1 : e.x + e.w + 1;
          const below = tileAt(Math.floor(fx / T), Math.floor((e.y + e.h + 2) / T));
          if (!isSolid(below) && below !== ONEWAY) e.vx = -e.vx;
        }
        if (e.vx) e.lastDir = Math.sign(e.vx);
        break;
      }
      case 'frog': {
        e.vy = Math.min(e.vy + 0.3, 5);
        moveX(e);
        if (e.hitWall) e.vx = 0;
        moveY(e, true);
        if (e.landed) {
          e.vx = 0;
          if (--e.timer <= 0) { e.vy = -4.4; e.vx = P.x < e.x ? -1.1 : 1.1; e.timer = 70 + ((NA.hash(e.t, e.x | 0) * 60) | 0); e.face = Math.sign(e.vx); }
        }
        if (e.y > LH + 30) e.gone = true;
        break;
      }
      case 'moth': {
        const nx = e.bx + Math.sin(e.t * 0.018) * 34;
        e.face = nx > e.x ? 1 : -1;
        e.x = nx;
        e.y = e.by + Math.sin(e.t * 0.06) * 14;
        break;
      }
    }
    if (e.y > LH + 30) e.gone = true;
  }

  function updateEmbers() {
    for (const m of embers) {
      m.t++;
      m.vy = Math.min(m.vy + 0.3, 4);
      moveX(m);
      if (m.hitWall) m.dead = true;
      moveY(m, true);
      if (m.landed) m.vy = -2.8;
      if (m.t > 110 || m.x < cam.x - 20 || m.x > cam.x + NA.W + 20 || m.y > LH) m.dead = true;
      if (m.dead) { puff(m.x + 3, m.y + 3, 4, '#ff8a3d', 1); }
    }
    embers = embers.filter((m) => !m.dead);
  }

  function updateCam() {
    cam.look += (P.face * 28 - cam.look) * 0.04;
    const tx = NA.clamp(P.x + P.w / 2 - NA.W / 2 + cam.look, 0, Math.max(0, L.PW - NA.W));
    cam.x += (tx - cam.x) * 0.15;
    const ty = NA.clamp(P.y - 96, 0, LH - NA.H + EXTRA);
    cam.y += (ty - cam.y) * 0.1;
  }

  // ------------------------------------------------------------------ main update
  function update() {
    const Pr = NA.input.pressed;
    if (state === 'play' && Pr.start) { openPause(); return; }
    if (state === 'pause') { updatePause(); return; }
    if (state === 'clear') { updateClear(); return; }
    stateT++;
    if (banner > 0) banner--;
    for (const k in bumps) if (--bumps[k] <= 0) delete bumps[k];
    if (state === 'dying') {
      P.vy += 0.3; P.y += P.vy;
      if (stateT > 90) { state = 'play'; respawn(true); NA.playMusic(A.music[L.theme]); }
      updateParts();
      return;
    }
    if (state === 'play') timeF++;
    updatePlayer();
    updateEnts();
    updateEmbers();
    updateParts();
    updateCam();
    if (state === 'goal') {
      if (stateT % 6 === 0) puff(L.PW - 200 + Math.random() * 60, 60 + Math.random() * 60, 3, ['#ffd23f', '#ff7a9a', '#3ee0ff'][stateT % 3], 2);
      if (stateT > 150) finishLevel();
    }
  }
  function updateParts() {
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; p.life--; }
    parts = parts.filter((p) => p.life > 0);
    for (const p of pops) p.t++;
    pops = pops.filter((p) => p.t < 60);
  }

  // ------------------------------------------------------------------ level clear
  let clearInfo = null, menuSel = 0;
  function finishLevel() {
    const s = store();
    const id = L.idx;
    const prevShards = s.shards[id] || [false, false, false];
    const merged = prevShards.map((v, i) => v || shardsGot[i]);
    s.shards[id] = merged;
    const newBest = !s.best[id] || timeF < s.best[id];
    if (newBest) s.best[id] = timeF;
    s.done[id] = true;
    s.unlocked = Math.max(s.unlocked, Math.min(LV.list.length, id + 2));
    NA.persist();
    clearInfo = { gems: gemsLvl, got: shardsGot.slice(), all: merged, time: timeF, best: s.best[id], newBest, falls, last: id === LV.list.length - 1 };
    state = 'clear'; stateT = 0; menuSel = 0;
  }
  function clearButtons() {
    const W = NA.W, y = 140;
    return clearInfo.last
      ? [{ x: W / 2 - 40, y, w: 80, h: 18, label: 'THE END', act: () => NA.setScreen(endingScreen) }]
      : [
          { x: W / 2 - 86, y, w: 80, h: 18, label: 'NEXT >', act: () => { startLevel(L.idx + 1); } },
          { x: W / 2 + 6, y, w: 80, h: 18, label: 'MAP', act: () => NA.setScreen(mapScreen, L.idx + 1) },
        ];
  }
  function updateClear() {
    stateT++;
    NA.input.controls = false;
    if (stateT < 30) return;
    const btns = clearButtons();
    const Pr = NA.input.pressed;
    if (Pr.left || Pr.up) { menuSel = 0; NA.sfx('select'); }
    if (Pr.right || Pr.down) { menuSel = btns.length - 1; NA.sfx('select'); }
    for (let i = 0; i < btns.length; i++) {
      const b = btns[i];
      if (NA.tapIn(b.x, b.y, b.w, b.h)) { NA.sfx('confirm'); NA.input.controls = true; b.act(); return; }
    }
    if (Pr.a || Pr.start) { NA.sfx('confirm'); NA.input.controls = true; btns[menuSel].act(); }
    else if (Pr.b && btns.length > 1) { NA.sfx('confirm'); btns[1].act(); }
  }

  // ------------------------------------------------------------------ pause
  function pauseItems() {
    const st = NA.save.settings;
    return [
      { label: 'RESUME', act: () => closePause() },
      { label: 'RESTART LEVEL', act: () => { startLevel(L.idx); NA.input.controls = true; } },
      { label: 'MUSIC: ' + (st.music ? 'ON' : 'OFF'), act: () => NA.setMusicOn(!st.music) },
      { label: 'SOUNDS: ' + (st.sfx ? 'ON' : 'OFF'), act: () => NA.setSfxOn(!st.sfx) },
      { label: 'LEVEL MAP', act: () => NA.setScreen(mapScreen, L.idx) },
    ];
  }
  function openPause() { state = 'pause'; menuSel = 0; NA.input.controls = false; NA.input.clearTouches(); NA.sfx('pause'); }
  function closePause() { state = 'play'; NA.input.controls = true; NA.input.clearTouches(); }
  function pauseRect(i) { return { x: NA.W / 2 - 60, y: 50 + i * 20, w: 120, h: 16 }; }
  function updatePause() {
    const items = pauseItems(), Pr = NA.input.pressed;
    if (Pr.up) { menuSel = (menuSel + items.length - 1) % items.length; NA.sfx('select'); }
    if (Pr.down) { menuSel = (menuSel + 1) % items.length; NA.sfx('select'); }
    for (let i = 0; i < items.length; i++) {
      const r = pauseRect(i);
      if (NA.tapIn(r.x, r.y, r.w, r.h)) { menuSel = i; NA.sfx('confirm'); items[i].act(); return; }
    }
    if (NA.tapIn(NA.W - 34, 0, 34, 30)) { closePause(); return; }
    if (Pr.a) { NA.sfx('confirm'); items[menuSel].act(); }
    else if (Pr.start || Pr.b) closePause();
  }

  // ------------------------------------------------------------------ drawing
  function drawBg(c) {
    const bg = A.buildBg(L.theme);
    c.drawImage(bg.sky, 0, 0, NA.W, NA.H);
    const layer = (img, f, yo) => {
      const off = -((cam.x * f) % 512);
      const y = Math.round(yo - (cam.y - (LH - NA.H)) * f * 0.5 - EXTRA * 0.5);
      for (let x = Math.floor(off); x < NA.W; x += 512) c.drawImage(img, x, y);
    };
    layer(bg.far, 0.1, 0);
    layer(bg.mid, 0.3, 4);
    layer(bg.near, 0.55, 8);
  }
  function drawTiles(c) {
    const ts = A.buildTiles(L.theme);
    const c0 = Math.max(0, Math.floor(cam.x / T)), c1 = Math.min(L.W - 1, Math.floor((cam.x + NA.W) / T));
    const ox = Math.round(cam.x), oy = Math.round(cam.y);
    for (let r = 0; r < ROWS; r++)
      for (let cc = c0; cc <= c1; cc++) {
        const t = L.tiles[r * L.W + cc];
        if (!t) continue;
        const x = cc * T - ox;
        let y = r * T - oy;
        const bk = bumps[r * L.W + cc];
        if (bk) y -= Math.sin((bk / 8) * Math.PI) * 4;
        let img;
        if (t === GROUND) {
          const m = (tileAt(cc, r - 1) !== GROUND && !isSolid(tileAt(cc, r - 1)) ? 1 : 0) |
            (cc > 0 && tileAt(cc - 1, r) !== GROUND ? 2 : 0) | (cc < L.W - 1 && tileAt(cc + 1, r) !== GROUND ? 4 : 0) |
            (r < ROWS - 1 && tileAt(cc, r + 1) !== GROUND ? 8 : 0);
          img = ts.ground[m];
        } else if (t === BRICK) img = ts.brick;
        else if (t === ONEWAY) img = ts.oneway;
        else if (t === SPIKES) img = ts.spikes;
        else if (t >= QGEM && t <= QHEART) img = ts.qblock;
        else if (t === USED) img = ts.used;
        else if (t === LAVA) img = ts.lava[((NA.frame >> 3) + cc) & 3];
        c.drawImage(img, x, y);
      }
    // solid ground continues below the level
    if (oy > LH - NA.H) {
      for (let cc = c0; cc <= c1; cc++) {
        const t = L.tiles[(ROWS - 1) * L.W + cc];
        if (t !== GROUND) continue;
        const img = ts.ground[(cc > 0 && tileAt(cc - 1, ROWS - 1) !== GROUND ? 2 : 0) | (cc < L.W - 1 && tileAt(cc + 1, ROWS - 1) !== GROUND ? 4 : 0)];
        c.drawImage(img, cc * T - ox, LH - oy);
        c.drawImage(img, cc * T - ox, LH + T - oy);
      }
    }
    // decor
    for (const d of L.decor) {
      const x = d.x - ox, y = d.y - oy;
      if (x < -8 || x > NA.W + 8) continue;
      if (L.theme === 'meadow') {
        if (d.k < 2) { c.fillStyle = '#2f8a2a'; c.fillRect(x + 1, y - 4, 1, 4); c.fillStyle = d.k ? '#ff7a9a' : '#fff07a'; c.fillRect(x, y - 6, 3, 2); c.fillStyle = '#fff'; c.fillRect(x + 1, y - 6, 1, 1); }
        else { c.fillStyle = '#2f8a2a'; c.fillRect(x, y - 3, 1, 3); c.fillRect(x + 2, y - 4, 1, 4); c.fillRect(x + 4, y - 2, 1, 2); }
      } else if (L.theme === 'cave') {
        c.fillStyle = d.k & 1 ? '#4ad8c8' : '#b88aff';
        c.fillRect(x + 1, y - 5, 2, 5); c.fillRect(x - 1, y - 3, 2, 3); c.fillRect(x + 3, y - 2, 2, 2);
        c.fillStyle = '#fff'; c.fillRect(x + 1, y - 5, 1, 2);
      } else {
        if (d.k < 2) { c.fillStyle = '#8a7fa8'; c.fillRect(x + 1, y - 9, 1, 9); c.fillStyle = d.k ? '#ff5a7a' : '#5ac8ff'; c.fillRect(x + 2, y - 9, 4, 3); }
      }
    }
  }
  function drawEnts(c) {
    const ox = Math.round(cam.x), oy = Math.round(cam.y);
    const f = NA.frame;
    const ts = A.buildTiles(L.theme);
    for (const e of ents) {
      const x = Math.round(e.x) - ox, y = Math.round(e.y) - oy;
      if (x < -40 || x > NA.W + 40) continue;
      switch (e.type) {
        case 'gem': {
          const ph = (f / 8 + e.x / 32) % 4 | 0, ws = [8, 6, 2, 6][ph];
          c.drawImage(A.gem, x + (8 - ws) / 2, y + Math.round(Math.sin(f / 15 + e.x) * 1), ws, 7);
          break;
        }
        case 'shard': {
          const bob = Math.round(Math.sin(f / 12) * 2);
          c.drawImage(A.shard, x, y + bob);
          if ((f >> 3) % 4 === 0) { c.fillStyle = '#fff'; c.fillRect(x + 10, y + bob, 1, 1); c.fillRect(x + 1, y + 6 + bob, 1, 1); }
          break;
        }
        case 'heart': c.drawImage(A.heart, x, y + e.rise + Math.round(Math.sin(f / 10))); break;
        case 'berry': c.drawImage(A.berry, x, y + e.rise + Math.round(Math.sin(f / 10))); break;
        case 'spring': c.drawImage(ts.spring[e.sq > 0 ? 1 : 0], x, y); break;
        case 'crumble': {
          if (e.st >= 3) break;
          const sh = e.st >= 1 ? (Math.random() - 0.5) * (e.st === 2 ? 2 : 1) : 0;
          c.drawImage(ts.crumble, x + Math.round(sh), y);
          break;
        }
        case 'plat': c.drawImage(ts.plat, x, y); break;
        case 'post': c.drawImage(A.post[e.lit ? 1 : 0], x, y); break;
        case 'gate': c.drawImage(A.gate[e.lit ? 1 : 0], x, y); break;
        case 'sign': {
          c.drawImage(A.sign, x, y);
          if (e.text && Math.abs(P.x + 5 - (e.x + 7)) < 40) {
            const tw = NA.textWidth(e.text) + 8, bx = NA.clamp(x + 7 - tw / 2, 2, NA.W - tw - 2), by = y - 16;
            c.fillStyle = '#1a1228'; c.fillRect(bx, by, tw, 11);
            c.fillStyle = '#fff6e0'; c.fillRect(bx + 1, by + 1, tw - 2, 9);
            NA.text(c, e.text, bx + 4, by + 3, '#1a1228');
          }
          break;
        }
        case 'enemy': drawEnemy(c, e, x, y); break;
      }
    }
  }
  function drawEnemy(c, e, x, y) {
    const f = NA.frame;
    let img;
    if (e.kind === 'grub') img = (e.vx > 0 ? A.grubF : A.grub)[(f >> 3) & 1];
    else if (e.kind === 'thistle') img = (e.vx > 0 ? A.thistleF : A.thistle)[(f >> 4) & 1];
    else if (e.kind === 'frog') img = ((e.face || (P.x > e.x ? 1 : -1)) > 0 ? A.frogF : A.frog)[e.vy !== 0 ? 1 : 0];
    else img = (e.face > 0 ? A.mothF : A.moth)[(f >> 3) & 1];
    const bx = x + Math.round((e.w - img.width) / 2), by = y + e.h - img.height;
    if (e.dead === 1) {
      const sh = Math.max(2, Math.round(img.height * 0.35));
      c.drawImage(img, bx, y + e.h - sh, img.width, sh);
    } else if (e.dead === 2) {
      c.save(); c.translate(bx, by + img.height); c.scale(1, -1); c.drawImage(img, 0, 0); c.restore();
    } else c.drawImage(img, bx, by);
  }
  function drawPlayer(c) {
    if (P.inv > 0 && state === 'play' && (P.inv >> 2) % 2 === 0) return;
    const set = P.power ? A.nibGlow : A.nib;
    let frame;
    if (state === 'dying' || (P.inv > 70)) frame = 'hurt';
    else if (!P.onGround) frame = P.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(P.vx) > 0.2) frame = ['run1', 'run2', 'run3', 'run2'][Math.floor(P.anim) % 4];
    else frame = 'idle';
    const img = set[frame][P.face > 0 ? 0 : 1];
    const x = Math.round(P.x - 1 - cam.x), y = Math.round(P.y + P.h - 14 - cam.y);
    if (P.land > 0 && state === 'play') {
      const s = 1 - P.land * 0.025;
      c.drawImage(img, x - 1, y + Math.round(14 * (1 - s)), 14, Math.round(14 * s));
    } else c.drawImage(img, x, y + (frame === 'run2' ? -1 : 0));
    // lantern glow
    if (L.theme !== 'cave') return;
  }
  function drawEmbersParts(c) {
    const ox = cam.x, oy = cam.y;
    for (const m of embers) c.drawImage(A.ember[(NA.frame >> 2) & 1], Math.round(m.x - ox), Math.round(m.y - oy));
    for (const p of parts) {
      if (p.img) { c.drawImage(p.img, Math.round(p.x - ox), Math.round(p.y - oy)); continue; }
      c.globalAlpha = Math.min(1, p.life / 15);
      c.fillStyle = p.col;
      c.fillRect(Math.round(p.x - ox), Math.round(p.y - oy), 2, 2);
    }
    c.globalAlpha = 1;
    for (const p of pops) NA.text(c, p.txt, p.x - ox, p.y - oy - p.t * 0.4, p.col, { shadow: '#1a1228' });
  }
  function drawDark(c) {
    if (!A.themes[L.theme].dark_level) return;
    if (!dark || dark.width !== NA.W) { [dark, dctx] = NA.canvas2(NA.W, NA.H); }
    dctx.globalCompositeOperation = 'source-over';
    dctx.fillStyle = 'rgba(6,4,18,0.88)';
    dctx.fillRect(0, 0, NA.W, NA.H);
    dctx.globalCompositeOperation = 'destination-out';
    const light = (x, y, r) => {
      x -= cam.x; y -= cam.y;
      if (x < -r || x > NA.W + r) return;
      dctx.drawImage(A.light, x - r, y - r, r * 2, r * 2);
    };
    const fl = Math.sin(NA.frame * 0.15) * 2 + Math.sin(NA.frame * 0.37);
    light(P.x + 5 + P.face * 4, P.y + 8, (P.power ? 104 : 86) + fl);
    for (const m of embers) light(m.x + 3, m.y + 3, 30);
    for (const e of ents) {
      if (e.type === 'post' && e.lit) light(e.x + 5, e.y + 6, 56 + fl);
      else if (e.type === 'post') light(e.x + 5, e.y + 6, 14);
      else if (e.type === 'gate') light(e.x + 16, e.y + 12, e.lit ? 120 : 30);
      else if (e.type === 'gem') light(e.x + 4, e.y + 4, 12);
      else if (e.type === 'shard') light(e.x + 6, e.y + 6, 22);
      else if (e.type === 'berry') light(e.x + 5, e.y + 5, 20);
      else if (e.type === 'enemy' && e.kind === 'moth' && !e.dead) light(e.x + 7, e.y + 4, 10);
    }
    for (const d of L.decor) if (d.k === 0) light(d.x + 1, d.y - 3, 16);
    dctx.globalCompositeOperation = 'source-over';
    c.drawImage(dark, 0, 0);
  }
  function drawHud(c) {
    for (let i = 0; i < Math.max(3, P.hearts); i++) c.drawImage(i < P.hearts ? A.heart : A.heartEmpty, 4 + i * 11, 4);
    c.drawImage(A.gem, 4, 15);
    NA.text(c, String(gemsLvl), 15, 16, '#fff', { shadow: '#1a1228' });
    if (P.power) { c.drawImage(A.ember[0], 32, 16); }
    const sx = NA.W - 36 - 3 * 13;
    for (let i = 0; i < 3; i++) c.drawImage(shardsGot[i] ? A.shard : A.shardGrey, sx + i * 13, 4);
    if (banner > 0 && state === 'play') {
      const a = Math.min(1, banner / 30);
      c.globalAlpha = a;
      const lvl = (L.def.world + 1) + '-' + ((L.idx % 3) + 1);
      c.fillStyle = '#1a1228cc'; c.fillRect(0, 56, NA.W, 34);
      NA.text(c, LV.worlds[L.def.world], NA.W / 2, 61, '#9edcff', { align: 'center' });
      NA.text(c, lvl + '  ' + L.def.name, NA.W / 2, 71, '#ffd23f', { align: 'center', scale: 2, shadow: '#000' });
      c.globalAlpha = 1;
    }
  }
  function panel(c, x, y, w, h) {
    c.fillStyle = '#1a1228'; c.fillRect(x - 1, y - 1, w + 2, h + 2);
    c.fillStyle = '#2a2048'; c.fillRect(x, y, w, h);
    c.fillStyle = '#ffd23f'; c.fillRect(x, y, w, 1); c.fillRect(x, y + h - 1, w, 1); c.fillRect(x, y, 1, h); c.fillRect(x + w - 1, y, 1, h);
  }
  function button(c, b, sel) {
    c.fillStyle = sel ? '#ffd23f' : '#3a2f6a';
    c.fillRect(b.x, b.y, b.w, b.h);
    c.fillStyle = '#1a1228'; c.fillRect(b.x, b.y + b.h - 2, b.w, 2);
    NA.text(c, b.label, b.x + b.w / 2, b.y + Math.floor(b.h / 2) - 2, sel ? '#1a1228' : '#fff', { align: 'center' });
  }
  NA.ui = { panel, button };

  function draw(c) {
    drawBg(c);
    drawTiles(c);
    drawEnts(c);
    if (state !== 'clear') drawPlayer(c);
    drawEmbersParts(c);
    drawDark(c);
    drawHud(c);
    if (state === 'pause') {
      c.fillStyle = '#000000a0'; c.fillRect(0, 0, NA.W, NA.H);
      panel(c, NA.W / 2 - 70, 24, 140, 132);
      NA.text(c, 'PAUSED', NA.W / 2, 32, '#ffd23f', { align: 'center', scale: 2 });
      pauseItems().forEach((it, i) => button(c, Object.assign(pauseRect(i), { label: it.label }), i === menuSel));
    }
    if (state === 'clear') drawClear(c);
  }
  function drawClear(c) {
    c.fillStyle = '#000000a0'; c.fillRect(0, 0, NA.W, NA.H);
    const W = NA.W;
    panel(c, W / 2 - 100, 14, 200, 152);
    NA.text(c, 'LANTERN LIT!', W / 2, 24, '#ffd23f', { align: 'center', scale: 2, shadow: '#000' });
    NA.text(c, (L.def.world + 1) + '-' + ((L.idx % 3) + 1) + ' ' + L.def.name, W / 2, 42, '#9edcff', { align: 'center' });
    const t = stateT;
    const row = (y, label, val, col) => { NA.text(c, label, W / 2 - 80, y, '#c8b8ff'); NA.text(c, val, W / 2 + 80, y, col || '#fff', { align: 'right' }); };
    if (t > 10) row(58, 'GEMS', String(Math.min(clearInfo.gems, Math.floor((t - 10) * 1.5))));
    if (t > 30) {
      NA.text(c, 'STAR SHARDS', W / 2 - 80, 74, '#c8b8ff');
      for (let i = 0; i < 3; i++) c.drawImage(clearInfo.all[i] ? A.shard : A.shardGrey, W / 2 + 42 + i * 13, 71);
    }
    if (t > 45) row(92, 'TIME', fmtTime(clearInfo.time));
    if (t > 55) row(104, 'BEST', fmtTime(clearInfo.best) + (clearInfo.newBest ? ' NEW!' : ''), clearInfo.newBest ? '#ffd23f' : '#fff');
    if (t > 65) row(116, 'TUMBLES', String(clearInfo.falls));
    if (t > 30) clearButtons().forEach((b, i) => button(c, b, i === menuSel));
    // nib cheering
    const img = A.nib[(t >> 4) % 2 ? 'jump' : 'idle'][0];
    c.drawImage(img, W / 2 - 6, 126 - ((t >> 4) % 2 ? 4 : 0));
  }

  // ------------------------------------------------------------------ play screen
  const playScreen = {
    enter(idx) { startLevel(idx || 0); NA.input.controls = true; },
    update() { NA.input.controls = state === 'play' || state === 'dying' || state === 'goal'; update(); },
    draw,
    exit() { NA.stopMusic(); },
    resize() { if (L) snapCam(); },
  };

  // ------------------------------------------------------------------ map screen
  let mapSel = 0, mapT = 0;
  function nodePos(i) {
    const w = Math.floor(i / 3), k = i % 3;
    return { x: Math.round(NA.W / 2 + (k - 1) * 72), y: 46 + w * 38 };
  }
  const stars = Array.from({ length: 60 }, (_, i) => ({ x: NA.hash(i, 1) * 400, y: NA.hash(i, 2) * 180, s: NA.hash(i, 3) }));
  const mapScreen = {
    enter(sel) {
      const s = store();
      mapSel = Math.min(sel !== undefined ? sel : s.unlocked - 1, s.unlocked - 1, LV.list.length - 1);
      mapT = 0;
      NA.playMusic(A.music.title);
      if (!s.seenIntro) { NA.setScreen(introScreen); }
    },
    update() {
      mapT++;
      const s = store(), Pr = NA.input.pressed, n = LV.list.length;
      const go = (to) => { if (to >= 0 && to < n && to < s.unlocked && to !== mapSel) { mapSel = to; NA.sfx('select'); } };
      if (Pr.right) go(mapSel + 1);
      if (Pr.left) go(mapSel - 1);
      if (Pr.down) go(mapSel + 3);
      if (Pr.up) go(mapSel - 3);
      if (NA.tapIn(0, 0, 48, 20) || Pr.b) { NA.sfx('select'); NA.setScreen(NA.menuScreen); return; }
      for (let i = 0; i < n; i++) {
        const p = nodePos(i);
        if (NA.tapIn(p.x - 16, p.y - 14, 32, 30)) {
          if (i >= s.unlocked) { NA.sfx('bump'); break; }
          if (i === mapSel) { play(); return; }
          mapSel = i; NA.sfx('select');
        }
      }
      if (NA.tapIn(NA.W - 74, NA.H - 24, 70, 20) || Pr.a || Pr.start) play();
    },
    draw(c) {
      const W = NA.W, s = store();
      const g = c.createLinearGradient(0, 0, 0, NA.H);
      g.addColorStop(0, '#120c2c'); g.addColorStop(1, '#3a1f5a');
      c.fillStyle = g; c.fillRect(0, 0, W, NA.H);
      for (const st of stars) { c.fillStyle = st.s > 0.8 && (mapT + st.x) % 60 < 30 ? '#fff' : '#8a7ac8'; c.fillRect(st.x % W, st.y, 1, 1); }
      NA.text(c, "NIB'S LANTERN QUEST", W / 2, 6, '#ffd23f', { align: 'center', scale: 2, shadow: '#000' });
      button(c, { x: 3, y: 3, w: 36, h: 13, label: '< BACK' }, false);
      // path
      c.fillStyle = '#5a4a8a';
      for (let i = 0; i < LV.list.length - 1; i++) {
        const a = nodePos(i), b = nodePos(i + 1);
        if (b.y === a.y) c.fillRect(a.x, a.y, b.x - a.x, 2);
        else { c.fillRect(a.x, a.y, 2, (b.y - a.y) / 2); c.fillRect(b.x, a.y + (b.y - a.y) / 2, a.x - b.x + 2, 2); c.fillRect(b.x, a.y + (b.y - a.y) / 2, 2, (b.y - a.y) / 2); }
      }
      for (let w = 0; w < 3; w++) NA.text(c, LV.worlds[w], 6, 26 + w * 38, ['#7fd36a', '#4ad8c8', '#ff9a8a'][w]);
      for (let i = 0; i < LV.list.length; i++) {
        const p = nodePos(i), open = i < s.unlocked, done = s.done[i];
        c.drawImage(A.post[done ? 1 : 0], p.x - 5, p.y - 12, 10, 10);
        c.fillStyle = open ? (i === mapSel ? '#ffd23f' : '#c8b8ff') : '#4a3a6a';
        c.fillRect(p.x - 9, p.y, 19, 9);
        NA.text(c, (Math.floor(i / 3) + 1) + '-' + ((i % 3) + 1), p.x + 1, p.y + 2, '#1a1228', { align: 'center' });
        const sh = s.shards[i] || [];
        for (let k = 0; k < 3; k++) { c.fillStyle = sh[k] ? '#ffd23f' : '#4a3a6a'; c.fillRect(p.x - 6 + k * 5, p.y + 11, 3, 3); }
        if (i === mapSel) {
          const img = A.nib[(mapT >> 4) % 2 ? 'run1' : 'idle'][0];
          c.drawImage(img, p.x - 22, p.y - 6 + ((mapT >> 4) % 2 ? -1 : 0));
        }
      }
      // info bar
      const d = LV.list[mapSel];
      panel(c, 4, NA.H - 30, W - 82, 26);
      NA.text(c, (d.world + 1) + '-' + ((mapSel % 3) + 1) + ' ' + d.name, 10, NA.H - 25, '#ffd23f');
      const sh = (s.shards[mapSel] || []).filter(Boolean).length;
      NA.text(c, 'SHARDS ' + sh + '/3' + (s.best[mapSel] ? '   BEST ' + fmtTime(s.best[mapSel]) : ''), 10, NA.H - 15, '#c8b8ff');
      button(c, { x: W - 74, y: NA.H - 28, w: 70, h: 22, label: 'PLAY  A' }, (mapT >> 4) % 2 === 0);
      let total = 0;
      for (let i = 0; i < LV.list.length; i++) total += (s.shards[i] || []).filter(Boolean).length;
      c.drawImage(A.shard, W - 48, 3);
      NA.text(c, total + '/27', W - 34, 6, '#fff');
    },
  };
  function play() { NA.sfx('confirm'); NA.setScreen(playScreen, mapSel); }

  // ------------------------------------------------------------------ intro + ending
  const INTRO = [
    'THE LANTERNS OF HOLLOW HILL',
    'HAVE ALL GONE OUT.',
    '',
    'NIB, THE SMALLEST LAMPLIGHTER,',
    'TAKES THE LAST LITTLE LANTERN',
    'AND SETS OFF TO LIGHT THEM AGAIN.',
    '',
    'FIND THE STAR SHARDS ON THE WAY!',
  ];
  let introT = 0;
  const introScreen = {
    enter() { introT = 0; },
    update() {
      introT++;
      if (introT > 40 && (NA.input.taps.length || NA.input.pressed.a || NA.input.pressed.start)) {
        store().seenIntro = true; NA.persist(); NA.sfx('confirm'); NA.setScreen(mapScreen, 0);
      }
    },
    draw(c) {
      c.fillStyle = '#0c0818'; c.fillRect(0, 0, NA.W, NA.H);
      const n = Math.floor(introT / 25);
      INTRO.forEach((l, i) => { if (i <= n) NA.text(c, l, NA.W / 2, 26 + i * 12, i === 7 ? '#ffd23f' : '#e8e0ff', { align: 'center' }); });
      const img = A.nib.idle[0];
      c.drawImage(img, NA.W / 2 - 6, 130);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.25 + Math.sin(introT * 0.1) * 0.05;
      c.drawImage(A.light, NA.W / 2 + 5 - 20, 141 - 20, 40, 40);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      if (introT > 40 && (introT >> 5) % 2) NA.text(c, 'TAP TO BEGIN', NA.W / 2, 162, '#ffd23f', { align: 'center' });
    },
  };
  let endT = 0;
  const endingScreen = {
    enter() { endT = 0; NA.playMusic(A.music.ending); },
    update() { endT++; if (endT > 120 && (NA.input.taps.length || NA.input.pressed.a)) NA.setScreen(mapScreen, LV.list.length - 1); },
    draw(c) {
      const W = NA.W;
      c.fillStyle = '#120c2c'; c.fillRect(0, 0, W, NA.H);
      for (const st of stars) { c.fillStyle = '#fff'; c.fillRect(st.x % W, st.y, 1, 1); }
      for (let i = 0; i < 9; i++) {
        const x = 20 + ((W - 40) * i) / 8, on = endT > 20 + i * 12;
        c.drawImage(A.post[on ? 1 : 0], x - 5, 120);
        if (on) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3; c.drawImage(A.light, x - 20, 106, 40, 40); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      }
      c.drawImage(A.nib[(endT >> 4) % 2 ? 'jump' : 'idle'][0], W / 2 - 6, 136 - ((endT >> 4) % 2 ? 4 : 0));
      NA.text(c, 'HOLLOW HILL SHINES AGAIN!', W / 2, 30, '#ffd23f', { align: 'center', scale: 2, shadow: '#000' });
      let total = 0;
      for (let i = 0; i < LV.list.length; i++) total += (store().shards[i] || []).filter(Boolean).length;
      NA.text(c, 'STAR SHARDS FOUND: ' + total + ' / 27', W / 2, 56, '#e8e0ff', { align: 'center' });
      NA.text(c, total >= 27 ? 'A TRUE LAMPLIGHTER. AMAZING!' : 'CAN YOU FIND THEM ALL?', W / 2, 70, '#9edcff', { align: 'center' });
      NA.text(c, 'THANKS FOR PLAYING', W / 2, 90, '#ff9ac0', { align: 'center' });
      if (endT > 120) NA.text(c, 'TAP TO CONTINUE', W / 2, 166, '#fff', { align: 'center' });
    },
  };

  NA.registerGame({
    id: 'nib', title: "NIB'S LANTERN QUEST", genre: 'PLATFORMER', colors: ['#2bb5a0', '#ffd23f'],
    blurb: 'RUN, JUMP AND LIGHT THE LANTERNS', screen: mapScreen,
    art(c, x, y, w, h, t) {
      const ts = A.buildTiles('meadow');
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.fillStyle = '#7fd36a'; c.beginPath(); c.arc(x + 20, y + h - 6, 26, 0, 7); c.arc(x + 70, y + h - 4, 30, 0, 7); c.fill();
      for (let i = 0; i < w; i += 16) c.drawImage(ts.ground[1], x + i, y + h - 12);
      c.drawImage(A.post[1], x + w - 18, y + h - 42);
      c.drawImage(ts.qblock, x + 34, y + 12);
      for (let i = 0; i < 3; i++) c.drawImage(A.gem, x + 10 + i * 10, y + 22 + Math.round(Math.sin(t / 10 + i)));
      const hop = Math.abs(Math.sin(t / 14)) * 14;
      c.drawImage(A.nib[hop > 2 ? 'jump' : 'idle'][0], x + 38, y + h - 26 - hop);
      c.drawImage(A.grub[(t >> 3) & 1], x + 58 + Math.round(Math.sin(t / 30) * 6), y + h - 19);
      c.restore();
    },
  });
  NA.nib = { buildLevel, startLevel, playScreen, mapScreen, get state() { return { L, P, state, ents, cam }; } };
})();
