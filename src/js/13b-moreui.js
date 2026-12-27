/* ================= the choices for a pin, earrings, a bookmark, a cake topper, a cookie cutter, a stamp and a lamp (06u-more.js) ================= */
const MO_UI = {
  pin:[['k', 'On its back', [['bar', 'Bar pin'], ['pad', 'Round pin'], ['mag', 'Magnet']]], ['l', 'Length of the pin', [[15, '15 mm'], [20, '20 mm'], [25, '25 mm'], [30, '30 mm']], o => o.k === 'bar'], ['mag', 'Magnet', null, o => o.k === 'mag']],
  ear:[['d', 'Hole for the hook (mm)', [1, 4, 0.1]], ['p', 'A pair, one the mirror of the other', [1, 2]]],
  mark:[['l', 'Length of the strip (mm)', [50, 180, 5]], ['w', 'Width of the strip (mm)', [12, 50, 1]], ['txt', 'Words on the strip'], ['ink', 'Colour of the words']],
  topper:[['txt', 'Words below the figure'], ['ink', 'Colour of the words', null, o => !!o.txt], ['n2', 'Sticks', [[1, '1'], [2, '2']]], ['l', 'Length of the stick (mm)', [40, 150, 5]]],
  cutter:[['d', 'How deep it cuts (mm)', [8, 25, 1]], ['s', 'With a stamp for the lines inside', [0, 1]]],
  stamp:[['k', 'What it prints', [['line', 'The lines'], ['col', 'What is between them']]], ['r', 'Height of the relief (mm)', [0.8, 4, 0.2]], ['s', 'With a handle', [0, 1]]],
  lamp:[['d', 'Depth of the box (mm)', [20, 60, 1]], ['p', 'Which pieces', [['all', 'Both'], ['front', 'Front'], ['box', 'Box']]]]};
const MO_NOTE = {
  pin:{bar:'The pocket on the back takes a metal bar pin of that length. Glue it in.', pad:'The pocket on the back takes the round plate of a clutch pin, 10 mm wide. Glue it in.', mag:'The pocket on the back takes a magnet. A second one behind the cloth holds the badge without a hole.'},
  ear:'Put a small ring through the hole and hang it on the hook. The backs show the back of the mini.', mark:'The strip goes between the pages and the figure looks out on top. Everything lies flush, so the book closes.',
  topper:'Wrap the stick or put it into a straw before it goes into the cake: printed plastic is not made for food.', cutter:'It prints with its blade up. It cuts the cookie the way you drew it. Wash it by hand in lukewarm water, and do not leave dough on it.', stamp:'It prints mirrored, so that the stamp comes out right. Glue the handle into its slot.',
  lamp:'The front prints on its face, only three layers thick where light comes through. Stick an LED strip for USB, 5 volts, around the inside of the box, lead its cable out below and push the front in.'};
function moUI(P) {
  const box = $('moBox'), k = S.kind, o = P.mo; if (!o || box.contains(document.activeElement) && /^(text|number|range)$/.test(document.activeElement.type || '')) return; box.innerHTML = ''; const set = (q, v, now) => { moSet(q, v); rebuild(now !== false); }, M = MORE[k];
  const hr = el$('label', 'fld'), hv = el$('span', 'mono', fx(o.h, 0) + ' mm'), hi = document.createElement('input'); hi.type = 'range'; hi.min = M.h[1]; hi.max = M.h[2]; hi.step = 1; hi.value = o.h; hi.id = 'moH'; hi.oninput = () => { hv.textContent = hi.value + ' mm'; set('h', +hi.value, false); }; const top = el$('span', 'row nowrap'); top.append(el$('span', 'grow', esc(T('Height of the picture'))), hv); hr.append(top, hi); box.append(hr);
  for (const [q, lab, l, when] of MO_UI[k]) {
    if (when && !when(o)) continue; if (q === 'txt') { const f = shField(lab, 'text', S.moT || '', () => {}, {max:26, ph:T(k === 'mark' ? 'For example: I am here' : 'For example: Happy birthday')}), i = f.querySelector('input'); i.id = 'moT'; i.oninput = () => { S.moT = i.value.slice(0, 26); rebuild(); }; i.onchange = () => rebuild(true); box.append(f); continue; }
    if (q === 'ink') { const w = el$('div'), s = el$('div', 'sw'); w.append(el$('div', 'lab', esc(T(lab))), s); swatches(s, bestInk(S.rgC), i => { S.rgC = S.colors[i]; rebuild(true); }, true); box.append(w); continue; }
    if (q === 'mag') { box.append(shField(lab, 'list', (S.magD || 6) + 'x' + (S.magH || 2), () => {}, {list:MAG_SIZES.filter(([, h]) => h < 2.5).map(([d, h]) => [d + 'x' + h, `Ø ${d} × ${h} mm`])})); box.lastChild.querySelector('select').onchange = e => { [S.magD, S.magH] = e.target.value.split('x').map(Number); rebuild(true); }; continue; }
    if (l.length === 2 && l.every(v => typeof v === 'number')) { box.append(shChk(lab, o[q] === l[1], v => set(q, v ? l[1] : l[0]))); continue; }
    if (Array.isArray(l[0])) { const w = el$('div'), s = el$('div', 'seg wide'); w.append(el$('div', 'lab', esc(T(lab)))); s.setAttribute('role', 'group'); s.setAttribute('aria-label', T(lab)); for (const [v, n] of l) { const b = el$('button', '', esc(T(n))); b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-pressed', o[q] === v); b.onclick = () => set(q, v); s.append(b); } w.append(s); box.append(w); continue; }
    const f = shField(lab, 'number', o[q], v => set(q, Math.max(l[0], Math.min(l[1], v || M[q]))), {min:l[0], step:l[2]}); f.querySelector('input').max = l[1]; box.append(f);
  }
  const n = MO_NOTE[k]; box.append(el$('p', 'note', esc(T(typeof n === 'string' ? n : n[o.k]))));
}
/* a lamp needs a light colour behind the figure, a cutter and a stamp one that is not the outline's black */
function moStart(k) { if (!MORE[k]) return; if (k === 'lamp' && (S.baseC === S.slab || lum(S.colors[S.baseC]) < 0.4)) S.baseC = xcUse('#f4f4f0'); else if ((k === 'cutter' || k === 'stamp') && S.baseC === S.slab) { const i = tokRim(); if (i !== S.slab) S.baseC = i; } }
