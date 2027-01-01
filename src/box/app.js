/* ================= Box Maker: settings, plan and downloads. The solid geometry runs in worker.js, the preview is in view.js. ================= */
const KEY = 'lmbox.v2', clone = o => JSON.parse(JSON.stringify(o)), form = () => root.classList.contains('f-phone') ? 'phone' : root.classList.contains('f-pad') ? 'pad' : 'desk';
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const say = t => { $('status').textContent = t; };
const CLASS_NAME = {tiny: 'Tiny', small: 'Small', medium: 'Medium', large: 'Large', huge: 'Huge', gargantuan: 'Gargantuan'};
const MODE_NAME = {single: 'Single slots', bulk: 'Bulk slots', ready: 'On their bases', flat: 'Lying flat', tray: 'Stacking trays', bases: 'Bases', pile: 'Flat, in a pile', line: 'Standing in rows', rack: 'On edge, like chips', cells: 'A place for each', slots: 'Rings in a cushion', pocket: 'Open pocket'};
const MODE_NOTE = {single: 'One slot for each mini.', bulk: 'Same minis packed together, held by a follower.', ready: 'Minis standing on their bases, ready to play.', flat: 'Lying on their bases in a pocket.', tray: 'One big mini per tray, trays stack.', bases: 'Only bases.', pile: 'Tiles, cards, tokens, keychains: flat things on top of each other.', line: 'Things that stand side by side, such as walls and furniture.', rack: 'Tokens, rings and coins, standing on edge like chips.', cells: 'A low-walled place for every piece, such as dice.', slots: 'A cushion with a slot for every finger ring. Make the slot as wide as the band.', pocket: 'Room for dice, clips or anything small.'};

/* the seven dice of a set, in the order in which their places are named */
const DICE7 = ['D4', 'D6', 'D8', 'D10', 'D%', 'D12', 'D20'], diceTags = n => Array.from({length: n}, (_, i) => DICE7[i % 7]);
const PRESETS = {
  'Party box': {title: 'PARTY', autoBases: true, baseStore: 'trough', boxTitles: {}, rows: [
    {cls: 'medium', mode: 'ready', count: 5, name: 'PARTY', box: '1'}, {cls: 'medium', mode: 'bulk', count: 10, perSlot: 10, name: 'SKELETONS', box: '1'},
    {cls: 'small', mode: 'bulk', count: 10, perSlot: 10, name: 'GOBLINS', box: '1'}, {cls: 'large', mode: 'flat', count: 2, stack: 2, name: 'LARGE', box: '1'}]},
  'Party box, wells': {title: 'PARTY', autoBases: true, baseStore: 'wells', boxTitles: {}, rows: [
    {cls: 'medium', mode: 'ready', count: 5, name: 'PARTY', box: '1'}, {cls: 'medium', mode: 'bulk', count: 10, perSlot: 10, name: 'SKELETONS', box: '1'},
    {cls: 'small', mode: 'bulk', count: 10, perSlot: 10, name: 'GOBLINS', box: '1'}, {cls: 'large', mode: 'flat', count: 2, stack: 2, name: 'LARGE', box: '1'}]},
  'Class Heroes 150': {title: 'HEROES', autoBases: false, boxTitles: {}, rows: [{cls: 'medium', mode: 'bulk', count: 150, perSlot: 15, W: 30, box: '1'}, {cls: 'medium', mode: 'bases', count: 20, store: 'trough', box: '1'}]},
  'Class Heroes 150, wells': {title: 'HEROES', autoBases: false, boxTitles: {}, rows: [{cls: 'medium', mode: 'bulk', count: 150, perSlot: 15, W: 30, box: '1'}, {cls: 'medium', mode: 'bases', count: 20, store: 'wells', box: '1'}]},
  'Base box 100': {title: 'BASES', autoBases: false, boxTitles: {}, rows: [{cls: 'medium', mode: 'bases', count: 100, store: 'trough', box: '1'}]},
  'Base box 100, wells': {title: 'BASES', autoBases: false, boxTitles: {}, rows: [{cls: 'medium', mode: 'bases', count: 100, store: 'wells', perWell: 10, box: '1'}]},
  'Game night': {title: 'GAME NIGHT', grouping: 'trays', autoBases: true, boxTitles: {}, rows: [
    {cls: 'medium', mode: 'ready', count: 6, name: 'HEROES'}, {cls: 'medium', mode: 'bulk', count: 12, perSlot: 12, name: 'MONSTERS'},
    {mode: 'cells', count: 14, per: 7, W: 21, L: 21, H: 21, dice: 1, tags: diceTags(14), name: 'DICE'}, {mode: 'pile', count: 60, W: 63.5, L: 88.5, T: 0.32, name: 'CARDS'}, {mode: 'rack', count: 30, D: 25, T: 3, name: 'TOKENS'}, {mode: 'pocket', count: 1, W: 22, L: 190, H: 14, name: 'PENCILS'}]},
  'Plain ring box': {title: '', lid: 'chest', autoBases: false, boxTitles: {}, rows: [{mode: 'slots', count: 1, L: 24, W: 2.8, H: 13, T: 6.5}]},
  'Twelve rings': {title: 'RINGS', lid: 'chest', autoBases: false, boxTitles: {}, rows: [{mode: 'slots', count: 12, L: 24, W: 2.8, H: 13, T: 6.5}]},
  'Dragon trays': {title: 'DRAGONS', autoBases: false, boxTitles: {}, rows: [{cls: 'huge', mode: 'tray', count: 3, name: 'DRAGON'}]}};
let S;
const fresh = () => Object.assign(clone(DEFAULTS), clone(PRESETS['Party box']));
// saved settings keep any value the user changed; a value still at the default of the version it was saved under moves to
// the current default. OLD_TOL[v] = the defaults that changed after version v (1: before the measured tolerances; 2: the
// follower pawls before they were reworked)
const OLD_TOL = {1: {clearT: 0.3, troughClear: 1.0, wellClear: 0.8, lidClear: 0.4, stackClear: 0.2, folGrip: 0.45}, 2: {folReach: 0.75}};
function migrate(o) {
  if (!o || typeof o !== 'object' || (o.tolV || 1) >= DEFAULTS.tolV) return o;
  o = {...o};
  for (let v = o.tolV || 1; v < DEFAULTS.tolV; v++) for (const [k, val] of Object.entries(OLD_TOL[v] || {})) if (o[k] === val) o[k] = DEFAULTS[k];
  o.tolV = DEFAULTS.tolV; return o;
}
function normalize(o) {
  o = migrate(o); if (o && o.lid === 'hinge') o = {...o, lid: 'snap'};      // the pin hinge is retired; the clasp lid replaces it
  const s = Object.assign(fresh(), o || {}); for (const k of ['art', 'colours', 'fill', 'plate']) s[k] = Object.assign(clone(DEFAULTS[k]), (o && o[k]) || {});
  s.boxTitles = Object.assign({}, (o && o.boxTitles) || {}); if (!Array.isArray(s.rows)) s.rows = fresh().rows; s.prev = Object.assign({ghosts: true}, (o && o.prev) || {});
  return s;
}
const persist = () => { lsSet(KEY, JSON.stringify(S)); };
const P = () => ({...S, locale: LANG});

/* ---- the boxes on screen ---- */
const state = {boxes: [], cur: 0, tray: 0, filled: null}, BUILT = new Map(), cur = () => state.boxes[state.cur], trays = () => (cur() || {}).trays || null;      // trays: of a set whose trays slide onto each other
const sigOf = B => { const p = P(); for (const k of ['colours', 'prev', 'rows', 'title', 'boxTitles', 'kept']) delete p[k]; return JSON.stringify([B, p]); };
let timer = 0;
function schedule(now) { persist(); clearTimeout(timer); timer = setTimeout(rebuild, now ? 0 : 160); }
function rebuild() {
  clearTimeout(timer); let res; try { res = planWithFill(P()); } catch (e) { console.error(e); toast(e.message); return; }
  state.boxes = res.boxes; state.filled = res.filled; if (state.cur >= state.boxes.length) state.cur = 0; const tr = trays(); if (state.tray >= (tr ? tr.length : 1)) state.tray = 0;
  const bt = $('boxTabs'); if (tr) { const many = state.boxes.length > 1; bt.hidden = tr.length < 2 && !many; bt.innerHTML = state.boxes.flatMap((B, k) => B.trays.map((b, i) => `<button type="button" role="tab" data-in="${k}" data-tray="${i}" aria-selected="${k === state.cur && i === state.tray}">${many ? k + 1 + '.' : ''}${i + 1}${b.title ? ' · ' + esc(b.title) : ''}</button>`)).join(''); } else { bt.hidden = state.boxes.length < 2; bt.innerHTML = state.boxes.map((b, i) => `<button type="button" role="tab" data-box="${i}" aria-selected="${i === state.cur}">${i + 1}${b.title ? ' · ' + esc(b.title) : ''}${b.kind === 'stack' && b.stackN > 1 ? ' ×' + b.stackN : ''}</button>`).join(''); }
  if (document.activeElement !== $('frontName')) $('frontName').value = tr ? tr[state.tray].title : '';
  if (document.activeElement !== $('title')) $('title').value = currentTitle(); histMark(); fitBar(); showBox();
}
function showBox() {
  const B = cur(), tr = trays(), F = tr ? tr[state.tray] : B; for (const b of $('boxTabs').children) b.setAttribute('aria-selected', String(tr ? +b.dataset.tray === state.tray && +b.dataset.in === state.cur : +b.dataset.box === state.cur));
  $('plan').innerHTML = ''; planInto($('plan'), F); $('legend').innerHTML = legend(F); $('frontNameL').textContent = T('Name on the front of tray {0}', state.tray + 1); $('dl').disabled = !B; facts(); pump();
}

/* ---- the engine: one job at a time, always the newest ---- */
const ENG = {n: 0, wait: new Map(), w: null, main: null};
function engBack(d) { const j = ENG.wait.get(d.id); if (!j) return; ENG.wait.delete(d.id); d.ok ? j.ok(d) : j.bad(new Error(d.error)); }
function engMain() {                                 // no worker here (some offline files, old browsers): the same code runs in the page
  if (ENG.main) return; if (ENG.w) { try { ENG.w.terminate(); } catch (e) {} ENG.w = null; }
  ENG.main = new Promise((ok, bad) => { const s = document.createElement('script'), t = document.getElementById('engineSrc'); if (t) { s.textContent = t.textContent; document.head.append(s); ok(); } else { s.src = 'engine.js?v=' + BUILD; s.onload = ok; s.onerror = () => bad(new Error('engine')); document.head.append(s); } }).then(() => window.BoxEngine);
  for (const [id, j] of ENG.wait) engRun(id, j.m);
}
const engRun = (id, m) => ENG.main.then(f => f(m)).then(([r]) => engBack(Object.assign({id, ok: true}, r)), e => engBack({id, ok: false, error: String(e && e.message || e)}));
function engStart() {
  try { const t = document.getElementById('engineSrc'), url = t ? URL.createObjectURL(new Blob([t.textContent], {type: 'text/javascript'})) : 'engine.js?v=' + BUILD; ENG.w = new Worker(url); ENG.w.onmessage = e => { ENG.live = true; engBack(e.data); }; ENG.w.onerror = e => { if (!ENG.live) engMain(); else console.error(e); }; }
  catch (e) { engMain(); }
}
const eng = m => new Promise((ok, bad) => { const id = ++ENG.n; ENG.wait.set(id, {ok, bad, m}); if (ENG.w) ENG.w.postMessage(Object.assign({id}, m)); else engRun(id, m); });
let busy = false;
async function pump() {
  if (busy) return; busy = true; let spin = setTimeout(() => { $('busy').hidden = false; }, 250);
  try { for (let B; (B = cur());) { const sig = sigOf(B); if (BUILT.has(sig)) break; let r; try { r = await eng({do: 'build', B, P: P()}); } catch (e) { console.error(e); r = {error: e.message}; }
      BUILT.set(sig, r); while (BUILT.size > 8) { const k = BUILT.keys().next().value; vDrop(BUILT.get(k)); BUILT.delete(k); } } }
  finally { busy = false; clearTimeout(spin); $('busy').hidden = true; }
  facts(); vShow();
}
const result = () => { const B = cur(), r = B && BUILT.get(sigOf(B)); return r && !r.error ? r : null; };

/* ---- time and weight: all plates of a box together, with what real plates have taught (the same list as in the Forge) ---- */
const hm = m => { m = Math.max(1, Math.round(m)); return m < 60 ? T('{0} min', m) : T('{0} h {1} min', Math.floor(m / 60), m % 60); };
function boxTime(r) {
  const f = {m: 0, c: 0, x: 0, w: 0, p: r.plates.length}; for (const pl of r.plates) { f.m += ptPlate(pl.map(i => [r.est[i.p].s, 1])); f.c += plateSwaps(pl.map(i => [roleHex(r.parts[i.p].role), ...r.est[i.p].z])).n; for (const i of pl) f.w += r.est[i.p].g; }
  const id = 'b' + [Math.round(f.m * 10), f.c, Math.round(f.w * 10)].join('_'), e = PTL.l.find(e => e.id === id); return {f, id, grams: ptGram(PTL.k, f), min: ptMin(f), real: e ? e.a : 0, e};
}
function timeAsk() {
  const r = result(); if (!r) return; const t = boxTime(r), v = document.createElement('div'), w = {a: t.real, r: t.e && t.e.r || 0}, was = document.activeElement; v.className = 'veil'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', T('How long does it take?'));
  v.innerHTML = `<div class="dlg full timed"><div class="row nowrap"><h2 class="grow">${esc(T('How long does it take?'))}</h2><button type="button" class="ghost icon" data-x aria-label="${esc(T('Close'))}">${ic('x')}</button></div><div class="dbody"><p class="note">${esc(T('The Forge expects {0} and {1} g.', hm(t.min), Math.round(t.grams)) + (r.plates.length > 1 ? ' ' + T('That is all {0} plates of this box together.', r.plates.length) : ''))}</p><div class="rtrow"><div class="rtf"><div class="lab">${esc(T('Time'))}</div><div><label><input type="number" inputmode="numeric" min="0" max="999" data-h aria-label="${esc(T('Hours'))}"><span>${esc(T('h'))}</span></label><label><input type="number" inputmode="numeric" min="0" max="59" data-m aria-label="${esc(T('Minutes'))}"><span>${esc(T('min'))}</span></label></div></div><div class="rtf"><div class="lab">${esc(T('Filament, if you know it'))}</div><div><label><input type="number" inputmode="decimal" step="any" min="0" data-g aria-label="${esc(T('Filament in grams'))}"><span>g</span></label></div></div></div><p class="note">${esc(T('Type the time from Bambu Studio or from the printer. Every other time, here and in the Forge, learns from it.'))}</p></div><div class="row act"><span class="grow"></span>${t.e ? `<button type="button" class="danger" data-un>${ic('trash')}<span>${esc(T('Forget it'))}</span></button>` : ''}<button type="button" class="primary" data-ok>${ic('check')}<span>${esc(T('Save'))}</span></button></div></div>`;
  const q = s => v.querySelector(s), h = q('[data-h]'), m = q('[data-m]'), g = q('[data-g]'), ok = q('[data-ok]'), close = () => { removeEventListener('keydown', key, true); v.remove(); try { was.focus({preventScroll: true}); } catch (e) {} }, key = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } else if (e.key === 'Enter' && !ok.disabled && e.target.tagName === 'INPUT') ok.click(); }, tell = () => { w.a = (+h.value || 0) * 60 + (+m.value || 0); ok.disabled = !(w.a > 0); };
  if (w.a) { h.value = Math.floor((w.a + 0.5) / 60) || ''; m.value = Math.round(w.a) % 60; } if (w.r) g.value = w.r; h.oninput = m.oninput = tell; tell(); const keep = add => { PTL.l = PTL.l.filter(e => e.id !== t.id); if (add) PTL.l.unshift(add); ptKeep(); close(); facts(); toast(T(add ? 'Noted. Every other time now learns from it.' : 'Forgotten.')); }, r1 = x => Math.round(x * 10) / 10;
  ok.onclick = () => keep({id: t.id, t: Date.now(), n: (S.title || cur().title || T('Box')) + ' · ' + T('Box'), a: w.a, r: +g.value > 0 ? r1(+g.value) : undefined, m: r1(t.f.m), c: t.f.c, x: 0, w: r1(t.f.w), p: t.f.p}); if (q('[data-un]')) q('[data-un]').onclick = () => keep(null); v.onclick = e => { if (e.target === v || e.target.closest('[data-x]')) close(); }; addEventListener('keydown', key, true); document.body.append(v); if (!matchMedia('(pointer: coarse)').matches) h.focus();
}
$('stats').addEventListener('click', e => { if (e.target.closest('[data-f=time]')) timeAsk(); }); ptLoad(); addEventListener('storage', e => { if (e.key === PT_KEY) { ptLoad(); facts(); } });

/* ---- facts, warnings, single parts ---- */
const SHOP = {list: null, calc: null}, CUR = {TRY: ' ₺', USD: '$', EUR: '€'};
const spoolOf = c => { const h = filHex(c).toLowerCase(); return (SHOP.list || []).find(f => f.hex && f.hex.toLowerCase() === h); };
function facts() {
  const B = cur(), r = result(), out = [], f = (a, v, hot) => out.push(`<span class="fact${hot ? ' hot' : ''}">${esc(T(a))} <b>${esc(v)}</b></span>`), w = [];
  if (!B) { $('stats').innerHTML = `<span class="fact">${esc(T('Add rows to start.'))}</span>`; $('warns').innerHTML = ''; $('parts').innerHTML = ''; return; }
  const H = B.trays ? B.high : B.kind === 'stack' ? B.Hbox + (B.stackN - 1) * (B.trayMid.Hbox - S.lidT) : B.Hbox;
  f('Outside', loc(`${B.X.toFixed(0)} × ${B.Y.toFixed(0)} × ${H.toFixed(0)}`) + ' mm'); if (state.boxes.length > 1 && B.trays) f('Box', `${state.cur + 1} / ${state.boxes.length}`); if (B.kind === 'stack') f('Trays', String(B.stackN));
  f(B.fitsPlate ? 'Fits the plate' : 'Too big for the plate', B.fitsPlate ? '✓' : `${S.plate.x} × ${S.plate.y}`, !B.fitsPlate);
  const holds = (B.trays || [B]).flatMap(t => t.cols).flatMap(c => c.blocks).reduce((s, b) => { if (b.any) { if (b.kind !== 'pocket') s.a += b.n; } else if (b.kind === 'trough') s.b += b.n; else if (b.kind === 'wells') s.b += b.holds; else if (b.kind === 'bulk') { s.m += b.cap; } else if (b.n) { s.m += b.n; } return s; }, {m: 0, b: 0, a: 0}), mult = B.kind === 'stack' && !B.trays ? B.stackN : 1;
  if (holds.m) f('Minis', String(holds.m * mult)); if (holds.b) f('Bases', String(holds.b * mult)); if (holds.a) f('Pieces', String(holds.a * mult)); if (state.filled && B.rows.includes(state.filled.row)) f('The fill row got', String(state.filled.count));
  if (r) { const e = boxTime(r); f('Filament', `≈ ${Math.round(e.grams)} g`); out.push(`<button type="button" class="fact" data-f="time" title="${esc(T('Type in the real time'))}">${esc(T('Time'))} <b>${e.real ? '' : '≈ '}${esc(hm(e.real || e.min))}</b>${ic(e.real ? 'check' : 'pencil')}</button>`); if (r.plates.length > 1) f('Plates', String(r.plates.length));
    const s = spoolOf(S.colours.box), kg = s && s.price > 0 ? +s.price : SHOP.calc ? +SHOP.calc.kg || 0 : 0; if (kg) { const c = SHOP.calc && SHOP.calc.cur || 'TRY', v = (e.grams / 1000 * kg).toFixed(0); f('Plastic', c === 'TRY' ? loc(v) + CUR.TRY : (CUR[c] || '') + loc(v)); } }
  $('stats').innerHTML = out.join('');
  if (!B.fitsPlate) w.push('This box does not fit the plate: move rows to another box number or lower the counts.');
  if (B.X > 235.5 && B.fitsPlate) w.push('Wider than 235.5 mm: print it with the main nozzle only, not as a two-nozzle job.');
  if (B.trays) { const left = S.rows.filter((r, i) => +r.count > 0 && !state.boxes.some(b => b.rows.includes(i))); if (left.length) w.push('One row is too large for these trays: turn it into two rows, or print on a larger plate.'); }
  if (S.divider < 0.8) w.push('Ribs thinner than 0.8 mm are fragile with a 0.4 mm nozzle.');
  const bad = BUILT.get(sigOf(B)); if (bad && bad.error) w.push(bad.error); if (r) for (const p of r.parts) if (!/NoError|ok/i.test(p.status)) w.push(`${p.name}: ${p.status}`);
  $('warns').innerHTML = w.map(x => `<li>${esc(T(x))}</li>`).join('');
  $('parts').innerHTML = r ? r.parts.map((p, i) => `<button type="button" data-part="${i}">${esc(partName(p))}</button>`).join('') : '';
}
const partName = p => { const m = /^(separator|trough-follower|follower|divider|tray)-(.+)$/.exec(p.name); return (m ? T(m[1]) + '-' + m[2] : T(p.name)) + (p.count > 1 ? ' ×' + p.count : ''); };

/* ---- the plan from above, to scale; a tap on a compartment finds its row ---- */
const PLAN_FILL = {single: '.20', bulk: '.36', ready: '.30', flat: '.24', pile: '.34', line: '.22', rack: '.26', cells: '.18', pocket: '.12'};
function planInto(svg, B, thumb) {
  if (!B) { svg.setAttribute('viewBox', '0 0 100 40'); return; }
  const pad = thumb ? 1 : 6, y = v => B.Y - v, C = 'currentColor', n2 = v => +v.toFixed(2); svg.setAttribute('viewBox', `${-pad} ${-pad} ${n2(B.X + 2 * pad)} ${n2(B.Y + 2 * pad)}`);
  const lw = thumb ? Math.max(B.X, B.Y) / 190 : 0.35;
  let s = `<rect x="0" y="0" width="${n2(B.X)}" height="${n2(B.Y)}" rx="${B.R}" fill="var(--panel2)" stroke="${C}" stroke-width="${lw * 2}"/><rect x="${B.w}" y="${n2(y(B.wF + B.Yi))}" width="${n2(B.Xi)}" height="${n2(B.Yi)}" fill="var(--bg)" stroke="none"/>`;
  for (const col of B.cols) for (const b of col.blocks) {
    const x = b.x0, yy = y(b.y1), w = b.x1 - b.x0, h = b.y1 - b.y0; if (w < 0.1 || h < 0.1) continue; const base = b.kind === 'trough' || b.kind === 'wells';
    s += `<g${b.row !== undefined ? ` data-row="${b.row}"` : ''}><rect x="${n2(x)}" y="${n2(yy)}" width="${n2(w)}" height="${n2(h)}" fill="${b.kind === 'spare' ? 'none' : base ? C : 'var(--acc)'}" fill-opacity="${b.kind === 'spare' ? 0 : base ? '.10' : PLAN_FILL[b.kind] || '.2'}" stroke="${C}" stroke-opacity=".6" stroke-width="${lw}"${b.kind === 'spare' ? ' stroke-dasharray="1.6 1.4"' : ''}/>`;
    const L = (y0, o) => `<line x1="${n2(x)}" x2="${n2(x + w)}" y1="${n2(y0)}" y2="${n2(y0)}" stroke="${C}" stroke-opacity="${o}" stroke-width="${lw * 0.7}"/>`, O = (cy, r) => `<circle cx="${n2(x + w / 2)}" cy="${n2(cy)}" r="${n2(r)}" fill="none" stroke="${C}" stroke-opacity=".55" stroke-width="${lw}"/>`;
    if (b.kind === 'single') for (let i = 1; i < b.n; i++) s += L(y(b.y0 + i * b.gap + (i - 1) * b.d + b.d / 2), .45);
    if (b.kind === 'bulk') for (let i = 1; i < b.n; i++) s += L(y(b.y0 + 0.3 + i * (b.m.thick + S.bulkGap)), .22);
    if (b.kind === 'ready') for (let i = 0; i < b.n; i++) s += O(y(b.y0 + i * (b.pitch + b.d) + b.pitch / 2), b.m.D / 2);
    if (b.kind === 'wells') for (let i = 0; i < b.nw; i++) s += O(y(b.y0 + (b.m.D + b.wc) / 2 + 0.6 + i * b.pitch), (b.m.D + b.wc) / 2);
    if (b.kind === 'flat') s += O(y((b.y0 + b.y1) / 2), (b.m.D + 0.8) / 2);
    if (b.kind === 'slots') for (const [, px, py, q] of slotPieces(b)) { const a = q ? b.v : b.u, c = q ? b.u : b.v; s += `<rect x="${n2(px - a / 2)}" y="${n2(y(py) - c / 2)}" width="${n2(a)}" height="${n2(c)}" rx=".6" fill="${C}" fill-opacity=".28" stroke="${C}" stroke-opacity=".7" stroke-width="${lw}"/>`; }
    if (b.kind === 'cells') for (const [, px, py, q] of cellPieces(b)) { const a = q ? b.v : b.u, c = q ? b.u : b.v; s += `<rect x="${n2(px - a / 2)}" y="${n2(y(py) - c / 2)}" width="${n2(a)}" height="${n2(c)}" fill="none" stroke="${C}" stroke-opacity=".5" stroke-width="${lw}"/>`; }
    if (b.kind === 'rack') { const mid = (b.rot ? b.oy : b.ox) + b.w / 2; for (const [, a, t] of rackPieces(b)) s += b.rot ? `<rect x="${n2(b.ox + a - t / 2)}" y="${n2(y(mid) - b.D / 2)}" width="${n2(t * 0.94)}" height="${n2(b.D)}" fill="${C}" fill-opacity=".2" stroke="${C}" stroke-opacity=".3" stroke-width="${lw * 0.6}"/>` : `<rect x="${n2(mid - b.D / 2)}" y="${n2(y(b.oy + a) - t / 2)}" width="${n2(b.D)}" height="${n2(t * 0.94)}" fill="${C}" fill-opacity=".2" stroke="${C}" stroke-opacity=".3" stroke-width="${lw * 0.6}"/>`; }
    if (b.kind === 'line') for (const [, px, py, pw, pd, q] of linePieces(b)) { const a = q ? pd : pw, c = q ? pw : pd; s += `<rect x="${n2(px - a / 2)}" y="${n2(y(py) - c / 2)}" width="${n2(a)}" height="${n2(c)}" rx="0.8" fill="${C}" fill-opacity=".16" stroke="${C}" stroke-opacity=".4" stroke-width="${lw * 0.7}"/>`; }
    if (!thumb) { const lab = b.kind === 'spare' ? T('spare') : blockLabel(b, S), up = h > w * 1.7 && w < 26, W = up ? h : w, Hh = up ? w : h, fs = Math.max(2.4, Math.min(6, W / Math.max(3, lab.length) * 1.55, Hh * 0.42)), cx = n2(x + w / 2), cy = n2(yy + h / 2);
      if (lab && Hh > 5) s += `<text x="${cx}" y="${cy}"${up ? ` transform="rotate(-90 ${cx} ${cy})"` : ''} font-size="${n2(fs)}" text-anchor="middle" dominant-baseline="central" fill="${C}" font-family="Forge Stamp, Georgia, serif" stroke="var(--bg)" stroke-width="${n2(fs * .22)}" paint-order="stroke">${esc(lab)}</text>`; }
    s += '</g>';
  }
  if (!thumb) s += `<text x="${n2(B.X / 2)}" y="${n2(B.Y + 4.4)}" font-size="3.7" text-anchor="middle" fill="${C}" fill-opacity=".7" font-family="IBM Plex Mono, monospace">${esc(loc(B.X.toFixed(1) + ' × ' + B.Y.toFixed(1)))} mm · ${esc(T('front'))}</text>`;
  svg.innerHTML = s;
}
const legend = B => { if (!B) return ''; const k = new Set(B.cols.flatMap(c => c.blocks).filter(b => !b.name || b.kind === 'trough' || b.kind === 'wells').map(b => b.kind)), out = []; if (k.has('single')) out.push(`<b>M×12</b> ${esc(T('twelve single Medium slots'))}`); if (k.has('bulk')) out.push(`<b>M+15</b> ${esc(T('one slot for fifteen Medium minis'))}`); if (k.has('trough') || k.has('wells')) out.push(`<b>B25×20</b> ${esc(T('twenty Ø25 bases'))}`); return out.length ? esc(T('On the plan:')) + ' ' + out.join(' · ') : ''; };
$('plan').addEventListener('click', e => { const g = e.target.closest('[data-row]'); if (g) flashRow(+g.dataset.row); });
function flashRow(i) { const c = $('rows').children[i]; if (!c) return; if (form() === 'phone') { chip('Contents'); vMode('open'); } c.scrollIntoView({block: 'center', behavior: 'smooth'}); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }

/* ---- rows ---- */
const opt = (v, label, sel) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(label)}</option>`;
function anyRowHTML(r, i) {                             // things that are no minis: only what one can measure
  const F = (f, label, attrs, val, ph) => `<label><span>${esc(T(label))}</span><input ${attrs} data-i="${i}" data-f="${f}" value="${val ?? ''}" placeholder="${ph ?? ''}"></label>`, z = anySizes(r), N = 'type="number" inputmode="decimal" min="1" max="240" step="0.5"', own = r.each && r.each.length === z.n, many = own ? T('mixed') : '';
  let more = r.mode === 'rack' ? F('D', 'Across', N, z.D) + F('T', 'Thickness', 'type="number" inputmode="decimal" min="0.2" max="60" step="0.1"', own ? '' : z.T, many) + F('hole', 'Hole', 'type="number" inputmode="decimal" min="0" max="120" step="0.5"', r.hole, '0') : r.mode === 'slots' ? [['L', 'Slot length', 12, 40, 0.5, 'u'], ['W', 'Slot width', 1, 12, 0.1, 'v'], ['H', 'Slot depth', 4, 30, 0.5, 'deep'], ['T', 'Stone height', 0, 20, 0.5, 'st']].map(([f, n, a, b, s, k]) => F(f, n, `type="number" inputmode="decimal" min="${a}" max="${b}" step="${s}"`, slotDims(r)[k])).join('') + (r.count > 1 ? F('per', 'Together', 'type="number" inputmode="numeric" min="1" max="200" step="1"', r.per, T('all')) : '') : r.mode === 'cells' ? F('W', 'Width', N, z.W) + F('L', 'Depth', N, z.L) + F('H', 'Height', N, z.H) + F('per', 'Together', 'type="number" inputmode="numeric" min="1" max="200" step="1"', r.per, T('all')) : r.mode === 'line' ? F('W', 'Width', N, own ? '' : z.W, many) + F('L', 'Depth', N, own ? '' : z.L, many) + F('H', 'Height', N, z.H) : F('W', 'Width', N, z.W) + F('L', 'Depth', N, z.L) + (r.mode === 'pile' ? F('T', 'Thickness', 'type="number" inputmode="decimal" min="0.2" max="60" step="0.1"', own ? '' : z.T, many) : F('H', 'Height', N, z.H));
  more += `<label><span>${esc(T(S.grouping === 'trays' ? 'Tray' : 'Box'))}</span><select data-i="${i}" data-f="box">${opt('auto', T('Auto'), r.box || 'auto')}${[1, 2, 3, 4, 5, 6].map(n => opt(String(n), String(n), r.box)).join('')}</select></label>`;
  if (r.mode === 'pile' && S.grouping !== 'trays') more += F('per', 'Per pile', 'type="number" inputmode="numeric" min="1" max="200" step="1"', r.per, T('Auto'));
  return `<div class="rowc anyrow" data-r="${i}"><div class="top"><select data-i="${i}" data-f="mode" aria-label="${esc(T('Storage'))}" title="${esc(T(MODE_NOTE[r.mode]))}">${MODES.map(md => opt(md, T(MODE_NAME[md]), r.mode)).join('')}</select><button type="button" class="x" data-del="${i}" aria-label="${esc(T('Remove row'))}">${ic('x', 's')}</button></div>
    ${rowPics(r)}${rowMid(r, i)}<div class="adv n${(more.match(/<label>/g) || []).length}">${more}</div>${r.mode === 'line' ? `<label class="chk"><input type="checkbox" data-i="${i}" data-f="rib"${r.rib ? ' checked' : ''}><span>${esc(T('Low ribs between the rows'))}</span></label>` : ''}</div>`;
}
const rowPics = r => { const who = (r.who || []).map(([k, q]) => ({it: PACK.by.get(k), q})).filter(x => x.it && x.it.px); return who.length ? `<div class="rowpics">${who.slice(0, 14).map(x => `<span title="${esc(x.it.n)}"><canvas data-k="${esc(x.it.k)}"></canvas>${x.q > 1 ? `<i>${x.q}</i>` : ''}</span>`).join('')}${who.length > 14 ? `<em>+${who.length - 14}</em>` : ''}</div>` : ''; };
const rowMid = (r, i) => `<div class="mid"><span class="stepper"><button type="button" data-step="-1" data-i="${i}" aria-label="${esc(T('One fewer'))}">${ic('minus', 's')}</button><input type="number" inputmode="numeric" min="0" max="999" step="1" data-i="${i}" data-f="count" value="${+r.count || 0}" aria-label="${esc(T('How many'))}"><button type="button" data-step="1" data-i="${i}" aria-label="${esc(T('One more'))}">${ic('plus', 's')}</button></span><input type="text" maxlength="18" data-i="${i}" data-f="name" value="${esc(r.name || '')}" placeholder="${esc(T('Name'))}" aria-label="${esc(T('Name'))}" autocomplete="off" spellcheck="false"></div>`;
function rowHTML(r, i) {
  if (ANY.has(r.mode)) return anyRowHTML(r, i);
  const m = miniDims(r.cls, S, {D: r.D}), mode = r.mode, F = (f, label, attrs, val, ph) => `<label><span>${esc(T(label))}</span><input ${attrs} data-i="${i}" data-f="${f}" value="${val ?? ''}" placeholder="${ph ?? ''}"></label>`;
  let more = ''; if (mode !== 'bases') more += F('W', 'Width', 'type="number" inputmode="decimal" min="5" max="240" step="0.5"', r.W, m.defW) + F('H', 'Height', 'type="number" inputmode="decimal" min="5" max="240" step="0.5"', r.H, m.defH) + (mode === 'ready' ? '' : F('T', 'Thickness', 'type="number" inputmode="decimal" min="1" max="20" step="0.1"', r.T, miniDims(r.cls, S, {}).thick));
  more += `<label><span>${esc(T(S.grouping === 'trays' ? 'Tray' : 'Box'))}</span><select data-i="${i}" data-f="box" aria-label="${esc(T(S.grouping === 'trays' ? 'Tray' : 'Box no.'))}">${opt('auto', T('Auto'), r.box || 'auto')}${[1, 2, 3, 4, 5, 6].map(n => opt(String(n), String(n), r.box)).join('')}</select></label>`;
  if (r.D || mode === 'bases' || mode === 'ready' || mode === 'flat' || mode === 'tray') more += F('D', 'Base Ø', 'type="number" inputmode="decimal" min="10" max="150" step="1"', r.D, SIZE_CLASSES[r.cls].D);
  if (mode === 'bulk') more += F('perSlot', 'Per slot', 'type="number" inputmode="numeric" min="1" max="60" step="1"', r.perSlot ?? 10, 10) + F('dividers', 'Dividers', 'type="number" inputmode="numeric" min="0" max="12" step="1"', r.dividers ?? 0, 0) + (r.dividers > 0 ? F('labels', 'Divider labels', 'type="text" maxlength="80"', esc(r.labels || ''), 'A, B, C') : '');
  if (mode === 'flat') more += F('stack', 'Per pocket', 'type="number" inputmode="numeric" min="1" max="6" step="1"', r.stack ?? 2, 2);
  if (mode === 'bases') more += `<label><span>${esc(T('Storage'))}</span><select data-i="${i}" data-f="store">${opt('trough', T('Trough'), r.store || S.baseStore)}${opt('wells', T('Wells'), r.store || S.baseStore)}</select></label>` + ((r.store || S.baseStore) === 'wells' ? F('perWell', 'Per well', 'type="number" inputmode="numeric" min="1" max="40" step="1"', r.perWell, T('Auto')) : '');
  return `<div class="rowc" data-r="${i}"><div class="top"><select data-i="${i}" data-f="cls" aria-label="${esc(T('Size'))}">${CLASS_ORDER.map(c => opt(c, T(CLASS_NAME[c]), r.cls)).join('')}</select><select data-i="${i}" data-f="mode" aria-label="${esc(T('Storage'))}" title="${esc(T(MODE_NOTE[mode]))}">${MODES.map(md => opt(md, T(MODE_NAME[md]), mode)).join('')}</select><button type="button" class="x" data-del="${i}" aria-label="${esc(T('Remove row'))}">${ic('x', 's')}</button></div>
    ${rowPics(r)}${rowMid(r, i)}
    <div class="adv n${(more.match(/<label>/g) || []).length}">${more}</div>${S.fill.on ? `<label class="chk"><input type="radio" name="fillrow" data-i="${i}" data-f="fill"${r.fill ? ' checked' : ''}><span>${esc(T('Fill the box with these'))}</span></label>` : ''}</div>`;
}
function renderRows() { $('rows').innerHTML = S.rows.map(rowHTML).join('') || `<p class="note">${esc(T('Add rows to start.'))}</p>`; for (const c of $('rows').querySelectorAll('canvas[data-k]')) miniPic(c, PACK.by.get(c.dataset.k)); }

/* ---- the other controls ---- */
const LIDS = [['slide', 'Sliding lid', '<path d="M5 14h28v12H5zM9 8h28v5H9z"/><path d="M15 10.5h6"/>'], ['snap', 'Clasp lid', '<path d="M5 13h30v13H5zM4 7h32v5H4z"/><path d="M17 10.5h6v7h-6z"/>'], ['chest', 'Chest, clasps', '<path d="M5 15h25v11H5z"/><path d="M29.5 13.5 9.5 5l1.4-3.4L31 10z"/><path d="m10 5.500-3.500 3.500"/><circle cx="32" cy="13.500" r="1.700"/>'],
  ['chestBolt', 'Chest, bolt', '<path d="M5 15h25v11H5z"/><path d="M29.500 13.500 9.500 5l1.400-3.400L31 10z"/><path d="M2 5.500 7.500 7.800"/><circle cx="32" cy="13.500" r="1.700"/>'], ['twist', 'Twist lock', '<path d="M5 15h25v11H5z"/><path d="M29.500 13.500 9.500 5l1.400-3.400L31 10z"/><circle cx="7" cy="5.500" r="2.400"/><circle cx="32" cy="13.500" r="1.700"/>'], ['bolts', 'Twin bolts', '<path d="M7 13h26v13H7zM6 7h28v5H6z"/><path d="M2 9.500h5M33 9.500h5"/>'], ['none', 'No lid', '<path d="M5 12v14h30V12M13 12v14M20 12v14M27 12v14"/>']];
const SEGS = ['baseStore', 'artStyle', 'relief', 'grouping'];
const CHECKS = {autoBases: ['autoBases'], latch: ['latch'], frontTitle: ['frontTitle'], stackLip: ['stackLip'], gridfinity: ['gridfinity'], gfMagnets: ['gfMagnets'], thickScale: ['thickScale'], artLogo: ['art', 'logo'], artWm: ['art', 'wordmark'], artTitle: ['art', 'title'], artMap: ['art', 'map'], artPlan: ['art', 'plan'], lightFloor: ['lightFloor'], floorText: ['floorText'], fillOn: ['fill', 'on']};
const NUMS = {fillX: ['fill', 'x'], fillY: ['fill', 'y'], fillZ: ['fill', 'z']};
const ADV = [['Mini slots', [['clearT', 'Slot thickness clearance', 0.05, 0.1, 1], ['clearW', 'Slot side clearance', 0.05, 0, 3], ['bulkGap', 'Bulk gap per mini', 0.05, 0, 1], ['bulkSlack', 'Bulk slack', 0.1, 0, 5], ['folReach', 'Follower pawl reach', 0.05, 0.4, 0.95], ['topClear', 'Headroom', 0.1, 0.2, 5]]],
  ['Bases', [['troughClear', 'Trough clearance', 0.1, 0.2, 3], ['wellClear', 'Well clearance', 0.1, 0.2, 3]]],
  ['Lid', [['lidT', 'Sliding lid thickness', 0.2, 1.8, 4], ['lidClear', 'Lid sliding clearance', 0.05, 0.2, 1], ['latchBump', 'Latch bump height', 0.1, 0.4, 1.4], ['pipClear', 'Print-in-place clearance', 0.05, 0.15, 0.6], ['stackClear', 'Stacking clearance', 0.05, 0, 0.8], ['magFit', 'Press-fit clearance', 0.05, 0, 0.5]]],
  ['Walls', [['wall', 'Outer wall', 0.05, 1.2, 3], ['divider', 'Ribs and dividers', 0.05, 0.6, 2.5], ['floor', 'Floor', 0.2, 0.8, 3], ['ribFrac', 'Rib height share', 0.05, 0.3, 1], ['cornerR', 'Corner radius', 0.5, 0.5, 10], ['grooveD', 'Depth of the lid groove', 0.1, 0.6, 1.6]]]];
function renderAdv() {
  $('adv').innerHTML = ADV.map(([h, l]) => `<b>${esc(T(h))}</b>` + l.map(([k, n, st, a, b]) => `<label${S[k] !== DEFAULTS[k] ? ' class="own"' : ''}><span>${esc(T(n))}</span><input type="number" inputmode="decimal" data-adv="${k}" step="${st}" min="${a}" max="${b}" value="${S[k]}" title="${esc(T('Normally {0}', DEFAULTS[k]))}"></label>`).join('')).join('') +
    `<b>${esc(T('Print plate (mm)'))}</b>` + ['x', 'y', 'z'].map(a => `<label><span>${a.toUpperCase()}</span><input type="number" inputmode="numeric" data-plate="${a}" step="1" min="80" max="400" value="${S.plate[a]}"></label>`).join('') + `<label><span>${esc(T('Plate margin'))}</span><input type="number" inputmode="numeric" data-adv="margin" step="1" min="0" max="20" value="${S.margin}"></label>`;
}
const getP = path => path.reduce((o, k) => o[k], S), setP = (path, v) => { const last = path[path.length - 1]; path.slice(0, -1).reduce((o, k) => o[k], S)[last] = v; };
/* colours: the user's own shelf from the Workshop when there is one, otherwise the usual twelve */
const spools = () => (SHOP.list && SHOP.list.length ? SHOP.list.filter(f => !f.off).map(f => [Object.keys(FIL).find(k => FIL[k] === f.hex.toLowerCase()) || f.hex.toLowerCase(), f.k && f.n === f.k ? T(f.k) : f.n || f.hex, f.hex]) : Object.entries(FIL).map(([n, c]) => [n, T(n[0].toUpperCase() + n.slice(1)), c]));
function swatches(id, key) { const l = spools(), have = l.some(([v]) => v === S.colours[key]) || l.some(([, , c]) => c.toLowerCase() === filHex(S.colours[key]).toLowerCase()); if (!have) l.unshift([S.colours[key], S.colours[key], filHex(S.colours[key])]);
  $(id).innerHTML = l.map(([v, n, c]) => `<button type="button" data-sw="${key}" data-v="${esc(v)}" style="background:${c}" aria-label="${esc(n)}" title="${esc(n)}" aria-pressed="${v === S.colours[key] || c.toLowerCase() === filHex(S.colours[key]).toLowerCase()}"></button>`).join(''); }
const LID_INFO = {
  slide: ['Slides in from the front and clicks shut with the flex tab. Box and lid print separately.', 'Önden kayar, esnek dil tık diye kilitler. Kutu ve kapak ayrı basılır.'],
  snap: ['A lift-off lid held by clasps on the front and the back. The clasps print in place on the lid, hinged on cone pins, so they cannot come off; each one swings down under a bar on the box and clicks shut.', 'Önden ve arkadan mandallarla tutulan, çıkarılabilir kapak. Mandallar kapakta, konik pimlerle menteşeli olarak yerinde basılır, çıkmazlar; her biri kutudaki çubuğun altına iner ve tık diye kapanır.'],
  chest: ['Box and lid print as one piece, already hinged; clasps printed in place on the lid swing down under bars on the box and click shut.', 'Kutu ve kapak tek parça, menteşesiyle birlikte basılır; kapakta yerinde basılan mandallar kutudaki çubukların altına iner ve tık diye kapanır.'],
  chestBolt: ['Box and lid print as one piece, already hinged, with a slide bolt printed in place in the lid. Nothing to assemble.', 'Kutu ve kapak tek parça, menteşesiyle ve kapakta yerinde basılan sürgüyle birlikte basılır. Hiçbir şey takılmaz.'],
  twist: ['Box and lid print as one piece, already hinged; a quarter-turn wing knob in each lid lug wedges under a ledge on the box. The knobs drop in from above.', 'Kutu ve kapak tek parça, menteşesiyle birlikte basılır; kapak kulağındaki çeyrek tur kanatlı düğme kutudaki çıkıntının altına sıkışır. Düğmeler yukarıdan takılır.'],
  bolts: ['A lift-off lid with a slide bolt printed in place in each side. Push both bolts out to lock.', 'Çıkarılabilir kapak; her yanda yerinde basılan bir sürgü var. Kilitlemek için iki sürgüyü dışarı it.'],
  none: ['An open box: no lid.', 'Açık kutu: kapak yok.']};
function renderAll() {
  for (const k of SEGS) for (const b of $(k).querySelectorAll('button')) b.setAttribute('aria-pressed', String((k === 'artStyle' ? S.art.style : S[k]) === b.dataset.v));
  const tr = S.grouping === 'trays', lidK = tr ? 'slide' : S.lid; root.classList.toggle('trays', tr); $('trayOpts').hidden = !tr; $('frontNameF').hidden = !tr; $('groupNote').textContent = T({height: 'One box for each height. A row can also get a box number of its own.', one: 'Everything in one box.', trays: 'Trays of one size that slide onto each other and click shut, with one lid on top.'}[S.grouping] || ''); $('artPlanL').hidden = !S.plan;
  $('lid').innerHTML = LIDS.map(([v, n, d]) => `<button type="button" data-lid="${v}"${tr && v !== 'slide' ? ' disabled' : ''} aria-pressed="${lidK === v}"><svg viewBox="0 0 40 28" aria-hidden="true">${d}</svg><span>${esc(T(n))}</span></button>`).join('');
  for (const [id, path] of Object.entries(CHECKS)) $(id).checked = !!getP(path); for (const [id, path] of Object.entries(NUMS)) $(id).value = getP(path);
  $('title').value = currentTitle(); $('slideOpts').hidden = lidK !== 'slide' || tr; $('lidInfo').textContent = tr ? T('Every tray is the lid of the one below. Lift its tab with a fingernail and slide it off to the front.') : (LID_INFO[S.lid] || LID_INFO.slide)[LANG === 'tr' ? 1 : 0] + (S.lid !== 'slide' && S.lid !== 'none' ? ' ' + T(FRONT_CLOSURES.has(S.lid) ? 'Boxes with this lid stack flat, and the front carries the closure instead of a title.' : 'Boxes with this lid stack flat.') : ''); $('fillOpts').hidden = !S.fill.on; 
  $('artStyle').hidden = lidK === 'none'; for (const id of ['stackLip', 'gridfinity', 'gfMagnets']) $(id).closest('label').hidden = tr; $('gfMagnets').closest('label').hidden = tr || !S.gridfinity; $('fillPnl').hidden = tr; $('stackLip').closest('label').classList.toggle('dim', !['slide', 'none'].includes(S.lid)); $('frontTitle').closest('label').classList.toggle('dim', FRONT_CLOSURES.has(S.lid)); $('vGhost').setAttribute('aria-pressed', String(!!S.prev.ghosts));
  swatches('cBox', 'box'); swatches('cLid', 'lid'); swatches('cArt', 'art'); renderRows(); renderAdv(); packPanel();
}
/* trays are larger and heavier than a box: thicker walls and a deeper groove hold them */
function traysOn() { if (S.wall < TRAY_SET.wall) S.wall = TRAY_SET.wall; if (S.grooveD < TRAY_SET.grooveD) S.grooveD = TRAY_SET.grooveD; }
const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; };
function currentTitle() { if (S.grouping === 'trays') return S.title; const b = cur(); if (!b) return S.title; const t = S.boxTitles[state.cur]; return t !== undefined ? t : b.title; }
document.addEventListener('input', e => {
  const t = e.target; if (t.closest('.veil')) return;
  if (t.dataset.i !== undefined) {
    const r = S.rows[+t.dataset.i], f = t.dataset.f; if (!r) return;
    if (ANY.has(r.mode) && ['count', 'W', 'L', 'T', 'D'].includes(f)) for (const k of ['each', 'who', 'lay', 'tags', 'bits']) if ((k !== 'who' || f === 'count') && (k !== 'tags' || f === 'count')) delete r[k];      // sizes typed by hand hold for all pieces
    if (f === 'fill') { S.rows.forEach(x => delete x.fill); r.fill = true; } else if (f === 'rib') r.rib = t.checked ? 1 : 0;
    else if (['count', 'perSlot', 'dividers', 'stack', 'perWell', 'per'].includes(f)) { if (t.value === '') delete r[f]; else r[f] = Math.max(0, Math.round(num(t.value, 0))); }
    else if (['W', 'H', 'T', 'D', 'L', 'hole'].includes(f)) { if (t.value === '') delete r[f]; else r[f] = num(t.value, undefined); }
    else if (f === 'mode') modeSet(r, t.value); else r[f] = t.value; if (r.dice && f === 'count') r.tags = diceTags(r.count || 0);
    if (f === 'cls') { for (const k of ['W', 'H', 'T', 'D', 'who']) delete r[k]; }
    if (['mode', 'cls', 'store'].includes(f)) renderRows();
  }
  else if (t.dataset.adv) S[t.dataset.adv] = num(t.value, DEFAULTS[t.dataset.adv]); else if (t.dataset.plate) S.plate[t.dataset.plate] = num(t.value, 256);
  else if (CHECKS[t.id]) { setP(CHECKS[t.id], t.checked); if (t.id === 'fillOn' && t.checked && !S.rows.some(r => r.fill) && S.rows[0]) S.rows[0].fill = true; if (['fillOn', 'gridfinity'].includes(t.id)) renderAll(); }
  else if (NUMS[t.id]) setP(NUMS[t.id], num(t.value, getP(NUMS[t.id])));
  else if (t.id === 'title') { if (S.grouping === 'trays') S.title = t.value; else { S.boxTitles[state.cur] = t.value; if (state.cur === 0) S.title = t.value; } } else if (t.id === 'frontName') S.boxTitles['t' + trays()[state.tray].no] = t.value; else return;
  schedule();
});
/* another way to keep a row; what the sizes mean changes with it */
const ANY_NEW = {pile: {W: 50, L: 50, T: 4, count: 10}, line: {W: 25, L: 18, H: 40, count: 6, rib: 1}, rack: {D: 25, T: 3, count: 20}, cells: {W: 21, L: 21, H: 21, count: 7, per: 7, dice: 1, tags: diceTags(7)}, slots: {L: 24, W: 2.8, H: 13, T: 6.5, count: 1}, pocket: {W: 40, L: 40, H: 22, count: 1}};
function modeSet(r, m) { const was = ANY.has(r.mode), now = ANY.has(m); if (was || now) for (const k of ['W', 'L', 'H', 'T', 'D', 'each', 'who', 'lay', 'tags', 'bits', 'rib', 'per', 'hole', 'dice']) delete r[k]; r.mode = m; if (now) Object.assign(r, clone(ANY_NEW[m]), was && m !== 'cells' && m !== 'slots' ? {count: r.count} : {}); else if (!SIZE_CLASSES[r.cls]) { r.cls = 'medium'; r.count = Math.max(1, +r.count || 4); } }
document.addEventListener('change', e => { if (e.target.dataset.f === 'dividers' || e.target.dataset.f === 'count') renderRows(); if (e.target.dataset.adv) renderAdv(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, seg = b.closest('.seg');
  if (seg && SEGS.includes(seg.id)) { if (seg.id === 'artStyle') S.art.style = d.v; else S[seg.id] = d.v; if (seg.id === 'grouping') { state.tray = 0; if (d.v === 'trays') traysOn(); else if (S.wall === TRAY_SET.wall && S.grooveD === TRAY_SET.grooveD) { S.wall = DEFAULTS.wall; S.grooveD = DEFAULTS.grooveD; } } renderAll(); schedule(true); }
  else if (d.lid) { S.lid = d.lid; renderAll(); schedule(true); } else if (d.sw) { S.colours[d.sw] = d.v; renderAll(); vColour(); facts(); persist(); histMark(); }
  else if (d.del !== undefined) { S.rows.splice(+d.del, 1); renderRows(); schedule(true); toast(T('Row removed.'), {label: T('Undo'), action: undo, id: 'row'}); }
  else if (d.step) { const r = S.rows[+d.i]; r.count = Math.max(0, Math.min(999, (+r.count || 0) + +d.step * (r.dice ? 7 : 1))); if (r.dice) r.tags = diceTags(r.count); b.parentElement.querySelector('input').value = r.count; schedule(); }
  else if (d.tray !== undefined) { state.cur = +d.in; state.tray = +d.tray; if (V.mode !== 'plan' && V.mode !== 'open') vMode('open'); $('frontName').value = trays()[state.tray].title; showBox(); }
  else if (d.box !== undefined) { state.cur = +d.box; $('title').value = currentTitle(); showBox(); } else if (d.part !== undefined) partSave(+d.part);
  else if (d.apply) applyMeasured(d.apply); else if (d.pack) packRows(d.pack);
});
$('addRow').onclick = () => { const l = S.rows[S.rows.length - 1]; S.rows.push({cls: l ? l.cls : 'medium', mode: 'single', count: 4, box: l ? l.box : 'auto'}); renderRows(); schedule(true); const c = $('rows').lastElementChild; if (c) { c.scrollIntoView({block: 'nearest', behavior: 'smooth'}); c.classList.add('flash'); } };

/* ---- the Dungeon Master's box: what comes to the table, by numbers. The sizes are the usual ones, and every row can be changed afterwards ---- */
const DM_L = [['heroes', 'Heroes', 'Medium, standing on their bases', 5, 1], ['monsters', 'Monsters', 'Medium, standing on their bases', 12, 1], ['large', 'Large monsters', 'Lying on their bases', 2, 1], ['dice', 'Sets of dice', 'Seven dice, each in a place of its own', 2, 1], ['tokens', 'Tokens', '25 mm, on edge like chips', 20, 5], ['rings', 'Condition rings', 'For 25 mm bases, on edge', 12, 4], ['cards', 'Cards', '63 × 88 mm, in a pile', 40, 10], ['pens', 'Pens', 'Up to 15 cm long', 2, 1]], TRAY_MAX = [['', 'As it comes'], ['225x165', 'About A5'], ['190x145', 'Smaller, more trays']], NOTE_L = [['', 'No notebook'], ['a6', 'Notebook A6'], ['a5', 'Notebook A5']];
const DMS = {title: '', max: '225x165', note: '', own: true, n: Object.fromEntries(DM_L.map(d => [d[0], d[3]]))}, upper = s => String(s).toLocaleUpperCase(LANG === 'tr' ? 'tr-TR' : 'en-US');
function dmRows(o = DMS) {
  const n = o.n, l = [], own = o.own && PACK.items.length, add = (k, r) => { if (n[k] > 0) l.push(r); };
  if (own) l.push(...packMix(PACK.items)); else { add('heroes', {cls: 'medium', mode: 'ready', count: n.heroes, name: upper(T('Heroes'))}); add('monsters', {cls: 'medium', mode: 'ready', count: n.monsters, name: upper(T('Monsters'))}); add('large', {cls: 'large', mode: 'flat', stack: 2, count: n.large, name: upper(T('Large'))}); }
  add('dice', {mode: 'cells', count: 7 * n.dice, per: 7, W: 21, L: 21, H: 21, dice: 1, tags: diceTags(7 * n.dice), name: upper(T('Dice'))}); if (!own || !l.some(r => r.mode === 'rack' && !r.hole)) add('tokens', {mode: 'rack', count: n.tokens, D: 25, T: 2.4, name: upper(T('Tokens'))}); if (!own || !l.some(r => r.mode === 'rack' && r.hole)) add('rings', {mode: 'rack', count: n.rings, D: 36, T: 2.4, hole: 25.5, name: upper(T('Rings'))});
  add('cards', {mode: 'pile', count: n.cards, W: 64, L: 89, T: 0.34, name: upper(T('Cards'))}); if (n.pens > 0) l.push({mode: 'pocket', count: 1, W: Math.max(18, 11 * n.pens + 4), L: 152, H: 14, name: upper(T('Pens'))}); if (o.note) l.push({mode: 'pile', count: 1, W: o.note === 'a5' ? 149 : 106, L: o.note === 'a5' ? 211 : 149, T: 10, up: 1, name: upper(T('Notebook'))}); return l;
}
const dmSet = (o = DMS) => ({grouping: 'trays', title: upper(o.title || T('Dungeon Master')).slice(0, 24), boxTitles: {}, rows: dmRows(o), autoBases: true, trayMax: o.max ? o.max.split('x').map(Number) : undefined, plan: undefined, leaf: undefined});
function dmOpen() {
  try { const o = JSON.parse(lsGet('forge-dmbox') || 'null'); if (o) { Object.assign(DMS, o, {n: Object.assign({}, DMS.n, o.n)}); } } catch (e) {} $('opener').hidden = true; const v = document.createElement('div'), was = document.activeElement, sum = PACK.items.reduce((s, i) => s + i.q, 0); v.className = 'veil'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', T('Dungeon Master’s box'));
  v.innerHTML = `<div class="dlg full dmbox"><div class="row nowrap"><h2 class="grow">${esc(T('Dungeon Master’s box'))}</h2><button type="button" class="ghost icon" data-x aria-label="${esc(T('Close'))}">${ic('x')}</button></div><div class="dbody"><div class="dmcols"><div class="stack"><label class="fld"><span>${esc(T('Name of your campaign'))}</span><input type="text" maxlength="24" data-title value="${esc(DMS.title)}" placeholder="${esc(T('Dungeon Master'))}" autocomplete="off" spellcheck="false"></label>${sum ? `<label class="chk"><input type="checkbox" data-own${DMS.own ? ' checked' : ''}><span>${esc(T('Pack the {0} pieces that came from the suite, at their real sizes', sum))}</span></label>` : ''}<div class="dml">${DM_L.map(([k, n, d]) => `<div class="dmr" data-k="${k}"><span class="grow"><b>${esc(T(n))}</b><small>${esc(T(d))}</small></span><span class="stepper"><button type="button" data-by="-1" aria-label="${esc(T('One fewer'))}">${ic('minus', 's')}</button><input type="number" inputmode="numeric" min="0" max="300" aria-label="${esc(T(n))}"><button type="button" data-by="1" aria-label="${esc(T('One more'))}">${ic('plus', 's')}</button></span></div>`).join('')}</div><div class="two">${[['note', NOTE_L, 'Notebook'], ['max', TRAY_MAX, 'Size of the trays']].map(([k, l, n]) => `<label class="fld"><span>${esc(T(n))}</span><select data-s="${k}">${l.map(([a, b]) => opt(a, T(b), DMS[k])).join('')}</select></label>`).join('')}</div></div><div class="dmpic"><div class="dmtr" data-tr></div><p class="note" data-say></p></div></div></div><div class="row act"><span class="note grow" data-n>${esc(T('You can change every row afterwards.'))}</span><button type="button" class="primary" data-ok>${ic('box')}<span>${esc(T('Make the box'))}</span></button></div></div>`;
  const q = s => v.querySelector(s); let t = 0; const close = () => { clearTimeout(t); removeEventListener('keydown', key, true); v.remove(); try { was.focus({preventScroll: true}); } catch (e) {} }, key = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, keepIt = () => lsSet('forge-dmbox', JSON.stringify(DMS));
  const draw = () => { const own = DMS.own && PACK.items.length; for (const r of v.querySelectorAll('.dmr')) { const k = r.dataset.k, i = r.querySelector('input'); if (document.activeElement !== i) i.value = DMS.n[k]; r.hidden = !!own && ['heroes', 'monsters', 'large'].includes(k); } keepIt(); clearTimeout(t); t = setTimeout(() => { const s = normalize({...clone(DEFAULTS), ...dmSet()}); s.wall = Math.max(s.wall, TRAY_SET.wall); s.grooveD = Math.max(s.grooveD, TRAY_SET.grooveD); let l = []; try { l = planBoxes({...s, locale: LANG}); } catch (e) { console.error(e); } const tr = l.flatMap(b => b.trays || []), h = q('[data-tr]'); h.innerHTML = ''; const keep = S; S = s; for (const x of tr) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); g.setAttribute('class', 'plan'); g.style.aspectRatio = (x.X + 12) + '/' + (x.Y + 12); planInto(g, x); h.append(g); } h.classList.toggle('one', tr.length === 1); S = keep; q('[data-say]').textContent = l.length ? T(tr.length === 1 ? '{0} tray, {1} mm in all' : '{0} trays, {1} mm in all', tr.length, loc(l.map(b => `${b.X.toFixed(0)} × ${b.Y.toFixed(0)} × ${b.high.toFixed(0)}`).join(' + '))) : T('Nothing in it yet.'); q('[data-ok]').disabled = !l.length; }, 180); };
  v.oninput = e => { const r = e.target.closest('.dmr'); if (r) DMS.n[r.dataset.k] = Math.max(0, Math.min(300, Math.round(num(e.target.value, 0)))); else if (e.target.dataset.title !== undefined) DMS.title = e.target.value; else if (e.target.dataset.s) DMS[e.target.dataset.s] = e.target.value; else if (e.target.dataset.own !== undefined) DMS.own = e.target.checked; draw(); };
  v.onclick = e => { if (e.target === v || e.target.closest('[data-x]')) return close(); const b = e.target.closest('[data-by]'); if (b) { const r = b.closest('.dmr'), k = r.dataset.k, st = DM_L.find(d => d[0] === k)[4]; DMS.n[k] = Math.max(0, Math.min(300, DMS.n[k] + +b.dataset.by * st)); r.querySelector('input').value = DMS.n[k]; draw(); } else if (e.target.closest('[data-ok]')) { close(); use({...S, ...dmSet(), kept: undefined}, T('Your box is ready. Every tray shows what belongs where.')); } }; addEventListener('keydown', key, true); document.body.append(v); draw(); if (FINE) q('[data-title]').focus();
}
/* boxes of a kind of their own have a window of their own in the suite */
function suite(h) { if (!ALONE) location.href = '../#' + h; else if (FOLDER && FOLDER.forge) location.href = encodeURI(FOLDER.forge) + '#' + h; else toast(T('This needs the whole suite.')); }
$('dmBtn').onclick = dmOpen; for (const b of document.querySelectorAll('#special [data-go]')) b.onclick = () => suite(b.dataset.go);

/* ---- undo and redo ---- */
const HIST = {u: [], r: [], now: ''};
function histMark() { const j = JSON.stringify({...S, prev: 0}); if (j === HIST.now) return; if (HIST.now) { HIST.u.push(HIST.now); if (HIST.u.length > 100) HIST.u.shift(); HIST.r.length = 0; } HIST.now = j; histBtns(); }
const histBtns = () => { $('undo').disabled = !HIST.u.length; $('redo').disabled = !HIST.r.length; };
function histGo(a, b) { clearTimeout(timer); histMark(); if (!a.length) return; b.push(HIST.now); HIST.now = a.pop(); const prev = S.prev; S = normalize(JSON.parse(HIST.now)); S.prev = prev; HIST.now = JSON.stringify({...S, prev: 0}); histBtns(); renderAll(); schedule(true); }
const undo = () => histGo(HIST.u, HIST.r), redo = () => histGo(HIST.r, HIST.u); $('undo').onclick = undo; $('redo').onclick = redo;
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('opener').hidden) { $('opener').hidden = true; return; } const typing = e.target.closest && e.target.closest('input:not([type=checkbox]):not([type=radio]),select,textarea'), k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); keep(); return; } if (typing) return; if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); } else if (!e.ctrlKey && !e.metaKey && !e.altKey && '123'.includes(k)) vMode(['open', 'shut', 'plate'][+k - 1]); });

/* ---- my boxes, ready-made ones, settings files, codes and links ---- */
function use(o, msg) { S = normalize(o); state.cur = state.tray = 0; if (S.grouping === 'trays') traysOn(); renderAll(); schedule(true); $('opener').hidden = true; if (msg) toast(msg, {label: T('Undo'), action: undo, id: 'use'}); }
async function keep() { const l = await kvGet('boxes', []), t = S.title || T('Box'), i = l.findIndex(b => b.id === S.kept); if (i < 0) S.kept = newId(); const o = {id: S.kept, n: t, s: {...clone(S), prev: undefined}, u: Date.now()}, ks = new Set(S.rows.flatMap(r => [...(r.who || []).map(w => w[0]), ...(r.lay || []).flat().map(q => q[0])])), pk = PACK.items.filter(i => ks.has(i.k)).map(({u8, tex, ...i}) => i); if (pk.length) o.pack = pk; if (i < 0) l.push(o); else l[i] = o; await kvSet('boxes', l); persist(); HIST.now = JSON.stringify({...S, prev: 0}); toast(T(i < 0 ? '“{0}” is kept under Open.' : '“{0}” is updated.', t)); }
$('keepBtn').onclick = keep;
async function opener() {
  const box = $('openList'); box.innerHTML = ''; $('opener').hidden = false; const mine = (await kvGet('boxes', [])).slice().sort((a, b) => b.u - a.u), sec = (h, l) => { if (!l.length) return; const t = document.createElement('h3'); t.textContent = T(h); const g = document.createElement('div'); g.className = 'boxgrid'; for (const c of l) g.append(c); box.append(t, g); };
  const card = (n, s, run, del) => { const c = document.createElement('div'); c.className = 'boxcard'; const b = document.createElement('button'); b.type = 'button'; let B = null, k = 0; try { const l = planBoxes({...normalize(s), locale: LANG}); B = l[0]; k = l.length; } catch (e) {} const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); planInto(v, B && B.trays ? B.trays[0] : B, true);
    const i = document.createElement('span'); i.innerHTML = `<b>${esc(n)}</b><small>${B ? `${B.X.toFixed(0)} × ${B.Y.toFixed(0)} × ${(B.high || B.Hbox).toFixed(0)} mm${B.trays && B.trays.length > 1 ? ' · ' + esc(T('{0} trays', B.trays.length)) : ''}${k > 1 ? ' · ' + esc(T('{0} boxes', k)) : ''}` : ''}</small>`; b.append(v, i); b.onclick = run; c.append(b); if (del) { const x = document.createElement('button'); x.type = 'button'; x.className = 'ghost icon del'; x.innerHTML = ic('trash', 's'); x.setAttribute('aria-label', T('Delete')); x.onclick = del; c.append(x); } return c; };
  sec('My boxes', mine.map(m => card(m.n, m.s, () => { if (m.pack) { packTake({items: m.pack}); kvSet('boxlist', {t: Date.now(), items: m.pack}); } use({...m.s, kept: m.id, prev: S.prev}, T('“{0}” is open.', m.n)); }, async () => { const l = await kvGet('boxes', []), i = l.findIndex(b => b.id === m.id), old = l.splice(i, 1)[0]; await kvSet('boxes', l); opener(); toast(T('“{0}” is deleted.', m.n), {label: T('Undo'), id: 'del', action: async () => { const q = await kvGet('boxes', []); q.push(old); await kvSet('boxes', q); if (!$('opener').hidden) opener(); }}); })));
  { const c = card(T('Dungeon Master’s box'), {...DEFAULTS, ...dmSet({title: '', max: '225x165', note: '', own: false, n: Object.fromEntries(DM_L.map(d => [d[0], d[3]]))}), wall: 2.2, grooveD: 1.2}, dmOpen); c.querySelector('small').textContent = T('You say what goes in'); sec('Made for you', [c]); }
  sec('Ready-made', Object.entries(PRESETS).map(([n, p]) => card(T(n), {...DEFAULTS, ...clone(p)}, () => use({...S, grouping: 'height', plan: undefined, leaf: undefined, ...(S.grouping === 'trays' && p.grouping !== 'trays' ? {wall: DEFAULTS.wall, grooveD: DEFAULTS.grooveD} : {}), ...clone(p), kept: undefined}, T('“{0}” is open.', T(n))))));
}
$('openBtn').onclick = opener; $('opener').addEventListener('click', e => { if (e.target === $('opener') || e.target.closest('[data-x]')) $('opener').hidden = true; });
$('reset').onclick = () => use({prev: S.prev}, T('Everything is back to the start.'));
const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function slim() { const f = normalize(fresh()), o = {v: S.v, tolV: S.tolV}; for (const k of Object.keys(S)) if (!['prev', 'kept'].includes(k) && JSON.stringify(S[k]) !== JSON.stringify(f[k])) o[k] = k === 'rows' ? S.rows.map(({who, lay, ...r}) => r) : S[k]; return o; }
const HOME = location.protocol === 'file:' ? 'https://berkayra.github.io/berkaymakes-mini-maker/box/' : location.origin + location.pathname;
$('copyLink').onclick = async () => { const url = HOME + '#s=' + b64u(JSON.stringify(slim())); if (navigator.share && !FINE) { try { await navigator.share({title: S.title || 'Box', url}); return; } catch (e) { if (e && e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); toast(T('Link copied. It opens this box on any device.')); } catch (e) { $('code').value = url; opener(); } };
function readCode(t) { t = String(t || '').trim(); const m = /[#&]s=([\w-]+)/.exec(t); const o = JSON.parse(t[0] === '{' ? t : unb64u(m ? m[1] : t)); if (!o || typeof o !== 'object' || (o.rows && !Array.isArray(o.rows))) throw new Error('code'); return o; }
$('applyCode').onclick = () => { try { use(readCode($('code').value), T('Box opened.')); $('code').value = ''; } catch (e) { toast(T('That code could not be read')); } };
$('code').addEventListener('keydown', e => { if (e.key === 'Enter') $('applyCode').click(); });
$('loadJson').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) openSettings(f); };
async function openSettings(f) { try { const o = JSON.parse(await f.text()); if (!Array.isArray(o.rows)) throw 0; use(o, T('Box opened.')); } catch (er) { toast(T('That file is not a settings file')); } }
const bslug = s => (String(s || 'box').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'box');
$('saveJson').onclick = () => save(bslug(S.title || 'mini-box') + '-settings.json', new Blob([JSON.stringify({...S, kept: undefined}, null, 1)], {type: 'application/json'}), m => toast(m));

/* ---- downloads ---- */
async function work(btn, fn) { if (btn.disabled) return; btn.disabled = true; $('busy').hidden = false; say(T('Building…')); try { await fn(); } catch (e) { console.error(e); toast(T(e.message)); } btn.disabled = false; $('busy').hidden = true; say(''); }
$('dl').onclick = () => work($('dl'), async () => { if (!state.boxes.length) return; const r = await eng({do: 'zip', boxes: state.boxes, P: P(), settings: JSON.stringify({...S, kept: undefined}, null, 1)}); await save(`${bslug(S.title || cur().title || 'mini-boxes')}-boxes.zip`, new Blob([r.data], {type: 'application/zip'}), m => toast(m)); });
$('kitBtn').onclick = () => work($('kitBtn'), async () => { const r = await eng({do: 'kit', P: P()}); await save('mini-box-tolerance-test.zip', new Blob([r.data], {type: 'application/zip'}), m => toast(m)); });
$('lidKitBtn').onclick = () => work($('lidKitBtn'), async () => { const r = await eng({do: 'lids', P: P()}); await save('mini-box-lids-test.zip', new Blob([r.data], {type: 'application/zip'}), m => toast(m)); });
async function partSave(i) { const r = await eng({do: 'stl', B: cur(), P: P(), i}); await save(r.name, new Blob([r.data], {type: 'model/stl'}), m => toast(m)); }

/* ---- measuring Mini Maker downloads and pictures ---- */
let MEAS = [];
async function measure(files) {
  const set = files.find(f => /\.json$/i.test(f.name)); if (set) return openSettings(set);
  for (const f of files) try {
    if (/\.zip$/i.test(f.name)) { const {id, ok, ...rec} = await eng({do: 'measure', buf: await f.arrayBuffer(), name: f.name}); MEAS.push(rec); continue; }
    const url = URL.createObjectURL(f), img = new Image(); await new Promise((ok, bad) => { img.onload = ok; img.onerror = bad; img.src = url; });
    const W = Math.min(1600, img.naturalWidth || 800), H = Math.round(W * (img.naturalHeight || 800) / (img.naturalWidth || 800)), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, W, H); URL.revokeObjectURL(url);
    const d = cx.getImageData(0, 0, W, H).data; let x0 = W, x1 = -1, y0 = H, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) throw new Error('empty'); MEAS.push({name: f.name, aspect: (x1 - x0 + 1) / (y1 - y0 + 1), cls: null});
  } catch (e) { console.warn(e); MEAS.push({name: f.name, err: true}); }
  if (form() === 'phone') chip('Contents'); renderMeasured(); $('measured').scrollIntoView({block: 'nearest'});
}
function renderMeasured() {
  if (!MEAS.length) { $('measured').innerHTML = ''; return; }
  $('measured').innerHTML = `<table>${MEAS.map(m => m.err ? `<tr><td>${esc(m.name)}</td><td>${esc(T('Could not read'))}</td></tr>` : `<tr><td>${esc(m.name)}${m.cls ? ' · ' + esc(T(CLASS_NAME[m.cls] || m.cls)) : ''}</td><td>${m.W ? loc(`${m.W} × ${m.H} × ${m.T} mm`) : `${esc(T('Width'))} = ${loc(m.aspect.toFixed(2))} × ${esc(T('Height'))}`}</td></tr>`).join('')}</table><div class="row"><select id="measRow" aria-label="${esc(T('Row'))}">${S.rows.map((r, i) => opt(i, `${i + 1}. ${T(CLASS_NAME[r.cls])} · ${T(MODE_NAME[r.mode])}${r.name ? ' · ' + r.name : ''}`, 0)).join('')}</select><button type="button" data-apply="row">${esc(T('Set this row to fit them'))}</button><button type="button" data-apply="new">${esc(T('Add a row for these'))}</button></div>`;
}
function applyMeasured(how) {
  const ok = MEAS.filter(m => !m.err); MEAS = []; if (!ok.length) return renderMeasured(); let r = how === 'new' ? null : S.rows[+$('measRow').value];
  if (!r) { r = {cls: (ok.find(m => m.cls) || {}).cls || 'medium', mode: 'single', count: ok.length, box: 'auto'}; S.rows.push(r); }
  const md = miniDims(r.cls, S, {}), up = v => Math.ceil(v * 2) / 2; r.W = up(Math.max(...ok.map(m => m.W || m.aspect * md.figH))); if (ok.some(m => m.H)) r.H = up(Math.max(...ok.map(m => m.H || md.H))); if (ok.some(m => m.T)) r.T = Math.max(...ok.filter(m => m.T).map(m => m.T));
  renderRows(); schedule(true); renderMeasured();
}
$('measFile').onchange = e => { measure([...e.target.files]); e.target.value = ''; };
{ const on = v => $('drop').classList.toggle('on', v), has = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files'); let k = 0;
  addEventListener('dragenter', e => { if (has(e)) { k++; on(true); } }); addEventListener('dragleave', e => { if (has(e) && --k <= 0) { k = 0; on(false); } }); addEventListener('dragover', e => { if (has(e)) e.preventDefault(); }); addEventListener('drop', e => { if (!has(e)) return; e.preventDefault(); k = 0; on(false); measure([...e.dataTransfer.files]); }); }

/* ---- minis sent over from the Mini Maker, the Gallery or the Plate Planner: real sizes, real pictures ---- */
const PACK = {items: [], by: new Map(), how: 'auto', n: ''};
const unB64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function packTake(v) { PACK.n = v && typeof v.n === 'string' ? upper(v.n).slice(0, 14) : ''; PACK.items = (v && Array.isArray(v.items) ? v.items : []).filter(i => i && i.W > 0 && i.H > 0 && i.w > 0 && i.h > 0 && (SIZE_CLASSES[i.cls] || i.px || i.vx)); PACK.by = new Map(PACK.items.map(i => [i.k, i])); }
function miniPic(c, it) { if (!it) return; c.width = it.W; c.height = it.H; const g = c.getContext('2d'), m = g.createImageData(it.W, it.H), px = it.u8 || (it.u8 = unB64(it.px)), pal = it.pal.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); for (let i = 0; i < px.length; i++) if (px[i]) { const q = pal[px[i] - 1] || [0, 0, 0]; m.data.set([q[0], q[1], q[2], 255], i * 4); } g.putImageData(m, 0, 0); }
/* a set from the Terrain Maker: rows, name and plan of a dungeon, in trays */
function setTake(o) {
  const P = setParams(S, o); if (!P.rows.length) return false; S = normalize(P); if (!S.prev.ghosts) S.prev.ghosts = true; delete S.kept; state.cur = state.tray = 0; renderAll(); schedule(true); return true;
}
const PACKS = [['auto', 'Best fit'], ['single', 'Slots'], ['ready', 'On bases'], ['flat', 'Flat']], packOn = () => PACK.items.length && !S.plan && S.grouping !== 'trays' && S.rows.some(r => r.who && r.who.some(([k]) => PACK.by.has(k)));
/* a short name for the lid: what comes before a comma or a bracket, cut between words */
const brief = n => { let t = String(n).replace(/\s*[·•]\s*/g, ' ').split(/[,(:]/)[0].trim() || String(n).trim(); if (t.length > 16) { const c = t.slice(0, 17), i = c.lastIndexOf(' '); t = i > 5 ? c.slice(0, i) : c.slice(0, 16); } return t.toLocaleUpperCase(LANG === 'tr' ? 'tr-TR' : 'en-US'); };
function packPanel() { const h = $('handoff'), n = PACK.items.reduce((s, i) => s + i.q, 0); h.hidden = !packOn(); if (h.hidden) return; h.innerHTML = `<div class="row nowrap"><b class="grow">${esc(T('{0} minis from the Mini Maker', n))}</b><button type="button" class="ghost" id="packAgain">${esc(T('Change'))}</button></div><div class="seg wide">${PACKS.map(([k, t]) => `<button type="button" data-pack="${k}" aria-pressed="${PACK.how === k}">${esc(T(t))}</button>`).join('')}</div>`; $('packAgain').onclick = () => $('fromMinis').click(); }
const STD_NAMES = ['PARTY', 'GAME NIGHT', 'HEROES', 'BASES', 'DRAGONS', 'MINIS', 'MİNİLER', 'CHESS', 'SATRANÇ', ''], PACK_MODE = {tiny: 'single', small: 'single', medium: 'single', large: 'flat', huge: 'tray', gargantuan: 'tray'};
/* minis and other things together, in trays: minis on their bases, round things on edge, flat ones in piles, 3D pieces each in a place of its own */
function packMix(items) {
  const rows = [], up = v => Math.ceil(v * 2) / 2, qty = l => l.reduce((s, i) => s + i.q, 0), who = l => l.map(i => [i.k, i.q]), one = (l, t) => l[0].g && l.every(i => i.g === l[0].g) ? upper(l[0].g).slice(0, 18) : l.length === 1 ? brief(l[0].n) : upper(T(t)), max = (l, f) => Math.max(...l.map(f)), by = (l, f) => { const m = new Map(); for (const i of l) { const k = f(i); if (!m.has(k)) m.set(k, []); m.get(k).push(i); } return [...m.values()]; };
  for (const l of by(items.filter(i => !i.kind && SIZE_CLASSES[i.cls]).sort((a, b) => CLASS_ORDER.indexOf(a.cls) - CLASS_ORDER.indexOf(b.cls)), i => i.cls + '|' + i.D)) { const big = l[0].D > 34, r = {cls: l[0].cls, mode: big ? 'flat' : 'ready', count: qty(l), name: one(l, 'Minis'), W: up(max(l, i => i.w)), H: up(max(l, i => i.h + i.tab)), T: +max(l, i => i.t).toFixed(1), D: l[0].D, who: who(l)}, top = max(l, i => i.top || 0); if (top) r.top = top; if (big) r.stack = l[0].D > 60 ? 1 : 2; rows.push(r); }
  for (const l of by(items.filter(i => i.kind === 'rack'), i => i.g || Math.round(i.D) + '|' + (i.hole ? 1 : 0))) { l.sort((a, b) => b.q - a.q); rows.push({mode: 'rack', count: qty(l), D: max(l, i => i.D), hole: l[0].hole || undefined, T: max(l, i => i.t), each: l.flatMap(i => Array(i.q).fill(i.t)), who: who(l), name: one(l, l[0].hole ? 'Rings' : 'Tokens')}); }
  const flat = items.filter(i => i.kind === 'pile').sort((a, b) => b.w * b.h - a.w * a.h), piles = []; for (const i of flat) { const p = piles.find(p => i.w <= p.w + 0.01 && i.h <= p.h + 0.01 && i.w >= 0.62 * p.w && i.h >= 0.62 * p.h); if (p) p.l.push(i); else piles.push({w: i.w, h: i.h, l: [i]}); }
  for (const p of piles) { const l = p.l.flatMap(i => Array(i.q).fill(i)); rows.push({mode: 'pile', count: l.length, W: p.w, L: p.h, T: max(p.l, i => i.t), each: l.map(i => i.t), lay: l.map(i => [[i.k, +((p.w - i.w) / 2).toFixed(2), +((p.h - i.h) / 2).toFixed(2), i.w, i.h, 0]]), who: [], hex: l[0].pal && l[0].pal[0], name: one(p.l, 'Flat things')}); }
  const solid = items.filter(i => i.kind === 'cells').sort((a, b) => b.w * b.d - a.w * a.d), sets = []; for (const i of solid) { const s = sets.find(s => i.w >= 0.6 * s.w && i.d >= 0.6 * s.d && i.w <= s.w + 0.01 && i.d <= s.d + 0.01); if (s) s.l.push(i); else sets.push({w: i.w, d: i.d, l: [i]}); }
  for (const s of sets) { const each = s.l.flatMap(i => Array.from({length: i.q}, () => [i.w, i.d])); rows.push({mode: 'cells', count: each.length, per: each.length > 12 ? 8 : undefined, W: s.w, L: s.d, H: max(s.l, i => i.h), each, who: who(s.l), name: one(s.l, 'Things')}); }
  return rows;
}
function packRows(how, first) {
  if (PACK.items.some(i => i.kind)) { S = normalize({...S, grouping: 'trays', plan: undefined, leaf: undefined, boxTitles: {}, rows: packMix(PACK.items), autoBases: true, title: PACK.n || (STD_NAMES.includes(S.title) ? upper(T('Minis')) : S.title), kept: undefined}); traysOn(); state.cur = state.tray = 0; if (!S.prev.ghosts) S.prev.ghosts = true; renderAll(); schedule(true); if (first) toast(T('{0} pieces are in the box, at their real sizes.', PACK.items.reduce((s, i) => s + i.q, 0)), {label: T('Undo'), action: undo, id: 'use'}); return; }
  PACK.how = how; lsSet('forge-box-pack', how); const rows = [], up = v => Math.ceil(v * 2) / 2 , big = c => c === 'huge' || c === 'gargantuan';
  const row = (l, mode, extra) => { const q = l.reduce((s, i) => s + i.q, 0), c = l[0].cls, d = SIZE_CLASSES[c]; const r = {cls: c, mode, count: q, W: up(Math.max(...l.map(i => i.w))), H: up(Math.max(...l.map(i => i.h + i.tab))), T: +Math.max(...l.map(i => i.t)).toFixed(1), name: l.length === 1 ? brief(l[0].n) : '', box: 'auto', who: l.map(i => [i.k, i.q])}; if (Math.abs(l[0].D - d.D) > 0.5) r.D = l[0].D; const top = Math.max(...l.map(i => i.top || 0)); if (top) r.top = top; rows.push(Object.assign(r, extra)); };
  for (const c of CLASS_ORDER) for (const D of [...new Set(PACK.items.filter(i => i.cls === c).map(i => i.D))]) {
    let l = PACK.items.filter(i => i.cls === c && i.D === D), mode = how === 'auto' || (big(c) && how !== 'single') ? PACK_MODE[c] : how;
    if (how === 'auto' && mode === 'single') { for (const i of l.filter(i => i.q >= 5)) row([i], 'bulk', {perSlot: Math.min(15, i.q)}); l = l.filter(i => i.q < 5); }
    if (mode === 'tray') { for (const i of l) row([i], 'tray'); continue; } if (!l.length) continue;
    l.sort((a, b) => b.w - a.w); const groups = [[]]; for (const i of l) { const g = groups[groups.length - 1]; if (g.length && i.w < 0.74 * g[0].w && g.reduce((s, x) => s + x.q, 0) >= 2) groups.push([i]); else g.push(i); }      // wide minis and slim ones get their own slots
    for (const g of groups) row(g, mode, mode === 'flat' ? {stack: g.reduce((s, i) => s + i.q, 0) > 1 ? 2 : 1} : {});
  }
  if (S.grouping === 'trays') { S.grouping = 'height'; S.wall = DEFAULTS.wall; S.grooveD = DEFAULTS.grooveD; } delete S.plan; delete S.leaf; S.rows = rows; S.boxTitles = {}; if (PACK.n) S.title = PACK.n; else if (STD_NAMES.includes(S.title)) S.title = LANG === 'tr' ? 'MİNİLER' : 'MINIS'; S.autoBases = how !== 'ready'; delete S.kept; state.cur = 0; if (!S.prev.ghosts) S.prev.ghosts = true;
  renderAll(); schedule(true); if (first) toast(T('{0} minis are in the box, at their real sizes.', PACK.items.reduce((s, i) => s + i.q, 0)), {label: T('Undo'), action: undo, id: 'use'});
}
const ALONE = !!window.BOX_ALONE, FOLDER = window.FORGE_FOLDER || null;      // an offline file, and the files beside it
$('fromMinis').onclick = $('addPack').onclick = () => { if (!ALONE) location.href = '../#pack'; else if (FOLDER && FOLDER.forge) location.href = encodeURI(FOLDER.forge) + '#pack'; else toast(T('This needs the whole suite. Here you can drop Mini Maker downloads instead.')); };
