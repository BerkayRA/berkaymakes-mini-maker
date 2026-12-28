/* ================= a board game for the family: a road of tiles from the village to a cave, minis as pawns, a guard who comes after everybody who carries a treasure, coins, a die, cards and rules. Here are the rules themselves, what there is to print, and the way into the Box Maker (06zzc has the tiles, 24p the papers, 24q the window) =================
   The rules are written once, as a play that asks and tells (gmRun): the computer goes through it a thousand times to see how long a game takes and whether it is fair, and the window plays it on the screen. */
const GM = {title:'', n:4, N:30, size:'big', ink:'many', look:'forest', hex:'#8c8c8c', two:'#f4f4f0', p:[], guard:{w:'', n:''}, src:'abc', pool:[], gold:'crown', money:'print', coin:'#b06a35', goldHex:'#d9a21b', die:'#b3242a', own:[], pap:{cards:1, backs:1, rules:1, lid:1}, lang:'', seed:1, ready:null, D:null}, GM_KEEP = ['title', 'n', 'N', 'size', 'ink', 'look', 'hex', 'two', 'p', 'guard', 'src', 'gold', 'money', 'coin', 'goldHex', 'die', 'own', 'pap', 'lang', 'seed'];
/* the numbers of the rules, tried out against each other: with them one, two or three treasures are about equally good */
const GMR = {coins:2, home:5, road:2, first:5, fly:8, stir:4, most:3};
/* the cards: how many, [title, what happens, kept until it is needed] */
const GM_CARD = {wind:[4, 'Tailwind', 'Go 3 fields further.'], mud:[3, 'Mud', 'Go back 2 fields.'], purse:[4, 'A lost purse', 'Take 2 coins.'], hole:[3, 'A hole in the pocket', 'Lose 1 coin.'], feast:[2, 'Village feast', 'Everybody takes 1 coin.'], gift:[2, 'A present', 'Take 1 coin, and give 1 from the box to whoever has the fewest.'], stir:[3, '{0} stirs', '{0} moves 4 fields at once.'], shield:[4, 'Shield', 'Protects you once: you keep your treasure.', 1], swap:[3, 'Change places', 'At the end of your turn, change places with another player on the road. Treasures stay with their owners.', 1], again:[4, 'Once more', 'Roll the die again. The new number counts.', 1], sleep:[4, 'Lullaby', '{0} stays where it is this time.', 1]};
/* a whole game. road: the kinds of the fields from the village to the cave, rnd: chance. G is told first and always shows how things are; what is asked for comes back as the answer */
function* gmRun(n, road, rnd) {
  const last = road.length - 1, port = road.map((k, i) => k === 'portal' ? i : -1).filter(i => i >= 0), die = () => 1 + Math.floor(rnd() * 6), G = {n, road, last, pos:Array(n).fill(0), coin:Array(n).fill(GMR.coins), tre:Array(n).fill(0), back:Array(n).fill(false), done:Array(n).fill(false), took:Array(n).fill(0), hand:Array.from({length:n}, () => ({shield:0, swap:0, again:0, sleep:0})), guard:-1, dir:-1, deck:[], turns:0, first:-1, p:0, over:false}; yield {t:'start', G};
  const draw = () => { if (!G.deck.length) G.deck = mthMix(Object.entries(GM_CARD).flatMap(([k, q]) => Array(q[0]).fill(k)), rnd); return G.deck.pop(); }, safe = i => road[i] === 'fire' || i === 0 || i === last;
  function* fly(k) { if (G.guard < 0) return; for (let s = 0; s < k; s++) { if (G.guard + G.dir < 1 || G.guard + G.dir > last) G.dir = -G.dir; G.guard += G.dir; yield {t:'fly', at:G.guard, left:k - s - 1}; for (let q = 0; q < n; q++) { if (G.done[q] || G.pos[q] !== G.guard || !G.tre[q] || safe(G.pos[q])) continue; if (G.hand[q].shield) { G.hand[q].shield--; yield {t:'shield', q}; continue; } const lost = G.tre[q]; G.tre[q] = 0; G.back[q] = false; yield {t:'lost', q, k:lost}; } } }
  function* land(p, deep) {
    const i = G.pos[p], k = road[i]; if (!safe(i)) { const q = G.pos.findIndex((v, q) => q !== p && v === i && G.coin[q] && !G.done[q]); if (q >= 0) { G.coin[q]--; G.coin[p]++; yield {t:'meet', p, q}; } }
    if (k === 'coin') { G.coin[p]++; yield {t:'coin', p, k:1}; }
    else if (k === 'fire') yield {t:'fire', p};
    else if (k === 'goblin') { const r = die(), won = r >= 4, k = won ? 2 : -Math.min(1, G.coin[p]); G.coin[p] += k; yield {t:'goblin', p, r, won, k}; }
    else if (k === 'bridge') { const k = Math.min(1, G.coin[p]); G.coin[p] -= k; yield {t:'bridge', p, k}; }
    else if (k === 'portal' && !deep && port.length > 1) { const o = i === port[0] ? port[1] : port[0]; if ((o > i) !== G.back[p]) { G.pos[p] = o; yield {t:'portal', p, to:o}; } else yield {t:'closed', p}; }
    else if (k === 'card' && deep < 3) { const c = draw(); if (GM_CARD[c][3]) G.hand[p][c]++; else if (c === 'purse') G.coin[p] += 2; else if (c === 'hole') G.coin[p] = Math.max(0, G.coin[p] - 1); else if (c === 'feast') G.coin = G.coin.map(v => v + 1); else if (c === 'gift') { G.coin[p]++; G.coin[G.coin.indexOf(Math.min(...G.coin))]++; } yield {t:'card', p, c}; if (c === 'wind') yield* go(p, 3, deep + 1); else if (c === 'mud') yield* go(p, -2, deep + 1); else if (c === 'stir') yield* fly(GMR.stir); }
  }
  function* go(p, k, deep = 0) {
    const d = (G.back[p] ? -1 : 1) * Math.sign(k); for (let s = Math.abs(k); s > 0; s--) { const x = G.pos[p] + d; if (x < 0 || x > last) break; G.pos[p] = x; yield {t:'step', p, at:x}; if (x === last) break; }
    if (G.pos[p] === last && !G.back[p]) { const k = Math.max(1, Math.min(GMR.most, (yield {t:'take', p}) || 1)); G.tre[p] = G.took[p] = k; G.back[p] = true; if (G.guard < 0) G.guard = last; yield {t:'took', p, k}; return; }
    if (G.pos[p] === 0 && G.back[p] && G.tre[p]) { G.done[p] = true; if (G.first < 0) { G.first = p; G.coin[p] += GMR.first; } yield {t:'home', p, first:G.first === p}; return; } if (G.pos[p] !== 0 && G.pos[p] !== last) yield* land(p, deep);
  }
  for (let p = 0; G.turns < 3000; p = (p + 1) % n) {
    if (!p && G.done.some(v => v)) break; if (G.done[p]) continue; G.p = p; G.turns++; let r = die(); if ((yield {t:'roll', p, r}) === 'again' && G.hand[p].again) { G.hand[p].again--; r = die(); yield {t:'reroll', p, r}; }
    yield* go(p, Math.max(1, r - Math.max(0, G.tre[p] - 1)));
    if (G.hand[p].swap && !G.done[p] && !safe(G.pos[p])) { const l = G.pos.map((v, q) => q).filter(q => q !== p && !G.done[q] && G.pos[q] > 0 && G.pos[q] < last), q = l.length ? yield {t:'swap?', p, l} : -1; if (l.includes(q)) { G.hand[p].swap--; [G.pos[p], G.pos[q]] = [G.pos[q], G.pos[p]]; yield {t:'swap', p, q}; } }
    if (r === 1 && G.guard >= 0) { const l = G.hand.map((h, q) => h.sleep && !G.done[q] ? q : -1).filter(q => q >= 0), q = l.length ? yield {t:'sleep?', l} : -1; if (l.includes(q)) { G.hand[q].sleep--; yield {t:'sleep', q}; } else yield* fly(GMR.fly); }
  }
  G.over = true; G.points = G.coin.map((c, q) => c + G.tre[q] * (G.done[q] ? GMR.home : GMR.road)); const best = Math.max(...G.points); G.win = G.points.map((v, q) => v === best ? q : -1).filter(q => q >= 0); yield {t:'end', G};
}
/* who the guard would catch when it sets off now */
function gmDanger(G, q, k = GMR.fly) { if (G.guard < 0 || !G.tre[q] || G.done[q] || G.road[G.pos[q]] === 'fire' || G.pos[q] === 0 || G.hand[q].shield) return false; let g = G.guard, d = G.dir; for (let s = 0; s < k; s++) { if (g + d < 1 || g + d > G.last) d = -d; g += d; if (g === G.pos[q]) return true; } return false; }
/* what the computer answers. want: how many treasures it takes */
function gmBot(G, e, rnd, want) {
  if (e.t === 'roll') return G.hand[e.p].again && e.r <= 2 ? 'again' : ''; if (e.t === 'take') return want || 1 + Math.floor(rnd() * 3);
  if (e.t === 'swap?') { const p = e.p, q = e.l.reduce((a, q) => (G.back[p] ? G.pos[q] < G.pos[a] : G.pos[q] > G.pos[a]) ? q : a, e.l[0]), gain = G.back[p] ? G.pos[p] - G.pos[q] : G.pos[q] - G.pos[p]; return gain > 5 ? q : -1; } if (e.t === 'sleep?') return e.l.find(q => gmDanger(G, q)) ?? -1; return undefined;
}
/* many games: minutes, how often every place at the table wins, how good one, two and three treasures are, how many coins are out at once */
function gmTry(n, N, games = 600, seed = 7) {
  const rnd = mthRnd(seed), road = GT_ROAD[N][0], s = {n, N, games, turns:0, seat:Array(n).fill(0), win:[0, 0, 0], had:[0, 0, 0], coins:[], flown:0, lost:0, home:0}; for (let g = 0; g < games; g++) {
    const l = gtLay(N, road, rnd).map(q => q.k), want = Array.from({length:n}, () => 1 + Math.floor(rnd() * 3)), it = gmRun(n, l, rnd); let G = null, a, most = 0; for (;;) { const {value:e, done} = it.next(a); a = undefined; if (done) break; if (e.t === 'start') G = e.G; else if (e.t === 'end') break; else { a = gmBot(G, e, rnd, e.p === undefined ? 0 : want[e.p]); if (e.t === 'lost') s.lost++; if (e.t === 'home' || e.t === 'coin') most = Math.max(most, G.coin.reduce((a, b) => a + b, 0)); } }
    s.turns += G.turns; s.coins.push(Math.max(most, G.coin.reduce((a, b) => a + b, 0))); for (const q of G.win) { s.seat[q] += 1 / G.win.length; if (G.took[q]) s.win[G.took[q] - 1] += 1 / G.win.length; s.home += (G.done[q] ? 1 : 0) / G.win.length; } for (const k of G.took) if (k) s.had[k - 1]++; }
  s.coins.sort((a, b) => a - b); s.rounds = s.turns / games / n; s.min = s.turns / games * 20 / 60; s.most = s.coins[Math.floor(games * 0.99)]; s.good = s.win.map((v, i) => s.had[i] ? v / s.had[i] : 0); s.seat = s.seat.map(v => v / games); return s;
}
/* ---- kept on the device ---- */
const gmLoad = () => GM.ready || (GM.ready = kvGet('game').then(o => { if (!o) return; for (const k of GM_KEEP) if (typeof o[k] === typeof GM[k] && Array.isArray(o[k]) === Array.isArray(GM[k])) GM[k] = o[k]; GM.pool = (o.pool || []).map(docUnpack).filter(Boolean); if (!GT_SET[GM.N]) GM.N = 30; if (!GT_LOOK[GM.look]) GM.look = 'forest'; GM.n = Math.max(2, Math.min(6, Math.round(GM.n) || 4)); GM.own = GM.own.filter(q => q && typeof q.t === 'string').slice(0, 18); }).catch(e => console.warn(e))), gmKeep = () => kvSet('game', Object.assign(Object.fromEntries(GM_KEEP.map(k => [k, GM[k]])), {pool:GM.pool.map(docPack)}));
/* ---- who plays: every player has a name, a mini, a colour for its base, and is a person or the computer ---- */
const GM_TINT = ['#c0262d', '#f5c518', '#f4f4f0', '#2f7d3a', '#8c8c8c', '#8a5a34'], GM_FIRST = ['fox', 'cat', 'unicorn', 'lion', 'panda', 'axolotl'];
function gmPlayers() { while (GM.p.length < 6) GM.p.push({n:'', w:'', col:'', bot:GM.p.length ? 1 : 0}); GM.p.forEach((q, i) => { if (!q.col) q.col = GM_TINT[i]; if (!gmHas(q.w)) q.w = GM_FIRST[i]; }); return GM.p.slice(0, GM.n); }
/* a mini by its key: m3 is the fourth of the user's own ones, the others are the letter animals and the small dragon */
const gmHas = w => /^m\d+$/.test(w || '') ? +w.slice(1) < GM.pool.length : w === 'dragon' || !!FR_C[w], gmBeast = w => /^m\d+$/.test(w || '') && GM.pool[+w.slice(1)] || (w === 'dragon' || !FR_C[w] ? gtDragon() : parBeast(w)), gmWhat = w => /^m\d+$/.test(w || '') && gmHas(w) ? mthName(gmBeast(w)) : T(w === 'dragon' || !FR_C[w] ? 'Dragon' : FR_C[w][0]), gmGuard = () => gmBeast(gmHas(GM.guard.w) ? GM.guard.w : 'dragon');
/* a mini the user chose: kept once */
function gmPut(d) { const s = setSig(d), i = GM.pool.findIndex(q => setSig(q) === s); if (i >= 0) return 'm' + i; GM.pool.push(Object.assign({}, d, {name:cpClean(d.name)})); return 'm' + (GM.pool.length - 1); }
const gmName = i => (GM.p[i].n || '').trim() || gmWhat(GM.p[i].w), gmL = fn => tIn(GM.lang || LANG, fn), gmUp = s => s && s[0].toLocaleUpperCase(LANG === 'tr' ? 'tr-TR' : 'en-US') + s.slice(1);
/* the guard in the middle of a sentence; at the beginning of one it is written large */
const gmWho = () => (GM.guard.n || '').trim() || (gmHas(GM.guard.w) && GM.guard.w !== 'dragon' ? gmWhat(GM.guard.w) : T('the dragon')), gmTitle = () => (GM.title || '').trim() || T('The road to the treasure');
/* a sentence of the rules with the guard in it */
const gmSay = (s, ...a) => { const t = T(s, ...a.length ? a : [gmWho()]); return gmUp(t); };
const gmCard = c => /^own\d+$/.test(c) ? {q:1, t:GM.own[+c.slice(3)].t || T('Your own card'), s:GM.own[+c.slice(3)].s || '', pic:'own', keep:0, own:1} : {q:GM_CARD[c][0], t:gmSay(GM_CARD[c][1]), s:gmSay(GM_CARD[c][2]), pic:c, keep:GM_CARD[c][3] || 0}, gmDeck = () => Object.entries(GM_CARD).flatMap(([k, q]) => Array(q[0]).fill(k)).concat(GM.own.map((_, i) => 'own' + i).filter((_, i) => GM.own[i].t || GM.own[i].s));
/* ---- colours of the road ---- */
const gmInk = () => { const L = GT_LOOK[GM.look][1]; return GM.ink === 'one' ? {one:GM.hex} : GM.ink === 'two' ? {cols:{e:GM.two, w:GM.two, y:GM.two}} : {cols:L}; };
/* the colour of a letter of a tile on the screen and on paper */
function gmHexOf() { const o = gmInk(); if (!o.one) return Object.assign({k:'#111111'}, o.cols); const t = thTones(o.one.toLowerCase()); return {k:o.one, e:t(GT.z.e), w:t(GT.z.w), y:t(GT.z.y)}; }
/* ---- the pieces ---- */
const GM_FIT = {big:{pawn:32, base:25, guard:42, foot:32, px:1.75}, small:{pawn:24, base:19, guard:31, foot:24, px:1.3}};      // height of a pawn and its base, of the guard and its base, and mm for a pixel of the small ready-made animals, by the size of the fields
function gmPiece(w, col, big, name) {
  const F = GM_FIT[GM.size] || GM_FIT.big, d = big ? gmGuard() : gmBeast(w), g = gridOf(d), D = big ? F.foot : F.base, wide = big ? D * 1.5 : D * 1.45, h = Math.min(big ? F.guard : F.pawn, g.H < 30 ? g.H * F.px * (big ? 1.05 : 1) : 1e9, wide * g.H / g.W), x = recolour(d, new Map(), col, name); x.id = null; x.cls = 'medium'; Object.assign(x.s, {kind:'mini', size:'custom', factor:1, baseD:D, hMed:+h.toFixed(1), bnOn:false, bsK:'round', mono:0}); x.s.adv = Object.assign({}, x.s.adv, {slab:Math.max(GM.size === 'big' ? 2.6 : 2, (x.s.adv || {}).slab || 0)}); return x;      // a little thicker than a mini on a shelf: small hands take them all evening
}
/* how many coins have to be there: as many as were out at once in 99 of 100 games, and a few more */
const GM_COINS = {}; function gmCoins() { const k = GM.n + '/' + GM.N, m = GM_COINS[k] || (GM_COINS[k] = gmTry(GM.n, GM.N, 300, 3).most), one = 10 + 3 * GM.n; return {one, five:Math.max(2, Math.ceil((m * 1.1 - one) / 5) + 1)}; }
const GM_EYE = ['....kkkkk....', '..kkyykyykk..', '.kyyykkkyyyk.', 'kyyyykkkyyyyk', '.kyyykkkyyyk.', '..kkyykyykk..', '....kkkkk....'];      // on the die in the place of the 1
const gmDie = () => Object.assign(diceDoc({a:16, k:'num', b:'own', f:1, own:GM_EYE.join('/'), hex:GM.die}), {name:T('Die of the game')});
/* everything that is printed: [{k, d, q}] */
function gmItems() {
  const l = gtTiles(GM.N).map(t => ({k:'tile', t, d:gtDoc(t, Object.assign({size:GM.size, N:GM.N}, gmInk())), q:1})); gmPlayers().forEach((q, i) => l.push({k:'pawn', i, d:gmPiece(q.w, q.col, false, gmName(i) + ' · ' + T('Pawn')), q:1})); l.push({k:'guard', d:gmPiece('', '#111111', true, gmUp(gmWho())), q:1});
  l.push({k:'gold', d:gtTreasure(GM.gold, GM.goldHex), q:3 * GM.n}); if (GM.money === 'print') { const c = gmCoins(); l.push({k:'coin', d:gtCoin(1, GM.coin), q:c.one}, {k:'coin', d:gtCoin(5, GM.coin), q:c.five}); } l.push({k:'die', d:gmDie(), q:1}); return l;
}
/* a sample road: the same one every time until it is mixed again */
const gmRoad = (wide, seed = GM.seed) => gtLay(GM.N, GT_ROAD[GM.N][wide ? 1 : 0], mthRnd(seed));
/* ---- the box: rows for the Box Maker, the way sbCollect does it for a dungeon ---- */
function gmBox() {
  const rows = [], items = [], up = s => String(s).toLocaleUpperCase((GM.lang || LANG) === 'tr' ? 'tr-TR' : 'en-US'), u = GT.u[GM.size], n = GT.N * u, W = r2(n + 4 * u), t = r2(GT.t + GT.r), all = gmItems(), tiles = all.filter(q => q.k === 'tile'), by = k => all.filter(q => q.k === k);
  /* the tiles lie with their tongues to the same side */
  tiles.forEach((q, i) => items.push(sbItem('t' + i, q.d.name, q.d, {w:r2(q.d.W * u), h:r2(q.d.H * u), t}))); rows.push({mode:'pile', name:up(T('Road')), count:tiles.length, W, L:r2(n), T:t, each:tiles.map(() => t), hex:gmHexOf().e, lay:tiles.map((q, i) => [['t' + i, 0, 0, q.t.k === 'cave' ? r2(n) : W, r2(n), q.t.s === 'L' ? 3 : q.t.s === 'R' ? 1 : 0]]), who:[]});
  const minis = []; for (const k of ['pawn', 'guard']) { const l = by(k).map(q => { const i = boxItem(q.d, 1); if (i) { minis.push({d:q.d, q:1}); items.push(i); } return i; }).filter(Boolean), half = v => Math.ceil(v * 2) / 2; if (l.length) rows.push({cls:l[0].cls, mode:'ready', count:l.length, name:up(k === 'pawn' ? T('Pawns') : gmWho()), W:half(Math.max(...l.map(i => i.w))), H:half(Math.max(...l.map(i => i.h + i.tab))), T:r2(Math.max(...l.map(i => i.t))), D:l[0].D, who:l.map(i => [i.k, 1])}); }
  for (const [k, name] of [['gold', 'Treasures'], ['coin', 'Coins']]) for (const q of by(k)) { const z = miniSize(q.d), i = sbItem(k + rows.length, q.d.name, q.d, {w:r2(z.w), h:r2(z.w), t:r2(z.t)}); items.push(i); rows.push({mode:'pocket', name:up(T(name)) + (k === 'coin' ? ' ' + (q === by(k)[0] ? 1 : 5) : ''), count:1, W:k === 'gold' ? 50 : 46, L:Math.ceil(Math.max(k === 'gold' ? 50 : 46, q.q * Math.PI * z.w * z.w / 4 * z.t * 1.75 / (46 * 18))), H:18, bits:[z.w, z.w, z.t, Math.min(9, q.q), k === 'gold' ? GM.goldHex : GM.coin, 1]}); }
  rows.push({mode:'pocket', name:up(T('Die')), count:1, W:26, L:26, H:18, bits:[15, 15, 15, 1, GM.die]}); if (GM.pap.cards) rows.push({mode:'pile', name:up(T('Cards')), count:gmDeck().length, W:64, L:89, T:0.34, hex:'#8f2a20'});
  return {rows, items, by:new Map(items.map(i => [i.k, i])), minis, things:[], title:up(gmL(gmTitle)).slice(0, 24), leaf:GM.pap.rules ? 'a6' : ''};
}
async function gmBoxSend(S) {
  const set = {title:S.title, rows:S.rows, leaf:S.leaf}, seen = S.items; if (!SOLO) { await kvSet('boxlist', {t:Date.now(), items:seen, set}); location.href = 'box/#minis'; return; }
  if (!FOLDER || !FOLDER.box) { toast(T('Put the Box Maker’s offline file and forge-offline.js in the same folder as this file, then the set goes over.'), {sticky:true, id:'box'}); return; } location.href = encodeURI(FOLDER.box) + '#give=' + b64u(deflateSmall(new TextEncoder().encode(JSON.stringify({items:seen.filter(i => i.k[0] !== 't' || i.k.length < 4), set}))));
}
