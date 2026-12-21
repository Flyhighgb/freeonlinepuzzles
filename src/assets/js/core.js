/* Free Online Puzzles: shared helpers used by every puzzle. No dependencies. */
(function () {
  'use strict';

  // Small, fast seeded random generator so daily puzzles are the same for everyone.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function prettyDate(d) {
    d = d || new Date();
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function shuffle(arr, r) {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }

  // Storage that never throws (private browsing, sandboxed frames).
  const store = {
    get(k, d) { try { const v = localStorage.getItem('fop:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('fop:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };

  function h(tag, attrs, kids) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(c => n.append(c));
    return n;
  }

  function fmtTime(s) {
    const m = Math.floor(s / 60), r = s % 60;
    return (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(r).padStart(2, '0');
  }

  // Timer that pauses when the tab is hidden.
  function timer(el) {
    let secs = 0, id = null, running = false;
    const draw = () => { if (el) el.textContent = fmtTime(secs); };
    const tick = () => { secs++; draw(); };
    const api = {
      start() { if (!running) { running = true; id = setInterval(tick, 1000); } },
      stop() { running = false; clearInterval(id); },
      reset() { api.stop(); secs = 0; draw(); },
      set(v) { secs = v; draw(); },
      get secs() { return secs; }
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && running) { clearInterval(id); }
      else if (!document.hidden && running) { clearInterval(id); id = setInterval(tick, 1000); }
    });
    draw();
    return api;
  }

  // In-page dialog (browser alerts are blocked in many embeds and annoy players).
  function win(opts) {
    const wrap = h('div', { class: 'win', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'win-t' });
    const box = h('div', { class: 'win-box' }, [
      h('h2', { id: 'win-t', text: opts.title || 'Solved!' }),
      h('p', { text: opts.text || '' })
    ]);
    const row = h('div', { class: 'win-row' });
    (opts.buttons || []).forEach(b => row.append(h('button', {
      class: b.primary ? 'btn primary' : 'btn', text: b.label,
      onclick: () => { wrap.remove(); b.action && b.action(); }
    })));
    row.append(h('button', { class: 'btn', text: 'Close', onclick: () => wrap.remove() }));
    box.append(row);
    wrap.append(box);
    wrap.addEventListener('click', e => { if (e.target === wrap) wrap.remove(); });
    document.body.append(wrap);
    box.querySelector('button').focus();
  }

  function markDone(type, secs) {
    const key = 'done:' + today();
    const done = store.get(key, {});
    done[type] = secs || true;
    store.set(key, done);
    const best = store.get('best:' + type, null);
    if (secs && (!best || secs < best)) store.set('best:' + type, secs);
  }

  function bar(items) {
    return h('div', { class: 'bar' }, items);
  }

  // Each puzzle registers itself; the page mounts whichever one it names.
  const puzzles = {};
  window.FOP = { rng, hash, today, prettyDate, shuffle, store, h, fmtTime, timer, win, markDone, bar, puzzles,
    register(name, fn) { puzzles[name] = fn; } };

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-puzzle]').forEach(el => {
      const fn = puzzles[el.dataset.puzzle];
      if (!fn) return;
      const opts = JSON.parse(el.dataset.opts || '{}');
      if (opts.daily) opts.seed = hash(el.dataset.puzzle + ':' + today());
      el.textContent = '';
      fn(el, opts);
    });
    document.querySelectorAll('[data-today]').forEach(el => { el.textContent = prettyDate(); });
    const done = store.get('done:' + today(), {});
    document.querySelectorAll('[data-done]').forEach(el => { if (done[el.dataset.done]) el.classList.add('is-done'); });
    const navBtn = document.querySelector('.nav-toggle');
    if (navBtn) navBtn.addEventListener('click', () => {
      const open = document.body.classList.toggle('nav-open');
      navBtn.setAttribute('aria-expanded', open);
    });
  });
})();
