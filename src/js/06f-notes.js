/* ================= test print notes: how a drawing came out, with photos. One bad print of a drawing warns before the same drawing is printed at that size, or smaller, again ================= */
/* a note: {id, t (when), k (the drawing), v (good, ok, bad), tags, txt, ph (number of photos, kept under 'ph:' + id), h (figure height in mm), u (one pixel in mm), z (size), n (name), d (packed mini, exactly as it was printed), log (the plate it was on)} */
const NT = {list:[], ready:null, keys:new WeakMap()};
const NV = {good:['Good', '#4FA055'], ok:['Okay', '#E0A32B'], bad:['Bad', '#D8452E']};
const NTAGS = {broke:['Broke off', 'Make thin parts at least 2 pixels wide, or print it a size larger.'], lost:['Small details missing', 'Make small details 2 pixels wide, or print it larger.'], bled:['Colours bled', 'Turn on “Clean colour edges”, and raise the flushing volumes in Bambu Studio a little.'],
  loose:['Came loose from the plate', 'Wash the build plate with dish soap and add a brim.'], strings:['Strings', 'Dry the filament before the next print.'], rough:['Rough surface', 'Turn on ironing for the top surfaces in Bambu Studio.'], base:['Did not fit its base', 'Change the slot clearance by 0.05 mm and print only the base again.']};
function ntLoad() { return NT.ready || (NT.ready = kvGet('notes', []).then(v => { NT.list = Array.isArray(v) ? v.filter(n => n && n.id && n.k && NV[n.v]) : []; ntTold(); })); }
const ntTold = () => document.dispatchEvent(new Event('forge-notes')), ntSave = () => { kvSet('notes', NT.list); ntTold(); };
/* a short name for a drawing that stays the same in other colours and other sizes */
function gridKey(G) {
  if (!G) return ''; let k = NT.keys.get(G); if (k) return k; let x0 = G.W, y0 = G.H, x1 = -1, y1 = -1; const F = G.front; for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) if (F[y * G.W + x] >= 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 < 0) return '';
  let a = 0x811c9dc5, b = 0x9e3779b9; const no = new Map(), put = v => { a = Math.imul(a ^ v, 16777619); b = Math.imul(b ^ (v + (b >>> 15)), 2246822519); }; put(x1 - x0 + 1); put(y1 - y0 + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = F[y * G.W + x]; if (v >= 0 && !no.has(v)) no.set(v, no.size + 1); put(v < 0 ? 0 : no.get(v)); } NT.keys.set(G, k = (a >>> 0).toString(36) + (b >>> 0).toString(36)); return k;
}
const openKey = () => S.kind === 'ring' && S.rgK !== 'sign' ? 'ring' : gridKey(S.grid);
/* what a note keeps about a mini: the drawing, its size and the mini itself */
function ntOf(d) { return withMini(d, () => { const P = params(); return {k:openKey(), h:+(P.flat ? P.figW : P.figH).toFixed(1), u:+P.cell.toFixed(3), z:S.size, n:d.name, d:docPack(d)}; }); }
/* the last print of this drawing that counts at this height: a bad one at this height or taller, unless a good one at this height or smaller came after it */
function ntWarn(k, h) { if (!k) return null; for (const n of NT.list.filter(n => n.k === k).sort((p, q) => q.t - p.t)) { if (n.v === 'good' && n.h <= h + 0.3) return null; if ((n.v === 'bad' || (n.v === 'ok' && n.tags.length)) && n.h >= h - 0.3) return n; } return null; }
const ntWhat = n => n.tags.length ? n.tags.map(t => T(NTAGS[t][0])).join(', ') : n.v === 'bad' ? T('it came out badly') : T(NV[n.v][0]);
const ntSay = n => T('Last test print, {0} mm tall: {1}.', loc(fx(n.h, 0)), ntWhat(n)) + (n.tags.length ? ' ' + n.tags.map(t => T(NTAGS[t][1])).join(' ') : '');
/* the newest note about a drawing, whatever its size */
const ntLast = d => { const k = d && (ntOf(d) || {}).k; return k ? NT.list.filter(n => n.k === k).sort((p, q) => q.t - p.t)[0] || null : null; };
const ntNow = P => ntWarn(openKey(), P.flat ? P.figW : P.figH);
