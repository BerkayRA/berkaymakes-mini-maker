/* ================= the filament shelf, and any mini measured without opening it ================= */
/* a spool: {id, n (name), hex, k (key of a default colour, so its name is translated), type, g (grams left), full (grams on a new spool), price (per kg), open (unsealed), slot (1-4 AMS, 5 external, 0 none), more (sealed spools of the same colour behind it), off (not to be used)} */
const SHELF = {list:[], ready:null, learn:{}};
const SHELF0 = [['Black', '#161616'], ['White', '#F2F2EE'], ['Silver', '#A9ADB3'], ['Yellow', '#F5D21E'], ['Green', '#3FA34A'], ['Dark green', '#1F4D2B'], ['Gold', '#C9A23A'], ['Blue', '#2F4FA0'], ['Brown', '#7A4A28'], ['Violet', '#6A3FA0'], ['Red', '#B8262E'], ['Skin', '#E3B48A']];
const shelfNew = o => Object.assign({id:newId(), n:'', hex:'#888888', type:'PLA', g:1000, full:1000, price:null, open:false, slot:0, off:false}, o);
const filName = f => f ? (f.k && f.n === f.k ? T(f.k) : f.n || f.hex) : '';
/* everything of one colour: what is on the open spool, and the sealed ones behind it (more) */
const spoolAll = f => f.g + (f.more || 0) * (f.full || 1000);
const shelfOn = () => SHELF.list.filter(f => !f.off);
const shelfGet = id => SHELF.list.find(f => f.id === id);
function shelfLoad() { return SHELF.ready || (SHELF.ready = kvGet('shelf').then(v => { SHELF.list = v && Array.isArray(v.list) && v.list.length ? v.list.map(shelfNew) : SHELF0.map(([n, hex], i) => shelfNew({id:'d' + i, n, k:n, hex})); SHELF.learn = v && v.learn || {}; return SHELF; })); }
function shelfSave(quiet) { kvSet('shelf', {list:SHELF.list, learn:SHELF.learn}); if (!quiet) document.dispatchEvent(new Event('forge-shelf')); }

/* how far apart two colours look (OKLab; 0 = the same, black to white = 1) */
const OKL = new Map();
function okl(hex) { const k = hex.toLowerCase(); let v = OKL.get(k); if (v) return v; const [r, g, b] = rgbOf(k).map(x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  v = [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; OKL.set(k, v); return v; }
/* greys stay with grey spools and hues with their own family (olive skin is a green, not a gold); lightness counts a little less */
const isGreen = (p, c) => { const h = Math.atan2(p[2], p[1]) * 180 / Math.PI; return c > 0.045 && h >= 103 && h <= 175; };
const hexDist = (x, y) => { const p = okl(x), q = okl(y), cp = Math.hypot(p[1], p[2]), cq = Math.hypot(q[1], q[2]), lo = Math.min(cp, cq), ab = Math.hypot(p[1] - q[1], p[2] - q[2]);
  const hue = lo > 0.012 ? Math.abs(Math.sin((Math.atan2(p[2], p[1]) - Math.atan2(q[2], q[1])) / 2)) * Math.min(1, lo / 0.05) : 0;
  return Math.hypot(0.75 * (p[0] - q[0]), ab * (lo < 0.015 && Math.max(cp, cq) > 0.05 ? 3.5 : lo < 0.03 && Math.max(cp, cq) > 0.05 ? 2.6 : 1.7)) + 0.16 * hue + (lo > 0.045 && isGreen(p, cp) !== isGreen(q, cq) ? 0.07 : 0); };
const FAR = 0.19;
/* a spool for every colour of one mini: the closest ones, but never one spool for two colours while there is a choice */
function spoolsFor(hexes, own = {}) {
  const pool = shelfOn(), out = new Map(), todo = []; if (!pool.length) return out;
  for (const h of hexes) { const id = own[h.toLowerCase()] || SHELF.learn[h.toLowerCase()], f = id && pool.find(x => x.id === id); if (f) out.set(h, f); else todo.push(h); }
  const used = new Set([...out.values()].map(f => f.id)), cand = todo.map(h => pool.filter(f => !used.has(f.id)).map(f => [hexDist(h, f.hex), f]).sort((a, b) => a[0] - b[0]).slice(0, 7));
  let best = null; const cur = [], walk = (i, sum) => { if (best && sum >= best.sum) return; if (i === todo.length) { best = {sum, pick:cur.slice()}; return; }
    for (const [d, f] of cand[i]) { if (cur.includes(f)) continue; cur.push(f); walk(i + 1, sum + d * d); cur.pop(); } };
  if (todo.length <= 6) walk(0, 0);
  todo.forEach((h, i) => { const near = pool.reduce((a, f) => hexDist(h, f.hex) < hexDist(h, a.hex) ? f : a, pool[0]), p = best && best.pick[i]; out.set(h, p && hexDist(h, p.hex) < Math.max(FAR, hexDist(h, near.hex) + 0.16) ? p : near); });
  return out;
}

/* ---- a kept mini as the grid the model builder reads, straight from its pixels ---- */
function gridOf(d) {
  const W = d.W, H = d.H; let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d.f[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null; const w = x1 - x0 + 1, h = y1 - y0 + 1, front = new Int16Array(w * h).fill(-1), raise = new Uint8Array(w * h), cnt = new Map(); let hasBack = false, nR = 0;
  const v0 = v => v === RAISED ? 1 : v, back = d.b ? new Int16Array(w * h).fill(-1) : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = d.f[(y + y0) * W + x + x0]; if (!v) continue; const i = y * w + x; front[i] = v0(v); if (v === RAISED) { raise[i] = 1; nR++; } cnt.set(front[i], (cnt.get(front[i]) || 0) + 1);
    if (back) { const b = v0(d.b[(y + y0) * W + (W - 1 - x - x0)]) || 1; back[i] = b; if (b > 1) hasBack = true; } }
  if (hasBack) for (const b of back) if (b >= 0) cnt.set(b, (cnt.get(b) || 0) + 1);
  const by = new Map(); for (const [v, n] of cnt) { const k = (d.pal[v - 1] || '#000000').toLowerCase(), o = by.get(k) || {n:0, v:[], hex:d.pal[v - 1] || '#000000'}; o.n += n; o.v.push(v); by.set(k, o); }
  const cols = [...by.values()].sort((a, b) => b.n - a.n), at = new Map(); cols.forEach((c, i) => c.v.forEach(v => at.set(v, i))); const re = L => { for (let i = 0; i < L.length; i++) if (L[i] >= 0) L[i] = at.get(L[i]); return L; };
  const g = {W:w, H:h, front:re(front), back:hasBack ? re(back) : null, raise:nR ? raise : null, pal:cols.map(c => c.hex.toLowerCase()), dropped:0, mismatch:0, missing:0, extra:0};
  g.frontCount = g.pal.map(() => 0); g.backCount = g.pal.map(() => 0); for (let i = 0; i < w * h; i++) { if (g.front[i] >= 0) g.frontCount[g.front[i]]++; if (g.back && g.back[i] >= 0) g.backCount[g.back[i]]++; } return g;
}
/* runs fn with a kept mini in place of the open one, and puts everything back */
const MINI_KEYS = ['grid', 'pal', 'colors', 'order', 'slab', 'baseC', 'wmC', 'backMode', 'pixel', 'name', 'front', 'back', 'pic', 'adv', ...SETK];
function withMini(d, fn) {
  const keep = {}; for (const k of MINI_KEYS) keep[k] = S[k];
  try { const g = gridOf(d); if (!g) return null; S.adv = Object.assign({}, S.adv); S.grid = g; S.name = d.name; S.pixel = true; S.pic = null; S.front = {name:slug(d.name) + '.svg', svg:'', isDefault:false}; S.back = {name:'', svg:''}; S.backMode = g.back ? 'svg' : 'none'; S.order = [];
    miniApply(Object.assign({hMed:REF_H}, d.s || {})); if (SIZES[d.cls] && (S.size !== 'custom' || !d.s)) { S.size = d.cls; S.baseD = SIZES[d.cls].base; S.factor = SIZES[d.cls].f; }
    xcSync(g); rolesAuto(); if (d.s && d.s.col) rolesApply(d.s.col); return fn(); }
  finally { Object.assign(S, keep); }
}
const setSig = d => fnv(new TextEncoder().encode(docSig(d) + JSON.stringify(d.s || null))).toString(36);
/* the same mini, printed the same way: also when one of the two has the usual settings written down and the other just uses them, like a mini straight from the Gallery */
const SAMED = new WeakMap();
function docSame(d) { if (!d) return ''; const g = JSON.stringify(S.adv); let v = SAMED.get(d); if (!v || v.g !== g || v.s !== d.s || v.f !== d.f) SAMED.set(d, v = {g, s:d.s, f:d.f, k:docSig(d) + (withMini(d, () => JSON.stringify(miniSet())) || '')}); return v.k; }
/* size and colours, quickly: {w, h, tab, D, hexes, slab, base, wm} */
function miniSize(d) {
  const z = plSizeIn(d), only = d.s && d.s.part; if (z && only === 'figure') Object.assign(z, {D:0, bas:[], base:z.slab, wm:null, tab:z.tab}); else if (z && only === 'base' && z.D) z.fig = z.bas.slice();  if (!d.s || !d.s.mono || !z || d.s.kind === 'token' || d.s.kind === 'ring') return z; const one = [d.s.monoC || z.slab]; return Object.assign(z, {fig:one, bas:z.bas.length ? one : [], slab:one[0], base:one[0], wm:null});
}
function plSizeIn(d) {
  return withMini(d, () => { const P = params(), G = S.grid, hq = i => S.colors[i]; if (P.vx) { const v = vxMake(P.vx), u = new Set([S.slab, ...Object.values(vxCodes())]); return {kind:P.kind, w:P.figW, h:P.figH, br:P.brim || 0, tab:0, D:0, top:0, t:P.ft, cell:P.cell, size:S.size, fig:[...u].map(hq), bas:[], slab:hq(S.slab), base:hq(S.slab), wm:null, stand:{w:v.W * VX, d:v.D * VX, h:v.H}}; } if (P.stp) { const u = [...new Set(G.front)].filter(c => c >= 0); return {kind:P.kind, w:P.figW, h:P.figH, tab:0, D:0, top:0, t:P.ft, cell:1, size:S.size, fig:u.map(hq), bas:[], slab:hq(G.front[G.W >> 1]), base:hq(G.front[G.W >> 1]), wm:null}; } if (P.fly) { const u = new Set([S.slab, ...P.reliefIdx]), b = new Set([S.baseC]); if (S.wm) b.add(S.wmC); if (P.backD) for (const c of G.back) if (c >= 0) u.add(c); return {kind:P.kind, w:P.figW, h:P.figH, tab:0, D:P.D, top:0, t:P.ft, cell:P.cell, size:S.size, fig:[...u].map(hq), bas:P.D ? [...b].map(hq) : [], slab:hq(S.slab), base:hq(P.D ? S.baseC : S.slab), wm:P.D && S.wm ? hq(S.wmC) : null, mg:(P.bm ? P.bm.at.length : 0) + (P.fly.pl && P.fly.pl.B ? P.fly.pl.B.at.length : 0), up:P.fly.lift, tall:flyTall(P, null)}; } if (P.mo) { const c = P.kind === 'cutter' || P.kind === 'stamp' || P.kind === 'coin' ? S.baseC : S.slab; return {kind:P.kind, w:P.figW, h:P.figH, tab:0, D:0, top:0, t:P.ft, cell:P.cell, size:S.size, fig:moCols(P).map(hq), bas:[], slab:hq(c), base:hq(c), wm:null}; } if (P.lf) { const u = new Set([S.slab, ...P.reliefIdx]); if (P.backD) for (const c of G.back) if (c >= 0) u.add(c); return {kind:P.kind, w:P.figW, h:P.figH, tab:0, D:0, top:0, t:P.ft, cell:P.cell, size:S.size, fig:[...u].map(hq), bas:[], slab:hq(S.slab), base:hq(S.slab), wm:null}; } if (P.tl || P.clips || P.rs) { const u = new Set([S.baseC]); if (P.tl) for (const c of G.front) if (c >= 0) u.add(c); if (P.tl && (S.wm && P.tl.nw * P.tl.nh > 1 || S.tokNo > 0)) u.add(S.wmC); return {kind:P.kind, w:P.figW, h:P.figH, tab:0, D:0, top:0, t:P.ft, cell:P.cell, size:S.size, fig:[...u].map(hq), bas:[], slab:hq(S.baseC), base:hq(S.baseC), wm:null}; } if (P.rng) { const u = new Set([S.baseC, bestInk(S.rgC)]); if (!P.rng.letters && !P.rng.no) for (const c of G.front) if (c >= 0 && c !== S.baseC) u.add(c); return {kind:P.kind, w:P.figW, h:P.figH, tab:0, D:0, top:0, t:P.ft, cell:P.cell, size:S.size, fig:[...u].map(hq), bas:[], slab:hq(S.baseC), base:hq(S.baseC), wm:null}; } if (P.tok) { const u = new Set([S.baseC, tokRim()]); if (S.wm) u.add(S.wmC); if (S.slab !== S.baseC) u.add(S.slab); for (let i = 0; i < G.W * G.H; i++) if (P.tok.m[i]) u.add(G.front[i]); return {kind:P.kind, w:P.figW, h:P.figH, tab:0, D:0, top:0, t:P.ft, cell:P.cell, size:S.size, fig:[...u].map(hq), bas:[], slab:hq(S.slab), base:hq(S.baseC), wm:S.wm ? hq(S.wmC) : null}; }
    const u = new Set([S.slab]), b = new Set([S.baseC]), top = S.topK && S.topK !== 'plain' ? topPlan(P) : null; if (S.wm) b.add(S.wmC); if (top) { if (top.v.some(x => x === 1 || x === 3)) b.add(topCol('a')); if (top.v.some(x => x === 2 || x === 4)) b.add(topCol('b')); } const nm = namePlan(P); if (nm && !nm.bad) b.add(bestInk(S.bnC)); for (const c of P.reliefIdx) u.add(c);
    if (P.backD) for (let i = 0; i < G.W * G.H; i++) if (G.front[i] >= 0) u.add(S.backMode === 'mirror' ? G.front[i] : G.back && G.back[i] >= 0 ? G.back[i] : S.slab);
    const hx = i => S.colors[i]; return {kind:P.kind, ext:P.ring ? P.ring.ext : 0, ring:P.ring ? {x:P.ring.x, y:P.ring.y, r:P.ring.r, R:P.ring.R, yb:P.ring.yb, fill:P.ring.fill} : null, w:P.figW, h:P.figH, tab:P.tabD, D:P.D, bd:P.bd ? P.bd + (P.hooks.length ? 0.2 + POCK.d : 0) : 0, cp:P.hooks && P.hooks.length ? P.hooks.map(x => x + P.D / 2) : null, top:(top || nm && !nm.bad) && P.D ? S.topH || 0.4 : 0, t:P.ft, cell:P.cell, size:S.size, fig:[...u].map(hx), bas:P.D ? [...b].map(hx) : [], slab:hx(S.slab), base:hx(S.baseC), wm:S.wm ? hx(S.wmC) : null, mg:P.bm ? P.bm.at.length : 0, duo:P.duo ? {g:duoShape(P.duo, 0)[0].outer, s:P.duo.tabs.map(t => [t.x0 - P.duo.cx, P.duo.ys - P.duo.t / 2, t.w, P.duo.t]), t:P.duo.tabs.map(t => [t.x0, t.w]), l:P.duo.L.length ? duoTop(P)[0][2].map(g => [g.outer, ...g.holes]) : [], ink:S.colors[bestInk(S.bnC)]} : null}; });
}
/* grams per colour and where each colour sits in height, from the real model: {fig, base: {g: Map hex -> grams, z: [[hex, from, to]]}} */
function miniMass(d) {
  return withMini(d, () => { const M = buildModel(), w = partWork(M), out = {warn:M.warn.length, g:0}; for (const k of ['figure', 'base']) { const g = new Map(); for (const [c, v] of w[k].g) { const h = S.colors[c]; g.set(h, (g.get(h) || 0) + v); out.g += v; } out[k] = {g, s:w[k].s, w:w[k].w, z:w[k].z.map(([c, a, b]) => [S.colors[c], a, b])}; } out.swaps = plateSwaps(out.figure.z.concat(out.base.z)).n; return out; });
}
