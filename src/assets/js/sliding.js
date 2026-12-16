/* Sliding tile puzzle: always solvable because it is shuffled with legal moves. */
(function () {
  'use strict';
  const { rng, h, timer, win, markDone } = FOP;

  FOP.register('sliding', function (root, opts) {
    let n = opts.size || 4, seed = opts.seed || (Math.random() * 4294967296) >>> 0;
    let tiles, moves = 0, started = false, done = false;
    const clock = h('span', { class: 'clock' });
    const t = timer(clock);
    const status = h('span', { class: 'muted' });
    const board = h('div', { class: 'sl', role: 'grid', 'aria-label': 'Sliding puzzle', tabindex: '0' });
    const sizeSel = h('select', { class: 'sel', 'aria-label': 'Board size' });
    [3, 4, 5, 6].forEach(s => { const o = h('option', { value: s, text: s + '×' + s }); if (s === n) o.selected = true; sizeSel.append(o); });
    sizeSel.addEventListener('change', () => { n = +sizeSel.value; start(); });
    root.append(
      FOP.bar([h('span', { class: 'tag', text: 'Sliding puzzle' }), clock, status]),
      board,
      FOP.bar([sizeSel, h('button', { class: 'btn primary', text: 'Shuffle', onclick: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } })])
    );

    function start() {
      const r = rng(seed);
      tiles = [...Array(n * n).keys()].map(i => (i + 1) % (n * n)); // 0 is the gap, last
      let gap = n * n - 1, prev = -1;
      for (let k = 0; k < n * n * 40; k++) {
        const opts2 = neighbours(gap).filter(i => i !== prev);
        const pick = opts2[Math.floor(r() * opts2.length)];
        [tiles[gap], tiles[pick]] = [tiles[pick], tiles[gap]]; prev = gap; gap = pick;
      }
      moves = 0; started = false; done = false; t.reset();
      board.style.setProperty('--n', n);
      draw();
    }
    function neighbours(i) {
      const y = Math.floor(i / n), x = i % n, out = [];
      if (y > 0) out.push(i - n); if (y < n - 1) out.push(i + n); if (x > 0) out.push(i - 1); if (x < n - 1) out.push(i + 1);
      return out;
    }
    function tap(i) {
      if (done) return;
      const gap = tiles.indexOf(0);
      const gy = Math.floor(gap / n), gx = gap % n, y = Math.floor(i / n), x = i % n;
      if (gy !== y && gx !== x) return;
      // Slide the whole row or column segment towards the gap.
      const step = gy === y ? (x > gx ? 1 : -1) : (y > gy ? n : -n);
      for (let p = gap; p !== i; p += step) { [tiles[p], tiles[p + step]] = [tiles[p + step], tiles[p]]; }
      moves++;
      if (!started) { started = true; t.start(); }
      draw();
      if (tiles.every((v, k) => v === (k + 1) % (n * n))) {
        done = true; t.stop(); markDone('sliding-' + n, t.secs);
        win({ title: 'Solved!', text: n + '×' + n + ' puzzle solved in ' + moves + ' moves and ' + FOP.fmtTime(t.secs) + '.',
          buttons: [{ label: 'Shuffle again', primary: true, action: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } }] });
      }
    }
    function draw() {
      board.textContent = '';
      tiles.forEach((v, i) => {
        if (!v) { board.append(h('div', { class: 'sl-gap' })); return; }
        const home = v - 1;
        board.append(h('button', { class: 'sl-t' + (home === i ? ' home' : ''), text: v, 'aria-label': 'Tile ' + v, onclick: () => tap(i) }));
      });
      status.textContent = moves + ' moves';
    }
    board.addEventListener('keydown', e => {
      const gap = tiles.indexOf(0);
      const map = { ArrowUp: gap + n, ArrowDown: gap - n, ArrowLeft: gap + 1, ArrowRight: gap - 1 };
      const target = map[e.key];
      if (target === undefined) return;
      e.preventDefault();
      if (target < 0 || target >= n * n) return;
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && Math.floor(target / n) !== Math.floor(gap / n)) return;
      tap(target);
    });
    start();
  });
})();
