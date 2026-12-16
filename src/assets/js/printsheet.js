/* Printable puzzle sheets: builds fresh puzzles laid out for A4 paper, with optional answer pages. */
(function () {
  'use strict';
  const { h, shuffle } = FOP;
  const rnd = () => (Math.random() * 4294967296) >>> 0;

  function sudokuGrid(values, N, cls) {
    const G = FOP.sdk.geo(N);
    const t = h('table', { class: 'ps-sdk ' + (cls || '') });
    for (let y = 0; y < N; y++) {
      const tr = h('tr');
      for (let x = 0; x < N; x++) {
        const td = h('td', { text: values[y * N + x] || '' });
        if (x % G.bc === G.bc - 1 && x < N - 1) td.classList.add('br');
        if (y % G.br === G.br - 1 && y < N - 1) td.classList.add('bb');
        tr.append(td);
      }
      t.append(tr);
    }
    return t;
  }
  function sudokuItems(count, level, N) {
    return [...Array(count)].map((_, k) => {
      const g = FOP.sdk.generate(FOP.sdk.geo(N || 9), level || 'medium', rnd());
      return { title: 'Sudoku ' + (k + 1), puzzle: sudokuGrid(g.puzzle, N || 9), answer: sudokuGrid(g.solution, N || 9, 'ans') };
    });
  }
  function wordsearchItem(theme, level, title) {
    const themes = Object.keys(FOP.ws.THEMES).filter(t => !['ks1', 'phonics', 'kids'].includes(t));
    const th = theme === 'random' || !theme ? themes[rnd() % themes.length] : theme;
    const g = FOP.ws.build(th, level || 'hard', rnd());
    const onPath = new Set();
    g.placed.forEach(p => { for (let k = 0; k < p.word.length; k++) onPath.add((p.row + p.dr * k) + ',' + (p.col + p.dc * k)); });
    const grid = ans => {
      const t = h('table', { class: 'ps-ws' + (ans ? ' ans' : '') });
      g.grid.forEach((row, y) => t.append(h('tr', null, row.map((L, x) => h('td', { text: L, class: ans && onPath.has(y + ',' + x) ? 'on' : '' })))));
      return t;
    };
    const words = h('ul', { class: 'ps-words' }, g.placed.map(p => p.word).sort().map(w => h('li', { text: w })));
    return { title: title || 'Word search: ' + th[0].toUpperCase() + th.slice(1), puzzle: h('div', null, [grid(false), words]), answer: grid(true), wide: true };
  }
  function crosswordItem(target, title) {
    const g = FOP.cw.generate(rnd(), target || 16);
    const sol = {};
    g.placed.forEach(p => { for (let k = 0; k < p.word.length; k++) sol[(p.dir === 'd' ? p.y + k : p.y) + ',' + (p.dir === 'a' ? p.x + k : p.x)] = p.word[k]; });
    const grid = ans => {
      const t = h('table', { class: 'ps-cw' });
      for (let y = 0; y < g.h; y++) {
        const tr = h('tr');
        for (let x = 0; x < g.w; x++) {
          const L = sol[y + ',' + x];
          const num = g.placed.find(p => p.y === y && p.x === x);
          tr.append(L ? h('td', { class: 'w' }, [num ? h('sup', { text: num.num }) : '', ans ? L : '']) : h('td', { class: 'x' }));
        }
        t.append(tr);
      }
      return t;
    };
    const list = d => h('ol', null, g.placed.filter(p => p.dir === d).sort((a, b) => a.num - b.num).map(p => h('li', { value: p.num, text: p.clue + ' (' + p.word.length + ')' })));
    const clues = h('div', { class: 'ps-clues' }, [h('div', null, [h('h4', { text: 'Across' }), list('a')]), h('div', null, [h('h4', { text: 'Down' }), list('d')])]);
    return { title: title || 'Crossword', puzzle: h('div', null, [grid(false), clues]), answer: grid(true), wide: true };
  }

  FOP.register('printsheet', function (root, opts) {
    const answers = h('input', { type: 'checkbox', id: 'ps-ans' });
    answers.checked = opts.answers !== false;
    const sheet = h('div', { class: 'ps' + (opts.large ? ' large' : '') });
    root.append(
      FOP.bar([
        h('button', { class: 'btn primary', text: 'Print', onclick: () => { try { window.print(); } catch (e) { /* print blocked */ } } }),
        h('button', { class: 'btn', text: 'New puzzles', onclick: build }),
        h('label', { class: 'chk', for: 'ps-ans' }, [answers, ' Include answers'])
      ]),
      h('p', { class: 'muted small noprint', text: 'Tip: choose "Save as PDF" in the print window to keep a copy.' }),
      sheet
    );
    answers.addEventListener('change', () => sheet.classList.toggle('no-ans', !answers.checked));

    function pages() {
      const t = opts.type;
      if (t === 'sudoku') {
        const per = opts.perPage || 6;
        const items = sudokuItems(opts.count || per, opts.level, opts.size);
        const out = [];
        for (let i = 0; i < items.length; i += per) out.push({ items: items.slice(i, i + per), per });
        return out;
      }
      if (t === 'wordsearch') return [...Array(opts.count || 1)].map(() => ({ items: [wordsearchItem(opts.theme, opts.level, opts.title)], per: 1 }));
      if (t === 'crossword') return [{ items: [crosswordItem(opts.target, opts.title)], per: 1 }];
      // Puzzle book: a mixed pack.
      return [
        { items: sudokuItems(2, 'easy').map((x, k) => Object.assign(x, { title: 'Easy sudoku ' + (k + 1) })), per: 2 },
        { items: [wordsearchItem('random', 'medium')], per: 1 },
        { items: [crosswordItem(14)], per: 1 },
        { items: sudokuItems(2, 'hard').map((x, k) => Object.assign(x, { title: 'Hard sudoku ' + (k + 1) })), per: 2 },
        { items: [wordsearchItem('random', 'hard')], per: 1 }
      ];
    }
    function build() {
      sheet.textContent = '';
      const ps = pages();
      const all = [];
      ps.forEach((p, k) => {
        const pg = h('section', { class: 'pg per' + p.per }, [h('header', { class: 'pg-h' }, [h('strong', { text: opts.heading || 'Free Online Puzzles' }), h('span', { text: 'freeonlinepuzzles.co.uk · page ' + (k + 1) })])]);
        const box = h('div', { class: 'pg-items' });
        p.items.forEach(it => { all.push(it); box.append(h('div', { class: 'pg-item' + (it.wide ? ' wide' : '') }, [h('h3', { text: it.title }), it.puzzle])); });
        pg.append(box); sheet.append(pg);
      });
      const ans = h('section', { class: 'pg ans-pg' }, [h('header', { class: 'pg-h' }, [h('strong', { text: 'Answers' }), h('span', { text: 'freeonlinepuzzles.co.uk' })])]);
      const box = h('div', { class: 'ans-items' });
      all.forEach(it => box.append(h('div', { class: 'ans-item' }, [h('h4', { text: it.title }), it.answer])));
      ans.append(box); sheet.append(ans);
      sheet.classList.toggle('no-ans', !answers.checked);
    }
    build();
  });
})();
