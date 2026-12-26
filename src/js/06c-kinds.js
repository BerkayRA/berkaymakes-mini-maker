/* ================= what a drawing becomes: a mini on its base, a keychain, a fridge magnet or a flat token ================= */
const KINDS = {mini:'Mini', key:'Keychain', magnet:'Magnet', token:'Token', ring:'Ring'}, FLAT = {token:1, ring:1};      // FLAT: lies on the table
/* these belong to one mini; a mini that was kept without them gets these */
const OWN0 = {kind:'mini', topK:'plain', topA:null, topB:null, topH:0.4, keyD:4, keyX:0, magD:6, magH:2, tokArt:'all', tokRim:null, tokNo:0, xc:'', bnOn:false, bnTxt:'', bnBack:false, bnC:null, rgK:'word', rgTxt:'', rgGap:0.25, rgC:null, bsK:'round', bsA:0, bsB:0, bsD:0, bsEdge:0, bsClip:'', bsNo:0, bsMap:0, bsH:0, mono:0, monoC:null}; Object.assign(S, OWN0);
/* colours that are not in the drawing (for the base, the letters, a rim) stand behind the drawing's own in S.pal and S.colors */
const xcList = () => (S.xc || '').split(',').filter(h => /^#[0-9a-f]{6}$/i.test(h));
function xcSync(g, live) {
  if (g.nArt === undefined) g.nArt = g.pal.length; const n = g.nArt, ex = xcList().filter(h => !g.pal.slice(0, n).some(p => p.toLowerCase() === h.toLowerCase())), b = S.colors[S.baseC], w = S.colors[S.wmC];
  g.pal.length = n; g.pal.push(...ex); for (const k of ['frontCount', 'backCount']) if (g[k]) { g[k].length = n; g[k].push(...ex.map(() => 0)); }
  if (live) { S.colors.length = n; S.colors.push(...ex); const at = h => S.colors.indexOf(h); S.baseC = at(b) >= 0 ? at(b) : S.slab; S.wmC = at(w) >= 0 ? at(w) : S.slab; }
}
function xcUse(hex) {                               // the number of this colour, added when it is new; colours nobody uses any more leave
  const i = S.colors.findIndex(h => h.toLowerCase() === hex.toLowerCase()); if (i >= 0) return i; const used = [S.colors[S.baseC], S.colors[S.wmC], S.topA, S.topB, S.tokRim, S.bnC, S.rgC, S.monoC, ...Object.values(vxCols())].filter(Boolean).map(h => h.toLowerCase());
  S.xc = xcList().filter(h => used.includes(h.toLowerCase())).concat(hex).join(','); xcSync(S.grid, true); return S.colors.findIndex(h => h.toLowerCase() === hex.toLowerCase());
}
const kindOf = () => KINDS[S.kind] ? S.kind : 'mini';
const kindMass = G => { let sx = 0, sy = 0, n = 0; for (let i = 0; i < G.W * G.H; i++) if (G.front[i] >= 0) { sx += i % G.W + 0.5; sy += G.H - Math.floor(i / G.W) - 0.5; n++; } return n ? [sx / n, sy / n] : [G.W / 2, G.H / 2]; };
/* the ring of a keychain: a tag with a hole that grows out of the top, where it holds best and hangs straight */
function keyRing(G, P) {
  const W = G.W, H = G.H, c = P.cell, r = Math.max(1, (S.keyD || 4) / 2), R = r + Math.max(1.8, Math.min(2.8, 0.05 * P.figH)), top = Array.from({length:W}, (_, x) => { for (let y = 0; y < H; y++) if (G.front[y * W + x] >= 0) return (H - y) * c; return -1; }), mx = kindMass(G)[0] * c, lo = Math.min(R, P.figW / 2), hi = Math.max(P.figW - R, P.figW / 2);
  const at = x => { let yc = -1, a = 0; for (let q = 0; q < W; q++) { if (top[q] < 0) continue; const d = Math.max(0, Math.abs((q + 0.5) * c - x) - c / 2); if (d < r + 0.2) yc = Math.max(yc, top[q] + Math.sqrt((r + 0.2) ** 2 - d * d)); } if (yc < 0) return null; const yb = yc - r - 1.8; for (let q = 0; q < W; q++) if (top[q] > yb) a += Math.max(0, Math.min(x + R, (q + 1) * c) - Math.max(x - R, q * c)) * Math.min(1.6, top[q] - yb); return {x, y:yc, yb, a}; };
  let best = null; for (let x = lo; x <= hi + 1e-6; x += c / 2) { const k = at(x); if (!k) continue; const s = Math.min(k.a, 3.2 * R) - 0.45 * Math.abs(x - mx); if (!best || s > best.s) best = Object.assign(k, {s}); } if (!best) return null; if (S.keyX) best = at(Math.max(lo, Math.min(hi, best.x + S.keyX))) || best;
  const {x, y, yb} = best, arc = Array.from({length:49}, (_, i) => [x + R * Math.cos(Math.PI * i / 48), y + R * Math.sin(Math.PI * i / 48)]), hole = circle(r, 64).map(p => [p[0] + x, p[1] + y]), m = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if ((i + 1) * c > x - R && i * c < x + R && (H - j) * c > yb) m[j * W + i] = 1;
  return {x, y, r, R, yb, a:best.a, m, groups:[{outer:[[x - R, yb], [x + R, yb], ...arc], holes:[hole]}], ext:Math.max(0, y + R - P.figH)};
}
/* the pocket of a magnet: as close to the middle of the weight as a full circle fits */
function magSpot(G, P) {
  const W = G.W, H = G.H, c = P.cell, r = (S.magD || 6) / 2 + 0.1, need = r + 0.8, k = Math.ceil(need / c) + 1, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && G.front[y * W + x] >= 0, [mx, my] = kindMass(G); let best = null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!on(x, y)) continue; const d = Math.hypot(x + 0.5 - mx, H - y - 0.5 - my); if (best && d >= best.d) continue; let ok = true; for (let j = -k; ok && j <= k; j++) for (let i = -k; i <= k; i++) { const q = Math.hypot(Math.max(0, Math.abs(i) - 0.5), Math.max(0, Math.abs(j) - 0.5)) * c; if (q < need && !on(x + i, y + j)) { ok = false; break; } } if (ok) best = {d, x:(x + 0.5) * c, y:(H - y - 0.5) * c}; }
  return best && {x:best.x, y:best.y, r, h:r02((S.magH || 2) + 0.2)};
}
/* the smallest circle around a set of cells, in cells (y down) */
function cellCircle(m, W, H) {
  const p = []; for (let y = 0; y < H; y++) { let a = -1, b = -1; for (let x = 0; x < W; x++) if (m[y * W + x]) { if (a < 0) a = x; b = x; } if (a >= 0) p.push([a, y], [a, y + 1], [b + 1, y], [b + 1, y + 1]); } if (!p.length) return {x:W / 2, y:H / 2, r:1};
  let x = 0, y = 0; for (const q of p) { x += q[0] / p.length; y += q[1] / p.length; } const far = () => { let b = p[0], d = -1; for (const q of p) { const e = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (e > d) { d = e; b = q; } } return [b, Math.sqrt(d)]; }; for (let i = 1; i < 900; i++) { const [b] = far(); x += (b[0] - x) / (i + 1); y += (b[1] - y) / (i + 1); } return {x, y, r:far()[1]};
}
/* a token's art: which cells are on it, how big they are, and where the number goes */
function tokenPlan(G) {
  const D = S.baseD, w = Math.max(1.2, r02(D * 0.045)), Rf = D / 2 - w - 0.5, all = Uint8Array.from(G.front, v => v >= 0 ? 1 : 0); let c;
  if (S.tokArt === 'head') { const o = mixShape({W:G.W, H:G.H, F:Uint8Array.from(G.front, v => v + 1)}), h = cellCircle(mixHead(o, o.cut), G.W, G.H); c = {x:h.x, y:h.y + h.r * 0.14, r:h.r * 1.13 + 0.6}; } else c = cellCircle(all, G.W, G.H);
  const no = Math.max(0, Math.min(99, Math.round(+S.tokNo || 0))), txt = no ? String(no) : ''; if (txt) c = {x:c.x, y:c.y + c.r * (S.tokArt === 'head' ? 0.2 : 0.1), r:c.r * (S.tokArt === 'head' ? 1.06 : 1.1)};      // the art makes room for the number
  const cell = Rf / c.r, u = Math.max(0.8, D * 0.03), bw = txt.length * 4 - 1, br = txt ? Math.hypot(bw / 2, 2.5) * u + 0.7 : 0, by = br + 0.2;
  const m = new Uint8Array(G.W * G.H); for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) { const i = y * G.W + x; if (!all[i]) continue; const dx = Math.max(Math.abs(x - c.x), Math.abs(x + 1 - c.x)), dy = Math.max(Math.abs(y - c.y), Math.abs(y + 1 - c.y)); if (dx * dx + dy * dy > (c.r + 0.02) ** 2) continue; if (txt) { const X = (x + 0.5 - c.x) * cell, Y = (c.y - y - 0.5) * cell + D / 2 - by; if (Math.hypot(X, Y) < br + cell * 0.6 + 0.3) continue; } m[i] = 1; }
  return {D, w, Rf, c, cell, m, txt, u, bw, br, by};
}
const DIGIT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111'];
/* the colour of rim and number: chosen, or the mini's largest colour */
function tokRim() { const G = S.grid, i = S.tokRim ? S.colors.findIndex(h => h.toLowerCase() === S.tokRim.toLowerCase()) : -1; if (i >= 0) return i; let b = -1; S.colors.forEach((_, k) => { if (k !== S.baseC && k !== S.slab && G.frontCount[k] > 0 && (b < 0 || G.frontCount[k] > G.frontCount[b])) b = k; }); return b >= 0 ? b : S.slab !== S.baseC ? S.slab : S.baseC; }
/* sizes of the other kinds, on top of a mini's own numbers */
function kindParams(P, G) {
  P.kind = kindOf(); P.flat = !!FLAT[P.kind]; if (P.kind === 'mini') { P.bm = bmPlan(P); return P; } Object.assign(P, {D:0, Hb:0, tabD:0, tabW:0, tabCh:0});
  if (P.kind === 'solid' || P.kind === 'kit') return vxParams(P); if (P.kind === 'riser') return risParams(P); if (P.kind === 'fly') return flyParams(P); if (P.kind === 'key') { P.tabCx = P.figW / 2; P.ring = keyRing(G, P); } else if (P.kind === 'magnet') { P.tabCx = P.figW / 2; P.mag = magSpot(G, P); }
  else if (P.kind === 'ring') { const t = P.rng = ringPlan(G); Object.assign(P, {cell:t.u, T:t.T, backD:0, ft:t.z, figW:2 * t.ro, figH:2 * t.ro + t.ext, tabCx:t.ro, raiseTop:t.z, rN:0, nSunk:0, sinkD:0}); P.hull = t.outer.map(p => [p[0] + t.ro, p[1] + t.ro + t.ext]); for (const k of Object.keys(P.tops)) P.tops[k] = t.z; }
  else if (P.kind === 'tile') { const t = P.tl = tilePlan(G), z = r02(t.T + (S.mono ? 0.2 * MONO_UP : 0.4) + (t.r && t.r.any ? TILE_ROCK : 0)); Object.assign(P, {cell:t.cell, T:t.T, backD:0, ft:z, figW:t.W, figH:t.H, tabCx:t.W / 2, raiseTop:z, rN:0, nSunk:0, sinkD:0, hull:[[0, 0], [t.W, 0], [t.W, t.H], [0, t.H]]}); for (const k of Object.keys(P.tops)) P.tops[k] = z; }
  else if (P.kind === 'clips') { const a = clipAt(CLIP.n - 1), w = a[0] + POCK.w, h = a[1] + POCK.d; P.clips = CLIP.n; Object.assign(P, {cell:1, T:CLIP.h, backD:0, ft:CLIP.h, figW:w, figH:h, tabCx:w / 2, raiseTop:CLIP.h, rN:0, nSunk:0, sinkD:0, hull:[[0, 0], [w, 0], [w, h], [0, h]]}); for (const k of Object.keys(P.tops)) P.tops[k] = CLIP.h; }
  else { const t = P.tok = tokenPlan(G), T0 = 2, two = S.slab !== S.baseC, z = r02(T0 + (two ? 0.2 : 0) + 0.4); Object.assign(P, {cell:t.cell, T:T0, backD:0, ft:z, zArt:two ? r02(T0 + 0.2) : T0, figW:t.D, figH:t.D, tabCx:t.D / 2, raiseTop:z, rN:0, nSunk:0, sinkD:0}); for (const k of Object.keys(P.tops)) P.tops[k] = z; }
  return P;
}
/* the BerkayMakes wordmark, inlaid flat in the bottom of a round piece with its centre at (x, y) */
function wmBand(add, role, D, R, x, y, turn = 1, B = null) {      // B: the pockets for magnets, see 06o-magnets.js
  const y0 = y; let gs = [], stroke = 0; if (S.wm && WM) { let w = D * S.wmSize / 100, s = w / WM.W, h = WM.H * s; const lim = 0.9 * R, half = Math.hypot(w / 2, h / 2); if (half > lim) { s *= lim / half; w = WM.W * s; h = WM.H * s; } if (B && B.at.length) { const [k, up] = bmWords(B, w, h, R); s *= k; w *= k; h *= k; y += up; }
    if (w) gs = mapGroups(WM.groups, p => [(p[0] - WM.W / 2) * s * turn + x, -(p[1] - WM.H / 2) * s * turn + y]); stroke = 0.045 * w; if (gs.length && !S.mono) add(role, S.wmC, extrude(gs, 0, BAND)); }      // read from below, "BERKAY" toward the front (−y); turned round (−1), it reads upright when a token is flipped sideways
  const band = [{outer:circle(R).map(p => [p[0] + x, p[1] + y0]), holes:[...gs.map(g => g.outer), ...(B ? B.at.map(q => circle(B.r + 0.12, 48).map(p => [p[0] + x + q[0], p[1] + y0 + q[1]])) : [])]}]; for (const g of gs) for (const h of g.holes) band.push({outer:h, holes:gs.filter(o => o !== g && pip(o.outer[0], h)).map(o => o.outer)}); add(role, S.baseC, extrude(band, 0, BAND)); return stroke;
}
/* the first layers of a strip base, with the wordmark inlaid as large as it fits, and the number of a wall piece in front of it, both to be read from below */
function stripBand(add, P) {
  let gs = []; if (S.wmC !== S.baseC || S.mono) { const no = Math.max(0, Math.min(999, Math.round(+S.bsNo || 0))), l = no ? pxGlyphs(String(no)) : [], n = l.reduce((q, g) => q + g.w + 1, -1), k = no ? Math.min(1.2, (P.bd - 3) / 5, (P.D - 2.4) / n) : 0, nw = no ? n * k : 0, gap = no ? 3 : 0; let w = S.wm && WM ? Math.min((P.bd - 2.6) * WM.W / WM.H, P.D - (no ? 4 : 6) - nw - gap) : 0; if (w < 13.9) w = 0; const all = nw + (w ? w + gap : 0), at = (u, v) => [u - all / 2, -v];
    if (no) { const m = new Uint8Array(n * 5); let a = 0; for (const g of l) { for (let j = 0; j < 5; j++) for (let i = 0; i < g.w; i++) if (g.m[(j + 3) * g.w + i]) m[j * n + a + i] = 1; a += g.w + 1; } gs.push(...mapGroups(trace(m, n, 5, 0.02), p => at(p[0] * k, (p[1] - 2.5) * k))); }
    if (w > 0) { const s = w / WM.W; gs.push(...mapGroups(WM.groups, p => at(p[0] * s + (no ? nw + gap : 0), (p[1] - WM.H / 2) * s))); } if (gs.length && !S.mono) add('base', S.wmC, extrude(gs, 0, BAND)); } const l = [{outer:stripOutline(P.rb, -P.bd / 2, P.bd / 2, S.bsEdge), holes:gs.map(g => g.outer)}]; for (const g of gs) for (const h of g.holes) l.push({outer:h, holes:gs.filter(o => o !== g && pip(o.outer[0], h)).map(o => o.outer)}); add('base', S.baseC, extrude(l, 0, BAND));
  /* half clips under the front edge: the tile beside it is pressed onto them */
  const play = parseFloat(S.bsClip) || 0.15, y = -P.bd / 2 - 0.2; for (const [a, z0, z1] of [[0.15, 0, BAND], [0, BAND, CLIP.h]]) if (P.hooks.length) add('base', S.baseC, extrude(P.hooks.map(x => { const cl = a + play, d = POCK.d - cl, n = POCK.n - cl * 1.04, w = n + (POCK.w - POCK.n) / POCK.d * d; return {outer:[[x - w, y - d], [x + w, y - d], [x + n, y], [x + n, y + 1.1], [x - n, y + 1.1], [x - n, y]], holes:[]}; }), z0, z1));
}
function buildToken(G, P) {
  const parts = new Map(), warn = [], add = (role, ci, body) => { const k = role + ':' + ci; if (!parts.has(k)) parts.set(k, {role, ci, bodies:[]}); parts.get(k).bodies.push(body); }, t = P.tok, R = t.D / 2, disc = (r, n) => circle(r, n).map(p => [p[0] + R, p[1] + R]), rim = tokRim(), eps = Math.min(0.1, 0.01 / P.cell), z0 = P.zArt, z1 = P.ft;
  const mm = p => [(p[0] - t.c.x) * t.cell + R, (p[1] - (G.H - t.c.y)) * t.cell + R], art = (pred, a, b, ci) => { const m = new Uint8Array(G.W * G.H); let n = 0; for (let i = 0; i < m.length; i++) if (t.m[i] && pred(i)) { m[i] = 1; n++; } if (n) add('figure', ci, extrude(mapGroups(trace(m, G.W, G.H, eps), mm), a, b)); };
  const stroke = wmBand(add, 'figure', t.D, R, R, R, -1); add('figure', S.baseC, extrude([{outer:disc(R), holes:[]}], BAND, P.T)); if (rim !== S.baseC) add('figure', rim, extrude([{outer:disc(R), holes:[disc(R - t.w)]}], P.T, z1)); if (z0 > P.T) art(() => true, P.T, z0, S.slab);
  for (const ci of [...new Set(G.front)].filter(c => c >= 0 && c !== S.slab && c !== (z0 > P.T ? -1 : S.baseC))) { const gs = insetGroups(G, P, ci, i => t.m[i] && G.front[i] === ci, S.blackKeep ? 0 : S.edgeIn, S.colGap, 0); if (gs.length) add('figure', ci, extrude(mapGroups(gs, p => mm([p[0] / P.cell, p[1] / P.cell])), z0, z1)); }
  if (t.txt && rim !== S.baseC) { const W = t.bw + 2, H = 7, m = new Uint8Array(W * H); [...t.txt].forEach((d, k) => { for (let i = 0; i < 15; i++) if (DIGIT[+d][i] === '1') m[(1 + Math.floor(i / 3)) * W + 1 + k * 4 + i % 3] = 1; }); const gs = mapGroups(trace(m, W, H, 0.02), p => [(p[0] - W / 2) * t.u + R, (p[1] - H / 2) * t.u + t.by]), b = [{outer:circle(t.br, 64).map(p => [p[0] + R, p[1] + t.by]), holes:gs.map(g => g.outer)}]; for (const g of gs) for (const h of g.holes) b.push({outer:h, holes:[]}); add('figure', rim, extrude(b, P.T, z1)); }
  if (S.pixel && P.cell < 0.5) warn.push(T('One pixel is only {0} mm on this token, too small for a 0.4 mm nozzle. Choose Portrait or a bigger size.', fx(P.cell, 2))); else if (S.pixel && P.cell < 0.8) warn.push(T('Pixels are {0} mm wide. Single-pixel details under about 0.8 mm may not print cleanly with a 0.4 mm nozzle.', fx(P.cell, 2))); if (rim === S.baseC) warn.push(T('The rim has the colour of the disc, so rim and number do not show. Choose another colour.')); if (S.wm && stroke && stroke < 0.6) warn.push(T('Wordmark strokes are about {0} mm. Make it wider for cleaner letters.', fx(stroke, 2)));
  return {P, parts:[...parts.values()].sort((a, b) => a.ci - b.ci), warn};
}
/* the token as a flat picture, in the colours it prints in; big pictures keep every pixel of the art a clean block */
function tokenArt(x, px, h = i => S.colors[i]) {
  const G = S.grid, t = params().tok, k = px / t.D, z = t.cell * k, big = z >= 4, at = v => big ? Math.round(v) : v; for (let i = 0; i < G.W * G.H; i++) if (t.m[i]) { const X = i % G.W - t.c.x, Y = Math.floor(i / G.W) - t.c.y, a = at(px / 2 + X * z), b = at(px / 2 + Y * z); x.fillStyle = h(G.front[i]); x.fillRect(a, b, big ? at(px / 2 + (X + 1) * z) - a : z + 0.4, big ? at(px / 2 + (Y + 1) * z) - b : z + 0.4); }
}
function tokenPic(px, hex) {
  const P = params(), t = P.tok, k = px / t.D, c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), h = i => hex ? hex(S.colors[i]) : S.colors[i], rim = tokRim(), ring = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(px / 2, px / 2, r * k, 0, 7); x.fill(); }; ring(t.D / 2, h(rim)); ring(t.D / 2 - t.w, h(S.baseC)); tokenArt(x, px, h);
  if (t.txt) { const y = px - t.by * k, u = t.u * k, at = u >= 4 ? Math.round : v => v; x.fillStyle = h(rim); x.beginPath(); x.arc(px / 2, y, t.br * k, 0, 7); x.fill(); x.fillStyle = h(S.baseC); [...t.txt].forEach((d, q) => { for (let i = 0; i < 15; i++) if (DIGIT[+d][i] === '1') { const X = px / 2 + (q * 4 + i % 3 - t.bw / 2) * u, Y = y + (Math.floor(i / 3) - 2.5) * u, a = at(X), b = at(Y); x.fillRect(a, b, u >= 4 ? at(X + u) - a : u + 0.3, u >= 4 ? at(Y + u) - b : u + 0.3); } }); } return c;
}
/* the ring in a flat picture: (x0, y0) = the figure's bottom left corner, y down, k = pixels per mm */
function ringShape(g, r, x0, y0, k, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x0 + (r.x - r.R) * k, y0 - r.yb * k); g.lineTo(x0 + (r.x - r.R) * k, y0 - r.y * k); g.arc(x0 + r.x * k, y0 - r.y * k, r.R * k, Math.PI, 0); g.lineTo(x0 + (r.x + r.R) * k, y0 - r.yb * k); g.closePath(); g.moveTo(x0 + (r.x + r.r) * k, y0 - r.y * k); g.arc(x0 + r.x * k, y0 - r.y * k, r.r * k, 0, Math.PI * 2, true); g.fill('evenodd'); }
/* the choices for each kind, in the Base card */
const MAG_SIZES = [[5, 2], [6, 2], [6, 3], [8, 2], [8, 3], [10, 1], [10, 2], [10, 3], [12, 1], [12, 2], [15, 2]];
function kindUI(P) {
  const k = kindOf(); $('tabMini').classList.remove('vx'); if (P.vx) vxPanel(P); { const c = document.querySelector('#mChips [data-c=cBase]'); for (const e of [$('cBase').querySelector('h2'), c]) if (e) e.textContent = T(P.vx ? 'Piece' : 'Base'); } if (P.tl) { if (document.activeElement !== $('tlW')) $('tlW').value = P.tl.nw; } document.querySelectorAll('#kindSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); document.querySelectorAll('#miniDocks [data-for], #miniPhone [data-for]').forEach(e => { e.hidden = !e.dataset.for.split(' ').includes(k); }); $('baseLab').textContent = T(k === 'tile' ? 'Colour of the tile and its joints' : k === 'clips' ? 'Colour of the clips' : k === 'riser' ? 'Colour of the frame' : 'Base colour'); $('bsSeg').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.b === (S.bsK || 'round'))); if (k === 'mini') { $('topBox').hidden = $('bnAll').hidden = $('bmBox').hidden = S.bsK === 'strip'; bmUI(); return; }
  if (k === 'fly') { const m = flyMini(); $('flyNote').textContent = (m ? T('Made for {0}.', m.name) + ' ' : '') + T('It lifts a mini by {0} mm. It prints flat, with the sleeve beside it: glue the stand into the base and the sleeve onto the stand. The mini stays loose.', fx(P.fly.lift, 0)); }
  if (k === 'key') { $('keyD').value = S.keyD || 4; $('keyX').value = S.keyX || 0; $('keyXV').textContent = loc(fx(S.keyX || 0)) + ' mm'; const w = P.figW / 2; $('keyX').min = -Math.round(w); $('keyX').max = Math.round(w); }
  if (k === 'magnet') { const s = $('magSel'), v = (S.magD || 6) + 'x' + (S.magH || 2); if (!s.options.length) s.innerHTML = MAG_SIZES.map(([d, h]) => `<option value="${d}x${h}">Ø ${d} × ${h} mm</option>`).join(''); s.value = v; }
  if (k === 'token') { $('baseLab').textContent = T('Colour of the disc'); document.querySelectorAll('#tokArt button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === (S.tokArt || 'all'))); swatches($('tokRim'), tokRim(), i => { S.tokRim = S.colors[i]; rebuild(); }, true); if ($('tokNo') !== document.activeElement) $('tokNo').value = S.tokNo || 0; }
  if (k === 'ring') { $('baseLab').textContent = T('Colour of the ring'); document.querySelectorAll('#rgK button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === (S.rgK || 'word'))); $('rgWord').hidden = S.rgK === 'sign'; $('rgSign').hidden = S.rgK !== 'sign'; const t = $('rgTxt'); t.placeholder = S.name || ''; if (t !== document.activeElement) t.value = S.rgTxt || ''; if ($('rgNo') !== document.activeElement) $('rgNo').value = S.tokNo || 0; if ($('rgGap') !== document.activeElement) $('rgGap').value = S.rgGap; swatches($('rgInk'), bestInk(S.rgC), i => { S.rgC = S.colors[i]; rebuild(); }, true); }
}
const flatSize = (P, n = 1) => P.kind === 'solid' ? `${fx(P.figW, n)} × ${fx(P.figH, n)} × ${fx(P.ft, n)} mm` : P.tl || P.clips || P.vx || P.rs || P.fly ? `${fx(P.figW, n)} × ${fx(P.figH, n)} mm` : `Ø ${fx(P.figW, n)} mm`;
/* these have no size class like a mini: their size is what they are */
const NOCLASS = {tile:1, clips:1, solid:1, kit:1, riser:1, fly:1};
const classWord = d => d.s && NOCLASS[d.s.kind] ? '' : SIZES[d.cls] ? SIZES[d.cls].label : '';
const kindWord = d => d && d.s && KINDS[d.s.kind] && d.s.kind !== 'mini' ? T(KINDS[d.s.kind]) : '';
