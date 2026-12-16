/* Binairo: fill the grid with two symbols. Equal numbers in each row and column, never three alike in a line. */
(function () {
  'use strict';
  const { rng, shuffle, h, timer, win, markDone } = FOP;
  const SIZES = { easy: 6, medium: 8, hard: 10 };

  function ok(g, N, i) {
    const y = Math.floor(i / N), x = i % N, v = g[i];
    if (x >= 2 && g[i - 1] === v && g[i - 2] === v) return false;
    if (y >= 2 && g[i - N] === v && g[i - 2 * N] === v) return false;
    if (x >= 1 && x < N - 1 && g[i - 1] === v && g[i + 1] === v) return false;
    if (y >= 1 && y < N - 1 && g[i - N] === v && g[i + N] === v) return false;
    if (x < N - 2 && g[i + 1] === v && g[i + 2] === v) return false;
    if (y < N - 2 && g[i + N] === v && g[i + 2 * N] === v) return false;
    let rc = 0, cc = 0;
    for (let k = 0; k < N; k++) { if (g[y * N + k] === v) rc++; if (g[k * N + x] === v) cc++; }
    return rc <= N / 2 && cc <= N / 2;
  }
  function solve(g, N, limit, r) {
    let count = 0, found = null;
    const order = [...Array(N * N).keys()];
    (function go(k) {
      if (count >= limit) return;
      while (k < order.length && g[order[k]]) k++;
      if (k === order.length) { count++; if (!found) found = g.slice(); return; }
      const i = order[k];
      for (const v of r ? shuffle([1, 2], r) : [1, 2]) {
        g[i] = v;
        if (ok(g, N, i)) go(k + 1);
        g[i] = 0;
        if (count >= limit) return;
      }
    })(0);
    return { count, found };
  }
  function make(N, seed) {
    const r = rng(seed);
    const sol = solve(new Array(N * N).fill(0), N, 1, r).found;
    const puz = sol.slice();
    for (const i of shuffle([...Array(N * N).keys()], r)) {
      const v = puz[i]; puz[i] = 0;
      if (solve(puz.slice(), N, 2).count !== 1) puz[i] = v;
    }
    // Give back a few cells so the puzzle is friendlier than the bare minimum.
    const blanks = shuffle([...Array(N * N).keys()].filter(i => !puz[i]), r);
    blanks.slice(0, Math.round(N * N * 0.12)).forEach(i => { puz[i] = sol[i]; });
    return { sol, puz };
  }

  FOP.register('binairo', function (root, opts) {
    const level = opts.level || 'easy';
    const N = SIZES[level] || 6;
    let seed = opts.seed || (Math.random() * 4294967296) >>> 0;
    let game, state, cells, done = false;
    const clock = h('span', { class: 'clock' });
    const t = timer(clock);
    const status = h('span', { class: 'muted' });
    const gridEl = h('div', { class: 'bn', role: 'grid', 'aria-label': 'Binairo grid' });
    root.append(
      FOP.bar([h('span', { class: 'tag', text: N + '×' + N + ' binairo' + (opts.daily ? ' · Daily' : '') }), clock, status]),
      gridEl,
      h('p', { class: 'muted small', text: 'Tap a cell to cycle: sun, moon, empty.' }),
      FOP.bar([
        h('button', { class: 'btn', text: 'Clear', onclick: () => { state = game.puz.slice(); draw(); } }),
        h('button', { class: 'btn', text: 'Hint', onclick: hint }),
        opts.daily ? '' : h('button', { class: 'btn primary', text: 'New puzzle', onclick: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } })])
    );
    function start() {
      game = make(N, seed);
      state = game.puz.slice(); done = false;
      gridEl.textContent = ''; cells = [];
      gridEl.style.setProperty('--n', N);
      for (let i = 0; i < N * N; i++) {
        const c = h('button', { class: 'bn-c' + (game.puz[i] ? ' given' : ''), 'aria-label': 'Row ' + (Math.floor(i / N) + 1) + ' column ' + (i % N + 1) });
        c.addEventListener('click', () => { if (done || game.puz[i]) return; state[i] = (state[i] + 1) % 3; draw(); check(); });
        gridEl.append(c); cells.push(c);
      }
      t.reset(); t.start(); draw();
    }
    function draw() {
      cells.forEach((c, i) => {
        c.dataset.v = state[i];
        c.setAttribute('aria-label', c.getAttribute('aria-label').replace(/:.*$/, '') + (state[i] ? ': ' + (state[i] === 1 ? 'sun' : 'moon') : ''));
        c.classList.toggle('bad', !!state[i] && !ok(state, N, i));
      });
      status.textContent = done ? 'Solved' : state.filter(v => !v).length + ' cells left';
    }
    function check() {
      if (state.every((v, i) => v && ok(state, N, i))) {
        done = true; t.stop(); draw(); markDone(opts.daily ? 'binairo-daily' : 'binairo-' + level, t.secs);
        win({ title: 'Grid complete!', text: 'You solved the ' + N + '×' + N + ' binairo in ' + FOP.fmtTime(t.secs) + '.',
          buttons: opts.daily ? [] : [{ label: 'Play another', primary: true, action: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } }] });
      }
    }
    function hint() {
      if (done) return;
      const i = state.findIndex((v, k) => v !== game.sol[k]);
      if (i >= 0) { state[i] = game.sol[i]; draw(); check(); }
    }
    start();
  });
})();
