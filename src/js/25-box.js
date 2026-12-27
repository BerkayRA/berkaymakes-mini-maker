/* ================= minis to the Box Maker, with their real sizes and pictures ================= */
/* what the Box Maker needs of one mini: {k, n (name), cls, q, w, h, tab, t, D (mm), W, H, pal, px (pixels, 0 = empty)} */
function boxItem(d, q) {
  const s = miniSize(d), g = gridOf(d); if (!s || !g || s.kind !== 'mini' || !s.D || s.bd && (d.s || {}).bsA) return null; const px = new Uint8Array(g.W * g.H); for (let i = 0; i < px.length; i++) px[i] = g.front[i] + 1;
  const near = Object.keys(SIZES).reduce((a, k) => { const e = z => Math.abs(SIZES[z].base - s.D) + Math.abs(SIZES[z].f * REF_H - s.h) * 0.6; return e(k) < e(a) ? k : a; }, 'medium'), r = v => +v.toFixed(2);
  return {k:setSig(d), n:d.name, cls:SIZES[s.size] ? s.size : near, q, w:r(s.w), h:r(s.h), tab:r(s.tab), t:r(s.t), D:s.D, top:s.top, W:g.W, H:g.H, pal:g.pal, px:galB64(px)};
}
/* things that are no minis: tokens and rings stand on edge, flat things lie in piles, 3D pieces get a place of their own, and a flying stand goes in as its board, foot and platform */
function boxThings(d, q) {
  const s = miniSize(d); if (!s || s.kind === 'step' || s.kind === 'mini') return []; const key = setSig(d), r = v => +v.toFixed(2);
  if (s.kind === 'solid') { const v = voxItem(d, vxKey(d.s), key); return [Object.assign(v, {n:d.name, kind:'cells', q})]; }
  const pic = c => { const k = Math.min(1, 56 / Math.max(c.width, c.height)), o = document.createElement('canvas'), w = o.width = Math.max(1, Math.round(c.width * k)), h = o.height = Math.max(1, Math.round(c.height * k)), x = o.getContext('2d', {willReadFrequently:true}); x.drawImage(c, 0, 0, w, h); const im = x.getImageData(0, 0, w, h).data, pal = [...new Set(s.fig.concat(s.bas || [], s.wm || []).filter(Boolean).map(h => h.toLowerCase()))].slice(0, 24), rgb = pal.map(rgbOf), px = new Uint8Array(w * h); for (let i = 0; i < px.length; i++) { if (im[i * 4 + 3] < 128) continue; let b = 0, e = 1e9; rgb.forEach((p, j) => { const v = (p[0] - im[i * 4]) ** 2 + (p[1] - im[i * 4 + 1]) ** 2 + (p[2] - im[i * 4 + 2]) ** 2; if (v < e) { e = v; b = j; } }); px[i] = b + 1; } return {W:w, H:h, pal, px:galB64(px)}; };
  const one = (o, c) => Object.assign({k:key, n:d.name, q}, s.kind === 'fly' ? {g:T('Flying stands')} : {}, pic(c), o), flat = () => withMini(d, () => flatPic(buildModel(), 112));
  if (s.kind === 'token') return [one({kind:'rack', D:r(s.w), w:r(s.w), h:r(s.h), t:r(s.t), rim:s.slab}, withMini(d, () => tokenPic(112)))]; if (s.kind === 'ring') return [one({kind:'rack', D:r(s.w), hole:r(withMini(d, () => 2 * params().rng.ri)), w:r(s.w), h:r(s.h), t:r(s.t), rim:s.base}, flat())];
  if (s.kind === 'fly') {      // measured from the built parts: the board, the foot, and the platform or the sleeve
    const f = withMini(d, () => { const P = params(), t = P.fly, G = S.grid; return {w:G.W * P.cell, h:G.H * P.cell + t.td + t.t2, t:P.zTop, D:P.D, Hb:P.Hb, pl:t.pl ? {D:2 * t.pl.R, H:t.pl.H} : null, s:t.pl ? null : t.s}; }), disc = h => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 40; x.fillStyle = h; x.beginPath(); x.arc(20, 20, 19.5, 0, 7); x.fill(); return c; }, part = (k, n, D, H, h) => Object.assign(one({kind:'rack', D:r(D), w:r(D), h:r(D), t:r(H), rim:h}, disc(h)), {k:key + k, n:d.name + ' · ' + T(n)}), l = [one({kind:'pile', w:r(f.w), h:r(f.h), t:r(f.t)}, docPicCanvas(d))];
    if (f.D) l.push(part('f', 'Foot', f.D, f.Hb, s.base)); if (f.pl) l.push(part('p', 'Platform', f.pl.D, f.pl.H, s.slab)); if (f.s) l.push(Object.assign(one({kind:'cells', w:r(f.s.L), d:r(f.s.B), h:r(f.s.H), t:r(f.s.B)}, disc(s.slab)), {k:key + 's', n:d.name + ' · ' + T('Sleeve')})); return l;
  }
  return [one({kind:'pile', w:r(s.w), h:r(s.h + (s.ext || 0)), t:r(s.t)}, flat())];
}
async function boxSend(list, title) {
  const by = new Map(); let n = 0, bad = 0; if (list.length > 12) toast(T('Measuring the minis…'), {id:'box'});
  for (const {d, q} of list) { if (!(++n % 8)) await new Promise(r => setTimeout(r, 0)); let l = []; try { const i = boxItem(d, q || 1); l = i ? [i] : boxThings(d, q || 1); } catch (e) { console.warn(e); } if (!l.length) bad++; for (const i of l) { const o = by.get(i.k); if (o) o.q += i.q; else by.set(i.k, i); } }
  if (!by.size) { toast(T('These pieces do not go into a box.')); return; } if (bad) console.warn(bad + ' minis skipped');
  const items = [...by.values()]; await kvSet('boxlist', {t:Date.now(), items, n:title}); if (!SOLO) { location.href = 'box/#minis'; return; }
  if (!FOLDER || !FOLDER.box) { toast(T('Put the Box Maker’s offline file and forge-offline.js in the same folder as this file, then the minis go over.'), {sticky:true, id:'box'}); return; }
  location.href = encodeURI(FOLDER.box) + '#give=' + b64u(deflateSmall(new TextEncoder().encode(JSON.stringify(items))));      // files on a disk do not share storage everywhere, so the minis travel in the address
}
async function boxPack() { await docsLoadOnce(); const l = await pickMinis({title:'Which minis go in the box?', ok:'Make the box', multi:true}); if (l.length) boxSend(l); else if (!SOLO && /\/box\//.test(document.referrer)) location.href = 'box/'; }
const docsLoadOnce = () => DOCS.ready || (DOCS.ready = DOCS.list.length ? Promise.resolve() : docsLoad());
GAL_DO.push({n:'Pack in a box', icon:'box', run:d => boxSend([{d, q:1}])});
act$('Box Maker', 'Pack minis in a box', 'box', boxPack); act$('Box Maker', 'A box for the minis on the plate planner', 'box', plBox, null, () => PL.items.length > 0);
async function plBox() { await plLoad(); if (!PL.items.length) { toast(T('Add minis to the plate planner first.')); return; } boxSend(PL.items.map(i => ({d:i.d, q:i.q}))); }
{ const b = $('plBox'); if (b) b.onclick = plBox; }
