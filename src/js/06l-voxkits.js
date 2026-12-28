/* ================= how a kit goes together: worked out from the pixels, which part can be pulled off in which direction ================= */
const VX_WAYS = [[0, 0, 1], [0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0], [0, 0, -1]];      // from above first, from below last
/* for every way: which parts are in the way when a part is moved along it */
function vxBlocks(k) {
  const v = vxMake(k); if (v.block) return v.block; const K = vxKit(k), n = v.p.length, dim = [v.W, v.D, v.H], own = new Int16Array(v.own.length).fill(-1); for (const q of K) for (let i = 0; i < q.m.length; i++) if (q.m[i]) for (let d = 0; d < q.p.t; d++) { const a = v.at(...VX_AT[q.p.d](q.p, i % q.p.w, Math.floor(i / q.p.w), d)); if (v.own[a] === q.i) own[a] = q.i; }
  const out = VX_WAYS.map(() => Array.from({length:n}, () => new Set())), way = (a, s) => VX_WAYS.findIndex(w => w[a] === s);
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, up = out[way(a, 1)], down = out[way(a, -1)]; for (let i = 0; i < dim[b]; i++) for (let j = 0; j < dim[c]; j++) { const q = [0, 0, 0], l = []; q[b] = i; q[c] = j; for (let e = 0; e < dim[a]; e++) { q[a] = e; const o = own[v.at(...q)]; if (o >= 0 && l[l.length - 1] !== o) l.push(o); } for (let e = 0; e < l.length; e++) for (let f = e + 1; f < l.length; f++) if (l[e] !== l[f]) { up[l[e]].add(l[f]); down[l[f]].add(l[e]); } } }
  for (const A of K) for (const g of A.pegs) { const ax = VX_AXIS[A.p.d]; VX_WAYS.forEach((w, i) => { if (!w[ax]) { out[i][A.i].add(g[4]); out[i][g[4]].add(A.i); } }); }      // a peg lets go only along itself
  return v.block = out;
}
/* the steps, first to last: {add: the parts that come, on: the parts that are there already, d: the way they are pulled off again, so they come from there}. The first of every group only lies there: on is empty */
function vxSteps(k) {
  const v = vxMake(k); if (v.steps) return v.steps; const block = vxBlocks(k), bad = [], high = i => { const p = v.p[i]; return p.d === 'T' ? p.z + p.t : p.z + p.h; }, near = v.p.map(() => new Set()), N = [1, v.W, v.W * v.D]; for (let z = 0; z < v.H; z++) for (let y = 0; y < v.D; y++) for (let x = 0; x < v.W; x++) { const a = v.own[v.at(x, y, z)]; if (a < 0) continue; [x < v.W - 1, y < v.D - 1, z < v.H - 1].forEach((ok, i) => { const b = ok ? v.own[v.at(x, y, z) + N[i]] : -1; if (b >= 0 && b !== a) { near[a].add(b); near[b].add(a); } }); }
  /* what hangs together: a barrel and the keg beside it are built one after the other */
  const lumps = set => { const left = new Set(set), out = []; for (const s of set) { if (!left.has(s)) continue; const l = [s]; left.delete(s); for (const i of l) for (const j of near[i]) if (left.has(j)) { left.delete(j); l.push(j); } out.push(l.sort((a, b) => a - b)); } return out.sort((a, b) => b.length - a.length); };
  const apart = set => {
    if (set.length === 1) return [{add:set, on:[], d:null}]; const L = lumps(set); if (L.length > 1) return L.flatMap(apart); let best = null; VX_WAYS.forEach((w, wi) => { for (const j of set) { const C = new Set([j]), l = [j]; for (const i of l) for (const e of block[wi][i]) if (set.includes(e) && !C.has(e)) { C.add(e); l.push(e); } if (C.size === set.length) continue; const cost = (C.size - 1) * 100 + (lumps(set.filter(i => !C.has(i))).length - 1) * 40 + wi * 3 - high(j) * 0.2; if (!best || cost < best.cost) best = {cost, C:[...C].sort((a, b) => a - b), w}; } });
    if (!best) { bad.push(set.map(i => v.p[i].n)); return set.map((i, n) => ({add:[i], on:set.slice(0, n), d:n ? [0, 0, 1] : null})); }
    const rest = set.filter(i => !best.C.includes(i)), a = apart(rest), b = best.C.length > 1 ? apart(best.C) : []; return [...a, ...b, {add:best.C, on:rest, d:best.w}]; };
  v.steps = apart(v.p.map(p => p.i)); v.steps.bad = bad; return v.steps;
}
/* ---- pictures, in the colours of the open document. o: what vxPicture takes, and kit: put together from its parts, all: its colours even when it prints in one, hex(colour): another colour for it ---- */
function vxLook(o = {}) { const k = vxFits(), c = vxCodes(), code = {}, one = S.mono && !o.all ? monoIdx() + 1 : 0; for (const l in c) code[l] = one || c[l] + 1; return vxPicture(o.kit ? vxCells(k, code, 1) : vxSolid(k, code), [[0, 0, 0], ...S.colors.map(h => rgbOf(monoSeen(o.hex ? o.hex(h) : h)))], o); }
/* the panel in the Mini Maker: how the piece prints, the name on its card */
const vxName = k => FURN[k] ? T(FURN[k].n) : k, vxForm = () => S.kind === 'solid' ? S.vxH ? 3 : 0 : S.vxL ? 2 : 1;
function vxPanel(P) {
  const f = vxForm(), n = $('vxName'); $('tabMini').classList.add('vx'); document.querySelectorAll('#vxForm button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === f)); $('vxNameR').hidden = f !== 1; if (n !== document.activeElement) n.value = S.vxN || ''; $('vxSteps').hidden = $('vxPlayR').hidden = !f || f === 3; if ($('vxPlay') !== document.activeElement) $('vxPlay').value = vxPlay(); if ($('vxStud') !== document.activeElement) $('vxStud').value = vxStud(); $('vxEdgeR').hidden = !!S.vxO || !!S.mono || f === 3; $('vxEdge').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === (S.vxE ? 1 : 0))); const e = MODEL && MODEL.P === P ? estimate() : null, sw = e ? e.swaps : 0;
  $('vxSay').textContent = f === 1 ? T('Flat parts on a card. Push them out and press them together; no glue needed. The card also stores the parts.') : f === 2 ? T('The same parts without a card, side by side on the plate: the least filament.') : f === 3 ? T(P.hv && P.hv.pins.length ? 'Front and back lie flat on the cut and need no supports. Press them together with the small pins; a drop of glue makes it last.' : 'Front and back lie flat on the cut and need no supports. Glue them together.') + ' ' + T('It changes colour {0} times.', sw) : [T(P.pose === 'back' ? 'It prints lying on its back and needs no supports.' : P.pose === 'flip' ? 'It prints upside down and needs no supports.' : 'It prints standing and needs no supports.'), P.brim ? T('The print file gives it a brim of {0} mm to hold it on the plate. Peel it off afterwards.', P.brim) : '', sw > 60 ? T('It changes colour {0} times. In one colour, or as a kit card, it is much cheaper.', sw) : ''].filter(Boolean).join(' ');
}
/* the open piece in another form, with its colours */
function vxTurnInto(f, k = vxFits()) { const s = {mono:S.mono, monoC:S.monoC, bsMap:S.bsMap || 0}; if (f === 3) s.vxH = 1; docOpen(vxDoc(k, f === 3 ? 0 : f, {cols:vxCols(), name:S.vxN || vxName(k), s}), 'mini'); }
$('vxForm').onclick = e => { const b = e.target.closest('button'); if (b && +b.dataset.v !== vxForm()) vxTurnInto(+b.dataset.v); };
$('vxEdge').onclick = e => { const b = e.target.closest('button'); if (b && +b.dataset.v !== (S.vxE ? 1 : 0)) vxTurnInto(vxForm(), vxAs(vxFits(), !+b.dataset.v)); };
$('vxName').onchange = e => { S.vxN = e.target.value.trim().slice(0, 24); vxTurnInto(1); };
/* what a colour is on a 3D piece, and the numbers of its print */
function vxUse(i) { const c = vxCols(), h = S.colors[i].toLowerCase(), l = vxLetters(vxFits()).filter(q => (c[q] || (SCEN_C[q] || SCEN_C.k)[1]).toLowerCase() === h); if (VOX[vxFits()].own && !S.mono) return T(l.includes('k') ? 'Lines and edges' : l.length ? 'Drawn' : 'Unused'); return S.mono ? i === monoIdx() ? T('The whole print') : T('For the paint later') : l.length ? l.map(q => T((SCEN_C[q] || SCEN_C.k)[0])).join(', ') : T('Unused'); }
function vxRows(P) {
  const v = vxMake(P.vx), e = estimate(), n = v.p.length, l = [[T('Put together'), `${fx(v.W * VX)} × ${fx(v.D * VX)} × ${fx(v.H)} mm`]]; if (P.kind === 'kit') l.push([T('On the plate'), `${fx(P.figW)} × ${fx(P.figH)} × ${fx(P.ft)} mm`], [T('Parts'), String(n)], [T('Building steps'), String(vxBook(P.vx).length)], [T('Room around the tabs, per side'), `${fx(vxPlay(), 2)} mm`], [T('Room around the studs, per side'), `${fx(vxStud(), 2)} mm`]); if (P.brim) l.push([T('Brim'), `${P.brim} mm`]); l.push([T('Pixel / cell size'), `${fx(P.cell, 2)} mm`], [T('Colour changes'), String(e.swaps)]); return l;
}
$('vxPlay').onchange = e => { S.vxP = vxFitted(+e.target.value, VX_PLAY); lsSet('forge-kitfit', S.vxP); rebuild(); };
$('vxStud').onchange = e => { S.vxQ = vxFitted(+e.target.value, VX_STUD); lsSet('forge-studfit', S.vxQ); rebuild(); };
/* small cards with four different fits: the one that holds and still goes together by hand is the right one */
const KIT_TRY = [0.05, 0.1, 0.15, 0.2];
const vxTest = () => ftOpen(['kit']);
$('vxTest').onclick = vxTest;
