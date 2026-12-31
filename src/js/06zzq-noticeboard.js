/* ================= the tavern's notice board: planks for the wall =================
   A sign with the name of the tavern, and one panel for every three quests. The cards hang on pins: a square stud on the back of a small picture goes through the card into a hole of the plank (the joint of the kit cards). Splints behind the seams hold the panels together.
   Everything is a flat piece (kind `panel`) in pixels of TVB.u mm, TVB.W wide. A pocket for the finished quests hangs on a pin like a card. */
const TVB = {u:1.2, W:175, sign:42, row:88, t:2.4, r:0.8, slot:58, top:11, hole:10, stud:4, card:[63, 88], up:7, splint:[14, 34, 1.2]};
const TVB_PIN = {skull:'Skull', d20:'d20', heart:'Heart', blackstar:'Star', gem:'Gem', mushroom:'Mushroom', moon:'Moon', fire:'Flame', leaf:'Leaf', paw:'Paw'}, TVB_PCOL = {skull:'#f4f4f0', d20:'#c0262d', heart:'#c0262d', blackstar:'#f2b632', gem:'#4a90d9', mushroom:'#c0262d', moon:'#f2b632', fire:'#f56425', leaf:'#3fa34a', paw:'#f4f4f0'};
const tvCols = o => ({k:'#111111', w:o.wood || '#7a4a28', y:o.ink || '#f2b632', c:o.ink || '#f2b632'});
/* planks between the rows y0 and y1: grain, knots and a pair of nails at every end; n: how many, plain: without knots */
function tvWood(A, y0, y1, n, seed, plain) {
  const r = tmRand(seed), W = A.W, H = y1 - y0, cut = Array.from({length:n + 1}, (_, i) => y0 + Math.round(H * i / n + (i && i < n ? (r() - 0.5) * 4 : 0))); for (let i = 0; i < n; i++) {
    const a = cut[i], b = cut[i + 1], l = Math.floor(r() * 3), e = Math.floor(r() * 3); for (let y = a; y < b; y++) for (let x = l; x < W - e; x++) { const edge = x === l || x === W - 1 - e || y === b - 1 || y === a && i === 0; A.put(x, y, edge ? 'k' : 'w', edge ? 0 : 3); } for (const [x, y] of [[l, a], [W - 1 - e, a], [l, b - 1], [W - 1 - e, b - 1]]) if (i === 0 && y === a || i === n - 1 && y === b - 1) A.put(x, y, '.');
    /* the grain: short lines that never touch each other */
    const row = []; for (let y = a + 3 + (i ? 0 : 1); y < b - 3; y += 2 + Math.floor(r() * 3)) row.push(y); for (const y of row) { let x = l + 4 + Math.floor(r() * 26); while (x < W - e - 12) { const w = 7 + Math.floor(r() * 26); for (let k = 0; k < w && x + k < W - e - 5; k++) A.put(x + k, y, 'k', 0); x += w + 14 + Math.floor(r() * 44); } }
    /* a knot now and then */
    if (!plain && r() < 0.75 && b - a > 13) { const X = l + 22 + Math.floor(r() * (W - 60)), Y = Math.round((a + b) / 2); ['..kkkk..', '.kwwwwk.', 'kwwkkwwk', 'kwkwwkwk', 'kwwkkwwk', '.kwwwwk.', '..kkkk..'].forEach((q, j) => [...q].forEach((v, k) => { if (v !== '.') A.put(X + k, Y - 3 + j, v, v === 'k' ? 0 : 3); })); for (let j = -5; j < 6; j++) for (const k of [-2, -1, 8, 9]) if (Math.abs(j) < 4 && A.get(X + k, Y + j) === 'k' && Y + j < b - 1) A.put(X + k, Y + j, 'w', 3); }
    for (const X of [l + 3, W - e - 5]) for (const Y of [a + 3, b - 5]) tvNail(A, X, Y);
  }
}
const tvNail = (A, X, Y) => { for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) A.put(X + i, Y + j, i < 0 || j < 0 || i > 1 || j > 1 ? 'k' : 'y', i < 0 || j < 0 || i > 1 || j > 1 ? 0 : 4); };
/* letters with a dark line around them */
function tvText(A, s, cx, y, z, tight) { const L = pxLine(s, z, tight), x0 = Math.round(cx - L.w / 2), l = L.l.map(([i, j]) => [x0 + i, y + j]), e = 2 + z; for (let j = y - L.up - e; j < y + 5 * z + L.dn + e; j++) for (let i = x0 - e - 1; i < x0 + L.w + e + 1; i++) { const v = A.get(i, j); if (v !== '.' && !(A.get(i, j - 1) === 'k' && A.get(x0 - e - 2, j) === 'k' && A.get(x0 + Math.ceil(L.w) + e + 2, j) === 'k')) A.put(i, j, 'w', 3); } for (const [x, Y] of l) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (A.get(x + i, Y + j) !== '.') A.put(x + i, Y + j, 'k', 0); for (const [x, Y] of l) A.put(x, Y, 'y', 4); return L; }
/* where the hole of a place lies, in pixels from the upper left corner of its panel */
const tvHole = i => [TVB.W / 2 + (i - 1) * TVB.slot, TVB.top];
/* square holes and pits in steps of TH.q from the lower left corner */
const tvSq = (H, X, Y, s = TVB.hole) => { const K = Math.round(TVB.u / TH.q); return [Math.round(X * K - s / 2), Math.round((H - Y) * K - s / 2), s, s].join(); };
/* the pits for the splints behind a seam, on the panel above it (up) and below it */
const tvPits = (H, up) => { const K = Math.round(TVB.u / TH.q), [w, h] = TVB.splint; return [32, TVB.W - 32].map(x => [Math.round((x - w / 2) * K), up ? 0 : (H - h / 2) * K, w * K, h / 2 * K].join()).join('~'); };
function tvSign(o) {
  const W = TVB.W, H = TVB.sign, A = thArt(W, H), name = pxPlain(o.inn) || T('Notice board'), sub = pxPlain(o.sub) || ''; tvWood(A, 0, H, 2, (o.seed || 3) * 7 + 1, 1);
  let z = 3, tight = 0; for (const [a, b] of [[3, 0], [2, 0], [2, 1], [1, 0]]) { z = a; tight = b; if (pxLine(name, z, tight).w <= W - 24) break; } const L = pxLine(name, z, tight), S_ = sub ? pxLine(sub, 1) : null, h = 5 * z + L.up + L.dn + (S_ ? 5 + 6 + S_.up : 0), y = Math.round((H - h) / 2) + L.up; tvText(A, name, W / 2, y, z, tight); if (S_) { const y2 = y + 5 * z + L.dn + 5 + S_.up, q = tvText(A, sub, W / 2, y2, 1); for (const s of [-1, 1]) for (let k = 0; k < 14; k++) { const x = Math.round(W / 2 + s * (q.w / 2 + 6 + k)) - (s < 0 ? 1 : 0); for (const j of [1, 2, 3]) if (A.get(x, y2 + j) !== '.') A.put(x, y2 + j, j === 2 ? 'y' : 'k', j === 2 ? 4 : 0); } }
  /* two eyes for a cord or for nails */
  for (const X of [18, W - 19]) ['.kkkkk.', 'kkyyykk', 'kykkkyk', 'kykkkyk', 'kykkkyk', 'kkyyykk', '.kkkkk.'].forEach((q, j) => [...q].forEach((v, k) => { if (v !== '.') A.put(X - 3 + k, 2 + j, v, v === 'k' ? 0 : 4); }));
  const C = tvCols(o); return thDoc((T('Notice board') + ' · ' + T('Name board')).slice(0, 60), A, 'panel', {u:TVB.u, t:TVB.t, r:TVB.r, p:tvPits(H, 1), c:[tvSq(H, 18.5, 5.5, 9), tvSq(H, W - 18.5, 5.5, 9)].join('~'), w:Math.round(H * TVB.u * 0.42)}, {cols:C, wm:true, one:o.one});
}
/* a panel with three places; i: its number from the top, n: how many there are */
function tvRow(o, i, n) {
  const W = TVB.W, H = TVB.row, A = thArt(W, H); tvWood(A, 0, H, 4, (o.seed || 3) * 13 + 5 * i + 2); for (let k = 0; k < 3; k++) { const [x, y] = tvHole(k), X = Math.floor(x), Y = Math.floor(y); ['.kkkkkkk.', 'kkyyyyykk', 'kyykkkyyk', 'kykkkkkyk', 'kykkkkkyk', 'kykkkkkyk', 'kyykkkyyk', 'kkyyyyykk', '.kkkkkkk.'].forEach((q, j) => [...q].forEach((v, a) => { if (v !== '.') A.put(X - 4 + a, Y - 4 + j, v, v === 'k' ? 0 : 4); })); }
  const C = tvCols(o), p = [tvPits(H, 0)]; if (i < n - 1) p.push(tvPits(H, 1)); return thDoc((T('Notice board') + ' · ' + T('Panel {0}', i + 1)).slice(0, 60), A, 'panel', {u:TVB.u, t:TVB.t, r:TVB.r, p:p.join('~'), c:[0, 1, 2].map(k => { const [x, y] = tvHole(k); return tvSq(H, Math.floor(x) + 0.5, Math.floor(y) + 0.5); }).join('~'), w:20}, {cols:C, wm:i === 0, one:o.one});
}
function tvSplint(o) { const [w, h, t] = TVB.splint, A = thArt(w, h); A.box(0, 0, w, h, 'k'); return thDoc(T('Notice board') + ' · ' + T('Splint'), A, 'panel', {u:TVB.u, t, r:0, f:+(0.09 + TH.f).toFixed(2), i:1}, {cols:{k:'#111111'}, one:o.one}); }
/* a pin: its picture lies on the plate of the printer, the stud points up */
function tvPin(k, o = {}) {
  const g = pxGlyphs(':' + PXP[k][LANG === 'tr' ? 1 : 0] + ':')[0], rows = []; for (let j = 0; j < PXH; j++) rows.push(Array.from({length:g.w}, (_, i) => g.m[j * g.w + i])); while (rows.length && !rows[0].some(Boolean)) rows.shift(); while (rows.length && !rows[rows.length - 1].some(Boolean)) rows.pop(); const w = g.w, h = rows.length, W = w + 4, H = h + 4, on = (x, y) => y >= 0 && x >= 0 && y < h && x < w && rows[y][x], A = thArt(W, H), B = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let near = 0; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (Math.abs(i) + Math.abs(j) < 4 && on(x - 2 + i, y - 2 + j)) near = 1; if (near) { A.put(W - 1 - x, y, 'k', 0); B[y * W + x] = on(x - 2, y - 2) ? 2 : 1; } }      // holes in the picture are filled
  const C = o.one ? null : (o.pin || {})[k] || TVB_PCOL[k], u = 1.2, s = TVB.stud, x0 = W * u / 2 - s / 2, y0 = H * u / 2 - s / 2, d = thDoc(T('Pin') + ': ' + T(TVB_PIN[k]), A, 'panel', {u, t:2.4, r:0, i:1, a:[r02(x0), r02(y0), s, s, r02(TVB.t + TVB.r)].join()}, {cols:{k:'#111111'}, one:o.one}); if (!o.one) { d.pal = ['#111111', C.toLowerCase()]; const b = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) b[y * W + x] = B[y * W + x]; d.b = b; } return d;
}
/* the pocket: a back with three walls, and a front that is pressed onto them */
const TVB_BOX = {w:64, h:58, deep:18, front:48, wall:2.4};
function tvBox(o) {
  const B = TVB_BOX, u = TVB.u, W = B.w, H = B.h, F = B.front, b = thArt(W, H), f = thArt(W, F), C = tvCols(o), w = W * u, wall = B.wall, e = 3; b.box(0, 0, W, H, 'k'); for (const [x, y] of [[0, 0], [1, 0], [0, 1]]) { b.put(x, y, '.'); b.put(W - 1 - x, y, '.'); }
  tvWood(f, 0, F, 3, (o.seed || 3) * 5 + 9, 1); const t = pxPlain(o.done) || (LANG === 'tr' ? 'Bitti' : 'Done'), z = pxLine(t, 2).w <= W - 12 ? 2 : 1; tvText(f, t, W / 2, Math.round(F / 2) - 5 * z / 2 | 0, z);
  const hF = F * u, side = hF - e, a = [[e, e, wall, side, B.deep], [w - e - wall, e, wall, side, B.deep], [e + wall, e, w - 2 * e - 2 * wall, wall, B.deep]], one = q => q.map(r02).join(), g = thRoom(TH.f), mid = wall / 2;
  return [thDoc(T('Notice board') + ' · ' + T('Pocket, back'), b, 'panel', {u, t:2.4, r:0, i:1, a:a.map(one).join('~'), c:tvSq(H, W / 2, 4.5)}, {cols:C, one:o.one}), thDoc(T('Notice board') + ' · ' + T('Pocket, front'), f, 'panel', {u, t:2.4, r:TVB.r, g:[[e + mid, e - 0.2, e + mid, hF, g], [w - e - mid, e - 0.2, w - e - mid, hF, g], [e, e + mid, w - e, e + mid, g]].map(one).join('~')}, {cols:C, one:o.one})];
}
/* all pieces, and where they stand. o: {inn, sub, rows, pins: how many of which, box, seed, wood, ink, one, done}. The board stands at y = 0 and looks towards −y */
function tvParts(o) {
  const u = TVB.u, n = o.rows || 2, W = TVB.W * u, l = [], hang = TVB.row * u, put = (key, n_, d, at, q = 1) => l.push({key, n:n_, d, at, q}), up = (x, z, y = 0) => thAt([1, 0, 0], [0, 0, 1], [x, y, z]); put('sign', 'Name board', tvSign(o), up(0, n * hang)); for (let i = 0; i < n; i++) put('row' + i, 'Panel', tvRow(o, i, n), up(0, (n - 1 - i) * hang));
  const s = tvSplint(o), [sw, sh] = TVB.splint; for (let i = 0; i < n; i++) for (const x of [32, TVB.W - 32]) put('splint' + i + x, 'Splint', s, up((x - sw / 2) * u, (n - i) * hang - sh / 2 * u, 0)); return l;
}
/* a place of the board in space: [x, z] of its hole */
const tvPlace = (o, i) => { const n = o.rows || 2, r = Math.floor(i / 3), [x, y] = tvHole(i % 3); return [(Math.floor(x) + 0.5) * TVB.u, (n - 1 - r) * TVB.row * TVB.u + (TVB.row - Math.floor(y) - 0.5) * TVB.u]; };
