/* ================= terrain: floors in squares of 25.4 mm, 24 pixels a square, cut into tiles that hold together with small clips from below =================
   a map is {id, name, w, h, c (one letter per square, '.' = nothing), slab (colour of joints and tile), col {ground: [colour 1, colour 2]}, seed, grid ('line', 'mark' or 'off')}
   a pixel of a ground is a code: 0 the tile itself, 1 and 2 the ground's colours two layers high, 3 and 4 the same ones a layer lower */
const SQ = 25.4, SQP = 24, TERR = {
  floor:{l:'f', n:'Dungeon floor', c:['#8a8a8a', null]}, cobble:{l:'c', n:'Cobbles', c:['#8a8a8a', null]}, marble:{l:'m', n:'Chequered floor', c:['#f4f6f8', '#8a8a8a']}, stairs:{l:'a', n:'Stairs', c:['#8a8a8a', null]}, planks:{l:'p', n:'Planks', c:['#8a5a34', null]}, carpet:{l:'r', n:'Carpet', c:['#b8262e', '#d9a021']},
  earth:{l:'e', n:'Earth', c:['#8a5a34', '#8a8a8a']}, grass:{l:'g', n:'Grass', c:['#2f7d3b', '#f2c230']}, sand:{l:'s', n:'Sand', c:['#e3c27a', null]}, snow:{l:'n', n:'Snow', c:['#f4f6f8', null]}, water:{l:'w', n:'Water', c:['#3a78c2', '#f4f6f8']}, lava:{l:'l', n:'Lava', c:['slab', '#f56425']}, rock:{l:'k', n:'Solid rock', c:['#8a8a8a', null], dark:1}, pit:{l:'o', n:'Pit', c:['#8a8a8a', null]}};
const TERL = Object.fromEntries(Object.entries(TERR).map(([k, v]) => [v.l, k])), TILE_T = 3.6, TILE_ROCK = 3;
/* the code of one pixel: k the ground, x and y in pixels of the map, near(dx, dy) = the ground of the square that many squares away */
function terPx(k, x, y, seed, near) {
  const i = x % SQP, j = y % SQP, X = (x - i) / SQP, Y = (y - j) / SQP, r = topRnd(X, Y, seed), px = topRnd(x, y, seed);
  const rim = (same = q => q === k) => { let d = 99; if (!same(near(-1, 0))) d = Math.min(d, i); if (!same(near(1, 0))) d = Math.min(d, SQP - 1 - i); if (!same(near(0, -1))) d = Math.min(d, j); if (!same(near(0, 1))) d = Math.min(d, SQP - 1 - j); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (!same(near(a, b))) d = Math.min(d, Math.max(a < 0 ? i : SQP - 1 - i, b < 0 ? j : SQP - 1 - j)); return d; };
  if (k === 'floor') { const w = r < 0.3 ? 24 : r < 0.42 ? 24 : 12, h = r < 0.3 ? 24 : r > 0.86 ? 24 : 12, a = i % w, b = j % h, q = topRnd(X * 2 + (i / w | 0), Y * 2 + (j / h | 0), seed + 9); if (!a || !b) return 0; if ((a === 1 || a === w - 1) && (b === 1 || b === h - 1)) return 0; if (q < 0.17) { const e = Math.floor(q * 1e4), up = e % 2, sl = [0.5, 1, -0.5, -1][e % 4], at = w * (0.3 + 0.4 * topRnd(e, 1, seed)), t = up ? b : h - b, len = h * (0.45 + 0.4 * topRnd(e, 2, seed)); if (t < len && a === Math.round(at + sl * (t - len / 2) + (topRnd(t >> 1, e, 3) - 0.5) * 2.2)) return 0; } if (q > 0.93 && a > w - 5 && b > h - 4 && px < 0.7) return 0; return q > 0.3 && q < 0.55 ? 3 : px < 0.02 ? 3 : 1; }
  if (k === 'cobble') { const [a, b, id] = topNear(x, y, 6, seed); return b - a > 1.05 ? (id < 0.22 || a > 1 && px < 0.05 ? 3 : 1) : 0; }
  if (k === 'marble') { if (!i || !j) return 0; const b = (X + Y) % 2 === 1, v = Math.abs(topNoise(x / 9, y / 9, seed) + topNoise(x / 4, y / 4, seed + 5) * 0.35 - 0.68) < 0.022; return b ? v ? 4 : 2 : v ? 3 : 1; }
  if (k === 'stairs') { const s = (a, b) => near(a, b), shut = q => !q || q === 'rock' || q === 'pit', D = [[0, 1], [0, -1], [1, 0], [-1, 0]], d = D.find(([a, b]) => shut(s(a, b)) && !shut(s(-a, -b))) || D.find(([a, b]) => s(a, b) === 'stairs') || D[0], end = s(...d) !== 'stairs', at = d[1] ? d[1] > 0 ? j : SQP - 1 - j : d[0] > 0 ? i : SQP - 1 - i, over = d[1] ? i : j, n = at >> 2, in_ = end ? n : 0; if (over < 1 + in_ || over > SQP - 2 - in_ || at % 4 === 3) return 0; return n > 2 && end || px < 0.03 ? 3 : 1; }
  if (k === 'planks') { const row = Math.floor(y / 6), b = y % 6, off = Math.floor(topRnd(row, 1, seed) * 4) * 12, a = (x + off) % 48, p = Math.floor((x + off) / 48); if (!b || !a) return 0; if ((a === 2 || a === 46) && b === 3) return 0; return b > 1 && a > 5 && a < 43 && topNoise(x / 6, y * 1.7, seed + p) > 0.64 ? 3 : 1; }
  if (k === 'carpet') { const d = rim(); if (d < 1) return 0; if (d === 2 || d === 3 && (x + y) % 4 === 0) return 2; if (d < 5) return 1; const a = Math.abs((x % 12) - 6), b = Math.abs((y % 12) - 6); return a + b === 3 ? 4 : a + b === 0 ? 2 : (x + y) % 2 && topRnd(x >> 1, y >> 1, seed) < 0.06 ? 3 : 1; }
  if (k === 'earth') { const n = topNoise(x / 6, y / 6, seed) * 0.7 + topNoise(x / 2.6, y / 2.6, seed + 3) * 0.3; if (topRnd(x >> 1, y >> 1, seed + 21) < 0.022) return 2; return n > 0.52 ? 1 : px < 0.012 ? 0 : 3; }
  if (k === 'grass') { const n = topNoise(x / 5, y / 5, seed); if (topRnd(x >> 1, y >> 1, seed + 21) < 0.014) return 2; if (n < 0.3 && px < 0.16) return 0; return px < 0.14 + 0.24 * n || topRnd(x, y + 1, seed) < 0.1 ? 1 : 3; }
  if (k === 'sand') return Math.sin((y + 1.9 * Math.sin(x / 7.6 + seed % 7) + 2.2 * topNoise(x / 9, y / 9, seed)) * 1.05) > 0.05 ? 1 : 3;
  if (k === 'snow') return topNoise(x / 7, y / 7, seed) * 0.65 + topNoise(x / 3, y / 3, seed + 3) * 0.35 > 0.47 ? 1 : 3;
  if (k === 'water') { const d = rim(q => q === 'water'); if (d < 1 || d === 1 && px < 0.55) return 2; const row = Math.floor(y / 5), b = y % 5, a = (x + row * 5 + Math.floor(topRnd(row, 2, seed) * 9)) % 15; if (b === 1 && a > 2 && a < 8 || b === 2 && (a === 2 || a === 8)) return topRnd(Math.floor((x + row * 5) / 15), row, seed) < 0.3 ? 2 : 1; return 3; }
  if (k === 'lava') { const [a, b, id] = topNear(x, y, 8, seed), d = rim(q => q === 'lava'); return d < 1 || b - a > 1.9 && id > 0.14 ? 1 : 4 + 0 * a; }
  if (k === 'rock') { const d = rim(q => q === 'rock'), [a, b, id] = topNear(x, y, 9, seed); return d < 1 ? 1 : d > 1 && (b - a < 0.85 && px < 0.85 || id > 0.72 && a < 1.2) ? 3 : 0; }
  if (k === 'pit') { const d = rim(q => q === 'pit'); return d < 1 ? 0 : d < 4 && (i + j * 2 + Math.floor(r * 5)) % 7 ? 1 : 0; }
  return 0;
}
const terAt = (m, X, Y) => X < 0 || Y < 0 || X >= m.w || Y >= m.h ? '.' : m.c[Y * m.w + X], terKind = (m, X, Y) => TERL[terAt(m, X, Y)] || '';
/* the code of a pixel on the map, with the lines or marks that show the squares */
function terCode(m, x, y) {
  const X = Math.floor(x / SQP), Y = Math.floor(y / SQP), k = terKind(m, X, Y); if (!k) return -1; const i = x - X * SQP, j = y - Y * SQP;
  if (m.grid === 'line' && (!i || !j) && k !== 'pit') return 0; if (m.grid === 'mark' && k !== 'pit' && (!i && (j < 3 || j > 21) || !j && (i < 3 || i > 21))) return 0;
  return terPx(k, x, y, m.seed, (a, b) => terKind(m, X + a, Y + b));
}
/* the colour of a code on a ground */
const terCol = (m, k, v) => { if (!v) return m.slab; const c = (m.col && m.col[k] || [])[(v - 1) % 2] || TERR[k].c[(v - 1) % 2] || (m.col && m.col[k] || [])[0] || TERR[k].c[0]; return c === 'slab' ? m.slab : c; };
/* ---- locking edges: every square's edge has a tab and a gap of whole pixels, a tab on its left and a gap on its right when one looks out from the tile. So any two edges fit together, in any rotation, with no loose parts ----
   has(x, y): is there a square beside the tile? x and y count from the tile's first square, so -1 and w or h are its neighbours. Gives the shape in pixels: m, 1 = belongs to the tile; l, t, r, b: how far tabs stick out on each side; nb: [above, right, below, left], a truth value for every square */
const JIG = 4, jigHalf = d => d < 2 ? 2 : 3;
function lockShape(w, h, has) {
  const nb = [Array.from({length:w}, (_, i) => has(i, -1)), Array.from({length:h}, (_, i) => has(w, i)), Array.from({length:w}, (_, i) => has(i, h)), Array.from({length:h}, (_, i) => has(-1, i))], [t, r, b, l] = nb.map(q => q.some(Boolean) ? JIG : 0), X1 = w * SQP, Y1 = h * SQP, W = X1 + l + r, H = Y1 + t + b, m = new Uint8Array(W * H), put = (x, y, v) => { m[(y + t) * W + x + l] = v; };
  for (let y = 0; y < Y1; y++) for (let x = 0; x < X1; x++) put(x, y, 1); nb.forEach((q, s) => q.forEach((on, k) => { if (on) for (let d = 0; d < JIG; d++) for (let i = -jigHalf(d); i < jigHalf(d); i++) { const out = k * SQP + (s < 2 ? 6 : 18) + i, gap = k * SQP + (s < 2 ? 18 : 6) + i; if (s === 0) { put(out, -1 - d, 1); put(gap, d, 0); } else if (s === 1) { put(X1 + d, out, 1); put(X1 - 1 - d, gap, 0); } else if (s === 2) { put(out, Y1 + d, 1); put(gap, Y1 - 1 - d, 0); } else { put(-1 - d, out, 1); put(d, gap, 0); } } })); return {W, H, m, l, t, r, b, nb};
}
/* a block of squares as a drawing: {W, H, pal, f} plus the recipe that brings the heights back. lock: with locking edges; the recipe then knows two rows of neighbours instead of one */
function terArt(m, X0, Y0, w, h, lock) {
  const q = lock ? 2 : 1, L = lock ? lockShape(w, h, (x, y) => !!terKind(m, X0 + x, Y0 + y)) : null, W = L ? L.W : w * SQP, H = L ? L.H : h * SQP, ox = L ? L.l : 0, oy = L ? L.t : 0, f = new Uint8Array(W * H), pal = [m.slab.toLowerCase()]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (L && !L.m[y * W + x]) continue; const px = X0 * SQP + x - ox, py = Y0 * SQP + y - oy, v = terCode(m, px, py); if (v < 0) { f[y * W + x] = 1; continue; } const c = terCol(m, terKind(m, Math.floor(px / SQP), Math.floor(py / SQP)), v).toLowerCase(); let i = pal.indexOf(c); if (i < 0) { if (pal.length < 8) i = pal.push(c) - 1; else i = pal.reduce((b, p, n) => hexDist(p, c) < hexDist(pal[b], c) ? n : b, 0); } f[y * W + x] = i + 1; }
  let near = ''; for (let y = -q; y < h + q; y++) for (let x = -q; x < w + q; x++) near += terAt(m, X0 + x, Y0 + y); return {W, H, pal, f, r:[m.seed, X0, Y0, w, h, m.grid || 'mark', near, ...(lock ? [2] : [])].join('~')};
}
const terMemo = new Map();
/* the codes of a tile from its recipe, or null: {W, H, c, rock, any, w, h, L: its shape with locking edges, nb: its neighbours} */
function terCodes(r) {
  let v = terMemo.get(r); if (v !== undefined) return v; v = null; const p = String(r || '').split('~'), [seed, X0, Y0, w, h] = p.map(Number), near = p[6] || '', q = p.length === 8 && p[7] === '2' ? 2 : 1, wide = w + 2 * q; if ((p.length === 7 || q === 2) && w > 0 && h > 0 && w <= 9 && h <= 9 && near.length === wide * (h + 2 * q) && /^[a-z.]+$/.test(near)) {
    const at = (X, Y) => { const x = X - X0 + q, y = Y - Y0 + q; return x < 0 || y < 0 || x >= wide || y >= h + 2 * q ? '.' : near[y * wide + x]; }, has = (x, y) => !!TERL[at(X0 + x, Y0 + y)], L = q === 2 ? lockShape(w, h, has) : null, nb = L ? L.nb : [Array.from({length:w}, (_, i) => has(i, -1)), Array.from({length:h}, (_, i) => has(w, i)), Array.from({length:w}, (_, i) => has(i, h)), Array.from({length:h}, (_, i) => has(-1, i))], ox = L ? L.l : 0, oy = L ? L.t : 0, W = L ? L.W : w * SQP, H = L ? L.H : h * SQP, c = new Int8Array(W * H), rock = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = y * W + x; if (L && !L.m[e]) { c[e] = -1; continue; } const px = X0 * SQP + x - ox, py = Y0 * SQP + y - oy, X = Math.floor(px / SQP), Y = Math.floor(py / SQP), k = TERL[at(X, Y)]; if (!k) { c[e] = -1; continue; } const i = px - X * SQP, j = py - Y * SQP; if (k !== 'pit' && (p[5] === 'line' && (!i || !j) || p[5] === 'mark' && (!i && (j < 3 || j > 21) || !j && (i < 3 || i > 21)))) c[e] = 0; else c[e] = terPx(k, px, py, seed, (a, b) => TERL[at(X + a, Y + b)] || ''); if (k === 'rock') rock[e] = 1; }
    v = {W, H, c, rock, any:rock.some(Boolean), w, h, L, nb}; }
  if (terMemo.size > 80) terMemo.clear(); terMemo.set(r, v); return v;
}

/* ---- the tile: a slab of whole squares, the drawing two layers high on top. How it holds on to its neighbours is in S.tlJ:
   ''            loose clips from below, in dovetail pockets under the middle of every square's edge
   'lock;play'   tabs and gaps of its own; edges without a neighbour have the pockets, for walls
   'mag;b5;play' pockets for ball magnets of 5 mm, open below; a ball turns by itself, so every edge attracts every other
   'mag;d5x2;play' the same for discs on edge, two to a square: one with its marked side out, one with it in. Edges without a neighbour have the clip pockets, for walls ---- */
const POCK = {n:3, w:4.6, d:6, h:2.2}, CLIP = {n:6, cols:3, h:2, gap:2.2}, MAGW = 0.6;      // half the width at the edge and inside, depth and height (mm); clips on a sheet; MAGW: what stays between a magnet and the edge
function tileJoin(v = S.tlJ) {
  const p = String(v || '').split(';'), num = (x, d) => { const n = parseFloat(x); return isFinite(n) ? Math.max(0, Math.min(0.5, n)) : d; }; if (p[0] === 'lock') return {k:'lock', play:num(p[1], 0.15)}; const m = p[0] === 'mag' && /^(b|d)(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/.exec(p[1] || ''); if (!m) return {k:''};
  const ball = m[1] === 'b', D = Math.max(2, Math.min(8, +m[2])), h = ball ? D : Math.max(1, Math.min(4, +m[3] || 2)), play = num(p[2], 0.1), up = ball ? 1 + D + 2 * play : D + 2 * play; return {k:'mag', ball, D, h, play, up:Math.ceil(up * 5 - 1e-6) / 5};      // up: how high the pocket reaches
}
/* how thick a tile is without the drawing */
const tileT = j => j.k === 'mag' ? r02(j.up + 0.8) : TILE_T;
function tilePlan(G) {
  const j = tileJoin(), q = S.tlR ? terCodes(S.tlR) : null, r = q && q.W === G.W && q.H === G.H ? q : null; if (r && r.L) { const c = SQ / SQP; return {nw:r.w, nh:r.h, cell:c, w:r.w * SQ, h:r.h * SQ, r, nb:r.nb, j:{k:'lock', play:j.k === 'lock' ? j.play : 0.15}, ox:r.L.l * c, oy:r.L.b * c, W:G.W * c, H:G.H * c, T:TILE_T}; }
  const nw = Math.max(1, Math.min(9, Math.round(+S.tlW) || Math.max(1, Math.round(G.W / SQP)))), cell = nw * SQ / G.W, nh = Math.max(1, Math.min(9, Math.round(G.H * cell / SQ))), w = nw * SQ, h = nh * SQ; return {nw, nh, cell, w, h, r, nb:r ? r.nb : null, j:j.k === 'mag' ? j : {k:''}, ox:0, oy:0, W:w, H:h, T:j.k === 'mag' ? tileT(j) : TILE_T};
}
/* is there a neighbour beside this square? s: 0 above, 1 right, 2 below, 3 left; without a recipe there is one everywhere */
const tileNb = (t, s, k) => t.nb ? !!(t.nb[s] || [])[k] : true;
/* the outline of a tile, drawn in by a mm; b: how much wider the pockets are on every side, null = no pockets at this height */
function tileOutline(t, a, b) {
  const p = [], c = SQ / SQP, side = (s, n, no, at) => { for (let k = 0; k < n; k++) { const on = tileNb(t, s, no(k)), put = l => { for (const [u, v] of l) p.push(at(k * SQ + u, v)); };
    if (t.j && t.j.k === 'lock' && on) put([[4 * c - a, a], [4 * c - a, 2 * c - a], [3 * c - a, 2 * c - a], [3 * c - a, 4 * c + a], [9 * c + a, 4 * c + a], [9 * c + a, 2 * c - a], [8 * c + a, 2 * c - a], [8 * c + a, a], [16 * c + a, a], [16 * c + a, -2 * c - a], [15 * c + a, -2 * c - a], [15 * c + a, -4 * c + a], [21 * c - a, -4 * c + a], [21 * c - a, -2 * c - a], [20 * c - a, -2 * c - a], [20 * c - a, a]]);
    else if (b !== null && !(t.j && t.j.k === 'mag' && on)) put([[-POCK.n - b, a], [-POCK.w - b, POCK.d + b], [POCK.w + b, POCK.d + b], [POCK.n + b, a]].map(q => [q[0] + SQ / 2, q[1]])); } };
  p.push([a, a]); side(2, t.nw, k => k, (u, v) => [u, v]); p.push([t.w - a, a]); side(1, t.nh, k => t.nh - 1 - k, (u, v) => [t.w - v, u]); p.push([t.w - a, t.h - a]); side(0, t.nw, k => t.nw - 1 - k, (u, v) => [t.w - u, t.h - v]); p.push([a, t.h - a]); side(3, t.nh, k => k, (u, v) => [v, t.h - u]); return t.ox || t.oy ? p.map(q => [q[0] + t.ox, q[1] + t.oy]) : p;
}
/* where the magnets of a tile are: [x, y, what lies out from there (a unit vector), 1: the marked side looks out] */
function tileMags(t) {
  const l = [], j = t.j, off = j.ball ? [0] : [-1, 1], e = 0.1 + MAGW + (j.ball ? j.D / 2 + j.play : j.h / 2 + j.play), o = Math.min(SQ / 4, SQ / 2 - (MAGW + j.h + 2 * j.play) - 0.9 - j.D / 2 - j.play); for (const [s, n, at, u] of [[2, t.nw, (x, d) => [x, d], [0, -1]], [1, t.nh, (y, d) => [t.w - d, t.h - y], [1, 0]], [0, t.nw, (x, d) => [x, t.h - d], [0, 1]], [3, t.nh, (y, d) => [d, t.h - y], [-1, 0]]]) for (let k = 0; k < n; k++) if (tileNb(t, s, k)) for (const i of off) { const flip = s === 0 || s === 1 ? 1 : -1; l.push([...at((k + 0.5) * SQ + i * o, e), u, j.ball ? 0 : i * flip > 0 ? 1 : 0]); } return l;
}
/* what is cut out for them between z0 and z1 */
function tileHoles(t, z0, z1) {
  const j = t.j, l = []; if (j.k !== 'mag') return l; const z = (z0 + z1) / 2; for (const [x, y, u, mark] of tileMags(t)) { if (j.ball) { if (z < j.up) l.push(circle(z < 0.4 ? j.D / 2 + 0.2 : z < 1 ? j.D / 2 - 0.12 : j.D / 2 + j.play, 40).map(p => [p[0] + x, p[1] + y])); continue; }
    if (z < j.up) { const b = z < 0.4 ? 0.12 : 0, p = j.D / 2 + j.play + b, q = j.h / 2 + j.play + b; l.push(u[0] ? [[x - q, y - p], [x + q, y - p], [x + q, y + p], [x - q, y + p]] : [[x - p, y - q], [x + p, y - q], [x + p, y + q], [x - p, y + q]]); }
    if (mark && z < 0.4) { const d = j.h / 2 + j.play + 1.9; l.push(circle(0.8, 24).map(p => [p[0] + x - u[0] * d, p[1] + y - u[1] * d])); } } return l;
}
/* what stands under a tile, to be read from below: the wordmark and the number of the tile; [groups, width of the wordmark's strokes] */
function tileText(t) {
  const no = Math.max(0, Math.min(999, Math.round(+S.tokNo || 0))), turn = t.nw > 1 || t.nh === 1, keep = 2 * (POCK.d + 1.2), FW = (turn ? t.w : t.h) - keep, FH = (turn ? t.h : t.w) - keep, at = (x, y) => turn ? [t.ox + t.w / 2 - x, t.oy + t.h / 2 + y] : [t.ox + t.w / 2 - y, t.oy + t.h / 2 - x], l = no ? pxGlyphs(String(no)) : [], W = l.reduce((q, g) => q + g.w + 1, -1), k = Math.min(1.25, (FW - 0.4) / Math.max(1, W)), nh = no ? 5 * k : 0, gap = no ? 2.4 : 0, out = []; if (S.wmC === S.baseC) return [out, 0];
  let w = S.wm && WM && t.nw * t.nh > 1 ? Math.min(40, FW, (FH - nh - gap) * WM.W / WM.H) : 0; if (w < 14) w = 0; const s = w ? w / WM.W : 0, hw = w ? WM.H * s : 0;
  if (w) out.push(...mapGroups(WM.groups, p => at((p[0] - WM.W / 2) * s, (p[1] - WM.H / 2) * s + (nh + gap) / 2)).map(g => ({outer:g.outer, holes:g.holes})));
  if (no) { const m = new Uint8Array(W * 5); let a = 0; for (const g of l) { for (let j = 0; j < 5; j++) for (let i = 0; i < g.w; i++) if (g.m[(j + 3) * g.w + i]) m[j * W + a + i] = 1; a += g.w + 1; } out.push(...mapGroups(trace(m, W, 5, 0.02), p => at((p[0] - W / 2) * k, (p[1] - 2.5) * k - (w ? (hw + gap) / 2 : 0)))); } return [out, 0.045 * w];
}
function buildTile(G, P) {
  const parts = new Map(), warn = [], t = P.tl, add = (ci, body) => { const k = 'figure:' + ci; if (!parts.has(k)) parts.set(k, {role:'figure', ci, bodies:[]}); parts.get(k).bodies.push(body); }, eps = 0.01, W = G.W, H = G.H, L = t.r && t.r.L, gap = L ? t.j.play : 0.1, sc = p => [p[0] * t.cell, p[1] * t.cell + (t.H - H * t.cell) / 2];
  const [text, u] = tileText(t), cut = text.map(g => g.outer), isl = text.flatMap(g => g.holes.map(h => ({outer:h, holes:[]}))); if (text.length) add(S.wmC, extrude(text, 0, 0.4));
  const zs = [...new Set([0, 0.4, POCK.h, ...(t.j.k === 'mag' ? t.j.ball ? [1, t.j.up] : [t.j.up] : []), t.T].map(z => +z.toFixed(3)))].sort((a, b) => a - b); for (let i = 1; i < zs.length; i++) { const low = i === 1, z0 = zs[i - 1], z1 = zs[i]; add(S.baseC, extrude([{outer:tileOutline(t, low ? gap + 0.18 : gap, z1 > POCK.h ? null : low ? 0.12 : 0), holes:[...(low ? cut : []), ...tileHoles(t, z0, z1)]}, ...(low ? isl : [])], z0, z1)); }
  /* the drawing ends where the tile ends: with locking edges every corner of a colour that lies on the outline moves in with it */
  const inn = L ? (x, y) => x >= 0 && y >= 0 && x < W && y < H && L.m[y * W + x] : null, clamp = p => [Math.max(gap, Math.min(t.w - gap, p[0])), Math.max(gap, Math.min(t.h - gap, p[1]))], move = p => { const x = Math.round(p[0]), y = H - Math.round(p[1]); let a = 0, b = 0; for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) if (!inn(x + i, y + j)) { a += i ? 1 : -1; b += j ? -1 : 1; } return [p[0] + Math.sign(a) * gap / t.cell, p[1] + Math.sign(b) * gap / t.cell]; };
  /* along the outline a point at every pixel, so that a side that leaves the outline half way does so there */
  const fine = l => { const o = []; l.forEach((p, i) => { const q = l[(i + 1) % l.length], n = Math.round(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]))), hz = Math.abs(q[1] - p[1]) < 0.5; let on = false; if (n > 1) for (let k = 0; k < n && !on; k++) { const x = p[0] + (q[0] - p[0]) * (k + 0.5) / n, y = H - (p[1] + (q[1] - p[1]) * (k + 0.5) / n); on = hz ? !inn(Math.floor(x), Math.round(y) - 1) || !inn(Math.floor(x), Math.round(y)) : !inn(Math.round(x) - 1, Math.floor(y)) || !inn(Math.round(x), Math.floor(y)); } for (let k = 0; k < (on ? n : 1); k++) o.push([p[0] + (q[0] - p[0]) * k / (on ? n : 1), p[1] + (q[1] - p[1]) * k / (on ? n : 1)]); }); const m = o.map(move); return m.filter((p, i) => { const a = m[(i + m.length - 1) % m.length], b = m[(i + 1) % m.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-7; }); };
  const code = i => t.r ? t.r.c[i] : G.front[i] < 0 || G.front[i] === S.baseC ? 0 : 1, up = i => !!(t.r && t.r.rock[i]), mask = f => { const m = new Uint8Array(W * H); let n = 0; for (let i = 0; i < m.length; i++) if (f(i)) { m[i] = 1; n++; } return n ? m : null; }, put = (ci, m, a, b) => { if (!m) return; const g = trace(m, W, H, eps); add(ci, extrude(L ? g.map(q => ({outer:fine(q.outer).map(sc), holes:q.holes.map(h => fine(h).map(sc))})) : mapGroups(g, sc).map(q => ({outer:q.outer.map(clamp), holes:q.holes})), a, b)); };
  if (t.r && t.r.any) put(S.baseC, mask(up), t.T, t.T + TILE_ROCK); for (const lift of t.r && t.r.any ? [false, true] : [false]) { const z = t.T + (lift ? TILE_ROCK : 0); for (const ci of new Set(G.front)) { if (ci < 0) continue; const on = i => G.front[i] === ci && up(i) === lift && code(i) > 0; put(ci, mask(on), z, z + 0.2); put(ci, mask(i => on(i) && code(i) < 3), z + 0.2, z + 0.4); } }
  if (t.cell < 0.8) warn.push(T('Pixels are {0} mm wide. Single-pixel details under about 0.8 mm may not print cleanly with a 0.4 mm nozzle.', fx(t.cell, 2))); if (Math.abs(H * t.cell - t.H) > 0.6) warn.push(T('The drawing does not fill whole squares, so a plain strip stays along two sides.')); if (u && u < 0.6) warn.push(T('Wordmark strokes are about {0} mm. Make it wider for cleaner letters.', fx(u, 2)));
  return {P, parts:[...parts.values()].sort((a, b) => a.ci - b.ci), warn};
}
/* a sheet of clips: bow ties that sit in the pockets of two neighbours. The test sheet (tokNo 1) has three columns with 0.10, 0.15 and 0.20 mm of play, marked with one, two and three holes */
const CLIP_TRY = [0.1, 0.15, 0.2];
function clipOutline(cx, cy, a, play = S.clear === undefined ? 0.15 : S.clear) { const cl = a + play, d = POCK.d - cl, k = (POCK.w - POCK.n) / POCK.d, n = POCK.n - cl * 1.04, w = n + k * d; return [[-w, -d], [w, -d], [n, 0], [w, d], [-w, d], [-n, 0]].map(p => [p[0] + cx, p[1] + cy]); }
const clipAt = i => { const w = 2 * POCK.w + CLIP.gap, h = 2 * POCK.d + CLIP.gap; return [(i % CLIP.cols + 0.5) * w - CLIP.gap / 2, (Math.floor(i / CLIP.cols) + 0.5) * h - CLIP.gap / 2]; };
function buildClips(G, P) {
  const test = +S.tokNo === 1, b = [], l = Array.from({length:CLIP.n}, (_, i) => clipAt(i)); for (const [a, z0, z1] of [[0.15, 0, 0.4], [0, 0.4, CLIP.h]]) b.push(extrude(l.map((c, i) => { const n = i % CLIP.cols; return {outer:clipOutline(c[0], c[1], a, test ? CLIP_TRY[n] : undefined), holes:test ? Array.from({length:n + 1}, (_, k) => circle(0.75, 24).map(p => [p[0] + c[0], p[1] + c[1] + (k - n / 2) * 2.6]).reverse()) : []}; }), z0, z1)); return {P, parts:[{role:'figure', ci:S.baseC, bodies:b}], warn:[]};
}
/* the drawing that stands for a sheet of clips */
function clipsDoc(slab, play, test) { const l = ['1111111111111', '0111111111110', '0011111111100', '0001111111000', '0001111111000', '0011111111100', '0111111111110', '1111111111111'], W = 13, H = 8, f = Uint8Array.from(l.join(''), c => +c); return {id:newId(), name:test ? T('Clips to test the fit') : T('Clips for tiles ({0} on a sheet)', CLIP.n), W, H, cls:'medium', pal:[slab || '#000000'], f, b:null, s:{kind:'clips', clear:play || 0.15, tokNo:test ? 1 : 0, hMed:REF_H, size:'medium', baseD:25, factor:1}, t:Date.now(), u:Date.now()}; }
Object.assign(KINDS, {tile:'Tile', clips:'Clips'}); Object.assign(FLAT, {tile:1, clips:1}); Object.assign(OWN0, {tlW:0, tlR:'', tlJ:''}); Object.assign(S, {tlW:0, tlR:'', tlJ:''});
