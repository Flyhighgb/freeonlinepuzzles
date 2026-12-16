/* Crowns: one crown in every row, column and colour region, and no two crowns touching. */
(function () {
  'use strict';
  const { rng, shuffle, h, timer, win, markDone } = FOP;
  const SIZES = { easy: 6, medium: 8, hard: 9 };
  const COLOURS = ['#ffb4a2', '#ffd97d', '#aee6a4', '#9ed8f0', '#c9b6f2', '#f7b2d9', '#ffcf9e', '#b8e0d2', '#d6d6d6'];

  function placement(N, r) {
    const p = [];
    (function go(row) {
      if (row === N) return true;
      for (const c of shuffle([...Array(N).keys()], r)) {
        if (p.includes(c) || (row && Math.abs(p[row - 1] - c) < 2)) continue;
        p[row] = c; if (go(row + 1)) return true;
      }
      p.length = row; return false;
    })(0);
    return p;
  }
  function grow(N, p, r) {
    const reg = new Array(N * N).fill(-1);
    const frontier = p.map((c, k) => { reg[k * N + c] = k; return [k * N + c]; });
    let left = N * N - N;
    while (left) {
      const k = Math.floor(r() * N);
      const cells = frontier[k];
      const from = cells[Math.floor(r() * cells.length)];
      const y = Math.floor(from / N), x = from % N;
      const opts = [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && reg[a * N + b] < 0);
      if (!opts.length) continue;
      const [a, b] = opts[Math.floor(r() * opts.length)];
      reg[a * N + b] = k; cells.push(a * N + b); left--;
    }
    return reg;
  }
  function countSolutions(N, reg, limit) {
    let count = 0;
    const cols = new Array(N).fill(false), regs = new Array(N).fill(false), p = [];
    (function go(row) {
      if (count >= limit) return;
      if (row === N) { count++; return; }
      for (let c = 0; c < N; c++) {
        const k = reg[row * N + c];
        if (cols[c] || regs[k] || (row && Math.abs(p[row - 1] - c) < 2)) continue;
        cols[c] = regs[k] = true; p[row] = c;
        go(row + 1);
        cols[c] = regs[k] = false;
      }
    })(0);
    return count;
  }
  function make(N, seed) {
    const r = rng(seed);
    let last;
    for (let i = 0; i < 400; i++) {
      const p = placement(N, r), reg = grow(N, p, r);
      last = { p, reg };
      if (countSolutions(N, reg, 2) === 1) return last;
    }
    return last;
  }

  FOP.register('crowns', function (root, opts) {
    const level = opts.level || 'medium';
    const N = SIZES[level] || 8;
    let seed = opts.seed || (Math.random() * 4294967296) >>> 0;
    let game, state, cells, done = false;
    const clock = h('span', { class: 'clock' });
    const t = timer(clock);
    const status = h('span', { class: 'muted' });
    const gridEl = h('div', { class: 'cr', role: 'grid', 'aria-label': 'Crowns puzzle grid' });
    root.append(
      FOP.bar([h('span', { class: 'tag', text: N + '×' + N + ' crowns' + (opts.daily ? ' · Daily' : '') }), clock, status]),
      gridEl,
      h('p', { class: 'muted small', text: 'Tap once to mark ✕, twice for a crown, three times to clear.' }),
      FOP.bar([
        h('button', { class: 'btn', text: 'Clear', onclick: () => { state.fill(0); draw(); } }),
        h('button', { class: 'btn', text: 'Hint', onclick: hint }),
        opts.daily ? '' : h('button', { class: 'btn primary', text: 'New puzzle', onclick: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } })])
    );

    function start() {
      game = make(N, seed);
      state = new Array(N * N).fill(0); // 0 empty, 1 cross, 2 crown
      done = false; gridEl.textContent = ''; cells = [];
      gridEl.style.setProperty('--n', N);
      for (let i = 0; i < N * N; i++) {
        const y = Math.floor(i / N), x = i % N, k = game.reg[i];
        const c = h('button', { class: 'cr-c', 'aria-label': 'Row ' + (y + 1) + ' column ' + (x + 1) });
        c.style.background = COLOURS[k];
        // Thick borders where the region changes.
        if (x < N - 1 && game.reg[i + 1] !== k) c.classList.add('rb');
        if (y < N - 1 && game.reg[i + N] !== k) c.classList.add('bb');
        c.addEventListener('click', () => { if (done) return; state[i] = (state[i] + 1) % 3; draw(); check(); });
        gridEl.append(c); cells.push(c);
      }
      t.reset(); t.start(); draw();
    }
    function conflicts() {
      const bad = new Set(), crowns = [];
      state.forEach((v, i) => { if (v === 2) crowns.push(i); });
      for (let a = 0; a < crowns.length; a++) for (let b = a + 1; b < crowns.length; b++) {
        const i = crowns[a], j = crowns[b];
        const yi = Math.floor(i / N), xi = i % N, yj = Math.floor(j / N), xj = j % N;
        if (yi === yj || xi === xj || game.reg[i] === game.reg[j] || (Math.abs(yi - yj) < 2 && Math.abs(xi - xj) < 2)) { bad.add(i); bad.add(j); }
      }
      return { bad, crowns };
    }
    function draw() {
      const { bad, crowns } = conflicts();
      cells.forEach((c, i) => {
        c.textContent = state[i] === 2 ? '♛' : state[i] === 1 ? '✕' : '';
        c.classList.toggle('crown', state[i] === 2);
        c.classList.toggle('bad', bad.has(i));
      });
      status.textContent = done ? 'Solved' : crowns.length + ' of ' + N + ' crowns';
    }
    function check() {
      const { bad, crowns } = conflicts();
      if (crowns.length === N && !bad.size) {
        done = true; t.stop(); draw(); markDone(opts.daily ? 'crowns-daily' : 'crowns-' + level, t.secs);
        win({ title: 'All crowns placed!', text: 'You solved the ' + N + '×' + N + ' crowns puzzle in ' + FOP.fmtTime(t.secs) + '.',
          buttons: opts.daily ? [] : [{ label: 'Play another', primary: true, action: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } }] });
      }
    }
    function hint() {
      if (done) return;
      // Remove a wrong crown first, otherwise place the next correct one.
      const wrong = state.findIndex((v, i) => v === 2 && game.p[Math.floor(i / N)] !== i % N);
      if (wrong >= 0) state[wrong] = 0;
      else { const row = game.p.findIndex((c, y) => state[y * N + c] !== 2); if (row >= 0) state[row * N + game.p[row]] = 2; }
      draw(); check();
    }
    start();
  });
})();
