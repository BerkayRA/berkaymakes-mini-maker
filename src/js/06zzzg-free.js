/* ================= free shapes: a body is a function that says how far a point is from its skin (below 0: inside), and another that says which colour lies there =================
   S: {s:[width, depth, height] in units, f(x, y, z), c(x, y, z) → letter}. x to the right, y away from the viewer, z up, the bed is z = 0: what is below is cut off.
   Out of it come smooth bodies, one for each colour, that share every point where they touch (freNet), and a grid of cubes (freCubes). */
const freHyp = (x, y, z) => Math.sqrt(x * x + y * y + z * z), freMix = (a, b, t) => a + (b - a) * t, freSat = v => v < 0 ? 0 : v > 1 ? 1 : v;
const freBall = (x, y, z, r) => freHyp(x, y, z) - r;
const freEgg = (x, y, z, a, b, c) => { const p = freHyp(x / a, y / b, z / c), q = freHyp(x / (a * a), y / (b * b), z / (c * c)); return q < 1e-9 ? -Math.min(a, b, c) : p * (p - 1) / q; };
const freBox = (x, y, z, a, b, c, r = 0) => { const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r; return freHyp(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; };
/* an upright drum: radius R, half its height h, edge r; a ring lying flat */
const freDrum = (x, y, z, R, h, r = 0) => { const X = Math.sqrt(x * x + y * y) - R + r, Z = Math.abs(z) - h + r; return Math.sqrt(Math.max(X, 0) ** 2 + Math.max(Z, 0) ** 2) + Math.min(Math.max(X, Z), 0) - r; };
const freRing = (x, y, z, R, r) => Math.sqrt((Math.sqrt(x * x + y * y) - R) ** 2 + z * z) - r;
/* together with a soft seam k wide; a cut with one */
const freAnd = (a, b, k = 0) => { if (!k) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; }, freCut = (a, b, k = 0) => -freAnd(-a, b, k);
/* a height over the bed, held by an outline d2; e: how much the upper edge is rounded */
const freSlab = (d2, z, top, e = 0.5) => { const a = d2 + e, b = (z - top) * 0.8 + e; return Math.sqrt(Math.max(a, 0) ** 2 + Math.max(b, 0) ** 2) + Math.min(Math.max(a, b), 0) - e; };
const freTurned = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c + y * s, y * c - x * s]; };
/* a soft line through points: [[x, y, …]…] with m steps between two of them */
function freWay(p, m = 5) { const o = []; for (let i = 0; i + 1 < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let e = 0; e < m; e++) { const t = e / m; o.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } o.push(p[p.length - 1].slice()); return o; }
/* lying on the bed: [[x, y, r]…] gets the height at which a round bar touches the bed with 45 degrees */
const freLie = (p, m, k = 0.7) => freWay(p, m).map(([x, y, r]) => [x, y, r * k, r]);
/* a round bar along a line [[x, y, z, r]…]. Asking it leaves: T.s how far along (0 to 1), T.e on which side of the line seen from above, T.q how far from it, T.r how thick it is there */
function freBar(l) {
  const n = l.length - 1, A = new Float64Array(n * 9), len = [0]; let all = 0; for (let i = 0; i < n; i++) { const a = l[i], b = l[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], q = dx * dx + dy * dy + dz * dz || 1e-9; A.set([a[0], a[1], a[2], dx, dy, dz, a[3], b[3] - a[3], q], i * 9); all += Math.sqrt(q); len.push(all); }
  let bx = [1e9, 1e9, 1e9], by = [-1e9, -1e9, -1e9]; for (const q of l) for (let j = 0; j < 3; j++) { bx[j] = Math.min(bx[j], q[j] - q[3]); by[j] = Math.max(by[j], q[j] + q[3]); }
  const T = (x, y, z) => { const fx = Math.max(bx[0] - x, 0, x - by[0]), fy = Math.max(bx[1] - y, 0, y - by[1]), fz = Math.max(bx[2] - z, 0, z - by[2]), fq = fx * fx + fy * fy + fz * fz; if (fq > 9) { T.s = 0.5; T.r = 0; T.e = 1; return T.q = Math.sqrt(fq); } let m = 1e9, k = 0, u = 0, w = 0; for (let i = 0; i < n; i++) { const o = i * 9, px = x - A[o], py = y - A[o + 1], pz = z - A[o + 2]; let t = (px * A[o + 3] + py * A[o + 4] + pz * A[o + 5]) / A[o + 8]; t = t < 0 ? 0 : t > 1 ? 1 : t; const a = px - t * A[o + 3], b = py - t * A[o + 4], c = pz - t * A[o + 5], q = Math.sqrt(a * a + b * b + c * c), d = q - A[o + 6] - t * A[o + 7]; if (d < m) { m = d; k = i; u = t; w = q; } } const o = k * 9; T.s = (len[k] + u * (len[k + 1] - len[k])) / all; T.q = w; T.r = A[o + 6] + u * A[o + 7]; T.e = A[o + 3] * (y - A[o + 1]) - A[o + 4] * (x - A[o]) > 0 ? 1 : -1; return m; };
  T.len = all; T.l = l; return T;
}
/* an outline [[x, y]…]: how far a point is from it, below 0 inside; read from a grid of four points per unit */
function freOut(p, pad = 3) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } x0 -= pad; y0 -= pad; const K = 4, w = Math.ceil((x1 + pad - x0) * K) + 2, h = Math.ceil((y1 + pad - y0) * K) + 2, G = new Float32Array(w * h), n = p.length;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + i / K, y = y0 + j / K; let m = 1e9, inn = false; for (let a = 0, b = n - 1; a < n; b = a++) { const [ax, ay] = p[a], [bx, by] = p[b], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = freSat((wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9)), dx = wx - ex * t, dy = wy - ey * t; m = Math.min(m, dx * dx + dy * dy); if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inn = !inn; } G[j * w + i] = Math.sqrt(m) * (inn ? -1 : 1); }
  return (x, y) => { let u = (x - x0) * K, v = (y - y0) * K, far = 0; if (u < 0) { far = Math.max(far, -u / K); u = 0; } if (v < 0) { far = Math.max(far, -v / K); v = 0; } if (u > w - 1.001) { far = Math.max(far, (u - w + 1) / K); u = w - 1.001; } if (v > h - 1.001) { far = Math.max(far, (v - h + 1) / K); v = h - 1.001; } const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * w + i; return (G[q] * (1 - a) + G[q + 1] * a) * (1 - b) + (G[q + w] * (1 - a) + G[q + w + 1] * a) * b + far; };
}
/* turned around the upright axis: [[r, z]…] from the axis below to the axis above */
const freLathe = p => { const f = freOut([...p, ...p.slice().reverse().map(([r, z]) => [-r, z])]); return (x, y, z) => f(Math.sqrt(x * x + y * y), z); };
/* a number between 0 and 1 for a place, always the same */
const freRnd = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };

/* ---- the smooth bodies: [[letter, {pos, idx}]…] in mm, u: mm for a unit, h: step in mm ---- */
function freNet(S, u = 1.8, h = 0.6) {
  const e = h / u, [W, D, H] = S.s, nx = Math.ceil(W / e) + 2, ny = Math.ceil(D / e) + 2, nz = Math.ceil(H / e) + 2, nxy = nx * ny, N = nxy * nz, d = new Float32Array(N), L = new Uint8Array(N), at = i => (i - 0.5) * e, code = {}, names = [''], num = v => code[v] || (code[v] = names.push(v) - 1), f = (x, y, z) => Math.max(S.f(x, y, z), -z);
  /* far away from the skin a whole block is empty */
  const B = 5, far = (B - 1) / 2 * e * 1.75 * (S.soft || 1.2); for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const c = (B - 1) / 2, v = f(at(i + c), at(j + c), at(k + c)), out = v > far; for (let c_ = k; c_ < Math.min(nz, k + B); c_++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) { const q = c_ * nxy + b * nx + a; if (out) d[q] = v; else { const x = at(a), y = at(b), z = at(c_), w = f(x, y, z); d[q] = w; if (w < 0) L[q] = num(S.c(x, y, z)); } } }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (!i || !j || !k || i === nx - 1 || j === ny - 1 || k === nz - 1) { const q = k * nxy + j * nx + i; if (L[q]) { L[q] = 0; d[q] = e * 0.02; } }
  /* one point in every cell where the colour changes */
  const cell = new Int32Array(N).fill(-1), V = [], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], off = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = k * nxy + j * nx + i, l0 = L[q]; let same = true, none = false, two = 0; for (let c = 0; c < 8; c++) { const v = L[q + off[c]]; if (v !== l0) same = false; if (!v) none = true; else if (!two) two = v; else if (two !== v) two = -1; } if (same) continue;
    let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b] of ED) { const A = L[q + off[a]], C = L[q + off[b]]; if (A === C) continue; const ax = at(i + (a & 1)), ay = at(j + (a >> 1 & 1)), az = at(k + (a >> 2)), bx = at(i + (b & 1)), by = at(j + (b >> 1 & 1)), bz = at(k + (b >> 2)); let t; if (!A || !C) { const p = d[q + off[a]], r = d[q + off[b]]; t = p === r ? 0.5 : freSat(p / (p - r)); } else { let lo = 0, hi = 1; for (let s = 0; s < 4; s++) { const m = (lo + hi) / 2; if (num(S.c(freMix(ax, bx, m), freMix(ay, by, m), freMix(az, bz, m))) === A) lo = m; else hi = m; } t = (lo + hi) / 2; } X += freMix(ax, bx, t); Y += freMix(ay, by, t); Z += freMix(az, bz, t); n++; }
    X /= n; Y /= n; Z /= n; if (none) { const D_ = o => d[q + off[o]], gx = D_(1) + D_(3) + D_(5) + D_(7) - D_(0) - D_(2) - D_(4) - D_(6), gy = D_(2) + D_(3) + D_(6) + D_(7) - D_(0) - D_(1) - D_(4) - D_(5), gz = D_(4) + D_(5) + D_(6) + D_(7) - D_(0) - D_(1) - D_(2) - D_(3), m = Math.sqrt(gx * gx + gy * gy + gz * gz); if (m > 1e-6) for (let s = 0; s < 2; s++) { const w = Math.max(-0.4 * e, Math.min(0.4 * e, f(X, Y, Z))); X -= gx / m * w; Y -= gy / m * w; Z -= gz / m * w; if (Math.abs(w) < 0.03 * e) break; } }
    const lo = (a, v) => Math.max(at(a) + e * 0.02, Math.min(at(a + 1) - e * 0.02, v)); cell[q] = V.length / 3; V.push(lo(i, X), lo(j, Y), Math.max(0, lo(k, Z)));
  }
  /* a square for every edge between two colours, for the one side and for the other */
  const out = names.map(() => ({pos:[], idx:[], no:new Map()})), pt = (b, v) => { let i = b.no.get(v); if (i === undefined) { i = b.no.size; b.no.set(v, i); b.pos.push(V[v * 3] * u, V[v * 3 + 1] * u, V[v * 3 + 2] * u); } return i; }, dist = (a, b) => (V[a * 3] - V[b * 3]) ** 2 + (V[a * 3 + 1] - V[b * 3 + 1]) ** 2 + (V[a * 3 + 2] - V[b * 3 + 2]) ** 2;
  const quad = (A, C, a, b, c, g) => { const t = dist(a, c) <= dist(b, g) ? [a, b, c, a, c, g] : [b, c, g, b, g, a]; if (A) { const o = out[A]; for (const v of t) o.idx.push(pt(o, v)); } if (C) { const o = out[C]; for (let i = 0; i < 6; i += 3) o.idx.push(pt(o, t[i]), pt(o, t[i + 2]), pt(o, t[i + 1])); } };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = k * nxy + j * nx + i, a = L[q]; if (i < nx - 1 && L[q + 1] !== a && j && k) quad(a, L[q + 1], cell[q - nx - nxy], cell[q - nxy], cell[q], cell[q - nx]); if (j < ny - 1 && L[q + nx] !== a && i && k) quad(a, L[q + nx], cell[q - 1 - nxy], cell[q - 1], cell[q], cell[q - nxy]); if (k < nz - 1 && L[q + nxy] !== a && i && j) quad(a, L[q + nxy], cell[q - 1 - nx], cell[q - nx], cell[q], cell[q - 1]);
  }
  return names.map((n, i) => [n, {pos:out[i].pos, idx:out[i].idx}]).filter(([n, b]) => n && b.idx.length);
}
/* ---- the same shape in cubes: {W, D, H, L:[letters]}; at: how much of a cube has to be inside ---- */
function freCubes(S, at = 0.12) { const [W, D, H] = S.s.map(Math.ceil), L = Array(W * D * H).fill('.'); for (let z = 0; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) if (S.f(x + 0.5, y + 0.5, z + 0.5) < at) L[(z * D + y) * W + x] = S.c(x + 0.5, y + 0.5, z + 0.5); return {W, D, H, L}; }
