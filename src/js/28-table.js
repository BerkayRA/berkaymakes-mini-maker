/* ================= "Use on the table": opens the combat table of the BerkayMakes site with a list of minis (#minis=) or a map (#map=) in the link =================
   The buttons show up by themselves once the site has its table: then a small picture answers at WEBSITE/table/ready.svg. Until then nothing is shown. */
const WEBSITE = 'https://berkaymakes.vercel.app', TBL = {ok:lsGet('forge-table') === '1', asked:0};
const tableShow = () => document.querySelectorAll('[data-table]').forEach(e => { e.hidden = !TBL.ok; });
function tableAsk() {                                // at most once an hour, and only online
  tableShow(); if (!/^https?:$/.test(location.protocol) || navigator.onLine === false || Date.now() - TBL.asked < 36e5) return; TBL.asked = Date.now();
  const im = new Image(), say = v => { if (TBL.ok !== v) { TBL.ok = v; lsSet('forge-table', v ? '1' : '0'); } tableShow(); }; im.onload = () => say(im.naturalWidth > 0); im.onerror = () => { if (navigator.onLine !== false) say(false); }; im.referrerPolicy = 'no-referrer'; im.src = WEBSITE + '/table/ready.svg?d=' + new Date().toISOString().slice(0, 10);
}
/* link: the Forge's own link, or a promise of one; what follows its # goes to the table. The tab opens at once, so that phones do not take it for a pop-up */
async function tableOpen(link) { const w = window.open('', '_blank'); if (w) w.opener = null; try { const u = WEBSITE + '/table#' + (await link).split('#')[1]; if (w) w.location.replace(u); else location.href = u; } catch (e) { console.error(e); if (w) w.close(); toast(T('The table could not be opened.')); } }
$('tmTable').onclick = () => tableOpen(tmLinkOf(Object.assign({}, TM.m, {f:(TM.m.f || []).filter(q => !(TM.m.vo && TM.m.vo[q[0]])), vo:null})));      // the site does not know pieces of one's own
{ const f = onShow.terrain, g = onShow.plates; onShow.terrain = async () => { tableAsk(); await f(); }; onShow.plates = async () => { tableAsk(); await g(); }; }
