/* Codeword: every letter is replaced by a number. Crack the code to fill the grid. Needs crossword.js for the grid builder. */
(function () {
  'use strict';
  const { rng, shuffle, h, timer, win, markDone } = FOP;
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  FOP.register('codeword', function (root, opts) {
    let seed = opts.seed || (Math.random() * 4294967296) >>> 0;
    let g, sol, code, guess, given, cells, sel = 0, done = false;
    const clock = h('span', { class: 'clock' });
    const t = timer(clock);
    const status = h('span', { class: 'muted' });
    const gridEl = h('div', { class: 'cw cd' + (opts.large ? ' large' : ''), role: 'grid', 'aria-label': 'Codeword grid' });
    const keys = h('div', { class: 'cd-keys', 'aria-label': 'Letters' });
    const key = h('div', { class: 'cd-key', 'aria-label': 'Code key' });
    root.append(
      FOP.bar([h('span', { class: 'tag', text: 'Codeword' + (opts.daily ? ' · Daily' : '') }), clock, status]),
      gridEl, h('p', { class: 'muted small', text: 'Tap a square, then tap a letter. Every square with the same number gets the same letter.' }),
      keys, key,
      FOP.bar([
        h('button', { class: 'btn', text: 'Check', onclick: check }),
        h('button', { class: 'btn', text: 'Reveal a letter', onclick: hint }),
        h('button', { class: 'btn', text: 'Clear', onclick: () => { guess = Object.assign({}, given); draw(); } }),
        opts.daily ? '' : h('button', { class: 'btn primary', text: 'New codeword', onclick: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } })])
    );

    function start() {
      const r = rng(seed);
      g = FOP.cw.generate(seed, 22);
      sol = {};
      g.placed.forEach(p => { for (let k = 0; k < p.word.length; k++) sol[(p.dir === 'd' ? p.y + k : p.y) + ',' + (p.dir === 'a' ? p.x + k : p.x)] = p.word[k]; });
      const used = [...new Set(Object.values(sol))];
      const nums = shuffle([...Array(26).keys()].map(n => n + 1), r);
      code = {}; // letter -> number
      ABC.split('').forEach((L, k) => { code[L] = nums[k]; });
      // Give away two or three common letters to get started.
      given = {};
      shuffle(used.slice(), r).slice(0, used.length > 14 ? 3 : 2).forEach(L => { given[code[L]] = L; });
      guess = Object.assign({}, given);
      done = false; gridEl.textContent = ''; cells = [];
      gridEl.style.setProperty('--w', g.w);
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
        const L = sol[y + ',' + x];
        if (!L) { gridEl.append(h('div', { class: 'cw-x' })); continue; }
        const n = code[L];
        const c = h('button', { class: 'cw-c cd-c', 'data-n': n, 'aria-label': 'Number ' + n }, [h('span', { class: 'cw-n', text: n }), h('span', { class: 'cd-l' })]);
        c.addEventListener('click', () => { sel = n; draw(); });
        gridEl.append(c); cells.push(c);
      }
      sel = +cells[0].dataset.n;
      keys.textContent = '';
      ABC.split('').forEach(L => keys.append(h('button', { class: 'key', text: L, 'data-l': L, onclick: () => put(L) })));
      keys.append(h('button', { class: 'key wide', text: 'Erase', onclick: () => put('') }));
      t.reset(); t.start(); draw();
    }
    function put(L) {
      if (done || !sel || given[sel]) return;
      // A letter can only stand for one number.
      if (L) for (const n in guess) if (guess[n] === L && !given[n]) delete guess[n];
      if (L) guess[sel] = L; else delete guess[sel];
      draw(); checkWin();
    }
    function draw() {
      const usedL = new Set(Object.values(guess));
      cells.forEach(c => {
        const n = +c.dataset.n;
        c.lastChild.textContent = guess[n] || '';
        c.classList.toggle('hl', n === sel);
        c.classList.toggle('given', !!given[n]);
        c.classList.remove('wrong');
      });
      keys.querySelectorAll('[data-l]').forEach(b => b.classList.toggle('used', usedL.has(b.dataset.l)));
      const numsInGrid = [...new Set(cells.map(c => +c.dataset.n))];
      key.textContent = '';
      for (let n = 1; n <= 26; n++) key.append(h('span', { class: 'cd-k' + (numsInGrid.includes(n) ? '' : ' off') + (n === sel ? ' on' : '') }, [h('i', { text: n }), h('b', { text: guess[n] || '' })]));
      const left = numsInGrid.filter(n => !guess[n]).length;
      status.textContent = done ? 'Solved' : left + ' numbers to crack';
    }
    function wrongNums() {
      return Object.keys(guess).filter(n => code[guess[n]] !== +n).map(Number);
    }
    function check() {
      const bad = new Set(wrongNums());
      cells.forEach(c => c.classList.toggle('wrong', bad.has(+c.dataset.n)));
      status.textContent = bad.size ? bad.size + ' wrong letter' + (bad.size > 1 ? 's' : '') : 'No mistakes so far';
    }
    function hint() {
      if (done) return;
      wrongNums().forEach(n => delete guess[n]);
      const numsInGrid = [...new Set(cells.map(c => +c.dataset.n))];
      const n = numsInGrid.find(k => !guess[k]);
      if (n) { const L = ABC.split('').find(l => code[l] === n); guess[n] = L; sel = n; }
      draw(); checkWin();
    }
    function checkWin() {
      const numsInGrid = [...new Set(cells.map(c => +c.dataset.n))];
      if (numsInGrid.every(n => guess[n] && code[guess[n]] === n)) {
        done = true; t.stop(); draw(); markDone(opts.daily ? 'codeword-daily' : 'codeword', t.secs);
        win({ title: 'Code cracked!', text: 'You solved the codeword in ' + FOP.fmtTime(t.secs) + '.',
          buttons: opts.daily ? [] : [{ label: 'Play another', primary: true, action: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } }] });
      }
    }
    root.addEventListener('keydown', e => {
      if (/^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) { put(e.key.toUpperCase()); e.preventDefault(); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { put(''); e.preventDefault(); }
    });
    start();
  });
})();
