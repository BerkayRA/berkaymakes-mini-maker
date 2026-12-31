/* ================= Plate labels: a small label for every plate. One scan when the plate is done, and the print log, the spools, the stock and the orders are up to date =================
   The link on a label is #plate=<id>.<number>.<minutes>.<grams>.<spools>.<pieces>.<names>. The id finds the plate on the device that planned it, the rest tells another device what lay on it.
   spools: colour (6 signs) and grams (2 signs, base 36). pieces: the code of the stock as on a price tag (6 signs) and how many (2 signs) */
const LB_SIZE = {mid:['70 × 37 mm, 24 on A4', 70, 37, 3, 8, 0, 0.5, 0], big:['99 × 38 mm, 14 on A4', 99.1, 38.1, 2, 7, 4.65, 15.15, 2.5]};      // w, h, across, down, left edge, top edge, gap between columns
const LB = {size:'mid', sheet:false, at:0, who:true, far:true, l:[], ready:null}, LB_KEEP = ['size', 'sheet', 'at', 'who', 'far', 'l'];
const lbLoad = () => LB.ready || (LB.ready = Promise.all([plLoad(), shopLoad(), stkLoad(), kvGet('platelabels')]).then(([, , , o]) => { if (!o) return; if (LB_SIZE[o.size]) LB.size = o.size; LB.sheet = !!o.sheet; LB.who = o.who !== false; LB.far = o.far !== false; LB.at = Math.max(0, Math.min(23, +o.at || 0)); if (Array.isArray(o.l)) LB.l = o.l.filter(x => x && x.id && x.e); }));
const lbKeep = () => kvSet('platelabels', Object.fromEntries(LB_KEEP.map(k => [k, LB[k]])));
/* the weight of every mini, so that grams and minutes are known */
async function lbMass() { if (!PL.plan) plPlan(); for (const i of PL.items) if (!PL.mass.has(i.sig || (i.sig = setSig(i.d)))) { try { PL.mass.set(i.sig, miniMass(i.d)); } catch (e) { PL.mass.set(i.sig, null); } await new Promise(r => setTimeout(r, 0)); } }

/* ---- orders: every one that waits gets its pieces, those that are packed first, then by date ---- */
const ordBy = (a, b) => (b.st === 'ready') - (a.st === 'ready') || ((a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : (a.t || 0) - (b.t || 0));
function ordShare() { const q = new Map(STK.used ? STK.l.map(e => [e.s, e.q]) : []), out = new Map(); for (const o of SHOP.orders.filter(o => o.st !== 'done').sort(ordBy)) { const m = new Map(); for (const x of o.l) { const k = stkOf(x), n = Math.max(0, Math.min(x.q, q.get(k) || 0)); if (n) { m.set(x, n); q.set(k, q.get(k) - n); } } out.set(o, m); } return out; }
/* how many of a line are there: on the shelf, or, as long as no stock is kept, counted from the plates that were printed for the order */
const ordHas = (o, x, S_) => STK.used && STK.auto ? (S_.get(o) || new Map()).get(x) || 0 : Math.min(x.q, (o.got || {})[stkOf(x)] || 0);
const ordThere = o => { const S_ = ordShare(), m = new Map(); if (o.st !== 'done') for (const x of o.l) { const n = ordHas(o, x, S_); if (n > 0) m.set(x, n); } return m; };
/* a printed plate for the orders: what they were waiting for is theirs, and an order that has everything moves on to Ready. Returns [{o, full, n}] */
function ordAfter(e) {
  const got = new Map(), hit = []; for (const x of e.l) { const q = wfStock(x), d = q > 0 && x.d && docUnpack(x.d); if (d) { const k = stkKey(d); got.set(k, (got.get(k) || 0) + q); } } if (!got.size) return hit; const shelf = STK.used && STK.auto, left = new Map(got);
  for (const o of SHOP.orders.filter(o => o.st === 'print' && o.l.some(x => got.has(stkOf(x)))).sort(ordBy)) { let n = 0; for (const x of o.l) { const k = stkOf(x), has = (o.got || {})[k] || 0, m = Math.min(left.get(k) || 0, x.q - (shelf ? 0 : has)); if (m <= 0) continue; n += m; left.set(k, left.get(k) - m); if (!shelf) { (o.got = o.got || {})[k] = has + m; (e.or = e.or || []).push([o.id, k, m]); } } if (n) hit.push({o, n}); }
  const S_ = ordShare(); for (const h of hit) { h.full = h.o.l.every(x => ordHas(h.o, x, S_) >= x.q); if (h.full) { h.o.st = 'ready'; (e.rd = e.rd || []).push(h.o.id); } } if (hit.length) orderSave(); return hit;
}
/* the plate was no good after all */
function ordBack(e) { let n = 0; for (const [id, k, m] of e.or || []) { const o = SHOP.orders.find(o => o.id === id); if (o && o.got) { o.got[k] = Math.max(0, (o.got[k] || 0) - m); n++; } } for (const id of e.rd || []) { const o = SHOP.orders.find(o => o.id === id); if (o && o.st === 'ready') { o.st = 'print'; n++; } } delete e.or; delete e.rd; if (n) orderSave(); }
const ordSay = l => l.map(h => h.full ? T('{0}: everything is there. The order is ready.', h.o.who || T('an order')) : T('{0}: {1} more pieces are ready.', h.o.who || T('an order'), h.n));

/* ---- what is on a plate ---- */
/* who waits for what: the customers by their date, the plates in the order they print */
function lbWho() {
  const S_ = ordShare(), need = [], out = new Map(), keys = new Map(); for (const o of SHOP.orders.filter(o => o.st === 'print').sort(ordBy)) for (const x of o.l) { const n = x.q - ordHas(o, x, S_); if (n > 0) need.push({o, k:stkOf(x), n}); } if (!need.length) return out;
  for (const p of PL.plan.plates) { if (PL.done[p.key]) continue; const m = new Map(); for (const q of p.objs) { if (q.mix || q.role !== 'figure' && !(q.it.only === 'base' && q.it.st)) continue; let k = keys.get(q.it); if (!k) keys.set(q.it, k = stkKey(q.it.d)); const w = need.find(y => y.k === k && y.n > 0); if (w) { w.n--; m.set(w.o, (m.get(w.o) || 0) + 1); } } if (m.size) out.set(p, m); } return out;
}
/* one label: {p, i, id, t (minutes), g, l: [{n, q}], sp: [{f, slot, g}], who, link} */
function lbOf(p, i, who) {
  const c = plCost(p), W = wfLines(p), l = W.l.filter(x => x.st !== 0 || x.only).map(x => ({n:spName(cpClean(x.n)), q:x.q, d:x.d})), sp = p.slots.map((id, k) => id && p.fils.has(id) ? {f:shelfGet(id), slot:k === 4 ? T('Ext') : 'A' + (k + 1), g:c ? (c.g.get(id) || 0) + c.purge / c.g.size : 0} : null).concat(p.two ? p.swap.map(([k, , id]) => ({f:shelfGet(id), slot:(k === 4 ? T('Ext') : 'A' + (k + 1)) + '+', g:c ? (c.g.get(id) || 0) + c.purge / c.g.size : 0})) : []).filter(x => x && x.f), w = who && who.get(p);
  return {p, i, id:plId(p), t:c ? c.real || c.min : 0, g:c ? c.sum + c.purge : 0, l, sp, who:w ? [...w].map(([o, n]) => (o.who || T('an order')) + (w.size > 1 ? ' ' + n : '')) : [], link:LINK_BASE + '#plate=' + lbCode(p, i, c, l, sp), W, c};
}
const b36 = (v, n) => Math.max(0, Math.min(36 ** n - 1, Math.round(v) || 0)).toString(36).padStart(n, '0');
function lbCode(p, i, c, l, sp) {
  const a = [plId(p).slice(1), (i + 1).toString(36)]; if (!LB.far) return a.join('.'); let long = 30, s = ''; a.push(b36(c ? c.real || c.min : 0, 2), b36(c ? c.sum + c.purge : 0, 2), sp.map(x => x.f.hex.slice(1, 7).toLowerCase() + b36(x.g, 2)).join(''), l.map(x => tagCode(stkKey(docUnpack(x.d))) + b36(x.q, 2)).join(''));
  do { s = encodeURIComponent(l.map(x => x.n.slice(0, long).trim()).join('~')); long -= 4; } while (s.length > 150 && long > 5); return a.concat(s.length > 190 ? '' : s).join('.');
}
function lbRead(s) {
  const q = String(s || '').split('.'), n = v => parseInt(v || '0', 36) || 0, cut = (v, k) => (v || '').match(new RegExp(`.{${k}}`, 'g')) || []; if (!/^[0-9a-z]{3,9}$/.test(q[0])) return null; let nm = []; try { nm = decodeURIComponent(q.slice(6).join('.')).split('~'); } catch (e) {}
  return {id:'p' + q[0], n:n(q[1]) || 1, t:n(q[2]), g:n(q[3]), sp:cut(q[4], 8).map(x => ['#' + x.slice(0, 6), n(x.slice(6))]), l:cut(q[5], 8).map((x, i) => ({c:x.slice(0, 6), q:n(x.slice(6)), n:nm[i] || ''}))};
}
/* what this device keeps about a label it made: with this a plate can still be booked after the list was changed */
function lbStore(l) { for (const b of l) { const old = LB.l.findIndex(x => x.id === b.id); if (old >= 0) LB.l.splice(old, 1); LB.l.unshift({id:b.id, n:b.i + 1, t:Date.now(), sl:b.p.slots.slice(), g:b.c ? [...b.c.g] : [], pu:b.c ? b.c.purge : 0, sum:b.c ? b.c.sum : 0, m:b.c ? b.c.min : 0, f:b.c ? ptRound(b.c.f) : undefined, own:PL.base === 'own' ? 1 : 0, e:b.W}); } LB.l.length = Math.min(LB.l.length, 60); }

/* ---- booking without the plan ---- */
async function lbLog(e) { const log = (await kvGet('printed', [])) || []; log.unshift(e); SHOP.log = log.slice(0, 1000); await kvSet('printed', SHOP.log); const st = await stkPrinted(e); const hit = ordAfter(e); if (hit.length) kvSet('printed', SHOP.log); document.dispatchEvent(new Event('forge-printed')); return {e, st, hit}; }
const lbSpend = (f, g) => { if (f.g < g && f.more > 0) { f.more--; f.g += f.full || 1000; } f.g = Math.max(0, Math.round((f.g - g) * 10) / 10); f.open = true; };
/* a plate of this device that is not in the list any more */
function lbBookKept(k) {
  let v = 0; const n = Math.max(1, k.g.length); for (const [id, g] of k.g) { const f = shelfGet(id), w = g + k.pu / n; if (f) { v += w * kgPrice(f); lbSpend(f, w); } } shelfSave(); const e = Object.assign({t:Date.now(), pl:k.id, g:Math.round(k.sum + k.pu), m:Math.round(k.m), v:Math.round(v / 10) / 100, f:k.f, own:k.own || undefined}, JSON.parse(JSON.stringify(k.e))); wfSettle(e); return lbLog(e);
}
/* a plate that another device planned: the log takes what the label says, the stock what it knows */
function lbBookFar(x) {
  let v = 0; for (const [h, g] of x.sp) { const f = SHELF.list.find(f => f.hex.toLowerCase() === h); if (f) { v += g * kgPrice(f); lbSpend(f, g); } } shelfSave(); let more = 0; const e = {t:Date.now(), pl:x.id, g:x.g, m:x.t, v:Math.round(v / 10) / 100, l:x.l.map(y => { const s = stkByTag(y.c); if (s && s.v && STK.auto) { s.q += y.q; more += y.q; } return {n:s ? s.n : y.n || '?', z:s ? s.z : '', q:y.q, d:s && s.d && !s.v ? s.d : undefined}; })}; if (more) stkSave(); return lbLog(e).then(r => Object.assign(r, {st:r.st + more}));
}
/* where a label belongs: {p (in the list), done, e (its entry in the log)}, {k (kept)} or {far} */
function lbFind(x) { const p = PL.plan && PL.plan.plates.find(p => plId(p) === x.id); if (p) return {p, i:PL.plan.plates.indexOf(p), done:PL.done[p.key] || 0, e:PL.done[p.key] ? SHOP.log.find(e => e.t === PL.done[p.key]) : null}; const e = SHOP.log.find(e => e.pl === x.id); if (e) return {e, done:e.t}; const k = LB.l.find(k => k.id === x.id); return k ? {k} : {far:true}; }
