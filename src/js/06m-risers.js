/* ================= frames that lift tiles: hollow blocks 12 mm high with bricks, rock or boards on their sides. Half clips on top go into the pockets under the tile, or under the next frame;
   the same pockets take loose clips that hold a frame to the tile or the frame beside it =================
   S.rsR is the recipe: squares wide ~ squares deep ~ pattern (b, r, p) ~ where half clips stand ~ where loose clips go ~ number of the tile ~ seed ~ first square across ~ first square down.
   Both places are four lists of 0 and 1, one digit a square: above and below from the left, right and left from the top */
const RIS = {h:12, wall:2, cut:0.6, pad:3.2, rib:0.9, gap:0.1}, RIS_TEX = {b:'Bricks', r:'Rock', p:'Boards'};
const risTex = k => k === 'planks' ? 'p' : ['earth', 'grass', 'sand', 'snow', 'water', 'lava', 'rock'].includes(k) ? 'r' : 'b';
function risRead(r = S.rsR) {
  const p = String(r || '').split('~'), w = Math.max(1, Math.min(9, +p[0] || 1)), h = Math.max(1, Math.min(9, +p[1] || 1)), bits = q => { const l = String(q || '').split('.'); return [w, h, w, h].map((n, s) => Array.from({length:n}, (_, i) => (l[s] || '')[i] === '1')); }; return {w, h, tex:RIS_TEX[p[2]] ? p[2] : 'b', up:bits(p[3] === undefined ? '1.1.1.1' : p[3]), by:bits(p[4]), no:Math.max(0, Math.min(999, +p[5] || 0)), seed:+p[6] || 1, X:+p[7] || 0, Y:+p[8] || 0};
}
/* the sides as one walks round the frame, its inside on the left: how many squares, which square of the list, and from (along, inwards) to the table */
const risSides = t => { const W = t.w * SQ, H = t.h * SQ; return [[2, t.w, k => k, (u, v) => [u, v]], [1, t.h, k => t.h - 1 - k, (u, v) => [W - v, u]], [0, t.w, k => t.w - 1 - k, (u, v) => [W - u, H - v]], [3, t.h, k => k, (u, v) => [v, H - u]]]; };
/* is this pixel of a side cut in? c: along, r: up from the table, both in pixels; the pattern goes on from frame to frame */
function risCut(t, s, n, c, r) {
  if (c < 1 || c > n * SQP - 2) return false; const a = s === 2 ? t.X * SQP + c : s === 0 ? (t.X + t.w) * SQP - 1 - c : s === 1 ? (t.Y + t.h) * SQP - 1 - c : t.Y * SQP + c, seed = t.seed + 31 * (s + 1);
  if (t.tex === 'p') { if (r === 9) return true; if (r > 9) return a % 24 === 0; return a % 6 === 0 || a % 6 === 3 && (r === 1 || r === 7); } if (t.tex === 'r') { const [p, q, id] = topNear(a, r * 1.15, 7, seed); return q - p < 0.95 || id > 0.84 && p < 1.3; }
  const row = r >> 2, i = a + (row & 1 ? 6 : 0); if (r % 4 === 3) return true; return i % 12 === 0 && topRnd(Math.floor(i / 12), row, seed) > 0.22 || topRnd(a, r, seed + 5) < 0.014;
}
/* all pixels of the four sides, and how deep they are cut at a layer of 0.2 mm: the top of a cut slopes outwards, so that nothing hangs in the air */
const risMemo = new Map();
function risCuts(t) {
  const key = [t.w, t.h, t.tex, t.seed, t.X, t.Y, t.up.flat().map(Number).join(''), t.by.flat().map(Number).join('')].join(); let v = risMemo.get(key); if (v) return v; v = {}; for (const [s, n, at] of risSides(t)) { const N = n * SQP, g = v[s] = Array.from({length:RIS.h}, (_, r) => Uint8Array.from({length:N}, (_, c) => { const k = Math.floor(c / SQP); return r < 4 && (t.up[s][at(k)] || t.by[s][at(k)]) && Math.abs(c - k * SQP - 11.5) < 5 ? 0 : risCut(t, s, n, c, r) ? 1 : 0; })); void g; } if (risMemo.size > 60) risMemo.clear(); risMemo.set(key, v); return v;
}
const risDeep = (g, c, z) => { const r = Math.min(RIS.h - 1, Math.floor(z + 1e-6)); if (!g[r][c]) return 0; if (r === RIS.h - 1 || g[r + 1][c]) return RIS.cut; return Math.min(RIS.cut, Math.round((r + 1 - z) * 10) / 10); };
/* the outline between two heights */
function risOutline(t, z, low) {
  const G = risCuts(t), a = RIS.gap + (low ? 0.18 : 0), b = low ? 0.12 : 0, c0 = SQ / SQP, W = t.w * SQ, H = t.h * SQ, p = [], corner = [[a, a], [W - a, a], [W - a, H - a], [a, H - a]]; risSides(t).forEach(([s, n, at, to], i) => { p.push(corner[i]); const g = G[s], pock = k => z < POCK.h - 0.01 && (t.up[s][at(k)] || t.by[s][at(k)]); let was = 0; for (let c = 0; c < n * SQP; c++) { if (c % SQP === 12 && pock(Math.floor(c / SQP))) { const m = (Math.floor(c / SQP) + 0.5) * SQ; for (const [u, v] of [[-POCK.n - b, a], [-POCK.w - b, POCK.d + b], [POCK.w + b, POCK.d + b], [POCK.n + b, a]]) p.push(to(m + u, v)); } const d = risDeep(g, c, z); if (d !== was) { p.push(to(c * c0, a + was), to(c * c0, a + d)); was = d; } } if (was) p.push(to(n * SQ, a + was)); }); return p;
}
/* the empty rooms inside, between walls and ribs, without what holds the pockets and the half clips */
function risRooms(t, z) {
  const cut = n => { const k = Math.ceil(n / 2); return Array.from({length:k + 1}, (_, i) => Math.round(i * n / k)); }, xs = cut(t.w), ys = cut(t.h), W = t.w * SQ, H = t.h * SQ, w = RIS.gap + RIS.wall, r = RIS.rib / 2, out = [], reach = POCK.d - 0.05, up = +(RIS.h - Math.ceil((reach - w) / 0.2) * 0.2).toFixed(1), deep = z < up - 0.01 ? 0 : Math.min(reach, w + 0.2 * (Math.round((z - up) / 0.2) + 1)), S_ = new Map(risSides(t).map(q => [q[0], q]));
  /* what stands in the way on one side between a and b (along the side): [from, to, how far in] */
  const bumps = (s, a, b) => { const [, n, at] = S_.get(s), l = []; for (let k = 0; k < n; k++) { const m = (k + 0.5) * SQ; if (m < a || m > b) continue; const top = t.up[s][at(k)], any = top || t.by[s][at(k)]; let q = 0, d = 0; if (any && z < RIS.pad - 0.01) { q = POCK.w + 0.9; d = POCK.d + 0.9 + RIS.gap; } else if (top && deep) { q = POCK.w + 0.3; d = deep; } if (d) l.push([m - q, m + q, d]); } return l; };
  for (let j = 1; j < ys.length; j++) for (let i = 1; i < xs.length; i++) { const x0 = i > 1 ? xs[i - 1] * SQ + r : w, x1 = i < xs.length - 1 ? xs[i] * SQ - r : W - w, y0 = j > 1 ? ys[j - 1] * SQ + r : w, y1 = j < ys.length - 1 ? ys[j] * SQ - r : H - w, p = [[x0, y0]]; const put = (s, a, b) => { const to = S_.get(s)[3]; for (const [u, v, d] of bumps(s, a, b)) p.push(to(u, w), to(u, d), to(v, d), to(v, w)); };
    if (j === 1) put(2, x0, x1); p.push([x1, y0]); if (i === xs.length - 1) put(1, y0, y1); p.push([x1, y1]); if (j === ys.length - 1) put(0, W - x1, W - x0); p.push([x0, y1]); if (i === 1) put(3, H - y1, H - y0); out.push(p); } return out;
}
function buildRiser(G, P) {
  const t = P.rs, b = [], cl = S.clear === undefined ? 0.15 : S.clear, zs = new Set([0, 0.4, POCK.h, RIS.pad, RIS.h]); for (let r = 0; r < RIS.h; r++) for (const q of [0, 0.6, 0.8]) zs.add(+(r + q).toFixed(1)); if (t.up.flat().some(Boolean)) for (let z = RIS.h - 4.2; z < RIS.h; z += 0.2) zs.add(+z.toFixed(1)); const l = [...zs].sort((p, q) => p - q);
  let run = null; const flush = z => { if (run) b.push(extrude([{outer:run.o, holes:run.h}], run.z, z)); }; for (let i = 1; i < l.length; i++) { const z = l[i - 1], o = risOutline(t, z, z < 0.39), h = risRooms(t, z), key = JSON.stringify([o, h]); if (run && run.key === key) continue; flush(z); run = {o, h, z, key}; } flush(RIS.h);
  for (const [s, n, at, to] of risSides(t)) for (let k = 0; k < n; k++) if (t.up[s][at(k)]) { const m = (k + 0.5) * SQ, half = a => { const q = clipOutline(0, 0, a, cl), w = q[1][0], d = -q[1][1], e = q[2][0], f = RIS.gap + RIS.cut + a, x = e + (w - e) * f / d; return [to(m - x, f), to(m + x, f), to(m + w, d), to(m - w, d)]; }; b.push(extrude([{outer:half(0), holes:[]}], RIS.h, RIS.h + CLIP.h - 0.4), extrude([{outer:half(0.2), holes:[]}], RIS.h + CLIP.h - 0.4, RIS.h + CLIP.h)); }
  if (t.no) { const g = [...String(t.no)], cols = g.length * 4 - 1, m = new Uint8Array(cols * 5); g.forEach((d, i) => { for (let q = 0; q < 15; q++) if (DIGIT[+d][q] === '1') m[Math.floor(q / 3) * cols + i * 4 + q % 3] = 1; }); find: for (const [s, n, at, to] of risSides(t)) for (let k = 0; k < n; k++) if (t.up[s][at(k)] || t.by[s][at(k)]) { const u = 0.86, x = (k + 0.5) * SQ - cols * u / 2, y = (RIS.gap + RIS.wall + POCK.d + 0.9 + RIS.gap - 5 * u) / 2; b.push(extrude(mapGroups(trace(m, cols, 5, 0.02), p => to(x + p[0] * u, y + p[1] * u)), RIS.pad, RIS.pad + 0.6)); break find; } }
  return {P, parts:[{role:'figure', ci:S.slab, bodies:b}], warn:[]};
}
/* only what one sees of a frame that stands in a map, its middle at 0, 0: [[colour, triangles], [darker colour, triangles]] */
function risShell(t, hex) {
  const G = risCuts(t), A = [], B = [], c0 = SQ / SQP, W = t.w * SQ, H = t.h * SQ, g = RIS.gap; for (const [s, n, , to] of risSides(t)) { const N = n * SQP, q = (l, u0, v0, z0, u1, v1, z1, u2, v2, z2, u3, v3, z3) => { const p = [[u0, v0, z0], [u1, v1, z1], [u2, v2, z2], [u3, v3, z3]].map(([u, v, z]) => { const [x, y] = to(u, v); return [x - W / 2, y - H / 2, z]; }); for (const i of [0, 1, 2, 0, 2, 3]) l.push(...p[i]); };
    for (let r = 0; r < RIS.h; r++) for (let c = 0; c < N;) { let e = c; const v = G[s][r][c]; while (e < N && G[s][r][e] === v) e++; const u0 = c * c0 + (c ? 0 : g), u1 = e * c0 - (e < N ? 0 : g), d = g + (v ? RIS.cut : 0), l = v ? B : A; q(l, u0, d, r, u1, d, r, u1, d, r + 1, u0, d, r + 1); if (v) { q(B, u0, g, r, u0, d, r, u0, d, r + 1, u0, g, r + 1); q(B, u1, d, r, u1, g, r, u1, g, r + 1, u1, d, r + 1); q(A, u0, g, r, u1, g, r, u1, d, r, u0, d, r); } c = e; } }
  { const x = W / 2 - g - RIS.cut - 0.06, y = H / 2 - g - RIS.cut - 0.06, h = RIS.h - 0.02, P = [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0], [-x, -y, h], [x, -y, h], [x, y, h], [-x, y, h]]; for (const [a, b, c, d] of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]]) for (const i of [a, b, c, a, c, d]) B.push(...P[i]); }      // a closed box behind it, so that its shadow has no holes
  return [[hex, [new Float32Array(A)]], [toHex(rgbOf(hex).map(v => lum(hex) < 0.12 ? Math.round(v + 34) : Math.round(v * 0.52))), [new Float32Array(B)]]];
}
function risParams(P) {
  const t = P.rs = risRead(), z = RIS.h + (t.up.flat().some(Boolean) ? CLIP.h : 0), w = t.w * SQ, h = t.h * SQ; Object.assign(P, {cell:SQ / SQP, T:RIS.h, backD:0, ft:z, figW:w, figH:h, tabCx:w / 2, raiseTop:z, rN:0, nSunk:0, sinkD:0, hull:[[0, 0], [w, 0], [w, h], [0, h]]}); for (const k of Object.keys(P.tops)) P.tops[k] = z; return P;
}
Object.assign(KINDS, {riser:'Frame'}); Object.assign(FLAT, {riser:1}); Object.assign(OWN0, {rsR:''}); Object.assign(S, {rsR:''}); SCEN_C.h = ['Frames', '#8a8a8a'];
/* the drawing that stands for a frame is its look from above. o: {w, h, tex, up, by, no, seed, X, Y, hex, play, name, map: seed of the map} */
function risDoc(o) {
  const W = o.w * SQP, H = o.h * SQP, f = new Uint8Array(W * H), box = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) f[j * W + i] = 1; }, bits = l => l.map(q => q.map(v => v ? 1 : 0).join('')).join('.'); box(0, 0, W, 2); box(0, H - 2, W, 2); box(0, 0, 2, H); box(W - 2, 0, 2, H); for (const [n, d] of [[o.w, 0], [o.h, 1]]) { const k = Math.ceil(n / 2); for (let i = 1; i < k; i++) { const at = Math.round(i * n / k) * SQP; if (d) box(0, at, W, 1); else box(at, 0, 1, H); } }
  o.up.forEach((q, s) => q.forEach((v, i) => { if (!v && !o.by[s][i]) return; const m = i * SQP + 7, n = v ? 6 : 5; if (s === 0) box(m, 0, 10, n); else if (s === 2) box(m, H - n, 10, n); else if (s === 1) box(W - n, m, n, 10); else box(0, m, n, 10); }));
  return {id:newId(), name:o.name || T('Frame'), W, H, cls:'medium', pal:[(o.hex || '#8a8a8a').toLowerCase()], f, b:null, s:{kind:'riser', rsR:[o.w, o.h, o.tex, bits(o.up), bits(o.by), o.no || 0, o.seed || 1, o.X || 0, o.Y || 0].join('~'), clear:o.play || 0.15, tokNo:0, wm:false, hMed:REF_H, size:'medium', baseD:25, factor:1, ...(o.map ? {bsMap:o.map} : {})}, t:Date.now(), u:Date.now()};
}
