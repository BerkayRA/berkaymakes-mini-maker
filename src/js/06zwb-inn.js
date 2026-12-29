/* ================= the Ramadan calendar: an old inn with 30 small doors, one for every evening =================
   Its rooms, its doors and how everything holds together are those of the advent castle (06zw-castle.js). Here are its drawings: pillars of light and dark stones, a lit arch with a figure on every door, a gate of tiles in the middle, words over the whole width, and domes, chimneys and a stork on the roof.
   y counts up from the ground, as in the drawing of the castle */
const INN_AT = Array.from({length:30}, (_, i) => { const c = i % 6, r = Math.floor(i / 6); return {i, c, r, two:false, x:casX(c), y:casY(r), W:CAS.ow}; });
/* rows of the front above the last doors: the words, a ledge, and where the roof begins; the height of the whole drawing */
const INN = {sign:casY(4) + CAS.oh + CAS.bar, words:17, get ledge() { return this.sign + this.words; }, get roof() { return this.ledge + 6; }, up:39}, INN_H = INN.roof + INN.up;
const INN_COL = {a:'#dcb48a', b:'#8a5a34', w:'#8a5a34', y:'#f2b632', e:'#1f6b4a', r:'#b3242a'};
const INN_DOOR = {wood:{n:'Wood', v:['w']}, mixed:{n:'Wood, green and red', v:['w', 'e', 'w', 'r']}, green:{n:'Green', v:['e']}};
/* figures that stand before the light of a door */
const INN_PIC = {
  star:['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.#.....#.'],
  moon:['...####..', '..###....', '.###..##.', '.###..##.', '.###.....', '.####....', '..#####..', '...####..'],
  lantern:['....#....', '...###...', '..#####..', '..#.#.#..', '..#.#.#..', '..#.#.#..', '..#####..', '...###...'],
  drum:['#.......#', '.#.....#.', '.#######.', '##.#.#.##', '#.#.#.#.#', '##.#.#.##', '.#######.', '.........'],
  cup:['..#..#...', '...#..#..', '.........', '.######..', '.#######.', '.######.#', '.#######.', '..####...'],
  pot:['.....#...', '....###..', '.#..###..', '##.#####.', '.#######.', '..######.', '..#####..', '.#######.'],
  tulip:['....#....', '.#.###.#.', '.#######.', '.#######.', '..#####..', '...###...', '.#..#..#.', '..#####..'],
  bird:['..##.....', '.####....', '#.###...#', '..#######', '..######.', '...####..', '....#....', '...##....'],
  sweet:['.........', '#..###..#', '##.###.##', '#########', '#########', '##.###.##', '#..###..#', '.........'],
  book:['.........', '.###.###.', '#...#...#', '#...#...#', '#...#...#', '#.##.##.#', '##..#..##', '.........'],
  key:['.........', '.###.....', '#...#....', '#...#####', '#...#.#.#', '.###..#.#', '.........', '.........'],
  cat:['.#...#...', '.##.##...', '.#####...', '.#####..#', '..###...#', '..####..#', '.######.#', '.#######.'],
  dome:['....#....', '...###...', '.#######.', '.#######.', '#########', '#.#.#.#.#', '#.#.#.#.#', '#########'],
  bell:['....#....', '...###...', '..#####..', '..#####..', '..#####..', '.#######.', '.#######.', '....#....'],
  leaf:['...###...', '.#######.', '#########', '#.##.##.#', '#..###..#', '...###...', '...###...', '..#####..']
};
const INN_PICS = ['star', 'lantern', 'tulip', 'cup', 'bird', 'dome', 'pot', 'cat', 'key', 'moon', 'bell', 'leaf', 'book', 'drum'];
const innPic = (a, no, o = {}, look = 0) => INN_PIC[no === 30 ? 'sweet' : INN_PICS[(a ? a.i * 5 + (o.seed || 1) * 3 : look) % INN_PICS.length]];
/* the words over the doors in pixels: [size of a pixel, {l, w, up, dn}], large when there is room, or nothing when they are too long */
const innLine = words => [2, 1].map(z => [z, pxLine(words, z), pxLine(words, z, 1)]).flatMap(([z, a, b]) => [[z, a], [z, b]]).find(([z, q]) => words && q.w <= CAS_W - 14 && q.up + 5 * z + q.dn <= INN.words - 1);
/* how wide an arch of w pixels and h rows is, d rows below its point: half of it. Pointed, but low, as over the gates of old inns */
const innArch = (d, w, h) => w / 2 * Math.pow(Math.min(1, (d + 0.6) / h), 0.55);
/* where the numbers are. The two doors of the gate have the last ones: the last evening, and the first morning of the feast in a year with 29 evenings */
function innNums(o) { const n = 30, out = Array(n).fill(0), gate = [2, 3], rest = Array.from({length:n - 2}, (_, i) => i + 1); out[2] = 29; out[3] = 30; const l = o.order === 'row' ? rest : rest.map((v, i) => [casSeed(v * 3 + i, o.seed || 1), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]); INN_AT.forEach((a, i) => { if (!gate.includes(i)) out[i] = l.shift(); }); return out; }
/* a leaf: a stone arch with light behind it, bricks in its corners, boards with the number and a brass knob */
function innDoorArt(text, w, side, look, v, o = {}, a, no) {
  const h = CAS.oh, A = thArt(w, h, 57 + look), X = x => side === 'r' ? w - 1 - x : x, put = (x, y, c, q) => A.put(X(x), y, c, q), get = (x, y) => A.get(X(x), y), x0 = 3, x1 = w - 1, y0 = 2, y1 = h - 1, m = (x0 + x1 - 1) / 2, H = 12, W = 17, ay = y0 + 2, by = ay + H + 1; A.box(0, 0, w, h, 'k', 0);
  const on = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1, light = (x, y) => y >= ay && y < by - 1 && Math.abs(x - m) <= innArch(y - ay, W, H) - 0.4 || y >= by - 1 && Math.abs(x - m) <= W / 2 - 0.4, near = (f, r) => (x, y) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.abs(i) + Math.abs(j) <= r + (r > 1 ? 1 : 0) && f(x + i, y + j)) return true; return false; }, line = near(light, 1), ring = near(light, 3), rim = near(light, 4);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (light(x, y)) put(x, y, y < by - 1 ? 'y' : 'k', 0); else if (line(x, y)) put(x, y, 'k', 0); else if (ring(x, y) || y >= by - 2) put(x, y, 'a', 5); else if (rim(x, y)) put(x, y, 'k', 0); else put(x, y, 'b', 3); }
  /* the figure before the light */ const P = innPic(a, no, o, look), fx_ = Math.round(X(m) - 4), fy = by - 2 - P.length; P.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#' && A.get(fx_ + i, fy + j) === 'y') A.put(fx_ + i, fy + j, 'k', 0); }));
  /* the boards */ const bx = Math.ceil(m - W / 2 + 0.4), n = 3; if ((a && a.r === 0 && (a.c === 2 || a.c === 3)) && !o.one) v = 'e'; for (let r = 0; r < n; r++) { const p = bx + Math.round(r * (W + 1) / n), q = bx + Math.round((r + 1) * (W + 1) / n) - 1; for (let y = by; y < y1; y++) for (let x = p; x < q; x++) if (on(x, y)) put(x, y, v, 3 + r % 2); }
  /* the number */ const nw = text.length * 6 + (text.length - 1) * 2, px = Math.round(X(m) + 0.5 - nw / 2), py = by + Math.round((y1 - by - 11) / 2); [...text].forEach((c, i) => casDigit(A, +c, px + i * 8, py, 1));
  const kx = side === 'r' ? 1 : w - 4, ky = by + 5; A.box(side === 'r' ? 0 : w - 5, ky - 1, 5, 5, 'k', 0); A.box(kx, ky, 3, 3, 'y', 8); A.knob = [kx, h - 3 - ky]; return A;
}
/* the whole front. o: {words, seed} */
function innFront(o = {}) {
  const W = CAS_W, H = INN_H, A = thArt(W, H, o.seed || 1, o), {rnd} = A, Y = y => H - 1 - y, put = (x, y, v, q) => A.put(x, Y(y), v, q), u = (x, y, w, h, v, q) => A.box(x, Y(y + h - 1), w, h, v, q), get = (x, y) => A.get(x, Y(y));
  u(0, 0, W, INN.roof, 'k', 0); for (const a of INN_AT) u(a.x, a.y, a.W, CAS.oh, '.', 0); const tone = (x, y) => 3 + Math.floor(rnd(x, y, 4) * 3);
  /* a pillar of light stones with a dark course between them; tiles beside the gate */
  const pillar = (x, w, y0, y1) => { for (let y = y0; y < y1;) { const n = Math.min(6, y1 - y); for (let j = 0; j < n; j++) for (let i = 0; i < w - 2; i++) if (!((i === 0 || i === w - 3) && (j === 0 || j === n - 1) && n > 4 && rnd(x + i, y + j, 5) < 0.3)) put(x + 1 + i, y + j, 'a', tone(x, y)); y += n + 1; if (y + 1 < y1) u(x + 1, y, w - 2, 2, 'b', 5); y += 3; } }, tiles = (x, y, w, h) => { u(x, y, w, h, 'e', 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (y + j) % 6, q = Math.abs(i - (w - 1) / 2); if ((p === 1 || p === 4) && q < 1 || (p === 2 || p === 3) && q < 2) put(x + i, y + j, 'y', 5); } };
  /* a ledge: light blocks over a row of teeth of brick */
  const ledge = (x0, x1, y, h = 6) => { u(x0, y, x1 - x0, h, 'k', 0); for (let x = x0 + 1; x < x1 - 1; x++) if ((x - x0) % 4 < 2 || (x - x0) % 4 === 2) put(x, y + 1, (x - x0) % 4 === 2 ? 'k' : 'b', (x - x0) % 4 === 2 ? 0 : 5); const n = Math.max(1, Math.round((x1 - x0) / 11)), s = (x1 - x0 - 1) / n; for (let i = 0; i < n; i++) { const a = x0 + 1 + Math.round(i * s), b = x0 + Math.round((i + 1) * s); u(a, y + 3, b - a, h - 4, 'a', 6); } };
  for (let r = 0; r < 5; r++) { for (let c = 0; c <= 6; c++) { const x = c ? casX(c) - CAS.bar : 0, w = c && c < 6 ? CAS.bar : CAS.side, y = casY(r); if (r < 2 && c > 1 && c < 5) tiles(x + 1, y, w - 2, CAS.oh); else pillar(x, w, y, y + CAS.oh); } ledge(0, W, casY(r) + CAS.oh); }
  /* the foot of the wall */ for (let x = 1, i = 0; x < W - 1; i++) { const w = Math.min(9 + Math.floor(rnd(i, 9, 4) * 5), W - 1 - x); u(x, 1, w, 2, 'a', 6); x += w + 1; }
  /* the ledges of the gate in tiles */ const gx0 = casX(2) - CAS.bar, gx1 = casX(4); for (const r of [0, 1]) { const y = casY(r) + CAS.oh; u(gx0, y, gx1 - gx0, 6, 'k', 0); u(gx0 + 1, y + 1, gx1 - gx0 - 2, 4, 'e', 4); for (let x = gx0 + 1; x < gx1 - 1; x++) { const t = (x - gx0 - 1) % 6, q = t < 3 ? t : 6 - t; put(x, y + 1 + q, 'y', 5); } }
  /* the words */ const words = String(o.words || '').trim(), s0 = INN.sign, line = innLine(words); let half = 0;
  if (line) { const [z, q] = line, x0 = Math.round((W - q.w) / 2), top = s0 + INN.words - 1 - Math.floor((INN.words - 1 - q.up - 5 * z - q.dn) / 2) - q.up - 1; for (const [x, y] of q.l) put(x0 + x, top - y, 'y', 8); half = q.w / 2; }
  /* stars beside the words, or all along when there are none */ const star = (cx, cy) => { for (const [i, j] of [[0, -2], [0, 2], [-2, 0], [2, 0], [0, -1], [0, 1], [-1, 0], [1, 0], [0, 0], [-1, -1], [1, 1], [1, -1], [-1, 1]]) put(cx + i, cy + j, 'y', 8); }; for (let d = half ? half + 10 : 0; W / 2 + d < W - 6; d += 14) for (const s of d ? [-1, 1] : [1]) star(Math.round(W / 2 + s * d - (s < 0 ? 1 : 0)), s0 + 8);
  ledge(0, W, INN.ledge);
  /* ---- the roof ---- */
  const base = INN.roof, dome = (cx, y, rx, ry, ribs) => { for (let j = -1; j <= ry + 1; j++) for (let i = -rx - 1; i <= rx + 1; i++) { const p = (i + 0.0) / rx, q = Math.max(0, j) / ry, d = p * p + q * q; if (d > 1.0 + 2.4 / Math.min(rx, ry)) continue; put(cx + i, y + j, 'k', 0); if (d < 1 && j >= 0) { const w = Math.sqrt(Math.max(0, 1 - q * q)), t = w ? p / w : 0; let line_ = false; if (rx * w > 5) for (const r of ribs) if (Math.abs(t - r) * rx * w < 0.55) line_ = true; put(cx + i, y + j, line_ ? 'k' : 'e', line_ ? 0 : 4 + (Math.abs(t) < 0.45 ? 1 : 0)); } } };
  const alem = (cx, y, big) => A.pic(cx - (big ? 3 : 2), Y(y + (big ? 9 : 5)), big ? ['.y...y.', 'y.....y', 'y.....y', 'yy...yy', '.yyyyy.', '..yyy..', '...y...', '..yyy..', '..yyy..', '...y...'] : ['y...y', 'yy.yy', '.yyy.', '..y..', '..y..', '..y..'], {y:8}, 2);
  for (const [cx, rx, ry] of [[31, 12, 9], [56, 11, 8], [W - 32, 12, 9], [W - 57, 11, 8]]) { alem(cx, base + 2 + ry, false); dome(cx, base + 2, rx, ry, [-0.62, -0.2, 0.2, 0.62]); u(cx - rx - 1, base, 2 * rx + 3, 2, 'k', 0); u(cx - rx, base, 2 * rx + 1, 1, 'a', 6); }
  const cx = W / 2 - 0, R = 34, dy = base + 9; alem(cx, dy + 17, true); dome(cx, dy, R, 17, [-0.86, -0.6, -0.31, 0, 0.31, 0.6, 0.86]); u(cx - R - 2, base, 2 * R + 5, 9, 'k', 0); u(cx - R - 1, base + 7, 2 * R + 3, 1, 'b', 6); u(cx - R - 1, base, 2 * R + 3, 6, 'a', 4); for (let i = -3; i <= 3; i++) { const x = cx + i * 10 - 1; u(x - 1, base, 5, 6, 'k', 0); u(x, base, 3, 4, 'y', 2); put(x + 1, base + 4, 'y', 2); }
  /* two chimneys, and a stork that comes back every year */
  for (const x of [5, W - 15]) { const h = 15; u(x, base, 10, h, 'k', 0); for (let j = 0, r = 0; j < h - 1; j += 3, r++) for (let i = 0; i < 8; i++) if ((i + (r % 2 ? 2 : 0)) % 5 !== 4) u(x + 1 + i, base + j, 1, 2, 'b', 4 + r % 2); u(x - 1, base + h, 12, 4, 'k', 0); u(x, base + h, 10, 2, 'a', 6); }
  A.pic(W - 21, Y(base + 35), ['.....aa...........', 'yyyyaka...........', '....aaa...........', '......a...........', '......aa..........', '......aa..........', '......aaaaaa......', '......aaaaaaak....', '......aaaaaakkk...', '.......aaaakkkkk..', '.........y.y......', '.........y.y......', '.........y.y......', '.....wwwwwwwww....', '....wwwwwwwwwww...', '.....wwwwwwwww....', '......wwwwwww.....'], {y:7, a:6, w:5, k:0}, 2);
  return A;
}
/* heights of the letters when everything is printed in one colour, in steps of 0.2 mm */
CAS_SET.inn = {k:'inn', n:'Ramadan calendar', N:30, at:INN_AT, piece:{low:[0, 0, CAS_W, CAS_CUT], up:[0, CAS_CUT, CAS_W, INN_H - CAS_CUT], try:CAS_PIECE.try}, W:CAS_W, H:INN_H, all:['low', 'up'], one:['low', 'up'], cols:INN_COL, front:innFront, nums:innNums, kinds:o => (INN_DOOR[o.doors] || INN_DOOR.wood).v, door:innDoorArt};
