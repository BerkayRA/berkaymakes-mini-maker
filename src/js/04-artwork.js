/* ---------- SVG rasterising ---------- */
function svgInfo(text) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const svg = doc.documentElement;
  if (!svg || svg.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) throw new Error(T('That file is not a readable SVG.'));
  let vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  if (vb.length !== 4 || vb.some(isNaN) || vb[2] <= 0 || vb[3] <= 0) {
    const w = parseFloat(svg.getAttribute('width')) || 100, h = parseFloat(svg.getAttribute('height')) || 100;
    vb = [0, 0, w, h];
  }
  return {svg, vb};
}
async function renderSVG(info, crop, W, H, crisp) {
  const svg = info.svg.cloneNode(true);
  svg.querySelectorAll('metadata,title,desc').forEach(n => n.remove());
  svg.setAttribute('viewBox', crop.join(' '));
  svg.setAttribute('width', W); svg.setAttribute('height', H);
  svg.setAttribute('preserveAspectRatio', 'none');
  if (crisp) svg.setAttribute('shape-rendering', 'crispEdges');
  if (!svg.getAttribute('xmlns')) svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], {type:'image/svg+xml'}));
  try {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', {willReadFrequently:true});
    ctx.imageSmoothingEnabled = false; ctx.drawImage(img, 0, 0, W, H);
    return ctx.getImageData(0, 0, W, H).data;
  } finally { URL.revokeObjectURL(url); }
}
function alphaBox(a, W, H) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[(y * W + x) * 4 + 3] >= 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : {x:x0, y:y0, w:x1 - x0 + 1, h:y1 - y0 + 1};
}
function flipX(a, W, H) {
  const o = new Uint8ClampedArray(a.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = (y * W + x) * 4, d = (y * W + (W - 1 - x)) * 4;
    o[d] = a[s]; o[d + 1] = a[s + 1]; o[d + 2] = a[s + 2]; o[d + 3] = a[s + 3];
  }
  return o;
}
async function contentCrop(info) {
  const s = 512 / Math.max(info.vb[2], info.vb[3]);
  const w = Math.max(1, Math.round(info.vb[2] * s)), h = Math.max(1, Math.round(info.vb[3] * s));
  const d = await renderSVG(info, info.vb, w, h, false);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error(T('The SVG has no visible shapes.'));
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w - 1, x1 + 1); y1 = Math.min(h - 1, y1 + 1);
  return [info.vb[0] + x0 / s, info.vb[1] + y0 / s, (x1 - x0 + 1) / s, (y1 - y0 + 1) / s];
}

/* ---------- palette + label grids ---------- */
function buildPalette(arrs, pixel) {
  const cnt = new Map(); let tot = 0;
  for (const a of arrs) { if (!a) continue;
    for (let i = 0; i < a.length; i += 4) { if (a[i + 3] < (pixel ? 128 : 250)) continue;
      const k = (a[i] << 16) | (a[i + 1] << 8) | a[i + 2]; cnt.set(k, (cnt.get(k) || 0) + 1); tot++; } }
  const pal = []; let dropped = 0;
  for (const [k, n] of [...cnt.entries()].sort((a, b) => b[1] - a[1])) {
    const c = [k >> 16, (k >> 8) & 255, k & 255];
    if (!pixel && (n < tot * 0.002 || pal.some(p => d2(p, c) < 48 * 48))) continue;
    if (pal.length >= 12) { dropped++; continue; }
    pal.push(c);
  }
  return {pal, dropped};
}
function labelize(a, W, H, pal) {
  const L = new Int16Array(W * H).fill(-1), cache = new Map();
  for (let i = 0; i < W * H; i++) {
    if (a[i * 4 + 3] < 128) continue;
    const k = (a[i * 4] << 16) | (a[i * 4 + 1] << 8) | a[i * 4 + 2];
    let b = cache.get(k);
    if (b === undefined) { const c = [a[i * 4], a[i * 4 + 1], a[i * 4 + 2]]; let bd = Infinity; b = 0;
      pal.forEach((p, j) => { const d = d2(p, c); if (d < bd) { bd = d; b = j; } }); cache.set(k, b); }
    L[i] = b;
  }
  return L;
}
/* ---------- back fitting: find the placement of the back that best matches the front's outline ---------- */
async function fitBack(bi, fd, W, H) {
  const vb = bi.vb, bw = Math.min(512, Math.max(1, Math.round(vb[2]))), bh = Math.min(512, Math.max(1, Math.round(vb[3])));
  const raw = await renderSVG(bi, vb, bw, bh, true), fb = alphaBox(fd, W, H);
  const fm = new Uint8Array(W * H); let fn = 0; for (let i = 0; i < W * H; i++) if (fd[i * 4 + 3] >= 128) { fm[i] = 1; fn++; }
  let best = null;
  const consider = c => { if (!best || c.score < best.score) best = c; };
  for (const flip of [true, false]) {                       // as seen from behind (normal) first, then drawn facing the same way
    const a = flip ? flipX(raw, bw, bh) : raw, bb = alphaBox(a, bw, bh);
    if (!fb || !bb) continue;
    const pts = []; for (let y = bb.y; y < bb.y + bb.h; y++) for (let x = bb.x; x < bb.x + bb.w; x++) if (a[(y * bw + x) * 4 + 3] >= 128) pts.push(x, y);
    const n = pts.length / 2, cx = Math.round(fb.x + fb.w / 2 - (bb.x + bb.w / 2)), cy = (fb.y + fb.h) - (bb.y + bb.h);   // centred, bottoms level
    for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;     // nearest shifts first, so ties keep the smallest move
      const ox = cx + dx, oy = cy + dy; let hit = 0, off = 0;
      for (let k = 0; k < n; k++) { const X = pts[2 * k] + ox, Y = pts[2 * k + 1] + oy;
        if (X < 0 || Y < 0 || X >= W || Y >= H) off++; else if (fm[Y * W + X]) hit++; }
      consider({score:fn + n - 2 * hit, flip, mode:'native', a, ox, oy, dx, dy, off, bb});
    }
    if (bb.w !== fb.w || bb.h !== fb.h) {                      // a different size: also try scaling the back's outline onto the front's
      let diff = 0;
      for (let y = 0; y < fb.h; y++) for (let x = 0; x < fb.w; x++) {
        const sx = bb.x + Math.min(bb.w - 1, Math.floor((x + 0.5) * bb.w / fb.w)), sy = bb.y + Math.min(bb.h - 1, Math.floor((y + 0.5) * bb.h / fb.h));
        if ((a[(sy * bw + sx) * 4 + 3] >= 128) !== !!fm[(fb.y + y) * W + fb.x + x]) diff++; }
      let outside = 0; for (let i = 0; i < W * H; i++) if (fm[i]) { const x = i % W, y = (i - x) / W; if (x < fb.x || y < fb.y || x >= fb.x + fb.w || y >= fb.y + fb.h) outside++; }
      consider({score:diff + outside, flip, mode:'scale', a, bb, off:0});
    }
  }
  const bd = new Uint8ClampedArray(W * H * 4);
  if (!best) return {bd, info:{flip:true, mode:'native', dx:0, dy:0, off:0, scaled:null}};
  const {a, bb} = best;
  if (best.mode === 'scale') {
    for (let y = 0; y < fb.h; y++) for (let x = 0; x < fb.w; x++) {
      const sx = bb.x + Math.min(bb.w - 1, Math.floor((x + 0.5) * bb.w / fb.w)), sy = bb.y + Math.min(bb.h - 1, Math.floor((y + 0.5) * bb.h / fb.h));
      const s = (sy * bw + sx) * 4, d = ((fb.y + y) * W + fb.x + x) * 4; for (let k = 0; k < 4; k++) bd[d + k] = a[s + k]; }
  } else {
    for (let y = bb.y; y < bb.y + bb.h; y++) for (let x = bb.x; x < bb.x + bb.w; x++) {
      const X = x + best.ox, Y = y + best.oy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const s = (y * bw + x) * 4, d = (Y * W + X) * 4; for (let k = 0; k < 4; k++) bd[d + k] = a[s + k]; }
  }
  const same = bw === W && bh === H;     // same canvas: report the move relative to where it was drawn
  const moved = best.mode === 'native' && best.flip && same ? [best.ox, best.oy] : null;
  return {bd, info:{flip:best.flip, mode:best.mode, off:best.off || 0, scaled:best.mode === 'scale' ? [bb.w, bb.h, fb.w, fb.h] : null, moved, canvasDiff:!same && best.mode === 'native'}};
}
function raisedSVG(svg) {   // the raised-outline paths alone (data-lmm="raised"), same canvas
  const m = svg && svg.match(/<path\b[^>]*\bdata-lmm="raised"[^>]*>/g), head = svg && svg.match(/<svg\b[^>]*>/);
  return m && head ? head[0] + m.map(p => p.endsWith('/>') ? p : p + '</path>').join('') + '</svg>' : null;
}
async function loadArtwork() {
  const fi = svgInfo(S.front.svg);
  let crop, W, H;
  if (S.pixel) { crop = fi.vb; W = Math.min(512, Math.max(1, Math.round(fi.vb[2]))); H = Math.min(512, Math.max(1, Math.round(fi.vb[3]))); }
  else { crop = await contentCrop(fi); H = VEC_RES; W = Math.max(1, Math.round(H * crop[2] / crop[3])); if (W > 720) { W = 720; H = Math.max(1, Math.round(720 * crop[3] / crop[2])); } }
  const fd = await renderSVG(fi, crop, W, H, true); // no anti-aliasing: blended edge colours would become slivers
  let bd = null, fit = null;
  if (S.backMode === 'svg' && S.back.svg) {
    const bi = svgInfo(S.back.svg), vb = bi.vb;
    if (S.pixel) { const r = await fitBack(bi, fd, W, H); bd = r.bd; fit = r.info;
    } else {
      const mc = [2 * vb[0] + vb[2] - crop[0] - crop[2], crop[1], crop[2], crop[3]];
      bd = flipX(await renderSVG(bi, mc, W, H, true), W, H);
    }
  }
  const {pal, dropped} = buildPalette([fd, bd], S.pixel);
  if (!pal.length) throw new Error(T('The SVG has no visible shapes.'));
  const F = labelize(fd, W, H, pal), B = bd ? labelize(bd, W, H, pal) : null;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (F[y * W + x] >= 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error(T('The SVG has no visible shapes.'));
  const w = x1 - x0 + 1, h = y1 - y0 + 1, f = new Int16Array(w * h), b = B ? new Int16Array(w * h) : null;
  let missing = 0, extra = 0;
  const miss = B ? new Uint8Array(w * h) : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = (y + y0) * W + x + x0, d = y * w + x; f[d] = F[s];
    if (b) { b[d] = f[d] >= 0 ? B[s] : -1; if (f[d] >= 0 && B[s] < 0) { missing++; miss[d] = 1; } }
  }
  if (B) for (let i = 0; i < W * H; i++) if (B[i] >= 0 && F[i] < 0) extra++;
  if (fit) extra += fit.off;
  let raise = null; const rs = S.pixel ? raisedSVG(S.front.svg) : null;
  if (rs) { const rd = await renderSVG(svgInfo(rs), crop, W, H, true); raise = new Uint8Array(w * h); let n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rd[((y + y0) * W + x + x0) * 4 + 3] > 127 && f[y * w + x] >= 0) { raise[y * w + x] = 1; n++; }
    if (!n) raise = null; }
  const view = B ? {W, H, F, B, x0, y0, x1, y1} : null;
  return {W:w, H:h, front:f, back:b, raise, pal:pal.map(toHex), dropped, mismatch:missing + extra, missing, extra, miss, fit, view};
}

