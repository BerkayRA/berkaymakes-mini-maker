/* ================= letters for the fridge: a letter, a number or a sign with a small creature on top becomes a magnet. The drawings are in 06zz-fridgeart.js =================
   who: the creature, '' for none, 'bug' for the ladybird that shows a number with its spots */
const FR_ACC = {'Ç':'C', 'Ğ':'G', 'İ':'I', 'Ö':'O', 'Ş':'S', 'Ü':'U'}, FR_SIGN = {'❤':'♥', '♡':'♥', '−':'-', '–':'-', '—':'-', '×':'X', 'Â':'A', 'Î':'İ', 'Û':'U', 'É':'E', 'È':'E', 'Ê':'E', 'À':'A', 'Á':'A', 'Ä':'A', 'Ë':'E', 'Ï':'I', 'Ñ':'N', 'Ó':'O', 'Ô':'O', 'Ú':'U', 'ẞ':'S'};
/* what is typed as the letters there are: capitals the Turkish way in the Turkish set */
const frChars = (t, set) => [...String(t || '').replace(/\uFE0F/g, '').toLocaleUpperCase(set === 'tr' ? 'tr' : 'en')].map(c => FR_SIGN[c] || c).map(c => c === '\n' || c === ' ' || FR_L[FR_ACC[c] || c] ? c : '').filter(Boolean);
const frWho = (ch, set) => /^\d$/.test(ch) ? 'bug' : FR_SET[set][ch] || FR_SET.tr[ch] || FR_SET.en[ch] || '', frHue = (ch, set) => FR_HUE[set][ch] || FR_HUE.tr[ch] || FR_HUE.en[ch] || 'r';
/* the letter with its accent: [rows, how many of them lie above the letter, how many below] */
function frGlyph(ch) {
  const r = FR_L[FR_ACC[ch] || ch].split('/'), w = Math.max(...r.map(l => l.length)), fit = l => l.padEnd(w, '.'), dot = '.'.repeat(w); let up = [], dn = []; if (ch === 'Ç' || ch === 'Ş') { const c = (w >> 1) - 1; dn = [' '.repeat(c) + 'ooo', ' '.repeat(c) + 'ooo', ' '.repeat(c) + 'oo'].map(l => fit(l.replace(/ /g, '.'))); } if (ch === 'Ö' || ch === 'Ü') { const l = 'ooo' + '.'.repeat(w - 6) + 'ooo'; up = [l, l, dot, dot]; } if (ch === 'İ') up = ['oooo', 'oooo', 'oooo', dot, dot]; if (ch === 'Ğ') up = ['ooo' + '.'.repeat(w - 6) + 'ooo', '.' + 'o'.repeat(w - 2) + '.', '..' + 'o'.repeat(w - 4) + '..', dot]; return [[...up, ...r.map(fit), ...dn], up.length, dn.length];
}
/* the drawing: {W, H, f: letters of the colours row by row ('.' for nothing), base: the row the letter stands on} */
const FR_MEMO = new Map(); function frArt(ch, who, off = true) {
  const key = ch + '|' + who; if (FR_MEMO.has(key)) return FR_MEMO.get(key); const [rows, , dn] = frGlyph(ch), w = rows[0].length, g = new Map(), at = (x, y) => (y + 60) * 200 + x + 60; rows.forEach((l, y) => { for (let x = 0; x < w; x++) if (l[x] === 'o') g.set(at(x, y), 'o'); }); for (const p of [...g.keys()]) for (const a of [-1, 0, 1]) for (const b of [-200, 0, 200]) if (!g.has(p + a + b)) g.set(p + a + b, 'k');
  if (who && FR_C[who]) { const s = FR_C[who][1].split('/'), cw = Math.max(...s.map(l => l.length)), [dx, dy] = FR_OFF[ch] || [0, 0], x0 = Math.floor((w - cw) / 2) + dx, y0 = dy - s.length, sp = who === 'bug' ? FR_SPOT[+ch] || [] : []; s.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] !== '.') g.set(at(x0 + x, y0 + y), sp.some(q => q[0] === x && q[1] === y) ? 'k' : l[x]); }); }
  let x0 = 999, x1 = 0, y0 = 999, y1 = 0; for (const p of g.keys()) { const x = p % 200, y = Math.floor(p / 200); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const W = x1 - x0 + 1, H = y1 - y0 + 1, f = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f.push(g.get(y * 200 + x) || '.'); const o = {W, H, f, base:H - dn, left:60 - 1 - x0, w:w + 2}; FR_MEMO.set(key, o); return o;
}
/* as a mini of the kind "magnet". o: {ch, who, col, px: mm for one pixel, mag: '6x2', in: closed in} */
function frDoc(o) {
  const a = frArt(o.ch, o.who), pal = [FR_PAL.k], no = new Map([['k', 1]]), hx = c => c === 'o' ? (FR_PAL[o.col] || o.col) : FR_PAL[c], W = a.W + 2, H = a.H + 2, f = new Uint8Array(W * H); a.f.forEach((c, i) => { if (c === '.') return; if (!no.has(c)) { const h = hx(c), k = pal.indexOf(h); if (k >= 0) no.set(c, k + 1); else { pal.push(h); no.set(c, pal.length); } } f[(Math.floor(i / a.W) + 1) * W + i % a.W + 1] = no.get(c); }); const m = o.mag.split('x').map(Number), t = Date.now(), who = o.who && FR_C[o.who];
  return {id:null, name:(o.ch === '♥' ? T('Heart') : o.ch) + (who ? ' ' + T(who[0]) : ''), W, H, cls:'medium', pal, f, b:null, s:{kind:'magnet', hMed:Math.round(o.px * a.H * 100) / 100, magD:m[0], magH:m[1], magIn:o.in ? 1 : 0}, t, u:t};
}
