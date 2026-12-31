/* ================= story dice: six dice with pictures. Who, where, what it is about, what goes wrong, what helps and how it ends =================
   SD_ART: 11 × 11 at most, # cut deep, + half as deep. SD_WORD: a word for the card and a line for the roll, [English, Turkish]. All drawn and written for this set */
const SD_ART = {
  witch:'......##.../.....###.../....####.../....####.../...######../.#########./###########/..+.#.#.+../..+.....+../...+.#.+.../....+++....',
  king:'#....#....#/##..###..##/###########/###########/.+.......+./.+.#...#.+./.+...#...+./.+#######+./.++#####++./..+++++++../....+++....',
  goblin:'.....+...../....+++..../#..+++++..#/###+#+#+###/.##+#+#+##./...++#++.../...++#++.../...#+++#.../...+###+.../....+++....',
  knight:'....###..../..#######../.#########./.#########./.#########./.#...#...#./.####.####./.##.#.#.##./.####.####./..###.###../...##.##...',
  hermit:'...###...##/..#####..##/.##...##.#./.#.#.#.#.#./.#.....#.#./.##+++##.#./..#+++#..#./.##+++####./###.+.##.#./###...##.#./########.#.',
  thief:'...#####.../..#######../.#########./.+.......+./###########/##..###..##/.#########./.+.......+./.+..###..+./..+.....+../...+++++...',
  tower:'..#.#.#.#../..#######../...#####.../...##.##.../...##.##.../...#####.../...#####.../...##.##.../...##.##.../..#######../.#########.',
  forest:'...#......./..###....../..###...+../.#####.+++./..###..+++./.#####+++++/#######+++./..###.+++++/.#####+++++/#######.+../...#....+..',
  ship:'.....#...../.....###.../..##.#...../.###.####../####.#####./####.######/.....#...../###########/.#########./..#######../.++.++.++.+',
  cave:'.....++..../....++++.../...++++++../..+++##+++./..++#####+./.++#######+/.++#.##.##+/+++#######+/+++#######+/+++#######+/+++#######+',
  tavern:'...##.##.../.########../##########./.#+#+#+###./.#+#+#+#..#/.#+#+#+#..#/.#+#+#+#..#/.#+#+#+###./.#+#+#+#.../.########..',
  bridge:'.........../..#.#.#.#../..#######../.#########./###########/####...####/###.....###/##.......##/##.......##/.........../++.++.++.++',
  egg:'....###..../...#####.../..#######../..#..####../.##..#####./.#########./.######..#./.######..#./.#.#######./..#######../...#####...',
  letter:'###########/##.......##/#.##...##.#/#...###...#/#...###...#/#..#.#.#..#/#.#.....#.#/##.......##/###########',
  ring:'...#####.../..#++#++#../...#+#+#.../....###..../...#####.../..##...##../.##.....##./.##.....##./.##.....##./..##...##../...#####...',
  map:'###########/#.........#/#.....#.#.#/#......#..#/#.....#.#.#/#....+....#/#...+.....#/#.+++.....#/#.+.......#/#.........#/###########',
  book:'.####.####./#....#....#/#.++.#.++.#/#....#....#/#.++.#.++.#/#....#....#/#.++.#.++.#/#....#....#/#.###.###.#/.#...#...#.',
  potion:'....###..../....+++..../....#.#..../....#.#..../...#...#.../..#.....#../.#+++++++#./.#+++.+++#./.#+.+++++#./..#+++++#../...#####...',
  fire:'.....#...../....##...../....###..#./.#..####.#./.##.######./.#####.###./####...####/###.....###/###..+..###/.##.+++.##./..#######..',
  storm:'....###..../..#######../.#########./###########/.#########./.....##..../....##...+./.+.#####.../.....##..+./.+..##...../....#......',
  mask:'##.......##/###########/#...###...#/#...###...#/####.#.####/.###...###./.........../..#.....#../..##...##../....###....',
  glass:'.#########./..#.....#../..#+++++#../...#+++#.../....#+#..../....#+#..../...#.+.#.../..#..+..#../..#.+++.#../..#+++++#../.#########.',
  eye:'.#..#.#..#./.........../...#####.../.##.....##./#...###...#/#..##.##..#/#..##.##..#/#...###...#/.##.....##./...#####...',
  lock:'...#####.../..##...##../..#.....#../..#.....#../.#########./.#########./.###...###./.###...###./.####.####./.####.####./.#########.',
  dog:'...#####.../.##.....##./###.....###/###.#.#.###/###.....###/###.###.###/.##..#..##./..#.###.#../..#.+++.#../...#+++#.../....###....',
  lantern:'....###..../...#...#.../..#######../...#...#.../..#..#..#../..#.###.#../..#.#+#.#../..#.###.#../...#...#.../..#######../..#######..',
  ladder:'..#.....#../..#######../..#.....#../..#.....#../..#######../..#.....#../..#.....#../..#######../..#.....#../..#......../..#........',
  lute:'........##./.......###./......##.#./.....##..../....##...../..####...../.######..../###..###.../###..###.../.######..../..####.....',
  raven:'...####..../..##.###.../###.#####../..########./..#########/...########/....####.##/.....#.#.../....##.##..',
  luck:'.##.....##./###.....###/#.#.....#.#/###.....###/#.#.....#.#/###.....###/#.##...##.#/.###...###./.##.###.##./..#######../....###....',
  sun:'.....#...../.#...#...#./..#.....#../....###..../...#####.../##.#####.##/...#####.../....###..../..#.....#../.#...#...#./.....#.....',
  moon:'...###...../..###....../.###....+../.###...+++./###.....+../###......../###.......#/.###.....##/.####...##./..#######../....###....',
  feast:'.#########./.#+++++++#./.#+++++++#./.#########./..#######../...#####.../....###..../.....#...../.....#...../...#####.../..#######..',
  stone:'...#####.../..#######../.#########./.##.....##./.#########./.##...#.##./.#########./.#########./.#########./+.#######.+/+++++++++++',
  turn:'...#......./..###....../.#####..#../...#....#../...#....#../...#....#../...#....#../...#....#../...#..#####/.......###./........#..',
  ask:'...#####.../..#######../..##...##../.......##../......###../.....###.../....###..../....##...../.........../....##...../....##.....'
};
const SD_WORD = {
  witch:[['Witch', 'Cadı'], ['A witch who has run out of patience.', 'Sabrı tükenmiş bir cadı.']],
  king:[['King', 'Kral'], ['A king nobody listens to any more.', 'Artık kimsenin dinlemediği bir kral.']],
  goblin:[['Goblin', 'Goblin'], ['A goblin in its Sunday best.', 'Bayramlıklarını giymiş bir goblin.']],
  knight:[['Knight', 'Şövalye'], ['A knight who has lost the horse.', 'Atını kaybetmiş bir şövalye.']],
  hermit:[['Old man', 'İhtiyar'], ['An old man who knows more than he says.', 'Söylediğinden fazlasını bilen bir ihtiyar.']],
  thief:[['Thief', 'Hırsız'], ['A thief who wants to give something back.', 'Bir şeyi geri vermek isteyen bir hırsız.']],
  tower:[['Tower', 'Kule'], ['In the tower that has no door.', 'Kapısı olmayan kulede.']],
  forest:[['Forest', 'Orman'], ['In the forest whose paths move at night.', 'Yolları geceleyin yer değiştiren ormanda.']],
  ship:[['Ship', 'Gemi'], ['On a ship that has seen no land for a year.', 'Bir yıldır kara görmemiş bir gemide.']],
  cave:[['Cave', 'Mağara'], ['In a cave that breathes.', 'Nefes alan bir mağarada.']],
  tavern:[['Tavern', 'Han'], ['In the tavern, just before it closes.', 'Handa, tam kapanmadan önce.']],
  bridge:[['Bridge', 'Köprü'], ['On the bridge between two villages that do not talk to each other.', 'Birbiriyle konuşmayan iki köyün arasındaki köprüde.']],
  egg:[['Egg', 'Yumurta'], ['An egg that must not get cold.', 'Soğumaması gereken bir yumurta.']],
  letter:[['Letter', 'Mektup'], ['A letter that comes forty years late.', 'Kırk yıl geç gelen bir mektup.']],
  ring:[['Ring', 'Yüzük'], ['A ring that does not come off.', 'Parmaktan çıkmayan bir yüzük.']],
  map:[['Map', 'Harita'], ['A map on which the cross moves.', 'Üzerindeki çarpı yer değiştiren bir harita.']],
  book:[['Book', 'Kitap'], ['A book that writes itself.', 'Kendi kendini yazan bir kitap.']],
  potion:[['Potion', 'İksir'], ['The last bottle of the cure.', 'İlacın son şişesi.']],
  fire:[['Fire', 'Yangın'], ['Something burns that cannot burn.', 'Yanmaz denen bir şey yanıyor.']],
  storm:[['Storm', 'Fırtına'], ['A storm comes up and does not leave.', 'Bir fırtına kopuyor ve gitmek bilmiyor.']],
  mask:[['Liar', 'Yalancı'], ['One of them is lying.', 'İçlerinden biri yalan söylüyor.']],
  glass:[['No time', 'Az zaman'], ['Only one hour is left.', 'Yalnızca bir saat kaldı.']],
  eye:[['It wakes', 'Uyanan'], ['Something down there has woken up.', 'Aşağıda bir şey uyandı.']],
  lock:[['Locked', 'Kilit'], ['The way back is locked.', 'Dönüş yolu kilitli.']],
  dog:[['Dog', 'Köpek'], ['A dog that knows the way.', 'Yolu bilen bir köpek.']],
  lantern:[['Lantern', 'Fener'], ['A lantern that shows what stood there yesterday.', 'Dün orada ne olduğunu gösteren bir fener.']],
  ladder:[['Ladder', 'Merdiven'], ['A ladder that is one rung too short.', 'Bir basamağı eksik bir merdiven.']],
  lute:[['Song', 'Şarkı'], ['An old song. Everybody knows it, except for the last verse.', 'Eski bir şarkı. Son kıtası dışında herkes biliyor.']],
  raven:[['Raven', 'Kuzgun'], ['A raven that wants to be paid.', 'Karşılığını isteyen bir kuzgun.']],
  luck:[['Luck', 'Şans'], ['Plain luck, but only once.', 'Düpedüz şans, ama yalnızca bir kez.']],
  sun:[['Sun', 'Güneş'], ['The sun rises, and nobody talks about it.', 'Güneş doğuyor ve kimse bundan söz etmiyor.']],
  moon:[['Moon', 'Ay'], ['The night does not want to end.', 'Gece bitmek bilmiyor.']],
  feast:[['Feast', 'Şölen'], ['With a feast, and one empty chair.', 'Bir şölenle ve boş kalan bir sandalyeyle.']],
  stone:[['Stone', 'Taş'], ['With a name on a stone. It is the wrong one.', 'Taşa kazınmış bir adla. Üstelik yanlış adla.']],
  turn:[['Reversed', 'Tersi'], ['It was the other way round all along.', 'Meğer başından beri her şey tersiymiş.']],
  ask:[['Open', 'Açık'], ['Only the players can say that.', 'Bunu yalnızca oyuncular bilebilir.']]
};
/* the six dice in the order in which a story needs them: [name, the question on the card, its pictures, a colour of its own] */
const SD_DIE = [['Who?', 'Who is it about?', ['witch', 'king', 'goblin', 'knight', 'hermit', 'thief'], '#b3242a'], ['Where?', 'Where does it happen?', ['tower', 'forest', 'ship', 'cave', 'tavern', 'bridge'], '#7a4a2a'], ['What for?', 'What do they want?', ['egg', 'letter', 'ring', 'map', 'book', 'potion'], '#2f7d3a'], ['Trouble', 'What goes wrong?', ['fire', 'storm', 'mask', 'glass', 'eye', 'lock'], '#1d1d1f'], ['Help', 'Who or what helps?', ['dog', 'lantern', 'ladder', 'lute', 'raven', 'luck'], '#8c8c8c'], ['The end', 'How does it end?', ['sun', 'moon', 'feast', 'stone', 'turn', 'ask'], '#e6b833']];
const SD_N = 13, SD_A = [12, 16, 20, 25];
DC.pic = SD_N;
/* rows of a drawing in the middle of a side: on(sign) says how deep */
function sdRows(rows, on, n = SD_N) { const w = Math.max(...rows.map(r => r.length)), h = rows.length, x0 = (n - w) >> 1, y0 = (n - h) >> 1, c = new Uint8Array(n * n); rows.forEach((r, y) => [...r].forEach((v, x) => { const q = on(v); if (q && x0 + x >= 0 && y0 + y >= 0 && x0 + x < n && y0 + y < n) c[(y0 + y) * n + x0 + x] = q; })); return [...c].join(''); }
/* a side: {p: s:… a picture of this set, x:… a small picture of the typeface, d: digits of a drawing of one's own, w: a word of one's own} */
const sdBits = f => f.d ? f.d : f.p.startsWith('x:') ? sdRows((PXP[f.p.slice(2)] || PXP.heart)[2].split(':')[1].split('/'), v => v === '1' ? 2 : 0) : sdRows((SD_ART[f.p.slice(2)] || SD_ART.ask).split('/'), v => v === '#' ? 2 : v === '+' ? 1 : 0);
const sdStart = () => SD_DIE.map(q => q[2].map(k => ({p:'s:' + k})));
/* its word, and what it says when it lies on top */
const sdWord = (f, lang = LANG) => { const i = lang === 'tr' ? 1 : 0; return f.w || (f.d ? '' : f.p.startsWith('x:') ? (s => s.charAt(0).toLocaleUpperCase(lang) + s.slice(1))((PXP[f.p.slice(2)] || PXP.heart)[i]) : (SD_WORD[f.p.slice(2)] || SD_WORD.ask)[0][i]); }, sdLine = (f, lang = LANG) => f.w || f.d || f.p.startsWith('x:') ? sdWord(f, lang) : (SD_WORD[f.p.slice(2)] || SD_WORD.ask)[1][lang === 'tr' ? 1 : 0];
/* a small drawing out of My minis as a side: up to 13 pixels as it is, larger ones as the head of a mini. Black is cut deep, other dark colours half as deep */
function sdDraw(d) { const b = bbox(d.f, d.W, d.H); if (!b) return ''; if (b.w > SD_N || b.h > SD_N) return dcHead(d); const rows = []; for (let y = 0; y < b.h; y++) { let r = ''; for (let x = 0; x < b.w; x++) { const c = d.f[(b.y + y) * d.W + b.x + x], l = c ? lum(d.pal[(c === RAISED ? 1 : c) - 1] || '#000000') : 1; r += l < 0.045 ? '2' : l < 0.22 ? '1' : '0'; } rows.push(r); } return sdRows(rows, v => +v); }
/* a die as a document. Its drawing shows side 1, only so that one can tell the dice apart in lists: what is printed stands in moB */
function sdDoc(faces, o = {}) {
  const hex = (o.hex || '#b3242a').toLowerCase(), l = faces.map(sdBits), n = Math.round(Math.sqrt(l[0].length)), W = n + 2, f = new Uint8Array(W * W).fill(1), to = lum(hex) < 0.09 ? '#ffffff' : '#000000'; [...l[0]].forEach((q, i) => { if (q !== '0') f[(Math.floor(i / n) + 1) * W + i % n + 1] = q === '2' ? 2 : 3; });
  return {id:null, name:o.name || T('Story die'), W, H:W, cls:'medium', pal:[hex, mixHex(hex, to, 0.74).toLowerCase(), mixHex(hex, to, 0.36).toLowerCase()], f, b:null, s:{kind:'dice', moR:'h=' + (o.a || 16) + ';k=pic', moB:l.join('|'), mono:1, monoC:hex}, t:Date.now(), u:Date.now()};
}
const sdRoll = (rnd = Math.random) => Array.from({length:6}, () => 1 + Math.floor(rnd() * 6));
