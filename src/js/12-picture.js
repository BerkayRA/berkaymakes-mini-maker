/* ---------- picture import: background, pixel grid, colours ---------- */
async function decodeImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; try { await img.decode(); } catch (e) { throw new Error(T('This browser cannot read that picture. Save it as JPG or PNG and try again.')); }
    const sc = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const W = Math.max(1, Math.round(img.naturalWidth * sc)), H = Math.max(1, Math.round(img.naturalHeight * sc));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', {willReadFrequently:true}); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, 0, 0, W, H);
    return {W, H, data:ctx.getImageData(0, 0, W, H).data};
  } finally { URL.revokeObjectURL(url); }
}
function bgMask(img, remove) {
  const {W, H, data} = img, n = W * H, fg = new Uint8Array(n).fill(1);
  let tr = 0; for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 128) tr++;
  if (tr > n * 0.01) { for (let i = 0; i < n; i++) fg[i] = data[i * 4 + 3] >= 128 ? 1 : 0; return {fg, mode:'transparency'}; }
  if (!remove) return {fg, mode:'none'};
  const border = []; for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) border.push(y * W, y * W + W - 1);
  const cnt = new Map(); for (const i of border) { const k = (data[i * 4] >> 4) << 8 | (data[i * 4 + 1] >> 4) << 4 | (data[i * 4 + 2] >> 4); cnt.set(k, (cnt.get(k) || 0) + 1); }
  const key = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0][0], bg = [0, 0, 0]; let m = 0;
  for (const i of border) if (((data[i * 4] >> 4) << 8 | (data[i * 4 + 1] >> 4) << 4 | (data[i * 4 + 2] >> 4)) === key) { bg[0] += data[i * 4]; bg[1] += data[i * 4 + 1]; bg[2] += data[i * 4 + 2]; m++; }
  bg[0] /= m; bg[1] /= m; bg[2] /= m;
  const near = i => Math.abs(data[i * 4] - bg[0]) + Math.abs(data[i * 4 + 1] - bg[1]) + Math.abs(data[i * 4 + 2] - bg[2]) <= 42;
  const st = []; for (const i of border) if (fg[i] && near(i)) { fg[i] = 0; st.push(i); }
  while (st.length) { const i = st.pop(), x = i % W, y = (i - x) / W;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && fg[j] && near(j)) { fg[j] = 0; st.push(j); } }
  // background trapped inside the outline (e.g. between arm and body): clear sizeable pockets of the same colour
  const seen = new Uint8Array(n), minPocket = Math.max(24, n * 0.0002);
  for (let s0 = 0; s0 < n; s0++) { if (!fg[s0] || seen[s0] || !near(s0)) continue;
    const comp = [s0]; seen[s0] = 1;
    for (let k = 0; k < comp.length; k++) { const i = comp[k], x = i % W, y = (i - x) / W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && fg[j] && !seen[j] && near(j)) { seen[j] = 1; comp.push(j); } }
    if (comp.length >= minPocket) for (const i of comp) fg[i] = 0; }
  return {fg, mode:'background colour'};
}
function kinkProfiles(img, fg) {   // |second difference|: peaks at pixel centres of smoothly upscaled art
  const {W, H, data} = img, gx = new Float64Array(W), gy = new Float64Array(H);
  const k = (a, b, c) => { let s = 0; for (let ch = 0; ch < 3; ch++) s += Math.abs(data[a * 4 + ch] - 2 * data[b * 4 + ch] + data[c * 4 + ch]); return s; };
  for (let y = 0; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (fg[i]) gx[x] += k(i - 1, i, i + 1); }
  for (let y = 1; y < H - 1; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (fg[i]) gy[y] += k(i - W, i, i + W); }
  return {gx, gy};
}
function edgeProfiles(img, fg) {
  const {W, H, data} = img, gx = new Float64Array(W), gy = new Float64Array(H);
  const d = (i, j) => Math.abs(data[i * 4] - data[j * 4]) + Math.abs(data[i * 4 + 1] - data[j * 4 + 1]) + Math.abs(data[i * 4 + 2] - data[j * 4 + 2]) + (fg[i] !== fg[j] ? 300 : 0);
  for (let y = 0; y < H; y++) for (let x = 1; x < W; x++) { const i = y * W + x; if (fg[i] || fg[i - 1]) gx[x] += d(i, i - 1); }
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (fg[i] || fg[i - W]) gy[y] += d(i, i - W); }
  return {gx, gy};
}
function fold(prof, p) {
  const B = 32, s = new Float64Array(B); let tot = 0;
  for (let x = 0; x < prof.length; x++) { if (!prof[x]) continue; s[Math.floor((x % p) / p * B) % B] += prof[x]; tot += prof[x]; }
  let best = -1, bi = 0; for (let b = 0; b < B; b++) { const v = s[(b + B - 2) % B] + s[(b + B - 1) % B] + s[b] + s[(b + 1) % B] + s[(b + 2) % B]; if (v > best) { best = v; bi = b; } }
  return {pk:tot ? best / tot : 0, phase:(bi + 0.5) / B * p};
}
function comb(prof, p, off, mean) {
  let t = off % p, sum = 0, c = 0;
  const w = p >= 4 ? 1 : 0; // a +-1 px search would flatter tiny periods
  for (; t < prof.length; t += p) { const i = Math.round(t); let m = 0; for (let j = i - w; j <= i + w; j++) if (j >= 0 && j < prof.length && prof[j] > m) m = prof[j]; sum += m; c++; }
  return c && mean ? sum / c / mean : 0;
}
function detectGrid(img, fg, forceP) {
  const a = detectWith(edgeProfiles(img, fg), img, forceP);
  if (forceP || !a.weak) return a;
  const b = detectWith(kinkProfiles(img, fg), img, 0);              // kinks sit mid-pixel: shift by half a pixel
  if (!b.weak && b.p > 1.5) { b.ox += b.p / 2; b.oy += b.p / 2; return b; }
  return a;
}
function detectWith(prof, img, forceP) {
  const {gx, gy} = prof, L = Math.max(img.W, img.H);
  const nz = a => { let s = 0, c = 0; for (const v of a) if (v) { s += v; c++; } return c ? s / c : 0; };
  const mx = nz(gx), my = nz(gy);
  const score = p => { const fx_ = fold(gx, p), fy_ = fold(gy, p);
    return {p, s:fx_.pk * comb(gx, p, fx_.phase, mx) + fy_.pk * comb(gy, p, fy_.phase, my), ox:fx_.phase, oy:fy_.phase}; };
  if (forceP) return Object.assign(score(forceP), {forced:true});
  const maxP = Math.max(2, Math.min(img.W, img.H) / 6);
  let best = score(1); const base = best.s;
  for (let p = 1.5; p <= maxP; p += Math.max(0.002, p * p / (24 * L))) { const r = score(p); if (r.s > best.s * 1.0001) best = r; }
  for (let k = 0; k < 2; k++) { const st = Math.max(0.0005, best.p * best.p / (96 * L)) / (k + 1);
    for (let p = best.p - 8 * st; p <= best.p + 8 * st; p += st) if (p >= 1) { const r = score(p); if (r.s > best.s) best = r; } }
  if (best.p > 1 && best.s < base * 1.25) {          // nothing grid-like stands out
    if (L <= 256) best = score(1); else best.weak = true;   // small pictures are probably already 1:1 pixel art
  }
  if (best.p === 1) { best.ox = 0; best.oy = 0; }
  return best;
}
function kmeans(pts, w, k) {          // pts: [[r,g,b]], w: counts
  const C = []; let bi = 0; w.forEach((v, i) => { if (v > w[bi]) bi = i; }); C.push(pts[bi].slice());
  while (C.length < Math.min(k, pts.length)) { let bd = -1, bj = 0;
    pts.forEach((p, i) => { const d = Math.min(...C.map(c => d2(c, p))) * w[i]; if (d > bd) { bd = d; bj = i; } }); C.push(pts[bj].slice()); }
  const lab = new Int32Array(pts.length);
  for (let it = 0; it < 30; it++) {
    pts.forEach((p, i) => { let bd = Infinity; C.forEach((c, j) => { const d = d2(c, p); if (d < bd) { bd = d; lab[i] = j; } }); });
    const acc = C.map(() => [0, 0, 0, 0]);
    pts.forEach((p, i) => { const a = acc[lab[i]]; a[0] += p[0] * w[i]; a[1] += p[1] * w[i]; a[2] += p[2] * w[i]; a[3] += w[i]; });
    acc.forEach((a, j) => { if (a[3]) C[j] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; });
  }
  return C.map(c => c.map(v => Math.round(v)));
}
function convertPicture(img, opt, fixedPal) {
  const {fg, mode} = bgMask(img, opt.bg);
  let x0 = img.W, y0 = img.H, x1 = -1, y1 = -1;
  for (let y = 0; y < img.H; y++) for (let x = 0; x < img.W; x++) if (fg[y * img.W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error(T('The picture looks empty once its background is removed.'));
  let g = detectGrid(img, fg, opt.p || 0), note = '';
  const cellsFor = gg => Math.ceil((x1 - x0 + 1) / gg.p + 1) * Math.ceil((y1 - y0 + 1) / gg.p + 1);
  const tall = (y1 - y0 + 1) / g.p;
  if (!opt.p && (g.weak || (g.p < 1.5 && Math.max(x1 - x0, y1 - y0) > 160) || tall < 12 || cellsFor(g) > 200000)) {
    g = {p:(y1 - y0 + 1) / 64, ox:x0, oy:y0, s:0}; note = 'No clear pixel grid was found, so the picture was resampled to 64 rows. Type the pixel size by hand if you know it.';
  }
  const p = g.p, i0 = Math.floor((x0 - g.ox) / p), i1 = Math.ceil((x1 + 1 - g.ox) / p), j0 = Math.floor((y0 - g.oy) / p), j1 = Math.ceil((y1 + 1 - g.oy) / p);
  const W = i1 - i0, H = j1 - j0, on = new Uint8Array(W * H), col = new Array(W * H);
  const med = a => { a.sort((u, v) => u - v); return a[a.length >> 1]; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const cx0 = g.ox + (i0 + i) * p, cy0 = g.oy + (j0 + j) * p, a = p > 3 ? 0.25 : 0, b = p > 3 ? 0.75 : 1;
    const xa = Math.max(0, Math.floor(cx0 + a * p)), xb = Math.min(img.W - 1, Math.max(xa, Math.ceil(cx0 + b * p) - 1));
    const ya = Math.max(0, Math.floor(cy0 + a * p)), yb = Math.min(img.H - 1, Math.max(ya, Math.ceil(cy0 + b * p) - 1));
    const R = [], G = [], Bc = []; let tot = 0;
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { tot++; const q = y * img.W + x; if (!fg[q]) continue; R.push(img.data[q * 4]); G.push(img.data[q * 4 + 1]); Bc.push(img.data[q * 4 + 2]); }
    if (tot && R.length * 2 > tot) { on[j * W + i] = 1; col[j * W + i] = [med(R), med(G), med(Bc)]; }
  }
  // colours
  const uniq = new Map();
  for (let i = 0; i < W * H; i++) if (on[i]) { const c = col[i], key = c.join(); const u = uniq.get(key); if (u) u.n++; else uniq.set(key, {c, n:1}); }
  const pts = [...uniq.values()].map(u => u.c), wts = [...uniq.values()].map(u => u.n);
  let pal = fixedPal ? fixedPal.map(h => rgbOf(h)) : kmeans(pts, wts, opt.k);
  if (!fixedPal && opt.black) { let di = 0; pal.forEach((c, i) => { if (c[0] + c[1] + c[2] < pal[di][0] + pal[di][1] + pal[di][2]) di = i; }); if (pal[di][0] + pal[di][1] + pal[di][2] < 300) pal[di] = [0, 0, 0]; }
  const lab = new Int16Array(W * H).fill(-1);
  for (let i = 0; i < W * H; i++) if (on[i]) { let bd = Infinity; pal.forEach((c, j) => { const d = d2(c, col[i]); if (d < bd) { bd = d; lab[i] = j; } }); }
  // keep only the biggest 4-connected shape
  let removed = 0;
  if (opt.main) {
    const comp = new Int32Array(W * H).fill(-1), sizes = [];
    for (let s0 = 0; s0 < W * H; s0++) { if (lab[s0] < 0 || comp[s0] >= 0) continue;
      const id = sizes.length, st = [s0]; comp[s0] = id; let n = 0;
      while (st.length) { const q = st.pop(), x = q % W, y = (q - x) / W; n++;
        for (const r of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, y > 0 ? q - W : -1, y < H - 1 ? q + W : -1]) if (r >= 0 && lab[r] >= 0 && comp[r] < 0) { comp[r] = id; st.push(r); } }
      sizes.push(n); }
    const big = sizes.indexOf(Math.max(...sizes));
    for (let q = 0; q < W * H; q++) if (lab[q] >= 0 && comp[q] !== big) { lab[q] = -1; removed++; }
  }
  // trim to the figure, then write a pixel SVG (same format as the hand-made sprites)
  let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lab[y * W + x] >= 0) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
  if (bx1 < 0) throw new Error(T('Nothing was left of the picture after removing its background.'));
  const tw = bx1 - bx0 + 1, th = by1 - by0 + 1, hexes = pal.map(toHex), paths = [];
  hexes.forEach((h, ci) => { const runs = [];
    for (let y = 0; y < th; y++) for (let x = 0; x < tw;) { if (lab[(y + by0) * W + x + bx0] !== ci) { x++; continue; } const xs = x; while (x < tw && lab[(y + by0) * W + x + bx0] === ci) x++; runs.push(`M${xs} ${y}h${x - xs}v1h-${x - xs}z`); }
    if (runs.length) paths.push(`<path fill="${h}" d="${runs.join('')}"/>`); });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tw}" height="${th}" viewBox="0 0 ${tw} ${th}" shape-rendering="crispEdges">\n${paths.join('\n')}\n</svg>\n`;
  return {svg, info:{p, W:tw, H:th, k:pal.length, mode, removed, note, forced:!!g.forced}};
}
function convertFront() {
  const r = S.pic; if (!r) return;
  try {
    const res = convertPicture(r.img, r.opts); r.info = res.info;
    S.front = {name:r.name.replace(/\.[^.]+$/, '') + '.svg', svg:res.svg, isDefault:false}; S.name = nameOf(r.name);
    S.pixel = true; if (S.backMode === 'svg') S.backMode = 'none'; S.back = {name:'', svg:''};
    LINKED = false; return reload(true).then(() => { const p = S.pic; drawFromMini(); S.pic = p; renderUI(); });
  } catch (e) { console.error(e); status(e.message); }
}
async function importPicture(file, which) {
  status('Reading picture…');
  try {
    const img = await decodeImage(file);
    if (which === 'front') { S.pic = {img, name:file.name, opts:{p:0, k:4, bg:true, black:true, main:true}}; await convertFront(); }
    else { const res = convertPicture(img, {p:0, k:4, bg:true, black:false, main:false}, S.pal.length ? S.colors.map((c, i) => S.pal[i]) : null);
      S.back = {name:file.name, svg:res.svg}; S.backMode = 'svg'; await reload(false); drawFromMini(); }
  } catch (e) { console.error(e); status(e.message || 'Could not read that picture.'); }
}
const isSVG = f => /svg/i.test(f.type) || /\.svg$/i.test(f.name);

