/* ================= coins: round, in one colour, with the picture cut into the front. The colour does not matter to them, so the filament of colour changes can go into them (21d-mix.js) =================
   Any drawing works: the lines of a mini, or a sign that has one colour only. */
Object.assign(MORE, {coin:{n:'Coin', h:[25, 16, 60], t:3.4, k:'all', m:0}}); KINDS.coin = 'Coin'; FLAT.coin = NOCLASS.coin = 1;
const COIN_NO = ['.###.##.####.####.####.####.##.###.', '..##..###...##...##...##...##..####', '.###.##.##...##..##..##..##...#####', '.###.##.##...##..##....####.##.###.', '...##..###.######.#######...##...##', '#######...####....##...####.##.###.', '.###.##...####.##.####.####.##.###.', '#####...##..##...##..##...##...##..', '.###.##.####.##.###.##.####.##.###.', '.###.##.####.##.####...##...##.###.'];
const COIN_SIGN = {
  heart:['Heart', '..##...##..|.####.####.|###########|###########|###########|.#########.|..#######..|...#####...|....###....|.....#.....'],
  skull:['Skull', '..#######..|.#########.|###########|###########|##...#...##|##...#...##|###########|.####.####.|..#######..|..#.#.#.#..|..#.#.#.#..'],
  star:['Star', '......#......|.....###.....|.....###.....|....#####....|#############|.###########.|...#######...|...#######...|..#########..|..####.####..|.###.....###.|.#.........#.'],
  shield:['Shield', '###########|#####.#####|#####.#####|##.......##|#####.#####|#####.#####|.####.####.|.#########.|..#######..|...#####...|....###....|.....#.....'],
  sword:['Sword', '..........###|.........####|........####.|.......####..|......####...|.....####....|#...####.....|##.####......|.#####.......|..###........|.#####.......|##..##.......|##...#.......'],
  potion:['Potion', '...#####...|....###....|....#.#....|....#.#....|...##.##...|..##...##..|.##.....##.|##.......##|###########|###########|###########|.#########.|..#######..'],
  bolt:['Lightning', '.....####|....####.|...####..|..####...|.#######.|#######..|...###...|..###....|..##.....|.##......|.#.......|#........'],
  die:['d20', '......#......|....##.##....|..##..#..##..|##...#.#...##|#...#...#...#|#..#.....#..#|#.#########.#|###.......###|#.#.......#.#|#..#.....#..#|#...#...#...#|##...#.#...##|..##..#..##..|....##.##....|......#......']};
/* a number as rows of dots */
const coinRows = n => { const d = [...String(n)].map(c => COIN_NO[+c]); return Array.from({length:7}, (_, y) => d.map(g => g.slice(y * 5, y * 5 + 5)).join('.')); };
/* a coin with a sign or a number: o = {D, t, m: magnet as '6x2', hex} */
function coinDoc(name, rows, o = {}) {
  const w = rows[0].length, h = rows.length, W = w + 4, H = h + 4, f = new Uint8Array(W * H); rows.forEach((r, y) => { for (let x = 0; x < w; x++) if (r[x] === '#') f[(y + 2) * W + x + 2] = 1; });
  return {id:null, name, W, H, cls:'medium', pal:[o.hex || '#8D8F94'], f, b:null, s:coinSet(o), t:Date.now(), u:Date.now()};
}
const coinSet = o => { const q = [o.D && o.D !== 25 ? 'h=' + o.D : '', o.t && o.t !== 3.4 ? 't=' + o.t : '', o.head ? 'k=head' : '', o.m ? 'm=1' : ''].filter(Boolean).join(';'), s = {kind:'coin', moR:q}; if (o.m) [s.magD, s.magH] = o.m.split('x').map(Number); return s; };
/* ---- sizes ---- */
function coinParams(P, o) {
  const G = S.grid, R = o.h / 2, all = Uint8Array.from(G.front, v => v >= 0 ? 1 : 0), B = o.m ? {r:(S.magD || 6) / 2 + 0.1, h:r02((S.magH || 2) + 0.2), at:[[0, 0]]} : null; let c = cellCircle(all, G.W, G.H); if (o.k === 'head') { const q = mixShape({W:G.W, H:G.H, F:Uint8Array.from(G.front, v => v + 1)}), h = cellCircle(mixHead(q, q.cut), G.W, G.H); c = {x:h.x, y:h.y + h.r * 0.14, r:h.r * 1.13 + 0.6}; }
  const t0 = r02(Math.max(2, Math.min(8, o.t || 3.4))), cut = t0 < 2.8 ? 0.4 : 0.6, T_ = r02(Math.max(t0, B ? B.h + cut + 0.6 : 0)), w = Math.max(1.2, r02(o.h * 0.05)), gr = 0.9, cell = (R - w - gr - 0.7) / c.r, m = new Uint8Array(G.W * G.H); let other = 0;
  for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) { const i = y * G.W + x; if (!all[i]) continue; const dx = Math.max(Math.abs(x - c.x), Math.abs(x + 1 - c.x)), dy = Math.max(Math.abs(y - c.y), Math.abs(y + 1 - c.y)); if (dx * dx + dy * dy > (c.r + 0.02) ** 2) continue; m[i] = 1; if (G.front[i] !== S.slab) other++; } if (other) for (let i = 0; i < m.length; i++) if (G.front[i] !== S.slab) m[i] = 0;      // of a mini only the lines
  Object.assign(o, {c, cell, cut, w, gr, R, B, m}); for (const k of Object.keys(P.tops)) P.tops[k] = T_; Object.assign(P, {cell, T:r02(T_ - cut), backD:0, ft:T_, figW:o.h, figH:o.h, tabCx:R, raiseTop:T_, rN:0, nSunk:0, sinkD:0, ring:null, hull:circle(R, 48).map(p => [p[0] + R, p[1] + R]), cn:o}); return P;
}
function buildCoin(G, P) {
  const o = P.cn, R = o.R, ci = S.baseC, bodies = [], warn = [], at = (r, n = 128) => circle(r, n).map(p => [p[0] + R, p[1] + R]), add = (role, c, b) => bodies.push(b), was = S.mono; let stroke = 0; S.mono = 1; try { stroke = wmBand(add, 'figure', o.h, R, R, R, -1, o.B); } finally { S.mono = was; }
  if (o.B) { bodies.push(extrude([{outer:at(R), holes:[at(o.B.r, 48)]}], BAND, o.B.h)); bodies.push(extrude([{outer:at(R), holes:[]}], o.B.h, P.T)); } else bodies.push(extrude([{outer:at(R), holes:[]}], BAND, P.T));
  const eps = Math.min(0.1, 0.01 / o.cell), art = o.m.some(v => v) ? mapGroups(trace(o.m, G.W, G.H, eps), p => [(p[0] - o.c.x) * o.cell + R, (p[1] - (G.H - o.c.y)) * o.cell + R]) : []; bodies.push(extrude([{outer:at(R), holes:[at(R - o.w)]}], P.T, P.ft), extrude(gfCut({outer:at(R - o.w - o.gr), holes:[]}, art), P.T, P.ft));
  if (S.pixel && o.cell < 0.5) warn.push(T('One pixel is only {0} mm on this coin, too small for a 0.4 mm nozzle. Choose Portrait or a bigger size.', fx(o.cell, 2))); else if (S.pixel && o.cell < 0.8) warn.push(T('Pixels are {0} mm wide. Single-pixel details under about 0.8 mm may not print cleanly with a 0.4 mm nozzle.', fx(o.cell, 2))); if (S.wm && stroke && stroke < 0.6) warn.push(T('Wordmark strokes are about {0} mm. Make it wider for cleaner letters.', fx(stroke, 2)));
  return {P, parts:[{role:'figure', ci, bodies}], warn};
}
