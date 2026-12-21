/* Mahjong solitaire: match pairs of free tiles. Original code and tile art.
 * Every board is built by removing pairs from a full layout, so it can always be cleared. */
(function () {
  'use strict';
  const { rng, h, timer, win, markDone, store, fmtTime, shuffle } = FOP;

  // ---------- Tiles ----------
  // 0-8 dots, 9-17 bamboo, 18-26 characters, 27-30 winds, 31-33 dragons, 34-37 flowers, 38-41 seasons.
  const KINDS = [];
  for (let k = 0; k < 34; k++) for (let i = 0; i < 4; i++) KINDS.push(k);
  for (let k = 34; k < 42; k++) KINDS.push(k);
  const group = k => k < 34 ? k : k < 38 ? 'F' : 'S';
  const NUMS = '一二三四五六七八九';
  const NAMES = ['Dots', 'Bamboo', 'Characters'];
  const tileName = k => k < 27 ? NAMES[(k / 9) | 0] + ' ' + (k % 9 + 1) : k < 31 ? ['East', 'South', 'West', 'North'][k - 27] + ' wind' : k < 34 ? ['Red', 'Green', 'White'][k - 31] + ' dragon' : k < 38 ? 'Flower ' + (k - 33) : 'Season ' + (k - 37);
  const CJK = "font-family:'Songti SC','STSong','SimSun','Noto Serif CJK SC','Noto Serif SC','WenQuanYi Zen Hei',serif";
  const BLUE = '#1d3c6e', GREEN = '#2d7a4a', RED = '#b3261e';

  const DOTS = {
    1: [[30, 40]], 2: [[30, 22], [30, 58]], 3: [[16, 18], [30, 40], [44, 62]],
    4: [[18, 22], [42, 22], [18, 58], [42, 58]], 5: [[18, 20], [42, 20], [30, 40], [18, 60], [42, 60]],
    6: [[18, 16], [42, 16], [18, 40], [42, 40], [18, 64], [42, 64]],
    7: [[14, 12], [30, 21], [46, 30], [18, 50], [42, 50], [18, 68], [42, 68]],
    8: [[18, 13], [42, 13], [18, 31], [42, 31], [18, 49], [42, 49], [18, 67], [42, 67]],
    9: [[14, 17], [30, 17], [46, 17], [14, 40], [30, 40], [46, 40], [14, 63], [30, 63], [46, 63]]
  };
  const DOT_COL = n => i => n === 1 ? RED : n === 5 && i === 2 ? RED : n === 7 && i < 3 ? GREEN : n === 9 ? [BLUE, RED, GREEN][(i / 3) | 0] : n % 2 ? BLUE : (i % 2 ? GREEN : BLUE);
  const STICKS = {
    2: [[30, 22], [30, 58]], 3: [[30, 22], [18, 58], [42, 58]], 4: [[18, 22], [42, 22], [18, 58], [42, 58]],
    5: [[16, 22], [44, 22], [30, 40], [16, 58], [44, 58]], 6: [[14, 22], [30, 22], [46, 22], [14, 58], [30, 58], [46, 58]],
    7: [[30, 14], [14, 40], [30, 40], [46, 40], [14, 66], [30, 66], [46, 66]],
    8: [[12, 22], [24, 22], [36, 22], [48, 22], [12, 58], [24, 58], [36, 58], [48, 58]],
    9: [[14, 16], [30, 16], [46, 16], [14, 40], [30, 40], [46, 40], [14, 64], [30, 64], [46, 64]]
  };
  function stick(x, y, len, col) {
    return `<g transform="translate(${x} ${y})"><rect x="-3.2" y="${-len / 2}" width="6.4" height="${len}" rx="3" fill="${col}"/><path d="M-3.2 0h6.4M-3.2 ${-len / 2 + 3}h6.4M-3.2 ${len / 2 - 3}h6.4" stroke="#fffdf8" stroke-width="1.2"/></g>`;
  }
  function art(k) {
    let s = '';
    if (k < 9) {
      const n = k + 1, r = n === 1 ? 15 : n <= 4 ? 9 : n <= 6 ? 8 : 6.8, col = DOT_COL(n);
      s = DOTS[n].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col(i)}"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="none" stroke="#fffdf8" stroke-width="${r * 0.18}"/><circle cx="${x}" cy="${y}" r="${r * 0.2}" fill="#fffdf8"/>`).join('');
      if (n === 1) s += `<circle cx="30" cy="40" r="21" fill="none" stroke="${GREEN}" stroke-width="2" stroke-dasharray="3 2.5"/>`;
    } else if (k < 18) {
      const n = k - 8;
      if (n === 1) s = `<path d="M30 70V16" stroke="${GREEN}" stroke-width="6" stroke-linecap="round"/><path d="M30 30c-10-2-16-10-16-18 8 2 14 8 16 18zM30 46c10-2 16-10 16-18-8 2-14 8-16 18zM30 58c-8 0-14-6-15-12 7 0 12 5 15 12z" fill="${GREEN}"/><circle cx="30" cy="14" r="5" fill="${RED}"/>`;
      else {
        const len = n <= 6 ? 26 : 20;
        s = STICKS[n].map(([x, y], i) => stick(x, y, len, (n === 5 && i === 2) || (n === 7 && i === 0) || (n === 9 && i % 3 === 1) ? RED : n === 8 && i % 2 ? BLUE : GREEN)).join('');
      }
    } else if (k < 27) {
      s = `<text x="30" y="35" text-anchor="middle" font-size="26" fill="${BLUE}" style="${CJK}">${NUMS[k - 18]}</text><text x="30" y="70" text-anchor="middle" font-size="28" fill="${RED}" style="${CJK}">萬</text>`;
    } else if (k < 31) {
      s = `<text x="30" y="55" text-anchor="middle" font-size="36" fill="#1c1b19" style="${CJK}">${'東南西北'[k - 27]}</text><text x="50" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="${BLUE}" font-family="Georgia,serif">${'ESWN'[k - 27]}</text>`;
    } else if (k === 31) s = `<text x="30" y="56" text-anchor="middle" font-size="38" fill="${RED}" style="${CJK}">中</text>`;
    else if (k === 32) s = `<text x="30" y="56" text-anchor="middle" font-size="36" fill="${GREEN}" style="${CJK}">發</text>`;
    else if (k === 33) s = `<rect x="12" y="14" width="36" height="52" rx="3" fill="none" stroke="${BLUE}" stroke-width="3"/><rect x="18" y="20" width="24" height="40" rx="2" fill="none" stroke="${BLUE}" stroke-width="1.5"/>`;
    else if (k < 38) {
      const c = ['#c2185b', '#7b3fa0', '#c99a2e', '#2d7a4a'][k - 34];
      s = [0, 72, 144, 216, 288].map(a => `<ellipse cx="30" cy="31" rx="7" ry="11" fill="${c}" transform="rotate(${a} 30 42)"/>`).join('') +
        `<circle cx="30" cy="42" r="5.5" fill="#e9b949"/><path d="M30 58v14" stroke="${GREEN}" stroke-width="3"/><text x="9" y="14" font-size="11" font-weight="700" fill="${c}" font-family="Georgia,serif">${k - 33}</text>`;
    } else {
      const c = [GREEN, RED, '#c26a1a', BLUE][k - 38];
      s = `<text x="30" y="55" text-anchor="middle" font-size="34" fill="${c}" style="${CJK}">${'春夏秋冬'[k - 38]}</text><text x="9" y="14" font-size="11" font-weight="700" fill="${c}" font-family="Georgia,serif">${k - 37}</text>`;
    }
    if (k < 27) s += `<text x="7" y="13" font-size="10" font-weight="700" fill="#8a8273" font-family="Georgia,serif">${k % 9 + 1}</text>`;
    return `<svg viewBox="0 0 60 80" aria-hidden="true">${s}</svg>`;
  }

  // ---------- Layouts (x, y in tile units, z = layer) ----------
  function layoutWide() {
    const P = [];
    [12, 8, 10, 12, 12, 10, 8, 12].forEach((w, y) => { for (let i = 0; i < w; i++) P.push({ x: (12 - w) / 2 + i, y, z: 0 }); });
    P.push({ x: -1, y: 3.5, z: 0 }, { x: 12, y: 3.5, z: 0 });
    for (let y = 1; y <= 6; y++) for (let x = 3; x <= 8; x++) P.push({ x, y, z: 1 });
    for (let y = 2; y <= 5; y++) for (let x = 4; x <= 7; x++) P.push({ x, y, z: 2 });
    for (let y = 3; y <= 4; y++) for (let x = 5; x <= 6; x++) P.push({ x, y, z: 3 });
    P.push({ x: 5, y: 3.5, z: 4 }, { x: 6, y: 3.5, z: 4 });
    return P;
  }
  function layoutTall() {
    const P = [];
    for (let y = 0; y < 11; y++) for (let x = 0; x < 8; x++) P.push({ x, y, z: 0 });
    for (let y = 0; y < 6; y++) for (let x = 1; x <= 6; x++) P.push({ x, y: 2.5 + y, z: 1 });
    for (let y = 0; y < 4; y++) for (let x = 2; x <= 5; x++) P.push({ x, y: 3.5 + y, z: 2 });
    for (let y = 0; y < 2; y++) for (let x = 3; x <= 4; x++) P.push({ x, y: 4.5 + y, z: 3 });
    return P;
  }
  const LAYOUTS = { wide: layoutWide, tall: layoutTall };

  // Is position i free among the positions still in `live`?
  function freeIn(P, live, i) {
    const a = P[i];
    let left = false, right = false;
    for (const j of live) {
      if (j === i) continue;
      const b = P[j];
      if (Math.abs(b.y - a.y) >= 1) continue;
      if (b.z === a.z + 1 && Math.abs(b.x - a.x) < 1) return false;
      if (b.z === a.z) { if (b.x === a.x - 1) left = true; else if (b.x === a.x + 1) right = true; }
    }
    return !(left && right);
  }
  // Build a board by removing random free pairs until none are left, then giving each removed pair matching faces.
  function build(P, positions, pairs, r) {
    for (let tries = 0; tries < 200; tries++) {
      const live = new Set(positions), order = [];
      let ok = true;
      while (live.size) {
        const free = [...live].filter(i => freeIn(P, live, i));
        if (free.length < 2) { ok = false; break; }
        shuffle(free, r);
        const a = free[0], b = free[1];
        live.delete(a); live.delete(b); order.push([a, b]);
      }
      if (!ok) continue;
      const faces = {};
      const ps = shuffle(pairs.slice(), r);
      order.forEach(([a, b], n) => { faces[a] = ps[n][0]; faces[b] = ps[n][1]; });
      return faces;
    }
    return null;
  }
  function pairsOf(kinds, r) {
    const by = {};
    kinds.forEach(k => { (by[group(k)] = by[group(k)] || []).push(k); });
    const out = [];
    Object.values(by).forEach(list => { shuffle(list, r); for (let i = 0; i + 1 < list.length; i += 2) out.push([list[i], list[i + 1]]); });
    return out;
  }

  FOP.mahjong = { LAYOUTS, freeIn, build, pairsOf, KINDS, group };

  FOP.register('mahjong', function (root, opts) {
    const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let st, P, sel = null, history = [], counted = false, over = false, moves = 0;
    const saveKey = 'mj:save', statsKey = 'mj:stats';

    const ICON = {
      new: '<path d="M4 4h10l6 6v10H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v8M8 13h8" stroke="currentColor" stroke-width="2"/>',
      undo: '<path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h11a5 5 0 0 1 0 10h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
      hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
      mix: '<path d="M3 7h4c5 0 6 10 11 10h3M3 17h4c2 0 3-1.5 4-3.5M14 9.5c1-1.5 2-2.5 4-2.5h3M18 4l3 3-3 3M18 14l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    };
    const btn = (cls, icon, label, fn, k) => {
      const b = h('button', { class: 'btn sol-btn ' + cls, onclick: fn, title: k ? label + ' (' + k + ')' : label });
      b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${ICON[icon]}</svg><span>${label}</span>`;
      return b;
    };
    const stat = label => { const v = h('b'); return [v, h('span', { class: 'sol-stat' }, [h('small', { text: label }), v])]; };
    const [clock, clockBox] = stat('Time');
    const t = timer(clock);
    const [leftEl, leftBox] = stat('Tiles');
    const [pairsEl, pairsBox] = stat('Pairs free');
    const status = h('p', { class: 'sol-status', 'aria-live': 'polite' });
    const statsEl = h('p', { class: 'sol-stats' });
    const board = h('div', { class: 'mj', tabindex: '0', 'aria-label': 'Mahjong tiles. Keys: Z to undo, H for a hint.' });
    const undoBtn = btn('', 'undo', 'Undo', () => undo(), 'Z');
    root.classList.add('sol-game');
    root.append(
      h('div', { class: 'sol-top' }, [h('div', { class: 'sol-actions' }, [btn('primary', 'new', 'New game', () => newGame()), undoBtn, btn('', 'hint', 'Hint', () => hint(), 'H'), btn('', 'mix', 'Shuffle', () => reshuffle())]),
        h('div', { class: 'sol-meta' }, [clockBox, leftBox, pairsBox])]),
      board, status, h('div', { class: 'sol-foot' }, [statsEl]));

    let els = [];
    const live = () => st.tiles.map((k, i) => k === null ? -1 : i).filter(i => i >= 0);
    const isFree = i => freeIn(P, live(), i);
    function freePairs() {
      const L = live(), free = L.filter(i => freeIn(P, L, i)), by = {}, out = [];
      free.forEach(i => { const gk = group(st.tiles[i]); (by[gk] = by[gk] || []).push(i); });
      Object.values(by).forEach(list => { if (list.length > 1) out.push([list[0], list[1]]); });
      return { pairs: out, count: Object.values(by).reduce((n, l) => n + Math.floor(l.length / 2), 0) };
    }

    function render() {
      els.forEach(e => e.remove());
      els = P.map((p, i) => {
        const el = h('button', { class: 'mj-t', 'data-i': i, type: 'button' });
        el.innerHTML = art(st.tiles[i] === null ? 0 : st.tiles[i]);
        board.append(el);
        return el;
      });
      place();
    }
    function place() {
      const xs = P.map(p => p.x), ys = P.map(p => p.y), maxZ = Math.max(...P.map(p => p.z));
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const W = board.clientWidth, cols = maxX - minX + 1, rows = maxY - minY + 1;
      const depth = 0.1;
      let tw = (W - 16) / (cols + maxZ * depth + 0.15);
      const maxH = Math.max(320, (window.innerHeight || 800) - 150);
      tw = Math.min(tw, (maxH - 16) / ((rows + maxZ * depth + 0.15) * 1.3), 64);
      const th = tw * 1.3, d = tw * depth;
      const bw = cols * tw + maxZ * d + tw * 0.15, bh = rows * th + maxZ * d + tw * 0.15;
      const ox = (W - bw) / 2 + maxZ * d, oy = 8 + maxZ * d;
      board.style.fontSize = tw + 'px';
      board.style.height = bh + 16 + 'px';
      const L = live();
      P.forEach((p, i) => {
        const el = els[i], k = st.tiles[i];
        if (k === null) { el.classList.add('gone'); el.tabIndex = -1; return; }
        el.classList.remove('gone'); el.tabIndex = 0;
        el.style.transform = `translate(${ox + (p.x - minX) * tw - p.z * d}px,${oy + (p.y - minY) * th - p.z * d}px)`;
        el.style.zIndex = p.z * 2000 + Math.round(p.y * 2) * 60 + Math.round(p.x * 2) + 4;
        const free = freeIn(P, L, i);
        el.classList.toggle('locked', !free);
        el.classList.toggle('sel', sel === i);
        el.setAttribute('aria-label', tileName(k) + (free ? '' : ', blocked'));
      });
    }

    function snapshot() { history.push(JSON.stringify({ tiles: st.tiles, moves })); if (history.length > 200) history.shift(); }
    function pick(i) {
      if (over || st.tiles[i] === null) return;
      if (!isFree(i)) { const el = els[i]; el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); status.textContent = 'That tile is blocked. Pick one with nothing on top and an open side.'; return; }
      status.textContent = '';
      if (sel === null || sel === i) { sel = sel === i ? null : i; return place(); }
      if (group(st.tiles[sel]) !== group(st.tiles[i])) { sel = i; return place(); }
      snapshot();
      const a = sel, b = i;
      sel = null;
      [a, b].forEach(j => els[j].classList.add('pop'));
      st.tiles[a] = null; st.tiles[b] = null; moves++;
      if (!counted) { counted = true; t.start(); stats(s => { s.played++; }); }
      setTimeout(() => { [a, b].forEach(j => els[j].classList.remove('pop')); changed(); }, reduceMotion ? 0 : 180);
    }
    function changed() {
      place(); updateBar(); save();
      if (!live().length) return won();
      if (!freePairs().count) status.textContent = 'No pairs left to match. Press Shuffle to mix the tiles that are left, or Undo.';
    }
    function undo() {
      if (!history.length) return;
      const s = JSON.parse(history.pop());
      st.tiles = s.tiles; moves = s.moves; sel = null;
      if (over) { over = false; if (counted) t.start(); }
      status.textContent = '';
      changed();
    }
    let hintTimer;
    function hint() {
      if (over) return;
      const fp = freePairs();
      els.forEach(e => e.classList.remove('hint'));
      if (!fp.count) { status.textContent = 'No pairs left to match. Press Shuffle.'; return; }
      fp.pairs[0].forEach(i => els[i].classList.add('hint'));
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => fp.pairs[0].forEach(i => els[i].classList.remove('hint')), 1800);
    }
    // Mix the remaining tiles into a new arrangement that can still be cleared.
    function reshuffle() {
      if (over) return;
      const L = live(), r = rng((Math.random() * 4294967296) >>> 0);
      const faces = build(P, L, pairsOf(L.map(i => st.tiles[i]), r), r);
      if (!faces) { status.textContent = 'These tiles cannot be rearranged into a winnable position. Undo a few moves instead.'; return; }
      snapshot();
      L.forEach(i => { st.tiles[i] = faces[i]; els[i].innerHTML = art(faces[i]); });
      sel = null; moves++;
      status.textContent = 'Shuffled. Every remaining tile can still be cleared.';
      place(); updateBar(); save();
    }
    function updateBar() {
      leftEl.textContent = live().length;
      pairsEl.textContent = freePairs().count;
      undoBtn.disabled = !history.length || over;
      const s = store.get(statsKey, null);
      statsEl.textContent = s && s.played ? `Won ${s.won} of ${s.played} (${Math.round(100 * s.won / s.played)}%)` + (s.best ? ` · best time ${fmtTime(s.best)}` : '') : '';
    }
    function stats(fn) { const s = store.get(statsKey, { played: 0, won: 0, best: 0 }); fn(s); store.set(statsKey, s); }
    function save() { store.set(saveKey, over ? null : { st, moves, secs: t.secs, counted, history: history.slice(-30) }); }
    function won() {
      if (over) return;
      over = true; t.stop();
      const secs = t.secs;
      stats(s => { s.won++; if (!s.best || secs < s.best) s.best = secs; });
      markDone('mahjong', secs);
      save(); updateBar();
      const s = store.get(statsKey, {});
      win({ title: 'Board cleared!', text: `All 144 tiles matched in ${fmtTime(secs)}. You have cleared ${s.won} of ${s.played} boards.`, buttons: [{ label: 'New game', primary: true, action: () => newGame() }] });
    }
    function newGame() {
      if (counted && !over) store.set(saveKey, null);
      const shape = board.clientWidth < 620 ? 'tall' : 'wide';
      P = LAYOUTS[shape]();
      const seed = (Math.random() * 4294967296) >>> 0, r = rng(seed);
      const faces = build(P, P.map((_, i) => i), pairsOf(KINDS.slice(), r), r);
      st = { shape, tiles: P.map((_, i) => faces[i]) };
      history = []; moves = 0; counted = false; over = false; sel = null;
      t.reset(); status.textContent = '';
      render(); updateBar(); save();
      if (!reduceMotion) {
        board.classList.add('dealing');
        setTimeout(() => board.classList.remove('dealing'), 700);
      }
    }
    function restore() {
      const sv = store.get(saveKey, null);
      if (!sv || !sv.st) return false;
      st = sv.st; P = LAYOUTS[st.shape](); moves = sv.moves; counted = sv.counted; history = sv.history || []; over = false; sel = null;
      t.reset(); if (t.set) t.set(sv.secs || 0);
      if (counted) t.start();
      render(); updateBar();
      if (!freePairs().count) status.textContent = 'No pairs left to match. Press Shuffle to mix the tiles that are left, or Undo.';
      return true;
    }

    board.addEventListener('click', e => { const el = e.target.closest('.mj-t'); if (el) pick(+el.dataset.i); });
    board.addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); undo(); } else if (k === 'h') { e.preventDefault(); hint(); }
    });
    let lastW = 0;
    const relayout = () => { if (st && board.clientWidth !== lastW) { lastW = board.clientWidth; place(); } };
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(root); else window.addEventListener('resize', relayout);
    window.addEventListener('pagehide', () => { if (st) save(); });
    lastW = board.clientWidth;
    if (!restore()) newGame();
  });
})();
