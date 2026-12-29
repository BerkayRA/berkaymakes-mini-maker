/* ================= old board games: mangala, nine men's morris and draughts. A board is one drawing of pixels, cut into parts that hook into each other like the road of the board game (06zzc). The pits of the mangala are bowls in a thick plate (06zd, S.moR.b), and its two halves close like a book over their stones.
   Letters: k the plate (the board has the colour of its wood, also on its sides), b lines, y and r ornaments; A to H the colours of a mini =================  */
const OG_LOOK = {wood:['Walnut', {k:'#8a5a34', b:'#111111', y:'#f2b632', r:'#c0262d'}, ['#8a5a34', '#efd9ae']], stone:['Stone', {k:'#8c8c8c', b:'#111111', y:'#f2b632', r:'#c0262d'}, ['#8c8c8c', '#f4f4f0']], tile:['Painted tile', {k:'#f4f4f0', b:'#2b4a7f', y:'#2f9c9a', r:'#c0262d'}, ['#2b4a7f', '#f4f4f0']], snow:['Winter', {k:'#f4f4f0', b:'#111111', y:'#2f7d3b', r:'#c0262d'}, ['#2f7d3b', '#f4f4f0']], night:['Night', {k:'#17181c', b:'#8c8c8c', y:'#f2b632', r:'#c0262d'}, ['#17181c', '#8c8c8c']]};
const OG_GAME = {mangala:'Mangala', morris:'Nine men’s morris', dama:'Draughts'}, OG_U = {big:1.2, small:0.8}, OG_D = {big:25, small:16}, OG_SQ = {big:36, small:24}, OG_ZB = 0.6;      // mm for a pixel, a playing piece, a square of the draughts board, how high the lines stand
const OG_KEEP = ['game', 'look', 'ink', 'hex', 'two', 'size', 'p', 'st', 'stc', 'st2', 'mag', 'close', 'floor', 'mid', 'one', 'pic', 'stand', 'rule', 'pl', 'paper'];
const OG = {game:'mangala', look:'wood', ink:'many', hex:'#8a5a34', two:'#111111', size:'big', p:[{w:'fox', mini:null, col:'#f4f4f0'}, {w:'panda', mini:null, col:'#c0262d'}], st:'gem', stc:'#2f9c9a', st2:'', mag:'6x2', close:1, floor:1, mid:'star', one:0, pic:'full', stand:0, rule:'tr', pl:'light', paper:'a5', bot:1, lv:1, run:{}, ready:null};
const ogLoad = () => OG.ready || (OG.ready = Promise.all([kvGet('oldgames'), prtLoad(), kvGet('oldplay')]).then(([o, , q]) => { if (q && typeof q === 'object') { OG.bot = q.bot ? 1 : 0; OG.lv = [0, 1, 2].includes(q.lv) ? q.lv : 1; OG.run = q.run && typeof q.run === 'object' ? q.run : {}; } if (o) for (const k of OG_KEEP) if (o[k] !== undefined && typeof o[k] === typeof OG[k]) OG[k] = o[k]; if (!OG_GAME[OG.game]) OG.game = 'mangala'; if (!OG_LOOK[OG.look]) OG.look = 'wood'; if (!OG_U[OG.size]) OG.size = 'big'; if (!OG_ST[OG.st]) OG.st = 'gem'; if (!MAG_SIZES.some(m => m.join('x') === OG.mag)) OG.mag = '6x2'; if (!Array.isArray(OG.p) || OG.p.length !== 2) OG.p = [{w:'fox', mini:null, col:'#f4f4f0'}, {w:'panda', mini:null, col:'#c0262d'}]; }));
const ogKeep = () => kvSet('oldgames', Object.fromEntries(OG_KEEP.map(k => [k, OG[k]])));
/* the two players: a mini of yours, or one of the animals */
const ogWho = i => OG.p[i].mini && docUnpack(OG.p[i].mini) || parBeast(FR_C[OG.p[i].w] ? OG.p[i].w : i ? 'panda' : 'fox');

/* ---- drawings ---- */
const OG_Z = {k:0, b:3, y:4, r:4};
function ogArt(W, H) { const c = Array(W * H).fill('k'), z = new Int8Array(W * H), A = {W, H, c, z, cols:{}, get:(x, y) => x < 0 || y < 0 || x >= W || y >= H ? '.' : c[y * W + x], put:(x, y, v, q) => { if (x < 0 || y < 0 || x >= W || y >= H) return; c[y * W + x] = v; z[y * W + x] = q === undefined ? OG_Z[v] || 0 : q; }}; return A; }
/* a pixel in a box with round corners */
const ogIn = (x, y, X, Y, W, H, R) => { const a = W / 2, b = H / 2, dx = Math.abs(x + 0.5 - X - a), dy = Math.abs(y + 0.5 - Y - b), ex = dx - a + R, ey = dy - b + R; return dx < a && dy < b && (ex <= 0 || ey <= 0 || ex * ex + ey * ey <= R * R); };
/* the star with eight points: a square and the same square turned; r: half the turned one. ok(x, y): here it may be painted */
function ogStar(A, cx, cy, r, v = 'y', ok = () => true, core = 'b') { const q = r * 2 / 3, in_ = (x, y, s) => { const a = Math.abs(x + 0.5 - cx), b = Math.abs(y + 0.5 - cy); return Math.max(a, b) <= q * s || a + b <= r * s; }; for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (in_(x, y, 1) && ok(x, y)) A.put(x, y, in_(x, y, 0.42) ? core : v); }
/* the mangala: two rows of six pits, a treasury at each end */
const OG_M = {W:324, H:80, pit:34, step:38, x0:50, y0:4, tw:42, depth:{big:9.6, small:6.4}, t:{big:11.6, small:8.4}, n:6, tn:3};
const ogPits = () => { const M = OG_M, l = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) l.push({x:i < 3 ? M.x0 + i * M.step : M.W / 2 + 2 + (i - 3) * M.step, y:M.y0 + j * M.step, w:M.pit, h:M.pit, R:M.pit / 2, n:M.n, i, j}); for (const k of [0, 1]) l.push({x:k ? M.W - 4 - M.tw : 4, y:4, w:M.tw, h:M.H - 8, R:M.tw / 2, n:M.tn, big:1, k}); return l; };      // the lower row (j 1) and the treasury on the right belong to the first player
function ogMangala() {
  const M = OG_M, A = ogArt(M.W, M.H), pits = ogPits(), near = (x, y, e) => pits.some(p => ogIn(x, y, p.x - e, p.y - e, p.w + 2 * e, p.h + 2 * e, p.R + e)), free = (x, y) => x > 0 && y > 0 && x < M.W - 1 && y < M.H - 1 && !near(x, y, 2);
  for (let x = 0; x < M.W; x++) for (const y of [0, M.H - 1]) A.put(x, y, 'b'); for (let y = 0; y < M.H; y++) for (const x of [0, M.W - 1]) A.put(x, y, 'b');
  for (const x of [48, 86, 124, 162, 200, 238, 276]) for (const [y, r] of [[2, 6], [40, 6], [78, 6]]) ogStar(A, x, y, r, 'y', free); for (const x of [7.5, M.W - 7.5]) for (const y of [7.5, M.H - 7.5]) ogStar(A, x, y, 3.5, 'y', free);
  for (const p of pits) { const v = (p.big ? p.k : p.j) ? 'y' : 'r'; for (let y = p.y - 1; y <= p.y + p.h; y++) for (let x = p.x - 1; x <= p.x + p.w; x++) if (ogIn(x, y, p.x - 1, p.y - 1, p.w + 2, p.h + 2, p.R + 1)) A.put(x, y, ogIn(x, y, p.x, p.y, p.w, p.h, p.R) ? 'k' : v); }
  return A;
}
/* nine men's morris: three squares in each other. 25 pixels from point to point */
const OG_9 = {W:179, m:14, s:25, cut:101}, OG_PT = [[0, 0], [3, 0], [6, 0], [1, 1], [3, 1], [5, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [3, 5], [5, 5], [0, 6], [3, 6], [6, 6]];
function ogMorris() {
  const M = OG_9, A = ogArt(M.W, M.W), at = i => M.m + i * M.s, line = (x0, y0, x1, y1) => { for (let k = -1; k < 2; k++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) { const X = x + (x0 === x1 ? k : 0), Y = y + (y0 === y1 ? k : 0); if (k || A.get(X, Y) === 'k') A.put(X, Y, k ? 'b' : 'y'); } }, L = M.W - 1;
  /* a border like the edge of a kilim */
  for (let i = 0; i < M.W; i++) for (let d = 0; d < 4; d++) { const t = Math.abs(((i - (L >> 1)) % 12 + 18) % 12 - 6), v = !d ? 'b' : t <= 3 - d ? 'r' : 6 - t <= 3 - d ? 'y' : 'k'; if (v === 'k' || i < d || i > L - d) continue; for (const [x, y] of [[i, d], [i, L - d], [d, i], [L - d, i]]) A.put(x, y, v); }
  for (let q = 0; q < 3; q++) { const a = at(q), b = at(6 - q); line(a, a, b, a); line(a, b, b, b); line(a, a, a, b); line(b, a, b, b); } for (const [a, b] of [[0, 2], [4, 6]]) { line(at(3), at(a), at(3), at(b)); line(at(a), at(3), at(b), at(3)); }
  for (const [i, j] of OG_PT) for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const r = Math.hypot(x, y); if (r < 6.3) A.put(at(i) + x, at(j) + y, r < 1.5 ? 'b' : r < 4.6 ? 'y' : r < 5.2 ? 'y' : 'b'); }
  for (const a of [26.5, M.W - 26.5]) for (const b of [26.5, M.W - 26.5]) ogStar(A, a, b, 7.5, 'r'); for (const a of [51.5, M.W - 51.5]) for (const b of [51.5, M.W - 51.5]) ogStar(A, a, b, 4.5, 'r');
  const c = M.W / 2; if (OG.mid === 'star') { for (const [r, v] of [[18, 'b'], [16.5, 'r'], [12, 'b'], [10.5, 'k'], [9, 'y'], [4.5, 'b'], [2, 'k']]) { const q = r * 2 / 3; for (let y = 0; y < M.W; y++) for (let x = 0; x < M.W; x++) { const p = Math.abs(x + 0.5 - c), s = Math.abs(y + 0.5 - c); if (Math.max(p, s) <= q || p + s <= r) A.put(x, y, v); } } }
  else if (OG.mid === 'a' || OG.mid === 'b') ogMini(A, ogWho(OG.mid === 'b' ? 1 : 0), c, c, 40, 40); return A;
}
/* puts a mini into a drawing, its middle at cx, cy; turn: upside down. In two colours only its lines are left, in one colour its heights */
function ogMini(A, d, cx, cy, w, h, turn, ok) {
  const g = thPlate(d, w, h, 3), x0 = Math.round(cx - g.W / 2), y0 = Math.round(cy - g.H / 2), n = g.W * g.H; Object.assign(A.cols, g.cols); for (let i = 0; i < n; i++) { let v = g.c[turn ? n - 1 - i : i], q = g.z[turn ? n - 1 - i : i]; if (v === '.') continue; const x = x0 + i % g.W, y = y0 + Math.floor(i / g.W); if (ok && !ok(x, y)) continue; if (v === 'k') { v = 'b'; q = OG.ink === 'one' ? 0 : 3; } else if (OG.ink === 'two') { v = 'k'; q = 0; } else if (OG.ink === 'one') q = 2 + Math.round((q - 4) * 0.6); A.put(x, y, OG.ink === 'one' && !q ? 'k' : v, q); }
}
/* cuts a drawing along lines xs and ys: the part on the left (or above) has a tongue in the middle of every edge, the other one the pocket for it: [{A, i, j, x, y}] */
const OG_TON = (d, t) => d >= 0 && d < 4 && Math.abs(t + 0.5) < (d < 2 ? 2 : 4);
function ogCut(A, xs, ys) {
  const X = [0, ...xs, A.W], Y = [0, ...ys, A.H], mid = (l, i) => Math.round((l[i] + l[i + 1]) / 2), cell = (l, v) => { let i = 0; while (i < l.length - 2 && v >= l[i + 1]) i++; return i; }, own = (x, y) => { let i = cell(X, x), j = cell(Y, y); if (i && OG_TON(x - X[i], y - mid(Y, j))) i--; else if (j && OG_TON(y - Y[j], x - mid(X, i))) j--; return [i, j]; }, l = [];
  for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const W = X[i + 1] - X[i] + (i < X.length - 2 ? 4 : 0), H = Y[j + 1] - Y[j] + (j < Y.length - 2 ? 4 : 0), B = ogArt(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = X[i] + x, b = Y[j] + y, k = b * A.W + a, [p, q] = a < A.W && b < A.H ? own(a, b) : [-1]; B.put(x, y, p === i && q === j ? A.c[k] : '.', p === i && q === j ? A.z[k] : 0); } B.cols = Object.assign({}, A.cols); l.push({A:B, i, j, x:X[i], y:Y[j]}); } return l;
}

/* ---- the boards as pieces to print: [{d, x, y (px, where the drawing lies in the whole), h (its height)}] ---- */
const ogMags = () => MAG_SIZES.filter(([d, h]) => d <= (OG.size === 'big' ? 8 : 5) && h <= 3), ogMag = () => ogMags().find(m => m.join('x') === OG.mag) || (OG.size === 'big' ? [6, 2] : [5, 2]), ogInk = () => OG.ink === 'one' ? {one:OG.hex} : OG.ink === 'two' ? {cols:{k:OG.hex, b:OG.two, y:OG.two, r:OG.two}} : {cols:OG_LOOK[OG.look][1]};
const ogPlay = () => gtFit();
function ogBoard(game = OG.game) {
  const u = OG_U[OG.size], o = ogInk(), doc = (n, A, rec) => thDoc(T(OG_GAME[game]) + (n ? ' · ' + n : ''), A, 'panel', Object.assign({u, r:OG_ZB, f:ogPlay()}, rec), Object.assign({wm:true}, o, o.cols ? {cols:Object.assign({}, A.cols, o.cols)} : {}));
  if (game === 'dama') { const [dark, light] = ogSquares(); return [0, 1, 2, 3].map(q => { const d = boardDoc(q, {s:OG_SQ[OG.size], dark, light}); d.name = T(OG_GAME.dama) + ' · ' + T('Part {0} of {1}', q + 1, 4); return {d, q}; }); }
  if (game === 'mangala') {
    const M = OG_M, D = M.depth[OG.size], [md, mh] = ogMag(), top = r02(M.t[OG.size]), l = ogCut(ogMangala(), [M.W / 2], []); return l.map((q, k) => {
      if (OG.floor) { const t = ogPits().find(p => p.big && p.k === k); ogMini(q.A, ogWho(k ? 0 : 1), t.x - q.x + t.w / 2, t.y + t.h / 2, t.w - 2 * t.n - 2, t.h - 2 * t.n - 8, !k, (x, y) => ogIn(x + q.x, y, t.x + t.n, t.y + t.n, t.w - 2 * t.n, t.h - 2 * t.n, t.R - t.n)); }
      const b = ogPits().filter(p => p.x >= q.x && p.x + p.w <= q.x + (k ? 1e9 : M.W / 2)).map(p => [p.x - q.x, M.H - p.y - p.h, p.w, p.h, p.R, D, p.n].join()).join('~'), rec = {t:top, b, w:k ? 0 : Math.round(M.H * u / 2)}; if (k) { rec.d = 'mangala'; if (o.cols) rec.q = o.cols.b.slice(1); }
      if (OG.close) rec.m = ogMagAt(k).map(([x, y]) => [(x - q.x) * u, (M.H - y) * u, md + 0.2, r02(mh + 0.2), r02(top - 0.6 - mh - 0.2)].map(v => +v.toFixed(2)).join()).join('~');
      return {d:doc(T(k ? 'Right half' : 'Left half'), q.A, rec), x:q.x, y:0, W:q.A.W, H:q.A.H}; });
  }
  const M = OG_9, l = OG.one ? [{A:ogMorris(), x:0, y:0}] : ogCut(ogMorris(), [M.cut], [M.cut]); return l.map((q, i) => ({d:doc(OG.one ? '' : T('Part {0} of {1}', i + 1, 4), q.A, {t:3, w:Math.round(q.A.H * u / 2)}), x:q.x, y:q.y, W:q.A.W, H:q.A.H}));
}
/* the lid of the closed mangala: its name between two stars, in a frame. The wordmark is on the other half */
TH_UNDER.mangala = (P, o) => { const W = Math.round(P.figW / o.u), H = OG_M.H, A = ogArt(W, H), u = o.u, c = W / 2; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.min(x, y, W - 1 - x, H - 1 - y); if (e === 5 || e === 6 || e === 9) A.put(x, y, 'b'); } for (const x of [27, W - 27]) for (const [r, v] of [[15, 'b'], [12, 'k'], [9, 'b'], [4.5, 'k']]) { const q = r * 2 / 3; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = Math.abs(i + 0.5 - x), b = Math.abs(j + 0.5 - H / 2); if (Math.max(a, b) <= q || a + b <= r) A.put(i, j, v); } }
  const m = Uint8Array.from(A.c, v => v === 'b' ? 1 : 0), t = gfSet([T('Mangala').toUpperCase()], 72 * u, 15 * u, 2.4 * u); return mapGroups(trace(m, W, H, 0.02), p => [p[0] * u, p[1] * u]).concat(gfWord(t, c * u, H / 2 * u + t.H / 2, true)); };
/* where the magnets of a half lie, so that both halves meet when they close like a book: beside the treasury and at the seam */
const ogMagAt = k => [[47, 7.2], [47, 72.8], [157.35, 4.65], [157.35, 75.35]].map(([x, y]) => [k ? OG_M.W - x : x, y]);
const ogSquares = () => { const [a, b] = OG_LOOK[OG.look][2]; return OG.ink === 'many' ? [a, b] : [OG.hex, OG.ink === 'two' ? OG.two : mixHex(OG.hex, lum(OG.hex) > 0.3 ? '#000000' : '#ffffff', 0.5)]; };

/* ---- the stones of the mangala: a shape of eleven pixels with worn edges, and what is open inside it is cut into its top ---- */
const OG_ST = {gem:['Gem', '..#######..|.##.###.##.|###########|.##.###.##.|..##.#.##..|...#####...|....###....|.....#.....'], heart:['Heart', COIN_SIGN.heart[1]], skull:['Skull', COIN_SIGN.skull[1].replace(/\|..#.#.#.#..\|..#.#.#.#..$/, '|...#####...|...#.#.#...')], star:['Star with eight points', '.....#.....|....###....|..#######..|..#######..|.####.####.|####...####|.####.####.|..#######..|..#######..|....###....|.....#.....'], tulip:['Tulip', '#....#....#|##..###..##|###.###.###|###########|###########|###########|.#########.|..#######..|...#####...|....###....'], bean:['Pebble', '..#######..|.#########.|###########|###########|###########|###########|.#########.|..#######..']};
Object.assign(MORE, {bit:{n:'Playing stone', h:[11, 7, 24], t:5}, man:{n:'Playing piece', h:[25, 16, 50], t:5, k:'all', q:1, c:1}}); for (const k of ['bit', 'man']) { KINDS[k] = MORE[k].n; FLAT[k] = NOCLASS[k] = 1; }
function ogStoneDoc(i = 0) { const rows = OG_ST[OG.st][1].split('|'), w = rows[0].length, W = w + 2, H = rows.length + 2, f = new Uint8Array(W * H), big = OG.size === 'big'; rows.forEach((r, y) => [...r].forEach((v, x) => { if (v === '#') f[(y + 1) * W + x + 1] = 1; })); const hex = i && OG.st2 || OG.stc; return {id:null, name:T('Playing stone') + ' · ' + T(OG_ST[OG.st][0]), W, H, cls:'medium', pal:[hex], f, b:null, s:{kind:'bit', moR:thRec('bit', {h:big ? 11 : 8, t:big ? 5 : 3.6}), wm:false, col:{slab:hex, base:hex, wm:hex}}, t:Date.now(), u:Date.now()}; }
/* what lies inside a drawing without being reached from outside */
function ogInside(G) { const {W, H, front} = G, out = new Uint8Array((W + 2) * (H + 2)), q = [0]; out[0] = 1; while (q.length) { const i = q.pop(), x = i % (W + 2), y = (i - x) / (W + 2); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W + 2 || Y >= H + 2) continue; const j = Y * (W + 2) + X; if (out[j] || X && Y && X <= W && Y <= H && front[(Y - 1) * W + X - 1] >= 0) continue; out[j] = 1; q.push(j); } } return i => { const x = i % W, y = (i - x) / W; return !out[(y + 1) * (W + 2) + x + 1]; }; }
function bitParams(P, o) { const G = S.grid; let a = G.W, b = -1, t = G.H, l = -1; for (let i = 0; i < G.W * G.H; i++) if (G.front[i] >= 0) { const x = i % G.W, y = (i - x) / G.W; a = Math.min(a, x); b = Math.max(b, x); t = Math.min(t, y); l = Math.max(l, y); } const c = o.h / Math.max(1, b - a + 1), w = c * (b - a + 1), h = c * (l - t + 1); Object.assign(o, {c, a, l}); for (const k of Object.keys(P.tops)) P.tops[k] = o.t; Object.assign(P, {cell:c, T:o.t, backD:0, ft:o.t, figW:w, figH:h, tabCx:w / 2, raiseTop:o.t, rN:0, nSunk:0, sinkD:0, ring:null, hull:[[0, 0], [w, 0], [w, h], [0, h]], reliefIdx:[], levels:[], bt:o}); return P; }
function buildBit(G, P) {
  const o = P.bt, c = o.c, in_ = ogInside(G), shape = sel => { const m = new Uint8Array(G.W * G.H); for (let i = 0; i < m.length; i++) m[i] = sel(i) ? 1 : 0; return mapGroups(trace(m, G.W, G.H, 0.02), p => [(p[0] - o.a) * c, (p[1] - (G.H - 1 - o.l)) * c]); }, all = shape(in_), cut = shape(i => G.front[i] >= 0), e = Math.min(0.42, c * 0.4), t = o.t, l = [[all, 0.3, 0, 0.2], [all, 0.15, 0.2, 0.4], [all, 0, 0.4, r02(t - 1.4)], [cut, 0, r02(t - 1.4), r02(t - 0.6)], [cut, e / 2, r02(t - 0.6), r02(t - 0.4)], [cut, e, r02(t - 0.4), t]];
  return {P, parts:[{role:'figure', ci:S.slab, bodies:l.map(([g, i, a, b]) => extrude(thIn(g, i), a, b))}], warn:[]};
}

/* ---- the pieces of the other two games: thick and round, with a mini on top and a crown cut into the lower side. h across, t thick, k 'head' only its head, q 1 in its colours, 0 only its lines, cut in; c 1 the crown ---- */
function manParams(P, o) {
  const G = S.grid, R = o.h / 2, all = Uint8Array.from(G.front, v => v >= 0 ? 1 : 0); let c = cellCircle(all, G.W, G.H); if (o.k === 'head') { const q = mixShape({W:G.W, H:G.H, F:Uint8Array.from(G.front, v => v + 1)}), h = cellCircle(mixHead(q, q.cut), G.W, G.H); c = {x:h.x, y:h.y + h.r * 0.14, r:h.r * 1.13 + 0.6}; }
  const w = r1(Math.max(1.3, o.h * 0.056)), cell = (R - w - (o.q ? 0.5 : 1.1)) / c.r, m = new Uint8Array(G.W * G.H), T_ = r02(o.t - 0.6); for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) { const i = y * G.W + x; if (!all[i]) continue; const dx = Math.max(Math.abs(x - c.x), Math.abs(x + 1 - c.x)), dy = Math.max(Math.abs(y - c.y), Math.abs(y + 1 - c.y)); if (dx * dx + dy * dy <= (c.r + 0.02) ** 2) m[i] = 1; }
  Object.assign(o, {c, cell, w, R, m}); for (const k of Object.keys(P.tops)) P.tops[k] = r02(o.t); Object.assign(P, {cell, T:T_, backD:0, ft:r02(o.t), figW:o.h, figH:o.h, tabCx:R, raiseTop:T_, rN:0, nSunk:0, sinkD:0, ring:null, hull:circle(R, 48).map(p => [p[0] + R, p[1] + R]), mn:o}); if (!o.q) { P.reliefIdx = []; P.levels = []; } return P;
}
const r1 = v => Math.round(v * 10) / 10, OG_CROWN = GT_TREASURE.crown.split('|');
/* rows of dots as closed shapes, w wide, their middle at 0, 0; mirrored for the lower side */
function ogSign(rows, w) { const W = rows[0].length, H = rows.length, m = new Uint8Array(W * H), k = w / W; rows.forEach((r, y) => [...r].forEach((v, x) => { if (v === '#') m[y * W + x] = 1; })); return mapGroups(trace(m, W, H, 0.02), p => [-(p[0] - W / 2) * k, (p[1] - H / 2) * k]); }
function buildMan(G, P) {
  const o = P.mn, R = o.R, parts = new Map(), add = (ci, gs, a, b) => { if (gs.length && b > a) thMerge(parts, ci, extrude(gs, a, b)); }, at = (r, n = 120) => circle(r, n).map(p => [p[0] + R, p[1] + R]), disc = r => [{outer:at(r), holes:[]}], base = S.baseC, put = gs => mapGroups(gs, p => [p[0] + R, p[1] + R]), sign = o.c ? put(ogSign(OG_CROWN, o.h * 0.6)) : [], low = r => sign.length ? gfCut({outer:at(r), holes:[]}, sign) : disc(r), T_ = P.T, top = P.ft, mid = r02(T_ / 2 + 0.2);
  add(base, low(R - 0.35), 0, 0.2); add(base, low(R - 0.15), 0.2, 0.4); add(base, low(R), 0.4, 0.6); let z = 0.6; for (const [d, e] of [[-0.4, 0], [-0.2, 0.25], [0, 0.45], [0.2, 0.6], [0.4, 0.45], [0.6, 0.25], [0.8, 0]]) { const b = r02(mid + d); add(base, disc(R - (d === -0.4 ? 0 : e)), z, b); z = b; } add(base, disc(R), z, T_);      // a groove all round, for the fingers
  const eps = Math.min(0.1, 0.01 / o.cell), mm = p => [(p[0] - o.c.x) * o.cell + R, (p[1] - (G.H - o.c.y)) * o.cell + R], art = sel => { const m = new Uint8Array(G.W * G.H); let n = 0; for (let i = 0; i < m.length; i++) if (o.m[i] && sel(i)) { m[i] = 1; n++; } return n ? mapGroups(trace(m, G.W, G.H, eps), mm) : []; }, rim = r => [{outer:at(r), holes:[at(R - o.w)]}], cut = r02(top - 0.2);
  if (o.q) { add(base, rim(R), T_, cut); add(base, rim(R - 0.2), cut, top); for (const ci of [...new Set(G.front)].filter(v => v >= 0)) { const g = insetGroups(G, P, ci, i => o.m[i] && G.front[i] === ci, S.blackKeep ? 0 : S.edgeIn, S.colGap, 0); if (g.length) add(ci, mapGroups(g, p => mm([p[0] / P.cell, p[1] / P.cell])), T_, top); } }
  else { const a = art(i => G.front[i] === S.slab), f = [{outer:at(R - o.w - 0.5), holes:[]}], g = a.length ? gfCut(f[0], a) : f; add(base, rim(R), T_, cut); add(base, rim(R - 0.2), cut, top); add(base, g, T_, top); }
  const warn = []; if (S.pixel && o.cell < 0.5) warn.push(T('One pixel is only {0} mm on this piece, too small for a 0.4 mm nozzle. Choose only its head, or a bigger size.', fx(o.cell, 2))); return {P, parts:[...parts.values()].sort((a, b) => a.ci - b.ci), warn};
}
TH_KIND.bit = [bitParams, buildBit]; TH_KIND.man = [manParams, buildMan];
/* a round piece of one side; dark lines on a dark piece would not be seen, so they turn light there */
function ogMan(i, game = OG.game) {
  const p = OG.p[i], d = ogWho(i), g = gridOf(d), full = OG.pic === 'full', dark = lum(p.col) < 0.05, m = new Map(); if (full && dark) d.pal.forEach((h, k) => { if (lum(h) < 0.05) m.set(k, '#8c8c8c'); }); const x = recolour(d, m, p.col, T(OG_GAME[game]) + ' · ' + ogSide(i)); x.id = null; x.cls = 'medium'; Object.assign(x.s, {kind:'man', mono:0, wm:false, bnOn:false, moR:thRec('man', {h:OG_D[OG.size], t:OG.size === 'big' ? 5 : 4, k:g.H < 26 ? 'all' : 'head', q:full ? 1 : 0, c:game === 'dama' ? 1 : 0})}); return x;
}
const ogSide = i => OG.p[i].mini ? cpClean(ogWho(i).name) : parName(OG.p[i].w);
/* for the morris: the mini stands on a small base instead */
function ogStanding(i) { const p = OG.p[i], d = ogWho(i), g = gridOf(d), big = OG.size === 'big', D = big ? 20 : 14, h = Math.min(big ? 32 : 24, g.H < 26 ? g.H * (big ? 1.4 : 1) : 1e9, D * 1.4 * g.H / g.W), x = recolour(d, new Map(), p.col, T(OG_GAME.morris) + ' · ' + ogSide(i)); x.id = null; x.cls = 'medium'; Object.assign(x.s, {kind:'mini', size:'custom', factor:1, baseD:D, hMed:+h.toFixed(1), bnOn:false, bsK:'round', mono:0, wm:false}); x.s.adv = Object.assign({}, x.s.adv, {slab:Math.max(2.4, (x.s.adv || {}).slab || 0)}); return x; }
const ogCount = (game = OG.game) => game === 'morris' ? 9 : OG.rule === 'tr' ? 16 : 12;
/* everything of a game that is printed */
function ogItems(game = OG.game) {
  const l = ogBoard(game).map(q => ({k:'board', d:q.d, q:1})); if (game === 'mangala') { if (OG.st2) l.push({k:'stone', d:ogStoneDoc(0), q:24}, {k:'stone', d:ogStoneDoc(1), q:24}); else l.push({k:'stone', d:ogStoneDoc(0), q:48}); } else for (const i of [0, 1]) l.push({k:'man', i, d:game === 'morris' && OG.stand ? ogStanding(i) : ogMan(i, game), q:ogCount(game)}); return l;
}
/* the seam and one piece, before the whole board is printed: two small blocks with a bowl each, or two corners of the thin board */
function ogTest(game = OG.game) {
  const u = OG_U[OG.size], o = ogInk(), thick = game === 'mangala', W = thick ? 60 : 44, H = thick ? 32 : 24, A = ogArt(W, H); for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (!x || !y || x === W - 1 || y === H - 1) A.put(x, y, 'b'); ogStar(A, W / 2, H / 2, 6, 'y'); const [md, mh] = ogMag(), top = r02(OG_M.t[OG.size]);
  return ogCut(A, [W / 2], []).map((q, k) => thDoc(T('Test of the seam') + ' ' + (k + 1), q.A, 'panel', Object.assign({u, r:OG_ZB, f:ogPlay(), t:thick ? top : 3}, thick && OG.close ? {m:[(k ? 22 : 8) * u, (H / 2) * u, md + 0.2, r02(mh + 0.2), r02(top - 0.8 - mh)].map(v => +v.toFixed(2)).join()} : {}), Object.assign({wm:false}, o))).map(d => ({d, q:1})).concat(thick ? [{d:ogStoneDoc(0), q:2}] : [{d:game === 'morris' && OG.stand ? ogStanding(0) : ogMan(0, game), q:1}]);
}
