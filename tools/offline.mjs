// One self-contained page per tool, for use without a server or a connection. Keep the results in one folder with forge-offline.js, then they link to each other.
//   node tools/offline.mjs forge OUT.html                 the suite; print files stay locked, no collections inside
//   node tools/offline.mjs forge OUT.html --open DIR      its owner's copy without passwords. DIR holds plain data (gallery.base.json, chunks/, print.js, words.js, workshop.js): never commit DIR or OUT
//   node tools/offline.mjs box OUT.html                   the Box Maker
//   node tools/offline.mjs classic OUT.html               Forge Classic, for an old iPad that gets its pages from a computer on the same Wi-Fi
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { page, boxPage, classicPage, dataFiles } from './build.mjs';
const [what, out, opt, dir] = process.argv.slice(2), ROOT = path.resolve(new URL('..', import.meta.url).pathname); if (!out) { console.error('usage: node tools/offline.mjs forge|box|classic OUT.html [--open DIR]'); process.exit(1); }
const put = f => Object.entries(f).map(([k, b]) => `<script type="text/plain" id="file:${k}">${b.toString('base64')}</script>`).join('\n'), js = o => JSON.stringify(o).replace(/</g, '\\u003c'); let html;
if (what === 'box') html = boxPage({ inline: true, flags: 'window.BOX_ALONE=1;' });
else if (what === 'classic') html = classicPage({ inline: true });
else if (opt !== '--open') { const files = { 'print.enc': fs.readFileSync(path.join(ROOT, 'print.enc')), 'words.enc': fs.readFileSync(path.join(ROOT, 'words.enc')), 'workshop.enc': fs.readFileSync(path.join(ROOT, 'workshop.enc')), ...dataFiles() }; html = page({ inline: true, flags: `window.FORGE_FILES=${js(Object.fromEntries(Object.keys(files).map(k => [k, 1])))};window.FORGE_LEAN=1;`, data: put(files) }); }
else {
  const gz = b => zlib.gzipSync(b, { level: 9 }), G = JSON.parse(fs.readFileSync(path.join(dir, 'gallery.base.json'), 'utf8')), files = {}; G.chunks = G.chunks.filter(c => c.a); G.sculpts = [];      // the newest version of every collection; earlier ones and the 3D models are in the archive files
  const has = new Set([...G.models.map(m => m.s), ...G.chunks.map(c => c.s)]); G.sets = G.sets.filter(s => has.has(s.k)); files['gallery.enc'] = gz(JSON.stringify(G)); for (const c of G.chunks) files[c.f] = gz(fs.readFileSync(path.join(dir, 'chunks', c.id + '.json'))); if (fs.existsSync(path.join(dir, 'chunks', 'arms.json'))) files['gal/arms.enc'] = gz(fs.readFileSync(path.join(dir, 'chunks', 'arms.json'))); files['print.enc'] = gz(fs.readFileSync(path.join(dir, 'print.js'))); files['words.enc'] = gz(fs.readFileSync(path.join(dir, 'words.js'))); files['workshop.enc'] = gz(fs.readFileSync(path.join(dir, 'workshop.js'))); if (fs.existsSync(path.join(dir, 'letter.html'))) files['letter.enc'] = gz(fs.readFileSync(path.join(dir, 'letter.html'))); Object.assign(files, dataFiles());
  html = page({ inline: true, flags: `window.FORGE_FILES=${js(Object.fromEntries(Object.keys(files).map(k => [k, 1])))};window.FORGE_OPEN=1;`, data: put(files) });
}
fs.writeFileSync(out, html); console.log(out, (html.length / 1e6).toFixed(1) + ' MB');
