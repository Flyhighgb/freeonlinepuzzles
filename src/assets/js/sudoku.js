/* Sudoku: generator with unique solutions, notes, undo, hints, keyboard play. */
(function () {
  'use strict';
  const { rng, shuffle, h, timer, win, markDone, store } = FOP;
  const CLUES = {
    4: { easy: 8, medium: 6, hard: 5, expert: 5 },
    6: { easy: 18, medium: 14, hard: 12, expert: 11 },
    9: { easy: 40, medium: 32, hard: 27, expert: 23 }
  };
  const BOXES = { 4: [2, 2], 6: [2, 3], 9: [3, 3] }; // box rows x box columns

  // Geometry for an N x N board, cached per size.
  const GEO = {};
  function geo(N) {
    if (GEO[N]) return GEO[N];
    const [br, bc] = BOXES[N];
    const row = i => Math.floor(i / N), col = i => i % N;
    const box = i => Math.floor(row(i) / br) * (N / bc) + Math.floor(col(i) / bc);
    const peers = [];
    for (let i = 0; i < N * N; i++) {
      const s = [];
      for (let j = 0; j < N * N; j++) if (j !== i && (row(j) === row(i) || col(j) === col(i) || box(j) === box(i))) s.push(j);
      peers.push(s);
    }
    return (GEO[N] = { N, br, bc, row, col, box, peers, full: ((1 << (N + 1)) - 2) });
  }

  // Counts solutions up to `limit` using bitmasks and most-constrained-cell first.
  function countSolutions(G, grid, limit) {
    const { N, row, col, box, full } = G;
    const g = grid.slice();
    const rows = new Array(N).fill(0), cols = new Array(N).fill(0), boxes = new Array(N).fill(0);
    for (let i = 0; i < N * N; i++) if (g[i]) {
      const b = 1 << g[i];
      if ((rows[row(i)] | cols[col(i)] | boxes[box(i)]) & b) return 0;
      rows[row(i)] |= b; cols[col(i)] |= b; boxes[box(i)] |= b;
    }
    let count = 0;
    (function solve() {
      if (count >= limit) return;
      let best = -1, bestMask = 0, bestN = 99;
      for (let i = 0; i < N * N; i++) if (!g[i]) {
        const mask = ~(rows[row(i)] | cols[col(i)] | boxes[box(i)]) & full;
        let n = 0; for (let m = mask; m; m &= m - 1) n++;
        if (n < bestN) { best = i; bestMask = mask; bestN = n; if (n <= 1) break; }
      }
      if (best < 0) { count++; return; }
      for (let d = 1; d <= N; d++) if (bestMask & (1 << d)) {
        const b = 1 << d, r = row(best), c = col(best), x = box(best);
        g[best] = d; rows[r] |= b; cols[c] |= b; boxes[x] |= b;
        solve();
        g[best] = 0; rows[r] &= ~b; cols[c] &= ~b; boxes[x] &= ~b;
        if (count >= limit) return;
      }
    })();
    return count;
  }

  function solvedGrid(G, r) {
    const { N, peers } = G;
    const g = new Array(N * N).fill(0);
    (function fill(i) {
      if (i === N * N) return true;
      const digits = shuffle([...Array(N)].map((_, k) => k + 1), r);
      for (const d of digits) {
        if (peers[i].every(p => g[p] !== d)) { g[i] = d; if (fill(i + 1)) return true; g[i] = 0; }
      }
      return false;
    })(0);
    return g;
  }

  function generate(G, level, seed) {
    const r = rng(seed);
    const T = G.N * G.N;
    const solution = solvedGrid(G, r);
    const puzzle = solution.slice();
    const target = (CLUES[G.N] || CLUES[9])[level] || 32;
    let clues = T;
    // Remove in symmetric pairs for a classic look.
    const order = shuffle([...Array(Math.ceil(T / 2)).keys()], r);
    for (let pass = 0; pass < 2 && clues > target; pass++) for (const i of (pass ? shuffle([...Array(T).keys()], r) : order)) {
      if (clues <= target) break;
      const j = pass ? i : T - 1 - i; // second pass removes single cells to reach harder targets
      if (!puzzle[i]) continue;
      const a = puzzle[i], b = puzzle[j];
      puzzle[i] = 0; puzzle[j] = 0;
      if (countSolutions(G, puzzle, 2) !== 1) { puzzle[i] = a; puzzle[j] = b; }
      else clues -= (i === j ? 1 : 2);
    }
    return { puzzle, solution };
  }

  FOP.sdk = { generate, geo, BOXES };

  FOP.register('sudoku', function (root, opts) {
    const level = opts.level || 'medium';
    const G = geo(BOXES[opts.size] ? opts.size : 9), N = G.N, T = N * N;
    const ROW = G.row, COL = G.col, PEERS = G.peers;
    let seed = opts.seed || (Math.random() * 4294967296) >>> 0;
    let game, cells = [], sel = -1, notesMode = false, history = [], done = false, mistakes = 0;
    const clock = h('span', { class: 'clock', 'aria-label': 'Time' });
    const t = timer(clock);
    const board = h('div', { class: 'sdk' + (opts.large ? ' large' : ''), role: 'grid', 'aria-label': N + ' by ' + N + ' sudoku grid' });
    board.style.setProperty('--n', N);
    const notesBtn = h('button', { class: 'btn', 'aria-pressed': 'false', text: 'Notes: off', onclick: () => {
      notesMode = !notesMode; notesBtn.textContent = 'Notes: ' + (notesMode ? 'on' : 'off'); notesBtn.setAttribute('aria-pressed', notesMode);
    } });
    const checkBox = h('input', { type: 'checkbox', id: 'sdk-check' });
    checkBox.checked = store.get('sdk-check', true);
    checkBox.addEventListener('change', () => { store.set('sdk-check', checkBox.checked); draw(); });
    const status = h('span', { class: 'muted' });

    const pad = h('div', { class: 'pad' });
    for (let d = 1; d <= N; d++) pad.append(h('button', { class: 'key', text: d, 'aria-label': 'Enter ' + d, onclick: () => input(d) }));
    pad.style.setProperty('--k', N + 1);
    pad.append(h('button', { class: 'key wide', text: 'Erase', onclick: () => input(0) }));

    const top = FOP.bar([
      h('span', { class: 'tag', text: (N !== 9 ? N + '×' + N + ' · ' : '') + level[0].toUpperCase() + level.slice(1) + (opts.daily ? ' · Daily' : '') }),
      clock, status
    ]);
    const tools = FOP.bar([
      h('button', { class: 'btn', text: 'Undo', onclick: undo }),
      notesBtn,
      h('button', { class: 'btn', text: 'Hint', onclick: hint }),
      h('label', { class: 'chk', for: 'sdk-check' }, [checkBox, ' Show mistakes']),
      opts.daily ? '' : h('button', { class: 'btn primary', text: 'New puzzle', onclick: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } })
    ]);
    root.append(top, board, pad, tools);

    function start() {
      game = generate(G, level, seed);
      game.values = game.puzzle.slice();
      game.notes = Array.from({ length: T }, () => new Set());
      history = []; done = false; mistakes = 0; sel = game.puzzle.indexOf(0);
      board.textContent = ''; cells = [];
      for (let i = 0; i < T; i++) {
        const c = h('button', { class: 'cell', role: 'gridcell', 'data-i': i,
          'aria-label': 'Row ' + (ROW(i) + 1) + ' column ' + (COL(i) + 1) });
        if (COL(i) % G.bc === G.bc - 1 && COL(i) < N - 1) c.classList.add('br');
        if (ROW(i) % G.br === G.br - 1 && ROW(i) < N - 1) c.classList.add('bb');
        c.addEventListener('click', () => { sel = i; draw(); });
        board.append(c); cells.push(c);
      }
      t.reset(); t.start(); draw();
    }

    function input(d) {
      if (done || sel < 0 || game.puzzle[sel]) return;
      history.push({ i: sel, v: game.values[sel], n: new Set(game.notes[sel]) });
      if (notesMode && d) {
        const n = game.notes[sel];
        n.has(d) ? n.delete(d) : n.add(d);
        game.values[sel] = 0;
      } else {
        game.values[sel] = game.values[sel] === d ? 0 : d;
        game.notes[sel].clear();
        if (d && game.values[sel]) {
          if (d !== game.solution[sel]) mistakes++;
          PEERS[sel].forEach(p => game.notes[p].delete(d)); // tidy notes automatically
        }
      }
      draw(); checkWin();
    }
    function undo() {
      const last = history.pop();
      if (!last || done) return;
      game.values[last.i] = last.v; game.notes[last.i] = last.n; sel = last.i; draw();
    }
    function hint() {
      if (done) return;
      let i = sel >= 0 && !game.puzzle[sel] && game.values[sel] !== game.solution[sel] ? sel : -1;
      if (i < 0) i = game.values.findIndex((v, k) => v !== game.solution[k]);
      if (i < 0) return;
      history.push({ i, v: game.values[i], n: new Set(game.notes[i]) });
      game.values[i] = game.solution[i]; game.notes[i].clear(); sel = i;
      cells[i].classList.add('hinted');
      draw(); checkWin();
    }
    function checkWin() {
      if (game.values.every((v, i) => v === game.solution[i])) {
        done = true; t.stop(); markDone(opts.daily ? 'sudoku-daily' : 'sudoku-' + N + '-' + level, t.secs); draw();
        win({ title: 'Puzzle solved!', text: 'You finished this ' + (N !== 9 ? N + '×' + N + ' ' : '') + level + ' sudoku in ' + FOP.fmtTime(t.secs) + '.',
          buttons: opts.daily ? [] : [{ label: 'Play another', primary: true, action: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } }] });
      }
    }
    function draw() {
      const selVal = sel >= 0 ? game.values[sel] : 0;
      const show = checkBox.checked;
      for (let i = 0; i < T; i++) {
        const c = cells[i], v = game.values[i];
        c.classList.toggle('given', !!game.puzzle[i]);
        c.classList.toggle('sel', i === sel);
        c.classList.toggle('peer', sel >= 0 && i !== sel && PEERS[sel].includes(i));
        c.classList.toggle('same', !!selVal && v === selVal && i !== sel);
        c.classList.toggle('bad', show && !!v && !game.puzzle[i] && v !== game.solution[i]);
        if (v) c.textContent = v;
        else if (game.notes[i].size) {
          c.textContent = '';
          const g = h('span', { class: 'notes n' + N });
          for (let d = 1; d <= N; d++) g.append(h('i', { text: game.notes[i].has(d) ? d : '' }));
          c.append(g);
        } else c.textContent = '';
      }
      const left = game.values.filter((v, i) => v !== game.solution[i]).length;
      status.textContent = done ? 'Solved' : left + ' to go' + (show && mistakes ? ' · ' + mistakes + ' mistake' + (mistakes > 1 ? 's' : '') : '');
    }

    root.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const k = e.key;
      if (/^[1-9]$/.test(k) && +k <= N) { input(+k); e.preventDefault(); }
      else if (k === 'Backspace' || k === 'Delete' || k === '0') { input(0); e.preventDefault(); }
      else if (k === 'n' || k === 'N') notesBtn.click();
      else if ((e.ctrlKey || e.metaKey) && k === 'z') { undo(); e.preventDefault(); }
      else if (k.startsWith('Arrow')) {
        if (sel < 0) sel = 0;
        const r = ROW(sel), c = COL(sel);
        if (k === 'ArrowUp') sel = ((r + N - 1) % N) * N + c;
        if (k === 'ArrowDown') sel = ((r + 1) % N) * N + c;
        if (k === 'ArrowLeft') sel = r * N + (c + N - 1) % N;
        if (k === 'ArrowRight') sel = r * N + (c + 1) % N;
        cells[sel].focus(); draw(); e.preventDefault();
      }
    });
    start();
  });
})();
