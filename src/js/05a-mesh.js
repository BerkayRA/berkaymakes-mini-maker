/* ---------- contour tracing (pixel edges, 4-connected, saddles nudged apart) ---------- */
function area(p) { let a = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[i], w = p[(i + 1) % n]; a += q[0] * w[1] - w[0] * q[1]; } return a / 2; }
function pip(pt, poly) { let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j];
    if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
  return c; }
function trace(mask, W, H, eps) {
  const VW = W + 1, sx = [], sy = [], ex = [], ey = [], out = new Map();
  const add = (x0, y0, x1, y1) => { const id = sx.length; sx.push(x0); sy.push(y0); ex.push(x1); ey.push(y1);
    const v = x0 + y0 * VW, l = out.get(v); if (l) l.push(id); else out.set(v, [id]); };
  const m = (x, r) => x >= 0 && x < W && r >= 0 && r < H && mask[r * W + x];
  for (let r = 0; r < H; r++) for (let x = 0; x < W; x++) { if (!mask[r * W + x]) continue;
    const Y0 = H - 1 - r, Y1 = H - r;
    if (!m(x, r + 1)) add(x, Y0, x + 1, Y0);
    if (!m(x + 1, r)) add(x + 1, Y0, x + 1, Y1);
    if (!m(x, r - 1)) add(x + 1, Y1, x, Y1);
    if (!m(x - 1, r)) add(x, Y1, x, Y0); }
  const used = new Uint8Array(sx.length), loops = [];
  for (let s = 0; s < sx.length; s++) { if (used[s]) continue;
    const pts = []; let e = s, guard = 0;
    do { used[e] = 1;
      const dx = Math.sign(ex[e] - sx[e]), dy = Math.sign(ey[e] - sy[e]);
      const cand = out.get(ex[e] + ey[e] * VW); let nx = cand[0];
      if (cand.length > 1) nx = cand.find(c => Math.sign(ex[c] - sx[c]) === -dy && Math.sign(ey[c] - sy[c]) === dx) ?? cand[0];
      const ndx = Math.sign(ex[nx] - sx[nx]), ndy = Math.sign(ey[nx] - sy[nx]), sad = cand.length > 1;
      if (sad || ndx !== dx || ndy !== dy) pts.push(sad ? [ex[e] + eps * (ndx - dx), ey[e] + eps * (ndy - dy)] : [ex[e], ey[e]]);
      e = nx;
    } while (e !== s && ++guard < 1e7);
    if (pts.length >= 3) loops.push(pts); }
  const outers = [], holes = [];
  for (const l of loops) (area(l) > 0 ? outers : holes).push(l);
  const groups = outers.map(o => ({outer:o, holes:[], a:area(o)}));
  for (const h of holes) {
    const p0 = h[0], p1 = h[1], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
    const pt = [(p0[0] + p1[0]) / 2 - 0.25 * (p1[1] - p0[1]) / L, (p0[1] + p1[1]) / 2 + 0.25 * (p1[0] - p0[0]) / L];
    let best = null; for (const g of groups) if ((!best || g.a < best.a) && pip(pt, g.outer)) best = g;
    if (best) best.holes.push(h);
  }
  return groups;
}
const mapGroups = (gs, f) => gs.map(g => ({outer:g.outer.map(f), holes:g.holes.map(h => h.map(f))}));

/* ---------- meshes ---------- */
// Grid outlines have many exactly collinear vertices, where earcut can leave T-junctions (cracks).
// A tiny jitter hashed from each point's position (same point -> same offset in every body) removes that.
function jit(x, y, salt) {
  let h = Math.imul(Math.round(x * 1e5) | 0, 0x9E3779B1) ^ Math.imul((Math.round(y * 1e5) | 0) + salt, 0x85EBCA6B);
  h ^= h >>> 15; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 13; return (h >>> 0) / 4294967296 - 0.5;
}
// every edge inside a cap must belong to two triangles that lie on its two sides; only the n edges of the outline have one
function capOK(flat, t, n) {
  const N = flat.length / 2, e = new Set(); for (let k = 0; k < t.length; k += 3) { let a = t[k], c = t[k + 1], d = t[k + 2]; if ((flat[2 * c] - flat[2 * a]) * (flat[2 * d + 1] - flat[2 * a + 1]) - (flat[2 * d] - flat[2 * a]) * (flat[2 * c + 1] - flat[2 * a + 1]) < 0) { const q = c; c = d; d = q; } for (const [p, q] of [[a, c], [c, d], [d, a]]) { if (e.has(p * N + q)) return false; e.add(p * N + q); } }
  let open = 0; for (const k of e) if (!e.has(k % N * N + Math.floor(k / N))) open++; return open === n;
}
function capTriangulate(rings, n) {
  for (let tryN = 0; tryN < 9; tryN++) {
    const amp = tryN ? 2e-4 * (tryN + 1) : 0, flat = [], hi = [];
    for (const r of rings) { if (r !== rings[0]) hi.push(flat.length / 2);
      for (const p of r) flat.push(p[0] + amp * jit(p[0], p[1], 17 * tryN), p[1] + amp * jit(p[0], p[1], 17 * tryN + 9)); }
    const t = earcut(flat, hi.length ? hi : null, 2);
    if (tryN === 8 || (t.length / 3 === n + 2 * hi.length - 2 && capOK(flat, t, n))) return {flat, t};
  }
}
function extrude(groups, z0, z1) {
  const pos = [], idx = [];
  for (const g of groups) {
    const outer = g.outer.slice(); if (area(outer) < 0) outer.reverse();
    const holes = g.holes.map(h => { const t = h.slice(); if (area(t) > 0) t.reverse(); return t; });
    const rings = [outer, ...holes], n = rings.reduce((a, r) => a + r.length, 0), b = pos.length / 3;
    const {flat, t} = capTriangulate(rings, n);
    for (let i = 0; i < n; i++) pos.push(flat[2 * i], flat[2 * i + 1], z0);
    for (let i = 0; i < n; i++) pos.push(flat[2 * i], flat[2 * i + 1], z1);
    for (let k = 0; k < t.length; k += 3) { let a = t[k], c = t[k + 1], d = t[k + 2];
      const s = (flat[2 * c] - flat[2 * a]) * (flat[2 * d + 1] - flat[2 * a + 1]) - (flat[2 * d] - flat[2 * a]) * (flat[2 * c + 1] - flat[2 * a + 1]);
      if (s < 0) { const q = c; c = d; d = q; }
      idx.push(b + n + a, b + n + c, b + n + d, b + a, b + d, b + c); }
    let off = 0;
    for (const r of rings) { const m = r.length;
      for (let i = 0; i < m; i++) { const a = b + off + i, c = b + off + (i + 1) % m; idx.push(a, c, c + n, a, c + n, a + n); }
      off += m; }
  }
  return {pos, idx, g:groups, z:[z0, z1]};         // g and z: the flat shape, for pictures from above
}
const circle = (r, N = 128) => Array.from({length:N}, (_, i) => [r * Math.cos(2 * Math.PI * i / N), r * Math.sin(2 * Math.PI * i / N)]);
/* the outline of a strip base, half as long as a, from y0 to y1, with round corners; front: nearly square ones at y0, where a wall stands right at the edge */
function stripOutline(a, y0, y1, front, n = 8) { const R = Math.min(2, (y1 - y0) * 0.3, a * 0.6), F = front ? 0.6 : R, o = []; for (const [x, y, q, r] of [[a - F, y0 + F, 3, F], [a - R, y1 - R, 0, R], [-a + R, y1 - R, 1, R], [-a + F, y0 + F, 2, F]]) for (let i = 0; i <= n; i++) { const t = (q + i / n) * Math.PI / 2; o.push([x + r * Math.cos(t), y + r * Math.sin(t)]); } return o; }
function baseUpper(rb, rt, z0, Hb, sl, N = 128, bd = 0, front = 0) {      // bd: a strip that deep instead of a round base; front: upright on the front side; sl.more: more slots, [{w, t, cx, cy, depth}]
  const pos = [], idx = [], P = (x, y, z) => { pos.push(x, y, z); return pos.length / 3 - 1; }, edge = r => bd ? stripOutline(r, -bd / 2 + (front ? 0 : rb - r), bd / 2 - (rb - r), front) : circle(r, N); if (bd) N = edge(rb).length;
  const bot = edge(rb).map(p => P(p[0], p[1], z0)), top = edge(rt).map(p => P(p[0], p[1], Hb));
  for (let i = 0; i < N; i++) { const a = bot[i], c = bot[(i + 1) % N], a1 = top[i], c1 = top[(i + 1) % N]; idx.push(a, c, c1, a, c1, a1); }
  const ctr = P(0, 0, z0); for (let i = 0; i < N; i++) idx.push(ctr, bot[(i + 1) % N], bot[i]);
  const holes = [sl, ...(sl.more || [])].map(q => { const rect = (hw, ht, z) => [[-hw, -ht], [hw, -ht], [hw, ht], [-hw, ht]].map(p => P(p[0] + (q.cx || 0), p[1] + q.cy, z)), hw = q.w / 2, ht = q.t / 2; return {mouth:rect(hw + LEAD, ht + LEAD, Hb), neck:rect(hw, ht, Hb - LEAD), floor:rect(hw, ht, Hb - q.depth)}; });
  const {flat, t} = capTriangulate([edge(rt), ...holes.map(q => q.mouth.map(v => [pos[v * 3], pos[v * 3 + 1]]))], N + 4 * holes.length);
  const ids = [...top, ...holes.flatMap(q => q.mouth)];
  for (let k = 0; k < t.length; k += 3) { let a = t[k], c = t[k + 1], d = t[k + 2];
    const s = (flat[2 * c] - flat[2 * a]) * (flat[2 * d + 1] - flat[2 * a + 1]) - (flat[2 * d] - flat[2 * a]) * (flat[2 * c + 1] - flat[2 * a + 1]);
    if (s < 0) { const q = c; c = d; d = q; } idx.push(ids[a], ids[c], ids[d]); }
  const pocket = (lo, hi) => { for (let i = 0; i < 4; i++) { const a = lo[i], c = lo[(i + 1) % 4], a1 = hi[i], c1 = hi[(i + 1) % 4]; idx.push(a, c1, c, a, a1, c1); } };
  for (const {mouth, neck, floor} of holes) { pocket(neck, mouth); pocket(floor, neck); idx.push(floor[0], floor[1], floor[2], floor[0], floor[2], floor[3]); }
  return {pos, idx};
}

/*CORE-END*/
