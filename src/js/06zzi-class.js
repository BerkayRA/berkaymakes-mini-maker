/* ================= names of a whole class: out of one list a bookmark, a pencil topper or a medal for every child, each of them with its name (24ze-classui.js has the window) =================
   raw: the list as it was pasted. who: each child an animal of its own, one animal for all, or minis of yours (pool). w: the animals by name, so that a corrected list keeps them. ink: at most four spools, every colour, two colours, one colour */
const CLG = {raw:'', own:{}, first:1, low:1, thing:'mark', who:'each', beast:'fox', pool:[], w:{}, seed:1, words:'', ink:'four', tint:'#f5c518', hex:'#c0262d', loop:1, ready:null, D:null}, CLG_KEEP = ['raw', 'own', 'first', 'low', 'thing', 'who', 'beast', 'w', 'seed', 'words', 'ink', 'tint', 'hex', 'loop'];
const CLG_THING = {mark:['Bookmark', 'bookmark'], pen:['Pencil topper', 'pentop'], medal:['Medal', 'coin']}, CLG_FOUR = new Set(['k', 'w', 'r', 'y']);
const clgLoad = () => CLG.ready || (CLG.ready = kvGet('class').then(o => { if (!o) return; for (const k of CLG_KEEP) if (typeof o[k] === typeof CLG[k]) CLG[k] = o[k]; CLG.pool = (o.pool || []).map(docUnpack).filter(Boolean); if (!CLG_THING[CLG.thing]) CLG.thing = 'mark'; if (!FR_C[CLG.beast]) CLG.beast = 'fox'; }).catch(e => console.warn(e))), clgKeep = () => kvSet('class', Object.assign(Object.fromEntries(CLG_KEEP.map(k => [k, CLG[k]])), {pool:CLG.pool.map(docPack)}));
/* ---- the list ---- */
/* one child in every line, as it comes out of a table or a letter: numbers, dots and the words for boy and girl fall away. {full, first, last}; a tab says for sure what the first name is */
const CLG_SEX = /^(k|e|kız|kiz|erkek|f|m|girl|boy|female|male)$/i, clgLang = s => LANG === 'tr' || pxTurkish(s) ? 'tr' : 'en';
const clgCase = (s, l) => s === s.toLocaleUpperCase(l) && s !== s.toLocaleLowerCase(l) ? s.toLocaleLowerCase(l).replace(/(^|[\s\-'’.])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase(l)) : s;
function clgParse(raw = CLG.raw) {
  raw = String(raw || ''); let lines = raw.split(/\r?\n/); if (lines.filter(s => s.trim()).length === 1 && /[,;]/.test(raw)) lines = raw.split(/[,;]/); const l = clgLang(raw), out = [];
  for (const s of lines) { let c = s.split(/\t| {3,}|;/).map(q => q.trim()).filter(Boolean); if (c.length > 1) c = c.filter(q => !/^[\d.\-/)( ]+$/.test(q) && !CLG_SEX.test(q)); c = c.map((q, i) => (i ? q : q.replace(/^[\d][\d\s.)\-:/]*/, '')).replace(/\s+/g, ' ').trim()).filter(Boolean); if (!c.length || !/[\p{L}:]/u.test(c.join(''))) continue;
    c = c.map(q => clgCase(q, l)); let first = c[0], last = c.slice(1).join(' '); if (c.length < 2) { const w = c[0].split(' '); if (w.length > 1) { last = w.pop(); first = w.join(' '); } } out.push({full:[first, last].filter(Boolean).join(' '), first, last}); if (out.length > 119) break; }
  return out;
}
/* the names as they are printed. Two children with the same first name get the first letter of the last name as well */
function clgNames() {
  const l = clgParse(), n = new Map(); for (const q of l) n.set(q.first, (n.get(q.first) || 0) + 1); const pics = s => s.replace(/:[^\s:]{1,14}:/g, ''); const out = l.map(q => ({full:q.full, n:pxCut(CLG.first ? n.get(q.first) > 1 && q.last ? q.first + ' ' + pics(q.last).charAt(0) + '.' : q.first : q.full, 30)})), seen = new Map(); for (const q of out) { const k = (seen.get(q.full) || 0) + 1; seen.set(q.full, k); q.key = k > 1 ? q.full + '#' + k : q.full; if (CLG.own[q.key]) q.n = CLG.own[q.key]; q.w = CLG.w[q.key] || ''; }
  clgDeal(out); return out;
}
/* which animals there are: those that go with four spools, or all of them */
const clgAll = () => CLG.ink === 'four' ? parAll().filter(w => [...FR_C[w][1]].every(c => c === '/' || c === '.' || CLG_FOUR.has(c))) : parAll();
function clgDeal(l) {
  if (CLG.who === 'one') { for (const q of l) q.w = CLG.beast; return; } if (CLG.who === 'mine' && CLG.pool.length) { l.forEach((q, i) => { if (!/^m\d+$/.test(q.w) || +q.w.slice(1) >= CLG.pool.length) q.w = 'm' + i % CLG.pool.length; }); return; } dealBeasts(l, CLG.seed, clgAll()); for (const q of l) CLG.w[q.key] = q.w;
}
/* ---- the pieces ---- */
/* the animal or the mini as this print needs it. In two colours everything that is not a line takes the second one */
const clgBeast = w => { const b = /^m\d+$/.test(w) ? CLG.pool[+w.slice(1)] || CLG.pool[0] : parBeast(w); if (!b) return parBeast('fox'); if (CLG.ink !== 'two' || !b.pal) return b; const k = b.pal.reduce((a, h, i) => lum(h) < lum(b.pal[a]) ? i : a, 0); return Object.assign({}, b, {pal:['#111111', CLG.tint], f:Uint8Array.from(b.f, v => v ? v === k + 1 ? 1 : 2 : 0), b:b.b ? Uint8Array.from(b.b, v => v ? v === k + 1 ? 1 : 2 : 0) : null}); };
const clgText = n => (CLG.low ? PXLOW : '') + pxPlain(n);
/* two lines when one is too long; the longer one stays as short as it goes */
function clgLines(t, max) { const w = pxPlain(t).split(' '), one = [clgText(pxPlain(t))]; if (pxLine(one[0]).w <= max || w.length < 2) return one; let best = null; for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(' '), w.slice(i).join(' ')].map(clgText), n = Math.max(...l.map(s => pxLine(s).w)); if (!best || n < best.n) best = {n, l}; } return best.l; }
/* the animal stands on a board with its name: one drawing, one pixel of the letters is one pixel of the animal */
function clgBoard(b, name, tint) {
  const lines = clgLines(name, 30), L = lines.map(s => pxLine(s)), gap = 1, w = Math.max(...L.map(q => q.w)) + 4, hB = 2 + L.reduce((s, q, i) => s + (i ? gap : 0) + q.up + 5 + q.dn, 0), W = Math.max(b.W, w), H = b.H + hB, f = new Uint8Array(W * H), pal = b.pal.slice(), k = pal.reduce((a, h, i) => lum(h) < lum(pal[a]) ? i : a, 0) + 1; let t = pal.findIndex(h => h.toLowerCase() === tint.toLowerCase()) + 1; if (!t) t = pal.push(tint); const bx = Math.floor((W - b.W) / 2), wx = Math.floor((W - w) / 2);
  for (let y = 0; y < b.H; y++) for (let x = 0; x < b.W; x++) f[y * W + bx + x] = b.f[y * b.W + x]; for (let y = 0; y < hB; y++) for (let x = 0; x < w; x++) if (!((x === 0 || x === w - 1) && (y === 0 || y === hB - 1))) f[(b.H + y) * W + wx + x] = k; let y = b.H + 1; for (const q of L) { y += q.up; const x0 = wx + Math.floor((w - q.w) / 2); for (const [x, j] of q.l) f[(y + j) * W + x0 + x] = t; y += 5 + q.dn + gap; } return {W, H, f, pal, w};
}
/* the small words that everybody gets: the class and the year on the back of a medal */
const clgWords = () => (CLG.words || '').trim();
function clgDoc(q) {
  const b = clgBeast(q.w), t = Date.now(), dark = b.pal.reduce((a, h) => lum(h) < lum(a) ? h : a), one = CLG.ink === 'one', name = pxSay(q.n) + ' · ' + T(CLG_THING[CLG.thing][0]), put = (d, s) => { if (one) Object.assign(s, {mono:1, monoC:CLG.hex}); const have = d.pal.map(h => h.toLowerCase()), xc = [...new Set([s.rgC, s.monoC, s.col && s.col.base, s.col && s.col.wm].filter(h => h && !have.includes(h.toLowerCase())))]; if (xc.length) s.xc = xc.join(','); return {id:null, name:name.slice(0, 60), W:d.W, H:d.H, cls:'medium', pal:d.pal.slice(), f:Uint8Array.from(d.f), b:d.b ? Uint8Array.from(d.b) : null, s, t, u:t}; };
  if (CLG.thing === 'medal') return Object.assign(medalDoc(b, {D:46, k:b.H < 22 ? 'all' : 'head', front:clgText(q.n), back:clgWords() ? clgText(clgWords()) : '', b:'sign:star', lug:CLG.loop, ...(one ? {one:CLG.hex} : {col:CLG.tint, ink:lum(CLG.tint) > 0.2 ? '#111111' : '#f4f4f0'})}), {name:name.slice(0, 60)});
  if (CLG.thing === 'pen') { const d = clgBoard(b, q.n, CLG.tint), h = Math.max(24, Math.min(45, d.H * Math.min(1.1, 40 / d.W))); return put(d, {kind:'pencil', moR:'h=' + +h.toFixed(1), wm:false, backMode:'none', col:{slab:dark, base:dark, wm:dark}}); }
  const h = Math.max(20, Math.min(40, b.H * 1.35)), wide = pxLine(clgText(q.n)).w > 54; return put(b, {kind:'mark', moR:`h=${+h.toFixed(1)};l=${wide ? 105 : 88};w=20`, moT:clgText(q.n), wm:true, rgC:CLG.tint, backMode:'mirror', col:{slab:dark, base:dark, wm:CLG.tint}});
}
/* the children, or an example as long as there is no list */
const clgSample = () => LANG === 'tr' ? 'Ada Yılmaz\nEfe Demir\nZeynep Kaya\nÇınar Öztürk\nGülce Işık\nPoyraz Şahin\nİpek Güneş\nMert Aydın' : 'Ada Miller\nLeo Fisher\nZoe King\nMax Young\nGrace Hill\nOscar Bell\nRuby Page\nFinn Hughes';
function clgShown() { if (clgParse().length) return clgNames(); const was = [CLG.raw, CLG.w, CLG.own]; [CLG.raw, CLG.w, CLG.own] = [clgSample(), {}, {}]; try { return clgNames(); } finally { [CLG.raw, CLG.w, CLG.own] = was; } }
const clgItems = () => clgShown().map(q => ({d:clgDoc(q), q:1}));
/* some of them as a picture: bookmarks and medals lie side by side, toppers stand on their pencils */
function clgGroup(one) {
  const l = clgShown().slice(0, one ? 1 : CLG.thing === 'mark' ? 8 : 10).map(clgDoc); if (CLG.thing === 'pen') { const m = l.slice(0, 6).map(d => scMini(d)); let x = 0; m.forEach((g, i) => { if (one) for (const c of g.children.filter(c => c.userData.pencil)) g.remove(c); g.position.set(x + g.userData.l, i % 2 * 13, 0); x += g.userData.l + g.userData.r + 4; }); return tbGroup([], undefined, m); }
  const s = l.map(d => withMini(d, () => { const P = params(); return [P.figW, P.figH]; })), per = CLG.thing === 'mark' ? 8 : l.length > 8 ? 5 : l.length > 3 ? 4 : 3; let x = 0, y = 0, high = 0; return tbGroup(l.map((d, i) => { if (i && i % per === 0) { x = 0; y -= Math.max(...s.slice(i, i + per).map(q => q[1])) + 7; } const at = thAt([1, 0, 0], [0, 1, 0], [x, y, 0]); x += s[i][0] + 6; high = Math.max(high, s[i][1]); return {key:'c' + i, n:d.name, d, q:1, at}; }));
}
