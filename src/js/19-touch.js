/* ================= touch: gestures on the canvas, and the phone's one-section-at-a-time Mini Maker ================= */
(() => {
/* ---- phone: the settings as sections you tap or swipe through ---- */
const cards = [...document.querySelectorAll('#miniDocks .card')], chips = $('mChips'), box = document.createElement('div'); box.id = 'miniPhone'; document.querySelector('.mini').append(box);
const ORDER = ['cFigure', 'cSize', 'cColours', 'cBase', 'cCheck'], byId = id => cards.find(c => c.id === id); let cur = Math.max(0, Math.min(4, +(lsGet('lmm-m-card') || 0)));
for (const id of ORDER) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.c = id; b.textContent = byId(id).dataset.short; chips.append(b); phoneMoves.push([id, 'miniPhone']); }
phoneMoves.push(['lineup', 'lineupPhone'], ['shareImg', 'dlRow'], ['toPlate', 'dlRow'], ['edDockA', 'edPhoneDocks'], ['edDockB', 'edPhoneDocks'], ['edNew', 'edPhoneRow'], ['edGalAdd', 'edPhoneRow']);
const hold = document.createElement('div'); hold.id = 'edPhoneDocks'; const park = document.createElement('div'); park.hidden = true; park.append(hold); document.body.append(park);
const up = document.querySelector('label.btn > #upFront').parentElement; up.id = 'upFrontBtn'; const op = document.querySelector('label.btn > #edOpen').parentElement; op.id = 'edOpenBtn'; phoneMoves.push(['upFrontBtn', 'upRow'], ['upPhotoBtn', 'upRow'], ['edOpenBtn', 'edPhoneRow'], ['edPhotoBtn', 'edPhoneRow']);
/* the photo library has its own button on touch screens; it hands its picture to the matching open button */
for (const [p, t] of [['upFrontPh', 'upFront'], ['upBackPh', 'upBack'], ['edOpenPh', 'edOpen']]) $(p).addEventListener('change', () => { const fs = [...$(p).files].slice(0, 2); if (!fs.length) return; try { const d = new DataTransfer(); fs.forEach(f => d.items.add(f)); $(t).files = d.files; } catch (e) { return; } $(p).value = ''; $(t).dispatchEvent(new Event('change', {bubbles:true})); });
function showCard(i) { cur = Math.max(0, Math.min(ORDER.length - 1, i)); ORDER.forEach((id, k) => { const c = byId(id); c.classList.toggle('on', k === cur); if (form() === 'phone') c.open = true; }); [...chips.children].forEach((b, k) => b.setAttribute('aria-selected', k === cur)); const b = chips.children[cur]; if (b) chips.scrollTo({left:b.offsetLeft - 40, behavior:'smooth'}); lsSet('lmm-m-card', cur); requestAnimationFrame(() => { try { draw2(); } catch (e) {} }); }
chips.onclick = e => { const b = e.target.closest('button'); if (b) { showCard(ORDER.indexOf(b.dataset.c)); document.querySelector('.mini').scrollTo({top:0, behavior:'smooth'}); } }; showCard(cur);
let sw = null; box.addEventListener('touchstart', e => { sw = null; if (e.touches.length !== 1 || e.target.closest('input[type=range],.lineup,.fitrow canvas,textarea')) return; sw = {x:e.touches[0].clientX, y:e.touches[0].clientY, t:Date.now()}; }, {passive:true});
box.addEventListener('touchend', e => { if (!sw) return; const q = e.changedTouches[0], dx = q.clientX - sw.x, dy = q.clientY - sw.y; if (Math.abs(dx) > 60 && Math.abs(dx) > 1.6 * Math.abs(dy) && Date.now() - sw.t < 700) showCard(cur + (dx < 0 ? 1 : -1)); sw = null; }, {passive:true});
/* drag the bar under the preview to make it bigger or smaller; double-tap it to switch */
const grab = $('mGrab'); let gd = null, gTap = 0; grab.addEventListener('pointerdown', e => { try { grab.setPointerCapture(e.pointerId); } catch (er) {} gd = {y:e.clientY, h:$('stageHome').offsetHeight, moved:false}; grab.classList.add('on'); });
grab.addEventListener('pointermove', e => { if (!gd) return; const dy = e.clientY - gd.y; if (Math.abs(dy) > 4) gd.moved = true; if (gd.moved) { mvh = Math.max(0.24, Math.min(0.7, (gd.h + dy) / innerHeight)); sizeStage(); } });
const grabEnd = () => { if (!gd) return; grab.classList.remove('on'); if (!gd.moved) { const now = Date.now(); if (now - gTap < 350) { mvh = mvh > 0.47 ? 0.32 : 0.62; sizeStage(); gTap = 0; } else gTap = now; } gd = null; lsSet('lmm-m-vh', mvh.toFixed(3)); }; grab.addEventListener('pointerup', grabEnd); grab.addEventListener('pointercancel', grabEnd);
/* the editor's panels open in the sheet */
$('edPanelsBtn').onclick = () => { openSheet('draw', T('Colours, palettes and saving'), hold); if (!hold.dataset.once) { hold.dataset.once = 1; $('pLive').open = false; } };
document.addEventListener('forge-form', () => { if (form() !== 'phone') { if (hold.parentElement !== park) park.append(hold); ORDER.forEach(id => { byId(id).open = true; }); } else showCard(cur); });
$('edToMini').addEventListener('click', () => closeSheet(true)); $('edOpen').addEventListener('change', () => closeSheet());
/* double-tap the 3D preview to reset the camera */
const c3 = $('c3d'); let tap3 = {t:0, x:0, y:0}, d3 = null;
c3.addEventListener('pointerdown', e => { d3 = {x:e.clientX, y:e.clientY, t:Date.now(), multi:d3 && d3.live > 0, live:(d3 ? d3.live : 0) + 1}; });
c3.addEventListener('pointerup', e => { if (!d3 || e.pointerType === 'mouse') return; d3.live = Math.max(0, d3.live - 1); const still = Math.hypot(e.clientX - d3.x, e.clientY - d3.y) < 10 && Date.now() - d3.t < 300 && !d3.multi; if (!still) { tap3.t = 0; return; }
  const now = Date.now(); if (now - tap3.t < 350 && Math.hypot(e.clientX - tap3.x, e.clientY - tap3.y) < 30) { tap3.t = 0; viewReset(); vib(10); } else tap3 = {t:now, x:e.clientX, y:e.clientY}; });
/* the words on the 3D picture go for good once the mini has been turned */
$('viewHint').classList.toggle('gone', !!lsGet('forge-turned'));
c3.addEventListener('pointerup', e => { if (d3 && !lsGet('forge-turned') && Math.hypot(e.clientX - d3.x, e.clientY - d3.y) > 24) { lsSet('forge-turned', '1'); $('viewHint').classList.add('gone'); } });

/* ---------- canvas gestures ---------- */
// fit the drawing to the phone screen whenever the canvas changes size (first open, rotating the phone, the keyboard)
let fitW = 0, fitH = 0;
new ResizeObserver(() => { const w = ec.clientWidth, h = ec.clientHeight; if (!w || !h || $('tabEditor').hidden) return;
  if (Math.abs(w - fitW) > 30 || Math.abs(h - fitH) > 60) { fitW = w; fitH = h; edFit(); edDraw(); } }).observe(ec);
/* A touch does not paint straight away: the stroke starts once the finger moves or rests for a moment.
   A second finger landing in that window turns the touch into a pan/zoom, so a pinch never leaves paint behind.
   The fill tool only fills on a tap. Strokes that already started are still undone if a second finger lands. */
const LP_TOOLS = ['pencil', 'eraser', 'line', 'rect', 'ellipse'];
const DEFER = ['pencil', 'eraser', 'line', 'rect', 'ellipse', 'fill', 'swap', 'select', 'move'];
const HOLD = 110, SLOP = 7;
const G = {pts:new Map(), max:0, t0:0, moved:0, view:null, redo:null, lp:0, used:false};
let pend = null;
function replayDown(p, quiet) {                                   // hand the held-back touch to the editor
  const ev = new PointerEvent('pointerdown', {pointerId:p.id, pointerType:'touch', isPrimary:true, clientX:p.x, clientY:p.y, button:0, buttons:1, bubbles:true, cancelable:true});
  ev.__mReplay = true; const t = E.tool; if (quiet) E.tool = '__wait'; ec.dispatchEvent(ev); if (quiet) E.tool = t; }
function startPend() { if (!pend) return; const p = pend; pend = null; clearTimeout(p.timer); replayDown(p, false); loupe(); }
ec.addEventListener('pointerdown', e => {                         // capture: runs before the editor's own handler
  if (e.pointerType !== 'touch' || e.__mReplay) return;
  if (!G.pts.size) { G.max = 0; G.t0 = performance.now(); G.moved = 0; G.used = false; G.view = {Z:E.Z, ox:E.ox, oy:E.oy}; G.redo = E.redo.slice(); }
  G.pts.set(e.pointerId, {x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY});
  G.max = Math.max(G.max, G.pts.size); clearTimeout(G.lp);
  if (G.pts.size === 1 && DEFER.includes(E.tool)) {
    e.stopImmediatePropagation();
    pend = {id:e.pointerId, x:e.clientX, y:e.clientY, fill:E.tool === 'fill' || E.tool === 'swap'};
    if (!pend.fill) pend.timer = setTimeout(startPend, HOLD);
    if (LP_TOOLS.includes(E.tool)) { const id = e.pointerId; G.lp = setTimeout(() => longPress(id), 480); }
    return;
  }
  if (G.pts.size >= 2) { hideLoupe(); if (pend) { const p = pend; pend = null; clearTimeout(p.timer); replayDown(p, true); } }
}, true);
ec.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') loupe(); });
ec.addEventListener('pointermove', e => { const p = G.pts.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
  G.moved = Math.max(G.moved, Math.hypot(p.x - p.sx, p.y - p.sy)); if (G.moved > 10) clearTimeout(G.lp);
  if (pend && pend.id === e.pointerId && Math.hypot(p.x - p.sx, p.y - p.sy) > SLOP) {
    if (pend.fill) { pend = null; return; }                       // a drag with the fill tool is not a tap: do nothing
    startPend();                                                   // the stroke begins where the finger first touched
  }
  loupe(); }, true);
function gestureEnd(e) {
  if (pend && pend.id === e.pointerId) { if (e.type === 'pointerup' && G.max === 1) startPend(); else { clearTimeout(pend.timer); pend = null; } }
  if (!G.pts.has(e.pointerId)) return; G.pts.delete(e.pointerId); clearTimeout(G.lp);
  if (G.pts.size) return;
  hideLoupe();
  const quick = !G.used && performance.now() - G.t0 < 350 && G.moved < 14;
  if (G.max >= 2) E.redo = E.redo.length ? E.redo : G.redo;       // pinching never costs the redo history
  if (quick && G.max >= 2) {
    E.Z = G.view.Z; E.ox = G.view.ox; E.oy = G.view.oy; E.redo = G.redo;  // a tap is not a pinch: keep the view and the redo history
    if (G.max === 2) { if (E.undo.length) { undo(); toast(T('Undo')); vib(12); } else toast(T('Nothing to undo')); }
    else { if (E.redo.length) { redo(); toast(T('Redo')); vib(12); } else toast(T('Nothing to redo')); }
    edPanel(); edDraw();
  }
}
ec.addEventListener('pointerup', gestureEnd, true); ec.addEventListener('pointercancel', gestureEnd, true);
function longPress(id) {
  const p = G.pts.get(id); if (!p || G.pts.size !== 1 || G.moved > 10) return;
  if (act && act.undoMark !== undefined && E.undo.length > act.undoMark) restore(E.undo.pop());
  act = null; E.redo = G.redo; G.used = true; hideLoupe();
  const c = cellAt({clientX:p.x, clientY:p.y}), v = at(c.x, c.y);
  if (v > 0) { E.cur = v; toast(T('Colour {0} picked', v)); vib(25); } else toast(T('No colour there'));
  edPanel(); edDraw();
}
/* magnifier: while a finger draws, show the cells under it above the finger */
const lc = $('mLoupe'), lx = lc.getContext('2d');
function hideLoupe() { lc.hidden = true; }
function loupe() {
  const p = G.pts.size === 1 ? [...G.pts.values()][0] : null;
  if (!p || !act || !['paint', 'shape'].includes(act.type) || E.Z >= 26) { hideLoupe(); return; }
  const N = 9, S = 132, k = S / N, c = cellAt({clientX:p.x, clientY:p.y}), o = (N - 1) / 2;
  const shape = act.type === 'shape' ? new Set(shapeCells(act).map(([x, y]) => x + ',' + y)) : null;
  lx.clearRect(0, 0, S, S);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = c.x - o + i, y = c.y - o + j;
    let v = at(x, y); if (shape && shape.has(x + ',' + y)) v = act.v;
    lx.fillStyle = v < 0 ? '#bfb8a6' : v === 0 ? ((x + y) & 1 ? '#efe9da' : '#e2dbc8') : edCol(v); lx.fillRect(i * k, j * k, k + 0.5, k + 0.5); }
  lx.strokeStyle = 'rgba(30,40,45,.25)'; lx.lineWidth = 1; lx.beginPath();
  for (let i = 1; i < N; i++) { lx.moveTo(i * k, 0); lx.lineTo(i * k, S); lx.moveTo(0, i * k); lx.lineTo(S, i * k); } lx.stroke();
  const b = Math.floor((E.brush - 1) / 2), w = act.type === 'paint' ? E.brush : 1;
  lx.strokeStyle = '#F56425'; lx.lineWidth = 3; lx.strokeRect((o - (act.type === 'paint' ? b : 0)) * k + 1.5, (o - (act.type === 'paint' ? b : 0)) * k + 1.5, w * k - 3, w * k - 3);
  const R = ec.getBoundingClientRect(); let left = p.x - S / 2, top = p.y - S - 46;
  if (top < R.top + 2) { top = Math.max(R.top + 2, p.y - S / 2); left = p.x > innerWidth / 2 ? p.x - S - 56 : p.x + 56; }
  lc.style.left = Math.max(4, Math.min(innerWidth - S - 4, left)) + 'px'; lc.style.top = top + 'px'; lc.hidden = false;
}
const editable = t => { const el = t && t.nodeType === 3 ? t.parentElement : t; return !!(el && el.closest && el.closest('input,textarea,select,[contenteditable]')); };
document.addEventListener('selectstart', e => { if (lastPT === 'touch' && !editable(e.target)) e.preventDefault(); }, true);   // a long press, not a mouse
document.addEventListener('contextmenu', e => { if (lastPT === 'touch' && !editable(e.target)) e.preventDefault(); }, true);
for (const t of ['touchstart', 'touchmove']) ec.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, {passive:false});
c3.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, {passive:false});
window.__touch = {G, get pend() { return pend; }, showCard, get card() { return cur; }};
})();
