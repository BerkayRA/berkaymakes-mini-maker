/* ================= pixel letters: a mini's name around its base, words on rings, numbers on signs =================
   five rows high, one to five wide, and joined edge to edge so no pixel hangs on by a corner; accents go above, the cedilla below */
const PXF = {A:'111/101/111/101/101', B:'111/101/110/101/111', C:'111/100/100/100/111', D:'1110/1011/1001/1011/1110', E:'111/100/111/100/111', F:'111/100/111/100/100', G:'1111/1000/1011/1001/1111', H:'101/101/111/101/101', I:'1/1/1/1/1', J:'001/001/001/101/111', K:'1001/1011/1110/1011/1001', L:'100/100/100/100/111', M:'11111/10101/10101/10001/10001', N:'1001/1101/1111/1011/1001', O:'1111/1001/1001/1001/1111', P:'111/101/111/100/100', Q:'1111/1001/1001/1111/0011', R:'1110/1010/1110/1011/1001', S:'1111/1000/1111/0001/1111', T:'111/010/010/010/010', U:'101/101/101/101/111', V:'101/101/101/111/010', W:'10001/10101/10101/10101/11111', X:'101/111/010/111/101', Y:'101/101/111/010/010', Z:'1111/0011/0110/1100/1111',
  '-':'00/00/11/00/00', '=':'000/111/000/111/000', '.':'0/0/0/0/1', ',':'0/0/0/1/1', '!':'1/1/1/0/1', '?':'111/001/011/000/010', '\'':'1/1/0/0/0', '+':'000/010/111/010/000', ':':'0/1/0/1/0', '/':'001/011/010/110/100', '•':'00/11/11/00/00', ' ':'00/00/00/00/00'};
const PXF_AS = {'&':'+', '’':'\'', '‘':'\'', '–':'-', '—':'-', '_':'-', 'Æ':'AE', 'Œ':'OE', 'Ø':'O', 'Ł':'L', 'Đ':'D', 'Þ':'TH', '·':'•', '"':'\''};
/* small letters become capitals the Turkish way when the words are Turkish: ı → I and i → İ. A ğ, ş or ı says so at once; while the app speaks Turkish an ö, ü or ç does too, and so does every word that only the Turkish side of the app has */
let PX_TR = null; const pxSplit = s => low(s).match(/[a-zçğıöşüâîû]+/g) || [];
function pxTurkish(s) { if (/[ğşıĞŞİ]/.test(s)) return true; if (LANG !== 'tr') return false; if (/[çöüÇÖÜ]/.test(s)) return true; if (!PX_TR) { PX_TR = new Set(Object.values(TR).flatMap(pxSplit)); for (const k of Object.keys(TR)) for (const w of pxSplit(k)) PX_TR.delete(w); } const l = pxSplit(s).filter(w => w.includes('i')); return l.length > 0 && l.every(w => PX_TR.has(w)); }
/* a line with this mark at its start keeps its small letters. The mark cannot be seen; pxKeys() puts it into the field */
const PXLOW = '\u2063', PXH = 10, PX_TOK = /:[^\s:]{1,14}:/g, pxPics = {}, pxPicOf = t => { const k = Object.keys(pxPics).length ? 0 : 1; if (k) for (const [n, [a, b]] of Object.entries(PXP)) pxPics[n] = pxPics[a] = pxPics[b.toLocaleLowerCase('tr')] = n; t = t.slice(1, -1); return pxPics[t.toLowerCase()] || pxPics[t.toLocaleLowerCase('tr')] || null; };
const pxUpper = s => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.includes(PXLOW)) return s; const l = pxTurkish(s) ? 'tr' : 'en'; let o = '', i = 0; for (const m of s.matchAll(PX_TOK)) if (pxPicOf(m[0])) { o += s.slice(i, m.index).toLocaleUpperCase(l) + m[0]; i = m.index + m[0].length; } return o + s.slice(i).toLocaleUpperCase(l); };
/* one letter or one picture less, for lines that have to become shorter */
const pxLess = s => { const m = /:[^\s:]{1,14}:$/.exec(s); return m && pxPicOf(m[0]) ? s.slice(0, m.index).trim() : s.slice(0, -1).trim(); };
const pxCut = (s, n) => { s = String(s || ''); while (s.length > n) { const t = pxLess(s); if (t.length >= s.length) break; s = t; } return s; };
/* a part of a line keeps the mark of the whole line */
const pxKeep = (from, t) => String(from).includes(PXLOW) && t && !t.includes(PXLOW) ? PXLOW + t : t;
const pxPlain = s => String(s || '').replace(/\u2063/g, '').trim();
/* the words as they are read in a text or a file name: without the mark and without the small pictures. Pictures alone are called by their names */
const pxSay = s => { const t = pxPlain(s), q = t.replace(PX_TOK, m => pxPicOf(m) ? ' ' : m).replace(/\s+/g, ' ').trim(); return q || t.replace(PX_TOK, m => { const n = pxPicOf(m); return n ? ' ' + PXP[n][LANG === 'tr' ? 1 : 0] + ' ' : m; }).replace(/\s+/g, ' ').trim(); };
/* a drawing of the typeface as a letter: low = no dots or hooks to move closer */
const pxDraw = d => { const [t, r] = d.split(':'), l = r.split('/'), w = l[0].length, m = new Uint8Array(w * PXH), top = +t; l.forEach((q, y) => { for (let x = 0; x < w; x++) if (q[x] === '1') m[(top + y) * w + x] = 1; }); return {w, m, up:Math.max(0, 3 - top), dn:Math.max(0, top + l.length - 8), low:1}; };
/* {w, m: PXH rows of w cells (3 for accents, 5 for the letter, 2 for tails and the cedilla), up: rows used above, dn: rows used below} for every letter; low: a small letter, a sign or a picture; pic: its name */
function pxGlyphs(str) {
  const out = [], line = pxUpper(str), keep = line.includes(PXLOW), one = (c, small) => {
    if (small && PXSM[c]) { out.push(pxDraw(PXSM[c])); return; } if (PXG[c]) { out.push(pxDraw(PXG[c])); return; } const t = PXF_AS[c] || c;
    for (const g of t.normalize('NFD').match(/[^\u0300-\u036f][\u0300-\u036f]*/g) || []) { if (small && PXSM[g[0]] && !PXF[g[0]]) { out.push(pxDraw(PXSM[g[0]])); continue; } const d = g[0] >= '0' && g[0] <= '9', r = d ? DIGIT[+g[0]].match(/.../g) : (PXF[g[0]] || '').split('/'); if (r.length !== 5) continue; const w = r[0].length, m = new Uint8Array(w * PXH); let up = 0, dn = 0; r.forEach((q, y) => { for (let x = 0; x < w; x++) if (q[x] === '1') m[(y + 3) * w + x] = 1; });
      for (const a of g.slice(1)) { if (a === '\u0308' || a === '\u0307' || a === '\u030a') { if (w > 1 && a === '\u0308') m[w] = m[2 * w - 1] = 1; else m[w + (w >> 1)] = 1; up = Math.max(up, 2); } else if (a === '\u0306') { m[0] = m[w - 1] = 1; for (let x = 0; x < w; x++) m[w + x] = 1; up = 3; } else if (a === '\u0327') { m[8 * w + (w >> 1)] = 1; dn = 1; } } out.push({w, m, up, dn}); } };
  let i = 0; const run = t => { for (const c of t.normalize('NFC')) if (c !== PXLOW) one(c, keep); }; for (const m of line.matchAll(PX_TOK)) { const n = pxPicOf(m[0]); if (!n) continue; run(line.slice(i, m.index)); out.push(Object.assign(pxDraw(PXP[n][2]), {pic:n})); i = m.index + m[0].length; } run(line.slice(i)); return out;
}
/* a line of big letters, every pixel of the font z cells wide. Dots, hooks and tails stand closer to big letters than in the font, so that a line needs less height.
   l: [[x, y]…] from the left end and from the upper edge of the letters (above it: negative); w, and up and dn: rows used above and below the 5·z rows of the letters. tight: closer still, for a long name or a low board */
function pxLine(str, z = 1, tight = 0) {
  const gap = z > 1 && !tight ? z - 1 : 1, sp = z > 1 && tight ? z - 1 : z, l = []; let x = 0, up = 0, dn = 0; for (const g of pxGlyphs(str)) { for (let j = 0; j < PXH; j++) for (let i = 0; i < g.w; i++) if (g.m[j * g.w + i]) { const [y, n] = j > 2 || g.low ? [(j - 3) * z, z] : j ? [-gap - z, z] : [-2 * gap - z, gap]; up = Math.max(up, -y); dn = Math.max(dn, y + n - 5 * z); for (let b = 0; b < n; b++) for (let a = 0; a < z; a++) l.push([x + i * z + a, y + b]); } x += g.w * z + sp; }
  return {l, w:Math.max(0, x - sp), up, dn};
}
/* letters along a circle around (0, 0), upright for a reader outside it: Rb = where they stand, u = one pixel in mm, at = the middle (−90° is the front).
   Neighbours stand one pixel apart where they come closest, measured in every row at its own radius, so L and T move together and no two touch */
const pxSides = g => { if (g.L) return g; g.L = []; g.R = []; for (let j = 0; j < PXH; j++) { let a = -1, b = -1; for (let x = 0; x < g.w; x++) if (g.m[j * g.w + x]) { if (a < 0) a = x; b = x; } g.L.push(a < 0 ? null : g.w / 2 - a); g.R.push(a < 0 ? null : b + 1 - g.w / 2); } g.ink = g.L.some(v => v !== null); return g; };
function arcSpan(gl, Rb, u) {
  const up = Math.max(0, ...gl.map(g => g.up)), rr = j => Math.max(0.2, Rb - (8 - j) * u), side = (g, k) => Math.max(...g[k].map((v, j) => v === null ? -9 : v * u / rr(j))), pos = gl.map(() => 0); let last = null, a = 0, gap = 0, a0 = 0;
  gl.forEach((g, i) => { pxSides(g); if (!g.ink) { gap += (g.w + 0.5) * u / (Rb - 2.5 * u); return; } if (last === null) a0 = side(g, 'L'); else { const q = gl[last]; let d = 0; for (let j = 0; j < PXH; j++) for (let k = Math.max(0, j - 1); k <= Math.min(PXH - 1, j + 1); k++) if (q.R[j] !== null && g.L[k] !== null) d = Math.max(d, (q.R[j] + g.L[k] + (j === k ? 1 : 0.75)) * u / rr(Math.min(j, k))); a += Math.max(d, 2 * u / rr(5)) + gap; } gap = 0; pos[i] = a; last = i; });
  return {Ri:Rb - (5 + up) * u, pos:pos.map(p => p + a0), span:last === null ? 0 : a + a0 + side(gl[last], 'R')};
}
function arcText(gl, Rb, u, at) {
  const {pos, span} = arcSpan(gl, Rb, u), gs = []; gl.forEach((g, i) => { if (!g.ink) return; const th = at - span / 2 + pos[i], c = Math.cos(th), s = Math.sin(th); gs.push(...mapGroups(trace(g.m, g.w, PXH, 0.02), p => { const l = (p[0] - g.w / 2) * u, r = Rb - (p[1] - PXH + 8) * u; return [c * r - s * l, s * r + c * l]; })); }); return gs;
}
const bestInk = own => { const i = own ? S.colors.findIndex(h => h.toLowerCase() === own.toLowerCase()) : -1; if (i >= 0) return i; const G = S.grid, l = S.colors.map((h, k) => k).filter(k => k !== S.baseC && (G.frontCount[k] || G.backCount && G.backCount[k])); return l.length ? l.reduce((a, k) => contrast(S.colors[k], S.colors[S.baseC]) > contrast(S.colors[a], S.colors[S.baseC]) ? k : a, l[0]) : S.wmC; };

/* where letters stand so that the corners of the widest one stay inside the circle R */
const inCircle = (gl, R, u) => { const w = Math.max(0, ...gl.map(g => g.w)) * u / 2; return Math.sqrt(Math.max(0.01, R * R - w * w)); };

/* ---- the name on the base: letters on its top, along the front edge (and the back edge), clear of the figure ---- */
const nameTxt = () => (S.bnTxt || S.name || '').trim();
function nameFit(P, gl) {
  const dn = Math.max(...gl.map(g => g.dn)), clear = P.ft / 2 + 0.7, top = Math.max(0.8, Math.min(2.4, P.rt * 0.075)); let u = top, q = null;
  for (; u >= 0.36; u -= 0.02) { const Rb = inCircle(gl, P.rt - 0.6, u) - dn * u, a = arcSpan(gl, Rb, u); if (a.Ri > clear && a.span / 2 <= Math.acos(clear / a.Ri)) { q = Object.assign(a, {u, Rb}); break; } } if (!q) return {bad:true};
  q.gl = gl; return q;
}
/* all: every line of letters with the angles it stands at; the back edge may have words of its own. low: the smallest pixel of them in mm */
function namePlan(P) { if (!S.bnOn || P.kind !== 'mini' || P.bd) return null; const gl = pxGlyphs(nameTxt()); if (!gl.length) return null; const q = nameFit(P, gl), own = S.bnBack && pxPlain(S.bnTx2) ? pxGlyphs(S.bnTx2) : []; if (q.bad) return q; q.at = P.cps ? [Math.PI / 2] : S.bnBack && !own.length ? [-Math.PI / 2, Math.PI / 2] : [-Math.PI / 2]; q.all = [q]; q.low = q.u; if (own.length && !P.cps) { const r = nameFit(P, own); if (r.bad) return r; r.at = [Math.PI / 2]; q.all.push(r); q.low = Math.min(q.u, r.u); } return q; }
const nameHit = (m, x, y, pad) => m.all.some(n => { const r = Math.hypot(x, y); if (r < n.Ri - 0.4 - pad || r > n.Rb + Math.max(1, ...n.gl.map(g => g.dn)) * n.u + 0.5 + pad) return false; const a = Math.atan2(y, x); return n.at.some(t => Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t))) < n.span / 2 + (0.5 + pad) / r); });

/* ---- a ring that goes around a base: with a word all round, or with a small sign that sticks out in front ---- */
function ringPlan(G) {
  const D = S.baseD, ri = D / 2 + Math.max(0, S.rgGap === undefined ? 0.25 : S.rgGap), no = Math.max(0, Math.min(99, Math.round(+S.tokNo || 0))), T0 = 2, z = 2.4;
  if (S.rgK !== 'sign') { const gl = pxGlyphs(S.rgTxt || S.name || ''), u = Math.max(0.8, Math.min(1.6, D * 0.032)), up = Math.max(0, ...gl.map(g => g.up)), dn = Math.max(0, ...gl.map(g => g.dn)), ro = ri + (5 + up + dn) * u + 1.2, Rb = inCircle(gl, ro - 0.5, u) - dn * u, dot = pxGlyphs('•'), sp = (gl.length ? arcSpan(gl, Rb, u).span : 0) + arcSpan(dot, Rb, u).span + 5 * u / Rb, n = Math.max(1, Math.floor(2 * Math.PI / sp)), lt = [], q = {D, ri, ro, w:ro - ri, u, n, T:T0, z, ext:0, tight:sp > 2 * Math.PI + 1e-6, gl};
    if (gl.length) for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; lt.push(...arcText(gl, Rb, u, a)); if (!q.tight) lt.push(...arcText(dot, Rb, u, a + Math.PI / n)); } q.letters = lt; q.outer = circle(ro, 160); return q; }
  const w = Math.max(2.4, Math.min(4, D * 0.1)), ro = ri + w, room = Math.max(8, Math.min(16, D * 0.32)); let cw, ch, u, m; if (no) { const l = pxGlyphs(String(no)); cw = l.reduce((s, g) => s + g.w + 1, -1); ch = 5; m = new Uint8Array(cw * ch); let x0 = 0; for (const g of l) { for (let y = 0; y < 5; y++) for (let x = 0; x < g.w; x++) if (g.m[(y + 3) * g.w + x]) m[y * cw + x0 + x] = 1; x0 += g.w + 1; } u = Math.min(room * 0.86 / ch, room * 1.35 / cw); } else { cw = G.W; ch = G.H; u = Math.min(room / Math.max(ch, cw * 0.8), 1.4); }
  const tw = Math.min(cw * u + 1.8, 2 * ro - 2), y0 = -(ri + 0.6), y1 = y0 - ch * u - 0.9, ext = Math.max(0, -y1 - ro), a0 = Math.asin(Math.min(1, tw / 2 / ro)), arc = Array.from({length:145}, (_, i) => { const a = -Math.PI / 2 + a0 + i * (2 * Math.PI - 2 * a0) / 144; return [ro * Math.cos(a), ro * Math.sin(a)]; }), c = Math.min(1.2, tw / 6);
  const outer = ext > 0.05 ? [...arc, [-tw / 2, y1 + c], [-tw / 2 + c * 0.3, y1 + c * 0.3], [-tw / 2 + c, y1], [tw / 2 - c, y1], [tw / 2 - c * 0.3, y1 + c * 0.3], [tw / 2, y1 + c]] : circle(ro, 160);
  return {D, ri, ro, w, u, n:1, T:T0, z, ext, tw, outer, no, m, cw, ch, x0:-cw * u / 2, y0};
}
function buildRing(G, P) {
  const t = P.rng, parts = new Map(), warn = [], add = (ci, body) => { const k = 'figure:' + ci; if (!parts.has(k)) parts.set(k, {role:'figure', ci, bodies:[]}); parts.get(k).bodies.push(body); }, at = p => [p[0] + t.ro, p[1] + t.ro + t.ext], ink = bestInk(S.rgC), eps = Math.min(0.1, 0.01 / t.u);
  add(S.baseC, extrude([{outer:t.outer.map(at), holes:[circle(t.ri, 160).map(at)]}], 0, t.T)); const put = (ci, gs) => { if (gs.length) add(ci, extrude(mapGroups(gs, at), t.T, t.z)); };
  if (t.letters) put(ink, t.letters); else if (t.no) put(ink, mapGroups(trace(t.m, t.cw, t.ch, eps), p => [t.x0 + p[0] * t.u, t.y0 - (t.ch - p[1]) * t.u]));
  else for (const ci of [...new Set(G.front)].filter(c => c >= 0)) { const m = new Uint8Array(G.W * G.H); for (let i = 0; i < m.length; i++) m[i] = G.front[i] === ci ? 1 : 0; put(ci === S.baseC ? ink : ci, mapGroups(trace(m, G.W, G.H, eps), p => [t.x0 + p[0] * t.u, t.y0 - (G.H - p[1]) * t.u])); }
  if (t.letters && !t.gl.length) warn.push(T('Type a word for the ring.')); if (t.tight) warn.push(T('The word is too long to fit around this ring. Choose a shorter one or a bigger size.')); if (!t.letters && t.u < 0.7) warn.push(T('One pixel of the sign is only {0} mm, too small for a 0.4 mm nozzle. Draw a simpler sign, up to about 10 pixels.', fx(t.u, 2)));
  if (contrast(S.colors[ink], S.colors[S.baseC]) < 1.6) warn.push(T('Ring and letters have nearly the same colour. Choose another one.')); return {P, parts:[...parts.values()].sort((a, b) => a.ci - b.ci), warn};
}
/* a flat piece from above as a picture: every body's outline, lowest first; hex(colour) can swap in a spool's colour */
function flatPic(M, px, hex) {
  if (M.P.stp) return stpPic(M.P, px, hex);
  const P = M.P, k = px / Math.max(P.figW, P.figH), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(P.figW * k)); c.height = Math.max(1, Math.round(P.figH * k)); const x = c.getContext('2d'), l = []; for (const p of M.parts) if (p.role === 'figure') for (const b of p.bodies) if (b.g) l.push([b.z[1], p.ci, b.g]); l.sort((a, b) => a[0] - b[0]);
  const up = P.kind === 'cutter' || P.kind === 'stamp' || P.kind === 'lamp' || P.kind === 'coin' ? P.ft : 0;      // pieces of one colour: what stands higher is lighter
  const step = S.mono && (P.kind === 'medal' || P.kind === 'area') ? (h, z) => alvMix(lum(h) < 0.06 ? alvMix(h, '#ffffff', 0.24) : h, '#000000', 0.42 * (1 - Math.max(0, Math.min(1, (z - P.T) / Math.max(0.2, P.ft - P.T))))) : null, coin = P.kind === 'coin' ? h => { const t = lum(h) < 0.06 ? alvMix(h, '#ffffff', 0.24) : h; return [t, alvMix(t, '#000000', 0.42)]; } : null; for (const [z, ci, gs] of l) { const h0 = S.colors[ci], h = hex ? hex(h0) : h0; x.fillStyle = step ? step(h, z) : coin ? coin(h)[z > P.T + 0.01 ? 0 : 1] : up ? alvMix(h, '#ffffff', z < MO.skin + 0.01 ? 0 : 0.06 + 0.4 * z / up) : h; x.beginPath(); for (const g of gs) for (const r of [g.outer, ...g.holes]) { r.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * k, c.height - p[1] * k)); x.closePath(); } x.fill('evenodd'); } return c;
}
/* a piece from above with light and shadow by its heights, for prints in one colour, where a flat picture would show nothing. role: 'base' for the foot of a mini or a wall. mm: how large it is */
function shadePic(M, px, role = 'figure') {
  if (M.P.stp) return stpPic(M.P, px); const P = M.P, by = new Map(), foot = role !== 'figure'; let fw = P.figW, fh = P.figH, ox = 0, oy = 0; for (const p of M.parts) if (p.role === role) for (const b of p.bodies) if (b.g) { const q = b.z[1] + '|' + p.ci; if (!by.has(q)) by.set(q, {z:b.z[1], ci:p.ci, g:[]}); by.get(q).g.push(...b.g); }
  if (foot) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of by.values()) for (const g of q.g) for (const [X, Y] of g.outer) { x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } if (x1 < x0) return null; ox = x0; oy = y0; fw = x1 - x0; fh = y1 - y0; }
  const k = px / Math.max(fw, fh), W = Math.max(1, Math.round(fw * k)), H = Math.max(1, Math.round(fh * k)), n = W * H, Z = new Float32Array(n).fill(-1), C = new Int16Array(n).fill(-1), c = document.createElement('canvas'); c.width = W; c.height = H; c.mm = [fw, fh]; const x = c.getContext('2d', {willReadFrequently:true});
  for (const q of [...by.values()].sort((a, b) => a.z - b.z)) { x.clearRect(0, 0, W, H); for (const g of q.g) { x.beginPath(); for (const r of [g.outer, ...g.holes]) { r.forEach((p, i) => x[i ? 'lineTo' : 'moveTo']((p[0] - ox) * k, H - (p[1] - oy) * k)); x.closePath(); } x.fill('evenodd'); } const a = x.getImageData(0, 0, W, H).data; for (let i = 0; i < n; i++) if (a[i * 4 + 3] > 127) { Z[i] = q.z; C[i] = q.ci; } }
  let lo = 1e9, hi = -1e9; for (const v of Z) if (v >= 0) { lo = Math.min(lo, v); hi = Math.max(hi, v); } const im = x.createImageData(W, H), rgb = S.colors.map(h => rgbOf(lum(h) < 0.05 ? mixHex(h, '#ffffff', 0.16) : h)), far = Math.ceil((hi - Math.max(0, lo)) * k * 1.2) + 1, at = (X, Y) => X < 0 || Y < 0 || X >= W || Y >= H ? 0 : Math.max(0, Z[Y * W + X]);
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const i = y * W + X, z = Z[i]; if (z < 0) continue; let sh = false; for (let d = 1; d <= far && !sh; d++) if (at(X - d, y - d) > z + d / k * 0.85 + 0.05) sh = true; const e = Math.max(-1, Math.min(1, (z - at(X - 1, y - 1)) * 2.2)), f = (0.84 + 0.12 * (z - lo) / Math.max(0.2, hi - lo)) * (sh ? 0.6 : 1) + (sh ? 0 : 0.16 * Math.max(0, e)), q = rgb[C[i]]; for (let j = 0; j < 3; j++) im.data[i * 4 + j] = Math.min(255, q[j] * f + (e > 0 && !sh ? 14 * e : 0)); im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}
