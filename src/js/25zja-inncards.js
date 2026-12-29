/* ================= the cards of the Ramadan calendar: a strip of paper for every door, folded in the middle. A picture, the number and the date outside in front, a good deed or a riddle behind (25zj-castleui.js has the window) ================= */
const INN_KIND = {both:'Both in turn', deeds:'Good deeds', riddles:'Riddles', own:'My own words'}, INN_CARD = {w:28, h:37};
/* one for every evening, [English, Turkish]. The third is for the young moon, the fifteenth for the full one; the thirtieth belongs to the first morning of the feast, INN_LAST to a year with thirty evenings */
const INN_DEED = [
  ['Set the table together tonight. Everyone brings one thing.', 'Bu akşam sofrayı birlikte kurun. Herkes bir şey getirsin.'],
  ['Take a plate of food to a neighbour.', 'Bir komşuna bir tabak yemek götür.'],
  ['Look for the thin moon in the west, just after sunset, and draw it.', 'Güneş battıktan hemen sonra batıda incecik ayı ara ve resmini çiz.'],
  ['Call someone you have not talked to for a long time.', 'Uzun zamandır konuşmadığın birini ara.'],
  ['Put out fresh water for the cats and the birds.', 'Kedilerle kuşlar için dışarıya taze su koy.'],
  ['Wash the dishes before anybody asks.', 'Kimse söylemeden bulaşıkları yıka.'],
  ['Ask the oldest in the family how these evenings used to be.', 'Ailenin en büyüğüne eski akşamları sor.'],
  ['Say thank you to three people today.', 'Bugün üç kişiye teşekkür et.'],
  ['Give away a toy or a book that will make someone happy.', 'Birini sevindirecek bir oyuncağını ya da kitabını ver.'],
  ['Read a story aloud to somebody.', 'Birine yüksek sesle bir hikâye oku.'],
  ['Draw a picture and give it away.', 'Bir resim çiz ve birine hediye et.'],
  ['Help somebody who carries something heavy.', 'Ağır bir şey taşıyan birine yardım et.'],
  ['Cook something together that none of you has ever made.', 'Daha önce hiçbirinizin yapmadığı bir yemeği birlikte yapın.'],
  ['Let others go first all day long.', 'Bugün sırayı hep başkalarına ver.'],
  ['Half way! The moon is full tonight. Go out and look at it.', 'Yarısı bitti! Bu gece dolunay var. Çıkıp birlikte bakın.'],
  ['Leave a kind note where someone will find it.', 'Birinin bulacağı bir yere güzel bir not bırak.'],
  ['Take bread or fruit to someone who lives alone.', 'Yalnız yaşayan birine ekmek ya da meyve götür.'],
  ['Turn off every screen for an hour and play a game.', 'Bir saat bütün ekranları kapatın ve birlikte oyun oynayın.'],
  ['Make up with someone you have quarrelled with.', 'Küstüğün biriyle barış.'],
  ['Learn the name of a neighbour you do not know yet.', 'Adını bilmediğin bir komşunun adını öğren.'],
  ['Put a part of your pocket money aside for someone who needs it.', 'Harçlığının bir kısmını ihtiyacı olan biri için ayır.'],
  ['Pick up the litter in one corner of your street.', 'Sokağının bir köşesindeki çöpleri topla.'],
  ['Ask someone how they are, and listen to the whole answer.', 'Birine nasıl olduğunu sor ve cevabını sonuna kadar dinle.'],
  ['Sow a seed today. It will say hello at the feast.', 'Bugün bir tohum ek. Bayramda sana merhaba der.'],
  ['Thank someone who has to work tonight while others eat.', 'Herkes sofradayken çalışan birine teşekkür et.'],
  ['Write down three things that made you happy this month.', 'Bu ay seni mutlu eden üç şeyi yaz.'],
  ['Write a holiday card to somebody who lives far away.', 'Uzakta yaşayan birine bayram kartı yaz.'],
  ['Learn from somebody how to make a sweet.', 'Birinden bir tatlının nasıl yapıldığını öğren.'],
  ['Visitors will come soon. Tidy your room and put the sweets ready.', 'Yakında misafir gelecek. Odanı topla, şekerleri hazırla.'],
  ['Happy feast! Share your sweets today.', 'İyi bayramlar! Bugün şekerlerini paylaş.']
], INN_LAST = ['The last evening. Tell the others which door you liked best.', 'Son akşam. En çok hangi kapıyı sevdiğini anlat.'];
/* [English, Turkish, the answer in English, in Turkish]. The answer is on the card of the next day */
const INN_RIDDLE = [
  ['It has teeth, but it never bites.', 'Dişleri var, ama ısırmaz.', 'a comb', 'tarak'],
  ['The more you take out of it, the bigger it gets.', 'İçinden aldıkça büyür.', 'a hole', 'çukur'],
  ['It follows you all day and is gone in the dark.', 'Bütün gün peşinden gelir, karanlıkta kaybolur.', 'your shadow', 'gölgen'],
  ['It has a back and four legs, but it never walks.', 'Dört ayağı, bir sırtı var, ama yürüyemez.', 'a chair', 'sandalye'],
  ['The more it dries, the wetter it gets.', 'Kuruladıkça ıslanır.', 'a towel', 'havlu'],
  ['It is full of holes, and still it holds water.', 'Her yeri delik, yine de su tutar.', 'a sponge', 'sünger'],
  ['It has a neck, but no head.', 'Boynu var, başı yok.', 'a bottle', 'şişe'],
  ['It has no mouth, and answers in every language.', 'Ağzı yok, ama her dilde cevap verir.', 'the echo', 'yankı'],
  ['It goes up and it goes down, and never leaves its place.', 'Hem çıkar hem iner, yerinden hiç kıpırdamaz.', 'the stairs', 'merdiven'],
  ['It has many leaves and is not a tree.', 'Yaprakları var, ama ağaç değil.', 'a book', 'kitap'],
  ['You catch it, although you never ran after it.', 'Peşinden koşmazsın, yine de kaparsın.', 'a cold', 'nezle'],
  ['It has one eye and sees nothing.', 'Tek gözü var, hiçbir şey görmez.', 'a needle', 'iğne'],
  ['It belongs to you, and the others use it more than you do.', 'Senindir, ama başkaları senden çok kullanır.', 'your name', 'adın'],
  ['It comes from the sea, sits on every table, and is lost in water.', 'Denizden gelir, her sofraya oturur, suda kaybolur.', 'salt', 'tuz'],
  ['It is lighter than a feather, and nobody can hold it for an hour.', 'Tüyden hafiftir, ama kimse bir saat tutamaz.', 'your breath', 'nefes'],
  ['It has a bed and never sleeps. It has a mouth and never eats.', 'Yatağı var, uyumaz. Ağzı var, yemez.', 'a river', 'nehir'],
  ['Say its name, and it is gone.', 'Adını söylediğin anda yok olur.', 'silence', 'sessizlik'],
  ['It has towns without houses and rivers without water.', 'Şehirleri var, evi yok. Nehirleri var, suyu yok.', 'a map', 'harita'],
  ['You buy one at the market and have hundreds at home.', 'Çarşıdan aldım bir tane, eve geldim bin tane.', 'a pomegranate', 'nar'],
  ['Every month it grows, gets smaller, and begins anew.', 'Her ay büyür, küçülür ve yeniden başlar.', 'the moon', 'ay'],
  ['You have to break it before you can use it.', 'Kullanmak için önce kırman gerekir.', 'an egg', 'yumurta'],
  ['Wherever it goes, its house goes with it.', 'Nereye giderse gitsin, evi sırtındadır.', 'a snail', 'salyangoz'],
  ['It has a tongue and never speaks, and you walk on it.', 'Dili var, konuşmaz. Bütün gün üstüne basarsın.', 'a shoe', 'ayakkabı'],
  ['It is tall when it is young and short when it is old.', 'Gençken uzundur, yaşlanınca kısalır.', 'a candle', 'mum'],
  ['Everybody goes through it, and it stays where it is.', 'Herkes içinden geçer, o yerinde durur.', 'a door', 'kapı'],
  ['Two sisters live side by side and never see each other.', 'İki kardeş yan yana oturur, birbirini hiç görmez.', 'your eyes', 'gözlerin'],
  ['When you need it, you throw it away. When you do not, you pull it in.', 'Lazım olunca atarsın, işi bitince çekersin.', 'an anchor', 'gemi çapası'],
  ['It has black and white teeth, and sings when you touch them.', 'Siyah beyaz dişleri var. Dokununca şarkı söyler.', 'a piano', 'piyano'],
  ['It always comes, and it is never here.', 'Hep gelir, ama hiç burada olmaz.', 'tomorrow', 'yarın']
];
const innTr = () => (CAI.lang || LANG) === 'tr' ? 1 : 0, innKindOf = d => CAI.cards === 'own' || d < 1 ? '' : d < 30 && (CAI.cards === 'riddles' || CAI.cards === 'both' && d % 2 === 0) ? 'riddle' : 'deed';
/* the words of a day's card, and the answer to the riddle of the day before. given: without what somebody has written there */
function innText(d, given) {
  const i = innTr(), k = innKindOf(d), own = CAI.say[d], e = innSpan(CAI.year), p = d - 1, t = !given && own !== undefined ? own : k === 'riddle' ? INN_RIDDLE[d - 1][i] : k ? d === 30 && !(e && e.n === 29) ? INN_LAST[i] : INN_DEED[d - 1][i] : ''; return {t, a:innKindOf(p) === 'riddle' && CAI.say[p] === undefined ? INN_RIDDLE[p - 1][2 + i] : ''};
}
/* the date of a day, or nothing when it is only reckoned */
const innDate = (d, tr = LANG === 'tr', year = CAI.year) => { const e = innSpan(year); return !e || e.ap || d < 1 ? '' : new Date(sePlus(e.a, d - 1)).toLocaleDateString(tr ? 'tr-TR' : 'en-GB', {day:'numeric', month:'long'}); }, innDayName = d => [T('Day {0}', d), innDate(d)].filter(Boolean).join(' · ');
const innDates = e => T('Ramadan {0}: {1} to {2}, {3} evenings.', e.y, seFmt(e.a, {day:'numeric', month:'long'}), seFmt(sePlus(e.z, -1), {day:'numeric', month:'long'}), e.n) + (e.n === 29 ? ' ' + T('Door 30 is for the first morning of the feast.') : '') + (e.ap ? ' ' + T('The dates are only reckoned.') : '');
/* ---- drawing, in mm. A side begins at 0, 0 ---- */
const innHue = k => CAI.cols[k] || INN_COL[k], innPx = (x, rows, X, Y, s, col) => { x.fillStyle = col; rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') x.fillRect(X + i * s, Y + j * s, s + 0.07, s + 0.07); })); }, INN_STAR = ['..#..', '.###.', '#####', '.###.', '..#..'];
function innSide(x) { const {w, h} = INN_CARD; x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.strokeStyle = innHue('e'); x.lineWidth = 0.6; cdRR(x, 1.5, 1.5, w - 3, h - 3, 1.6); x.stroke(); x.strokeStyle = innHue('y'); x.lineWidth = 0.3; cdRR(x, 2.4, 2.4, w - 4.8, h - 4.8, 1); x.stroke(); x.textBaseline = 'alphabetic'; x.textAlign = 'center'; }
function innFrontSide(x, d) {
  const m = INN_CARD.w / 2, r = 7.6, top = 4.7, sp = 11.4, bot = 20.4, arch = e => { x.beginPath(); x.moveTo(m - r - e, bot + e * 0.6); x.lineTo(m - r - e, sp); x.bezierCurveTo(m - r - e, sp - 4.4, m - 3, top + 1.4 - e, m, top - e * 1.15); x.bezierCurveTo(m + 3, top + 1.4 - e, m + r + e, sp - 4.4, m + r + e, sp); x.lineTo(m + r + e, bot + e * 0.6); x.closePath(); }; innSide(x); x.fillStyle = innHue('e'); arch(0.9); x.fill(); x.fillStyle = innHue('y'); arch(0); x.fill();
  const days = CAI.b === CA.b ? caDays() : null, rows = d ? innPic(days ? INN_AT[days[d - 1]] : null, d, CAI, d) : INN_PIC.star, s = 1.2, n = rows.reduce((q, l, i) => /#/.test(l) ? i : q, 0) + 1; innPx(x, rows, m - 4.5 * s, bot - 1 - n * s, s, '#1d1310'); if (!d) return; const l = innDate(d, innTr() === 1); x.fillStyle = '#1d1310'; cdFont(x, l ? 10 : 11.5, 'd'); x.fillText(String(d), m, l ? 29.4 : 31.2); if (l) { x.fillStyle = '#6b5645'; const [t] = cdFit(x, l, INN_CARD.w - 7, 3, 'b', 600); x.fillText(t, m, 33.2); }
}
function innBackSide(x, d) {
  const {w, h} = INN_CARD, m = w / 2; innSide(x); innPx(x, INN_STAR, m - 1.375, 3.9, 0.55, innHue('y')); const {t, a} = d ? innText(d) : {t:'', a:''}, y0 = 7.6, y1 = a ? h - 11.2 : h - 4;
  if (t) { let mm = 3.8, l = []; for (; mm > 2.3; mm -= 0.1) { cdFont(x, mm, 'b', 600); l = scWrap(x, t, w - 7, 99); if (l.length * mm * 1.13 <= y1 - y0 && l.every(s => !s.includes('…') || t.includes('…'))) break; } x.fillStyle = '#1d1310'; const H = l.length * mm * 1.13, y = y0 + (y1 - y0 - H) / 2 + mm * 0.86; l.forEach((s, i) => x.fillText(s, m, y + i * mm * 1.13)); }
  else { x.strokeStyle = '#c9beaa'; x.lineWidth = 0.18; for (let y = y0 + 4.6; y <= y1 - 1; y += 5) { x.beginPath(); x.moveTo(4.6, y); x.lineTo(w - 4.6, y); x.stroke(); } }
  if (a) { x.strokeStyle = innHue('y'); x.lineWidth = 0.3; x.beginPath(); x.moveTo(6, h - 10.4); x.lineTo(w - 6, h - 10.4); x.stroke(); x.fillStyle = '#6b5645'; cdFont(x, 2.5, 'b', 500); x.fillText(innTr() ? 'Dünkü cevap:' : 'Yesterday’s answer:', m, h - 7.6); x.fillStyle = '#1d1310'; const [s] = cdFit(x, a, w - 7, 3.2, 'b', 700); x.fillText(s, m, h - 4.2); }
}
/* both sides next to each other, for the window */
function innCardShow(cv, d) { const x = cv.getContext('2d'), {w, h} = INN_CARD, W = cv.width, H = cv.height, k = Math.min(W / (2 * w + 9), H / (h + 6)), y = (H / k - h) / 2; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); const face = () => { [innFrontSide, innBackSide].forEach((f, i) => { x.save(); x.scale(k, k); x.translate(W / k / 2 + (i ? 1.5 : -1.5 - w), y); x.save(); x.shadowColor = 'rgba(20,12,8,.35)'; x.shadowBlur = 2.2 * k; x.shadowOffsetY = 0.7 * k; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.restore(); f(x, d); x.restore(); }); }; face(); if (!innCardShow.fonts) { innCardShow.fonts = 1; cpsFonts().then(() => { if (CA.tab === 'cards' && CA.win) innCardShow(cv, CA.day); }); } }
/* the pages: strips edge to edge, so that one cut serves two of them. What is left over on the last page stays empty, for words of your own */
const innCardPages = () => { const [, W, H] = CD_PAPER[CD.paper], cols = Math.floor((W - 14) / INN_CARD.w), rows = Math.floor((H - 28) / (2 * INN_CARD.h)), n = cols * rows, N = Math.ceil(30 / n), out = []; for (let p = 0; p < N; p++) out.push({W, H, cols, rows, p:p + 1, N, l:Array.from({length:n}, (_, i) => p * n + i < 30 ? p * n + i + 1 : 0)}); return out; };
function innCardPaint(cv, p, px) {
  const {W, H, cols, rows} = p, {w, h} = INN_CARD, i = innTr(); cv.width = Math.round(W * px); cv.height = Math.round(H * px); const x = cv.getContext('2d'); x.scale(px, px); x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); const X0 = (W - cols * w) / 2, Y0 = 19; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; cdMark(x, X0, 5.5, 10, '#1d1310'); x.fillStyle = '#1d1310'; cdFont(x, 6.4, 'd'); x.fillText((i ? 'Ramazan takvimi ' : 'Ramadan calendar ') + CAI.year + (p.N > 1 ? `  ·  ${p.p} / ${p.N}` : ''), X0 + 13, 11); x.fillStyle = '#5f5850'; const [t] = cdFit(x, i ? 'Çizgilerden kes, her şeridi resim dışta kalacak şekilde ortadan katla ve kapısının arkasına koy.' : 'Cut along the lines, fold every strip in the middle with the picture outside, and put it behind its door.', cols * w - 13, 3.5, 'b', 500); x.fillText(t, X0 + 13, 15.6);
  p.l.forEach((d, q) => { const X = X0 + q % cols * w, Y = Y0 + Math.floor(q / cols) * 2 * h; x.save(); x.translate(X + w, Y + h); x.rotate(Math.PI); innBackSide(x, d); x.restore(); x.save(); x.translate(X, Y + h); innFrontSide(x, d); x.restore(); });
  x.strokeStyle = '#8f877a'; x.lineWidth = 0.15; x.setLineDash([]); for (let c = 0; c <= cols; c++) { x.beginPath(); x.moveTo(X0 + c * w, Y0 - 1.6); x.lineTo(X0 + c * w, Y0 + rows * 2 * h + 1.6); x.stroke(); } for (let r = 0; r <= rows; r++) { x.beginPath(); x.moveTo(X0 - 1.6, Y0 + r * 2 * h); x.lineTo(X0 + cols * w + 1.6, Y0 + r * 2 * h); x.stroke(); } x.setLineDash([1.2, 1.2]); for (let r = 0; r < rows; r++) { const y = Y0 + (2 * r + 1) * h; x.beginPath(); x.moveTo(X0 - 1.6, y); x.lineTo(X0 + cols * w + 1.6, y); x.stroke(); } x.setLineDash([]); x.fillStyle = '#5f5850'; cdFont(x, 2.8, 'd'); x.textAlign = 'right'; x.fillText('BERKAYMAKES', X0 + cols * w, H - 4);
}
