/* ================= Pixel editor ================= */
const ED_ROWS = {tiny:22, small:30, medium:32, large:64, huge:86, gargantuan:112};
const ED_RANGE = {tiny:[20, 24], small:[26, 32], medium:[30, 38], large:[56, 72], huge:[80, 90], gargantuan:[105, 120]};
const E = {tiny:true, W:32, H:32, px:new Uint8Array(32 * 32), pal:['#000000', '#864b2d', '#555555', '#ff0000'], cur:2, tool:'pencil', brush:1,
  sym:false, Z:12, ox:0, oy:0, sel:null, float:null, clip:null, undo:[], redo:[], cls:'medium', grid:true, ref:true,
  hover:null, ot:1, os:'soft', name:'drawing', fitted:false, pages:{front:null, back:null}, page:'front', shapeFill:false, shift:false};
E.pages.front = E.px;
E.five = false; try { E.five = localStorage.getItem('lmm-five-v1') === '1'; } catch (e) {}
const maxCols = () => E.five ? 5 : 4;   // the mini style: black + 3 colours, or + 4 with the external spool
const PALETTES = [
  ['Copper & green', ['#8A4A24', '#1E4027', '#FFFFFF']], ['Yellow & green', ['#F2C21B', '#1E4027', '#FFFFFF']],
  ['Cultist', ['#864b2d', '#555555', '#ff0000']], ['Imp', ['#c8332f', '#6e1a22', '#f5c542']],
  ['Goblin rogue', ['#7aa83a', '#5a3f6e', '#d7dbe0']], ['Dwarf', ['#e9b189', '#d0662a', '#8f99a3']],
  ['Earth elemental', ['#8c877f', '#6a4528', '#f2a23a']], ['Floating aberration', ['#6b3fa6', '#e48bb8', '#a8e35a']],
  ['Red dragon', ['#b8312b', '#eaa23a', '#efe5cf']], ['Kraken', ['#1f3a68', '#4d86b3', '#d8f2ff']],
  ['Orc shaman', ['#6f9e35', '#8a5a2b', '#e6dcc0']], ['Lich warrior', ['#e3dcc6', '#6c3fa0', '#8fe04a']],
  ['Orc warrior', ['#5e8f2e', '#7d858c', '#a3262a']], ['Wood elf', ['#3f7d3a', '#8b5a33', '#f0cfa6']],
  ['Fire elemental', ['#f2771f', '#ffd23f', '#b3201a']], ['Human knight', ['#9aa4ad', '#2f5aa8', '#e2b33c']],
  ['Frost giant', ['#8fc7e8', '#4f6d86', '#eef6fb']], ['Treant', ['#6b4a2f', '#5f9a3a', '#b5d96f']],
  ['Vampire', ['#d9d2cf', '#9e1b2c', '#3d2552']], ['Ooze', ['#8fd14f', '#2e8f86', '#e9fbe0']],
  ['Skeleton', ['#e3dcc6', '#6d6d6d', '#8a4a2a']], ['Necromancer', ['#3a3a46', '#7b4bb3', '#9be15d']]];
let myPalettes = []; try { myPalettes = JSON.parse(localStorage.getItem('lmm-palettes') || '[]'); } catch (e) {}
const ec = $('edc'), ex = ec.getContext('2d'), edRoot = $('tabEditor');
const edSay = t => { const m = T(t); $('edMsg').textContent = m; if (m && VIEW === 'draw') toast(m, {id:'ed'}); };

/* ---- state helpers ---- */
const at = (x, y) => (x >= 0 && y >= 0 && x < E.W && y < E.H) ? E.px[y * E.W + x] : -1;
const RAISED = 200;                                  // a base-colour pixel marked to print raised (front only)
const baseV = v => v === RAISED ? 1 : v, edCol = v => E.pal[baseV(v) - 1];
function tinyDetails(P = E.pages.front) {           // coloured or raised areas of 1–2 px on the front: they may snap off
  const W = E.W, seen = new Uint8Array(W * E.H), boxes = [];
  for (let s0 = 0; s0 < W * E.H; s0++) { const v = P[s0]; if (seen[s0] || v <= 1) continue;
    const comp = [s0]; seen[s0] = 1;
    for (let k = 0; k < comp.length; k++) { const q = comp[k], x = q % W, y = (q - x) / W;
      for (const r of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, y > 0 ? q - W : -1, y < E.H - 1 ? q + W : -1]) if (r >= 0 && !seen[r] && P[r] === v) { seen[r] = 1; comp.push(r); } }
    if (comp.length <= 2) { const xs = comp.map(q => q % W), ys = comp.map(q => Math.floor(q / W));
      boxes.push({x:Math.min(...xs), y:Math.min(...ys), w:Math.max(...xs) - Math.min(...xs) + 1, h:Math.max(...ys) - Math.min(...ys) + 1}); } }
  return boxes;
}
const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < E.W && y < E.H) E.px[y * E.W + x] = v; };
const snap = () => ({W:E.W, H:E.H, front:E.pages.front.slice(), back:E.pages.back ? E.pages.back.slice() : null, pal:E.pal.slice()});
function pushUndo() { E.undo.push(snap()); if (E.undo.length > 200) E.undo.shift(); E.redo = []; edTouch(); }
function restore(s) { E.W = s.W; E.H = s.H; E.pages.front = s.front.slice(); E.pages.back = s.back ? s.back.slice() : null; if (E.page === 'back' && !E.pages.back) E.page = 'front'; E.px = E.pages[E.page]; E.pal = s.pal.slice(); if (E.cur > E.pal.length) E.cur = 1; E.sel = null; E.float = null; }
function undo() { commitFloat(); if (!E.undo.length) return; E.redo.push(snap()); restore(E.undo.pop()); edChanged(true); }
function redo() { if (!E.redo.length) return; E.undo.push(snap()); restore(E.redo.pop()); edChanged(true); }
function bbox(px = E.px, W = E.W, H = E.H) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : {x:x0, y:y0, w:x1 - x0 + 1, h:y1 - y0 + 1};
}
const clampRect = r => { const x = Math.max(0, r.x), y = Math.max(0, r.y), x1 = Math.min(E.W, r.x + r.w), y1 = Math.min(E.H, r.y + r.h); return x1 > x && y1 > y ? {x, y, w:x1 - x, h:y1 - y} : null; };
const inRect = (c, r) => r && c.x >= r.x && c.y >= r.y && c.x < r.x + r.w && c.y < r.y + r.h;

/* ---- floating selection (lifted pixels) ---- */
function lift(r) {
  r = clampRect(r); if (!r) return;
  pushUndo();
  const data = new Uint8Array(r.w * r.h);
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { data[y * r.w + x] = at(r.x + x, r.y + y); put(r.x + x, r.y + y, 0); }
  E.float = {x:r.x, y:r.y, w:r.w, h:r.h, data}; E.sel = {...r};
}
function commitFloat() {
  const f = E.float; if (!f) return;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const v = f.data[y * f.w + x]; if (v) put(f.x + x, f.y + y, v); }
  E.float = null; E.sel = clampRect({x:f.x, y:f.y, w:f.w, h:f.h}); edChanged();
}

/* ---- painting ---- */
function dab(x, y, v) {
  const o = Math.floor((E.brush - 1) / 2);
  for (let dy = 0; dy < E.brush; dy++) for (let dx = 0; dx < E.brush; dx++) {
    const px = x + dx - o, py = y + dy - o;
    if (E.sel && !inRect({x:px, y:py}, E.sel)) continue;
    put(px, py, v); if (E.sym) put(E.W - 1 - px, py, v);
  }
}
function line(a, b, fn) {
  let x0 = a.x, y0 = a.y; const dx = Math.abs(b.x - x0), dy = -Math.abs(b.y - y0), sx = x0 < b.x ? 1 : -1, sy = y0 < b.y ? 1 : -1; let err = dx + dy;
  for (;;) { fn(x0, y0); if (x0 === b.x && y0 === b.y) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
}
function flood(c, v) {
  const t = at(c.x, c.y); if (t < 0 || t === v) return false;
  const lim = E.sel || {x:0, y:0, w:E.W, h:E.H}; if (!inRect(c, lim)) return false;
  const st = [[c.x, c.y]];
  while (st.length) { const [x, y] = st.pop(); if (!inRect({x, y}, lim) || at(x, y) !== t) continue; put(x, y, v); st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  return true;
}
function region() { return E.sel || bbox() || null; }
function flipRegion(h) {
  if (E.float) { const f = E.float, d = f.data.slice();
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) f.data[y * f.w + x] = h ? d[y * f.w + (f.w - 1 - x)] : d[(f.h - 1 - y) * f.w + x];
    edChanged(); return; }
  const r = E.sel || {x:0, y:0, w:E.W, h:E.H}; pushUndo();
  const d = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) d.push(at(r.x + x, r.y + y));
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) put(r.x + x, r.y + y, h ? d[y * r.w + (r.w - 1 - x)] : d[(r.h - 1 - y) * r.w + x]);
  edChanged();
}
function copySel(cut) {
  let src;
  if (E.float) src = {x:E.float.x, y:E.float.y, w:E.float.w, h:E.float.h, data:E.float.data.slice()};
  else { const r = region(); if (!r) { edSay('Nothing to copy yet.'); return; }
    src = {...r, data:new Uint8Array(r.w * r.h)}; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) src.data[y * r.w + x] = at(r.x + x, r.y + y); }
  src.t = Date.now(); src.pal = E.pal.slice(); E.clip = src; shareClip(src);
  if (cut) { if (E.float) { E.float = null; E.sel = null; } else { pushUndo(); const r = region(); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) put(r.x + x, r.y + y, 0); } }
  edSay(T(cut ? 'Cut {0} × {1} px.' : 'Copied {0} × {1} px.', src.w, src.h)); edChanged();
}
/* the clipboard is shared with the editor in other tabs (same browser) through localStorage; the newest copy wins */
const CLIP_KEY = 'lmm-clip-v1';
function shareClip(c) {
  let raw = ''; for (let i = 0; i < c.data.length; i += 8192) raw += String.fromCharCode.apply(null, c.data.subarray(i, i + 8192));
  try { localStorage.setItem(CLIP_KEY, JSON.stringify({t:c.t, x:c.x, y:c.y, w:c.w, h:c.h, pal:c.pal, d:btoa(raw)})); } catch (e) {}
}
function sharedClip() {
  try { const o = JSON.parse(localStorage.getItem(CLIP_KEY) || 'null'); if (!o || !o.w || !o.h) return null;
    const raw = atob(o.d), data = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
    return data.length === o.w * o.h ? {t:o.t, x:o.x, y:o.y, w:o.w, h:o.h, pal:o.pal || [], data} : null; } catch (e) { return null; }
}
function newestClip() { const o = sharedClip(); return o && (!E.clip || o.t > (E.clip.t || 0)) ? o : E.clip; }
/* colours from another drawing: if every copied colour is in this palette, keep the colours; otherwise keep the slots
   (outline stays outline, body stays body...), so a part copied from one dragon arrives in this one's colours */
function clipForHere(c) {
  const src = c.pal || [], same = src.length === E.pal.length && src.every((h, i) => h.toLowerCase() === E.pal[i].toLowerCase());
  const used = [...new Set(c.data)].filter(v => v && v !== RAISED);
  if (same || !src.length || !used.length) return {data:c.data.slice(), how:''};
  const idx = h => E.pal.findIndex(q => q.toLowerCase() === h.toLowerCase());
  const byColour = used.every(v => src[v - 1] && idx(src[v - 1]) >= 0), map = new Map();
  for (const v of used) map.set(v, byColour ? idx(src[v - 1]) + 1 : Math.min(v, E.pal.length));
  return {data:c.data.map(v => v && v !== RAISED ? map.get(v) : v), how:byColour ? 'colours' : 'slots'};
}
function paste() {
  const c0 = newestClip();
  if (!c0) { edSay('Copy or cut something first.'); return; }
  commitFloat(); pushUndo();
  const fit = clipForHere(c0), c = {...c0, data:fit.data}, x = Math.min(Math.max(0, c.x), Math.max(0, E.W - c.w)), y = Math.min(Math.max(0, c.y), Math.max(0, E.H - c.h));
  E.float = {x, y, w:c.w, h:c.h, data:c.data.slice()}; E.sel = {x, y, w:c.w, h:c.h}; setTool('move');
  edSay(T('Pasted. Drag it into place, then press Enter or pick another tool.') + (fit.how === 'slots' ? ' ' + T('Its colours follow this drawing\'s palette slots.') : fit.how === 'colours' ? ' ' + T('Its colours were matched to this palette.') : '')); edChanged();
}
function delSel() {
  if (E.float) { E.float = null; E.sel = null; edChanged(); return; }
  if (!E.sel) return; pushUndo(); const r = E.sel;
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) put(r.x + x, r.y + y, 0); edChanged();
}

/* ---- canvas size ---- */
function resizeCanvas(W2, H2, anchor, keepUndo) {
  commitFloat(); W2 = Math.max(4, Math.min(256, W2 | 0)); H2 = Math.max(4, Math.min(256, H2 | 0));
  if (!keepUndo) pushUndo();
  const dx = anchor === 'tl' ? 0 : Math.floor((W2 - E.W) / 2), dy = anchor === 'bc' ? H2 - E.H : anchor === 'tl' ? 0 : Math.floor((H2 - E.H) / 2);
  reshape(W2, H2, dx, dy); E.sel = null; edFit(); edChanged(true);
}
function remap(a, W, H, W2, H2, dx, dy) {
  const n = new Uint8Array(W2 * H2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W2 && Y < H2) n[Y * W2 + X] = a[y * W + x]; }
  return n;
}
function reshape(W2, H2, dx, dy) {   // the back page is mirrored, so its horizontal offset is mirrored too
  E.pages.front = remap(E.pages.front, E.W, E.H, W2, H2, dx, dy);
  if (E.pages.back) E.pages.back = remap(E.pages.back, E.W, E.H, W2, H2, W2 - E.W - dx, dy);
  if (E.flags) E.flags = remap(E.flags, E.W, E.H, W2, H2, W2 - E.W - dx, dy);
  E.W = W2; E.H = H2; E.px = E.pages[E.page];
}
function grow(l, t, r, b) { reshape(E.W + l + r, E.H + t + b, l, t); }

/* ---- mini-ready helpers ---- */
function autoOutline() {
  commitFloat(); const b = bbox(); if (!b) { edSay('Draw something first.'); return; }
  pushUndo();
  const t = E.ot, need = [Math.max(0, t - b.x), Math.max(0, t - b.y), Math.max(0, t - (E.W - b.x - b.w)), Math.max(0, t - (E.H - b.y - b.h))];
  if (need.some(v => v)) grow(...need);
  const nb4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], nb8 = nb4.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
  for (let k = 0; k < t; k++) {
    const add = [], nb = E.os === 'sharp' || k > 0 ? nb8 : nb4;
    for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) if (!at(x, y) && nb.some(([dx, dy]) => at(x + dx, y + dy) > 0)) add.push([x, y]);
    for (const [x, y] of add) put(x, y, 1);
  }
  for (let pass = 0; pass < 3; pass++) {              // close 1-pixel gaps
    const add = [];
    for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) if (!at(x, y) && ((at(x - 1, y) > 0 && at(x + 1, y) > 0) || (at(x, y - 1) > 0 && at(x, y + 1) > 0))) add.push([x, y]);
    if (!add.length) break; for (const [x, y] of add) put(x, y, 1);
  }
  const holes = smallHoles(); for (const h of holes) for (const i of h) E.px[i] = 1;
  if (E.cur > E.pal.length && E.cur !== RAISED) E.cur = 1;
  edFit(true); edChanged(true); edSay(holes.length ? (holes.length === 1 ? T('Outlined and filled 1 small hole.') : T('Outlined and filled {0} small holes.', holes.length)) : T('Outlined.'));
}
function smallHoles(max = 8, P = E.pages.front) { // transparent pockets not touching the canvas edge, up to `max` pixels
  const seen = new Uint8Array(E.W * E.H), out = [];
  for (let s0 = 0; s0 < E.W * E.H; s0++) { if (P[s0] || seen[s0]) continue;
    const comp = [s0]; seen[s0] = 1; let edge = false;
    for (let k = 0; k < comp.length; k++) { const i = comp[k], x = i % E.W, y = (i - x) / E.W; if (x === 0 || y === 0 || x === E.W - 1 || y === E.H - 1) edge = true;
      for (const j of [x > 0 ? i - 1 : -1, x < E.W - 1 ? i + 1 : -1, y > 0 ? i - E.W : -1, y < E.H - 1 ? i + E.W : -1]) if (j >= 0 && !P[j] && !seen[j]) { seen[j] = 1; comp.push(j); } }
    if (!edge && comp.length <= max) out.push(comp); }
  return out;
}
function groundMax(rows, cls = E.cls, cols = E.pal.length) {   // widest ground line (px) the chosen size's base can carry, for a drawing this many rows tall
  const f = SIZES[cls].f, n = Math.max(1, cols - 1), cell = REF_H * f / rows;
  return Math.max(8, Math.floor(groundRoom(SIZES[cls].base, thicknessFor(f, n)) / cell));
}
function addGround() {
  commitFloat(); const b = bbox(E.pages.front); if (!b) { edSay('Draw something first.'); return; }
  pushUndo();
  const F = () => E.pages.front, at2 = (x, y) => (x >= 0 && y >= 0 && x < E.W && y < E.H) ? F()[y * E.W + x] : 0;
  let yb = b.y + b.h - 1;
  const row = y => { const xs = []; for (let x = 0; x < E.W; x++) if (at2(x, y)) xs.push(x); return xs; };
  const isGround = y => { const xs = row(y); return xs.length >= 8 && xs[xs.length - 1] - xs[0] + 1 === xs.length && xs.every(x => baseV(at2(x, y)) === 1); };
  // centre under the figure's weight (everything above the ground rows)
  let sx = 0, n = 0; for (let y = b.y; y < yb - 1; y++) for (let x = 0; x < E.W; x++) if (at2(x, y)) { sx += x + 0.5; n++; }
  const mid = n ? sx / n : b.x + b.w / 2;
  const had = isGround(yb), rows = b.h + (had ? 0 : 1), max = groundMax(rows);
  let feet = row(had ? yb - 1 : yb); const fw = feet.length ? feet[feet.length - 1] - feet[0] + 1 : 8;
  const want = Math.min(max, Math.max(Math.min(fw, max), Math.ceil(b.w * 0.4), 8));
  let g0 = Math.round(mid - want / 2), g1 = g0 + want - 1;
  let short = false; if (had) { const r = row(yb), r0 = r[0], r1 = r[r.length - 1];   // keep the window on the existing line, or lengthen a line that is too short
    if (want > r1 - r0 + 1) { short = true; g0 = Math.max(r1 - want + 1, Math.min(r0, g0)); g1 = g0 + want - 1; } else { if (g0 < r0) { g1 += r0 - g0; g0 = r0; } if (g1 > r1) { g0 -= g1 - r1; g1 = r1; } g0 = Math.max(g0, r0); } }
  const set = (x, y, v) => { E.pages.front[y * E.W + x] = v; };
  const coloured = (x, y) => baseV(at2(x, y)) > 1;
  if (had) {   // trim an existing ground line (and a second ground row) that is too wide for the base
    for (const y of [yb, yb - 1]) { if (y !== yb && !isGround(y)) continue;
      for (let x = 0; x < E.W; x++) if ((x < g0 || x > g1) && at2(x, y) === 1 && !coloured(x, y - 1) && !coloured(x - 1, y) && !coloured(x + 1, y)) set(x, y, 0); }
  }
  const stray = row(yb).some(x => x < g0 || x > g1);
  if (!had || stray || short) {   // lay a fresh strip under everything, or make the one that is there longer
    const down = !had || stray; if (down && yb === E.H - 1) grow(0, 0, 0, 1);
    if (g0 < 0) { grow(-g0, 0, 0, 0); g1 -= g0; g0 = 0; }
    if (g1 >= E.W) grow(0, 0, g1 - E.W + 1, 0);
    if (down) yb += 1; for (let x = g0; x <= g1; x++) if (down || !at2(x, yb)) set(x, yb, 1);
    for (const h of smallHoles()) if (h.some(i => Math.floor(i / E.W) === yb - 1)) for (const i of h) E.pages.front[i] = 1;      // a gap the line has closed that is too small to print
  }
  E.px = E.pages[E.page]; syncBack();
  edFit(true); edChanged(true); edSay(T('Ground line set to {0} px, centred under the figure: as wide as a {1} base allows ({2} px).', g1 - g0 + 1, SIZES[E.cls].label, max));
}
function checks() {
  const F = E.pages.front.map(baseV), atF = (x, y) => (x >= 0 && y >= 0 && x < E.W && y < E.H) ? F[y * E.W + x] : -1;
  const out = [], b = bbox(F); if (!b) return [{ok:false, t:T('The canvas is empty.')}];
  const used = new Set(); for (const v of F) if (v) used.add(v);
  const mc = maxCols();
  out.push({ok:used.size <= mc, t:(used.size === 1 ? T('1 colour used') : T('{0} colours used', used.size)) + (used.size > mc ? T(' — the mini style allows {0} including black', mc) + (mc === 4 ? T('; turn on Fifth colour for an external spool') : '') : '')});
  // one piece (edge-connected)
  const comp = new Int32Array(E.W * E.H).fill(-1); let parts = 0;
  for (let s0 = 0; s0 < E.W * E.H; s0++) { if (!F[s0] || comp[s0] >= 0) continue; parts++; const st = [s0]; comp[s0] = parts;
    while (st.length) { const i = st.pop(), x = i % E.W, y = (i - x) / E.W;
      for (const j of [x > 0 ? i - 1 : -1, x < E.W - 1 ? i + 1 : -1, y > 0 ? i - E.W : -1, y < E.H - 1 ? i + E.W : -1]) if (j >= 0 && F[j] && comp[j] < 0) { comp[j] = parts; st.push(j); } } }
  out.push({ok:parts === 1, t:parts === 1 ? T('One connected piece') : T("{0} separate pieces (corner-only contact doesn't count)", parts), fix:parts > 1 ? 'outline' : null});
  let bad = 0;
  for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) { const v = atF(x, y); if (v > 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => atF(x + dx, y + dy) <= 0)) bad++; }
  out.push({ok:!bad, t:bad ? T('{0} coloured pixels on the outer edge', bad) : T('Base-layer colour all around the edge'), fix:bad ? 'outline' : null});
  const holes = smallHoles(); out.push({ok:!holes.length, t:holes.length ? (holes.length === 1 ? T('1 hole smaller than 3 × 3') : T('{0} holes smaller than 3 × 3', holes.length)) : T('No tiny holes'), fix:holes.length ? 'outline' : null});
  const yb = b.y + b.h - 1; let gx = []; for (let x = 0; x < E.W; x++) if (atF(x, yb)) gx.push(x);
  const run = gx.length && gx[gx.length - 1] - gx[0] + 1 === gx.length && gx.every(x => atF(x, yb) === 1);
  const gMax = groundMax(b.h), gOk = run && gx.length >= 8 && gx.length >= Math.min(0.4 * b.w, gMax);
  out.push({ok:gOk, t:gOk ? T('Flat ground line, {0} px', gx.length) : T('Needs a flat base-colour ground line along the bottom (8 px and 40% of the width)'), fix:gOk ? null : 'ground'});
  if (gx.length) { const fits = gx[gx.length - 1] - gx[0] + 1 <= gMax;
    out.push({ok:fits, t:fits ? T('Ground line fits on the {0} base (room for {1} px)', SIZES[E.cls].label, gMax) : T('Ground line is {0} px but the {1} base only has room for {2} px: it would overhang', gx[gx.length - 1] - gx[0] + 1, SIZES[E.cls].label, gMax), fix:fits ? null : 'ground'}); }
  const [lo, hi] = ED_RANGE[E.cls], mm = 32 * SIZES[E.cls].f / b.h;
  out.push({ok:b.h >= lo && b.h <= hi && mm >= 0.8, t:T('{0} × {1} px drawing — {2} wants {3}–{4} rows; prints at {5} mm per pixel', b.w, b.h, SIZES[E.cls].label, lo, hi, fx(mm, 2))});
  const tb = tinyDetails();
  out.push({ok:!tb.length, soft:true, t:tb.length ? T(tb.length === 1 ? '1 tiny detail (1–2 px) may snap off: it is ringed in yellow. Fine if the design needs it; the Mini Maker can sink small details.' : '{0} tiny details (1–2 px) may snap off: they are ringed in yellow. Fine if the design needs them; the Mini Maker can sink small details.', tb.length) : T('No tiny 1–2 px details')});
  return out;
}

/* ---- conversions ---- */
function svgFrom(W, H, val) {   // val(X, Y) -> palette value at SVG pixel (X, Y)
  const paths = [];
  E.pal.forEach((h, i) => { const v = i + 1, runs = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) { if (val(x, y) !== v) { x++; continue; } const xs = x; while (x < W && val(x, y) === v) x++; runs.push(`M${xs} ${y}h${x - xs}v1h-${x - xs}z`); }
    if (runs.length) paths.push(`<path fill="${h}" d="${runs.join('')}"/>`); });
  const rr = []; for (let y = 0; y < H; y++) for (let x = 0; x < W;) { if (val(x, y) !== RAISED) { x++; continue; } const xs = x; while (x < W && val(x, y) === RAISED) x++; rr.push(`M${xs} ${y}h${x - xs}v1h-${x - xs}z`); }
  if (rr.length) paths.push(`<path fill="${E.pal[0]}" data-lmm="raised" d="${rr.join('')}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">\n${paths.join('\n')}\n</svg>\n`;
}
function toSVG() {   // front, trimmed, 1 px transparent margin
  const F = E.pages.front, b = bbox(F); if (!b) return null;
  return svgFrom(b.w + 2, b.h + 2, (X, Y) => { const x = b.x + X - 1, y = b.y + Y - 1; return x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h ? F[y * E.W + x] : 0; });
}
function toBackSVG() {   // same canvas as the front SVG; back pixel X matches front pixel W-1-X, as the Mini Maker expects
  const F = E.pages.front, B = E.pages.back, b = bbox(F); if (!b || !B) return null; syncBack();
  const W = b.w + 2;
  return svgFrom(W, b.h + 2, (X, Y) => { const fx = b.x + (W - 1 - X) - 1, fy = b.y + Y - 1;
    if (fx < b.x || fy < b.y || fx >= b.x + b.w || fy >= b.y + b.h || !F[fy * E.W + fx]) return 0; return baseV(B[fy * E.W + (E.W - 1 - fx)]); });
}
const backHasColour = () => { const B = E.pages.back; if (!B) return false; syncBack(); for (const v of B) if (v > 1) return true; return false; };
function loadGrid(W, H, labels, pal, name, backLabels) {
  E.flags = null;  // labels: palette index per pixel (-1 = empty); pal[0] becomes the base-layer slot
  E.W = W; E.H = H; const F = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) F[i] = labels[i] >= 0 ? labels[i] + 1 : 0;
  E.pages.front = F; E.pages.back = null; E.page = 'front'; E.px = F;
  if (backLabels) { const B = new Uint8Array(W * H);     // backLabels are in front coordinates; the back page is seen from behind
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = backLabels[y * W + x]; if (F[y * W + x]) B[y * W + (W - 1 - x)] = l >= 0 ? l + 1 : 1; }
    E.pages.back = B; }
  E.pal = pal.slice(); E.cur = Math.min(2, E.pal.length); E.sel = null; E.float = null; E.name = name || 'drawing';
  const b = bbox();
  if (b) { const [lo, hi] = ED_RANGE[E.cls]; if (b.h < lo - 4 || b.h > hi + 4) { let best = E.cls, d = 1e9; for (const k in ED_ROWS) { const dd = Math.abs(ED_ROWS[k] - b.h); if (dd < d) { d = dd; best = k; } } E.cls = best; } }
  edFit(); edChanged(true);
}
function orderPalette(labels, pal, W, H) { // base-layer colour (most common on the outer edge) first, then by area
  const edge = pal.map(() => 0), area = pal.map(() => 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = labels[y * W + x]; if (l < 0) continue; area[l]++;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || labels[y * W + x - 1] < 0 || labels[y * W + x + 1] < 0 || labels[(y - 1) * W + x] < 0 || labels[(y + 1) * W + x] < 0) edge[l]++; }
  const base = edge.indexOf(Math.max(...edge));
  const order = [base, ...pal.map((_, i) => i).filter(i => i !== base && area[i]).sort((a, b) => area[b] - area[a])];
  const map = new Map(order.map((o, i) => [o, i]));
  const remapL = L => Int16Array.from(L, l => l < 0 ? -1 : (map.has(l) ? map.get(l) : -1));
  return {pal:order.map(i => pal[i]), labels:remapL(labels), remapL};
}
/* Fit a labelled image (-1 = empty) onto a target mask: tries it as drawn and mirrored, nudged up to 3 cells, and
   scaled to the mask's box when the sizes differ; keeps the placement where the fewest cells disagree. */
function fitToMask(L, sw, sh, T, W, H) {
  const box = (get, w, h) => { let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (get(y * w + x)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : {x:x0, y:y0, w:x1 - x0 + 1, h:y1 - y0 + 1}; };
  const tb = box(i => T[i], W, H); let tn = 0; for (let i = 0; i < W * H; i++) tn += T[i];
  let best = null; const consider = c => { if (!best || c.score < best.score) best = c; };
  for (const flip of [false, true]) {
    const A = new Int16Array(sw * sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) A[y * sw + x] = L[y * sw + (flip ? sw - 1 - x : x)];
    const sb = box(i => A[i] >= 0, sw, sh); if (!tb || !sb) continue;
    const pts = []; for (let y = sb.y; y < sb.y + sb.h; y++) for (let x = sb.x; x < sb.x + sb.w; x++) if (A[y * sw + x] >= 0) pts.push(x, y);
    const n = pts.length / 2, cx = Math.round(tb.x + tb.w / 2 - (sb.x + sb.w / 2)), cy = (tb.y + tb.h) - (sb.y + sb.h);
    for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const ox = cx + dx, oy = cy + dy; let hit = 0, off = 0;
      for (let k = 0; k < n; k++) { const X = pts[2 * k] + ox, Y = pts[2 * k + 1] + oy; if (X < 0 || Y < 0 || X >= W || Y >= H) off++; else if (T[Y * W + X]) hit++; }
      consider({score:tn + n - 2 * hit, flip, mode:'native', A, sb, ox, oy, off});
    }
    if (sb.w !== tb.w || sb.h !== tb.h) {
      const smp = (x, y) => A[(sb.y + Math.min(sb.h - 1, Math.floor((y + 0.5) * sb.h / tb.h))) * sw + sb.x + Math.min(sb.w - 1, Math.floor((x + 0.5) * sb.w / tb.w))];
      let diff = 0; for (let y = 0; y < tb.h; y++) for (let x = 0; x < tb.w; x++) if ((smp(x, y) >= 0) !== !!T[(tb.y + y) * W + tb.x + x]) diff++;
      consider({score:diff, flip, mode:'scale', A, sb, smp, off:0});
    }
  }
  const out = new Int16Array(W * H).fill(-1);
  if (!best) return {out, info:null};
  if (best.mode === 'scale') { for (let y = 0; y < tb.h; y++) for (let x = 0; x < tb.w; x++) out[(tb.y + y) * W + tb.x + x] = best.smp(x, y); }
  else for (let y = best.sb.y; y < best.sb.y + best.sb.h; y++) for (let x = best.sb.x; x < best.sb.x + best.sb.w; x++) {
    const X = x + best.ox, Y = y + best.oy; if (X >= 0 && Y >= 0 && X < W && Y < H && best.A[y * sw + x] >= 0) out[Y * W + X] = best.A[y * sw + x]; }
  const same = sw === W && sh === H;
  return {out, info:{flip:best.flip, off:best.off, scaled:best.mode === 'scale' ? [best.sb.w, best.sb.h, tb.w, tb.h] : null,
    moved:best.mode === 'native' && !best.flip && same ? [best.ox, best.oy] : null, canvasDiff:best.mode === 'native' && !same}};
}
async function fileToGrid(file, rows) {   // any SVG or picture -> RGBA pixel grid
  let svg;
  if (isSVG(file)) svg = await file.text();
  else { const img = await decodeImage(file); svg = convertPicture(img, {p:0, k:maxCols(), bg:true, black:true, main:false}).svg; }
  const info = svgInfo(svg);
  let W = Math.round(info.vb[2]), H = Math.round(info.vb[3]), crop = info.vb;
  if (W > 256 || H > 256 || !/crispEdges|pixelated/i.test(svg)) { crop = await contentCrop(info); H = Math.min(rows || 64, Math.round(crop[3])); W = Math.max(1, Math.round(H * crop[2] / crop[3])); }
  return {W, H, d:await renderSVG(info, crop, W, H, true)};
}
const T_ = (...a) => T(...a);
async function openBackInEditor(file) {
  const front = E.pages.front, W = E.W, H = E.H;
  const T = new Uint8Array(W * H); let any = false;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (front[y * W + (W - 1 - x)]) { T[y * W + x] = 1; any = true; }
  if (!any) { edSay(T_('Draw or open the front first: the back always follows the front\'s outline.')); return; }
  const fb = bbox(E.pages.front), g = await fileToGrid(file, fb ? fb.h : 64);
  // map the file's colours onto the editor's colour slots, adding a slot for any colour that is clearly new
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), slots = E.pal.map(rgb), added = [];
  const near = c => { let b = -1, bd = 1e9; slots.forEach((s, i) => { const d = Math.abs(s[0] - c[0]) + Math.abs(s[1] - c[1]) + Math.abs(s[2] - c[2]); if (d < bd) { bd = d; b = i; } }); return [b, bd]; };
  const L = new Int16Array(g.W * g.H).fill(-1), cache = new Map();
  for (let i = 0; i < g.W * g.H; i++) { if (g.d[i * 4 + 3] < 128) continue;
    const c = [g.d[i * 4], g.d[i * 4 + 1], g.d[i * 4 + 2]], key = c.join(',');
    if (!cache.has(key)) { let [b, bd] = near(c);
      if (bd > 60 && E.pal.length < 8) { E.pal.push(toHex(c)); slots.push(c); b = E.pal.length - 1; added.push(E.pal[b]); }
      cache.set(key, b); }
    L[i] = cache.get(key); }
  const {out, info} = fitToMask(L, g.W, g.H, T, W, H);
  pushUndo();
  const back = new Uint8Array(W * H), flags = new Uint8Array(W * H); let missing = 0, extra = info ? info.off : 0;
  for (let i = 0; i < W * H; i++) {
    if (T[i]) { if (out[i] >= 0) back[i] = out[i] + 1; else { back[i] = 1; flags[i] = 1; missing++; } }
    else if (out[i] >= 0) extra++;
  }
  E.pages.back = back; E.px = E.pages[E.page]; E.flags = missing ? flags : null; edChanged(true);
  const n = [];
  if (info) {
    if (info.flip) n.push(T_('It was drawn facing the same way as the front, so it was mirrored to fit.'));
    if (info.scaled) n.push(T_('It was scaled from {0} × {1} to {2} × {3} cells to match the front.', ...info.scaled));
    if (info.moved && (info.moved[0] || info.moved[1])) n.push(T_('It was off by {0} sideways and {1} up or down (in cells), so it was moved to line up.', Math.abs(info.moved[0]), Math.abs(info.moved[1])));
    else if (info.canvasDiff) n.push(T_('Its canvas is a different size from the front\'s, so it was lined up by its outline.'));
  }
  if (added.length) n.push(T_('{0} new colours were added to the colour slots.', added.length));
  edSay((missing || extra ? T_('Opened {0} as the back: {1} cells had no back colour and are marked to paint; {2} fell outside the front outline and were left out.', file.name, missing, extra)
    : T_('Opened {0} as the back. It fits the front exactly.', file.name)) + (n.length ? ' ' + n.join(' ') : ''));
}
async function openInEditor(file) {
  if (E.page === 'back') { try { await openBackInEditor(file); } catch (e) { console.error(e); edSay(e.message || 'Could not open that file.'); } return; }
  try {
    let svg;
    if (isSVG(file)) svg = await file.text();
    else { const img = await decodeImage(file); svg = convertPicture(img, {p:0, k:maxCols(), bg:true, black:true, main:false}).svg; }
    const info = svgInfo(svg);
    let W = Math.round(info.vb[2]), H = Math.round(info.vb[3]), crop = info.vb;
    if (W > 256 || H > 256 || !/crispEdges|pixelated/i.test(svg)) { crop = await contentCrop(info); H = Math.min(64, Math.round(crop[3])); W = Math.max(1, Math.round(H * crop[2] / crop[3])); }
    const d = await renderSVG(info, crop, W, H, true), {pal} = buildPalette([d], true), L = labelize(d, W, H, pal.slice(0, 8));
    const o = orderPalette(L, pal.slice(0, 8).map(toHex), W, H);
    loadGrid(W, H, o.labels, o.pal, nameOf(file.name));
    const rs = raisedSVG(svg);
    if (rs) { const rd = await renderSVG(svgInfo(rs), crop, W, H, true); for (let i = 0; i < W * H; i++) if (rd[i * 4 + 3] > 127 && o.labels[i] === 0) E.pages.front[i] = RAISED; edChanged(true); }
    edSay(T('Opened {0} ({1} × {2} px).', file.name, W, H));
  } catch (e) { console.error(e); edSay(e.message || 'Could not open that file.'); }
}
function fromMini(marks) {
  const G = S.grid; if (!G) return;
  if (G.W > 256 || G.H > 256 || !S.pixel) { status('That artwork is smooth vector art, not pixel art, so it cannot be opened in the pixel editor.'); return; }
  const o = orderPalette(G.front, S.colors.slice(), G.W, G.H);
  E.cls = SIZES[S.size] ? S.size : 'medium';
  const back = S.backMode === 'svg' && G.back ? o.remapL(G.back) : S.backMode === 'mirror' ? o.labels : null;
  loadGrid(G.W, G.H, o.labels, o.pal, S.name || nameOf(S.front.name), back);
  if (G.raise) for (let i = 0; i < G.W * G.H; i++) if (G.raise[i] && o.labels[i] === 0) E.pages.front[i] = RAISED;
  if (marks === true && S.backMode === 'svg' && G.miss && G.missing) {      // mark the back cells that still need a colour
    E.flags = new Uint8Array(G.W * G.H);
    for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) if (G.miss[y * G.W + x]) E.flags[y * G.W + (G.W - 1 - x)] = 1;
  }
  resizeCanvas(G.W + 4, G.H + 2, 'bc', true); E.undo = []; E.redo = [];
  E.docId = null; LINKED = true; syncSig = E.flags ? '' : drawSig(); go('draw');
  if (E.flags) { setPage('back'); edSay(T('The back is open with {0} marked cells that had no back colour. Paint them; each mark disappears once its cell has a colour.', G.missing)); }
}

/* ---- back page: its outline is the front's, mirrored; only colours change ---- */
function syncBack() {
  const B = E.pages.back, F = E.pages.front; if (!B) return;
  for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) { const i = y * E.W + x, on = F[y * E.W + (E.W - 1 - x)] > 0; if (!on) B[i] = 0; else if (!B[i] || B[i] === RAISED) B[i] = 1; }
}
function setPage(p) {
  if (p === E.page) return; commitFloat(); E.sel = null; act = null;
  if (p === 'back' && !E.pages.back) E.pages.back = new Uint8Array(E.W * E.H);
  E.page = p; E.px = E.pages[p]; if (p === 'back') { syncBack(); if (E.cur === RAISED) E.cur = 1; }
  edPanel(); edDraw();
  edSay(p === 'back' ? 'Back side, seen from behind. Its outline follows the front; paint colours only — erasing returns to the base colour.' : '');
}
function backFromFront() { commitFloat(); pushUndo(); const F = E.pages.front, B = E.pages.back || (E.pages.back = new Uint8Array(E.W * E.H));
  for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) B[y * E.W + x] = baseV(F[y * E.W + (E.W - 1 - x)]);
  E.px = E.pages[E.page]; edChanged(true); edSay('Back started from the mirrored front.'); }
function backReset() { commitFloat(); pushUndo(); if (E.pages.back) E.pages.back.fill(0); syncBack(); edChanged(true); edSay('Back reset to the base colour.'); }

/* ---- shapes ---- */
function shapeCells(a) {
  const out = [];
  if (a.kind === 'line') { line(a.a, a.b, (x, y) => out.push([x, y])); return out; }
  let bx = a.b.x, by = a.b.y;
  if (E.shift) { const d = Math.max(Math.abs(bx - a.a.x), Math.abs(by - a.a.y)); bx = a.a.x + Math.sign(bx - a.a.x || 1) * d; by = a.a.y + Math.sign(by - a.a.y || 1) * d; }
  const x0 = Math.min(a.a.x, bx), x1 = Math.max(a.a.x, bx), y0 = Math.min(a.a.y, by), y1 = Math.max(a.a.y, by);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, cx = x0 + w / 2, cy = y0 + h / 2;
  const inside = a.kind === 'rect' ? () => true : (x, y) => ((x + 0.5 - cx) / (w / 2)) ** 2 + ((y + 0.5 - cy) / (h / 2)) ** 2 <= 1.0001;
  const edge = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const X = x + dx, Y = y + dy; return X < x0 || X > x1 || Y < y0 || Y > y1 || !inside(X, Y); });
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y) && (E.shapeFill || edge(x, y))) out.push([x, y]);
  return out;
}

/* ---- view ---- */
function edFit(soft) {
  const w = ec.clientWidth || 600, h = ec.clientHeight || 500;
  const fits = (dw, dh) => Math.max(1, Math.min(48, Math.floor(Math.min((w - dw) / E.W, (h - dh) / E.H)))), beside = fits(430, 24);      // the status line and zoom buttons sit below the drawing, or beside it when there is room
  const z = Math.max(beside, fits(36, 78)), top = zz => zz === beside && beside > fits(36, 78) ? Math.round((h - E.H * zz) / 2) : Math.round((h - 52 - E.H * zz) / 2 + 4);
  if (soft && E.fitted && E.Z <= z) { E.ox = Math.round((w - E.W * E.Z) / 2); E.oy = top(E.Z); return; }
  E.Z = z; E.ox = Math.round((w - E.W * z) / 2); E.oy = top(z); E.fitted = true;
}
function zoomAt(f, cx, cy) {
  const z = Math.max(1, Math.min(64, E.Z * f)); if (z === E.Z) return;
  E.ox = cx - (cx - E.ox) * z / E.Z; E.oy = cy - (cy - E.oy) * z / E.Z; E.Z = z; edDraw();
}
let edRaf = 0;
function edDraw() { if (!edRaf) edRaf = requestAnimationFrame(edRender); }
function edRender() {
  edRaf = 0; const w = ec.clientWidth, h = ec.clientHeight; if (!w || !h) return;
  const dpr = Math.min(3, devicePixelRatio || 1), bw = Math.round(w * dpr), bh = Math.round(h * dpr);
  if (ec.width !== bw || ec.height !== bh) { ec.width = bw; ec.height = bh; }   // follow height changes too, or the drawing gets squashed
  const g = ex; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ec.width, ec.height);
  g.setTransform(bw / w, 0, 0, bh / h, 0, 0); g.imageSmoothingEnabled = false;
  const Z = E.Z, ox = E.ox, oy = E.oy;
  // transparent checkerboard
  const ck = Z >= 8 ? Z / 2 : Z >= 4 ? Z : Z * 4;
  g.fillStyle = '#f4f5f4'; g.fillRect(ox, oy, E.W * Z, E.H * Z); g.fillStyle = '#e1e4e3';
  for (let y = 0; y * ck < E.H * Z; y++) for (let x = 0; x * ck < E.W * Z; x++) if ((x + y) & 1) g.fillRect(ox + x * ck, oy + y * ck, Math.min(ck, E.W * Z - x * ck), Math.min(ck, E.H * Z - y * ck));
  // human-size reference (the default cultist at this size class's scale)
  if (E.ref && REF && !TASK.on) {
    const rows = bbox() ? bbox().h : ED_ROWS[E.cls];
    const k = (rows / SIZES[E.cls].f) / REF.H;        // a 32 mm human, in this drawing's cells
    const s = k * Z, rx = ox + (E.W * Z - REF.W * s) / 2, ry = oy + E.H * Z - REF.H * s;
    g.globalAlpha = 0.16; g.fillStyle = '#20262a';
    for (const key of REF.g.keys()) { const [x, y] = key.split(',').map(Number); g.fillRect(rx + (x - REF.x0) * s, ry + (y - REF.y0) * s, Math.ceil(s), Math.ceil(s)); }
    g.globalAlpha = 1;
  }
  // pixels
  const drawCells = (px, W, H, x0, y0) => { for (let v = 1; v <= E.pal.length; v++) { g.fillStyle = E.pal[v - 1];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = px[y * W + x]; if (q === v || (v === 1 && q === RAISED)) g.fillRect(ox + (x0 + x) * Z, oy + (y0 + y) * Z, Z, Z); } }
    const d = Math.max(2, Math.round(Z * 0.4)), o = (Z - d) / 2; g.fillStyle = '#F56425';      // raised pixels: an ember dot
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[y * W + x] === RAISED) g.fillRect(ox + (x0 + x) * Z + o, oy + (y0 + y) * Z + o, d, d); };
  drawCells(E.px, E.W, E.H, 0, 0);
  if (E.float) drawCells(E.float.data, E.float.w, E.float.h, E.float.x, E.float.y);
  // line / shape preview
  if (act && act.type === 'shape') { g.fillStyle = act.v ? edCol(act.v) : 'rgba(255,255,255,.8)'; const o = Math.floor((E.brush - 1) / 2);
    for (const [x, y] of shapeCells(act)) for (let dy = 0; dy < E.brush; dy++) for (let dx = 0; dx < E.brush; dx++) { g.fillRect(ox + (x + dx - o) * Z, oy + (y + dy - o) * Z, Z, Z); if (E.sym) g.fillRect(ox + (E.W - 1 - (x + dx - o)) * Z, oy + (y + dy - o) * Z, Z, Z); } }
  if (E.page === 'front' && E.tiny && !TASK.on) { const tb = tinyDetails(); if (tb.length) { g.save(); g.lineWidth = Math.max(1.5, Z / 7); g.strokeStyle = '#FFC531';
      g.setLineDash([Math.max(3, Z / 2.5), Math.max(2, Z / 4)]); for (const r of tb) g.strokeRect(ox + (r.x - .3) * Z, oy + (r.y - .3) * Z, (r.w + .6) * Z, (r.h + .6) * Z); g.restore(); } }
  // cells marked by the Back fit check that still have only the base colour
  if (E.page === 'back' && E.flags && E.flags.length === E.W * E.H) {
    g.save(); g.lineWidth = Math.max(1, Z / 6);
    for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) { const i = y * E.W + x; if (!E.flags[i] || E.px[i] !== 1) continue;
      const X = ox + x * Z, Y = oy + y * Z; g.fillStyle = 'rgba(245,166,35,.55)'; g.fillRect(X, Y, Z, Z);
      g.strokeStyle = '#F56425'; g.strokeRect(X + .5, Y + .5, Z - 1, Z - 1); }
    g.restore();
  }
  // grid
  if (E.grid && Z >= 6) { g.strokeStyle = 'rgba(30,40,45,.13)'; g.lineWidth = 1; g.beginPath();
    for (let x = 0; x <= E.W; x++) { g.moveTo(Math.round(ox + x * Z) + .5, oy); g.lineTo(Math.round(ox + x * Z) + .5, oy + E.H * Z); }
    for (let y = 0; y <= E.H; y++) { g.moveTo(ox, Math.round(oy + y * Z) + .5); g.lineTo(ox + E.W * Z, Math.round(oy + y * Z) + .5); } g.stroke(); }
  taskGuide(g, Z, ox, oy); apPaint(g, Z, ox, oy);
  g.strokeStyle = 'rgba(30,40,45,.45)'; g.lineWidth = 1; g.strokeRect(Math.round(ox) - .5, Math.round(oy) - .5, E.W * Z + 1, E.H * Z + 1);
  if (E.sym) { g.save(); g.strokeStyle = '#F56425'; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(ox + E.W * Z / 2, oy - 6); g.lineTo(ox + E.W * Z / 2, oy + E.H * Z + 6); g.stroke(); g.restore(); }
  // selection
  if (E.sel) { const r = E.sel, X = ox + r.x * Z, Y = oy + r.y * Z;
    g.save(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.strokeRect(X, Y, r.w * Z, r.h * Z); g.setLineDash([5, 4]); g.strokeStyle = '#111'; g.strokeRect(X, Y, r.w * Z, r.h * Z); g.restore(); }
  // brush hover
  if (E.hover && ['pencil', 'eraser', 'line', 'rect', 'ellipse'].includes(E.tool) && !act) { const o = Math.floor((E.brush - 1) / 2);
    g.strokeStyle = '#F56425'; g.lineWidth = 2; g.strokeRect(ox + (E.hover.x - o) * Z, oy + (E.hover.y - o) * Z, E.brush * Z, E.brush * Z); }
  const b = bbox();
  let left = 0; if (E.page === 'back' && E.flags && E.flags.length === E.W * E.H) for (let i = 0; i < E.flags.length; i++) if (E.flags[i] && E.px[i] === 1) left++;
  $('edStatus').textContent = (E.page === 'back' ? T('Back (seen from behind)') + ' · ' + (left ? T('{0} marked cells to paint', left) + ' · ' : '') : '') + T('{0} × {1} canvas', E.W, E.H) + ' · ' + (b ? T('drawing {0} × {1}', b.w, b.h) : T('empty')) + (E.hover ? ` · x ${E.hover.x} y ${E.hover.y}` : '');
  $('edZoom').textContent = `${Math.round(Z)}×`;
}

/* ---- pointer input ---- */
let act = null, spaceDown = false;
const ptrs = new Map();
function cellAt(e) { const r = ec.getBoundingClientRect(); return {x:Math.floor((e.clientX - r.left - E.ox) / E.Z), y:Math.floor((e.clientY - r.top - E.oy) / E.Z)}; }
ec.addEventListener('contextmenu', e => e.preventDefault());
ec.addEventListener('pointerdown', e => {
  try { ec.setPointerCapture(e.pointerId); } catch (err) {}
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2) {                           // two fingers: cancel the stroke, start pan/zoom
    if (act && act.undoMark !== undefined && E.undo.length > act.undoMark) restore(E.undo.pop());
    const [a, b] = [...ptrs.values()]; act = {type:'gesture', d:Math.hypot(a[0] - b[0], a[1] - b[1]), c:[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]}; edDraw(); return; }
  if (ptrs.size > 2) return;
  if (e.button === 1 || spaceDown) { act = {type:'pan', sx:e.clientX, sy:e.clientY, ox:E.ox, oy:E.oy}; ec.style.cursor = 'grabbing'; return; }
  const c = cellAt(e), tool = e.button === 2 ? 'eraser' : E.tool;
  const mark = E.undo.length;
  if (tool === 'pencil' || tool === 'eraser') { commitFloat(); pushUndo(); const v = tool === 'eraser' ? 0 : E.cur; act = {type:'paint', v, last:c, undoMark:mark}; dab(c.x, c.y, v); edChanged(); }
  else if (tool === 'line' || tool === 'rect' || tool === 'ellipse') { commitFloat(); E.shift = e.shiftKey; act = {type:'shape', kind:tool, a:c, b:c, v:E.cur}; edDraw(); }
  else if (tool === 'swap') { const from = at(c.x, c.y); if (from > 0 && from !== E.cur) { commitFloat(); pushUndo(); let n = 0; for (let i = 0; i < E.px.length; i++) if (E.px[i] === from) { E.px[i] = E.cur; n++; } edChanged(); edSay(T('{0} pixels changed colour.', n)); } }
  else if (tool === 'fill') { commitFloat(); const keep = snap(); if (flood(c, E.cur)) { E.undo.push(keep); E.redo = []; edChanged(); } }
  else if (tool === 'picker') { const v = at(c.x, c.y); if (v > 0) { E.cur = v; setTool(E.prevTool || 'pencil'); edPanel(); } }
  else if (tool === 'text') txDown(c);
  else if (tool === 'select' || tool === 'move') {
    if (tool === 'move' || inRect(c, E.sel)) {
      if (!E.float) { const r = E.sel || bbox(); if (!r) return; lift(r); }
      act = {type:'move', s:c, fx:E.float.x, fy:E.float.y}; ec.style.cursor = 'move';
    } else { commitFloat(); E.sel = null; act = {type:'select', a:c}; }
    edDraw();
  }
});
ec.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  const c = cellAt(e); E.hover = (c.x >= 0 && c.y >= 0 && c.x < E.W && c.y < E.H) ? c : null;
  if (!act) { edDraw(); return; }
  if (act.type === 'gesture' && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), cc = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const r = ec.getBoundingClientRect(); E.ox += cc[0] - act.c[0]; E.oy += cc[1] - act.c[1]; zoomAt(d / act.d, cc[0] - r.left, cc[1] - r.top); act.d = d; act.c = cc; edDraw(); return; }
  if (act.type === 'pan') { E.ox = act.ox + e.clientX - act.sx; E.oy = act.oy + e.clientY - act.sy; edDraw(); return; }
  if (act.type === 'paint') { line(act.last, c, (x, y) => dab(x, y, act.v)); act.last = c; edChanged(); return; }
  if (act.type === 'shape') { act.b = c; E.shift = e.shiftKey; edDraw(); return; }
  if (act.type === 'select') { const x0 = Math.min(act.a.x, c.x), y0 = Math.min(act.a.y, c.y);
    E.sel = clampRect({x:x0, y:y0, w:Math.abs(c.x - act.a.x) + 1, h:Math.abs(c.y - act.a.y) + 1}); edDraw(); return; }
  if (act.type === 'move') { E.float.x = act.fx + c.x - act.s.x; E.float.y = act.fy + c.y - act.s.y; E.sel = {x:E.float.x, y:E.float.y, w:E.float.w, h:E.float.h}; edDraw(); }
});
const endPtr = e => {
  ptrs.delete(e.pointerId);
  if (!act) return;
  if (act.type === 'gesture') { if (ptrs.size === 0) act = null; return; }
  if (act.type === 'shape') { pushUndo(); for (const [x, y] of shapeCells(act)) dab(x, y, act.v); edChanged(); }
  if (act.type === 'select' && E.sel && E.sel.w * E.sel.h === 1 && act.a) { const c = cellAt(e); if (c.x === act.a.x && c.y === act.a.y) E.sel = null; }
  act = null; ec.style.cursor = ''; edDraw(); edPanel();
};
ec.addEventListener('pointerup', endPtr); ec.addEventListener('pointercancel', endPtr);
ec.addEventListener('pointerleave', () => { E.hover = null; edDraw(); });
/* Wheel input: a touchpad pinch arrives as Ctrl+wheel and zooms; a touchpad two-finger scroll pans in both
   directions; a mouse wheel zooms (Shift+wheel pans sideways). The kind is decided per gesture so it can't flip midway. */
let wheelKind = null, wheelT = 0;
function wheelIsTouchpad(e) {
  if (e.deltaMode !== 0) return false;                                   // line/page steps: a mouse wheel
  if (e.deltaX !== 0) return true;                                       // sideways motion: a touchpad
  if (e.wheelDeltaY) return Math.abs(e.wheelDeltaY) % 120 !== 0;        // Chrome/Safari/Edge: a mouse wheel moves in notches of 120
  return Math.abs(e.deltaY) < 50 || !Number.isInteger(e.deltaY);         // small or fractional pixel steps
}
ec.addEventListener('wheel', e => { e.preventDefault(); const r = ec.getBoundingClientRect(), now = performance.now();
  if (e.ctrlKey || e.metaKey) { wheelT = now; zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top); return; }
  if (now - wheelT > 250 || !wheelKind) wheelKind = wheelIsTouchpad(e) ? 'pad' : 'mouse';
  else if (wheelKind === 'mouse' && e.deltaX !== 0) wheelKind = 'pad';
  wheelT = now;
  if (wheelKind === 'pad') { E.ox -= e.deltaX; E.oy -= e.deltaY; edDraw(); }
  else if (e.shiftKey) { E.ox -= e.deltaY || e.deltaX; edDraw(); }
  else zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top); }, {passive:false});
new ResizeObserver(() => { if (!E.fitted) edFit(); edDraw(); }).observe(ec);

/* ---- panel ---- */
function setTool(t) { if (t !== E.tool) { if (E.tool === 'text') txLeave(t); if (!['select', 'move'].includes(t)) commitFloat(); if (t === 'picker') E.prevTool = E.tool; E.tool = t; if (t === 'text') txStart(); } edPanel(); edDraw(); }
function edPanel() {
  document.querySelectorAll('#edBar [data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === E.tool));
  $('edBar').querySelector('[data-act=sym]').setAttribute('aria-pressed', E.sym);
  edRoot.querySelector('[data-act=undo]').disabled = !E.undo.length; edRoot.querySelector('[data-act=redo]').disabled = !E.redo.length;
  const counts = E.pal.map(() => 0); let nR = 0; for (const v of E.px) if (v === RAISED) nR++; else if (v) counts[v - 1]++;
  $('edSlots').innerHTML = E.pal.map((c, i) => `<div class="slot" role="button" tabindex="0" data-s="${i + 1}" aria-pressed="${E.cur === i + 1}" aria-label="${T('Draw with colour {0}', i + 1)}">
    <input type="color" value="${c}" data-c="${i}" aria-label="${T('Change colour {0}', i + 1)}">
    <div class="nm">${i === 0 ? T('Base layer / outline') : T('Colour {0}', i + 1)}<small>${c} · ${T('key {0}', i + 1)} · ${counts[i]} px</small></div>
    ${i > 0 ? `<button type="button" class="x" data-del="${i}" title="${T('Remove this colour')}" aria-label="${T('Remove colour {0}', i + 1)}">×</button>` : '<span></span>'}</div>`).join('')
    + (E.page === 'front' ? `<div class="slot slot-r" role="button" tabindex="0" data-s="${RAISED}" aria-pressed="${E.cur === RAISED}" aria-label="${T('Draw raised outline pixels')}">
    <span class="rsw" style="background:${E.pal[0]}"><i></i></span>
    <div class="nm">${T('Raised outline')}<small>${T('base colour, printed raised')} · ${T('key {0}', 'R')} · ${nR} px</small></div><span></span></div>` : '');
  $('edAddCol').disabled = E.pal.length >= 8;
  $('edColNote').textContent = E.pal.length > maxCols() ? T('The mini style uses at most {0} colours.', maxCols()) : '';
  $('edFive').checked = E.five;
  document.querySelectorAll('#edBrush button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.b === E.brush));
  $('edSizes').innerHTML = Object.entries(SIZES).map(([k, z]) => `<button type="button" data-s="${k}" aria-pressed="${k === E.cls}"><span>${z.label}</span><small>${T('{0}–{1} rows', ED_RANGE[k][0], ED_RANGE[k][1])}</small></button>`).join('');
  if (document.activeElement !== $('edW')) $('edW').value = E.W; if (document.activeElement !== $('edH')) $('edH').value = E.H;
  $('edRefOn').checked = E.ref;
  edRoot.querySelector('[data-act=grid]').setAttribute('aria-pressed', E.grid);
  $('edBrushGrp').hidden = !['pencil', 'eraser', 'line', 'rect', 'ellipse'].includes(E.tool);
  $('edShapeGrp').hidden = !['rect', 'ellipse'].includes(E.tool);
  txPanel();
  $('edQuick').innerHTML = E.pal.map((c, i) => `<button type="button" data-q="${i + 1}" aria-pressed="${E.cur === i + 1 && E.tool !== 'eraser'}" style="background:${c}" data-tip="quick" aria-label="${T('Draw with colour {0}', i + 1)}"><i>${i + 1}</i></button>`).join('')
    + (E.page === 'front' ? `<button type="button" class="q-r" data-q="${RAISED}" aria-pressed="${E.cur === RAISED && E.tool !== 'eraser'}" style="background:${E.pal[0]}" data-tip="quick" aria-label="${T('Draw raised outline pixels')}"><i>R</i></button>` : ''); $('edOT').value = E.ot; $('edOS').value = E.os;
  document.querySelectorAll('#edPages button').forEach(b => b.setAttribute('aria-pressed', b.dataset.page === E.page));
  document.querySelectorAll('#edShape button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.f === '1') === E.shapeFill));
  $('edFrontOnly').hidden = E.page === 'back'; $('edBackBox').hidden = E.page !== 'back';
  $('edOpenTxt').textContent = T(E.page === 'back' ? 'Open back' : 'Open');
  if (document.activeElement !== $('edName')) $('edName').value = E.name || '';
  $('edClearMarks').hidden = !(E.flags && E.pages.back && E.flags.length === E.W * E.H && E.flags.some((v, i) => v && E.pages.back[i] === 1));
  sidesDraw();
  const pal = (nm, cols, i, mine) => `<div class="pp"><button type="button" class="pal-b" data-p="${mine ? 'm' : 'p'}${i}" title="${T('Use the {0} palette', esc(mine ? nm : T(nm)))}"><span class="sws">${['#000000', ...cols].map(c => `<i style="background:${c}"></i>`).join('')}</span><span>${esc(mine ? nm : T(nm))}</span></button>${mine ? `<button type="button" class="x" data-pdel="${i}" aria-label="${T('Delete {0}', esc(nm))}">×</button>` : ''}</div>`;
  $('edPals').innerHTML = PALETTES.map(([n, c], i) => pal(n, c, i, false)).join('');
  $('edMyPals').innerHTML = myPalettes.length ? myPalettes.map(([n, c], i) => pal(n, c, i, true)).join('') : `<p class="status">${T('Palettes you save appear here.')}</p>`;
  $('edChecks').innerHTML = checks().map(c => `<li><span class="${c.ok ? 'ok' : c.soft ? 'soft' : 'no'}">${c.ok ? '✓' : c.soft ? '!' : '✗'}</span><span>${esc(c.t)}</span>${c.fix ? `<button type="button" data-fix="${c.fix}">${T(c.fix === 'ground' ? 'Add ground' : 'Auto-outline')}</button>` : '<span></span>'}</li>`).join('');
}
let edSaveT = 0;
function edTouch() { clearTimeout(edSaveT); edSaveT = setTimeout(() => { try {
  const enc = a => { let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); };
  localStorage.setItem('lmm-editor-v1', JSON.stringify({W:E.W, H:E.H, pal:E.pal, cls:E.cls, name:E.name, id:E.docId, from:E.from, fix:E.fix, px:enc(E.pages.front), back:E.pages.back ? enc(E.pages.back) : null})); } catch (e) {} }, 600); }
function edChanged(full) { if (E.page === 'back') syncBack(); edDraw(); edTouch(); drawMoved(); clearTimeout(edChanged.t); edChanged.t = setTimeout(edPanel, full ? 0 : 150); }

edRoot.addEventListener('click', e => { const b = e.target.closest('button[data-tool],button[data-act]'); if (!b) return;
  if (b.dataset.tool) return setTool(b.dataset.tool);
  const a = b.dataset.act, r = ec.getBoundingClientRect();
  ({undo, redo, copy:() => copySel(false), cut:() => copySel(true), paste, delete:delSel, flipH:() => flipRegion(true), flipV:() => flipRegion(false),
    sym:() => { E.sym = !E.sym; edPanel(); edDraw(); }, centre:() => { const b = bbox(E.pages.front); if (!b) return; commitFloat(); const dx = Math.floor((E.W - b.w) / 2) - b.x, dy = E.H - b.h - b.y; if (!dx && !dy) return edSay('Already centred.'); pushUndo(); reshape(E.W, E.H, dx, dy); edChanged(true); }, grid:() => { E.grid = !E.grid; edPanel(); edDraw(); }, help:toggleHelp, zoomIn:() => zoomAt(1.25, r.width / 2, r.height / 2), zoomOut:() => zoomAt(0.8, r.width / 2, r.height / 2), fit:() => { edFit(); edDraw(); }})[a]?.(); });
$('edSlots').addEventListener('click', e => { if (e.target.matches('input')) return;
  const d = e.target.closest('[data-del]'); if (d) { const i = +d.dataset.del; commitFloat(); pushUndo();
    for (const Q of [E.pages.front, E.pages.back]) if (Q) for (let k = 0; k < Q.length; k++) { if (Q[k] === RAISED) continue; if (Q[k] === i + 1) Q[k] = 0; else if (Q[k] > i + 1) Q[k]--; }
    E.pal.splice(i, 1); if (E.cur > E.pal.length && E.cur !== RAISED) E.cur = E.pal.length; edChanged(true); return; }
  const s = e.target.closest('[data-s]'); if (s) { E.cur = +s.dataset.s; if (['eraser', 'picker'].includes(E.tool)) setTool('pencil'); edPanel(); } });
$('edSlots').addEventListener('keydown', e => { const s = e.target.closest('[data-s]'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); E.cur = +s.dataset.s; edPanel(); } });
$('edSlots').addEventListener('input', e => { const i = e.target.dataset.c; if (i === undefined) return; if (!E.palUndo) { E.palUndo = true; pushUndo(); } E.pal[+i] = e.target.value; edDraw(); edTouch(); drawMoved(); });
$('edSlots').addEventListener('change', e => { if (e.target.dataset.c !== undefined) { E.palUndo = false; edPanel(); } });
$('edTiny').onchange = e => { E.tiny = e.target.checked; edDraw(); };
$('edFive').onchange = e => { E.five = e.target.checked; try { localStorage.setItem('lmm-five-v1', E.five ? '1' : '0'); } catch (er) {}
  if (E.five && E.pal.length === 4) { commitFloat(); pushUndo(); E.pal.push('#4d86b3'); edChanged(true); edSay(T('Added a fifth colour slot for the external spool.')); }
  else { edPanel(); edSay(T(E.five ? 'Fifth colour is on: the mini style allows 5 colours including black.' : 'Fifth colour is off: the mini style allows 4 colours including black.')); } };
$('edAddCol').onclick = () => { if (E.pal.length >= 8) return; pushUndo(); E.pal.push(['#e3dcc6', '#6c3fa0', '#8fe04a', '#4d86b3', '#d0662a', '#7aa83a', '#c8332f'][E.pal.length % 7]); E.cur = E.pal.length; edChanged(true); };
$('edBrush').onclick = e => { const b = e.target.closest('button'); if (b) { E.brush = +b.dataset.b; edPanel(); edDraw(); } };
$('edSizes').onclick = e => { const b = e.target.closest('button'); if (b) { E.cls = b.dataset.s; edPanel(); edDraw(); edTouch(); drawMoved(); } };
$('edRecommend').onclick = () => { const H2 = ED_ROWS[E.cls], b = bbox(), W2 = Math.max(H2, b ? b.w + 4 : 0); resizeCanvas(Math.min(256, Math.round(W2 * 1.15)), H2 + 2, $('edAnchor').value); edSay(T('Canvas is now {0} × {1}. Recommended drawing height for {2}: {3}–{4} rows.', E.W, E.H, SIZES[E.cls].label, ED_RANGE[E.cls][0], ED_RANGE[E.cls][1])); };
$('edResize').onclick = () => resizeCanvas(+$('edW').value, +$('edH').value, $('edAnchor').value);
$('edQuick').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; E.cur = +b.dataset.q; if (['eraser', 'picker', 'select', 'move'].includes(E.tool)) setTool('pencil'); edPanel(); };
$('edRefOn').onchange = e => { E.ref = e.target.checked; edDraw(); };
$('edOT').onchange = e => { E.ot = +e.target.value; };
$('edOS').onchange = e => { E.os = e.target.value; };
$('edOutline').onclick = autoOutline; $('edGround').onclick = addGround;
$('edPages').onclick = e => { const b = e.target.closest('button'); if (b) setPage(b.dataset.page); };
$('edShape').onclick = e => { const b = e.target.closest('button'); if (b) { E.shapeFill = b.dataset.f === '1'; edPanel(); } };
$('edBackFront').onclick = backFromFront;
$('edName').addEventListener('input', e => { E.name = e.target.value; if (LINKED) { S.name = E.name; $('projName').value = E.name; } edTouch(); docState(); });
$('edName').addEventListener('change', e => { E.name = e.target.value.trim() || 'drawing'; e.target.value = E.name; edTouch(); });
$('edClearMarks').onclick = () => { E.flags = null; edPanel(); edDraw(); }; $('edBackReset').onclick = backReset;
function applyPalette(nm, cols) { commitFloat(); pushUndo(); E.pal = ['#000000', ...cols, ...E.pal.slice(1 + cols.length)]; if (E.cur > E.pal.length && E.cur !== RAISED) E.cur = 2; edChanged(true); edSay(T('Using the {0} palette. Undo switches back.', T(nm))); }
$('edPalCard').addEventListener('click', e => {
  const d = e.target.closest('[data-pdel]'); if (d) { myPalettes.splice(+d.dataset.pdel, 1); try { localStorage.setItem('lmm-palettes', JSON.stringify(myPalettes)); } catch (er) {} edPanel(); return; }
  const b = e.target.closest('[data-p]'); if (!b) return; const mine = b.dataset.p[0] === 'm', i = +b.dataset.p.slice(1);
  const [nm, cols] = mine ? myPalettes[i] : PALETTES[i]; applyPalette(nm, cols); });
$('edSavePal').onclick = () => { const cols = E.pal.slice(1, maxCols()); if (!cols.length) return;
  const nm = ($('edPalName').value || '').trim() || T('My palette {0}', myPalettes.length + 1); myPalettes.push([nm, cols]); $('edPalName').value = '';
  try { localStorage.setItem('lmm-palettes', JSON.stringify(myPalettes)); } catch (e) {} edPanel(); edSay(T('Saved "{0}".', nm)); };
$('edChecks').onclick = e => { const b = e.target.closest('[data-fix]'); if (!b) return; setPage('front'); (b.dataset.fix === 'ground' ? addGround : autoOutline)(); };
function drawNew() { taskEnd(); docStash(); commitFloat(); Object.assign(S, OWN0); const H2 = ED_ROWS[E.cls] + 2; E.W = Math.round(H2 * 1.1); E.H = H2; E.pages.front = new Uint8Array(E.W * E.H); E.pages.back = null; E.page = 'front'; E.px = E.pages.front; E.sel = null; E.float = null; E.flags = null;
  E.undo = []; E.redo = []; E.docId = null; E.name = ''; E.cur = 1; if (E.tool !== 'pencil') setTool('pencil'); edFit(); edChanged(true); }
$('edNew').onclick = async () => { const had = E.undo.length && bbox(E.pages.front) && docDirty(); drawNew(); if (had) toast(T('Your last drawing is in My minis.'), {id:'ed'}); };
$('edOpen').onchange = async e => { const fs = [...(e.target.files || [])]; e.target.value = ''; if (fs.length === 1 && E.page === 'front' && await phWants(fs[0])) { phOpen(fs[0], true); return; } if (E.page === 'front') { docStash(); E.docId = null; } if (fs.length > 1) openPairInEditor(fs); else if (fs[0]) openInEditor(fs[0]); };
async function openPairInEditor(list) {
  const {front, back} = pairFiles(list);
  if (E.page === 'back') setPage('front');
  await openInEditor(front); if (!bbox(E.pages.front)) return;
  setPage('back');
  try { await openBackInEditor(back); } catch (e) { console.error(e); setPage('front'); edSay(e.message || 'Could not open that file.'); return; }
  const said = $('edMsg').textContent;
  setPage('front'); edPanel(); edDraw();
  edSay(T('Opened {0} as the front and {1} as the back.', front.name, back.name) + (/marked|left out|mirrored|scaled|moved|lined up/.test(said) ? ' ' + said : ''));
}
$('edSvg').onclick = () => { commitFloat(); const back = E.page === 'back', s = back ? toBackSVG() : toSVG(); if (!s) return edSay('Draw something first.'); saveDrawing(slug(E.name) + (back ? '_back' : '') + '.svg', new Blob([s], {type:'image/svg+xml'})); };
/* both faces: the back page, or the plain base-colour back when none was painted */
function bothPages() { const F = E.pages.front; if (!bbox(F)) return null; let B = E.pages.back; if (B) syncBack(); else { const keep = E.pages.back; E.pages.back = new Uint8Array(E.W * E.H); syncBack(); B = E.pages.back; E.pages.back = keep; } return {F, B}; }
function bothSVG() { const P = bothPages(); if (!P) return null; const keep = E.pages.back; E.pages.back = P.B; try { return {front:toSVG(), back:toBackSVG()}; } finally { E.pages.back = keep; } }
$('edSvg2').onclick = async () => { commitFloat(); const s = bothSVG(); if (!s) return edSay('Draw something first.'); const n = slug(E.name);
  await saveMany([{name:n + '.svg', blob:new Blob([s.front], {type:'image/svg+xml'})}, {name:n + '_back.svg', blob:new Blob([s.back], {type:'image/svg+xml'})}], edSay); };
$('edPng2').onclick = async () => { commitFloat(); const P = bothPages(); if (!P) return edSay('Draw something first.');
  const k = +$('edPngScale').value, n = slug(E.name), sfx = k > 1 ? '@' + k + 'x' : '';
  await saveMany([{name:`${n}${sfx}.png`, blob:await pagePNG(P.F, k)}, {name:`${n}_back${sfx}.png`, blob:await pagePNG(P.B, k)}], edSay); };
$('edShare').onclick = async () => { commitFloat(); await edShare(); };
$('edQR').onclick = () => { commitFloat(); if (E.pages.back) syncBack(); shareLink(docSnap()); };
$('edPng').onclick = async () => { commitFloat(); const k = +$('edPngScale').value, b = await toPNG(k); if (!b) return edSay('Draw something first.'); save(`${slug(E.name)}${E.page === 'back' ? '_back' : ''}${k > 1 ? '@' + k + 'x' : ''}.png`, b, edSay); };
$('edToMini').onclick = async () => { commitFloat(); if (!bbox(E.pages.front)) return edSay('Draw something first.'); go('mini'); };

/* ---- keyboard ---- */
document.addEventListener('keydown', e => {
  if (e.key === '?' && !(e.target.closest && e.target.closest('input,select,textarea')) && $('lock').hidden) { toggleHelp(); return; }
  if (VIEW !== 'draw' || !$('cmd').hidden || !$('ask').hidden || !$('lock').hidden || !$('edHelp').hidden || !e.target.closest || e.target.closest('input,select,textarea')) return;
  const k = e.key, mod = e.ctrlKey || e.metaKey;
  if (k === ' ') { spaceDown = true; ec.style.cursor = 'grab'; e.preventDefault(); return; }
  if (mod) {
    const m = {z:() => (e.shiftKey ? redo() : undo()), y:redo, c:() => copySel(false), x:() => copySel(true), v:paste,
      a:() => { commitFloat(); E.sel = {x:0, y:0, w:E.W, h:E.H}; setTool('select'); }}[k.toLowerCase()];
    if (m) { e.preventDefault(); m(); edDraw(); } return;
  }
  const tools = {b:'pencil', e:'eraser', g:'fill', c:'swap', i:'picker', l:'line', u:'rect', o:'ellipse', t:'text', m:'select', v:'move'};
  if (k === 'f' || k === 'F') { E.shapeFill = !E.shapeFill; edPanel(); return; }
  if (k === 'p' || k === 'P') { setPage(E.page === 'front' ? 'back' : 'front'); return; }
  if (tools[k.toLowerCase()] && !e.altKey) { if (k.toLowerCase() === 't') e.preventDefault(); setTool(tools[k.toLowerCase()]); return; }
  if (/^[1-8]$/.test(k) && +k <= E.pal.length) { E.cur = +k; edPanel(); return; }
  if ((k === 'r' || k === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey && E.page === 'front') { E.cur = RAISED; if (['eraser', 'picker', 'select', 'move'].includes(E.tool)) setTool('pencil'); edPanel(); return; }
  if (k === 's' || k === 'S') { E.sym = !E.sym; edPanel(); edDraw(); return; }
  if (k === 'h' || k === 'H') { flipRegion(!e.shiftKey); return; }
  if (k === '[') { E.brush = Math.max(1, E.brush - 1); edPanel(); edDraw(); return; }
  if (k === ']') { E.brush = Math.min(3, E.brush + 1); edPanel(); edDraw(); return; }
  if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); delSel(); return; }
  if (k === 'Escape') { commitFloat(); E.sel = null; edDraw(); edPanel(); return; }
  if (k === '#') { E.grid = !E.grid; edPanel(); edDraw(); return; }
  if (k === 'Enter') { commitFloat(); edDraw(); return; }
  const r = ec.getBoundingClientRect();
  if (k === '+' || k === '=') { zoomAt(1.25, r.width / 2, r.height / 2); return; }
  if (k === '-' || k === '_') { zoomAt(0.8, r.width / 2, r.height / 2); return; }
  if (k === '0') { edFit(); edDraw(); return; }
  const arrows = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]}[k];
  if (arrows && (E.sel || E.float)) { e.preventDefault(); if (!E.float) lift(E.sel); E.float.x += arrows[0]; E.float.y += arrows[1]; E.sel = {x:E.float.x, y:E.float.y, w:E.float.w, h:E.float.h}; edDraw(); }
});
document.addEventListener('keydown', e => { if (VIEW !== 'mini' || !(e.ctrlKey || e.metaKey) || e.target.closest('input,select,textarea')) return; const k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); (k === 'y' || e.shiftKey ? $('miniRedo') : $('miniUndo')).click(); } });
document.addEventListener('keyup', e => { if (e.key === ' ') { spaceDown = false; ec.style.cursor = ''; } });

