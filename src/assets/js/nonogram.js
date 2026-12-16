/* Nonogram (picture logic): fill cells so every row and column matches its number clues. */
(function () {
  'use strict';
  const { rng, h, timer, win, markDone } = FOP;
  const SIZES = { easy: 5, medium: 10, hard: 15 };

  function clues(line) {
    const out = []; let run = 0;
    line.forEach(v => { if (v) run++; else if (run) { out.push(run); run = 0; } });
    if (run) out.push(run);
    return out.length ? out : [0];
  }
  function make(n, seed) {
    const r = rng(seed);
    let g = Array.from({ length: n }, () => Array.from({ length: n }, () => r() < 0.5 ? 1 : 0));
    // One smoothing pass turns noise into blobby, picture-like shapes.
    if (n > 5) g = g.map((row, y) => row.map((v, x) => {
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += (g[y + dy] && g[y + dy][x + dx]) || 0;
      return s >= 5 ? 1 : s <= 3 ? 0 : v;
    }));
    return g;
  }

  FOP.register('nonogram', function (root, opts) {
    const level = opts.level || 'medium';
    const n = SIZES[level] || 10;
    let seed = opts.seed || (Math.random() * 4294967296) >>> 0;
    let sol, state, rowC, colC, cells, mode = 'fill', paint = null, done = false;
    const clock = h('span', { class: 'clock' });
    const t = timer(clock);
    const status = h('span', { class: 'muted' });
    const gridEl = h('div', { class: 'ng', role: 'grid', 'aria-label': 'Nonogram grid' });
    const modeBtn = h('button', { class: 'btn', text: 'Tap to: fill', 'aria-pressed': 'false', onclick: () => {
      mode = mode === 'fill' ? 'cross' : 'fill'; modeBtn.textContent = 'Tap to: ' + (mode === 'fill' ? 'fill' : 'mark ✕'); modeBtn.setAttribute('aria-pressed', mode === 'cross');
    } });
    root.append(
      FOP.bar([h('span', { class: 'tag', text: n + '×' + n + ' nonogram' + (opts.daily ? ' · Daily' : '') }), clock, status]),
      h('div', { class: 'ng-wrap' }, [gridEl]),
      FOP.bar([modeBtn,
        h('button', { class: 'btn', text: 'Check', onclick: check }),
        h('button', { class: 'btn', text: 'Clear', onclick: () => { state = state.map(r => r.map(() => 0)); draw(); } }),
        opts.daily ? '' : h('button', { class: 'btn primary', text: 'New puzzle', onclick: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } })])
    );

    function start() {
      sol = make(n, seed);
      state = sol.map(r => r.map(() => 0)); // 0 empty, 1 filled, 2 crossed
      rowC = sol.map(clues);
      colC = sol[0].map((_, x) => clues(sol.map(r => r[x])));
      done = false;
      gridEl.textContent = ''; cells = [];
      gridEl.style.setProperty('--n', n);
      gridEl.classList.toggle('big', n >= 15);
      gridEl.append(h('div', { class: 'ng-corner' }));
      colC.forEach((c, x) => gridEl.append(h('div', { class: 'ng-cc', 'data-x': x }, c.map(v => h('span', { text: v })))));
      for (let y = 0; y < n; y++) {
        gridEl.append(h('div', { class: 'ng-rc', 'data-y': y }, rowC[y].map(v => h('span', { text: v }))));
        for (let x = 0; x < n; x++) {
          const c = h('button', { class: 'ng-c', 'data-x': x, 'data-y': y, 'aria-label': 'Row ' + (y + 1) + ' column ' + (x + 1) });
          if (x % 5 === 4 && x < n - 1) c.classList.add('br');
          if (y % 5 === 4 && y < n - 1) c.classList.add('bb');
          gridEl.append(c); cells.push(c);
        }
      }
      t.reset(); t.start(); draw();
    }
    function cellFrom(e) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      return el && el.classList.contains('ng-c') ? el : null;
    }
    function apply(el) {
      const x = +el.dataset.x, y = +el.dataset.y;
      if (state[y][x] !== paint.to && (paint.to === 0 || state[y][x] === 0 || paint.force)) { state[y][x] = paint.to; draw(); }
    }
    gridEl.addEventListener('contextmenu', e => e.preventDefault());
    gridEl.addEventListener('pointerdown', e => {
      const el = cellFrom(e); if (!el || done) return;
      e.preventDefault();
      const x = +el.dataset.x, y = +el.dataset.y;
      const want = e.button === 2 || mode === 'cross' ? 2 : 1;
      paint = { to: state[y][x] === want ? 0 : want, force: true };
      apply(el); paint.force = false;
      gridEl.setPointerCapture(e.pointerId);
    });
    gridEl.addEventListener('pointermove', e => { if (paint) { const el = cellFrom(e); if (el) apply(el); } });
    const end = () => { if (paint) { paint = null; checkWin(); } };
    gridEl.addEventListener('pointerup', end);
    gridEl.addEventListener('pointercancel', end);
    gridEl.addEventListener('keydown', e => {
      if (!e.target.classList.contains('ng-c')) return;
      const x = +e.target.dataset.x, y = +e.target.dataset.y;
      const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (mv) { const nx = (x + mv[0] + n) % n, ny = (y + mv[1] + n) % n; cells[ny * n + nx].focus(); e.preventDefault(); }
      else if (e.key === ' ' || e.key === 'Enter' || e.key === 'x' || e.key === 'X') {
        const want = e.key.toLowerCase() === 'x' ? 2 : 1;
        state[y][x] = state[y][x] === want ? 0 : want; draw(); checkWin(); e.preventDefault();
      }
    });

    function draw() {
      cells.forEach(c => {
        const v = state[+c.dataset.y][+c.dataset.x];
        c.classList.toggle('on', v === 1); c.classList.toggle('x', v === 2); c.classList.remove('wrong');
      });
      const filled = state.map(r => r.map(v => v === 1 ? 1 : 0));
      gridEl.querySelectorAll('.ng-rc').forEach(el => el.classList.toggle('ok', clues(filled[+el.dataset.y]).join() === rowC[+el.dataset.y].join()));
      gridEl.querySelectorAll('.ng-cc').forEach(el => { const x = +el.dataset.x; el.classList.toggle('ok', clues(filled.map(r => r[x])).join() === colC[x].join()); });
      const left = gridEl.querySelectorAll('.ng-rc:not(.ok)').length + gridEl.querySelectorAll('.ng-cc:not(.ok)').length;
      status.textContent = done ? 'Solved' : left + ' lines to go';
    }
    function check() {
      let wrong = 0;
      cells.forEach(c => { const x = +c.dataset.x, y = +c.dataset.y; if (state[y][x] === 1 && !sol[y][x]) { c.classList.add('wrong'); wrong++; } });
      status.textContent = wrong ? wrong + ' cell' + (wrong > 1 ? 's' : '') + ' look wrong' : 'No mistakes so far';
    }
    function checkWin() {
      if (done) return;
      const filled = state.map(r => r.map(v => v === 1 ? 1 : 0));
      const ok = filled.every((r, y) => clues(r).join() === rowC[y].join()) && colC.every((c, x) => clues(filled.map(r => r[x])).join() === c.join());
      if (ok) {
        done = true; t.stop(); gridEl.classList.add('solved'); draw();
        markDone(opts.daily ? 'nonogram-daily' : 'nonogram-' + level, t.secs);
        win({ title: 'Picture complete!', text: 'You solved the ' + n + '×' + n + ' nonogram in ' + FOP.fmtTime(t.secs) + '.',
          buttons: opts.daily ? [] : [{ label: 'Play another', primary: true, action: () => { seed = (Math.random() * 4294967296) >>> 0; gridEl.classList.remove('solved'); start(); } }] });
      }
    }
    start();
  });
})();
