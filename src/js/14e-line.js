/* ================= a mini that hangs needs no ground line: a hint with one tap in the Mini Maker ================= */
const LINE_KIND = {key:1, magnet:1, pin:1, ear:1, orn:1, zip:1, clog:1};
function lineHint() { const b = $('lineBox'); if (!b) return; let on = false; if (LINE_KIND[S.kind] && LINKED && S.pixel && !E.float) { const d = {W:E.W, H:E.H, f:E.pages.front, b:null}; on = flyOff(d) !== d; } b.hidden = !on; }
$('lineOff').onclick = async () => {
  commitFloat(); const d = docSnap(), q = flyOff(d); if (q === d) { lineHint(); return; } pushUndo(); E.pages.front.set(q.f); if (E.pages.back && q.b) E.pages.back.set(q.b); E.px = E.pages[E.page]; edChanged(true); await syncMini(); lineHint(); toast(T('The line is gone. Undo in the Pixel Editor brings it back.'), {id:'line'});
};
