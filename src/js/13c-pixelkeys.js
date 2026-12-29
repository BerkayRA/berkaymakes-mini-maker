/* ================= the letters of Forge Pixel BM in every field whose words are printed: small letters and small pictures ================= */
/* words or small pictures of the typeface as an SVG in the colour of the text around it, in a square of px or, with wide, in their own shape px high */
function pxSvg(t, px, wide) {
  const g = pxGlyphs(t), w = Math.max(1, g.reduce((s, q) => s + q.w + 1, -1)); let y0 = PXH, y1 = 0, d = '', X = 0; for (const q of g) q.m.forEach((v, i) => { if (v) { const y = Math.floor(i / q.w); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
  for (const q of g) { for (let y = 0; y < PXH; y++) for (let x = 0; x < q.w; x++) if (q.m[y * q.w + x] && !(x && q.m[y * q.w + x - 1])) { let n = 1; while (x + n < q.w && q.m[y * q.w + x + n]) n++; d += `M${X + x} ${y - y0}h${n}v1h${-n}z`; } X += q.w + 1; }
  const h = Math.max(1, y1 - y0 + 1), side = Math.max(w, h, 7), k = wide ? px / h : px / side; return `<svg class="pxsvg" width="${+(w * k).toFixed(2)}" height="${+(h * k).toFixed(2)}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
}
const pxWord = n => ':' + PXP[n][LANG === 'tr' ? 1 : 0] + ':';
const PX_SIGNS = ['♡', '♦', '♣', '♠', '●', '○', '♫', '→', '←', '&', '∞', '×', '½', '°'];      // what the pictures below do not have
/* the window with all of them. pick(text) gets a sign or :word: */
function pxPicks(pick) {
  const D = dlg$({title:T('Small pictures'), cls:'pxpd'}), q = document.createElement('input'), box = el$('div', 'stack'); q.type = 'search'; q.placeholder = T('Search'); q.setAttribute('aria-label', T('Search')); q.className = 'grow';
  const cell = (t, name) => { const b = el$('button', 'pxpc'); b.type = 'button'; b.innerHTML = pxSvg(t, 30); b.title = name; b.setAttribute('aria-label', name); b.onclick = () => { D.close(); pick(t); }; return b; };
  const draw = () => { const w = low(q.value.trim()); box.innerHTML = ''; const add = (n, l) => { if (!l.length) return; const g = el$('div', 'pxpg'); g.append(...l); box.append(el$('div', 'lab', esc(T(n))), g); };
    if (!w) add('Signs', PX_SIGNS.map(c => cell(c, c))); for (const [n, l] of PXP_G) add(n, l.split(' ').filter(k => !w || PXP[k].slice(0, 2).some(s => low(s).includes(w))).map(k => cell(pxWord(k), PXP[k][LANG === 'tr' ? 1 : 0]))); if (!box.children.length) box.append(el$('p', 'note', esc(T('No picture with this name.')))); };
  q.oninput = draw; draw(); D.body.append(q, box, el$('p', 'note', esc(T('You can also type them: {0}', pxWord('heart'))))); if (form() !== 'phone') setTimeout(() => q.focus(), 60);
}
/* gives a field its two buttons: small letters, small pictures. o.def() = the words that stand there while the field is empty; o.pics === false: letters only; o.low === false: pictures only */
function pxKeys(i, o = {}) {
  if (!i || i.pxk) return i; const box = el$('span', 'pxk'), aa = el$('button', 'pxk-b', '<b>Aa</b>'), pb = el$('button', 'pxk-b', pxSvg('♥', 15)); let busy = false; i.replaceWith(box); box.append(i); if (o.low !== false) box.append(aa); if (o.pics !== false) box.append(pb);
  for (const [b, n] of [[aa, 'Small letters'], [pb, 'Small pictures']]) { b.type = 'button'; b.title = T(n); b.setAttribute('aria-label', T(n)); } const on = () => i.value.includes(PXLOW), send = () => i.dispatchEvent(new Event('input', {bubbles:true})), face = () => { if (i.value) i.dataset.low = on() ? '1' : ''; aa.setAttribute('aria-pressed', i.dataset.low === '1'); };
  i.addEventListener('input', () => { if (busy) return; if (i.dataset.low === '1' && i.value && !on()) { const a = i.selectionStart; i.value = PXLOW + i.value; try { i.setSelectionRange(a + 1, a + 1); } catch (e) {} busy = true; send(); if (i.onchange) i.onchange(); busy = false; } else if (i.value === PXLOW) { i.value = ''; busy = true; send(); busy = false; } });
  aa.onclick = e => { e.preventDefault(); const to = i.dataset.low === '1' ? '' : '1'; i.dataset.low = to; const t = pxPlain(i.value) || to && o.def && pxPlain(o.def()) || ''; i.value = t ? (to ? PXLOW : '') + t : ''; busy = true; send(); if (i.onchange) i.onchange({target:i}); busy = false; face(); };
  pb.onclick = e => { e.preventDefault(); const at = i.selectionStart === null || document.activeElement !== i && !i.dataset.at ? i.value.length : i.selectionStart; pxPicks(t => { const base = i.value || (o.def ? pxPlain(o.def()) : ''), a = i.value ? Math.min(at, base.length) : base.length, before = base.slice(0, a), gap = before && !/[\s\u2063]$/.test(before) ? ' ' : '', v = before + gap + t + base.slice(a); if (i.maxLength > 0 && v.length > i.maxLength) { toast(T('There is no more room in this field.')); return; } i.value = v; try { i.focus(); i.setSelectionRange(a + gap.length + t.length, a + gap.length + t.length); } catch (e) {} i.dataset.at = 1; busy = true; send(); if (i.onchange) i.onchange({target:i}); busy = false; face(); }); };
  i.pxk = {face}; face(); return i;
}
const pxField = (l, o) => { pxKeys(l.querySelector('input'), o); return l; };
