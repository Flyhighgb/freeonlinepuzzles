/* Word search: themed word lists, drag (mouse or touch) to select a line of letters. */
(function () {
  'use strict';
  const { rng, shuffle, h, timer, win, markDone } = FOP;

  const THEMES = {
    animals: ['ELEPHANT', 'GIRAFFE', 'PENGUIN', 'DOLPHIN', 'KANGAROO', 'TIGER', 'ZEBRA', 'BADGER', 'HEDGEHOG', 'OTTER', 'SQUIRREL', 'FOX', 'RABBIT', 'OWL', 'PARROT', 'CHEETAH', 'GORILLA', 'MOOSE', 'PANDA', 'KOALA', 'LIZARD', 'TORTOISE', 'WALRUS', 'BEAVER'],
    christmas: ['SNOWMAN', 'REINDEER', 'TINSEL', 'STOCKING', 'PRESENTS', 'CRACKER', 'MISTLETOE', 'HOLLY', 'CAROLS', 'SLEIGH', 'CHIMNEY', 'MINCEPIE', 'PUDDING', 'TURKEY', 'BAUBLE', 'WREATH', 'ANGEL', 'ELVES', 'SNOWFLAKE', 'GINGERBREAD', 'CANDLE', 'ADVENT', 'FROSTY', 'JINGLE'],
    food: ['PIZZA', 'PASTA', 'BURGER', 'SALAD', 'CURRY', 'SCONE', 'CRUMPET', 'BISCUIT', 'NOODLES', 'PANCAKE', 'WAFFLE', 'TOAST', 'CHEESE', 'APPLE', 'BANANA', 'MANGO', 'CARROT', 'POTATO', 'TRIFLE', 'CRUMBLE', 'SAUSAGE', 'OMELETTE', 'RISOTTO', 'MUFFIN'],
    countries: ['ENGLAND', 'SCOTLAND', 'WALES', 'IRELAND', 'FRANCE', 'SPAIN', 'ITALY', 'GERMANY', 'NORWAY', 'SWEDEN', 'GREECE', 'EGYPT', 'KENYA', 'CHINA', 'JAPAN', 'INDIA', 'BRAZIL', 'CANADA', 'MEXICO', 'PERU', 'CHILE', 'NEPAL', 'POLAND', 'PORTUGAL'],
    sports: ['FOOTBALL', 'CRICKET', 'RUGBY', 'TENNIS', 'GOLF', 'SNOOKER', 'DARTS', 'HOCKEY', 'NETBALL', 'ROWING', 'CYCLING', 'BOXING', 'SWIMMING', 'ARCHERY', 'FENCING', 'BOWLS', 'SAILING', 'SKIING', 'JUDO', 'KARATE', 'BADMINTON', 'SQUASH', 'POLO', 'SURFING'],
    space: ['PLANET', 'COMET', 'GALAXY', 'NEBULA', 'ORBIT', 'ROCKET', 'SATURN', 'JUPITER', 'MARS', 'VENUS', 'MERCURY', 'NEPTUNE', 'URANUS', 'ASTEROID', 'METEOR', 'ECLIPSE', 'TELESCOPE', 'GRAVITY', 'COSMOS', 'LUNAR', 'SOLAR', 'STAR', 'ASTRONAUT', 'CRATER'],
    ocean: ['WHALE', 'SHARK', 'CORAL', 'OCTOPUS', 'SQUID', 'JELLYFISH', 'STARFISH', 'SEAHORSE', 'CRAB', 'LOBSTER', 'TURTLE', 'SEAL', 'PLANKTON', 'KELP', 'REEF', 'TIDE', 'WAVE', 'ANCHOR', 'LIGHTHOUSE', 'SHELL', 'PEARL', 'CLAM', 'ORCA', 'MANTARAY'],
    football: ['GOAL', 'PENALTY', 'STRIKER', 'KEEPER', 'DEFENDER', 'MIDFIELD', 'OFFSIDE', 'CORNER', 'REFEREE', 'HEADER', 'TACKLE', 'PITCH', 'STADIUM', 'WHISTLE', 'CAPTAIN', 'DERBY', 'LEAGUE', 'TROPHY', 'VOLLEY', 'DRIBBLE', 'CROSSBAR', 'KICKOFF', 'FREEKICK', 'WINGER'],
    easter: ['BUNNY', 'CHICK', 'EGGS', 'BASKET', 'BONNET', 'CHOCOLATE', 'DAFFODIL', 'LAMB', 'SPRING', 'TULIP', 'BLOSSOM', 'HUNT', 'NEST', 'RIBBON', 'SIMNEL', 'BAKING', 'HOLIDAY', 'BLUEBELL', 'FEATHER', 'PASTEL', 'GARDEN', 'SUNDAY', 'HOTCROSS', 'BUNS'],
    halloween: ['PUMPKIN', 'GHOST', 'WITCH', 'BROOMSTICK', 'CAULDRON', 'SPIDER', 'COBWEB', 'SKELETON', 'BAT', 'MOON', 'LANTERN', 'COSTUME', 'SWEETS', 'TRICK', 'TREAT', 'MONSTER', 'VAMPIRE', 'ZOMBIE', 'SPOOKY', 'OWL', 'MUMMY', 'POTION', 'CAT', 'HAUNTED'],
    bonfire: ['BONFIRE', 'FIREWORKS', 'SPARKLER', 'ROCKET', 'GUY', 'FAWKES', 'NOVEMBER', 'GUNPOWDER', 'PLOT', 'PARLIAMENT', 'TOFFEE', 'PARKIN', 'FLAMES', 'SMOKE', 'EMBERS', 'BANG', 'CRACKLE', 'SCARF', 'GLOVES', 'HOTDOG', 'SOUP', 'SPARKS', 'FUSE', 'WHEEL'],
    remembrance: ['POPPY', 'REMEMBER', 'SILENCE', 'WREATH', 'CENOTAPH', 'BUGLE', 'SOLDIER', 'SAILOR', 'AIRMAN', 'MEDAL', 'PEACE', 'ARMISTICE', 'NOVEMBER', 'POEM', 'PARADE', 'VETERAN', 'HONOUR', 'SERVICE', 'COURAGE', 'SACRIFICE', 'MEMORIAL', 'FLANDERS', 'TRENCH', 'LEST'],
    pancake: ['PANCAKE', 'BATTER', 'FLOUR', 'EGGS', 'MILK', 'LEMON', 'SUGAR', 'SYRUP', 'FLIP', 'TOSS', 'FRYINGPAN', 'SHROVE', 'TUESDAY', 'LENT', 'RACE', 'BUTTER', 'CREPE', 'TOPPING', 'HONEY', 'BANANA', 'CHOCOLATE', 'WHISK', 'SPATULA', 'STACK'],
    burns: ['HAGGIS', 'NEEPS', 'TATTIES', 'ROBERT', 'BURNS', 'POET', 'BAGPIPES', 'KILT', 'TARTAN', 'SCOTLAND', 'SUPPER', 'WHISKY', 'CEILIDH', 'THISTLE', 'POEM', 'ADDRESS', 'JANUARY', 'PIPER', 'SPORRAN', 'TOAST', 'VERSE', 'CRANACHAN', 'BALLAD', 'SELKIRK'],
    phonics: ['SHIP', 'SHOP', 'CHIP', 'CHAT', 'THIN', 'THAT', 'RING', 'SONG', 'DUCK', 'SOCK', 'FISH', 'MOTH', 'BATH', 'WHEN', 'QUIZ', 'ZOOM', 'FEET', 'SEED', 'BOAT', 'RAIN', 'COOK', 'STAR', 'CORN', 'NIGHT'],
    ks1: ['THE', 'SAID', 'HAVE', 'LIKE', 'COME', 'SOME', 'WERE', 'THERE', 'LITTLE', 'ONE', 'WHEN', 'OUT', 'WHAT', 'HOUSE', 'PEOPLE', 'SCHOOL', 'FRIEND', 'AGAIN', 'MANY', 'WATER', 'MOTHER', 'AWAY', 'COULD', 'WHO'],
    ks2: ['ACCIDENT', 'ACTUALLY', 'ADDRESS', 'ANSWER', 'BELIEVE', 'BICYCLE', 'BREATHE', 'BUSY', 'CALENDAR', 'CAUGHT', 'CENTRE', 'CENTURY', 'CERTAIN', 'CIRCLE', 'DIFFERENT', 'DIFFICULT', 'DISAPPEAR', 'EARLY', 'EARTH', 'EIGHTH', 'ENOUGH', 'EXERCISE', 'EXTREME', 'FAMOUS'],
    kids: ['CAT', 'DOG', 'SUN', 'HAT', 'BALL', 'TREE', 'FISH', 'BIRD', 'CAKE', 'FROG', 'DUCK', 'STAR', 'MOON', 'BOAT', 'KITE', 'BEAR', 'LION', 'BUS', 'COW', 'PIG', 'HEN', 'BOOK', 'SHOE', 'CUP']
  };
  const LEVELS = {
    easy: { size: 9, words: 8, dirs: [[0, 1], [1, 0]] },
    medium: { size: 12, words: 12, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]] },
    hard: { size: 15, words: 16, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] }
  };
  const COLOURS = 8;

  function build(theme, levelName, seed) {
    const r = rng(seed);
    const L = LEVELS[levelName] || LEVELS.medium;
    const pool = shuffle((THEMES[theme] || THEMES.animals).filter(w => w.length <= L.size), r);
    for (let attempt = 0; attempt < 20; attempt++) {
      const grid = Array.from({ length: L.size }, () => new Array(L.size).fill(''));
      const placed = [];
      for (const word of pool) {
        if (placed.length >= L.words) break;
        let ok = false;
        for (let tries = 0; tries < 200 && !ok; tries++) {
          const [dr, dc] = L.dirs[Math.floor(r() * L.dirs.length)];
          const row = Math.floor(r() * L.size), col = Math.floor(r() * L.size);
          const er = row + dr * (word.length - 1), ec = col + dc * (word.length - 1);
          if (er < 0 || er >= L.size || ec < 0 || ec >= L.size) continue;
          let fits = true;
          for (let k = 0; k < word.length; k++) {
            const ch = grid[row + dr * k][col + dc * k];
            if (ch && ch !== word[k]) { fits = false; break; }
          }
          if (!fits) continue;
          for (let k = 0; k < word.length; k++) grid[row + dr * k][col + dc * k] = word[k];
          placed.push({ word, row, col, dr, dc });
          ok = true;
        }
      }
      if (placed.length >= Math.min(L.words, pool.length)) {
        const letters = 'ABCDEFGHIJKLMNOPRSTUWYEEAAIO';
        for (const row of grid) for (let c = 0; c < row.length; c++) if (!row[c]) row[c] = letters[Math.floor(r() * letters.length)];
        return { grid, placed, size: L.size };
      }
    }
  }

  FOP.ws = { build, THEMES };

  FOP.register('wordsearch', function (root, opts) {
    const theme = opts.theme === 'random' ? Object.keys(THEMES)[opts.seed ? opts.seed % 8 : Math.floor(Math.random() * 8)] : (opts.theme || 'animals');
    const label = opts.label || theme[0].toUpperCase() + theme.slice(1);
    const level = opts.level || 'medium';
    let seed = opts.seed || (Math.random() * 4294967296) >>> 0;
    let game, cells, found, startCell = null, line = [];
    const clock = h('span', { class: 'clock' });
    const t = timer(clock);
    const status = h('span', { class: 'muted' });
    const gridEl = h('div', { class: 'ws' + (opts.large ? ' large' : ''), role: 'grid', 'aria-label': 'Word search grid' });
    const list = h('ul', { class: 'ws-words', 'aria-label': 'Words to find' });
    root.append(
      FOP.bar([h('span', { class: 'tag', text: label + ' · ' + level + (opts.daily ? ' · Daily' : '') }), clock, status]),
      h('div', { class: 'ws-wrap' }, [gridEl, list]),
      FOP.bar([
        h('button', { class: 'btn', text: 'Reveal a word', onclick: reveal }),
        opts.daily ? '' : h('button', { class: 'btn primary', text: 'New puzzle', onclick: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } })
      ])
    );

    function start() {
      game = build(theme, level, seed);
      found = new Set();
      gridEl.style.setProperty('--n', game.size);
      gridEl.textContent = ''; cells = [];
      game.grid.forEach((row, r) => row.forEach((ch, c) => {
        const el = h('div', { class: 'ws-c', role: 'gridcell', text: ch, 'data-r': r, 'data-c': c });
        gridEl.append(el); cells.push(el);
      }));
      list.textContent = '';
      game.placed.map(p => p.word).sort().forEach(w => list.append(h('li', { text: w, 'data-w': w })));
      t.reset(); t.start(); update();
    }
    const cellAt = (r, c) => cells[r * game.size + c];

    function lineTo(a, b) {
      const dr = b.r - a.r, dc = b.c - a.c;
      const n = Math.max(Math.abs(dr), Math.abs(dc));
      if (n === 0) return [a];
      if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) {
        // Snap to the nearest of the 8 directions.
        const ang = Math.atan2(dr, dc), step = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
        const sr = Math.round(Math.sin(step)), sc = Math.round(Math.cos(step));
        const out = [];
        for (let k = 0; k <= n; k++) { const r = a.r + sr * k, c = a.c + sc * k; if (r < 0 || c < 0 || r >= game.size || c >= game.size) break; out.push({ r, c }); }
        return out;
      }
      const sr = Math.sign(dr), sc = Math.sign(dc), out = [];
      for (let k = 0; k <= n; k++) out.push({ r: a.r + sr * k, c: a.c + sc * k });
      return out;
    }
    function paint() {
      cells.forEach(c => c.classList.remove('sel'));
      line.forEach(p => cellAt(p.r, p.c).classList.add('sel'));
    }
    function fromEvent(e) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el || !el.classList.contains('ws-c')) return null;
      return { r: +el.dataset.r, c: +el.dataset.c };
    }
    gridEl.addEventListener('pointerdown', e => {
      const p = fromEvent(e); if (!p) return;
      startCell = p; line = [p]; paint();
      gridEl.setPointerCapture(e.pointerId); e.preventDefault();
    });
    gridEl.addEventListener('pointermove', e => {
      if (!startCell) return;
      const p = fromEvent(e); if (!p) return;
      line = lineTo(startCell, p); paint();
    });
    const finish = () => {
      if (!startCell) return;
      const word = line.map(p => game.grid[p.r][p.c]).join('');
      const rev = word.split('').reverse().join('');
      const hit = game.placed.find(p => !found.has(p.word) && (p.word === word || p.word === rev) && line.length === p.word.length);
      if (hit) mark(hit);
      startCell = null; line = []; paint();
    };
    gridEl.addEventListener('pointerup', finish);
    gridEl.addEventListener('pointercancel', finish);

    function mark(p) {
      found.add(p.word);
      const colour = 'f' + (found.size % COLOURS);
      for (let k = 0; k < p.word.length; k++) cellAt(p.row + p.dr * k, p.col + p.dc * k).classList.add('found', colour);
      list.querySelector('[data-w="' + p.word + '"]').classList.add('got');
      update();
      if (found.size === game.placed.length) {
        t.stop(); markDone(opts.daily ? 'wordsearch-daily' : 'wordsearch', t.secs);
        win({ title: 'All words found!', text: 'You found all ' + found.size + ' words in ' + FOP.fmtTime(t.secs) + '.',
          buttons: opts.daily ? [] : [{ label: 'Play another', primary: true, action: () => { seed = (Math.random() * 4294967296) >>> 0; start(); } }] });
      }
    }
    function reveal() {
      const p = game.placed.find(p => !found.has(p.word));
      if (p) mark(p);
    }
    function update() { status.textContent = found.size + ' of ' + game.placed.length + ' found'; }
    start();
  });
})();
