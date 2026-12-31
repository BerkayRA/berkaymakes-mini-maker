/* ---------- UI ---------- */
/* add: a + at the end takes a colour that is not in the drawing */
function swatches(el, cur, pick, add) {
  el.innerHTML = S.pal.map((_, i) => `<button type="button" data-i="${i}" aria-pressed="${i === cur}" aria-label="${T('Colour {0}', i + 1)}, ${S.colors[i]}" title="${S.colors[i]}" style="background:${S.colors[i]}"></button>`).join('') + (add ? `<button type="button" class="swadd" data-add aria-label="${esc(T('Another colour'))}" title="${esc(T('Another colour'))}">${ic('plus')}</button>` : '');
  el.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.add === undefined) { pick(+b.dataset.i); return; } const h = await pickColour(); if (h) pick(xcUse(h)); };
}
/* ---------- back fit panel: the back as seen from behind, with mismatches highlighted ---------- */
function drawFit() {
  const box = $('backFit'), G = S.grid;
  const on = S.backMode === 'svg' && S.pixel && G && G.view;
  box.hidden = !on; if (!on) return;
  const V = G.view, pad = 1, x0 = Math.max(0, V.x0 - pad), x1 = Math.min(V.W - 1, V.x1 + pad);
  let ya = V.y0, yb = V.y1, xa = x0, xb = x1;                       // include any back cells outside the front's box
  for (let y = 0; y < V.H; y++) for (let x = 0; x < V.W; x++) if (V.B[y * V.W + x] >= 0) { if (x < xa) xa = x; if (x > xb) xb = x; if (y < ya) ya = y; if (y > yb) yb = y; }
  ya = Math.max(0, ya - pad); yb = Math.min(V.H - 1, yb + pad);
  const w = xb - xa + 1, h = yb - ya + 1, c = Math.max(3, Math.min(10, Math.floor(Math.min(260 / w, 260 / h))));
  const cv = $('fitCv'); cv.width = w * c; cv.height = h * c; const g = cv.getContext('2d');
  g.fillStyle = '#e9e3d2'; g.fillRect(0, 0, cv.width, cv.height);
  const base = S.colors[S.slab] || '#000000';
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    const i = y * V.W + x, f = V.F[i] >= 0, bl = V.B[i], X = (xb - x) * c, Y = (y - ya) * c;   // flipped: seen from behind
    if (f && bl >= 0) { g.fillStyle = S.colors[bl] || base; g.fillRect(X, Y, c, c); }
    else if (f) { g.fillStyle = '#f5a623'; g.fillRect(X, Y, c, c); g.strokeStyle = '#3a2a10'; g.lineWidth = Math.max(1, c / 5); g.beginPath(); g.moveTo(X, Y + c); g.lineTo(X + c, Y); g.stroke(); }
    else if (bl >= 0) { g.fillStyle = '#d7263d'; g.fillRect(X, Y, c, c); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, c / 6); g.beginPath(); g.moveTo(X + c * .25, Y + c * .25); g.lineTo(X + c * .75, Y + c * .75); g.moveTo(X + c * .75, Y + c * .25); g.lineTo(X + c * .25, Y + c * .75); g.stroke(); }
  }
  const sum = $('fitSum');
  sum.innerHTML = G.mismatch ? T('<b>{0} cells don\'t match.</b> {1} have no back colour, {2} fall outside the front outline.', G.mismatch, G.missing, G.extra) + (G.fit && G.fit.off ? ' ' + T('{0} of them were off the canvas.', G.fit.off) : '')
    : T('<b>The back fits the front exactly.</b>');
  const n = [], F = G.fit;
  if (F) {
    if (!F.flip) n.push(T('It was drawn facing the same way as the front, so it is used without mirroring.'));
    if (F.scaled) n.push(T('It was scaled from {0} × {1} to {2} × {3} cells to match the front.', ...F.scaled));
    if (F.moved && (F.moved[0] || F.moved[1])) n.push(T('It was off by {0} sideways and {1} up or down (in cells), so it was moved to line up.', Math.abs(F.moved[0]), Math.abs(F.moved[1])));
    else if (F.canvasDiff) n.push(T('Its canvas is a different size from the front\'s, so it was lined up by its outline.'));
  }
  $('fitNote').textContent = n.join(' ');
  $('fitEdit').hidden = !G.mismatch; box.querySelector('.fitleg').hidden = !G.mismatch; cv.style.maxHeight = G.mismatch ? '' : '96px';
}
function renderUI() {
  const G = S.grid; if (!G) return;
  $('frontName').textContent = S.front.name;
  if (document.activeElement !== $('projName')) $('projName').value = S.name || '';
  $('backName').textContent = S.back.svg ? S.back.name : T('No back SVG loaded');
  $('pixelMode').checked = S.pixel;
  $('imgBox').hidden = !S.pic; $('pixelRow').hidden = !!S.pic;
  if (S.pic && S.pic.info) { const I = S.pic.info;
    $('imgInfo').textContent = (I.note ? T('Resampled at {0} px per pixel', fx(I.p, 2)) : T(I.forced ? 'Using {0} px per pixel' : 'Detected {0} px per pixel', fx(I.p, 2))) + ' → ' + T('{0} × {1} pixel figure, {2} colours', I.W, I.H, I.k) + (I.mode === 'background colour' ? T(', background removed') : I.mode === 'transparency' ? T(', transparent background') : '') + (I.removed ? T(', {0} stray pixels dropped', I.removed) : '') + '.' + (I.note ? ' ' + T(I.note) : '');
    $('imgP').value = fx(I.p, 2); $('imgK').value = S.pic.opts.k; $('imgBg').checked = S.pic.opts.bg; $('imgBlack').checked = S.pic.opts.black; $('imgMain').checked = S.pic.opts.main; }
  $('backFile').hidden = S.backMode !== 'svg'; thumbDraw();
  drawFit();
  document.querySelectorAll('#backSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.b === S.backMode));
  document.querySelectorAll('#reliefSeg button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.r === (S.mono ? 'stepped' : S.relief)); b.disabled = !!S.mono; });
  document.querySelectorAll('#sinkSeg button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === S.sink));
  if (document.activeElement !== $('sinkMax')) $('sinkMax').value = S.sinkMax;
  $('blackKeep').checked = !!S.blackKeep; $('x2dOn').checked = !!S.x2d; $('recessOn').checked = !!S.recess; $('edgeIn').disabled = $('sinkClear').disabled = !!S.blackKeep;
  for (const k of ['edgeIn', 'colGap', 'sinkClear', 'nozzle']) if (document.activeElement !== $(k)) $(k).value = S[k]; $('sinkMaxRow').style.display = S.sink ? '' : 'none';
  document.querySelectorAll('#viewBtns button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.view));
  $('sizes').innerHTML = Object.entries(SIZES).map(([k, z]) => `<button type="button" data-s="${k}" aria-pressed="${k === S.size}" title="${z.eg}"><span>${z.label}</span><small>${T('{0} mm base', z.base)}</small><small>${T(z.sq)}</small></button>`).join('');
  $('hRange').value = S.hMed; $('hNum').value = S.hMed; $('baseD').value = S.baseD; $('factor').value = S.factor;
  $('aSlab').value = S.adv.slab; $('aFirst').value = S.adv.first; $('aNext').value = S.adv.next; $('aSingle').value = S.adv.single; $('aBack').value = S.adv.back;
  $('clear').value = S.clear; $('thickScale').checked = S.thickScale; $('wmOn').checked = S.wm; $('wmBox').style.display = S.wm ? '' : 'none'; $('wmSize').value = S.wmSize; $('wmSizeV').textContent = S.wmSize + '%';
  swatches($('slabSw'), S.slab, i => { S.slab = i; fixOrder(); rebuild(); }); $('monoOn').checked = !!S.mono; $('monoBox').hidden = !S.mono; if (S.mono) swatches($('monoSw'), monoIdx(), i => { S.monoC = i === S.slab ? null : S.colors[i]; rebuild(); }, true);
  swatches($('baseSw'), S.baseC, i => { S.baseC = i; if (S.wm && contrast(S.colors[S.wmC], S.colors[i]) < 1.6) S.wmC = bestInk(null); rebuild(); }, true);
  swatches($('wmSw'), S.wmC, i => { S.wmC = i; rebuild(); }); topUI(); nameUI(); { const P = MODEL ? MODEL.P : params(); kindUI(P); capUI(P); }
  const P = MODEL && MODEL.P, tot = G.frontCount.reduce((a, b) => a + b, 0) || 1;
  $('pal').innerHTML = S.pal.map((orig, i) => {
    const k = S.order.indexOf(i), rel = P && P.reliefIdx.includes(i);
    const role = P && P.say ? T(P.say(i)) : i === S.slab ? T('Base layer') + (P ? ` · ${loc(fx(P.backD))}–${loc(fx(P.T))} mm` : '') : rel ? (isSteps() ? T('Level {0}', P.levels.indexOf(i) + 1) + ' · ' : T('Relief') + ' · ') + T('top at {0} mm', fx(P.tops[i])) : G.backCount[i] ? T('Back only') : i >= (G.nArt || 99) ? T('Not in the drawing') : T('Unused');
    const mv = isSteps() && rel ? `<div class="mv"><button type="button" data-up="${i}" aria-label="${T('Move {0} down a level', orig)}" title="${T('Lower')}">↓</button><button type="button" data-dn="${i}" aria-label="${T('Move {0} up a level', orig)}" title="${T('Higher')}">↑</button></div>` : '<div></div>';
    return `<div class="p"><input type="color" data-c="${i}" value="${S.colors[i]}" aria-label="${T('Recolour {0}', orig)}"><div class="nm">${S.colors[i] === orig ? orig : `${S.colors[i]} <small style="display:inline">(${T('was {0}', orig)})</small>`}<small>${P && P.vx ? esc(vxUse(i)) : (P && P.stp ? esc(stpUse(P, i)) : role) + ' · '}${P && P.vx ? '' : (LANG === 'tr' ? '%' + loc(fx(100 * G.frontCount[i] / tot, 1)) : fx(100 * G.frontCount[i] / tot, 1) + '%') + ' ' + T('of front')}</small></div>${mv}</div>`;
  }).join('') + (P && P.rN ? (() => {        // the raised outline: base-colour pixels marked in the pixel editor
    const ownLvl = isSteps() && S.raiseLevel === 'own', k = P.levels.indexOf('R');
    const role = (!isSteps() ? T('Raised') : ownLvl ? T('Level {0}', k + 1) : T('With level {0}', 1)) + ' · ' + T('top at {0} mm', fx(P.raiseTop));
    const opt = isSteps() ? `<label class="chk rlopt"><input type="checkbox" data-rl="1"${ownLvl ? '' : ' checked'}> ${T('Same step as the lowest colour')}</label>`
      : `<label class="chk rlopt"><input type="checkbox" data-rlow="1"${S.raiseLower ? ' checked' : ''}> ${T('0.4 mm lower than the colours')}</label>`;
    const mv = ownLvl ? `<div class="mv"><button type="button" data-up="R" aria-label="${T('Move the raised outline down a level')}" title="${T('Lower')}">↓</button><button type="button" data-dn="R" aria-label="${T('Move the raised outline up a level')}" title="${T('Higher')}">↑</button></div>` : '<div></div>';
    return `<div class="p praised"><span class="rsw" style="background:${S.colors[S.slab]}"><i></i></span><div class="nm">${T('Raised outline')}<small>${role} · ${T('{0} px', P.rN)}</small>${opt}</div>${mv}</div>`; })() : '');
  renderStats();
}
function renderStats() {
  if (!MODEL) return;
  const P = MODEL.P, dot = c => `<span class="dot" style="background:${S.colors[c]}"></span>`;
  const rows = [
    [T('Figure'), T('{0} × {1} mm · {2} mm thick', fx(P.figW), fx(P.figH + (P.ring ? P.ring.ext : 0)), fx(P.ft))],
    [T('Pixel / cell size'), `${fx(P.cell, S.pixel ? 2 : 3)} mm`]];
  if (P.backD) rows.push([`${dot(S.slab)}${T('Back inlay (bed side)')}`, `0–${fx(P.backD)} mm`]);
  rows.push([`${dot(S.slab)}${T('Base layer + tab')}`, `${fx(P.backD)}–${fx(P.T)} mm`]);
  for (const ci of P.reliefIdx) rows.push([`${dot(ci)}${T('Relief {0}', S.colors[ci])}`, `${fx(P.T)}–${fx(P.tops[ci])} mm`]);
  if (P.rN) rows.push([`${dot(S.slab)}${T('Raised outline')}`, `${fx(P.T)}–${fx(P.raiseTop)} mm`]);
  if (P.nSunk) rows.push([T('Sunk small details'), T('{0} areas from {1} mm', P.nSunk, fx(P.T - P.sinkD))]);
  rows.push([T('Clean colour edges'), (S.blackKeep ? T('colour seams {0} mm · full size along black', fx(2 * S.colGap, 2)) : T('colour seams {0} mm · outline −{1} mm', fx(2 * S.colGap, 2), fx(S.edgeIn, 2))) + (P.nRecess ? ' · ' + T('{0} details one layer lower', P.nRecess) : '')]);
  if (P.ring) rows.push([T('Ring'), T('Ø {0} mm hole', fx(2 * P.ring.r))]); if (P.mag) rows.push([T('Magnet pocket'), `Ø ${fx(2 * P.mag.r)} × ${fx(P.mag.h)} mm`]); if (P.tok) rows.push([`${dot(tokRim())}${T('Rim')}`, `${fx(P.tok.w)} mm`]); if (P.rng) rows.splice(0, rows.length, [`${dot(S.baseC)}${T('Ring')}`, T('Ø {0} mm inside, Ø {1} mm outside', fx(2 * P.rng.ri), fx(2 * P.rng.ro))], [T('Goes around a base of'), `Ø ${fx(P.rng.D, 0)} mm`], [T('Height'), `${fx(P.rng.T)} + ${fx(P.rng.z - P.rng.T)} mm`], [`${dot(bestInk(S.rgC))}${T(P.rng.letters ? 'Letters' : 'Sign')}`, T('{0} mm per pixel', fx(P.rng.u, 2))]);
  if (P.vx) rows.splice(0, rows.length, ...vxRows(P)); if (P.stp) rows.splice(0, rows.length, ...stpRows(P));
  if (P.D) rows.push([`${dot(S.baseC)}${T('Base')}`, P.bd ? T('{0} × {1} mm · {2} mm tall', fx(P.D), fx(P.bd), fx(P.Hb)) : T('Ø {0} mm (top {1}) · {2} mm tall', fx(P.D), fx(2 * P.rt), fx(P.Hb))]);
  if (P.top && S.topK && S.topK !== 'plain') rows.push([`${dot(topCol(TOPS[S.topK].a === 'base' ? 'b' : 'a'))}${T('Top of the base')}`, T('{0}, {1} mm high', T(TOPS[S.topK].n), fx(S.topH || 0.4))]); if (P.D && S.bnOn) { const n = namePlan(P); if (n && !n.bad) rows.push([`${dot(bestInk(S.bnC))}${T('Name on the base')}`, T('{0} mm per pixel', fx(n.low, 2))]); }
  if (S.wm && (P.D || P.tok)) rows.push([`${dot(S.wmC)}${T('Wordmark inlay')}`, T('0–{0} mm, bottom face', fx(BAND))]);
  if (P.fly && P.fly.pl) rows.push([`${dot(S.slab)}${T('Platform')}`, T('for a base of Ø {0} mm', fx(P.fly.D, 0))]); if (P.D) rows.push([T('Tab → slot'), `${fx(P.fly ? P.fly.tw : P.tabW, 2)}×${fx(P.T, 2)}×${fx(P.fly ? P.fly.td : P.tabD, 2)} → ${fx(P.slot.w, 2)}×${fx(P.slot.t, 2)}×${fx(P.slot.depth, 2)} mm`]);
  $('stats').innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td>${loc(r[1])}</td></tr>`).join('');
  warnsDraw(); ntCard();
}
function fixOrder() {
  const G = S.grid; const present = S.pal.map((_, i) => i).filter(i => G.frontCount[i] > 0 && i !== S.slab);
  let hasR = false; if (G.raise) for (let i = 0; i < G.W * G.H && !hasR; i++) hasR = !!G.raise[i] && G.front[i] === S.slab;
  S.order = S.order.filter(i => i === 'R' ? hasR : present.includes(i));
  for (const i of present.sort((a, b) => G.frontCount[b] - G.frontCount[a])) if (!S.order.includes(i)) S.order.push(i);
  if (hasR && !S.order.includes('R')) S.order.unshift('R');      // lowest step by default: the base colour keeps printing, no extra swap
}
let tmr = 0, due = false;
function rebuild(now) {
  clearTimeout(tmr); due = true;
  const go = () => { due = false; if (!S.grid) return;
    try { MODEL = buildModel(); renderUI(); show3(MODEL, true); draw2(); miniMark(); }
    catch (e) { console.error(e); status(T('Could not build the model: ') + e.message); } };
  if (now) go(); else tmr = setTimeout(go, 120);
}
function rolesAuto() {                              // base layer = most common colour on the outline; wordmark = strongest contrast to it
  const g = S.grid, edge = g.pal.map(() => 0), W = g.W, H = g.H, F = g.front; S.pal = g.pal; S.colors = g.pal.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = F[y * W + x]; if (l < 0) continue;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || F[y * W + x - 1] < 0 || F[y * W + x + 1] < 0 || F[(y - 1) * W + x] < 0 || F[(y + 1) * W + x] < 0) edge[l]++; }
  S.slab = edge.indexOf(Math.max(...edge)); S.baseC = S.slab; S.order = S.front.isDefault ? DEFAULT_ORDER.map(h => g.pal.indexOf(h)).filter(i => i >= 0) : []; fixOrder();
  const others = g.pal.map((_, i) => i).filter(i => i !== S.slab && !(i >= g.nArt));
  S.wmC = others.length ? others.sort((a, b) => contrast(g.pal[b], g.pal[S.slab]) - contrast(g.pal[a], g.pal[S.slab]))[0] : S.slab;
}
async function reload(resetColours, keep) {
  const my = ++busy; status('Reading artwork…');
  try {
    const g = await loadArtwork(); if (my !== busy) return; xcSync(g);
    g.frontCount = g.pal.map(() => 0); g.backCount = g.pal.map(() => 0);
    for (let i = 0; i < g.front.length; i++) { if (g.front[i] >= 0) g.frontCount[g.front[i]]++; if (g.back && g.back[i] >= 0) g.backCount[g.back[i]]++; }
    const same = S.grid && S.grid.pal.join() === g.pal.join();
    S.grid = g;
    if (resetColours || !same) rolesAuto(); else fixOrder();
    if (keep) rolesApply(keep);
    status(''); const hold = !!MODEL && !!keep; MODEL = buildModel(); renderUI(); show3(MODEL, hold); draw2(); miniMark(resetColours && !keep);
  } catch (e) { console.error(e); if (my === busy) status(e.message || 'Could not read that SVG.'); }
}
function setSize(k) { S.size = k; S.baseD = SIZES[k].base; S.factor = SIZES[k].f; if (LINKED) { E.cls = k; edPanel(); edTouch(); syncSig = drawSig(); } rebuild(true); }
async function readFile(input) { const f = input.files && input.files[0]; input.value = ''; if (!f) return null; return {name:f.name, text:await f.text()}; }

$('sizes').onclick = e => { const b = e.target.closest('button'); if (b) setSize(b.dataset.s); };
const setH = v => { v = Math.max(5, Math.min(120, +v || REF_H)); S.hMed = v; rebuild(); };
$('hRange').oninput = e => { $('hNum').value = e.target.value; setH(e.target.value); };
$('hNum').onchange = e => setH(e.target.value);
$('matchRef').onclick = () => setH(REF_H);
$('baseD').onchange = e => { S.baseD = Math.max(10, Math.min(200, +e.target.value || 25)); S.size = 'custom'; rebuild(); };
$('factor').onchange = e => { S.factor = Math.max(0.2, Math.min(8, +e.target.value || 1)); S.size = 'custom'; rebuild(); };
for (const [id, key] of [['aSlab', 'slab'], ['aFirst', 'first'], ['aNext', 'next'], ['aSingle', 'single'], ['aBack', 'back']])
  $(id).onchange = e => { const v = +e.target.value; if (v > 0) { S.adv[key] = v; rebuild(); } };
$('clear').onchange = e => { S.clear = Math.max(0, Math.min(0.5, +e.target.value || 0)); rebuild(); };
$('monoOn').onchange = e => { S.mono = e.target.checked ? 1 : 0; rebuild(true); }; $('monoGuide').onclick = () => pgFor(docSnap()); $('thickScale').onchange = e => { S.thickScale = e.target.checked; rebuild(); };
/* the ten tops, each drawn in this mini's colours */
let topSig = '';
function topUI() {
  const box = $('topKinds'), k0 = S.topK || 'plain', hid = (TOPS[k0] || {}).h ? k0 : '', sig = S.colors.join() + S.baseC + LANG + S.topA + S.topB + hid; if (sig !== topSig) { topSig = sig; box.innerHTML = ''; for (const [k, t] of Object.entries(TOPS)) { if (t.h && k !== k0) continue; const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; S.topK = k; const c = topPic(k, 56, [S.colors[S.baseC], S.colors[topCol('a')], S.colors[topCol('b')]]); S.topK = k0; const n = document.createElement('span'); n.textContent = T(t.n); b.append(c, n); box.append(b); } }
  for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.k === k0)); const t = TOPS[k0], on = k0 !== 'plain'; $('topOpts').hidden = !on; if (!on) return; $('topBRow').hidden = !t.b;
  swatches($('topASw'), topCol('a'), i => { S.topA = S.colors[i]; rebuild(); }); swatches($('topBSw'), topCol('b'), i => { S.topB = S.colors[i]; rebuild(); }); document.querySelectorAll('#topHSeg button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.h === (S.topH || 0.4)));
}
$('topKinds').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.topK = b.dataset.k; S.topA = S.topB = null; rebuild(); }; $('topHSeg').onclick = e => { const b = e.target.closest('button'); if (b) { S.topH = +b.dataset.h; rebuild(); } };
$('capSel').onchange = async e => { let v = e.target.value; if (v === 'own') { v = await ask({title:T('Room inside the capsule'), text:T('The diameter of the largest ball that fits inside, in millimetres. Keep about 1 mm free all round.'), field:T('Diameter (mm)'), value:String(S.capD || 40), ok:T('Use it')}); v = v === null || v === undefined || v === false ? S.capD : parseFloat(String(v).replace(',', '.')); } S.capD = Math.max(0, Math.min(300, +v || 0)); miniRemember(); renderUI(); }; $('capFit').onclick = capFit;
$('bsSeg').onclick = e => { const b = e.target.closest('button'); if (b) { S.bsK = b.dataset.b; rebuild(true); } }; $('tlW').onchange = e => { S.tlW = Math.max(1, Math.min(9, Math.round(+e.target.value) || 1)); rebuild(true); }; $('kindSeg').onclick = e => { const b = e.target.closest('button'); if (b) { if (LPG.kinds[b.dataset.k] && !LPG.kinds[S.kind]) S.lpFill = loopNew(); S.kind = b.dataset.k; monoFit(); moStart(S.kind); rebuild(true); } }; $('keyD').onchange = e => { S.keyD = Math.max(2, Math.min(10, +e.target.value || 4)); rebuild(); }; $('keyX').oninput = e => { S.keyX = +e.target.value; $('keyXV').textContent = loc(fx(S.keyX)) + ' mm'; rebuild(); };
$('bmSel').onchange = e => { bmSet(e.target.value); rebuild(true); }; $('magSel').onchange = e => { [S.magD, S.magH] = e.target.value.split('x').map(Number); rebuild(true); }; $('magIn').onchange = e => { S.magIn = e.target.checked ? 1 : 0; rebuild(true); }; $('tokArt').onclick = e => { const b = e.target.closest('button'); if (b) { S.tokArt = b.dataset.a; rebuild(true); } }; $('tokNo').oninput = e => { S.tokNo = Math.max(0, Math.min(99, Math.round(+e.target.value) || 0)); rebuild(); };
$('rgK').onclick = e => { const b = e.target.closest('button'); if (b) { S.rgK = b.dataset.r; rebuild(true); } }; $('rgTxt').oninput = e => { S.rgTxt = e.target.value.slice(0, 40); rebuild(); }; $('rgNo').oninput = e => { S.tokNo = Math.max(0, Math.min(99, Math.round(+e.target.value) || 0)); rebuild(); }; $('rgGap').onchange = e => { S.rgGap = Math.max(0, Math.min(2, parseFloat(String(e.target.value).replace(',', '.')) || 0)); rebuild(true); };
/* the name around the base */
function nameUI() { $('bnOn').checked = !!S.bnOn; $('bnBox').hidden = !S.bnOn; const t = $('bnTxt'); t.placeholder = S.name || ''; if (t !== document.activeElement) t.value = S.bnTxt || ''; if (t.pxk) t.pxk.face(); $('bnBack').checked = !!S.bnBack; const t2 = $('bnTx2'); $('bnTx2L').hidden = !S.bnBack; if (t2 !== document.activeElement) t2.value = S.bnTx2 || ''; if (t2.pxk) t2.pxk.face(); swatches($('bnInk'), bestInk(S.bnC), i => { S.bnC = S.colors[i]; rebuild(); }, true); }
$('bnOn').onchange = e => { S.bnOn = e.target.checked; rebuild(true); }; $('bnTxt').oninput = e => { S.bnTxt = e.target.value.slice(0, 40); rebuild(); }; $('bnBack').onchange = e => { S.bnBack = e.target.checked; rebuild(true); }; $('bnTx2').oninput = e => { S.bnTx2 = e.target.value.slice(0, 40); rebuild(); };
$('wmOn').onchange = e => { S.wm = e.target.checked; rebuild(); };
$('wmSize').oninput = e => { S.wmSize = +e.target.value; $('wmSizeV').textContent = S.wmSize + '%'; rebuild(); };
$('reliefSeg').onclick = e => { const b = e.target.closest('button'); if (b) { S.relief = b.dataset.r; rebuild(true); } };
$('fitEdit').onclick = () => fromMini(true);
$('backSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.backMode = b.dataset.b; if (S.backMode === 'svg' && !S.back.svg) { renderUI(); $('upBack').click(); return; } reload(false); };
$('viewBtns').onclick = e => { const b = e.target.closest('button'); if (!b || !MODEL) return; S.view = b.dataset.v; renderUI(); show3(MODEL, false); };
$('pixelMode').onchange = e => { S.pixel = e.target.checked; reload(true); };
let palWas = null;                                  // the colour before the picker opened
$('pal').addEventListener('input', e => { const i = e.target.dataset.c; if (i === undefined) return; if (!palWas || palWas[0] !== +i) palWas = [+i, S.colors[+i]]; S.colors[+i] = e.target.value; for (const [ci, m] of V.mats || []) m.color.set(monoSeen(S.colors[ci])); draw3(); draw2(); thumbDraw(); });
$('pal').addEventListener('change', e => { if (e.target.dataset.c !== undefined) { miniColour(+e.target.dataset.c, e.target.value, palWas && palWas[0] === +e.target.dataset.c ? palWas[1] : undefined); palWas = null; rebuild(true); }
  if (e.target.dataset.rl) { S.raiseLevel = e.target.checked ? 'lowest' : 'own'; rebuild(true); }
  if (e.target.dataset.rlow) { S.raiseLower = e.target.checked; rebuild(true); } });
$('sinkSeg').onclick = e => { const b = e.target.closest('button'); if (b) { S.sink = +b.dataset.k; rebuild(true); } };
$('sinkMax').addEventListener('change', e => { S.sinkMax = Math.max(1, Math.min(99, Math.round(+e.target.value) || 4)); e.target.value = S.sinkMax; rebuild(true); });
$('blackKeep').onchange = e => { S.blackKeep = e.target.checked; rebuild(true); };
$('x2dOn').onchange = e => { S.x2d = e.target.checked; };
$('recessOn').onchange = e => { S.recess = e.target.checked; rebuild(true); };
for (const [k, lo, hi] of [['edgeIn', 0, 0.2], ['colGap', 0, 0.25], ['sinkClear', 0, 0.25], ['nozzle', 0.2, 0.8]])
  $(k).addEventListener('change', e => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (isFinite(v)) S[k] = Math.max(lo, Math.min(hi, v)); e.target.value = S[k]; rebuild(true); });
$('pal').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  const key = b.dataset.up ?? b.dataset.dn; if (key === undefined) return;
  const i = key === 'R' ? 'R' : +key, k = S.order.indexOf(i), j = b.dataset.up !== undefined ? k - 1 : k + 1;
  if (k < 0 || j < 0 || j >= S.order.length) return; [S.order[k], S.order[j]] = [S.order[j], S.order[k]]; rebuild(true); });
/* two files picked or dropped together: the one with "back" in its name is the back; if neither (or both) say so, the second one is */
function pairFiles(list) {
  const fs = [...list].slice(0, 2); if (fs.length < 2) return {front:fs[0], back:null};
  const stem = f => f.name.replace(/\.[^.]+$/, ''), word = f => /(^|[^a-z])back([^a-z]|$)/i.test(stem(f)), any = f => /back/i.test(stem(f));
  for (const t of [word, any]) { const a = t(fs[0]), b = t(fs[1]); if (a !== b) return a ? {front:fs[1], back:fs[0]} : {front:fs[0], back:fs[1]}; }
  return {front:fs[0], back:fs[1]};
}
async function loadFrontFile(f) {
  if (!isSVG(f)) return importPicture(f, 'front');
  const text = await f.text(); S.pic = null; S.front = {name:f.name, svg:text, isDefault:false}; S.name = nameOf(f.name);
  S.pixel = /crispEdges|pixelated|optimizeSpeed/i.test(text); if (S.backMode === 'svg') S.backMode = 'none'; S.back = {name:'', svg:''}; LINKED = false; await reload(true); drawFromMini();
}
async function loadBackFile(f) {
  if (!isSVG(f)) return importPicture(f, 'back');
  S.back = {name:f.name, svg:await f.text()}; S.backMode = 'svg'; await reload(false); drawFromMini();
}
async function loadPair(list) {
  const {front, back} = pairFiles(list); if (!front) return;
  await loadFrontFile(front); if (back) { await loadBackFile(back); status(T('{0} is the front and {1} the back.', front.name, back.name)); }
}
$('upFront').onchange = async e => { const fs = [...(e.target.files || [])]; e.target.value = ''; if (fs.length === 1 && await phWants(fs[0])) phOpen(fs[0], true); else loadPair(fs); };
$('upBack').onchange = async e => { const f = e.target.files && e.target.files[0]; if (f && !isSVG(f)) { e.target.value = ''; importPicture(f, 'back'); return; } const r = await readFile(e.target); if (!r) { if (!S.back.svg) { S.backMode = 'none'; renderUI(); } return; } S.back = {name:r.name, svg:r.text}; S.backMode = 'svg'; await reload(false); drawFromMini(); };
$('projName').addEventListener('input', e => { S.name = e.target.value; if (LINKED) { E.name = S.name; $('edName').value = S.name; edTouch(); docState(); } });
$('projName').addEventListener('change', e => { S.name = e.target.value.trim() || nameOf(S.front.name) || 'mini'; e.target.value = S.name; });
$('shareImg').onclick = () => shareMini();
$('useDefault').onclick = async () => { docStash(); LINKED = false; S.pic = null; S.front = {name:'cultist (default)', svg:DEFAULT_FRONT, isDefault:true}; S.name = 'cultist'; S.back = {name:'cultist back (default)', svg:DEFAULT_BACK}; S.backMode = 'svg'; S.pixel = true; await reload(true); drawFromMini(); };
$('imgP').onchange = e => { const v = +e.target.value; if (S.pic && v >= 1) { S.pic.opts.p = v; convertFront(); } };
$('imgK').onchange = e => { const v = Math.round(+e.target.value); if (S.pic && v >= 2 && v <= 8) { S.pic.opts.k = v; convertFront(); } };
$('imgBg').onchange = e => { if (S.pic) { S.pic.opts.bg = e.target.checked; S.pic.opts.p = 0; convertFront(); } };
$('imgBlack').onchange = e => { if (S.pic) { S.pic.opts.black = e.target.checked; convertFront(); } };
$('imgMain').onchange = e => { if (S.pic) { S.pic.opts.main = e.target.checked; convertFront(); } };
$('imgAuto').onclick = () => { if (S.pic) { S.pic.opts.p = 0; convertFront(); } };
$('imgSave').onclick = () => { if (S.front && S.front.svg) save(projName() + '.svg', new Blob([S.front.svg], {type:'image/svg+xml'})); };
$('dl').onclick = async () => { if (!MODEL) return; const b = $('dl'); b.disabled = true; status('Building files…'); if (LINKED) await syncMini();
  try { const x = await xp(m => { status(m); toast(m, {id:'dl'}); }); if (x) { toast(T('Making your print files…'), {id:'dl'}); const z = await x.makeZip(); if (S.x2d) await x.addX2D(z); await save(z.name, z.blob, m => { status(m); toast(m, {id:'dl'}); }); document.dispatchEvent(new CustomEvent('forge-made', {detail:{name:S.name}})); const n = inksOf(MODEL); if (S.x2d && n > FEW_MAX) toast(T('This mini has {0} colours. The project for the X2D takes five, so it is not in the zip.', n), {id:'x2d', sticky:true, ...(LINKED ? {label:T('Fewer colours'), action:() => fewOpen()} : {})}); } }
  catch (e) { console.error(e); status(T('Export failed: ') + e.message); toast(T('Export failed: ') + e.message, {id:'dl'}); } finally { b.disabled = false; } };
$('toEditor').onclick = () => { if (LINKED) go('draw'); else if (S.pixel && S.grid && S.grid.W <= 256 && S.grid.H <= 256) { docStash(); drawFromMini(); go('draw'); } else toast(T('That artwork is smooth vector art, not pixel art, so it cannot be opened in the pixel editor.')); };
$('fromGal').onclick = () => { GAL.dest = 'mini'; go('gallery'); };

/* the artwork's small picture on the edit button */
function thumbDraw() {
  const G = S.grid, c = $('artThumb'); if (!G || !c) return; if (!S.pixel) { c.width = c.height = 1; return; }
  c.width = G.W; c.height = G.H; const g = c.getContext('2d'), im = g.createImageData(G.W, G.H), col = S.colors.map(rgbOf);
  for (let i = 0; i < G.W * G.H; i++) { const l = G.front[i]; if (l < 0) continue; const p = col[l]; im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
}

/* the numbers that matter, always in view under the 3D preview */
/* weight, layer times and heights of the parts, worked out once for each model: {figure, base}: {s: seconds per layer, g: Map colour -> grams, z: [[colour, from, to]]} */
const PWORK = new WeakMap();
function partWork(M) {
  let w = PWORK.get(M); if (w) return w; w = {}; for (const role of ['figure', 'base']) { const o = w[role] = {s:new Float64Array(0), w:new Float64Array(0), g:new Map(), z:[]}, l = M.parts.filter(p => p.role === role), all = l.flatMap(p => p.bodies); if (!all.length) continue; const r = ptWork(all); o.s = r.s; o.w = r.w; let i = 0;
    for (const p of l) { const seen = new Set(); for (const b of p.bodies) { o.g.set(p.ci, (o.g.get(p.ci) || 0) + r.g[i++]); let [a, c] = b.z || [1e9, -1e9]; if (!b.z) for (let q = 2; q < b.pos.length; q += 3) { if (b.pos[q] < a) a = b.pos[q]; if (b.pos[q] > c) c = b.pos[q]; } const k = Math.round(a * 5) + '|' + Math.round(c * 5); if (!seen.has(k)) { seen.add(k); o.z.push([p.ci, a, c]); } } } }
  PWORK.set(M, w); return w;
}
/* one copy on a plate of its own: grams by colour, colour changes, purge, minutes; f: what the times learn from */
function estimate(M = MODEL) {
  const w = partWork(M), by = new Map(), q = PTL.k.g, sum = m => [...m.values()].reduce((a, b) => a + b, 0) * q; for (const o of [w.figure, w.base]) for (const [c, g] of o.g) by.set(c, (by.get(c) || 0) + g * q);
  const fig = sum(w.figure.g), base = sum(w.base.g), swaps = plateSwaps(w.figure.z.concat(w.base.z)).n, f = {m:ptPlate([[w.figure.s, 1], [w.base.s, 1]]), c:swaps, w:(fig + base) / q, p:1}; return {by, fig, base, g:fig + base, swaps, purge:ptPurge(swaps), min:ptMin(f), f};
}
/* how many spools a model needs: regions in the same colour share one */
const inksOf = M => new Set(M.parts.filter(p => p.bodies.length).map(p => S.colors[p.ci].toLowerCase())).size;
/* the print check: what the model says, and what an earlier test print says */
const warnsOf = () => { const n = ntNow(MODEL.P), k = inksOf(MODEL); return (n ? [ntSay(n)] : []).concat(k > FEW_MAX ? [T('{0} colours are more than one print of the X2D takes, which is five. “Fewer colours” joins the ones that look most alike.', k)] : [], MODEL.warn); };
function warnsDraw() { const n = ntNow(MODEL.P), l = warnsOf(); $('warns').innerHTML = l.length ? l.map((w, i) => `<li${n && !i ? ' class="seen"' : ''}>${esc(w)}</li>`).join('') : `<li class="good">${esc(T('Everything checks out for a 0.4 mm nozzle.'))}</li>`; factsDraw(); }
const hhmm = m => { m = Math.max(1, Math.round(m)); return m < 60 ? T('{0} min', m) : T('{0} h {1} min', Math.floor(m / 60), m % 60); };
function factsDraw() {
  if (!MODEL) return; const P = MODEL.P, e = estimate(), n = inksOf(MODEL), w = warnsOf().length;
  const f = [[T(P.vx ? 'Size' : 'Figure'), P.flat ? flatSize(P) : `${fx(P.figW)} × ${fx(P.figH + (P.ring ? P.ring.ext : 0))} mm`], [T(P.kind === 'solid' ? 'Tall' : 'Thick'), `${fx(P.ft)} mm`], P.D ? [T('Base'), P.bd ? `${fx(P.D, 0)} × ${fx(P.bd, 0)} mm` : `Ø ${fx(P.D, 0)} mm`] : [T('Kind'), T(KINDS[P.kind])], [T('Pixel'), `${fx(P.cell, 2)} mm`, P.cell < 0.8 && S.pixel], [T('Colours'), String(n), n > FEW_MAX, n > FEW_MAX && LINKED ? 'few' : ''], [T('Weight'), `≈ ${fx(e.g)} g`], [T('Time'), `≈ ${hhmm(e.min)}`, false, 'time'], ...(S.capD ? [[T('Capsule'), capOpen(P).ok ? T('fits') : T('too big'), !capOpen(P).ok]] : []), [T('Print check'), w ? T('{0} to look at', w) : T('all good'), w > 0]];
  $('factBar').innerHTML = f.map(x => x[3] ? `<button type="button" class="fact${x[2] ? ' hot' : ''}" data-f="${x[3]}" title="${esc(T(x[3] === 'few' ? 'Fewer colours' : 'Type in the real time'))}">${x[0]} <b>${loc(x[1])}</b>${ic(x[3] === 'few' ? 'join' : 'pencil')}</button>` : `<span class="fact${x[2] ? ' hot' : ''}">${x[0]} <b>${loc(x[1])}</b></span>`).join('');
}

/* undo for the print settings */
const MH = {u:[], r:[], cur:null, t:0};
const miniState = () => JSON.stringify({s:miniSet(), c:S.colors.slice(), slab:S.slab, b:S.baseC, w:S.wmC, o:S.order});
function miniMark(fresh) {
  const st = miniState(); if (fresh || !MH.cur) { MH.u = []; MH.r = []; MH.cur = st; } else if (st !== MH.cur) { const now = Date.now(); if (now - MH.t > 700 || !MH.u.length) MH.u.push(MH.cur); MH.t = now; if (MH.u.length > 100) MH.u.shift(); MH.r = []; MH.cur = st; miniRemember(); }
  $('miniUndo').disabled = !MH.u.length; $('miniRedo').disabled = !MH.r.length;
}
function miniGo(from, to) { if (due) rebuild(true); if (!from.length) return; to.push(MH.cur); const st = from.pop(), o = JSON.parse(st); MH.cur = st; MH.t = 0;
  o.c.forEach((h, i) => { if (i < S.grid.nArt && S.colors[i] && S.colors[i] !== h) miniColour(i, h); }); miniApply(o.s); xcSync(S.grid, true); if (S.backMode !== 'svg') S.backMode = o.s.mirror ? 'mirror' : 'none';
  S.slab = o.slab; S.baseC = o.b; S.wmC = o.w; S.order = o.o; if (LINKED && SIZES[S.size]) { E.cls = S.size; syncSig = drawSig(); edPanel(); } MODEL = buildModel(); MH.cur = miniState(); renderUI(); show3(MODEL, true); draw2(); miniMark(); }
$('miniUndo').onclick = () => miniGo(MH.u, MH.r); $('miniRedo').onclick = () => miniGo(MH.r, MH.u);
/* print preferences (clearances, nozzle, relief…) stay as you left them */
const PREF = ['relief', 'clear', 'sink', 'sinkMax', 'edgeIn', 'colGap', 'sinkClear', 'blackKeep', 'recess', 'nozzle', 'raiseLevel', 'raiseLower', 'wm', 'wmSize', 'thickScale', 'x2d', 'capD', 'bm'];
function miniRemember() { const o = {}; for (const k of PREF) o[k] = S[k]; lsSet('forge-mini-set', JSON.stringify(o)); }
try { const o = JSON.parse(lsGet('forge-mini-set') || 'null'); if (o) for (const k of PREF) if (o[k] !== undefined && typeof o[k] === typeof S[k]) S[k] = o[k]; } catch (e) {}
