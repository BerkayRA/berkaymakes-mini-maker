/* ================= wiggling minis: a flat figure in segments that are joined while they print =================
   Every joint is a round pin on one segment inside a round socket of the next one. The pin is thicker in the middle of its height and the socket follows it, so nothing slips out, and nothing needs supports.
   S.moR: h longest side in mm, t thickness without the relief, r 1 = a ring for a key, j: auto, or the joints as x12_9 (between column 11 and 12, in the run that holds row 9) and y20_7 (between row 19 and 20, in the run that holds column 7); a w behind it: the gap goes through everything on that line; with ~ in front: as many of them as fit; p: a gap of its own, for the test pieces.
   In a joint u runs from the socket (side B) to the pin's own segment (side A), v along the gap; (0, 0) is the axis. */
const WG = {try:[0.25, 0.3, 0.35, 0.45], wall:1.15, root:1.3, al:46 * Math.PI / 180, turn:22 * Math.PI / 180, open:1.5, R:[4.6, 4.2, 3.8, 3.4, 3, 2.7, 2.4, 2.2], step:0.4, foot:0.1, crumb:0.3};
Object.assign(MORE, {wig:{n:'Wiggling mini', h:[120, 40, 248], t:5, r:0, j:'auto', p:0}}); KINDS.wig = MORE.wig.n; FLAT.wig = NOCLASS.wig = 1;
const wgPlay = () => WG.now || fitOf('wigfit', 0.35, 0.15, 0.7);              // WG.now: the gap of a test piece, while it is worked out
/* the measures of a joint with a pin of radius R in a plate t thick */
function wgPin(R, t, c0 = wgPlay()) { const dR = Math.min(1, 0.3 * R, t * 0.42), low = R - dR + c0, uL = (R + c0) * Math.cos(WG.al); return {R, dR, c0, uL, v0:(R + c0) * Math.sin(WG.al), nw:Math.max(0.8, low * Math.sin(WG.al - WG.turn - 0.017)), back:R + c0 + WG.wall, front:uL + c0 + WG.root, r:z => R - dR * Math.min(1, Math.abs(z - t / 2) / (t / 2))}; }
/* ---- taking a strip out of a shape ---- */
const wgBox = l => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of l) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
/* groups without the polygon B (counter-clockwise, no edge of it lies on an edge of theirs) */
function wgDiff(gs, B) {
  const bb = wgBox(B), out = [], nb = B.length; for (const g of gs) {
    const gb = wgBox(g.outer); if (gb[0] > bb[2] || gb[2] < bb[0] || gb[1] > bb[3] || gb[3] < bb[1]) { out.push(g); continue; }
    const P = [], cutB = Array.from({length:nb}, () => []), segs = [], b0 = []; for (const p of B) { b0.push(P.length); P.push(p); } let any = false;
    [g.outer, ...g.holes].forEach((r0, k) => { const r = (area(r0) > 0) === (k === 0) ? r0 : r0.slice().reverse(), id = P.length, n = r.length; for (const p of r) P.push(p);
      for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], cut = []; if (!(Math.min(p[0], q[0]) > bb[2] || Math.max(p[0], q[0]) < bb[0] || Math.min(p[1], q[1]) > bb[3] || Math.max(p[1], q[1]) < bb[1])) for (let j = 0; j < nb; j++) { const s = B[j], e = B[(j + 1) % nb], ex = e[0] - s[0], ey = e[1] - s[1], det = dx * ey - dy * ex; if (Math.abs(det) < 1e-14) continue; const wx = s[0] - p[0], wy = s[1] - p[1], t = (wx * ey - wy * ex) / det, u = (wx * dy - wy * dx) / det; if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue; const v = P.length; P.push([p[0] + dx * t, p[1] + dy * t]); cut.push([t, v]); cutB[j].push([u, v]); any = true; }
        cut.sort((a, b) => a[0] - b[0]); let a = id + i; for (const [, v] of cut) { segs.push([a, v]); a = v; } segs.push([a, id + (i + 1) % n]); } });
    const inG = p => pip(p, g.outer) && !g.holes.some(h => pip(p, h)), mid = (a, b) => [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2];
    if (!any) { if (pip(g.outer[0], B)) continue; if (!inG(B[0])) { out.push(g); continue; } }
    const next = new Map(), put = (a, b) => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); }; for (const [a, b] of segs) if (!pip(mid(a, b), B)) put(a, b);
    for (let j = 0; j < nb; j++) { const l = cutB[j].sort((a, b) => a[0] - b[0]); let a = b0[j]; for (const v of [...l.map(q => q[1]), b0[(j + 1) % nb]]) { if (inG(mid(a, v))) put(v, a); a = v; } }
    const loops = []; for (const s of [...next.keys()]) while (next.get(s) && next.get(s).length) { const l = []; let k = s; for (let guard = 0; guard < 1e5; guard++) { const o = next.get(k); if (!o || !o.length) break; l.push(P[k]); k = o.pop(); if (k === s) break; } if (l.length > 2) loops.push(l); }
    const os = loops.filter(l => area(l) > 0).map(l => ({outer:l, holes:[], a:area(l)})); for (const h of loops) if (area(h) < 0) { let best = null; for (const o of os) if ((!best || o.a < best.a) && pip(h[0], o.outer)) best = o; if (best) best.holes.push(h); }
    for (const o of os) if (o.a > WG.crumb * 0.5) out.push({outer:o.outer, holes:o.holes.filter(h => -area(h) > 0.02)});
  } return out;
}
/* ---- the joints of a drawing ---- */
const wgOn = (G, x, y) => x >= 0 && y >= 0 && x < G.W && y < G.H && G.front[y * G.W + x] >= 0;
/* the run of cells that touch across a line, around the cell at: [first, last] or null */
function wgRun(G, d, p, at) { const on = d === 'y' ? i => wgOn(G, i, p - 1) && wgOn(G, i, p) : i => wgOn(G, p - 1, i) && wgOn(G, p, i); if (!on(at)) return null; let a = at, b = at; while (on(a - 1)) a--; while (on(b + 1)) b++; return [a, b]; }
/* which segment every cell belongs to, when these cuts are made: {id: Int16Array, n, size} */
function wgSegs(G, cuts) {
  const W = G.W, H = G.H, id = new Int16Array(W * H).fill(-1), size = [], stop = new Set(); for (const c of cuts) for (let i = c.a; i <= c.b; i++) stop.add(c.d === 'y' ? 'y' + c.p + '_' + i : 'x' + c.p + '_' + i);
  for (let s = 0; s < W * H; s++) { if (G.front[s] < 0 || id[s] >= 0) continue; const n = size.length, st = [s]; id[s] = n; let k = 0; while (st.length) { const i = st.pop(), x = i % W, y = (i - x) / W; k++; const go = (a, b, q) => { if (!wgOn(G, a, b)) return; const j = b * W + a; if (id[j] >= 0 || stop.has(q)) return; id[j] = n; st.push(j); }; go(x, y - 1, `y${y}_${x}`); go(x, y + 1, `y${y + 1}_${x}`); go(x - 1, y, `x${x}_${y}`); go(x + 1, y, `x${x + 1}_${y}`); } size.push(k); }
  return {id, n:size.length, size};
}
/* the largest pin when the next joint is so far away */
const wgMost = far => (far - 0.7 - 3 * wgPlay() - WG.wall - WG.root) / 1.7;
/* a joint at a line: the largest pin that has its walls around it and is no larger than most, on the better side. {d, p, at, a, b, x, y, nx, ny, …measures} or null. x, y in mm, y up */
function wgSpot(G, c, t, d, p, at, most = 9) {
  const run = wgRun(G, d, p, at); if (!run) return null; const [a, b] = run, wide = (b - a + 1) * c, mid = (a + b + 1) / 2 * c, line = d === 'y' ? (G.H - p) * c : p * c, solid = (l, v) => d === 'y' ? wgOn(G, Math.floor(v / c), G.H - 1 - Math.floor(l / c)) : wgOn(G, Math.floor(l / c), G.H - 1 - Math.floor(v / c)), H = G.H * c; let best = null;
  for (const R of WG.R) { if (best || 2 * (R + 1.5) > wide || R > Math.max(most, 2.2)) continue; const q = wgPin(R, t); for (const off of [0, 1, -1, 2, -2, 3, -3]) for (const s of [1, -1]) {
    const m0 = mid + off * c * 0.25, m = d === 'y' ? m0 : H - m0, ax = line - s * (q.uL + q.c0 / 2); let ok = true;      // m: along the line in mm (y up for a vertical line); ax: across it
    for (let v = -q.back; ok && v <= q.back + 1e-6; v += q.back / 7) { for (let u = -q.back; ok && u <= q.uL - 0.05; u += q.back / 7) if (Math.hypot(u, v) <= q.back && !solid(ax + s * u, m + v)) ok = false; if (ok && Math.abs(v) <= q.nw + 0.9 && (!solid(line + s * 0.4, m + v) || !solid(line + s * (q.c0 / 2 + WG.root), m + v))) ok = false; } if (!ok) continue;
    const e = Math.abs(off) + (best ? 0 : 0); if (!best || e < best.e) best = {e, q, s, m, ax}; } }
  if (!best) return null; const {q, s, m, ax} = best, o = {d, p, at, a, b, wide, s, x:d === 'y' ? m : ax, y:d === 'y' ? ax : m, nx:d === 'y' ? 0 : s, ny:d === 'y' ? s : 0, q}; o.key = `${d}${p}_${a + b >> 1}`; return wgSpan(o, G, c, a, b);      // lo, hi: how far the gap goes to both sides of the axis, a little into the open
}
/* the gap goes from cell a to cell b of its line */
function wgSpan(o, G, c, a, b) { const H = G.H * c, m = o.d === 'y' ? o.x : o.y, lo = o.d === 'y' ? a * c : H - (b + 1) * c, hi = o.d === 'y' ? (b + 1) * c : H - a * c; o.a = a; o.b = b; o.lo = m - lo + 0.35 * c; o.hi = hi - m + 0.35 * c; return o; }
/* the same joint, with a gap through everything else that crosses the line (an arm, a staff) */
function wgWhole(G, c, o) { const n = o.d === 'y' ? G.W : G.H; let a = n, b = -1; for (let i = 0; i < n; i++) if (wgRun(G, o.d, o.p, i)) { a = Math.min(a, i); b = Math.max(b, i); } if (a === o.a && b === o.b) return null; const q = wgSpan(Object.assign({}, o), G, c, a, b); q.key += 'w'; q.whole = 1; return q; }
/* does this cut part the figure in two? */
const wgBridge = (G, l, o) => { const g = wgSegs(G, [...l, o]), n0 = wgSegs(G, l).n; return g.n === n0 + 1 ? g : null; };
/* is there room for both? In a joint the socket needs back, the pin's own side front */
function wgApart(o, k) { const dx = o.x - k.x, dy = o.y - k.y, L = Math.hypot(dx, dy); if (o.d !== k.d) return L >= o.q.back + k.q.back + 0.4; const along = o.d === 'y' ? dy : dx, across = Math.abs(o.d === 'y' ? dx : dy), to = (j, sg) => j.s * sg > 0 ? j.q.front : j.q.back; return across > Math.max(o.wide, k.wide) / 2 + Math.max(o.q.back, k.q.back) || Math.abs(along) >= to(o, -Math.sign(along)) + to(k, Math.sign(along)) + 0.3; }
/* every place where a joint is possible */
function wgAll(G, c, t, most, whole) { const l = []; for (const d of ['y', 'x']) for (let p = 1; p < (d === 'y' ? G.H : G.W); p++) { const n = d === 'y' ? G.W : G.H; for (let i = 0; i < n; i++) { const r = wgRun(G, d, p, i); if (!r) continue; i = r[1]; const o = wgSpot(G, c, t, d, p, r[0] + r[1] >> 1, most); if (!o) continue; if (wgBridge(G, [], o)) l.push(o); else if (whole) { const w = wgWhole(G, c, o); if (w && !l.some(k => k.d === d && k.p === p) && wgBridge(G, [], w)) l.push(w); } } } return l; }
/* a set of joints. Something long (a snake, a dragon in flight) gets an even rhythm along its long side; a figure gets a few, where it is narrow, and none through its face */
function wgAuto(G, c, t) {
  if (Math.max(G.W, G.H) < 2.2 * Math.min(G.W, G.H)) return wgFew(G, c, t);
  const beat = Math.max(10, 0.1 * Math.max(G.W, G.H) * c), all = wgAll(G, c, t, wgMost(beat)), long = G.H >= G.W ? 'y' : 'x', cells = G.front.reduce((n, v) => n + (v >= 0), 0), least = Math.max(14 / c / c, cells * 0.02), take = [], pos = o => o.d === 'y' ? o.y : o.x;
  const fits = o => take.every(k => wgApart(o, k)) && (g => g && Math.min(...g.size) >= least)(wgBridge(G, take, o));
  for (const d of [long, long === 'y' ? 'x' : 'y']) { const l = all.filter(o => o.d === d); let last = null; for (let k = 0; k < l.length; k++) { const o = l[k]; if (last !== null && Math.abs(pos(o) - last) < beat && take.some(j => j.d === d && Math.abs(pos(o) - pos(j)) < beat && Math.abs(j.d === 'y' ? o.x - j.x : o.y - j.y) < (o.wide + j.wide) / 2)) continue; if (!fits(o)) continue; take.push(o); last = pos(o); } }
  return take;
}
function wgFew(G, c, t) {
  let hd = null; try { const q = mixShape({W:G.W, H:G.H, F:Uint8Array.from(G.front, v => v + 1)}); hd = mixHead(q, q.cut); } catch (e) {} const inHead = o => { if (!hd) return false; let n = 0; for (let i = o.a; i <= o.b; i++) { const p = (x, y) => hd[y * G.W + x]; if (o.d === 'y' ? p(i, o.p - 1) && p(i, o.p) : p(o.p - 1, i) && p(o.p, i)) n++; } return n > 0.34 * (o.b - o.a + 1); };
  const cells = G.front.reduce((n, v) => n + (v >= 0), 0), least = Math.max(16 / c / c, cells * 0.055), beat = 0.17 * Math.max(G.W, G.H) * c, cut = o => { let n = 0; for (let i = o.a; i <= o.b; i++) if (wgRun(G, o.d, o.p, i)) n++; return n * (o.whole ? 1.5 : 1); }, l = wgAll(G, c, t, 9, true).map(o => [o, cut(o)]).filter(([o, n]) => !inHead(o) && n < (o.d === 'y' ? 1.3 * G.W : 0.45 * G.H)).sort((p, q) => p[1] - q[1]).map(q => q[0]), take = [];
  const wideOf = g => { const b = g.size.map(() => [1e9, 1e9, -1, -1]); for (let i = 0; i < g.id.length; i++) { const k = g.id[i]; if (k < 0) continue; const x = i % G.W, y = (i - x) / G.W, q = b[k]; if (x < q[0]) q[0] = x; if (y < q[1]) q[1] = y; if (x > q[2]) q[2] = x; if (y > q[3]) q[3] = y; } return Math.min(...b.map(q => Math.min(q[2] - q[0], q[3] - q[1]) + 1)); };
  for (const o of l) { if (take.length > 6) break; if (take.some(k => Math.hypot(k.x - o.x, k.y - o.y) < beat || !wgApart(o, k))) continue; const g = wgBridge(G, take, o); if (g && Math.min(...g.size) >= least && wideOf(g) >= 4) take.push(o); } return take;
}
const WG_MEMO = new WeakMap();
/* the joints that are asked for, as far as they fit: {l, lost, seg} */
function wgJoints(G, c, t, j) {
  const key = [j, fx(c, 4), t, wgPlay()].join('|'), m = WG_MEMO.get(G) || new Map(); WG_MEMO.set(G, m); if (m.has(key)) return m.get(key); let l = [], lost = 0; const soft = j && j[0] === '~'; if (soft) j = j.slice(1);
  if (!j || j === 'auto') l = wgAuto(G, c, t); else { const ask = j.split(',').map(w => /^([xy])(\d+)_(\d+)(w?)$/.exec(w)).filter(Boolean).map(q => [q[1], +q[2], +q[3], q[4]]); for (const [d, p, at, w] of ask) { const near = Math.min(99, ...ask.filter(q => q[0] === d && q[1] !== p && Math.abs(q[2] - at) < 12).map(q => Math.abs(q[1] - p) * c)), o0 = wgSpot(G, c, t, d, p, at, wgMost(near)), o = o0 && w ? wgWhole(G, c, o0) || o0 : o0; if (o && l.every(k => wgApart(o, k)) && wgBridge(G, l, o)) l.push(o); else lost++; } } if (soft) lost = 0;
  const r = {l, lost, seg:wgSegs(G, l)}; if (m.size > 40) m.clear(); m.set(key, r); return r;
}
/* the gap of a joint at the height z, as one closed strip in mm, counter-clockwise */
function wgGap(o, z) {
  const q = o.q, c0 = q.c0 + (z < 0.4 ? WG.foot : 0), r = q.r(z), ri = r + c0, g0 = c0, k = Math.tan(WG.turn / 2), uL = q.uL, v0 = q.v0, v1 = v0 + WG.open / k, uB = uL, uA = uL + g0, off = v => Math.min(WG.open, Math.max(0, v - v0) * k), P = [], n = 36, side = (lim, s, f) => { const l = [v0, ...(v1 < lim ? [v1] : []), Math.max(lim, v0 + 0.01)]; return l.map(v => [f(v), s * v]); };
  P.push(...side(o.lo, -1, v => uB - off(v)).reverse()); for (let i = 0; i <= n; i++) { const a = -WG.al - i / n * (2 * Math.PI - 2 * WG.al); P.push([ri * Math.cos(a), ri * Math.sin(a)]); } P.push(...side(o.hi, 1, v => uB - off(v)));
  const be = Math.asin(Math.min(0.95, q.nw / r)); P.push(...side(o.hi, 1, v => uA + off(v)).reverse(), [uA, q.nw]); for (let i = 0; i <= n; i++) { const a = be + i / n * (2 * Math.PI - 2 * be); P.push([r * Math.cos(a), r * Math.sin(a)]); } P.push([uA, -q.nw], ...side(o.lo, -1, v => uA + off(v)));
  /* u, v → mm; a hair's breadth of turn keeps its edges off the grid of the drawing */
  const e = 0.0011, C = Math.cos(e), Q = Math.sin(e), out = P.map(([u, v]) => { const a = u * C - v * Q, b = u * Q + v * C; return o.d === 'y' ? [o.x + b, o.y + a * o.s] : [o.x + a * o.s, o.y + b]; }); return area(out) < 0 ? out.reverse() : out;
}
function wigParams(P, o) {
  WG.now = o.p; const G = S.grid, c = o.h / Math.max(G.W, G.H), rel = {}; for (const k of Object.keys(P.tops)) rel[k] = Math.max(0.4, Math.min(0.8, Math.round((P.tops[k] - P.T) / 0.2) * 0.2)); const T_ = Math.max(3.6, r02(o.t)), J = wgJoints(G, c, T_, o.j); WG.now = 0; Object.assign(o, {c, J}); for (const k of Object.keys(P.tops)) P.tops[k] = r02(T_ + rel[k]); P.cell = c; P.figW = G.W * c; P.figH = G.H * c; const ring = o.r ? keyRing(G, P, {r:2.2, w:1.9, in:1.8}) : null; o.ring = ring;
  Object.assign(P, {T:T_, backD:moBack(G) ? 0.4 : 0, ft:r02(Math.max(T_, ...P.reliefIdx.map(i => P.tops[i]))), figH:P.figH + (ring ? ring.ext : 0), tabCx:P.figW / 2, raiseTop:T_, rN:0, nSunk:0, sinkD:0, ring:null, hull:[[0, 0], [P.figW, 0], [P.figW, P.figH + (ring ? ring.ext : 0)], [0, P.figH + (ring ? ring.ext : 0)]]}); return P;
}
function buildWig(G, P) {
  const o = P.mo, c = o.c, GB = moBack(G), parts = new Map(), warn = [], raw = [], eps = Math.min(0.1, 0.01 / c), inS = i => G.front[i] >= 0, cells = pred => { const m = new Uint8Array(G.W * G.H); let n = 0; for (let i = 0; i < m.length; i++) if (inS(i) && pred(i)) { m[i] = 1; n++; } return n ? mapGroups(trace(m, G.W, G.H, eps), p => [p[0] * c, p[1] * c]) : []; }, put = (ci, gs, a, b) => { if (gs.length && b > a + 1e-6) raw.push({ci, gs, a, b}); }, r = o.ring;
  if (P.backD) { const bl = i => r && r.m[i] ? S.slab : GB[i] >= 0 ? GB[i] : S.slab; for (const ci of new Set([S.slab, ...[...new Set(GB)].filter(v => v >= 0)])) put(ci, cells(i => bl(i) === ci), 0, P.backD); }
  put(S.slab, cells(() => true), P.backD, P.T); for (const ci of P.reliefIdx) put(ci, insetGroups(G, P, ci, i => G.front[i] === ci, S.blackKeep ? 0 : S.edgeIn, S.colGap, 0), P.T, P.tops[ci]); if (r) put(S.slab, r.groups, 0, P.T);
  const J = o.J.l, tops = []; for (const {ci, gs, a, b} of raw) { let z = a; while (z < b - 1e-6) { const e = !J.length || z >= P.T - 1e-6 ? b : Math.min(b, z < 0.4 - 1e-6 ? 0.4 : z + WG.step), h = (z + e) / 2; let l = gs; for (const q of J) l = wgDiff(l, wgGap(q, h)); if (z >= P.T - 1e-6) l = l.filter(g => Math.abs(area(g.outer)) > WG.crumb); if (l.length) thMerge(parts, ci, extrude(l, Math.round(z * 5) / 5, Math.round(e * 5) / 5)); if (l.length && (Math.abs(e - P.T) < 1e-6 || z >= P.T - 1e-6)) tops.push({ci, gs:l, z:e}); z = e; } }
  if (!J.length) warn.push(T(o.j === 'none' ? 'No joint is chosen, so nothing moves.' : 'There is no place for a joint in this drawing at this size, so nothing moves. Choose a longer one, or another mini.')); else if (o.J.lost) warn.push(T(o.J.lost === 1 ? 'One joint does not fit at this size and is left out.' : '{0} joints do not fit at this size and are left out.', o.J.lost)); if (r && r.a < 3) warn.push(T('The ring only touches the figure on a narrow spot and may break off. Move it, or give the top of the drawing more width.'));
  if (o.J.seg.n > J.length + 1) warn.push(T('The artwork has {0} separate pieces that are not joined by the outline; all but the main one will print loose.', o.J.seg.n - J.length));
  return {P, parts:[...parts.values()].filter(p => p.bodies.length).sort((a, b) => a.ci - b.ci), warn, tops};
}
TH_KIND.wig = [wigParams, buildWig];
/* a bar with two joints and the number of its gap: 1 to 4 dots */
function wgProbe(name, i, v, hex) { const W = 7, H = 24, f = new Uint8Array(W * H).fill(1); [[1, 2], [5, 2], [1, 4], [5, 4]].slice(0, i + 1).forEach(([x, y]) => { f[y * W + x] = 2; }); return {id:null, name, W, H, cls:'medium', pal:[hex, '#000000'], f, b:null, s:{kind:'wig', moR:`h=40;p=${v};j=y9_3,y16_3`, wm:false, col:{slab:hex, base:hex, wm:hex}}, t:Date.now(), u:Date.now()}; }
/* a wiggling piece from a mini. o: {h, t, r, j} */
function wigDoc(d, o = {}) { d = flyOff(d); const M = MORE.wig, q = [o.h && o.h !== M.h[0] ? 'h=' + o.h : '', o.t && o.t !== M.t ? 't=' + o.t : '', o.r ? 'r=1' : '', o.j && o.j !== 'auto' ? 'j=' + o.j : ''].filter(Boolean).join(';'); return Object.assign({}, d, {id:null, gid:undefined, star:undefined, name:T('Wiggling: {0}', cpClean(d.name)).slice(0, 60), s:Object.assign({}, d.s && d.s.col ? {col:d.s.col} : {}, {kind:'wig', moR:q}), t:Date.now(), u:Date.now()}); }
