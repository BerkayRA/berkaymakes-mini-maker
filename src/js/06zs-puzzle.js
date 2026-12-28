/* ================= capsule puzzle: one picture in pieces with pixel tabs, one piece for every capsule, and a tray to lay it in =================
   S.moR of a piece (kind `puz`): u mm for one pixel, t the plate, r how far the picture stands out, f room at every edge, x, y the corner of its square in the drawing (its tabs reach beyond it), p pixels of that square, i and n which piece of how many;
   q what stands on every pixel: 0 nothing, 1 the pattern of the background, 2 the picture, three pixels in one sign; z the heights of a print in one colour. For the tray k=y: w, h the room inside, d how deep. */
const PZ = {t:1.6, r:0.8, lo:0.4, pat:0.4, foot:0.2, rim:2.4, floor:1.2, play:0.5, fine:0.78, wide:2.6, least:22, ABC:'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'};
Object.assign(MORE, {puz:{n:'Puzzle piece', h:[90, 20, 260], u:0.8, t:PZ.t, r:PZ.r, f:0.1}}); KINDS.puz = MORE.puz.n; FLAT.puz = NOCLASS.puz = 1;
const pzPlay = () => fitOf('puzfit', 0.1, 0.02, 0.3);
function pzRead() { const o = {k:'p', u:0.8, t:PZ.t, r:PZ.r, f:0.1, x:0, y:0, p:0, i:0, n:0, q:'', z:'', w:90, h:90, d:1.6}; for (const s of String(S.moR || '').split(';')) { const i = s.indexOf('='), k = s.slice(0, i), v = s.slice(i + 1); if (k === 'k' || k === 'q' || k === 'z') o[k] = v; else if (o[k] !== undefined && i > 0 && isFinite(+v)) o[k] = +v; } return o; }
/* three pixels in one sign */
const pzPack = l => { let s = ''; for (let i = 0; i < l.length; i += 3) s += PZ.ABC[l[i] | (l[i + 1] || 0) << 2 | (l[i + 2] || 0) << 4]; return s; }, pzUnpack = (s, n) => { const o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = PZ.ABC.indexOf(s[Math.floor(i / 3)] || 'A'); o[i] = v >> i % 3 * 2 & 3; } return o; };
function pzParams(P) {
  const o = pzRead(), G = S.grid; let W, H, T_, hull; if (o.k === 'y') { W = o.w + 2 * PZ.rim; H = o.h + 2 * PZ.rim; T_ = r02(PZ.floor + o.d); hull = [[0, 0], [W, 0], [W, H], [0, H]]; for (const k of Object.keys(P.tops)) P.tops[k] = T_; }
  else {
    W = G.W * o.u; H = G.H * o.u; const l = []; for (let y = 0; y < G.H; y++) { let a = -1, b = -1; for (let x = 0; x < G.W; x++) if (G.front[y * G.W + x] >= 0) { if (a < 0) a = x; b = x; } if (a >= 0) for (const x of [a, b + 1]) for (const v of [y, y + 1]) l.push([x * o.u, H - v * o.u]); } hull = hullOf(l);
    const zs = o.z && S.mono ? new Map(o.z.split('~').map(q => q.split(':'))) : null; o.up = G.pal.map((h, k) => zs ? 0.2 * (+zs.get(h.slice(1).toLowerCase()) || 0) : lum(h) < 0.012 && k !== S.slab ? PZ.lo : o.r); T_ = r02(o.t + Math.max(o.r, ...o.up)); G.pal.forEach((_, k) => { P.tops[k] = r02(o.t + o.up[k]); });
  }
  return Object.assign(P, {cell:o.k === 'y' ? 1 : o.u, T:o.k === 'y' ? T_ : o.t, backD:0, ft:T_, figW:W, figH:H, tabCx:W / 2, raiseTop:T_, rN:0, nSunk:0, sinkD:0, ring:null, hull, reliefIdx:o.k === 'y' ? [] : P.reliefIdx, levels:[], pz:o, mo:P.mo});
}
function buildPuz(G, P) {
  const o = P.pz, parts = new Map(), z5 = v => Math.round(v * 5) / 5, add = (ci, gs, a, b) => { if (gs.length && b > a + 1e-6) thMerge(parts, ci, extrude(gs, z5(a), z5(b))); }, logo = (cx, cy, w) => { const k = w / WM.W; return S.wm && WM ? mapGroups(WM.groups, p => [cx - (p[0] - WM.W / 2) * k, cy + (p[1] - WM.H / 2) * k]) : []; };
  if (o.k === 'y') {
    const {figW:W, figH:H} = P, out = e => [{outer:moRect(e, e, W - e, H - e), holes:[]}], mk = logo(W / 2, H / 2, Math.min(120, W * 0.6)); add(S.slab, out(0.2), 0, 0.2); add(S.slab, mk.length ? gfCut(out(0)[0], mk) : out(0), 0.2, 0.4); add(S.slab, out(0), 0.4, PZ.floor); add(S.slab, [{outer:moRect(0, 0, W, H), holes:[moRect(PZ.rim, PZ.rim, W - PZ.rim, H - PZ.rim)]}], PZ.floor, P.T);
    if (mk.length) { const l = parts.get(S.slab).bodies; l[0] = extrude(gfCut(out(0.2)[0], mk), 0, 0.2); } return {P, parts:[...parts.values()], warn:[]};
  }
  const n = G.W * G.H, on = Uint8Array.from(G.front, v => v >= 0), q = pzUnpack(o.q, n), raw = mapGroups(trace(on, G.W, G.H, 0.02), p => [p[0] * o.u, p[1] * o.u]), gs = thIn(raw, o.f), first = thIn(raw, o.f + PZ.foot), cx = (o.x + o.p / 2) * o.u, cy = P.figH - (o.y + o.p / 2) * o.u, room = o.p * o.u * 0.66;
  /* on the lower side: the name, and which piece it is */
  let mk = []; if (o.p) { const w = S.wm && WM ? Math.min(20, room) : 0, wh = w ? WM.H * w / WM.W : 0, t = o.i ? gfSet([o.i + '/' + o.n], room, 7.5, 1.5) : null, all = wh + (t ? t.H + (w ? 2 : 0) : 0), top = cy + all / 2; if (w) mk.push(...logo(cx, top - wh / 2, w)); if (t) mk.push(...gfWord(t, cx, top - (w ? wh + 2 : 0), true)); mk = mk.filter(m => m.outer.every(p => first.some(g => pip(p, g.outer)))); } const cut = l => mk.length ? l.flatMap(g => pip(mk[0].outer[0], g.outer) ? gfCut(g, mk) : [g]) : l;
  add(S.slab, cut(first), 0, 0.2); add(S.slab, cut(gs), 0.2, 0.4); add(S.slab, gs, 0.4, o.t);
  const lay = (ci, ok, up, from = 0) => { if (up <= 0) return; const F = Int16Array.from(G.front, (v, i) => v < 0 ? -1 : ok(v, i) ? 999 : S.slab), l = insetGroups({W:G.W, H:G.H, front:F}, P, 999, i => F[i] === 999, Math.max(S.edgeIn, o.f + 0.02), S.mono ? 0 : S.colGap, 0); add(ci, l, o.t + from, o.t + from + up); };
  /* in one colour the background lies one layer higher than the lines of the picture, so that these are grooves */
  if (S.mono) lay(S.slab, (v, i) => q[i] !== 2, 0.2); lay(S.slab, (v, i) => (S.mono || v === S.slab) && q[i] === 1, S.mono ? 0.2 : PZ.pat, S.mono ? 0.2 : 0);
  if (S.mono) { let z = 0; for (const u of [...new Set(o.up)].filter(v => v > 0).sort((a, b) => a - b)) { const F = Int16Array.from(G.front, (v, i) => v < 0 ? -1 : q[i] === 2 && o.up[v] >= u - 1e-6 ? 999 : S.slab); add(S.slab, insetGroups({W:G.W, H:G.H, front:F}, P, 999, i => F[i] === 999, Math.max(S.edgeIn, o.f + 0.02), 0, 0), o.t + z, o.t + u); z = u; } }
  else for (const ci of new Set(G.front)) if (ci >= 0) lay(ci, (v, i) => v === ci && (ci !== S.slab || q[i] === 2), o.up[ci]);
  return {P, parts:[...parts.values()].sort((a, b) => a.ci - b.ci), warn:[]};
}
TH_KIND.puz = [pzParams, buildPuz];

/* ---- the picture: a mini before a background with a pattern in its own colour, and an edge around it ---- */
const PZ_PAT = {
  rays:{n:'Rays', f:(x, y, W, H) => Math.floor((Math.atan2(y + 0.5 - H * 0.55, x + 0.5 - W / 2) / Math.PI + 1) * 11 + 0.5) % 2}, stones:{n:'Stones', f:(x, y, W, H, s) => { const r = Math.floor(y / s), a = x + r % 2 * s + Math.floor(topRnd(Math.floor((x + r % 2 * s) / (2 * s)), r, 3) * 1.99); return y % s && a % (2 * s) ? 1 : 0; }},
  scales:{n:'Scales', f:(x, y, W, H, s) => { const r = 2 * s, at = k => { const X = x + 0.5 - (k % 2 ? s : 0), c = Math.round(X / r) * r; return Math.hypot(X - c, y + 0.5 - k * s); }, k = Math.floor(y / s); for (const j of [k - 1, k]) { const d = at(j); if (y + 0.5 >= j * s && d < s + 0.3) return d > s - 0.8 ? 0 : 1; } return 1; }}, squares:{n:'Squares', f:(x, y, W, H, s) => (Math.floor(x / s) + Math.floor(y / s)) % 2}, waves:{n:'Waves', f:(x, y, W, H, s) => { const a = (y + Math.round(Math.sin(x / s * 1.05) * s * 0.36)) % s; return a >= 0 && a < s * 0.5 ? 1 : 0; }}, plain:{n:'Plain', f:() => 0}};
/* the ways to cut: columns, rows */
const PZ_CUT = [[2, 2], [2, 3], [3, 2], [3, 3], [3, 4], [4, 3], [4, 4], [4, 5], [5, 4], [5, 5]];
/* the seams of a cut: where every tab sits and to which side it points. p: pixels of a square */
function pzOwn(nx, ny, p, seed) {
  const W = nx * p, H = ny * p, own = new Int16Array(W * H), a = Math.max(2, Math.round(p * 0.082)), b = a + Math.max(1, Math.round(p * 0.056)), l = Math.max(1, Math.round(p * 0.055)), h = Math.max(2, Math.round(p * 0.11)), shift = Math.max(1, Math.round(p * 0.1)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) own[y * W + x] = Math.floor(y / p) * nx + Math.floor(x / p);
  const tab = (at, mid, dir, down, id) => { for (let k = 0; k < l + h; k++) { const r = k < l ? a : h > 2 && (k === l || k === l + h - 1) ? b - 1 : b; for (let i = -r; i < r; i++) { const u = dir > 0 ? at + k : at - 1 - k, v = mid + i, x = down ? v : u, y = down ? u : v; own[y * W + x] = id; } } };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const r = (k, n) => topRnd(i * 7 + k, j * 11 + n, seed), mid = (n, k) => n * p + Math.floor(p / 2) + Math.round((r(k, 5) - 0.5) * 2 * shift); if (i < nx - 1) { const d = r(1, 1) < 0.5 ? 1 : -1; tab((i + 1) * p, mid(j, 2), d, false, d > 0 ? j * nx + i : j * nx + i + 1); } if (j < ny - 1) { const d = r(3, 1) < 0.5 ? 1 : -1; tab((j + 1) * p, mid(i, 4), d, true, d > 0 ? j * nx + i : (j + 1) * nx + i); } } return own;
}
/* the whole puzzle. d: the mini; o: {nx, ny, cap: room in the capsule in mm, or 0 and wide: mm, bg, pat, edge, seed, f, wm, one, tray, trayC} -> {list: [{d, X, Y, i}], tray, u, p, W, H, f, pal, q, own, ball, fine} */
function pzMake(d, o) {
  d = flyOff(d);
  const g = gridOf(d), {nx, ny} = o, bg = o.bg.toLowerCase(), e = o.edge === false ? 0 : 1, use = new Map(), pal = [bg]; let p, k = 1; for (; ; k++) { const m = k * 2 + e * 3; p = Math.max(Math.ceil((g.W * k + 2 * m) / nx), Math.ceil((g.H * k + 2 * m) / ny)); if (p >= PZ.least || k > 8) break; }
  const W = nx * p, H = ny * p, f = new Uint8Array(W * H).fill(1), q = new Uint8Array(W * H), x0 = Math.round((W - g.W * k) / 2), y0 = Math.round((H - g.H * k) * 0.54), no = v => { if (!use.has(v)) { const h = g.pal[v].toLowerCase(); let i = pal.indexOf(h); if (i < 0) i = pal.push(h) - 1; use.set(v, i + 1); } return use.get(v); };
  for (let y = 0; y < g.H * k; y++) for (let x = 0; x < g.W * k; x++) { const v = g.front[Math.floor(y / k) * g.W + Math.floor(x / k)]; if (v >= 0) { const i = (y0 + y) * W + x0 + x; f[i] = no(v); q[i] = 2; } }
  /* the pattern stays one pixel away from the mini and from the edge */
  const s = Math.max(4, Math.round(p / 6)), pat = (PZ_PAT[o.pat] || PZ_PAT.rays).f, ew = e ? 2 : 0, near = (x, y) => { for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && q[Y * W + X] === 2) return true; } return false; }; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (q[i]) continue; const b = Math.min(x, y, W - 1 - x, H - 1 - y); q[i] = near(x, y) ? 0 : b < ew ? 1 : b === ew && e ? 0 : pat(x, y, W, H, s); }
  /* one pixel alone is no pattern: it would not hold on the plate */
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (q[i] === 1 && !((x && q[i - 1] === 1) || (x < W - 1 && q[i + 1] === 1) || (y && q[i - W] === 1) || (y < H - 1 && q[i + W] === 1))) q[i] = 0; }
  const own = pzOwn(nx, ny, p, o.seed || 1), box = Array.from({length:nx * ny}, () => [1e9, 1e9, -1, -1]); own.forEach((v, i) => { const x = i % W, y = Math.floor(i / W), b = box[v]; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; });
  /* as large as every piece still goes into the capsule at any angle */
  const ball = box.map((b, n) => { const l = []; for (let y = b[1]; y <= b[3]; y++) { let a = -1, c = -1; for (let x = b[0]; x <= b[2]; x++) if (own[y * W + x] === n) { if (a < 0) a = x; c = x; } if (a >= 0) for (const X of [a, c + 1]) for (const Y of [y, y + 1]) l.push([X, Y]); } return ballOf(hullOf(l).map(v => [v[0], 0, v[1]])).d; }), T_ = PZ.t + 1.2, u0 = o.cap ? Math.sqrt((o.cap - 0.3) ** 2 - T_ ** 2) / Math.max(...ball) : (o.wide || 180) / Math.max(W, H), u = Math.floor(Math.min(PZ.wide, u0) * 100) / 100, name = cpClean(d.name), N = nx * ny, wm = o.wm !== false, list = [];
  const doc = (n, D) => { D = o.one ? Object.assign({}, thCarve(D, o.one, 2, 5)) : D; D.name = n.slice(0, 60); return D; };
  for (let n = 0; n < N; n++) { const [a, b, c, e_] = box[n], w = c - a + 1, h = e_ - b + 1, F = new Uint8Array(w * h), Q = new Uint8Array(w * h), i = n % nx, j = Math.floor(n / nx); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (b + y) * W + a + x; if (own[v] === n) { F[y * w + x] = f[v]; Q[y * w + x] = q[v]; } } const no_ = [...new Set(F)].filter(v => v > 1).sort((x, y) => x - y), P = [bg, ...no_.map(v => pal[v - 1])]; for (let v = 0; v < F.length; v++) if (F[v] > 1) F[v] = no_.indexOf(F[v]) + 2;
    const r = {u, x:i * p - a, y:j * p - b, p, i:n + 1, n:N, f:o.f === undefined ? pzPlay() : o.f, q:pzPack(Q)}; list.push({i:n, X:a * u, Y:(H - 1 - e_) * u, d:doc(T('{0}, piece {1} of {2}', name, n + 1, N), {id:null, name:'', W:w, H:h, cls:'medium', pal:P, f:F, b:null, s:{kind:'puz', moR:Object.entries(r).map(([k, v]) => k + '=' + v).join(';'), wm, col:{slab:bg, base:bg, wm:bg}}, t:Date.now(), u:Date.now()})}); }
  const tc = (o.one || o.trayC || bg).toLowerCase(), tray = {id:null, name:T('Tray for {0}', name).slice(0, 60), W:8, H:8, cls:'medium', pal:[tc], f:new Uint8Array(64).fill(1), b:null, s:{kind:'puz', moR:`k=y;w=${r02(W * u + PZ.play)};h=${r02(H * u + PZ.play)};d=${PZ.t}`, mono:1, monoC:tc, wm}, t:Date.now(), u:Date.now()};
  return {list, tray, u, p, k, W, H, f, pal, q, own, ball:Math.max(...ball) * u, fine:u < PZ.fine, colours:pal.length};
}
/* how many pieces a mini needs so that its pixels stay wide enough for the nozzle: nine, if they are enough */
function pzBest(d, o) { const g = gridOf(d), wide = g.W / g.H, l = PZ_CUT.filter(([a, b]) => a * b >= 9).sort((a, b) => a[0] * a[1] - b[0] * b[1] || Math.abs(a[0] / a[1] - wide) - Math.abs(b[0] / b[1] - wide)); for (const [nx, ny] of l) if (!pzMake(d, Object.assign({}, o, {nx, ny})).fine) return [nx, ny]; return l[l.length - 1]; }
/* a pair of small pieces with a number, to try the fit: 1 to 4 */
const PZ_TRY = [0.06, 0.1, 0.14, 0.18], PZ_NO = ['.#.##..#..#.###', '##...#.#.#..###', '##...#.#...###.', '#.##.####..#..#'];
function pzTry(i, v, hex, name) { const f = Uint8Array.from(PZ_NO[i], c => c === '#' ? 1 : 0), Z = pzMake({id:null, name, W:3, H:5, cls:'medium', pal:['#d8d8d8'], f, b:null, s:{}, t:0, u:0}, {nx:2, ny:1, cap:0, wide:50, bg:hex, pat:'plain', f:v, one:hex, wm:false, seed:3}); return Z.list.map((q, k) => { q.d.name = name + (k ? ' b' : ' a'); q.d.s.moR = q.d.s.moR.replace(/i=\d+;n=\d+/, 'i=0;n=0'); return q.d; }); }
