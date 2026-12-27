/* ================= Print time and weight: what the nozzle does, layer by layer, and what real plates have taught =================
   The Box Maker and its engine use this file as well, so it needs nothing from the rest of the app. */
/* mm, seconds: the 0.20 mm Standard profile of an X2D with a 0.4 mm nozzle and 12 mm³ of PLA a second. mini: as the plate files set it, with slow walls and tops and the topmost layer ironed; box: as it comes */
const PT = {h:0.2, j:9, s0:0.377, s1:0.407, vi:147, vf:159, vb:50, ao:5000, ai:10000, at:2000, v1:50, a1:500, turn:0.012, rho:1.216e-3, dens:0.15, low:8, lay:1.5, grow:3, mini:{vo:80, vt:100, tops:7, iron:1}, box:{vo:159, vt:159, tops:5, iron:0}};
const PT_F = {first:1.07, outer:1.08, inner:0.75, solid:0.9, bridge:1.8, top:1.22, sparse:0.9, ring:0.33, iron:1.05};      // fitted to 63 pieces cut by a real slicer: minis of every size, tiles, walls, furniture, boxes
/* a straight line of s mm between two corners */
const ptLine = (s, v, a) => { const j = PT.j, p = Math.min(v, Math.sqrt(j * j + a * s)); return 2 * (p - j) / a + Math.max(0, s - (p * p - j * j) / a) / p; };
/* outlines -> their area and length, and the seconds along them for an outer wall, an inner wall and the first layer. A corner is a turn of more than 20 degrees. holes: rings after the first are holes, whichever way they turn */
function ptShape(c, r, o, hole) {
  const n = r.length, d = [], L = []; let A = 0; for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n], x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y); A += p[0] * q[1] - q[0] * p[1]; c.P += l; L.push(l); d.push(l ? [x / l, y / l] : d[i - 1] || [1, 0]); }
  c.A += hole === undefined ? A / 2 : (hole ? -1 : 1) * Math.abs(A) / 2; c.n++; const bend = i => { const a = d[(i + n - 1) % n], b = d[i]; return a[0] * b[0] + a[1] * b[1] < 0.94; }, put = s => { c.o += ptLine(s, o.vo, PT.ao); c.i += ptLine(s, PT.vi, PT.ai); c.f += ptLine(s, PT.v1, PT.a1); };
  let first = 0; while (first < n && !bend(first)) first++; if (first === n) { put(L.reduce((a, b) => a + b, 0)); return; } let s = 0; for (let k = 0; k < n; k++) { const i = (first + k) % n; if (k && bend(i)) { put(s); s = 0; } s += L[i]; } put(s);
}
const ptNew = () => ({A:0, P:0, o:0, i:0, f:0, n:0});
/* a mesh cut at height z; np: numbers per corner */
function ptCut(b, z, o, np = 3) {
  const P = b.pos, I = b.idx, at = new Map(), S = [], key = p => Math.round(p[0] * 500) * 4194304 + Math.round(p[1] * 500), c = ptNew();
  for (let i = 0; i < I.length; i += 3) { const q0 = I[i] * np, q1 = I[i + 1] * np, q2 = I[i + 2] * np, u0 = P[q0 + 2] > z, u1 = P[q1 + 2] > z, u2 = P[q2 + 2] > z; if (u0 === u1 && u1 === u2) continue; let up, dn;
    for (let k = 0; k < 3; k++) { let a = k === 0 ? q0 : k === 1 ? q1 : q2, e = k === 0 ? q1 : k === 1 ? q2 : q0; const ua = P[a + 2] > z, ue = P[e + 2] > z; if (ua === ue) continue; if (P[a] > P[e] || P[a] === P[e] && (P[a + 1] > P[e + 1] || P[a + 1] === P[e + 1] && P[a + 2] > P[e + 2])) { const t = a; a = e; e = t; } const f = (z - P[a + 2]) / (P[e + 2] - P[a + 2]), p = [P[a] + (P[e] - P[a]) * f, P[a + 1] + (P[e + 1] - P[a + 1]) * f]; if (ue) up = p; else dn = p; }
    const s = {a:dn, k:key(dn), e:key(up), u:false}; if (s.k === s.e) continue; S.push(s); const l = at.get(s.k); if (l) l.push(s); else at.set(s.k, [s]); }
  for (const s0 of S) { if (s0.u) continue; const r = []; let s = s0; while (s && !s.u) { s.u = true; r.push(s.a); s = (at.get(s.e) || []).find(x => !x.u); } if (r.length > 2) ptShape(c, r, o); } return c;
}
/* bodies that stand together on the plate -> seconds for every layer, and grams for every body */
function ptWork(bodies, o = PT.mini, np = 3) {
  const h = PT.h, B = bodies.map(b => { let a = 1e9, c = -1e9; if (b.z) [a, c] = b.z; else for (let i = 2; i < b.pos.length; i += np) { if (b.pos[i] < a) a = b.pos[i]; if (b.pos[i] > c) c = b.pos[i]; } return {b, a, c}; }), lo = Math.min(0, ...B.map(q => q.a)), n = Math.max(0, Math.round((Math.max(0, ...B.map(q => q.c)) - lo) / h)), tot = new Float64Array(n), s = new Float64Array(n), g = new Float64Array(bodies.length);
  for (const q of B) { const k0 = Math.max(0, Math.round((q.a - lo) / h)), k1 = Math.min(n, Math.round((q.c - lo) / h)), step = k1 - k0 > 90 ? 3 : 1; q.l = []; q.k = k0; let c = null; if (q.b.g) { c = ptNew(); for (const r of q.b.g) { ptShape(c, r.outer, o, false); for (const e of r.holes) ptShape(c, e, o, true); } } for (let k = k0; k < k1; k++) { if (!q.b.g && !((k - k0) % step)) c = ptCut(q.b, lo + Math.min(k1 - 0.5, k + step / 2) * h, o, np); q.l.push(c); tot[k] += Math.max(0, c.A); } }
  const least = (k, a, b) => { let m = tot[k]; for (let i = k + a; i <= k + b; i++) m = Math.min(m, i < 0 || i >= n ? 0 : tot[i]); return m; }, sol = new Float64Array(n), lw = new Float64Array(n); for (let k = 0; k < n; k++) sol[k] = tot[k] > 0 ? Math.min(1, (1 - least(k, -3, o.tops) / tot[k]) * PT.grow) : 1;      // the part of the fill that is solid: near a floor or a top
  for (let k = 0; k < n; k++) if (tot[k] > 0) { const F = PT_F, tt = Math.min(sol[k], 1 - least(k, 0, 1) / tot[k]), bb = k > 2 ? Math.max(0, Math.min(sol[k], (sol[k] * tot[k] - sol[k - 1] * tot[k - 1]) / tot[k]) - tt) : 0, top = o.iron && k === n - 1;
    B.forEach((q, j) => { const c = q.l[k - q.k]; if (!c || c.A <= 0.01) return; const Lo = Math.min(c.P, c.A / PT.s0), r = c.A - Lo * PT.s0, Li = Math.min(c.P, r / PT.s1), f = Math.max(0, r - Li * PT.s1), ch = Math.max(0.5, Math.PI * f / c.P), run = (L, v, a) => L / ch * (ptLine(ch, v, a) + PT.turn); let t = F.ring * c.n, w = c.A - f;
      if (!k) t += F.first * ((Lo + Li) / c.P * c.f * 0.86 + (f > 0.05 ? run(f / 0.457, PT.v1, PT.a1) : 0)); else { t += F.outer * c.o * Lo / c.P + F.inner * c.i * Li / c.P; if (f > 0.05) t += F.solid * run(f * Math.max(0, sol[k] - bb - tt) / PT.s0, PT.vf, PT.ai) + F.bridge * run(f * bb / 0.45, PT.vb, PT.ai) + F.top * run(f * tt / PT.s0, o.vt, PT.at) + F.sparse * run(f * (1 - sol[k]) * PT.dens / PT.s1, PT.vi, PT.ai); }
      w += f * (k ? sol[k] + (1 - sol[k]) * PT.dens : 1); if (top) { t += F.iron * c.A / 0.15 / 30; w += c.A * 0.15; } s[k] += t; g[j] += w * h * PT.rho; lw[k] += w * h * PT.rho; }); }
  return {s, g, w:lw};
}
/* minutes of work for things on one plate: [[seconds per layer, how many of it], …]. Every layer takes a moment for itself, and a small one waits until it is cool */
function ptPlate(l) { const n = Math.max(0, ...l.map(x => x[0].length)); let t = 0; for (let k = 0; k < n; k++) { let s = 0; for (const [a, q] of l) s += (a[k] || 0) * q; if (s) t += Math.max(PT.low, s + PT.lay); } return t / 60; }

/* colour changes on one plate: every layer needs each of its colours once, whatever the number of minis. zs: [[colour, from, to]]; ext: the colour of the second nozzle, which needs no change: x counts the ways over and back, at the changes in each layer */
function plateSwaps(zs, ext) {
  let last = null, n = 0, top = 0, k = 0, x = 0; const at = []; const tall = Math.max(0, ...zs.map(z => z[2])); for (let z = 0.1; z < tall; z += 0.2, k++) { const s = new Set(); for (const [c, a, b] of zs) if (a < z && b > z) s.add(c); if (!s.size) continue; if (s.size > 1) top = z; if (ext && s.delete(ext)) { if (!s.size) continue; x += 2; } const c1 = s.size - (k && s.has(last) || !k ? 1 : 0); n += c1; at[k] = c1; const l = [...s].filter(c => c !== last); last = l.length ? l[l.length - 1] : last; } return {n, top, x, at};
}

/* ---- learning. Minutes = start of a plate + k x work + c x colour changes, grams = g x weight + p x colour changes. These are the first guesses and how firm they are;
   every plate with a known time pulls them towards what really happened, newer plates more than old ones, and one odd entry only a little ---- */
const PT_0 = {s:7, k:1, c:1.4, g:1, p:0.5}, PT_SD = {s:3, k:0.3, c:0.5, g:0.12, p:0.25}, PT_X = 0.12;      // PT_X: minutes to go over to the second nozzle
const ptSay = (K, e) => K.s * (e.p || 1) + K.k * e.m + K.c * e.c + PT_X * (e.x || 0), ptGram = (K, e) => K.g * e.w + K.p * e.c;
function ptSolve(rows, m0, sd) {                      // least squares held back by the first guess: rows [x…, y, weight]
  const n = m0.length, A = Array.from({length:n}, (_, i) => Array.from({length:n + 1}, (_, j) => j === i ? 1 / sd[i] ** 2 : 0)); for (let i = 0; i < n; i++) A[i][n] = m0[i] / sd[i] ** 2;
  for (const r of rows) for (let i = 0; i < n; i++) for (let j = 0; j <= n; j++) A[i][j] += r[n + 1] * r[i] * r[j]; for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k <= n; k++) A[j][k] -= f * A[i][k]; } } return m0.map((_, i) => A[i][n] / A[i][i]);
}
function ptFitOn(l) {
  const K = Object.assign({}, PT_0), W = l.map((e, i) => 0.97 ** i), lim = (v, a, b) => Math.max(a, Math.min(b, v)), go = (use, x, y, off, keys, se) => { const L = l.map((e, i) => [e, W[i]]).filter(([e]) => use(e)); if (!L.length) return; for (let r = 0; r < 6; r++) { const v = ptSolve(L.map(([e, w]) => { const s = se(e), d = Math.abs(keys.reduce((a, k, i) => a + K[k] * x(e)[i], 0) + off(e) - y(e)) / s; return [...x(e), y(e) - off(e), (r && d > 1.5 ? 1.5 / d : 1) * w / s ** 2]; }), keys.map(k => PT_0[k]), keys.map(k => PT_SD[k])); keys.forEach((k, i) => { K[k] = v[i]; }); } };
  go(e => e.a > 0, e => [e.p || 1, e.m, e.c], e => e.a, e => PT_X * (e.x || 0), ['s', 'k', 'c'], e => 2 + 0.05 * e.a); go(e => e.r > 0, e => [e.w, e.c], e => e.r, () => 0, ['g', 'p'], e => 0.5 + 0.03 * e.r); K.s = lim(K.s, 0, 60); K.k = lim(K.k, 0.25, 5); K.c = lim(K.c, 0.02, 6); K.g = lim(K.g, 0.5, 2); K.p = lim(K.p, 0, 3); return K;
}
/* the numbers to use now, and how far off they usually are: each plate is foretold from the others */
function ptFit(list) { const l = list.filter(e => e.a > 0 && e.m >= 0).slice(0, 80), K = ptFitOn(l); K.n = l.length; if (l.length > 2) { const off = l.slice(0, 40).map((e, i) => Math.abs(ptSay(ptFitOn(l.filter((_, j) => j !== i)), e) / e.a - 1)); K.off = off.reduce((a, b) => a + b, 0) / off.length; K.was = l.slice(0, 40).reduce((a, e) => a + Math.abs(ptSay(PT_0, e) / e.a - 1), 0) / Math.min(40, l.length); } return K; }
const PT_KEY = 'forge-times', PTL = {l:[], k:Object.assign({n:0}, PT_0)};
function ptLoad() { let v = null; try { v = JSON.parse(localStorage.getItem(PT_KEY) || 'null'); } catch (e) {} PTL.l = Array.isArray(v) ? v.filter(e => e && e.a > 0) : []; PTL.k = ptFit(PTL.l); }
function ptKeep() { PTL.l.sort((a, b) => b.t - a.t); PTL.l = PTL.l.slice(0, 200); try { localStorage.setItem(PT_KEY, JSON.stringify(PTL.l)); } catch (e) {} PTL.k = ptFit(PTL.l); }
const ptMin = e => ptSay(PTL.k, e), ptPurge = c => PTL.k.p * c;
