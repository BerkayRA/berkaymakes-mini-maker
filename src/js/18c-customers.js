/* ================= one password for every customer: it opens the print files, and for some of them own words under a base for two as well. The passwords are ready-made; names and dates stay on this device ================= */
/* a customer: {n (which password), name, t (since), end (when it was ended)} */
const CU = {list:[], ready:null}, cuWith = () => (LOCK.c && LOCK.c.w) || [], cuSlots = () => [...((LOCK.c && LOCK.c.l) || []), ...cuWith()], cuHas = n => cuWith().some(q => q.n === n);
const cuLoad = () => CU.ready || (CU.ready = kvGet('customers', []).then(v => { CU.list = Array.isArray(v) ? v.filter(c => c && c.n) : []; })), cuSave = () => kvSet('customers', CU.list);
const cuWord = async n => { const q = cuSlots().find(x => x.n === n); return q ? new TextDecoder().decode(await openBox(LOCK_KEY, q.g.v, q.g.c)).replace(/(.{4})(?=.)/g, '$1-') : ''; };
/* the next free one. A computer starts at the front, a phone at the end and an iPad in the middle, so two devices do not hand out the same one */
function cuNext(words) { const used = new Set(CU.list.map(c => c.n)), l = (words ? cuWith() : LOCK.c.l).filter(q => !used.has(q.n)), f = form(); return l.length ? l[f === 'phone' ? l.length - 1 : f === 'pad' ? l.length >> 1 : 0].n : 0; }
const cuLinkOf = w => LINK_BASE + '#key=' + w.replace(/-/g, '');
async function cuShow(c) {
  const w = await cuWord(c.n), g = dlg$({title:c.name || T('Customer {0}', c.n), cls:'cust'}); if (!w) { g.close(); return; } const url = cuLinkOf(w), copy = async (t, m) => { try { await navigator.clipboard.writeText(t); toast(T(m)); } catch (e) { prompt(T('Copy'), t); } };
  g.body.append(el$('div', 'cuword mono', esc(w)), el$('p', 'note', esc(T(cuHas(c.n) ? 'It opens the print files of the Forge and own words under a base for two, not the Gallery. The link opens the Forge and unlocks them by itself.' : 'It opens the print files of the Forge, not the Gallery. The link opens the Forge and unlocks them by itself.'))));
  const r = el$('div', 'row'); r.append(btn$('Copy the password', 'copy', () => copy(w, 'Copied.')), btn$('Copy the link', 'copy', () => copy(url, 'Link copied.'))); g.body.append(r); const say = T('Your password for the print files in the BerkayMakes Forge: {0}', w);
  if (navigator.share) g.btn('Share', 'share', () => navigator.share({title:'BerkayMakes Forge', text:say, url}).catch(() => {})); g.btn('Done', '', g.close, 'primary');
}
async function cuNew() {
  await cuLoad(); let words = 0; const body = el$('div', 'stack tight'); if (cuNext(1)) body.append(shChk('With own words under a base for two', false, v => { words = v ? 1 : 0; })); const name = await ask({title:T('A password for a customer'), field:T('Name'), value:'', ok:T('Make it'), body}); if (name === null || name === undefined || name === false) return; const n = cuNext(words); if (!n) { toast(T('All ready-made passwords are taken.')); return; }
  const c = {n, name:String(name).trim().slice(0, 60), t:Date.now()}; CU.list.unshift(c); await cuSave(); cuDraw(); cuShow(c);
}
async function cuDraw() {
  const card = $('setCust'); if (!card) return; card.hidden = !LOCK_KEY || OPEN || !cuSlots().length; if (card.hidden) return; await cuLoad(); const b = $('custBox'), have = new Set(cuSlots().map(q => q.n)), free = cuSlots().filter(q => !CU.list.some(c => c.n === q.n)).length, wait = CU.list.filter(c => c.end && have.has(c.n)); b.innerHTML = '';
  for (const c of CU.list) { const gone = !have.has(c.n), r = el$('div', 'lockline'); r.append(el$('span', 'grow', `<b>${esc(c.name || T('Customer {0}', c.n))}</b><small>${esc([T('No. {0}', c.n), ...(cuHas(c.n) ? [T('with own words')] : []), gone ? T('ended') : c.end ? T('ends with the next update') : T('since {0}', day(c.t))].join(' · '))}</small>`));
    if (gone) r.append(btn$('Remove', 'trash', () => { CU.list = CU.list.filter(x => x !== c); cuSave(); cuDraw(); }, 'ghost')); else if (c.end) r.append(btn$('Keep it', 'undo', () => { delete c.end; cuSave(); cuDraw(); }, 'ghost')); else r.append(btn$('Show', 'eye', () => cuShow(c)), btn$('End', 'x', async () => { if (await ask({title:T('End the password of {0}?', c.name || T('Customer {0}', c.n)), text:T('It stops working with the next update of the Forge, and everyone else keeps theirs. An offline copy the customer already has goes on working.'), ok:T('End it'), danger:true})) { c.end = Date.now(); cuSave(); cuDraw(); } }, 'ghost')); b.append(r); }
  if (wait.length) { const t = T('Please end these customer passwords in the BerkayMakes Forge: {0} (tools/keys.mjs end {1}).', wait.map(c => c.n).join(', '), wait.map(c => c.n).join(' ')), w = el$('div', 'stack tight'); w.append(el$('p', 'note', esc(T('To make it final, copy this request into the chat where you update the Forge.'))), el$('div', 'cureq', esc(t)), btn$('Copy the request', 'copy', async () => { try { await navigator.clipboard.writeText(t); toast(T('Copied.')); } catch (e) { prompt(T('Copy'), t); } })); b.append(w); }
  const nb = btn$('New customer password', 'plus', cuNew, 'primary'); nb.disabled = !free; b.append(nb); if (free < 10) b.append(el$('p', 'note', esc(T('{0} ready-made passwords left. Ask for more in the chat where you update the Forge.', free))));
}
/* a customer's link: #key=… */
async function cuHash(k) {
  try { history.replaceState(null, '', '#' + (VIEW || 'home')); } catch (e) {} if (!hasCrypto()) return; await lockReady; if (XKEY) { toast(T('Print files are already open here.')); return; } toast(T('Checking…'), {id:'cu'}); let got = null; try { got = await lockTry(k); } catch (e) {}
  if (got === 'print') { lsSet(xKeep[0], lock64(xKeep[1])); lockChanged(); toast(T('Print files are open on this device.'), {id:'cu'}); } else toast(T('This password no longer works. Ask BerkayMakes for a new one.'), {id:'cu', sticky:true});
}
document.addEventListener('forge-lock', () => { if (VIEW === 'settings') cuDraw(); });
