/* ================= free shapes as pieces of their own (kind `free`) =================
   FREE[k]: {s(q): the shape (06zzzg-free.js), q its choices as a word, h: step of the net in mm, more(q): bodies with clear edges that go with it, [[letter, body]…] in mm; a shape with `off` consists of those alone}. S.moR: k which shape, q its choices, h how many mm a unit has, × 100, c the colours, letter:hex with ~ between.
   The piece keeps the place that its shape has: 0, 0 of the shape is where `at` puts it */
const FREE = {}, freMemo = new Map(), freDocs = new Map();
Object.assign(MORE, {free:{n:'Smooth 3D piece', h:[200, 20, 800], k:'', q:'', c:'', b:0}}); KINDS.free = MORE.free.n; FLAT.free = NOCLASS.free = 1;
/* without the crumbs: what hangs together and is a dot, a needle or a thin sheet is left out. For shapes of one colour (clean:1) */
function freWhole(b) {
  const n = b.pos.length / 3, P = new Int32Array(n).map((_, i) => i), f = i => { while (P[i] !== i) i = P[i] = P[P[i]]; return i; }, m = new Map(); for (let i = 0; i < b.idx.length; i += 3) { const r = f(b.idx[i]); P[f(b.idx[i + 1])] = r; P[f(b.idx[i + 2])] = r; }
  for (let i = 0; i < n; i++) { const r = f(i); let v = m.get(r); if (!v) m.set(r, v = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let j = 0; j < 3; j++) { const q = b.pos[i * 3 + j]; if (q < v[j]) v[j] = q; if (q > v[j + 3]) v[j + 3] = q; } } const good = new Map([...m].map(([r, v]) => { const s = [v[3] - v[0], v[4] - v[1], v[5] - v[2]].sort((p, q) => p - q); return [r, s[2] >= 1.2 && s[1] >= 1 && s[0] >= 0.45]; })); if ([...good.values()].every(Boolean)) return b;
  const no = new Int32Array(n).fill(-1), pos = [], idx = []; for (const i of b.idx) { if (!good.get(f(i))) continue; if (no[i] < 0) { no[i] = pos.length / 3; pos.push(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]); } idx.push(no[i]); } return Object.assign({}, b, {pos, idx});
}
/* the bodies of a shape in mm: {l: [[letter, body]…] moved to 0, 0, x, y: where that corner was, w, d, h}. They take a moment, so the last ones are kept */
function freBodies(k, q, u) {
  const key = [k, q, u].join('|'); let r = freMemo.get(key); if (r) return r; const F = FREE[k], S_ = F.s(q), l = (S_.off ? [] : S_.clean ? freNet(S_, u, S_.h || F.h || 0.7).map(([v, b]) => [v, freWhole(b)]) : freNet(S_, u, F.h || 0.7)).concat(F.more ? F.more(q) : []), lo = [1e9, 1e9], hi = [-1e9, -1e9, 0]; for (const [, b] of l) for (let i = 0; i < b.pos.length; i += 3) { lo[0] = Math.min(lo[0], b.pos[i]); lo[1] = Math.min(lo[1], b.pos[i + 1]); hi[0] = Math.max(hi[0], b.pos[i]); hi[1] = Math.max(hi[1], b.pos[i + 1]); hi[2] = Math.max(hi[2], b.pos[i + 2]); }
  for (const [, b] of l) for (let i = 0; i < b.pos.length; i += 3) { b.pos[i] -= lo[0]; b.pos[i + 1] -= lo[1]; } r = {l, x:lo[0], y:lo[1], w:hi[0] - lo[0], d:hi[1] - lo[1], h:hi[2]}; if (freMemo.size > 47) freMemo.delete(freMemo.keys().next().value); freMemo.set(key, r); return r;
}
function freeParams(P, o) { const B = FREE[o.k] ? freBodies(o.k, o.q || '', o.h / 100) : {l:[], x:0, y:0, w:10, d:10, h:2}, {w, d, h} = B; Object.assign(P, {brim:+o.b || 0, cell:1.2, T:h, backD:0, ft:r02(h), figW:w, figH:d, tabCx:w / 2, raiseTop:h, rN:0, nSunk:0, sinkD:0, ring:null, reliefIdx:[], levels:[], hull:[[0, 0], [w, 0], [w, d], [0, d]], pn:{ox:-B.x, oy:-B.y}, fe:Object.assign(o, {B})}); for (const q of Object.keys(P.tops)) P.tops[q] = r02(h); P.say = () => 'Smooth 3D'; return P; }
function buildFree(G, P) { const o = P.fe, at = bqLetters(o.c), parts = new Map(), ci = v => { const h = '#' + (at[v] || ''), i = S.colors.findIndex(c => c.toLowerCase() === h); return i < 0 ? S.slab : i; }; for (const [v, b] of o.B.l) thMerge(parts, S.mono ? S.slab : ci(v), b); return {P, parts:[...parts.values()].sort((a, b) => a.ci - b.ci), warn:[]}; }
TH_KIND.free = [freeParams, buildFree]; UP_KIND.free = UP_KIND.steps;
/* a shape as a document. cols: {letter: colour}, o: one (everything in one colour), brim. Its picture shows it from above */
function freDoc(name, k, q, u, cols, o = {}) {
  const hex = v => (o.one || cols[v] || '#8a8a8a').toLowerCase(), key = JSON.stringify([name, k, q, u, cols, o]); let d = freDocs.get(key); if (d) return d; const S_ = FREE[k].s(q), used = [...new Set(freBodies(k, q, u).l.map(v => v[0]))], g = freCubes(S_, 0.12, S_.grain || 1), {W, D, H, L} = g, pal = [], no = {}, f = new Uint8Array(W * D), main = hex(used[0]);
  for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) for (let z = H - 1; z >= 0; z--) { const v = L[(z * D + y) * W + x]; if (v === '.') continue; const h = hex(v); if (!no[h]) no[h] = pal.push(h); f[(D - 1 - y) * W + x] = no[h]; break; }
  const have = new Set(pal), more = [...new Set(used.map(hex))].filter(h => !have.has(h)), t = Date.now(); d = {id:null, name, W, H:D, cls:'medium', pal, f, b:Uint8Array.from(f), s:Object.assign({kind:'free', moR:thRec('free', {k, q, h:Math.round(u * 100), b:o.brim || 0, c:used.map(v => v + ':' + hex(v).slice(1)).join('~')}), wm:false, col:{slab:main, base:main, wm:main}}, more.length ? {xc:more.join(',')} : null, o.one ? {mono:1, monoC:o.one} : null), t, u:t};
  if (freDocs.size > 90) freDocs.clear(); freDocs.set(key, d); return d;
}
