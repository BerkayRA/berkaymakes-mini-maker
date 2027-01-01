const SIZE_CLASSES = {
  tiny:       {key: 'T', f: 0.6, D: 20,  W: 24},
  small:      {key: 'S', f: 0.8, D: 25,  W: 26},
  medium:     {key: 'M', f: 1,   D: 25,  W: 30},
  large:      {key: 'L', f: 2,   D: 50,  W: 60},
  huge:       {key: 'H', f: 3,   D: 75,  W: 125},
  gargantuan: {key: 'G', f: 4,   D: 100, W: 170}};
const CLASS_ORDER = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
const HEIGHT_GROUP = {tiny: 'TSM', small: 'TSM', medium: 'TSM', large: 'L', huge: 'H', gargantuan: 'G'};
const MODES = ['single', 'bulk', 'ready', 'flat', 'tray', 'bases', 'pile', 'line', 'rack', 'cells', 'slots', 'pocket'];
const ANY = new Set(['pile', 'line', 'rack', 'cells', 'slots', 'pocket']);   // rows for things that are no minis; their sizes are their own
const FIL = {black: '#1c1c1c', white: '#f2f2f2', silver: '#a7adb3', yellow: '#f4c430', green: '#3fa34d', 'dark green': '#1f5130',
  gold: '#c9a227', blue: '#2a5bd7', brown: '#7a4a2a', violet: '#7b4bb7', red: '#c8322b', skin: '#e8b48f'};

const filHex = c => FIL[c] || (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#888888');

const DEFAULTS = {
  v: 2, title: 'PARTY', boxTitles: {},
  rows: [
    {cls: 'medium', mode: 'ready', count: 5, name: 'PARTY'},
    {cls: 'medium', mode: 'bulk', count: 10, perSlot: 10, name: 'SKELETONS'},
    {cls: 'small', mode: 'bulk', count: 10, perSlot: 10, name: 'GOBLINS'},
    {cls: 'large', mode: 'flat', count: 2, stack: 2, name: 'LARGE'}],
  autoBases: true, baseStore: 'trough', grouping: 'height',
  relief: 'single', reliefN: 3, thickScale: true,
  clearW: 0.5, clearT: 0.2, bulkGap: 0.15, bulkSlack: 0.6, topClear: 0.5,
  wall: 1.6, divider: 0.9, floor: 1.2, ribFrac: 0.7,
  notch: true, pushSlot: true, baseRails: true, follower: true,
  lid: 'slide', lidT: 2.4, lidClear: 0.3, latch: true, clasp: true,
  magnets: false, magD: 6, magH: 3, magFit: 0.15,
  troughClear: 0.6, wellClear: 0.6, folGrip: 0.5, hingeClear: 0.35, stackClear: 0.1, latchBump: 0.9,
  folV: 2, folReach: 0.6, pipClear: 0.3,   // follower v2 (pawl reach into its 1 mm teeth); print-in-place clearance for chests and bolts
  grooveD: 0.8, lightFloor: true, floorText: true,   // trays: how deep the lid's groove goes into the wall, slots in the floors of the upper ones, names on the floors
  tolV: 3,   // tolerance defaults version: 2 = measured on the X2D test kit (Dec 2026); 3 = follower pawls reworked
  stackLip: true, gridfinity: false, gfMagnets: false,
  art: {logo: true, wordmark: true, title: true, map: true, style: 'inlay', depth: 0.6},
  frontTitle: true,
  colours: {box: 'black', lid: 'black', art: 'gold'},
  fill: {on: false, x: 200, y: 160, z: 60},
  cornerR: 3, plate: {x: 256, y: 256, z: 256}, margin: 6, pla: 1.24};

const r02 = v => Math.max(0.2, Math.round(v / 0.2) * 0.2);
const baseHb = D => Math.max(3.2, r02(4 * Math.sqrt(D / 25)));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const dFor = (cls, P) => { const f = SIZE_CLASSES[cls].f; return P.divider + (f >= 3 ? 0.9 : f >= 2 ? 0.45 : 0); };
const RACK = {d: 0.5, p: 1.0};
const FOL = {t: 2.0, gap: 0.8};
/* follower v2: coarse ratchet teeth on the slot walls (1 mm deep, 2.5 mm pitch: a flat valley, a ramp, a square locking face),
   the two walls half a tooth apart; the follower's pawls are square tabs on spring arms that bend in the print plane */
const RACK2 = {d: 1.0, p: 2.5, v: 1.3, r: 1.2};
// side: the plate's clearance to the tooth tips; sl: the slot that lets each spring arm swing its pawl clear of a tooth
const FOL2 = {t: 3.0, tab: 1.0, pad: 1.0, gap: 1.0, g: 0.4, side: 0.2, sl: 1.4};
const fv2 = P => P.folV === 2;
const rackD = P => fv2(P) ? RACK2.d : RACK.d;
const folRoom = P => fv2(P) ? FOL2.t + FOL2.pad + FOL2.gap : FOL.t + FOL.gap;
const bRackD = b => b.rd ?? RACK.d, bFolRoom = b => b.fr ?? (FOL.t + FOL.gap);
/* lids that sit on the box rim with a locating skirt (rather than sliding in a groove) */
const RIM_LIDS = new Set(['hinge', 'snap', 'chest', 'chestBolt', 'twist', 'bolts']);
const CHESTS = new Set(['chest', 'chestBolt', 'twist']);           // box and lid print as one piece
const FRONT_CLOSURES = new Set(['snap', 'chest', 'chestBolt', 'twist', 'hinge']);   // hardware on the box front: no front title
const LID2 = {T: 2.4, Tbolt: 3.6};
const grooveOf = P => Math.min(P.grooveD || 0.8, P.wall - 0.6);
const lidT2 = lid => lid === 'chestBolt' || lid === 'bolts' ? LID2.Tbolt : LID2.T;
const CARD = 0.8, TAB_RISE = 3.5, GF = {pitch: 42, h: 4.75};
// sliding-lid and tray latch: fixed bump on the front wall top, a flex tab in the lid with a pocket, a channel under the lid
const LATCH = {wF: 4.0, tabW: 10, slot: 0.7, L: 30, Ltray: 34, bh: 0.9, depth: 1.1, bump0: 1.0, pocket0: 0.8, pocket1: 3.4, land1: 4.6, chW: 7.2, bumpW: 6};
const HINGE = {rk: 3.2, pin: 2.6, hole: 2.95, gap: 0.4, skirt: 2.5};
const holeD = P => HINGE.pin + (P.hingeClear ?? 0.35);
const CLASP_ = 0;
const CLASP = {w: 16, L: 16, t: 1.3, py: -3.6, lug: 4};   // pivot 3.6 mm in front of the box face, 1 mm under the lid

/* Mini dimensions from the Layered Mini Maker rules; a row can override width, height (with tab), thickness and base diameter */
function miniDims(cls, P, row = {}) {
  const z = SIZE_CLASSES[cls] || SIZE_CLASSES.medium, f = z.f, tf = P.thickScale ? f : Math.min(f, 1);
  const T = Math.max(r02(2.4 * tf), 1.6, 1.2), n = clamp(Math.round(P.reliefN || 3), 1, 3);
  const thick0 = P.relief === 'single' ? T + r02(1.0 * tf) : T + r02(0.6 * tf) + (n - 1) * r02(0.4 * tf);
  const D = +row.D > 8 ? +row.D : z.D, hb = baseHb(D), Hb = +(hb + clamp(+row.top || 0, 0, 2)).toFixed(2), tabD = Math.max(1, Math.min(3 * f, hb - 1.3));      // top: the height of a printed texture on the base
  const H = +(+row.H > 5 ? +row.H : 32 * f + tabD).toFixed(2);
  return {cls, f, thick: +(+row.T > 0.8 ? +row.T : thick0).toFixed(2), D, Dtop: D - 0.5 * hb, Hb, top: +(Hb - hb).toFixed(2), tabD, H,
    figH: +(H - tabD).toFixed(2), W: +(+row.W > 5 ? +row.W : z.W), key: z.key, defW: z.W, defH: +(32 * f + tabD).toFixed(2)};
}

/* ---------- blocks: one compartment group each ---------- */
function rowBlocks(row, ri, P, maxLen) {
  if (ANY.has(row.mode)) return anyBlocks(row, ri, P, maxLen);
  const n0 = Math.max(0, Math.round(+row.count || 0)); if (!n0 || !SIZE_CLASSES[row.cls]) return [];
  const m = miniDims(row.cls, P, row), d = dFor(row.cls, P), base = {row: ri, cls: row.cls, m, d, name: (row.name || '').trim()};
  const out = [], chunk = (n, per, mk) => { for (let left = n; left > 0; left -= per) out.push(mk(Math.min(per, left))); };
  switch (row.mode) {
    case 'single': {
      const gap = m.thick + 2 * P.clearT, cap = Math.max(1, Math.floor((maxLen + d) / (gap + d)));
      chunk(n0, cap, k => ({...base, kind: 'single', n: k, w: m.W + 2 * P.clearW, len: k * gap + (k - 1) * d, H: m.H, gap, split: 'pitch', pitch: gap + d}));
      break;
    }
    case 'bulk': {
      const nd = Math.max(0, Math.round(+row.dividers || 0)), fol = P.follower ? folRoom(P) : 0;
      const pitch = m.thick + P.bulkGap, extra = nd * (CARD + P.bulkGap) + P.bulkSlack + fol;
      const per = clamp(Math.round(+row.perSlot || 10), 1, Math.max(1, Math.floor((maxLen - extra) / pitch)));
      chunk(n0, per, k => ({...base, kind: 'bulk', n: k, cap: per, nd, w: m.W + 2 * P.clearW + (P.follower ? 2 * rackD(P) : 0),
        len: per * pitch + extra, H: m.H + (nd ? TAB_RISE : 0), fol: !!P.follower, rd: rackD(P), fr: folRoom(P), fv: fv2(P) ? 2 : 1,
        labels: String(row.labels || '').split(',').map(s => s.trim()).filter(Boolean)}));
      break;
    }
    case 'ready': {
      const pitch = m.D + 1.0, cap = Math.max(1, Math.floor((maxLen + d) / (pitch + d)));
      chunk(n0, cap, k => ({...base, kind: 'ready', n: k, w: Math.max(m.W, m.D) + 1.0, len: k * pitch + (k - 1) * d, H: m.Hb + m.figH, pitch, split: 'pitch', pitchD: pitch + d}));
      break;
    }
    case 'flat': {
      const k = clamp(Math.round(+row.stack || 2), 1, 6);
      chunk(n0, k, kk => ({...base, kind: 'flat', n: kk, w: Math.max(m.W, m.D) + 1.0, len: Math.max(m.H, m.D) + 1.0, H: kk * m.Hb + kk * m.thick + (kk - 1) * CARD + 1.0}));
      break;
    }
    case 'tray':
      for (let i = 0; i < n0; i++) out.push({...base, kind: 'flat', n: 1, tray: true, w: Math.max(m.W, m.D) + 1.0, len: Math.max(m.H, m.D) + 1.0, H: m.Hb + m.thick + 1.0});
      break;
    case 'bases':
      out.push(...baseBlocks(row.cls, n0, row.store || P.baseStore, +row.perWell || 0, P, maxLen, base, row.D, row.top));
      break;
  }
  return out;
}
function baseBlocks(cls, n, store, perWell, P, maxLen, base = {}, D = 0, top = 0) {
  const m = miniDims(cls, P, {D, top}), out = [];
  const wc = P.wellClear ?? 0.6, tc = P.troughClear ?? 0.6;
  if (store === 'wells') out.push({...base, cls, m, kind: 'wells', nb: n, perWell, wc, d: dFor(cls, P), w: m.D + wc + 1.8 - 0.6, len: 0, H: 0});
  else {
    const fol = P.follower ? folRoom(P) : 0, per = m.Hb + 0.25, cap = Math.max(1, Math.floor((maxLen - 1 - fol) / per));
    for (let left = n; left > 0; left -= cap) { const k = Math.min(cap, left);
      out.push({...base, cls, m, kind: 'trough', n: k, d: dFor(cls, P), w: m.D + tc + (P.follower ? 2 * rackD(P) : 0), len: k * per + 1.0 + fol, H: m.D + 0.5,
        fol: !!P.follower, rd: rackD(P), fr: folRoom(P), fv: fv2(P) ? 2 : 1, split: 'trough', per}); }
  }
  return out;
}
/* wells need the box height: perWell bases per tube, tubes in lines of up to k */
function resolveWells(blocks, Hin, P, maxLen) {
  const out = [];
  for (const b of blocks) {
    if (b.kind !== 'wells') { out.push(b); continue; }
    const m = b.m, per = b.perWell > 0 ? b.perWell : Math.max(1, Math.floor((Hin - 0.5) / m.Hb));
    const nw = Math.ceil(b.nb / per), pitch = m.D + b.wc + 0.9, lineMax = Math.max(1, Math.floor((maxLen - 0.9) / pitch));
    const k = Math.min(lineMax, Math.max(1, Math.ceil(Math.sqrt(nw))));
    let left = b.nb;
    for (let w = 0; w < nw; w += k) {
      const kk = Math.min(k, nw - w), holds = Math.min(left, kk * per); left -= holds;
      out.push({...b, nw: kk, per, holds, len: (kk - 1) * pitch + m.D + b.wc + 1.2, H: per * m.Hb + 0.5, pitch, split: 'wells'});
    }
  }
  return out;
}
/* split long splittable blocks into n parts (for squarer boxes) */
function splitBlock(b, parts) {
  if (parts <= 1 || !b.split) return [b];
  if (b.split === 'pitch' || b.split === 'trough') {
    const n = b.n, per = Math.ceil(n / parts), out = [];
    for (let left = n; left > 0; left -= per) {
      const k = Math.min(per, left), c = {...b, n: k};
      if (b.kind === 'single') c.len = k * b.gap + (k - 1) * b.d;
      else if (b.kind === 'ready') c.len = k * b.pitch + (k - 1) * b.d;
      else if (b.kind === 'trough') c.len = k * b.per + 1.0 + (b.fol ? bFolRoom(b) : 0);
      out.push(c);
    }
    return out;
  }
  if (b.split === 'wells') {
    const per = Math.ceil(b.nw / parts), out = []; let left = b.holds;
    for (let w = 0; w < b.nw; w += per) { const kk = Math.min(per, b.nw - w), holds = Math.min(left, kk * b.per); left -= holds;
      out.push({...b, nw: kk, holds, len: (kk - 1) * b.pitch + b.m.D + b.wc + 1.2}); }
    return out;
  }
  return [b];
}

/* pack blocks into columns (columns run along Y) for a target column length L */
function packColumns(blocks, L, d) {
  const sorted = [...blocks].sort((a, b) => b.w - a.w || b.len - a.len);
  const cols = [];
  for (const b of sorted) {
    let best = null, bestWaste = Infinity;
    for (const c of cols) {
      if (c.len + d + b.len > L + 1e-6 || b.w > c.w + 4) continue;
      const waste = Math.abs(c.w - b.w) * b.len;
      if (waste < bestWaste) { best = c; bestWaste = waste; }
    }
    if (best) { best.blocks.push(b); best.len += d + b.len; best.w = Math.max(best.w, b.w); }
    else cols.push({w: b.w, len: b.len, blocks: [b]});
  }
  return cols;
}

/* ---------- things that are no minis: flat in piles, standing in lines, round ones on edge in a rack, each in a place of its own, or loose in a pocket ----------
   pile: W x L, each T thick; line: W wide, L deep, H high; rack: D across, each T thick, hole: rings; cells: W x L x H each, row.per of them side by side, row.tags: names for their floors; pocket: the room itself, W x L x H.
   row.each gives every piece its own size: the thickness in a pile, [width, depth] in a line. row.rib: ribs between the lines */
const PLAY = 0.5, LGAP = 0.6, sizeIn = (v, d, a = 4, b = 240) => +v > 0 ? clamp(+v, a, b) : d;
function anySizes(row) {
  const n = Math.min(600, Math.max(0, Math.round(+row.count || 0))), W = sizeIn(row.W, 40), L = sizeIn(row.L, 40), H = sizeIn(row.H, 20, 1), T = sizeIn(row.T, 4, 0.2, 60), own = Array.isArray(row.each) && row.each.length === n ? row.each : null;
  return {n, W, L, H, T, D: sizeIn(row.D, 25, 8, 130), hole: sizeIn(row.hole, 0, 1, 120), each: row.mode === 'pile' || row.mode === 'rack' ? own || Array(n).fill(T) : row.mode === 'line' ? own || Array.from({length: n}, () => [W, L]) : null};
}
const anyBase = (row, ri, P) => ({row: ri, cls: 'medium', m: miniDims('medium', P), d: P.divider, name: (row.name || '').trim(), any: true, turn: true});
/* a list cut into at most n runs, one after the other, with the largest sum as small as possible: [[from, to], ...] */
function runs(l, n) {
  const cut = m => { const out = []; let a = 0, s = 0; l.forEach((v, i) => { if (i > a && s + v > m + 1e-6) { out.push([a, i]); a = i; s = 0; } s += v; }); out.push([a, l.length]); return out; };
  let lo = Math.max(...l), hi = l.reduce((a, b) => a + b, 0); for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2; if (cut(mid).length <= n) hi = mid; else lo = mid; } return cut(hi);
}
const sumOf = (l, a, b) => { let s = 0; for (let i = a; i < b; i++) s += l[i]; return s; };
function pileBlocks(row, ri, P, n) {
  const z = anySizes(row), base = anyBase(row, ri, P); return runs(z.each, n).map(([a, b], i, all) => ({...base, kind: 'pile', n: b - a, from: a, part: all.length > 1 ? i : -1, w: z.W + 2 * PLAY, len: z.L + 2 * PLAY, H: +(sumOf(z.each, a, b) + 0.4).toFixed(2)}));
}
/* lines: side by side as far as cap (mm) goes, then the next line begins; n: over how many compartments they go */
function lineBlocks(row, ri, P, cap, n) {
  const z = anySizes(row), base = anyBase(row, ri, P), rib = row.rib ? P.divider : 0, lines = [];
  z.each.map((e, i) => [i, e[0], e[1]]).sort((a, b) => Math.round(b[2] - a[2]) || b[1] - a[1] || a[0] - b[0]).forEach(([i, w, d]) => { let l = lines.find(q => q.w + LGAP + w <= cap + 1e-6); if (!l) lines.push(l = {w: -LGAP, d: 0, l: []}); l.l.push([i, w, d]); l.w += LGAP + w; l.d = Math.max(l.d, d); });
  for (const l of lines) l.l.sort((a, b) => a[0] - b[0]); lines.sort((a, b) => a.l[0][0] - b.l[0][0]); const W = Math.max(...lines.map(l => l.w));
  return runs(lines.map(l => l.d + LGAP + rib), n).map(([a, b], i, all) => { let y = PLAY; const q = lines.slice(a, b).map((l, j) => { let x = PLAY; const o = {y: +y.toFixed(2), d: l.d, l: l.l.map(([k, w, d]) => { const r = [k, +x.toFixed(2), w, d]; x += w + LGAP; return r; })}; y += l.d + LGAP + (j < b - a - 1 ? rib : 0); return o; });
    return {...base, kind: 'line', n: q.reduce((s, l) => s + l.l.length, 0), lines: q, rib, part: all.length > 1 ? i : -1, w: +(W + 2 * PLAY).toFixed(2), len: +(y - LGAP + PLAY).toFixed(2), H: z.H}; });
}
/* the pieces of a line as they stand in the box: [number in the row, middle x, middle y, width, depth, 1 = turned] */
const linePieces = b => b.lines.flatMap(l => l.l.map(([i, x, w, d]) => { const u = x + w / 2, v = l.y + l.d / 2; return b.rot ? [i, b.ox + v, b.oy + u, w, d, 1] : [i, b.ox + u, b.oy + v, w, d, 0]; }));
/* round things on edge, like chips: room to leaf through them, and slopes on both sides so that they stand in the middle */
const RACKC = 0.8, LEAF = 3.5;
function rackBlocks(row, ri, P, n) {
  const z = anySizes(row); return runs(z.each, n).map(([a, b], i, all) => ({...anyBase(row, ri, P), kind: 'rack', n: b - a, from: a, part: all.length > 1 ? i : -1, ts: z.each.slice(a, b), D: z.D, hole: z.hole, w: +(z.D + RACKC).toFixed(2), len: +(sumOf(z.each, a, b) * 1.03 + LEAF).toFixed(2), H: +(z.D + 0.3).toFixed(2)}));
}
/* how far the slopes of a rack reach, so that they just miss the round edge */
const rackA = b => { const r = b.D / 2; return +(b.w / 2 + r - Math.SQRT2 * (r + 0.15)).toFixed(3); };
/* the pieces of a rack: [number in the row, middle along the rack, thickness] */
const rackPieces = b => { let y = 1; return b.ts.map((t, i) => { const o = [b.from + i, +(y + t / 2).toFixed(3), t]; y += t * 1.03; return o; }); };
/* a place for every piece, nx side by side, the ribs between them low enough for fingers */
function cellBlocks(row, ri, P, nx) {
  const z = anySizes(row), per = clamp(Math.round(+row.per || z.n), 1, z.n), out = [], u = z.W + 2 * PLAY, v = z.L + 2 * PLAY, rib = P.divider;
  for (let a = 0; a < z.n; a += per) { const n = Math.min(per, z.n - a), ny = Math.ceil(per / nx); out.push({...anyBase(row, ri, P), kind: 'cells', n, from: a, part: z.n > per ? out.length : -1, nx, ny, u, v, rib, tags: Array.isArray(row.tags) ? row.tags.slice(a, a + n) : undefined, w: +(nx * (u + rib) - rib).toFixed(2), len: +(ny * (v + rib) - rib).toFixed(2), H: z.H}); } return out;
}
const cellForms = row => { const z = anySizes(row), per = clamp(Math.round(+row.per || z.n), 1, Math.max(1, z.n)), l = []; for (let nx = 1; nx <= per; nx++) if (nx * Math.ceil(per / nx) - per <= Math.max(1, 0.2 * per)) l.push(nx); return l; };
/* where they lie: [number in the row, middle x, middle y, 1 = turned]; the first one is at the back on the left */
const cellPieces = b => Array.from({length: b.n}, (_, i) => { const c = i % b.nx, r = Math.floor(i / b.nx); return b.rot ? [b.from + i, b.ox + r * (b.v + b.rib) + b.v / 2, b.oy + (b.nx - 1 - c) * (b.u + b.rib) + b.u / 2, 1] : [b.from + i, b.ox + c * (b.u + b.rib) + b.u / 2, b.oy + (b.ny - 1 - r) * (b.v + b.rib) + b.v / 2, 0]; });
/* finger rings in a cushion: a slot for every ring, L long, W wide (as the band), H deep, and T how high a stone stands on the ring. They stand side by side and look to the front; cushion lies between them and around them */
const CUSH = {x: 6, y: 8, e: 6}, slotDims = row => ({u: sizeIn(row.L, 24, 12, 40), v: sizeIn(row.W, 2.8, 1, 12), deep: sizeIn(row.H, 13, 4, 30), st: row.T === undefined || row.T === null || row.T === '' ? 6.5 : clamp(+row.T || 0, 0, 20)});
function slotBlocks(row, ri, P, nx) {
  const z = anySizes(row), q = slotDims(row), per = clamp(Math.round(+row.per || z.n), 1, z.n), out = [];
  for (let a = 0; a < z.n; a += per) { const ny = Math.ceil(per / nx); out.push({...anyBase(row, ri, P), kind: 'slots', n: Math.min(per, z.n - a), from: a, part: z.n > per ? out.length : -1, nx, ny, ...q, w: +(nx * (q.u + CUSH.x) - CUSH.x + 2 * CUSH.e).toFixed(2), len: +(ny * (q.v + CUSH.y) - CUSH.y + 2 * CUSH.e).toFixed(2), H: q.u + q.st}); } return out;
}
/* where they stand: [number in the row, middle x, middle y, 1 = turned], in the middle of their room */
const slotPieces = b => { const a = b.u + CUSH.x, c = b.v + CUSH.y, w = b.nx * a - CUSH.x, d = b.ny * c - CUSH.y, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; return Array.from({length: b.n}, (_, i) => { const x = (i % b.nx) * a + b.u / 2 - w / 2, y = d / 2 - Math.floor(i / b.nx) * c - b.v / 2; return b.rot ? [b.from + i, cx - y, cy + x, 1] : [b.from + i, cx + x, cy + y, 0]; }); };
function pocketBlocks(row, ri, P) { const z = anySizes(row), base = anyBase(row, ri, P); return Array.from({length: Math.min(40, z.n)}, (_, i) => ({...base, kind: 'pocket', n: 1, part: z.n > 1 ? i : -1, w: z.W, len: z.L, H: z.H})); }
/* in a box of columns: piles up to 40 mm high, lines about as deep as they are wide */
function anyBlocks(row, ri, P, maxLen) {
  const z = anySizes(row); if (!z.n) return []; if (row.mode === 'pocket') return pocketBlocks(row, ri, P);
  if (row.mode === 'rack') { for (let n = 1; n <= z.n; n++) { const l = rackBlocks(row, ri, P, n); if (Math.max(...l.map(b => b.len)) <= Math.min(maxLen, 130) || n === z.n) return l; } }
  if (row.mode === 'cells' || row.mode === 'slots') { const make = row.mode === 'cells' ? cellBlocks : slotBlocks; let best = null; for (const nx of cellForms(row)) { const l = make(row, ri, P, nx), b = l[0]; if (b.len > maxLen || b.w > maxLen) continue; const s = b.w * b.len * (1 + 0.1 * Math.abs(Math.log(b.w / b.len))); if (!best || s < best[0]) best = [s, l]; } return best ? best[1] : []; }
  if (row.mode === 'pile') { const per = Math.round(+row.per || 0); if (per > 0) { const out = []; for (let a = 0; a < z.n; a += per) out.push(a); const b = pileBlocks(row, ri, P, 1)[0]; return out.map((a, i) => { const e = Math.min(z.n, a + per); return {...b, n: e - a, from: a, part: out.length > 1 ? i : -1, H: +(sumOf(z.each, a, e) + 0.4).toFixed(2)}; }); } return pileBlocks(row, ri, P, Math.max(1, Math.ceil(sumOf(z.each, 0, z.n) / 40))); }
  let best = null; const long = Math.max(...z.each.map(e => e[0])); for (let k = 1; k <= 8; k++) { const cap = k * (long + LGAP); if (k > 1 && cap > maxLen) break; for (const n of [1, 2, 3, 4]) { const l = lineBlocks(row, ri, P, cap, n); if (l.some(b => b.len > maxLen)) continue; const s = l.reduce((q, b) => q + b.w * b.len, 0) * (1 + 0.12 * Math.abs(Math.log(l[0].w / l[0].len))) * (1 + 0.1 * (l.length - 1)); if (!best || s < best[0]) best = [s, l]; break; } } return best ? best[1] : [];
}

/* ---------- plan: rows -> boxes ---------- */
function frontWall(P, kind) {
  if (kind === 'stack' || (P.lid === 'slide' && P.latch)) return LATCH.wF;
  if (P.lid === 'hinge' && P.magnets) return Math.max(P.wall, P.magD + 2 * P.magFit + 2.0);
  return P.wall;
}
function boxHeights(Hin, P, kind, tongue) {
  const gf = P.gridfinity && !tongue ? GF.h : 0;
  const zf = tongue ? 2.4 : gf + P.floor;
  const lid = kind === 'stack' ? 'slide' : P.lid;
  let zl, Hbox;
  if (lid === 'slide') { zl = zf + Hin; Hbox = zl + P.lidT; }
  else if (RIM_LIDS.has(lid)) { Hbox = zf + Hin + HINGE.skirt; if (lid !== 'hinge') Hbox = Math.max(Hbox, 24); zl = Hbox; }
  else { Hbox = zf + Hin; zl = Hbox; }
  return {zf, zl, Hbox, lid, gf};
}
/* can the box and its lid share one plate? (a chest prints as box and lid side by side, already joined) */
function onePlate(X, Y, P, kind) {
  const lid = kind === 'stack' ? 'none' : P.lid, W = P.plate.x - 2 * P.margin, H = P.plate.y - 2 * P.margin - 20;   // 20 mm left for latches, followers and cards
  if (lid === 'none') return true;
  const fit = (a, b) => (a <= W && b <= H) || (a <= H && b <= W);
  // clasps print folded out flat, 29 mm beyond the lid's edge (front only on a chest, front and back on the lift-off lid)
  if (CHESTS.has(lid)) return fit(X + 2, 2 * Y + 25 + (lid === 'chest' ? 29 : 0));
  const bx = X + (lid === 'bolts' ? 20 : 0), by = Y + (lid === 'snap' ? 58 : lid === 'slide' ? 0 : 5);
  return fit(2 * bx + 4, by) || fit(bx, 2 * by + 4);
}
function layoutGroup(blocks0, P, kind, opt = {}) {
  const maxLen = Math.min(P.plate.x, P.plate.y) - 2 * P.margin - 2 * P.wall - 4;
  const d = Math.max(P.divider, ...blocks0.map(b => b.d || P.divider));
  const pre = blocks0.filter(b => b.kind !== 'wells');
  let Hin = pre.length ? Math.max(...pre.map(b => b.H)) : 0;
  const wellsOnly = !pre.length;
  if (wellsOnly) { const w = blocks0.find(b => b.kind === 'wells'); Hin = (w.perWell > 0 ? w.perWell : Math.max(2, Math.floor((w.m.D + 0.5) / w.m.Hb))) * w.m.Hb + 0.5; }
  let blocks = resolveWells(blocks0, Hin, P, maxLen);
  Hin = Math.max(Hin, ...blocks.map(b => b.H)) + P.topClear;
  const wF = frontWall(P, kind), w = P.wall;
  const maxIn = {x: P.plate.x - 2 * P.margin - 2 * w, y: P.plate.y - 2 * P.margin - w - wF};
  const hts = boxHeights(Hin, P, kind, false);
  let best = null;
  for (let level = 0; level <= 4; level++) {
    const target = level ? Math.max(...blocks.map(b => b.len)) / (level + 1) : Infinity;
    const bl = level ? blocks.flatMap(b => b.len > target * 1.3 ? splitBlock(b, Math.round(b.len / target)) : [b]) : blocks;
    const minL = Math.max(...bl.map(b => b.len)), cand = new Set([minL]);
    for (let L = minL; L <= maxIn.y + 1e-6; L += 1) cand.add(+L.toFixed(2));
    for (const L of cand) {
      if (opt.fill && opt.fill.y && L + wF + w > opt.fill.y) continue;
      const cols = packColumns(bl, L, d);
      const Xi = cols.reduce((s, c) => s + c.w, 0) + (cols.length - 1) * d, Yi = Math.max(...cols.map(c => c.len));
      if (Xi > maxIn.x || Yi > maxIn.y) continue;
      const score = Xi * Yi * (P.floor + P.lidT) + 2 * (Xi + Yi) * (hts.Hbox) * w + cols.length * Yi * hts.Hbox * d * 0.5 + (onePlate(Xi + 2 * w, Yi + w + wF, P, kind) ? 0 : 1e7);
      if (!best || score < best.score - 1e-6) best = {score, cols, d};
    }
  }
  if (!best) {   // too big for one plate: split columns over several boxes
    const cols = packColumns(blocks, maxIn.y, d).sort((a, b) => b.w - a.w), boxes = [];
    let cur = [], curX = -d;
    for (const c of cols) { if (cur.length && curX + d + c.w > maxIn.x) { boxes.push(cur); cur = []; curX = -d; } cur.push(c); curX += d + c.w; }
    if (cur.length) boxes.push(cur);
    return boxes.map(c => finishBox(c, Hin, P, d, kind, opt));
  }
  return [finishBox(best.cols, Hin, P, best.d, kind, opt)];
}

function finishBox(cols, Hin, P, d, kind, opt = {}) {
  const w = P.wall, wF = frontWall(P, kind), tongue = !!opt.tongue;
  let Yi = +Math.max(...cols.map(c => c.len)).toFixed(3);
  const order = [...cols].sort((a, b) => b.w - a.w);
  let Xi = order.reduce((s, c) => s + c.w, 0) + (order.length - 1) * d;
  const gfOn = P.gridfinity && !tongue && kind !== 'stack';
  if (gfOn) {   // snap the outside to whole 42 mm units and hand the extra room to the last column / the column ends
    const X = Math.ceil((Xi + 2 * w + 0.5) / GF.pitch) * GF.pitch - 0.5, Y = Math.ceil((Yi + w + wF + 0.5) / GF.pitch) * GF.pitch - 0.5;
    order[order.length - 1].w += X - 2 * w - Xi; Xi = X - 2 * w; Yi = Y - w - wF;
  }
  // closures need room: latches, knobs and hooks sit 13 mm in from the ends, twin bolts run 22 mm in from each side
  const lidK = kind === 'stack' ? 'slide' : P.lid, minX = {snap: 50, chest: 50, chestBolt: 40, twist: 50, bolts: 60}[lidK] || 0, minY = minX ? 30 : 0;
  if (!gfOn && order.length && Xi + 2 * w < minX) { order[order.length - 1].w += minX - 2 * w - Xi; Xi = minX - 2 * w; }
  if (!gfOn && Yi + w + wF < minY) Yi = minY - w - wF;
  let x = w; const C = [];
  for (const c of order) {
    const blocks = [...c.blocks].sort((a, b) => kindOrder(a) - kindOrder(b) || b.len - a.len);
    let y = wF; const B = [];
    blocks.forEach((b, i) => {
      if (i) y += d;
      const bb = {...b, x0: x, x1: x + c.w, y0: y, y1: y + b.len}; if (b.any) Object.assign(bb, {ox: x, oy: y, rot: 0});      // ox, oy: where the things begin when their room is larger
      const keepNarrow = (b.kind === 'trough' || b.kind === 'wells' || b.kind === 'flat' || b.any) && c.w - b.w > (b.kind === 'slots' ? 40 : 8) + d;      // a cushion fills its room
      if (keepNarrow) { bb.x1 = x + b.w; bb.sideWall = true; }
      B.push(bb); y += b.len;
    });
    const left = wF + Yi - y;
    if (left > 0.01) {
      const last = B[B.length - 1];
      if (left < 6 + d && last.kind !== 'wells' && last.kind !== 'flat' || last.any && left < (last.kind === 'slots' ? 40 : 12)) { last.y1 += left; }
      else B.push({kind: 'spare', x0: x, x1: x + c.w, y0: y + d, y1: wF + Yi, H: 0});
    }
    for (const b of [...B]) if (b.sideWall) B.push({kind: 'spare', x0: b.x1 + d, x1: x + c.w, y0: b.y0, y1: b.y1, H: 0, side: true});
    C.push({x0: x, x1: x + c.w, w: c.w, blocks: B});
    x += c.w + d;
  }
  const hts = boxHeights(Hin, P, kind, tongue);
  const X = Xi + 2 * w, Y = Yi + w + wF;
  const flatDepth = Math.max(0, ...C.flatMap(c => c.blocks.filter(b => b.kind === 'flat' || b.kind === 'pile' || b.kind === 'pocket').map(b => b.H)));
  const topLimit = hts.lid === 'slide' ? hts.zl : RIM_LIDS.has(hts.lid) ? hts.Hbox - HINGE.skirt : hts.Hbox;
  const wallTop = Math.min(Math.max(hts.zf + P.ribFrac * Hin, hts.zf + flatDepth + 1), topLimit - 0.6);
  const B = {kind, cols: C, Xi, Yi, X, Y, H: Hin, d, w, wF, ...hts, wallTop, tongue, gf: gfOn,
    R: gfOn ? 3.75 : P.cornerR, lip: P.stackLip && !RIM_LIDS.has(hts.lid) && kind !== 'stack' && !tongue};
  B.fitsPlate = X <= P.plate.x && Y <= P.plate.y && B.Hbox <= P.plate.z;
  return B;
}
const fileTag = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const kindOrder = b => ({single: 0, ready: 1, bulk: 2, flat: 3, line: 3, pile: 3, rack: 3, cells: 3, slots: 3, pocket: 4, wells: 4, trough: 5}[b.kind] ?? 6);

/* ---------- trays: everything in trays of one size that slide onto each other, with one lid on top ----------
   Every compartment is a rectangle that may lie anywhere (and, when it holds no minis, turned). The upper trays have a slanted foot, so their floor is a little smaller */
const trayCut = P => +Math.max(0, P.lidClear + P.lidT - 0.2 - grooveOf(P) + 2.3).toFixed(2);
/* rectangles into one W x H field: the best free corner for one after the other. items: [w, h, may turn]; gives [x, y, turned] or null for each */
function packField(W, H, items) {
  let free = [[0, 0, W, H]]; return items.map(([w, h, turn]) => {
    let best = null, s = 1e9; for (const f of free) for (let r = 0; r < (turn ? 2 : 1); r++) { const a = r ? h : w, b = r ? w : h, u = f[2] - a, v = f[3] - b; if (u < -1e-6 || v < -1e-6) continue; const q = Math.min(u, v) + 0.01 * Math.max(u, v) + 1e-4 * (f[0] + f[1]); if (q < s) { s = q; best = [f[0], f[1], r, a, b]; } } if (!best) return null;
    const [x, y, r, a, b] = best, X = x + a, Y = y + b, next = []; for (const f of free) { const fx = f[0] + f[2], fy = f[1] + f[3]; if (x >= fx - 1e-6 || X <= f[0] + 1e-6 || y >= fy - 1e-6 || Y <= f[1] + 1e-6) { next.push(f); continue; } if (x > f[0] + 1e-6) next.push([f[0], f[1], x - f[0], f[3]]); if (X < fx - 1e-6) next.push([X, f[1], fx - X, f[3]]); if (y > f[1] + 1e-6) next.push([f[0], f[1], f[2], y - f[1]]); if (Y < fy - 1e-6) next.push([f[0], Y, f[2], fy - Y]); }
    free = next.filter((p, i) => p[2] > 5 && p[3] > 5 && !next.some((q, j) => j !== i && p[0] >= q[0] - 1e-6 && p[1] >= q[1] - 1e-6 && p[0] + p[2] <= q[0] + q[2] + 1e-6 && p[1] + p[3] <= q[1] + q[3] + 1e-6 && (j < i || p[2] !== q[2] || p[3] !== q[3] || p[0] !== q[0] || p[1] !== q[1]))); return [x, y, r];
  });
}
const TRAYS = new Map();
function planTrays(P) {
  const key = JSON.stringify([P.rows, P.wall, P.divider, P.lidT, P.lidClear, P.grooveD, P.floor, P.topClear, P.plate, P.margin, P.autoBases, P.baseStore, P.follower, P.folV, P.clearW, P.clearT, P.bulkGap, P.bulkSlack, P.troughClear, P.wellClear, P.relief, P.reliefN, P.thickScale, P.leaf, P.title, P.boxTitles, P.stackLip, P.trayMax]); let v = TRAYS.get(key); if (!v) { v = trayPlanIn(P); if (TRAYS.size > 12) TRAYS.clear(); TRAYS.set(key, v); } return v.map(b => ({...b}));
}
/* with a largest size for the trays: as asked for, or a little more until everything finds a place */
function trayPlanIn(P) {
  const m = P.trayMax, all = P.rows.map((r, i) => +r.count > 0 && (SIZE_CLASSES[r.cls] || ANY.has(r.mode)) ? i : -1).filter(i => i >= 0); if (!Array.isArray(m) || !(m[0] > 0 && m[1] > 0)) return trayPlan(P);
  for (let k = 0; k < 9; k++) { const x = m[0] + 12 * k, y = m[1] + 12 * k; if (x >= P.plate.x - 2 * P.margin && y >= P.plate.y - 2 * P.margin) break; const v = trayPlan(P, [x, y]), have = new Set(v.flatMap(b => b.rows)); if (v.length && all.every(i => have.has(i))) return v; } return trayPlan(P);
}
function trayPlan(P, lim) {
  const w = P.wall, wF = LATCH.wF, d = P.divider, cf = trayCut(P), mx = /* two nozzles of an X2D reach 235.5 mm together */ Math.floor(Math.min(P.plate.x - 2 * P.margin, P.plate.x === 256 ? 235 : 999, lim ? lim[0] : 999) - 2 * w), my = Math.floor(Math.min(P.plate.y - 2 * P.margin, lim ? lim[1] : 999) - w - wF), most = Math.max(mx, my), fixed = [], flex = [], maxLen = Math.min(mx, my) - 2 * cf, byD = new Map();
  P.rows.forEach((row, ri) => {
    if (!(+row.count > 0) || !SIZE_CLASSES[row.cls] && !ANY.has(row.mode)) return; const t = +row.box > 0 ? +row.box : 0, put = l => l.map(b => ({...b, tray: t})), fits = l => l.every(b => (b.turn || b.kind === 'wells' ? Math.min(b.w, b.len) <= Math.min(mx, my) - 2 * cf && Math.max(b.w, b.len) <= most - 2 * cf : b.w <= mx - 2 * cf && b.len <= my - cf));
    if (row.mode === 'pile') { const z = anySizes(row), l = []; let was = 0; for (let n = 1; n <= Math.min(14, z.n); n++) { const q = pileBlocks(row, ri, P, n); if (q.length !== was && Math.max(...q.map(b => b.H)) <= 110) l.push(put(q)); was = q.length; } if (l.length && fits(l[0])) flex.push(l); }
    else if (row.mode === 'rack') { const z = anySizes(row), l = []; let was = 0; for (let n = 1; n <= Math.min(8, z.n); n++) { const q = rackBlocks(row, ri, P, n); if (q.length !== was && fits(q)) l.push(put(q)); was = q.length; } if (l.length) flex.push(l); }
    else if (row.mode === 'cells' || row.mode === 'slots') { const make = row.mode === 'cells' ? cellBlocks : slotBlocks, l = cellForms(row).map(nx => make(row, ri, P, nx)).filter(fits).map(put); if (l.length > 1) flex.push(l); else if (l.length) fixed.push(...l[0]); }
    else if (row.mode === 'line') { const z = anySizes(row), long = Math.max(...z.each.map(e => e[0])), all = z.each.reduce((s, e) => s + e[0] + LGAP, 0), l = [], seen = new Set(); for (let c = long; ; c += Math.max(12, (most - long) / 9)) { for (let n = 1, good = 0; n <= Math.min(30, z.n) && good < 4; n++) { const q = lineBlocks(row, ri, P, Math.min(c, all), n), k = q.map(b => b.w + '|' + b.len).join(); if (!fits(q)) continue; good++; if (!seen.has(k)) { seen.add(k); l.push(put(q)); } } if (c >= Math.min(all, most)) break; } if (l.length) flex.push(l); }
    else { const l = rowBlocks(row.mode === 'tray' ? {...row, mode: 'flat', stack: 1} : row, ri, P, maxLen); if (!fits(l)) return; const v = []; for (const n of [1, 2, 3, 4]) { const q = l.flatMap(b => splitBlock(b, n)); if (!v.some(o => o.length === q.length)) v.push(put(q)); } if (v.length > 1) flex.push(v); else fixed.push(...put(l)); if (P.autoBases) for (const b of l) if (b.kind === 'single' || b.kind === 'bulk') { const e = byD.get(b.m.D) || {cls: b.cls, n: 0, top: 0}; e.n += b.n; e.top = Math.max(e.top, b.m.top || 0); byD.set(b.m.D, e); } }
  });
  for (const [D, e] of byD) { const l = baseBlocks(e.cls, e.n, P.baseStore, 0, P, maxLen, {auto: true, name: '', tray: 0}, D, e.top), v = []; for (const n of [1, 2, 3]) { const q = l.flatMap(b => splitBlock(b, n)); if (!v.some(o => o.length === q.length)) v.push(q); } if (v.length > 1) flex.push(v); else fixed.push(...l); } if (!fixed.length && !flex.length) return [];
  const tall = Math.max(20, ...fixed.map(b => b.H || 0), ...flex.map(v => v[v.length - 1][0].H || 0)); for (let i = 0; i < fixed.length; i++) if (fixed[i].kind === 'wells') fixed.splice(i, 1, ...resolveWells([fixed[i]], tall, P, maxLen));
  const leaf = P.leaf === 'a5' ? [150, 212] : P.leaf === 'a6' ? [107, 150] : null, orders = [(a, b) => b.w * b.len - a.w * a.len, (a, b) => Math.max(b.w, b.len) - Math.max(a.w, a.len) || b.w * b.len - a.w * a.len, (a, b) => b.H - a.H || b.w * b.len - a.w * a.len];
  /* one attempt: g = {x, y: the room inside, o: the order, v: which form every pile and line takes} */
  const attempt = (g, keep) => {
    if (leaf && !(g.x >= leaf[1] && g.y >= leaf[0] || g.x >= leaf[0] && g.y >= leaf[1])) return null; let rest = [...fixed, ...flex.flatMap((l, i) => l[g.v[i]])].sort(orders[g.o]); const trays = []; let ribs = 0;
    for (const b of rest) ribs += (b.w + b.len) * d * Math.min(b.H, 30) * 0.7;
    for (const full of [true, false]) { trays.length = 0; let left = rest.slice(), ok = true; const c = full ? 0 : cf; for (let t = 0; left.length; t++) {
      if (full && t || t > 39) { ok = false; break; } const no = left.reduce((a, b) => b.tray && (!a || b.tray < a) ? b.tray : a, 0), open = left.filter(b => !b.tray || b.tray === no), first = open.reduce((a, b) => !a || (b.tray === no && no ? 1 : 0) > (a.tray === no && no ? 1 : 0) || (!!b.tray === !!a.tray && b.H > a.H) ? b : a, null); if (!first) { ok = false; break; }
      const cand = [first, ...open.filter(b => b !== first).sort((a, b) => (b.tray ? 1 : 0) - (a.tray ? 1 : 0))].filter(b => b.tray || b.H <= first.H + 0.01), pos = packField(g.x - 2 * c + d, g.y - c + d, cand.map(b => [b.w + d, b.len + d, b.turn])); if (!pos[0]) { ok = false; break; }
      const in_ = []; cand.forEach((b, i) => { if (pos[i]) in_.push([b, pos[i][0] + c, pos[i][1], pos[i][2]]); }); const got = new Set(in_.map(q => q[0])); left = left.filter(b => !got.has(b)); trays.push({no, h: Math.max(...in_.map(q => q[0].H)), l: in_});
    } if (ok) break; if (!full) return null; }
    const A = (g.x + 2 * w) * (g.y + w + wF), n = trays.length, h = trays.reduce((s, t) => s + t.h + P.topClear + P.lidT + 1.5, 0), r = Math.max(g.x / g.y, g.y / g.x); return {s: (A * (P.lidT + P.floor + (n - 1) * 1.5) + 2 * (g.x + g.y) * w * h + ribs) * (g.y > g.x + 4 ? 1.05 : 1) + n * 9000 + Math.max(0, r - 1.9) * 3e4 + (h > 150 ? (h - 150) * 700 : 0), trays: keep ? trays : null, g};      // wide rather than deep: a short way to slide
  };
  let seed = 7; const rnd = n => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 >>> 0; let t = Math.imul(seed ^ seed >>> 13, 3266489917); t ^= t >>> 16; return Math.floor((t >>> 0) / 4294967296 * n); }, minX = Math.min(mx, 60), minY = Math.min(my, 50), good = [], take = q => { if (!q || good.some(o => Math.abs(o.s - q.s) < 1)) return; good.push(q); good.sort((a, b) => a.s - b.s); if (good.length > 6) good.pop(); };
  for (let k = 0; k < 420; k++) take(attempt({x: minX + rnd(mx - minX + 1), y: minY + rnd(my - minY + 1), o: rnd(3), v: flex.map(l => rnd(l.length))}));
  for (let k = 0; k < 900 && good.length; k++) { const g = good[rnd(good.length)].g, q = {x: g.x, y: g.y, o: g.o, v: g.v.slice()}, z = rnd(flex.length ? 10 : 6), st = [1, 2, 4, 8, 16, 30][rnd(6)]; if (!rnd(9)) { q.x = clamp(g.y, minX, mx); q.y = clamp(g.x, minY, my); } else if (z < 2) q.x = clamp(q.x - st, minX, mx); else if (z < 4) q.y = clamp(q.y - st, minY, my); else if (z < 5) { q.x = clamp(q.x + st, minX, mx); q.y = clamp(q.y - st, minY, my); } else if (z < 6) { q.x = clamp(q.x - st, minX, mx); q.y = clamp(q.y + st, minY, my); q.o = rnd(3); } else { const i = rnd(flex.length); q.v[i] = clamp(q.v[i] + (rnd(2) ? 1 : -1) * (1 + rnd(3)), 0, flex[i].length - 1); if (rnd(2)) q.x = clamp(q.x + st * (rnd(2) ? 1 : -1), minX, mx); } take(attempt(q)); }
  if (!good.length) return []; let win = attempt(good[0].g, true); for (let more = true; more;) { more = false; for (const [a, b] of [[1, 0], [0, 1]]) { const q = attempt({...win.g, x: win.g.x - a, y: win.g.y - b}, true); if (q && q.trays.length <= win.trays.length && q.s < win.s) { win = q; more = true; } } }
  const {x: Xi, y: Yi} = win.g, heavy = t => t.l.reduce((s, [b]) => s + b.w * b.len * b.H * (b.kind === 'pile' ? 1 : 0.3), 0), upper_ = t => t.l.some(([b]) => (P.rows[b.row] || {}).up) ? 1 : 0, list = win.trays.sort((a, b) => a.no && b.no ? a.no - b.no : a.no ? -1 : b.no ? 1 : upper_(a) - upper_(b) || heavy(b) - heavy(a)), one = list.length === 1, high = list.map(t => t.h + P.topClear + 2.4), piles = n => { const r = runs(high, n); return n >= list.length || r.every(([a, b]) => b - a < 2 || sumOf(high, a, b) <= 185) ? r : piles(n + 1); }, stacks = piles(Math.max(1, Math.ceil(sumOf(high, 0, high.length) / 178))).map(([a, b]) => list.slice(a, b)); let no = 0;      // more than 18 cm of trays make two boxes, each with its own lid
  return stacks.map((l, k) => {
    let z = 0; const trays = l.map((t, i) => { const T = trayOf(t, Xi, Yi, P, i > 0, !one, i === l.length - 1 && leaf ? 1.6 : 0); T.z = +z.toFixed(3); z += T.Hbox - P.lidT; T.no = no++; T.title = trayTitle(T, T.no, P); return T; }), B = {...trays[0], trays, stackN: trays.length, index: k, title: (P.title || '') + (stacks.length > 1 && P.title ? ' ' + (k + 1) : ''), rows: [...new Set(l.flatMap(t => t.l.map(q => q[0].row)).filter(r => r !== undefined))], key: 'trays' + k, high: +(z + P.lidT).toFixed(2)};
    B.fitsPlate = trays.every(t => t.fitsPlate); B.summary = trays.flatMap(t => summarize(t)); return B; });
}
/* a tray from its rectangles: they grow into gaps too small to use, and what is left is listed as spare */
function trayOf(t, Xi, Yi, P, tongue, many, more) {
  const w = P.wall, wF = LATCH.wF, d = P.divider, GROW = 13, R = t.l.map(([b, x, y, r]) => ({b, r, at: [x, y], a: [x, y, x + (r ? b.len : b.w), y + (r ? b.w : b.len)]})), hit = (p, q, m) => p[0] < q[2] + m - 1e-6 && p[2] > q[0] - m + 1e-6 && p[1] < q[3] + m - 1e-6 && p[3] > q[1] - m + 1e-6;
  for (const q of R) for (const [k, s] of [[2, 1], [0, -1], [3, 1], [1, -1]]) { const end = k === 2 ? Xi : k === 3 ? Yi : 0, reach = q.a.slice(); reach[k] = end; let to = end; for (const o of R) if (o !== q && hit(reach, o.a, d)) to = s > 0 ? Math.min(to, o.a[k - 2] - d) : Math.max(to, o.a[k + 2] + d); if (s * (to - q.a[k]) > 0.01 && Math.abs(to - q.a[k]) <= GROW) q.a[k] = to; }
  const Hin = Math.max(...t.l.map(q => q[0].H)) + P.topClear + more, hts = boxHeights(Hin, P, 'stack', tongue), X = +(Xi + 2 * w).toFixed(3), Y = +(Yi + w + wF).toFixed(3), blocks = R.map(({b, r, a, at}) => { const [x0, y0, x1, y1] = a.map(v => +v.toFixed(3)); return {...b, x0: +(x0 + w).toFixed(3), x1: +(x1 + w).toFixed(3), y0: +(y0 + wF).toFixed(3), y1: +(y1 + wF).toFixed(3), rot: r ? 1 : 0, ox: +(at[0] + w).toFixed(3), oy: +(at[1] + wF).toFixed(3)}; }).sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  let free = [[0, 0, Xi, Yi]]; for (const q of R) { const a = [q.a[0] - d, q.a[1] - d, q.a[2] + d, q.a[3] + d]; free = free.flatMap(f => { if (!hit(f, a, 0)) return [f]; const o = []; if (a[0] > f[0]) o.push([f[0], f[1], a[0], f[3]]); if (a[2] < f[2]) o.push([a[2], f[1], f[2], f[3]]); if (a[1] > f[1]) o.push([f[0], f[1], f[2], a[1]]); if (a[3] < f[3]) o.push([f[0], a[3], f[2], f[3]]); return o; }).filter(f => f[2] - f[0] > 13 && f[3] - f[1] > 13); }
  const spare = []; for (const f of free.sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]))) if (!spare.some(q => hit(f, q, 0))) spare.push(f); for (const f of spare) blocks.push({kind: 'spare', x0: +(f[0] + w).toFixed(3), y0: +(f[1] + wF).toFixed(3), x1: +(f[2] + w).toFixed(3), y1: +(f[3] + wF).toFixed(3), H: 0, open: true});
  const B = {kind: 'stack', free: true, cols: blocks.map(b => ({x0: b.x0, x1: b.x1, w: b.x1 - b.x0, blocks: [b]})), Xi, Yi, X, Y, H: Hin, d, w, wF, ...hts, wallTop: Math.min(hts.zf + Math.max(P.ribFrac * Hin, 6), hts.zl - 0.6), tongue, gf: false, R: P.cornerR, lip: false, cut: many ? trayCut(P) : 0}; B.fitsPlate = X <= P.plate.x && Y <= P.plate.y && B.Hbox <= P.plate.z; return B;
}
function trayTitle(T, i, P) {
  const own = P.boxTitles && P.boxTitles['t' + i]; if (own !== undefined && own !== null) return String(own); const by = new Map(); for (const c of T.cols) for (const b of c.blocks) if (b.name) by.set(b.name, (by.get(b.name) || 0) + (b.x1 - b.x0) * (b.y1 - b.y0)); let s = ''; for (const [n] of [...by].sort((a, b) => b[1] - a[1])) { const q = s ? s + ' + ' + n : n; if (s && q.length > 18) break; s = q; } return s;
}

/* the whole plan: boxes in order, each with its blocks; trays become stacks */
function planBoxes(P0) {
  const P = P0; if (P.grouping === 'trays') return planTrays(P);
  const maxLen = Math.min(P.plate.x, P.plate.y) - 2 * P.margin - 2 * P.wall - 4;
  const groups = new Map();
  const groupOf = (row, ri) => {
    if (row.mode === 'tray') return 'tray' + ri;
    if (row.box && row.box !== 'auto') return 'B' + row.box;
    if (P.grouping === 'one') return 'ALL';
    if (ANY.has(row.mode)) { const h = Math.max(...anyBlocks(row, ri, P, maxLen).map(b => b.H)); return h <= 48 ? 'TSM' : h <= 84 ? 'L' : 'H'; }
    if (row.mode === 'flat') {   // lying-flat pockets join the short box when they fit its height
      const m = miniDims(row.cls, P, row), k = clamp(Math.round(+row.stack || 2), 1, 6);
      if (k * m.Hb + k * m.thick + (k - 1) * CARD + 1.0 <= 36) return 'TSM';
    }
    return HEIGHT_GROUP[row.cls];
  };
  P.rows.forEach((row, ri) => {
    if (!(+row.count > 0) || !SIZE_CLASSES[row.cls] && !ANY.has(row.mode)) return;
    const key = groupOf(row, ri);
    if (!groups.has(key)) groups.set(key, {key, rows: [], blocks: [], stack: row.mode === 'tray'});
    const g = groups.get(key); g.rows.push(ri); g.blocks.push(...rowBlocks(row, ri, P, maxLen));
  });
  if (P.autoBases) for (const g of groups.values()) {
    if (g.stack) continue;
    const byD = new Map();
    for (const b of g.blocks) if (b.kind === 'single' || b.kind === 'bulk') {
      const k = b.m.D; if (!byD.has(k)) byD.set(k, {cls: b.cls, n: 0, top: 0}); const e = byD.get(k); e.n += b.n; e.top = Math.max(e.top, b.m.top || 0);
    }
    for (const [D, v] of byD) g.blocks.push(...baseBlocks(v.cls, v.n, P.baseStore, 0, P, maxLen, {auto: true, name: ''}, D, v.top));
  }
  const boxes = [];
  for (const g of groups.values()) {
    if (!g.blocks.length) continue;
    if (g.stack) {
      const blk = g.blocks[0], n = g.blocks.length;
      const tray = finishBox([{w: blk.w, len: blk.len, blocks: [blk]}], blk.H + P.topClear, P, blk.d, 'stack', {});
      const mid = finishBox([{w: blk.w, len: blk.len, blocks: [blk]}], blk.H + P.topClear, P, blk.d, 'stack', {tongue: true});
      boxes.push({...tray, stackN: n, trayMid: mid, rows: g.rows, key: g.key});
    } else for (const b of layoutGroup(g.blocks, P, 'box', {fill: P.fill && P.fill.on ? P.fill : null})) boxes.push({...b, rows: g.rows, key: g.key});
  }
  boxes.forEach((b, i) => { b.index = i; b.title = boxTitle(b, i, P); b.summary = summarize(b); });
  return boxes;
}
function boxTitle(b, i, P) {
  const t = P.boxTitles && P.boxTitles[i];
  if (t !== undefined && t !== null) return String(t);
  if (i === 0) return P.title || '';
  const named = b.rows.map(ri => P.rows[ri]).find(r => r.name);
  if (b.cols.every(c => c.blocks.every(x => x.kind === 'trough' || x.kind === 'wells' || x.kind === 'spare'))) return 'BASES';
  return named ? named.name : '';
}
/* fill mode: grow the row marked fill until its box no longer fits the size limits */
function planWithFill(P) {
  const fi = P.fill && P.fill.on ? P.rows.findIndex(r => r.fill) : -1;
  if (fi < 0) return {boxes: planBoxes(P), filled: null};
  const lim = P.fill, fits = boxes => boxes.filter(b => b.rows.includes(fi)).every(b => b.X <= lim.x + 1e-6 && b.Y <= lim.y + 1e-6 && b.Hbox <= lim.z + 1e-6) &&
    boxes.filter(b => b.rows.includes(fi)).length === 1;
  const tryN = n => { const Q = {...P, rows: P.rows.map((r, i) => i === fi ? {...r, count: n} : r)}; const bx = planBoxes(Q); return {bx, ok: fits(bx)}; };
  let lo = 0, hi = 1, last = null;
  while (hi <= 2048) { const t = tryN(hi); if (!t.ok) break; last = t; lo = hi; hi *= 2; }
  while (hi - lo > 1) { const mid = (lo + hi) >> 1, t = tryN(mid); if (t.ok) { lo = mid; last = t; } else hi = mid; }
  if (!last) return {boxes: planBoxes(P), filled: {row: fi, count: 0, ok: false}};
  return {boxes: last.bx, filled: {row: fi, count: lo, ok: true}};
}

function blockLabel(b, P) {
  if (b.name && b.kind !== 'trough' && b.kind !== 'wells') return b.name + (b.part >= 0 ? ' ' + String.fromCharCode(65 + b.part) : '');
  if (b.any) return b.kind === 'pocket' ? '' : '×' + b.n;
  const k = b.m ? b.m.key : '';
  switch (b.kind) {
    case 'single': return k + '×' + b.n;
    case 'bulk': return k + '+' + b.cap;
    case 'ready': return k + '×' + b.n;
    case 'flat': return k + '×' + b.n;
    case 'trough': return 'B' + b.m.D + '×' + b.n;
    case 'wells': return 'B' + b.m.D + '×' + b.holds;
  }
  return '';
}
function summarize(B) {
  const s = [];
  for (const c of B.cols) for (const b of c.blocks) s.push({kind: b.kind, n: b.n, cap: b.cap, nd: b.nd, holds: b.holds, nw: b.nw, per: b.per,
    cls: b.cls, D: b.m && b.m.D, name: b.name, w: +(b.x1 - b.x0).toFixed(1), len: +(b.y1 - b.y0).toFixed(1)});
  return s;
}
/* a set that comes from the Terrain Maker: its rows, with this user's own plate, colours and clearances */
const SET_KEEP = ['colours', 'plate', 'margin', 'clearT', 'clearW', 'lidClear', 'latchBump', 'troughClear', 'wellClear', 'relief', 'reliefN', 'thickScale', 'prev', 'pla', 'tolV'], TRAY_SET = {wall: 2.2, grooveD: 1.2};
function setParams(own, set) {
  const P = JSON.parse(JSON.stringify(DEFAULTS)), o = own || {}; for (const k of SET_KEEP) if (o[k] !== undefined) P[k] = JSON.parse(JSON.stringify(o[k])); const A = o.art || {};
  return Object.assign(P, TRAY_SET, {title: set.title || '', boxTitles: {}, rows: (set.rows || []).filter(r => r && (ANY.has(r.mode) || SIZE_CLASSES[r.cls])), grouping: 'trays', lid: 'slide', autoBases: true, leaf: set.leaf || undefined, plan: set.plan || undefined, art: {...P.art, ...(A.style ? {style: A.style} : {}), ...(A.depth ? {depth: A.depth} : {}), logo: true, wordmark: true, title: true, map: false, plan: true}});
}
