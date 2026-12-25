const SIZE_CLASSES = {
  tiny:       {key: 'T', f: 0.6, D: 20,  W: 24},
  small:      {key: 'S', f: 0.8, D: 25,  W: 26},
  medium:     {key: 'M', f: 1,   D: 25,  W: 30},
  large:      {key: 'L', f: 2,   D: 50,  W: 60},
  huge:       {key: 'H', f: 3,   D: 75,  W: 125},
  gargantuan: {key: 'G', f: 4,   D: 100, W: 170}};
const CLASS_ORDER = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
const HEIGHT_GROUP = {tiny: 'TSM', small: 'TSM', medium: 'TSM', large: 'L', huge: 'H', gargantuan: 'G'};
const MODES = ['single', 'bulk', 'ready', 'flat', 'tray', 'bases'];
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
      const bb = {...b, x0: x, x1: x + c.w, y0: y, y1: y + b.len};
      const keepNarrow = (b.kind === 'trough' || b.kind === 'wells' || b.kind === 'flat') && c.w - b.w > 8 + d;
      if (keepNarrow) { bb.x1 = x + b.w; bb.sideWall = true; }
      B.push(bb); y += b.len;
    });
    const left = wF + Yi - y;
    if (left > 0.01) {
      const last = B[B.length - 1];
      if (left < 6 + d && last.kind !== 'wells' && last.kind !== 'flat') { last.y1 += left; }
      else B.push({kind: 'spare', x0: x, x1: x + c.w, y0: y + d, y1: wF + Yi, H: 0});
    }
    for (const b of [...B]) if (b.sideWall) B.push({kind: 'spare', x0: b.x1 + d, x1: x + c.w, y0: b.y0, y1: b.y1, H: 0, side: true});
    C.push({x0: x, x1: x + c.w, w: c.w, blocks: B});
    x += c.w + d;
  }
  const hts = boxHeights(Hin, P, kind, tongue);
  const X = Xi + 2 * w, Y = Yi + w + wF;
  const flatDepth = Math.max(0, ...C.flatMap(c => c.blocks.filter(b => b.kind === 'flat').map(b => b.H)));
  const topLimit = hts.lid === 'slide' ? hts.zl : RIM_LIDS.has(hts.lid) ? hts.Hbox - HINGE.skirt : hts.Hbox;
  const wallTop = Math.min(Math.max(hts.zf + P.ribFrac * Hin, hts.zf + flatDepth + 1), topLimit - 0.6);
  const B = {kind, cols: C, Xi, Yi, X, Y, H: Hin, d, w, wF, ...hts, wallTop, tongue, gf: gfOn,
    R: gfOn ? 3.75 : P.cornerR, lip: P.stackLip && !RIM_LIDS.has(hts.lid) && kind !== 'stack' && !tongue};
  B.fitsPlate = X <= P.plate.x && Y <= P.plate.y && B.Hbox <= P.plate.z;
  return B;
}
const fileTag = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const kindOrder = b => ({single: 0, ready: 1, bulk: 2, flat: 3, wells: 4, trough: 5}[b.kind] ?? 6);

/* the whole plan: boxes in order, each with its blocks; trays become stacks */
function planBoxes(P0) {
  const P = P0;
  const maxLen = Math.min(P.plate.x, P.plate.y) - 2 * P.margin - 2 * P.wall - 4;
  const groups = new Map();
  const groupOf = (row, ri) => {
    if (row.mode === 'tray') return 'tray' + ri;
    if (row.box && row.box !== 'auto') return 'B' + row.box;
    if (P.grouping === 'one') return 'ALL';
    if (row.mode === 'flat') {   // lying-flat pockets join the short box when they fit its height
      const m = miniDims(row.cls, P, row), k = clamp(Math.round(+row.stack || 2), 1, 6);
      if (k * m.Hb + k * m.thick + (k - 1) * CARD + 1.0 <= 36) return 'TSM';
    }
    return HEIGHT_GROUP[row.cls];
  };
  P.rows.forEach((row, ri) => {
    if (!(+row.count > 0) || !SIZE_CLASSES[row.cls]) return;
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
  if (b.name && b.kind !== 'trough' && b.kind !== 'wells') return b.name;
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
