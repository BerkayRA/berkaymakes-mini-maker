/* ================= a list of minis in one link or file: for the plates, for My minis, or an order for the Workshop =================
   {forge:1, kind:'plates' | 'minis' | 'order', name, minis:[{q, mini}]}, each mini as in a .forge file. An order also has who, note, due, ref and url.
   In a link the packed JSON follows #plates=, #minis= or #order= (base64url of raw deflate). Nothing is uploaded: the link itself holds everything. */
const LISTS = ['plates', 'minis', 'order'], LIST_MAX = 300;
const line$ = (v, n) => String(v === null || v === undefined ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
function listRead(j) {
  if (!j || j.forge !== 1 || !LISTS.includes(j.kind) || !Array.isArray(j.minis)) return null; const l = [];
  for (const x of j.minis.slice(0, LIST_MAX)) { const d = x && docUnpack(x.mini); if (d && bbox(d.f, d.W, d.H)) l.push({d, q:Math.max(1, Math.min(99, Math.round(+x.q) || 1))}); }
  if (!l.length) return null; const r = {kind:j.kind, name:line$(j.name, 80), l}; if (j.kind !== 'order') return r;
  return Object.assign(r, {who:line$(j.who || j.name, 80), note:String(j.note || '').slice(0, 2000), due:/^\d{4}-\d\d-\d\d$/.test(j.due) ? j.due : '', ref:line$(j.ref, 60), url:/^https:\/\//.test(j.url || '') ? String(j.url).slice(0, 400) : ''});
}
const listJSON = (kind, l, o = {}) => Object.assign({forge:1, kind}, o, {minis:l.map(x => { const p = docPack(x.d); for (const k of ['star', 't', 'u']) delete p[k]; return {q:x.q || 1, mini:p}; })});
async function listLink(kind, l, o) { const u = new TextEncoder().encode(JSON.stringify(listJSON(kind, l, o))); return LINK_BASE + '#' + kind + '=' + b64u(await deflateRaw(u) || deflateSmall(u)); }
function listHash(h) {                               // true when the address holds a list
  const m = /^(plates|minis|order)=([\w-]+)$/.exec(h || ''); if (!m) return false; try { history.replaceState(null, '', '#' + (VIEW || 'home')); } catch (e) {}
  let r = null; try { r = listRead(JSON.parse(new TextDecoder().decode(inflateRaw(unb64u(m[2]))))); } catch (e) { console.warn(e); } if (r) listOpen(r); else toast(T('That link does not hold any minis.')); return true;
}
window.__fileKinds = (window.__fileKinds || []).concat(async j => { const r = listRead(j); if (!r) return false; await listOpen(r); return true; });

/* what came in, with pictures, and what to do with it */
const listPics = (l, max = 24) => { const g = el$('div', 'lpics'); for (const x of l.slice(0, max)) { const c = el$('div', 'lpic'), p = el$('span', 'lp'); p.append(fitPic(docPic(x.d, 'f'), 92, 84)); c.append(p, el$('span', 'ln', (x.q > 1 ? `<b>${x.q} ×</b> ` : '') + esc(x.d.name))); g.append(c); } if (l.length > max) g.append(el$('div', 'lpic more', esc(T('and {0} more', l.length - max)))); return g; };
async function listOpen(r) {
  const n = r.l.reduce((s, x) => s + x.q, 0), what = r.name && r.kind !== 'order' ? r.name : r.kind === 'order' ? T('An order from {0}', r.who || T('No name')) : T('{0} minis', n);
  const D = dlg$({title:what, cls:'lists'}); D.body.append(el$('p', 'muted', esc(T(r.kind === 'order' ? 'It goes into the Workshop, where you can put it on plates.' : r.kind === 'plates' ? 'Put them on the plate planner, or keep them in My minis.' : 'Keep them in My minis, or put them on the plate planner.'))), listPics(r.l)); D.note.textContent = T('{0} minis', n) + ' · ' + T('{0} designs', r.l.length);
  const keep = async () => { D.close(); await listKeep(r.l); }, plate = async () => { D.close(); await listPlates(r.l); }, order = async () => { D.close(); await listOrder(r); };
  if (r.kind === 'order') { D.btn('Put on plates', 'plates', plate); D.btn('Add the order', 'tag', order, 'primary'); } else if (r.kind === 'plates') { D.btn('Keep in My minis', 'heart', keep); D.btn('Put on plates', 'plates', plate, 'primary'); } else { D.btn('Put on plates', 'plates', plate); D.btn('Keep in My minis', 'heart', keep, 'primary'); }
}
async function listKeep(l) {
  await docsLoadOnce(); const have = new Set(DOCS.list.map(docSig)); let k = 0; const now = Date.now(); for (const x of l) { const s = docSig(x.d); if (have.has(s)) continue; have.add(s); await docPut(Object.assign({}, x.d, {id:newId(), t:now + k, u:now + k})); k++; }
  galSide(); GAL.set = 'mine'; go('gallery'); toast(k ? T('{0} minis are in My minis now.', k) : T('You already have all of them.'));
}
async function listPlates(l) {
  await plLoad(); if (PL.items.length) { const a = await ask({title:T('There are minis on the planner already'), text:T('Add these to them, or start a new list?'), more:T('New list'), ok:T('Add to them')}); if (!a) return; if (a === 'more') { PL.items = []; PL.done = {}; PL.sel = 0; plStart(); } }
  go('plates'); await plAddMany(l);
}
async function listOrder(r) { if (!LOCK_KEY && !(await admAsk())) return;
  await shopLoad(); const old = r.ref && SHOP.orders.find(o => o.ref === r.ref), l = r.l.map(x => ({s:setSig(x.d), q:x.q, d:docPack(x.d)})); if (old) { const a = await ask({title:T('This order is here already'), text:T('Replace its minis with the ones from the link, or keep it as it is?'), ok:T('Replace'), cancel:T('Keep it')}); if (a) { old.l = l; if (r.note) old.note = r.note; if (r.due) old.due = r.due; orderSave(); } SHOP.tab = 'orders'; go('workshop'); shOrderOpen(old); return; }
  const o = {id:newId(), who:r.who, note:r.note, due:r.due, price:null, paid:false, st:'new', t:Date.now(), l, ref:r.ref || undefined, url:r.url || undefined}; SHOP.orders.unshift(o); orderSave(); SHOP.tab = 'orders'; go('workshop'); shOrderOpen(o);
}

/* sending a list from here: a link, the share sheet, or a file for long lists */
async function listShare(kind, l, name) {
  if (!l.length) { toast(T('There are no minis on the list yet.')); return; } const url = await listLink(kind, l, name ? {name} : {}), D = dlg$({title:T('Send this list'), cls:'lists'}), big = url.length > 30000;
  D.body.append(el$('p', 'muted', esc(T('Open the link on your phone, iPad or computer, and the same minis are there. The link holds everything, so nothing is uploaded.'))), listPics(l, 12)); if (big) D.body.append(el$('p', 'note warnt', esc(T('This list is long. Some chat apps cut long links, so the file is safer.'))));
  D.btn('Save as a file', 'file', () => save((slug(name) || 'minis') + '.forge', new Blob([JSON.stringify(listJSON(kind, l, name ? {name} : {}))], {type:'application/json'}), m => toast(m))); if (TBL.ok) D.btn('Use on the BerkayMakes table', 'play', async () => tableOpen(listLink('minis', l, name ? {name} : {}))); if (navigator.share) D.btn('Share', 'share', () => navigator.share({title:name || T('Minis'), url}).catch(() => {}));
  D.btn('Copy the link', 'copy', async () => { try { await navigator.clipboard.writeText(url); toast(T('Link copied.')); D.close(); } catch (e) { prompt(T('Copy the link'), url); } }, 'primary');
}
$('plLink').onclick = () => listShare('plates', PL.items.map(i => ({d:i.d, q:i.q})), '');
act$('Plate Planner', 'Send this list', 'share', () => { go('plates'); $('plLink').click(); }, null, () => PL.items.length > 0);
