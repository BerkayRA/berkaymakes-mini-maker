/* ================= the leaflet for the parcel: one sheet, printed on both sides and folded twice. Outside a cover, what is in the box, care and help, the safety line and your name; inside how it goes together (22x-howto.js knows it for every kind of product) =================
   Everything is drawn in the millimetres of an A4 sheet; on A5 it is the same sheet made smaller */
const LEA = {lang:'both', paper:'a4', look:'white', back:'steps', code:'page', batch:1, hi:'', ready:null}, LEA_KEEP = ['lang', 'paper', 'look', 'back', 'code', 'batch', 'hi'], LEA_LANG = {both:'Turkish and English', turn:'English and Turkish', tr:'Türkçe', en:'English'}, LEA_PAPER = {a4:['A4, folded to A6', 210, 297, 1], a5:['A5, folded to A7', 148.5, 210, Math.SQRT1_2]}, LEA_BACK = {steps:'How it goes together', draw:'A sheet for drawing a mini', none:'Nothing'}, LEA_CODE = {page:'Its own page: steps in 3D, help, a photo for you', insta:'Instagram', site:'Website', none:'No code'};
const leaLoad = () => LEA.ready || (LEA.ready = kvGet('leaflet').then(o => { if (o) for (const k of LEA_KEEP) if (typeof o[k] === typeof LEA[k]) LEA[k] = o[k]; for (const [k, l] of [['lang', LEA_LANG], ['paper', LEA_PAPER], ['look', CD_LOOK], ['back', LEA_BACK], ['code', LEA_CODE]]) if (!l[LEA[k]]) LEA[k] = Object.keys(l)[0]; if (LEA.look === 'dark') LEA.look = 'white'; }).catch(e => console.warn(e))), leaKeep = () => kvSet('leaflet', Object.fromEntries(LEA_KEEP.map(k => [k, LEA[k]])));
const leaLangs = () => ({both:['tr', 'en'], turn:['en', 'tr']})[LEA.lang] || [LEA.lang], leaBack = d => LEA.back === 'steps' && !d.steps.length ? 'draw' : LEA.back;
const leaDay = () => { const d = new Date(); return [d.getFullYear() % 100, d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join(''); };

/* ---- what a leaflet needs, taken from the tool of the product. src: {k kind, r recipe, id, n, ph …} a product that was kept or a line of an order, or {live: 1} the one whose window is open ---- */
const leaTake = src => src.live ? leaTook(src) : pdAlone(() => leaTook(src));
async function leaTook(src) {
  await Promise.all([pdLoad(), leaLoad(), slpLoad(), cpsFonts()]); const live = !!src.live, k = live ? PDU.k : src.k, p = live ? src.p || null : src.w ? src : pdBy(src.id) || null, was = Object.fromEntries(['k', 'ph', 'items', 'plan'].map(q => [q, PDU[q]])), own = Object.fromEntries(['name', 'off', 'way'].map(q => [q, PDU[q][k]]));
  if (!live) { if (src.r) await pdLend(k, src.r); PDU.k = k; PDU.ph = await pdpLoad(p); if (p) for (const [a, b] of [['off', p.off], ['name', p.n], ['way', p.way]]) if (b !== undefined) PDU[a][k] = pdCopy(b); }
  try {
    const K = pdK(); if (!live) { await K.load(); pdFree(); PDU.items = pdItems(); PDU.plan = {n:PDU.items.reduce((s, x) => s + x.q, 0), cols:[], by:new Map()}; }
    const built = pdWay() === 'built', x = pdExtras().filter(q => q.on && q.x !== pdHow).map(q => q.x), two = f => ({tr:tIn('tr', f), en:tIn('en', f)}), d = {k, p, src, id:src.id || (p && p.id) || '', n:{tr:pdName('tr'), en:pdName('en')}, cnt:PDU.plan.n, minis:!!K.view, built, x:x.map(q => ({en:q[0], tr:q[1]})), use:two(() => howUse(k).map(t => howT(t))), first:howFirst(k) ? two(() => howT(howFirst(k))) : null, mag:howMag(k) ? two(() => T(HOW_MAG)) : null, as:howAs(k, p || src), steps:[], url:''};
    if (live && src.r) d.r = src.r; else d.r = src.r || await pdTake(k); d.hero = pdHero(1068, 888, {scene:'studio', th:(K.th || [-0.2])[0], ph:K.ph || 0.18, room:0.05}); d.kit = pdKit(1068, 660, {bare:1});
    if (!built) { const l = howSteps(k), say = two(() => howSteps(k).map(s => howT(s.t, ...(s.ta || [])))); l.forEach((s, i) => d.steps.push({tr:say.tr[i], en:say.en[i], wide:!!s.wide, c:howPic(s, s.wide ? 1500 : 1000, 760)})); }
    try { d.url = await hwLink(d); } catch (e) { console.warn(e); } return d;
  } finally { if (!live) { pdFree(); if (src.r) await pdBack(k); for (const q of ['name', 'off', 'way']) if (own[q] === undefined) delete PDU[q][k]; else PDU[q][k] = own[q]; Object.assign(PDU, was); } else pdFreeView(); }
}
/* the stage was used for something else: the window of the product sets it up again */
const pdFreeView = () => { SP.key = ''; OGV.g = null; SC.dirty = true; };

/* ---- words in one or two languages, one below the other. l: [[kind, the first language, the second]]: h a heading, b with a square before it, t with a box to tick, w a warning, p plain. Without draw it only measures. Gives back where it ends ---- */
function leaFlow(x, L, l, X, Y, w, mm, draw) {
  let y = Y; l.forEach(([k, a, b], n) => {
    if (k === 'h') { if (n) y += mm * 1.1; cdFont(x, mm * 1.75, 'd'); const one = x.measureText(a).width; cdFont(x, mm * 1.05, 'd'); const two = b ? x.measureText(b).width + mm : 0, side = one + two <= w; y += mm * 1.5; if (draw) { x.textAlign = 'left'; x.fillStyle = L.line; const [s] = cdFit(x, a, w, mm * 1.75, 'd'); x.fillText(s, X, y); if (b) { x.fillStyle = L.mute; const [q] = cdFit(x, b, side ? w - one - mm : w, mm * 1.05, 'd'); x.fillText(q, side ? X + one + mm : X, side ? y : y + mm * 1.3); } } y += (b && !side ? mm * 1.3 : 0) + mm * 0.85; return; }
    const in_ = k === 'p' || k === 'w' ? 0 : k === 't' ? mm * 1.9 : mm * 1.35; [a, b].filter(Boolean).forEach((s, i) => { const z = i ? mm * 0.94 : mm; cdFont(x, z, 'b', i ? 500 : k === 'w' ? 800 : 600); const r = scWrap(x, s, w - in_, 14); if (draw) { x.textAlign = 'left'; if (!i && in_) { x.fillStyle = L.line; if (k === 'b') x.fillRect(X, y + mm * 0.32, mm * 0.5, mm * 0.5); else { x.strokeStyle = L.ink; x.lineWidth = 0.3; x.strokeRect(X + 0.2, y + mm * 0.08, mm * 0.95, mm * 0.95); } cdFont(x, z, 'b', 600); } x.fillStyle = i ? L.mute : L.ink; r.forEach((q, j) => x.fillText(q, X + in_, y + z * (0.85 + j * 1.18))); } y += r.length * z * 1.18; }); y += mm * 0.55;
  }); return y;
}
/* the same as large as the room allows, from mm down to least */
function leaFill(x, L, l, X, Y, w, h, mm, least = 2.3) { while (mm > least && leaFlow(x, L, l, X, Y, w, mm) > Y + h) mm -= 0.05; return leaFlow(x, L, l, X, Y, w, mm, true); }
/* {tr, en} in the order of the leaflet; a word of the Forge in the languages of the leaflet */
const leaTwo = q => leaLangs().map(l => q[l]), leaT = (t, ...a) => leaLangs().map(l => tIn(l, () => T(t, ...a)));

/* ---- the four pages outside, 105 × 148.5 mm each ---- */
const LEA_P = {w:105, h:148.5, M:8};
function leaCover(x, d, L) {
  const {w, h, M} = LEA_P, W = w - 2 * M; cdMark(x, M, M - 1.5, 11, L.ink); x.textAlign = 'left'; x.fillStyle = L.ink; cdFont(x, 6.6, 'd'); x.fillText('BERKAYMAKES', M + 13.4, M + 4.6); x.fillStyle = L.mute; cdFont(x, 2.7, 'b', 500); x.fillText('3D-printed trinkets, forged with pride', M + 13.4, M + 8.4); const y = 23, H = 74; x.save(); cdRR(x, M, y, W, H, 3); x.clip(); pdpCover(x, d.hero, M, y, W, H); x.restore();
  const [a, b] = leaTwo(d.n); let mm = 11.5, l; for (; mm > 6; mm -= 0.3) { cdFont(x, mm, 'd'); l = scWrap(x, a, W, 3); if (l.length <= (mm > 9 ? 1 : 2) && l.every(s => x.measureText(s).width <= W)) break; } l = l.slice(0, 2); x.fillStyle = L.ink; let Y = y + H + 4 + mm * 0.85; l.forEach((s, i) => { x.fillText(s, M, Y + i * mm * 1.02); }); Y += (l.length - 1) * mm * 1.02; if (b && b !== a) { Y += 7; x.fillStyle = L.mute; const [s] = cdFit(x, b, W, 5.4, 'd'); x.fillText(s, M, Y); }
  x.strokeStyle = L.line; x.lineWidth = 0.5; x.beginPath(); x.moveTo(M, h - 17.5); x.lineTo(M + 13, h - 17.5); x.stroke(); const hi = LEA.hi.trim() ? [LEA.hi.trim()] : leaT(d.steps.length ? 'Enjoy putting it together!' : 'Enjoy it!'); hi.slice(0, 2).forEach((s, i) => { x.fillStyle = i ? L.mute : L.ink; const [q] = cdFit(x, s, W, i ? 4.2 : 4.8, 'b', i ? 500 : 700, 0.6); x.fillText(q, M, h - 11.6 + i * 5.2); });
}
/* what is in the box, and how it is used */
function leaInBox(x, d, L) {
  const {w, h, M} = LEA_P, W = w - 2 * M, l = [], say = d.minis ? ['{0} minis', d.cnt] : [d.cnt === 1 ? '1 piece' : '{0} parts', d.cnt], y = leaFlow(x, L, [['h', ...leaT('What is in the box')]], M, M - 1, W, 4.1, true); const H = d.use.tr.length > 1 ? 47 : 55; x.save(); cdRR(x, M, y, W, H, 2.4); x.fillStyle = L.art; x.fill(); x.clip(); x.globalCompositeOperation = 'multiply'; const k = Math.min((W - 5) / d.kit.width, (H - 5) / d.kit.height); x.imageSmoothingQuality = 'high'; x.drawImage(d.kit, M + (W - d.kit.width * k) / 2, y + (H - d.kit.height * k) / 2, d.kit.width * k, d.kit.height * k); x.restore();
  l.push(['t', ...leaT(...say)], ...d.x.map(q => ['t', ...leaTwo(q).map(s => s.charAt(0).toLocaleUpperCase(leaLangs()[0]) + s.slice(1))])); if (d.use.tr.length) { l.push(['h', ...leaT('Worth knowing')]); d.use.tr.forEach((_, i) => l.push(['b', ...leaLangs().map(q => d.use[q][i])])); } leaFill(x, L, l, M, y + H + 4, W, h - M - y - H - 4, 3.9);
}
/* what keeps it nice, and what helps when something is wrong */
function leaCare(x, d, L) {
  const {w, h, M} = LEA_P, W = w - 2 * M, l = [['h', ...leaT('So that it lasts')], ...HOW_CARE.map(t => ['b', ...leaT(t)]), ['h', ...leaT('Something is not right?')], ...(d.steps.length ? [['b', ...leaT(HOW_TIGHT)]] : []), ['b', ...leaT(HOW_LOST)]], c = leaCode(d), foot = c ? 34 : 0; leaFill(x, L, l, M, M - 1, W, h - 2 * M - foot, 4.1);
  if (c) { const Y = h - M - 29; x.fillStyle = L.panel; cdRR(x, M, Y, W, 29, 2.4); x.fill(); cdDrawQR(x, c.u, M + 2, Y + 2, 25, 1.5); leaFill(x, L, [['w', ...(c.big ? leaT(c.t) : [c.t])], ...(c.s ? [['p', ...leaT(c.s)]] : [])], M + 30, Y + 3, W - 33, 24, 3.7); }
}
/* the code: the page of this product, or yours. big: words of the Forge */
function leaCode(d) { const k = LEA.code === 'page' && !d.url ? 'insta' : LEA.code; if (k === 'none') return null; if (k === 'page') return {u:d.url, big:1, t:d.steps.length ? 'Every step in 3D' : 'Help for this piece', s:'Point the camera of your phone at the code. There is help too, and a button for a photo to us.'}; return k === 'site' ? {u:WEBSITE, t:WEBSITE.replace(/^https?:\/\//, ''), s:'Come and see what else we make.'} : {u:'https://instagram.com/berkaymakes', t:'@berkaymakes', s:'Come and see what else we make.'}; }
/* who made it, and the safety line */
function leaMaker(x, d, L) {
  const {w, h, M} = LEA_P, W = w - 2 * M; x.textAlign = 'left'; cdMark(x, M, M, 15, L.ink); x.fillStyle = L.ink; cdFont(x, 8.4, 'd'); x.fillText('BERKAYMAKES', M + 18.5, M + 7); x.fillStyle = L.mute; cdFont(x, 3.1, 'b', 500); x.fillText('@berkaymakes', M + 18.5, M + 11.8); let y = M + 22; const from = SLP.from.trim().split('\n').map(s => s.trim()).filter(Boolean).slice(0, 6); if (from.length) { x.fillStyle = L.ink; from.forEach(s => { const [q] = cdFit(x, s, W, 4, 'b', 500, 0.6); x.fillText(q, M, y); y += 5; }); y += 2; }
  y = leaFlow(x, L, [['p', ...leaT('Printed in our workshop and checked by hand.')]], M, y, W, 3.8, true) + 2.5; const line = (t, v) => { const [a, b] = leaT(t), s = b && b !== a ? a + ' · ' + b : a; x.fillStyle = L.mute; x.textAlign = 'left'; cdFont(x, 3.3, 'b', 500); x.fillText(s, M, y); const q = x.measureText(s).width + 3; if (v) { x.fillStyle = L.ink; cdFont(x, 3.7, 'm', 600); x.fillText(v, M + q, y); } else { x.strokeStyle = L.mute; x.lineWidth = 0.2; x.beginPath(); x.moveTo(M + q, y + 0.6); x.lineTo(w - M, y + 0.6); x.stroke(); } y += 6.6; }; if (LEA.batch) line('Batch', d.batch || leaBatch(d)); line('Checked by');
  /* the safety line stands at the very bottom, so that nobody has to look for it */
  const l = [...(d.first ? [['w', ...leaTwo(d.first)]] : []), ['w', ...leaT(HOW_SAFE[d.as])], ...(d.mag ? [['p', ...leaTwo(d.mag)]] : [])], room = h - M - y - 2; let mm = 3.9; while (mm > 2.4 && leaFlow(x, L, l, 0, 0, W - 17, mm) > room - 6) mm -= 0.05; const H = leaFlow(x, L, l, 0, 0, W - 17, mm) + 5.4, Y = h - M - H; x.strokeStyle = L.ink; x.lineWidth = 0.5; cdRR(x, M, Y, W, H, 2.4); x.stroke(); slpSign(x, M + 3.4, Y + 3.6, L, 'small'); leaFlow(x, L, l, M + 14, Y + 3.2, W - 17, mm, true);
}
const LEA_NO = {chest:'CHEST', village:'VILL', theatre:'SHADOW', bouquet:'FLOWER', duo:'TWO', wave:'MOVE', class:'CLASS', reward:'ROAD', oldgame:'GAME', game:'BOX', castle:'CASTLE', inn:'INN', tower:'TOWER', tray:'TRAY', screen:'SCREEN', order:'TURN', pen:'PEN', hold:'HOLD', bend:'BOOK', sign:'PLANT', scene:'SCENE', minis:'MINI', loot:'LOOT', quests:'BOARD', pboard:'HERO', world:'LAND'}, leaBatch = d => (LEA_NO[d.k] || 'BM') + '-' + leaDay();

/* ---- the whole inner side: how it goes together. Two steps beside each other, a wide one alone ---- */
function leaInside(x, d, L) {
  const W = 210, H = 297, M = 11, c = leaCode(d), qr = LEA.code === 'page' && c && d.url ? 25 : 0, [t, t2] = leaT('This is how it goes together'), tw = W - 2 * M - (qr ? qr + 5 : 0); x.textAlign = 'left'; x.fillStyle = L.line; const [a] = cdFit(x, t, tw, 12.5, 'd'); x.fillText(a, M, M + 8.6); x.fillStyle = L.mute; const [n] = leaTwo(d.n), [b] = cdFit(x, (t2 ? t2 + ' · ' : '') + n, tw, 5, 'd'); x.fillText(b, M, M + 15.4);
  if (qr) { cdDrawQR(x, c.u, W - M - qr, M - 3, qr, 1); x.fillStyle = L.mute; x.textAlign = 'right'; const [q] = cdFit(x, leaT('In 3D on your phone')[0], tw * 0.5, 3.2, 'b', 600); x.fillText(q, W - M - qr - 2.5, M + 21); x.textAlign = 'left'; }
  const rows = []; for (const s of d.steps) { const r = rows[rows.length - 1]; if (d.steps.length < 4 || s.wide || !r || r.length > 1 || r[0].wide) rows.push([s]); else r.push(s); } const top = M + (qr ? 24.5 : 21), g = 4, foot = 9, rh = (H - top - foot - (rows.length - 1) * g) / rows.length, pad = 4, words = s => [['p', ...leaTwo(s)]], wide = r => d.steps.length < 4 || r[0].wide ? W - 2 * M : (W - 2 * M - g) / 2;
  /* letters as large as they go while every picture keeps the larger half of its field */
  const need = (s, w, mm) => leaFlow(x, L, words(s), 0, 0, w - pad * 2 - 9, mm); let mm = d.steps.length < 4 ? 4.6 : 4; while (mm > 2.5 && rows.some(r => r.some(s => need(s, wide(r), mm) > rh * 0.44))) mm -= 0.05; let no = 0; rows.forEach((r, j) => r.forEach((s, i) => {
    const w = wide(r), X = M + i * (w + g), Y = top + j * (rh + g), ph = rh - Math.max(...r.map(q => need(q, w, mm))) - 4.5; no++; x.save(); cdRR(x, X, Y, w, ph, 2.6); x.fillStyle = L.art; x.fill(); x.clip(); x.globalCompositeOperation = 'multiply'; const k = Math.min((w - 8) / s.c.width, (ph - 5) / s.c.height); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(s.c, X + (w - s.c.width * k) / 2, Y + (ph - s.c.height * k) / 2, s.c.width * k, s.c.height * k); x.restore(); pgDot(x, X + 4.4, Y + ph + 6, 3.9, L.line, no, L.bg); x.textAlign = 'left'; leaFlow(x, L, words(s), X + 10.6, Y + ph + 2.8, w - pad * 2 - 9, mm, true);
  })); x.textAlign = 'center'; x.fillStyle = L.mute; cdFont(x, 3, 'd'); x.fillText('BERKAYMAKES', W / 2, H - 4.4); return mm;
}
/* the inner side for things that come in one piece: squares to draw a mini of one's own on. The sheet of Draw on paper, so that the photo of it can be read */
function leaDraw(x, px) { const was = [KD.g, KD.fig], c = document.createElement('canvas'); KD.g = 'mid'; KD.fig = ''; try { tIn(leaLangs()[0], () => kdPage(c, 1, px, {say:howT, title:'Draw a mini of your own', foot:'Take a photo from above, with all four corner marks, and send it to us.'})); } finally { [KD.g, KD.fig] = was; } x.drawImage(c, 0, 0, 210, 297); }

/* ---- a page: {d, side 0 outside, 1 inside}. The outside lies so that the sheet, folded back twice, is a small book ---- */
function leaPaint(cv, p, px) {
  const [, W, H, k] = LEA_PAPER[LEA.paper], L = CD_LOOK[LEA.look], d = p.d; cv.width = Math.round(W * px); cv.height = Math.round(H * px); const x = cv.getContext('2d'); x.scale(px * k, px * k); x.fillStyle = L.bg; x.fillRect(0, 0, 210, 297); x.textBaseline = 'alphabetic'; if (p.side) { if (leaBack(d) === 'steps') leaInside(x, d, L); else leaDraw(x, px * k); return; }
  const at = (X, Y, turn, f) => { x.save(); x.translate(X, Y); if (turn) x.rotate(Math.PI); f(x, d, L); x.restore(); }; at(105, 148.5, 0, leaCover); at(0, 148.5, 0, leaMaker); at(210, 148.5, 1, leaInBox); at(105, 148.5, 1, leaCare); x.strokeStyle = L.mute; x.lineWidth = 0.15; x.setLineDash([0.8, 0.8]); x.beginPath(); for (const [a, b, c, e] of [[0, 148.5, 4, 148.5], [206, 148.5, 210, 148.5], [105, 0, 105, 4], [105, 293, 105, 297]]) { x.moveTo(a, b); x.lineTo(c, e); } x.stroke(); x.setLineDash([]);
}
const leaPages = l => l.flatMap(d => leaBack(d) === 'none' ? [{d, side:0}] : [{d, side:0}, {d, side:1}]);
