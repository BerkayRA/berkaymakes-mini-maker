/* ================= you as a mini: a person put together from drawn parts, front and back. Shared with the page for customers (you/) =================
   The sheet has 61 columns, the middle is 30. Rows count from 0, and YT more lie above them for somebody tall with a tall hat or long ears; the ground is row 57.
   First the person, then what belongs to the build (columns) and to the height (rows), and only then the things and the animal: they keep their shape, whoever holds them */
const YW = 61, YT = 20, YH = 60 + YT, YC = 30, YOU_MEMO = new Map();
const YOU_HUE = {k:'#000000', m:'#9a9aa0', n:'#8b5a33', w:'#f2f2ee', r:'#b8262e', y:'#e8b422', e:'#3f7d3a', z:'#2f6fb0', o:'#e07a2f'};
const YOU_SKIN = ['#f8dcc0', '#f0cfa6', '#dba878', '#b87c4b', '#8f5a36', '#6b4429'], YOU_HAIR = ['#1d1713', '#4a2c18', '#7a4a28', '#a8632b', '#d9a441', '#efd9a0', '#a33a1e', '#b9b4aa', '#f2f2ee', '#c93a72', '#2f6fb0', '#3f7d3a'],
  YOU_CLOTH = ['#b8262e', '#e07a2f', '#e8b422', '#3f7d3a', '#2b8c8c', '#2f6fb0', '#27386b', '#7a3e8e', '#e08ca8', '#8b5a33', '#d9c7a0', '#f2f2ee', '#9a9aa0', '#4a4a52', '#161616'], YOU_FUR = ['#1d1713', '#f2f2ee', '#8b5a33', '#e07a2f', '#9a9aa0', '#d9c7a0', '#3f7d3a', '#b8262e'], YOU_COAT = ['#1d1713', '#4a4a52', '#9a9aa0', '#f2f2ee', '#d9c7a0', '#8b5a33', '#e07a2f', '#e8b422', '#b8262e', '#e08ca8', '#7a3e8e', '#2f6fb0', '#3f7d3a'];
const YOU_0 = () => ({hair:'short', beard:'none', glass:'none', hat:'none', eyes:'dots', mouth:'smile', top:'tee', pic:'none', bottom:'long', shoes:'black', right:'none', left:'none', front:'none', pet:'none', ears:'none', horn:'none', back:'none', tail:'none', set:'none', num:'10', fig:'straight', build:'mid', tall:'adult', size:'desk', name:'', ink:'', c:{s:YOU_SKIN[1], h:YOU_HAIR[2], t:YOU_CLOTH[5], u:YOU_CLOTH[11], b:YOU_CLOTH[13], p:YOU_FUR[2], v:'#4a4a52', x:YOU_CLOTH[0]}});
const YOU_KIND = {hair:'hair', beard:'beard', glass:'glass', hat:'hat', eyes:'eyes', mouth:'mouth', top:'top', bottom:'bottom', shoes:'shoes', right:'hand', left:'hand', front:'front', pet:'pet', ears:'ears', horn:'horn', back:'back', tail:'tail'}, YOU_NECK = ['steth', 'scarf2'], YOU_FIG = ['straight', 'waist', 'curvy'], YOU_BUILD = ['slim', 'mid', 'broad'], YOU_TALL = ['child', 'small', 'adult', 'tall'], YOU_SIZE = {table:0.72, desk:1.1};      // mm for one pixel
/* pictures for a shirt: the small pictures of our typeface that fit on a chest, 13 squares wide */
const YOU_PIC = Object.keys(PXP).filter(k => { const r = PXP[k][2].split(':')[1].split('/'); return r[0].length <= 13 && r.length <= 10; }), YOU_WAS = {heart:'heart', star:'blackstar', bolt:'bolt', note:'note'};
/* a drawing as a list of cells: column, row, letter */
function youCells(s) {
  let c = YOU_MEMO.get(s); if (c) return c; const at = s.indexOf(';'), [x0, y0] = s.slice(0, at).split(',').map(Number); c = {x:[], y:[], v:[]}; s.slice(at + 1).split('/').forEach((r, y) => { let x = x0; const re = /([a-z.])(\d*)/g; let m; while ((m = re.exec(r))) { const n = +m[2] || 1; if (m[1] !== '.') for (let j = 0; j < n; j++) { c.x.push(x + j); c.y.push(y0 + y); c.v.push(m[1]); } x += n; } }); YOU_MEMO.set(s, c); return c;
}
const youPart = (k, id) => { const l = YOU_ART[YOU_KIND[k]]; return l.find(p => p[0] === id) || l[0]; }, youMore = (k, id) => youPart(k, id)[5] || {}, youAt = (x, y) => (y + YT) * YW + x, youSheet = () => new Array(YW * YH).fill('');
/* a drawing onto the sheet. from: rows above this one stay free (a hat sits there), up: that many rows higher, flip: mirrored, dx, dy: moved, wide: its two halves that far apart, like the arms of somebody broad (1) or slim (-1), gap: only where nothing is yet, side: only the right (1) or the left half (-1), hair: hair stays on top of it, mask: these cells stay as they are, win: only in this window (first and last column, first and last row), so much of the hair is seen in a hood */
function youLay(g, s, q = {}) {
  if (!s) return; const c = youCells(s), put = (x, y, v) => { x = (q.flip ? YW - 1 - x : x) + (q.dx || 0); y += (q.dy || 0) - (q.up || 0); if (x < 0 || x >= YW || y < -YT || y >= YH - YT) return; const i = youAt(x, y); if (q.gap && g[i] || q.mask && q.mask[i] || q.hair && (g[i] === 'h' || g[i] === 'k' && (g[i - 1] === 'h' || g[i + 1] === 'h' || g[i - YW] === 'h' || g[i + YW] === 'h'))) return; if (q.side && (x - YC) * q.side < 0) return; g[i] = v; };
  for (let n = 0; n < c.v.length; n++) { const x = c.x[n], y = c.y[n], d = x - YC, a = Math.abs(d); if (q.from !== undefined && y < q.from || q.win && (x < q.win[0] || y < q.win[1] || x > q.win[2] || y > q.win[3])) continue; if (!q.wide || a < 4) put(x, y, c.v[n]); else if (a >= 5) { put(x + q.wide * Math.sign(d), y, c.v[n]); if (a === 5 && q.wide > 0) put(x, y, c.v[n]); } else if (q.wide > 0) put(x, y, c.v[n]); }
}
const YOU_NUM = ['111101101101111', '010110010010111', '111001111100111', '111001011001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
/* rows that somebody shorter does not have, or that somebody taller has twice: in the arm always the same ones, below the belt that many out of rows that look like the one above them, so that a hem or a line never goes missing */
const YOU_ROWS = {child:[[35, 43], 3], small:[[43], 1], tall:[[43], 2]};
function youRows(o) {
  const d = YOU_ROWS[o.tall]; if (!d) return [[], []]; const key = ['rows', o.tall, o.top, o.bottom, o.shoes, o.fig].join(), old = YOU_MEMO.get(key); if (old) return old; const b = youBody(o, false, []), row = y => b.slice(youAt(0, y), youAt(YW, y)).join(), runs = [], pick = [];
  for (let y = 46; y < 56; y++) if (runs.length && row(y) === row(y - 1)) runs[runs.length - 1].push(y); else runs.push([y]); while (pick.length < d[1]) { runs.sort((p, q) => q.length - p.length); if (runs[0].length < 2) break; pick.push(runs[0].pop()); } for (const y of [47, 49, 51, 48]) if (pick.length < d[1] && !pick.includes(y)) pick.push(y);
  const all = [...d[0], ...pick], r = o.tall === 'tall' ? [[], all] : [all, []]; YOU_MEMO.set(key, r); return r;
}
/* how far down a row goes with that (up: below 0) */
const youDown = ([gone, more], r) => gone.filter(q => q > r).length - more.filter(q => q > r).length;
/* the arm on one side (1 right in the picture, -1 left) bent: what hung below the elbow goes out to the side, with its sleeve and its cuff. The hand comes later, with the thing in it */
function youArm(b, s) {
  const at = (d, y) => youAt(YC + s * d, y), low = [40, 41, 42].map(y => b[at(9, y)] || 's'); for (let y = 42; y <= 46; y++) for (let d = 8; d <= 12; d++) if (y < 46 || !b[at(d, 47)]) b[at(d, y)] = '';
  for (let y = 41; y <= 47; y++) for (let d = 6; d <= 12; d++) if (!b[at(d, y)] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => (y + q > 41 || d < 8) && (b[at(d + p, y + q)] || 'k') !== 'k')) b[at(d, y)] = 'k';
  low.forEach((v, i) => { for (let y = 39; y <= 41; y++) b[at(11 + i, y)] = v; b[at(11 + i, 38)] = 'k'; }); for (let d = 8; d <= 13; d++) b[at(d, 42)] = 'k';
}
/* a waist and hips: how much narrower (or wider, below 0) each row of the body is on both sides. The arms stay where they are: there is air between them and a narrow waist, and the chest stands a little before them */
const YOU_LINE = {waist:{39:1, 40:2, 41:2, 42:2, 43:1, 46:-1, 47:-1}, curvy:{35:-1, 36:-1, 37:-1, 38:-1, 40:2, 41:2, 42:2, 43:1, 46:-1, 47:-1, 48:-1, 49:-1}};
function youWaist(b, o) {
  const l = YOU_LINE[o.fig]; if (!l || o.tall === 'child') return;
  for (const s of [1, -1]) { for (const r of Object.keys(l)) { const w = l[r], at = d => youAt(YC + s * d, +r); if (w > 0) { if (b[at(7)] !== 'k') continue; for (let d = 8 - w; d < 7; d++) b[at(d)] = ''; b[at(7 - w)] = 'k'; if (!b[at(8)]) b[at(7)] = ''; continue; } let e = +r < 45 ? 7 : 0; while (+r > 45 && e < 12 && b[at(e + 1)]) e++; if (e !== (+r < 45 ? 7 : 6) || b[at(e)] !== 'k') continue; b[at(e)] = b[at(e - 1)]; b[at(e + 1)] = 'k'; }
    if (l[38]) for (const d of [6, 7, 8]) b[youAt(YC + s * d, 39)] = 'k'; }
}
/* body, clothes and arms on a sheet of their own. arms: how the right and the left one hold something */
function youBody(o, back, arms) {
  const b = youSheet(), P = k => youPart(k, o[k]), X = k => P(k)[5] || {}, L = k => { const p = P(k); youLay(b, !back ? p[3] : p[4] === '=' || !p[4] ? p[3] : p[4]); }, bare = X('top').bare, over = X('bottom').over && !bare;
  if (bare || X('bottom').over) youLay(b, YOU_BODY.legs); else L('bottom'); L('shoes'); L('top'); if (over) L('bottom'); if (over && !back && X('top').over) L('top');
  const dot = (x, y) => { b[youAt(back ? YW - 1 - x : x, y)] = 'u'; }, s = String(o.num || '').replace(/\D/g, '').slice(0, 2); if (X('top').num && s) { let x = YC - ((4 * s.length - 1) >> 1); for (const ch of s) { for (let i = 0; i < 15; i++) if (YOU_NUM[+ch][i] === '1') dot(x + i % 3, 38 + Math.floor(i / 3)); x += 4; } }
  if (!back && X('top').pic && PXP[o.pic]) { const r = PXP[o.pic][2].split(':')[1].split('/').filter(q => /1/.test(q)), x = YC - (r[0].length >> 1), y = 35 + ((10 - r.length) >> 1); r.forEach((q, j) => [...q].forEach((v, i) => { if (v === '1' && b[youAt(x + i, y + j)] === 't') dot(x + i, y + j); })); }
  arms.forEach((a, i) => { if (a === 'grip' || a === 'palm') youArm(b, i ? -1 : 1); }); youWaist(b, o); return b;
}
/* a hat sits lower on a head without hair: [its drawing, how many rows lower] */
function youHat(o, s) { const c = youCells(youPart('hair', o.hair)[3] || '0,0;.'), m = youMore('hat', o.hat); if (!s || c.v.some((v, i) => c.y[i] < 19 && Math.abs(c.x[i] - YC) < 4)) return [s, 0]; return m.bald ? [m.bald, 0] : [s, Math.max(0, 20 - Math.max(...youCells(s).y))]; }
/* ears and horns: beside the head, or standing on what is highest there, hair or hat; every side for itself */
function youHead(g, o, back) {
  for (const k of ['ears', 'horn']) { if (o[k] === 'none') continue; const p = youPart(k, o[k]), X = p[5] || {}, s = back && p[4] !== '=' ? p[4] : p[3]; if (X.side) { if (o.hair !== 'scarf' && !youMore('hat', o.hat).hood) youLay(g, s); continue; }
    for (const m of X.mid ? [0] : [1, -1]) { const x = YC + (X.top - YC) * (m || 1); let y = -YT; while (y < 33 && !g[youAt(x, y)]) y++; youLay(g, s, {dy:y, side:m}); } }
}
/* the letters of a person on the sheet, front or back; the back as if one looked through the front */
function youGrid(o, back) {
  const P = k => youPart(k, o[k]), X = k => P(k)[5] || {}, turn = p => !back ? p[3] : p[4] === '=' || !p[4] ? p[3] : p[4], H = P('hair'), hair = back && H[4] !== '=' ? H[4] : H[3], [hat, sit] = youHat(o, turn(P('hat'))), from = o.hair !== 'none' && X('hat').crop !== undefined ? X('hat').crop + sit : undefined, under = X('hair').under, win = !X('hat').win ? undefined : back ? [1, 1, 0, 0] : X('hat').win.split(',').map(Number);
  const two = o.front !== 'none' && !YOU_NECK.includes(o.front), how = k => two || o[k] === 'none' ? '' : X(k).at, body = youBody(o, back, [how('right'), how('left')]), n = {broad:1, slim:-1}[o.build] || 0; let g = youSheet(); const lay = (s, q) => youLay(g, s, q), put = () => body.forEach((v, i) => { if (v) g[i] = v; });
  if (!back) { if (under) lay(hair, {from, win}); put(); lay(YOU_BODY.head); if (under === 1) { lay(hair, {from, win}); lay(YOU_BODY.face); lay(X('hair').lock, {from, win}); } lay(P('eyes')[3], {up:X('glass').up ? 1 : 0}); lay(P('mouth')[3]); lay(P('beard')[3]); if (under !== 1) lay(hair, {from, win}); lay(P('glass')[3]); lay(hat, {dy:sit}); } else { put(); lay(YOU_BODY.head); lay(hair, {from, win}); lay(hat, {dy:sit}); } youHead(g, o, back);
  if (from > 0) for (let x = 0; x < YW; x++) if (/[^k]/.test(g[youAt(x, from)] || 'k') && !g[youAt(x, from - 1)]) g[youAt(x, from)] = 'k';      // wide hair beside a hat gets a line where it was cut
  youClose(g); youJoin(g); const rows = youRows(o); g = youLine(youShape(g, n, rows)); const hand = youDown(rows, 41), neck = youDown(rows, 33), wing = X('back'), behind = k => { if (o[k] === 'none') return; const dy = k === 'tail' ? youDown(rows, 46) : neck; lay(back ? turn(P(k)) : P(k)[3], back ? {dy, mask:above} : {dy, gap:true}); };
  /* seen from behind, a cape and wings lie over the body and under the hair: what belongs to the head stays free */
  let above = null; if (back && (o.back !== 'none' || o.tail !== 'none')) { const m = youSheet(); youLay(m, YOU_BODY.head); youLay(m, hair, {from, win}); youLay(m, hat, {dy:sit}); youHead(m, o, back); above = youShape(m, n, rows); } if (!back && wing.lap) lay(wing.lap, {dy:neck, hair:1});
  /* what they hold, wear around the neck or have at their feet. An animal goes to the side where the hand is free */
  if (o.front !== 'none') { if (two) lay(P('front')[3], {dy:hand, wide:n, gap:back}); else { if (!back) lay(P('front')[3], {dy:neck}); else if (P('front')[4]) lay(turn(P('front')), {dy:neck}); } }
  for (const [k, s] of [['right', 1], ['left', -1]]) if (how(k)) { const x = X(k), q = {flip:s < 0, dx:s * n}, thing = () => lay(turn(P(k)), Object.assign({dy:x.ground ? 0 : x.at === 'hang' ? youDown(rows, 45) : hand, gap:back}, q)), fist = () => { if (x.at !== 'hang') lay(YOU_BODY[x.at], Object.assign({dy:hand}, q)); }; if (x.at === 'palm' && !back) { fist(); thing(); } else { thing(); fist(); } }
  if (back) { behind('tail'); behind('back'); } if (o.pet !== 'none') { const flip = !!how('right') && !how('left'); lay(turn(P('pet')), {flip, dx:youPet(o, back ? youGrid(Object.assign({}, o, {pet:'none', back:'none', tail:'none'})) : g, flip)}); }
  if (!back) { behind('back'); behind('tail'); } return youLine(g);
}
/* a coloured square at the edge gets its black line */
function youLine(g) { const l = []; g.forEach((v, i) => { if (v && v !== 'k') { const x = i % YW; for (const q of [x ? i - 1 : -1, x < YW - 1 ? i + 1 : -1, i - YW, i + YW]) if (q >= 0 && q < g.length && !g[q]) l.push(q); } }); for (const q of l) g[q] = 'k'; return g; }
/* what a hat cut off (the end of a ponytail) moves towards the head until it touches it again */
function youJoin(g) {
  const seen = new Uint8Array(g.length), all = []; for (let i = 0; i < g.length; i++) { if (!g[i] || seen[i]) continue; const st = [i], l = []; seen[i] = 1; while (st.length) { const j = st.pop(), x = j % YW; l.push(j); for (const q of [x ? j - 1 : -1, x < YW - 1 ? j + 1 : -1, j - YW, j + YW]) if (q >= 0 && q < g.length && g[q] && !seen[q]) { seen[q] = 1; st.push(q); } } all.push(l); }
  if (all.length < 2) return; all.sort((p, q) => q.length - p.length); for (const l of all.slice(1)) { const v = l.map(i => g[i]), s = l.reduce((t, i) => t + i % YW, 0) / l.length > YC ? -1 : 1; for (const i of l) g[i] = ''; for (let d = 0; d < 12; d++) if (l.filter(i => g[i + s * d]).length > 1 || d === 11) { l.forEach((i, n) => { if (!g[i + s * d]) g[i + s * d] = v[n]; }); break; } }
}
/* how far the animal moves so that it stands close to the person: their outlines share at least two squares, and both print as one piece */
function youPet(o, g, flip) { const c = youCells(youPart('pet', o.pet)[3]), s = flip ? -1 : 1; for (let d = 6; d > -14; d--) { let n = 0; for (let i = 0; i < c.v.length; i++) { const x = (flip ? YW - 1 - c.x[i] : c.x[i]) + s * d; if (x < 0 || x >= YW) n = -999; else if (g[youAt(x, c.y[i])]) n++; } if (n > 1) return s * d; } return 0; }
/* small gaps that are closed in on all sides, before anything is held: beside the neck, between strands of hair. They take the colour around them; an opening of the figure stays open */
function youClose(g) {
  const seen = new Uint8Array(g.length), go = (i, f) => { const st = [i], all = []; seen[i] = 1; while (st.length) { const j = st.pop(), x = j % YW; all.push(j); for (const q of [x ? j - 1 : -1, x < YW - 1 ? j + 1 : -1, j - YW, j + YW]) if (q >= 0 && q < g.length && !g[q] && !seen[q]) { seen[q] = 1; st.push(q); } } return all; }; go(0);
  for (let i = 0; i < (33 + YT) * YW; i++) if (!g[i] && !seen[i]) { const l = go(i), n = {}; for (const j of l) for (const q of [j - 1, j + 1, j - YW, j + YW, j - 2, j + 2]) if (g[q] && g[q] !== 'k') n[g[q]] = (n[g[q]] || 0) + 1; const v = n.h ? 'h' : n.s ? 's' : 'k'; for (const j of l) g[j] = v; }
}
/* broad or slim: a column more or fewer on each side of the body; a child has fewer rows in body and legs, somebody tall has more */
function youShape(g, n, rows) {
  if (n) { const o = youSheet(); for (let y = -YT; y < YH - YT; y++) for (let x = 0; x < YW; x++) { const v = g[youAt(x, y)], d = x - YC, a = Math.abs(d), X = y >= 33 && a >= 5 ? x + n * Math.sign(d) : x; if (!v || y >= 33 && n < 0 && a === 4) continue; if (X >= 0 && X < YW) o[youAt(X, y)] = v; if (y >= 33 && n > 0 && a === 5) o[youAt(x, y)] = v; } g = o; }
  const [gone, more] = rows, o = youSheet(); if (!gone.length && !more.length) return g; for (let y = -YT; y < YH - YT; y++) { if (gone.includes(y)) continue; const to = y + youDown(rows, y); for (let x = 0; x < YW; x++) { const v = g[youAt(x, y)]; if (!v) continue; if (to >= -YT) o[youAt(x, to)] = v; if (more.includes(y) && to > -YT) o[youAt(x, to - 1)] = v; } } return o;
}
const youRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), youFar = (a, b) => { const p = youRgb(a), q = youRgb(b), m = (p[0] + q[0]) / 510, d = p.map((v, i) => (v - q[i]) / 255); return Math.sqrt((2 + m) * d[0] * d[0] + 4 * d[1] * d[1] + (3 - m) * d[2] * d[2]) / 3; };
/* letter -> colour, joined until one print can hold them: at most four and black. Skin and hair go last, and a pattern does not melt into its shirt */
/* how far two colours are apart to the eye: lightness counts less than the hue, and something grey does not become something bright */
const youLab = h => { const [r, g, b] = youRgb(h).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }), l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), t = Math.cbrt(0.0883 * r + 0.2817 * g + 0.6299 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * t, 1.978 * l - 2.4286 * m + 0.4506 * t, 0.026 * l + 0.7828 * m - 0.8087 * t]; };
const youMix = (a, b) => { const p = youLab(a), q = youLab(b), d = Math.hypot(0.9 * (p[0] - q[0]), 2.2 * (p[1] - q[1]), 2.2 * (p[2] - q[2])); return d * (Math.hypot(p[1], p[2]) < 0.03 && Math.hypot(q[1], q[2]) > 0.05 ? 1.8 : 1); };
/* a stand prints with the spools that are in its printer (ink: their colours without #, dots between them; black is always there). Everything chosen goes to the closest of them, and what lies side by side stays apart */
const youOnly = o => o.ink ? o.ink.split('.').map(h => '#' + h) : null, youInk = s => /^[0-9a-f]{6}(\.[0-9a-f]{6}){0,11}$/i.test(s || '') ? s.toLowerCase() : '';
function youNear(h, l, not) { let best = '', d = 99; for (const q of l) { if (not && not.includes(q)) continue; const e = q === h ? 0 : youMix(h, q) * (q === '#000000' ? 1.6 : 1); if (e < d) { d = e; best = q; } } return best || youNear(h, l); }
function youSnap(o) { const l = youOnly(o); if (!l) return o; const c = o.c, k = l.concat('#000000'), put = (n, from, not) => { if (c[n] && !from.includes(c[n])) c[n] = youNear(c[n], from, not); }; if (o.k) { put('a', l); put('b', k, [c.a]); put('d', k, [c.a, c.b]); put('e', k, [c.a]); put('f', k, [c.a]); put('c', l, [c.a]); put('o', k, [c.a]); put('u', l); put('x', l, [c.a]); put('v', l); return o; } if (!l.includes(c.s)) { const far = q => 3 * Math.min(...YOU_SKIN.map(h => youMix(h, q))) + youMix(c.s, q); c.s = l.slice().sort((p, q) => far(p) - far(q))[0]; } put('h', k, [c.s]); put('t', l, [c.s]); put('u', l, [c.t]); put('b', k, [c.s]); put('p', k); put('x', l, [c.t]); put('v', k); return o; }
function youInks(o, g, max = 4, back = null) {
  const hue = Object.assign({}, YOU_HUE, o.c), only = youOnly(o); if (only) for (const l of Object.keys(hue)) if (l !== 'k' && hue[l]) hue[l] = youNear(hue[l].toLowerCase(), only.concat('#000000')); const n = {}, near = {}, keep = {s:9, h:8, t:3, b:1.3, u:2.2, p:3, w:1.7, y:3, r:5, z:1.8, e:2.5, o:3, v:4, x:4}, size = l => 'th'.includes(l) ? Math.max(n[l], Math.min(70, wide[l] || 0)) : 'yoezxvp'.includes(l) && n[l] > 14 ? Math.max(n[l], 70) : n[l], wide = {}; if (back) for (const l of back) if (l) wide[l] = (wide[l] || 0) + 1; for (let i = 0; i < g.length; i++) { const l = g[i]; if (!l || l === 'k') continue; n[l] = (n[l] || 0) + 1; for (const j of [i + 1, i + YW]) { const q = g[j]; if (q && q !== 'k' && q !== l) { near[l + q] = (near[l + q] || 0) + 1; near[q + l] = (near[q + l] || 0) + 1; } } }
  const ink = {k:hue.k}, L = Object.keys(n); for (const l of L) ink[l] = hue[l].toLowerCase(); if (new Set(L.map(l => ink[l])).size > max) for (const l of L) if (l !== 's' && youFar(ink[l], hue.k) < 0.13) ink[l] = hue.k; for (;;) {
    const set = [...new Set(L.map(l => ink[l]))].filter(h => h !== hue.k); if (set.length <= max) return ink; let best = null; for (const a of set) { const A = L.filter(l => ink[l] === a), many = A.reduce((s, l) => s + n[l], 0), w = A.reduce((s, l) => s + size(l) * (keep[l] || 1), 0) / many; for (const b of [...set, hue.k]) { if (a === b) continue; const B = L.filter(l => ink[l] === b), by = A.reduce((s, l) => s + B.reduce((t, q) => t + (near[l + q] || 0), 0), 0), cost = many * w * Math.pow(youMix(a, b), 1.4) * (1 + 3 * Math.min(1, by / many)) * (b === hue.k ? 1.9 : 1) * (b === ink.s && A.every(l => 'mnwryezou'.includes(l)) ? 2.2 : 1) * (A.includes('h') && B.includes('s') || A.includes('s') && B.includes('h') ? 7 : 1) * (many > 4 ? 1 : by ? 0.01 / by : 9); if (!best || cost < best.cost) best = {cost, a, b}; } }
    for (const l of L) if (ink[l] === best.a) ink[l] = best.b;
  }
}
/* the person as pixels: {w, h, a, b (as seen from behind), pal}, both cut to the same frame */
function youFace(o) {
  const F = youGrid(o), B = youGrid(o, true); let x0 = YW, x1 = 0, y0 = YH, y1 = 0; F.forEach((l, i) => { if (!l) return; const x = i % YW, y = (i - x) / YW; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); const w = x1 - x0 + 1, h = y1 - y0 + 1, both = F.map((l, i) => l && B[i] || ''), ink = youInks(o, F, 4, both), more = youInks(o, both.map((l, i) => l || F[i])), pal = ['#000000'], a = new Uint8Array(w * h), b = new Uint8Array(w * h), no = l => { const c = ink[l] || more[l] || '#000000'; let i = pal.indexOf(c); if (i < 0) i = pal.length < 5 ? pal.push(c) - 1 : pal.reduce((p, q, j) => youFar(q, c) < youFar(pal[p], c) ? j : p, 0); return i + 1; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const l = F[(y + y0) * YW + x + x0]; if (l) a[y * w + x] = no(l); } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x]) b[y * w + w - 1 - x] = no(both[(y + y0) * YW + x + x0] || 'k'); return {w, h, a, b, pal, x:x0, y:y0 - YT};
}
/* does this piece have that colour in it */
const youHas = (k, id, l) => { const p = youPart(k, id), m = p[5] || {}; return [p[3], p[4], m.lap].some(s => s && s.includes(l)); };
/* a piece put on: with the colour that suits it, unless its colour was chosen by hand (own: the letters of those) */
function youPut(o, k, id, own) { o[k] = id; const h = youMore(k, id).hue; if (h && !(own && own.has(h[0]))) o.c[h[0]] = h.slice(1); return o; }
/* whole costumes: what they put on; everything else of a costume comes off. Hair, face, beard, height and build stay as they are */
const YOU_SET = [
  ['wizard', 'Wizard', 'Büyücü', {hat:'wizard', top:'robe', right:'staff'}, {t:'#27386b', u:'#27386b'}],
  ['witch', 'Witch', 'Cadı', {hat:'witch', top:'maid', right:'broom', pet:'cat'}, {t:'#161616', u:'#7a3e8e', p:'#1d1713'}],
  ['elf', 'Elf', 'Elf', {ears:'elf', hat:'laurel', top:'tunic', back:'cape', shoes:'boots'}, {t:'#3f7d3a', u:'#d9c7a0', b:'#8b5a33', x:'#3f7d3a'}],
  ['ranger', 'Forest ranger', 'Orman kolcusu', {hat:'hood', top:'tunic', back:'cape', right:'lantern'}, {t:'#8b5a33', u:'#3f7d3a', b:'#4a4a52', x:'#3f7d3a'}],
  ['knight', 'Knight', 'Şövalye', {hat:'knight', top:'tabard', pic:'dragon', right:'shield'}, {t:'#b8262e', u:'#e8b422', b:'#9a9aa0'}],
  ['king', 'Royal', 'Kraliyet', {hat:'crown', top:'robe', back:'royal'}, {t:'#b8262e', u:'#e8b422', x:'#b8262e'}],
  ['ball', 'At the ball', 'Baloda', {hat:'tiara', top:'ball', right:'fan'}, {t:'#7a3e8e', u:'#e8b422'}],
  ['pirate', 'Pirate', 'Korsan', {hat:'pirate', glass:'patch', top:'pirate', pet:'chest'}, {t:'#b8262e', u:'#161616', b:'#161616'}],
  ['jester', 'Jester', 'Soytarı', {hat:'jester', top:'jester'}, {t:'#7a3e8e', u:'#e8b422', b:'#7a3e8e'}],
  ['fairy', 'Fairy', 'Peri', {hat:'flowers', top:'dress', back:'fairy', right:'wand'}, {t:'#e08ca8', u:'#e08ca8', x:'#2b8c8c'}],
  ['angel', 'Angel', 'Melek', {horn:'halo', top:'gown', back:'angel'}, {t:'#f2f2ee', v:'#e8b422'}],
  ['devil', 'Little devil', 'Küçük şeytan', {horn:'imp', top:'jacket', back:'dragon', tail:'imp'}, {t:'#b8262e', u:'#4a4a52', b:'#4a4a52', v:'#b8262e', x:'#b8262e'}],
  ['dragon', 'Dragon', 'Ejderha', {horn:'dragon', top:'long', back:'dragon', tail:'dragon', front:'egg'}, {t:'#3f7d3a', b:'#3f7d3a', v:'#3f7d3a', x:'#b8262e'}],
  ['fox', 'Fox', 'Tilki', {ears:'fox', top:'kimono', tail:'fox'}, {t:'#e07a2f', u:'#f2f2ee', v:'#e07a2f'}],
  ['cat', 'Cat', 'Kedi', {ears:'cat', top:'hood', tail:'cat'}, {t:'#4a4a52', u:'#e08ca8', b:'#4a4a52', v:'#4a4a52'}],
  ['rabbit', 'Rabbit', 'Tavşan', {ears:'bunny', top:'suit', right:'potion'}, {t:'#7a3e8e', u:'#e8b422', b:'#7a3e8e', v:'#f2f2ee', x:'#7a3e8e'}],
  ['unicorn', 'Unicorn', 'Tek boynuz', {horn:'uni', top:'dress', tail:'pony'}, {t:'#f2f2ee', v:'#e08ca8'}],
  ['deer', 'Spirit of the forest', 'Orman ruhu', {horn:'antler', hat:'flowers', top:'gown', back:'cape', pet:'rabbit'}, {t:'#3f7d3a', u:'#e08ca8', x:'#8b5a33', p:'#f2f2ee'}],
  ['monk', 'Monk', 'Keşiş', {top:'monk', front:'tome'}, {t:'#f2f2ee', x:'#8b5a33'}],
  ['bard', 'Bard', 'Ozan', {hat:'ranger', top:'tunic', front:'guitar'}, {t:'#7a3e8e', u:'#3f7d3a', b:'#7a3e8e'}],
  ['alchemist', 'Alchemist', 'Simyacı', {hat:'goggles', top:'apron', right:'potion', pet:'cauldron'}, {t:'#2f6fb0', u:'#8b5a33', b:'#4a4a52', x:'#3f7d3a'}],
  ['explorer', 'Adventurer', 'Maceracı', {hat:'bandana', top:'tunic', back:'pack', right:'torch'}, {t:'#2b8c8c', u:'#b8262e', b:'#8b5a33'}],
  ['viking', 'Seafarer of the north', 'Kuzey denizcisi', {hat:'viking', top:'tunic', back:'cape', right:'mug'}, {t:'#2f6fb0', u:'#d9c7a0', b:'#8b5a33', x:'#8b5a33'}],
  ['meddah', 'Storyteller of old', 'Meddah', {hat:'kavuk', top:'coat', right:'fan'}, {t:'#e8b422', u:'#b8262e', b:'#27386b'}]];
const YOU_BARE = {hat:'none', ears:'none', horn:'none', back:'none', tail:'none', right:'none', left:'none', front:'none', pet:'none', pic:'none', glass:'none', bottom:'long', shoes:'black'};
/* one of them put on, or (none) everyday clothes again */
function youDress(o, id) { const s = YOU_SET.find(p => p[0] === id), was = YOU_SET.find(p => p[0] === o.set); o.set = s ? id : 'none'; if (!s && !was) return o; Object.assign(o, YOU_BARE, {glass:(s && s[3].glass) || (o.glass === 'patch' ? 'none' : o.glass)}, s ? s[3] : {top:'tee'}); Object.assign(o.c, s ? s[4] : {t:YOU_CLOTH[5], u:YOU_CLOTH[11], b:YOU_CLOTH[13]}); return o; }
/* chance: everyday clothes most of the time, a whole costume now and then */
function youRoll(o) { const r = l => l[Math.floor(Math.random() * l.length)], id = (k, p = 1) => Math.random() < p ? r(YOU_ART[YOU_KIND[k]].filter(e => !(e[5] && e[5].cos)))[0] : 'none', q = YOU_0(), two = r(YOU_CLOTH); Object.assign(q, {ink:o && o.ink || '', name:o && o.name || '', num:String(1 + Math.floor(Math.random() * 99)), size:o && o.size || 'desk', hair:id('hair'), beard:id('beard', 0.25), glass:id('glass', 0.4), hat:id('hat', 0.3), eyes:id('eyes'), mouth:id('mouth'), top:id('top'), bottom:id('bottom'), shoes:id('shoes'), build:r(['mid', 'mid', 'slim', 'broad']), tall:r(['adult', 'adult', 'adult', 'tall', 'small', 'child'])}); if (q.tall !== 'child') q.fig = r(['straight', 'straight', 'straight', 'waist', 'curvy']); if (youMore('top', q.top).pic && Math.random() < 0.6) q.pic = r(YOU_PIC); if (q.tall === 'child' || q.fig !== 'straight') q.beard = 'none'; if (['lash'].includes(q.eyes)) q.beard = 'none'; const w = Math.random(); if (w < 0.25) q.front = id('front'); else if (w < 0.8) { q.right = id('right'); if (w < 0.4) q.left = id('left'); } if (Math.random() < 0.2) q.pet = r(['cat', 'dog']); Object.assign(q.c, {s:r(YOU_SKIN), h:r(YOU_HAIR.slice(0, 9)), t:r(YOU_CLOTH), u:two, b:r(YOU_CLOTH), p:r(YOU_FUR), x:r(YOU_CLOTH)}); for (const [k, l] of [['t', YOU_CLOTH], ['b', YOU_CLOTH], ['h', YOU_HAIR.slice(0, 9)]]) for (let i = 0; i < 40 && youFar(q.c[k], q.c.s) < 0.25; i++) q.c[k] = r(l);      /* clothes and hair stand out from the skin */ while (youFar(q.c.t, q.c.u) < 0.25) q.c.u = r(YOU_CLOTH); if (Math.random() < 0.4) { q.glass = 'none'; youDress(q, r(YOU_SET)[0]); } return youSnap(q); }
/* what came through a link: only what we know */
function youClean(v) { const o = YOU_0(), hex = h => /^#[0-9a-f]{6}$/i.test(h || '') ? h.toLowerCase() : ''; if (!v || typeof v !== 'object') return o; for (const k of Object.keys(YOU_KIND)) if (YOU_ART[YOU_KIND[k]].some(p => p[0] === v[k])) o[k] = v[k]; if (YOU_WAS[v.top]) { o.top = 'tee'; o.pic = YOU_WAS[v.top]; } if (YOU_PIC.includes(v.pic)) o.pic = v.pic; if (YOU_SET.some(s => s[0] === v.set)) o.set = v.set; if (YOU_FIG.includes(v.fig)) o.fig = v.fig; if (YOU_BUILD.includes(v.build)) o.build = v.build; if (YOU_TALL.includes(v.tall)) o.tall = v.tall; if (YOU_SIZE[v.size]) o.size = v.size; o.ink = youInk(v.ink); o.num = String(v.num || '').replace(/\D/g, '').slice(0, 2); o.name = String(v.name || '').replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 24); for (const k of Object.keys(o.c)) if (v.c && hex(v.c[k])) o.c[k] = hex(v.c[k]); return o; }
/* end of the shared part */
