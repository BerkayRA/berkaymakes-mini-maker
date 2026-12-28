/* ================= does it fit into the capsule of a vending machine? ================= */
/* the corners of the finished piece, in mm: x across, y through it, z up. A flat piece stands on its edge, so every piece turns in the plane of its picture. */
function piecePts(P) {
  const G = S.grid, p = [], h = (P.capT || P.ft) / 2, o = [], disc = (r, z) => { for (let i = 0; i < 40; i++) p.push([r * Math.cos(i * Math.PI / 20), r * Math.sin(i * Math.PI / 20), z]); };
  if (P.hull) for (const q of P.hull) o.push([q[0] - P.figW / 2, q[1]]); else if (P.tok) for (let i = 0; i < 48; i++) o.push([P.figW / 2 * Math.cos(i * Math.PI / 24), P.figW / 2 * (1 + Math.sin(i * Math.PI / 24))]);
  else { for (let y = 0; y < G.H; y++) { let a = -1, b = -1; for (let x = 0; x < G.W; x++) if (G.front[y * G.W + x] >= 0) { if (a < 0) a = x; b = x; } if (a >= 0) for (const x of [a * P.cell - P.tabCx, (b + 1) * P.cell - P.tabCx]) for (const z of [(G.H - y) * P.cell, (G.H - y - 1) * P.cell]) o.push([x, z + P.Hb]); }
    if (P.ring) for (let i = 0; i <= 12; i++) o.push([P.ring.x + P.ring.R * Math.cos(Math.PI * i / 12) - P.tabCx, P.ring.y + P.ring.R * Math.sin(Math.PI * i / 12)]); if (P.bd) for (const u of [-1, 1]) for (const v of [-1, 1]) { p.push([u * P.D / 2, v * P.bd / 2, 0], [u * P.D / 2, v * P.bd / 2, BAND], [u * P.rt, v * (P.bd / 2 - P.rb + P.rt), P.Hb]); } else if (P.D) { disc(P.D / 2, 0); disc(P.D / 2, BAND); disc(P.rt, P.Hb + (P.top || 0)); } }
  for (const q of hullOf(o)) p.push([q[0], -h, q[1]], [q[0], h, q[1]]); return p;
}
function hullOf(l) { const s = l.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = q => { const r = []; for (const p of q) { while (r.length > 1 && (r[r.length - 1][0] - r[r.length - 2][0]) * (p[1] - r[r.length - 2][1]) - (r[r.length - 1][1] - r[r.length - 2][1]) * (p[0] - r[r.length - 2][0]) <= 1e-9) r.pop(); r.push(p); } r.pop(); return r; }; return s.length < 3 ? s : [...half(s), ...half(s.reverse())]; }
/* the smallest ball around the piece: what fits this ball goes in at any angle */
function ballOf(p) {
  let x = 0, y = 0, z = 0, d = 0; for (const q of p) { x += q[0] / p.length; y += q[1] / p.length; z += q[2] / p.length; } for (let i = 1; i <= 2500; i++) { let b = null; d = -1; for (const q of p) { const e = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (e > d) { d = e; b = q; } } x += (b[0] - x) / (i + 1); y += (b[1] - y) / (i + 1); z += (b[2] - z) / (i + 1); }
  d = 0; for (const q of p) d = Math.max(d, (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2); return {d:2 * Math.sqrt(d), x, z};
}
const pieceBall = P => ballOf(piecePts(P)).d;

/* the capsules, by the largest ball they take. The two-inch ones have the same outside and thread; this is the room inside them with 1 mm kept free all round: [distance from the axis, height], from the middle of the floor to the middle of the ceiling */
S.capD = 0;                                         // 0 = no capsule; kept as a print preference
const CAPS = [[0, 'No capsule'], [45, '2 inch, 2 mm walls'], [46, '2 inch, 1 mm walls'], [43, '2 inch, 3.5 mm walls']];
const CAP_IN = {
  43:[0, 1.95, 13.03, 1.95, 14.3, 2.84, 15.72, 4, 17.03, 5.25, 18.25, 6.59, 19.36, 8.04, 20.37, 9.57, 21.27, 11.2, 22.35, 13.71, 23.15, 16.38, 23.5, 18.2, 23.77, 20.97, 23.79, 27.05, 23.96, 27.51, 24.29, 27.82, 22.57, 30.21, 20.38, 34.13, 18.8, 36.44, 17.59, 37.88, 16.27, 39.22, 14.08, 41.04, 12.52, 42.1, 10.82, 43.06, 9.16, 43.83, 7.62, 44.4, 5.65, 44.98, 3.76, 45.36, 2.23, 45.55, 0, 45.65],
  45:[0, 1.95, 13.03, 1.95, 14.57, 2.96, 16.54, 3, 17.79, 4.15, 19.05, 5.49, 20.21, 6.92, 21.77, 9.22, 22.62, 10.78, 23.8, 13.52, 23.8, 27.05, 23.88, 27.34, 24.1, 27.67, 24.67, 27.94, 23.89, 30.63, 23.19, 32.4, 22.36, 34.1, 21.42, 35.72, 20.33, 37.31, 19.17, 38.75, 17.86, 40.17, 16.49, 41.43, 15.03, 42.59, 13.46, 43.66, 11.76, 44.64, 10.07, 45.44, 7.39, 46.43, 4.87, 47.06, 3.21, 47.32, 0, 47.5],
  46:[0, 1.95, 16.91, 2, 19.2, 4.16, 20.43, 5.57, 22.07, 7.82, 23.1, 9.55, 23.8, 10.93, 23.8, 27.05, 23.92, 27.43, 24.53, 27.91, 25, 27.97, 25, 30.45, 24.1, 32.8, 23.25, 34.57, 22.27, 36.24, 21.14, 37.9, 19.94, 39.4, 18.56, 40.88, 17.14, 42.18, 15.62, 43.39, 13.99, 44.51, 12.22, 45.52, 10.46, 46.36, 7.68, 47.39, 5.06, 48.04, 3.33, 48.31, 0, 48.5]}, CAP_R = 28.33, CAP_Z = 22.17, CAP_TOP = 50.5, CAP_CUT = 22.3;
/* how far a point is from the edge of that room (below 0 = outside), on a grid of half a millimetre */
const capMaps = new Map(), CF_R = 80, CF_Z = 144;
function capField(cap) {
  let v = capMaps.get(cap); if (v) return v; v = new Float32Array(CF_R * CF_Z); const l = CAP_IN[cap], n = l.length / 2;
  for (let j = 0; j < CF_Z; j++) for (let i = 0; i < CF_R; i++) { const r = i / 2, z = j / 2 - 10; let d = 1e9, on = false; for (let k = 0; k < n - 1; k++) { const a = l[2 * k], b = l[2 * k + 1], c = l[2 * k + 2], e = l[2 * k + 3], u = c - a, w = e - b, t = Math.max(0, Math.min(1, ((r - a) * u + (z - b) * w) / (u * u + w * w || 1))); d = Math.min(d, Math.hypot(r - a - t * u, z - b - t * w)); if ((b > z) !== (e > z) && r < a + (z - b) * u / w) on = !on; } v[j * CF_R + i] = on ? d : -d; }
  capMaps.set(cap, v); return v;
}
function capAt(v, r, z) { const a = Math.min(CF_R - 1.001, r * 2), b = Math.max(0, Math.min(CF_Z - 1.001, (z + 10) * 2)), far = (r * 2 - a + Math.abs((z + 10) * 2 - b)) / 2, i = a | 0, j = b | 0, s = a - i, t = b - j, o = j * CF_R + i; return (v[o] * (1 - s) + v[o + 1] * s) * (1 - t) + (v[o + CF_R] * (1 - s) + v[o + CF_R + 1] * s) * t - far; }
/* the best way to put a piece in: turned by a (radians, to the right), its foot at x and z; c = millimetres to spare beyond the 1 mm kept free, below 0 = too big. Standing up wins when it fits, then the smallest turn. */
function capPose(p, cap, ball) {
  const v = capField(cap), n = p.length, X = new Float64Array(n), Y = Float64Array.from(p, q => q[1]), Z = new Float64Array(n), T0 = 44;
  const run = (a, x, z, st) => { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < n; i++) { X[i] = p[i][0] * c + p[i][2] * s; Z[i] = p[i][2] * c - p[i][0] * s; } let B = {a, x, z, c:-1e9};
    for (let t = 0; t < T0; t++) { let m = 1e9, k = 0; for (let i = 0; i < n; i++) { const e = capAt(v, Math.hypot(X[i] + x, Y[i]), Z[i] + z); if (e < m) { m = e; k = i; } } if (m > B.c) B = {a, x, z, c:m};
      const q = X[k] + x, r = Math.hypot(q, Y[k]), h = Z[k] + z, gr = capAt(v, r + 0.4, h) - capAt(v, Math.max(0, r - 0.4), h), gz = capAt(v, r, h + 0.4) - capAt(v, r, h - 0.4), gx = r > 1e-6 ? gr * q / r : 0, l = Math.hypot(gx, gz) || 1, d = st * Math.pow(0.9, t); x += gx / l * d; z += gz / l * d; } return B; };
  const from = a => run(a, -(ball.x * Math.cos(a) + ball.z * Math.sin(a)), 24.7 - (ball.z * Math.cos(a) - ball.x * Math.sin(a)), 3), all = []; for (let i = 0; i < 36; i++) all.push(from((i > 18 ? i - 36 : i) * Math.PI / 18));
  for (const b of all.slice().sort((q, w) => w.c - q.c).slice(0, 5)) { let e = b; for (const g of [5, 2.5, 1.2]) for (const s of [-1, 1]) { const f = run(e.a + s * g * Math.PI / 180, e.x, e.z, 0.8); if (f.c > e.c) e = f; } all.push(e); }
  const top = all.reduce((q, w) => w.c > q.c ? w : q); if (top.c < 0) return top; const ok = all.filter(q => q.c >= Math.min(0.15, top.c)); return ok.reduce((q, w) => Math.abs(w.a) < Math.abs(q.a) - 1e-6 || (Math.abs(Math.abs(w.a) - Math.abs(q.a)) < 1e-6 && w.c > q.c) ? w : q);
}
/* everything about the open piece and a capsule: ok, any (at any angle), over (mm too big), ball, pose */
function capCheck(P, cap) {
  const p = piecePts(P), b = ballOf(p), any = b.d <= cap + 1e-6; if (any || !CAP_IN[cap]) return {ok:any, any, over:b.d - cap, ball:b.d}; const pose = capPose(p, cap, b); return {ok:pose.c >= 0, any:false, over:-pose.c, ball:b.d, pose};
}
/* makes the open piece as large as goes in. A creature on a base that is too wide for the capsule gets a Medium base. */
function capShrink(cap) {
  const fits = () => capCheck(params(), cap).ok, P = params(); if (fits()) return;
  if (P.flat) { let lo = 10, hi = S.baseD; S.size = 'custom'; while (hi - lo > 1) { S.baseD = (lo + hi) >> 1; if (fits()) lo = S.baseD; else hi = S.baseD; } S.baseD = lo; return; }
  let lo = 5, hi = S.hMed; if (P.D > cap * 0.72) { S.size = 'medium'; S.baseD = SIZES.medium.base; S.factor = SIZES.medium.f; S.hMed = hi = 64; if (fits()) return; }
  for (let i = 0; i < 10; i++) { S.hMed = (lo + hi) / 2; if (fits()) lo = S.hMed; else hi = S.hMed; } S.hMed = Math.floor(lo * 10) / 10;
}
/* the check for the open mini, done once for every change */
const capMemo = new WeakMap(), capOpen = P => { let f = capMemo.get(P); if (!f || f.cap !== +S.capD) capMemo.set(P, f = Object.assign({cap:+S.capD}, capCheck(P, +S.capD))); return f; };
const capWay = f => f.any ? 'Fits at any angle.' : Math.abs(f.pose.a) < 0.02 ? 'Fits standing up.' : 'Fits when you put it in like this.';

/* the open piece from the front, in mm: its foot stands at 0, 0; over = how far the pixels overlap, so that no seams show when it is turned */
function drawPiece(x, P, over = 0.04) {
  if (P.flat) { const c = P.tok ? tokenPic(600) : flatPic(MODEL && MODEL.P === P ? MODEL : buildModel(), 600); x.drawImage(c, -P.figW / 2, -P.figH, P.figW, P.figH); return; }
  if (P.D) { x.fillStyle = S.colors[S.baseC]; x.beginPath(); for (const [a, b] of [[-P.D / 2, 0], [P.D / 2, 0], [P.D / 2, -BAND], [P.rt, -P.Hb], [-P.rt, -P.Hb], [-P.D / 2, -BAND]]) x.lineTo(a, b); x.fill(); } if (P.ring) ringShape(x, P.ring, -P.tabCx, 0, 1, S.colors[S.slab]);
  const G = S.grid, c = P.cell, t = -P.Hb - G.H * c; for (let j = 0; j < G.H; j++) for (let i = 0; i < G.W;) { const l = G.front[j * G.W + i]; let e = i + 1; while (e < G.W && G.front[j * G.W + e] === l) e++; if (l >= 0) { x.fillStyle = S.colors[l]; x.fillRect(i * c - P.tabCx, t + j * c, (e - i) * c + over, c + over); } i = e; }
}
/* the capsule cut open, with the piece in it */
function capPic(cv, P, cap, pose, size) {
  const d = Math.min(2, devicePixelRatio || 1), k = size * d / 60, x = cv.getContext('2d'), l = CAP_IN[cap], ink = '#2A2521'; cv.width = cv.height = Math.round(size * d); cv.style.width = cv.style.height = size + 'px'; x.setTransform(k, 0, 0, k, 30 * k, 55 * k);
  const a = Math.acos(CAP_Z / CAP_R), out = () => { x.beginPath(); x.arc(0, -CAP_Z, CAP_R, Math.PI / 2 + a, Math.PI / 2 - a + 2 * Math.PI); x.closePath(); }, room = () => { x.beginPath(); for (const s of [1, -1]) for (let i = 0; i < l.length / 2; i++) { const j = s > 0 ? i : l.length / 2 - 1 - i; x.lineTo(s * l[2 * j], -l[2 * j + 1]); } x.closePath(); };
  x.save(); out(); x.clip(); x.fillStyle = '#F56425'; x.fillRect(-30, -CAP_CUT, 60, 30); x.fillStyle = '#D9C9A6'; x.fillRect(-30, -52, 60, 52 - CAP_CUT); x.restore(); x.fillStyle = x.strokeStyle = '#FBF7EA'; x.lineWidth = 2; x.lineJoin = 'round'; room(); x.fill(); x.stroke();
  x.strokeStyle = ink; x.lineWidth = 0.5; out(); x.stroke(); x.save(); x.translate(pose.x, -pose.z); x.rotate(pose.a); drawPiece(x, P, 1.2 / k); x.restore(); x.setTransform(1, 0, 0, 1, 0, 0);
}
function capUI(P) {
  const s = $('capSel'), c = +S.capD || 0; s.innerHTML = CAPS.map(([v, n]) => `<option value="${v}">${esc(T(n))}</option>`).join('') + (CAPS.some(x => x[0] === c) ? '' : `<option value="${c}">${esc(T('My own: {0} mm', loc(fx(c))))}</option>`) + `<option value="own">${esc(T('Another size…'))}</option>`; s.value = String(c); const m = $('capMsg'), b = $('capFit'), g = $('capPic'); m.hidden = !c; b.hidden = g.hidden = true; if (!c) return null;
  const f = capOpen(P); m.textContent = f.ok ? T(capWay(f)) : f.pose ? T('Too big by {0} mm, even at the best angle.', loc(fx(Math.max(0.1, f.over)))) : T('Too big by {0} mm to fit at any angle. It needs room for a ball of {1} mm.', loc(fx(Math.max(0.1, f.over))), loc(fx(f.ball))); m.classList.toggle('ok', f.ok); b.hidden = f.ok; if (f.pose && f.ok) { g.hidden = false; capPic(g, P, c, f.pose, 150); } return f.ok;
}
function capFit() { const c = +S.capD || 0; if (!c || !S.grid) return; capShrink(c); rebuild(true); }
