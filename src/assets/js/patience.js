/* Spider solitaire and FreeCell. Original code. Uses the card art from solitaire.js
 * and the table styles from solitaire.css. Drag or tap to move, unlimited undo, hints,
 * saved games and stats. */
(function () {
  'use strict';
  const { rng, h, timer, win, markDone, store, fmtTime, shuffle } = FOP;
  const ART = FOP.solitaire;
  const redSuit = s => s === 1 || s === 2;
  const range = n => [...Array(n).keys()];

  // ---------- Rules for each game ----------
  // g = { p: { ref: [card ids] }, up: [], suit: [], rank: [], score, extra }
  const VARIANTS = {
    freecell: {
      label: 'FreeCell', cols: 8,
      refs: ['c0', 'c1', 'c2', 'c3', 'f0', 'f1', 'f2', 'f3'].concat(range(8).map(i => 't' + i)),
      topCol: { c0: 0, c1: 1, c2: 2, c3: 3, f0: 4, f1: 5, f2: 6, f3: 7 },
      slotLabel: ref => ref[0] === 'f' ? 'A' : '',
      deal(seed) {
        const suit = range(52).map(c => (c / 13) | 0), rank = range(52).map(c => c % 13 + 1);
        const deck = shuffle(range(52), rng(seed));
        const p = {};
        this.refs.forEach(r => { p[r] = []; });
        deck.forEach((c, i) => p['t' + (i % 8)].push(c));
        return { p, up: Array(52).fill(true), suit, rank, score: 0 };
      },
      art: (g, c) => g.suit[c] * 13 + g.rank[c] - 1,
      // A run of alternating colours, each one lower than the card under it.
      isRun(g, run) {
        for (let i = 1; i < run.length; i++) {
          const a = run[i - 1], b = run[i];
          if (redSuit(g.suit[a]) === redSuit(g.suit[b]) || g.rank[b] !== g.rank[a] - 1) return false;
        }
        return true;
      },
      maxRun(g, toEmpty) {
        const cells = ['c0', 'c1', 'c2', 'c3'].filter(r => !g.p[r].length).length;
        const empty = range(8).filter(i => !g.p['t' + i].length).length - (toEmpty ? 1 : 0);
        return (cells + 1) * Math.pow(2, Math.max(0, empty));
      },
      movable(g, ref, idx) {
        const p = g.p[ref];
        if (idx < 0 || idx >= p.length || ref[0] === 'f') return false;
        if (ref[0] === 'c') return idx === p.length - 1;
        return this.isRun(g, p.slice(idx));
      },
      canDrop(g, run, to) {
        const p = g.p[to], tc = p[p.length - 1], c = run[0];
        if (to[0] === 'c') return run.length === 1 && !p.length;
        if (to[0] === 'f') return run.length === 1 && (p.length ? g.suit[tc] === g.suit[c] && g.rank[c] === g.rank[tc] + 1 : g.rank[c] === 1);
        if (run.length > this.maxRun(g, !p.length)) return false;
        return !p.length || (redSuit(g.suit[tc]) !== redSuit(g.suit[c]) && g.rank[c] === g.rank[tc] - 1);
      },
      // Cards that can never be needed again go home on their own.
      auto(g) {
        const home = s => { const f = ['f0', 'f1', 'f2', 'f3'].find(r => g.p[r].length && g.suit[g.p[r][0]] === s); return f ? g.p[f].length : 0; };
        const srcs = ['c0', 'c1', 'c2', 'c3'].concat(range(8).map(i => 't' + i));
        for (const ref of srcs) {
          const p = g.p[ref];
          if (!p.length) continue;
          const c = p[p.length - 1], r = g.rank[c], opp = redSuit(g.suit[c]) ? [0, 3] : [1, 2];
          if (r > 2 && (home(opp[0]) < r - 1 || home(opp[1]) < r - 1)) continue;
          for (let f = 0; f < 4; f++) if (this.canDrop(g, [c], 'f' + f)) return { from: ref, idx: p.length - 1, to: 'f' + f };
        }
        return null;
      },
      targets(g, ref, idx) {
        const out = [], run = g.p[ref].slice(idx);
        if (run.length === 1) for (let f = 0; f < 4; f++) out.push('f' + f);
        const ci = ref[0] === 't' ? +ref[1] : -1;
        const cols = range(8).map(k => (Math.max(ci, 0) + 1 + k) % 8).filter(j => j !== ci);
        cols.forEach(j => { if (g.p['t' + j].length) out.push('t' + j); });
        if (!(ci >= 0 && idx === 0)) cols.forEach(j => { if (!g.p['t' + j].length) out.push('t' + j); });
        if (run.length === 1 && ref[0] !== 'c') for (let k = 0; k < 4; k++) out.push('c' + k);
        return out;
      },
      // Best-first search over single-card moves; returns the first move of a winning line.
      solve(g, limit) {
        const S = g.suit, R = g.rank, red = c => redSuit(S[c]);
        const f0 = [0, 0, 0, 0];
        ['f0', 'f1', 'f2', 'f3'].forEach(r => { const p = g.p[r]; if (p.length) f0[S[p[0]]] = p.length; });
        const start = { t: range(8).map(i => g.p['t' + i].slice()), c: range(4).map(i => g.p['c' + i].length ? g.p['c' + i][0] : -1), f: f0 };
        const enc = a => String.fromCharCode.apply(null, a.map(x => x + 48));
        const key = s => s.t.map(enc).sort().join(',') + '|' + s.c.slice().sort((a, b) => a - b).join('.');
        const fits = (c, col) => !col.length || (red(c) !== red(col[col.length - 1]) && R[c] === R[col[col.length - 1]] - 1);
        const safe = (s, c) => { const r = R[c]; if (r <= 2) return true; const o = red(c) ? [0, 3] : [1, 2]; return s.f[o[0]] >= r - 1 && s.f[o[1]] >= r - 1; };
        const clone = s => ({ t: s.t.map(x => x.slice()), c: s.c.slice(), f: s.f.slice() });
        function settle(s) {
          for (let moved = true; moved;) {
            moved = false;
            for (const col of s.t) { const c = col[col.length - 1]; if (col.length && R[c] === s.f[S[c]] + 1 && safe(s, c)) { col.pop(); s.f[S[c]]++; moved = true; } }
            for (let k = 0; k < 4; k++) { const c = s.c[k]; if (c >= 0 && R[c] === s.f[S[c]] + 1 && safe(s, c)) { s.c[k] = -1; s.f[S[c]]++; moved = true; } }
          }
          return s;
        }
        function score(s) {
          let v = 5 * (52 - s.f[0] - s.f[1] - s.f[2] - s.f[3]);
          for (const col of s.t) {
            if (!col.length) { v -= 2; continue; }
            let min = 99;
            col.forEach((c, i) => {
              if (R[c] > min) v++;
              min = Math.min(min, R[c]);
              // Cards stacked on top of the next card each suit needs.
              if (R[c] === s.f[S[c]] + 1) v += 2 * (col.length - 1 - i);
            });
          }
          return v + s.c.filter(x => x >= 0).length;
        }
        function kids(s) {
          const out = [];
          const push = (mv, fn) => { const n = clone(s); fn(n); out.push([mv, settle(n)]); };
          const emptyCol = s.t.findIndex(col => !col.length), freeCell = s.c.indexOf(-1);
          s.t.forEach((col, i) => {
            if (!col.length) return;
            const c = col[col.length - 1];
            if (R[c] === s.f[S[c]] + 1) push({ from: 't' + i, idx: col.length - 1, to: 'F' }, n => { n.t[i].pop(); n.f[S[c]]++; });
            s.t.forEach((col2, j) => { if (j !== i && col2.length && fits(c, col2)) push({ from: 't' + i, idx: col.length - 1, to: 't' + j }, n => { n.t[j].push(n.t[i].pop()); }); });
            if (emptyCol >= 0 && col.length > 1) push({ from: 't' + i, idx: col.length - 1, to: 't' + emptyCol }, n => { n.t[emptyCol].push(n.t[i].pop()); });
            if (freeCell >= 0) push({ from: 't' + i, idx: col.length - 1, to: 'c' + freeCell }, n => { n.c[freeCell] = n.t[i].pop(); });
          });
          s.c.forEach((c, k) => {
            if (c < 0) return;
            if (R[c] === s.f[S[c]] + 1) push({ from: 'c' + k, idx: 0, to: 'F' }, n => { n.c[k] = -1; n.f[S[c]]++; });
            s.t.forEach((col, j) => { if (col.length && fits(c, col)) push({ from: 'c' + k, idx: 0, to: 't' + j }, n => { n.t[j].push(c); n.c[k] = -1; }); });
            if (emptyCol >= 0) push({ from: 'c' + k, idx: 0, to: 't' + emptyCol }, n => { n.t[emptyCol].push(c); n.c[k] = -1; });
          });
          return out;
        }
        // Binary heap ordered by score.
        const heap = [], hp = (a, b) => heap[a].v < heap[b].v || (heap[a].v === heap[b].v && heap[a].d < heap[b].d);
        const add = x => { heap.push(x); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (!hp(i, p)) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
        const take = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && hp(l, m)) m = l; if (r < heap.length && hp(r, m)) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
        const seen = new Set([key(start)]);
        add({ s: start, v: score(start), d: 0, first: null });
        let nodes = 0;
        while (heap.length && nodes++ < (limit || 60000)) {
          const cur = take();
          if (cur.s.f[0] + cur.s.f[1] + cur.s.f[2] + cur.s.f[3] === 52) return cur.first;
          for (const [mv, n] of kids(cur.s)) {
            const k = key(n);
            if (seen.has(k)) continue;
            seen.add(k);
            add({ s: n, v: score(n), d: cur.d + 1, first: cur.first || mv });
          }
        }
        return null;
      },
      hint(g, can) {
        const m = this.solve(g, 60000);
        if (m) {
          if (m.to !== 'F') return m;
          for (let f = 0; f < 4; f++) if (can(m.from, m.idx, 'f' + f)) return { from: m.from, idx: m.idx, to: 'f' + f };
        }
        return this.greedy(g, can);
      },
      greedy(g, can) {
        const tops = ['c0', 'c1', 'c2', 'c3'].concat(range(8).map(i => 't' + i)).filter(r => g.p[r].length);
        for (const r of tops) for (let f = 0; f < 4; f++) if (can(r, g.p[r].length - 1, 'f' + f)) return { from: r, idx: g.p[r].length - 1, to: 'f' + f };
        for (let s = 0; s < 8; s++) {
          const col = g.p['t' + s];
          for (let idx = 0; idx < col.length; idx++) {
            if (!this.movable(g, 't' + s, idx)) continue;
            for (let t = 0; t < 8; t++) if (t !== s && g.p['t' + t].length && can('t' + s, idx, 't' + t)) return { from: 't' + s, idx, to: 't' + t };
            break;
          }
        }
        for (const r of ['c0', 'c1', 'c2', 'c3']) if (g.p[r].length) for (let t = 0; t < 8; t++) if (can(r, 0, 't' + t)) return { from: r, idx: 0, to: 't' + t };
        for (let s = 0; s < 8; s++) {
          const col = g.p['t' + s];
          for (let idx = 1; idx < col.length; idx++) {
            if (!this.movable(g, 't' + s, idx)) continue;
            for (let t = 0; t < 8; t++) if (!g.p['t' + t].length && can('t' + s, idx, 't' + t)) return { from: 't' + s, idx, to: 't' + t };
            break;
          }
        }
        const free = ['c0', 'c1', 'c2', 'c3'].find(r => !g.p[r].length);
        if (free) {
          let best = null;
          for (let s = 0; s < 8; s++) { const n = g.p['t' + s].length; if (n > 1 && (!best || n < g.p[best].length)) best = 't' + s; }
          if (best) return { from: best, idx: g.p[best].length - 1, to: free };
        }
        return null;
      },
      won: g => ['f0', 'f1', 'f2', 'f3'].every(r => g.p[r].length === 13),
      meta: g => ['Home', ['f0', 'f1', 'f2', 'f3'].reduce((n, r) => n + g.p[r].length, 0) + '/52']
    },

    spider: {
      label: 'Spider', cols: 10,
      refs: ['s', 'f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7'].concat(range(10).map(i => 't' + i)),
      topCol: { s: 0, f0: 2, f1: 3, f2: 4, f3: 5, f4: 6, f5: 7, f6: 8, f7: 9 },
      slotLabel: ref => ref[0] === 'f' ? 'K' : '',
      deal(seed, o) {
        const n = o.suits === 4 ? 4 : o.suits === 2 ? 2 : 1;
        const suitSet = n === 4 ? [0, 1, 2, 3] : n === 2 ? [0, 1] : [0];
        const suit = range(104).map(c => suitSet[((c / 13) | 0) % n]), rank = range(104).map(c => c % 13 + 1);
        const deck = shuffle(range(104), rng(seed));
        const p = {};
        this.refs.forEach(r => { p[r] = []; });
        const up = Array(104).fill(false);
        for (let i = 0; i < 54; i++) p['t' + (i % 10)].push(deck.pop());
        range(10).forEach(i => { const col = p['t' + i]; up[col[col.length - 1]] = true; });
        p.s = deck;
        return { p, up, suit, rank, score: 500 };
      },
      art: (g, c) => g.suit[c] * 13 + g.rank[c] - 1,
      movable(g, ref, idx) {
        if (ref[0] !== 't') return false;
        const p = g.p[ref];
        if (idx < 0 || idx >= p.length || !g.up[p[idx]]) return false;
        for (let i = idx + 1; i < p.length; i++) if (g.suit[p[i]] !== g.suit[p[i - 1]] || g.rank[p[i]] !== g.rank[p[i - 1]] - 1) return false;
        return true;
      },
      canDrop(g, run, to) {
        if (to[0] !== 't') return false;
        const p = g.p[to];
        return !p.length || g.rank[run[0]] === g.rank[p[p.length - 1]] - 1;
      },
      // A finished King-to-Ace run in one suit goes up to the foundations.
      auto(g) {
        for (let i = 0; i < 10; i++) {
          const p = g.p['t' + i];
          if (p.length < 13) continue;
          const k = p.length - 13;
          if (g.rank[p[k]] === 13 && this.movable(g, 't' + i, k)) {
            const f = range(8).find(j => !g.p['f' + j].length);
            if (f !== undefined) return { from: 't' + i, idx: k, to: 'f' + f, bonus: 100 };
          }
        }
        return null;
      },
      stock(g) {
        if (!g.p.s.length) return 'The stock is empty.';
        if (range(10).some(i => !g.p['t' + i].length)) return 'Fill every column before dealing a new row.';
        range(10).forEach(i => { const c = g.p.s.pop(); g.up[c] = true; g.p['t' + i].push(c); });
        return true;
      },
      targets(g, ref, idx) {
        const p = g.p[ref], head = p[idx], ci = +ref[1];
        const cols = range(10).map(k => (ci + 1 + k) % 10).filter(j => j !== ci);
        const same = [], other = [], empty = [];
        cols.forEach(j => {
          const t = g.p['t' + j];
          if (!t.length) { if (idx > 0) empty.push('t' + j); }
          else if (g.suit[t[t.length - 1]] === g.suit[head]) same.push('t' + j);
          else other.push('t' + j);
        });
        return same.concat(other, empty);
      },
      // Best-first search; returns the first move of a line that clears the table, or null.
      solve(g, limit) {
        const S = g.suit, R = g.rank;
        const start = { t: range(10).map(i => g.p['t' + i].slice()), d: range(10).map(i => g.p['t' + i].filter(c => !g.up[c]).length), s: g.p.s.slice(), done: range(8).filter(j => g.p['f' + j].length).length };
        const clone = x => ({ t: x.t.map(c => c.slice()), d: x.d.slice(), s: x.s.slice(), done: x.done });
        const enc = a => String.fromCharCode.apply(null, a.map(c => c + 48));
        const key = x => x.t.map((c, i) => x.d[i] + enc(c)).join(',') + '|' + x.s.length;
        const link = (a, b) => S[a] === S[b] && R[b] === R[a] - 1;
        function settle(x, i) {
          const col = x.t[i];
          if (col.length >= 13 && R[col[col.length - 13]] === 13 && col.length - 13 >= x.d[i]) {
            let ok = true;
            for (let k = col.length - 12; k < col.length; k++) if (!link(col[k - 1], col[k])) { ok = false; break; }
            if (ok) { col.length -= 13; x.done++; }
          }
          if (x.d[i] && col.length === x.d[i]) x.d[i]--;
        }
        function score(x) {
          let v = -60 * x.done + x.s.length * 2;
          x.t.forEach((col, i) => {
            if (!col.length) { v -= 4; return; }
            v += 10 * x.d[i];
            for (let k = x.d[i] + 1; k < col.length; k++) if (!link(col[k - 1], col[k])) v += R[col[k - 1]] === R[col[k]] + 1 ? 1 : 3;
          });
          return v;
        }
        function kids(x) {
          const out = [];
          for (let i = 0; i < 10; i++) {
            const col = x.t[i];
            if (!col.length) continue;
            let k = col.length - 1;
            while (k > x.d[i] && link(col[k - 1], col[k])) k--;
            for (let idx = k; idx < col.length; idx++) {
              const below = idx > 0 ? col[idx - 1] : -1;
              if (idx > x.d[i] && below >= 0 && link(below, col[idx])) continue;
              let emptyDone = false;
              for (let j = 0; j < 10; j++) {
                if (j === i) continue;
                const t2 = x.t[j];
                if (!t2.length) { if (idx === 0 || emptyDone) continue; emptyDone = true; }
                else if (R[t2[t2.length - 1]] !== R[col[idx]] + 1) continue;
                const n = clone(x);
                n.t[j].push(...n.t[i].splice(idx));
                settle(n, i); settle(n, j);
                out.push([{ from: 't' + i, idx, to: 't' + j }, n]);
              }
            }
          }
          if (x.s.length && x.t.every(c => c.length)) {
            const n = clone(x);
            for (let i = 0; i < 10; i++) n.t[i].push(n.s.pop());
            for (let i = 0; i < 10; i++) settle(n, i);
            out.push([{ stock: true }, n]);
          }
          return out;
        }
        const heap = [], hp = (a, b) => heap[a].v < heap[b].v || (heap[a].v === heap[b].v && heap[a].dp < heap[b].dp);
        const add = q => { heap.push(q); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (!hp(i, p)) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
        const take = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && hp(l, m)) m = l; if (r < heap.length && hp(r, m)) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
        const seen = new Set([key(start)]);
        add({ x: start, v: score(start), dp: 0, first: null });
        let nodes = 0;
        while (heap.length && nodes++ < (limit || 20000)) {
          const cur = take();
          if (cur.x.done === 8) return cur.first;
          for (const [mv, n] of kids(cur.x)) {
            const k = key(n);
            if (seen.has(k)) continue;
            seen.add(k);
            add({ x: n, v: score(n), dp: cur.dp + 1, first: cur.first || mv });
          }
        }
        return null;
      },
      hint(g, can) {
        const m = this.solve(g, 20000);
        if (m && (m.stock || can(m.from, m.idx, m.to))) return m;
        return this.greedy(g, can);
      },
      greedy(g, can) {
        const runStart = i => { const p = g.p['t' + i]; let k = p.length - 1; while (k > 0 && this.movable(g, 't' + i, k - 1)) k--; return k; };
        const cand = [];
        for (let s = 0; s < 10; s++) {
          const p = g.p['t' + s];
          if (!p.length) continue;
          for (let idx = runStart(s); idx < p.length; idx++) {
            const below = idx > 0 ? p[idx - 1] : null;
            const reveals = below !== null && !g.up[below];
            const joined = below !== null && g.up[below] && g.rank[below] === g.rank[p[idx]] + 1;
            for (let t = 0; t < 10; t++) {
              if (t === s || !g.p['t' + t].length || !can('t' + s, idx, 't' + t)) continue;
              const tt = g.p['t' + t], sameSuit = g.suit[tt[tt.length - 1]] === g.suit[p[idx]];
              const belowSame = joined && g.suit[below] === g.suit[p[idx]];
              let score = 0;
              if (sameSuit && !belowSame) score = 4;
              if (reveals) score = Math.max(score, 3) + (sameSuit ? 1 : 0);
              if (!below) score = Math.max(score, 2);
              if (!joined && !score) score = 1;
              if (score) cand.push([score + (idx === runStart(s) ? 0.5 : 0), { from: 't' + s, idx, to: 't' + t }]);
            }
          }
        }
        cand.sort((a, b) => b[0] - a[0]);
        if (cand.length) return cand[0][1];
        const empty = range(10).find(i => !g.p['t' + i].length);
        if (empty !== undefined) {
          for (let s = 0; s < 10; s++) { const k = runStart(s); if (g.p['t' + s].length && k > 0) return { from: 't' + s, idx: k, to: 't' + empty }; }
        }
        if (g.p.s.length) return { stock: true };
        return null;
      },
      won: g => range(8).every(j => g.p['f' + j].length === 13),
      meta: g => ['Score', g.score],
      moveScore: -1
    }
  };

  function patience(root, opts, V, kind) {
    const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mode = kind === 'spider' ? (opts.suits === 4 ? 4 : opts.suits === 2 ? 2 : 1) : 0;
    let o = { suits: mode };
    let g, seed, moves = 0, history = [], counted = false, over = false, busy = true, autoing = false;
    let L, pos = [], where = [], els = [], N = 0;
    const key = () => kind + (mode ? '-' + o.suits : '');
    const saveKey = () => 'pat:save:' + key();
    const statsKey = () => 'pat:stats:' + key();

    // ----- Controls -----
    const ICON = {
      new: '<path d="M4 4h10l6 6v10H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v8M8 13h8" stroke="currentColor" stroke-width="2"/>',
      undo: '<path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h11a5 5 0 0 1 0 10h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
      hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
    };
    const btn = (cls, icon, label, fn, k) => {
      const b = h('button', { class: 'btn sol-btn ' + cls, onclick: fn, title: k ? label + ' (' + k + ')' : label });
      b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${ICON[icon]}</svg><span>${label}</span>`;
      return b;
    };
    const stat = label => { const v = h('b'); const l = h('small', { text: label }); return [v, h('span', { class: 'sol-stat' }, [l, v]), l]; };
    const [clock, clockBox] = stat('Time');
    const t = timer(clock);
    const [movesEl, movesBox] = stat('Moves');
    const [metaEl, metaBox, metaLabel] = stat('Score');
    const status = h('p', { class: 'sol-status', 'aria-live': 'polite' });
    const statsEl = h('p', { class: 'sol-stats' });
    const board = h('div', { class: 'sol', tabindex: '0', 'aria-label': V.label + ' table. Keys: Z to undo, H for a hint' + (V.stock ? ', D to deal a new row.' : '.') });
    const undoBtn = btn('', 'undo', 'Undo', () => undo(), 'Z');
    const options = [];
    if (mode) {
      const sel = h('select', { class: 'sel', 'aria-label': 'Number of suits' });
      [[1, '1 suit (easy)'], [2, '2 suits (medium)'], [4, '4 suits (hard)']].forEach(([v, l]) => sel.append(h('option', { value: v, text: l, selected: v === o.suits })));
      sel.addEventListener('change', () => { o.suits = +sel.value; if (!restore()) newGame(); });
      options.push(sel);
    }
    root.classList.add('sol-game');
    root.append(
      h('div', { class: 'sol-top' }, [h('div', { class: 'sol-actions' }, [btn('primary', 'new', 'New game', () => newGame()), undoBtn, btn('', 'hint', 'Hint', () => hint(), 'H')]),
        h('div', { class: 'sol-meta' }, [clockBox, movesBox, metaBox])]),
      board, status, h('div', { class: 'sol-foot' }, options.concat([statsEl])));
    board.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      ART.SUIT_SVG.map((p, i) => `<symbol id="sol-s${i}" viewBox="0 0 100 100">${p}</symbol>`).join('') + '</defs></svg>');
    const slots = {};
    V.refs.forEach(ref => {
      const el = h('div', { class: 'sol-slot sol-slot-' + ref[0], 'data-ref': ref });
      if (ref === 's') el.innerHTML = '<span></span>';
      else if (V.slotLabel(ref)) el.innerHTML = `<span>${V.slotLabel(ref)}</span>`;
      board.append(el); slots[ref] = el;
    });
    function buildCards() {
      els.forEach(el => el.remove());
      els = [];
      N = g.suit.length;
      for (let c = 0; c < N; c++) {
        const a = V.art(g, c);
        const el = h('div', { class: 'pc' + (redSuit(g.suit[c]) ? ' red' : ''), 'data-c': c });
        el.innerHTML = ART.face(a);
        board.append(el); els.push(el);
      }
      where = [];
    }

    // ----- Moves -----
    const can = (from, idx, to) => from !== to && V.movable(g, from, idx) && V.canDrop(g, g.p[from].slice(idx), to);
    function snapshot() {
      history.push(JSON.stringify({ g, moves }));
      if (history.length > 800) history.shift();
    }
    function apply(m) {
      const src = g.p[m.from], run = src.splice(m.idx);
      g.p[m.to].push(...run);
      if (src.length && !g.up[src[src.length - 1]]) g.up[src[src.length - 1]] = true;
      if (m.bonus) g.score += m.bonus;
      return run;
    }
    function userMove(m) {
      snapshot();
      const run = apply(m);
      moves++;
      if (V.moveScore) g.score = Math.max(0, g.score + V.moveScore);
      changed(run);
      return true;
    }
    function dealStock() {
      if (busy || autoing || over || !V.stock) return;
      const before = JSON.stringify({ g, moves });
      const r = V.stock(g);
      if (r !== true) { status.textContent = r; return; }
      history.push(before);
      moves++;
      if (V.moveScore) g.score = Math.max(0, g.score + V.moveScore);
      changed();
    }
    function undo() {
      if (busy || autoing || !history.length) return;
      const s = JSON.parse(history.pop());
      g = s.g; moves = s.moves;
      if (over) { over = false; if (counted) t.start(); }
      changed();
    }
    function smartMove(ref, idx) {
      for (const to of V.targets(g, ref, idx)) if (can(ref, idx, to)) return userMove({ from: ref, idx, to });
      g.p[ref].slice(idx).forEach(c => { els[c].classList.remove('nope'); void els[c].offsetWidth; els[c].classList.add('nope'); });
      if (kind === 'freecell' && g.p[ref].length - idx > 1) status.textContent = 'Not enough free cells or empty columns to move ' + (g.p[ref].length - idx) + ' cards.';
      return false;
    }
    function runAuto() {
      const m = V.auto(g);
      if (!m) { autoing = false; return checkEnd(); }
      autoing = true;
      const run = apply(m);
      layout(false, run); updateBar(); save();
      setTimeout(runAuto, reduceMotion ? 0 : (kind === 'spider' ? 260 : 110));
    }

    // ----- Hints -----
    let hintTimer;
    function hint() {
      if (busy || autoing || over) return;
      board.querySelectorAll('.hint').forEach(e => e.classList.remove('hint'));
      const m = V.hint(g, can);
      if (!m) { status.textContent = 'No useful moves left. Undo, or start a new game.'; return; }
      const lit = [];
      if (m.stock) lit.push(g.p.s.length ? els[g.p.s[g.p.s.length - 1]] : slots.s);
      else {
        g.p[m.from].slice(m.idx).forEach(c => lit.push(els[c]));
        const tp = g.p[m.to];
        lit.push(tp.length ? els[tp[tp.length - 1]] : slots[m.to]);
      }
      lit.forEach(e => e.classList.add('hint'));
      status.textContent = m.stock ? 'Deal a new row from the stock.' : '';
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => lit.forEach(e => e.classList.remove('hint')), 1800);
    }

    // ----- Layout -----
    function geom() {
      const W = board.clientWidth, n = V.cols;
      const cw = Math.min(W / (n + (n + 1) * 0.12), 104), g2 = cw * 0.12, ch = cw * 1.4;
      const ox = (W - (n * cw + (n - 1) * g2)) / 2, top0 = Math.max(g2, 8);
      return { W, cw, ch, g: g2, top: top0, tabY: top0 + ch + Math.max(g2 * 2, 12), x: i => ox + i * (cw + g2) };
    }
    const slotXY = ref => ref[0] === 't' ? [L.x(+ref.slice(1)), L.tabY] : [L.x(V.topCol[ref]), L.top];
    let colBottom = {};
    function layout(instant, lift) {
      L = geom();
      board.style.fontSize = L.cw + 'px';
      board.classList.toggle('compact', L.cw < 62);
      if (instant) board.classList.add('instant');
      V.refs.forEach(ref => { const [x, y] = slotXY(ref); slots[ref].style.transform = `translate(${x}px,${y}px)`; });
      const room = Math.max((window.innerHeight || 800) - 110, L.tabY + L.ch * 3) - L.tabY - L.ch - L.g;
      const place = [];
      let bottom = L.tabY + L.ch;
      colBottom = {};
      V.refs.forEach(ref => {
        const p = g.p[ref], [x0, y0] = slotXY(ref);
        if (ref[0] !== 't') {
          // Stock shows a small step for each row still to deal.
          p.forEach((c, i) => {
            if (ref === 's') place.push([c, ref, x0 + Math.floor(i / 10) * L.cw * 0.07, y0, 1 + i, i % 10 !== 9 && i !== p.length - 1]);
            // A finished spider run shows its King on top.
            else if (kind === 'spider') place.push([c, ref, x0, y0, p.length - i, i > 1]);
            else place.push([c, ref, x0, y0, 1 + i, i < p.length - 2]);
          });
          return;
        }
        let dStep = L.ch * 0.09, uStep = L.ch * (L.cw < 62 ? 0.3 : 0.27);
        const downs = p.filter(c => !g.up[c]).length, ups = p.length - downs;
        const need = downs * dStep + Math.max(0, ups - 1) * uStep;
        if (need > room) { const k = room / need; dStep = Math.max(dStep * k, L.ch * 0.04); uStep = Math.max(uStep * k, L.ch * 0.17); }
        let y = y0;
        p.forEach((c, i) => { place.push([c, ref, x0, y, 100 + i, false]); if (i < p.length - 1) y += g.up[c] ? uStep : dStep; });
        colBottom[ref] = y + L.ch;
        bottom = Math.max(bottom, y + L.ch);
      });
      board.style.height = Math.max(bottom + L.g + 8, L.tabY + L.ch * 2.6) + 'px';
      const raised = [];
      for (const [c, ref, x, y, z, buried] of place) {
        const el = els[c];
        pos[c] = { x, y };
        el.style.transform = `translate(${x}px,${y}px)`;
        el.dataset.z = z;
        const moved = !instant && (where[c] !== ref || (lift && lift.includes(c)));
        el.style.zIndex = moved ? 1000 + z : z;
        if (moved) raised.push(el);
        where[c] = ref;
        el.classList.toggle('down', !g.up[c]);
        el.classList.toggle('buried', buried);
        el.setAttribute('aria-label', g.up[c] ? ART.RANK_NAME[g.rank[c] - 1] + ' of ' + ART.SUIT_NAME[g.suit[c]] : 'Face-down card');
      }
      if (raised.length) setTimeout(() => raised.forEach(el => { el.style.zIndex = el.dataset.z; }), 300);
      if (instant) { void board.offsetWidth; board.classList.remove('instant'); }
    }

    // ----- Pointer -----
    let drag = null;
    board.addEventListener('pointerdown', e => {
      if (busy || autoing || over || e.button > 0) return;
      board.focus({ preventScroll: true });
      const cardEl = e.target.closest('.pc'), slotEl = e.target.closest('.sol-slot');
      let ref, idx = -1;
      if (cardEl) { const c = +cardEl.dataset.c; ref = where[c]; idx = g.p[ref].indexOf(c); }
      else if (slotEl) ref = slotEl.dataset.ref;
      else return;
      if (ref === 's') { e.preventDefault(); dealStock(); return; }
      if (!V.movable(g, ref, idx)) return;
      e.preventDefault();
      drag = { ref, idx, run: g.p[ref].slice(idx), sx: e.clientX, sy: e.clientY, dx: 0, dy: 0, moved: false, id: e.pointerId };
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
      const head = pos[d.run[0]], ax = head.x + d.dx, ay = head.y + d.dy;
      let best = null, bestArea = 0;
      for (const ref of V.refs) {
        if (ref === 's' || !can(d.ref, d.idx, ref)) continue;
        const [x, y] = slotXY(ref);
        const y2 = ref[0] === 't' && g.p[ref].length ? colBottom[ref] : y + L.ch;
        const w = Math.min(ax + L.cw, x + L.cw) - Math.max(ax, x), hh = Math.min(ay + L.ch, y2) - Math.max(ay, y);
        if (w > 0 && hh > 0 && w * hh > bestArea) { best = ref; bestArea = w * hh; }
      }
      if (!(best && userMove({ from: d.ref, idx: d.idx, to: best }))) {
        if (kind === 'freecell' && d.run.length > 1) status.textContent = 'Not enough free cells or empty columns to move ' + d.run.length + ' cards there.';
        layout(false, d.run);
      }
    }
    board.addEventListener('pointerup', e => endDrag(e, false));
    board.addEventListener('pointercancel', e => endDrag(e, true));
    board.addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); undo(); }
      else if (k === 'h') { e.preventDefault(); hint(); }
      else if (k === 'd' && V.stock) { e.preventDefault(); dealStock(); }
    });

    // ----- Flow -----
    function updateBar() {
      movesEl.textContent = moves;
      const [label, val] = V.meta(g);
      metaLabel.textContent = label; metaEl.textContent = val;
      undoBtn.disabled = !history.length || over;
      const st = store.get(statsKey(), null);
      statsEl.textContent = st && st.played ? `${mode ? o.suits + (o.suits === 1 ? ' suit' : ' suits') + ': ' : ''}won ${st.won} of ${st.played} (${Math.round(100 * st.won / st.played)}%)` +
        (st.best ? ` · best time ${fmtTime(st.best)}` : '') + ` · streak ${st.streak}` : '';
    }
    function stats(fn) { const st = store.get(statsKey(), { played: 0, won: 0, best: 0, streak: 0 }); fn(st); store.set(statsKey(), st); }
    function save() {
      if (over) return store.set(saveKey(), null);
      store.set(saveKey(), { seed, o, g, moves, secs: t.secs, counted, history: history.slice(-40) });
    }
    function changed(lift) {
      status.textContent = '';
      layout(false, lift);
      if (!counted && moves > 0) { counted = true; t.start(); stats(st => { st.played++; }); }
      updateBar(); save();
      runAuto();
    }
    function checkEnd() {
      if (V.won(g)) return won();
      if (!(V.greedy || V.hint).call(V, g, can)) status.textContent = 'No useful moves left. Undo, or start a new game.';
    }
    function won() {
      if (over) return;
      over = true; t.stop();
      const secs = t.secs;
      stats(st => { st.won++; st.streak++; if (!st.best || secs < st.best) st.best = secs; });
      markDone(key(), secs);
      save(); updateBar();
      const st = store.get(statsKey(), {});
      if (!reduceMotion) setTimeout(() => {
        const H = board.clientHeight, R = Math.min(L.W, H) * 0.34, cx = L.W / 2 - L.cw / 2, cy = H / 2 - L.ch / 2;
        const all = V.refs.filter(r => r[0] === 'f').flatMap(r => g.p[r]);
        all.forEach((c, i) => {
          const a = (i / all.length) * Math.PI * 2 - Math.PI / 2, el = els[c];
          el.style.transition = `transform 1s cubic-bezier(.2,.8,.2,1) ${i * (900 / all.length)}ms`;
          el.style.zIndex = 500 + i; el.classList.remove('buried');
          el.style.transform = `translate(${cx + R * Math.cos(a)}px,${cy + R * Math.sin(a)}px) rotate(${a + Math.PI / 2}rad)`;
        });
      }, 250);
      setTimeout(() => win({
        title: 'You won!',
        text: `Solved in ${fmtTime(secs)} with ${moves} moves${kind === 'spider' ? ' and a score of ' + g.score : ''}. You have won ${st.won} of ${st.played} games${st.streak > 1 ? ', and your winning streak is ' + st.streak : ''}.`,
        buttons: [{ label: 'New game', primary: true, action: () => newGame() }]
      }), reduceMotion ? 300 : 1800);
    }
    function newGame() {
      if (busy && g) return;
      if (counted && !over) stats(st => { st.streak = 0; });
      store.set(saveKey(), null);
      seed = (Math.random() * 4294967296) >>> 0;
      g = V.deal(seed, o);
      history = []; moves = 0; counted = false; over = false; autoing = false; busy = true;
      t.reset(); status.textContent = '';
      buildCards();
      // Gather the pack, then deal it out.
      const real = g;
      const order = V.refs.filter(r => r[0] === 't').flatMap(r => real.p[r]);
      g = { p: Object.fromEntries(V.refs.map(r => [r, []])), up: Array(N).fill(false), suit: real.suit, rank: real.rank, score: real.score };
      g.p[V.refs.includes('s') ? 's' : V.refs[0]] = real.p.s ? real.p.s.concat(order.slice().reverse()) : order.slice().reverse();
      layout(true);
      g = real;
      const step = Math.min(26, 1400 / order.length);
      if (!reduceMotion) order.forEach((c, i) => { els[c].style.transitionDelay = i * step + 'ms'; });
      const upNow = g.up.slice();
      g.up = Array(N).fill(false);
      layout(false);
      g.up = upNow;
      setTimeout(() => {
        els.forEach(el => { el.style.transitionDelay = ''; });
        busy = false;
        layout(true); updateBar(); save();
        runAuto();
      }, reduceMotion ? 0 : order.length * step + 220);
      updateBar();
    }
    function restore() {
      const sv = store.get(saveKey(), null);
      if (!sv || !sv.g) return false;
      seed = sv.seed; g = sv.g; moves = sv.moves; counted = sv.counted; history = sv.history || []; over = false; autoing = false;
      buildCards();
      t.reset(); if (t.set) t.set(sv.secs || 0);
      if (counted) t.start();
      busy = false;
      layout(true); updateBar(); checkEnd();
      return true;
    }

    let lastW = 0;
    const relayout = () => { if (g && board.clientWidth !== lastW) { lastW = board.clientWidth; layout(true); } };
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(root); else window.addEventListener('resize', relayout);
    window.addEventListener('pagehide', () => { if (g && !busy) save(); });
    lastW = board.clientWidth;
    if (!restore()) newGame();
  }

  FOP.patience = VARIANTS;
  FOP.register('freecell', (root, opts) => patience(root, opts, VARIANTS.freecell, 'freecell'));
  FOP.register('spider', (root, opts) => patience(root, opts, VARIANTS.spider, 'spider'));
})();
