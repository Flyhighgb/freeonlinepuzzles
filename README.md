# freeonlinepuzzles.co.uk

Static puzzle site. No framework, no dependencies, Node 18+ to build.

- `src/pages.js`   every page (path, title, meta description, h1, intro, puzzle engine + options). Add a keyword page here.
- `src/build.js`   builds HTML, breadcrumbs, JSON-LD, sitemap.xml, robots.txt, 404.
- `src/assets/js/` one file per original puzzle engine + `core.js` (seeded daily puzzles, timer, storage).
- `src/assets/css/site.css`

Build:
    node src/build.js             # -> dist/   (production, clean URLs, upload this folder)
    node src/build.js --preview   # -> preview/ (relative links, open preview/index.html locally)
    node src/build.js --ads       # show ad slots (off by default until ads and a cookie banner are set up)

Ads: each `<div class="ad" data-ad-slot="...">` reserves fixed space (no layout shift).
Swap in AdSense/network tags there once approved; a consent banner (CMP) is required for UK/EEA visitors first.

## Hosting: Cloudflare Pages
- Build command: `node src/build.js`
- Build output directory: `dist`
- Node version: 18 or later (set env var `NODE_VERSION=20` if needed)
- Custom domain: add `freeonlinepuzzles.co.uk` and `www.freeonlinepuzzles.co.uk`, redirect www to the bare domain.
- `dist/404.html` is served for unknown URLs automatically.
