/* ================= one wide base for two or more minis that stand side by side in one drawing: a slot for each of them, their names and a day in front =================
   S.bsK is 'duo'. S.duK: the shape. S.duT: the words on top, one line for the names and one for the day. S.wmT: own words underneath instead of the wordmark. The code that makes them arrives with a key of its own (08-lock.js); without it BerkayMakes stands there.
   Everything is measured from the middle of the base, -y is the front */
Object.assign(OWN0, {duK:'pix', duT:'', wmT:''}); Object.assign(S, {duK:'pix', duT:'', wmT:''});
const DUO_K = {pix:'Pixel corners', oval:'Oval', heart:'Heart'}, DUO = {H:5, side:6, back:5, step:2.4, edge:4, gap:2.6, heart:['..###.....###..', '.#####...#####.', '#######.#######', '###############', '###############', '###############', '.#############.', '..###########..', '...#########...', '....#######....', '.....#####.....', '......###......', '.......#.......']};
/* where they stand: the lowest row of every connected piece, cut where a piece has a wide gap between two pairs of feet (two who hold hands). air: pieces that do not reach the ground */
function duoFeet(G) {
  const W = G.W, H = G.H, comp = new Int32Array(W * H).fill(-1), out = []; let n = 0, on = 0; for (let s = 0; s < W * H; s++) { if (G.front[s] < 0 || comp[s] >= 0) continue; const st = [s]; comp[s] = n; let low_ = 0; while (st.length) { const q = st.pop(), x = q % W, y = (q - x) / W; if (y === H - 1) low_ = 1; for (const r of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, y > 0 ? q - W : -1, y < H - 1 ? q + W : -1]) if (r >= 0 && G.front[r] >= 0 && comp[r] < 0) { comp[r] = n; st.push(r); } } n++; on += low_; }
  for (let k = 0; k < n; k++) { let f = null; for (let x = 0; x < W; x++) { if (comp[(H - 1) * W + x] !== k) continue; if (f && x - f.b <= 6) f.b = x; else out.push(f = {a:x, b:x}); } } return {feet:out.sort((p, q) => p.a - q.a), air:n - on};
}
const duoLines = () => String(S.duT || '').split('\n').slice(0, 2).map(t => pxPlain(t) ? t.trim() : '').filter(Boolean);
/* every size, with the letters in the middle in front of the figures. L: {l the cells, u mm per pixel, y the upper edge of the letters} */
function duoPlan(G, c, T, ft) {
  const {feet, air} = duoFeet(G), F = feet.length ? feet : [{a:0, b:G.W - 1}], x0 = F[0].a * c, x1 = (F[F.length - 1].b + 1) * c, foot = x1 - x0, t = T + 2 * S.clear, L = duoLines().map(s => pxLine(s)), k = DUO_K[S.duK] ? S.duK : 'pix', Hb = Math.max(DUO.H, Math.min(12, +S.bsH || 0)), tall = G.H * c, rows = q => q.up + 5 + q.dn, wide = Math.max(0, ...L.map(q => q.w)); let D, bd, ys, s = 0;
  const tabs = F.map(f => { const e = (f.b - f.a + 1) * c, w = Math.min(26, Math.max(Math.min(3, e), e * 0.88)), m = (f.a + f.b + 1) / 2 * c; return {x0:m - w / 2, x1:m + w / 2, w}; });
  if (k === 'heart') {
    s = Math.max((foot + 2 * DUO.side) / 15, L[0] ? (L[0].w * 0.9 + 4) / 11 : 0, L[1] ? (L[1].w * 0.8 + 3) / 7 : 0, L[0] ? rows(L[0]) * 0.9 / 2 : 0, 3.8); D = 15 * s; bd = 13 * s; ys = 6.5 * s - (L.length ? 4.05 : 4.6) * s; const at = [[5.35, 2.05, 11], [7.65, 1.75, 7.4]]; L.forEach((q, i) => { const [r, h, n] = at[i]; q.u = Math.min(i ? 1.5 : 1.8, (n * s - 3) / q.w, h * s / rows(q)); q.y = 6.5 * s - r * s - (h * s - rows(q) * q.u) / 2 - q.up * q.u; });
    const front = ys - t / 2 - (ft - T) - 1.2; L.forEach((q, i) => { const top = q.y + q.up * q.u, lim = i ? L[0].y - (5 + L[0].dn) * L[0].u - 1 : front; if (top > lim) q.y -= top - lim; });
  } else {
    const round = k === 'oval' ? 1 : 0, u0 = L[0] ? Math.max(0.9, Math.min(1.5, (foot + 6) / Math.max(1, wide))) : 0; L.forEach((q, i) => { q.u = i ? Math.max(0.8, Math.min(u0 * 0.85, u0 * wide / q.w)) : u0; }); const words = L.reduce((h, q, i) => h + rows(q) * q.u + (i ? 1.8 : 0), 0), wT = Math.max(0, ...L.map(q => q.w * q.u)); bd = L.length ? DUO.back + t + (ft - T) + DUO.gap + words + (round ? 4.2 : 3.4) : Math.max(16, Math.min(34, 0.4 * tall)); bd = Math.max(bd, Math.min(40, 0.34 * tall)); D = Math.max(foot + 2 * DUO.side + round * bd * 0.34, wT + 9 + round * bd * 0.5, bd * (round ? 1.35 : 1.1), 26);
    ys = L.length ? bd / 2 - DUO.back - t / 2 : ft / 2 - T / 2; let y = ys - t / 2 - (ft - T) - DUO.gap; const spare = y - words + bd / 2 - (round ? 4.2 : 3.4); if (L.length && spare > 0) y -= spare / 2; for (const q of L) { q.y = y - q.up * q.u; y -= rows(q) * q.u + 1.8; }
  }
  return {k, s, D, bd, Hb, ys, fy:ys - ft / 2 + T / 2, t, tabs, cx:(x0 + x1) / 2, L, air, foot};
}
/* the outline, e mm smaller all round */
function duoShape(q, e) {
  if (q.k === 'oval') { const r = q.bd / 2 - e, a = q.D / 2 - q.bd / 2, o = []; for (let i = 0; i <= 40; i++) { const w = -Math.PI / 2 + i / 40 * Math.PI; o.push([a + r * Math.cos(w), r * Math.sin(w)]); } for (let i = 0; i <= 40; i++) { const w = Math.PI / 2 + i / 40 * Math.PI; o.push([-a + r * Math.cos(w), r * Math.sin(w)]); } return [{outer:o, holes:[]}]; }
  if (q.k === 'heart') { const m = Uint8Array.from(DUO.heart.join(''), v => v === '#' ? 1 : 0); return thIn(mapGroups(trace(m, 15, 13, 0), p => [(p[0] - 7.5) * q.s, (p[1] - 6.5) * q.s]), e); }
  const a = q.D / 2, b = q.bd / 2, n = DUO.step, o = []; for (const [sx, sy, turn] of [[1, -1, 0], [1, 1, 1], [-1, 1, 0], [-1, -1, 1]]) { const l = [[a - 2 * n, b], [a - 2 * n, b - n], [a - n, b - n], [a - n, b - 2 * n], [a, b - 2 * n]].map(p => [p[0] * sx, p[1] * sy]); o.push(...(turn ? l.reverse() : l)); } return thIn([{outer:o, holes:[]}], e);
}
/* the bodies above the lowest layers: whole up to the slots, then with them; the upper edge is stepped, and so are the mouths of the slots */
function duoBase(P) {
  const q = P.duo, z = v => Math.round(v * 5) / 5, deep = z(P.Hb - P.slot.depth), l = [], put = (a, b, e, w) => { if (b > a + 1e-6) l.push(extrude(w === null ? duoShape(q, e) : duoShape(q, e).map(g => ({outer:g.outer, holes:[...g.holes, ...q.tabs.map(t => moRect(t.x0 - q.cx - S.clear - w, q.ys - q.t / 2 - w, t.x1 - q.cx + S.clear + w, q.ys + q.t / 2 + w))]})), a, b)); }, top = z(P.Hb - 0.2 * DUO.edge);
  put(BAND, deep, 0, null); put(deep, top, 0, 0); for (let i = 1; i <= DUO.edge; i++) put(z(top + 0.2 * (i - 1)), z(top + 0.2 * i), 0.2 * i, i < DUO.edge - 1 ? 0 : 0.2 * (i - DUO.edge + 2)); return l;
}
/* the cells of a line as groups in mm: x its middle, y the upper edge of the letters */
function duoWord(q, x, y, u) { const H = q.up + 5 + q.dn, m = new Uint8Array(q.w * H); for (const [a, b] of q.l) m[(b + q.up) * q.w + a] = 1; return mapGroups(trace(m, q.w, H, 0.02), p => [x + (p[0] - q.w / 2) * u, y + (q.up - H + p[1]) * u]); }
const duoTop = P => P.duo.L.length ? [[bestInk(S.bnC), S.topH || 0.4, P.duo.L.flatMap(q => duoWord(q, 0, q.y, q.u))]] : [];
/* where words underneath have room: [middle x, middle y, wide, high], read from below */
const duoRoom = q => q.k === 'heart' ? [0, 1 * q.s, 11.6 * q.s, 4.6 * q.s] : q.k === 'oval' ? [0, 0, q.D - q.bd * 0.5, q.bd * 0.7] : [0, 0, q.D - 7, q.bd - 6];
/* the first layers with the wordmark laid in, or the words of the couple, both to be read from below */
function duoBand(add, P, warn) {
  const q = P.duo, [X, Y, w, h] = duoRoom(q), own = pxPlain(S.wmT) && wordsOn() ? WORDS.bottom(S.wmT, w, h) : null; let gs = []; const at = q.k === 'heart' ? (a, b) => [X - a, Y + b] : (a, b) => [X + a, Y - b];      // a heart is turned over sideways, so that it stays upright
  if (own) gs = mapGroups(own.gs, p => at(p[0], p[1])); else if (S.wm && WM) { const s = Math.min(w / WM.W, h / WM.H, 84 / WM.W); gs = mapGroups(WM.groups, p => at((p[0] - WM.W / 2) * s, (p[1] - WM.H / 2) * s)); }
  if (gs.length && !S.mono) add('base', S.wmC, extrude(gs, 0, BAND)); const shape = duoShape(q, 0)[0]; add('base', S.baseC, extrude(gs.length ? gfCut(shape, gs) : [shape], 0, BAND)); if (own && own.u < 0.7) warn.push(T('The words underneath are too long for this base. Choose shorter ones.'));
}
function duoSay(P, warn) {
  const q = P.duo; if (q.air) warn.push(T('{0} parts of the drawing do not reach the ground line, so they have no slot of their own.', q.air)); if (q.tabs.some(t => t.w < 3)) warn.push(T('One of them stands on less than 3 mm. Draw a ground line under its feet, so that it holds.')); if (q.L.some(l => l.u < 0.7)) warn.push(T('The letters on the base are only {0} mm per pixel, too fine for a 0.4 mm nozzle. Choose a shorter name or a bigger size.', fx(Math.min(...q.L.map(l => l.u)), 2)));
  if (q.L.length && contrast(S.colors[bestInk(S.bnC)], S.colors[S.baseC]) < 1.6) warn.push(T('The name has nearly the same colour as the base. Choose another one.')); if (Math.max(q.D, q.bd) > 246) warn.push(T('This base is wider than a 256 mm plate. Let them stand closer together, or make them smaller.'));
}
/* ---- several drawings become one, standing side by side on one ground line ----
   l: [{d, flip}], gap: pixels between them, less than nothing lets them overlap. {W, H, f, b, pal, at: where each of them begins} */
function duoJoin(l, gap = 2) {
  const G = l.map(q => gridOf(q.d)), slab = q => (q.d.s && q.d.s.col && q.d.s.col.slab || q.d.pal[0]).toLowerCase(), first = slab(l[0]), pal = [], code = (h, own) => { h = h.toLowerCase() === own ? first : h; let i = pal.findIndex(p => p.toLowerCase() === h.toLowerCase()); if (i < 0) i = pal.push(h) - 1; return i + 1; }; code(first, first);
  const at = []; let W = 0; l.forEach((q, i) => { at.push(i ? W + gap : 0); W = at[i] + q.d.W; }); const lo = Math.min(0, ...at); at.forEach((v, i) => { at[i] = v - lo; }); W = Math.max(...l.map((q, i) => at[i] + q.d.W)); const low_ = l.map(q => { let y = q.d.H - 1; while (y > 0 && !q.d.f.slice(y * q.d.W, (y + 1) * q.d.W).some(v => v)) y--; return y + 1; }), H = Math.max(...low_), f = new Uint8Array(W * H), b = new Uint8Array(W * H);
  l.forEach((q, i) => { const d = q.d, own = slab(q), map = d.pal.map(h => code(h, own)), dy = H - low_[i], mir = !d.b && d.s && d.s.mirror, none = !d.b && !mir; for (let y = 0; y < low_[i]; y++) for (let x = 0; x < d.W; x++) { const v = d.f[y * d.W + (q.flip ? d.W - 1 - x : x)]; if (!v) continue; const X = at[i] + x, k = (y + dy) * W + X; f[k] = v === RAISED ? v : map[v - 1]; const bx = q.flip ? x : d.W - 1 - x, w = none ? 0 : mir ? v : d.b[y * d.W + bx]; b[(y + dy) * W + (W - 1 - X)] = w && w !== RAISED ? map[w - 1] : 1; } });
  return {W, H, f, b, pal, at, G};
}
/* the base on a plate, in its own shape, with slots and words (21-plates.js) */
function duoPaint(x, s, o, k, Y) {
  const f = h => seenHex(o.fil.get(h.toLowerCase()) || {hex:h}), turn = o.w > 0 && Math.abs(o.w - s.D) > 0.5, cx = o.x + o.w / 2, cy = o.y + o.h / 2, at = (a, b) => turn ? [(cx - b) * k, Y(cy + a)] : [(cx + a) * k, Y(cy + b)], line = l => { l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...at(p[0], p[1]))); x.closePath(); }; x.fillStyle = f(s.base); x.beginPath(); line(s.duo.g); x.fill(); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = Math.max(1, 0.5 * k); x.stroke();
  x.fillStyle = 'rgba(0,0,0,.55)'; for (const [a, b, w, h] of s.duo.s) { x.beginPath(); line([[a, b], [a + w, b], [a + w, b + h], [a, b + h]]); x.fill(); } if (s.duo.l.length) { x.fillStyle = f(s.duo.ink); x.beginPath(); for (const g of s.duo.l) for (const l of g) line(l); x.fill('evenodd'); }
}
