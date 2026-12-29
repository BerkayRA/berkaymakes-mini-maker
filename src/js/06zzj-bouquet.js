/* ================= a bouquet: flat flowers of pixels or flowers made of cubes, on stems, in a vase that holds every stem at its own angle, with a card (25zp-bouquetui.js has the window) =================
   Flat: a drawing with its stem, BQ.u mm for one pixel, coloured on both sides, it prints lying (kind panel). Cubes: the head prints standing (kind bloom), its stem lying; the stem goes into the head from below.
   The vase (kind vase) prints standing, in one colour. Nothing hangs in the air: where a cube sticks out, a slope of 45 degrees leads to it from below. */
Object.assign(MORE, {bloom:{n:'Flower made of cubes', h:[30, 5, 90], k:'tulip', u:2.4, c:''}, vase:{n:'Pixel vase', h:[60, 20, 120], n:7, u:3.6, p:'hearts', s:5}});
for (const k of ['bloom', 'vase']) { KINDS[k] = MORE[k].n; FLAT[k] = NOCLASS[k] = 1; }
const BQ = {u:1.6, t:3.4, r:0.8, stem:4.8, play:0.25, deep:30, q:0.2, hole:9};
/* colours by letter: a the petals, b their second colour or the middle, g stems and leaves, k the lines */
const BQ_COL = {g:'#2f7d3a', k:'#111111'};
/* the flat blossoms, seen from the front. The stem (three pixels) begins under the middle of the last row */
const BQ_FLAT = {
  tulip:['.a.....a.....a.', '.aa...aaa...aa.', 'aaa..aaaaa..aaa', 'aaak.aaaaa.kaaa', 'aaaakaaaaakaaaa', 'aaaaakaaakaaaaa', 'aaaaakaaakaaaaa', 'aaaaaakakaaaaaa', 'aaaaaakakaaaaaa', 'aaaaaaakaaaaaaa', 'aaaaaaakaaaaaaa', '.aaaaaakaaaaaa.', '.aaaaaaaaaaaaa.', '..aaaaaaaaaaa..', '...aaaaaaaaa...', '.....ggggg.....'],
  rose:['.....aaaaaaa.....', '...aaakkkkkaaa...', '..aakkaaaaakkaa..', '.aakaaaakkaaakaa.', '.akaaakkaakkaaka.', 'aakaakaakaakaakaa', 'aakakaakakakaakaa', 'aakakaakkaakakaaa', 'aakaakaaaakaakaaa', 'aaakaakkkkaakaaaa', '.aaakaaaaaakaaaa.', '.kaaakkkkkkaaaak.', '.akkaaaaaaaaakka.', '..aakkkkkkkkkaa..', '...aaaaaaaaaaa...', '...gg.ggggg.gg...'],
  lavender:['...a...', '..aaa..', '..aaa..', '.aaaaa.', '..aga..', '.aagaa.', 'aaagaaa', '.aagaa.', '..ggg..', '.aagaa.', 'aaagaaa', '.aagaa.', '..ggg..', '.aagaa.', 'aaagaaa', '.aagaa.', '..ggg..', '.aagaa.', 'aaagaaa', '.aagaa.', '..ggg..', '..aga..'],
  leaf:['...g...', '..ggg..', '..gkg..', '..ggg..', 'gg.g.gg', 'gkggkgg', '.gggkg.', '...ggg.', 'gg.g.gg', 'gkggkgg', '.gggkg.', '...ggg.', 'gg.g.gg', 'gkggkgg', '.gggkg.', '...ggg.', 'gg.g.gg', 'gkggkgg', '.gggkg.', '..ggg..'],
};
/* a daisy: eight petals around a disc */
BQ_FLAT.daisy = Array.from({length:19}, (_, y) => Array.from({length:19}, (_, x) => { const a = x - 9, b = y - 9, r = Math.hypot(a, b), t = Math.atan2(b, a), n = Math.PI / 4, d = Math.abs(((t + n / 2) % n + n) % n - n / 2) * r; return r < 3.4 ? 'b' : r < 4.3 ? 'k' : r < 9.4 && d < (r > 8 ? 1.7 : 2.3) ? d < 0.5 && r < 6.2 ? 'k' : 'a' : '.'; }).join(''));
const BQ_LEAF = ['gg....', 'ggg...', 'gkgg..', '.gkgg.', '.ggkgg', '..ggkg', '...ggg', '....gg'];
/* the flowers made of cubes: which letter is at x, y (from the middle), z (from below); n: cubes across, h: high */
const bqRound = (x, y, r) => x * x + y * y <= (r + 0.25) ** 2, bqOct = (x, y, r) => Math.abs(x) <= r && Math.abs(y) <= r && Math.abs(x) + Math.abs(y) <= 1.5 * r + 0.01;
/* the rose from above: how many cubes stand on every place. Its petals roll up to the middle */
const BQ_ROSE = ['000665000', '066557650', '065886560', '658668675', '658698675', '658688675', '057866750', '065577550', '000656000'];
const BQ_CUBE = {
  tulip:{n:9, h:12, f:(x, y, z) => { if (z < 2) return bqRound(x, y, 1.5 + z * 0.8) ? 'g' : ''; const r = [0, 0, 2.6, 3.4, 4, 4, 4, 4, 4, 4, 4, 3.4][z], lo = Math.min(Math.abs(x), Math.abs(y)); if (!bqRound(x, y, r)) return ''; if (z > 6 && bqRound(x, y, 2)) return z === 7 && !x && !y ? 'b' : ''; if (z > 8 && lo > 1 || z === 11 && lo > 0) return ''; if (z === 8 && Math.abs(x) === Math.abs(y)) return ''; return 'a'; }},
  rose:{n:9, h:9, f:(x, y, z) => z < 2 ? bqRound(x, y, 1.5 + z) ? 'g' : '' : bqRound(x, y, z < 3 ? 3 : 4) && z < +BQ_ROSE[4 - y][x + 4] ? 'a' : ''},
  daisy:{n:11, h:4, hole:7, top:1, f:(x, y, z) => { const a = Math.abs(x), b = Math.abs(y), t = Math.hypot(x, y), leaf = a < 2 && b < 6 || b < 2 && a < 6 || a > 2 && b > 2 && a < 5 && b < 5 || a + b === 5 && a > 1 && b > 1; if (!z) return leaf || t < 3.3 ? 'a' : ''; if (t < (z < 3 ? 2.3 : 1.5)) return 'b'; return z === 1 && leaf && t > 3.9 ? 'a' : ''; }},
  lavender:{n:5, h:18, f:(x, y, z) => { const t = Math.abs(x) + Math.abs(y), a = Math.max(Math.abs(x), Math.abs(y)); if (z < 1) return a < 2 ? 'g' : ''; if (z > 15) return z === 17 ? t < 1 ? 'a' : '' : a < 2 && t < 2 ? 'a' : ''; const m = (z - 1) % 3; return m === 0 ? t < 2 ? 'g' : a < 2 ? 'a' : '' : m === 1 ? a < 2 || t < 3 ? 'a' : '' : a < 2 ? 'a' : ''; }},
};
/* ---- cubes to bodies: layers of 0.2 mm on squares of 0.2 mm. row(z) gives the squares of a row of cubes (0 nothing, else the number of a colour), n layers high; below what sticks out it grows a slope of 45 degrees from what stands beside it (bqLean), in the colour that it grows out of. cut(j): outlines that are cut out of layer j */
/* what has to stand below the cells of `up` that B does not hold: for every one of them, how far something sticks out beyond it (in squares, along the way out from B). So many layers below `up` the cell is still needed. c: the colour that it grows out of */
function bqLean(up, B, W, H) {
  const d = new Float32Array(W * H).fill(1e9), l = [], c = Uint8Array.from(up, (v, i) => B[i] || v); for (let i = 0; i < d.length; i++) if (B[i]) d[i] = 0; else if (up[i]) l.push(i); if (!l.length) return null; const near = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [1, 1, 1.414]], to = (i, k) => { const x = i % W + k[0], y = (i / W | 0) + k[1]; return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x; };
  for (let go = true, turn = 0; go; turn++) { go = false; for (let j = 0; j < l.length; j++) { const i = l[turn % 2 ? l.length - 1 - j : j]; for (const k of near) { const q = to(i, k); if (q >= 0 && d[q] + k[2] < d[i] - 1e-4) { d[i] = d[q] + k[2]; c[i] = c[q]; go = true; } } } }
  const need = new Float32Array(W * H); l.sort((a, b) => d[b] - d[a]); for (const i of l) { if (d[i] > 1e8) { need[i] = 1e9; continue; } for (const k of near) { const q = to(i, k); if (q >= 0 && !B[q] && up[q] && d[q] < d[i] - 1e-4) need[q] = Math.max(need[q], need[i] + Math.min(k[2], d[i] - d[q])); } } return {l, need, c};
}
function bqStack(W, H, rows, n, row, cut, put) {
  const q = BQ.q, L = Array(rows * n); let up = null; for (let z = rows - 1; z >= 0; z--) { const B = row(z), lean = up && bqLean(up, B, W, H); for (let j = (z + 1) * n - 1, t = 1; j >= z * n; j--, t++) { let m = B; if (lean) { let add = null; for (const i of lean.l) if (lean.need[i] >= t - 0.3) { if (!add) add = B.slice(); add[i] = lean.c[i]; } if (add) m = add; } L[j] = up = m; } }
  const shapes = m => { const out = []; for (const v of new Set(m)) if (v) out.push([v, mapGroups(trace(Uint8Array.from(m, w => w === v ? 1 : 0), W, H, 0.02), p => [p[0] * q, p[1] * q])]); return out; }; let j = 0; while (j < L.length) { const m = L[j]; let k = j + 1; const g = shapes(m); while (k < L.length && L[k] === m) k++; for (let a = j; a < k;) { const l = cut ? cut(a) : null; let b = a + 1; if (!l && a) while (b < k && !(cut && cut(b))) b++; for (const [v, gs] of g) { let o = a ? gs : thIn(gs, 0.15); if (l) o = thCut(o, l); put(v, o, a * q, b * q); } a = b; } j = k; }
}
/* a row of cubes as squares: f(x, y) a number for every cube, y up */
const bqRow = (N, n, f) => { const W = N * n, m = new Uint8Array(W * W); for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) { const v = f(X, Y); if (v) for (let y = (N - 1 - Y) * n; y < (N - Y) * n; y++) m.fill(v, y * W + X * n, y * W + (X + 1) * n); } return m; };
/* ---- a head made of cubes ---- */
const bqLetters = s => Object.fromEntries(String(s || '').split('~').filter(Boolean).map(q => q.split(':')));
function bloomParams(P, o) { const F = BQ_CUBE[o.k] || BQ_CUBE.tulip, w = F.n * o.u, h = F.h * o.u; Object.assign(P, {cell:o.u, T:h, backD:0, ft:r02(h), figW:w, figH:w, tabCx:w / 2, raiseTop:h, rN:0, nSunk:0, sinkD:0, ring:null, reliefIdx:[], levels:[], hull:[[0, 0], [w, 0], [w, w], [0, w]], bl:o}); for (const k of Object.keys(P.tops)) P.tops[k] = r02(h); o.F = F; P.brim = 5; P.say = () => 'Cubes'; return P; }
function buildBloom(G, P) {
  const o = P.bl, F = o.F, n = Math.round(o.u / BQ.q), m = (F.n - 1) / 2, parts = new Map(), at = bqLetters(o.c), ci = v => { const h = '#' + (at[v] || ''), i = S.colors.findIndex(c => c.toLowerCase() === h); return i < 0 ? S.slab : i; }, no = {}, l = [], s = (BQ.stem + 2 * BQ.play) / 2, c = P.figW / 2, hole = [[c - s, c - s], [c + s, c - s], [c + s, c + s], [c - s, c + s]], deep = Math.round((F.hole || BQ.hole) / BQ.q);
  bqStack(F.n * n, F.n * n, F.h, n, z => bqRow(F.n, n, (X, Y) => { const v = F.f(X - m, Y - m, z); if (!v) return 0; if (!no[v]) no[v] = l.push(S.mono ? S.slab : ci(v)); return no[v]; }), j => j < deep ? [hole] : null, (v, gs, a, b) => { if (gs.length) thMerge(parts, l[v - 1], extrude(gs, a, b)); });
  return {P, parts:[...parts.values()].sort((a, b) => a.ci - b.ci), warn:[]};
}
TH_KIND.bloom = [bloomParams, buildBloom];
/* ---- the vase ---- */
/* half its width in cubes, row by row from below */
const BQ_VASE = [5.5, 5.5, 6.5, 7.5, 7.5, 7.5, 7.5, 7.5, 6.5, 5.5, 4.5, 4.5, 4.5, 5.5, 5.5];
/* where n stems stand: {top: where the middle of the channel comes out, v: the direction it points to, ring}. All of them lean outward, as far as the neck allows; the ones in the middle stand nearly straight */
function bqSpots(n, u) {
  const neck = 4.5 * u - 1.4, h = (BQ.stem + 2 * BQ.play) / 2, room = neck - h * 1.3, zt = BQ_VASE.length * u - u, l = [], gap = 2 * h + 1.1, ring = (k, r1, turn, id, least = 0) => { const r0 = k > 1 ? Math.max(gap / 2 / Math.sin(Math.PI / k), r1 * 0.3, least) : 0; for (let i = 0; i < k; i++) { const a = turn + i * 2 * Math.PI / k, t = [Math.cos(a) * r1, Math.sin(a) * r1, zt], b = [Math.cos(a) * Math.min(r0, r1), Math.sin(a) * Math.min(r0, r1), zt - BQ.deep], v = t.map((q, j) => q - b[j]), L = Math.hypot(...v); l.push({top:t, v:v.map(q => q / L), ring:id, a}); } };
  if (n < 2) ring(1, 0, 0, 0); else if (n < 6) ring(n, room, Math.PI / 2 + (n % 2 ? 0 : Math.PI / n), 1); else if (n < 9) { ring(1, 0, 0, 0); ring(n - 1, room, Math.PI / 2, 1, gap); } else { ring(3, gap * 0.7, Math.PI / 2, 0); ring(n - 3, room, Math.PI / 2 + Math.PI / (n - 3), 1, gap * 1.6); } return l;
}
/* the axes of a stem: along it, and across it as far to the right as it goes, so that a flat flower looks forward */
function bqAxes(v) { const d = v[0], x = [1 - d * v[0], -d * v[1], -d * v[2]], L = Math.hypot(...x), X = x.map(q => q / L), Z = [X[1] * v[2] - X[2] * v[1], X[2] * v[0] - X[0] * v[2], X[0] * v[1] - X[1] * v[0]]; return {X, Y:v, Z}; }
const BQ_HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
function vaseParams(P, o) { const N = BQ_VASE.length, w = 15 * o.u, h = N * o.u; Object.assign(o, {w, spots:bqSpots(Math.max(1, Math.min(12, o.n)), o.u)}); Object.assign(P, {cell:o.u, T:h, backD:0, ft:r02(h), figW:w, figH:w, tabCx:w / 2, raiseTop:h, rN:0, nSunk:0, sinkD:0, ring:null, reliefIdx:[], levels:[], hull:[[0, 0], [w, 0], [w, w], [0, w]], vs:o}); for (const k of Object.keys(P.tops)) P.tops[k] = r02(h); P.say = () => 'The colour it prints in'; return P; }
function buildVase(G, P) {
  const o = P.vs, n = Math.round(o.u / BQ.q), W = 15 * n, N = BQ_VASE.length, parts = new Map(), c = P.figW / 2, h = (BQ.stem + 2 * BQ.play) / 2, top = (N - 1) * o.u, dent = Math.round(1.6 / BQ.q);
  /* the pattern is pressed 1.6 mm into the four faces, one cube for each of its pixels */
  const row = z => { const r = BQ_VASE[z] - 0.5, m = bqRow(15, n, (X, Y) => bqOct(X - 7, Y - 7, r) && !(z === N - 1 && bqOct(X - 7, Y - 7, 4)) ? 1 : 0), gone = Math.round((7 - r) * n), on = X => o.p === 'bands' ? z === 3 || z === 7 : o.p === 'hearts' && z > 1 && z < 8 && X >= 4 && X < 11 && BQ_HEART[7 - z][X - 4] === '#'; if (o.p !== 'plain') for (let X = 0; X < 15; X++) if (on(X)) for (let a = X * n; a < (X + 1) * n; a++) for (let d = gone; d < gone + dent; d++) m[d * W + a] = m[(W - 1 - d) * W + a] = m[a * W + d] = m[a * W + W - 1 - d] = 0; return m; };
  const cut = j => { const z = (j + 0.5) * BQ.q; if (z > top || z < top - BQ.deep - 1) return null; const l = o.spots.map(s => { const {X, Z} = bqAxes(s.v), t = (z - s.top[2]) / s.v[2]; if (t < -BQ.deep - 0.6) return null; return [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => { const p = [0, 1, 2].map(i => s.top[i] + X[i] * a + Z[i] * b), k = (z - p[2]) / s.v[2]; return [c + p[0] + s.v[0] * k, c + p[1] + s.v[1] * k]; }); }).filter(Boolean); return l.length ? l : null; };
  bqStack(W, W, N, n, row, cut, (v, gs, a, b) => { if (gs.length) thMerge(parts, S.slab, extrude(gs, a, b)); }); return {P, parts:[...parts.values()], warn:[]};
}
TH_KIND.vase = [vaseParams, buildVase];

/* ================= the drawings and the parts ================= */
/* n: name, a and b: its colours to begin with */
const BQ_KIND = {tulip:{n:'Tulip', a:'#c0262d'}, rose:{n:'Rose', a:'#c0262d'}, daisy:{n:'Daisy', a:'#f4f4f0', b:'#f5c518'}, lavender:{n:'Lavender', a:'#7a5ba6'}, leaf:{n:'Green branch', a:'#2f7d3a'}};
const bqUp = (A, d) => { d.s.mirror = true; return d; };      // the back shows the same flower
/* a drawing with a stem: rows of letters on top, below them so many rows of stem with a leaf or two */
function bqDraw(rows, stem, leaves) {
  const w = Math.max(...rows.map(r => r.length)), W = Math.max(w, leaves ? 15 : 3), H = rows.length + stem, A = {W, H, c:Array(W * H).fill('.'), z:new Int8Array(W * H), cols:{}}, m = (W - 1) / 2, put = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) { A.c[y * W + x] = v; A.z[y * W + x] = v === 'k' ? 0 : v === 'b' ? 5 : v === 'g' ? 3 : 4; } };
  rows.forEach((r, y) => [...r].forEach((v, x) => { if (v !== '.') put(x + (W - r.length) / 2, y, v); })); for (let y = rows.length; y < H; y++) for (let x = -1; x < 2; x++) put(m + x, y, 'g'); for (const [y, side] of leaves || []) BQ_LEAF.forEach((r, j) => [...r].forEach((v, i) => { if (v !== '.') put(side < 0 ? m - 7 + i : m + 7 - i, rows.length + y - 8 + j, v); })); return A;
}
const bqCols = (o, k) => Object.assign({}, BQ_COL, {k:o.line, g:o.green}, {a:o.col[k] || BQ_KIND[k].a, b:o.two[k] || BQ_KIND[k].b || '#f5c518'}, k === 'leaf' ? {a:o.green} : {});
/* a flat flower that rises `see` mm above the vase */
function bqFlat(k, see, o) {
  const rows = BQ_FLAT[k], stem = Math.max(4, Math.round((see + BQ.deep) / BQ.u) - rows.length), free = stem - Math.round(BQ.deep / BQ.u), l = k === 'leaf' || free < 16 ? [] : free > 34 ? [[free - 3, -1], [Math.round(free * 0.62), 1]] : [[free - 3, free % 2 ? 1 : -1]]; return bqUp(null, thDoc(T(BQ_KIND[k].n) + ' · ' + Math.round(see / 10) + ' cm', bqDraw(rows, stem, l), 'panel', {u:BQ.u, t:BQ.t, r:BQ.r, h:Math.round((rows.length + stem) * BQ.u)}, {cols:bqCols(o, k), one:o.one}));
}
/* the stem of a flower made of cubes, up to `see` mm above the vase, and 8.6 mm more that go into the head */
function bqStem(see, o) { const stem = Math.round((see + BQ.deep + BQ.hole - 0.6) / BQ.u), free = Math.round(see / BQ.u), up = stem - free - Math.round(BQ.deep / BQ.u), l = free > 34 ? [[up + free - 3, -1], [up + Math.round(free * 0.6), 1]] : free > 16 ? [[up + free - 3, 1]] : []; return bqUp(null, thDoc(T('Stem') + ' · ' + Math.round(see / 10) + ' cm', bqDraw([], stem, l), 'panel', {u:BQ.u, t:BQ.t, r:BQ.r, h:Math.round(stem * BQ.u)}, {cols:{k:o.green, g:o.green}, one:o.one})); }
/* pictures of a thing made of cubes: from the front, the nearest cube counts */
function bqFront(n, h, f) { const c = []; for (let z = h - 1; z >= 0; z--) for (let x = 0; x < n; x++) { let v = '.'; for (let y = 0; y < n && v === '.'; y++) v = f(x - (n - 1) / 2, y - (n - 1) / 2, z) || '.'; c.push(v); } return {W:n, H:h, c}; }
const bqAbove = (n, h, f) => { const c = []; for (let y = n - 1; y >= 0; y--) for (let x = 0; x < n; x++) { let v = '.'; for (let z = h - 1; z >= 0 && v === '.'; z--) v = f(x - (n - 1) / 2, y - (n - 1) / 2, z) || '.'; c.push(v); } return {W:n, H:n, c}; };
function bqPlainDoc(name, A, cols, s) { const pal = [], no = {}, f = Uint8Array.from(A.c, v => { if (v === '.') return 0; const h = cols[v].toLowerCase(); if (!no[h]) no[h] = pal.push(h); return no[h]; }), t = Date.now(); return {id:null, name, W:A.W, H:A.H, cls:'medium', pal, f, b:null, s:Object.assign({wm:false, col:{slab:pal[0], base:pal[0], wm:pal[0]}}, s), t, u:t}; }
function bqHead(k, o) { const F = BQ_CUBE[k], cols = bqCols(o, k), used = {}, see = (x, y, z) => { const v = F.f(x, y, z); if (v) used[v] = 1; return v; }, A = F.top ? bqAbove(F.n, F.h, see) : bqFront(F.n, F.h, see), one = o.one; for (const v of 'abg') if (used[v] === undefined && F.f.toString().includes(`'${v}'`)) used[v] = 1; const d = bqPlainDoc(T(BQ_KIND[k].n) + ' · ' + T('flower head'), A, cols, {kind:'bloom', moR:thRec('bloom', {k, u:BQ_CUBE[k].u || 2.4, c:Object.keys(used).map(v => v + ':' + cols[v].slice(1).toLowerCase()).join('~')})}); const have = new Set(d.pal), more = Object.keys(used).map(v => cols[v].toLowerCase()).filter(h => !have.has(h)); if (more.length) d.s.xc = more.join(','); if (one) Object.assign(d.s, {mono:1, monoC:one}); return d; }
function bqVase(n, o) { const A = bqFront(15, BQ_VASE.length, (x, y, z) => bqOct(x, y, BQ_VASE[z] - 0.5) ? 'a' : ''), hex = o.one || o.vase; return bqPlainDoc(T('Pixel vase'), A, {a:hex}, {kind:'vase', moR:thRec('vase', {n, u:bqU(n), p:o.pat})}); }
const bqU = n => n > 8 ? 4.8 : n > 5 ? 3.6 : 3.2;
/* the card: words on a white board with a stick; the letters are grooves down to the dark plate */
function bqCard(words, o) {
  const L = String(words || '').split('\n').slice(0, 3).filter(t => pxPlain(t)).map(t => pxLine(t.trim())); if (!L.length) return null; const u = 1.2, w = Math.max(17, ...L.map(q => q.w + 6)), W = w + (w % 2 ? 1 : 0), hB = 5 + L.reduce((s, q, i) => s + q.up + 5 + q.dn + (i ? 2 : 0), 0), stem = Math.round((36 + BQ.deep) / u), H = hB + stem, A = {W, H, c:Array(W * H).fill('.'), z:new Int8Array(W * H), cols:{}}, put = (x, y, v) => { A.c[y * W + x] = v; A.z[y * W + x] = v === 'k' ? 0 : 4; };
  for (let y = 0; y < hB; y++) for (let x = 0; x < W; x++) if (!((x < 2 && y < 2 && x + y < 2) || (W - 1 - x < 2 && y < 2 && W - 1 - x + y < 2) || (x < 2 && hB - 1 - y < 2 && x + hB - 1 - y < 2) || (W - 1 - x < 2 && hB - 1 - y < 2 && W - 1 - x + hB - 1 - y < 2))) put(x, y, 'w'); let y = 2 + Math.floor(0.5); for (const q of L) { y += q.up; const x0 = Math.floor((W - q.w) / 2); for (const [a, b] of q.l) put(x0 + a, y + b, 'k'); y += 5 + q.dn + 2; } for (let j = hB; j < H; j++) for (let x = W / 2 - 2; x < W / 2 + 2; x++) put(x, j, 'g');
  return Object.assign(thDoc(T('Card') + ': ' + L.length, A, 'panel', {u, t:BQ.t, r:BQ.r, h:Math.round(H * u)}, {cols:{k:o.line, w:o.cardHex || '#f4f4f0', g:o.green}, one:o.one}), {name:(T('Card') + ': ' + pxSay(String(words).replace(/\n/g, ' '))).slice(0, 60)});
}
/* everything as parts with their places. o: {l: [[kind, 'flat' or 'cube']…], card, line, green, col, two, vase, pat, one} */
function bqParts(o) {
  const card = bqCard(o.card, o), n = o.l.length + (card ? 1 : 0), u = bqU(n), spots = bqSpots(Math.max(1, Math.min(12, n)), u), out = [], vase = bqVase(Math.max(1, n), o), w = 15 * u; out.push({key:'vase', n:'vase', d:vase, q:1, at:thAt([1, 0, 0], [0, 1, 0], [-w / 2, -w / 2, 0])}); const docs = new Map(), once = (k, f) => { if (!docs.has(k)) docs.set(k, f()); return docs.get(k); };
  const order = spots.map((s, i) => ({s, i, y:s.top[1] + s.v[1] * 100})).sort((a, b) => a.y - b.y), put = (d, s, W, t, key) => { const {X, Y, Z} = bqAxes(s.v), b = s.top.map((q, i) => q - Y[i] * BQ.deep); out.push({key, n:d.name, d, q:1, at:thAt(X, Y, b.map((q, i) => q - X[i] * W / 2 - Z[i] * t / 2))}); }; if (card && order.length) { const e = order.shift(); put(card, e.s, card.W * 1.2, BQ.t + BQ.r, 'card'); }
  o.l.slice(0, order.length).forEach(([k, how], i) => { const e = order[i], mid = e.s.ring === 0, see = mid ? 118 : e.y < -8 ? 88 : e.y > 8 ? 112 : 100, tall = k === 'lavender' ? 10 : k === 'leaf' ? 6 : 0; if (how === 'cube' && BQ_CUBE[k]) { const F = BQ_CUBE[k], hu = F.u || 2.4, base = see - 26, st = once('s' + base, () => bqStem(base, o)), hd = once('h' + k, () => bqHead(k, o)), {X, Y, Z} = bqAxes(e.s.v), W = F.n * hu, p = e.s.top.map((q, j) => q + Y[j] * (base + BQ.hole - (F.hole || BQ.hole))); put(st, e.s, st.W * BQ.u, BQ.t + BQ.r, 'stem' + i); out.push({key:'head' + i, n:hd.name, d:hd, q:1, at:thAt(X, Z.map(q => -q), p.map((q, j) => q - X[j] * W / 2 + Z[j] * W / 2))}); } else { const d = once('f' + k + see, () => bqFlat(k, see + tall, o)); put(d, e.s, d.W * BQ.u, BQ.t + BQ.r, 'flower' + i); } });
  return out;
}
