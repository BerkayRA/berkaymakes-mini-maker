/* ================= choosing a colour: one of your spools, or any other ================= */
/* resolves to a hex colour, or null when nothing was chosen */
async function pickColour(o = {}) {
  await shelfLoad(); return new Promise(res => { let got = null; const D = dlg$({title:o.title || T('Choose a colour'), cls:'colours', onClose:() => res(got)}), use = h => { got = h.toLowerCase(); D.close(); }, now = (o.value || '').toLowerCase();
    const g = el$('div', 'colgrid'); for (const f of shelfOn()) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', f.hex.toLowerCase() === now); b.innerHTML = filDot(f, true) + `<span>${esc(filName(f))}</span>`; b.onclick = () => use(f.hex); g.append(b); }
    D.body.append(el$('div', 'lab', esc(T('Your spools'))), g); const c = document.createElement('input'); c.type = 'color'; c.value = /^#[0-9a-f]{6}$/.test(now) ? now : '#f56425'; c.setAttribute('aria-label', T('Another colour')); const r = el$('div', 'row nowrap'); const go_ = btn$('Use this colour', 'check', () => use(c.value)); r.append(c, go_); D.body.append(el$('div', 'lab', esc(T('Another colour'))), r); if (o.none) D.btn(o.none, '', () => { got = ''; D.close(); }); D.row.querySelector('.note').remove(); if (!o.none) D.row.remove();
  });
}
