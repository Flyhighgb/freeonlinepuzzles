/* Jigsaw: original artwork painted in the browser, real interlocking piece shapes, drag to snap. */
(function () {
  'use strict';
  const { rng, h, timer, win, markDone } = FOP;
  const GRIDS = { 12: [4, 3], 24: [6, 4], 48: [8, 6], 100: [10, 10], 150: [15, 10] };
  const PALETTES = [
    ['#1d2b64', '#f8cdda', '#ff9a8b', '#ffd36e'], ['#0b486b', '#3b8686', '#79bd9a', '#fdebb2'],
    ['#2e1f47', '#c94b4b', '#f7b267', '#fff1c1'], ['#16324f', '#2a628f', '#9cc4e4', '#f4f7fb'],
    ['#3d2c8d', '#916bbf', '#f2a65a', '#ffe8a1']
  ];

  // ---------- Artwork ----------
  function mix(a, b, t) {
    const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
  }
  function ridge(ctx, w, h, base, amp, r, colour) {
    const f = [1 + r() * 2, 3 + r() * 4, 8 + r() * 6], ph = [r() * 6, r() * 6, r() * 6];
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 160) {
      const t = x / w;
      const y = base - amp * (0.6 * Math.sin(t * f[0] + ph[0]) + 0.3 * Math.sin(t * f[1] + ph[1]) + 0.1 * Math.sin(t * f[2] + ph[2]));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
  }
  const SCENES = {
    landscape(ctx, w, h, r) {
      const P = PALETTES[Math.floor(r() * PALETTES.length)];
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.7);
      g.addColorStop(0, P[0]); g.addColorStop(0.6, P[2]); g.addColorStop(1, P[3]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = P[3]; ctx.beginPath(); ctx.arc(w * (0.2 + r() * 0.6), h * 0.38, h * 0.11, 0, 7); ctx.fill();
      for (let i = 0; i < 6; i++) { // birds
        const bx = w * r(), by = h * (0.1 + r() * 0.2), s = w * 0.012;
        ctx.strokeStyle = P[0]; ctx.lineWidth = Math.max(1.5, w / 500); ctx.beginPath();
        ctx.moveTo(bx - s, by); ctx.quadraticCurveTo(bx - s / 2, by - s / 2, bx, by); ctx.quadraticCurveTo(bx + s / 2, by - s / 2, bx + s, by); ctx.stroke();
      }
      const layers = 5;
      for (let i = 0; i < layers; i++) ridge(ctx, w, h, h * (0.48 + i * 0.1), h * (0.12 - i * 0.015), r, mix(P[1], P[0], 0.15 + i * 0.17));
      for (let i = 0; i < 26; i++) { // pines on the front hill
        const tx = w * r(), ty = h * (0.86 + r() * 0.1), th = h * (0.06 + r() * 0.05);
        ctx.fillStyle = mix(P[0], '#000000', 0.35); ctx.beginPath();
        ctx.moveTo(tx, ty - th); ctx.lineTo(tx + th * 0.3, ty); ctx.lineTo(tx - th * 0.3, ty); ctx.fill();
      }
    },
    city(ctx, w, h, r) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0b1030'); g.addColorStop(0.7, '#3a2a6b'); g.addColorStop(1, '#e0708a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + r() * 0.7) + ')'; ctx.fillRect(w * r(), h * r() * 0.5, 2, 2); }
      ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.18, h * 0.07, 0, 7); ctx.fill();
      const cols = ['#1b1640', '#241d52', '#2f2566', '#16122f'];
      [0.55, 0.62, 0.7].forEach((top, layer) => {
        let x = -20;
        while (x < w) {
          const bw = w * (0.04 + r() * 0.07), bh = h * (0.18 + r() * 0.35) * (1 - layer * 0.15);
          const y = h * top + h * 0.3 - bh;
          ctx.fillStyle = cols[(layer + Math.floor(r() * 2)) % cols.length]; ctx.fillRect(x, y, bw, h - y);
          const win = ['#ffd36e', '#ffe9a8', '#8fd3ff', '#ff9a8b'][Math.floor(r() * 4)];
          for (let wy = y + 8; wy < h * 0.92; wy += 14) for (let wx = x + 6; wx < x + bw - 8; wx += 12)
            if (r() < 0.45) { ctx.fillStyle = win; ctx.fillRect(wx, wy, 5, 7); }
          x += bw + w * 0.005;
        }
      });
      ctx.fillStyle = 'rgba(20,16,50,0.85)'; ctx.fillRect(0, h * 0.92, w, h * 0.08);
    },
    christmas(ctx, w, h, r) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0d1b4c'); g.addColorStop(0.6, '#2c4c8c'); g.addColorStop(1, '#9fb8e6');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff8dc'; ctx.beginPath(); ctx.arc(w * (0.15 + r() * 0.2), h * 0.16, h * 0.07, 0, 7); ctx.fill();
      ridge(ctx, w, h, h * 0.62, h * 0.06, r, '#dfe8f7');
      for (let i = 0; i < 7; i++) { // cottages
        const cx = w * (0.05 + i * 0.14 + r() * 0.04), cw = w * (0.08 + r() * 0.03), ch = cw * 0.7, cy = h * (0.66 + r() * 0.06);
        ctx.fillStyle = ['#8c2f39', '#5b3a29', '#b5651d', '#3d5a80'][Math.floor(r() * 4)]; ctx.fillRect(cx, cy, cw, ch);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(cx - cw * 0.12, cy); ctx.lineTo(cx + cw / 2, cy - ch * 0.7); ctx.lineTo(cx + cw * 1.12, cy); ctx.fill();
        ctx.fillStyle = '#ffd36e'; ctx.fillRect(cx + cw * 0.15, cy + ch * 0.3, cw * 0.22, ch * 0.25); ctx.fillRect(cx + cw * 0.62, cy + ch * 0.3, cw * 0.22, ch * 0.25);
      }
      ridge(ctx, w, h, h * 0.86, h * 0.04, r, '#f4f8ff');
      for (let i = 0; i < 9; i++) { // trees with baubles
        const tx = w * (0.04 + r() * 0.92), ty = h * (0.98 - r() * 0.06), th = h * (0.16 + r() * 0.1);
        for (let k = 0; k < 3; k++) {
          ctx.fillStyle = k % 2 ? '#1f6f50' : '#195c43'; ctx.beginPath();
          const y0 = ty - th * k * 0.3; ctx.moveTo(tx, y0 - th * 0.5); ctx.lineTo(tx + th * 0.32 * (1 - k * 0.22), y0); ctx.lineTo(tx - th * 0.32 * (1 - k * 0.22), y0); ctx.fill();
        }
        for (let b = 0; b < 6; b++) { ctx.fillStyle = ['#ff4d4d', '#ffcc2e', '#5ad1ff', '#ff8fd1'][b % 4]; ctx.beginPath(); ctx.arc(tx + (r() - 0.5) * th * 0.4, ty - r() * th * 0.75, Math.max(2, th * 0.03), 0, 7); ctx.fill(); }
      }
      for (let i = 0; i < 220; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + r() * 0.5) + ')'; ctx.beginPath(); ctx.arc(w * r(), h * r(), 1 + r() * 2.5, 0, 7); ctx.fill(); }
    },
    mosaic(ctx, w, h, r) {
      const P = PALETTES[Math.floor(r() * PALETTES.length)].concat(['#ff6b4a', '#2443d6', '#ffcc2e']);
      const n = 10, s = w / n;
      for (let y = 0; y < Math.ceil(h / s); y++) for (let x = 0; x < n; x++) {
        const c1 = P[Math.floor(r() * P.length)], c2 = P[Math.floor(r() * P.length)];
        ctx.fillStyle = c1; ctx.fillRect(x * s, y * s, s + 1, s + 1);
        ctx.fillStyle = c2;
        const k = Math.floor(r() * 4);
        ctx.beginPath();
        if (k === 0) ctx.arc(x * s + s / 2, y * s + s / 2, s * 0.38, 0, 7);
        else if (k === 1) { ctx.moveTo(x * s, y * s); ctx.lineTo(x * s + s, y * s); ctx.lineTo(x * s, y * s + s); }
        else if (k === 2) ctx.arc(x * s, y * s + s, s, -Math.PI / 2, 0);
        else ctx.rect(x * s + s * 0.25, y * s + s * 0.25, s * 0.5, s * 0.5);
        ctx.fill();
      }
    },
    balloons(ctx, w, h, r) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#5aa9e6'); g.addColorStop(1, '#ffe8d1');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        const cx = w * r(), cy = h * r() * 0.6, s = w * (0.05 + r() * 0.05);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        [[0, 0, 1], [-0.8, 0.2, 0.7], [0.8, 0.2, 0.75], [0.3, -0.4, 0.7]].forEach(([dx, dy, k]) => { ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, s * k, 0, 7); ctx.fill(); });
      }
      ridge(ctx, w, h, h * 0.86, h * 0.05, r, '#7fb069');
      ridge(ctx, w, h, h * 0.93, h * 0.04, r, '#4c8a4a');
      const cols = [['#ff6b4a', '#ffcc2e'], ['#2443d6', '#ffffff'], ['#e84f9b', '#ffd36e'], ['#19a7a0', '#fdebb2'], ['#8e5bd9', '#ff9a8b']];
      for (let i = 0; i < 9; i++) {
        const bx = w * (0.08 + r() * 0.84), by = h * (0.15 + r() * 0.55), s = w * (0.035 + r() * 0.05);
        const [a, b] = cols[Math.floor(r() * cols.length)];
        for (let k = 0; k < 6; k++) {
          ctx.fillStyle = k % 2 ? a : b; ctx.beginPath();
          ctx.ellipse(bx, by, s * (1 - k / 6), s * 1.15, 0, 0, 7); ctx.fill();
        }
        ctx.strokeStyle = '#5b3a1a'; ctx.lineWidth = Math.max(1, s / 20);
        ctx.beginPath(); ctx.moveTo(bx - s * 0.5, by + s * 0.9); ctx.lineTo(bx - s * 0.2, by + s * 1.6); ctx.moveTo(bx + s * 0.5, by + s * 0.9); ctx.lineTo(bx + s * 0.2, by + s * 1.6); ctx.stroke();
        ctx.fillStyle = '#8a5a2b'; ctx.fillRect(bx - s * 0.22, by + s * 1.6, s * 0.44, s * 0.35);
      }
    }
  };

  // ---------- Piece shapes ----------
  const TAB = [[0.36, 0], ['c', 0.40, 0, 0.42, 0.06, 0.38, 0.12], ['c', 0.33, 0.20, 0.40, 0.27, 0.50, 0.27], ['c', 0.60, 0.27, 0.67, 0.20, 0.62, 0.12], ['c', 0.58, 0.06, 0.60, 0, 0.64, 0], [1, 0]];
  function piecePath(ctx, s, m, edges) {
    // edges: [top, right, bottom, left], +1 tab out, -1 hole, 0 flat. Walk clockwise.
    const corners = [[m, m], [m + s, m], [m + s, m + s], [m, m + s]];
    const normals = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    ctx.beginPath(); ctx.moveTo(m, m);
    for (let e = 0; e < 4; e++) {
      const [x0, y0] = corners[e], [x1, y1] = corners[(e + 1) % 4], [nx, ny] = normals[e], b = edges[e];
      const pt = (t, n) => [x0 + (x1 - x0) * t + nx * n * s * b, y0 + (y1 - y0) * t + ny * n * s * b];
      if (!b) { ctx.lineTo(x1, y1); continue; }
      for (const seg of TAB) {
        if (seg[0] === 'c') { const a = pt(seg[1], seg[2]), c = pt(seg[3], seg[4]), d = pt(seg[5], seg[6]); ctx.bezierCurveTo(a[0], a[1], c[0], c[1], d[0], d[1]); }
        else { const p = pt(seg[0], seg[1]); ctx.lineTo(p[0], p[1]); }
      }
    }
    ctx.closePath();
  }

  FOP.register('jigsaw', function (root, opts) {
    let count = opts.pieces || 24, seed = opts.seed || (Math.random() * 4294967296) >>> 0;
    let scene = opts.scene;
    let cols, rows, img, pieces = [], cell = 60, bx = 0, top = 0, z = 10, placed = 0, started = false, drag = null;
    const clock = h('span', { class: 'clock' });
    const t = timer(clock);
    const status = h('span', { class: 'muted' });
    const area = h('div', { class: 'jg', 'aria-label': 'Jigsaw play area' });
    const board = h('div', { class: 'jg-board' });
    const ghost = h('canvas', { class: 'jg-ghost' });
    board.append(ghost); area.append(board);
    const sizeSel = h('select', { class: 'sel', 'aria-label': 'Number of pieces' });
    Object.keys(GRIDS).forEach(n => { const o = h('option', { value: n, text: n + ' pieces' }); if (+n === count) o.selected = true; sizeSel.append(o); });
    sizeSel.addEventListener('change', () => { count = +sizeSel.value; start(); });
    const ghostBtn = h('button', { class: 'btn', 'aria-pressed': 'true', text: 'Guide picture: on', onclick: () => {
      const on = area.classList.toggle('no-ghost'); ghostBtn.textContent = 'Guide picture: ' + (on ? 'off' : 'on'); ghostBtn.setAttribute('aria-pressed', !on);
    } });
    root.append(
      FOP.bar([h('span', { class: 'tag', text: 'Jigsaw' + (opts.daily ? ' · Daily' : '') }), clock, status]),
      area,
      FOP.bar([sizeSel, ghostBtn,
        h('button', { class: 'btn', text: 'Scatter', onclick: scatter }),
        opts.daily ? '' : h('button', { class: 'btn primary', text: 'New picture', onclick: () => { seed = (Math.random() * 4294967296) >>> 0; scene = null; start(); } })])
    );

    function start() {
      [cols, rows] = GRIDS[count] || GRIDS[24];
      const r = rng(seed);
      const names = Object.keys(SCENES).filter(n => n !== 'christmas' || !scene);
      const sc = scene && SCENES[scene] ? scene : names[Math.floor(r() * names.length)];
      img = document.createElement('canvas');
      img.width = 1200; img.height = Math.round(1200 * rows / cols);
      SCENES[sc](img.getContext('2d'), img.width, img.height, r);
      const hE = [], vE = [];
      for (let y = 0; y <= rows; y++) { hE[y] = []; for (let x = 0; x < cols; x++) hE[y][x] = y === 0 || y === rows ? 0 : (r() < 0.5 ? 1 : -1); }
      for (let y = 0; y < rows; y++) { vE[y] = []; for (let x = 0; x <= cols; x++) vE[y][x] = x === 0 || x === cols ? 0 : (r() < 0.5 ? 1 : -1); }
      pieces.forEach(p => p.el.remove());
      pieces = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const el = h('canvas', { class: 'jg-p' });
        pieces.push({ el, cx: x, cy: y, x: 0, y: 0, done: false, edges: [-hE[y][x], vE[y][x + 1], hE[y + 1][x], -vE[y][x]] });
        area.append(el);
      }
      placed = 0; started = false; t.reset();
      layout(); scatter(); update();
    }
    function layout() {
      const W = area.clientWidth || 600;
      cell = Math.min((W - 16) / cols, Math.min(440, Math.max(260, W * 0.6)) / rows);
      const bw = cell * cols, bh = cell * rows;
      bx = (W - bw) / 2; top = 12;
      const perRow = Math.max(1, Math.floor(W / (cell * 1.25)));
      const trayRows = Math.ceil(pieces.length / perRow);
      area.style.height = (top + bh + cell * (0.6 + trayRows * 0.66 + 0.9)) + 'px';
      Object.assign(board.style, { left: bx + 'px', top: top + 'px', width: bw + 'px', height: bh + 'px' });
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      ghost.width = bw * dpr; ghost.height = bh * dpr;
      ghost.getContext('2d').drawImage(img, 0, 0, ghost.width, ghost.height);
      const m = cell * 0.3, size = cell + 2 * m;
      for (const p of pieces) {
        p.el.width = size * dpr; p.el.height = size * dpr;
        p.el.style.width = p.el.style.height = size + 'px';
        const ctx = p.el.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        piecePath(ctx, cell, m, p.edges);
        ctx.save(); ctx.clip();
        ctx.drawImage(img, m - p.cx * cell, m - p.cy * cell, cols * cell, rows * cell);
        ctx.restore();
        ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.stroke();
        ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
        position(p);
      }
    }
    function position(p) {
      const m = cell * 0.3;
      p.el.style.left = (bx + p.x * cell - m) + 'px';
      p.el.style.top = (top + p.y * cell - m) + 'px';
    }
    function scatter() {
      const r = rng((seed ^ 0x9e3779b9 ^ Date.now()) >>> 0);
      const W = area.clientWidth || 600;
      const perRow = Math.max(1, Math.floor(W / (cell * 1.25)));
      const loose = pieces.filter(p => !p.done);
      FOP.shuffle(loose, r).forEach((p, i) => {
        const col = i % perRow, row = Math.floor(i / perRow);
        p.x = (8 + col * ((W - cell * 1.7) / Math.max(1, perRow - 1)) - bx) / cell + 0.3 + r() * 0.1;
        p.y = rows + 0.6 + row * 0.66 + r() * 0.15;
        p.el.style.zIndex = ++z;
        position(p);
      });
    }
    function pick(e) {
      const hits = document.elementsFromPoint(e.clientX, e.clientY).filter(n => n.classList && n.classList.contains('jg-p'));
      for (const el of hits) {
        const p = pieces.find(q => q.el === el);
        if (!p || p.done) continue;
        const rect = el.getBoundingClientRect();
        const dpr = el.width / rect.width;
        const a = el.getContext('2d').getImageData((e.clientX - rect.left) * dpr, (e.clientY - rect.top) * dpr, 1, 1).data[3];
        if (a > 10) return p;
      }
      return null;
    }
    area.addEventListener('pointerdown', e => {
      const p = pick(e); if (!p) return;
      e.preventDefault();
      if (!started) { started = true; t.start(); }
      drag = { p, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y };
      p.el.style.zIndex = ++z; p.el.classList.add('lift');
      area.setPointerCapture(e.pointerId);
    });
    area.addEventListener('pointermove', e => {
      if (!drag) return;
      const W = area.clientWidth, H = area.clientHeight;
      drag.p.x = Math.max(-bx / cell, Math.min((W - bx) / cell - 1, drag.ox + (e.clientX - drag.sx) / cell));
      drag.p.y = Math.max(-top / cell, Math.min((H - top) / cell - 1, drag.oy + (e.clientY - drag.sy) / cell));
      position(drag.p);
    });
    const drop = () => {
      if (!drag) return;
      const p = drag.p; drag = null; p.el.classList.remove('lift');
      if (Math.abs(p.x - p.cx) < 0.28 && Math.abs(p.y - p.cy) < 0.28) {
        p.x = p.cx; p.y = p.cy; p.done = true; p.el.classList.add('done'); p.el.style.zIndex = 1;
        position(p); placed++; update();
        if (placed === pieces.length) {
          t.stop(); markDone(opts.daily ? 'jigsaw-daily' : 'jigsaw-' + count, t.secs);
          win({ title: 'Jigsaw complete!', text: 'All ' + pieces.length + ' pieces placed in ' + FOP.fmtTime(t.secs) + '.',
            buttons: opts.daily ? [] : [{ label: 'New picture', primary: true, action: () => { seed = (Math.random() * 4294967296) >>> 0; scene = null; start(); } }] });
        }
      }
    };
    area.addEventListener('pointerup', drop);
    area.addEventListener('pointercancel', drop);
    function update() { status.textContent = placed + ' of ' + pieces.length + ' placed'; }
    let rw = 0;
    // Piece positions are stored in cell units, so a resize only needs a redraw.
    const ro = new ResizeObserver(() => { if (area.clientWidth && Math.abs(area.clientWidth - rw) > 4) { rw = area.clientWidth; layout(); } });
    ro.observe(area);
    start();
  });
})();
