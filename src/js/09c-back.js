/* ================= the back button of the browser, and the swipe from the edge of a phone: what lies on top goes first, then comes the view that was there before =================
   Every entry of the history knows its view and how many layers (windows, questions, the sheet of a phone) belong to it: {v, bm: n}. A window that opens gets an entry of its own.
   One that is closed by its cross takes this entry away again (own: that step back is ours and not the person's); one that led to another view leaves it behind, and it is skipped on the way back */
const BKH = {on:true, own:0, shut:0, wait:0};
const bhDlg = () => document.querySelectorAll('.veil:not([hidden])').length, bhOpen = () => bhDlg() + (SHEET.kind ? 1 : 0), bhAt = () => (history.state && history.state.bm) || 0;
function bhPush(n, url) { if (!BKH.on) return false; try { history.pushState({bm:n, v:VIEW}, '', url); return true; } catch (e) { BKH.on = false; return false; } }
const bhDrop = () => { BKH.own = Date.now(); history.back(); }, bhOwn = () => BKH.own && Date.now() - BKH.own < 900;
/* something opened or closed: as many entries as there are layers */
function bhLook() {
  if (!BKH.on || BKH.shut || bhOwn()) return; const n = bhOpen(); for (let i = bhAt() + 1; i <= n; i++) if (!bhPush(i)) return;
  if (n < bhAt()) { clearTimeout(BKH.wait); BKH.wait = setTimeout(() => { if (!bhOwn() && bhOpen() < bhAt()) bhDrop(); }, 80); }
}
/* Escape closes whatever lies on top, every window knows it. Only the sheet has to be told */
const bhShut = () => { if (bhDlg()) document.body.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true})); else closeSheet(); };
addEventListener('popstate', () => {
  if (!BKH.on) return; const own = bhOwn(), w = bhAt(), v = history.state && history.state.v, turn = () => { if (v && v !== VIEW && VIEWS[v]) go(v, true); }; let n = bhOpen(); BKH.own = 0; if (own) { turn(); bhLook(); return; }
  if (n > w) { BKH.shut = 1; while (n > w) { bhShut(); const m = bhOpen(); if (m >= n) break; n = m; } BKH.shut = 0; turn(); bhLook(); } else { turn(); if (n < w) bhDrop(); }
});
try { history.replaceState({bm:0}, ''); } catch (e) { BKH.on = false; }
{ const o = new MutationObserver(bhLook); o.observe(document.body, {childList:true}); for (const id of ['sculpt', 'edHelp', 'cmd', 'ask', 'lock', 'sheetVeil']) if ($(id)) o.observe($(id), {attributes:true, attributeFilter:['hidden', 'class']}); }
