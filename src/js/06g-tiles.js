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
/* a block of squares as a drawing: {W, H, pal, f} plus the recipe that brings the heights back */
function terArt(m, X0, Y0, w, h) {
  const W = w * SQP, H = h * SQP, f = new Uint8Array(W * H), pal = [m.slab.toLowerCase()]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = terCode(m, X0 * SQP + x, Y0 * SQP + y); if (q < 0) { f[y * W + x] = 1; continue; } const c = terCol(m, terKind(m, X0 + (x / SQP | 0), Y0 + (y / SQP | 0)), q).toLowerCase(); let i = pal.indexOf(c); if (i < 0) { if (pal.length < 8) i = pal.push(c) - 1; else i = pal.reduce((b, p, n) => hexDist(p, c) < hexDist(pal[b], c) ? n : b, 0); } f[y * W + x] = i + 1; }
  let near = ''; for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) near += terAt(m, X0 + x, Y0 + y); return {W, H, pal, f, r:[m.seed, X0, Y0, w, h, m.grid || 'mark', near].join('~')};
}
/* the codes of a block again, from its recipe */
const terMemo = new Map();
function terCodes(r) {
  let v = terMemo.get(r); if (v !== undefined) return v; v = null; const p = String(r || '').split('~'), [seed, X0, Y0, w, h] = p.map(Number), near = p[6] || ''; if (p.length === 7 && w > 0 && h > 0 && w <= 9 && h <= 9 && near.length === (w + 2) * (h + 2) && /^[a-z.]+$/.test(near)) {
    const m = {w:X0 + w + 1, h:Y0 + h + 1, seed, grid:p[5]}, at = (X, Y) => { const x = X - X0 + 1, y = Y - Y0 + 1; return x < 0 || y < 0 || x > w + 1 || y > h + 1 ? '.' : near[y * (w + 2) + x]; }, W = w * SQP, H = h * SQP, c = new Int8Array(W * H), rock = new Uint8Array(W * H); void m;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = X0 + (x / SQP | 0), Y = Y0 + (y / SQP | 0), k = TERL[at(X, Y)]; if (!k) { c[y * W + x] = -1; continue; } const i = x % SQP, j = y % SQP; if (k !== 'pit' && (p[5] === 'line' && (!i || !j) || p[5] === 'mark' && (!i && (j < 3 || j > 21) || !j && (i < 3 || i > 21)))) c[y * W + x] = 0; else c[y * W + x] = terPx(k, X0 * SQP + x, Y0 * SQP + y, seed, (a, b) => TERL[at(X + a, Y + b)] || ''); if (k === 'rock') rock[y * W + x] = 1; }
    v = {W, H, c, rock, any:rock.some(q => q)}; }
  if (terMemo.size > 80) terMemo.clear(); terMemo.set(r, v); return v;
}

/* ---- the tile: a slab of whole squares, dovetail pockets under the middle of every square's edge, the drawing two layers high on top ---- */
const POCK = {n:3, w:4.6, d:6, h:2.2}, CLIP = {n:6, cols:3, h:2, gap:2.2};      // half the width at the edge and inside, depth and height (mm); clips on a sheet
function tilePlan(G) {
  const nw = Math.max(1, Math.min(9, Math.round(+S.tlW) || Math.max(1, Math.round(G.W / SQP)))), cell = nw * SQ / G.W, nh = Math.max(1, Math.min(9, Math.round(G.H * cell / SQ))), r = S.tlR ? terCodes(S.tlR) : null; return {nw, nh, cell, w:nw * SQ, h:nh * SQ, r:r && r.W === G.W && r.H === G.H ? r : null};
}
/* the outline of a tile, drawn in by a mm; with pockets for the clips, which are b mm wider on every side */
function tileOutline(t, a, b) {
  const p = [], side = (n, at) => { for (let k = 0; k < n; k++) { const c = (k + 0.5) * SQ; if (b === null) continue; for (const [u, v] of [[-POCK.n - b, a], [-POCK.w - b, POCK.d + b], [POCK.w + b, POCK.d + b], [POCK.n + b, a]]) p.push(at(c + u, v)); } };
  p.push([a, a]); side(t.nw, (u, v) => [u, v]); p.push([t.w - a, a]); side(t.nh, (u, v) => [t.w - v, u]); p.push([t.w - a, t.h - a]); side(t.nw, (u, v) => [t.w - u, t.h - v]); p.push([a, t.h - a]); side(t.nh, (u, v) => [v, t.h - u]); return p;
}
/* what stands under a tile, to be read from below: the wordmark and the number of the tile; [groups, width of the wordmark's strokes] */
function tileText(t) {
  const no = Math.max(0, Math.min(999, Math.round(+S.tokNo || 0))), turn = t.nw > 1 || t.nh === 1, keep = 2 * (POCK.d + 1.2), FW = (turn ? t.w : t.h) - keep, FH = (turn ? t.h : t.w) - keep, at = (x, y) => turn ? [t.w / 2 - x, t.h / 2 + y] : [t.w / 2 - y, t.h / 2 - x], l = no ? pxGlyphs(String(no)) : [], W = l.reduce((q, g) => q + g.w + 1, -1), k = Math.min(1.25, (FW - 0.4) / Math.max(1, W)), nh = no ? 5 * k : 0, gap = no ? 2.4 : 0, out = []; if (S.wmC === S.baseC) return [out, 0];
  let w = S.wm && WM && t.nw * t.nh > 1 ? Math.min(40, FW, (FH - nh - gap) * WM.W / WM.H) : 0; if (w < 14) w = 0; const s = w ? w / WM.W : 0, hw = w ? WM.H * s : 0;
  if (w) out.push(...mapGroups(WM.groups, p => at((p[0] - WM.W / 2) * s, (p[1] - WM.H / 2) * s + (nh + gap) / 2)).map(g => ({outer:g.outer, holes:g.holes})));
  if (no) { const m = new Uint8Array(W * 5); let a = 0; for (const g of l) { for (let j = 0; j < 5; j++) for (let i = 0; i < g.w; i++) if (g.m[(j + 3) * g.w + i]) m[j * W + a + i] = 1; a += g.w + 1; } out.push(...mapGroups(trace(m, W, 5, 0.02), p => at((p[0] - W / 2) * k, (p[1] - 2.5) * k - (w ? (hw + gap) / 2 : 0)))); } return [out, 0.045 * w];
}
function buildTile(G, P) {
  const parts = new Map(), warn = [], t = P.tl, add = (ci, body) => { const k = 'figure:' + ci; if (!parts.has(k)) parts.set(k, {role:'figure', ci, bodies:[]}); parts.get(k).bodies.push(body); }, eps = 0.01, W = G.W, H = G.H, sc = p => [p[0] * t.cell, p[1] * t.cell + (t.h - H * t.cell) / 2];
  const [text, u] = tileText(t);
  const cut = text.map(g => g.outer), isl = text.flatMap(g => g.holes.map(h => ({outer:h, holes:[]}))); if (text.length) add(S.wmC, extrude(text, 0, 0.4));
  add(S.baseC, extrude([{outer:tileOutline(t, 0.28, 0.12), holes:cut}, ...isl], 0, 0.4)); add(S.baseC, extrude([{outer:tileOutline(t, 0.1, 0), holes:[]}], 0.4, POCK.h)); add(S.baseC, extrude([{outer:tileOutline(t, 0.1, null), holes:[]}], POCK.h, TILE_T));
  const code = i => t.r ? t.r.c[i] : G.front[i] < 0 || G.front[i] === S.baseC ? 0 : 1, up = i => !!(t.r && t.r.rock[i]), mask = f => { const m = new Uint8Array(W * H); let n = 0; for (let i = 0; i < m.length; i++) if (f(i)) { m[i] = 1; n++; } return n ? m : null; }, put = (ci, m, a, b) => { if (m) add(ci, extrude(mapGroups(trace(m, W, H, eps), sc).map(g => ({outer:g.outer.map(edge), holes:g.holes})), a, b)); };
  const edge = p => [Math.max(0.1, Math.min(t.w - 0.1, p[0])), Math.max(0.1, Math.min(t.h - 0.1, p[1]))];      // the drawing ends where the tile ends
  if (t.r && t.r.any) put(S.baseC, mask(up), TILE_T, TILE_T + TILE_ROCK); for (const lift of t.r && t.r.any ? [false, true] : [false]) { const z = TILE_T + (lift ? TILE_ROCK : 0); for (const ci of new Set(G.front)) { if (ci < 0) continue; const on = i => G.front[i] === ci && up(i) === lift && code(i) > 0; put(ci, mask(on), z, z + 0.2); put(ci, mask(i => on(i) && code(i) < 3), z + 0.2, z + 0.4); } }
  if (t.cell < 0.8) warn.push(T('Pixels are {0} mm wide. Single-pixel details under about 0.8 mm may not print cleanly with a 0.4 mm nozzle.', fx(t.cell, 2))); if (Math.abs(H * t.cell - t.h) > 0.6) warn.push(T('The drawing does not fill whole squares, so a plain strip stays along two sides.')); if (u && u < 0.6) warn.push(T('Wordmark strokes are about {0} mm. Make it wider for cleaner letters.', fx(u, 2)));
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
Object.assign(KINDS, {tile:'Tile', clips:'Clips'}); Object.assign(FLAT, {tile:1, clips:1}); Object.assign(OWN0, {tlW:0, tlR:''}); Object.assign(S, {tlW:0, tlR:''});
