/* ================= a 3D piece in two halves: cut where it is widest, front and back each lie on the cut, so that hardly anything hangs. Square pins, printed beside them, hold the halves together =================
   All in half pixels, as in 06j-voxels.js. A half lies with the cut at z 0 and the head of the piece away from the front of the bed; the back is seen from behind, so its x runs the other way. */
const VH = {gap:5, play:0.13, far:14};
/* where to cut (the back begins at c), and where the pins go: {c, pins: [{x, y: corner of the hole on the front half, s: its side, d: how deep}]} */
function vhPlan(k) {
  const v = vxMake(k); if (v.half) return v.half; const code = {}; for (const l of vxLetters(k)) code[l] = 1; const m = vxCells(k, code), {W, D, H, L} = m, area = new Int32Array(D); for (let i = 0; i < L.length; i++) if (L[i]) area[Math.floor(i / W) % D]++;
  if (D < 4) return v.half = {c:0, pins:[]}; let c = 2, best = -1; for (let y = 2; y <= D - 2; y += 2) { const a = Math.min(area[y - 1], area[y]) + 0.2 * Math.max(area[y - 1], area[y]) - 0.001 * Math.abs(y - D / 2) * W; if (a > best) { best = a; c = y; } }
  /* how far the two halves are solid from the cut outwards */
  const N = W * H, deep = new Uint8Array(N); for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { let a = 0, b = 0; while (c - 1 - a >= 0 && L[(z * D + c - 1 - a) * W + x]) a++; while (c + b < D && L[(z * D + c + b) * W + x]) b++; deep[z * W + x] = Math.min(a, b); }
  const pins = [], seen = new Uint8Array(N); for (let s0 = 0; s0 < N; s0++) {
    if (!deep[s0] || seen[s0]) continue; const l = [s0]; seen[s0] = 1; for (const i of l) { const x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && deep[j] && !seen[j]) { seen[j] = 1; l.push(j); } } if (l.length < 40) continue; const own = new Set(l), mx = l.reduce((a, i) => a + i % W, 0) / l.length, my = l.reduce((a, i) => a + Math.floor(i / W), 0) / l.length;
    let some = null; for (const [s, d] of [[6, 8], [6, 6], [6, 4], [4, 6], [4, 4]]) { const fit = []; for (let y = 2; y + s + 2 <= H; y++) for (let x = 2; x + s + 2 <= W; x++) { let ok = true; for (let j = -2; ok && j < s + 2; j++) for (let i = -2; i < s + 2; i++) { const e = (y + j) * W + x + i, inn = i >= 0 && j >= 0 && i < s && j < s; if (!own.has(e) || deep[e] < d + (inn ? 2 : 0)) { ok = false; break; } } if (ok) fit.push([x, y, Math.hypot(x + s / 2 - mx, y + s / 2 - my)]); } if (!fit.length) continue;
      const take = [], far = q => Math.min(...take.map(t => Math.hypot(t[0] - q[0], t[1] - q[1]))); const a = fit.reduce((p, q) => q[2] > p[2] ? q : p); take.push(a); for (let n = 0; n < 2; n++) { const q = fit.reduce((p, r) => far(r) > far(p) + 0.01 ? r : p); if (far(q) < VH.far) break; take.push(q); } const p = take.map(([x, y]) => ({x, y, s, d})); if (p.length > 1) { some = p; break; } some = some || p; } if (some) pins.push(...some);      // rather two smaller ones than one that lets the halves turn
  }
  return v.half = {c, pins};
}
/* the two halves as lattices, as they lie on the bed. hole: with the holes for the pins */
function vhHalves(k, code, hole) {
  const {c, pins} = vhPlan(k), m = VOX[k].own ? voCells(VOX[k].v, code, 1) : vxCells(k, code), {W, D, H, L} = m, A = {W, D:H, H:c, L:new Uint8Array(W * H * c)}, B = {W, D:H, H:D - c, L:new Uint8Array(W * H * (D - c))};
  for (let z = 0; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const q = L[(z * D + y) * W + x]; if (!q) continue; if (y < c) A.L[((c - 1 - y) * H + z) * W + x] = q; else B.L[((y - c) * H + z) * W + W - 1 - x] = q; } vxProp(A); vxProp(B);
  if (hole) for (const p of pins) for (let z = 0; z < p.d; z++) for (let j = 0; j < p.s; j++) for (let i = 0; i < p.s; i++) { A.L[(z * H + p.y + j) * W + p.x + i] = 0; B.L[(z * H + p.y + j) * W + W - 1 - p.x - i] = 0; } return {A, B, c, W, D, H};
}
/* put together again, for the views */
function vhWhole(k, code) { const {A, B, c, W, D, H} = vhHalves(k, code), L = new Uint8Array(W * D * H); for (let z = 0; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) L[(z * D + y) * W + x] = y < c ? A.L[((c - 1 - y) * H + z) * W + x] : B.L[((y - c) * H + z) * W + W - 1 - x]; return {W, D, H, L}; }
const vhPinW = p => +(p.s * VX / 2 - 2 * VH.play).toFixed(2), vhPinL = p => +(2 * vxZ(p.d) - 0.4).toFixed(1);
function vhParams(P, k, v) { const h = vhPlan(k), t = h.pins.length ? Math.max(...h.pins.map(vhPinW)) + VH.gap : 0; Object.assign(P, {hv:h, pose:'back', cell:VX, T:Math.max(h.c, v.D * 2 - h.c) / 2, backD:0, figW:2 * v.W * VX + VH.gap + t, figH:v.H * VX, tall:v.H, rN:0, nSunk:0, sinkD:0}); P.ft = P.raiseTop = Math.max(P.T, ...h.pins.map(vhPinW).map(w => Math.ceil(w / 0.2) * 0.2)); return P; }
function vhBuild(P, code) {
  const {A, B} = vhHalves(P.vx, code, true), parts = new Map(), add = (ci, b) => { if (!parts.has(ci)) parts.set(ci, {role:'figure', ci, bodies:[]}); parts.get(ci).bodies.push(b); }, dx = A.W * VX / 2 + VH.gap; vxBodies(A, (c, b) => add(c - 1, b)); vxBodies(B, (c, b) => { for (let i = 0; i < b.pos.length; i += 3) b.pos[i] += dx; add(c - 1, b); });
  let y = 0; for (const p of P.hv.pins) { const w = vhPinW(p), l = vhPinL(p), x = 2 * dx, h = Math.floor(w / 0.2 + 1e-6) * 0.2, f = 0.3, box = (m, a, b) => extrude([{outer:[[x + m, y + m], [x + w - m, y + m], [x + w - m, y + l - m], [x + m, y + l - m]], holes:[]}], a, b); add(S.slab, box(0.15, 0, 0.2)); add(S.slab, box(0, 0.2, +(h - 0.4).toFixed(2))); add(S.slab, box(f, +(h - 0.4).toFixed(2), +h.toFixed(2))); y += l + 2.5; }
  return {P, parts:[...parts.values()].sort((a, b) => a.ci - b.ci), warn:P.hv.pins.length ? [] : [T('There is no room for pins inside. Glue the two halves together.')]};
}
