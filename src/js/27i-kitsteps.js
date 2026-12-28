/* ================= building steps: every step of a kit as a picture, on the screen and as a leaflet to print =================
   The order comes from vxSteps. In a picture the parts that are there already are pale, the new one stands off a little on the side it comes from */
const VX_OFF = 8, VX_VIEW = {az:32, el:30}, VX_WORD = {'0,0,1':'Put it on from above.', '0,0,-1':'Put it on from below.', '0,-1,0':'Push it on from the front.', '0,1,0':'Push it on from behind.', '-1,0,0':'Push it on from the left.', '1,0,0':'Push it on from the right.'};
/* parts as a lattice of half pixels. list: [{i: number of the part, off: how far away it stands, pale}], code(letter, pale): number of its colour */
function vxScene(k, list, code) {
  const v = vxMake(k), K = vxKit(k), P = [], stand = new Map(list.map(q => [q.i, q.off.join()])), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const {i, off, pale} of list) {
    const q = K[i], p = q.p, n = VX_AXIS[p.d], T = p.t * 2, s = p.d === 'F' || p.d === 'L', side = [0, 1, 2].filter(j => j !== n);
    const put = (o, e, c, pr) => { const no = code(c, pale), h = o.map(c => c * 2); h[n] = s ? h[n] + e : h[n] + 1 - e; for (let j = 0; j < 4; j++) { const g = h.map((c, a) => c + off[a] * 2); g[side[0]] += j & 1; g[side[1]] += j >> 1; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], g[a]); hi[a] = Math.max(hi[a], g[a] + 1); } P.push(g[0], g[1], g[2], no, pr); } };
    for (let r = 0; r < p.h; r++) for (let u = 0; u < p.w; u++) { const j = r * p.w + u; if (!q.m[j]) continue; const o = VX_AT[p.d](p, u, r, 0); for (let e = 0; e < T; e++) { if (v.own[v.at(...VX_AT[p.d](p, u, r, e >> 1))] !== i) continue; let c = p.c; if (e === 0) c = q.art[j]; else if (e === T - 1 && q.back) c = q.back[j]; else if (p.band && n === 2 && T - e <= p.band * 2) c = 'k'; if ((e === 0 || e === T - 1 && q.back) && (c === 'k' || c === '.')) continue; put(o, e, c, 1); } }
    for (const [u, r, w, , b] of q.pegs) if (stand.get(b) !== off.join()) for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) for (const e of [-1, -2]) put(VX_AT[p.d](p, u + x, r + y, 0), e, p.c, 2);      // pegs that wait for the next part
  }
  const [W, D, H] = hi.map((c, a) => Math.max(1, c - lo[a])), L = new Uint8Array(W * D * H), pr = new Uint8Array(L.length); for (let a = 0; a < P.length; a += 5) { const i = ((P[a + 2] - lo[2]) * D + P[a + 1] - lo[1]) * W + P[a] - lo[0]; if (pr[i] < P[a + 4]) { pr[i] = P[a + 4]; L[i] = P[a + 3]; } } return {W, D, H, L};
}
/* how large a lattice is on a picture, in half pixels */
function vxSpan(m, o) { const az = o.az * Math.PI / 180, el = o.el * Math.PI / 180, ca = Math.abs(Math.cos(az)), sa = Math.abs(Math.sin(az)), se = Math.sin(el), ce = Math.cos(el); return [m.W * ca + m.D * sa, (m.W * sa + m.D * ca) * se + m.H * 0.945 * ce]; }
/* the steps as they are shown: the first part and the one that joins it are one step. {on, fresh: parts of on that are new, add, d, no: the number of the step}; part[i]: the step a part is needed for */
function vxBook(k) {
  const v = vxMake(k); if (v.book) return v.book; const out = [], wait = new Set(), part = []; for (const s of vxSteps(k)) { if (!s.on.length) { s.add.forEach(i => wait.add(i)); continue; } const fresh = s.on.filter(i => wait.has(i)); fresh.forEach(i => wait.delete(i)); const no = out.length + 1; for (const i of [...fresh, ...s.add]) { wait.delete(i); if (!part[i]) part[i] = no; } out.push({on:s.on, fresh, add:s.add, d:s.d, no}); }
  for (const i of wait) { out.push({on:[], fresh:[], add:[i], d:null, no:out.length + 1}); part[i] = out.length; } return v.book = Object.assign(out, {part});
}
/* the pictures of all steps, w x h pixels each, at nearly the same scale; hx(letter) gives the colour */
function vxStepPics(k, hx, w, h, paper = '#EFEBE1') {
  const L = vxLetters(k), cols = [[0, 0, 0], ...L.map(l => rgbOf(hx(l))), ...L.map(l => rgbOf(mixHex(hx(l), paper, 0.62)))], code = (l, pale) => { const i = Math.max(0, L.indexOf(l)); return i + 1 + (pale ? L.length : 0); }, none = [0, 0, 0];
  const l = vxBook(k).map(s => { const o = s.d && s.d[1] > 0 ? {az:148, el:30} : VX_VIEW; return {s, o, m:vxScene(k, [...s.on.map(i => ({i, off:none, pale:!s.fresh.includes(i)})), ...s.add.map(i => ({i, off:s.d ? s.d.map(c => c * VX_OFF) : none}))], code)}; }), K = Math.min(...l.map(({m, o}) => { const [a, b] = vxSpan(m, o); return Math.min((w - 6) / a, (h - 6) / b); })); return l.map(({s, o, m}) => { const [a, b] = vxSpan(m, o); return {s, c:vxPicture(m, cols, Object.assign({w, h, k:Math.min((w - 6) / a, (h - 6) / b, K * 1.7)}, o))}; });      // small beginnings are shown a little larger
}
/* the card, or the loose parts, with the number of the step on every part. z: pixels for one printed pixel */
function vxCardPic(k, hx, name, loose, z = 6) {
  const c = vxCard(k, name, loose), o = document.createElement('canvas'); o.width = c.W * z; o.height = c.H * z; const x = o.getContext('2d'), book = vxBook(k); c.f.forEach((l, i) => { if (l === '.') return; x.fillStyle = !c.frame[i] || c.txt[i] ? hx(l) : l === 'k' ? '#3a3531' : mixHex(hx(l), '#000000', 0.22); x.fillRect(i % c.W * z, Math.floor(i / c.W) * z, z, z); });
  for (const t of c.place) { const small = Math.min(t.w, t.h) < 9, r = z * 3.1, X = small ? (t.x + t.w) * z : (t.x + t.w / 2) * z, Y = small ? (t.y) * z + r * 0.3 : (t.y + t.h / 2) * z; x.beginPath(); x.arc(Math.min(o.width - r - 1, X), Math.max(r + 1, Y), r, 0, 7); x.fillStyle = '#F4ECD2'; x.fill(); x.lineWidth = z * 0.45; x.strokeStyle = '#15100D'; x.stroke(); x.fillStyle = '#15100D'; x.textAlign = 'center'; x.font = `600 ${z * 4}px "IBM Plex Mono",monospace`; x.fillText(String(book.part[t.q.i]), Math.min(o.width - r - 1, X), Math.max(r + 1, Y) + z * 1.4); } return o;
}

/* ---- the leaflet: kits one below the other on pages. items: [{k, name, cols, loose, q}]; sizes in mm ---- */
const VXL = {m:9, card:58, cell:31, row:33};
const vxHue = cols => l => (cols && cols[l] || (SCEN_C[l] || SCEN_C.k)[1]).toLowerCase();
function vxLeafPlan(items, PW, PH, head) {
  const pages = [], W = PW - 2 * VXL.m, across = Math.max(1, Math.floor((W - VXL.card - 6) / VXL.cell)); let p = null, y = 0; for (const it of items) { const c = vxCard(it.k, it.loose ? '' : it.name, it.loose), n = vxBook(it.k).length, ch = Math.min(50, VXL.card * c.H / c.W), rows = Math.ceil(n / across), h = 11 + Math.max(ch + 2, rows * VXL.row) + 4; if (!p || y + h > PH - VXL.m - 5) { p = {l:[], first:!pages.length}; pages.push(p); y = VXL.m + (p.first ? head : 0); } p.l.push({it, y, h, across, ch}); y += h + 4; } return pages;
}
function vxLeafPaint(cv, p, px, o) {      // o: {PW, PH, look, title, n: pages}
  const {PW, PH} = o, L = CD_LOOK[o.look], M = VXL.m, x = (cv.width = Math.round(PW * px), cv.height = Math.round(PH * px), cv.getContext('2d')); x.scale(px, px); x.fillStyle = L.bg; x.fillRect(0, 0, PW, PH); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  if (p.first && o.title) { x.fillStyle = L.ink; const [t] = cdFit(x, o.title, PW - 2 * M, 9, 'd'); x.fillText(t, M, M + 8); x.fillStyle = L.mute; cdFont(x, 3, 'b', 500); x.fillText(T('Push the parts out of the card. The numbers say in which step you need them.'), M, M + 13.6); }
  for (const {it, y, h, across, ch} of p.l) {
    const hx = vxHue(it.cols), W = PW - 2 * M; x.fillStyle = L.panel; cdRR(x, M, y, W, h, 2); x.fill(); x.fillStyle = L.ink; x.textAlign = 'left'; const [t] = cdFit(x, it.name + (it.q > 1 ? ` × ${it.q}` : ''), W - 40, 5, 'd'); x.fillText(t, M + 3, y + 7); x.fillStyle = L.mute; cdFont(x, 2.7, 'm', 500); x.textAlign = 'right'; x.fillText(T('{0} parts', vxMake(it.k).p.length), M + W - 3, y + 6.8);
    const z = Math.max(3, Math.min(14, Math.round(VXL.card * px / vxCard(it.k, it.loose ? '' : it.name, it.loose).W))), card = vxCardPic(it.k, hx, it.loose ? '' : it.name, it.loose, z), cw = Math.min(VXL.card, ch * card.width / card.height) - 3, ph = cw * card.height / card.width; x.fillStyle = L.art; cdRR(x, M + 3, y + 11, VXL.card, ph + 3, 1.4); x.fill(); x.imageSmoothingEnabled = true; x.drawImage(card, M + 3 + (VXL.card - cw) / 2, y + 12.5, cw, ph);
    const s = VXL.cell - 2, sh = VXL.row - 2, pics = vxStepPics(it.k, hx, Math.round(s * px), Math.round(sh * px), L.art); pics.forEach(({c, s:st}, i) => { const X = M + VXL.card + 6 + (i % across) * VXL.cell, Y = y + 11 + Math.floor(i / across) * VXL.row; x.fillStyle = L.art; cdRR(x, X, Y, s, sh, 1.4); x.fill(); x.drawImage(c, X, Y, s, sh); pgDot(x, X + 3.3, Y + 3.3, 2.4, '#F56425', st.no, L.art); });
  }
  x.fillStyle = L.line; cdFont(x, 3, 'd'); x.textAlign = 'right'; x.fillText('BERKAYMAKES', PW - M, PH - 5);
}
/* one kit alone as a picture, for the files of a print */
function vxLeafPic(it, px = 8) { const PW = 206, [p] = vxLeafPlan([it], PW, 900, 0), PH = p.l[0].h + 2 * VXL.m + 4, c = document.createElement('canvas'); vxLeafPaint(c, p, px, {PW, PH, look:'light', title:''}); return c; }

/* ---- the steps on the screen ---- */
async function vxStepsOpen(items, title) {
  await cdLoad(); await shareFonts(); try { await document.fonts.load('10px "IBM Plex Mono"'); } catch (e) {} const d = dlg$({title:title ? T('Building steps') + ' · ' + title : T('Building steps'), cls:'vxsteps'}), box = el$('div', 'vxs'), row = el$('div', 'two'); d.body.append(row, box); const todo = [];
  for (const it of items) { const hx = vxHue(it.cols), g = el$('section', 'vxk', `<h3>${esc(it.name)}${it.q > 1 ? ` × ${it.q}` : ''}<small>${esc(T('{0} parts', vxMake(it.k).p.length))}</small></h3>`), r = el$('div', 'vxr'); g.append(r); box.append(g); todo.push(() => { const c = vxCardPic(it.k, hx, it.loose ? '' : it.name, it.loose, 6), f = el$('figure', 'vxc'); c.setAttribute('aria-label', T('The parts, with the number of their step')); f.append(c); r.append(f); for (const {c:p, s} of vxStepPics(it.k, hx, 320, 330)) { const f = el$('figure', '', `<b>${s.no}</b>`), t = el$('figcaption', '', esc(s.d ? T(VX_WORD[s.d.join()]) : '')); f.append(p, t); r.append(f); } }); }
  const run = () => { const f = todo.shift(); if (!f || !box.isConnected) return; f(); setTimeout(run, 10); }; run();
  const list = o => ({list:o}), keep = v => { cdKeep(); return v; }; row.append(shField('Paper', 'text', CD.paper, v => { CD.paper = v; keep(); }, list(Object.entries(CD_PAPER).map(([a, v]) => [a, v[0]]))), shField('Look', 'text', CD.look, v => { CD.look = v; keep(); }, list([['dark', 'Forge'], ['light', 'Parchment'], ['white', 'White (saves ink)']])));
  const b = d.btn('Save as PDF', 'down', async () => { const s = b.querySelector('span'), was = s.textContent; b.disabled = true; try { const [, PW, PH] = CD_PAPER[CD.paper], o = {PW, PH, look:CD.look, title:title || (items.length === 1 ? '' : T('Building steps'))}, pages = vxLeafPlan(items, PW, PH, o.title ? 18 : 0), blob = await cdMakePDF(pages, (i, n) => { s.textContent = `${i} / ${n}`; }, {w:PW, h:PH, paint:(c, p, px) => vxLeafPaint(c, p, px, o)}); await save(slug(title || items[0].name) + '_building-steps.pdf', blob, t => toast(t)); } catch (e) { console.error(e); toast(T('The PDF could not be made: ') + e.message); } finally { s.textContent = was; b.disabled = false; } }, 'primary'); return d;
}
$('vxSteps').onclick = () => { const k = vxFits(); vxStepsOpen([{k, name:S.vxN || vxName(k), cols:vxCols(), loose:+S.vxL, q:1}]); };
/* pictures for the zip of a print: the piece from both sides, and the steps of a kit */
async function vxFiles(tag, kit) { const png = async c => new Uint8Array(await (await canvasBlob(c)).arrayBuffer()), out = []; for (const [n, az] of [['front', 32], ['back', 212]]) out.push({name:`${tag}/${n}.png`, data:await png(vxLook({kit, az, el:28, k:9}))}); if (kit) { const k = vxFits(); await shareFonts(); out.push({name:`${tag}/building-steps.png`, data:await png(vxLeafPic({k, name:S.vxN || vxName(k), cols:vxCols(), loose:+S.vxL, q:1}))}); } return out; }
