/* Klondike solitaire (patience). Original code and original card art.
 * Drag cards or tap one to send it to the best spot. Draw 1 or 3, unlimited undo,
 * hints, winnable deals (checked by a solver before you see them), auto-finish,
 * saved progress and stats. */
(function () {
  'use strict';
  const { rng, h, timer, win, markDone, store, fmtTime, shuffle } = FOP;

  const suitOf = c => (c / 13) | 0;
  const rankOf = c => c % 13 + 1;
  const isRed = c => { const s = suitOf(c); return s === 1 || s === 2; };
  const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const RANK_NAME = ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Jack', 'Queen', 'King'];
  const SUIT_NAME = ['spades', 'hearts', 'diamonds', 'clubs'];

  // ---------- Deal and solver (no DOM) ----------
  function deal(seed) {
    const deck = shuffle([...Array(52).keys()], rng(seed));
    const t = [[], [], [], [], [], [], []];
    for (let r = 0; r < 7; r++) for (let c = r; c < 7; c++) t[c].push(deck.pop());
    const up = Array(52).fill(false);
    t.forEach(col => { up[col[col.length - 1]] = true; });
    return { stock: deck, waste: [], f: [[], [], [], []], t, up };
  }

  // Depth-first search with a memo of seen positions. Returns 1 (winnable),
  // 0 (no win with the moves it tries) or -1 (gave up at the node limit).
  // It only ever reports 1 for a deal it has actually played to the end.
  const LIMIT = {};
  function solve(game, drawN, maxNodes, out) {
    const f0 = [0, 0, 0, 0];
    game.f.forEach(p => { if (p.length) f0[suitOf(p[0])] = p.length; });
    const s0 = { t: game.t.map(c => c.slice()), down: game.t.map(c => c.filter(x => !game.up[x]).length),
      stock: game.stock.slice(), waste: game.waste.slice(), f: f0, auto: [] };
    const seen = new Set();
    let nodes = 0;
    const clone = (s, mv) => ({ t: s.t.map(c => c.slice()), down: s.down.slice(), stock: s.stock.slice(), waste: s.waste.slice(), f: s.f.slice(), mv, auto: [] });
    const fits = (c, col) => col.length ? (isRed(c) !== isRed(col[col.length - 1]) && rankOf(c) === rankOf(col[col.length - 1]) - 1) : rankOf(c) === 13;
    const toF = (s, c) => rankOf(c) === s.f[suitOf(c)] + 1;
    const fix = (s, i) => { if (s.down[i] && s.t[i].length === s.down[i]) s.down[i]--; };
    // A card is safe to play up when nothing could ever need to sit on it.
    const safe = (s, c) => { const r = rankOf(c); if (r <= 2) return true; const o = isRed(c) ? [0, 3] : [1, 2]; return s.f[o[0]] >= r - 1 && s.f[o[1]] >= r - 1; };
    const enc = a => String.fromCharCode.apply(null, a.map(x => x + 48));
    const key = s => s.t.map((c, i) => s.down[i] + enc(c)).sort().join(',') + '|' + enc(s.stock) + '|' + enc(s.waste);

    function autoplay(s) {
      for (let moved = true; moved;) {
        moved = false;
        for (let i = 0; i < 7; i++) {
          const col = s.t[i];
          if (!col.length) continue;
          const c = col[col.length - 1];
          if (toF(s, c) && safe(s, c)) { s.auto.push({ from: 't' + i, idx: col.length - 1, to: 'F' }); col.pop(); s.f[suitOf(c)]++; fix(s, i); moved = true; }
        }
        if (s.waste.length) {
          const c = s.waste[s.waste.length - 1];
          if (toF(s, c) && safe(s, c)) { s.auto.push({ from: 'w', idx: s.waste.length - 1, to: 'F' }); s.waste.pop(); s.f[suitOf(c)]++; moved = true; }
        }
      }
    }
    function dfs(s) {
      if (++nodes > maxNodes) throw LIMIT;
      autoplay(s);
      if (!s.stock.length && !s.waste.length && s.down.every(d => d === 0)) return true;
      const k = key(s);
      if (seen.has(k)) return false;
      seen.add(k);
      const kids = [];
      // Up to the foundations.
      for (let i = 0; i < 7; i++) {
        const col = s.t[i];
        if (col.length && toF(s, col[col.length - 1])) { const n = clone(s, { from: 't' + i, idx: col.length - 1, to: 'F' }); n.f[suitOf(n.t[i].pop())]++; fix(n, i); kids.push(n); }
      }
      if (s.waste.length && toF(s, s.waste[s.waste.length - 1])) { const n = clone(s, { from: 'w', idx: s.waste.length - 1, to: 'F' }); n.f[suitOf(n.waste.pop())]++; kids.push(n); }
      // Move a whole face-up run (to uncover a card, or a King into a space).
      for (let i = 0; i < 7; i++) {
        const col = s.t[i], d = s.down[i];
        if (!col.length) continue;
        const c = col[d];
        let empty = false;
        for (let j = 0; j < 7; j++) {
          if (j === i) continue;
          if (!s.t[j].length) { if (d === 0 || rankOf(c) !== 13 || empty) continue; empty = true; } else if (!fits(c, s.t[j])) continue;
          const n = clone(s, { from: 't' + i, idx: d, to: 't' + j }); n.t[j].push(...n.t[i].splice(d)); fix(n, i); kids.push(n);
        }
      }
      // Waste to the tableau.
      if (s.waste.length) {
        const c = s.waste[s.waste.length - 1];
        let empty = false;
        for (let j = 0; j < 7; j++) {
          if (!s.t[j].length) { if (rankOf(c) !== 13 || empty) continue; empty = true; } else if (!fits(c, s.t[j])) continue;
          const n = clone(s, { from: 'w', idx: s.waste.length - 1, to: 't' + j }); n.t[j].push(n.waste.pop()); kids.push(n);
        }
      }
      // Split a run so the card underneath can go up.
      for (let i = 0; i < 7; i++) {
        const col = s.t[i];
        for (let k2 = s.down[i] + 1; k2 < col.length; k2++) {
          if (!toF(s, col[k2 - 1])) continue;
          for (let j = 0; j < 7; j++) {
            if (j === i || !s.t[j].length || !fits(col[k2], s.t[j])) continue;
            const n = clone(s, { from: 't' + i, idx: k2, to: 't' + j }); n.t[j].push(...n.t[i].splice(k2)); kids.push(n); break;
          }
        }
      }
      // Turn the stock, or turn the waste back over.
      if (s.stock.length) { const n = clone(s, { draw: true }); for (let q = 0; q < drawN && n.stock.length; q++) n.waste.push(n.stock.pop()); kids.push(n); }
      else if (s.waste.length) { const n = clone(s, { draw: true }); n.stock = n.waste.reverse(); n.waste = []; kids.push(n); }
      for (const n of kids) if (dfs(n)) { if (s === s0 && out) out.first = n.mv; return true; }
      return false;
    }
    try { const r = dfs(s0) ? 1 : 0; if (out && s0.auto.length) out.first = s0.auto[0]; return r; } catch (e) { if (e === LIMIT) return -1; throw e; }
  }

  // Tries seeds in a fixed order, so a daily seed gives everyone the same winnable deal.
  const NODES = 25000, TRIES = 40;
  function winnableSeed(base, drawN, done) {
    let a = 0;
    (function next() {
      const s = (base + a * 2654435761) >>> 0;
      if (solve(deal(s), drawN, NODES) === 1 || ++a >= TRIES) return done(s);
      setTimeout(next, 0);
    })();
  }

  // ---------- Card art (drawn here, no images) ----------
  const SUIT_SVG = [
    '<path d="M50 4C62 22 96 40 96 62c0 14-10 22-22 22-10 0-17-5-21-12 1 10 5 18 13 24H34c8-6 12-14 13-24-4 7-11 12-21 12C14 84 4 76 4 62 4 40 38 22 50 4z"/>',
    '<path d="M50 92C20 68 4 50 4 31 4 16 15 6 28 6c10 0 17 6 22 15C55 12 62 6 72 6c13 0 24 10 24 25 0 19-16 37-46 61z"/>',
    '<path d="M50 2c10 18 24 34 40 48-16 14-30 30-40 48-10-18-24-34-40-48C26 36 40 20 50 2z"/>',
    '<circle cx="50" cy="28" r="20"/><circle cx="27" cy="58" r="20"/><circle cx="73" cy="58" r="20"/><circle cx="50" cy="52" r="12"/><path d="M47 56c-1 20-5 32-13 40h32c-8-8-12-20-13-40z"/>'
  ];
  // Court-card emblems, 100 x 70. Drawn in gold with a fine outline.
  const EMBLEM = {
    11: '<path d="M26 8h48v24c0 17-11 28-24 34C37 60 26 49 26 32z"/><path d="M26 30l24 14 24-14v9L50 53 26 39z" class="em-d"/><circle cx="50" cy="22" r="5" class="em-d"/>',
    12: '<path d="M20 58 15 26q11 16 19-4 7 20 16-10 9 30 16 10 8 20 19 4l-5 32z"/><rect x="19" y="56" width="62" height="9" rx="1"/><g class="em-d"><circle cx="15" cy="23" r="4"/><circle cx="34" cy="19" r="4"/><circle cx="50" cy="9" r="5"/><circle cx="66" cy="19" r="4"/><circle cx="85" cy="23" r="4"/><circle cx="50" cy="60.5" r="2.6"/><circle cx="34" cy="60.5" r="2"/><circle cx="66" cy="60.5" r="2"/></g>',
    13: '<path d="M16 56 10 22l20 16 20-28 20 28 20-16-6 34z"/><rect x="15" y="54" width="70" height="11" rx="1"/><g class="em-d"><circle cx="10" cy="19" r="4.5"/><circle cx="50" cy="7" r="5.5"/><circle cx="90" cy="19" r="4.5"/><circle cx="50" cy="59.5" r="3.2"/><circle cx="31" cy="59.5" r="2.4"/><circle cx="69" cy="59.5" r="2.4"/></g>'
  };
  // Pip positions in the face area between the corner indices (x, y in %).
  const PIPS = {
    2: [[50, 4], [50, 96]], 3: [[50, 4], [50, 50], [50, 96]],
    4: [[22, 4], [78, 4], [22, 96], [78, 96]]
  };
  PIPS[5] = PIPS[4].concat([[50, 50]]);
  PIPS[6] = PIPS[4].concat([[22, 50], [78, 50]]);
  PIPS[7] = PIPS[6].concat([[50, 27]]);
  PIPS[8] = PIPS[6].concat([[50, 27], [50, 73]]);
  PIPS[9] = [[22, 4], [78, 4], [22, 35], [78, 35], [22, 65], [78, 65], [22, 96], [78, 96], [50, 50]];
  PIPS[10] = PIPS[9].slice(0, 8).concat([[50, 20], [50, 80]]);
  const use = (s, cls, style) => `<svg class="${cls}" viewBox="0 0 100 100"${style ? ` style="${style}"` : ''} aria-hidden="true"><use href="#sol-s${s}"/></svg>`;
  function face(c) {
    const s = suitOf(c), r = rankOf(c), idx = `<b>${RANK[r - 1]}</b>${use(s, 'pc-is')}`;
    let mid;
    if (r === 1) mid = use(s, 'pc-ace' + (s === 0 ? ' pc-ace0' : ''));
    else if (r > 10) {
      const half = `<div class="pc-half"><svg class="pc-em" viewBox="0 0 100 70" aria-hidden="true">${EMBLEM[r]}</svg>${use(s, 'pc-cs')}</div>`;
      mid = `<div class="pc-court">${half}${half.replace('pc-half', 'pc-half pc-flip')}</div>`;
    } else mid = PIPS[r].map(([x, y]) => use(s, 'pip', `left:${x}%;top:${y}%${y > 50 ? ';transform:translate(-50%,-50%) rotate(180deg)' : ''}`)).join('');
    return `<div class="pc-f"><span class="pc-i">${idx}</span><span class="pc-i pc-i2">${idx}</span><div class="pc-c">${mid}</div>${use(s, 'pc-big')}</div>`;
  }

  FOP.solitaire = { deal, solve, face, SUIT_SVG, RANK_NAME, SUIT_NAME };

  FOP.register('solitaire', function (root, opts) {
    const daily = !!opts.daily;
    const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let drawN = opts.draw === 3 ? 3 : 1;
    let winnable = daily || store.get('sol:winnable', true);
    let game, seed, moves = 0, score = 0, history = [], counted = false, over = false, busy = true, finishing = false;
    let L, pos = [], where = [];
    const saveKey = () => 'sol:save:' + (daily ? 'daily:' + FOP.today() : drawN);
    const statsKey = () => 'sol:stats:' + (daily ? 'daily' : drawN);

    // ----- Controls -----
    const ICON = {
      new: '<path d="M4 4h10l6 6v10H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v8M8 13h8" stroke="currentColor" stroke-width="2"/>',
      undo: '<path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h11a5 5 0 0 1 0 10h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
      hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
    };
    const btn = (cls, icon, label, fn, key) => {
      const b = h('button', { class: 'btn sol-btn ' + cls, onclick: fn, title: key ? label + ' (' + key + ')' : label });
      b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${ICON[icon]}</svg><span>${label}</span>`;
      return b;
    };
    const stat = label => { const v = h('b'); return [v, h('span', { class: 'sol-stat' }, [h('small', { text: label }), v])]; };
    const [clock, clockBox] = stat('Time');
    const t = timer(clock);
    const [movesEl, movesBox] = stat('Moves');
    const [scoreEl, scoreBox] = stat('Score');
    const status = h('p', { class: 'sol-status', 'aria-live': 'polite' });
    const statsEl = h('p', { class: 'sol-stats' });
    const board = h('div', { class: 'sol', tabindex: '0', 'aria-label': 'Solitaire table. Keys: D or Space to turn the stock, Z to undo, H for a hint.' });
    const newBtn = btn('primary', 'new', daily ? 'Restart' : 'New game', () => newGame(daily ? opts.seed : undefined));
    const undoBtn = btn('', 'undo', 'Undo', () => undo(), 'Z');
    const hintBtn = btn('', 'hint', 'Hint', () => hint(), 'H');
    const options = [];
    if (!daily) {
      const drawSel = h('select', { class: 'sel', 'aria-label': 'Cards to turn' });
      [[1, 'Turn 1 card'], [3, 'Turn 3 cards']].forEach(([v, l]) => drawSel.append(h('option', { value: v, text: l, selected: v === drawN })));
      drawSel.addEventListener('change', () => { drawN = +drawSel.value; if (!restore()) newGame(); });
      const box = h('input', { type: 'checkbox', checked: winnable });
      box.addEventListener('change', () => { winnable = box.checked; store.set('sol:winnable', winnable); });
      options.push(drawSel, h('label', { class: 'chk' }, [box, 'Winnable deals only']));
    }
    root.classList.add('sol-game');
    root.append(
      h('div', { class: 'sol-top' }, [h('div', { class: 'sol-actions' }, [newBtn, undoBtn, hintBtn]), h('div', { class: 'sol-meta' }, [clockBox, movesBox, scoreBox])]),
      board, status,
      h('div', { class: 'sol-foot' }, options.concat([statsEl])));

    // Suit shapes, drawn once and reused by every card.
    board.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      SUIT_SVG.map((p, i) => `<symbol id="sol-s${i}" viewBox="0 0 100 100">${p}</symbol>`).join('') + '</defs></svg>');
    const REFS = ['s', 'w', 'f0', 'f1', 'f2', 'f3', 't0', 't1', 't2', 't3', 't4', 't5', 't6'];
    const slots = {};
    REFS.forEach(ref => {
      const el = h('div', { class: 'sol-slot sol-slot-' + ref[0], 'data-ref': ref });
      if (ref === 's') el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 0 7.4 5H17a6 6 0 1 1-1.8-3.2L13 8h7V1l-2.4 2.4A8 8 0 0 0 12 4z"/></svg>';
      if (ref[0] === 'f') el.innerHTML = '<span>A</span>';
      board.append(el); slots[ref] = el;
    });
    const els = [];
    for (let c = 0; c < 52; c++) {
      const el = h('div', { class: 'pc' + (isRed(c) ? ' red' : ''), 'data-c': c });
      el.innerHTML = face(c);
      board.append(el); els.push(el);
    }

    // ----- Rules -----
    const pile = ref => ref === 's' ? game.stock : ref === 'w' ? game.waste : ref[0] === 'f' ? game.f[+ref[1]] : game.t[+ref[1]];
    const top = p => p[p.length - 1];
    function canPlace(c, ref) {
      const p = pile(ref), tc = top(p);
      if (ref[0] === 'f') return p.length ? suitOf(tc) === suitOf(c) && rankOf(c) === rankOf(tc) + 1 : rankOf(c) === 1;
      if (ref[0] === 't') return p.length ? game.up[tc] && isRed(tc) !== isRed(c) && rankOf(c) === rankOf(tc) - 1 : rankOf(c) === 13;
      return false;
    }
    function movable(ref, idx) {
      const p = pile(ref);
      if (idx < 0 || idx >= p.length || ref === 's') return false;
      if (ref === 'w' || ref[0] === 'f') return idx === p.length - 1;
      return game.up[p[idx]];
    }
    function canMove(from, idx, to) {
      if (from === to || !movable(from, idx)) return false;
      const src = pile(from);
      if (to[0] === 'f' && idx !== src.length - 1) return false;
      return canPlace(src[idx], to);
    }
    function snapshot() {
      history.push(JSON.stringify({ g: game, moves, score }));
      if (history.length > 1000) history.shift();
    }
    function doMove(from, idx, to) {
      snapshot();
      const src = pile(from), run = src.splice(idx);
      pile(to).push(...run);
      if (to[0] === 'f' && from[0] !== 'f') score += 10;
      else if (from === 'w') score += 5;
      else if (from[0] === 'f') score = Math.max(0, score - 15);
      if (from[0] === 't' && src.length && !game.up[top(src)]) { game.up[top(src)] = true; score += 5; }
      moves++;
      changed(run);
      return true;
    }
    function drawCard() {
      if (busy || finishing || over || (!game.stock.length && !game.waste.length)) return;
      snapshot();
      if (game.stock.length) {
        for (let i = 0; i < drawN && game.stock.length; i++) { const c = game.stock.pop(); game.up[c] = true; game.waste.push(c); }
      } else {
        while (game.waste.length) { const c = game.waste.pop(); game.up[c] = false; game.stock.push(c); }
        if (drawN === 1) score = Math.max(0, score - 100);
      }
      moves++;
      changed();
    }
    function undo() {
      if (busy || finishing || !history.length) return;
      const s = JSON.parse(history.pop());
      game = s.g; moves = s.moves; score = s.score;
      if (over) { over = false; if (counted) t.start(); }
      changed();
    }
    // Tap a card: foundation first, then a column with cards, then an empty column.
    function smartMove(ref, idx) {
      const src = pile(ref);
      if (idx === src.length - 1 && ref[0] !== 'f') for (let f = 0; f < 4; f++) if (canMove(ref, idx, 'f' + f)) return doMove(ref, idx, 'f' + f);
      const ci = ref[0] === 't' ? +ref[1] : -1;
      let space = null;
      for (let k = 1; k <= 7; k++) {
        const j = (Math.max(ci, 0) + k) % 7, to = 't' + j;
        if (j === ci || !canMove(ref, idx, to)) continue;
        if (!game.t[j].length) { if (!(ci >= 0 && idx === 0)) space = space || to; continue; }
        return doMove(ref, idx, to);
      }
      if (space) return doMove(ref, idx, space);
      src.slice(idx).forEach(c => { els[c].classList.remove('nope'); void els[c].offsetWidth; els[c].classList.add('nope'); });
      return false;
    }

    // ----- Hints -----
    function usable(c) {
      for (let f = 0; f < 4; f++) if (canPlace(c, 'f' + f)) return true;
      for (let j = 0; j < 7; j++) if (canPlace(c, 't' + j)) return true;
      return false;
    }
    function findHint() {
      const tops = [];
      if (game.waste.length) tops.push(['w', game.waste.length - 1]);
      game.t.forEach((col, i) => { if (col.length) tops.push(['t' + i, col.length - 1]); });
      for (const [r, i] of tops) for (let f = 0; f < 4; f++) if (canMove(r, i, 'f' + f)) return { from: r, idx: i, to: 'f' + f };
      for (let i = 0; i < 7; i++) {
        const first = game.t[i].findIndex(c => game.up[c]);
        if (first <= 0) continue;
        for (let j = 0; j < 7; j++) if (j !== i && canMove('t' + i, first, 't' + j)) return { from: 't' + i, idx: first, to: 't' + j };
      }
      if (game.waste.length) for (let j = 0; j < 7; j++) if (canMove('w', game.waste.length - 1, 't' + j)) return { from: 'w', idx: game.waste.length - 1, to: 't' + j };
      for (let i = 0; i < 7; i++) {
        const col = game.t[i];
        for (let k = Math.max(1, col.findIndex(c => game.up[c]) + 1); k < col.length; k++) {
          let ok = false;
          for (let f = 0; f < 4; f++) if (canPlace(col[k - 1], 'f' + f)) ok = true;
          if (!ok) continue;
          for (let j = 0; j < 7; j++) if (j !== i && game.t[j].length && canMove('t' + i, k, 't' + j)) return { from: 't' + i, idx: k, to: 't' + j };
        }
      }
      if ((game.stock.length || game.waste.length) && game.stock.concat(game.waste).some(usable)) return { draw: true };
      return null;
    }
    // The hint plays the position out with the solver, so following hints never leads
    // into a dead end. If the solver runs out of time it falls back to a simple rule.
    function bestHint() {
      const out = {};
      const r = solve(game, drawN, 60000, out);
      if (r === 1 && out.first) {
        const m = out.first;
        if (m.to === 'F') {
          const c = pile(m.from)[m.idx];
          for (let f = 0; f < 4; f++) if (canPlace(c, 'f' + f)) return { from: m.from, idx: m.idx, to: 'f' + f };
        }
        return m;
      }
      const m = findHint();
      if (r === 0) return { lost: true, m };
      return m;
    }
    let hintTimer;
    function hint() {
      if (busy || finishing || over) return;
      board.querySelectorAll('.hint').forEach(e => e.classList.remove('hint'));
      let m = bestHint(), note = '';
      if (m && m.lost) { note = 'There is no way to win from here any more. Undo a few moves, or start a new game.'; m = m.m; }
      if (!m) { status.textContent = note || 'No useful moves left. Undo, or start a new game.'; return; }
      const lit = [];
      if (m.draw) lit.push(game.stock.length ? els[top(game.stock)] : slots.s);
      else {
        pile(m.from).slice(m.idx).forEach(c => lit.push(els[c]));
        const tp = pile(m.to);
        lit.push(tp.length ? els[top(tp)] : slots[m.to]);
      }
      lit.forEach(e => e.classList.add('hint'));
      status.textContent = note || (m.draw ? (game.stock.length ? 'Turn over a card from the stock.' : 'Turn the waste back over and go through the stock again.') : '');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => lit.forEach(e => e.classList.remove('hint')), 1800);
    }

    // ----- Layout: every card is absolutely placed, so moves animate on their own -----
    function geom() {
      const W = board.clientWidth;
      const cw = Math.min(W / 7.8, 112), g = cw * 0.1, ch = cw * 1.4;
      const ox = (W - (7 * cw + 6 * g)) / 2, top0 = Math.max(g, 8);
      return { W, cw, ch, g, top: top0, tabY: top0 + ch + Math.max(g * 2, 12), x: i => ox + i * (cw + g) };
    }
    function slotXY(ref) {
      if (ref === 's') return [L.x(0), L.top];
      if (ref === 'w') return [L.x(1), L.top];
      if (ref[0] === 'f') return [L.x(3 + +ref[1]), L.top];
      return [L.x(+ref[1]), L.tabY];
    }
    let colBottom = [];
    function layout(instant, lift) {
      L = geom();
      board.style.fontSize = L.cw + 'px';
      board.classList.toggle('compact', L.cw < 62);
      if (instant) board.classList.add('instant');
      REFS.forEach(ref => { const [x, y] = slotXY(ref); slots[ref].style.transform = `translate(${x}px,${y}px)`; });
      const room = Math.max((window.innerHeight || 800) - 110, L.tabY + L.ch * 3) - L.tabY - L.ch - L.g;
      const place = [];
      game.stock.forEach((c, i) => place.push([c, 's', L.x(0), L.top, 1 + i]));
      const wl = game.waste.length, vis = drawN === 3 ? Math.min(3, wl) : 1;
      game.waste.forEach((c, i) => place.push([c, 'w', L.x(1) + Math.max(0, i - (wl - vis)) * L.cw * 0.24, L.top, 1 + i]));
      game.f.forEach((p, fi) => p.forEach((c, i) => place.push([c, 'f' + fi, L.x(3 + fi), L.top, 1 + i])));
      let bottom = L.tabY + L.ch;
      colBottom = [];
      game.t.forEach((col, ci) => {
        let dStep = L.ch * 0.1, uStep = L.ch * (L.cw < 62 ? 0.31 : 0.3);
        const downs = col.filter(c => !game.up[c]).length, ups = col.length - downs;
        const need = downs * dStep + Math.max(0, ups - 1) * uStep;
        if (need > room) { const k = room / need; dStep = Math.max(dStep * k, L.ch * 0.05); uStep = Math.max(uStep * k, L.ch * 0.19); }
        let y = L.tabY;
        col.forEach((c, i) => { place.push([c, 't' + ci, L.x(ci), y, 100 + i]); if (i < col.length - 1) y += game.up[c] ? uStep : dStep; });
        colBottom[ci] = y + L.ch;
        bottom = Math.max(bottom, y + L.ch);
      });
      board.style.height = Math.max(bottom + L.g + 8, L.tabY + L.ch * 2.4) + 'px';
      const raised = [];
      for (const [c, ref, x, y, z] of place) {
        const el = els[c];
        pos[c] = { x, y };
        el.style.transform = `translate(${x}px,${y}px)`;
        el.dataset.z = z;
        const moved = !instant && (where[c] !== ref || (lift && lift.includes(c)));
        el.style.zIndex = moved ? 1000 + z : z;
        if (moved) raised.push(el);
        where[c] = ref;
        el.classList.toggle('down', !game.up[c]);
        // Cards hidden deep in a stacked pile are not drawn (keeps the pile edge crisp).
        el.classList.toggle('buried', ref[0] !== 't' && z < pile(ref).length - (ref === 'w' && drawN === 3 ? 3 : 1));
        el.setAttribute('aria-label', game.up[c] ? RANK_NAME[rankOf(c) - 1] + ' of ' + SUIT_NAME[suitOf(c)] : 'Face-down card');
      }
      if (raised.length) setTimeout(() => raised.forEach(el => { el.style.zIndex = el.dataset.z; }), 300);
      if (instant) { void board.offsetWidth; board.classList.remove('instant'); }
    }

    // ----- Dragging and tapping -----
    let drag = null;
    board.addEventListener('pointerdown', e => {
      if (busy || finishing || over || e.button > 0) return;
      board.focus({ preventScroll: true });
      const cardEl = e.target.closest('.pc'), slotEl = e.target.closest('.sol-slot');
      let ref, idx = -1;
      if (cardEl) { const c = +cardEl.dataset.c; ref = where[c]; idx = pile(ref).indexOf(c); }
      else if (slotEl) ref = slotEl.dataset.ref;
      else return;
      if (ref === 's') { e.preventDefault(); drawCard(); return; }
      if (!movable(ref, idx)) return;
      e.preventDefault();
      drag = { ref, idx, run: pile(ref).slice(idx), sx: e.clientX, sy: e.clientY, dx: 0, dy: 0, moved: false, id: e.pointerId };
      try { board.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    board.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.dx = e.clientX - drag.sx; drag.dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(drag.dx, drag.dy) < 6) return;
      if (!drag.moved) { drag.moved = true; drag.run.forEach((c, i) => { els[c].classList.add('drag'); els[c].style.zIndex = 3000 + i; }); }
      drag.run.forEach(c => { els[c].style.transform = `translate(${pos[c].x + drag.dx}px,${pos[c].y + drag.dy}px)`; });
    });
    function endDrag(e, cancel) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      d.run.forEach(c => els[c].classList.remove('drag'));
      if (cancel) return layout(false, d.run);
      if (!d.moved) return smartMove(d.ref, d.idx);
      const to = dropTarget(d);
      if (!(to && doMove(d.ref, d.idx, to))) layout(false, d.run);
    }
    board.addEventListener('pointerup', e => endDrag(e, false));
    board.addEventListener('pointercancel', e => endDrag(e, true));
    function dropTarget(d) {
      const head = pos[d.run[0]], ax = head.x + d.dx, ay = head.y + d.dy;
      let best = null, bestArea = 0;
      for (const ref of REFS.slice(2)) {
        if (!canMove(d.ref, d.idx, ref)) continue;
        const [x, y] = slotXY(ref);
        const y2 = ref[0] === 't' && game.t[+ref[1]].length ? colBottom[+ref[1]] : y + L.ch;
        const w = Math.min(ax + L.cw, x + L.cw) - Math.max(ax, x), hh = Math.min(ay + L.ch, y2) - Math.max(ay, y);
        if (w > 0 && hh > 0 && w * hh > bestArea) { best = ref; bestArea = w * hh; }
      }
      return best;
    }
    board.addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if ((k === 'z' && !e.shiftKey) || (k === 'z' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); undo(); }
      else if (k === 'h') { e.preventDefault(); hint(); }
      else if (k === ' ' || k === 'd') { e.preventDefault(); drawCard(); }
    });

    // ----- Game flow -----
    function updateBar() {
      movesEl.textContent = moves;
      scoreEl.textContent = score;
      undoBtn.disabled = !history.length || over;
      const st = store.get(statsKey(), null);
      statsEl.textContent = st && st.played ? `${daily ? 'Daily games' : 'Turn ' + drawN}: won ${st.won} of ${st.played} (${Math.round(100 * st.won / st.played)}%)` +
        (st.best ? ` · best time ${fmtTime(st.best)}` : '') + ` · streak ${st.streak}` : '';
    }
    function stats(fn) {
      const st = store.get(statsKey(), { played: 0, won: 0, best: 0, streak: 0, top: 0 });
      fn(st); store.set(statsKey(), st);
    }
    function save() {
      if (over) return store.set(saveKey(), null);
      store.set(saveKey(), { seed, drawN, g: game, moves, score, secs: t.secs, counted, history: history.slice(-60) });
    }
    function changed(lift) {
      layout(false, lift);
      if (!counted && moves > 0) { counted = true; t.start(); stats(st => { st.played++; }); }
      updateBar();
      save();
      if (!finishing) checkEnd();
    }
    const foundCount = () => game.f.reduce((n, p) => n + p.length, 0);
    function checkEnd() {
      if (foundCount() === 52) return won();
      if (!game.stock.length && !game.waste.length && game.t.every(col => col.every(c => game.up[c]))) return autoFinish();
      status.textContent = findHint() ? '' : 'No useful moves left. Undo, or start a new game.';
    }
    function autoFinish() {
      finishing = true;
      status.textContent = 'All cards are showing. Finishing for you…';
      (function step() {
        let pick = null;
        game.t.forEach((col, i) => {
          if (!col.length) return;
          const c = top(col);
          for (let f = 0; f < 4; f++) if (canPlace(c, 'f' + f) && (!pick || rankOf(c) < rankOf(pick[1]))) pick = ['t' + i, c, 'f' + f];
        });
        if (!pick) { finishing = false; return checkEnd(); }
        doMove(pick[0], pile(pick[0]).length - 1, pick[2]);
        if (foundCount() === 52) { finishing = false; return won(); }
        setTimeout(step, reduceMotion ? 0 : 85);
      })();
    }
    function won() {
      if (over) return;
      over = true; t.stop();
      status.textContent = '';
      const secs = t.secs;
      stats(st => { st.won++; st.streak++; st.top = Math.max(st.top, st.streak); if (!st.best || secs < st.best) st.best = secs; });
      markDone(daily ? 'solitaire-daily' : 'solitaire-' + drawN, secs);
      save(); updateBar();
      const st = store.get(statsKey(), {});
      setTimeout(() => celebrate(), 250);
      setTimeout(() => win({
        title: 'You won!',
        text: `Solved in ${fmtTime(secs)} with ${moves} moves and a score of ${score}. You have won ${st.won} of ${st.played} games${st.streak > 1 ? ', and your winning streak is ' + st.streak : ''}.` + (daily ? ' Come back tomorrow for a new deal.' : ''),
        buttons: daily ? [] : [{ label: 'New game', primary: true, action: () => newGame() }]
      }), reduceMotion ? 300 : 1700);
    }
    // The finished deck fans out into a wheel.
    function celebrate() {
      if (reduceMotion) return;
      const H = board.clientHeight, R = Math.min(L.W, H) * 0.34, cx = L.W / 2 - L.cw / 2, cy = H / 2 - L.ch / 2;
      game.f.flat().forEach((c, i) => {
        const a = (i / 52) * Math.PI * 2 - Math.PI / 2;
        const el = els[c];
        el.style.transition = `transform 1s cubic-bezier(.2,.8,.2,1) ${i * 16}ms`;
        el.style.zIndex = 500 + i;
        el.style.transform = `translate(${cx + R * Math.cos(a)}px,${cy + R * Math.sin(a)}px) rotate(${a + Math.PI / 2}rad)`;
      });
    }
    function begin(s) {
      seed = s; game = deal(s); history = []; moves = 0; score = 0; counted = false; over = false; finishing = false;
      t.reset(); status.textContent = '';
      els.forEach(el => { el.style.transition = ''; el.style.transitionDelay = ''; });
      // Gather the pack on the stock, then deal it out across the columns.
      const order = [];
      for (let r = 0; r < 7; r++) for (let c = r; c < 7; c++) order.push(game.t[c][r]);
      const real = game;
      game = { stock: [...Array(52).keys()].filter(c => !order.includes(c)).concat(order.slice().reverse()), waste: [], f: [[], [], [], []], t: [[], [], [], [], [], [], []], up: Array(52).fill(false) };
      layout(true);
      game = real;
      if (!reduceMotion) order.forEach((c, i) => { els[c].style.transitionDelay = i * 26 + 'ms'; });
      const upNow = game.up.slice();
      game.up = Array(52).fill(false);
      layout(false);
      game.up = upNow;
      const flipAt = reduceMotion ? 0 : order.length * 26 + 220;
      setTimeout(() => {
        els.forEach(el => { el.style.transitionDelay = ''; });
        busy = false;
        layout(true);
        updateBar(); save();
      }, flipAt);
      updateBar();
    }
    function newGame(fixed) {
      if (busy && game) return;
      if (counted && !over) stats(st => { st.streak = 0; });
      counted = false;
      busy = true;
      store.set(saveKey(), null);
      const base = fixed != null ? fixed : (Math.random() * 4294967296) >>> 0;
      if (winnable) { status.textContent = 'Shuffling a winnable deal…'; winnableSeed(base, drawN, begin); }
      else begin(base);
    }
    function restore() {
      const sv = store.get(saveKey(), null);
      if (!sv || !sv.g || sv.drawN !== drawN) return false;
      seed = sv.seed; game = sv.g; moves = sv.moves; score = sv.score; counted = sv.counted; history = sv.history || []; over = false; finishing = false;
      t.reset(); if (t.set) t.set(sv.secs || 0);
      if (counted) t.start();
      busy = false;
      layout(true); updateBar(); checkEnd();
      return true;
    }

    let lastW = 0;
    const relayout = () => { if (game && board.clientWidth !== lastW) { lastW = board.clientWidth; layout(true); } };
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(root); else window.addEventListener('resize', relayout);
    window.addEventListener('pagehide', () => { if (game && !busy) save(); });
    lastW = board.clientWidth;
    if (!restore()) newGame(daily ? opts.seed : undefined);
  });
})();
