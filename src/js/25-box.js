/* ================= minis to the Box Maker, with their real sizes and pictures ================= */
/* what the Box Maker needs of one mini: {k, n (name), cls, q, w, h, tab, t, D (mm), W, H, pal, px (pixels, 0 = empty)} */
function boxItem(d, q) {
  const s = miniSize(d), g = gridOf(d); if (!s || !g || !s.D || s.bd && (d.s || {}).bsA) return null; const px = new Uint8Array(g.W * g.H); for (let i = 0; i < px.length; i++) px[i] = g.front[i] + 1;
  const near = Object.keys(SIZES).reduce((a, k) => { const e = z => Math.abs(SIZES[z].base - s.D) + Math.abs(SIZES[z].f * REF_H - s.h) * 0.6; return e(k) < e(a) ? k : a; }, 'medium'), r = v => +v.toFixed(2);
  return {k:setSig(d), n:d.name, cls:SIZES[s.size] ? s.size : near, q, w:r(s.w), h:r(s.h), tab:r(s.tab), t:r(s.t), D:s.D, top:s.top, W:g.W, H:g.H, pal:g.pal, px:galB64(px)};
}
async function boxSend(list) {
  const by = new Map(); let n = 0, bad = 0; if (list.length > 12) toast(T('Measuring the minis…'), {id:'box'});
  for (const {d, q} of list) { if (!(++n % 8)) await new Promise(r => setTimeout(r, 0)); let i = null; try { i = boxItem(d, q || 1); } catch (e) { console.warn(e); } if (!i) { bad++; continue; } const o = by.get(i.k); if (o) o.q += i.q; else by.set(i.k, i); }
  if (!by.size) { toast(T('Only minis with a base go into the box plan. Keychains, magnets, tokens and 3D pieces do not.')); return; } if (bad) console.warn(bad + ' minis skipped');
  const items = [...by.values()]; await kvSet('boxlist', {t:Date.now(), items}); if (!SOLO) { location.href = 'box/#minis'; return; }
  if (!FOLDER || !FOLDER.box) { toast(T('Put the Box Maker’s offline file and forge-offline.js in the same folder as this file, then the minis go over.'), {sticky:true, id:'box'}); return; }
  location.href = encodeURI(FOLDER.box) + '#give=' + b64u(deflateSmall(new TextEncoder().encode(JSON.stringify(items))));      // files on a disk do not share storage everywhere, so the minis travel in the address
}
async function boxPack() { await docsLoadOnce(); const l = await pickMinis({title:'Which minis go in the box?', ok:'Make the box', multi:true}); if (l.length) boxSend(l); else if (!SOLO && /\/box\//.test(document.referrer)) location.href = 'box/'; }
const docsLoadOnce = () => DOCS.ready || (DOCS.ready = DOCS.list.length ? Promise.resolve() : docsLoad());
GAL_DO.push({n:'Pack in a box', icon:'box', run:d => boxSend([{d, q:1}])});
act$('Box Maker', 'Pack minis in a box', 'box', boxPack); act$('Box Maker', 'A box for the minis on the plate planner', 'box', plBox, null, () => PL.items.length > 0);
async function plBox() { await plLoad(); if (!PL.items.length) { toast(T('Add minis to the plate planner first.')); return; } boxSend(PL.items.map(i => ({d:i.d, q:i.q}))); }
{ const b = $('plBox'); if (b) b.onclick = plBox; }
