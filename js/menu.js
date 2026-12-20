// Neon Attic Arcade: title screen and game picker.
'use strict';
(function () {
  let t = 0, sel = 0, slide = 0;
  const stars = Array.from({ length: 70 }, (_, i) => ({ x: NA.hash(i, 7) * 420, y: NA.hash(i, 8) * 110, s: NA.hash(i, 9) }));
  const SOON = [
  ];
  const cards = () => NA.games.concat(SOON);

  function drawGrid(c) {
    const W = NA.W, H = NA.H, hz = 112;
    const g = c.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, '#07051a'); g.addColorStop(1, '#3a0f4a');
    c.fillStyle = g; c.fillRect(0, 0, W, hz);
    for (const s of stars) { c.fillStyle = s.s > 0.85 && (t + s.x) % 50 < 25 ? '#fff' : '#6a5aa8'; c.fillRect(s.x % W, s.y, 1, 1); }
    // sun
    for (let i = 0; i < 26; i++) {
      const y = hz - 40 + i, half = Math.sqrt(Math.max(0, 26 * 26 - (26 - i) * (26 - i)));
      if (i > 12 && i % 4 === 0) continue;
      c.fillStyle = i < 10 ? '#ffd23f' : i < 18 ? '#ff8a3d' : '#ff3d7f';
      c.fillRect(W / 2 - half, y, half * 2, 1);
    }
    c.fillStyle = '#12061e'; c.fillRect(0, hz, W, H - hz);
    c.strokeStyle = '#ff3dc8'; c.lineWidth = 1;
    c.globalAlpha = 0.8;
    const off = (t * 0.6) % 12;
    for (let i = 0; i < 10; i++) {
      const y = hz + Math.pow((i * 12 + off) / 120, 2) * (H - hz) * 1.3;
      if (y > H) break;
      c.fillStyle = '#ff3dc8'; c.fillRect(0, Math.round(y), W, 1);
    }
    for (let k = -12; k <= 12; k++) {
      c.beginPath(); c.moveTo(W / 2 + k * 10, hz); c.lineTo(W / 2 + k * 70, H); c.stroke();
    }
    c.globalAlpha = 1;
  }
  function neon(c, str, y, col, glow, sc) {
    const fl = Math.random() < 0.02 ? 0.4 : 1;
    c.globalAlpha = 0.35 * fl;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) NA.text(c, str, NA.W / 2 + dx, y + dy, glow, { align: 'center', scale: sc });
    c.globalAlpha = fl;
    NA.text(c, str, NA.W / 2, y, col, { align: 'center', scale: sc });
    c.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- boot / title
  const titleScreen = {
    enter() { t = 0; },
    update() {
      t++;
      if (t > 20 && (NA.input.taps.length || NA.input.pressed.a || NA.input.pressed.start)) {
        NA.unlockAudio(); NA.sfx('confirm'); NA.setScreen(menuScreen);
      }
    },
    draw(c) {
      drawGrid(c);
      neon(c, 'NEON ATTIC', 22, '#fff0fb', '#ff3dc8', 4);
      neon(c, 'ARCADE', 48, '#e0fbff', '#2ec4ff', 3);
      if ((t >> 5) % 2 === 0) NA.text(c, 'TAP TO START', NA.W / 2, 140, '#ffd23f', { align: 'center', shadow: '#000' });
      NA.text(c, 'ORIGINAL RETRO GAMES  V' + NA.VERSION, NA.W / 2, 166, '#8a7ac8', { align: 'center' });
    },
  };

  // ---------------------------------------------------------------- game picker
  function cardRect(i) {
    const cw = 92, gap = 12;
    const x = NA.W / 2 - cw / 2 + (i - slide) * (cw + gap);
    return { x: Math.round(x), y: 46, w: cw, h: 96 };
  }
  const menuScreen = {
    enter() { t = 0; slide = sel; NA.playMusic(null); NA.stopMusic(); },
    update() {
      t++;
      const n = cards().length, Pr = NA.input.pressed;
      if (Pr.right || NA.input.swipe === -1) { sel = Math.min(n - 1, sel + 1); NA.sfx('select'); }
      if (Pr.left || NA.input.swipe === 1) { sel = Math.max(0, sel - 1); NA.sfx('select'); }
      slide += (sel - slide) * 0.2;
      // settings toggles
      const st = NA.save.settings;
      if (NA.tapIn(4, NA.H - 18, 60, 15)) { NA.setMusicOn(!st.music); NA.sfx('select'); }
      if (NA.tapIn(68, NA.H - 18, 64, 15)) { NA.setSfxOn(!st.sfx); NA.sfx('select'); }
      if (NA.tapIn(0, 50, 24, 90)) { if (sel > 0) { sel--; NA.sfx('select'); } return; }
      if (NA.tapIn(NA.W - 24, 50, 24, 90)) { if (sel < n - 1) { sel++; NA.sfx('select'); } return; }
      for (let i = 0; i < n; i++) {
        const r = cardRect(i);
        if (NA.tapIn(r.x, r.y, r.w, r.h)) {
          if (i === sel) { launch(); return; }
          sel = i; NA.sfx('select');
        }
      }
      if (Pr.a || Pr.start) launch();
    },
    draw(c) {
      drawGrid(c);
      neon(c, 'NEON ATTIC ARCADE', 8, '#fff0fb', '#ff3dc8', 2);
      NA.text(c, 'PICK A GAME', NA.W / 2, 28, '#9edcff', { align: 'center' });
      const list = cards();
      list.forEach((g, i) => {
        const r = cardRect(i);
        if (r.x > NA.W || r.x + r.w < 0) return;
        const on = i === sel;
        const y = r.y + (on ? Math.round(Math.sin(t / 12) * 2) : 4);
        c.fillStyle = '#000'; c.fillRect(r.x + 3, y + 3, r.w, r.h);
        c.fillStyle = g.soon ? '#2a2040' : '#1a1228'; c.fillRect(r.x, y, r.w, r.h);
        // cartridge label art
        const gr = c.createLinearGradient(r.x, y, r.x, y + 60);
        gr.addColorStop(0, g.colors[0]); gr.addColorStop(1, g.colors[1]);
        c.globalAlpha = g.soon ? 0.35 : 1;
        c.fillStyle = gr; c.fillRect(r.x + 5, y + 5, r.w - 10, 58);
        if (g.art) g.art(c, r.x + 5, y + 5, r.w - 10, 58, t);
        c.globalAlpha = 1;
        c.fillStyle = on ? '#ffd23f' : '#5a4a8a';
        c.fillRect(r.x, y, r.w, 1); c.fillRect(r.x, y + r.h - 1, r.w, 1); c.fillRect(r.x, y, 1, r.h); c.fillRect(r.x + r.w - 1, y, 1, r.h);
        NA.text(c, g.genre, r.x + r.w / 2, y + 68, g.soon ? '#8a7ac8' : '#9edcff', { align: 'center' });
        const words = g.title.split(' ');
        let line = '', ly = y + 78;
        const lines = [];
        for (const w of words) { if (NA.textWidth(line + ' ' + w) > r.w - 8 && line) { lines.push(line); line = w; } else line = line ? line + ' ' + w : w; }
        lines.push(line);
        lines.forEach((l, k) => NA.text(c, l, r.x + r.w / 2, ly + k * 7, g.soon ? '#6a5a9a' : '#fff', { align: 'center' }));
      });
      if (list[sel] && !list[sel].soon && (t >> 4) % 2 === 0) NA.text(c, 'TAP AGAIN OR PRESS A TO PLAY', NA.W / 2, 150, '#ffd23f', { align: 'center', shadow: '#000' });
      const bob = (t >> 4) % 2;
      const arrow = (x, ch) => { c.fillStyle = '#07051add'; c.beginPath(); c.arc(x + 4, 97, 11, 0, 7); c.fill(); c.strokeStyle = '#ffd23f'; c.beginPath(); c.arc(x + 4, 97, 11, 0, 7); c.stroke(); NA.text(c, ch, x, 90, '#ffd23f', { scale: 3 }); };
      if (sel > 0) arrow(8 - bob, '<');
      if (sel < list.length - 1) arrow(NA.W - 17 + bob, '>');
      NA.text(c, (sel + 1) + ' / ' + list.length, NA.W / 2, 160, '#8a7ac8', { align: 'center' });
      const st = NA.save.settings;
      NA.ui.button(c, { x: 4, y: NA.H - 18, w: 60, h: 15, label: 'MUSIC ' + (st.music ? 'ON' : 'OFF') }, false);
      NA.ui.button(c, { x: 68, y: NA.H - 18, w: 64, h: 15, label: 'SOUNDS ' + (st.sfx ? 'ON' : 'OFF') }, false);
    },
  };
  function launch() {
    const g = cards()[sel];
    if (!g || g.soon) { NA.sfx('bump'); return; }
    NA.sfx('confirm');
    NA.setScreen(g.screen);
  }
  NA.menuScreen = menuScreen;
  NA.titleScreen = titleScreen;
})();
