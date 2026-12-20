// Nib's Lantern Quest: sprites, tiles, backgrounds and music (all original).
'use strict';
(function () {
  const S = NA.sprite;
  const K = '#1a1228';
  const ART = (NA.nibArt = {});

  // ------------------------------------------------------------ hero
  const NIB_TOP = [
    '....kkkk....',
    '..kkbbbbkk..',
    '.kbbbbbbbbk.',
    '.kbbbbbbbbbk',
    'kbbbbwwwwwbk',
    'kBbbwwwewwek',
    'kBbbwwwewwek',
    'kBbbwwwwwwwk',
    '.kBbbwpwwwpk',
    '..kkbbbbbkk.',
    '.kBbbbbbbkok',
    '.kBbbbbbbkyk',
    '..kkbbbbkkyk',
  ];
  const LEGS = {
    idle: '...ksk.ksk.k',
    run1: '..ksk...kskk',
    run2: '....ksksk..k',
    run3: '...ksk.ksk.k',
    jump: '..ksk..ksk.k',
    fall: '...kskksk..k',
  };
  const nibPal = (body, shade, lamp) => ({ k: K, b: body, B: shade, w: '#ffe6c7', e: K, p: '#ff8fa3', y: lamp, o: '#c46a1a', s: '#7a4a2a' });
  function nibSet(pal) {
    const out = {};
    for (const n in LEGS) {
      const rows = NIB_TOP.slice();
      rows.push(LEGS[n]);
      if (n === 'jump') { rows[10] = '.kBbbbbbbkok'; }
      const img = S(rows, pal);
      out[n] = [img, NA.flip(img)];
    }
    // hurt: eyes shut
    const hr = NIB_TOP.slice(); hr[5] = 'kBbbwwwkwwkk'; hr[6] = 'kBbbwwkwwkwk'; hr.push(LEGS.jump);
    const hi = S(hr, pal); out.hurt = [hi, NA.flip(hi)];
    return out;
  }
  ART.nib = nibSet(nibPal('#2bb5a0', '#1d8a7a', '#ffd23f'));
  ART.nibGlow = nibSet(nibPal('#ff8a3d', '#c85a1d', '#fff3a0'));

  // ------------------------------------------------------------ enemies
  const grubRows = [
    '....kkkkkk....',
    '..kkrRRrrrkk..',
    '.krRRrrrrrrrk.',
    '.krRrrrrkrrrk.',
    'kwwkrrrrkrrrrk',
    'kwekrrrrkrrrrk',
    'kkkkkkkkkkkkkk',
  ];
  const grubPal = { k: K, r: '#d8443a', R: '#ff8a6a', w: '#fff', e: K, d: '#5a2020' };
  ART.grub = [
    S(grubRows.concat(['.kdk..kdk.kdk.']), grubPal),
    S(grubRows.concat(['..kdk.kdk..kdk']), grubPal),
  ];
  const frogPal = { k: K, g: '#5ac83a', G: '#2e8a2a', y: '#e8f0a0', w: '#fff', e: K };
  ART.frog = [
    S([
      '.kkk...kkk..',
      'kwwek.kwwek.',
      'kwekgkgwekk.',
      'kgggggggggk.',
      'kgGgggggGgk.',
      'kggkkkkkkgk.',
      'kgyyyyyyygk.',
      'kGgyyyyygGk.',
      'kkkk...kkkk.',
    ], frogPal),
    S([
      '.kkk...kkk..',
      'kwwek.kwwek.',
      'kwekgkgwekk.',
      'kgggggggggk.',
      'kgGgggggGgk.',
      'kggkkkkkkgk.',
      'kgyyyyyyygk.',
      '.kgyyyyygk..',
      'kgk.....kgk.',
      'kk.......kk.',
    ], frogPal),
  ];
  const mothPal = { k: K, m: '#9a6ad8', M: '#d4b0ff', d: '#4a2a6a', e: '#ffe14a' };
  ART.moth = [
    S([
      'MM..........MM',
      'MmM........MmM',
      '.MmmM.kk.MmmM.',
      '..MmmkddkmmM..',
      '...kkdeedkk...',
      '....kddddk....',
      '.....k..k.....',
    ], mothPal),
    S([
      '......kk......',
      '....kkddkk....',
      '..MmmkeedmmM..',
      '.MmmmkddkmmmM.',
      'MmmM..kk..MmmM',
      'MM..........MM',
      '..............',
    ], mothPal),
  ];
  const thPal = { k: K, p: '#9a3ac0', P: '#d880ff', s: '#f4f0ff', w: '#fff', e: K, f: '#3a8a3a' };
  ART.thistle = [
    S([
      '.s..s..s..s..',
      '.ks.ks.ks.ks.',
      'skpkPpkpPkpks',
      'kpPPpppppPPpk',
      'spwwppppwwpps',
      'kpwekppwekppk',
      'spppppppppPps',
      '.kpppkkkpppk.',
      '..kfk...kfk..',
    ], thPal),
    S([
      's..s..s..s..s',
      'ks.ks.ks.ks.k',
      'kpkPpkpPkpkpk',
      'kpPPpppppPPpk',
      'spwwppppwwpps',
      'kpwekppwekppk',
      'spppppppppPps',
      '.kpppkkkpppk.',
      '.kfk.....kfk.',
    ], thPal),
  ];
  // flipped versions
  for (const n of ['grub', 'frog', 'moth', 'thistle']) ART[n + 'F'] = ART[n].map(NA.flip);

  // ------------------------------------------------------------ items
  ART.gem = S([
    '..kkkk..',
    '.kCCcck.',
    'kCccccdk',
    'kccccddk',
    '.kccddk.',
    '..kddk..',
    '...kk...',
  ], { k: K, c: '#3ee0ff', C: '#d0faff', d: '#1a7aa8' });
  ART.shard = S([
    '.....k.....',
    '....kyk....',
    '....kWk....',
    'kkkkyWykkkk',
    'kyyyWWWyyyk',
    '.kyyyyyyyk.',
    '..kyyyyyk..',
    '..kyykyyk..',
    '.kyyk.kyyk.',
    '.kyk...kyk.',
    '.kk.....kk.',
  ], { k: K, y: '#ffd23f', W: '#fff8c8' });
  ART.shardGrey = S([
    '.....k.....',
    '....kyk....',
    '....kyk....',
    'kkkkyyykkkk',
    'kyyyyyyyyyk',
    '.kyyyyyyyk.',
    '..kyyyyyk..',
    '..kyykyyk..',
    '.kyyk.kyyk.',
    '.kyk...kyk.',
    '.kk.....kk.',
  ], { k: '#3a3050', y: '#5a5070' });
  ART.heart = S([
    '.kk...kk.',
    'kWRk.kRrk',
    'kRrrkrrrk',
    'krrrrrrrk',
    '.krrrrrk.',
    '..krrrk..',
    '...krk...',
    '....k....',
  ], { k: K, r: '#ff3d5a', R: '#ff9aaa', W: '#fff' });
  ART.heartEmpty = S([
    '.kk...kk.',
    'kddk.kddk',
    'kdddkdddk',
    'kdddddddk',
    '.kdddddk.',
    '..kdddk..',
    '...kdk...',
    '....k....',
  ], { k: K, d: '#4a3a5a' });
  ART.berry = S([
    '....gg...',
    '...gGg...',
    '..kkgkk..',
    '.kooOook.',
    'kooWOoook',
    'kooOooook',
    'kooooorok',
    '.kooorok.',
    '..kkkkk..',
  ], { k: K, o: '#ff8a3d', O: '#ffc070', W: '#fff', r: '#c84a1d', g: '#5ac83a', G: '#2e8a2a' });
  ART.ember = [
    S(['..yy..', '.yWWy.', 'yWWWoy', 'yWWooy', '.yooy.', '..yy..'], { y: '#ff8a3d', W: '#fff6c0', o: '#ffd23f' }),
    S(['..y...', '.yWyy.', 'yWWooy', '.yWooy', '.yoyy.', '...y..'], { y: '#ff8a3d', W: '#fff6c0', o: '#ffd23f' }),
  ];
  ART.sign = S([
    '.kkkkkkkkkkkk.',
    'kwwwwwwwwwwwwk',
    'kwkkkwwkkkkwwk',
    'kwwwwwwwwwwwwk',
    'kwkkkkwkkkwwwk',
    'kwwwwwwwwwwwwk',
    '.kkkkkkkkkkkk.',
    '.....kddk.....',
    '.....kddk.....',
    '.....kddk.....',
  ], { k: K, w: '#e8c88a', d: '#8a5a2a' });

  // checkpoint lantern post (10x30) unlit / lit
  function postRows(lit) {
    const L = lit ? 'y' : 'g', l = lit ? 'W' : 'G';
    return [
      '...kkkk...',
      '..kmmmmk..',
      '.kmmmmmmk.',
      'kkkkkkkkkk',
      '.k' + L + l + l + L + L + L + 'k.',
      '.k' + L + l + L + L + L + L + 'k.',
      '.k' + L + L + L + L + L + L + 'k.',
      '.k' + L + L + L + L + L + L + 'k.',
      'kkkkkkkkkk',
      '....kk....',
    ].concat(Array(18).fill('....kdk...')).concat(['..kkkkkk..', '.kddddddk.']);
  }
  const postPal = { k: K, m: '#3a6a8a', y: '#ffd23f', W: '#fffbe0', g: '#3a3a5a', G: '#5a5a7a', d: '#6a4a2a' };
  ART.post = [S(postRows(false), postPal), S(postRows(true), postPal)];

  // goal gate: great lantern (32x48)
  function gateRows(lit) {
    const y = lit ? 'y' : 'g', W = lit ? 'W' : 'G';
    const r = [
      '..............kk..............',
      '.............kmmk.............',
      '............kmmmmk............',
      '..........kkmmmmmmkk..........',
      '........kkmmmmmmmmmmkk........',
      '......kkmmmmmmmmmmmmmmkk......',
      '.....kkkkkkkkkkkkkkkkkkkk.....',
    ];
    for (let i = 0; i < 16; i++) {
      const edge = i === 0 || i === 15;
      const inner = edge ? y.repeat(16) : y.repeat(3) + (i > 3 && i < 12 ? y + W.repeat(8) + y : y.repeat(10)) + y.repeat(3);
      const row = '.....km' + inner + 'mk.....';
      r.push(row.slice(0, 15) + 'k' + row.slice(16));
    }
    r.push('.....kkkkkkkkkkkkkkkkkkkk.....');
    r.push('......kmmmmmmmmmmmmmmmmk......');
    r.push('........kkkkkkkkkkkkkk........');
    for (let i = 0; i < 17; i++) r.push('.............kddk.............');
    r.push('...........kkddddkk...........');
    r.push('.........kkssssssssskk........');
    r.push('........kssssssssssssssk......');
    r.push('........kkkkkkkkkkkkkkkk......');
    return r.map((s) => (s + '.'.repeat(32)).slice(0, 32));
  }
  const gatePal = { k: K, m: '#c8902a', y: '#ffd23f', W: '#fffbe0', g: '#33304a', G: '#4a4660', d: '#8a5a2a', s: '#a89aba' };
  ART.gate = [S(gateRows(false), gatePal), S(gateRows(true), gatePal)];

  // ------------------------------------------------------------ themes
  ART.themes = {
    meadow: {
      sky: ['#4ab8f0', '#9edcff', '#d8f4ff'], fill: '#9b5d2e', dark: '#6e3f1f', light: '#c07a3e',
      top: '#5cc93a', topL: '#a6ef5a', topD: '#2f8a2a', brick: '#d27a3a', brickD: '#8a4020', brickL: '#f0a060',
      plank: '#c98d4a', plankD: '#7a4a20', far: '#9ccfe8', mid: '#7fd36a', midD: '#4fae4a', near: '#3f9a3a',
      spike: '#e8e8f0', block: '#ffb020', blockD: '#b86a10', dark_level: false,
    },
    cave: {
      sky: ['#07060f', '#140f26', '#221a3c'], fill: '#4b3f63', dark: '#2c2440', light: '#6d5d8a',
      top: '#3fb8a0', topL: '#8ff0d8', topD: '#1d7a6a', brick: '#5a4a78', brickD: '#352a4a', brickL: '#7a6a9a',
      plank: '#8a7a6a', plankD: '#4a3a2a', far: '#1a1530', mid: '#251d40', midD: '#2e2550', near: '#3a2f5a',
      spike: '#c8c0e0', block: '#8a6ae0', blockD: '#4a3a90', dark_level: true,
    },
    sky: {
      sky: ['#ff8a6a', '#ffb488', '#ffe0a8'], fill: '#c8bede', dark: '#8a7fa8', light: '#f0eaff',
      top: '#ffd860', topL: '#fff4b8', topD: '#c09030', brick: '#a47ac8', brickD: '#6a4a8a', brickL: '#c8a4e8',
      plank: '#ffffff', plankD: '#e0c8e8', far: '#ffc6c0', mid: '#ffd8d0', midD: '#f0b0b8', near: '#e898b0',
      spike: '#ffffff', block: '#ff7a9a', blockD: '#a83a5a', dark_level: false, lava: true,
    },
  };

  // tile images per theme
  ART.buildTiles = function (name) {
    const t = ART.themes[name];
    if (t.tiles) return t.tiles;
    const out = {};
    const mk = (fn) => { const [c, g] = NA.canvas2(16, 16); fn(g); return c; };
    const px = (g, x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    // ground variants by mask: bit0 top empty, bit1 left empty, bit2 right empty, bit3 bottom empty
    out.ground = [];
    for (let m = 0; m < 16; m++) {
      out.ground[m] = mk((g) => {
        g.fillStyle = t.fill; g.fillRect(0, 0, 16, 16);
        const r = NA.rng(7 + m);
        for (let i = 0; i < 14; i++) {
          const x = (r() * 15) | 0, y = (r() * 15) | 0;
          px(g, x, y, t.dark); px(g, x + 1, y, t.dark);
          if (r() < 0.5) px(g, x, y - 1 < 0 ? 0 : y - 1, t.light);
        }
        if (name === 'sky') { // stone blocks
          g.fillStyle = t.dark; g.fillRect(0, 7, 16, 1); g.fillRect(m & 1 ? 0 : 0, 15, 16, 1); g.fillRect(8, 0, 1, 7); g.fillRect(3, 8, 1, 7);
        }
        if (m & 2) { g.fillStyle = t.dark; g.fillRect(0, 0, 1, 16); }
        if (m & 4) { g.fillStyle = t.dark; g.fillRect(15, 0, 1, 16); }
        if (m & 8) { g.fillStyle = t.dark; g.fillRect(0, 15, 16, 1); }
        if (m & 1) {
          g.fillStyle = t.top; g.fillRect(0, 0, 16, 4);
          g.fillStyle = t.topL; g.fillRect(0, 0, 16, 1);
          g.fillStyle = t.topD;
          for (let x = 0; x < 16; x++) { const d = 4 + ((NA.hash(x, m, 3) * 3) | 0); g.fillRect(x, 4, 1, d - 4); }
          if (m & 2) { g.fillStyle = t.topD; g.fillRect(0, 0, 1, 5); }
          if (m & 4) { g.fillStyle = t.topD; g.fillRect(15, 0, 1, 5); }
        }
      });
    }
    out.brick = mk((g) => {
      g.fillStyle = t.brick; g.fillRect(0, 0, 16, 16);
      g.fillStyle = t.brickD;
      g.fillRect(0, 7, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(7, 0, 1, 7); g.fillRect(3, 8, 1, 7); g.fillRect(12, 8, 1, 7); g.fillRect(15, 0, 1, 16);
      g.fillStyle = t.brickL;
      g.fillRect(0, 0, 7, 1); g.fillRect(8, 0, 7, 1); g.fillRect(0, 8, 3, 1); g.fillRect(4, 8, 8, 1); g.fillRect(13, 8, 2, 1);
    });
    const qblock = (used, mark) => mk((g) => {
      g.fillStyle = K; g.fillRect(0, 0, 16, 16);
      g.fillStyle = used ? '#7a6a6a' : t.block; g.fillRect(1, 1, 14, 14);
      g.fillStyle = used ? '#5a4a4a' : t.blockD; g.fillRect(1, 14, 14, 1); g.fillRect(14, 1, 1, 14);
      g.fillStyle = used ? '#9a8a8a' : '#fff6d0'; g.fillRect(1, 1, 13, 1); g.fillRect(1, 1, 1, 13);
      g.fillStyle = used ? '#5a4a4a' : t.blockD;
      [[2, 2], [12, 2], [2, 12], [12, 12]].forEach(([x, y]) => g.fillRect(x, y, 2, 2));
      if (!used) {
        // a little lantern mark
        g.fillStyle = K;
        g.fillRect(6, 4, 4, 1); g.fillRect(5, 5, 1, 6); g.fillRect(10, 5, 1, 6); g.fillRect(6, 11, 4, 1); g.fillRect(7, 3, 2, 1);
        g.fillStyle = mark; g.fillRect(6, 5, 4, 6);
        g.fillStyle = '#fff'; g.fillRect(7, 6, 1, 2);
      }
    });
    out.qblock = qblock(false, '#fff6a0');
    out.used = qblock(true);
    out.oneway = mk((g) => {
      if (name === 'sky') {
        g.fillStyle = '#fff'; g.beginPath(); g.arc(4, 4, 4, 0, 7); g.arc(10, 3, 4, 0, 7); g.arc(14, 5, 3, 0, 7); g.fill();
        g.fillStyle = '#f0d8f0'; g.fillRect(1, 6, 15, 2);
      } else {
        g.fillStyle = K; g.fillRect(0, 0, 16, 7);
        g.fillStyle = t.plank; g.fillRect(0, 1, 16, 5);
        g.fillStyle = t.plankD; g.fillRect(0, 5, 16, 1); g.fillRect(5, 1, 1, 5); g.fillRect(12, 1, 1, 5);
        g.fillStyle = '#ffffff40'; g.fillRect(0, 1, 16, 1);
      }
    });
    out.spikes = mk((g) => {
      for (let i = 0; i < 4; i++) {
        const x = i * 4;
        g.fillStyle = K; g.beginPath(); g.moveTo(x, 16); g.lineTo(x + 2, 6); g.lineTo(x + 4, 16); g.fill();
        g.fillStyle = t.spike; g.fillRect(x + 2, 8, 1, 7);
        g.fillStyle = '#8a8aa0'; g.fillRect(x + 1, 13, 1, 3);
      }
      g.fillStyle = t.dark; g.fillRect(0, 15, 16, 1);
    });
    out.lava = [0, 1, 2, 3].map((f) => mk((g) => {
      g.fillStyle = '#c8301a'; g.fillRect(0, 3, 16, 13);
      g.fillStyle = '#ff6a1a';
      for (let x = 0; x < 16; x++) { const h = 3 + Math.round(Math.sin((x + f * 4) * 0.8) * 1.5); g.fillRect(x, h, 1, 3); }
      g.fillStyle = '#ffd23f';
      for (let x = 0; x < 16; x += 4) g.fillRect((x + f * 2) % 16, 4 + Math.round(Math.sin((x + f * 4) * 0.8) * 1.5), 2, 1);
      g.fillStyle = '#a8201a'; g.fillRect(2 + f, 10, 3, 1); g.fillRect(9 - f, 13, 4, 1);
    }));
    out.crumble = mk((g) => {
      g.fillStyle = K; g.fillRect(0, 0, 16, 10);
      g.fillStyle = t.light; g.fillRect(1, 1, 14, 8);
      g.fillStyle = t.dark; g.fillRect(4, 1, 1, 4); g.fillRect(5, 4, 3, 1); g.fillRect(10, 5, 1, 4); g.fillRect(11, 2, 3, 1);
      g.fillStyle = t.fill; g.fillRect(1, 8, 14, 1);
    });
    out.plat = (() => {
      const [c, g] = NA.canvas2(48, 10);
      if (name === 'sky') {
        g.fillStyle = '#fff';
        for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(5 + i * 7.5, 4, 5, 0, 7); g.fill(); }
        g.fillStyle = '#f0d8f0'; g.fillRect(2, 6, 44, 3);
      } else {
        g.fillStyle = K; g.fillRect(0, 0, 48, 9);
        g.fillStyle = name === 'cave' ? '#7a6a9a' : '#b07a3a'; g.fillRect(1, 1, 46, 7);
        g.fillStyle = name === 'cave' ? '#4a3a6a' : '#6a4020';
        for (let x = 0; x < 48; x += 8) g.fillRect(x + 7, 1, 1, 7);
        g.fillRect(1, 7, 46, 1);
        g.fillStyle = '#ffffff50'; g.fillRect(1, 1, 46, 1);
        g.fillStyle = '#ffd23f'; g.fillRect(3, 3, 2, 2); g.fillRect(43, 3, 2, 2);
      }
      return c;
    })();
    out.spring = [0, 1].map((f) => mk((g) => {
      const top = f ? 9 : 4;
      g.fillStyle = K; g.fillRect(1, top - 1, 14, 4); g.fillRect(2, 13, 12, 3);
      g.fillStyle = '#ff3d7f'; g.fillRect(2, top, 12, 2);
      g.fillStyle = '#ff9ac0'; g.fillRect(2, top, 12, 1);
      g.fillStyle = '#c0c0d0';
      for (let y = top + 3; y < 13; y += 2) g.fillRect(4, y, 8, 1);
      g.fillStyle = '#6a6a80'; g.fillRect(3, 14, 10, 1);
    }));
    t.tiles = out;
    return out;
  };

  // ------------------------------------------------------------ backgrounds
  ART.buildBg = function (name) {
    const t = ART.themes[name];
    if (t.bg) return t.bg;
    const H = 180, W = 512;
    const [sky, gs] = NA.canvas2(1, H);
    const grad = gs.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, t.sky[0]); grad.addColorStop(0.6, t.sky[1]); grad.addColorStop(1, t.sky[2]);
    gs.fillStyle = grad; gs.fillRect(0, 0, 1, H);
    const layer = (fn) => { const [c, g] = NA.canvas2(W, H); fn(g); return c; };
    let far, mid, near, deco;
    const ridge = (g, base, amp, f1, f2, col, seed) => {
      g.fillStyle = col;
      for (let x = 0; x < W; x++) {
        const y = base - amp * (0.6 * Math.sin((x / W) * Math.PI * 2 * f1 + seed) + 0.4 * Math.sin((x / W) * Math.PI * 2 * f2 + seed * 2));
        g.fillRect(x, Math.round(y), 1, H);
      }
    };
    if (name === 'meadow') {
      far = layer((g) => {
        // distant mountains with snowcaps
        for (let x = 0; x < W; x++) {
          const tri = (p, c, w, h) => Math.max(0, h - Math.abs(((x - c + W * 2) % W) - 0) * 0) ;
          void tri;
        }
        g.fillStyle = t.far;
        const peaks = [[40, 60], [130, 40], [230, 70], [330, 45], [440, 62]];
        for (let x = 0; x < W; x++) {
          let top = H;
          for (const [px, py] of peaks) {
            const dx = Math.min(Math.abs(x - px), W - Math.abs(x - px));
            top = Math.min(top, py + dx * 0.9);
          }
          g.fillStyle = t.far; g.fillRect(x, Math.round(top), 1, H);
          g.fillStyle = '#f0fbff';
          for (const [px, py] of peaks) {
            const dx = Math.min(Math.abs(x - px), W - Math.abs(x - px));
            if (py + dx * 0.9 <= top + 0.1 && dx < 10) g.fillRect(x, Math.round(top), 1, Math.max(1, 6 - dx * 0.4));
          }
        }
        // clouds
        g.fillStyle = '#ffffff';
        const r = NA.rng(3);
        for (let i = 0; i < 6; i++) {
          const cx = r() * W, cy = 20 + r() * 40, s = 6 + r() * 6;
          for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(cx + j * s * 0.9, cy - (j % 2) * s * 0.4, s, 0, 7); g.fill(); }
          g.fillRect(cx - s, cy, s * 4.5, s * 0.6);
        }
      });
      mid = layer((g) => { ridge(g, 128, 14, 2, 5, t.mid, 1.3); ridge(g, 145, 10, 3, 7, t.midD, 0.4); });
      near = layer((g) => {
        ridge(g, 162, 6, 5, 11, t.near, 2.1);
        const r = NA.rng(11);
        for (let i = 0; i < 14; i++) { // trees
          const x = r() * W, y = 150 + r() * 6;
          g.fillStyle = '#6a3a1a'; g.fillRect(x - 1, y, 3, 14);
          g.fillStyle = '#2e7a2e'; g.beginPath(); g.arc(x, y - 3, 7, 0, 7); g.fill();
          g.fillStyle = '#3f9a3a'; g.beginPath(); g.arc(x - 2, y - 5, 4, 0, 7); g.fill();
        }
      });
    } else if (name === 'cave') {
      far = layer((g) => {
        g.fillStyle = t.far;
        for (let x = 0; x < W; x += 1) {
          const h = 20 + 18 * Math.abs(Math.sin(x * 0.09)) * (0.5 + 0.5 * Math.sin(x * 0.013));
          g.fillRect(x, 0, 1, h);
          const b = 150 - 16 * Math.abs(Math.sin(x * 0.05 + 1)) * (0.5 + 0.5 * Math.sin(x * 0.02));
          g.fillRect(x, b, 1, H);
        }
        const r = NA.rng(5);
        for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? '#3a2f6a' : '#2a6a6a'; g.fillRect(r() * W, 30 + r() * 110, 1, 1); }
      });
      mid = layer((g) => {
        g.fillStyle = t.mid;
        for (let x = 0; x < W; x++) {
          const s = Math.max(0, Math.sin(x * 0.06)) ** 3 * 40 + 6;
          g.fillRect(x, 0, 1, s);
        }
        ridge(g, 150, 10, 4, 9, t.midD, 0.9);
        // crystal clusters
        const r = NA.rng(9);
        for (let i = 0; i < 7; i++) {
          const x = r() * W, y = 140 + r() * 10, col = r() < 0.5 ? '#4ad8c8' : '#a86af0';
          for (let j = -1; j <= 1; j++) {
            g.fillStyle = col; g.beginPath(); g.moveTo(x + j * 4 - 2, y); g.lineTo(x + j * 4, y - 10 - (j === 0 ? 6 : 0)); g.lineTo(x + j * 4 + 2, y); g.fill();
          }
        }
      });
      near = layer((g) => {
        g.fillStyle = t.near;
        for (let x = 0; x < W; x++) {
          const s = Math.max(0, Math.sin(x * 0.035 + 2)) ** 4 * 30;
          if (s > 1) g.fillRect(x, 0, 1, s);
        }
      });
    } else {
      far = layer((g) => {
        // sun and distant towers
        g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(380, 70, 26, 0, 7); g.fill();
        g.fillStyle = '#ffe0a0'; g.beginPath(); g.arc(380, 70, 34, 0, 7); g.globalAlpha = 0.3; g.fill(); g.globalAlpha = 1;
        g.fillStyle = '#e8a0b0';
        [[60, 90, 14], [90, 70, 10], [200, 100, 18], [420, 95, 12]].forEach(([x, y, w]) => {
          g.fillRect(x, y, w, H); g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + w / 2, y - 14); g.lineTo(x + w + 3, y); g.fill();
        });
      });
      mid = layer((g) => {
        const r = NA.rng(21);
        for (let i = 0; i < 9; i++) {
          const cx = r() * W, cy = 100 + r() * 50, s = 8 + r() * 8;
          g.fillStyle = t.midD;
          for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(cx + j * s * 0.8, cy - (j % 2) * s * 0.5, s, 0, 7); g.fill(); }
          g.fillStyle = t.mid;
          for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(cx + j * s * 0.8, cy - 2 - (j % 2) * s * 0.5, s - 2, 0, 7); g.fill(); }
        }
      });
      near = layer((g) => {
        g.fillStyle = '#ffffff';
        g.globalAlpha = 0.85;
        ridge(g, 170, 6, 6, 13, '#ffffff', 0.2);
        g.globalAlpha = 1;
      });
    }
    t.bg = { sky, far, mid, near };
    return t.bg;
  };

  // light gradient sprite for dark levels
  ART.light = (() => {
    const [c, g] = NA.canvas2(128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return c;
  })();

  // ------------------------------------------------------------ music (original compositions)
  const M = NA.mus;
  const drum1 = 'k . h . s . h . k k h . s . h h';
  ART.music = {
    title: {
      bpm: 112, tracks: [
        { inst: 'pulse', vol: 0.09, notes: 'A4 - - - - - - - E5 - - - C5 - - - | F5 - - - - - E5 - C5 - - - A4 - - - | G4 - - - C5 - - - E5 - - - G5 - - - | D5 - - - B4 - - - G4 - - - . . . .' },
        { inst: 'pulse12', vol: 0.05, notes: M.arp([['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['C4', 'E4', 'G4'], ['G3', 'B3', 'D4']], [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1]) },
        { inst: 'triangle', vol: 0.22, notes: M.bass([['A2', 'E3', 'G2'], ['F2', 'C3', 'E2'], ['C3', 'G2', 'B2'], ['G2', 'D3', 'G2']]) },
        { inst: 'drums', vol: 0.12, notes: 'k . h . s . h . k . h k s . h .' },
      ],
    },
    meadow: {
      bpm: 132, tracks: [
        { inst: 'pulse', vol: 0.09, notes: 'E5 - G5 - C6 - G5 - E5 - D5 - C5 - D5 - | E5 - - - A5 - - - G5 - E5 - C5 - - - | F5 - A5 - C6 - A5 - G5 - F5 - E5 - F5 - | G5 - - - D5 - - - G5 - A5 - B5 - - - | C6 - . C6 B5 - G5 - E5 - . E5 G5 - C6 - | A5 - - - G5 - E5 - C5 - E5 - A5 - - - | F5 - E5 - F5 - A5 - G5 - F5 - E5 - D5 - | G5 - - - B4 - D5 - G5 - - - . . . .' },
        { inst: 'pulse12', vol: 0.045, notes: M.arp([['C4', 'E4', 'G4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4']], [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 1]) },
        { inst: 'triangle', vol: 0.24, notes: M.bass([['C3', 'G2', 'E3'], ['A2', 'E3', 'C3'], ['F2', 'C3', 'A2'], ['G2', 'D3', 'B2']]) },
        { inst: 'drums', vol: 0.12, notes: drum1 },
      ],
    },
    cave: {
      bpm: 104, tracks: [
        { inst: 'pulse12', vol: 0.08, notes: 'A4 - - - C5 - E5 - - - D5 - C5 - B4 - | A4 - - - - - - - F4 - A4 - C5 - - - | D5 - - - F5 - E5 - D5 - C5 - A4 - - - | G#4 - - - B4 - - - E5 - - - . . . . | E5 - - - A5 - G5 - E5 - - - C5 - D5 - | C5 - - - A4 - - - F4 - G4 - A4 - - - | D5 - F5 - A5 - G5 - F5 - E5 - D5 - C5 - | B4 - - - G#4 - - - E4 - - - . . . .' },
        { inst: 'triangle', vol: 0.22, notes: 'A2 - - - A2 - - - E2 - - - A2 - - - | F2 - - - F2 - - - C3 - - - F2 - - - | D2 - - - D2 - - - A2 - - - D3 - - - | E2 - - - E2 - - - B2 - - - E2 - - -' },
        { inst: 'pulse', vol: 0.03, notes: M.arp([['A4', 'E5'], ['F4', 'C5'], ['D4', 'A4'], ['E4', 'B4']], [0, -1, 1, -1, -1, -1, 0, -1, 1, -1, -1, -1, 0, -1, 1, -1]) },
        { inst: 'drums', vol: 0.09, notes: 'k . . . h . . . s . . . h . . h' },
      ],
    },
    sky: {
      bpm: 144, tracks: [
        { inst: 'pulse', vol: 0.09, notes: 'D5 - F#5 - A5 - - - F#5 - A5 - D6 - - - | C#6 - B5 - A5 - F#5 - B5 - - - F#5 - - - | G5 - A5 - B5 - G5 - D6 - - - B5 - G5 - | A5 - - - E5 - - - A5 - B5 - C#6 - - - | D6 - . D6 C#6 - A5 - F#5 - . F#5 A5 - D6 - | B5 - - - A5 - F#5 - D5 - F#5 - B5 - - - | G5 - F#5 - G5 - B5 - A5 - G5 - F#5 - E5 - | A5 - - - C#5 - E5 - A5 - - - . . . .' },
        { inst: 'pulse12', vol: 0.045, notes: M.arp([['D4', 'F#4', 'A4'], ['B3', 'D4', 'F#4'], ['G3', 'B3', 'D4'], ['A3', 'C#4', 'E4']], [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1]) },
        { inst: 'triangle', vol: 0.24, notes: M.bass([['D3', 'A2', 'F#2'], ['B2', 'F#2', 'D3'], ['G2', 'D3', 'B2'], ['A2', 'E3', 'C#3']]) },
        { inst: 'drums', vol: 0.13, notes: 'k . h k s . h . k . h k s . s s' },
      ],
    },
    clear: {
      bpm: 150, loop: false, tracks: [
        { inst: 'pulse', vol: 0.11, notes: 'C5 E5 G5 C6 - - G5 - C6 - - - - - - -' },
        { inst: 'triangle', vol: 0.25, notes: 'C3 - - - G2 - - - C3 - - - - - - -' },
      ],
    },
    ending: {
      bpm: 96, tracks: [
        { inst: 'pulse', vol: 0.09, notes: 'G5 - - - E5 - - - C5 - D5 - E5 - - - | F5 - - - D5 - - - B4 - C5 - D5 - - - | E5 - - - C5 - - - A4 - B4 - C5 - - - | D5 - - - G4 - - - B4 - - - . . . .' },
        { inst: 'pulse12', vol: 0.045, notes: M.arp([['C4', 'E4', 'G4'], ['G3', 'B3', 'D4'], ['A3', 'C4', 'E4'], ['G3', 'B3', 'D4']], [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1]) },
        { inst: 'triangle', vol: 0.22, notes: 'C3 - - - - - - - G2 - - - - - - - | G2 - - - - - - - D3 - - - - - - - | A2 - - - - - - - E3 - - - - - - - | G2 - - - - - - - D3 - - - - - - -' },
      ],
    },
  };
})();
