/* ================= one mini, two views: the drawing and the print stay in step ================= */
let LINKED = false, syncSig = '', syncing = null;
/* what is on the drawing board: docId when it is one of My minis, from when it came out of the Gallery (15d-fixes.js: {id, c: its part, s: the sign of the drawing when it was opened or saved}), fix while it is being corrected. Another docId ends both */
{ let id = null; Object.defineProperty(E, 'docId', {enumerable:true, configurable:true, get:() => id, set(v) { id = v; E.from = null; E.fix = false; }}); } E.docId = null;
const fnv = (a, h = 0x811c9dc5) => { if (!a) return h ^ 77; for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 0x01000193); return h >>> 0; };
const drawSig = () => `${E.W}x${E.H}|${E.pal.join()}|${E.cls}|${fnv(E.pages.front)}|${E.pages.back ? fnv(E.pages.back) : ''}`;
const SETK = ['size', 'hMed', 'baseD', 'factor', 'relief', 'clear', 'sink', 'sinkMax', 'edgeIn', 'colGap', 'sinkClear', 'blackKeep', 'recess', 'nozzle', 'raiseLevel', 'raiseLower', 'wm', 'wmSize', 'thickScale', 'x2d', ...Object.keys(OWN0)];
const roles = () => S.grid ? {slab:S.colors[S.slab], base:S.colors[S.baseC], wm:S.colors[S.wmC], order:S.order.map(i => i === 'R' ? 'R' : S.colors[i])} : null;
function miniSet() { const o = {adv:Object.assign({}, S.adv), col:roles(), mirror:S.backMode === 'mirror'}; for (const k of SETK) o[k] = S[k]; return o; }
function miniApply(o, keepSize) { if (!o) return; o = Object.assign({}, OWN0, o); for (const k of SETK) if (o[k] !== undefined && !(keepSize && ['size', 'baseD', 'factor'].includes(k))) S[k] = o[k]; if (o.adv) Object.assign(S.adv, o.adv); if (o.mirror && S.backMode !== 'svg') S.backMode = 'mirror'; monoFit(); }
function rolesApply(c) {                            // by colour, so they survive a changed palette order
  if (!c || !S.grid) return; const at = h => h ? S.colors.findIndex(x => x.toLowerCase() === h.toLowerCase()) : -1;
  const a = at(c.slab), b = at(c.base), w = at(c.wm); if (a >= 0 && a !== S.slab) { S.slab = a; } if (b >= 0) S.baseC = b; if (w >= 0) S.wmC = w;
  if (c.order) { S.order = c.order.map(h => h === 'R' ? 'R' : at(h)).filter(i => i === 'R' || i >= 0); } fixOrder();
}
/* the drawing becomes the mini's artwork; print settings and colour roles stay as they are */
async function syncMini(set) {
  if (syncing) await syncing.catch(() => {}); const sig = drawSig(); if (sig === syncSig && LINKED && !set) return;
  const s = toSVG(); { const l = $('liveBox'); l.classList.toggle('none', !s); l.dataset.none = T('Your mini appears here while you draw.'); } if (!s) return; const keep = set ? set.col : LINKED ? roles() : null;
  LINKED = true; syncSig = sig; S.pic = null; S.front = {name:slug(E.name) + '.svg', svg:s, isDefault:false}; S.name = E.name; S.pixel = true;
  if (backHasColour()) { S.back = {name:slug(E.name) + '_back.svg', svg:toBackSVG()}; S.backMode = 'svg'; } else { if (S.backMode === 'svg') S.backMode = 'none'; S.back = {name:'', svg:''}; }
  if (set) miniApply(set); if (SIZES[E.cls] && (S.size !== 'custom' || !set)) { S.size = E.cls; S.baseD = SIZES[E.cls].base; S.factor = SIZES[E.cls].f; }
  syncing = reload(true, keep); await syncing; syncing = null;
}
let syncT = 0;
function drawMoved() {                              // called after every change to the drawing
  tapeMoved(); docState(); clearTimeout(syncT); if (VIEW === 'draw' && $('view').parentElement === $('liveBox')) syncT = setTimeout(() => syncMini(), 260); sidesDraw();
}
/* a colour picked in the Mini Maker also changes the drawing */
function miniColour(i, hex, before) {
  const old = S.pal[i], was = before || S.colors[i]; S.colors[i] = hex; if (S.grid && i >= S.grid.nArt) { S.pal[i] = hex; S.xc = S.colors.slice(S.grid.nArt).join(','); } for (const k of ['topA', 'topB', 'tokRim', 'bnC', 'rgC', 'monoC']) if (S[k] && was && S[k].toLowerCase() === was.toLowerCase()) S[k] = hex; if (S.vxC && was) S.vxC = S.vxC.toLowerCase().split(was.toLowerCase()).join(hex.toLowerCase());
  if (LINKED && old) { const j = E.pal.findIndex(c => c.toLowerCase() === old.toLowerCase());
    if (j >= 0 && E.pal[j].toLowerCase() !== hex.toLowerCase()) { pushUndo(); E.pal[j] = hex; S.pal[i] = hex; if (S.grid) S.grid.pal[i] = hex; S.front.svg = toSVG() || S.front.svg; if (S.backMode === 'svg') S.back.svg = toBackSVG() || S.back.svg; syncSig = drawSig(); edPanel(); edDraw(); docState(); } }
  for (const [ci, m] of V.mats || []) m.color.set(monoSeen(S.colors[ci]));
}
/* artwork opened in the Mini Maker goes to the drawing board as well, when it is pixel art */
function drawFromMini() {
  const G = S.grid; if (!G || !S.pixel || G.W > 256 || G.H > 256) { LINKED = false; return false; }
  const o = orderPalette(G.front, S.colors.slice(), G.W, G.H), c = S.size; E.cls = SIZES[S.size] ? S.size : 'medium';
  const back = S.backMode === 'svg' && G.back ? o.remapL(G.back) : null;
  loadGrid(G.W, G.H, o.labels, o.pal, S.name || nameOf(S.front.name), back); if (SIZES[c]) E.cls = c;
  if (G.raise) for (let i = 0; i < G.W * G.H; i++) if (G.raise[i] && o.labels[i] === 0) E.pages.front[i] = RAISED;
  resizeCanvas(G.W + 4, G.H + 2, 'bc', true); E.undo = []; E.redo = []; E.docId = null; LINKED = true; syncSig = drawSig(); docState(); return true;
}

/* ---- My minis: keep, update, open; nothing you replace is lost ---- */
const docSnap = () => ({name:(E.name || '').trim() || 'mini', W:E.W, H:E.H, pal:E.pal.slice(), cls:E.cls, f:E.pages.front.slice(), b:E.pages.back ? E.pages.back.slice() : null, s:miniSet()});
const docSig = d => `${d.W}x${d.H}|${d.pal.join()}|${d.cls}|${fnv(d.f)}|${d.b ? fnv(d.b) : ''}|${d.name}`, docKey = d => docSig(d) + JSON.stringify(d.s || {});      // docKey: the drawing and what is made of it, for everything that keeps finished 3D pieces
const docHere = () => E.docId && DOCS.list.find(d => d.id === E.docId);
const docDirty = () => { const d = docHere(); return d ? docSig(d) !== docSig(docSnap()) : E.from ? E.from.s !== docSig(docSnap()) : true; };
function docState() {
  const d = docHere(), dirty = docDirty(), b = $('edGalAdd'); if (!b) return;
  b.querySelector('span').textContent = T(!d ? 'Keep' : dirty ? 'Update' : 'Kept'); b.classList.toggle('kept', !!d && !dirty);
  $('edSaved').textContent = d ? T(dirty ? 'Changed since you kept it' : 'In My minis') : E.from ? T(E.fix ? '' : dirty ? 'From the Gallery, changed' : 'From the Gallery') : ''; fixBar();
}
async function docKeep(own) {      // own: into My minis, also while a mini of the Gallery is being corrected
  commitFloat(); if (!bbox(E.pages.front)) { toast(T('Draw something first.')); return; } if (E.pages.back) syncBack(); if (own !== true && await fixAsk()) return;
  const now = Date.now(), old = docHere(), d = docSnap(); if (LINKED && VIEW !== 'draw') d.name = (S.name || d.name).trim() || d.name;
  Object.assign(d, {id:old && !old.auto ? old.id : old ? old.id : newId(), t:old ? old.t : now, u:now, star:!!(old && old.star)}); E.docId = d.id; E.name = d.name;
  await docPut(d); tapeKeep(); docState(); edTouch(); toast(T(old && !old.auto ? 'Updated “{0}” in My minis.' : 'Kept “{0}” in My minis.', d.name), {action:() => { GAL.set = 'mine'; go('gallery'); }, label:T('Show'), id:'keep'});
}
/* before another mini takes its place, a drawing with changes is put away by itself (the last 40 are kept) */
function docStash() {
  try { commitFloat(); if (!bbox(E.pages.front) || !E.undo.length || !docDirty()) return; const d = docSnap(); if (E.pages.back) syncBack();
    Object.assign(d, {id:newId(), t:Date.now(), u:Date.now(), auto:true}); docPut(d); tapeKeep();
    docTrim(); } catch (e) { console.warn(e); }
}
const docTrim = () => { for (const x of docsSorted().filter(x => x.auto).slice(40)) docDel(x.id); };
/* the same for work in a window that is closed before anybody took it */
function docDraft(d) {
  try { if (!d || !d.f || !bbox(d.f, d.W, d.H)) return; const c = Object.assign({}, d, {id:newId(), t:Date.now(), u:Date.now(), auto:true, star:undefined}), k = docSig(c); if (DOCS.list.some(x => docSig(x) === k)) return; docPut(c); docTrim(); toast(T('“{0}” was not finished. It is in the drafts.', c.name), {id:'draft', label:T('Open'), action:() => docOpen(c, 'draw')}); } catch (e) { console.warn(e); }
}
async function docOpen(d, where) {
  taskEnd();
  if (!where && d.s && d.s.vxO && d.s.kind === 'solid') { veOpen(d); return; }      // drawn in the Voxel Editor
  docStash(); E.W = d.W; E.H = d.H; E.pages.front = Uint8Array.from(d.f); E.pages.back = d.b ? Uint8Array.from(d.b) : null; E.page = 'front'; E.px = E.pages.front;
  E.pal = d.pal.slice(); E.cls = SIZES[d.cls] ? d.cls : 'medium'; E.name = d.name; E.cur = Math.min(2, E.pal.length); E.sel = null; E.float = null; E.flags = null; E.undo = []; E.redo = [];
  E.docId = DOCS.list.some(x => x.id === d.id) ? d.id : null; if (d.gid && !E.docId) { if (E.pages.back) syncBack(); E.from = {id:d.gid, c:d.gck || '', s:fixAsIs(d) ? docSig(docSnap()) : '~'}; E.fix = !!d.fix; } edFit(); edChanged(true); LINKED = true; await syncMini(d.s || miniDefaults());
  go(where || (VIEW === 'mini' ? 'mini' : 'draw')); docState(); toast(T('Opened “{0}”.', d.name), {id:'open'});
}
const miniDefaults = () => ({col:null, mirror:false, hMed:REF_H});
/* one side of a kept mini as a picture; back pictures follow the front's outline when none was painted */
const KPIC = new Map();                              // rings are shown as they print, not as the sign that was drawn for them
function kindPic(d, side) { const k = setSig(d) + (side === 'b' ? '|b' : ''); let c = KPIC.get(k); if (!c) { c = withMini(d, () => S.kind === 'solid' ? vxLook({w:264, h:264, az:side === 'b' ? 212 : 32}) : S.kind === 'brick' ? (o => bzPic(Object.assign(bzOne(o.a, o.b), {j:o.j}), [S.colors[S.slab]], 264, 264, {k:44}))(moRead()) : flatPic(buildModel(), 264)); if (KPIC.size > 400) KPIC.clear(); KPIC.set(k, c); } const im = new Image(), r = 44 / Math.max(c.width, c.height); im.alt = ''; im.width = Math.round(c.width * r); im.height = Math.round(c.height * r); im.dataset.any = '1'; im.src = c.toDataURL(); return im; }
/* a piece without a drawing of its own, one colour from edge to edge: a stick, a cap, a plain wall */
const picPlain = d => d.s.kind !== 'mini' && d.f[0] > 0 && d.f.every(v => v === d.f[0]);
function docPic(d, side) {
  if (d.s && (d.s.kind === 'ring' || d.s.kind === 'solid' || d.s.kind === 'coin' || d.s.kind === 'medal' || d.s.kind === 'hpbase' || d.s.kind === 'mosaic' || d.s.kind === 'puz' && /k=y/.test(d.s.moR || '') || d.s.kind === 'trophy' && /q=(stand|plate)/.test(d.s.moR || '') || d.s.kind === 'shelf' || d.s.kind === 'dice' || d.s.kind === 'board' || d.s.kind === 'brick' || d.s.kind === 'rail' || d.s.kind === 'post' || d.s.kind === 'tray' || d.s.kind === 'probe' || d.s.kind === 'panel' && dlHas(d) || d.s.kind && picPlain(d))) try { return kindPic(d, side); } catch (e) { console.warn(e); }
  const W = d.W, F = d.f, B = d.b; const pal = d.pal;
  return side === 'f' ? galPic(W, d.H, i => F[i], pal) : galPic(W, d.H, i => { const y = Math.floor(i / W), x = i % W; return F[y * W + (W - 1 - x)] ? (B && B[i] && B[i] !== RAISED ? B[i] : 1) : 0; }, pal);
}

/* ---- front and back side by side under the live preview ---- */
let sidesT = 0;
function sidesDraw() { clearTimeout(sidesT); sidesT = setTimeout(() => { if (VIEW !== 'draw' || !$('edSides') || !$('edSides').offsetParent) return; const box = $('edSides'), d = {W:E.W, H:E.H, pal:E.pal, f:E.pages.front, b:E.pages.back}; box.innerHTML = '';
    for (const [k, n] of [['front', 'Front'], ['back', 'Back']]) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', E.page === k); const im = docPic(d, k[0]); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; im.onload = () => c.getContext('2d').drawImage(im, 0, 0);
      const s = document.createElement('span'); s.textContent = T(n); b.append(c, s); b.onclick = () => setPage(k); box.append(b); } }, 180); }

/* ---- files: a .forge project holds one mini with its print settings ---- */
const hexOK = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
/* how long a setting may be: recipes with lists in them need more room than a word */
const SETLEN = {vxO:60000, mvp:240, moR:12000, fyM:4000, moT:260, moB:260, tlR:260, vxC:260, xc:260};
function setClean(s) {                              // settings that come from a file or a link: only known names, each with the kind of value it should have
  if (!s || typeof s !== 'object') return null; const o = {};
  for (const k of SETK) { const v = s[k], d = k in OWN0 ? OWN0[k] : S[k]; if (v === undefined) continue; if (d === null ? v === null || hexOK(v) : typeof v === typeof d && (typeof v !== 'number' || isFinite(v) && Math.abs(v) < 1e4)) o[k] = typeof v === 'string' ? v.slice(0, SETLEN[k] || 80) : v; }
  if (s.adv && typeof s.adv === 'object') { o.adv = {}; for (const k of Object.keys(S.adv)) if (typeof s.adv[k] === 'number' && s.adv[k] > 0 && s.adv[k] < 50) o.adv[k] = s.adv[k]; }
  if (s.col && typeof s.col === 'object') { const c = s.col; o.col = {slab:hexOK(c.slab) ? c.slab : undefined, base:hexOK(c.base) ? c.base : undefined, wm:hexOK(c.wm) ? c.wm : undefined}; if (Array.isArray(c.order)) o.col.order = c.order.filter(x => x === 'R' || hexOK(x)); } else o.col = null; if (o.hMed === undefined) o.hMed = REF_H; o.mirror = !!s.mirror; return o;
}
const b64in = v => typeof v === 'string' ? galUnB64(v) : v ? Uint8Array.from(v) : null;
const docPack = d => ({name:d.name, W:d.W, H:d.H, cls:d.cls, pal:d.pal, f:galB64(d.f), b:d.b ? galB64(d.b) : null, s:d.s || null, star:d.star || undefined, t:d.t, u:d.u});
const docUnpack = o => { if (!o || !(o.W > 0 && o.H > 0 && o.W <= 512 && o.H <= 512) || !Array.isArray(o.pal)) return null; const f = b64in(o.f); if (!f || f.length !== o.W * o.H) return null;
  return {id:newId(), name:String(o.name || 'mini').slice(0, 60), W:o.W, H:o.H, cls:SIZES[o.cls] ? o.cls : 'medium', pal:o.pal.filter(c => /^#[0-9a-f]{6}$/i.test(c)), f, b:(b => b && b.length === o.W * o.H ? b : null)(b64in(o.b)), s:setClean(o.s), star:!!o.star, t:o.t || Date.now(), u:o.u || Date.now()}; };
async function fileImport(file) {
  let j; try { j = JSON.parse(await file.text()); } catch (e) { toast(T('That file could not be read.')); return; }
  if (j && j.kind === 'backup') return backupLoad(j);
  if (j && j.kind === 'mini') { const d = docUnpack(j.mini); if (d) return docOpen(d); }
  if (window.__fileKinds) for (const f of window.__fileKinds) if (await f(j)) return;
  toast(T('That file is not a Forge project.'));
}
function docFile(d) { save(slug(d.name) + '.forge', new Blob([JSON.stringify({forge:1, kind:'mini', mini:docPack(d)})], {type:'application/json'}), m => toast(m)); }

/* ---- share a mini as a link or a QR code: the whole drawing travels inside the link ---- */
const LINK_BASE = 'https://berkayra.github.io/berkaymakes-mini-maker/';
const CLS = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
const b64u = u => galB64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb64u = s => galUnB64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
function linkBytes(d) {                              // trimmed to the figure; runs of (value, length)
  const bb = bbox(d.f, d.W, d.H); if (!bb) return null; const o = [1, bb.w, bb.h, Math.max(0, CLS.indexOf(d.cls)), d.pal.length]; for (const c of d.pal) o.push(...rgbOf(c));
  const nm = new TextEncoder().encode(d.name.slice(0, 40)); o.push(nm.length, ...nm); const hasB = d.b && d.b.some(v => v > 1); o.push(hasB ? 1 : 0);
  const side = get => { let v = -1, n = 0; const put = () => { if (n) o.push((v << 4) | Math.min(n, 15) , ...(n >= 15 ? [n - 15] : [])); };
    for (let y = 0; y < bb.h; y++) for (let x = 0; x < bb.w; x++) { const q = get(x, y); if (q === v && n < 270) n++; else { put(); v = q; n = 1; } } put(); };
  side((x, y) => { const v = d.f[(bb.y + y) * d.W + bb.x + x]; return v === RAISED ? 9 : v; });
  if (hasB) side((x, y) => { const fx = bb.x + bb.w - 1 - x, on = d.f[(bb.y + y) * d.W + fx]; if (!on) return 0; const v = d.b[(bb.y + y) * d.W + (d.W - 1 - fx)]; return v && v !== RAISED ? v : 1; });
  return Uint8Array.from(o);
}
function linkRead(u) {
  let p = 0; if (u[p++] !== 1) return null; const w = u[p++], h = u[p++], cls = CLS[u[p++]] || 'medium', n = u[p++], pal = []; for (let i = 0; i < n; i++) { pal.push(toHex([u[p], u[p + 1], u[p + 2]])); p += 3; }
  const nl = u[p++], name = new TextDecoder().decode(u.subarray(p, p + nl)); p += nl; const hasB = u[p++];
  const side = () => { const a = new Uint8Array(w * h); let i = 0; while (i < a.length && p < u.length) { const b = u[p++], v = b >> 4; let c = b & 15; if (c === 15) c += u[p++]; while (c-- && i < a.length) a[i++] = v; } return a; };
  const F = side(), B = hasB ? side() : null, W = w + 4, H = h + 2, f = new Uint8Array(W * H), b = B ? new Uint8Array(W * H) : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = F[y * w + x]; f[(y + 2) * W + x + 2] = v === 9 ? RAISED : v; if (b) b[(y + 2) * W + x + 2] = B[y * w + x]; }
  return {id:'link', name, W, H, cls, pal, f, b, s:null, t:Date.now(), u:Date.now()};
}
async function linkFor(d) { const raw = linkBytes(d); if (!raw) return null; const z = deflateSmall(raw), use = z.length < raw.length; return LINK_BASE + '#m=' + (use ? 'd' : 'r') + b64u(use ? z : raw); }
function openHash(h) { if (/^hub(=[\w-]+)?$/.test(h)) { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} if (h.length > 4) hubIn(h.slice(4)); else hubOpen(); return true; } if (h === 'you' || h === 'pet') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} (h === 'pet' ? petOpen : youOpen)(); return true; } if (h === 'toys' || h === 'launch') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} (h === 'launch' ? lauOpen : toyOpen)(); return true; } if (h === 'shops') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} lsgOpen(); return true; } if (/^loot(=\w+)?$/.test(h)) { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} ltOpen(h.slice(5)); return true; } if (h === 'arms') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} hrOpen(); return true; } if (/^world(=\w+)?$/.test(h)) { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} wwOpen(h.slice(6) || undefined); return true; } if (h === 'quests') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} qbOpen(); return true; } if (h === 'player') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} pbOpen(); return true; } if (h === 'boss') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} bsOpen(); return true; } if (h === 'fortunes') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} foOpen(); return true; } if (h === 'fairquest') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} fqOpen(); return true; } if (h === 'club') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} cluOpen(); return true; } { const [q, v] = h.split('='); if (MKW[q]) { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} mkOpen(MKW[q], v); return true; } } if (h === 'packing') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} fpkOpen(); return true; } if (h === 'consign') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} csnOpen(); return true; } if (/^stand(=[\w-]+)?$/.test(h)) { if (h.length > 6) stdBack(h.slice(6)); else { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} stdOpen(); } return true; } if (h === 'ship') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} crgOpen(); return true; } if (h === 'costs') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} cosOpen(); return true; } if (h === 'find') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} lostOpen(); return true; } if (h === 'files') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} archFiles(); return true; } if (h === 'pack') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} boxPack(); return true; } if (/^season(=[\w-]+)?$/.test(h)) { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} seOpen(h.slice(7)); return true; } if (/^desk(=(pen|hold|bend|sign))?$/.test(h)) { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} dkOpen(h.slice(5)); return true; } if (/^plate=/.test(h || '')) { const c = h.slice(6); try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} lbCome(c); return true; } if (h === 'game') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} gmOpen(); return true; } if (h === 'party') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} parOpen(); return true; } if (h === 'bouquet') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} bqOpen(); return true; } if (h === 'shop') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} shpOpen(); return true; } if (h === 'arm') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} mvOpen(); return true; } if (h === 'duo') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} duoOpen(); return true; } if (h === 'class') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} clgOpen(); return true; } if (h === 'helpers') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} tbOpen(); return true; } if (['chest', 'village', 'shadow'].includes(h)) { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} ({chest:pqOpen, village:vsOpen, shadow:kzOpen})[h](); return true; }if (h === 'adventure') { try { history.replaceState(null, '', '#' + VIEW); } catch (e) {} taleOpen(); return true; } if (listHash(h)) return true; if (/^picked=[\w-]+$/.test(h || '')) { picksBack(h.slice(7)); return true; } if (/^approved=[\w-]+$/.test(h || '')) { apBack(h.slice(9)); return true; } if (/^made=[\w-]+$/.test(h || '')) { mtoBack(h.slice(5)); return true; } if (/^person=[\w-]+$/.test(h || '')) { youBack(h.slice(7)); return true; } if (deskHash(h)) return true; if (/^map=[\w-]+$/.test(h || '')) { tmHash(h.slice(4)); return true; } if (/^deskmap=[\w-]+$/.test(h || '')) { tmHash(h.slice(8), true); return true; } if (/^shelf=[\w-]+$/.test(h || '')) { shelfHash(h.slice(6)); return true; } if (/^month=[\w-]+$/.test(h || '')) { mthHash(h.slice(6)); return true; } if (/^stock=[\w-]+$/.test(h || '')) { stkHash(h.slice(6)); return true; } if (/^day=[\w-]+$/.test(h || '')) { mktHash(h.slice(4)); return true; } if (/^key=[\w-]{8,24}$/.test(h || '')) { cuHash(h.slice(4)); return true; } const m = /^m=([dr])([\w-]+)$/.exec(h || ''); if (!m) return false;
  try { const u = unb64u(m[2]), d = linkRead(m[1] === 'd' ? inflateRaw(u) : u); if (!d) throw 0; try { history.replaceState(null, '', '#mini'); } catch (e) {} docOpen(d, 'mini'); return true; } catch (e) { toast(T('That link does not hold a mini.')); return false; } }
async function shareLink(d) {
  const url = await linkFor(d); if (!url) { toast(T('Draw something first.')); return; }
  const box = document.createElement('div'); box.className = 'stack'; const q = qrMake(url);
  if (q) { const c = document.createElement('canvas'), k = Math.max(3, Math.floor(280 / (q.n + 8))); c.width = c.height = (q.n + 8) * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#0B0807'; for (let y = 0; y < q.n; y++) for (let x = 0; x < q.n; x++) if (q.m[y * q.n + x]) g.fillRect((x + 4) * k, (y + 4) * k, k, k); c.className = 'qrc'; c.setAttribute('aria-label', 'QR'); box.append(c); }
  const p = document.createElement('p'); p.className = 'note'; p.textContent = T(q ? 'Scan it with another phone, iPad or computer camera: the mini opens there, ready to edit. It works without an account, and the whole drawing is inside the code.' : 'This mini is too big for a QR code, but the link holds the whole drawing.'); box.append(p);
  const r = document.createElement('div'); r.className = 'row'; const cp = document.createElement('button'); cp.type = 'button'; cp.innerHTML = ic('copy') + `<span>${esc(T('Copy the link'))}</span>`; cp.onclick = async () => { try { await navigator.clipboard.writeText(url); toast(T('Link copied.')); } catch (e) { prompt(T('Copy the link'), url); } }; r.append(cp);
  if (navigator.share) { const sh = document.createElement('button'); sh.type = 'button'; sh.innerHTML = ic('share') + `<span>${esc(T('Share'))}</span>`; sh.onclick = () => navigator.share({title:d.name, url}).catch(() => {}); r.append(sh); } box.append(r);
  ask({title:d.name, body:box, ok:T('Done'), only:true});
}

/* ---- backup of everything on this device ---- */
const BK_LS = ['bm-stand', 'forge-dialfit', 'forge-boss', 'forge-memo', 'forge-tale', 'forge-dmbox', 'forge-box-pack', 'forge-mvfit', 'forge-loopfill', 'forge-mosaicfit2', 'forge-mosaicfit3', 'forge-capfit', 'forge-mosaicpegs', 'lmm-palettes', 'forge-season', 'forge-fridge', 'forge-realphotos', 'bm-letters-1', 'forge-again', 'forge-mixfit', 'lmm-lang', 'lmm-five-v1', 'forge-theme', 'forge-mini-set', 'forge-favs', 'lmbox.v2', 'forge-times', 'forge-window', 'forge-stand', 'forge-channels', 'forge-gaps', 'forge-postkit', 'forge-calendar', 'forge-bricks', 'forge-puzzle', 'forge-puzfit', 'forge-kitfit', 'forge-studfit', 'forge-pinfit', 'forge-pegfit', 'forge-seamfit', 'forge-ringfit', 'forge-bmfit', 'forge-tests', 'forge-clip', 'forge-lockplay', 'forge-join', 'forge-magnet', 'forge-magplay', 'forge-walls', 'forge-doors', 'forge-tile', 'forge-squares', 'forge-mono', 'forge-paints', 'forge-chips', 'forge-true', 'forge-truesheets', 'forge-setbox', 'forge-papermap', 'forge-mapfilm', 'forge-shopshots', 'forge-picks', 'forge-you', 'forge-enc', 'forge-mix', 'forge-areas', 'forge-coin', 'forge-hpbase', 'forge-collect', 'forge-across', 'forge-shade', 'forge-sizeup', 'forge-mosaic', 'forge-mosaicfit', 'forge-paper', 'forge-wiggle', 'forge-wigfit', 'lmm-photo'], BK_KV = ['fairquest', 'you', 'pet', 'launch', 'costs', 'shipping', 'listing', 'toys', 'earn', 'photoday', 'leaflet', 'shoppage', 'movearm', 'bouquet', 'duo', 'class', 'products', 'productkit', 'evening', 'chest', 'village', 'shadow', 'afternoon', 'oldgames', 'oldplay', 'hunt', 'reward', 'platelabels', 'game', 'deskthings', 'party', 'shelf', 'plate', 'orders', 'calc', 'cards', 'printed', 'showcase', 'boxes', 'rings', 'capsets', 'notes', 'customers', 'maps', 'stock', 'market', 'window', 'money', 'parts', 'chess', 'table', 'tale', 'display', 'fixes', 'dice', 'wallshelf', 'dio', 'duel', 'games', 'school', 'trophy', 'clock', 'flipbook', 'slip', 'shopping', 'month', 'stopmo', 'boxlist', 'castle', 'inn', 'mixup', 'proofs', 'stand', 'fortunes', 'loot', 'arms', 'pboard', 'quests', 'club', 'packing', 'consign', 'worlds'];
/* a backup joins what is on this device. Lists keep the entries of both sides (one that is in both stays as it is here), what is open on the plates, cards and stage stays, and settings come from the backup */
const BK_OPEN = ['plate', 'cards', 'showcase'], bkId = x => x && typeof x === 'object' ? x.id || x.s || x.t || '' : '', bkObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
function bkJoin(have, got, key) {
  if (key === 'fixes') return fixJoin(have, got);
  if (have === undefined || have === null) return got; if (got === undefined || got === null) return have; if (key === 'month' || key === 'stopmo') return (have.l || []).length ? have : got; if (key === 'boxlist') return (+have.t || 0) >= (+got.t || 0) ? have : got; if (key === 'dice' || key === 'wallshelf') return (have.minis || []).some(Boolean) ? have : got;      // these minis belong together
  if (Array.isArray(have) && Array.isArray(got)) { if (!have.length) return got; if (!got.length) return have; if (![...have, ...got].every(bkId)) { if (![...have, ...got].every(bkObj)) return got; const seen = new Set(have.map(x => JSON.stringify(x))); return have.concat(got.filter(x => !seen.has(JSON.stringify(x)))); } const s = new Set(have.map(bkId)), l = have.concat(got.filter(x => !s.has(bkId(x)))), t = have.map(x => x.t0 || x.t); if (l.length > have.length && l.every(x => x.t0 || x.t) && t.every((v, i) => !i || t[i - 1] >= v)) l.sort((a, b) => (b.t0 || b.t) - (a.t0 || a.t)); return l; }
  if (!bkObj(have) || !bkObj(got)) return got; if (BK_OPEN.includes(key) && have.items && have.items.length) return have; const o = Object.assign({}, have, got); for (const k of Object.keys(have)) o[k] = bkObj(have[k]) && have[k]._d ? have[k] : k === 'own' && bkObj(got[k]) ? Object.assign({}, got[k], have[k]) : bkJoin(have[k], got[k]); return o;
}
/* the recordings of the drawing board (14d-tape.js), the newest first: with them a drawing can be found again, and its film can be made */
const BK_TAPES = 12e6, BK_FILM = 45e6, tapeOut = t => ({W:t.W, H:t.H, sig:t.sig, bf:galB64(t.bf), bb:galB64(t.bb), st:[...t.st], ix:[...t.ix], v:galB64(Uint8Array.from(t.v))}), tapeIn = q => { try { const n = q.W * q.H, bf = galUnB64(q.bf), bb = galUnB64(q.bb), v = galUnB64(q.v); return n > 0 && n <= 262144 && bf.length === n && bb.length === n && Array.isArray(q.st) && Array.isArray(q.ix) && q.ix.length === v.length && q.st[q.st.length - 1] === v.length && typeof q.sig === 'string' ? {W:q.W, H:q.H, bf, bb, st:Uint32Array.from(q.st), ix:Uint32Array.from(q.ix), v, sig:q.sig} : null; } catch (e) { return null; } };
async function backupSave() {
  await lockReady; if (!LOCK_KEY && (await admHas()) && !(await admAsk(T('There are orders, prices or stock of the workshop in this backup. Enter the Gallery password to save it.')))) return;
  commitFloat(); if (E.pages.back) syncBack(); const o = {forge:1, kind:'backup', made:new Date().toISOString(), docs:DOCS.list.map(d => Object.assign(docPack(d), {auto:d.auto || undefined})), ls:{}, kv:{}}, left = [];
  if (bbox(E.pages.front) && docDirty() && E.undo.length) o.docs.push(Object.assign(docPack(docSnap()), {auto:true, t:Date.now(), u:Date.now()}));      // what lies on the drawing board comes back among the drafts
  for (const k of BK_LS) { const v = lsGet(k); if (v !== null) o.ls[k] = v; } for (const k of BK_KV) { const v = await kvGet(k); if (v !== undefined) o.kv[k] = v; }
  if (o.kv.month && Array.isArray(o.kv.month.l)) o.kv.month = Object.assign({}, o.kv.month, {l:o.kv.month.l.map(p => Object.assign({}, p, {ok:undefined}))});      // the films and pictures of the posts are too big for a backup and are made again
  for (const n of o.kv.notes || []) if (n.ph) { const p = await kvGet('ph:' + n.id); if (p) o.kv['ph:' + n.id] = p; }      // the photos of the test prints
  for (const p of o.kv.products || []) for (const q of p.ph || []) { const v = await kvGet('ph:' + q.id); if (v) o.kv['ph:' + q.id] = v; }      // and those of the products
  for (const e of (o.kv.diary && o.kv.diary.ev) || []) if (e.ph) { const v = await kvGet('ph:' + e.id); if (v) o.kv['ph:' + e.id] = v; }      // the pictures in the diary of a campaign
  { const l = [], t = (await kvGet('tapes', [])).slice().reverse(), seen = new Set(); let n = 0; for (const k of ['now', ...t]) { const q = await kvGet('tape:' + k); if (!q || !q.st || q.st.length < 2 || seen.has(q.sig)) continue; seen.add(q.sig); n += q.bf.length * 2.7 + q.ix.length * 7; if (n > BK_TAPES) break; l.push(tapeOut(q)); } o.tapes = l; }
  if (o.kv.stopmo && (o.kv.stopmo.l || []).length) { const m = {}; let n = 0; for (const q of o.kv.stopmo.l) { const b = await kvGet('sm:' + q.id); if (!b) continue; n += b.byteLength; if (n > BK_FILM) break; m[q.id] = galB64(new Uint8Array(b)); } if (n > BK_FILM) { left.push(T('The pictures of the stop motion film are too many for a backup. Save the film itself.')); delete o.kv.stopmo; } else o.sm = m; }
  const d = new Date(), z = n => String(n).padStart(2, '0'); await save(`berkaymakes-forge-backup_${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.json`, new Blob([JSON.stringify(o)], {type:'application/json'}), m => { $('bkMsg').textContent = [m, ...left].filter(Boolean).join(' '); }); lsSet('forge-backup', String(Date.now())); if (left.length) toast(left.join(' '), {sticky:true}); if (VIEW === 'settings') bkSay();
}
async function backupLoad(j) {
  const n = (j.docs || []).length; if (!(await ask({title:T('Restore this backup?'), text:T('It adds {0} minis to the ones you have, and brings back palettes, filaments and settings. Nothing you have is deleted.', n), ok:T('Restore')}))) return;
  const fx = j.kv && j.kv.fixes, nf = fx && fx.l ? Object.keys(fx.l).length : 0; if (nf && !(await lockProve(T(nf === 1 ? 'There is one correction of a Gallery mini in this backup. Enter the Gallery password to bring it back as well.' : 'There are {0} corrections of Gallery minis in this backup. Enter the Gallery password to bring them back as well.', nf), 'Restore'))) { delete j.kv.fixes; toast(T('The corrections were left out. Everything else comes back.')); }
  let k = 0; const have = new Set(DOCS.list.map(docSig)); for (const o of j.docs || []) { const d = docUnpack(o); if (!d) continue; if (o.auto) d.auto = true; if (have.has(docSig(d))) continue; DOCS.list.push(d); await dbPut('docs', d); k++; }
  for (const key of BK_LS) if (j.ls && typeof j.ls[key] === 'string') { if (key === 'lmm-palettes') { let a = [], b = []; try { a = JSON.parse(lsGet(key) || '[]'); b = JSON.parse(j.ls[key]); } catch (e) {} const s = new Set(a.map(x => JSON.stringify(x))); lsSet(key, JSON.stringify(a.concat(b.filter(x => !s.has(JSON.stringify(x)))))); } else if (key === 'forge-memo') { let b = null; try { b = JSON.parse(j.ls[key]); } catch (e) {} if (b && typeof b === 'object') { MEMO.o = memoJoin(memoAll(), b); memoKeep(); } } else if (key === 'forge-favs' || key === 'forge-gaps') { const read = v => { try { return JSON.parse(v); } catch (e) { return null; } }, a = read(lsGet(key)), b = read(j.ls[key]), both = (x, y) => [...new Set([...(Array.isArray(x) ? x : []), ...(Array.isArray(y) ? y : [])].map(v => JSON.stringify(v)))].map(v => JSON.parse(v)); if (b) lsSet(key, JSON.stringify(Array.isArray(b) ? both(a, b) : Object.fromEntries(Object.keys(b).map(k => [k, both(a && a[k], b[k])])))); } else lsSet(key, j.ls[key]); }
  for (const key of Object.keys(j.kv || {})) if (BK_KV.includes(key) || /^ph:[a-z0-9]+$/.test(key)) await kvSet(key, bkJoin(await kvGet(key), j.kv[key], key));
  if (Array.isArray(j.tapes) && j.tapes.length) { const l = (await kvGet('tapes', [])).slice(), add = []; for (const q of j.tapes.slice(0, 300)) { const t = tapeIn(q); if (!t || l.includes(t.sig) || add.includes(t.sig)) continue; await kvSet('tape:' + t.sig, t); add.push(t.sig); } await kvSet('tapes', add.reverse().concat(l).slice(-300)); }
  if (j.sm && typeof j.sm === 'object') { const s = await kvGet('stopmo'), ids = new Set((s && s.l || []).map(q => q.id)); for (const [id, b] of Object.entries(j.sm)) if (ids.has(id) && /^[\w-]+$/.test(id) && typeof b === 'string' && !(await kvGet('sm:' + id))) try { await kvSet('sm:' + id, galUnB64(b).buffer); } catch (e) { console.warn(e); } }
  document.dispatchEvent(new Event('forge-docs')); toast(T('Restored {0} minis. Reloading…', k)); setTimeout(() => location.reload(), 900);
}

/* ---- a second window of the Forge: its minis come over by themselves. Orders, spools and products need a fresh start of this window; until then what is saved here is joined with them (kvJoin) ---- */
const OTHER = {n:0, k:new Set(['orders', 'shelf', 'stock', 'products', 'calc', 'customers', 'notes', 'parts', 'maps', 'market', 'money', 'printed', 'proofs', 'capsets', 'log', 'late'])};
async function docsSync() {
  let l; try { l = await dbAll('docs'); } catch (e) { return; } const by = new Map(l.map(d => [d.id, d])), old = Date.now() - 6000; let n = 0; for (const d of DOCS.list.slice()) { const o = by.get(d.id); if (!o) { if ((d.u || d.t || 0) < old) { DOCS.list = DOCS.list.filter(x => x !== d); n++; } } else if ((o.u || 0) > (d.u || 0)) { Object.assign(d, o); n++; } by.delete(d.id); }
  for (const o of by.values()) { DOCS.list.push(o); n++; } DB.old.delete('docs'); if (n) document.dispatchEvent(new Event('forge-docs'));
}
const otherSay = () => { if (!OTHER.n || document.hidden) return; OTHER.n = 0; toast(T('The Forge is open in a second window, and something was saved there. Reload to see it here too.'), {id:'other', label:T('Reload'), action:() => location.reload()}); };
document.addEventListener('forge-other', e => { if (e.detail === 'docs' && (DOCS.ready || DOCS.list.length)) docsSync(); if (OTHER.k.has(e.detail)) { OTHER.n = 1; if (document.hasFocus()) otherSay(); } }); addEventListener('focus', otherSay); document.addEventListener('visibilitychange', otherSay);
