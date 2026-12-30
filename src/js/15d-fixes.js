/* ================= your own corrections: a mini of the Gallery, changed in the Pixel Editor and saved in its place =================
   FIX.l: id of the mini -> {n, z, w, h, p, f, b, u: what the Gallery keeps about a mini, t: when it was saved, o: the sign of the drawing it was made from, c: the part of the Gallery it is in}.
   FIX.h: id -> every version that was ever saved, the oldest first, each one with its time t; org: the drawing of the Gallery it began with. FIX.gone: id -> when it was taken back.
   The corrections stay in this browser, in two places, and are in the backup; with a key they also go into the repository for good, for every device and for the archive (08b-hub.js, 15e-forgood.js). The models of the Gallery carry them, so every tool uses them; the drawing of the Gallery waits in m.was */
const FIX = {l:{}, h:{}, gone:{}, ready:null, bar:''}, FIX_K = ['n', 'z', 'w', 'h', 'p', 'f', 'b', 'u', 'r'], fixN = () => Object.keys(FIX.l).length, fixWas = m => m.was ? Object.assign({}, m, m.was) : m;
/* the second copy, for the day the store of the browser fails */
const fixLs = () => { try { const v = JSON.parse(lsGet('forge-fixes') || 'null'); return v && v.l && typeof v.l === 'object' ? v : null; } catch (e) { return null; } };
const fixLoad = () => FIX.ready || (FIX.ready = kvGet('fixes').then(v => { const q = fixLs(); if (q && (+q.at || 0) > (+(v && v.at) || 0)) v = fixJoin(v, q); for (const [id, q] of Object.entries(v && v.l || {})) { const c = fixClean(q); if (c) FIX.l[id] = c; } FIX.h = fixHist(v && v.h); FIX.gone = Object.assign({}, v && v.gone); }));
/* the versions, only what belongs there; none is lost when two states come together */
const fixHist = h => { const o = {}; for (const [id, l] of Object.entries(h || {})) { const m = (Array.isArray(l) ? l : []).map(q => { const c = fixClean(q); return c && q.org ? Object.assign(c, {org:1}) : c; }).filter(Boolean).sort((a, b) => a.t - b.t); if (m.length) o[id] = m; } return o; }, fixState = () => ({v:1, l:FIX.l, h:FIX.h, gone:FIX.gone});
/* what another window has saved comes along. gone: taken back here. false: nothing could be kept */
async function fixStore(gone = []) {
  const at = Date.now(); for (const id of gone) FIX.gone[id] = at; for (const id of Object.keys(FIX.l)) delete FIX.gone[id]; const put = v => Object.assign(fixJoin(v, fixState()), {at}); let v = null, kept = false; try { v = await kvEdit('fixes', put); kept = true; dbStay(); } catch (e) { console.warn(e); } if (!v) v = put(fixLs()); try { localStorage.setItem('forge-fixes', JSON.stringify({v:1, l:v.l, gone:v.gone, at})); kept = true; } catch (e) { lsSet('forge-fixes', null); } fixTake(v.l); FIX.h = fixHist(v.h); FIX.gone = v.gone; hubSoon(); return kept;
}
/* a version for the history: the drawing of the Gallery before the first one, then every one that was saved. The same drawing twice counts once */
function fixNote(m, q) {
  const org = fixWas(m), l = (FIX.h[m.id] || []).slice(), first = l.filter(x => x.org).pop(), base = () => { const c = fixClean({n:org.n, z:org.z, w:org.w, h:org.h, p:org.p, f:galGrid(org, 'f'), b:galGrid(org, 'b'), u:org.u, t:q.t - 1, c:q.c}); return c ? Object.assign(c, {org:1}) : null; }; if (!first || fixSign(first) !== fixSign(org)) { const b = base(); if (b) l.push(b); }
  const last = l[l.length - 1]; if (last && !last.org && fixSame(last, q)) l.pop(); l.push(Object.assign({}, q)); FIX.h[m.id] = l;
}
/* corrections from another window: on the list, and onto the minis that are loaded */
function fixTake(l) { let n = 0; for (const [id, q] of Object.entries(l || {})) { const h = FIX.l[id]; if (h && (+h.t || 0) >= (+q.t || 0)) continue; const c = fixClean(q); if (!c) continue; FIX.l[id] = c; n++; for (const m of fixLists().flat()) if (m.id === id) fixPut(m, c); } return n; }
document.addEventListener('forge-other', async e => { if (e.detail !== 'fixes' || !FIX.ready) return; const v = await kvGet('fixes'); if (v && fixTake(v.l) && VIEW === 'gallery') { galSide(); galRender(true); } });
/* a correction from a file: only what belongs there */
function fixClean(q) {
  if (!q || !(q.w > 0 && q.h > 0 && q.w <= 512 && q.h <= 512) || !Array.isArray(q.p) || !q.p.length || q.p.length > 12 || !q.p.every(hexOK)) return null; const n = q.w * q.h, ok = s => typeof s === 'string' && s.length === n && [...s].every(c => { const v = galDigit(c, 0); return v >= 0 && v <= q.p.length; }); if (!ok(q.f) || !ok(q.b)) return null;
  return {n:String(q.n || 'mini').slice(0, 60), z:SIZES[q.z] ? q.z : 'medium', w:q.w, h:q.h, p:q.p.slice(), f:q.f, b:q.b, u:Array.isArray(q.u) ? q.u.filter(i => Number.isInteger(i) && i >= 0 && i < n) : undefined, t:+q.t || Date.now(), o:String(q.o || '').slice(0, 16), c:String(q.c || '').slice(0, 24)};
}
/* what a drawing looks like, as a short sign: the same for the same picture, however its colours are numbered */
function fixSign(m) {
  const F = galGrid(m, 'f'), B = galGrid(m, 'b'), up = new Set(m.u || []), hx = m.p.map(h => parseInt(h.slice(1), 16) + 1), W = m.w, bb = bbox(Uint8Array.from({length:W * m.h}, (_, i) => galDigit(F, i)), W, m.h); if (!bb) return ''; let h = 0x811c9dc5; const add = v => { h = Math.imul(h ^ (v & 65535), 0x01000193); h = Math.imul(h ^ (v >>> 16), 0x01000193); }; add(bb.w); add(bb.h);
  for (let y = bb.y; y < bb.y + bb.h; y++) for (let x = bb.x; x < bb.x + bb.w; x++) { const i = y * W + x, a = galDigit(F, i), b = galDigit(B, y * W + W - 1 - x); add(a ? hx[a - 1] + (up.has(i) ? 1 << 25 : 0) : 0); add(a ? hx[(b || 1) - 1] : 0); } return (h >>> 0).toString(36);
}
const fixSame = (a, b) => a.n === b.n && (a.z || 'medium') === (b.z || 'medium') && fixSign(a) === fixSign(b);
/* a correction takes its place. false: the Gallery has the same drawing by now */
function fixPut(m, q) { const org = fixWas(m); if (fixSame(org, q)) { fixOff(m); return false; } if (!m.was) { m.was = {}; for (const k of FIX_K) m.was[k] = m[k]; } Object.assign(m, {n:q.n, z:q.z, w:q.w, h:q.h, p:q.p, f:q.f, b:q.b, u:q.u, r:0, fx:q.t, nw:q.o !== fixSign(org) ? 1 : 0}); return true; }
function fixOff(m) { if (m.was) Object.assign(m, m.was); delete m.was; delete m.fx; delete m.nw; }
/* every part of the Gallery passes through here when it is loaded. c: which part */
function fixOn(models, c) { const gone = []; for (const m of models) m.ck = c; if (fixN()) for (const m of models) { const q = FIX.l[m.id]; if (q && !fixPut(m, q)) { delete FIX.l[m.id]; gone.push(m.id); } } if (gone.length) { fixStore(gone); setTimeout(() => toast(T(gone.length === 1 ? 'One of your corrections is now part of the Gallery.' : '{0} of your corrections are now part of the Gallery.', gone.length)), 600); } return models; }
const fixLists = () => GAL.data ? [GAL.data.models, ...[...GAL.chunks.values()].map(c => c.models || [])] : [];
/* a drawing as the Gallery keeps it: cut to the figure, only the colours that occur; the back as one sees it */
function fixPack(d) {
  const bb = bbox(d.f, d.W, d.H); if (!bb) return null; const {w, h} = bb, F = [], B = [], u = [], used = new Set(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = d.f[(bb.y + y) * d.W + bb.x + x], q = v === RAISED ? 1 : v; if (v === RAISED) u.push(y * w + x); F.push(q); if (q) used.add(q); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = bb.x + w - 1 - x, r = (bb.y + y) * d.W, v = !d.f[r + X] ? 0 : d.b ? d.b[r + d.W - 1 - X] || 1 : 1, q = v === RAISED ? 1 : v; B.push(q); if (q) used.add(q); }
  const ks = [...used].sort((a, b) => a - b), no = new Map(ks.map((k, i) => [k, String.fromCharCode(48 + i)])), enc = a => a.map(v => v ? no.get(v) : '.').join(''); return {n:d.name, z:d.cls, w, h, p:ks.map(k => d.pal[k - 1]), f:enc(F), b:enc(B), u:u.length ? u : undefined};
}
async function fixModel(id, c) { if (!GAL.data) { if (!(await lockGate('gallery'))) return null; await galLoad(); } const l = c && (GAL.data.chunks || []).some(x => x.id === c) ? await galChunk(c) : GAL.data.models; return l.find(m => m.id === id) || null; }
/* is this still the drawing that the Gallery shows? */
function fixAsIs(d) { for (const l of fixLists()) { const m = l.find(m => m.id === d.gid); if (m) { const q = fixPack(d); return !!q && fixSign(q) === fixSign(m); } } return true; }
/* ---- on the drawing board ---- */
function fixOpen(it) { const d = galDoc(it); d.fix = 1; closeSheet(true); return docOpen(d, 'draw'); }
async function fixSave() {
  const from = E.from; if (!from) return false; commitFloat(); if (E.pages.back) syncBack(); const q = fixPack(docSnap()); if (!q) { toast(T('Draw something first.')); return false; } let m = null; try { m = await fixModel(from.id, from.c); } catch (e) { console.warn(e); } if (!m) { toast(T('This mini is not in the Gallery any more. Keep it in My minis instead.')); return false; }
  if (!(await lockProve(T('A correction changes the Gallery itself. Enter the Gallery password to save “{0}”.', q.n), 'Save the correction'))) return false;
  Object.assign(q, {t:Date.now(), o:fixSign(fixWas(m)), c:from.c || ''}); fixNote(m, q); const on = fixPut(m, q); if (on) FIX.l[m.id] = q; else delete FIX.l[m.id]; const kept = await fixStore(on ? [] : [m.id]); if (!kept) { toast(T('This browser could not keep your “{0}”. Save it as a file now.', q.n), {id:'keep', sticky:true, label:T('Save as a file'), action:fixFile}); return false; } if (E.from) { E.fix = true; E.from.s = docSig(docSnap()); } tapeKeep(0); edTouch(); docState();
  if (!on) toast(T('This is the drawing of the Gallery again, so there is no correction.'), {id:'keep', label:T('Show'), action:() => fixShow(m)}); else hubSaid(q.n, () => fixShow(m)); return true;
}
/* go to the mini in the Gallery */
function fixShow(m) { const c = (GAL.data.chunks || []).find(x => x.id === m.ck); GAL.set = m.s; if (c) GAL.ver[m.s] = c.id; GAL.q = ''; $('galQ').value = ''; GAL.star = false; GAL.size = ''; $('galSize').value = ''; GAL.sel = itSet(m); go('gallery'); galSide(); galRender(); galInfo(GAL.sel); const e = GAL.cards.get(GAL.sel.key + '|' + (m.fx || '')); if (e && e.isConnected) e.scrollIntoView({block:'center'}); }
/* Keep was pressed on a mini that came out of the Gallery: where to? true: it is dealt with */
async function fixAsk() {
  if (!E.from || docHere()) return false; if (E.fix && VIEW === 'draw') { await fixSave(); return true; } if (!E.fix && !docDirty()) return false; const a = await ask({title:T('Where should “{0}” go?', E.name || 'mini'), text:T('As a correction it takes the place of the drawing in the Gallery, and every tool uses it. The drawing of the Gallery can come back at any time.'), ok:T('Correct the Gallery'), more:T('Into My minis')}); if (a === true) { await fixSave(); return true; } return a !== 'more';
}
/* the line above the drawing while a mini of the Gallery is being corrected */
function fixBar() {
  if (TASK.on) { FIX.bar = ''; return; } const on = !!(E.fix && E.from), dirty = on && docDirty(), k = on ? [E.from.id, E.name, dirty, !!FIX.l[E.from.id], hubWord(), LANG].join('|') : ''; if (k === FIX.bar) return; FIX.bar = k; const b = $('edTask'); b.hidden = !on; $('tabEditor').classList.toggle('fixing', on); b.innerHTML = ''; if (!on) return;
  const w = el$('div', 'grow', `<b>${esc(T('Correcting “{0}”', E.name || 'mini'))}</b><span>${esc(T(dirty ? 'Not saved yet.' : FIX.l[E.from.id] ? hubWord() : 'Change what you like. It keeps its place in the Gallery.'))}</span>`), r = el$('div', 'edtaskb'), save = btn$('Save the correction', 'check', fixSave, 'primary'); save.disabled = !dirty; save.dataset.tip = 'edFixSave'; r.append(dirty ? btn$('Leave it', 'x', fixLeave) : btn$('To the Gallery', 'gallery', fixLeave), save); b.append(w, r);
}
async function fixLeave() {
  const from = E.from; if (!from) return; if (docDirty()) { const a = await ask({title:T('Save the correction?'), text:T('Without saving, the changes to “{0}” go to “Put away by itself”.', E.name || 'mini'), ok:T('Save the correction'), more:T('Do not save')}); if (a === false) return; if (a === true) { if (!(await fixSave())) return; } else docStash(); }
  E.from = null; E.fix = false; edTouch(); docState(); let m = null; try { m = await fixModel(from.id, from.c); } catch (e) {} if (m) fixShow(m); else go('gallery');
}
/* ---- in the Gallery ---- */
function fixInfo(it, box, btn, row) {
  const m = it.m, q = FIX.l[m.id]; if (!m.was || !q) { box.append(btn('Correct this mini', 'pencil', () => fixOpen(it))); return; }
  const p = document.createElement('div'); p.className = 'fixn'; p.innerHTML = `<b>${ic('pencil')}${esc(T('Your correction'))}</b><span>${esc(day(q.t))}${m.nw ? ' · ' + esc(T('The Gallery has a newer drawing by now. Compare them below.')) : ''}</span>`; p.append(row('two', btn('Go on correcting', 'pencil', () => fixOpen(it)), btn('Take the original back', 'undo', () => fixBack(m)))); box.append(p);
}
async function fixBack(m) { const q = FIX.l[m.id]; if (!q || !(await lockProve(T('This changes the Gallery itself. Enter the Gallery password to take the original of “{0}” back.', q.n), 'Take the original back'))) return; delete FIX.l[m.id]; fixOff(m); await fixStore([m.id]); fixFresh(m); toast(T('The drawing of the Gallery is back.'), {label:T('Undo'), action:async () => { const r = Object.assign({}, q, {t:Date.now()}); FIX.l[m.id] = r; fixPut(m, r); await fixStore(); fixFresh(m); }}); }
function fixFresh(m) { if (GAL.set === 'fixes' && !fixN()) GAL.set = m ? m.s : 'all'; galSide(); galRender(true); if (m && GAL.sel && GAL.sel.m === m) { const l = galItems().some(i => i.m === m); GAL.sel = l ? itSet(m) : null; galInfo(GAL.sel); if (!GAL.sel) closeSheet(); } }
/* all corrections as one file, and back from it */
async function fixFile() { const d = new Date(), z = n => String(n).padStart(2, '0'); await save(`berkaymakes-corrections_${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.forge`, new Blob([JSON.stringify({forge:1, kind:'fixes', v:1, made:d.toISOString(), l:FIX.l, h:FIX.h})], {type:'application/json'}), m => toast(m)); }
/* two sets of corrections become one: the later correction of a mini counts, every version stays */
const fixJoin = hubJoin;
(window.__fileKinds = window.__fileKinds || []).push(async j => {
  if (!j || j.kind !== 'fixes' || !j.l || typeof j.l !== 'object') return false; if (!(await lockProve(T('Corrections change the Gallery itself. Enter the Gallery password to take over what is in this file.'), 'Take them over'))) return true; await fixLoad(); let n = 0; FIX.h = fixHist(fixJoin(fixState(), {h:j.h}).h); for (const [id, q] of Object.entries(fixJoin({l:FIX.l}, {l:j.l}).l)) { if (FIX.l[id] === q) continue; const c = fixClean(q); if (c) { FIX.l[id] = c; n++; } }
  if (!n) { toast(T('There is nothing new in this file.')); return true; } for (const l of fixLists()) for (const m of l) { const q = FIX.l[m.id]; if (q && !fixPut(m, q)) delete FIX.l[m.id]; } await fixStore(); if (GAL.data || LOCK_KEY) { try { await galLoad(); } catch (e) {} if (GAL.data) GAL.set = 'fixes'; } go('gallery'); galSide(); galRender(); toast(T(n === 1 ? 'One correction taken over.' : '{0} corrections taken over.', n)); return true;
});
$('galFixSave').onclick = fixFile; $('galFixFind').onclick = () => lostOpen(); $('galFixHub').onclick = () => hubOpen(); act$('Gallery', 'My corrections', 'pencil', async () => { await fixLoad(); if (!GAL.data && !(await galUnlock())) return; go('gallery'); if (fixN()) galGo('fixes'); else toast(T('No corrections yet. Open a mini of the Gallery and press “Correct this mini”.'), {sticky:false}); });
