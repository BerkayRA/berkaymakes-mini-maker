/* ================= made to order, for the tools of 25zzh-maker.js: what a customer may choose through a link. 22u-made.js has the rest, 22v-madeui.js draws the fields =================
   Besides the fields of 22u-made.js: 'pics' one of l, each with its picture p(key); 'list' one of l, by name only; 'slots' several places, each of them one of l;
   'many' some of l, always as many as the product has: what is tapped comes in, and the first one goes, so the price stays true.
   mk 1: the recipe keeps only what stands in slim, and the tool puts the rest right (its sane) */
const CMP_MIX = {red:['Red and cream', '#b3242a', '#f2ead6'], green:['Green and cream', '#2f6b34', '#f2ead6'], blue:['Blue and white', '#2f5fa8', '#f4f2ea'], night:['Black and violet', '#26262a', '#7a4f9a'], sand:['Brown and sand', '#8a5a34', '#e3c9a0'], gold:['Red and gold', '#8f1f28', '#e0a92e']};
const SD_HEX = {'#b3242a':'Red', '#26262a':'Black', '#f2ead6':'Cream', '#2f6b34':'Green', '#2f5fa8':'Blue', '#7a4f9a':'Violet', '#e0a92e':'Gold', '#8a5a34':'Brown', '#8c8c8c':'Grey'};
{
  /* the three usual kinds of fields: words, one of several with a picture, one of several by name */
  const words = (W, k, max, n, ph, x) => Object.assign({k, t:'text', max, n, ph, get:() => W.o[k] || '', set:v => { W.o[k] = mtoCut(v, max).trim(); }, say:() => pxSay(pxUpper(W.o[k] || '')) || '–'}, x);
  const one = (t, W, k, n, l, x = {}) => Object.assign({k, t, n, l, get:() => W.o[k], say:() => { const q = l().find(q => q[0] === (x.get ? x.get() : W.o[k])); return q ? T(q[1]) : '–'; }}, x, {set:v => { if (l().some(q => q[0] === v)) (x.set || (v => { W.o[k] = v; }))(v); }});
  const pics = (...a) => one('pics', ...a), list = (...a) => one('list', ...a), names = (l, f = q => q[0]) => () => Object.entries(l).map(([k, q]) => [k, typeof q === 'string' ? q : f(q)]), stones = (W, x) => list(W, 'stone', 'Stones', names(TH_STONES), x);
  /* some of many: get gives the keys in the order in which they were chosen */
  const many = (k, n, l, p, get, put) => ({k, t:'many', n, l, p, get, set:v => { const was = get(), all = new Set(l().map(q => q[0])), now = [...new Set(Array.isArray(v) ? v : [])].filter(q => all.has(q)).slice(0, was.length); for (const q of was) if (now.length < was.length && !now.includes(q)) now.push(q); put(now); }, say:() => { const m = new Map(l()); return get().map(q => T(m.get(q) || '–')).join(', '); }});
  const glyph = (k, hex = '#2a1c12') => !k || k === 'none' ? 'x' : mkPix(PXP[k][2].replace(/^\d+:/, '').split('/').map(r => r.replace(/0/g, '.').replace(/1/g, 'd')), {d:hex}, 3), sign = k => !k || k === 'none' ? 'None' : k === 'berkaymakes' ? 'Monogram' : vslName(k);
  const make = (W, slim, f, x) => { MTO_KIND[W.id] = Object.assign({mk:1, slim, f}, x); };

  make(LANTERN, ['w', 'size', 'pal', 'frame', 'top', 'star', 'light', 'lit', 'txt', 'sign', 'who', 'cols', 'one'], [
    {k:'w', t:'slots', n:'The six windows', again:1, l:() => [...Object.keys(LAN_SCENE), 'words'].map(k => [k, lanSay(k)]), p:k => lanPic(LANTERN.o, k, 2, 1), get:() => LANTERN.o.w.slice(), set:v => { if (Array.isArray(v)) LANTERN.o.w = LANTERN.o.w.map((k, i) => mtoHas(LAN_SCENE, v[i]) || v[i] === 'words' ? v[i] : k); }, say:() => LANTERN.o.w.map(k => T(lanSay(k))).join(', ')},
    words(LANTERN, 'txt', 40, 'Words in your window', 'A name, a year, a wish', {on:() => LANTERN.o.w.includes('words')}),
    pics(LANTERN, 'sign', 'Picture above them', () => LAN_SIGNS.filter(k => k === 'none' || PXP[k]).map(k => [k, sign(k)]), {p:k => glyph(k), on:() => LANTERN.o.w.includes('words')}),
    pics(LANTERN, 'pal', 'Colours of the windows', names(LAN_PAL), {on:() => !LANTERN.o.one, p:k => lanPic(Object.assign({}, LANTERN.o, {pal:k, cols:{}, one:''}), 'keep', 2, 1), set:v => { LANTERN.o.pal = v; LANTERN.o.cols = Object.fromEntries(Object.entries(LANTERN.o.cols).filter(([k]) => 'ar'.includes(k))); }}),
    one('seg', LANTERN, 'top', 'The roof', () => Object.entries(LAN_TOP))], {warn:() => VL_SAFE});

  make(HOARD, ['k', 'kind', 'few', 'box', 'h', 'rooms', 'txt', 'stone', 'cols', 'one'], [
    pics(HOARD, 'kind', 'Which dragon?', names(HRD_KIND), {p:hrdFace, set:v => { HOARD.o.kind = v; HOARD.o.cols = Object.fromEntries(Object.entries(HOARD.o.cols).filter(([k]) => !'row'.includes(k))); }}),
    words(HOARD, 'txt', 24, 'Sign on the front', 'No sign', {on:() => HOARD.o.box || HOARD.o.k === 'mini'})]);

  make(SBOOK, ['k', 'see', 'cls', 'leather', 'sign', 'title', 'name', 'inner', 'mag', 'card', 'n', 'div', 'slots', 'lv', 'half', 'all', 'cols', 'one'], [
    pics(SBOOK, 'cls', 'Whose book is it?', names(SBK_CLASS), {again:1, p:k => sbkIcon(SBK_CLASS[k][2], SBK_LEATHER[SBK_CLASS[k][1]][1]), set:v => { SBOOK.o.cls = v; [, SBOOK.o.leather, SBOOK.o.sign] = SBK_CLASS[v]; SBOOK.o.cols = Object.fromEntries(Object.entries(SBOOK.o.cols).filter(([k]) => k !== 'c')); }}),
    words(SBOOK, 'title', 16, 'Title', 'None'), words(SBOOK, 'name', 16, 'Name', 'None'),
    pics(SBOOK, 'sign', 'Sign on the cover', names(SBK_SIGN), {p:k => sbkIcon(k, sbkCols(SBOOK.o).c)}),
    pics(SBOOK, 'leather', 'Leather', names(SBK_LEATHER), {again:1, p:k => sbkIcon('none', SBK_LEATHER[k][1]), set:v => { SBOOK.o.leather = v; SBOOK.o.cols = Object.fromEntries(Object.entries(SBOOK.o.cols).filter(([k]) => k !== 'c')); }})]);

  make(RINGB, ['k', 'shape', 'kind', 'few', 'big', 'pr', 'foot', 'frame', 'size', 'sl', 'sw', 'sd', 'st', 'two', 'sw2', 'mag', 'open', 'door', 'ring', 'txt', 'cols', 'one'], [
    pics(RINGB, 'shape', 'What shall it look like?', () => Object.entries(RBX_K).filter(([k, q]) => RINGB.o.k === 'mini' ? RBM_P[k] : RINGB.o.k === 'round' || !q.smooth).map(([k, q]) => [k, q.n]), {again:1, on:() => RINGB.o.shape !== 'own', p:k => RINGB.o.k === 'mini' ? rbmIcon(k) : rbxIcon(k), set:v => { RINGB.o.shape = v; RINGB.o.kind = Object.keys(RBX_K[v].kinds)[0]; RINGB.o.cols = {}; }}),
    pics(RINGB, 'kind', 'In which colours?', () => Object.entries((RBX_K[RINGB.o.shape] || {kinds:{}}).kinds).map(([k, q]) => [k, q[0]]), {on:() => !RINGB.o.one && RINGB.o.shape !== 'own', p:k => RINGB.o.k === 'mini' ? rbmIcon(RINGB.o.shape, k) : rbxIcon(RINGB.o.shape, k), set:v => { RINGB.o.kind = v; RINGB.o.cols = {}; }}),
    words(RINGB, 'txt', 36, 'Words inside the lid', 'Without words a heart stands there'),
    list(RINGB, 'size', 'Size of the ring', () => rbxSizeList(), {on:() => RINGB.o.size !== 'own', set:v => rbxPick(RINGB.o, v)}),
    ...[['sw', 'How wide is the band?', () => true], ['sw2', 'Band of the second ring', () => !!RINGB.o.two]].map(([k, n, on]) => list(RINGB, k, n, () => RBX_BAND, {on:() => on() && RBX_BAND.some(q => q[0] === String(RINGB.o[k])), get:() => String(RINGB.o[k]), set:v => { RINGB.o[k] = +v; }}))]);

  const flask = x => { const o = POT.o, C = ptnCol(Object.assign({}, o, x)), a = ptnArt(Object.assign(ptnO(o), {k:x.shape || o.shape, txt:'', y:'none'})), c = document.createElement('canvas'); c.width = a.W; c.height = a.H; const q = c.getContext('2d'); a.c.forEach((v, i) => { if (v === '.') return; q.fillStyle = C[v]; q.fillRect(i % a.W, Math.floor(i / a.W), 1, 1); }); return c; };
  make(POT, ['k', 'shape', 'liquid', 'z', 'v', 'y', 'txt', 'stop', 'q', 'dice', 'seed', 'cols', 'one'], [
    pics(POT, 'shape', 'Shape', names(PTN_SHAPE, q => q.n), {p:k => flask({shape:k})}),
    pics(POT, 'liquid', 'What is in it?', names(PTN_COL), {p:k => flask({liquid:k, cols:Object.assign({}, POT.o.cols, {a:PTN_COL[k][1], b:PTN_COL[k][2], c:PTN_COL[k][3]})}), set:v => { POT.o.liquid = v; POT.o.cols = Object.fromEntries(Object.entries(POT.o.cols).filter(([k]) => !'abc'.includes(k))); }}),
    words(POT, 'txt', 40, 'Words on the label', 'Potion of patience'),
    pics(POT, 'y', 'The picture on it', names(PTN_SIGN), {p:k => PTN_SIGN[k][1] ? mkPix(PTN_SIGN[k][1].split('/').map(r => r.replace(/#/g, 'd')), {d:'#2a1c12'}, 4) : 'x'})]);

  make(NOOKW, ['k', 'size', 'light', 'stone', 'word', 'emb', 'extra', 'signs', 'lamp', 'books', 'cols', 'one'], [
    one('seg', NOOKW, 'k', 'Which world?', () => NOK_SCENES.map(k => [k, NOOK[k].n]), {again:1, set:v => { NOOKW.o.k = v; NOOKW.o.cols = {}; }}),
    words(NOOKW, 'word', 14, 'Words on the front', 'None')], {warn:() => VL_SAFE});

  make(RIDD, ['k', 'n', 'sets', 'word', 'stone', 'boss', 'lang', 'cols', 'one'], [words(RIDD, 'word', 14, 'Words over the door', 'None'), stones(RIDD)]);
  make(GATEH, ['k', 'size', 'stone', 'word', 'tie', 'cols', 'one'], [words(GATEH, 'word', 14, 'Words over the gate', 'None'), stones(GATEH)]);
  const jw = () => JL_WORD[JAIL.o.k], jtext = (k, n, L, i) => ({k, t:'text', plain:1, max:90, n, get:() => JAIL.o[k] || jlLine_(L, JAIL.o[i], JAIL.o.lang), set:v => { const s = mtoCut(v, 90).trim(); JAIL.o[k] = s === jlLine_(L, JAIL.o[i], JAIL.o.lang) ? '' : s; }, say:() => JAIL.o[k] || jlLine_(L, JAIL.o[i], JAIL.o.lang), on:() => JAIL.o.sheet});
  make(JAIL, ['k', 'size', 'stone', 'word', 'word2', 'word3', 'sheet', 'crime', 'doom', 'own1', 'own2', 'lang', 'cols', 'one'], [
    {k:'word', t:'text', max:22, n:'Words on it', get:() => JAIL.o[jw()] || '', set:v => { JAIL.o[jw()] = mtoCut(v, 22).trim(); }, say:() => pxSay(pxUpper(JAIL.o[jw()] || '')) || '–'},
    stones(JAIL, {on:() => JAIL.o.k === 'cell'}), jtext('own1', 'Crime', JL_CRIME, 'crime'), jtext('own2', 'Sentence', JL_DOOM, 'doom')]);
  make(ARENA, ['k', 't', 'names', 'bases', 'what', 'word', 'lang', 'cols', 'one'], [words(ARENA, 'word', 12, 'Word on the lid', 'Arena', {on:() => ARENA.o.what.box})]);
  make(VESSEL, ['k', 'n', 'mids', 'cabin', 'rail', 'water', 'wheel', 'plank', 'boats', 'small', 'masts', 'set', 'look', 'sign', 'word', 'nest', 'flags', 'bow', 'seed', 'cols', 'one'], [
    pics(VESSEL, 'look', 'The sails', () => Object.entries(VSL_LOOK), {p:k => vslLookPic(k, VESSEL.o, {cols:VESSEL.o.cols, one:''}), on:() => VESSEL.o.masts && VESSEL.o.set}),
    pics(VESSEL, 'sign', 'Emblem', () => VSL_SIGN.map(k => [k, k ? k === 'berkaymakes' ? 'Monogram' : vslName(k) : 'None']), {p:k => vslSignPic(k, {cols:VESSEL.o.cols, one:''}), on:() => VESSEL.o.masts && VESSEL.o.set}),
    words(VESSEL, 'word', 12, 'Word on the big sail', 'None', {on:() => VESSEL.o.masts && VESSEL.o.set})]);
  make(PARTYW, ['k', 'l', 'title', 'years', 'rows', 'stand', 'minis', 'stone', 'cols', 'one'], [words(PARTYW, 'title', 26, 'Name of the group', ''), words(PARTYW, 'years', 14, 'The years', ''),
    {k:'names', t:'lines', max:300, n:'Their names, one in every line', rows:() => PARTYW.o.l.length, get:() => PARTYW.o.l.map(q => q.n || '').join('\n'), set:v => { const l = String(v || '').split('\n').map(s => mtoCut(s, 16).trim()); PARTYW.o.l = PARTYW.o.l.map((q, i) => Object.assign({}, q, {n:l[i] || ''})); }, say:() => PARTYW.o.l.map(q => pxSay(q.n || '–')).join(', ')}]);

  make(CAMP, ['k', 'size', 'cloth', 'sign', 'front', 'beds', 'wing', 'lit', 'low', 'flame', 'tw', 'th', 'n', 'all', 'cols', 'one'], [
    {k:'mix', t:'look', n:'Colours of the cloth', on:() => CAMP.o.k !== 'fire' && !CAMP.o.one, l:() => Object.entries(CMP_MIX).map(([k, [n, a, b]]) => [k, n, [a, b, a]]), get:() => { const C = cmpHex({cols:CAMP.o.cols || {}}, 'tent'); return (Object.entries(CMP_MIX).find(([, [, a, b]]) => a === C.c && b === C.d) || [''])[0]; }, set:v => { if (mtoHas(CMP_MIX, v)) CAMP.o.cols = Object.assign({}, CAMP.o.cols, {c:CMP_MIX[v][1], d:CMP_MIX[v][2]}); }, say() { const k = this.get(); return k ? T(CMP_MIX[k][0]) : T('Your own'); }},
    list(CAMP, 'cloth', 'Cloth', () => Object.entries(CMP_CLOTH), {on:() => CAMP.o.k !== 'fire' && CAMP.o.size !== 'r'}),
    pics(CAMP, 'sign', 'Sign on the cloth', () => CMP_SIGN.map(k => [k, sign(k)]), {p:k => glyph(k), on:() => CAMP.o.k !== 'fire' && CAMP.o.size !== 'r'})], {warn:() => CAMP.o.k === 'fire' || CAMP.o.k === 'things' && CAMP.o.all ? CMP_SAFE[CAMP.o.lit] : ''});

  make(DEEDS, ['k', 'ep', 'sel', 'shape', 'size', 'back', 'lv', 'loop', 'cols', 'one'], [
    many('ep', 'Which deeds?', () => Object.keys(DEED).map(k => [k, DEED[k][LANG === 'tr' ? 1 : 0]]), k => dedPic(dedFind(DEEDS.o, k), {shape:DEEDS.o.shape, lv:0, loop:0, cols:DEEDS.o.cols, one:DEEDS.o.one}, 3), () => Object.keys(DEEDS.o.ep).filter(k => DEED[k] && DEEDS.o.ep[k] > 0), v => { const was = DEEDS.o.ep; DEEDS.o.ep = Object.fromEntries(v.map(k => [k, was[k] || 1])); if (!DEEDS.o.ep[DEEDS.o.sel]) DEEDS.o.sel = v[0]; }),
    pics(DEEDS, 'shape', 'Shape', names(DED_SHAPE), {p:k => dedPic(dedFind(DEEDS.o, DEEDS.o.sel) || dedAll(DEEDS.o)[0], {shape:k, lv:0, loop:0, cols:DEEDS.o.cols, one:DEEDS.o.one}, 3)})]);

  const board = () => REMAINS.o.k === 'board';
  make(REMAINS, ['k', 'base', 'size', 'few', 'plain', 'n', 'cur', 'col', 'txt', 't1', 't2', 'shape', 'wood', 'see', 'lang'], [
    Object.assign(many('n', 'Which pieces?', () => REM_KEYS.map(k => [k, remName(REMAINS.o, k)]), k => remTile(REMAINS.o, k), () => Object.keys(REMAINS.o.n).filter(k => REM[k] && REMAINS.o.n[k] > 0), v => { const was = REMAINS.o.n; REMAINS.o.n = Object.fromEntries(v.map(k => [k, was[k] || 1])); if (!v.includes(REMAINS.o.cur)) REMAINS.o.cur = v[0]; REMAINS.o.see = v.length > 1 ? 'all' : 'one'; }), {on:() => !board()}),
    pics(REMAINS, 'cur', 'What hangs on the board?', () => REM_KEYS.map(k => [k, remName(REMAINS.o, k)]), {p:k => remTile(REMAINS.o, k), on:board, set:v => { REMAINS.o.cur = v; REMAINS.o.n = {[v]:1}; }}),
    words(REMAINS, 't1', 16, 'Name of the beast', 'Owlbear', {on:board}), words(REMAINS, 't2', 16, 'Second line', '', {on:board})]);

  make(BITEM, ['k', 'see', 'n', 'cur', 'size', 'pr', 'same', 'col2', 'mono', 'word', 'wm', 'minis', 'names', 'at', 'each', 'cloth'], [
    Object.assign(many('n', 'Who sits on the page?', names(BITE, q => q.n), k => biteIcon(k, BITEM.o), () => Object.keys(BITE).filter(k => BITEM.o.n[k] > 0), v => { const was = BITEM.o.n; BITEM.o.n = Object.fromEntries(v.map(k => [k, was[k] || 1])); if (!v.includes(BITEM.o.cur)) BITEM.o.cur = v[0]; BITEM.o.see = v.length > 1 ? 'all' : 'one'; }), {on:() => BITEM.o.k !== 'own'}),
    words(BITEM, 'word', 20, 'A word above the head', 'None', {on:() => BITEM.o.k !== 'own'}),
    {k:'names', t:'lines', max:300, n:'Names on the banners, one in every line', rows:() => BITEM.o.minis.length, on:() => BITEM.o.k === 'own', get:() => BITEM.o.names.join('\n'), set:v => { const l = String(v || '').split('\n').map(s => mtoCut(s, 24).trim()); BITEM.o.names = BITEM.o.minis.map((_, i) => l[i] || ''); }, say:() => BITEM.o.names.map(n => pxSay(n || '–')).join(', ')}]);

  const caps = () => [...Object.keys(KEY_FACE).map(k => 'f:' + k), ...KEY_SIGNS.map(k => 's:' + k)].map(k => [k, keyName(KEYCAPS.o, k)]), cap = k => keyIcon(KEYCAPS.o, k), slots = (k, n, l, p, get, put, on) => ({k, t:'slots', n, l, p, get, set:v => { const all = new Set(l().map(q => q[0])); if (Array.isArray(v)) put(get().map((q, i) => all.has(v[i]) ? v[i] : q)); }, say:() => { const m = new Map(l()); return get().map(q => T(m.get(q) || '–')).join(', '); }, on, again:1});
  make(KEYCAPS, ['k', 'see', 'g', 'n', 'cur', 'w', 'words', 'body', 'ink', 'pr', 'fit', 'mono', 'num', 'sq', 'slot', 'txt', 'box', 'head', 'moods', 'back', 'turn', 'wm', 'minis', 'crops'], [
    Object.assign(many('n', 'Which faces and signs?', caps, cap, () => Object.keys(KEYCAPS.o.n).filter(k => KEYCAPS.o.n[k] > 0), v => { const o = KEYCAPS.o, was = o.n; o.n = Object.fromEntries(v.map(k => [k, was[k] || 1])); if (!o.n[o.cur] && 'fs'.includes(o.cur[0])) o.cur = v[0]; }), {on:() => KEYCAPS.o.k === 'cap' && Object.keys(KEYCAPS.o.n).length > 0}),
    words(KEYCAPS, 'words', 60, 'Your words, one cap for each', '', {on:() => KEYCAPS.o.k === 'cap' && keyWords(KEYCAPS.o).length > 0, set:v => { const o = KEYCAPS.o, was = keyWords(o), l = pxPlain(mtoCut(v, 60)).split(/\s+/).filter(Boolean); o.words = was.map((q, i) => l[i] || q).join(' '); if (o.cur[0] === 't') o.cur = 't:' + keyWords(o)[0]; }}),
    slots('slot', 'Your keys', caps, cap, () => KEYCAPS.o.slot.slice(0, keySpots(KEYCAPS.o)), v => { KEYCAPS.o.slot = [...v, ...KEYCAPS.o.slot.slice(v.length)]; }, () => KEYCAPS.o.k === 'ring'), words(KEYCAPS, 'txt', 16, 'Words on the front', 'None', {on:() => KEYCAPS.o.k === 'ring'}),
    pics(KEYCAPS, 'head', 'Whose mood is it?', names(MOOD_HEAD, q => q.n), {again:1, p:k => keyHeadPic(KEYCAPS.o, k), on:() => KEYCAPS.o.k === 'mood'}), slots('moods', 'Four moods', () => Object.entries(MOOD).map(([k, q]) => [k, T(q[0])]), keyMoodPic, () => KEYCAPS.o.moods.slice(), v => { KEYCAPS.o.moods = v; }, () => KEYCAPS.o.k === 'mood')]);

  make(RTOWER, ['see', 'n', 'high', 'l', 'top', 'cur', 'pr', 'mono', 'door', 'furn', 'seed', 'wm', 'cols'], [
    slots('l', 'The rooms, from below', () => Object.entries(TWR_ROOM).map(([k, q]) => [k, q.n]), k => twrIcon(RTOWER.o, k), () => RTOWER.o.l.slice(), v => v.forEach((k, i) => { if (RTOWER.o.l[i] !== k) { RTOWER.o.l[i] = k; RTOWER.o.cur = i; RTOWER.o.see = 'open'; } })),
    {k:'stone', t:'look', n:'Colour of the stones', on:() => RTOWER.o.pr !== 'one', l:() => Object.entries(TWR_STONE).map(([k, [n, h]]) => [k, n, [h, h, h]]), get:() => (Object.entries(TWR_STONE).find(([, [, h]]) => h === twrCols(RTOWER.o).a) || [''])[0], set:v => { if (mtoHas(TWR_STONE, v)) RTOWER.o.cols = Object.assign({}, RTOWER.o.cols, {a:TWR_STONE[v][1]}); }, say() { const k = this.get(); return k ? T(TWR_STONE[k][0]) : T('Your own'); }}]);

  make(TAVERN, ['see', 'size', 'cellar', 'upper', 'roof', 'cur', 'txt', 'sign', 'pr', 'mono', 'furn', 'who', 'folk', 'rings', 'steps', 'door', 'chim', 'seed', 'wm', 'cols'], [
    words(TAVERN, 'txt', 26, 'Name of the house', 'None', {set:v => { TAVERN.o.txt = mtoCut(v, 26).trim(); TAVERN.o.see = 'tall'; }}),
    pics(TAVERN, 'sign', 'Sign at the corner', () => [...TVN_SIGN.filter(k => PXP[k]), 'none'].map(k => [k, sign(k)]), {p:k => glyph(k), on:() => TAVERN.o.sign !== 'none'}),
    {k:'roof', t:'look', n:'Colour of the roof', on:() => TAVERN.o.pr !== 'one', l:() => Object.entries(TVN_ROOF).map(([k, [n, h]]) => [k, n, [h, h, h]]), get:() => (Object.entries(TVN_ROOF).find(([, [, h]]) => h === tvnCols(TAVERN.o).r) || [''])[0], set:v => { if (mtoHas(TVN_ROOF, v)) TAVERN.o.cols = Object.assign({}, TAVERN.o.cols, {r:TVN_ROOF[v][1]}); }, say() { const k = this.get(); return k ? T(TVN_ROOF[k][0]) : T('Your own'); }}]);

  make(BOSSP, ['b', 'cls', 'hp', 'tot', 'at', 'fix', 'name', 'txt', 'pr', 'mono', 'fit', 'own', 'loops', 'look', 'paper'], [
    pics(BOSSP, 'b', 'Which boss?', () => Object.keys(BSP_ART).map(k => [k, BSW[k].n[LANG === 'tr' ? 1 : 0]]), {on:() => BOSSP.o.b !== 'own', p:k => bspWhole({b:k}, bspReady(k)), set:v => { BOSSP.o.b = v; }}),
    words(BOSSP, 'name', 28, 'What is it called?', 'Its usual name', {plain:1, get:() => BOSSP.o.name[BOSSP.o.b] || '', set:v => { BOSSP.o.name = Object.assign({}, BOSSP.o.name, {[BOSSP.o.b]:mtoCut(v, 28).trim()}); }, say:() => bspName(BOSSP.o)}),
    {k:'mono', t:'look', n:'Colour of the print', on:() => BOSSP.o.pr === 'one', l:() => Object.entries(TWR_STONE).map(([k, [n, h]]) => [k, n, [h, h, h]]), get:() => (Object.entries(TWR_STONE).find(([, [, h]]) => h === BOSSP.o.mono) || [''])[0], set:v => { if (mtoHas(TWR_STONE, v)) BOSSP.o.mono = TWR_STONE[v][1]; }, say() { const k = this.get(); return k ? T(TWR_STONE[k][0]) : T('Your own'); }}]);

  make(WCLOCK, ['txt', 'set', 'own', 'n', 'days', 'moon', 'south', 'w', 'now', 'pal', 'cols', 'pr', 'mono', 'look', 'paper'], [
    words(WCLOCK, 'txt', 28, 'Name of your world', 'None'),
    list(WCLOCK, 'set', 'Names of the months', names(WCK_MON), {on:() => !WCLOCK.o.own.length && WCLOCK.o.n <= 12, set:v => { WCLOCK.o.set = v; }}),
    {k:'own', t:'text', max:180, n:'Your own names for the months, with commas between them', ph:'Without them the names above stand on the wheel', get:() => WCLOCK.o.own.join(', '), set:v => { const l = mtoCut(v, 180).split(',').map(s => s.trim().slice(0, 14)).filter(Boolean), n = WCLOCK.o.n; WCLOCK.o.own = l.length ? Array.from({length:n}, (_, i) => l[i] || WCK_MON.north[LANG === 'tr' ? 2 : 1][i]) : []; }, say:() => wckMonths(WCLOCK.o).join(', ')},
    many('w', 'The weather on the wheel', () => Object.entries(WCK_SKY).map(([k, q]) => [k, q[0]]), k => wckSkyPic(WCLOCK.o, k, 3), () => WCLOCK.o.w.slice(), v => { WCLOCK.o.w = Object.keys(WCK_SKY).filter(k => v.includes(k)); }),
    {k:'pal', t:'look', n:'Colours', on:() => WCLOCK.o.pr === 'few', l:() => Object.entries(WCK_PAL).map(([k, [n, C]]) => [k, n, [C.b, C.c, C.y]]), get:() => Object.keys(WCLOCK.o.cols).length ? '' : WCLOCK.o.pal, set:v => { if (mtoHas(WCK_PAL, v)) { WCLOCK.o.pal = v; WCLOCK.o.cols = {}; } }, say() { const k = this.get(); return k ? T(WCK_PAL[k][0]) : T('Your own'); }}]);

  make(STORY, ['a', 'each', 'hex', 'hexs', 'faces', 'lang'], [{k:'hex', t:'look', n:'Colour of the dice', on:() => !STORY.o.each, l:() => Object.entries(SD_HEX).map(([h, n]) => [h, n, [h, h, h]]), get:() => STORY.o.hex, set:v => { if (mtoHas(SD_HEX, v)) STORY.o.hex = v; }, say:() => SD_HEX[STORY.o.hex] ? T(SD_HEX[STORY.o.hex]) : T('Your own')}]);

  make(GUILD, ['use', 'words', 'txt', 'arms', 'motto', 'year', 'l', 'n', 'coin', 'coins', 'wax', 'seal', 'flag', 'how', 'end', 'box', 'cols', 'pr', 'mono'], [
    words(GUILD, 'txt', 30, 'Name', 'None', {get:() => gldName(GUILD.o), set:v => { GUILD.o.txt = mtoCut(v, 30).trim() || null; }, say:() => pxSay(pxUpper(gldName(GUILD.o))) || '–'}),
    pics(GUILD, 'ch', 'Picture on the shield', names(HR_CH, q => q.n), {get:() => gldArm(GUILD.o).ch, p:k => hrPaintTo(document.createElement('canvas'), hrPic(k, false), hrCols(gldArm(GUILD.o)), 3), set:v => { GUILD.o.arms = Object.assign(hrCopy(gldArm(GUILD.o)), {ch:v}); }}),
    {k:'col', t:'look', n:'Colours', on:() => GUILD.o.pr !== 'one', l:() => Object.entries(GLD_SET).map(([k, [n, a, , c, r]]) => [k, n, [a, c, r]]), get:() => gldSetOf(gldArm(GUILD.o)), set:v => { if (mtoHas(GLD_SET, v)) GUILD.o.arms = gldPaint(gldArm(GUILD.o), v); }, say() { const k = this.get(); return k ? T(GLD_SET[k][0]) : T('Your own'); }},
    words(GUILD, 'motto', 60, 'Motto', 'None', {get:() => gldMotto(GUILD.o)}),
    {k:'l', t:'text', max:420, plain:1, n:'The names on the cards, with commas between them', ph:'For example: Ada, Efe', get:() => gldMembers(GUILD.o).map(m => m.n).join(', '), set:v => { const n = mtoCut(v, 420).split(',').map(s => s.trim().slice(0, 28)), M = gldMembers(GUILD.o); GUILD.o.l = M.map((m, i) => ({n:n[i] || '', r:m.r})); }, say:() => gldMembers(GUILD.o).map(m => m.n || '–').join(', ')},
    words(GUILD, 'coin', 24, 'On the back of the coins', 'None', {on:() => GUILD.o.coins > 0, get:() => gldCoin(GUILD.o)})]);

  make(SOLOG, ['id', 'name', 'lang', 'paper', 'look', 'ink'], [
    pics(SOLOG, 'id', 'Which story?', () => Object.entries(SOLO_T).map(([k, q]) => [k, q.n[LANG === 'tr' ? 1 : 0]]), {p:k => soloMapPic(k, 0), set:v => { SOLOG.o.id = v; SOLOG.o.play = null; }}),
    words(SOLOG, 'name', 24, 'Name of the hero, on the cover', 'None', {plain:1, say:() => SOLOG.o.name.trim() || '–'}),
    list(SOLOG, 'lang', 'Language of the booklet', () => [['en', 'English'], ['tr', 'Türkçe']], {get:() => soloLang(SOLOG.o), set:v => { SOLOG.o.lang = v; }})]);

  make(TOWN, ['k', 'sel', 'cur', 'size', 'see', 'lang'], [many('sel', 'Who comes to your table?', () => Object.keys(FOLK).map(k => { const q = folkGet(TOWN.o, k, LANG); return [k, q.n + ', ' + q.j]; }), k => folkPic(folkGet(TOWN.o, k).look, true), () => Object.keys(TOWN.o.sel).filter(k => mtoHas(FOLK, k)), v => { TOWN.o.sel = Object.fromEntries(v.map(k => [k, 1])); if (!TOWN.o.sel[TOWN.o.cur]) TOWN.o.cur = v[0]; TOWN.o.see = v.length > 1 ? 'all' : 'one'; })]);

  make(COMP, ['k', 'hero', 'sh', 'sel', 'q', 'tint', 'flip', 'size', 'at', 'whole', 'lids', 'D', 'own', 'clip', 'rim'], [many('q', 'Who comes along?', () => Object.entries(CPN_ART).map(([k, a]) => [k, a[0]]), k => docPic(cpnOne(COMP.o, k), 'f'), () => Object.keys(COMP.o.q).filter(k => mtoHas(CPN_ART, k) && COMP.o.q[k] > 0), v => { const was = COMP.o.q; COMP.o.q = Object.fromEntries(v.map(k => [k, was[k] || 1])); if (!v.includes(COMP.o.sel)) COMP.o.sel = v[0]; })]);

  make(MOUNT, ['k', 'hero', 'own', 'm', 'coat', 'cols', 'tack', 'seat', 'move', 'size', 'base', 'saddle', 'luggage', 'foot'], [pics(MOUNT, 'm', 'The mount', names(MNT_ART), {on:() => !MOUNT.o.own, p:k => docPic(Object.assign({}, mntRaw({m:k, coat:MOUNT.o.m === k ? MOUNT.o.coat : 0, cols:{}, tack:1}), {s:{}}), 'f'), set:v => { if (MOUNT.o.m !== v) Object.assign(MOUNT.o, {m:v, coat:0, cols:{}, seat:0}); }})]);
}
/* a recipe that came with a link, for these tools: nothing but what they know, no odd colours, and the view that shows everything. The rest is put right by the tool itself */
function mtoPlain(k, r) {
  const hex = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v.toLowerCase() : '', o = {}; for (const q of MTO_KIND[k].slim) if (r[q] !== undefined && r[q] !== null) o[q] = r[q];
  if (k === 'folk' || k === 'remains' || k === 'bite') o.see = (o.k === 'own' && Array.isArray(o.minis) ? o.minis : Object.keys(o.sel || o.n || {})).length > 1 ? 'all' : 'one'; if (k === 'keycaps') o.see = o.k === 'cap' && (Object.keys(o.n || {}).length + String(o.words || '').split(/\s+/).filter(Boolean).length + (o.minis || []).length > 1) ? 'all' : 'one'; if (k === 'camp') o.wing = 0; if ('one' in o) o.one = hex(o.one); for (const q of ['cols', 'col', 'tint']) if (q in o) o[q] = o[q] && typeof o[q] === 'object' && !Array.isArray(o[q]) ? Object.fromEntries(Object.entries(o[q]).filter(([, v]) => hex(v) || Array.isArray(v) && v.every(hex))) : {}; if ('hex' in o && !hex(o.hex)) delete o.hex; if (Array.isArray(o.hexs)) o.hexs = o.hexs.map(hex); if (Array.isArray(o.bases)) { o.bases = o.bases.map(hex); if (!o.bases.every(Boolean)) delete o.bases; } return o;
}
