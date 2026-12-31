/* ================= dials that print in place: a round disc in a hole of a flat piece (kind `panel`), numbers around its edge, a grip in its middle =================
   Half-way up the disc is thicker, and the hole follows it: so it cannot fall out, and nothing needs supports. Beside the hole lies a springy arm with a nose that falls into a notch at every number.
   S.moR.j of a panel, one dial after the other: x, y of its middle in mm from the lower left corner of the drawing, radius, how many numbers, the first of them, a pixel of its numbers in mm, where one reads it and where the middle of the arm lies (degrees, 0 right, 90 up), the grip (DIAL_GRIP), its pixel in mm, the number, counted from 0, that stands at the mark when it comes off the plate, and a gap of its own for the test pieces.
   S.moR.o: colours of the numbers and of the grips. S.moR.y: round places for a base or a coin: x, y, diameter, depth, a picture in its floor (DIAL_SIGN). */
Object.assign(MORE.panel, {j:'', o:'', y:'', a:''});
/* a: how much thicker the middle is, click: how far the arm has to give way, slit: its room, rim: from the numbers to the edge, grip: how high the grip stands over the numbers */
const DIAL = {try:[0.3, 0.35, 0.45], a:1, foot:0.1, step:0.4, click:0.55, slit:1, rim:0.9, grip:2.6, w:1.9, sign:0.6};
const DIAL_GRIP = [null, '..#../.###./#####/.###./..#..', '.##.##./#######/#######/.#####./..###../...#...', '..#../..#../#####/.###./##.##', '..#../.##../.###./#####/.###.', '..#../..#../.###./#####/.###.', '.###./#####/#####/#####/.###.'], DIAL_SIGN = [null, '......#....../.....###...../.....###...../....#####..../#############/.###########./...#######.../...#######.../..#########../..####.####../.###.....###./.#.........#.'];
/* the gap between disc and hole: as in the joints of wiggling minis, until the dials were tested themselves */
const dlPlay = () => fitOf('dialfit', wgPlay(), 0.2, 0.6);
/* the measures of a dial in a plate T thick */
function dlPlan(q, T) {
  const [x, y, R, n, first = 0, u = 1, read = 90, arm = 270, grip = 1, gu = 1.6, now = 0, gap = 0] = q, c0 = gap || dlPlay(), a = Math.min(DIAL.a, T * 0.42), max = R + a, rn = max - c0 - DIAL.click, rad = Math.PI / 180, wide = (R < 14 ? 90 : 80) * rad, r0 = arm * rad - wide / 2, r1 = arm * rad + wide / 2, t0 = R < 14 ? 0.85 : 1.2, side = Math.abs(Math.cos(read * rad)) > 0.7;
  return {x, y, R, n, first, u, read:read * rad, r0, r1, grip, gu, now, c0, a, max, rn, rb:rn - c0, h:DIAL.click + 2 * c0, an:r1 - (DIAL.w + 0.35) / max, t0, si:max + c0 + t0, so:max + c0 + t0 + DIAL.slit, at:R - DIAL.rim - (side ? 1.5 : 2.5) * u, rd:z => R + a * (1 - Math.abs(2 * z / T - 1))};
}
const dlBump = (x, w, h) => Math.abs(x) >= w ? 1e9 : h * (1 - Math.cos(Math.PI * x / w)) / 2, dlTurn = 2 * Math.PI, dlNear = a => { a %= dlTurn; return a > Math.PI ? a - dlTurn : a < -Math.PI ? a + dlTurn : a; };
/* angles from a to b, close enough together for a round line */
const dlArc = (a, b, r) => { const n = Math.max(2, Math.ceil((b - a) / (2 * Math.acos(1 - 0.012 / r)))); return Array.from({length:n + 1}, (_, i) => a + (b - a) * i / n); };
/* the hole and the slit behind the arm as one closed line, at the height z; e: wider by e */
function dlHole(q, z, e = 0) {
  const r = q.rd(z) + q.c0 + e, cut = q.r1 + 0.85 / r, at = (t, v) => [q.x + v * Math.cos(t), q.y + v * Math.sin(t)], w = DIAL.w / q.max, nose = t => Math.min(r, q.rn + e + dlBump(dlNear(t - q.an) * q.max, DIAL.w, q.h)), l = [];
  const T0 = dlArc(cut, q.r1 + dlTurn, r).concat(Array.from({length:17}, (_, i) => q.an + dlTurn + w * (i / 8 - 1))).filter(t => t >= cut && t <= q.r1 + dlTurn + 1e-9).sort((a, b) => a - b); let was = -9; for (const t of T0) { if (t - was < 1e-4) continue; was = t; l.push(at(t, nose(t))); }
  const si = q.si - Math.min(e, 0.05), so = q.so + e, m = (si + so) / 2, h = (so - si) / 2; for (const t of dlArc(q.r0, q.r1, si).reverse()) l.push(at(t, si)); for (let i = 1; i < 6; i++) { const f = -Math.PI / 2 + i * Math.PI / 6, c = at(q.r0, m); l.push([c[0] + h * (Math.sin(f) * Math.cos(q.r0) + Math.cos(f) * Math.sin(q.r0)), c[1] + h * (Math.sin(f) * Math.sin(q.r0) - Math.cos(f) * Math.cos(q.r0))]); } for (const t of dlArc(q.r0, cut, so)) l.push(at(t, so)); return l;
}
/* the disc: a notch for every number */
function dlDisc(q, z, e = 0) {
  const r = q.rd(z) - e, w = (DIAL.w + q.c0 + 0.12) / q.max, d = i => q.an + i * dlTurn / q.n, r_ = t => { let v = r; for (let i = 0; i < q.n; i++) v = Math.min(v, q.rb - e + dlBump(dlNear(t - d(i)) * q.max, w * q.max, q.h)); return v; }, T0 = dlArc(0, dlTurn, r).slice(0, -1); if (r > q.rb) for (let i = 0; i < q.n; i++) for (let k = 0; k < 13; k++) T0.push(((d(i) + w * (k / 6 - 1)) % dlTurn + dlTurn) % dlTurn); T0.sort((a, b) => a - b); const l = []; let was = -9; for (const t of T0) { if (t - was < 1e-3) continue; was = t; const v = r_(t); l.push([q.x + v * Math.cos(t), q.y + v * Math.sin(t)]); } return l;
}
/* a drawing of # and . as shapes around (0, 0), u mm for a pixel */
const dlRows = (s, u) => { const rows = s.split('/'), W = rows[0].length + 2, H = rows.length + 2, m = new Uint8Array(W * H); rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') m[(y + 1) * W + x + 1] = 1; })); return mapGroups(trace(m, W, H, 0.02), p => [(p[0] - W / 2) * u, (p[1] - H / 2) * u]); };
/* a number at the angle a on the circle r, turned by rot */
function dlNo(v, r, u, a, rot) { const g = pxGlyphs(String(v)), n = g.reduce((s, q) => s + q.w + 1, -1), rows = Array.from({length:5}, (_, j) => g.map(q => Array.from({length:q.w}, (_, i) => q.m[(j + 3) * q.w + i] ? '#' : '.').join('')).join('.')).join('/'), c = Math.cos(rot), s = Math.sin(rot), X = r * Math.cos(a), Y = r * Math.sin(a); return n > 0 ? mapGroups(dlRows(rows, u), p => [X + p[0] * c - p[1] * s, Y + p[0] * s + p[1] * c]) : []; }
const dlRead = (o, T) => thNums(o.j).map(q => dlPlan(q, T)), dlSteps = T => { const l = [0, 0.2]; for (let z = DIAL.step; z < T - 0.05; z += DIAL.step) l.push(r02(z)); l.push(T); return l; };
/* what the plate loses to dials and places: closed lines from a to b */
function dlCuts(o, T) {
  const out = [], z = dlSteps(T), mv = l => l.map(p => [p[0] + o.ox, p[1] + o.oy]); for (const q of o.dl || []) for (let i = 1; i < z.length; i++) out.push({c:mv(dlHole(q, (z[i - 1] + z[i]) / 2, i === 1 ? DIAL.foot : 0)), a:z[i - 1], b:z[i]});
  for (const [x, y, D, h, s = 0] of thNums(o.y)) { const c = circle(D / 2, Math.max(48, Math.round(D * 3))).map(p => [p[0] + x, p[1] + y]); out.push({c:mv(c), a:r02(T - h), b:T}); if (DIAL_SIGN[s]) for (const g of dlRows(DIAL_SIGN[s], D * 0.6 / 13)) out.push({c:mv(g.outer.map(p => [p[0] + x, p[1] + y])), a:r02(T - h - DIAL.sign), b:r02(T - h)}); } return out;
}
/* the discs with their numbers and grips. add(colour, shapes, from, to); r: height of the numbers */
function dlBodies(o, T, r, add) {
  const z = dlSteps(T), ink = String(o.o || '').split(','), ci = h => { const i = S.mono ? -1 : S.colors.findIndex(c => c.toLowerCase() === '#' + h); return i < 0 ? S.slab : i; }, no = ci(ink[0]), hold = ci(ink[1]);
  for (const q of o.dl) { const mv = gs => mapGroups(gs, p => [p[0] + q.x + o.ox, p[1] + q.y + o.oy]); for (let i = 1; i < z.length; i++) add(S.slab, [{outer:dlDisc(q, (z[i - 1] + z[i]) / 2, i === 1 ? DIAL.foot : 0).map(p => [p[0] + o.ox, p[1] + o.oy]), holes:[]}], z[i - 1], z[i]);
    for (let i = 0; i < q.n; i++) { const w = (i - q.now) * dlTurn / q.n; add(no, mv(dlNo(q.first + i, q.at, q.u, q.read + w, w)), T, r02(T + r)); } if (DIAL_GRIP[q.grip]) add(hold, mv(dlRows(DIAL_GRIP[q.grip], q.gu)), T, r02(T + r + DIAL.grip)); }
}
/* a flat piece with dials: its drawing alone does not show them */
const dlHas = d => !!d.s && d.s.kind === 'panel' && /(^|;)j=/.test(d.s.moR || '');
