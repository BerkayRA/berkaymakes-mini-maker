// Builds the app from src/:   node tools/build.mjs   -> index.html, box/, archive/index.html, sw.js      (single offline files: tools/offline.mjs)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const ROOT = path.resolve(new URL('..', import.meta.url).pathname), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const req = createRequire(process.env.FORGE_NODE || path.join(ROOT, 'x.js')); let esbuild = null; try { esbuild = req('esbuild'); } catch (e) { console.warn('esbuild not found: the page is built without shrinking (npm i esbuild, or set FORGE_NODE)'); }
export const VERSION = process.env.FORGE_VERSION || new Date().toISOString().slice(0, 10).replace(/-/g, '.');
const FONTS = [['Germania One', 'germania-one', 400], ['Alegreya', 'alegreya', '400 900'], ['Grenze Gotisch', 'grenze-gotisch', '100 900'], ['IBM Plex Mono', 'ibm-plex-mono', 500]];
export const fontCSS = (inline, base = '', only) => FONTS.filter(f => !only || only.includes(f[1])).map(([n, f, w]) => `@font-face{font-family:"${n}";src:url(${inline ? 'data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, 'fonts', f + '.woff2')).toString('base64') : base + 'fonts/' + f + '.woff2'}) format("woff2");font-weight:${w};font-display:swap}`).join('\n');
const ICONS = JSON.parse(rd('src/icons.json'));
export const sprite = names => `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${Object.entries(ICONS).filter(([k]) => !names || names.includes(k)).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v.replace(/'/g, '"')}</symbol>`).join('')}</svg>`;
export const icons = html => html.replace(/\{\{i:(\w+)( [\w ]+)?\}\}/g, (_, n, c) => { if (!ICONS[n]) throw new Error('no icon ' + n); return `<svg class="ic${c || ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`; });
export const shrinkJS = src => esbuild ? esbuild.transformSync(src, { target: 'safari14', minifyWhitespace: true, minifySyntax: false, minifyIdentifiers: false, legalComments: 'none', charset: 'utf8' }).code : src;
export const shrinkCSS = src => esbuild ? esbuild.transformSync(src, { loader: 'css', target: 'safari14', minify: true }).code : src;
export function tr() { const o = {}; for (const f of fs.readdirSync(path.join(ROOT, 'src/i18n')).filter(f => f.endsWith('.json')).sort((a, b) => a.length - b.length)) Object.assign(o, JSON.parse(rd('src/i18n/' + f))); return o; }
const ring = (all = true) => { const r = JSON.parse(rd('src/keyring.json')); if (!all) { delete r.c; } else if (r.c) delete r.c.last; return JSON.stringify(r); };
const BESIDE = '<script src="forge-offline.js"></script>\n';      // names the other offline files when they lie in the same folder; fine when it is missing
const OLD = /<!--OLD-->(.*?)<!--\/OLD-->/;      // browsers before Safari 14 cannot read the first of these two scripts and go to classic/
const once = (s, a, b) => { if (!s.includes(a)) throw new Error('missing ' + a); return s.split(a).join(b); };
export function page({ inline = false, flags = '', data = '' } = {}) {
  const js = fs.readdirSync(path.join(ROOT, 'src/js')).filter(f => f.endsWith('.js')).sort().map(f => rd('src/js/' + f)).join('\n');
  let app = once(js, '__TR__', JSON.stringify(tr())); app = once(app, '__LOCK__', ring()); app = once(app, '/*BOXLAYOUT*/null', '(() => {\n' + rd('src/box/layout.js') + '\nreturn {planBoxes, setParams, blockLabel, linePieces, anySizes, PLAY};\n})()');      // the Box Maker's layout, so that the booklet of a set shows its box as it will be app = once(app, "'__VERSION__'", JSON.stringify(VERSION));
  app = shrinkJS('{\n' + app + '\n}').replace(/<\/script/g, '<\\/script');
  const css = ['forge.css', 'shell.css', 'views.css', ...fs.readdirSync(path.join(ROOT, 'src/css')).filter(f => /^tool-/.test(f)).sort()].map(f => rd('src/css/' + f)).join('\n');
  const order = ['home', 'draw', 'mini', 'gallery', 'plates', 'terrain', 'showcase', 'cards', 'workshop', 'settings'], views = order.filter(v => fs.existsSync(path.join(ROOT, 'src/views', v + '.html'))).map(v => rd('src/views/' + v + '.html')).join('\n');
  let h = rd('src/page.html').replace(OLD, inline ? '' : '$1');
  h = once(h, '<!--HEADLINKS-->', inline ? `<link rel="icon" href="data:image/png;base64,${fs.readFileSync(path.join(ROOT, 'favicon.png')).toString('base64')}">` : '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="favicon.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<link rel="preload" href="fonts/alegreya.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="fonts/germania-one.woff2" as="font" type="font/woff2" crossorigin>');
  h = once(h, '/*FONTS*/', fontCSS(inline)); h = once(h, '/*CSS*/', shrinkCSS(css)); h = once(h, '<!--SPRITE-->', sprite()); h = once(h, '<!--VIEWS-->', views); h = once(h, '<!--DIALOGS-->', rd('src/views/dialogs.html'));
  h = once(h, '<!--RAIL-->', ['plates', 'terrain', 'showcase', 'cards', 'workshop'].filter(v => views.includes(`data-view="${v}"`)).map(v => `<a href="#${v}" data-go="${v}">{{i:${v}}}<span>${{ plates: 'Plates', terrain: 'Terrain', showcase: 'Showcase', cards: 'Cards', workshop: 'Workshop' }[v]}</span></a>`).join('\n    '));
  h = icons(h); h = once(h, '/*FACE*/', rd('src/brand/face.path').trim());
  h = once(h, '<!--LIBS-->', (inline ? `${BESIDE}<script>${rd('three.min.js').replace(/<\/script/g, '<\\/script')}</script>` : '<script src="three.min.js"></script>') + (flags ? `\n<script>${flags}</script>` : ''));
  h = once(h, '<!--DATA-->', data); const i = h.indexOf('/*APP*/'); return h.slice(0, i) + app + h.slice(i + 7);
}
/* ---- the Box Maker: its own page (box/) in the same shell, and the geometry engine that runs beside it ---- */
const between = (f, a, b) => { const s = rd(f), i = a ? s.indexOf(a) : 0, j = b ? s.indexOf(b, i) : s.length; if (i < 0 || j < 0) throw new Error(f + ': missing marker'); return s.slice(i, j); };
export function boxEngine() {
  const mod = (f, name) => esbuild.buildSync({ entryPoints: [path.join(ROOT, 'src/box/vendor', f)], bundle: true, write: false, format: 'iife', globalName: name, external: ['module'], define: { 'import.meta.url': '"https://berkayra.github.io/"' }, minify: true, target: 'safari14', legalComments: 'none', charset: 'ascii' }).outputFiles[0].text;
  const own = ['layout.js', 'solid.js', 'readme.js', 'worker.js'].map(f => rd('src/box/' + f)).join('\n');
  return '/* Box Maker geometry engine by BerkayMakes. Includes manifold-3d 3.3.2 (Apache-2.0) and fflate (MIT). Built from src/box/. */\n(() => {\n' + mod('manifold.js', 'ManifoldModule') + mod('fflate.js', 'FFLATE') + rd('src/box/vendor/manifold-wasm.js') + rd('src/box/vendor/brand.js') + shrinkJS('{\n' + own + '\n}') + '\n})();\n';
}
export function boxPage({ inline = false, flags = '', data = '' } = {}) {
  const dict = Object.assign(tr(), JSON.parse(rd('src/box/tr.json'))), own = rd('src/box/layout.js') + ['app.js', 'view.js', 'start.js'].map(f => rd('src/box/' + f)).join('\n');
  const used = Object.fromEntries(Object.entries(dict).filter(([k]) => [JSON.stringify(k).slice(1, -1), k, k.replace(/'/g, "\\'"), k.replace(/&/g, '&amp;')].some(q => own.includes(q) || rd('src/box/page.html').includes(q) || rd('src/box/worker.js').includes(q) || rd('src/box/solid.js').includes(q)) || /^[a-z-]+$/.test(k) || PLAIN.has(k)));
  const shared = ["const $ = id => document.getElementById(id), root = document.documentElement;", "const esc = s => String(s).replace(/[&<>\"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;'}[c]));", "const status = t => { $('status').textContent = T(t); };", between('src/js/08-lock.js', 'const lsGet =', '\n'), between('src/js/08-lock.js', 'const lsSet =', '\n'), between('src/js/00-i18n.js', '', 'const STATIC ='), between('src/js/00-i18n.js', 'const ic =', null), between('src/js/05b-store.js', '', '/* My minis:'), between('src/js/07-zip.js', '/* raw inflate', 'async function gunzip'), between('src/js/09-save.js', '', '/* several files from one tap'), between('src/js/09b-shell.js', 'function toast(', '/* ask({title')].join('\n');
  const app = shrinkJS('{\n' + once(shared, '__TR__', JSON.stringify(used)) + '\n' + own + '\n}').replace(/<\/script/g, '<\\/script');
  let h = rd('src/box/page.html').replace(OLD, inline ? '' : '$1');
  h = once(h, '<!--HEADLINKS-->', inline ? `<link rel="icon" href="data:image/png;base64,${fs.readFileSync(path.join(ROOT, 'favicon.png')).toString('base64')}">` : '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="../favicon.png">\n<link rel="apple-touch-icon" href="../apple-touch-icon.png">');
  h = once(h, '/*FONTS*/', fontCSS(inline, '../')); h = once(h, '/*CSS*/', shrinkCSS(['src/css/forge.css', 'src/css/shell.css', 'src/css/views.css', 'src/box/box.css'].map(rd).join('\n'))); h = once(h, '<!--SPRITE-->', sprite([...new Set([...h.matchAll(/\{\{i:(\w+)/g)].map(m => m[1]).concat('plates', 'terrain', 'showcase', 'cards', 'workshop', 'x', 'minus', 'plus', 'trash', 'copy', 'check'))]));
  h = once(h, '<!--RAIL-->', ['plates', 'terrain', 'showcase', 'cards', 'workshop'].map(v => `<a href="../#${v}">{{i:${v}}}<span data-t>${v[0].toUpperCase() + v.slice(1)}</span></a>`).join('\n    ')); h = icons(h); h = once(h, '/*FACE*/', rd('src/brand/face.path').trim());
  h = once(h, '<!--LIBS-->', (inline ? `${BESIDE}<script>${rd('three.min.js').replace(/<\/script/g, '<\\/script')}</script>\n<script type="text/plain" id="engineSrc">${boxEngine().replace(/<\/script/g, '<\\/script')}</script>` : '<script src="../three.min.js"></script>') + (flags ? `\n<script>${flags}</script>` : ''));
  h = once(h, '<!--DATA-->', data); const i = h.indexOf('/*APP*/'); return h.slice(0, i) + app + h.slice(i + 7);
}
const PLAIN = new Set(['Archive', 'Modern dragons', 'Vintage dragons', 'Class and race heroes', 'Creatures and everything else', 'Lid open', 'Lid closed', 'Plates', 'Terrain', 'Showcase', 'Cards', 'Workshop', 'Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan', 'Contents', 'Bases', 'Size', 'Lid', 'Art', 'Stacking', 'Fit', 'Files', 'Black', 'White', 'Silver', 'Yellow', 'Green', 'Dark green', 'Gold', 'Blue', 'Brown', 'Violet', 'Red', 'Skin']);

/* ---- the Archive: one page for three places. forge = archive/ in the suite (locked files), artifact = a family's page on claude.ai, offline = one file with everything inside ----
   arc: what the page finds in window.ARC (see src/archive/app.js); head: extra tags; title: the page's title */
export function archivePage({ mode = 'forge', arc = {}, title = 'Mini Archive', head = '', flags = '', data = '' } = {}) {
  const inline = mode !== 'forge', L = 'src/js/08-lock.js', own = ['app.js', 'start.js'].map(f => rd('src/archive/' + f)).join('\n'), dict = Object.assign(tr(), JSON.parse(rd('src/archive/tr.json'))), html = rd('src/archive/page.html');
  const shared = ["const $ = id => document.getElementById(id), root = document.documentElement;", "const esc = s => String(s).replace(/[&<>\"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;'}[c]));", "const status = t => { $('status').textContent = T(t); };", between('src/js/00-i18n.js', '', 'const STATIC ='), between('src/js/00-i18n.js', 'const ic =', null), between('src/js/09b-shell.js', 'function toast(', '/* ask({title'),
    between('src/js/07b-qr.js', 'function deflateSmall', 'const QR_E'), between('src/js/15-gallery.js', 'const galB64 =', '\n'), between('src/js/15-gallery.js', 'const galUnB64 =', '\n'), between('src/js/14b-doc.js', 'const LINK_BASE =', 'function linkRead'), between('src/js/14b-doc.js', 'async function linkFor', 'function openHash'),
    mode === 'forge' ? once(between(L, '', 'function lockForget'), '__LOCK__', ring(false)) + between(L, '/* an encrypted file of the app', '/* ---------- print files') + between('src/js/07-zip.js', '/* raw inflate', 'async function gzip') : between(L, 'const lsGet =', 'const lockReady'), between('src/js/09-save.js', '', '/* several files from one tap')].join('\n');
  const all = shared + own + html + rd('src/views/dialogs.html'), used = Object.fromEntries(Object.entries(dict).filter(([k]) => PLAIN.has(k) || [k, JSON.stringify(k).slice(1, -1), k.replace(/'/g, "\\'"), k.replace(/&/g, '&amp;')].some(q => all.includes("'" + q + "'") || all.includes('"' + q + '"') || all.includes('>' + q + '<'))));
  const app = shrinkJS('{\n' + once(shared, '__TR__', JSON.stringify(used)) + '\n' + own + '\n}').replace(/<\/script/g, '<\\/script'), icon = fs.readFileSync(path.join(ROOT, 'favicon.png')).toString('base64');
  let h = once(html, '<!--TITLE-->', title); h = once(h, '<!--OLD-->', mode === 'forge' ? OLD.exec(rd('src/box/page.html'))[1] : ''); h = once(h, '<!--META-->', head); h = once(h, '<!--THEME-->', mode === 'artifact' ? '' : ' data-theme="dark"'); h = once(h, '<!--FIT-->', mode === 'artifact' ? '' : ', viewport-fit=cover'); h = once(h, '/*OWNTHEME*/', mode === 'artifact' ? '' : "try { t = localStorage.getItem('forge-theme') || 'dark'; } catch (e) {}");
  h = once(h, '<!--HEADLINKS-->', inline ? `<link rel="icon" href="data:image/png;base64,${icon}">` : '<link rel="manifest" href="../manifest.webmanifest">\n<link rel="icon" href="../favicon.png">\n<link rel="apple-touch-icon" href="../apple-touch-icon.png">');
  h = once(h, '/*FONTS*/', fontCSS(inline, '../', ['germania-one', 'alegreya', 'ibm-plex-mono'])); h = once(h, '/*CSS*/', shrinkCSS(['src/css/forge.css', 'src/css/shell.css', 'src/css/views.css', 'src/archive/archive.css'].map(rd).join('\n')));
  const lock = rd('src/views/dialogs.html'); h = once(h, '<!--LOCK-->', mode === 'forge' ? lock.slice(0, lock.indexOf('<div class="veil" id="edHelp"')).trim() : '');
  h = once(h, '<!--RAIL-->', RAILV.map(v => `<a href="../#${v}">{{i:${v}}}<span data-t>${v[0].toUpperCase() + v.slice(1)}</span></a>`).join('\n    '));
  h = once(h, '<!--SPRITE-->', sprite([...new Set([...h.matchAll(/\{\{i:(\w+)/g), ...own.matchAll(/\bic\('(\w+)'/g)].map(m => m[1]).concat('cloud', 'check'))])); h = icons(h); h = once(h, '/*FACE*/', rd('src/brand/face.path').trim());
  h = once(h, '<!--LIBS-->', `<script type="text/plain" id="workSrc">${(rd('src/archive/vendor/fzstd.js') + '\n' + rd('src/archive/vendor/fflate.js') + '\n' + shrinkJS(rd('src/archive/worker.js'))).replace(/<\/script/g, '<\\/script')}</script>\n<script>window.ARC=${JSON.stringify(Object.assign({ mode }, arc)).replace(/</g, '\\u003c')};${flags}</script>`);
  h = once(h, '<!--DATA-->', data); const i = h.indexOf('/*APP*/'); return h.slice(0, i) + app + h.slice(i + 7);
}
/* ---- Forge Classic: classic/, a small drawing board for Safari 9 (old iPads). ES5 through TypeScript, fonts as WOFF, offline through an application cache ---- */
export function classicPage({ inline = false } = {}) {
  let ts = null; try { ts = req('typescript'); } catch (e) { console.warn('typescript not found: classic/ is left as it is (npm i typescript@5)'); return null; }
  const D = 'src/js/14b-doc.js', shared = [between('src/js/07-zip.js', '/* raw inflate', 'async function gunzip'), rd('src/js/07b-qr.js'), between(D, 'const LINK_BASE =', 'const b64u ='), between(D, 'function linkBytes', 'async function linkFor')].join('\n');
  const es5 = s => ts.transpileModule(s, { compilerOptions: { target: ts.ScriptTarget.ES5, module: ts.ModuleKind.None, removeComments: true } }).outputText, js = rd('src/classic/polyfill.js') + es5('(function () {\n' + shared + '\n' + rd('src/classic/app.js') + '\n})();');
  const left = /=>|`|\b(?:let|const|class|async|await)\s+[\w{[]/.exec(js.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/(?![*/\s])(?:[^/\\\n[]|\\.|\[(?:[^\]\\]|\\.)*\])+\/[gimuy]*/g, '""')); if (left) throw new Error('classic: not ES5: ' + js.slice(left.index, left.index + 80));
  const font = (n, f, w) => `@font-face{font-family:${n};src:url(${inline ? 'data:application/font-woff;base64,' + fs.readFileSync(path.join(ROOT, 'fonts', f)).toString('base64') : '../fonts/' + f}) format("woff");font-weight:${w}}`;
  let h = once(rd('src/classic/page.html'), '/*FONTS*/', [font('AlegreyaC', 'classic-alegreya-regular.woff', 400), font('AlegreyaC', 'classic-alegreya-bold.woff', '600 700'.split(' ')[0]), font('GermaniaC', 'classic-germania-one.woff', 400)].join('\n')); h = once(h, '/*CSS*/', rd('src/classic/classic.css')); h = once(h, '/*FACE*/', rd('src/brand/face.path').trim());
  h = once(h, '<!--MANIFEST-->', inline ? '' : ' manifest="classic.appcache"'); h = once(h, '<!--HOME-->', inline ? '#' : '../'); h = once(h, '<!--HEADLINKS-->', inline ? '' : '<link rel="icon" href="../favicon.png">\n<link rel="apple-touch-icon" href="../apple-touch-icon.png">');
  const i = h.indexOf('/*APP*/'); return h.slice(0, i) + js.replace(/<\/script/g, '<\\/script') + h.slice(i + 7);
}
const RAILV = ['plates', 'terrain', 'showcase', 'cards', 'workshop'];
const encs = dir => fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.enc')).map(f => dir + '/' + f) : [];
export const partFiles = () => ['print.enc', 'gallery.enc', ...encs('gal')], archFiles = () => encs('archive');
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const parts = {}, tags = {}; for (const f of partFiles()) { const b = fs.readFileSync(path.join(ROOT, f)); tags[f] = crypto.createHash('sha256').update(b).digest('hex').slice(0, 10); parts[f] = [b.length, tags[f]]; }
  const aparts = {}; for (const f of archFiles()) { const b = fs.readFileSync(path.join(ROOT, f)); tags[f] = crypto.createHash('sha256').update(b).digest('hex').slice(0, 10); aparts[f.slice(8)] = [b.length, tags[f]]; }
  const html = page({ flags: 'window.FORGE_PARTS=' + JSON.stringify(parts) + ';window.FORGE_ARCHIVE=1' }); fs.writeFileSync(path.join(ROOT, 'index.html'), html);
  fs.writeFileSync(path.join(ROOT, 'box/engine.js'), boxEngine()); const box = boxPage(); fs.writeFileSync(path.join(ROOT, 'box/index.html'), box);
  const arc = archivePage({ flags: 'window.FORGE_PARTS=' + JSON.stringify(aparts) }); fs.mkdirSync(path.join(ROOT, 'archive'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'archive/index.html'), arc);
  const old = classicPage(); if (old) { fs.mkdirSync(path.join(ROOT, 'classic'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'classic/index.html'), old); const cf = ['../fonts/classic-alegreya-regular.woff', '../fonts/classic-alegreya-bold.woff', '../fonts/classic-germania-one.woff', '../apple-touch-icon.png', '../favicon.png']; fs.writeFileSync(path.join(ROOT, 'classic/classic.appcache'), `CACHE MANIFEST\n# ${VERSION} ${crypto.createHash('sha256').update(old).digest('hex').slice(0, 10)}\nCACHE:\nindex.html\n${cf.join('\n')}\nNETWORK:\n*\n`); }
  const shell = ['./', 'index.html', 'box/index.html', 'box/engine.js', 'box/manifest.webmanifest', 'archive/index.html', 'three.min.js', 'manifest.webmanifest', ...FONTS.map(f => `fonts/${f[1]}.woff2`), 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'favicon.png'];
  const hash = crypto.createHash('sha256'); for (const f of shell.slice(1)) hash.update(fs.readFileSync(path.join(ROOT, f)));
  fs.writeFileSync(path.join(ROOT, 'sw.js'), rd('src/sw.js').replace("'__VERSION__'", JSON.stringify('forge-' + VERSION + '-' + hash.digest('hex').slice(0, 8))).replace('__SHELL__', JSON.stringify(shell)).replace('__KEEP__', JSON.stringify(['print.enc'])).replace('__PARTS__', JSON.stringify(tags)));
  console.log('index.html', (html.length / 1e3).toFixed(0) + ' KB', 'box', (box.length / 1e3).toFixed(0) + ' KB', 'archive', (arc.length / 1e3).toFixed(0) + ' KB', 'classic', old ? (old.length / 1e3).toFixed(0) + ' KB' : '-', 'version', VERSION, 'parts', Object.keys(tags).length);
}
