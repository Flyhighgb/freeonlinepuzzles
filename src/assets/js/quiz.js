/* Multiple-choice quiz. Questions come from a JSON block on the page, so the same list is readable by people and search engines. */
(function () {
  'use strict';
  const { shuffle, h, markDone, store } = FOP;

  FOP.register('quiz', function (root, opts) {
    const src = document.getElementById('quiz-data');
    const bank = src ? JSON.parse(src.textContent) : [];
    const per = opts.count || 10;
    let qs, i, score, answered;
    const r = Math.random;
    const head = h('div', { class: 'bar' });
    const body = h('div', { class: 'qz' });
    root.append(head, body);

    function start(round) {
      const pool = round ? bank.filter(q => q[0] === round) : bank;
      qs = shuffle(pool.slice(), r).slice(0, per);
      i = 0; score = 0; show();
    }
    function show() {
      answered = false;
      head.textContent = '';
      head.append(h('span', { class: 'tag', text: 'Question ' + (i + 1) + ' of ' + qs.length }), h('span', { class: 'muted', text: 'Score: ' + score }));
      const [round, q, a, wrong] = qs[i];
      const opts2 = shuffle([a].concat(wrong), r);
      const fb = h('p', { class: 'qz-fb', 'aria-live': 'polite' });
      const next = h('button', { class: 'btn primary', text: i + 1 < qs.length ? 'Next question' : 'See my score', hidden: true, onclick: () => { i++; i < qs.length ? show() : end(); } });
      body.textContent = '';
      body.append(h('p', { class: 'muted small', text: round }), h('h3', { class: 'qz-q', text: q }));
      const grid = h('div', { class: 'qz-opts' });
      opts2.forEach(o => grid.append(h('button', { class: 'qz-o', text: o, onclick: e => {
        if (answered) return;
        answered = true;
        const right = o === a;
        if (right) score++;
        grid.querySelectorAll('button').forEach(b => { if (b.textContent === a) b.classList.add('right'); });
        if (!right) e.currentTarget.classList.add('wrong');
        fb.textContent = right ? 'Correct!' : 'Not quite. The answer is ' + a + '.';
        next.hidden = false; next.focus();
        head.lastChild.textContent = 'Score: ' + score;
      } })));
      body.append(grid, fb, next);
    }
    function end() {
      markDone('quiz-' + (opts.bank || 'quiz'), true);
      const best = Math.max(score, store.get('quizbest:' + opts.bank, 0));
      store.set('quizbest:' + opts.bank, best);
      head.textContent = '';
      head.append(h('span', { class: 'tag', text: 'Finished' }));
      body.textContent = '';
      const rounds = [...new Set(bank.map(q => q[0]))];
      body.append(
        h('h3', { class: 'qz-q', text: 'You scored ' + score + ' out of ' + qs.length }),
        h('p', { class: 'muted', text: score === qs.length ? 'A perfect score. Impressive!' : score >= qs.length * 0.7 ? 'Great effort!' : 'Have another go: the questions change every time.' }),
        h('p', { class: 'muted small', text: 'Your best: ' + best }),
        FOP.bar([h('button', { class: 'btn primary', text: 'Play 10 more', onclick: () => start() })].concat(rounds.map(rd => h('button', { class: 'btn', text: rd + ' round', onclick: () => start(rd) }))))
      );
    }
    start();
  });
})();
