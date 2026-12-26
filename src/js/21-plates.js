/* ================= Plates: many minis on as few plates and spools as possible ================= */
const PL = {items:[], max:4, free:0, base:'with', gap:5, sel:0, plan:null, done:{}, start:[0, 0, 0, 0, 0], ready:null, mass:new Map(), size:new Map(), pics:new Map()};
const PLB = {x0:7, y0:6, x1:250, y1:250, tx:195, ty:189};            // usable bed (mm); the prime tower keeps the corner from tx, ty
VIEWS.plates = 'viewPlates'; VIEW_NAMES.plates = 'Plates';
TOOLS.splice(4, 0, {go:'plates', icon:'plates', n:'Plate Planner', d:'Many minis on one plate, with the fewest spools'});
function plLoad() { return PL.ready || (PL.ready = Promise.all([shelfLoad(), kvGet('plate')]).then(([, v]) => { if (v) { Object.assign(PL, {max:v.max || 4, free:v.free || 0, base:v.base || 'with', gap:v.gap || 5, done:v.done || {}, start:v.start || PL.start}); PL.items = (v.items || []).map(x => { const d = docUnpack(x.d); return d ? {id:x.id, q:x.q, map:x.map || {}, d} : null; }).filter(Boolean); } else plStart(); plPlan(); plBadge(); })); }
function plSave() { kvSet('plate', {max:PL.max, free:PL.free, base:PL.base, gap:PL.gap, done:PL.done, start:PL.start, items:PL.items.map(i => ({id:i.id, q:i.q, map:i.map, d:docPack(i.d)}))}); plBadge(); }
const plStart = () => { PL.start = [1, 2, 3, 4, 5].map(n => { const f = SHELF.list.find(x => x.slot === n); return f ? f.id : 0; }); };
function plBadge() { const n = PL.items.reduce((s, i) => s + i.q, 0); document.querySelectorAll('[data-go=plates]').forEach(a => { let b = a.querySelector('.cnt'); if (!n) { if (b) b.remove(); return; } if (!b) { b = document.createElement('i'); b.className = 'cnt'; a.append(b); } b.textContent = n > 99 ? '99+' : n; }); }
async function plAddMini(d, q = 1, quiet) {
  await plLoad(); const sig = setSig(d), it = PL.items.find(i => i.sig === sig || (i.sig = setSig(i.d)) === sig); if (!PL.items.length) plStart();
  if (it) it.q += q; else PL.items.push({id:newId(), q, map:{}, sig, d:{name:d.name, W:d.W, H:d.H, pal:d.pal.slice(), cls:d.cls, f:Uint8Array.from(d.f), b:d.b ? Uint8Array.from(d.b) : null, s:d.s || null, t:Date.now(), u:Date.now()}});
  if (quiet) return; plChanged(); toast(T('“{0}” is on the plate planner.', d.name), VIEW === 'plates' ? {} : {id:'plate', label:T('Show'), action:() => go('plates')});
}
async function plAddMany(l) { for (const x of l) await plAddMini(x.d, x.q || 1, true); if (l.length) { plChanged(); toast(T('{0} minis added to the plate planner.', l.reduce((s, x) => s + (x.q || 1), 0)), VIEW === 'plates' ? {} : {id:'plate', label:T('Show'), action:() => go('plates')}); } }
function plChanged() { plSave(); plPlan(); if (VIEW === 'plates') plDraw(); }

/* ---- measuring ---- */
const plSize = it => { const k = it.sig || (it.sig = setSig(it.d)); let s = PL.size.get(k); if (!s) { try { s = miniSize(it.d); } catch (e) { console.warn(e); } PL.size.set(k, s || {bad:true}); } return s && !s.bad ? s : null; };
let plMassT = 0;
function plMassRun() { clearTimeout(plMassT); const todo = PL.items.find(i => !PL.mass.has(i.sig)); if (!todo) return; plMassT = setTimeout(() => { try { PL.mass.set(todo.sig, miniMass(todo.d)); } catch (e) { console.warn(e); PL.mass.set(todo.sig, null); } if (VIEW === 'plates' && !PL.items.some(i => !PL.mass.has(i.sig))) plDraw(true); plMassRun(); }, 15); }

/* ---- packing: free rectangles, filled from the lower left ---- */
function plRects(tower) { const g = PL.gap, W = PLB.x1 - PLB.x0 + g, H = PLB.y1 - PLB.y0 + g; return tower ? [{x:PLB.x0, y:PLB.y0, w:PLB.tx - PLB.x0, h:H}, {x:PLB.x0, y:PLB.y0, w:W, h:PLB.ty - PLB.y0}] : [{x:PLB.x0, y:PLB.y0, w:W, h:H}]; }
function plSpot(free, w, h, turn) { let best = null; const g = PL.gap, tryIt = (W, H, rot) => { for (const r of free) if (W + g <= r.w + 1e-6 && H + g <= r.h + 1e-6) { const s = (r.y + H) * 1000 + r.x + (rot ? 14000 : 0); if (!best || s < best.s) best = {s, x:r.x, y:r.y, w:W, h:H, rot}; } }; tryIt(w, h, false); if (turn) tryIt(h, w, true); return best; }
function plCut(free, p) { const g = PL.gap, X1 = p.x + p.w + g, Y1 = p.y + p.h + g, out = []; for (const r of free) { if (p.x >= r.x + r.w - 1e-6 || X1 <= r.x + 1e-6 || p.y >= r.y + r.h - 1e-6 || Y1 <= r.y + 1e-6) { out.push(r); continue; }
    if (p.x > r.x) out.push({x:r.x, y:r.y, w:p.x - r.x, h:r.h}); if (X1 < r.x + r.w) out.push({x:X1, y:r.y, w:r.x + r.w - X1, h:r.h}); if (p.y > r.y) out.push({x:r.x, y:r.y, w:r.w, h:p.y - r.y}); if (Y1 < r.y + r.h) out.push({x:r.x, y:Y1, w:r.w, h:r.y + r.h - Y1}); }
  return out.filter((a, i) => a.w > 6 && a.h > 6 && !out.some((b, j) => i !== j && a.x >= b.x - 1e-6 && a.y >= b.y - 1e-6 && a.x + a.w <= b.x + b.w + 1e-6 && a.y + a.h <= b.y + b.h + 1e-6 && (j < i || a.w < b.w - 1e-6 || a.h < b.h - 1e-6 || a.x > b.x + 1e-6 || a.y > b.y + 1e-6))); }
const uni = (a, b) => { const s = new Set(a); for (const x of b) s.add(x); return s; };
const without = (a, b) => [...a].filter(x => !b.has(x)).length;

/* ---- which spools: every mini gets a set of spools, and few sets serve all of them ---- */
const PL_FREE = [0, 0.075, 0.16];                    // how much further than the closest spool a colour may go
/* the jobs: a figure, a base, or both together; hx = its colours */
function plJobs() {
  const out = []; for (const it of PL.items) { const s = plSize(it); it.fil = null; if (!s) continue; const low = l => [...new Set(l.map(h => h.toLowerCase()))];
    if (!s.D) { out.push({it, roles:['figure'], hx:low(s.fig)}); continue; }
    if (PL.base === 'with') out.push({it, roles:['figure', 'base'], hx:low([...s.fig, ...s.bas])}); else { out.push({it, roles:['figure'], hx:low(s.fig)}); if (PL.base === 'own') out.push({it, roles:['base'], hx:low(s.bas)}); } } return out;
}
/* job.can: for each colour, the spools it may use, as Map id -> extra distance. The closest fit is always allowed. */
function plChoices(jobs) {
  const pool = shelfOn(), tol = PL_FREE[PL.free] || 0; for (const j of jobs) { const best = spoolsFor(j.hx, j.it.map); j.best = best; j.can = j.hx.map(h => { const b = best.get(h), m = new Map(); if (!b) return m; m.set(b.id, 0); if (!tol || j.it.map[h] || SHELF.learn[h]) return m; const d0 = Math.min(hexDist(h, b.hex), ...pool.map(f => hexDist(h, f.hex))), db = hexDist(h, b.hex); for (const f of pool) { const d = hexDist(h, f.hex); if (d <= d0 + tol && f.id !== b.id) m.set(f.id, Math.max(0, d - db) + 0.004); } return m; }); }
}
/* the cheapest way to print one job with the spools of a set: {cost, ids} or null; two colours share a spool only if that is their closest fit */
function plFit(j, set) {
  let best = null; const pick = [], used = new Set(), share = new Set(j.best.values()).size < j.best.size; const walk = (i, c) => { if (best && c >= best.cost) return; if (i === j.can.length) { best = {cost:c, ids:pick.slice()}; return; } for (const [id, d] of j.can[i]) { if (!set.has(id) || (used.has(id) && !(share && d === 0))) continue; const had = used.has(id); used.add(id); pick.push(id); walk(i + 1, c + d); pick.pop(); if (!had) used.delete(id); } };
  walk(0, 0); return best;
}
function plSets(jobs) {                              // the fewest spool sets that together can print every job
  const max = PL.max, need = new Map(); for (const j of jobs) for (const m of j.can) for (const id of m.keys()) need.set(id, (need.get(id) || 0) + 1);
  let ids = [...need].sort((a, b) => b[1] - a[1]).map(x => x[0]); const comb = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; }; while (ids.length > max && comb(ids.length, max) > 24000) ids.pop();
  const cand = new Map(), add = l => { const k = l.slice().sort().join(); if (!cand.has(k)) cand.set(k, new Set(l)); }; const own = j => [...new Set([...j.best.values()].map(f => f.id))];
  for (const a of jobs) { add(own(a)); for (const b of jobs) { const u = [...uni(new Set(own(a)), own(b))]; if (u.length <= max) add(u); } } const cur = [], go_ = i => { if (cur.length === Math.min(max, ids.length)) { add(cur); return; } for (let k = i; k < ids.length; k++) { cur.push(ids[k]); go_(k + 1); cur.pop(); } }; go_(0);
  const all = [...cand.values()].map(set => ({set, fit:jobs.map(j => plFit(j, set))})); let left = new Set(jobs.keys()), got = [];
  while (left.size) { let best = null, prev = got.length ? got[got.length - 1].set : new Set(); for (const c of all) { let n = 0, cost = 0; for (const i of left) if (c.fit[i]) { n++; cost += c.fit[i].cost; } if (!n) continue; const s = n * 10 - cost * 6 - c.set.size * 0.4 - (got.length ? without(c.set, prev) * 0.3 : 0); if (!best || s > best.s) best = {s, c}; } if (!best) break; got.push(best.c); for (const i of [...left]) if (best.c.fit[i]) left.delete(i); }
  for (let k = got.length - 1; k >= 0; k--) { const rest = got.filter((_, i) => i !== k); if (rest.length && jobs.every((_, i) => !got[k].fit[i] || rest.some(c => c.fit[i]))) got = rest; }      // a set that the others cover is not needed
  jobs.forEach((j, i) => { let b = null; for (const c of got) { const f = c.fit[i]; if (f && (!b || f.cost < b.f.cost - 1e-9)) b = {f, c}; } j.fil = new Map(j.hx.map((h, k) => [h, b ? shelfGet(b.f.ids[k]) : j.best.get(h)])); j.set = b ? b.c : null; }); return got;
}

/* ---- the plan ---- */
function plPlan() {
  const jobs = plJobs(); plChoices(jobs); if (jobs.length) plSets(jobs); let out = plPack(jobs, false); if (jobs.length) { const t = plPack(jobs, true); if (t.plates.length < out.plates.length || t.skipped.length < out.skipped.length) out = t; }
  PL.plan = out; for (const j of jobs) if (!j.it.fil || j.roles[0] === 'figure') j.it.fil = j.fil; for (const it of PL.items) if (!plSize(it)) out.skipped.push(it); for (const p of out.plates) { plCentre(p); if (p.fils.size > PL.max) out.over.push(p); } plOrder(out);
  if (PL.sel >= out.plates.length) PL.sel = Math.max(0, out.plates.length - 1); plMassRun(); return out;
}
function plPack(jobs, turn) {
  const out = {plates:[], skipped:[], over:[]}, G = new Map(); for (const j of jobs) { const s = plSize(j.it), fils = new Set([...j.fil.values()].filter(Boolean).map(f => f.id)), parts = j.roles.map(r => r === 'figure' ? {role:r, it:j.it, fil:j.fil, w:s.w, h:s.h + s.tab + (s.ext || 0)} : {role:r, it:j.it, fil:j.fil, w:s.D, h:s.bd || s.D}), area = parts.reduce((a, p) => a + p.w * p.h, 0); let g = G.get(j.set || j); if (!g) G.set(j.set || j, g = {fils:new Set(), list:[], area:0}); g.fils = uni(g.fils, fils); for (let k = 0; k < j.it.q; k++) { g.list.push({it:j.it, parts, fils, area}); g.area += area; } }
  const groups = [...G.values()].sort((a, b) => b.area - a.area);
  const put = (p, parts) => { let f = p.free; const at = []; for (const q of parts) { const s = plSpot(f, q.w, q.h, turn && q.role === 'figure'); if (!s) return false; at.push({it:q.it, role:q.role, fil:q.fil, x:s.x, y:s.y, w:s.w, h:s.h, rot:s.rot}); f = plCut(f, s); } p.free = f; p.objs.push(...at); return true; };
  const fresh = fils => { const p = {allow:new Set(fils), fils:new Set(), objs:[], free:plRects(fils.size > 1)}; out.plates.push(p); return p; }, uses = (p, q) => { const s = plSize(q.it); for (const h of q.role === 'figure' ? s.fig : s.bas) { const f = q.fil.get(h.toLowerCase()); if (f) p.fils.add(f.id); } };
  for (const g of groups) { g.list.sort((a, b) => b.area - a.area || (a.it.id < b.it.id ? -1 : a.it.id > b.it.id ? 1 : 0));
    for (const c of g.list) { const ok = out.plates.filter(p => uni(p.allow, c.fils).size <= PL.max && (p.allow.size > 1 || without(c.fils, p.allow) === 0)).sort((a, b) => without(c.fils, a.allow) - without(c.fils, b.allow)); let done = false;
      for (const p of ok) if (put(p, c.parts)) { p.allow = uni(p.allow, c.fils); c.parts.forEach(q => uses(p, q)); done = true; break; } if (done) continue;
      const p = fresh(uni(g.fils, c.fils).size <= PL.max ? uni(g.fils, c.fils) : c.fils); if (put(p, c.parts)) { c.parts.forEach(q => uses(p, q)); continue; }
      let lost = 0; for (const q of c.parts) { let hit = false; for (const r of [p, ...ok]) if (put(r, [q])) { r.allow = uni(r.allow, c.fils); uses(r, q); hit = true; break; } if (!hit && c.parts.length > 1) { const r = fresh(c.fils); if (put(r, [q])) { uses(r, q); hit = true; } else out.plates.pop(); } if (!hit) lost++; } if (lost && !out.skipped.includes(c.it)) out.skipped.push(c.it); } }
  out.plates = out.plates.filter(p => p.objs.length); for (const p of out.plates) p.free = null; return out;
}
/* the parts move together toward the middle of the free bed */
function plCentre(p) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const o of p.objs) { x0 = Math.min(x0, o.x); y0 = Math.min(y0, o.y); x1 = Math.max(x1, o.x + o.w); y1 = Math.max(y1, o.y + o.h); } const tower = p.fils.size > 1, g = PL.gap; let best = [0, 0, 1e9]; const cx = (PLB.x0 + PLB.x1) / 2, cy = (PLB.y0 + PLB.y1) / 2;
  for (let a = 0; a <= 12; a++) for (let b = 0; b <= 12; b++) { const dx = (PLB.x1 - x1) * a / 12, dy = (PLB.y1 - y1) * b / 12; if (tower && p.objs.some(o => o.x + o.w + dx > PLB.tx - g && o.y + o.h + dy > PLB.ty - g)) continue; const s = Math.hypot((x0 + x1) / 2 + dx - cx, (y0 + y1) / 2 + dy - cy); if (s < best[2]) best = [dx, dy, s]; } for (const o of p.objs) { o.x += best[0]; o.y += best[1]; } }
/* the order with the fewest spool changes, then the fewest spools lying open; and which AMS slot each spool takes */
function plOrder(out) {
  const P = out.plates, n = P.length; if (!n) return; const start = new Set(PL.start.filter(Boolean));
  const cost = o => { let c = 0, prev = start; const first = new Map(), last = new Map(); o.forEach((k, i) => { c += without(P[k].fils, prev) * 10; prev = P[k].fils; for (const f of P[k].fils) { if (!first.has(f)) first.set(f, i); last.set(f, i); } }); for (const [f, a] of first) c += last.get(f) - a; return c; };
  let best = null; for (let s = 0; s < Math.min(n, 24); s++) { const left = new Set(P.keys()), o = [s]; left.delete(s); while (left.size) { const a = P[o[o.length - 1]].fils; let b = -1, bs = 1e9; for (const k of left) { const c = without(P[k].fils, a) * 10 + without(a, P[k].fils); if (c < bs) { bs = c; b = k; } } o.push(b); left.delete(b); } const c = cost(o); if (!best || c < best.c) best = {c, o}; }
  for (let round = 0, more = true; more && round < 12; round++) { more = false; for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) { const o = best.o.slice(0, i).concat(best.o.slice(i, j + 1).reverse(), best.o.slice(j + 1)), c = cost(o); if (c < best.c) { best = {c, o}; more = true; } } if (n > 40) break; }
  out.plates = best.o.map(k => P[k]); let slots = PL.start.slice(); const lastUse = new Map(); out.plates.forEach((p, i) => p.fils.forEach(f => lastUse.set(f, i))); out.changes = 0; let open = 0;
  out.plates.forEach((p, i) => { const need = [...p.fils], cap = Math.max(PL.max, need.length); p.load = need.filter(f => !slots.includes(f)); p.out = []; slots = slots.slice(); while (slots.length < cap) slots.push(0);
    for (const f of p.load) { let s = -1, sv = -2; for (let k = 0; k < cap; k++) { if (slots[k] && p.fils.has(slots[k])) continue; const v = !slots[k] ? 1e6 : (lastUse.has(slots[k]) && lastUse.get(slots[k]) > i ? (() => { let u = i + 1; while (!out.plates[u].fils.has(slots[k])) u++; return u; })() : 1e5) - k / 100; if (v > sv) { sv = v; s = k; } } if (s < 0) continue; if (slots[s]) p.out.push(slots[s]); slots[s] = f; }
    p.slots = slots.slice(); out.changes += p.load.length; p.key = need.sort().join() + '|' + p.objs.map(o => o.it.id + o.role[0] + Math.round(o.x) + ',' + Math.round(o.y)).join(); const seen = [...lastUse].filter(([f, l]) => l >= i && out.plates.findIndex(q => q.fils.has(f)) <= i).length; open = Math.max(open, seen); });
  out.open = open; out.spools = lastUse.size;
}
/* grams per spool, colour changes, minutes */
function plCost(p) {
  const g = new Map(), zs = [], seen = new Set(); let miss = false; for (const o of p.objs) { const m = PL.mass.get(o.it.sig); if (m === undefined) { miss = true; continue; } if (!m) continue; const r = m[o.role]; for (const [h, v] of r.g) { const f = o.fil.get(h.toLowerCase()); if (f) g.set(f.id, (g.get(f.id) || 0) + v); } const k = o.it.id + o.role; if (!seen.has(k)) { seen.add(k); for (const [h, a, b] of r.z) { const f = o.fil.get(h.toLowerCase()); if (f) zs.push([f.id, a, b]); } } }
  if (miss) return null; const s = plateSwaps(zs), sum = [...g.values()].reduce((a, b) => a + b, 0), purge = s.n * SWAP_G; return {g, sum, swaps:s.n, purge, min:START_MIN + sum * G_MIN + s.n * SWAP_MIN};
}

/* ---- drawing ---- */
function plPic(it, fil) {                                // the front as it will print, in the colours of the chosen spools
  const k = it.sig + '|' + [...fil].map(([h, f]) => h + f.hex).join(); let c = PL.pics.get(k); if (c) return c; const z = plSize(it); if (z && z.kind === 'token') { c = withMini(it.d, () => tokenPic(240, h => (fil.get(h.toLowerCase()) || {hex:h}).hex)); PL.pics.set(k, c); return c; } if (z && FLAT[z.kind] && z.kind !== 'tile') { c = withMini(it.d, () => flatPic(buildModel(), 300, h => (fil.get(h.toLowerCase()) || {hex:h}).hex)); PL.pics.set(k, c); return c; } const g = gridOf(it.d); c = document.createElement('canvas'); c.width = g.W; c.height = g.H; const x = c.getContext('2d'), im = x.createImageData(g.W, g.H), rgb = g.pal.map(h => rgbOf((fil.get(h.toLowerCase()) || {hex:h}).hex));
  for (let i = 0; i < g.W * g.H; i++) if (g.front[i] >= 0) { const [r, q, b] = rgb[g.front[i]]; im.data[i * 4] = r; im.data[i * 4 + 1] = q; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); if (PL.pics.size > 300) PL.pics.clear(); PL.pics.set(k, c); return c;
}
function plPaint(cv, p, px, plain) {
  const k = px / BED; cv.width = cv.height = Math.round(px); const x = cv.getContext('2d'); x.fillStyle = '#26221F'; x.fillRect(0, 0, px, px);
  if (!plain) { x.strokeStyle = 'rgba(255,255,255,.055)'; x.lineWidth = 1; for (let i = 1; i < 8; i++) { const a = Math.round(i * 32 * k) + 0.5; x.beginPath(); x.moveTo(a, 0); x.lineTo(a, px); x.moveTo(0, a); x.lineTo(px, a); x.stroke(); } }
  const Y = v => px - v * k;
  if (p.fils.size > 1) { x.save(); x.globalAlpha = 0.8; x.fillStyle = '#37302B'; x.fillRect(206 * k, Y(236), 35 * k, 35 * k); x.strokeStyle = '#6B5D4F'; x.lineWidth = Math.max(1, k * 0.8); x.strokeRect(206 * k, Y(236), 35 * k, 35 * k); if (!plain && k > 1.4) { x.fillStyle = '#BFB398'; x.font = `500 ${Math.round(4.6 * k)}px "IBM Plex Mono",monospace`; x.textAlign = 'center'; x.fillText(T('prime'), 223.5 * k, Y(221)); x.fillText(T('tower'), 223.5 * k, Y(214.5)); } x.restore(); }
  for (const o of p.objs) { const s = plSize(o.it); x.save();
    if (o.role === 'base' && s.bd) { const f = o.fil.get(s.base.toLowerCase()) || {hex:s.base}; const cl = s.cp ? POCK.d + 0.2 : 0; x.fillStyle = f.hex; for (const c of s.cp || []) { x.beginPath(); for (const [u, v] of [[-POCK.n, cl + 1], [-POCK.n, cl], [-POCK.w, 0.2], [POCK.w, 0.2], [POCK.n, cl], [POCK.n, cl + 1]]) x.lineTo((o.x + c + u) * k, Y(o.y + v)); x.fill(); } cdRR(x, o.x * k, Y(o.y + o.h), o.w * k, (o.h - cl) * k, 2 * k); x.fill(); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = Math.max(1, 0.5 * k); x.stroke(); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect((o.x + o.w * 0.06) * k, Y(o.y + cl + (o.h - cl) * (cl ? 0.32 : 0.5) + 1.3), o.w * 0.88 * k, 2.6 * k); }
    else if (o.role === 'base') { const cx = (o.x + o.w / 2) * k, cy = Y(o.y + o.h / 2), r = s.D / 2 * k, f = o.fil.get(s.base.toLowerCase()) || {hex:s.base}; x.fillStyle = f.hex; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = Math.max(1, 0.5 * k); x.stroke(); x.beginPath(); x.arc(cx, cy, r * 0.88, 0, 7); x.strokeStyle = 'rgba(255,255,255,.13)'; x.stroke(); x.fillStyle = 'rgba(0,0,0,.55)'; const tw = Math.min(s.w, s.D * 0.7) * 0.6 * k; x.fillRect(cx - tw / 2, cy - 1.3 * k, tw, 2.6 * k); }
    else { const slabC = (o.fil.get(s.slab.toLowerCase()) || {hex:s.slab}).hex, pic = plPic(o.it, o.fil), tw = s.w * k, th = s.h * k, tab = s.tab * k; x.imageSmoothingEnabled = pic.width > tw; if (o.rot) { x.translate(o.x * k, Y(o.y)); x.rotate(-Math.PI / 2); x.translate(0, 0); /* the figure's up points left on the plate */ x.translate(0, o.w * k); x.fillStyle = slabC; x.fillRect(tw * 0.3, -tab, tw * 0.4, tab); if (s.ring) ringShape(x, s.ring, 0, -tab, k, slabC); x.drawImage(pic, 0, -tab - th, tw, th); }
      else { x.fillStyle = slabC; x.fillRect(o.x * k + tw * 0.3, Y(o.y + s.tab), tw * 0.4, tab); if (s.ring) ringShape(x, s.ring, o.x * k, Y(o.y + s.tab), k, slabC); if (s.kind === 'token') { x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = Math.max(1, 0.5 * k); x.beginPath(); x.arc(o.x * k + tw / 2, Y(o.y + s.h / 2), tw / 2, 0, 7); x.stroke(); } x.drawImage(pic, o.x * k, Y(o.y + s.tab + s.h), tw, th); } }
    x.restore(); }
}
const filDot = (f, big) => `<i class="fdot${big ? ' lg' : ''}" style="background:${f.hex}"></i>`;
const plTitle = (p, i) => T('Plate {0}', i + 1);
function plDraw(light) {
  if (VIEW !== 'plates' || !PL.plan) return; const pl = PL.plan, n = PL.items.reduce((s, i) => s + i.q, 0), empty = !PL.items.length;
  $('viewPlates').classList.toggle('isempty', empty); $('plEmpty').hidden = !empty; $('plSave').disabled = !pl.plates.length;
  $('plMax').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === PL.max)); $('plBase').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.b === PL.base)); $('plFree').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === PL.free)); $('plFreeNote').textContent = T(['Every colour prints with its closest spool.', 'Colours may shift a little, so more minis share the same spools.', 'Colours may shift clearly, for the fewest spools and plates.'][PL.free]); $('plGap').value = PL.gap; $('plGapV').textContent = PL.gap + ' mm';
  if (empty) { $('plEmpty').innerHTML = `${ic('plates', 'l')}<h2>${esc(T('Print many minis in one go'))}</h2><p>${esc(T('Add minis with the number of copies you want. The planner puts them on the plate, groups them by colour so the fewest spools are open, and makes one Bambu Studio project per plate.'))}</p>`; const b = document.createElement('button'); b.type = 'button'; b.className = 'primary big'; b.innerHTML = ic('plus') + `<span>${esc(T('Add minis'))}</span>`; b.onclick = plPick; $('plEmpty').append(b); return; }
  $('plSum').innerHTML = `<b>${esc(T('{0} minis', n))}</b><span>${esc(T('{0} designs', PL.items.length))}</span>`;
  if (!light) plList(); const p = pl.plates[PL.sel]; plStage(); const strip = $('plStrip'); strip.innerHTML = '';
  pl.plates.forEach((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === PL.sel); b.className = 'plcard' + (PL.done[q.key] ? ' done' : ''); const c = document.createElement('canvas'); plPaint(c, q, 132, true); const t = document.createElement('span'); t.innerHTML = `<b>${esc(plTitle(q, i))}</b><span class="fdots">${[...q.fils].map(id => filDot(shelfGet(id))).join('')}</span>`; b.append(c, t); if (PL.done[q.key]) { const k = document.createElement('i'); k.className = 'tick'; k.innerHTML = ic('check'); b.append(k); } b.onclick = () => { PL.sel = i; plDraw(true); }; strip.append(b); });
  plTicket(p);
}
function plStage() { const p = PL.plan.plates[PL.sel], box = $('plStage'), cv = $('plCv'); if (!p || !box.offsetParent) return; const w = Math.max(160, Math.min(box.clientWidth, box.clientHeight || 9999) - 24), r = Math.min(2, devicePixelRatio || 1); cv.style.width = cv.style.height = w + 'px'; plPaint(cv, p, Math.round(w * r)); }
function plList() {
  const box = $('plItems'); box.innerHTML = ''; const bad = new Set(PL.plan.skipped);
  for (const it of PL.items) { const s = plSize(it), r = document.createElement('div'); r.className = 'plitem' + (bad.has(it) ? ' bad' : ''); const p = document.createElement('div'); p.className = 'pth'; p.append(fitPic(docPic(it.d, 'f'), 46, 50)); const m = document.createElement('div'); m.className = 'pm1';
    m.innerHTML = `<b title="${esc(it.d.name)}">${esc(it.d.name)}</b><small>${s ? esc(NOCLASS[s.kind] ? T(KINDS[s.kind]) : SIZES[s.size] ? SIZES[s.size].label : T('Custom')) + ' · ' + loc(fx(s.w, 0) + ' × ' + fx(s.h, 0) + (s.kind === 'solid' ? ' × ' + fx(s.t, 0) : '')) + ' mm' : ''}</small>`; const d = document.createElement('div'); d.className = 'fils';
    if (it.fil) for (const [h, f] of it.fil) { const b = document.createElement('button'); b.type = 'button'; const far = hexDist(h, f.hex) > FAR, dup = [...it.fil.values()].filter(x => x === f).length > 1; b.className = 'filb' + (far || dup ? ' far' : ''); b.innerHTML = `<i style="background:${h}"></i><i style="background:${f.hex}"></i>`; b.title = T('{0} prints with {1}', h.toUpperCase(), filName(f)) + (dup ? ' · ' + T('shared with another colour of this mini') : far ? ' · ' + T('not a close match') : ''); b.setAttribute('aria-label', b.title); b.onclick = () => plMap(it, h, f); d.append(b); } m.append(d);
    if (bad.has(it)) { const w = document.createElement('small'); w.className = 'warnt'; w.textContent = T('Too big for the plate beside the prime tower.'); m.append(w); } const nw = s && ntWarn(ntOf(it.d).k, ntOf(it.d).h); if (nw) { const w = document.createElement('small'); w.className = 'warnt'; w.textContent = T('Last test print: {0}', ntWhat(nw)); w.title = ntSay(nw); m.append(w); }
    const q = document.createElement('div'); q.className = 'qty'; const btn = (icn, lab, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon'; b.innerHTML = ic(icn); b.setAttribute('aria-label', T(lab)); b.onclick = fn; return b; }; const n = document.createElement('input'); n.type = 'number'; n.min = 0; n.max = 99; n.value = it.q; n.setAttribute('aria-label', T('Copies')); n.onchange = () => { it.q = Math.max(0, Math.min(99, Math.round(+n.value || 0))); if (!it.q) PL.items = PL.items.filter(x => x !== it); plChanged(); };
    q.append(btn(it.q > 1 ? 'minus' : 'trash', it.q > 1 ? 'One less' : 'Remove', () => { if (--it.q <= 0) PL.items = PL.items.filter(x => x !== it); plChanged(); }), n, btn('plus', 'One more', () => { it.q = Math.min(99, it.q + 1); plChanged(); })); r.append(p, m, q); box.append(r); }
}
/* choose the spool for one colour; the choice is remembered for this colour everywhere */
function plMap(it, h, cur) {
  const box = document.createElement('div'); box.className = 'spoolpick'; const all = shelfOn().map(f => [hexDist(h, f.hex), f]).sort((a, b) => a[0] - b[0]); let done = null;
  for (const [, f] of all) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', f === cur); b.innerHTML = filDot(f, true) + `<span>${esc(filName(f))}</span>`; b.onclick = () => done(f); box.append(b); }
  const c = document.createElement('div'); c.className = 'row'; c.innerHTML = `<i class="fdot lg" style="background:${h}"></i><span class="mono">${h.toUpperCase()}</span>`; const wrap = document.createElement('div'); wrap.className = 'stack'; wrap.append(c, box);
  done = f => { it.map[h] = f.id; SHELF.learn[h] = f.id; shelfSave(true); $('ask').hidden = true; $('askBox').innerHTML = ''; plChanged(); }; ask({title:T('Print this colour with'), body:wrap, only:true, ok:T('Close')});
}
function plTicket(p) {
  const box = $('plInfo'); box.innerHTML = ''; if (!p) return; const i = PL.sel, pl = PL.plan, c = plCost(p), done = !!PL.done[p.key]; const el = (t, cl, h) => { const e = document.createElement(t); if (cl) e.className = cl; if (h !== undefined) e.innerHTML = h; return e; };
  const nf = p.objs.filter(o => o.role === 'figure').length, nb = p.objs.length - nf; box.append(el('div', 'plhead', `<h2>${esc(plTitle(p, i))}</h2><span class="note">${esc([nf ? T('{0} figures', nf) : '', nb ? T('{0} bases', nb) : ''].filter(Boolean).join(' · '))}</span>`));
  const ls = el('div', 'spools'); p.slots.forEach((id, k) => { const f = id && shelfGet(id), used = f && p.fils.has(id); if (!f && k >= PL.max) return; const isNew = p.load.includes(id); ls.append(el('div', 'spool' + (used ? '' : ' idle'), `<span class="sl">${k === 4 ? esc(T('Ext')) : 'A' + (k + 1)}</span>${f ? filDot(f, true) : '<i class="fdot lg none"></i>'}<span class="grow"><b>${f ? esc(filName(f)) : esc(T('empty'))}</b>${c && used ? `<small>${loc(fx(c.g.get(id) || 0))} g</small>` : used ? '' : f ? `<small>${esc(T('not used here'))}</small>` : ''}</span>${isNew ? `<span class="badge acc">${esc(T('load'))}</span>` : used ? `<span class="badge">${esc(T('stays'))}</span>` : ''}`)); });
  box.append(el('div', 'lab', esc(T('Spools'))), ls); if (p.out.length) box.append(el('p', 'note', p.out.map(id => { const f = shelfGet(id); let u = -1; for (let k = i + 1; k < pl.plates.length && u < 0; k++) if (pl.plates[k].fils.has(id)) u = k; return f ? esc(u < 0 ? T('Take out {0} and seal it: no later plate needs it.', filName(f)) : T('Take out {0} and keep it dry until plate {1}.', filName(f), u + 1)) : ''; }).filter(Boolean).join('<br>')));
  if (p.fils.size > PL.max) box.append(el('p', 'note warnt', esc(T('This plate needs {0} colours. Choose 5 colours, or let two colours share a spool.', p.fils.size))));
  const t = el('table', 'facts'), row = (a, b) => t.append(el('tr', '', `<td>${esc(T(a))}</td><td>${b}</td>`)); if (c) { row('Time', '≈ ' + hhmm(c.min)); row('Filament', '≈ ' + loc(fx(c.sum, 0)) + ' g'); row('Colour changes', c.swaps + ' · ≈ ' + loc(fx(c.purge, 0)) + ' g'); const m = typeof moneyFor === 'function' ? moneyFor([...c.g].map(([id, g]) => [shelfGet(id), g]).concat([[null, c.purge]])) : null; if (m) row('Filament cost', '≈ ' + m); } else row('Time', '…'); box.append(t);
  const r = el('div', 'stack tight'), bt = (icn, lab, fn, cl) => { const b = el('button', cl || '', ic(icn) + `<span>${esc(T(lab))}</span>`); b.type = 'button'; b.onclick = fn; r.append(b); return b; }; bt('down', 'Save this plate', () => plFiles([i]), 'primary'); bt('check', done ? 'Printed' : 'Mark as printed', () => plPrinted(p, c), done ? 'kept' : ''); if (done) bt('pencil', 'How did it come out?', async () => { const e = ((await kvGet('printed', [])) || []).find(x => x.t === PL.done[p.key]); if (e) plateNotes(e); }); box.append(r);
  const tot = el('div', 'pltot'), cs = pl.plates.map(plCost), ok = cs.every(Boolean); tot.innerHTML = `<div class="lab">${esc(T('All plates'))}</div><div class="plfacts"><span><b>${pl.plates.length}</b>${esc(T('plates'))}</span><span><b>${pl.spools}</b>${esc(T('spools'))}</span><span><b>${pl.open}</b>${esc(T('open at once'))}</span><span><b>${pl.changes}</b>${esc(T('to load'))}</span></div>${ok ? `<p class="note">≈ ${hhmm(cs.reduce((s, x) => s + x.min, 0))} · ≈ ${loc(fx(cs.reduce((s, x) => s + x.sum + x.purge, 0), 0))} g</p>` : ''}`; box.append(tot);
}
async function plPick() { const l = await pickMinis({title:'Add minis', ok:'Add to plates'}); if (l.length) plAddMany(l); }

/* ---- printing ---- */
async function plPrinted(p, c) {
  if (PL.done[p.key]) { await plUnprint(p, c); return; } const t = PL.done[p.key] = Date.now(); if (c) for (const [id, g] of c.g) { const f = shelfGet(id); if (f) { f.g = Math.max(0, Math.round((f.g - g - c.purge / c.g.size) * 10) / 10); f.open = true; } }
  p.slots.forEach((id, k) => { SHELF.list.forEach(f => { if (f.slot === k + 1 && f.id !== id) f.slot = 0; }); const f = id && shelfGet(id); if (f) f.slot = k + 1; }); shelfSave();
  const by = new Map(); for (const o of p.objs) if (o.role === 'figure' || PL.base === 'own') { const k = o.it.id + (o.role === 'base' ? 'b' : ''); const e = by.get(k) || {n:o.it.d.name + (o.role === 'base' ? ' · ' + T('Base') : ''), z:o.it.d.cls, q:0, d:o.role === 'figure' ? docPack(o.it.d) : undefined}; e.q++; by.set(k, e); }
  const log = (await kvGet('printed', [])) || []; log.unshift({t, l:[...by.values()], g:c ? Math.round(c.sum + c.purge) : 0, m:c ? Math.round(c.min) : 0}); log.slice(300).forEach(e => e.l.forEach(x => { delete x.d; })); SHOP.log = log.slice(0, 1000); kvSet('printed', SHOP.log); document.dispatchEvent(new Event('forge-printed')); const st = await stkPrinted(SHOP.log[0]), also = st ? ' ' + T('{0} minis went into the stock.', st) : '';
  plSave(); const left = PL.plan.plates.filter(q => !PL.done[q.key]).length; if (left) { const n = PL.plan.plates.findIndex(q => !PL.done[q.key]); PL.sel = n; toast(T('Logged. {0} plates to go.', left) + also, {label:T('How did it come out?'), action:() => plateNotes(SHOP.log[0])}); } else toast(T('Everything is printed.') + also, {label:T('Empty the list'), action:plEmptyNow}); plDraw(true);
}
/* pressed by mistake: the print leaves the log and the stock again, and the filament goes back on the spools */
async function plUnprint(p, c) {
  const t = PL.done[p.key], log = (await kvGet('printed', [])) || [], e = log.find(x => x.t === t); delete PL.done[p.key]; if (e) { SHOP.log = log.filter(x => x !== e); kvSet('printed', SHOP.log); if (c) { for (const [id, g] of c.g) { const f = shelfGet(id); if (f) f.g = Math.round((f.g + g + c.purge / c.g.size) * 10) / 10; } shelfSave(); } await stkPrinted(e, -1); document.dispatchEvent(new Event('forge-printed')); toast(T('Taken back: it is out of the print log again.')); } plSave(); plDraw(true);
}
function plEmptyNow() { PL.items = []; PL.done = {}; PL.sel = 0; plChanged(); }
async function plFiles(which) {
  const pl = PL.plan, l = which || pl.plates.map((_, i) => i); const say = t => toast(t, {id:'plsave'}); const x = await xp(say); if (!x || !x.plateFile) return; const btn = $('plSave').querySelector('span'), was = btn.textContent; $('plSave').disabled = true; const files = [], names = new Set();
  try { for (const i of l) { btn.textContent = `${files.length + 1} / ${l.length}`; await new Promise(r => setTimeout(r, 20)); const p = pl.plates[i], by = new Map(); for (const o of p.objs) { const k = o.it.id + '|' + o.role; if (!by.has(k)) by.set(k, {it:o.it, role:o.role, fil:o.fil, at:[]}); by.get(k).at.push({x:o.x, y:o.y, rot:o.rot}); }
      const objs = [...by.values()].map(o => withMini(o.it.d, () => { const M = buildModel(), hx = S.colors.map(h => (o.fil.get(h.toLowerCase()) || {hex:h}).hex.toUpperCase()), parts = new Map(); for (const q of M.parts) if (q.role === o.role) { const h = hx[q.ci]; if (!parts.has(h)) parts.set(h, {hex:h, bodies:[]}); parts.get(h).bodies.push(...q.bodies); } return {nm:slug(o.it.d.name) + (o.role === 'base' ? '_base' : ''), role:o.role, D:M.P.D, parts:[...parts.values()], at:o.at}; }));
      const cols = p.slots.filter(id => id && p.fils.has(id)).map(id => shelfGet(id).hex.toUpperCase()), c = document.createElement('canvas'); plPaint(c, p, 512, true); let nm = `plate-${String(i + 1).padStart(2, '0')}_` + [...p.fils].map(id => slug(filName(shelfGet(id)))).join('-'); while (names.has(nm)) nm += '_'; names.add(nm);
      files.push(...await x.plateFile({name:nm, title:T('Plate {0}', i + 1), objs, colours:cols, tower:p.fils.size > 1, thumb:c})); }
    if (l.length === 1 && files.length === 1) { await save(files[0].name, new Blob([files[0].data], {type:'model/3mf'}), say); return; }
    const txt = plText(l); files.push({name:'plates.txt', data:txt}); const blob = await zipNew(files.map(f => ({name:'BerkayMakes plates/' + f.name, data:f.data}))); await save('BerkayMakes plates.zip', blob, say); }
  catch (e) { console.error(e); say(T('The plate could not be made: ') + e.message); } finally { btn.textContent = was; $('plSave').disabled = false; }
}
function plText(l) { const L = []; for (const i of l) { const p = PL.plan.plates[i], c = plCost(p); L.push(plTitle(p, i)); p.slots.forEach((id, k) => { if (id && p.fils.has(id)) L.push(`  ${k === 4 ? T('External spool') : T('AMS slot {0}', k + 1)}: ${filName(shelfGet(id))} ${shelfGet(id).hex.toUpperCase()}` + (c ? ` · ${loc(fx(c.g.get(id) || 0))} g` : '') + (p.load.includes(id) ? ' · ' + T('load') : '')); }); const by = new Map(); for (const o of p.objs) { const k = o.it.d.name + (o.role === 'base' ? ' · ' + T('Base') : ''); by.set(k, (by.get(k) || 0) + 1); } for (const [n, q] of by) L.push(`  ${q} × ${n}`); if (c) L.push(`  ≈ ${hhmm(c.min)} · ≈ ${loc(fx(c.sum + c.purge, 0))} g`); L.push(''); } return L.join('\r\n'); }

/* ---- wiring ---- */
onShow.plates = async () => { await plLoad(); plDraw(); requestAnimationFrame(() => plStage()); };
$('plAdd').onclick = plPick; $('plSave').onclick = () => plFiles(); $('plMax').onclick = e => { const b = e.target.closest('button'); if (b) { PL.max = +b.dataset.n; plChanged(); } }; $('plBase').onclick = e => { const b = e.target.closest('button'); if (b) { PL.base = b.dataset.b; plChanged(); } };
$('plFree').onclick = e => { const b = e.target.closest('button'); if (b) { PL.free = +b.dataset.f; plChanged(); } };
$('plGap').oninput = e => { PL.gap = +e.target.value; $('plGapV').textContent = PL.gap + ' mm'; }; $('plGap').onchange = () => plChanged(); $('plClear').onclick = async () => { if (await ask({title:T('Empty the list'), text:T('All minis are taken off the plates. Your kept minis stay.'), ok:T('Empty'), danger:true})) plEmptyNow(); };
new ResizeObserver(() => { if (VIEW === 'plates' && PL.plan) plStage(); }).observe($('plStage'));
document.addEventListener('forge-shelf', () => { if (PL.plan) { PL.pics.clear(); plPlan(); plDraw(); } });
$('toPlate').hidden = false; $('toPlate').onclick = async () => { if (!S.grid) return; if (!S.pixel || !LINKED) { toast(T('The plate planner takes pixel art. This figure is smooth vector art.')); return; } const d = docSnap(); d.name = (S.name || d.name).trim() || d.name; plAddMini(d); };
GAL_DO.push({n:'Add to plate', icon:'plates', run:d => plAddMini(d)}); act$('Mini', 'Add to plate', 'plates', () => $('toPlate').click()); act$('Plate Planner', 'Add minis', 'plus', () => { go('plates'); plPick(); });
{ const b = $('galPlate'); if (b) b.onclick = async () => { const l = GAL.list.filter(i => i.kind !== 'sculpt'); if (!l.length) return; if (l.length > 12 && !(await ask({title:T('Add {0} minis?', l.length), text:T('One copy of every mini shown here goes to the plate planner.'), ok:T('Add')}))) return; if (l.length > 200) { toast(T('Choose up to 200 minis at a time.')); return; } plAddMany(l.map(it => ({d:galDoc(it), q:1}))); }; }
setTimeout(plLoad, 1200);
/* the same token with the numbers 1 to n, for a gang on the battle map */
$('tokSet').onclick = async () => { const n = Math.max(2, Math.min(30, Math.round(+$('tokN').value) || 6)), d0 = docSnap(); d0.name = (S.name || d0.name).trim() || d0.name; const l = []; for (let i = 1; i <= n; i++) l.push({d:Object.assign({}, d0, {name:d0.name + ' ' + i, s:Object.assign({}, d0.s, {kind:'token', tokNo:i})}), q:1}); await plAddMany(l); toast(T('{0} tokens are on the plate planner.', n), {label:T('Show'), action:() => go('plates'), id:'plate'}); };
