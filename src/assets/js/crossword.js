/* Quick crossword: builds a fresh interlocking grid from a clue bank every time. */
(function () {
  'use strict';
  const { rng, shuffle, h, timer, win, markDone } = FOP;

  const BANK = [
    ['APPLE', 'Fruit that keeps the doctor away, so they say'], ['TEAPOT', 'Vessel for brewing a cuppa'], ['LONDON', 'Capital of the United Kingdom'],
    ['OCEAN', 'Vast body of salt water'], ['PIANO', 'Instrument with 88 keys'], ['TIGER', 'Striped big cat'], ['CASTLE', 'Fortified home of a medieval lord'],
    ['ORANGE', 'Citrus fruit, or its colour'], ['GARDEN', 'Plot for flowers and vegetables'], ['WINTER', 'Coldest season'], ['RIVER', 'The Thames, for example'],
    ['BRIDGE', 'It carries a road over water'], ['PENCIL', 'Writing tool with a graphite core'], ['CANDLE', 'Wax light with a wick'], ['ISLAND', 'Land surrounded by water'],
    ['PLANET', 'Mars or Venus, for example'], ['MIRROR', 'It shows your reflection'], ['SUMMER', 'Season of long, warm days'], ['DESERT', 'Dry, sandy region'],
    ['ANCHOR', 'It stops a ship drifting'], ['ROBIN', 'Red-breasted garden bird'], ['SCONE', 'Cream tea bake'], ['THRONE', 'Seat for a monarch'],
    ['VIOLIN', 'Stringed instrument played with a bow'], ['HONEY', 'Sweet food made by bees'], ['LEMON', 'Sour yellow fruit'], ['CLOUD', 'White mass in the sky'],
    ['TRAIN', 'It runs on rails'], ['STAMP', 'Sticky square on a letter'], ['HELMET', 'Protective headgear'], ['JIGSAW', 'Picture cut into interlocking pieces'],
    ['RIDDLE', 'Puzzling question'], ['PUZZLE', 'Brain teaser'], ['CHESS', 'Game with kings, queens and pawns'], ['DICE', 'Cubes rolled in board games'],
    ['MAPLE', 'Tree on the Canadian flag'], ['ACORN', 'Seed of an oak'], ['OTTER', 'Playful river mammal'], ['BADGER', 'Striped-faced woodland digger'],
    ['EAGLE', 'Large bird of prey'], ['SALMON', 'Pink fish that swims upstream'], ['CARROT', 'Orange root a snowman might wear as a nose'], ['ONION', 'Bulb that can make you cry'],
    ['BREAD', 'Baked loaf'], ['BUTTER', 'Spread made from cream'], ['CHEESE', 'Cheddar or Stilton'], ['TOAST', 'Grilled slice, or a raised-glass salute'],
    ['NOVEL', 'Long work of fiction'], ['POEM', 'Verse composition'], ['OPERA', 'Drama set to music'], ['BALLET', 'Dance performed on pointe'],
    ['SOCCER', 'Football, to Americans'], ['TENNIS', 'Sport played at Wimbledon'], ['CRICKET', 'Bat-and-ball game, or a chirping insect'], ['RUGBY', 'Sport with an oval ball'],
    ['GOLF', 'Sport with tees and greens'], ['MEDAL', 'Award for an Olympic podium finish'], ['TROPHY', 'Cup for the winner'], ['ARROW', 'Archer\'s projectile'],
    ['WIZARD', 'Spell-casting magician'], ['DRAGON', 'Fire-breathing beast of legend'], ['KNIGHT', 'Armoured warrior on horseback'], ['QUEEN', 'Female monarch'],
    ['CROWN', 'Royal headwear'], ['JEWEL', 'Precious gem'], ['SILVER', 'Metal for second place'], ['GOLDEN', 'Made of the yellow precious metal'],
    ['MOUNTAIN', 'Ben Nevis, for example'], ['VALLEY', 'Low land between hills'], ['FOREST', 'Large area of trees'], ['MEADOW', 'Grassy field'],
    ['BEACH', 'Sandy shore'], ['HARBOUR', 'Sheltered place for boats'], ['LIGHTHOUSE', 'Coastal tower with a beacon'], ['VOLCANO', 'Mountain that may erupt'],
    ['THUNDER', 'Rumble after lightning'], ['RAINBOW', 'Arc of colours after rain'], ['SNOW', 'Winter flakes'], ['FROST', 'Icy morning coating'],
    ['AUTUMN', 'Season of falling leaves'], ['SPRING', 'Season of new growth'], ['MONDAY', 'First working day of the week'], ['FRIDAY', 'Last working day of the week'],
    ['CLOCK', 'It tells the time'], ['WATCH', 'Timepiece on the wrist'], ['CAMERA', 'Device for taking photos'], ['LADDER', 'Climbing frame with rungs'],
    ['HAMMER', 'Tool for nails'], ['SPOON', 'Utensil for soup'], ['KETTLE', 'It boils water for tea'], ['OVEN', 'Kitchen appliance for baking'],
    ['PILLOW', 'Soft support for your head'], ['BLANKET', 'Warm bed covering'], ['WINDOW', 'Glass pane in a wall'], ['DOOR', 'Way in or out'],
    ['LETTER', 'A, B or C'], ['NUMBER', 'Seven or eight, for example'], ['DOZEN', 'Twelve'], ['SCORE', 'Twenty, or a match result'],
    ['ELBOW', 'Joint in the middle of the arm'], ['ANKLE', 'Joint above the foot'], ['THUMB', 'Short, thick digit'], ['SMILE', 'Happy expression'],
    ['ECHO', 'Repeated sound off a cliff face'], ['NOISE', 'Loud racket'], ['MAGNET', 'It attracts iron'], ['ROCKET', 'Vehicle launched into space'],
    ['COMET', 'Icy body with a glowing tail'], ['ORBIT', 'Path around a planet'], ['ATLAS', 'Book of maps'], ['GLOBE', 'Spherical map of the Earth'],
    ['PARROT', 'Talking tropical bird'], ['PENGUIN', 'Flightless bird of the Antarctic'], ['ZEBRA', 'Striped horse relative'], ['CAMEL', 'Humped desert animal'],
    ['HEDGEHOG', 'Spiny garden visitor'], ['SPIDER', 'Eight-legged web spinner'], ['BEETLE', 'Hard-shelled insect'], ['SNAIL', 'Slow mover with a shell'],
    ['TULIP', 'Spring bulb flower'], ['DAISY', 'White-petalled lawn flower'], ['ROSE', 'Thorny flower, symbol of England'], ['THISTLE', 'Prickly emblem of Scotland'],
    ['TEA', 'Popular British brew'], ['EGG', 'Laid by a hen'], ['OAK', 'Mighty tree from an acorn'], ['ICE', 'Frozen water'], ['ARC', 'Curved line'],
    ['EAR', 'Organ of hearing'], ['EYE', 'Organ of sight'], ['OWL', 'Night bird that hoots'], ['ANT', 'Tiny worker insect'], ['SEA', 'The briny deep'],
    ['GEM', 'Precious stone'], ['INK', 'Pen fluid'], ['ODE', 'Lyrical poem'], ['ERA', 'Long period of history'], ['IVY', 'Climbing evergreen plant']
  ];

  function generate(seed, target) {
    const r = rng(seed);
    let best = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      const pool = shuffle(BANK.slice(), r).slice(0, 40);
      const cells = new Map(); // "r,c" -> { ch, a: bool, d: bool }
      const placed = [];
      const get = (y, x) => cells.get(y + ',' + x);
      function can(word, y, x, dir) {
        const dy = dir === 'd' ? 1 : 0, dx = dir === 'a' ? 1 : 0;
        if (get(y - dy, x - dx) || get(y + dy * word.length, x + dx * word.length)) return -1;
        let cross = 0;
        for (let k = 0; k < word.length; k++) {
          const yy = y + dy * k, xx = x + dx * k, cell = get(yy, xx);
          if (cell) {
            if (cell.ch !== word[k] || cell[dir]) return -1;
            cross++;
          } else if (get(yy + dx, xx + dy) || get(yy - dx, xx - dy)) return -1;
        }
        return cross;
      }
      function put(entry, y, x, dir) {
        const [word] = entry, dy = dir === 'd' ? 1 : 0, dx = dir === 'a' ? 1 : 0;
        for (let k = 0; k < word.length; k++) {
          const key = (y + dy * k) + ',' + (x + dx * k);
          const cell = cells.get(key) || { ch: word[k] };
          cell[dir] = true; cells.set(key, cell);
        }
        placed.push({ word, clue: entry[1], y, x, dir });
      }
      const first = pool.find(e => e[0].length >= 5 && e[0].length <= 8);
      put(first, 0, 0, 'a');
      for (const entry of pool) {
        if (placed.length >= target) break;
        const word = entry[0];
        if (placed.some(p => p.word === word) || word.length > 9) continue;
        const options = [];
        for (const [key, cell] of cells) {
          const [cy, cx] = key.split(',').map(Number);
          for (let k = 0; k < word.length; k++) if (word[k] === cell.ch) {
            for (const dir of ['a', 'd']) {
              if (cell[dir]) continue;
              const y = dir === 'd' ? cy - k : cy, x = dir === 'a' ? cx - k : cx;
              const score = can(word, y, x, dir);
              if (score > 0) options.push({ y, x, dir, score: score + r() * 0.5 });
            }
          }
        }
        if (!options.length) continue;
        // Keep the grid compact: prefer placements that stay inside an 11x11 box.
        const ok = options.filter(o => fits(o, word));
        if (!ok.length) continue;
        ok.sort((a, b) => b.score - a.score);
        put(entry, ok[0].y, ok[0].x, ok[0].dir);
      }
      function fits(o, word) {
        let minY = o.y, maxY = o.dir === 'd' ? o.y + word.length - 1 : o.y, minX = o.x, maxX = o.dir === 'a' ? o.x + word.length - 1 : o.x;
        for (const key of cells.keys()) {
          const [yy, xx] = key.split(',').map(Number);
          minY = Math.min(minY, yy); maxY = Math.max(maxY, yy); minX = Math.min(minX, xx); maxX = Math.max(maxX, xx);
        }
        return maxY - minY < 11 && maxX - minX < 11;
      }
      const ys = placed.flatMap(p => [p.y, p.dir === 'd' ? p.y + p.word.length - 1 : p.y]);
      const xs = placed.flatMap(p => [p.x, p.dir === 'a' ? p.x + p.word.length - 1 : p.x]);
      const area = (Math.max(...ys) - Math.min(...ys) + 1) * (Math.max(...xs) - Math.min(...xs) + 1);
      const score = placed.length * 1000 - area;
      if (!best || score > best.score) best = { placed, score, minY: Math.min(...ys), minX: Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) + 1, w: Math.max(...xs) - Math.min(...xs) + 1 };
      if (placed.length >= target) break;
    }
    // Normalise to a top-left origin and number the clues in reading order.
    best.placed.forEach(p => { p.y -= best.minY; p.x -= best.minX; });
    const starts = [...new Set(best.placed.map(p => p.y * 100 + p.x))].sort((a, b) => a - b);
    best.placed.forEach(p => { p.num = starts.indexOf(p.y * 100 + p.x) + 1; });
    return best;
  }

  FOP.cw = { generate, BANK };

  FOP.register('crossword', function (root, opts) {
    let seed = opts.seed || (Math.random() * 4294967296) >>> 0;
    const target = opts.size === 'large' ? 16 : opts.size === 'mini' ? 7 : 11;
    const kriss = opts.mode === 'krisskross';
    let g, cells, dir = 'a', cur = null, done = false;
    const clock = h('span', { class: 'clock' });
    const t = timer(clock);
    const status = h('span', { class: 'muted' });
    const gridEl = h('div', { class: 'cw' + (opts.large ? ' large' : '') + (kriss ? ' kk' : ''), role: 'grid', 'aria-label': 'Crossword grid' });
    const across = h('ol', { class: 'cw-list' }), down = h('ol', { class: 'cw-list' });
    const clueBar = h('div', { class: 'cw-bar', 'aria-live': 'polite' });
    root.append(
      FOP.bar([h('span', { class: 'tag', text: (kriss ? 'Kriss kross' : (opts.size === 'large' ? 'Big' : opts.size === 'mini' ? 'Mini' : 'Quick') + ' crossword') + (opts.daily ? ' · Daily' : '') }), clock, status]),
      clueBar,
      h('div', { class: 'cw-wrap' }, [gridEl, h('div', { class: 'cw-clues' }, [h('h3', { text: 'Across' }), across, h('h3', { text: 'Down' }), down])]),
      FOP.bar([
        h('button', { class: 'btn', text: 'Check', onclick: check }),
        h('button', { class: 'btn', text: 'Reveal letter', onclick: () => revealCells(cur ? [cur] : []) }),
        h('button', { class: 'btn', text: 'Reveal word', onclick: () => revealCells(wordCells(curWord())) }),
        h('button', { class: 'btn', text: 'Reveal all', onclick: () => revealCells(Object.values(cells)) }),
        opts.daily ? '' : h('button', { class: 'btn primary', text: 'New crossword', onclick: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } })
      ])
    );

    function start() {
      g = generate(seed, target);
      done = false; cells = {}; gridEl.textContent = ''; across.textContent = ''; down.textContent = '';
      gridEl.style.setProperty('--w', g.w);
      const sol = {};
      g.placed.forEach(p => { for (let k = 0; k < p.word.length; k++) sol[(p.dir === 'd' ? p.y + k : p.y) + ',' + (p.dir === 'a' ? p.x + k : p.x)] = p.word[k]; });
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
        const key = y + ',' + x;
        if (!sol[key]) { gridEl.append(h('div', { class: 'cw-x' })); continue; }
        const num = !kriss && g.placed.find(p => p.y === y && p.x === x);
        const inp = h('input', { class: 'cw-in', maxlength: 2, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Row ' + (y + 1) + ' column ' + (x + 1) });
        const box = h('div', { class: 'cw-c' }, [num ? h('span', { class: 'cw-n', text: num.num }) : '', inp]);
        gridEl.append(box);
        const cell = cells[key] = { y, x, key, ans: sol[key], inp, box };
        inp.addEventListener('focus', () => { if (cur !== cell) { cur = cell; if (!wordAt(cell, dir)) dir = dir === 'a' ? 'd' : 'a'; } paint(); });
        inp.addEventListener('mousedown', () => { if (cur === cell && document.activeElement === inp && wordAt(cell, dir === 'a' ? 'd' : 'a')) { dir = dir === 'a' ? 'd' : 'a'; setTimeout(paint); } });
        inp.addEventListener('input', () => {
          const v = inp.value.replace(/[^a-z]/gi, '').slice(-1).toUpperCase();
          inp.value = v; box.classList.remove('wrong');
          if (v) step(1);
          if (kriss) paint();
          if (!t.secs) t.start();
          checkWin();
        });
        inp.addEventListener('keydown', e => onKey(e, cell));
      }
      if (kriss) {
        // Kriss kross: no clues, just the words grouped by length.
        across.previousSibling.textContent = 'Words to fit';
        down.previousSibling.textContent = '';
        const byLen = {};
        g.placed.forEach(p => (byLen[p.word.length] = byLen[p.word.length] || []).push(p));
        Object.keys(byLen).sort((a, b) => a - b).forEach(len => {
          across.append(h('li', { class: 'kk-h', text: len + ' letters' }));
          byLen[len].sort((a, b) => a.word < b.word ? -1 : 1).forEach(p => { p.li = h('li', { class: 'kk-w', text: p.word }); across.append(p.li); });
        });
      } else ['a', 'd'].forEach(d => g.placed.filter(p => p.dir === d).sort((a, b) => a.num - b.num).forEach(p => {
        const li = h('li', { value: p.num, text: p.clue + ' (' + p.word.length + ')' });
        li.addEventListener('click', () => { dir = d; cells[p.y + ',' + p.x].inp.focus(); paint(); });
        p.li = li; (d === 'a' ? across : down).append(li);
      }));
      t.reset(); t.start();
      const first = g.placed.find(p => p.num === 1);
      dir = first.dir; cur = cells[first.y + ',' + first.x];
      paint(); status.textContent = g.placed.length + ' clues';
    }
    const wordAt = (cell, d) => g.placed.find(p => p.dir === d && (d === 'a' ? p.y === cell.y && cell.x >= p.x && cell.x < p.x + p.word.length : p.x === cell.x && cell.y >= p.y && cell.y < p.y + p.word.length));
    const curWord = () => cur && (wordAt(cur, dir) || wordAt(cur, dir === 'a' ? 'd' : 'a'));
    const wordCells = p => p ? [...p.word].map((_, k) => cells[(p.dir === 'd' ? p.y + k : p.y) + ',' + (p.dir === 'a' ? p.x + k : p.x)]) : [];

    function paint() {
      const w = curWord();
      const set = new Set(wordCells(w));
      Object.values(cells).forEach(c => { c.box.classList.toggle('hl', set.has(c)); c.box.classList.toggle('cur', c === cur); });
      g.placed.forEach(p => p.li.classList.toggle('on', p === w));
      if (kriss) { clueBar.textContent = w ? 'This slot takes a ' + w.word.length + '-letter word' : ''; g.placed.forEach(p => p.li.classList.toggle('got', wordCells(p).every(c => c.inp.value === c.ans))); return; }
      clueBar.textContent = w ? w.num + (w.dir === 'a' ? ' across: ' : ' down: ') + w.clue + ' (' + w.word.length + ')' : '';
    }
    function step(n) {
      const dy = dir === 'd' ? n : 0, dx = dir === 'a' ? n : 0;
      const next = cells[(cur.y + dy) + ',' + (cur.x + dx)];
      if (next) next.inp.focus();
    }
    function onKey(e, cell) {
      const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (moves[e.key]) {
        const [dy, dx] = moves[e.key];
        const nd = dx ? 'a' : 'd';
        if (dir !== nd && wordAt(cell, nd)) { dir = nd; paint(); }
        else { const n = cells[(cell.y + dy) + ',' + (cell.x + dx)]; if (n) n.inp.focus(); }
        e.preventDefault();
      } else if (e.key === 'Backspace' && !cell.inp.value) { step(-1); e.preventDefault(); }
      else if (e.key === 'Enter' || e.key === 'Tab') {
        const list = g.placed.slice().sort((a, b) => (a.dir === b.dir ? a.num - b.num : a.dir === 'a' ? -1 : 1));
        const i = list.indexOf(curWord());
        const n = list[(i + (e.shiftKey ? list.length - 1 : 1)) % list.length];
        dir = n.dir; cells[n.y + ',' + n.x].inp.focus(); paint(); e.preventDefault();
      } else if (e.key === ' ') { if (wordAt(cell, dir === 'a' ? 'd' : 'a')) { dir = dir === 'a' ? 'd' : 'a'; paint(); } e.preventDefault(); }
    }
    function check() {
      Object.values(cells).forEach(c => c.box.classList.toggle('wrong', !!c.inp.value && c.inp.value !== c.ans));
    }
    function revealCells(list) {
      list.forEach(c => { c.inp.value = c.ans; c.box.classList.remove('wrong'); c.box.classList.add('shown'); });
      checkWin();
    }
    function checkWin() {
      if (done) return;
      if (Object.values(cells).every(c => c.inp.value === c.ans)) {
        done = true; t.stop(); markDone(opts.daily ? 'crossword-daily' : 'crossword', t.secs);
        win({ title: 'Crossword complete!', text: 'Every answer is in, in ' + FOP.fmtTime(t.secs) + '.',
          buttons: opts.daily ? [] : [{ label: 'Play another', primary: true, action: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } }] });
      }
    }
    start();
  });
})();
