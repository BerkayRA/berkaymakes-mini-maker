/* ---------- parameters + model ---------- */
/* Room for the ground line: the chord of the base's top circle at the figure's back face (the figure's thickness is
   centred on the base), less 0.5 mm each side. The bottom row of the art sits on that face, centred on the tab. */
const isSteps = () => S.relief === 'stepped' || !!S.mono;       // in one colour every colour needs a height of its own
function baseHb(D) { return Math.max(3.2, r02(4 * Math.sqrt(D / 25))); }
function groundRoom(D, ft) { const rt = D / 2 - 0.25 * baseHb(D); return 2 * Math.sqrt(Math.max(0, rt * rt - ft * ft / 4)) - 1; }
function thicknessFor(f, nRelief, back = true) {      // same rules as params(), for the editor's estimate
  const tf = S.thickScale ? f : Math.min(f, 1), backD = back ? r02(S.adv.back) : 0, T = Math.max(r02(S.adv.slab * tf), r02(backD + 1.0), 1.2);
  if (!nRelief) return T;
  return !isSteps() ? T + r02(S.adv.single * tf) : T + r02(S.adv.first * tf) + (nRelief - 1) * r02(S.adv.next * tf);
}
function params() {
  const G = S.grid, f = S.factor, kind = kindOf(), back = S.backMode !== 'none' && kind !== 'magnet' && !FLAT[kind];
  const tf = S.thickScale ? f : Math.min(f, 1); // thickness factor: small minis always thin down; scaling up is optional
  const cell = S.hMed * f / G.H;
  const backD = back ? r02(S.adv.back) : 0;
  const T = Math.max(r02(S.adv.slab * tf), r02(backD + 1.0), kind === 'magnet' ? r02((S.magH || 2) + (S.magIn ? 1.2 : 0.8)) : 1.2);
  let rN = 0; if (G.raise) for (let i = 0; i < G.W * G.H; i++) if (G.raise[i] && G.front[i] === S.slab) rN++;
  const own = isSteps() && rN > 0 && S.raiseLevel === 'own';
  const levels = S.order.filter(i => i === 'R' ? own : i !== S.slab && G.frontCount[i] > 0);   // 'R' = the raised outline's own step
  const reliefIdx = levels.filter(i => i !== 'R');
  const flat1 = !isSteps(), stepTop = k => flat1 ? T + r02(S.adv.single * tf) : T + r02(S.adv.first * tf) + k * r02(S.adv.next * tf);
  const tops = {};
  levels.forEach((ci, k) => { if (ci !== 'R') tops[ci] = stepTop(flat1 ? 0 : k); });
  let raiseTop = 0;
  if (rN) raiseTop = flat1 ? Math.max(T + 0.2, stepTop(0) - (S.raiseLower ? 0.4 : 0))
    : own ? stepTop(levels.indexOf('R')) : reliefIdx.length ? tops[reliefIdx[0]] : stepTop(0);
  const dr = kind === 'mini' && S.bsK === 'strip' && S.drR ? drRead(S.drR, G) : null, sinkD = dr ? 0 : 0.2 * (S.sink || 0);                   // whole layers below the top of the base layer
  const ft = Math.max(T, raiseTop, ...reliefIdx.map(i => tops[i]));
  const duo = S.bsK === 'duo' && kind === 'mini' ? duoPlan(G, cell, T, ft) : null, strip = S.bsK === 'strip' && kind === 'mini', Lw = G.W * cell, sA = strip ? +S.bsA || 0 : 0, sB = strip ? +S.bsB || 0 : 0, own2 = sA + sB > 0, D = duo ? duo.D : strip ? own2 ? Math.max(Lw - sA - sB, 6) : Math.max(Lw, 20) : S.baseD, Hb = duo ? duo.Hb : strip ? Math.max(4, +S.bsH || 0) : baseHb(D), bd = duo ? duo.bd : strip ? +S.bsD || Math.max(10, Math.min(40, 0.32 * G.H * cell)) : 0;      // sA, sB: how much shorter the foot is at each end
  const rb = D / 2, rt = rb - (duo ? 0.8 : strip ? dr ? 0.5 : 1 : 0.25 * Hb);
  const floorMin = S.wm ? BAND + 0.4 : 0.7;
  // bottom row extent (cells) -> tab
  let bx0 = G.W, bx1 = -1; for (let x = 0; x < G.W; x++) if (G.front[(G.H - 1) * G.W + x] >= 0) { if (x < bx0) bx0 = x; bx1 = x; }
  const extent = (bx1 - bx0 + 1) * cell, tabCx = duo ? duo.cx : own2 ? (sA + Lw - sB) / 2 : (bx0 + bx1 + 1) / 2 * cell, fy = duo ? duo.fy : bd && S.bsEdge ? 0.15 + ft / 2 - bd / 2 : 0;      // fy: the figure stands that far from the middle of the foot, toward its front edge
  const tabW = duo ? Math.min(...duo.tabs.map(t => t.w)) : strip ? Math.min(D - (dr ? 3 : own2 ? 4 : 5), Math.max(Math.min(3, extent), extent * 0.9)) : S.tabFix > 0 ? Math.min(+S.tabFix, extent) : Math.min(12 * f, Math.max(Math.min(3, extent), extent * 0.9));
  const tabD = Math.max(1, Math.min(S.tabFix > 0 ? 2 : 3 * f, Hb - floorMin - 0.3)) * (S.tabFix < 0 ? 0 : 1);
  const tabCh = Math.min(0.5 * Math.min(f, 2), tabD / 3, tabW / 4);
  const c = S.clear;
  const slot = {w:tabW + 2 * c, t:T + 2 * c, depth:tabD + 0.3, cy:ft / 2 - T / 2 + fy};
  const rd = kind === 'mini' && !duo && !strip && S.rd ? rdPlan(G, cell) : null; if (rd && rd.tabs) { const l = rd.tabs.map(([a, b]) => ({w:b - a + 2 * c, t:slot.t, depth:slot.depth, cy:slot.cy, cx:(a + b) / 2 - tabCx})); Object.assign(slot, l[0], {more:l.slice(1)}); }      // a cut for a rider or for a seat, see 06zzzb-mounts.js
  return kindParams({duo, f, cell, backD, T, tops, reliefIdx, levels, rN, raiseTop, sinkD, dr, ft, D, Hb, rb, rt, extent, tabCx, tabW, tabD, tabCh, slot, rd, cps:kind === 'mini' && !duo && !strip && S.cpS ? cpSlots(S.cpS, rt, ft, Hb) : null, bd, fy, hooks:strip && S.bsClip ? String(S.bsClip).split(';')[1].split(',').map(x => +x - tabCx) : [], room:duo || strip ? Math.max(D, Lw) : groundRoom(D, ft),
          figW:G.W * cell, figH:G.H * cell,
          layer:0.2, minW:Math.max(0.3, 1.1 * (S.nozzle || 0.4)), thin:2.1 * (S.nozzle || 0.4)}, G);
}
let WM = null; // traced wordmark {groups (cell units, y-up), W, H}
async function loadWordmark() {
  const info = svgInfo(WORDMARK), crop = await contentCrop(info);
  const W = 520, H = Math.max(1, Math.round(W * crop[3] / crop[2]));
  const d = await renderSVG(info, crop, W, H, false), mask = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) mask[i] = d[i * 4 + 3] >= 128 ? 1 : 0;
  WM = {groups:trace(mask, W, H, 0.1), W, H, mask};
}
/* ---------- clean colour edges (test build) ---------- */
function colourParts(G) {                       // 4-connected areas of one relief colour
  const W = G.W, H = G.H, N = W * H, comp = new Int32Array(N).fill(-1), size = [], col = [];
  for (let s0 = 0; s0 < N; s0++) { const c = G.front[s0]; if (comp[s0] >= 0 || c < 0 || c === S.slab) continue;
    const id = size.length, st = [s0]; comp[s0] = id; let n = 0;
    while (st.length) { const q = st.pop(); n++; const x = q % W, y = (q - x) / W;
      for (const r of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, y > 0 ? q - W : -1, y < H - 1 ? q + W : -1])
        if (r >= 0 && comp[r] < 0 && G.front[r] === c) { comp[r] = id; st.push(r); } }
    size.push(n); col.push(c); }
  return {comp, size, col};
}
// a small detail (up to "Small means up to" pixels) touching a larger area of another colour: one layer lower, so the
// surplus from this small area ends up under that colour's last layer instead of smeared over its top
function recessSet(G) {
  const W = G.W, H = G.H, N = W * H, {comp, size, col} = colourParts(G), rec = new Uint8Array(size.length);
  for (let q = 0; q < N; q++) { const a = comp[q]; if (a < 0) continue; const x = q % W, y = (q - x) / W;
    for (const r of [x < W - 1 ? q + 1 : -1, y < H - 1 ? q + W : -1]) { if (r < 0) continue; const b = comp[r];
      if (b < 0 || b === a || col[a] === col[b]) continue;
      const s = size[a] < size[b] || (size[a] === size[b] && a > b) ? a : b;
      if (size[s] <= S.sinkMax) rec[s] = 1; } }
  const mask = new Uint8Array(N); let n = 0;
  for (let i = 0; i < size.length; i++) n += rec[i];
  for (let q = 0; q < N; q++) if (comp[q] >= 0 && rec[comp[q]]) mask[q] = 1;
  return {mask, n};
}
// outline of one colour body, pulled back by dEdge (mm per side) from the black outline or the edge, by dGap from another
// colour, by at least dMin on every open side, and never so far that a feature gets thinner than P.minW
function insetGroups(G, P, ci, sel, dEdge, dGap, dMin) {
  const W = G.W, H = G.H, cell = P.cell, at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? -1 : G.front[y * W + x];
  const room = n => Math.max(0, (n * cell - P.minW) / 2);
  const side = (v, r) => v === ci ? 0 : Math.min(Math.max(dMin, v >= 0 && v !== S.slab ? dGap : dEdge), r) / cell;
  const key = v => Math.round(v * 1e6) / 1e6, R = [], kx = new Set(), ky = new Set();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!sel(y * W + x)) continue;
    let a = x, b = x, c = y, d = y;
    while (at(a - 1, y) === ci) a--; while (at(b + 1, y) === ci) b++; while (at(x, c - 1) === ci) c--; while (at(x, d + 1) === ci) d++;
    const rh = room(b - a + 1), rv = room(d - c + 1);
    const X0 = key(x + side(at(x - 1, y), rh)), X1 = key(x + 1 - side(at(x + 1, y), rh));
    const Y0 = key(H - 1 - y + side(at(x, y + 1), rv)), Y1 = key(H - y - side(at(x, y - 1), rv));
    if (X1 - X0 < 1e-4 || Y1 - Y0 < 1e-4) continue;
    R.push([X0, X1, Y0, Y1]); kx.add(X0); kx.add(X1); ky.add(Y0); ky.add(Y1); }
  if (!R.length) return [];
  const xs = [...kx].sort((p, q) => p - q), ys = [...ky].sort((p, q) => p - q);
  const ix = new Map(xs.map((v, i) => [v, i])), iy = new Map(ys.map((v, i) => [v, i]));
  const nx = xs.length - 1, ny = ys.length - 1, m = new Uint8Array(nx * ny);
  for (const [X0, X1, Y0, Y1] of R) { const i0 = ix.get(X0), i1 = ix.get(X1), j0 = iy.get(Y0), j1 = iy.get(Y1);
    for (let j = j0; j < j1; j++) { const row = (ny - 1 - j) * nx; for (let i = i0; i < i1; i++) m[row + i] = 1; } }
  const lerp = (A, u) => { const i = Math.max(0, Math.min(A.length - 2, Math.floor(u))); return A[i] + (A[i + 1] - A[i]) * (u - i); };
  return mapGroups(trace(m, nx, ny, 0.02), p => [lerp(xs, p[0]) * cell, lerp(ys, p[1]) * cell]);
}
// detail check: colour areas with a part narrower than ~two nozzle lines, and black gaps between colours that narrow
function detailCheck(G, P) {
  const W = G.W, H = G.H, F = G.front, rel = v => v >= 0 && v !== S.slab, {comp} = colourParts(G), thinComp = new Set();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = F[y * W + x]; if (!rel(c)) continue;
    let h = 1, v = 1;
    for (let k = x - 1; k >= 0 && F[y * W + k] === c; k--) h++; for (let k = x + 1; k < W && F[y * W + k] === c; k++) h++;
    for (let k = y - 1; k >= 0 && F[k * W + x] === c; k--) v++; for (let k = y + 1; k < H && F[k * W + x] === c; k++) v++;
    if (Math.min(h, v) * P.cell < P.thin) thinComp.add(comp[y * W + x]); }
  let gaps = 0; const gapW = n => n * P.cell + 2 * (S.blackKeep ? 0 : S.edgeIn || 0);
  const scan = (len, n, get) => { for (let i = 0; i < n; i++) { let k = 0;
    while (k < len) { if (get(i, k) !== S.slab) { k++; continue; } let e = k; while (e < len && get(i, e) === S.slab) e++;
      if (k > 0 && e < len && rel(get(i, k - 1)) && rel(get(i, e)) && gapW(e - k) < P.thin) gaps++; k = e; } } };
  scan(W, H, (y, x) => F[y * W + x]); scan(H, W, (x, y) => F[y * W + x]);
  return {thin: thinComp.size, gaps};
}
/* one colour (S.mono): every part in the colour of the slab, or in S.monoC; shapes are told apart by their height alone, and words underneath are cut in instead of filled */
const monoFit = () => { if (S.mono && ['token', 'ring', 'lamp', 'gift', 'door', 'coin'].includes(S.kind)) S.mono = 0; };      // these are flat inlays: in one colour nothing would be left of them
const monoSeen = h => S.mono && lum(h) < 0.02 ? '#26262a' : h;                                         // on the screen only: a black print shows its shape
function monoIdx() { const i = S.monoC ? S.colors.findIndex(h => h.toLowerCase() === S.monoC.toLowerCase()) : -1; return i < 0 ? S.slab : i; }
/* the thin lines on the back of a print in one colour. They are cut in, so that the drawing can be seen and the paint finds its edges; the rim of the figure stays on the bed, and so does everything beside a spot of one to three pixels */
function backLines(G, bl, not) {
  const W = G.W, H = G.H, N = W * H, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && G.front[y * W + x] >= 0, l = new Uint8Array(N), thick = new Uint8Array(N); for (let i = 0; i < N; i++) if (G.front[i] >= 0 && !(not && not[i]) && bl(i) === S.slab) l[i] = 1;
  for (let y = 0; y + 2 < H; y++) for (let x = 0; x + 2 < W; x++) { let all = true; for (let j = 0; all && j < 3; j++) for (let i = 0; i < 3; i++) if (!l[(y + j) * W + x + i]) { all = false; break; } if (all) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) thick[(y + j) * W + x + i] = 1; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!l[i]) continue; let rim = !!thick[i]; for (let b = -1; !rim && b <= 1; b++) for (let a = -1; a <= 1; a++) if (!on(x + a, y + b)) { rim = true; break; } if (rim) thick[i] = 1; } for (let i = 0; i < N; i++) if (thick[i]) l[i] = 0;
  const seen = new Uint8Array(N); for (let s = 0; s < N; s++) { if (seen[s] || G.front[s] < 0 || l[s]) continue; const c = [s]; seen[s] = 1; for (let k = 0; k < c.length; k++) { const q = c[k], x = q % W; for (const r of [x ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (r >= 0 && r < N && !seen[r] && G.front[r] >= 0 && !l[r]) { seen[r] = 1; c.push(r); } } if (c.length < 4) for (const q of c) for (const r of [q - 1, q + 1, q - W, q + W]) if (r >= 0 && r < N) l[r] = 0; }
  return l;
}
function oneColour(M) { const by = new Map(), ci = monoIdx(); for (const p of M.parts) { if (!by.has(p.role)) by.set(p.role, {role:p.role, ci, bodies:[]}); by.get(p.role).bodies.push(...p.bodies); } M.parts = [...by.values()]; return M; }
const buildModel = () => { const M = buildModelIn(); if (S.part && M.P.kind === 'mini') M.parts = M.parts.filter(p => p.role === S.part); return S.mono ? oneColour(M) : M; };
function buildModelIn() {
  const G = S.grid, P = params(), parts = new Map(), warn = [], ring = P.ring ? P.ring.m : null; if (P.kind === 'token') return buildToken(G, P); if (P.kind === 'ring') return buildRing(G, P); if (P.kind === 'tile') return buildTile(G, P); if (P.kind === 'clips') return buildClips(G, P); if (P.kind === 'riser') return buildRiser(G, P); if (P.kind === 'fly') return buildFly(G, P); if (P.kind === 'step') return buildStep(G, P); if (P.kind === 'leaf') return buildLeaf(G, P); if (P.mo) return buildMore(G, P); if (P.kind === 'solid') return buildSolid(G, P); if (P.kind === 'kit') return buildKit(G, P);
  const add = (role, ci, body) => { const k = role + ':' + ci; if (!parts.has(k)) parts.set(k, {role, ci, bodies:[]}); parts.get(k).bodies.push(body); };
  const eps = Math.min(0.1, 0.01 / P.cell);
  const toMM = p => [p[0] * P.cell, p[1] * P.cell];
  const mask = pred => { const m = new Uint8Array(G.W * G.H); for (let i = 0; i < m.length; i++) m[i] = pred(i) ? 1 : 0; return m; };
  const body = (m, z0, z1) => extrude(mapGroups(trace(m, G.W, G.H, eps), toMM), z0, z1);
  const inS = i => G.front[i] >= 0;
  const raisedAt = i => !!(G.raise && G.raise[i] && G.front[i] === S.slab);
  const addM = (role, ci, pred, z0, z1) => { const m = mask(pred); if (m.some(v => v)) add(role, ci, body(m, z0, z1)); };
  // small coloured areas (4-connected, one colour): sunk into the base layer when asked; 1–2 px ones are reported as weak
  const sunk = new Uint8Array(G.W * G.H), seen = new Uint8Array(G.W * G.H);
  let nSunk = 0, tinyFree = 0, tinyR = 0;
  const island = (s0, same) => { const comp = [s0]; seen[s0] = 1;
    for (let k = 0; k < comp.length; k++) { const q = comp[k], x = q % G.W, y = (q - x) / G.W;
      for (const r of [x > 0 ? q - 1 : -1, x < G.W - 1 ? q + 1 : -1, y > 0 ? q - G.W : -1, y < G.H - 1 ? q + G.W : -1]) if (r >= 0 && !seen[r] && same(r)) { seen[r] = 1; comp.push(r); } }
    return comp; };
  for (let s0 = 0; s0 < G.W * G.H; s0++) { const l = G.front[s0]; if (seen[s0] || l < 0 || l === S.slab) continue;
    const comp = island(s0, r => G.front[r] === l), small = P.sinkD > 0 && comp.length <= S.sinkMax && !(ring && comp.some(q => ring[q]));
    if (small) { nSunk++; for (const q of comp) sunk[q] = 1; } else if (comp.length <= 2) tinyFree++; }
  seen.fill(0);
  for (let s0 = 0; s0 < G.W * G.H; s0++) if (!seen[s0] && raisedAt(s0) && island(s0, raisedAt).length <= 2) tinyR++;
  P.nSunk = nSunk;
  // slab (+ coloured back band); with sinking, the top of the slab has pockets for the sunk areas
  if (P.mag) {                                    // the pocket for the magnet opens at the back, on the print bed
    const gs = mapGroups(trace(mask(inS), G.W, G.H, eps), toMM), at = [P.mag.x, P.mag.y], hole = circle(P.mag.r, 64).map(p => [p[0] + at[0], p[1] + at[1]]);
    const z0 = S.magIn ? 0.4 : 0; if (z0) add('figure', S.slab, extrude(gs, 0, z0)); P.backD = r02(z0 + P.mag.h); if (z0) P.pause = P.backD;      // closed in: a skin of two layers below, and the print pauses before the pocket is covered
    add('figure', S.slab, extrude(gs.map(g => pip(at, g.outer) && !g.holes.some(h => pip(at, h)) ? {outer:g.outer, holes:[...g.holes, hole]} : g), z0, P.backD));
  }
  const chan = P.dr ? drChan(G, P) : null;         // doors that open: the channels for their upper pins, see 06r-leaves.js
  if (nSunk) { add('figure', S.slab, body(mask(inS), P.backD, P.T - P.sinkD)); addM('figure', S.slab, i => inS(i) && !sunk[i], P.T - P.sinkD, P.T); }
  else if (chan) { const z = Math.min(P.backD, LEAF.skin); if (z < LEAF.skin) add('figure', S.slab, body(mask(inS), z, LEAF.skin)); add('figure', S.slab, body(mask(i => inS(i) && !chan[i]), Math.max(P.backD, LEAF.skin), P.T)); for (const b of drSides(G, P, LEAF.skin)) add('figure', S.slab, b); addM('figure', S.slab, i => chan[i] === 1 && G.front[i] === S.slab, P.T + LEAF.cover, P.T + 1); }
  else add('figure', S.slab, body(mask(inS), P.backD, P.T));
  if (P.mag) P.backD = 0; else if (P.backD > 0) {
    const bl = i => ring && ring[i] ? S.slab : S.backMode === 'mirror' ? G.front[i] : (G.back && G.back[i] >= 0 ? G.back[i] : S.slab);
    if (S.mono) { const L = backLines(G, bl, ring), z = Math.min(P.backD, 0.4); add('figure', S.slab, body(mask(i => inS(i) && (!L[i] || chan && chan[i])), 0, z)); if (P.backD > z) add('figure', S.slab, body(mask(i => inS(i) && !(chan && chan[i])), z, P.backD)); }
    else { const cols = new Set(); for (let i = 0; i < G.W * G.H; i++) if (inS(i)) cols.add(bl(i));
      const low = chan && P.backD > LEAF.skin; for (const ci of cols) { add('figure', ci, body(mask(i => inS(i) && bl(i) === ci), 0, low ? LEAF.skin : P.backD)); if (low) addM('figure', ci, i => inS(i) && bl(i) === ci && !chan[i], LEAF.skin, P.backD); } }
  }
  // clean colour edges: a colour is pulled back where it touches another colour (a hairline black seam between them, never
  // thinner than one nozzle line); along black it keeps its full size unless "keep full size along black" is off, which
  // also pulls it back from the outline and gives sunk details clearance inside their pocket; small details that touch
  // a larger area of another colour can print one layer lower
  const REC = S.recess ? recessSet(G) : {mask:new Uint8Array(G.W * G.H), n:0};
  P.nRecess = REC.n;
  for (const ci of P.reliefIdx) for (const sk of [0, 1]) for (const rc of [0, 1]) for (const ch of chan ? [0, 1] : [0]) {
    if ((sk && !nSunk) || (rc && !REC.n)) continue;
    const z0 = ch ? P.T + LEAF.cover : sk ? P.T - P.sinkD : P.T, zt = rc ? Math.max(P.T + P.layer, P.tops[ci] - P.layer) : P.tops[ci], z1 = ch ? Math.max(zt, P.T + 1) : zt;
    const sel = i => G.front[i] === ci && !!sunk[i] === !!sk && !!REC.mask[i] === !!rc && (!chan || (chan[i] === 1) === !!ch);
    const gs = insetGroups(G, P, ci, sel, S.blackKeep ? 0 : S.edgeIn, S.colGap, sk && !S.blackKeep ? S.sinkClear : 0);
    if (gs.length) add('figure', ci, extrude(gs, z0, z1));
  }
  if (P.rN) addM('figure', S.slab, raisedAt, P.T, P.raiseTop); pegBodies(G, P, add, warn); mvBodies(G, P, parts, add, warn); bspBodies(G, P, parts); if (P.rd) for (const q of P.rd.sides) add('figure', S.slab, extrude([{outer:q, holes:[]}], 0, P.T));
  if (ring) add('figure', S.slab, extrude(P.ring.groups, 0, P.T));
  let wmStroke = 0; P.top = 0; if (P.kind === 'mini') {
  // tab
  const ch = P.tabCh;
  if (P.tabD > 0) for (const [x0, x1] of P.duo ? P.duo.tabs.map(t => [t.x0, t.x1]) : P.rd && P.rd.tabs ? P.rd.tabs : P.dr ? drTab(P, P.tabCx - P.tabW / 2, P.tabCx + P.tabW / 2) : [[P.tabCx - P.tabW / 2, P.tabCx + P.tabW / 2]]) add('figure', S.slab, extrude([{outer:[[x0, 0], [x0, -P.tabD + ch], [x0 + ch, -P.tabD], [x1 - ch, -P.tabD], [x1, -P.tabD + ch], [x1, 0]], holes:[]}], 0, P.T));
  // base
  const mg = P.bm && P.bm.at.length ? P.bm : null; if (P.duo) for (const b of duoBase(P)) add('base', S.baseC, b); else if (mg) for (const b of bmBase(P)) add('base', S.baseC, b); else add('base', S.baseC, baseUpper(P.rb, P.rt, BAND, P.Hb, P.cps ? Object.assign({more:P.cps}, P.slot) : P.slot, 128, P.bd, S.bsEdge));
  if (P.duo) { duoBand(add, P, warn); duoSay(P, warn); } else if (P.bd) stripBand(add, P); else wmStroke = wmBand(add, 'base', P.D, P.rb, 0, 0, 1, mg); if (P.bm && !mg) warn.push(T('There is no room for a {0} mm magnet under this base.', fx(P.bm.D, 0)));
  for (const [ci, z, gs] of topBodies(P)) { add('base', ci, extrude(gs, P.Hb, P.Hb + z)); P.top = Math.max(P.top, z); }      // the texture on top, see 06b-top.js
  } else if (P.kind === 'key') { loopSay(P.ring, warn); if (!P.ring || P.ring.a < 5) warn.push(T('The ring only touches the figure on a narrow spot and may break off. Move it, or give the top of the drawing more width.')); }
  else if (!P.mag) warn.push(T('There is no room for a {0} mm magnet with a full wall around it. Choose a smaller magnet or a bigger size.', fx(S.magD, 0)));
  // warnings
  if (S.pixel && P.cell < 0.8) warn.push(T('Pixels are {0} mm wide. Single-pixel details under about 0.8 mm may not print cleanly with a 0.4 mm nozzle.', fx(P.cell, 2)));
  { const comp = new Int32Array(G.W * G.H).fill(-1); let parts = 0;
    for (let s0 = 0; s0 < G.W * G.H; s0++) { if (G.front[s0] < 0 || comp[s0] >= 0) continue; parts++; const st = [s0]; comp[s0] = parts;
      while (st.length) { const q = st.pop(), x = q % G.W, y = (q - x) / G.W;
        for (const r of [x > 0 ? q - 1 : -1, x < G.W - 1 ? q + 1 : -1, y > 0 ? q - G.W : -1, y < G.H - 1 ? q + G.W : -1]) if (r >= 0 && G.front[r] >= 0 && comp[r] < 0) { comp[r] = parts; st.push(r); } } }
    if (parts > 1 && !P.duo) warn.push(T('The artwork has {0} separate pieces that are not joined by the outline; all but the main one will print loose.', parts)); }
  if (tinyFree) warn.push(T(tinyFree === 1 ? '1 coloured detail is only 1–2 pixels and stands free on the base layer, so it may snap off. Sink small details above, or make it bigger in the pixel editor.' : '{0} coloured details are only 1–2 pixels and stand free on the base layer, so they may snap off. Sink small details above, or make them bigger in the pixel editor.', tinyFree));
  if (tinyR) warn.push(T(tinyR === 1 ? '1 raised outline detail is only 1–2 pixels and may snap off.' : '{0} raised outline details are only 1–2 pixels and may snap off.', tinyR));
  { const D = detailCheck(G, P);
    if (D.thin) warn.push(T(D.thin === 1 ? '1 colour detail is narrower than {0} mm (about two lines of a {1} mm nozzle), so it may blob or merge with its neighbours. A bigger size, 2-px details or a 0.2 mm nozzle print it cleaner.' : '{2} colour details are narrower than {0} mm (about two lines of a {1} mm nozzle), so they may blob or merge with their neighbours. A bigger size, 2-px details or a 0.2 mm nozzle print them cleaner.', fx(P.thin, 2), fx(S.nozzle || 0.4, 1), D.thin));
    if (D.gaps) warn.push(T(D.gaps === 1 ? '1 black gap between colours is narrower than {0} mm, so the colours on either side may bleed together. Widen it to 2 px or print bigger.' : '{1} black gaps between colours are narrower than {0} mm, so the colours on either side may bleed together. Widen them to 2 px or print bigger.', fx(P.thin, 2), D.gaps)); }
  if (G.dropped) warn.push(T('The artwork has more than 12 colours; {0} rare colours were merged into their nearest match.', G.dropped));
  if (G.mismatch) warn.push(T('The back does not match the front outline in {0} cells: {1} fall outside it and are left out, {2} inside it have no back colour and use the base colour. They are highlighted under Back fit.', G.mismatch, G.extra, G.missing));
  if (P.kind === 'mini' && P.extent > P.room + 0.05 && !(S.tabFix < 0)) warn.push(T('The ground line (the bottom row) is {0} px, {1} mm wide, but the base top only has room for {2} mm under the figure, so it overhangs the edge. Shorten it to {3} px or less, centred under the figure (the Pixel editor\'s "Add ground line" does this).', Math.round(P.extent / P.cell), fx(P.extent), fx(P.room), Math.floor(P.room / P.cell)));
  if (P.kind === 'mini' && P.extent < 6 * P.f && !S.tabFix) warn.push(T('The bottom row is only {0} mm wide, so the tab is {1} mm. Consider adding a ground line to the artwork.', fx(P.extent), fx(P.tabW)));
  if (S.bnOn && P.kind === 'mini') { const n = namePlan(P); if (n && n.bad) warn.push(T('The name does not fit on this base. Choose a shorter one or a bigger size.')); else if (n && n.low < 0.6) warn.push(T('The letters on the base are only {0} mm per pixel, too fine for a 0.4 mm nozzle. Choose a shorter name or a bigger size.', fx(n.low, 2))); if (n && !n.bad && contrast(S.colors[bestInk(S.bnC)], S.colors[S.baseC]) < 1.6) warn.push(T('The name has nearly the same colour as the base. Choose another one.')); }
  if (wmStroke && wmStroke < 0.6) warn.push(T('Wordmark strokes are about {0} mm. Make it wider for cleaner letters.', fx(wmStroke, 2)));
  if ((P.bd ? Math.max(P.figW, P.D) : P.figW + P.D + 12) > BED - 6 || Math.max(P.figH + P.tabD, P.bd ? 0 : P.D) > BED - 6) warn.push(T('Figure and base do not fit side by side on a 256 mm plate; print them on separate plates.'));
  if (P.ft < (P.kind === 'magnet' ? 0.05 : P.kind === 'key' ? 0.07 : S.tabFix < 0 && P.figW > 20 ? P.figW > 52 ? 0.021 : S.factor > 1.2 ? 0.044 : 0.055 : P.bd && P.figW > 20 ? 0.06 : 0.08) * P.figH) warn.push(T('The figure is {0} mm thick for {1} mm tall and may be fragile.', fx(P.ft), fx(P.figH)) + (S.thickScale ? '' : ' ' + T('Turn on "Scale thickness up with size" under Size for a sturdier print.')));
  return {P, parts:[...parts.values()].sort((a, b) => (a.role > b.role ? -1 : a.role < b.role ? 1 : a.ci - b.ci)), warn};
}

/* ---------- export: STL, 3MF, zip ---------- */
const merge = bodies => { const pos = [], idx = []; for (const b of bodies) { const o = pos.length / 3; for (const v of b.pos) pos.push(v); for (const i of b.idx) idx.push(i + o); } return {pos, idx}; };
function nameOf(file) { return (file || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/\(default\)/, '').replace(/[_]+/g, ' ').trim(); }
function slug(s) { return (s || 'mini').replace(/\.svg$/i, '').replace(/\(default\)/, '').trim().replace(/[^\p{L}\p{N}_-]+/gu, '_').replace(/^_+|_+$/g, '') || 'mini'; }
function projName() { return slug(S.name || S.front.name); }

