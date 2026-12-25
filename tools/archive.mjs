// Builds the archive page for one family: node tools/archive.mjs CONFIG.json OUT.html
// CONFIG: {"title": "…", "search": "what the page is, in two to four sentences", "fams": [{"t": "name", "self": true} or {"t": "name", "u": "address"}, …]}
// The page reads data.json and the packs beside it (window.ARC mode "artifact"); archive_add.py offline turns the same page into files that carry everything.
import fs from 'node:fs';
import { archivePage } from './build.mjs';
const [cfg, out] = process.argv.slice(2); if (!out) { console.error('usage: node tools/archive.mjs CONFIG.json OUT.html'); process.exit(1); }
const C = JSON.parse(fs.readFileSync(cfg, 'utf8')), esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const html = archivePage({ mode: 'artifact', title: esc(C.title), head: C.search ? `<meta name="claude:search" content="${esc(C.search)}">` : '', arc: { fams: C.fams } });
fs.writeFileSync(out, html); console.log(out, (html.length / 1e3).toFixed(0) + ' KB');
