/* ================= parts that move: the leaves of doors, which turn on pins of their own, and the lids of traps =================
   A leaf prints flat beside its frame, with its pins lying on the bed, so they are strong. The upper pin stands in a channel of the lintel that is open below and closed in front and behind; the lower one lies in a groove of the threshold, open in
   front, and stands in the slot of the foot, where the tab leaves room for it. One lays the leaf into the frame, pushes it up and presses both into the foot: the floor of the slot keeps it up, and then the leaf can only turn. The gap below a leaf is
   as large as it has to go down to come in.
   S.lfR is the recipe of a loose part, with ~ between, in mm: a pixel across ~ a pixel up ~ thickness under the drawing ~ height of the drawing ~ middle of the pins from the left, 0: none ~ how far they reach up ~ and down.
   S.drR are the channels of a frame: the first of their three columns ~ the row where the opening begins; one for every leaf, with ; between */
const LEAF = {T:2, rel:0.8, back:0.6, pin:1.8, hinge:0.6, free:0.5, top:0.4, low:1.3, in:1.2, ch:2, cover:0.4, skin:0.4, room:2.7, mid:2.5}, LID = {T:0.8, rel:0.4, mono:1, gap:0.25, in:4, floor:1}, OPENS = {door:1, bars:1, secret:1};      // back: how far the leaf stands in front of the back of its frame; in: how far the upper pin stands in the lintel; ch: rows of its channel; mid: pixels from the jamb to the middle of the pins. LID.in: how many pixels smaller the pit is than its lid
const leafRead = (r = S.lfR) => { const p = String(r || '').split('~').map(Number), n = (v, a, b, d) => v >= a && v <= b ? v : d; return {cx:n(p[0], 0.3, 3, 1), cy:n(p[1], 0.3, 3, 1), T:n(p[2], 0.4, 6, LEAF.T), rel:n(p[3], 0.2, 3, LEAF.rel), px:n(p[4], 0, 200, 0), up:n(p[5], 0, 12, 0), dn:n(p[6], 0, 20, 0)}; };
function leafParams(P) {
  const t = P.lf = leafRead(), G = S.grid, hi = Math.max(0.2, ...Object.values(P.tops).map(z => z - P.T)), W = G.W * t.cx, H = G.H * t.cy + t.up + t.dn; for (const k of Object.keys(P.tops)) P.tops[k] = +(t.T + Math.max(0.2, Math.round((P.tops[k] - P.T) / hi * t.rel / 0.2) * 0.2)).toFixed(2);
  return Object.assign(P, {cell:t.cx, T:t.T, backD:G.back && t.T > 1.5 ? 0.4 : 0, ft:Math.max(t.T, ...P.reliefIdx.map(i => P.tops[i])), figW:W, figH:H, tabCx:W / 2, raiseTop:t.T, rN:0, nSunk:0, sinkD:0, hull:[[0, 0], [W, 0], [W, H], [0, H]]});
}
/* a pin lying along y, eight-sided, flat on the bed, with narrower ends */
function pinBody(x, y0, y1, thin, rr) {
  const r = rr || LEAF.pin / 2, s = r * Math.tan(Math.PI / 8), k = thin ? 0.6 : 1, b = extrude([{outer:[[s, 0], [r, r - s], [r, r + s], [s, 2 * r], [-s, 2 * r], [-r, r + s], [-r, r - s], [-s, 0]].map(p => [x + p[0] * k, p[1]]), holes:[]}], y0, y1); for (let i = 0; i < b.pos.length; i += 3) { const z = b.pos[i + 1]; b.pos[i + 1] = b.pos[i + 2]; b.pos[i + 2] = z; } for (let i = 0; i < b.idx.length; i += 3) { const q = b.idx[i + 1]; b.idx[i + 1] = b.idx[i + 2]; b.idx[i + 2] = q; }
  return Object.assign(b, {g:[{outer:[[x - r * k, y0], [x + r * k, y0], [x + r * k, y1], [x - r * k, y1]], holes:[]}], z:[0, 2 * r]});
}
function buildLeaf(G, P) {
  const t = P.lf, parts = new Map(), warn = [], add = (ci, b) => { if (!parts.has(ci)) parts.set(ci, {role:'figure', ci, bodies:[]}); parts.get(ci).bodies.push(b); }, at = p => [p[0] * t.cx, p[1] * t.cy + t.dn], mask = f => { const m = new Uint8Array(G.W * G.H); let n = 0; for (let i = 0; i < m.length; i++) if (G.front[i] >= 0 && f(i)) { m[i] = 1; n++; } return n ? m : null; }, put = (ci, m, a, b) => { if (m) add(ci, extrude(mapGroups(trace(m, G.W, G.H, 0.01), at), a, b)); };
  if (P.backD) { const bl = i => G.back[i] >= 0 ? G.back[i] : S.slab; if (S.mono) { const L = backLines(G, bl, null); put(S.slab, mask(i => !L[i]), 0, P.backD); } else { const c = new Set(); G.front.forEach((v, i) => { if (v >= 0) c.add(bl(i)); }); for (const ci of c) put(ci, mask(i => bl(i) === ci), 0, P.backD); } }
  put(S.slab, mask(() => true), P.backD, P.T); for (const ci of P.reliefIdx) { const gs = insetGroups(G, P, ci, i => G.front[i] === ci, S.blackKeep ? 0 : S.edgeIn, S.colGap, 0); if (gs.length) add(ci, extrude(mapGroups(gs, p => [p[0], p[1] / t.cx * t.cy + t.dn]), P.T, P.tops[ci])); }
  if (t.px) { const y = G.H * t.cy + t.dn, e = 0.6; for (const [a, b] of [[y, P.figH], [t.dn, 0]]) { const q = b + (b > a ? -e : e); add(S.slab, pinBody(t.px, Math.min(a, q), Math.max(a, q))); add(S.slab, pinBody(t.px, Math.min(q, b), Math.max(q, b), 1)); } }
  return {P, parts:[...parts.values()].sort((a, b) => a.ci - b.ci), warn};
}
Object.assign(KINDS, {leaf:'Loose part'}); Object.assign(FLAT, {leaf:1}); NOCLASS.leaf = 1; Object.assign(OWN0, {lfR:'', drR:'', tlP:0}); Object.assign(S, {lfR:'', drR:'', tlP:0});

/* ---- the frame: what 06-model.js leaves out and adds for every channel ---- */
const drRead = (r, G) => { const l = String(r || '').split(';').map(s => s.split('~').map(Number)).filter(([c, u]) => c >= 0 && c + 3 <= G.W && u >= LEAF.ch && u < G.H).map(([c, u]) => ({c:Math.round(c), u:Math.round(u)})); return l.length ? l : null; };
/* 1: the channel in the lintel, 2: the groove in the threshold; behind both stays a skin */
const drChan = (G, P) => { const m = new Uint8Array(G.W * G.H); for (const {c, u} of P.dr) for (let x = c; x < c + 3; x++) { for (let y = u - LEAF.ch; y < u; y++) m[y * G.W + x] = 1; for (let y = G.H - 3; y < G.H; y++) m[y * G.W + x] = 2; } return m; };
/* a channel is three pixels wide; two strips make it as narrow as the pin likes it */
const drSides = (G, P, z0) => P.dr.flatMap(({c, u}) => { const k = P.cell, w = (3 * k - LEAF.room) / 2, y0 = (G.H - u) * k, y1 = y0 + LEAF.ch * k; return w > 0.05 ? [c * k, (c + 3) * k - w].map(x => extrude([{outer:[[x, y0], [x + w, y0], [x + w, y1], [x, y1]], holes:[]}], z0, P.T + LEAF.cover)) : []; });
/* the tab in pieces, without the places where the lower pins stand */
const drTab = (P, x0, x1) => { const out = [], h = LEAF.room / 2; let a = x0; for (const m of P.dr.map(({c}) => (c + 1.5) * P.cell).sort((p, q) => p - q)) { if (m - h > a + 1) out.push([a, m - h]); a = Math.max(a, m + h); } if (x1 > a + 1) out.push([a, x1]); return out; };

/* ---- the doors of a piece that can open, in pixels as one sees it from the front: a, o: where the opening begins and how wide it is; u: its first row. A secret door begins below a whole course of stones, and one of them covers its upper pin. mid: how many pixels the pins stand from the jamb, for the left and the right leaf: 2.5, or more where the foot begins later. ks, ea, eb, tall as for sceneSide; foot: how many pixels at its two ends a piece has no room for a pin ---- */
function sceneDoors(ks, ea, eb, tall, foot = [0, 0]) {
  const n = ks.length, W = SQP * n + ea + eb, H = Math.max(...ks.map(k => scenH(k, tall))), l = []; for (let i = 0; i < n;) { const k = ks[i]; let j = i + 1; if (k === 'door' && ks[j] === 'door') j++; if (OPENS[k]) { const p = i ? i * SQP + ea : 0, q = j < n ? j * SQP + ea : W, w = q - p, two = j - i > 1, o = two ? 8 * Math.floor((w - 8) / 8) : w > 21 ? tall ? 16 : 14 : 10; const a = p + (w - o >> 1), sh = v => LEAF.mid + Math.max(0, Math.ceil(v)); l.push({k, a, o, u:(k === 'secret' ? 10 : tall ? 11 : 6) + H - scenH(k, tall), two, mid:[sh(foot[0] - a - LEAF.mid), sh(a + o - LEAF.mid - W + foot[1])]}); } i = j; } return l;
}
/* the foot of a piece begins bsA mm from its left end and ends bsB mm before its right one; its slot begins 1.35 mm further in, and the pin needs its room */
const sceneFoot = o => ['bsA', 'bsB'].map(k => ((o.s && o.s[k] !== undefined ? +o.s[k] : 3.3) + 1.35 + LEAF.pin / 2 + 0.2) / (SQ / SQP * 0.98));
/* the leaves for a frame that sceneDoc made with move: cut out of the drawing of the closed door, a hair smaller, so that they turn. o: what the frame was made with; frame: the frame itself, for the depth of its foot */
function sceneLeaves(ks, o, frame) {
  if (typeof ks === 'string') ks = [ks]; const {ea = 0, eb = 0, seed = 1, cols = {}, tall} = o, D = sceneDoors(ks, ea, eb, tall, sceneFoot(o)); if (!D.length) return []; const F = sceneSide(ks, ea, eb, seed, 0, 0, tall), B = sceneSide(ks, ea, eb, seed, 1, 0, tall), W = F.W, cell = SQ / SQP * (o.whole ? 1 : 1 - 0.3 / (W * SQ / SQP)), tab = withMini(frame, () => params().tabD) || 2.5, out = [];
  for (const d of D) for (const right of d.two ? [0, 1] : [0]) {
    const w = d.two ? d.o / 2 : d.o, a = d.a + right * w, mid = d.mid[right], post = mid + 0.5, rows = F.H - 3 - d.u, letters = (C, back) => { const l = [], X0 = back ? W - a - w : a; for (let y = 0; y < rows; y++) for (let x = 0; x < w; x++) { const h = !!right === !!back ? x : w - 1 - x, e = w - 1 - h; let v = C.c[(d.u + y) * W + X0 + x];      // h: pixels from the hinge, e: from the free edge
      if (d.k === 'bars' && h <= post) v = h % post ? 'a' : 'k'; if (d.k === 'bars' && y > rows - 3) v = y === rows - 2 && h && e ? 'a' : 'k'; if (!h || y === rows - 1) v = 'k'; if (d.k !== 'secret' && !d.two && y < 4 - e && (y < 3 - e || w < 12)) v = y < 3 - e ? '.' : v === '.' ? v : 'k'; l.push(v); } return l; };
    const pal = [], no = {}, hex = v => (cols[v] || SCEN_C[v][1]).toLowerCase(), lab = v => { if (v === '.') return 0; if (!no[v]) { const h = hex(v), i = pal.indexOf(h); no[v] = i >= 0 ? i + 1 : pal.push(h); } return no[v]; }; lab('k'); const f = Uint8Array.from(letters(F, 0), lab), b = Uint8Array.from(letters(B, 1), lab); for (let y = 0; y < rows; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = y * w + w - 1 - x; if (!f[i]) b[j] = 0; else if (!b[j]) b[j] = 1; }
    const mm = w * cell - LEAF.hinge - (d.two ? LEAF.free / 2 : LEAF.free), px = mid * cell - LEAF.hinge, r = [mm / w, (rows * cell - LEAF.top - LEAF.low) / rows, LEAF.T, LEAF.rel, right ? mm - px : px, LEAF.top + LEAF.in, LEAF.low + 3 * cell + tab].map(v => +v.toFixed(3)).join('~');
    out.push(Object.assign(leafDoc({W:w, H:rows, pal, f, b, r, name:o.leaf || T(d.k === 'secret' ? 'Secret door' : d.k === 'bars' ? 'Barred door' : 'Door leaf'), s:o.s}), {at:{x:(right ? a + w - mid : a + mid) * cell, right, k:d.k}}));
  } return out;
}
/* where a leaf stands in its frame: takes a point of the leaf as it is printed to where it is in the frame that stands in its foot (as t3Model has it), opened by deg */
function leafAt(frame, leaf, deg = 0) {
  const [X0, Y0, Z0] = withMini(frame, () => { const P = params(); return [P.tabCx, P.ft / 2 + (P.fy || 0), P.Hb + 3 * P.cell]; }), t = withMini(leaf, () => params().lf), a = (leaf.at.right ? -1 : 1) * deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X = leaf.at.x - X0, Y = Y0 - LEAF.back - LEAF.pin / 2, Z = Z0 + LEAF.low - t.dn; return (x, y, z) => { const u = x - t.px, v = LEAF.pin / 2 - z; return [X + u * c - v * s, Y + u * s + v * c, Z + y]; };
}
const leafDoc = o => ({id:newId(), name:o.name, W:o.W, H:o.H, cls:'medium', pal:o.pal, f:o.f, b:o.b || null, s:{kind:'leaf', lfR:o.r, tokNo:0, wm:false, hMed:REF_H, size:'medium', baseD:25, factor:1, col:{slab:o.pal[0], base:o.pal[0], wm:o.pal[1] || o.pal[0]}, ...(o.s && o.s.mono ? {mono:1} : {}), ...(o.s && o.s.bsMap ? {bsMap:o.s.bsMap} : {})}, t:Date.now(), u:Date.now()});

/* ---- traps: a square with a lid of its own in the middle, and a pit below it with something nasty on its floor. PIT: 1 = the colour of the stones ---- */
const PITS = {trap:['..#....#..', '..#....#..', '.###..###.', '.###..###.', '..........', '#...##...#', '#...##...#', '##.####.##', '##.####.##', '..........'], loose:['..######..', '.########.', '##########', '#..####..#', '#..####..#', '####..####', '.########.', '..######..', '..#.##.#..', '..#.##.#..']};
const lidSize = (mono, ball) => mono || ball ? 12 : 14;       // in pixels; smaller where the pockets for clips or ball magnets come closer
/* the lid of a trap, with a gap for a fingernail on one side */
function lidDoc(m, k, ball) {
  const n = lidSize(m.mono, ball), o = SQP / 2 - n / 2, c = SQ / SQP, lv = [], v = (x, y) => terPx(k, o + x, o + y, 1, () => k), pal = [(m.mono || m.slab).toLowerCase()], hex = q => (m.mono ? monoTone(m.mono, terLv(k, q)) : terCol(m, k, q)).toLowerCase(); for (let q = 1; q < 5; q++) lv.push([terLv(k, q), q]); if (m.mono) lv.sort((a, b) => a[0] - b[0]); for (const [, q] of lv) { let used = false; for (let i = 0; i < n * n && !used; i++) used = v(i % n, Math.floor(i / n)) === q; if (used && !pal.includes(hex(q))) pal.push(hex(q)); }
  const f = Uint8Array.from({length:n * n}, (_, i) => { const x = i % n, y = Math.floor(i / n), q = v(x, y); return y === n - 1 && Math.abs(x + 0.5 - n / 2) < 2 ? 0 : q ? pal.indexOf(hex(q)) + 1 : 1; }), s = +((n * c - 2 * LID.gap) / n).toFixed(4); return leafDoc({W:n, H:n, pal, f, r:[s, s, LID.T, m.mono ? LID.mono : LID.rel, 0, 0, 0].join('~'), name:T(k === 'trap' ? 'Trapdoor, the lid' : 'False floor, the lid'), s:{mono:m.mono ? 1 : 0, bsMap:m.seed}});
}
