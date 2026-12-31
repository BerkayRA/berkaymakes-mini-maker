/* ================= a lantern of stories: six windows in layers of pixels around an LED light =================
   The base with its six posts is one piece. A ring with three hooks is glued onto the posts, the windows slide into their grooves from above, and the roof turns onto the hooks and holds everything.
   Side k looks to −90° + 60° · k; on it u runs to the right for who stands before it, v outward from the inner face of the window. All in mm.
   LAN: m the edge of a window in its groove, mb the one in the base, mt above the picture, tm how thick these edges are, p from the picture to the corner, zf floor, lip the wall of the base around the windows, ring how high the ring is, wi and wo the cheeks of a groove, hc a course of the roof, w0 its thinnest wall */
const LAN = {m:2, mb:2.8, mt:3.6, tm:1.8, p:5.4, zf:1.6, lip:2.6, ring:4, wi:1.4, wo:1.6, hc:2.4, w0:1, hole:11, sw:3.2};
const LAN_SIZE = {s:['Small', 1], m:['Usual', 1.2], l:['Large', 1.5]}, LAN_HIGH = {c:[0.6, 1, 1.4, 1.8, 2.6], b:[0.6, 1, 1.6, 2.4, 3.2], w:[0.6, 1, 1.6, 2.4, 3.6]};
/* the colours of the layers from the thinnest to the thickest. The last word says which heights they need */
const LAN_PAL = {ember:['Embers', ['#f4efe2', '#f2b632', '#b3242a', '#5c3522', '#111111'], 'c'], night:['Night', ['#f4efe2', '#8fc1e0', '#3a6ea8', '#23365f', '#111111'], 'c'], moss:['Moss', ['#f7f0c0', '#a9c94f', '#4a8a3a', '#23482b', '#111111'], 'c'], berry:['Berries', ['#f8ece4', '#ee9fb4', '#b04386', '#54286a', '#111111'], 'c'], two:['White and black', ['#f4efe2', '#f4efe2', '#f4efe2', '#f4efe2', '#111111'], 'b'], white:['White only', ['#f4efe2', '#f4efe2', '#f4efe2', '#f4efe2', '#f4efe2'], 'w']};
const LAN_FRAME = {arch:'Pointed arch', round:'Round arch', plain:'Plain frame', cross:'Window bars'}, LAN_TOP = {spire:'A pointed roof', keep:'Battlements'};
const lanFit = () => 0.12 + panFit();
/* is this pixel part of the frame? */
function lanEdge(k, x, y) {
  const [W, H] = LAN_PX, X = x + 0.5, Y = y + 0.5; if (x < 3 || x > W - 4 || y < 2 || y > H - 4) return true; if (k === 'plain') return (x < 5 || x > W - 6) && (y < 4 || y > H - 6);
  if (k === 'cross') return x === 14 || x === W - 15 || y === 20 || y === 42; const R = W - 6; if (k === 'round') { const r = R / 2, cy = 2 + r; return Y < cy && Math.hypot(X - W / 2, Y - cy) > r; }
  const h = R * 0.62 * 0.8660254; return Y < 2 + h && (Math.hypot(X - 3 - R, (2 + h - Y) / 0.62) > R || Math.hypot(X - W + 3 + R, (2 + h - Y) / 0.62) > R);
}
/* the heights of a window: a scene of the list, or the letters of one's own (lanPack) */
const lanPack = m => { let s = ''; for (let i = 0; i < m.length;) { let n = 1; while (i + n < m.length && m[i + n] === m[i]) n++; s += 'abcde'[m[i]] + (n > 1 ? n : ''); i += n; } return s; };
const lanRead = s => { const m = new Int8Array(LAN_PX[0] * LAN_PX[1]); let i = 0; for (const [, v, n] of String(s).matchAll(/([a-e])(\d*)/g)) for (let k = 0; k < (+n || 1) && i < m.length; k++) m[i++] = 'abcde'.indexOf(v); return m; };
const lanMap = memo1((sc, fr) => { const m = Int8Array.from(sc[0] === ':' ? lanRead(sc.slice(1)) : (LAN_SCENE[sc] || LAN_SCENE.forest).f().m), [W, H] = LAN_PX; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lanEdge(fr, x, y)) m[y * W + x] = 4; return m; });
/* a mini before the moon */
function lanMini(d) {
  const P = lanPad(29); P.disc(22, 26, 18, 0); P.disc(12, 34, 2.4, 1); P.disc(33, 20, 2, 1); P.stars(18, 46); P.hill([[0, 47], [12, 44], [26, 49], [44, 43]], 2); P.poly([[0, 50], [6, 47], [11, 56], [12, 64], [0, 64]], 3); P.poly([[44, 48], [37, 46], [33, 55], [32, 64], [44, 64]], 3); P.hill([[0, 59], [12, 57], [32, 57], [44, 59]], 4); const G = d && gridOf(d); if (!G) return P; const z = Math.max(1, G.W / 38, G.H / 46), w = Math.round(G.W / z), h = Math.round(G.H / z), x0 = Math.round(22 - w / 2), y0 = 58 - h, no = i => i === 1 ? '#ffffff' : d.pal[i - 1] || '#888888';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = G.front[Math.min(G.H - 1, Math.floor((y + 0.5) * z)) * G.W + Math.min(G.W - 1, Math.floor((x + 0.5) * z))]; if (v < 0) continue; const l = lum(d.pal[v - 1] || '#888888'); P.put(x0 + x, y0 + y, l < 0.1 ? 4 : l < 0.45 ? 3 : 2); } return P;
}
/* words that glow, and above them a small picture before the moon */
function lanWords(txt, sign) {
  const P = lanPad(31), l = pxPlain(txt || '').split(/\s+/).filter(Boolean).slice(0, 12); P.m.fill(3); while (l.length > 4) { let b = 0, w = 1e9; for (let i = 0; i + 1 < l.length; i++) { const v = pxLine(l[i] + ' ' + l[i + 1], 1).w; if (v < w) { w = v; b = i; } } l.splice(b, 2, l[b] + ' ' + l[b + 1]); } const line = (s, z) => { let q = pxLine(s, z, 1); while (q.w > 36 && s.length > 1) { s = s.slice(0, -1); q = pxLine(s, z, 1); } return Object.assign(q, {z}); }, E = sign && sign !== 'none' && PXP[sign] ? PXP[sign][2].replace(/^\d+:/, '').split('/') : null, big = l.map(s => pxLine(s, 2, 1).w <= 36 ? 2 : 1); let ez = E ? Math.max(1, Math.floor((l.length > 2 ? 12 : l.length ? 20 : 24) / Math.max(E.length, E[0].length))) : 0, rows, hs, eh, all;
  /* what is too high for the window gets smaller: first the picture, then the words */
  let R = 0, gap = 3, sig = E; for (;;) { rows = l.map((s, i) => line(s, big[i])); hs = rows.map(q => q.up + 5 * q.z + q.dn); eh = sig ? sig.length * ez : 0; R = sig ? Math.hypot(eh, sig[0].length * ez) / 2 + 2.4 : 0; all = 2 * R + (sig && rows.length ? 3 : 0) + hs.reduce((a, b) => a + b, 0) + gap * Math.max(0, rows.length - 1); if (all <= 49) break; if (ez > 1) ez--; else if (big.includes(2)) big.fill(1); else if (gap > 1) gap--; else if (sig) sig = null; else break; } let y = Math.round(35.5 - all / 2);
  if (sig) { const x0 = Math.round(22 - sig[0].length * ez / 2), y0 = Math.round(y + R - eh / 2); P.disc(22, y0 + eh / 2, R, 0); sig.forEach((r, j) => [...r].forEach((v, i) => { if (v === '1') P.box(x0 + i * ez, y0 + j * ez, ez, ez, 4); })); y = Math.ceil(y0 + eh / 2 + R) + 3; }
  rows.forEach((q, i) => { const x0 = Math.round(22 - q.w / 2); for (const [a, b] of q.l) P.put(x0 + a, y + q.up + b, 0); y += hs[i] + gap; }); for (let i = 0; i < 26; i++) { const a = 5 + Math.floor(34 * P.r(i, 1)), b = 9 + Math.floor(50 * P.r(i, 2)); let free = 1; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) if (P.get(a + u, b + v) !== 3) free = 0; if (free) { P.put(a, b, 1); if (i % 4 === 0) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.put(a + u, b + v, 1); } } return P;
}

/* ---- the measures ---- */
function lanDim(o) { const u = (LAN_SIZE[o.size] || LAN_SIZE.m)[1], g = o.g === undefined ? lanFit() : o.g, q = {u, g, PW:LAN_PX[0] * u, PH:LAN_PX[1] * u, light:Math.max(28, Math.min(72, +o.light || 38))}; q.e = q.PW / 2; q.ec = q.e + 0.35; q.G = q.e + LAN.m + 0.25; q.c = q.e + LAN.p; q.A = q.c * Math.sqrt(3); q.VI = -g - LAN.wi; q.VO = LAN.tm + g + LAN.wo; q.zs = lay02(LAN.zf + LAN.lip); q.zp = lay02(LAN.zf + LAN.mb + q.PH); q.zr = lay02(q.zp + LAN.ring); q.wh = q.zr - 0.4 - LAN.zf; q.Rm = q.A - 2; q.E = q.A + q.VO + (o.top === 'keep' ? 2.2 : 4.4); return q; }
const lanAt = A => (k, u, v) => { const f = (k * 60 - 90) * Math.PI / 180, c = Math.cos(f), s = Math.sin(f); return [c * (A + v) - s * u, s * (A + v) + c * u]; }, lanTan = 1 / Math.sqrt(3);
const lanHex = a => Array.from({length:6}, (_, i) => { const f = (i * 60 - 60) * Math.PI / 180, r = a / Math.cos(Math.PI / 6); return [r * Math.cos(f), r * Math.sin(f)]; }), lanCirc = (r, n = 96, x = 0, y = 0) => Array.from({length:n}, (_, i) => [x + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n)]);
/* a piece of a ring around the middle, from the angle a to b */
const lanArc = (r0, r1, a, b, n = 12) => [...Array.from({length:n + 1}, (_, i) => { const f = a + (b - a) * i / n; return [r1 * Math.cos(f), r1 * Math.sin(f)]; }), ...Array.from({length:n + 1}, (_, i) => { const f = b + (a - b) * i / n; return [r0 * Math.cos(f), r0 * Math.sin(f)]; })];
const lanBack = l => l.slice().reverse(), lanSlots = () => [0, 2, 4].map(k => (k * 60 - 60) * Math.PI / 180);
/* the outline of the post between side k and the next one; cut: how much of its outer face is taken away */
function lanPost(q, k, cut = 0) { const S_ = lanAt(q.A), {ec:e, G, g, c, VI} = q, vo = q.VO - cut, t = LAN.tm + g, uc = c + vo * lanTan, n = k + 1; return [S_(k, e, VI), S_(k, e, -g), S_(k, G, -g), S_(k, G, t), S_(k, e, t), S_(k, e, vo), S_(k, uc - 1.2, vo), S_(n, 1.2 - uc, vo), S_(n, -e, vo), S_(n, -e, t), S_(n, -G, t), S_(n, -G, -g), S_(n, -e, -g), S_(n, -e, VI), S_(k, c + VI * lanTan, VI)]; }
const lanPeg = q => { const r = q.A / Math.cos(Math.PI / 6) - 0.4; return Array.from({length:6}, (_, k) => { const f = (k * 60 - 60) * Math.PI / 180; return [r * Math.cos(f), r * Math.sin(f)]; }); };
/* the choices of a piece as a word, and back */
const lanQ = q => [q.u * 100, Math.round(q.g * 100), q.light].join(), lanUn = (s, top) => { const [u, g, light] = s.split(','), size = Object.keys(LAN_SIZE).find(k => Math.round(LAN_SIZE[k][1] * 100) === +u) || 'm'; return lanDim({size, g:g / 100, light, top}); };

/* base and posts */
PF_MADE.lanb = s => {
  const q = lanUn(s), S_ = lanAt(q.A), out = [], a0 = q.A + q.VO + 2.6, hole = Math.min(LAN.hole, q.light / 2 - 5), mid = lanBack(lanCirc(hole, 60)), floor = (e, add = [], isl = []) => [{outer:lanHex(a0 - e), holes:[mid, ...add]}, ...isl];
  /* the wordmark, cut into the underside between the hole and the edge */
  const hol = [], isl = []; if (WM) { const y = -(hole + a0) / 2, k = Math.min((a0 - hole - 9) / WM.H, 1.28 * a0 / WM.W); for (const g of mapGroups(WM.groups, ([a, b]) => [-(a - WM.W / 2) * k, y + (b - WM.H / 2) * k])) { hol.push(area(g.outer) > 0 ? lanBack(g.outer) : g.outer); for (const h of g.holes) isl.push({outer:area(h) < 0 ? lanBack(h) : h, holes:[]}); } }
  out.push([0, 0.2, 'a', floor(0.1, hol, isl)], [0.2, 0.4, 'a', floor(0, hol, isl)], [0.4, LAN.zf, 'a', floor(0)]);
  const slot = k => [S_(k, -q.G, -q.g), S_(k, -q.G, LAN.tm + q.g), S_(k, q.G, LAN.tm + q.g), S_(k, q.G, -q.g)], cwOf = l => area(l) > 0 ? lanBack(l) : l; out.push([LAN.zf, q.zs, 'a', [{outer:lanHex(q.A + q.VO + 1.4), holes:[lanBack(lanHex(q.A + q.VI)), ...[0, 1, 2, 3, 4, 5].map(k => cwOf(slot(k)))]}]]);
  /* the posts in courses of stone */
  const six = cut => [0, 1, 2, 3, 4, 5].map(k => ({outer:lanPost(q, k, cut), holes:[]})), h = lay02(6 * q.u); let z = q.zs; while (z < q.zp - 1e-6) { const b = q.zp - z < h * 1.4 ? q.zp : lay02(z + h - 0.6); out.push([z, b, 'a', six(0)]); z = b; if (z < q.zp - 1e-6) { out.push([z, lay02(z + 0.4), 'a', six(0.5)], [lay02(z + 0.4), lay02(z + 0.6), 'a', six(0.25)]); z = lay02(z + 0.6); } }
  for (const [x, y] of lanPeg(q)) out.push([q.zp, lay02(q.zp + 3), 'a', [{outer:lanCirc(1.7, 28, x, y), holes:[]}]], [lay02(q.zp + 3), lay02(q.zp + 3.4), 'a', [{outer:lanCirc(1.35, 28, x, y), holes:[]}]]);
  /* two arcs hold the light, the gaps are for two fingers */
  const r = q.light / 2 + 0.4, w = 9 / r; for (const f of [0, Math.PI]) out.push([LAN.zf, lay02(LAN.zf + 4), 'a', [{outer:lanArc(r, r + 1.6, f + w - Math.PI / 2, f + Math.PI / 2 - w, 28), holes:[]}]]); return out;
};
/* the ring with its three hooks: pillars whose heads grow at 45 degrees */
PF_MADE.lanr = s => {
  const q = lanUn(s), S_ = lanAt(q.A), {ec:e, G, g, c} = q, t = LAN.tm + g, o = []; for (let k = 0; k < 6; k++) { const n = k + 1, uc = c + q.VO * lanTan; o.push(S_(k, G, -g), S_(k, G, t), S_(k, e, t), S_(k, e, q.VO), S_(k, uc - 1.2, q.VO), S_(n, 1.2 - uc, q.VO), S_(n, -e, q.VO), S_(n, -e, t), S_(n, -G, t), S_(n, -G, -g)); }
  const h = LAN.ring, out = [[0, h, 'a', [{outer:o, holes:[lanBack(lanCirc(q.A - 6.6)), ...lanPeg(q).map(([x, y]) => lanBack(lanCirc(1.7 + g, 28, x, y)))]}]]], add = (a, b, w) => { for (const f of lanSlots()) out.push([lay02(a), lay02(b), 'a', [{outer:lanArc(q.Rm - w, q.Rm + w, f - 4 / q.Rm, f + 4 / q.Rm, 6), holes:[]}]]); }; add(h, h + 2.4, 1.5); for (let i = 0; i < 10; i++) add(h + 2.4 + i * 0.2, h + 2.6 + i * 0.2, 1.7 + i * 0.2); add(h + 4.4, h + 5.2, 3.5); return out;
};
/* the openings in the roof for the hooks: wide where the head goes in, narrow where it holds. w: how much wider, for the room above them */
function lanKey(q, f, w = 0, full = 0) { const R = q.Rm, d = 9.6 / R, a = (4.4 + w) / R, st = (4.25 + w) / R, n = full ? 3.9 + w : 1.75, W = 3.9 + w, P = (r, t) => [r * Math.cos(t), r * Math.sin(t)], arc = (r, t0, t1, m = 6) => Array.from({length:m + 1}, (_, i) => P(r, t0 + (t1 - t0) * i / m)); return full ? lanArc(R - W, R + W, f - d - a, f + st, 14) : [...arc(R + W, f - d - a, f - d + a), ...arc(R + n, f - d + a + 0.002, f + st), ...arc(R - n, f + st, f - d + a + 0.002), ...arc(R - W, f - d + a, f - d - a)]; }
/* the pointed roof: courses of shingles outside, a slope of 45 degrees inside */
PF_MADE.lant = s => {
  const q = lanUn(s), star = +s.split(',')[3], out = [], hc = LAN.hc, n = Math.ceil((q.E - 9) / hc), zt = lay02(n * hc), tile = 4 * q.u, S_ = lanAt(0);
  /* one side of a course as [u, v]: every second shingle stands a little further out */
  const side = i => { const a = q.E - i * hc, L = a * lanTan, l = [[-L, a]], m = Math.floor((L - 3) / tile); if (m >= 1) for (let j = -m; j < m; j++) if ((j + i + 1000) % 2 === 0) l.push([j * tile, a], [j * tile, a + 0.7], [(j + 1) * tile, a + 0.7], [(j + 1) * tile, a]); return l; }, sides = Array.from({length:n + 1}, (_, i) => side(i)), ring = i => [0, 1, 2, 3, 4, 5].flatMap(k => sides[i].map(([u, v]) => S_(k, u, v)));
  const holes = [lanBack(lanCirc(q.A - 7.6)), ...lanSlots().map(f => lanBack(lanKey(q, f)))]; out.push([0, hc, 'r', [{outer:ring(0), holes}]]);
  /* small openings: two in every side, further up one */
  const cuts = i => !star ? [] : i > 4 && i < 8 ? [-5.5 * q.u, 5.5 * q.u] : i > 10 && i < 14 ? [0] : [], wide = 2 * q.u;
  for (let z = hc; z < zt - 1e-6; z = lay02(z + 0.4)) { const i = Math.floor(z / hc + 1e-6), b = q.E - z - LAN.w0 - 0.2, C = cuts(i); if (b < 6.6 || z > zt - 1.61) { out.push([z, lay02(z + 0.4), 'r', [{outer:ring(i), holes:[]}]]); continue; } if (!C.length) { out.push([z, lay02(z + 0.4), 'r', [{outer:ring(i), holes:[lanBack(lanHex(b))]}]]); continue; }
    /* the ring in pieces between the openings */
    const line = [], a = q.E - i * hc; for (let k = 0; k < 6; k++) for (const x of C) line.push([k, x]); const pc = line.map(([k, x], j) => { const [k2, x2] = line[(j + 1) % line.length], O = [S_(k, x + wide, a)], I = []; if (k2 === k) { for (const [u, v] of sides[i]) if (u > x + wide && u < x2 - wide) O.push(S_(k, u, v)); I.push(S_(k, x2 - wide, b), S_(k, x + wide, b)); } else { for (const [u, v] of sides[i]) if (u > x + wide) O.push(S_(k, u, v)); for (const [u, v] of sides[i]) if (u < x2 - wide) O.push(S_(k2, u, v)); I.push(S_(k2, x2 - wide, b), S_(k2, -b * lanTan, b), S_(k, x + wide, b)); } O.push(S_(k2, x2 - wide, a)); return {outer:lanClean([...O, ...I]), holes:[]}; }); out.push([z, lay02(z + 0.4), 'r', pc]); }
  /* the block that holds the handle */
  const w = (LAN.sw + 0.24) / 2, l = 3.5 * q.u + 0.15, cut = [[-l, -w], [-l, w], [l, w], [l, -w]]; for (const x of out) if (x[0] >= zt - 0.61) x[3][0].holes.push(cut.map(p => p)); out.push([zt, lay02(zt + 5.4), 'r', [{outer:lanHex(8), holes:[cut]}]], [lay02(zt + 5.4), lay02(zt + 6.4), 'r', [{outer:lanHex(7.2), holes:[cut]}]]); return out;
};
/* points that lie on a straight line or on each other are left out */
function lanClean(l) { const o = []; for (const p of l) { const q = o[o.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01) o.push(p); } while (o.length > 3 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 0.01) o.pop(); return o; }
/* battlements: a court for a mini, a walk around it that hides the hooks, and a wall with teeth */
PF_MADE.lank = s => {
  const q = lanUn(s, 'keep'), S_ = lanAt(0), E = q.E, L = E * lanTan, low = 5.6, top = 6.8, court = lanBack(lanCirc(q.A - 7.8, 12)), out = [[0, LAN.zf, 'r', [{outer:lanHex(E), holes:lanSlots().map(f => lanBack(lanKey(q, f)))}]], [LAN.zf, 2.4, 'r', [{outer:lanHex(E), holes:[court, ...lanSlots().map(f => lanBack(lanKey(q, f)))]}]], [2.4, low, 'r', [{outer:lanHex(E), holes:[court, ...lanSlots().map(f => lanBack(lanKey(q, f, 0.2, 1)))]}]], [low, top, 'r', [{outer:lanHex(E), holes:[court]}]], [top, lay02(top + 3.6), 'r', [{outer:lanHex(E), holes:[lanBack(lanHex(E - 2.6))]}]]], z = lay02(top + 3.6), zt = lay02(z + 4.4), i = E - 2.6, list = [];
  const c = 5 * q.u; for (let k = 0; k < 6; k++) { const n = k + 1, li = i * lanTan; list.push({outer:[S_(k, L - c, E), S_(k, L, E), S_(n, -L + c, E), S_(n, -L + c, i), S_(k, li, i), S_(k, L - c, i)], holes:[]}); const room = 2 * (L - c), w = 5 * q.u, m = Math.max(1, Math.round((room / w - 1) / 2)), gap = (room - m * w) / (m + 1); for (let j = 0; j < m; j++) { const a = -L + c + gap + j * (w + gap); list.push({outer:[S_(k, a, i), S_(k, a, E), S_(k, a + w, E), S_(k, a + w, i)].reverse(), holes:[]}); } } for (const g of list) if (area(g.outer) < 0) g.outer.reverse(); out.push([z, zt, 'r', list]); return out;
};
/* the handle: a ring of pixels on a foot */
const LAN_HOOK = (() => { const W = 21, H = 28, m = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - 10, y - 10); if (d < 10.4 && d > 6.7 || y > 17 && x > 6 && x < 14 || y > 16 && y < 20 && x > 4 && x < 16) m[y * W + x] = 1; } return {W, H, m}; })();
PF_MADE.lanh = s => { const u = lanUn(s).u, {W, H, m} = LAN_HOOK; return [[0, LAN.sw, 'r', mapGroups(trace(m, W, H, 0.02), ([a, b]) => [(a - W / 2) * u, b * u])]]; };
/* a window, lying on its smooth inner face. q: 100 u|heights|frame|scene */
PF_MADE.lanw = s => {
  const [u_, hk, fr, sc] = s.split('|'), u = u_ / 100, H = LAN_HIGH[hk] || LAN_HIGH.c, m = lanMap(sc, fr), [W, D] = LAN_PX, w = W + 2, d = D + 2, high = new Float32Array(w * d).fill(LAN.tm); for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) high[(y + 1) * w + x + 1] = H[m[y * W + x]]; for (let x = 0; x < W; x++) high[x + 1] = H[4];
  const X = a => a <= 1 ? a * LAN.m : a <= W + 1 ? LAN.m + (a - 1) * u : LAN.m + W * u + (a - W - 1) * LAN.m, Y = b => b <= 1 ? b * LAN.mb : b <= D + 1 ? LAN.mb + (b - 1) * u : LAN.mb + D * u + (b - D - 1) * LAN.mt, cut = [...new Set([...H, LAN.tm])].sort((a, b) => a - b), out = [];
  cut.forEach((b, i) => { const k = Uint8Array.from(high, v => v > b - 0.01 ? 1 : 0), l = H.findIndex(v => v > b - 0.01); out.push([i ? cut[i - 1] : 0, b, String(l < 0 ? 4 : l), mapGroups(trace(k, w, d, 0.02), ([a, c]) => [X(a), Y(c)])]); }); return out;
};

/* ---- the pieces ---- */
const lanCols = (o, L) => Object.assign({a:'#8c8c8c', r:'#8c2a26'}, Object.fromEntries((LAN_PAL[o.pal] || LAN_PAL.ember)[1].map((h, i) => [i, h])), (L || {}).cols || o.cols), lanHk = (o, one) => one ? 'w' : (LAN_PAL[o.pal] || LAN_PAL.ember)[2];
const lanSay = k => k === 'mini' ? 'A mini before the moon' : k === 'words' ? 'Your own words' : (LAN_SCENE[k] || LAN_SCENE.forest).n;
const lanScene = (o, k) => k === 'mini' ? ':' + lanPack(lanMini(o.who).m) : k === 'words' ? ':' + lanPack(lanWords(o.txt, o.sign).m) : k;
function lanWindow(o, k, C, one) { const u = LAN_SIZE[o.size][1], sc = lanScene(o, k), m = lanMap(sc, o.frame), [W, H] = LAN_PX, l = []; for (let y = 0; y < H + 2; y++) for (let x = 0; x < W + 2; x++) l.push(y > 0 && y <= H && x > 0 && x <= W ? m[(y - 1) * W + x - 1] : y ? 3 : 4); return pfMake(T('Window') + ': ' + T(lanSay(k)), 'lanw', [Math.round(u * 100), lanHk(o, one), o.frame, sc].join('|'), C, {one, pic:{W:W + 2, H:H + 2, l}}); }
/* how: {roof: how far it is lifted off, turn: its angle in rad, win: how far the windows are up, light 0: without the light} */
function lanParts(o, L, shown, how = {}) {
  const q = lanDim(o), C = lanCols(o, L), one = L.one || '', out = [], s = lanQ(q), S_ = lanAt(q.A), put = (key, n, d, at, x = 1) => out.push({key, n, d, at, q:x}), flat = (x, y, z, a = 0) => thAt([Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [x, y, z]), W = q.PW + 2 * LAN.m;
  if (o.k === 'win') { o.w.forEach((k, i) => put('win' + i, lanSay(k), lanWindow(o, k, C, one), flat((i % 3 - 1.5) * (W + 9) + 4.5, i < 3 ? 6 : -q.wh - 6, 0))); out.dim = q; return out; }
  const first = l => l[1] - l[0] > 1 || l[0] < 0.1; put('base', 'Base with six posts', pfMake(T('Base with six posts'), 'lanb', s, C, {one, raw:1, some:first}), flat(0, 0, 0)); o.w.forEach((k, i) => { const p = S_(i, -W / 2, 0), t = S_(i, 1 - W / 2, 0); put('win' + i, lanSay(k), lanWindow(o, k, C, one), thAt([t[0] - p[0], t[1] - p[1], 0], [0, 0, 1], [p[0], p[1], LAN.zf + (how.win || 0) * (how.each ? how.each(i) : 1)])); });
  put('ring', 'Ring with three hooks', pfMake(T('Ring with three hooks'), 'lanr', s, C, {one}), flat(0, 0, q.zp + (how.ring || 0))); const z = q.zr + (how.roof || 0), a = how.turn || 0; if (o.top === 'keep') put('roof', 'Battlements', pfMake(T('Battlements'), 'lank', s, C, {one}), flat(0, 0, z, a)); else { put('roof', 'Roof', pfMake(T('Roof'), 'lant', s + ',' + (o.star ? 1 : 0), C, {one, some:l => Math.abs(l[0] / LAN.hc - Math.round(l[0] / LAN.hc)) < 0.01 || l[1] - l[0] > 0.5}), flat(0, 0, z, a)); const n = Math.ceil((q.E - 9) / LAN.hc), zb = z + n * LAN.hc - 0.6 + 0.2 + (how.hook || 0); put('hook', 'Handle', pfMake(T('Handle'), 'lanh', s, C, {one}), thAt([Math.cos(a), Math.sin(a), 0], [0, 0, 1], [-Math.sin(a) * LAN.sw / 2, Math.cos(a) * LAN.sw / 2, zb])); }
  out.dim = q; return out;
}
/* for a test: a short post with its two grooves, a strip in five heights, a piece of the ring with one hook, and a piece of the roof with its opening */
function lanTry(L) {
  const q = lanDim({size:'m', light:38}), hex = (L.one || '#8c8c8c').toLowerCase(), one = L.one ? {one:L.one} : {}, [px, py] = lanPeg(q)[0], mv = g => ({outer:g.outer.map(([x, y]) => [x - px, y - py]), holes:(g.holes || []).map(h => h.map(([x, y]) => [x - px, y - py]))}), foot = lanCirc(13, 64, px, py), arc = (a, b, w) => lanArc(q.Rm - w, q.Rm + w, f - a / q.Rm, f + b / q.Rm, 18), f = lanSlots()[0], H = LAN_HIGH.w, w = 5.6, strip = i => [[LAN.m + (4 - i) * w, 0], [LAN.m + 5 * w, 0], [LAN.m + 5 * w, 26], [LAN.m + (4 - i) * w, 26]], wide = 2 * LAN.m + 5 * w;
  const step = [[0, H[0], [{outer:[[0, 0], [wide, 0], [wide, 26], [0, 26]], holes:[]}]], [H[0], H[1], [{outer:[[0, 0], [LAN.m, 0], [LAN.m, 26], [0, 26]], holes:[]}, {outer:[[LAN.m + w, 0], [wide, 0], [wide, 26], [LAN.m + w, 26]], holes:[]}]], [H[1], H[2], [{outer:[[0, 0], [LAN.m, 0], [LAN.m, 26], [0, 26]], holes:[]}, {outer:[[LAN.m + 2 * w, 0], [wide, 0], [wide, 26], [LAN.m + 2 * w, 26]], holes:[]}]], [H[2], LAN.tm, [{outer:[[0, 0], [LAN.m, 0], [LAN.m, 26], [0, 26]], holes:[]}, {outer:[[LAN.m + 3 * w, 0], [wide, 0], [wide, 26], [LAN.m + 3 * w, 26]], holes:[]}]], [LAN.tm, H[3], [{outer:[[LAN.m + 3 * w, 0], [LAN.m + 5 * w, 0], [LAN.m + 5 * w, 26], [LAN.m + 3 * w, 26]], holes:[]}]], [H[3], H[4], [{outer:[[LAN.m + 4 * w, 0], [LAN.m + 5 * w, 0], [LAN.m + 5 * w, 26], [LAN.m + 4 * w, 26]], holes:[]}]]];
  const doc = (n, l) => pfDoc(T(n), l.map(([a, b, g]) => [lay02(a), lay02(b), hex, g]), one), hook = [[0, 3, [{outer:arc(12, 12, 6.4), holes:[]}]]], add = (a, b, r) => hook.push([a, b, [{outer:lanArc(q.Rm - r, q.Rm + r, f - 4 / q.Rm, f + 4 / q.Rm, 6), holes:[]}]]); add(3, 5.4, 1.5); for (let i = 0; i < 10; i++) add(5.4 + i * 0.2, 5.6 + i * 0.2, 1.7 + i * 0.2); add(7.4, 8.2, 3.5);
  return [['Post with two grooves', [[0, 2, [mv({outer:foot})]], [2, 24, [mv({outer:lanPost(q, 0)})]]]], ['Strip in five heights', step], ['Hook of the ring', hook], ['Opening of the roof', [[0, 2.4, [{outer:arc(20, 11, 7), holes:[lanBack(lanKey(q, f))]}]]]]].map(([n, l]) => ({n, d:doc(n, l)}));
}
