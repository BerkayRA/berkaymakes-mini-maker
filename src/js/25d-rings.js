/* ================= condition rings: a set of rings that go around the bases, each with its word or its sign ================= */
/* [key, name, colour, word in English, word in Turkish, sign (rows of nine pixels)] */
const CONDS = [
  ['blinded', 'Blinded', '#8a8f98', 'Blinded', 'Kör', '........./##.....##/.##...##./..#####../.##.#.##./##..#..##/....#..../........./.........'],
  ['charmed', 'Charmed', '#e36aa0', 'Charmed', 'Büyülü', '.##...##./####.####/#########/#########/.#######./..#####../...###.../....#..../.........'],
  ['deafened', 'Deafened', '#b58a5a', 'Deafened', 'Sağır', '..#####../.##...##./.#..##..#/.#..###.#/....##.##/....##.#./.##.##.../.#####.../..###....'],
  ['exhausted', 'Exhausted', '#7d6b5b', 'Exhausted', 'Bitkin', '........./########./#......#./##.....##/##.....##/##.....##/#......#./########./.........'],
  ['frightened', 'Frightened', '#6a3fa0', 'Frightened', 'Korkmuş', '..#####../.#######./.##.#.##./.##.#.##./.#######./.#######./.#######./.##.#.##./.#..#..#.'],
  ['grappled', 'Grappled', '#c9793a', 'Grappled', 'Tutulmuş', '..#.#.#../..#.#.#../..#.#.#.#/..#####.#/#.#######/########./.######../..####.../..####...'],
  ['incapacitated', 'Incapacitated', '#5d646e', 'Out cold', 'Etkisiz', '##.....##/###...###/.###.###./..#####../...###.../..#####../.###.###./###...###/##.....##'],
  ['invisible', 'Invisible', '#9ec9e2', 'Invisible', 'Görünmez', '..##.##../.#.....#./#.......#/#...#...#/...###.../#...#...#/#.......#/.#.....#./..##.##..'],
  ['paralyzed', 'Paralyzed', '#f2c230', 'Paralyzed', 'Felçli', '....####./...###.../..###..../.######../...####../..###..../.###...../.##....../.#.......'],
  ['petrified', 'Petrified', '#9a9a96', 'Petrified', 'Taşlaşmış', '.#######./####.####/###..####/###.#####/##...####/#####..##/####..###/####.####/.#######.'],
  ['poisoned', 'Poisoned', '#3fa34a', 'Poisoned', 'Zehirli', '....#..../...###.../...###.../..#####../.#######./.##.####./.##.####./..#..###./...###...'],
  ['prone', 'Prone', '#a0703c', 'Prone', 'Yerde', '...###.../...###.../...###.../#########/.#######./..#####../...###.../........./#########'],
  ['restrained', 'Restrained', '#7a4a28', 'Restrained', 'Bağlı', '..#####../..#...#../..#...#../.#######./.#######./.###.###./.###.###./.#######./.#######.'],
  ['stunned', 'Stunned', '#e8b21e', 'Stunned', 'Sersem', '....#..../...###.../...###.../#########/.#######./..#####../.#######./.###.###./.##...##.'],
  ['unconscious', 'Unconscious', '#2f4fa0', 'Asleep', 'Baygın', '#####..../...##..../..##...../.##....../#####..../.....####/......##./.....##../.....####'],
  ['concentrating', 'Concentrating', '#4a9ad4', 'Focus', 'Odaklı', '..#####../.##...##./##.....##/#...#...#/#..###..#/#...#...#/##.....##/.##...##./..#####..'],
  ['bloodied', 'Bloodied', '#b8262e', 'Bloodied', 'Yaralı', '.##...##./###..####/####..###/###..####/.###..##./..#..##../...###.../....#..../.........'],
  ['burning', 'Burning', '#f56425', 'Burning', 'Yanıyor', '....#..../...##..../..####.../..#####../.###.###./.##..###./.##...##./..##.##../...###...'],
  ['blessed', 'Blessed', '#f4f2ea', 'Blessed', 'Kutsanmış', '...###.../...###.../...###.../#########/#########/#########/...###.../...###.../...###...'],
  ['marked', 'Marked', '#c0392b', 'Marked', 'İşaretli', '...###.../..##.##../.##...##./##.....##/#...#...#/##.....##/.##...##./..##.##../...###...'],
  ['flying', 'Flying', '#7fb8d8', 'Flying', 'Uçuyor', '....#..../...###.../..#####../.#######./#########/...###.../...###.../...###.../...###...'],
  ['dodging', 'Dodging', '#c0c6cc', 'Dodging', 'Savunmada', '#########/#########/#########/#########/.#######./.#######./..#####../...###.../....#....'],
  ['dead', 'Dead', '#2a2a2c', 'Dead', 'Ölü', '..#####../.#######./#########/#..###..#/#..###..#/####.####/.#######./..#.#.#../..#.#.#..']];
/* one ring as a mini: its drawing is the sign, its settings say what goes around */
function ringDoc(o) {                               // o: {name, word, sign (rows) or null, no, style, cls, body, ink, gap}
  const rows = (o.sign || CONDS[0][5]).split('/'), w = Math.max(...rows.map(r => r.length)), h = rows.length, W = w + 4, H = h + 2, f = new Uint8Array(W * H); rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') f[(y + 1) * W + x + 2] = 1; }); const cls = SIZES[o.cls] ? o.cls : 'medium';
  return {id:null, name:o.name, W, H, pal:[o.ink], cls, f, b:null, s:{hMed:REF_H, size:cls, baseD:SIZES[cls].base, factor:SIZES[cls].f, kind:'ring', rgK:o.style, rgTxt:o.style === 'word' ? o.word || o.name : '', tokNo:o.no || 0, rgGap:o.gap === undefined ? fitOf('ringfit', 0.25, 0, 1) : o.gap, rgC:o.ink, xc:o.body, col:{slab:o.ink, base:o.body, wm:o.ink, order:[]}, mirror:false}, t:Date.now(), u:Date.now()};
}
/* the closest of your spools, so the picture shows what comes off the printer; white letters, or black ones where white would not show */
const onShelf = h => { const l = shelfOn(); return (l.length ? l.reduce((a, f) => hexDist(h, f.hex) < hexDist(h, a.hex) ? f : a, l[0]).hex : h).toLowerCase(); };
const inkFor = h => { const w = onShelf('#f6f6f2'), k = onShelf('#101010'); return contrast(h, w) >= 2.8 || contrast(h, w) > contrast(h, k) ? w : k; };
const RINGS = {style:'word', cls:'medium', same:'', ink:'', q:{}, n:0, ready:null};
const ringsLoad = () => RINGS.ready || (RINGS.ready = kvGet('rings').then(v => { if (v) for (const k of ['style', 'cls', 'same', 'ink']) if (typeof v[k] === 'string') RINGS[k] = v[k]; }));
const ringsSave = () => kvSet('rings', {style:RINGS.style, cls:RINGS.cls, same:RINGS.same, ink:RINGS.ink});
const condWord = c => LANG === 'tr' ? c[4] : c[3];
function condDoc(c) { const body = RINGS.same || onShelf(c[2]), ink = RINGS.ink || inkFor(body); return ringDoc({name:condWord(c), word:condWord(c), sign:c[5], style:RINGS.style, cls:RINGS.cls, body, ink}); }
const ringPicture = (d, px) => withMini(d, () => flatPic(buildModel(), px));
async function ringsOpen() {
  await Promise.all([ringsLoad(), shelfLoad()]); RINGS.q = {}; RINGS.n = 0; const D = dlg$({title:T('Condition rings'), cls:'rings', onClose:ringsSave}), bar = el$('div', 'ropts'), grid = el$('div', 'rgrid');
  const seg = (lab, list, get, set) => { const w = el$('div', '', `<div class="lab">${esc(T(lab))}</div>`), s = el$('div', 'seg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', T(lab)); for (const [k, n] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { set(k); draw(); }; b._k = k; s.append(b); } s._sync = () => [...s.children].forEach(b => b.setAttribute('aria-pressed', b._k === get())); w.append(s); w._sync = s._sync; return w; };
  const a = seg('On the ring', [['word', T('Word')], ['sign', T('Sign')]], () => RINGS.style, v => { RINGS.style = v; }), z = seg('For the base of', Object.entries(SIZES).filter(([k]) => !['tiny', 'small'].includes(k)).map(([k, s]) => [k, s.label]), () => RINGS.cls, v => { RINGS.cls = v; }); bar.append(a, z);
  const cw = el$('div', '', `<div class="lab">${esc(T('Colours'))}</div>`), cr = el$('div', 'row'); const each = btn$('One for each', '', () => { RINGS.same = ''; RINGS.ink = ''; draw(); }), one = btn$('All the same', '', async () => { const h = await pickColour({title:T('Colour of the rings'), value:RINGS.same}); if (h) { RINGS.same = h; draw(); } }); cr.append(each, one); cw.append(cr); bar.append(cw); D.body.append(bar, grid);
  const numb = el$('div', 'rnum'); numb.append(el$('span', '', esc(T('Numbered rings, from 1 to')))); const ni = document.createElement('input'); ni.type = 'number'; ni.min = 0; ni.max = 30; ni.value = 0; ni.inputMode = 'numeric'; ni.setAttribute('aria-label', T('Numbered rings, from 1 to')); ni.oninput = () => { RINGS.n = Math.max(0, Math.min(30, Math.round(+ni.value) || 0)); sum(); }; numb.append(ni, el$('span', 'note', esc(T('For turn order, or to tell equal minis apart.')))); D.body.append(numb);
  const list = () => { const l = CONDS.filter(c => RINGS.q[c[0]]).map(c => ({d:condDoc(c), q:RINGS.q[c[0]]})); for (let i = 1; i <= RINGS.n; i++) { const body = RINGS.same || onShelf('#2f4fa0'); l.push({d:ringDoc({name:T('Ring {0}', i), no:i, sign:'###/###/###', style:'sign', cls:RINGS.cls, body, ink:RINGS.ink || inkFor(body)}), q:1}); } return l; };
  const keep = D.btn('Keep in My minis', 'heart', async () => { const l = list(); D.close(); await listKeep(l); }), plate = D.btn('Add to plates', 'plates', async () => { const l = list(); D.close(); await plAddMany(l); go('plates'); }, 'primary');
  function sum() { const n = Object.values(RINGS.q).reduce((s, v) => s + v, 0) + RINGS.n; D.note.textContent = n ? T('{0} rings', n) : T('Tap a ring to add it. Tap again for more copies.'); keep.disabled = plate.disabled = !n; }
  let run = 0; async function draw() { const my = ++run; a._sync(); z._sync(); each.setAttribute('aria-pressed', !RINGS.same); one.setAttribute('aria-pressed', !!RINGS.same); one.innerHTML = (RINGS.same ? `<i class="fdot" style="background:${RINGS.same}"></i>` : '') + `<span>${esc(T('All the same'))}</span>`; grid.innerHTML = '';
    for (const c of CONDS) { const k = el$('div', 'pickcard rcard'), b = document.createElement('button'); b.type = 'button'; const p = el$('span', 'pp'); b.append(p, el$('span', 'pnm', esc(T(c[1])))); const m = document.createElement('button'); m.type = 'button'; m.className = 'pm icon'; m.innerHTML = ic('minus'); m.setAttribute('aria-label', T('Remove one')); const n = el$('b', 'pn'); k.append(b, n, m); const tag = () => { const q = RINGS.q[c[0]] || 0; k.classList.toggle('sel', q > 0); n.textContent = q ? '× ' + q : ''; m.hidden = !q; }; b.onclick = () => { RINGS.q[c[0]] = (RINGS.q[c[0]] || 0) + 1; tag(); sum(); }; m.onclick = () => { RINGS.q[c[0]]--; tag(); sum(); }; tag(); grid.append(k); k._p = p; k._c = c; }
    sum(); let i = 0; for (const k of [...grid.children]) { if (my !== run || !k.isConnected) return; k._p.append(ringPicture(condDoc(k._c), 180)); if (!(++i % 4)) await new Promise(r => setTimeout(r, 0)); } }
  draw();
}
act$('Make', 'Condition rings', 'ring', ringsOpen); $('rgSet').onclick = ringsOpen;
