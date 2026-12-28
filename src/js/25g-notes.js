/* ================= writing test print notes ================= */
const nvDot = v => `<i class="nvd" style="background:${NV[v][1]}"></i>`;
/* the three answers, as one switch */
function nvSeg(cur, on) { const s = el$('div', 'seg nv'); for (const [k, [n]] of Object.entries(NV)) { const b = el$('button', '', nvDot(k) + `<span>${esc(T(n))}</span>`); b.type = 'button'; b.dataset.v = k; b.setAttribute('aria-pressed', k === cur); b.onclick = () => { s.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); on(k); }; s.append(b); } return s; }
/* a photo, turned the right way up and at most 1280 px wide or tall */
async function photoRead(file) {
  let im = null; try { im = await createImageBitmap(file, {imageOrientation:'from-image'}); } catch (e) { im = await new Promise((res, rej) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { res(i); setTimeout(() => URL.revokeObjectURL(u), 4000); }; i.onerror = () => rej(new Error(T('This picture cannot be opened.'))); i.src = u; }); }
  const w = im.width || im.naturalWidth, h = im.height || im.naturalHeight, k = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.82);
}
const ntPhotos = async n => n.ph ? (await kvGet('ph:' + n.id, [])) || [] : [];
function photoShow(src, name) { const g = dlg$({title:name || T('Photo'), cls:'photo'}), i = new Image(); i.src = src; i.alt = ''; g.body.append(i); g.btn('Close', '', g.close, 'primary'); }
const ntPic = n => { const p = el$('div', 'pth'), d = docUnpack(n.d); if (d) p.append(fitPic(docPic(d, 'f'), 46, 50)); return p; };
/* one note: the answer, what went wrong, words and photos */
async function noteEdit(n, fresh) {
  const w = Object.assign({}, n, {tags:n.tags.slice()}), ph = await ntPhotos(n), g = dlg$({title:T('How did it come out?'), cls:'note1'}); let changed = false;
  const top = el$('div', 'row nowrap nthead'), nm = el$('div', 'grow'); nm.innerHTML = `<b>${esc(n.n)}</b><small>${esc([SIZES[n.z] ? SIZES[n.z].label : '', T('{0} mm tall', loc(fx(n.h, 0))), T('one pixel is {0} mm', loc(fx(n.u, 2)))].filter(Boolean).join(' · '))}</small>`; top.append(ntPic(n), nm); g.body.append(top);
  const more = el$('div', 'stack'), tips = el$('div', 'nttips'), tg = el$('div', 'row tags'), paint = () => { more.hidden = w.v === 'good'; tips.innerHTML = w.v === 'good' ? '' : w.tags.map(t => `<p>${ic('spark')}<span>${esc(T(NTAGS[t][1]))}</span></p>`).join(''); };
  g.body.append(nvSeg(w.v, v => { w.v = v; paint(); })); for (const [k, [name]] of Object.entries(NTAGS)) { const b = el$('button', 'tagb', esc(T(name))); b.type = 'button'; b.setAttribute('aria-pressed', w.tags.includes(k)); b.onclick = () => { w.tags = w.tags.includes(k) ? w.tags.filter(x => x !== k) : [...w.tags, k]; b.setAttribute('aria-pressed', w.tags.includes(k)); paint(); }; tg.append(b); }
  more.append(el$('div', 'lab', esc(T('What went wrong?'))), tg, tips); g.body.append(more); const l = el$('label', 'fld', `<span>${esc(T('Note'))}</span>`), ta = document.createElement('textarea'); ta.rows = 3; ta.maxLength = 1500; ta.value = w.txt || ''; ta.placeholder = T('Settings, filament, what to change next time'); ta.oninput = () => { w.txt = ta.value; }; l.append(ta); g.body.append(l);
  const box = el$('div', 'ntph'), inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.hidden = true; const draw = () => { box.innerHTML = ''; ph.forEach((src, i) => { const f = el$('div', 'phb'), im = new Image(); im.src = src; im.alt = T('Photo'); im.onclick = () => photoShow(src, n.n); const x = btn$('', 'x', () => { ph.splice(i, 1); changed = true; draw(); }, 'icon'); x.setAttribute('aria-label', T('Remove')); f.append(im, x); box.append(f); }); if (ph.length < 6) box.append(btn$('Add photos', 'photo', () => inp.click())); };
  inp.onchange = async () => { for (const f of [...inp.files].slice(0, 6 - ph.length)) try { ph.push(await photoRead(f)); changed = true; } catch (e) { toast(e.message || T('This picture cannot be opened.')); } inp.value = ''; draw(); }; g.body.append(box, inp); draw(); paint();
  if (!fresh) g.btn('Delete', 'trash', async () => { if (await ask({title:T('Delete this note?'), ok:T('Delete'), danger:true})) { await ntDrop(n); g.close(); } }, 'danger');
  g.btn('Save', 'check', async () => { if (w.v === 'good') w.tags = []; if (changed) { if (ph.length) await kvSet('ph:' + n.id, ph); else await dbDel('kv', 'ph:' + n.id); } w.ph = ph.length; Object.assign(n, w); if (!NT.list.includes(n)) NT.list.unshift(n); ntSave(); g.close(); }, 'primary');
}
async function ntDrop(n) { NT.list = NT.list.filter(x => x !== n); if (n.ph) await dbDel('kv', 'ph:' + n.id); ntSave(); }
const ntNew = (d, v, log) => Object.assign({id:newId(), t:Date.now(), v:v || 'good', tags:[], txt:'', ph:0}, ntOf(d), log ? {log} : {});
async function noteAdd(d) { await ntLoad(); noteEdit(ntNew(d), true); }
/* a whole plate: one answer for every mini on it */
async function plateNotes(e) {
  await ntLoad(); const g = dlg$({title:T('How did it come out?'), cls:'note2'}), L = e.l.filter(x => x.d && x.only !== 'base').map(x => ({x, d:docUnpack(x.d)})).filter(x => x.d), of = d => { const k = ntOf(d).k, h = ntOf(d).h; return NT.list.find(n => n.log === e.t && n.k === k && Math.abs(n.h - h) < 0.2); };
  const set = (d, v) => { let n = of(d); if (n) { n.v = v; if (v === 'good') n.tags = []; } else NT.list.unshift(n = ntNew(d, v, e.t)); ntSave(); return n; }, draw = () => { g.body.innerHTML = ''; const q = el$('div', 'nttime', `<span class="grow">${esc(T('How long did it take?'))}</span>`); q.append(timeBtn(e, a => { if (a) e.r = a; else delete e.r; draw(); })); g.body.append(q); for (const {x, d} of L) { const n = of(d), r = el$('div', 'ntrow'), p = el$('div', 'pth'); p.append(fitPic(docPic(d, 'f'), 46, 50)); const m = el$('div', 'pm1', `<b>${esc(d.name)}</b><small>${esc([x.q > 1 ? x.q + ' ×' : '', SIZES[d.cls] ? SIZES[d.cls].label : ''].filter(Boolean).join(' '))}${n && n.v !== 'good' && n.tags.length ? ' · ' + esc(ntWhat(n)) : ''}</small>`), s = nvSeg(n && n.v, v => { set(d, v); draw(); }); const w = btn$('Say more', 'pencil', () => { g.close(); noteEdit(n); }, 'ghost say'); if (!n) w.style.visibility = 'hidden'; r.append(p, m, s, w); g.body.append(r); } };
  draw(); if (L.length > 1) g.btn('All good', 'check', () => { for (const {d} of L) set(d, 'good'); g.close(); toast(T('Noted.')); }); g.btn('Done', '', g.close, 'primary');
}
/* the Mini Maker: earlier test prints of the open drawing */
function ntCard() {
  const b = $('mnNotes'); if (!b || !S.grid) return; const k = openKey(), l = NT.list.filter(n => n.k === k).sort((p, q) => q.t - p.t); b.innerHTML = ''; b.append(el$('div', 'lab', esc(T('Test prints'))));
  for (const n of l.slice(0, 4)) { const r = el$('button', 'ntline', `${nvDot(n.v)}<span class="grow"><b>${esc(T(NV[n.v][0]))}</b> · ${esc(T('{0} mm tall', loc(fx(n.h, 0))))}<small>${esc([day(n.t), n.v !== 'good' && n.tags.length ? ntWhat(n) : '', n.txt, n.ph ? T('{0} photos', n.ph) : ''].filter(Boolean).join(' · '))}</small></span>${ic('chev')}`); r.type = 'button'; r.onclick = () => noteEdit(n); b.append(r); }
  if (l.length > 4) b.append(el$('p', 'note', esc(T('{0} more in the print log.', l.length - 4)))); b.append(btn$(l.length ? 'Add another' : 'Note how it printed', 'plus', () => noteAdd(docSnap())));
}
document.addEventListener('forge-notes', () => { if (!MODEL) return; warnsDraw(); ntCard(); if (VIEW === 'plates' && PL.plan) plDraw(); if (VIEW === 'workshop' && SHOP.tab === 'log') shopDraw(); });
act$('Workshop', 'Notes on your test prints', 'check', () => { SHOP.tab = 'log'; go('workshop'); }); setTimeout(ntLoad, 1200);
