/* ================= Real print times: typed in, or read from a sliced file. Every other time and weight learns from them ================= */
const ptRound = f => f && {m:Math.round(f.m * 10) / 10, c:Math.round(f.c), x:f.x || 0, w:Math.round(f.w * 100) / 100, p:f.p || 1};
const ptNames = l => l.slice(0, 2).map(x => (x.q > 1 ? x.q + ' × ' : '') + x.n).join(', ') + (l.length > 2 ? ' + ' + (l.length - 2) : '');
/* minis that print together: their work, colour changes and weight */
function ptOf(l) { const s = [], zs = []; let w = 0; for (const {d, q} of l) { const m = miniMass(d); if (!m) continue; w += m.g * q; for (const r of [m.figure, m.base]) { if (r.s.length) s.push([r.s, q]); for (const [h, a, b] of r.z) zs.push([h.toLowerCase(), a, b]); } } return {m:ptPlate(s), c:plateSwaps(zs).n, w, p:1}; }
function ptOfLog(e) { if (e.f) return e.f; const l = e.l.map(x => ({d:x.d && docUnpack(x.d), q:x.q})); if (!l.length || l.some(x => !x.d)) return null; try { return e.f = ptRound(ptOf(l)); } catch (er) { console.warn(er); return null; } }
const ptTold = () => document.dispatchEvent(new Event('forge-times'));
/* the time of a plate is known. o: {id, n: name, f: what it was made of, log: its line in the print log} */
async function ptTeach(o, a, r) {
  PTL.l = PTL.l.filter(e => e.id !== o.id); if (o.f) PTL.l.unshift(Object.assign({id:o.id, t:Date.now(), n:String(o.n || '').slice(0, 80), a:Math.round(a * 10) / 10, r:r > 0 ? Math.round(r * 10) / 10 : undefined}, ptRound(o.f))); ptKeep();
  if (o.log) { const log = (await kvGet('printed', [])) || [], e = log.find(x => x.t === o.log); if (e) { e.r = a; if (r > 0) e.g = Math.round(r); SHOP.log = log; await kvSet('printed', log); } } ptTold();
}
async function ptForget(id) {
  PTL.l = PTL.l.filter(e => e.id !== id); ptKeep(); if (id[0] === 'l') { const log = (await kvGet('printed', [])) || [], e = log.find(x => 'l' + x.t === id); if (e && e.r) { delete e.r; SHOP.log = log; await kvSet('printed', log); } } ptTold();
}
document.addEventListener('forge-times', () => { if (MODEL) factsDraw(); if (TM.w) TM.w.clear(); if (VIEW === 'plates' && PL.plan) plDraw(true); if (VIEW === 'workshop') shopDraw(); });
addEventListener('storage', e => { if (e.key === PT_KEY) { ptLoad(); ptTold(); } }); ptLoad();      // another window, or the Box Maker

/* ---- sliced files. Bambu Studio keeps the seconds and grams of every plate in a small list inside the file; plain G-code says them in its comments. Only those few bytes are read ---- */
async function zipPeek(file, want) {
  const rd = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer()), t0 = Math.max(0, file.size - 66000), E = await rd(t0, file.size), txt = new TextDecoder(); let e = E.byteLength - 22; while (e >= 0 && E.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return null;
  const at = E.getUint32(e + 16, true), C = await rd(at, at + E.getUint32(e + 12, true)); for (let p = 0; p + 46 <= C.byteLength && C.getUint32(p, true) === 0x02014b50;) { const nl = C.getUint16(p + 28, true); if (want.test(txt.decode(new Uint8Array(C.buffer, p + 46, nl)))) { const lo = C.getUint32(p + 42, true), H = await rd(lo, lo + 30), s = lo + 30 + H.getUint16(26, true) + H.getUint16(28, true), u = new Uint8Array(await file.slice(s, s + C.getUint32(p + 20, true)).arrayBuffer()); return txt.decode(C.getUint16(p + 10, true) ? inflateRaw(u) : u); } p += 46 + nl + C.getUint16(p + 30, true) + C.getUint16(p + 32, true); } return null;
}
const ptClock = s => { let t = 0; for (const [, n, u] of String(s).matchAll(/([\d.]+)\s*([dhms])/g)) t += +n * {d:1440, h:60, m:1, s:1 / 60}[u]; return t; };
/* -> [{no: plate, a: minutes, r: grams}], or an error in plain words */
async function slicedRead(file) {
  const sum = s => String(s).split(/[,;]/).reduce((a, b) => a + (parseFloat(b) || 0), 0); let l = []; const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  if (head[0] === 80 && head[1] === 75) { const x = await zipPeek(file, /(^|\/)slice_info\.config$/i) || ''; for (const [, b] of x.matchAll(/<plate>([\s\S]*?)<\/plate>/g)) { const v = k => (new RegExp('key="' + k + '"\\s+value="([^"]*)"').exec(b) || [])[1]; l.push({no:+v('index') || l.length + 1, a:(+v('prediction') || 0) / 60, r:+v('weight') || 0}); } }
  else { const t = await file.slice(0, 40000).text() + '\n' + await file.slice(Math.max(0, file.size - 60000)).text(), a = /total estimated time:\s*([^\n;]+)/i.exec(t) || /estimated printing time \(normal mode\)\s*=\s*([^\n]+)/i.exec(t), g = /total filament weight \[g\]\s*[:=]\s*([\d., ]+)/i.exec(t) || /total filament used \[g\]\s*=\s*([\d., ]+)/i.exec(t) || /filament used \[g\]\s*=\s*([\d., ]+)/i.exec(t); if (a) l.push({no:1, a:ptClock(a[1]), r:g ? sum(g[1]) : 0}); }
  l = l.filter(p => p.a > 0); if (!l.length) throw new Error(T('There is no print time in this file. Slice the plate in Bambu Studio first, then choose “Export plate sliced file”.')); return l;
}

/* ---- the question. o as for ptTeach; got: what a dropped file said ---- */
let timeTake = null;                                  // an open question takes a dropped file
async function slicedDrop(file) {
  let l; try { l = await slicedRead(file); } catch (e) { toast(e.message); return; } if (timeTake) { timeTake(l); return; }
  const p = VIEW === 'plates' && PL.plan && PL.plan.plates[PL.sel], c = p && plCost(p); if (c) { plTimeAsk(p, PL.sel, c, l); return; } if (VIEW === 'mini' && MODEL) { miniTimeAsk(l); return; }
  toast(T('This is a sliced file. Open the plate it belongs to and drop it there: the Forge learns its print time.'), {label:T('Plate Planner'), action:() => go('plates')});
}
function timeDlg(o, got) {
  const old = PTL.l.find(e => e.id === o.id), logged = o.log && (SHOP.log || []).find(e => e.t === o.log), w = {a:old ? old.a : logged && logged.r || 0, r:old && old.r || 0}, exp = o.f ? ptMin(o.f) : 0, g = dlg$({title:T('How long does it take?'), cls:'timed', onClose:() => { timeTake = null; }});
  if (o.n) g.body.append(el$('p', 'timen', esc(o.n))); g.body.append(el$('p', 'note', esc(exp ? T('The Forge expects {0} and {1} g.', hhmm(exp), loc(fx(ptGram(PTL.k, o.f), 0))) : T('This print is too old for the Forge to learn from, but the log keeps its time.'))));
  const row = el$('div', 'rtrow'), part = lab => { const d = el$('div', 'rtf', `<div class="lab">${esc(T(lab))}</div>`), r = el$('div', ''); d.append(r); row.append(d); return r; }, num = (to, lab, unit, max) => { const l = el$('label', '', `<input type="number" inputmode="numeric" min="0" max="${max}" aria-label="${esc(T(lab))}"><span>${esc(T(unit))}</span>`); to.append(l); return l.firstChild; }, a = part('Time'), h = num(a, 'Hours', 'h', 999), m = num(a, 'Minutes', 'min', 59), gr = num(part('Filament, if you know it'), 'Filament in grams', 'g', 9999), say = el$('p', 'rtsay'); gr.step = 'any'; gr.inputMode = 'decimal';
  const show = () => { h.value = w.a ? Math.floor((w.a + 0.5) / 60) || '' : ''; m.value = w.a ? Math.round(w.a) % 60 : ''; gr.value = w.r || ''; tell(); }, tell = () => { const d = exp && w.a ? Math.round((w.a / exp - 1) * 100) : 0; say.textContent = !exp || !w.a ? '' : Math.abs(d) < 3 ? T('Just as expected.') : d > 0 ? T('{0} % longer than expected.', d) : T('{0} % shorter than expected.', -d); ok.disabled = !(w.a > 0); };
  h.oninput = m.oninput = () => { w.a = (+h.value || 0) * 60 + (+m.value || 0); tell(); }; gr.oninput = () => { w.r = Math.max(0, +String(gr.value).replace(',', '.') || 0); }; g.body.append(row, say);
  const inp = document.createElement('input'); inp.type = 'file'; inp.hidden = true; const pick = el$('div', 'row tags'), take = l => { const put = p => { w.a = p.a; w.r = p.r; show(); }; pick.innerHTML = ''; if (l.length > 1) for (const p of l) { const b = el$('button', 'tagb', esc(`${T('Plate {0}', p.no)} · ${hhmm(p.a)}`)); b.type = 'button'; b.onclick = () => { for (const x of pick.children) x.setAttribute('aria-pressed', x === b); put(p); }; pick.append(b); } (pick.firstChild ? pick.children[Math.min(l.length - 1, Math.max(0, o.i || 0))].click() : put(l[0])); };
  inp.onchange = async () => { const f = inp.files[0]; inp.value = ''; if (f) try { take(await slicedRead(f)); } catch (e) { toast(e.message); } }; g.body.append(pick, btn$('Read a sliced file', 'folder', () => inp.click(), 'rtfile'), inp, el$('p', 'note', esc(T('Bambu Studio shows the total time after slicing, and so does the printer. Or open the arrow beside “Print plate”, choose “Export plate sliced file”, and read that file here.'))));
  if (old || logged && logged.r) g.btn('Forget it', 'trash', async () => { await ptForget(o.id); if (o.then) o.then(0); g.close(); }, 'danger'); const ok = g.btn('Save', 'check', async () => { g.close(); await ptTeach(o, w.a, w.r); if (o.then) o.then(w.a); const K = PTL.k; toast(!o.f ? T('Noted.') : K.off !== undefined ? T('Noted. The Forge has learned from {0} plates, and is usually within {1} %.', K.n, Math.max(1, Math.round(K.off * 100))) : T('Noted. Every other time now learns from it.')); }, 'primary');
  row.addEventListener('keydown', e => { if (e.key === 'Enter' && !ok.disabled) ok.click(); }); show(); timeTake = take; if (got) take(got); if (!matchMedia('(pointer: coarse)').matches) (w.a >= 60 || !w.a ? h : m).focus();
}
function miniTimeAsk(got) { const f = estimate().f; timeDlg({id:'m' + [Math.round(f.m * 10), f.c, Math.round(f.w * 100)].join('_'), f, n:(S.name || T('Mini')) + (SIZES[S.size] ? ' · ' + T(SIZES[S.size].label) : '')}, got); }
$('factBar').addEventListener('click', e => { if (e.target.closest('[data-f=time]') && MODEL) miniTimeAsk(); if (e.target.closest('[data-f=few]')) fewOpen(); });

/* the time of a print in the log, as a button that asks for the real one */
function timeBtn(e, then) { const b = el$('button', 'timeb' + (e.r ? ' real' : ''), (e.r ? hhmm(e.r) : e.m ? '≈ ' + hhmm(e.m) : esc(T('Time'))) + ic(e.r ? 'check' : 'pencil')); b.type = 'button'; b.title = T('Type in the real time'); b.onclick = () => timeDlg({id:'l' + e.t, f:ptOfLog(e), n:ptNames(e.l), log:e.t, then}); return b; }

/* ---- in the print log: what was learned ---- */
const secs = m => m < 1 ? T('{0} s', Math.round(m * 60)) : Math.round(m * 60) % 60 ? T('{0} min {1} s', Math.floor(Math.round(m * 60) / 60), Math.round(m * 60) % 60) : T('{0} min', Math.round(m));
function timesCard() {
  const K = PTL.k, c = el$('section', 'panel setcard timesc', `<h2>${esc(T('Print times'))}</h2>`), pc = v => Math.max(1, Math.round(v * 100)); if (!K.n) { c.append(el$('p', 'note', esc(T('Times and weights are worked out layer by layer, with the speeds in the plate files. Tap a time in this list and type in how long the plate really took: every other time in the Forge learns from it.')))); return c; }
  c.append(el$('p', 'note', esc((K.n === 1 ? T('Learned from one plate.') : T('Learned from {0} plates.', K.n)) + (K.off !== undefined ? ' ' + (K.off < K.was ? T('A time is now usually {0} % off; without learning it would be {1} %.', pc(K.off), pc(K.was)) : T('A time is usually {0} % off.', pc(K.off))) : ' ' + T('After three plates the Forge can say how exact it is.')))));
  const t = el$('table', 'facts'), row = (a, b) => t.append(el$('tr', '', `<td>${esc(T(a))}</td><td>${esc(b)}</td>`)), q = Math.round((K.k - 1) * 100); row('Before a plate starts', secs(K.s)); row('One colour change', secs(K.c)); row('The printing itself', Math.abs(q) < 2 ? T('as fast as the settings say') : q > 0 ? T('{0} % slower than the settings say', q) : T('{0} % faster than the settings say', -q)); if (PTL.l.some(e => e.r > 0)) row('Purged at each change', loc(fx(K.p, 2)) + ' g'); c.append(t);
  const r = el$('div', 'row'); r.append(btn$('Show the plates', 'clock', timesList)); c.append(r); return c;
}
function timesList() {
  const g = dlg$({title:T('Print times'), cls:'timel'}), draw = () => { g.body.innerHTML = ''; if (!PTL.l.length) { g.close(); return; } const top = Math.max(...PTL.l.map(e => Math.max(e.a, ptMin(e)))); g.body.append(el$('p', 'note rtkey', `<i></i>${esc(T('real time'))}<u></u>${esc(T('what the Forge expects now'))}`));
    for (const e of PTL.l) { const x = ptMin(e), r = el$('div', 'rtr', `<div class="grow"><b>${esc(e.n || T('Plate'))}</b><small>${esc([day(e.t), e.c ? T('{0} colour changes', e.c) : '', ('≈ ' + hhmm(x)).replace(/ /g, '\u00a0')].filter(Boolean).join(' · '))}</small><span class="rtbar"><i style="width:${(e.a / top * 100).toFixed(1)}%"></i><u style="left:${(x / top * 100).toFixed(1)}%"></u></span></div><span class="mono">${hhmm(e.a)}</span>`), b = btn$('', 'x', async () => { await ptForget(e.id); draw(); }, 'ghost icon'); b.setAttribute('aria-label', T('Forget it')); b.title = T('Forget it'); r.append(b); g.body.append(r); } }; draw();
  g.btn('Forget everything', 'trash', async () => { if (!(await ask({title:T('Forget all print times?'), text:T('The Forge goes back to its first guesses. The times in the print log stay.'), ok:T('Forget'), danger:true}))) return; PTL.l = []; ptKeep(); ptTold(); g.close(); }, 'danger'); g.btn('Done', '', g.close, 'primary');
}
act$('Workshop', 'Print times', 'clock', () => { SHOP.tab = 'log'; go('workshop'); });
