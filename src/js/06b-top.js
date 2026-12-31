/* ================= the top of the base: pixel textures printed onto it in the mini's own colours, so no extra spool is needed =================
   a texture is a square grid of cells: 0 nothing, 1 and 2 the first and second colour at full height, 3 and 4 the same one layer high */
const TOPS = {plain:{n:'Plain'}, stone:{n:'Cobbles', a:'#8a8a8a'}, tiles:{n:'Dungeon floor', a:'#8a8a8a'}, planks:{n:'Planks', a:'#8a5a34'}, grass:{n:'Grass', a:'#4f8f3a', b:'#f2c230'}, lava:{n:'Lava', a:'base', b:'#f56425'}, sand:{n:'Sand', a:'#e3c27a'}, snow:{n:'Snow', a:'#f4f6f8'}, water:{n:'Water', a:'#3a78c2', b:'#f4f6f8'}, ring:{n:'Magic circle', a:'vivid'}};
Object.assign(S, {topK:'plain', topA:null, topB:null, topH:0.4});
const topHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const topRnd = (a, b, s) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function topNoise(x, y, s) { const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), r = (a, b) => topRnd(X + a, Y + b, s); return (r(0, 0) * (1 - u) + r(1, 0) * u) * (1 - v) + (r(0, 1) * (1 - u) + r(1, 1) * u) * v; }
/* the two nearest of a jittered grid of points: [distance 1, distance 2, which cell] */
function topNear(x, y, step, s) { const X = Math.floor(x / step), Y = Math.floor(y / step); let a = 1e9, b = 1e9, id = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const px = (X + i + 0.5 + (topRnd(X + i, Y + j, s) - 0.5) * 0.75) * step, py = (Y + j + 0.5 + (topRnd(X + i, Y + j, s + 7) - 0.5) * 0.75) * step, d = Math.hypot(px - x, py - y); if (d < a) { b = a; a = d; id = topRnd(X + i, Y + j, s + 13); } else if (d < b) b = d; } return [a, b, id]; }
const TOP_RUNES = ['010111010', '110010011', '101010101', '011110110', '111101000', '100111001', '010110011', '101111010'];
/* R: radius of the flat top in cells; keep(x, y): cells the figure stands on */
function topCells(kind, R, seed, keep) {
  const N = 2 * Math.ceil(R), v = new Uint8Array(N * N), m = N / 2, ring = R - 1.6, inner = ring - (R > 18 ? 6 : 5), glyphs = new Map();
  if (kind === 'ring') { const mid = (ring + inner) / 2, n = Math.max(6, Math.floor(2 * Math.PI * mid / 6.2)); for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2, gx = Math.round(m + mid * Math.cos(a) - 1.5), gy = Math.round(m + mid * Math.sin(a) - 1.5), g = TOP_RUNES[(k * 3 + seed) % TOP_RUNES.length]; for (let q = 0; q < 9; q++) if (g[q] === '1') glyphs.set((gy + (q / 3 | 0)) * N + gx + q % 3, 1); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x - m + 0.5, Y = y - m + 0.5, d = Math.hypot(X, Y); if (d + 0.62 > R || keep(X, Y)) continue; let c = 0;
    if (kind === 'stone') { const [a, b, id] = topNear(x, y, 6, seed); c = b - a > 1.05 ? (id < 0.2 ? 3 : 1) : 0; if (c === 1 && a > 1 && topRnd(x, y, seed) < 0.05) c = 3; }
    else if (kind === 'tiles') { const tx = Math.floor((x + (seed & 3)) / 7), ty = Math.floor((y + (seed >> 2 & 3)) / 7), i = (x + (seed & 3)) % 7, j = (y + (seed >> 2 & 3)) % 7, r = topRnd(tx, ty, seed); c = i === 6 || j === 6 ? 0 : 1; if (c && r < 0.22 && (i === j || i === j + 1 && topRnd(x, y, 3) < 0.45)) c = 0; if (c && r > 0.8 && i + j < 2) c = 0; if (c && r > 0.42 && r < 0.6) c = 3; }
    else if (kind === 'planks') { const row = Math.floor(y / 5), j = y % 5, off = Math.floor(topRnd(row, 1, seed) * 17), i = (x + off) % 17, p = Math.floor((x + off) / 17); c = j === 4 || i === 16 ? 0 : 1; if (c && (i === 1 || i === 14) && j === 1) c = 3; if (c && (j === 2) && i > 3 && i < 13 && topRnd(p, row, seed + 5) < 0.6 && topNoise(x / 3.2, row, seed) > 0.52) c = 3; }
    else if (kind === 'grass') { const n = topNoise(x / 4.6, y / 4.6, seed), r = topRnd(x, y, seed), up = topRnd(x, y + 1, seed); c = n > 0.34 ? 3 : 0; if (r < 0.2 * (0.6 + n) || up < 0.1) c = 1; if (topRnd(x >> 1, y >> 1, seed + 21) < 0.028) c = 2; }
    else if (kind === 'lava') { const [a, b, id] = topNear(x, y, 7.5, seed); c = b - a > 1.7 ? 1 : 4; if (c === 1 && id < 0.12) c = 4; void a; }
    else if (kind === 'sand') { const w = Math.sin((y + 1.7 * Math.sin(x / 5.2 + seed % 7) + 1.1 * topNoise(x / 6, y / 6, seed)) * 1.25); c = w > 0.05 ? 1 : 3; }
    else if (kind === 'snow') { const n = topNoise(x / 5, y / 5, seed) * 0.65 + topNoise(x / 2.4, y / 2.4, seed + 3) * 0.35; c = n > 0.47 ? 1 : 3; }
    else if (kind === 'water') { const row = Math.floor(y / 4), j = y % 4, i = (x + row * 5 + Math.floor(topRnd(row, 2, seed) * 6)) % 11; c = 3; if (j === 1 && i > 1 && i < 6 || j === 2 && (i === 1 || i === 6)) c = topRnd(Math.floor((x + row * 5) / 11), row, seed) < 0.42 ? 2 : 1; }
    else if (TOPS[kind] && TOPS[kind].f) c = hrField(TOPS[kind].f, X, Y, 2 * R, 2 * R) ? 1 : 0;
    else if (kind === 'ring') { c = Math.abs(d - ring) < 0.62 || Math.abs(d - inner) < 0.55 ? 1 : glyphs.has(y * N + x) && d < ring - 0.9 && d > inner + 0.8 ? 1 : 0; }
    v[y * N + x] = c; }
  return {N, v};
}
const topVivid = h => { const c = rgbOf(h).map(x => x / 255), M = Math.max(...c), m = Math.min(...c); return (M - m) * (0.4 + 0.6 * M); };
/* the palette colour a texture takes when none is chosen: the closest one to what it shows, never the base's own */
function topCol(slot) {
  const own = slot === 'a' ? S.topA : S.topB, i = own ? S.colors.findIndex(h => h.toLowerCase() === own.toLowerCase()) : -1; if (i >= 0) return i; const want = (TOPS[S.topK] || {})[slot]; if (!want || want === 'base') return S.baseC;
  const G = S.grid, l = S.colors.map((h, k) => k).filter(k => k !== S.baseC && (G.frontCount[k] || G.backCount && G.backCount[k])); if (!l.length) return S.baseC; if (want === 'vivid') return l.reduce((a, k) => topVivid(S.colors[k]) > topVivid(S.colors[a]) ? k : a, l[0]);
  const a = slot === 'b' && l.length > 1 ? l.filter(k => k !== topCol('a')) : l; return a.reduce((p, k) => hexDist(S.colors[k], want) < hexDist(S.colors[p], want) ? k : p, a[0]);
}
function topPlan(P) {                               // {N, v, c (mm per cell)} or null
  if (!S.topK || S.topK === 'plain' || !TOPS[S.topK] || P.bd) return null; const nm = namePlan(P), c = Math.max(0.8, Math.min(1.3, P.cell)), kx = Math.max(P.extent, P.slot.w) / 2 + 0.45, ky = P.ft / 2 + 0.45;
  return {c, ...topCells(S.topK, (P.rt - 0.1) / c, topHash(S.name || ''), (x, y) => Math.abs(x) * c - c / 2 < kx && Math.abs(y) * c - c / 2 < ky || nm && !nm.bad && nameHit(nm, x * c, -y * c, c * 0.6) || P.cps && P.cps.some(q => Math.abs(x * c - q.cx) < q.w / 2 + c / 2 + 0.45 && Math.abs(-y * c - q.cy) < q.t / 2 + c / 2 + 0.45))};
}
/* the bodies: [palette index, height above the base's top, groups in mm] */
function topBodies(P) {
  if (P.duo) return duoTop(P); const T_ = topPlan(P), nm = namePlan(P), nl = nm && !nm.bad ? [[bestInk(S.bnC), S.topH || 0.4, nm.all.flatMap(q => q.at.flatMap(a => arcText(q.gl, q.Rb, q.u, a)))]] : []; if (!T_) return nl; const {N, v, c} = T_, ca = topCol('a'), cb = topCol('b'), out = new Map(), hi = S.topH || 0.4, put = (ci, z, k) => { const key = ci + ':' + z; if (!out.has(key)) out.set(key, {ci, z, s:new Set()}); out.get(key).s.add(k); };
  put(ca, hi, 1); put(cb, hi, 2); put(ca, P.layer, 3); put(cb, P.layer, 4); const l = [];
  for (const {ci, z, s} of out.values()) { const m = new Uint8Array(N * N); let n = 0; for (let i = 0; i < m.length; i++) if (s.has(v[i])) { m[i] = 1; n++; } if (n) l.push([ci, z, mapGroups(trace(m, N, N, Math.min(0.1, 0.01 / c)), p => [(p[0] - N / 2) * c, (p[1] - N / 2) * c])]); }
  return l.concat(nl);
}
/* a small picture of a texture on a round base */
function topPic(kind, size, cols) {
  const R = 13, c = document.createElement('canvas'), k = Math.floor(size / 28); c.width = c.height = 28 * k; const x = c.getContext('2d'), {N, v} = kind === 'plain' ? {N:26, v:new Uint8Array(676)} : topCells(kind, R, 5, (X, Y) => Math.abs(X) < 5.5 && Math.abs(Y) < 1.6); x.fillStyle = cols[0]; x.beginPath(); x.arc(14 * k, 14 * k, 13.6 * k, 0, 7); x.fill(); const mix = (h, t) => toHex(rgbOf(h).map((q, i) => Math.round(q * t + rgbOf(cols[0])[i] * (1 - t))));
  for (let i = 0; i < v.length; i++) if (v[i]) { x.fillStyle = v[i] === 1 ? cols[1] : v[i] === 2 ? cols[2] : mix(cols[v[i] - 2], 0.62); x.fillRect((i % N + 14 - N / 2) * k, ((i / N | 0) + 14 - N / 2) * k, k, k); } x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(9 * k, 13 * k, 10 * k, 2 * k); return c;
}
