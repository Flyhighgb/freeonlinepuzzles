#!/usr/bin/env node
/*
 * Static site builder for freeonlinepuzzles.co.uk. No dependencies.
 *   node src/build.js            -> dist/     (production: clean URLs like /sudoku/)
 *   node src/build.js --preview  -> preview/  (relative links to index.html, for local file or preview hosting)
 *   add --ads to show the ad slots (off until an ad provider and cookie banner are set up).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { ENGINES, SECTIONS, PAGES, STATIC, QUIZZES } = require('./pages');

const PREVIEW = process.argv.includes('--preview');
const SHOW_ADS = process.argv.includes('--ads');
const SITE = { name: 'Free Online Puzzles', domain: 'https://freeonlinepuzzles.co.uk' };
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, PREVIEW ? 'preview' : 'dist');
// Scripts each engine needs, in load order.
const ENGINE_FILES = { sudoku: ['sudoku'], wordsearch: ['wordsearch'], crossword: ['crossword'], jigsaw: ['jigsaw'], nonogram: ['nonogram'], crowns: ['crowns'], binairo: ['binairo'], sliding: ['sliding'],
  quiz: ['quiz'], codeword: ['crossword', 'codeword'], printsheet: ['sudoku', 'wordsearch', 'crossword', 'printsheet'], solitaire: ['solitaire'], freecell: ['solitaire', 'patience'], spider: ['solitaire', 'patience'], mahjong: ['solitaire', 'mahjong'] };
// Extra stylesheets an engine needs, loaded only on its pages.
const ENGINE_CSS = { solitaire: ['solitaire'], freecell: ['solitaire'], spider: ['solitaire'], mahjong: ['solitaire', 'mahjong'] };

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byPath = Object.fromEntries(PAGES.concat(STATIC).map(p => [p.path, p]));

// Links: absolute clean URLs in production, relative index.html links in preview.
function link(from, to) {
  if (!PREVIEW) return to;
  const depth = from.split('/').filter(Boolean).length;
  return ('../'.repeat(depth) + to.replace(/^\//, '') + 'index.html') || 'index.html';
}
// Each asset URL carries a short hash of its contents, so browsers fetch new versions straight after a deploy.
const HASHES = {};
function version(file) {
  if (!HASHES[file]) HASHES[file] = require('crypto').createHash('sha1').update(fs.readFileSync(path.join(__dirname, 'assets', file))).digest('hex').slice(0, 8);
  return HASHES[file];
}
function asset(from, file) {
  const v = '?v=' + version(file);
  if (!PREVIEW) return '/assets/' + file + v;
  return '../'.repeat(from.split('/').filter(Boolean).length) + 'assets/' + file + v;
}
const sectionOf = p => '/' + p.split('/').filter(Boolean)[0] + '/';
const ad = (kind, slot) => SHOW_ADS ? `<div class="ad ad-${kind}" data-ad-slot="${slot}" data-label="Advertisement"></div>` : '';

const ICONS = {
  sudoku: '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="4" y="4" width="24" height="24" rx="3"/><path d="M12 4v24M20 4v24M4 12h24M4 20h24"/></svg>',
  wordsearch: '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="14" cy="14" r="8"/><path d="M20 20l7 7"/><path d="M11 17l3-7 3 7M12 15h4" stroke-width="1.8"/></svg>',
  crossword: '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 12h24v8H4zM12 4h8v24h-8z"/></svg>',
  jigsaw: '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M6 10h6a3 3 0 1 1 6 0h6v6a3 3 0 1 0 0 6v4H6v-6a3 3 0 1 0 0-6z"/></svg>',
  nonogram: '<svg viewBox="0 0 32 32" width="30" height="30"><g fill="currentColor"><rect x="6" y="6" width="6" height="6"/><rect x="20" y="6" width="6" height="6"/><rect x="13" y="13" width="6" height="6"/><rect x="6" y="20" width="6" height="6"/><rect x="13" y="20" width="6" height="6"/><rect x="20" y="20" width="6" height="6"/></g></svg>',
  crowns: '<svg viewBox="0 0 32 32" width="30" height="30"><path fill="currentColor" d="M5 24l-1-14 7 6 5-9 5 9 7-6-1 14z"/></svg>',
  binairo: '<svg viewBox="0 0 32 32" width="30" height="30"><circle cx="11" cy="16" r="6" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2.4" d="M25 10a6 6 0 1 0 0 12 7 7 0 0 1 0-12z"/></svg>',
  sliding: '<svg viewBox="0 0 32 32" width="30" height="30" fill="currentColor"><rect x="5" y="5" width="10" height="10" rx="2"/><rect x="17" y="5" width="10" height="10" rx="2"/><rect x="5" y="17" width="10" height="10" rx="2"/></svg>',
  quiz: '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M11 11a5 5 0 1 1 7 4.6c-1.3.6-2 1.6-2 3V20"/><circle cx="16" cy="25" r="1.2" fill="currentColor"/></svg>',
  codeword: '<svg viewBox="0 0 32 32" width="30" height="30"><g fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="4" width="11" height="11" rx="2"/><rect x="17" y="4" width="11" height="11" rx="2"/><rect x="4" y="17" width="11" height="11" rx="2"/></g><text x="7" y="13" font-size="8" font-weight="800" fill="currentColor" font-family="sans-serif">12</text><text x="20" y="13" font-size="8" font-weight="800" fill="currentColor" font-family="sans-serif">7</text><text x="8" y="26" font-size="9" font-weight="800" fill="currentColor" font-family="sans-serif">A</text></svg>',
  printsheet: '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M9 12V4h14v8M9 23H5V12h22v11h-4"/><rect x="9" y="19" width="14" height="9"/></svg>',
  solitaire: '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="4" y="7" width="14" height="20" rx="2" transform="rotate(-10 11 17)"/><rect x="14" y="5" width="14" height="20" rx="2"/><path fill="currentColor" stroke="none" d="M21 10c1.6 2.2 4 3.4 4 5.6a2 2 0 0 1-3.4 1.4l.6 2.4h-2.4l.6-2.4A2 2 0 0 1 17 15.6c0-2.2 2.4-3.4 4-5.6z"/></svg>',
  freecell: '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="7" height="10" rx="1"/><rect x="12.5" y="4" width="7" height="10" rx="1"/><rect x="22" y="4" width="7" height="10" rx="1"/><rect x="7" y="17" width="8" height="11" rx="1" fill="currentColor"/><rect x="17" y="17" width="8" height="11" rx="1"/></svg>',
  spider: '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="16" cy="13" r="3.5" fill="currentColor"/><ellipse cx="16" cy="20.5" rx="4.5" ry="5.5" fill="currentColor"/><path d="M12 17 5 12M12 20H4M12 23l-6 5M20 17l7-5M20 20h8M20 23l6 5M14 10l-2-5M18 10l2-5"/></svg>',
  mahjong: '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="7" y="4" width="15" height="20" rx="2"/><path d="M10 27h13a2 2 0 0 0 2-2V8"/><circle cx="14.5" cy="10" r="2" fill="currentColor"/><circle cx="14.5" cy="18" r="2" fill="currentColor"/><path d="M11 14h7"/></svg>',
  hub: '<svg viewBox="0 0 32 32" width="30" height="30" fill="currentColor"><circle cx="10" cy="10" r="4"/><circle cx="22" cy="10" r="4"/><circle cx="10" cy="22" r="4"/><circle cx="22" cy="22" r="4"/></svg>'
};
const LOGO = '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="1.5" y="1.5" width="27" height="27" fill="none" stroke="currentColor" stroke-width="2"/><path d="M1.5 10.5h27M1.5 19.5h27M10.5 1.5v27M19.5 1.5v27" stroke="currentColor" stroke-width="1"/><rect x="10.5" y="10.5" width="9" height="9" fill="currentColor"/><rect x="19.5" y="1.5" width="9" height="9" fill="currentColor"/><rect x="1.5" y="19.5" width="9" height="9" fill="currentColor"/></svg>';

// On-screen name: page titles keep "Free ... online" for search, but lists and cards use the plain name.
function nameOf(p) { const n = p.h1.replace(/^Free /, '').replace(/ online$/, ''); return n.charAt(0).toUpperCase() + n.slice(1); }
function engineOf(p) { return p.engine || (p.children && byPath[p.children[0]] && byPath[p.children[0]].engine) || 'hub'; }

function card(from, p, extra) {
  const icon = ICONS[engineOf(p)] || ICONS.hub;
  return `<a class="card" href="${link(from, p.path)}"${p.doneKey ? ` data-done="${p.doneKey}"` : ''}${extra || ''}><span class="ico">${icon}</span><h3>${esc(nameOf(p))}</h3><p>${esc(p.blurb || p.intro.split('. ')[0].replace(/\.$/, '') + '.')}</p></a>`;
}

function head(p) {
  const canonical = SITE.domain + p.path;
  const crumbs = breadcrumbs(p);
  const ld = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE.domain + c.path })) }];
  if (p.path === '/') ld.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: SITE.domain + '/' });
  if (p.engine) ld.push({ '@context': 'https://schema.org', '@type': 'WebApplication', name: p.h1, url: canonical, applicationCategory: 'GameApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' } });
  const faq = faqOf(p);
  if (faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
${PREVIEW ? '<meta name="claude:search" content="Preview of a free online puzzle website with playable sudoku, word search, crosswords, kriss kross, jigsaws, nonograms, crowns and binairo logic puzzles, plus daily puzzles. Bright cobalt blue and sunflower yellow design with ad space placeholders. Similar to a newspaper puzzle page or puzzle portal.">\n' : ''}<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${canonical}">
<meta name="theme-color" content="#faf7f0">
<link rel="icon" href="${asset(p.path, 'favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${asset(p.path, 'css/site.css')}">${(p.engine && ENGINE_CSS[p.engine] || []).map(f => `\n<link rel="stylesheet" href="${asset(p.path, 'css/' + f + '.css')}">`).join('')}
<script type="application/ld+json">${JSON.stringify(ld.length === 1 ? ld[0] : ld)}</script>
</head>
<body>
<header class="top"><div class="wrap">
<a class="logo" href="${link(p.path, '/')}">${LOGO}<span>Free Online Puzzles</span></a>
<button class="nav-toggle" aria-expanded="false" aria-controls="nav">Menu</button>
<nav class="nav" id="nav" aria-label="Puzzle sections">${SECTIONS.map(s => `<a href="${link(p.path, s.path)}"${s.cls ? ` class="${s.cls}"` : ''}${[s.path].concat(s.also || []).includes(sectionOf(p.path)) ? ' aria-current="page"' : ''}>${s.label}</a>`).join('')}</nav>
</div></header>
`;
}

function foot(p) {
  const groups = SECTIONS.filter(s => s.path !== '/daily/').map(s => {
    const kids = PAGES.filter(q => q.path !== s.path && [s.path].concat(s.also || []).includes(sectionOf(q.path))).slice(0, 6);
    return `<div><h4><a href="${link(p.path, s.path)}">${s.label}</a></h4><ul>${kids.map(q => `<li><a href="${link(p.path, q.path)}">${esc(nameOf(q))}</a></li>`).join('')}</ul></div>`;
  }).join('');
  const scripts = ['core'].concat(p.engine ? ENGINE_FILES[p.engine] : []).map(f => `<script src="${asset(p.path, 'js/' + f + '.js')}"></script>`).join('\n');
  return `<footer class="foot"><div class="wrap">
<div class="cols">${groups}</div>
<div class="legal">Made in the UK by Jim · © ${new Date().getFullYear()} freeonlinepuzzles.co.uk · <a href="${link(p.path, '/daily/')}">Daily puzzles</a> · <a href="${link(p.path, '/about/')}">About</a> · <a href="${link(p.path, '/privacy/')}">Privacy and cookies</a></div>
</div></footer>
${scripts}
</body>
</html>
`;
}

function breadcrumbs(p) {
  const out = [{ name: 'Home', path: '/' }];
  if (p.path === '/') return out;
  const sec = byPath[sectionOf(p.path)];
  if (sec && sec.path !== p.path) out.push({ name: sec.h1, path: sec.path });
  out.push({ name: p.h1, path: p.path });
  return out;
}
function crumbsHtml(p) {
  const c = breadcrumbs(p);
  return `<nav class="crumbs wrap" aria-label="Breadcrumb">${c.map((x, i) => i < c.length - 1 ? `<a href="${link(p.path, x.path)}">${esc(x.path === '/' ? x.name : nameOf(byPath[x.path]))}</a> › ` : `<span aria-current="page">${esc(x.name)}</span>`).join('')}</nav>`;
}
function faqOf(p) { return p.faq || (p.engine && ENGINES[p.engine].faq) || []; }

function puzzlePage(p) {
  const E = ENGINES[p.engine];
  const sec = sectionOf(p.path);
  const siblings = PAGES.filter(q => q.path !== p.path && sectionOf(q.path) === sec && q.engine);
  const related = siblings.length ? siblings : PAGES.filter(q => q.engine === p.engine && q.path !== p.path);
  const elsewhere = PAGES.filter(q => q.hub && q.path !== sec && q.path !== p.path).slice(0, 8);
  const bank = p.quizBank ? QUIZZES[p.quizBank] : null;
  const quizData = bank ? `<script type="application/json" id="quiz-data">${JSON.stringify(bank).replace(/</g, '\\u003c')}</script>` : '';
  const quizList = bank ? `<section class="band soft"><div class="wrap"><h2>All ${bank.length} questions and answers</h2><p>Tap a question to reveal the answer. Free to use for your own quiz.</p>${[...new Set(bank.map(q => q[0]))].map((rd, n) => `<div class="qa-round"><h3>Round ${n + 1}: ${esc(rd)}</h3><ol class="qa-list">${bank.filter(q => q[0] === rd).map(q => `<li><details><summary>${esc(q[1])}</summary><p>${esc(q[2])}</p></details></li>`).join('')}</ol></div>`).join('')}</div></section>` : '';
  const guide = p.guide ? `<section class="band soft"><div class="wrap"><h2>How to solve sudoku, step by step</h2><div class="grid">${p.guide.map(([h, t]) => `<div class="card"><h3>${esc(h)}</h3><p>${esc(t)}</p></div>`).join('')}</div></div></section>` : '';
  return head(p) + `<main>
${crumbsHtml(p)}
<div class="wrap page-head"><h1>${esc(p.h1)}</h1><p>${esc(p.intro)}</p></div>
<div class="wrap">${ad('leader', 'top-leaderboard')}</div>
<div class="wrap play">
<section class="game" data-puzzle="${p.engine}" data-opts='${esc(JSON.stringify(p.opts || {}))}' tabindex="-1" aria-label="${esc(p.h1)} game">
<p class="loading">Loading puzzle…</p><noscript>This puzzle needs JavaScript switched on.</noscript>
</section>${quizData}
<aside>${ad('rect', 'sidebar-top')}
<div class="side-box"><h3>More ${esc(sec === '/daily/' ? 'daily puzzles' : (byPath[sec] ? nameOf(byPath[sec]).toLowerCase() : E.name.toLowerCase()))}</h3><ul>${related.slice(0, 8).map(q => `<li><a href="${link(p.path, q.path)}">${esc(nameOf(q))}</a></li>`).join('')}</ul></div>
${ad('tall', 'sidebar-sticky')}</aside>
</div>
${guide}${quizList}
<section class="content wrap">
${ad('leader', 'below-puzzle')}
<div class="cols">
<div><h2>How to play ${esc(p.h1.replace(/^Free /, '').replace(/ online$/, '').toLowerCase())}</h2><ol>${E.howto.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
<div><h2>Tips</h2><ul>${E.tips.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
</div>
<h2>Questions</h2>
${faqOf(p).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
<h2 style="margin-top:28px">Try another puzzle</h2>
<div class="chips">${elsewhere.map(q => `<a href="${link(p.path, q.path)}">${esc(nameOf(q))}</a>`).join('')}</div>
</section>
</main>
` + foot(p);
}

function hubPage(p) {
  const kids = p.children.map(c => byPath[c]).filter(Boolean);
  const dateLine = p.daily ? `<p class="muted"><strong data-today></strong></p>` : '';
  return head(p) + `<main>
${crumbsHtml(p)}
<div class="wrap page-head"><h1>${esc(p.h1)}</h1>${dateLine}<p>${esc(p.intro)}</p></div>
<div class="wrap">${ad('leader', 'top-leaderboard')}</div>
<section class="band"><div class="wrap"><div class="grid${p.daily ? ' daily-row' : ''}">${kids.map(k => card(p.path, k, ``)).join('')}</div></div></section>
<div class="wrap">${ad('leader', 'below-grid')}</div>
</main>
` + foot(p);
}

function staticPage(p) {
  return head(p) + `<main>${crumbsHtml(p)}<div class="wrap page-head"><h1>${esc(p.h1)}</h1></div><section class="content wrap">${p.body}</section></main>\n` + foot(p);
}

const HERO_ART = `<svg class="hero-art" viewBox="0 0 480 400" role="img" aria-label="A sudoku grid, a jigsaw piece and crossword squares">
<g transform="rotate(-6 170 180)"><rect x="40" y="40" width="260" height="260" rx="2" fill="#fff"/>
${[...Array(9)].map((_, i) => [...Array(9)].map((_, j) => { const v = [5, 3, 0, 0, 7, 0, 0, 0, 0, 6, 0, 0, 1, 9, 5, 0, 0, 0, 0, 9, 8, 0, 0, 0, 0, 6, 0, 8, 0, 0, 0, 6, 0, 0, 0, 3, 4, 0, 0, 8, 0, 3, 0, 0, 1, 7, 0, 0, 0, 2, 0, 0, 0, 6, 0, 6, 0, 0, 0, 0, 2, 8, 0, 0, 0, 0, 4, 1, 9, 0, 0, 5, 0, 0, 0, 0, 8, 0, 0, 7, 9][i * 9 + j]; return v ? `<text x="${58 + j * 27.5}" y="${66 + i * 27.5}" font-family="Georgia,serif" font-weight="800" font-size="17" fill="#1c1b19" text-anchor="middle">${v}</text>` : ''; }).join('')).join('')}
${[1, 2, 3, 4, 5, 6, 7, 8].map(k => `<path d="M${44 + k * 28.4} 44v252M44 ${44 + k * 28.4}h252" stroke="#1c1b19" stroke-width="${k % 3 === 0 ? 3 : 1}" opacity="${k % 3 === 0 ? 1 : .25}"/>`).join('')}
<rect x="44" y="44" width="252" height="252" fill="none" stroke="#1c1b19" stroke-width="3"/>
<rect x="130" y="130" width="28" height="28" fill="#e9b949" opacity=".8"/></g>
<g transform="translate(270 170) rotate(12)"><path d="M10 40h50a22 22 0 1 1 44 0h50v50a22 22 0 1 0 0 44v50H10v-50a22 22 0 1 1 0-44z" fill="#e9b949" stroke="#1c1b19" stroke-width="4"/><text x="82" y="140" font-family="Georgia,serif" font-size="44" fill="#1c1b19" text-anchor="middle">?</text></g>
<g transform="translate(300 20)">${['P', 'U', 'Z', 'Z', 'L', 'E'].map((c, i) => `<rect x="${i * 28}" y="0" width="26" height="26" rx="1" fill="#fff" stroke="#1c1b19" stroke-width="2"/><text x="${i * 28 + 13}" y="19" font-family="Georgia,serif" font-weight="800" font-size="16" fill="#b8432f" text-anchor="middle">${c}</text>`).join('')}
${['L', 'O', 'G', 'I', 'C'].map((c, i) => i === 0 ? '' : `<rect x="112" y="${i * 28}" width="26" height="26" rx="1" fill="#fff" stroke="#1c1b19" stroke-width="2"/><text x="125" y="${i * 28 + 19}" font-family="Georgia,serif" font-weight="800" font-size="16" fill="#1d3c6e" text-anchor="middle">${c}</text>`).join('')}</g>
</svg>`;

// Seasonal strip on the home page. Dates are MM-DD, or days from Easter Sunday. core.js shows the one that matches today.
const SEASONS = [
  { label: 'Christmas', from: '12-01', to: '12-26', links: ['/quiz/christmas-quiz-questions/', '/word-search/christmas/', '/jigsaw-puzzles/christmas/', '/printable/christmas-word-search/'] },
  { label: 'Burns Night, 25 January', from: '01-10', to: '01-25', links: ['/word-search/burns-night/'] },
  { label: 'Pancake Day', easter: [-56, -47], links: ['/word-search/pancake-day/'] },
  { label: 'Easter', easter: [-14, 1], links: ['/word-search/easter/'] },
  { label: 'Halloween', from: '10-15', to: '10-31', links: ['/word-search/halloween/'] },
  { label: 'Bonfire Night', from: '11-01', to: '11-05', links: ['/word-search/bonfire-night/'] },
  { label: 'Remembrance Sunday', from: '11-06', to: '11-14', links: ['/word-search/remembrance-day/'] }
];
function homePage() {
  const p = { path: '/', title: 'Free Online Puzzles: Sudoku, Crosswords, Word Search and Jigsaws', description: 'Free online puzzles for everyone: sudoku, crosswords, word searches, jigsaws and logic puzzles, plus new daily puzzles. No sign-up, play on any device.', h1: 'Free online puzzles', intro: '' };
  const daily = byPath['/daily/'].children.map(c => byPath[c]);
  const hubs = SECTIONS.filter(s => s.path !== '/daily/').map(s => byPath[s.path]);
  const games = ['/solitaire/', '/solitaire/spider/', '/solitaire/freecell/', '/games/mahjong/'].map(x => byPath[x]);
  const popular = ['/quiz/christmas-quiz-questions/', '/word-search/christmas/', '/crosswords/codeword/', '/printable/puzzle-book/', '/jigsaw-puzzles/christmas/', '/logic-puzzles/crowns/', '/crosswords/kriss-kross/', '/sudoku/6x6/', '/kids/4x4-sudoku/', '/seniors/large-print-word-search/', '/word-search/burns-night/', '/sudoku/expert/', '/logic-puzzles/nonogram/', '/jigsaw-puzzles/100-piece/', '/kids/ks2-word-search/'].map(x => byPath[x]);
  const faq = [['Are the puzzles really free?', 'Yes. Every puzzle is free, with no sign-up and nothing to download. There are no adverts yet either; if that changes they will be kept well away from the puzzles.'],
    ['Do I need to download anything?', 'No. Puzzles run in your web browser on phones, tablets and computers.'],
    ['Is there a new puzzle every day?', 'Yes. The daily puzzles page has a new sudoku, crossword, word search, jigsaw, crowns puzzle and solitaire deal every day, the same for everyone.'],
    ['Are the puzzles suitable for children?', 'Yes. The kids section has 4×4 sudoku, phonics, KS1 and KS2 word searches and easy jigsaws.']];
  p.faq = faq;
  return head(p) + `<main>
<section class="hero"><div class="wrap">
<div><p class="kicker" data-today></p><h1>Puzzles to play, and to print</h1>
<p>Sudoku, crosswords, codewords, word searches and jigsaws, free in your browser or printed out for the kitchen table. Six daily puzzles go up at midnight, and everyone gets the same ones.</p>
<a class="cta" href="${link('/', '/daily/')}">Today's puzzles</a><a class="cta ghost" href="${link('/', '/printable/puzzle-book/')}">Print a puzzle book</a></div>
${HERO_ART}
</div></section>
<div class="wrap"><aside class="season" hidden data-season='${esc(JSON.stringify(SEASONS.map(x => Object.assign({}, x, { links: x.links.map(u => [nameOf(byPath[u]), link('/', u)]) }))))}'></aside></div>
<section class="band"><div class="wrap">
<h2>Today's puzzles</h2>
<div class="grid daily-row">${daily.map(d => card('/', d)).join('')}</div>
</div></section>
<section class="band games-band"><div class="wrap">
<div class="band-head"><h2>Games</h2><a href="${link('/', '/games/')}">All games</a></div>
<div class="grid">${games.map(g => card('/', g)).join('')}</div>
</div></section>
<div class="wrap">${ad('leader', 'home-mid')}</div>
<section class="band soft"><div class="wrap">
<h2>Every kind of puzzle</h2>
<div class="grid">${hubs.map(hb => card('/', hb)).join('')}</div>
</div></section>
<section class="band"><div class="wrap">
<h2>Good ones to try</h2>
<div class="chips">${popular.map(q => `<a href="${link('/', q.path)}">${esc(nameOf(q))}</a>`).join('')}</div>
</div></section>
<section class="band"><div class="wrap"><div class="note">
<h2>A note from Jim</h2>
<p>I built this site because I wanted puzzles without the hoops: no sign-up, no app to install and no paywall halfway through a crossword. Everything here works on a phone, and most of it prints neatly on A4 if you would rather use a pencil.</p>
<p>Codewords and the printable puzzle book are the newest additions, and there is more on the way. If you spot a wrong clue or there is a puzzle you would like to see, have a look at the <a href="${link('/', '/about/')}">about page</a>.</p>
<p class="sig">Jim</p>
</div></div></section>
<section class="content wrap">
<h2>Questions</h2>
${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
</section>
</main>
` + foot(p);
}

function notFound() {
  const p = { path: '/404/', title: 'Page not found | Free Online Puzzles', description: 'Page not found.', h1: 'This page has gone missing', intro: '' };
  return head(p).replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"') + `<main><div class="wrap page-head" style="padding:40px 18px"><h1>This page has gone missing</h1><p>Like the last piece of a jigsaw. Try one of these instead:</p><div class="chips">${SECTIONS.map(s => `<a href="${link(p.path, s.path)}">${s.label}</a>`).join('')}</div></div></main>\n` + foot(p);
}

// ---------- Write everything ----------
function write(rel, html) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(__dirname, 'assets'), path.join(OUT, 'assets'), { recursive: true });
write('index.html', homePage());
for (const p of PAGES) write(p.path.slice(1) + 'index.html', p.children ? hubPage(p) : puzzlePage(p));
for (const p of STATIC) write(p.path.slice(1) + 'index.html', staticPage(p));
write('404.html', notFound());
const today = new Date().toISOString().slice(0, 10);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/'].concat(PAGES.map(p => p.path), STATIC.map(p => p.path)).map(u => `  <url><loc>${SITE.domain}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
// Cloudflare Pages headers: pages always revalidate, versioned assets can be cached for a year.
write('_headers', `/*\n  Cache-Control: public, max-age=0, must-revalidate\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE.domain}/sitemap.xml\n`);
console.log(`Built ${PAGES.length + STATIC.length + 1} pages into ${path.relative(ROOT, OUT)}/`);
