/* ================= the Pixel Editor writes: words in Forge Pixel BM, with small letters and small pictures, as a floating piece until they are put down ================= */
const TX = {z:1, edge:false, mark:0, cur:0};
/* the words as cells: v = their colour; with an edge one cell of the outline's colour stands all round, or the lightest one behind black letters */
function txCells() {
  const q = pxLine($('edTxt').value, TX.z); if (!q.l.length) return null; const e = TX.edge ? 1 : 0, w = q.w + 2 * e, h = q.up + 5 * TX.z + q.dn + 2 * e, data = new Uint8Array(w * h), v = E.cur; for (const [x, y] of q.l) data[(y + q.up + e) * w + x + e] = v;
  if (e) { let k = 1; if (v === 1 || v === RAISED) E.pal.forEach((c, i) => { if (i && (k === 1 || lum(c) > lum(E.pal[k - 1]))) k = i + 1; }); const on = data.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on[y * w + x]) { let n = false; for (let b = -1; b < 2 && !n; b++) for (let a = -1; a < 2; a++) if (x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && on[(y + b) * w + x + a]) n = true; if (n) data[y * w + x] = k; } }
  return {w, h, data, base:q.up + e + 5 * TX.z};
}
const txOn = () => E.tool === 'text' && E.float && E.float.txt;
/* the words again after a change: their middle and the line they stand on stay where they are */
function txDraw() {
  const c = txCells(), f = E.float && E.float.txt ? E.float : null; TX.cur = E.cur; if (!c) { if (f) txDrop(); edDraw(); return; }
  if (!f) { commitFloat(); pushUndo(); TX.mark = E.undo.length; } const b = f ? null : bbox(), mid = f ? f.x + f.w / 2 : b ? b.x + b.w / 2 : E.W / 2, line = f ? f.y + f.base : Math.round(E.H / 2 + 2.5 * TX.z), x = Math.round(mid - c.w / 2), y = line - c.base;
  E.float = {x, y, w:c.w, h:c.h, data:c.data, base:c.base, txt:1}; E.sel = {x, y, w:c.w, h:c.h}; edDraw(); edPanelSoon();
}
const edPanelSoon = () => { clearTimeout(edChanged.t); edChanged.t = setTimeout(edPanel, 200); };
function txDrop() { E.float = null; E.sel = null; if (E.undo.length === TX.mark) E.undo.pop(); }
/* words that stand over the rim get a larger canvas instead of being cut; on the back the drawing is mirrored, so left and right change places */
function txRoom() {
  const f = E.float; let l = 0, t = 0, r = 0, b = 0; f.data.forEach((v, i) => { if (!v) return; const x = f.x + i % f.w, y = f.y + Math.floor(i / f.w); l = Math.max(l, -x); t = Math.max(t, -y); r = Math.max(r, x - E.W + 1); b = Math.max(b, y - E.H + 1); });
  if (!(l + t + r + b) || E.W + l + r > 256 || E.H + t + b > 256) return; E.page === 'back' ? grow(r, t, l, b) : grow(l, t, r, b); f.x += l; f.y += t; E.ox -= l * E.Z; E.oy -= t * E.Z; edSay('The canvas grew so that the words fit.');
}
function txDone() { if (!txOn()) return; const n = E.W * E.H; txRoom(); commitFloat(); E.sel = null; $('edTxt').value = ''; edChanged(true); if (E.W * E.H === n) edSay('Written. Type the next words, or pick another tool.'); }
function txDown(c) { if (!E.float) txDraw(); const f = E.float; if (!f) { $('edTxt').focus(); return; } if (!inRect(c, E.sel)) { f.x = c.x - Math.floor(f.w / 2); f.y = c.y - Math.floor(f.h / 2); E.sel = {x:f.x, y:f.y, w:f.w, h:f.h}; } act = {type:'move', s:c, fx:f.x, fy:f.y}; ec.style.cursor = 'move'; edDraw(); }
function txStart() { txShow(); if ($('edTxt').value.trim()) txDraw(); else edSay('Type your words. They appear on the canvas, and you drag them into place.'); setTimeout(() => { try { $('edTxt').focus({preventScroll:true}); } catch (e) {} }, 40); }
function txLeave(t) { if (E.float && E.float.txt) { txRoom(); if (['select', 'move'].includes(t)) delete E.float.txt; $('edTxt').value = ''; } }
function txShow() { $('edTextGrp').hidden = E.tool !== 'text'; $('edBar').parentNode.classList.toggle('writing', E.tool === 'text'); document.querySelectorAll('#edTxtZ button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.z === TX.z)); $('edTxtEdge').setAttribute('aria-pressed', TX.edge); $('edTxtOk').disabled = !txOn(); }
function txPanel() { txShow(); if (txOn() && TX.cur !== E.cur) txDraw(); }
$('edTxt').addEventListener('input', () => { if (E.tool === 'text') { txDraw(); txShow(); } });
$('edTxt').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); txDone(); } else if (e.key === 'Escape') { e.stopPropagation(); $('edTxt').value = ''; if (E.float && E.float.txt) txDrop(); edDraw(); edPanel(); } });
$('edTxtZ').onclick = e => { const b = e.target.closest('button'); if (!b) return; TX.z = +b.dataset.z; txDraw(); txShow(); }; $('edTxtEdge').onclick = () => { TX.edge = !TX.edge; txDraw(); txShow(); }; $('edTxtOk').onclick = txDone;
pxKeys($('edTxt')); pxKeys($('bnTxt'), {def:() => S.name}); pxKeys($('bnTx2')); pxKeys($('rgTxt'), {def:() => S.name});
