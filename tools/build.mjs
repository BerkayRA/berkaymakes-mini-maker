// Builds the app from src/.   node tools/build.mjs            -> index.html, sw.js
//   node tools/build.mjs --offline OUT.html [--open DIR]      -> one self-contained page (see build notes in src/README.md)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const ROOT = path.resolve(new URL('..', import.meta.url).pathname), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const req = createRequire(process.env.FORGE_NODE || path.join(ROOT, 'x.js')); let esbuild = null; try { esbuild = req('esbuild'); } catch (e) { console.warn('esbuild not found: the page is built without shrinking (npm i esbuild, or set FORGE_NODE)'); }
export const VERSION = process.env.FORGE_VERSION || new Date().toISOString().slice(0, 10).replace(/-/g, '.');
const FONTS = [['Germania One', 'germania-one', 400], ['Alegreya', 'alegreya', '400 900'], ['Grenze Gotisch', 'grenze-gotisch', '100 900'], ['IBM Plex Mono', 'ibm-plex-mono', 500]];
export const fontCSS = (inline, base = '') => FONTS.map(([n, f, w]) => `@font-face{font-family:"${n}";src:url(${inline ? 'data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, 'fonts', f + '.woff2')).toString('base64') : base + 'fonts/' + f + '.woff2'}) format("woff2");font-weight:${w};font-display:swap}`).join('\n');
const ICONS = JSON.parse(rd('src/icons.json'));
export const sprite = names => `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${Object.entries(ICONS).filter(([k]) => !names || names.includes(k)).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v.replace(/'/g, '"')}</symbol>`).join('')}</svg>`;
export const icons = html => html.replace(/\{\{i:(\w+)( [\w ]+)?\}\}/g, (_, n, c) => { if (!ICONS[n]) throw new Error('no icon ' + n); return `<svg class="ic${c || ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`; });
export const shrinkJS = src => esbuild ? esbuild.transformSync(src, { target: 'safari14', minifyWhitespace: true, minifySyntax: false, minifyIdentifiers: false, legalComments: 'none', charset: 'utf8' }).code : src;
export const shrinkCSS = src => esbuild ? esbuild.transformSync(src, { loader: 'css', target: 'safari14', minify: true }).code : src;
export function tr() { const o = {}; for (const f of fs.readdirSync(path.join(ROOT, 'src/i18n')).filter(f => f.endsWith('.json')).sort((a, b) => a.length - b.length)) Object.assign(o, JSON.parse(rd('src/i18n/' + f))); return o; }
const once = (s, a, b) => { if (!s.includes(a)) throw new Error('missing ' + a); return s.split(a).join(b); };
export function page({ inline = false, flags = '', data = '' } = {}) {
  const js = fs.readdirSync(path.join(ROOT, 'src/js')).filter(f => f.endsWith('.js')).sort().map(f => rd('src/js/' + f)).join('\n');
  let app = once(js, '__TR__', JSON.stringify(tr())); app = once(app, '__LOCK__', rd('src/keyring.json').trim()); app = once(app, "'__VERSION__'", JSON.stringify(VERSION));
  app = shrinkJS('{\n' + app + '\n}').replace(/<\/script/g, '<\\/script');
  const css = ['forge.css', 'shell.css', 'views.css', ...fs.readdirSync(path.join(ROOT, 'src/css')).filter(f => /^tool-/.test(f)).sort()].map(f => rd('src/css/' + f)).join('\n');
  const order = ['home', 'draw', 'mini', 'gallery', 'plates', 'showcase', 'cards', 'workshop', 'settings'], views = order.filter(v => fs.existsSync(path.join(ROOT, 'src/views', v + '.html'))).map(v => rd('src/views/' + v + '.html')).join('\n');
  let h = rd('src/page.html');
  h = once(h, '<!--HEADLINKS-->', inline ? `<link rel="icon" href="data:image/png;base64,${fs.readFileSync(path.join(ROOT, 'favicon.png')).toString('base64')}">` : '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="favicon.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<link rel="preload" href="fonts/alegreya.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="fonts/germania-one.woff2" as="font" type="font/woff2" crossorigin>');
  h = once(h, '/*FONTS*/', fontCSS(inline)); h = once(h, '/*CSS*/', shrinkCSS(css)); h = once(h, '<!--SPRITE-->', sprite()); h = once(h, '<!--VIEWS-->', views); h = once(h, '<!--DIALOGS-->', rd('src/views/dialogs.html'));
  h = once(h, '<!--RAIL-->', ['plates', 'showcase', 'cards', 'workshop'].filter(v => views.includes(`data-view="${v}"`)).map(v => `<a href="#${v}" data-go="${v}">{{i:${v}}}<span>${{ plates: 'Plates', showcase: 'Showcase', cards: 'Cards', workshop: 'Workshop' }[v]}</span></a>`).join('\n    '));
  h = icons(h); h = once(h, '/*FACE*/', rd('src/brand/face.path').trim());
  h = once(h, '<!--LIBS-->', (inline ? `<script>${rd('three.min.js').replace(/<\/script/g, '<\\/script')}</script>` : '<script src="three.min.js"></script>') + (flags ? `\n<script>${flags}</script>` : ''));
  h = once(h, '<!--DATA-->', data); const i = h.indexOf('/*APP*/'); return h.slice(0, i) + app + h.slice(i + 7);
}
export const partFiles = () => ['print.enc', 'gallery.enc', ...fs.readdirSync(path.join(ROOT, 'gal')).filter(f => f.endsWith('.enc')).map(f => 'gal/' + f)];
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const parts = {}, tags = {}; for (const f of partFiles()) { const b = fs.readFileSync(path.join(ROOT, f)); tags[f] = crypto.createHash('sha256').update(b).digest('hex').slice(0, 10); parts[f] = [b.length, tags[f]]; }
  const html = page({ flags: 'window.FORGE_PARTS=' + JSON.stringify(parts) }); fs.writeFileSync(path.join(ROOT, 'index.html'), html);
  const shell = ['./', 'index.html', 'three.min.js', 'manifest.webmanifest', ...FONTS.map(f => `fonts/${f[1]}.woff2`), 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'favicon.png'];
  const hash = crypto.createHash('sha256'); for (const f of shell.slice(1)) hash.update(fs.readFileSync(path.join(ROOT, f)));
  fs.writeFileSync(path.join(ROOT, 'sw.js'), rd('src/sw.js').replace("'__VERSION__'", JSON.stringify('forge-' + VERSION + '-' + hash.digest('hex').slice(0, 8))).replace('__SHELL__', JSON.stringify(shell)).replace('__KEEP__', JSON.stringify(['print.enc'])).replace('__PARTS__', JSON.stringify(tags)));
  console.log('index.html', (html.length / 1e3).toFixed(0) + ' KB', 'version', VERSION, 'parts', Object.keys(tags).length);
}
