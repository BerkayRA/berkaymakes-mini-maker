/* ================= a chess board in four parts: each one lies flat on a 256 mm plate, and flat tongues under the next part hold them together, so that only the lines of the squares are seen =================
   MORE.board: s = side of a square in mm, q = which quarter (0 a1, 1 h1, 2 h8, 3 a8), r = width of the frame. S.slab is the dark colour, S.baseC the light one. */
Object.assign(MORE, {board:{n:'Chess board', h:[160, 40, 250], s:36, q:0, r:10, g:0.15}}); KINDS.board = MORE.board.n; FLAT.board = NOCLASS.board = 1;
const BRD = {z:[0.4, 1.6, 1.8, 2.4, 3, 3.6], neck:4, R:6.5, c:5.5, g:0.15, try:[0.1, 0.15, 0.2]}, brdPlay = () => fitOf('seamfit', BRD.g);      // the heights: wordmark, tongue, its pocket, body, squares, frame
function boardDoc(q, o = {}) {
  const W = 14, H = 14, f = new Uint8Array(W * H), L = !(q % 3), B = q < 2; for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) { const X = L ? x - 2 : x, Y = B ? 7 - y : 9 - y, on = X >= 0 && X < 8 && Y >= 0 && Y < 8; f[(y + 2) * W + x + 2] = on && ((X >> 1) + (Y >> 1)) % 2 ? 2 : 1; }
  const dark = o.dark || '#26262a', light = o.light || '#efe6d0'; return {id:null, name:T('Chess board {0} of 4', q + 1), W, H, cls:'medium', pal:[dark, light], f, b:null, s:{kind:'board', moR:[o.s && o.s !== 36 ? 's=' + o.s : '', q ? 'q=' + q : '', brdPlay() !== BRD.g ? 'g=' + brdPlay() : ''].filter(Boolean).join(';'), col:{slab:dark, base:light, wm:light}}, t:Date.now(), u:Date.now()};
}
function boardParams(P, o) { const s = Math.max(18, Math.min(42, o.s)), A = 4 * s + o.r, e = BRD.c + BRD.R, L = !(o.q % 3), B = o.q < 2, z = BRD.z; Object.assign(o, {s, A, e, L, B}); for (const k of Object.keys(P.tops)) P.tops[k] = z[5]; Object.assign(P, {cell:A / 10, T:z[3], backD:0, ft:z[5], figW:A + (L ? e : 0), figH:A + (B ? e : 0), tabCx:A / 2, raiseTop:z[5], rN:0, nSunk:0, sinkD:0, ring:null, hull:[[0, 0], [A, 0], [A, A], [0, A]], brd:o}); return P; }
/* one tongue, seen along the outward direction, from its lower to its upper corner; g mm larger on every side it is the pocket for it */
const brdKey = g => { const n = BRD.neck + g, R = BRD.R + g, a = Math.asin(n / R), l = []; for (let i = 0; i <= 28; i++) { const t = -Math.PI + a + (2 * Math.PI - 2 * a) * i / 28; l.push([BRD.c + R * Math.cos(t), R * Math.sin(t)]); } return [[0, -n], ...l, [0, n]]; };
/* the outline of a quarter: tongues on the seams to the right and above, pockets for them on those to the left and below. v: 'both', 'cut' only the pockets, '' a plain square */
function boardEdge(o, v) {
  const {A, s, L, B} = o, x0 = L ? o.r : 0, y0 = B ? o.r : 0, key = brdKey, T_ = key(0), C = key(o.g), out = [[0, 0]];
  if (!B && v) for (const m of [1, 3]) for (const [d, t] of C) out.push([x0 + m * s + t, d]); out.push([A, 0]); if (L && v === 'both') for (const m of [1, 3]) for (const [d, t] of T_) out.push([A + d, y0 + m * s + t]); out.push([A, A]); if (B && v === 'both') for (const m of [3, 1]) for (const [d, t] of T_) out.push([x0 + m * s - t, A + d]); out.push([0, A]); if (!L && v) for (const m of [3, 1]) for (const [d, t] of C) out.push([d, y0 + m * s - t]); return out;
}
function buildBoard(G, P) {
  const o = P.brd, {A, s, r, L, B} = o, z = BRD.z, dark = S.slab, light = S.baseC, parts = new Map(), warn = [], add = (ci, gs, a, b) => { if (!parts.has(ci)) parts.set(ci, {role:'figure', ci, bodies:[]}); parts.get(ci).bodies.push(extrude(gs, a, b)); }, x0 = L ? r : 0, y0 = B ? r : 0, fx_ = x => L ? x : A - x, fy = y => B ? y : A - y;
  const both = boardEdge(o, 'both'), wm = S.wm && WM ? (() => { const w = Math.min(90, 3 * s), k = w / WM.W; return mapGroups(WM.groups, p => [x0 + 2 * s - (p[0] - WM.W / 2) * k, y0 + 2 * s + (p[1] - WM.H / 2) * k]); })() : []; add(dark, gfCut({outer:both, holes:[]}, wm), 0, z[0]); add(dark, [{outer:both, holes:[]}], z[0], z[1]); add(dark, [{outer:boardEdge(o, 'cut'), holes:[]}], z[1], z[2]); add(dark, [{outer:moRect(0, 0, A, A), holes:[]}], z[2], z[3]);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) add((i + j + (L ? 0 : 4) + (B ? 0 : 4)) % 2 ? light : dark, [{outer:moRect(x0 + i * s, y0 + j * s, x0 + (i + 1) * s, y0 + (j + 1) * s), holes:[]}], z[3], z[4]);
  const flip = L !== B, rim = [[0, 0], [A, 0], [A, r], [r, r], [r, A], [0, A]].map(([x, y]) => [fx_(x), fy(y)]); if (flip) rim.reverse(); add(dark, [{outer:rim, holes:[]}], z[3], z[4]);
  /* letters and numbers lie flush in the frame */
  const put = [], word = (t, x, y) => { const q = gfSet([t], r - 3, r - 3.4, 1.1); if (q) put.push(...gfWord(q, x, y + q.H / 2, false)); }; for (let i = 0; i < 4; i++) { word('ABCDEFGH'[i + (L ? 0 : 4)], x0 + (i + 0.5) * s, B ? r / 2 : A - r / 2); word(String(i + 1 + (B ? 0 : 4)), L ? r / 2 : A - r / 2, y0 + (i + 0.5) * s); } add(dark, gfCut({outer:rim, holes:[]}, put), z[4], z[5]); add(light, put, z[4], z[5]);
  return {P, parts:[...parts.values()].sort((a, b) => a.ci - b.ci), warn};
}
