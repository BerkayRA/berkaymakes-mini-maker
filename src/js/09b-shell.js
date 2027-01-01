/* ================= the app frame: views, layouts, dialogs, search, settings ================= */
const root = document.documentElement;
const form = () => root.classList.contains('f-phone') ? 'phone' : root.classList.contains('f-pad') ? 'pad' : 'desk';
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches, HASTOUCH = matchMedia('(any-pointer: coarse)').matches;
let lastPT = FINE ? 'mouse' : 'touch'; addEventListener('pointerdown', e => { lastPT = e.pointerType || lastPT; }, true);
const vib = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

/* ---- toasts and questions ---- */
function toast(t, o = {}) {
  const el = document.createElement('div'); el.className = 'toast'; const s = document.createElement('span'); s.textContent = t; el.append(s);
  const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 260); };
  if (o.action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.label; b.onclick = () => { kill(); o.action(); }; el.append(b); }
  if (o.sticky) { const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', T('Close')); x.onclick = kill; el.append(x); }
  if (o.id) { const old = $('toasts').querySelector(`[data-id="${o.id}"]`); if (old) old.remove(); el.dataset.id = o.id; }
  $('toasts').append(el); while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  if (!o.sticky) setTimeout(kill, Math.max(o.action ? 6000 : 2200, Math.min(9000, 900 + String(t).length * 60))); return kill; /* a long note stays long enough to be read */
}
/* ask({title, text, ok, cancel, danger, field, value, body, more}) resolves to true/false, to 'more' for the third button, or the typed text when there is a field */
function ask(o) {
  return new Promise(res => { const box = $('askBox'); box.innerHTML = '';
    const h = document.createElement('h2'); h.textContent = o.title; box.append(h);
    if (o.text) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = o.text; box.append(p); }
    let inp = null; if (o.field !== undefined) { inp = document.createElement('input'); inp.type = 'text'; inp.placeholder = o.field; inp.value = o.value || ''; inp.setAttribute('aria-label', o.field); inp.maxLength = 60; box.append(inp); }
    if (o.body) box.append(o.body);
    const r = document.createElement('div'); r.className = 'row act';
    const no = document.createElement('button'); no.type = 'button'; no.textContent = o.cancel || T('Cancel'); const yes = document.createElement('button'); yes.type = 'button'; yes.className = o.danger ? 'primary danger-b' : 'primary'; yes.textContent = o.ok || T('OK');
    if (!o.only) r.append(no); if (o.more) { const m = document.createElement('button'); m.type = 'button'; m.textContent = o.more; m.onclick = () => done('more'); r.append(m); } r.append(yes); box.append(r);
    const done = v => { $('ask').hidden = true; removeEventListener('keydown', key, true); box.innerHTML = ''; res(v); };
    const key = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); done(inp ? null : false); } else if (e.key === 'Enter' && (inp ? document.activeElement === inp : e.target === yes)) { e.preventDefault(); e.stopImmediatePropagation(); done(inp ? inp.value.trim() : true); } };
    no.onclick = () => done(inp ? null : false); yes.onclick = () => done(inp ? inp.value.trim() : true); $('ask').onclick = e => { if (e.target === $('ask')) done(inp ? null : false); };
    addEventListener('keydown', key, true); $('ask').hidden = false; setTimeout(() => { (inp || yes).focus(); if (inp) inp.select(); }, 30); });
}

/* a larger dialog with a body that scrolls: {v, body, note, row, close}; Escape, the cross and a click outside close it */
function dlg$(o) {
  const v = document.createElement('div'); v.className = 'veil'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', o.title); const was = document.activeElement;
  v.innerHTML = `<div class="dlg full ${o.cls || ''}"><div class="row nowrap"><h2 class="grow">${esc(o.title)}</h2><button type="button" class="ghost icon" data-x aria-label="${esc(T('Close'))}">${ic('x')}</button></div><div class="dbody scroll"></div><div class="row act"><span class="note grow" data-n></span></div></div>`;
  const row = v.querySelector('.act'), close = () => { if (!v.isConnected) return; const a = document.activeElement; if (a && v.contains(a) && a.blur) a.blur(); if (!v.isConnected) return; removeEventListener('keydown', key, true); v.remove(); if (o.onClose) o.onClose(); try { was.focus({preventScroll:true}); } catch (e) {} }, top = () => { const l = [...document.querySelectorAll('.veil:not([hidden])')]; return !['ask', 'lock', 'cmd'].some(id => !$(id).hidden) && l[l.length - 1] === v; }, key = e => { if (e.key === 'Escape' && top()) { e.stopImmediatePropagation(); close(); } };
  v.addEventListener('click', e => { if (e.target === v || e.target.closest('[data-x]')) close(); }); addEventListener('keydown', key, true); document.body.append(v);
  const d = {v, body:v.querySelector('.dbody'), note:v.querySelector('[data-n]'), row, close, btn(label, icon, run, cls = '') { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = (icon ? ic(icon) : '') + `<span>${esc(T(label))}</span>`; b.onclick = run; row.append(b); return b; }}; return d;
}

/* ---- moving a control to another place and back (one set of controls serves every layout) ---- */
const HOMES = new Map();
function moveTo(el, to, before) { if (!el) return; if (!HOMES.has(el)) { const m = document.createComment(''); el.before(m); HOMES.set(el, {m, only:el.classList.contains('deskonly')}); } el.classList.remove('deskonly'); if (before) to.insertBefore(el, before); else to.append(el); }
function moveHome(el) { const h = el && HOMES.get(el); if (!h) return; h.m.after(el); el.classList.toggle('deskonly', h.only); }

/* ---- views ---- */
const VIEWS = {home:'viewHome', draw:'tabEditor', mini:'tabMini', gallery:'viewGallery', settings:'viewSettings'};
const onShow = {}, onHide = {};
let VIEW = null;
function go(v, quiet) {
  if (!VIEWS[v]) v = 'home'; hideTip(); closeSheet(true); const was = VIEW;
  if (was === v) { if (onShow[v]) onShow[v](false); return; }
  if (was && onHide[was]) onHide[was]();
  VIEW = v; for (const [k, id] of Object.entries(VIEWS)) { const el = $(id); if (el) el.hidden = k !== v; }
  document.querySelectorAll('#rail [data-go], #tabbar [data-go]').forEach(b => { if (b.dataset.go === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const inBar = document.querySelector(`#tabbar [data-go="${v}"]`); if (inBar) $('tabMore').removeAttribute('aria-current'); else $('tabMore').setAttribute('aria-current', 'page');
  lsSet('forge-view', v); if (!quiet) { const n = was ? bhOpen() : 0; if (!was || !bhPush(n, '#' + v)) try { history.replaceState({bm:n, v}, '', '#' + v); } catch (e) {} } else if (BKH.on && (!history.state || !history.state.v)) try { history.replaceState({bm:bhAt(), v}, ''); } catch (e) {}
  document.title = (v === 'home' ? '' : T({draw:'Draw', mini:'Mini Maker', gallery:'Gallery', settings:'Settings'}[v] || VIEW_NAMES[v] || v) + ' · ') + 'BerkayMakes Forge';
  placeView(); if (onShow[v]) onShow[v](true); fitBars();
}
const VIEW_NAMES = {};
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b || e.metaKey || e.ctrlKey) return; e.preventDefault(); go(b.dataset.go); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (VIEWS[h]) go(h, true); else if (h === 'editor') go('draw', true); else openHash(h); });
/* the 3D preview lives in the Mini Maker, and moves next to the drawing while you draw */
function placeView() {
  const v = $('view'), live = VIEW === 'draw' && (form() !== 'phone' || SHEET.kind === 'draw') && $('pLive').open, to = live ? $('liveBox') : $('stageHome');
  if (v.parentElement !== to) to.append(v); v.classList.toggle('small', live);
  if (live) syncMini(); requestAnimationFrame(() => { try { draw3(); } catch (e) {} });
}
$('pLive').addEventListener('toggle', () => placeView());

/* ---- layouts: computer, iPad upright, phone ---- */
const phoneMoves = [];                              // [element, target, before] pairs filled in by each view
let FORM = null;
/* the bar of a phone has room for one short word in the name field of the Pixel Editor */
const barName = () => { $('edName').placeholder = T(FORM === 'f-phone' ? 'Name' : 'Name your drawing'); }; document.addEventListener('forge-form', barName);
function applyForm(first) {
  const f = window.__form(), one = innerWidth < 1400;
  root.classList.toggle('one-dock', one && f === 'f-desk');
  if (f === FORM) { sizeStage(); fitBars(); return; }
  root.classList.remove('f-desk', 'f-pad', 'f-phone'); root.classList.add(f); const phone = f === 'f-phone', was = FORM === 'f-phone'; FORM = f;
  if (phone !== was || first) { if (phone) for (const [el, to] of phoneMoves) moveTo($(el), $(to)); else for (const [el] of phoneMoves) moveHome($(el)); }
  if (!phone) closeSheet(true); if (VIEW) placeView(); sizeStage();
  document.dispatchEvent(new Event('forge-form')); fitBars(); requestAnimationFrame(() => { try { edFit(); edDraw(); draw2(); draw3(); } catch (e) {} });
}
/* a top bar that runs out of room drops the words of its side buttons, one after the other from the right, and keeps the icons */
function fitBars() { for (const b of document.querySelectorAll('.ws:not([hidden]) > .vbar')) { const side = [...b.querySelectorAll('.end>button:not(.primary):not(.icon),.end>.btn')]; b.classList.remove('tight', 'tighter', 'tiny', 'slide'); for (const q of side) q.classList.remove('mute'); const over = () => b.scrollWidth > b.clientWidth + 1; if (over()) for (const q of side.filter(q => q.offsetWidth).reverse()) { q.classList.add('mute'); if (!over()) break; } if (over()) b.classList.add('tight'); if (over()) b.classList.add('tighter'); if (over()) b.classList.add('tiny'); if (over()) b.classList.add('slide');
  /* without its words a button says its name under the mouse */
  const t = b.classList.contains('tight'), y = b.classList.contains('tiny'); for (const x of b.querySelectorAll('.end>button,.end>.btn')) { const s = x.querySelector(':scope>span'); if (!s || !s.textContent.trim()) continue; if (x.dataset.tt === undefined) x.dataset.tt = x.title || ''; x.title = (x.classList.contains('primary') ? y : t || x.classList.contains('mute')) ? s.textContent.trim() : x.dataset.tt; } } }
let mvh = +(lsGet('lmm-m-vh') || 0.42);
function sizeStage() { root.style.setProperty('--mvh', Math.round(Math.max(0.24, Math.min(0.7, mvh)) * Math.max(innerHeight, 480)) + 'px'); }
addEventListener('resize', () => applyForm());

/* ---- bottom sheet (phones) ---- */
const SHEET = {kind:null, y:1, node:null};
const fullH = () => Math.max(220, innerHeight - $('tabbar').offsetHeight - 14);
function placeSheet(y) { const s = $('sheet'); SHEET.y = y; if (y >= 1) { s.style.transform = 'translateY(105%)'; return; } s.style.height = Math.round(fullH() * (1 - y)) + 'px'; s.style.transform = 'none'; }
function openSheet(kind, title, node, full) {
  const s = $('sheet'), veil = $('sheetVeil'), was = !!SHEET.kind; SHEET.kind = kind; $('sheetTitle').textContent = title; const body = $('sheetBody');
  if (SHEET.node && SHEET.node !== node) SHEET.node.remove(); SHEET.node = node || null; if (node) body.append(node);
  body.scrollTop = 0; s.classList.add('open'); s.setAttribute('aria-hidden', 'false'); veil.hidden = false;
  if (!was) { s.style.height = Math.round(fullH() * (full ? 1 : 0.62)) + 'px'; }
  requestAnimationFrame(() => { veil.classList.add('on'); placeSheet(full ? 0 : 0.38); }); hideTip(); placeView();
}
function closeSheet(now) {
  if (!SHEET.kind) return; SHEET.kind = null; const s = $('sheet'), veil = $('sheetVeil'); placeSheet(1); veil.classList.remove('on'); s.setAttribute('aria-hidden', 'true');
  const done = () => { if (!SHEET.kind) { s.classList.remove('open'); veil.hidden = true; } }; if (now) done(); else setTimeout(done, 260); if (VIEW) placeView();
}
$('sheetVeil').onclick = () => closeSheet(); $('sheetClose').onclick = () => closeSheet();
{ const h = $('sheetHandle'), s = $('sheet'); let d = null;
  h.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; try { h.setPointerCapture(e.pointerId); } catch (er) {} d = {y:e.clientY, y0:SHEET.y, h:fullH(), last:e.clientY, lt:performance.now(), v:0}; s.classList.add('drag'); });
  h.addEventListener('pointermove', e => { if (!d) return; const now = performance.now(); d.v = (e.clientY - d.last) / Math.max(1, now - d.lt); d.last = e.clientY; d.lt = now; placeSheet(Math.max(0, Math.min(0.92, d.y0 + (e.clientY - d.y) / d.h))); });
  const up = () => { if (!d) return; s.classList.remove('drag'); const v = d.v, y = SHEET.y; d = null; if (v > 0.6 || y > 0.72) closeSheet(); else placeSheet(v < -0.6 || y < 0.2 ? 0 : 0.38); };
  h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  const b = $('sheetBody'); let t = null;           // swiping down on content that is scrolled to the top closes it too
  b.addEventListener('touchstart', e => { t = b.scrollTop <= 0 && e.touches.length === 1 && !e.target.closest('canvas,input[type=range]') ? {y:e.touches[0].clientY, x:e.touches[0].clientX} : null; }, {passive:true});
  b.addEventListener('touchend', e => { if (!t) return; const q = e.changedTouches[0]; if (q.clientY - t.y > 90 && Math.abs(q.clientX - t.x) < 60 && b.scrollTop <= 0) closeSheet(); t = null; }, {passive:true}); }
$('tabMore').onclick = () => { const w = document.createElement('div'); w.className = 'moremenu'; const f = document.createElement('button'); f.type = 'button'; f.className = 'findbar'; f.innerHTML = ic('search') + `<span>${esc(T('Find a tool, an action or a mini'))}</span>`; f.onclick = () => { closeSheet(true); cmdOpen(); }; w.append(f);
  for (const t of TOOLS.filter(t => !['home', 'draw', 'mini', 'gallery'].includes(t.go)).concat([{go:'settings', icon:'settings', n:'Settings', d:'Language, theme, offline copy, passwords and backup'}])) {
    const a = document.createElement('a'); if (t.href) a.href = t.href; else { a.href = '#' + t.go; a.dataset.go = t.go; } a.innerHTML = ic(t.icon) + `<b>${esc(T(t.n))}</b><span>${esc(T(t.d))}</span>`; w.append(a); }
  openSheet('more', T('More'), w); };

const hop = u => { if (SOLO && /^https:/.test(u)) window.open(u, '_blank', 'noopener'); else location.href = u; };
/* ---- the tools, shown on Home, in the phone menu and in search ---- */
const TOOLS = [
  {go:'draw', icon:'draw', n:'Pixel Editor', d:'Draw the front and the back, with the 3D mini beside you'},
  {go:'mini', icon:'mini', n:'Mini Maker', d:'Size, layers, colours, base and print files'},
  {go:'gallery', icon:'gallery', n:'Gallery', d:'Your minis and the BerkayMakes collections'},
  {go:'archive', href:'archive/', icon:'archive', n:'Archive', d:'Every version of every set, with before and after'},
  {go:'box', href:'box/', icon:'box', n:'Box Maker', d:'Carry boxes with slots for minis and bases'}];

/* ---- search everything (Ctrl or Cmd + K) ---- */
const ACTIONS = [];                                  // {n, k, g, icon, run, when}
const act$ = (g, n, icon, run, k, when) => ACTIONS.push({g, n, icon, run, k, when});
let cmdSel = 0, cmdItems = [];
function cmdOpen() { hideTip(); $('cmd').hidden = false; $('cmdQ').value = ''; $('cmdQ').focus(); cmdList(); }
function cmdClose() { $('cmd').hidden = true; }
/* other words people type for a tool, in both languages */
const CMD_ALSO = {'Minis in other shops: what you left there, the count, what they owe you':'consignment game cafe café shop resell delivery note settlement commission share konsinye oyun kafe dükkan bayi teslim sayım komisyon pay alacak', 'What to pack for the next fair: goods, bags, change, signs, to tick off':'packing list checklist fair con market load car take along change float bags signs tape tablet paketleme liste kontrol listesi fuar pazar bozuk para poşet yükle hazırlık çanta valiz', 'Monster of the month: a club by post, with twelve months planned ahead':'subscription club members monthly box membership post mail abone abonelik kulüp üye üyelik aylık kutu posta canavar', 'Leaflet for the parcel: building steps, care, safety line and your name':'leaflet manual instructions fold parcel insert booklet care safety warning qr code kılavuz kullanma talimat yapım adımları broşür katla paket bakım güvenlik uyarı prospektüs', 'Treasure hunt: riddles for your hiding places, a map in pieces and a plan':'scavenger hunt riddle clue secret code cipher birthday game children map pirate hide find easter hazine avı define bilmece ipucu şifre harita saklambaç çocuk doğum günü sakla bul korsan bayram', 'Play mangala, nine men’s morris or draughts on the screen':'game play computer opponent friend mancala checkers dama mangala dokuz taş oyna ekranda bilgisayara karşı arkadaş oyun mola', 'Puzzle chest: three dials, and it opens only with your word':'treasure box lock combination code word secret mimic escape room hunt clue riddle letters sandık hazine kilit şifre kelime gizli kutu bilmece ipucu kaçış', 'Let customers choose through a link: the word, the houses, the name':'made to order custom personal personalised configurator customer link whatsapp name word sipariş müşteri kişiye özel isim bağlantı link kelime seçsin ısmarlama', 'Your own house for the pixel village, from a photo':'photo facade front shop store home street building sign name gift customer cafe bakery restaurant fotoğraf cephe ön yüz dükkân dükkan mağaza ev bina tabela isim hediye müşteri kafe fırın lokanta köy', 'Pixel village: small houses with a light behind the windows':'christmas winter ramadan house houses street tea light candle led lantern mosque mahya snow cottage bakery ev evler köy sokak ramazan kış yılbaşı mum ışık tealight cami fener kar mahalle', 'Shadow theatre: a small stage, and your minis on sticks':'karagöz hacivat gölge oyunu tiyatro kukla perde sahne puppet show stage curtain light phone çubuk ışık oyun write your own play script story lines booklet drama actor school kendi oyununu yaz senaryo piyes replik rol hikâye kitapçık okul', 'Painting afternoon: minis to paint, cards, a list of paints and certificates':'workshop event class school cafe paint night brush certificate poster boyama etkinlik atölye okul kafe sınıf sertifika afiş boya fırça', 'Old board games: mangala, nine men’s morris and draughts':'mancala mangala morris mill merels checkers draughts dama dokuz taş dokuztaş üç taş taş kuyu hazine oyun tahta board game eski oyunlar türk', 'Reward road: a child’s mini walks to the treasure on the fridge':'chore chart reward sticker children kids habit magnet fridge road treasure present ödül yolu çocuk görev ev işi alışkanlık buzdolabı mıknatıs hazine hediye tablo', 'True colours: measure your spools with a photo':'colour color calibrate filament real look photo white balance chips swatch measure match gerçek renk ölç kalibrasyon filament makara fotoğraf beyaz', 'Plate labels: a code for every plate':'label sticker qr code plate printer done finished print log etiket tabla etiketi kare kod baskı bitti yazıcı', 'Scan a plate label: the plate is done':'scan qr label camera done finished booked next plate okut etiket tabla bitti sıradaki kamera', 'Game in a box: a road of tiles, minis as pawns, cards, rules and a box':'board game family play dice pawns road tiles dragon treasure cards rules box print and play kutu oyunu masa oyunu aile oyun zar piyon yol hazine ejderha kart kural kutu', 'Birthday party: a key ring for every guest, invitations, bingo, pages to colour':'birthday kids children guests list of names favour goodie bag invitation bingo crown colouring doğum günü davetiye çocuk misafir parti hediye poşeti taç boyama tombala isim listesi', 'Things for the desk: pen tower, phone holder, book ends, plant signs':'pencil cup pot organiser phone stand dock dragon bookend books plant label garden herb stake kalemlik telefon standı ejderha kitap desteği kitaplık bitki etiketi saksı isimlik fesleğen masaüstü', 'Season calendar: what to print and post for which day':'holiday bayram valentine mother father halloween new year christmas advent 23 april teachers school birthday özel gün takvim yılbaşı anneler babalar sevgililer cadılar öğretmenler okul bayramı ne zaman başlamalı kampanya', 'Stop motion: move a printed mini, take a picture, and it becomes a film':'animation video camera onion skin time lapse reel animasyon film video kamera stop motion kare kare','Letters for the fridge: a name or the whole alphabet as magnets':'abc alphabet animals kids name numbers magnet door alfabe harf hayvan çocuk isim sayı mıknatıs buzdolabı','Let a customer approve this drawing':'proof approval feedback correction review customer link onay müşteri düzeltme geri bildirim prova', 'Drawings out for approval':'proof approval waiting changes customer onay bekleyen müşteri düzeltme','Photos of real prints: cut out, on your backgrounds, with name and price':'photograph camera product picture background remove cut out shop instagram trendyol fotoğraf ürün resmi arka plan sil dekupe kes çekim','Letter writer: your letterhead on A5 or A4':'letter paper kraft stamp thank you note mail customer mektup kağıt kâğıt antetli teşekkür yaz müşteri zarf','Mixed-up minis: heads, bodies and legs that all fit together':'mix match swap head body legs creatures monsters capsule toy exquisite corpse karışık karma kafa gövde bacak değiştir yaratık canavar kapsül oyuncak', 'What failed? Print the bad pieces again':'broken bad reprint spaghetti lost waste again bozuk kırık yeniden bas hata fire','Make a product of it: pictures, words, price, packing list and carton':'sell shop listing trendyol etsy description photos cost carton box parcel desi label ürün mağaza ilan açıklama fiyat koli paket etiket kargo satış', 'Evening falls: a film of the village or of the shadow theatre':'video reel instagram story film night lights village theatre play akşam ışık köy gölge tiyatrosu gece reels', 'Products':'sell shop catalogue ürünler katalog satış fiyat', 'Ramadan calendar: an old inn with 30 doors':'ramadan ramazan takvim takvimi advent countdown doors inn caravanserai kervansaray han kapı iftar bayram eid cards good deeds riddles iyilik bilmece kart şeker hediye', 'Advent castle with 24 doors':'christmas calendar december xmas new year countdown gift doors noel yılbaşı takvim kapı şato kale hediye geri sayım', 'A month of posts: twelve at once, with a calendar':'instagram schedule plan content social media reels caption hashtag gönderi ay takvim plan paylaşım sosyal medya', 'Shopping list: which filament to buy, and by when':'spool order buy refill empty magnets reorder supplies alışveriş liste sipariş satın al makara bitti mıknatıs', 'Rare versions: gold, stone, ghost, glow':'variant special edition golden silver copper ice legendary chase nadir altın gümüş taş hayalet parlayan özel', 'Packing slips for the orders that are ready':'delivery note shipping address invoice label pdf customer irsaliye kargo paket adres teslimat', 'Flip book: a mini that moves on paper':'animation flipbook thumb kineograph pages pdf çevir kitap parmak', 'Wall clock with twelve minis':'time hours dial watch duvar saat kadran zaman', 'Trophy: a mini on a pedestal with a name plate':'award cup prize winner tournament birthday medal kupa ödül turnuva doğum günü şampiyon', 'Pencil toppers, zip pulls and clog buttons':'school kids zipper shoe charm eraser okul kalem fermuar terlik süs', 'Capsule puzzle: one picture in nine capsules':'jigsaw pieces gachapon collect yapboz parça bulmaca', 'Card games: pairs and quartet':'memory match top trumps play deck pdf hafıza eşleştirme kartet koz deste oyun', 'Duel film: two minis fight':'fight battle versus combat reel video instagram dövüş savaş kavga düello film', 'Scene in a frame':'diorama shadow box shadowbox picture light led backdrop background diyorama çerçeve sahne ışık fon', 'You as a mini: hair, clothes, costumes, tools':'person people portrait avatar character family self build costume cosplay kişi insan aile portre kendin karakter kostüm', 'Your pet as a mini: cat, dog, rabbit or bird':'animal photo breed evcil hayvan kedi köpek tavşan kuş', 'Treasure to hold: potion, key, crown, ring, egg and more, flat, of cubes or smooth, each with a card':'loot prop gem gold coin goblet scroll handout hoard ganimet hazine iksir anahtar taç yüzük altın kadeh parşömen', 'A mini with two faces: on its back it is wounded and angry, or empowered':'boss bloodied enraged phase second form back side villain powered up aura wings halo flames lightning runes öfkeli kızgın ikinci yüz patron yaralı güçlenmiş kanat hale alev yıldırım', 'The wide world: a map of hexes with forests, rivers and towns, to print, to play on and on paper':'hex map hexcrawl hexagon overland wilderness travel world map region campaign tiles island forest mountains river road town journey exploration fog of war poster altıgen harita diyar dünya haritası yolculuk keşif orman dağ ırmak ada karo bölge', 'The tavern’s notice board: new quests every week, with pins and planks for the wall':'quest board adventure hook side quest bounty wanted poster job pinboard corkboard görev panosu ilan aranıyor macera kancası yan görev mantar pano han', 'A board for every player: hit points and spell slots on dials, a place for the mini and the inspiration coin':'character sheet player board dashboard hp tracker counter dial spell slot class hit dice death saves karakter kağıdı oyuncu panosu can sayacı büyü yuvası kadran sınıf ilham', 'Coat of arms: shield, colours, an animal and a motto, as a medallion, a magnet, a door sign or a stamp':'heraldry crest blazon family emblem banner badge seal guild house slogan medallion hanedan aile sembol kalkan mühür lonca arma amblem madalyon', 'Two on one base: a couple with their names and a day, or on a cake':'wedding anniversary engagement topper düğün nişan yıl dönümü pasta çift', 'Bouquet: tulips, roses, daisies and lavender of pixels or cubes, in a vase with a card':'flowers valentine mother çiçek sevgililer anneler lale gül papatya', 'Fortunes in the capsules: a line from the seer of the inn for every slip':'cookie note paper gachapon fal kısmet kağıt not', 'A quest for the whole fair: three riddles for every visitor, the answers hang at the stand':'riddle quiz scavenger hunt con convention visitors badge game activity bilmece bulmaca av fuar festival ziyaretçi rozet etkinlik görev', 'Stand that takes orders: a tablet on the table where visitors build themselves':'kiosk ipad fair con stall queue fuar tezgah stant sıra', 'Costs and prices of every product, at the stand and by post':'calculator filament wage profit margin maliyet hesap kâr ücret', 'Shipping day: addresses, boxes, labels and codes':'cargo courier parcel post kargo gönderi adres paket', 'Roll a hero':'character random builder npc kahraman karakter rastgele', 'Auto-outline':'line border contour dış çizgi kontur', 'Let customers build themselves':'person portrait link kişi müşteri', 'Wiggling minis: joined while they print':'flexi articulated fidget print in place segmented oynar eklemli kıvrılan', '3D pieces and kit cards':'furniture props crate throne table mobilya kasa taht', 'Fewer colours':'reduce colors merge join limit spools ams azalt birleştir makara', 'Size up':'bigger larger enlarge scale upscale büyük', 'Light and shadow':'shading shade highlight tones gölgelendirme ışıklandırma', 'Wall shelf':'niche display case cabinet vitrin dolap', 'Pixel mosaic kit':'peg board beads picture boncuk pano', 'Hit point base with a dial':'hp counter health life can sayaç', 'Spell areas: circles, cones, cubes and lines':'template aoe radius effect fire blast şablon alan', 'From across the table: which details can be seen':'distance far readable contrast uzak mesafe', 'Collector’s sheet to tick off':'checklist album liste', 'Coin maker: a mini on one side, your emblem on the other':'token medal loyalty madalya sadakat', 'Pixel dice with numbers, dots or six minis':'d6 roll', 'Dice tower, dice tray, turn order, Dungeon Master’s screen':'dm screen initiative banner emblem inisiyatif perde bayrak amblem', 'Photo to mini':'picture image convert resim görsel', 'Print files':'3mf stl export download plate indir', 'Save a backup':'restore export copy yedek geri yükle', 'Test prints: which fit does your printer need?':'calibration tolerance loose tight tolerans', 'Monster sheets':'stat block card canavar', 'Dark or light theme':'mode night gece', 'Share a picture':'png svg image resim', 'Waste becomes stock':'purge tower prime', 'Chess set from your minis':'board game pawn king oyun', 'A mini as a brick set':'lego studs toy', 'Round a mini into 3D':'sculpt statue figure heykel', 'Weapons to swap':'sword axe staff shield kılıç balta kalkan', 'Print times':'hours minutes duration dakika', 'My corrections':'fix change edit own düzelt', 'Capsule sets':'gachapon vending machine otomat'};
/* without accents and with a plain i, so "isik" finds "Işık" */
const cmdNorm = s => ' ' + String(s).replace(/İ/g, 'i').toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
/* how well something fits what was typed: 0 its name, 1 the start of its name (1.5 in the middle of a word), 2 the words in a row, 3 every word starts a word, 4 other words for it (a little more the longer the word found is than the one typed), 5 letters inside its name, 9 not at all.
   names: the one shown, and the English one */
function cmdFit(w, names, more = '') {
  if (!w.length) return 0; const q = ' ' + w.join(' '), l = names.map(cmdNorm); let f = 9;
  for (const s of l) f = Math.min(f, s === q + ' ' ? 0 : s.startsWith(q + ' ') ? 1 : s.startsWith(q) ? 1.5 : s.includes(q) ? 2 : w.every(x => s.includes(' ' + x)) ? 3 : 9);
  if (f === 9 && more) { const s = l.join('') + cmdNorm(more); if (w.every(x => s.includes(' ' + x))) { const W = s.split(' '); f = 4 + Math.min(0.4, 0.04 * w.reduce((n, x) => n + Math.min(...W.filter(v => v.startsWith(x)).map(v => v.length - x.length)), 0)); } }
  return f === 9 && w.every(x => l[0].includes(x)) ? 5 : f; }
function cmdList() {
  const w = cmdNorm($('cmdQ').value).split(' ').filter(Boolean); let out = []; const put = (f, o) => { if (f < 9) out.push(Object.assign(o, {f})); };
  for (const t of TOOLS) put(cmdFit(w, [T(t.n), t.n], T(t.d) + ' ' + t.d), {g:T('Tools'), n:T(t.n), icon:t.icon, run:() => t.href ? hop(t.href) : go(t.go)});
  const shut = f => async () => { if (await admAsk()) f(); };      // the business side opens with the password (22y-business.js)
  for (const a of ACTIONS) if (!a.when || a.when()) { const no = !LOCK_KEY && ADM_ACT.has(a.n); put(cmdFit(w, [T(a.n), a.n], CMD_ALSO[a.n]), {g:T(a.g), n:T(a.n), icon:no ? 'lock' : a.icon, k:a.k, run:no ? shut(a.run) : a.run}); }
  if (w.length) {
    const seen = new Set(); out = out.filter(o => !seen.has(o.n) && seen.add(o.n));                  // a tool with two places is listed once
    for (const t of HSETS) { const n = cmdNorm(T(t.n)).trimEnd(); if (!out.some(o => cmdNorm(o.n).startsWith(n))) put(cmdFit(w, [T(t.n), t.n], T(t.d) + ' ' + t.d), {g:T('Sets and special things'), n:T(t.n), d:T(t.d), icon:!LOCK_KEY && HS_BIZ.includes(t.n) ? 'lock' : t.icon, run:!LOCK_KEY && HS_BIZ.includes(t.n) ? shut(t.run) : t.run}); }
    const top = (l, n) => l.filter(o => o.f < 8.9).sort((a, b) => a.f - b.f).slice(0, n);
    for (const o of top(docsSorted().map(d => ({f:cmdFit(w, [d.name]), d})), 8)) put(o.f, {g:T('My minis'), n:o.d.name, pic:o.d, run:() => docOpen(o.d)});
    const one = new Set();                                                                          // the same mini in several sets: the first one
    if (GAL.data) for (const o of top(galSearch(splitW($('cmdQ').value)).map(it => ({f:Math.min(5, cmdFit(w, [it.name])) + (/scrapped/i.test(it.m.g || '') ? 1.5 : it.set === 'prime' ? -0.5 : 0), it})), 999).filter(o => !one.has(o.it.name) && one.add(o.it.name)).slice(0, 14)) put(o.f, {g:T('Gallery'), n:o.it.name, d:[galSetLabel(o.it.set), o.it.m && o.it.m.g].filter(Boolean).join(' · '), gal:o.it, run:() => { go('gallery'); galPick(o.it); }});
    const best = {}; out.forEach((o, i) => { const b = best[o.g] = best[o.g] || {f:9, i}; b.f = Math.min(b.f, o.f); }); out.sort((a, b) => best[a.g].f - best[b.g].f || best[a.g].i - best[b.g].i || a.f - b.f);
  }
  cmdItems = out; cmdSel = 0; let g = null; const box = $('cmdList'); box.innerHTML = '';
  out.forEach((o, i) => { if (o.g !== g) { g = o.g; const h = document.createElement('div'); h.className = 'cg'; h.textContent = g; box.append(h); }
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'option'); b.dataset.i = i; b.className = i ? '' : 'sel';
    b.innerHTML = (o.icon ? ic(o.icon) : '') + `<span>${esc(o.n)}${o.d ? `<small>${esc(o.d)}</small>` : ''}</span>` + (o.k ? `<span class="k">${o.k.map(k => `<kbd>${esc(kname(k))}</kbd>`).join('')}</span>` : '');
    if (o.pic) b.prepend(docPic(o.pic, 'f')); if (o.gal && o.gal.kind === 'set') b.prepend(galFront(o.gal)); box.append(b); });
  if (!out.length) box.innerHTML = `<p class="empty">${esc(T('Nothing found.'))}</p>`;
}
$('cmdQ').addEventListener('input', cmdList);
$('cmdQ').addEventListener('keydown', e => { const d = {ArrowDown:1, ArrowUp:-1}[e.key];
  if (d) { e.preventDefault(); cmdSel = (cmdSel + d + cmdItems.length) % Math.max(1, cmdItems.length); $('cmdList').querySelectorAll('button').forEach((b, i) => { b.classList.toggle('sel', i === cmdSel); if (i === cmdSel) b.scrollIntoView({block:'nearest'}); }); }
  else if (e.key === 'Enter' && cmdItems[cmdSel]) { e.preventDefault(); const o = cmdItems[cmdSel]; cmdClose(); o.run(); } });
$('cmdList').onclick = e => { const b = e.target.closest('button'); if (b) { const o = cmdItems[+b.dataset.i]; cmdClose(); o.run(); } };
$('cmd').onclick = e => { if (e.target === $('cmd')) cmdClose(); };
$('railFind').onclick = cmdOpen;
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('cmd').hidden ? cmdOpen() : cmdClose(); return; }
  if (e.key === 'Escape') for (const id of ['cmd', 'edHelp', 'sculpt']) if (!$(id).hidden) { e.preventDefault(); e.stopImmediatePropagation(); if (id === 'sculpt') scClose(); else $(id).hidden = true; return; }
  if (e.target.closest && e.target.closest('input,select,textarea') || !$('lock').hidden || !$('ask').hidden || !$('cmd').hidden) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); docKeep(); return; }
  if (e.altKey && /^[1-9]$/.test(e.key)) { const t = TOOLS[+e.key - 1]; if (t) { e.preventDefault(); t.href ? hop(t.href) : go(t.go); } }
}, true);

/* ---- help: every shortcut, and the touch gestures ---- */
const KEYS = [
  ['Everywhere', [[['Ctrl', 'K'], 'Search tools, actions and minis'], [['Ctrl', 'S'], 'Keep this mini in My minis'], [['Alt', '1'], 'Switch tools (Alt + 1 to 9)'], [['?'], 'This list']]],
  ['Drawing', [[['B'], ['E'], ['G'], ['C'], ['I'], 'Pencil · eraser · fill · swap a colour · pick colour'], [['L'], ['U'], ['O'], 'Line · rectangle · ellipse (hold Shift for square/circle)'], [['F'], 'Outline or filled shapes'], [['M'], ['V'], 'Select · move (arrow keys nudge)'],
    [['1'], ['8'], 'Choose a colour slot (R for raised outline)'], [['['], [']'], 'Smaller · bigger brush'], [['S'], ['H'], ['Shift', 'H'], 'Symmetry · mirror left–right · top–bottom'], [['P'], 'Switch front · back'],
    [['Ctrl', 'Z'], ['Ctrl', 'Shift', 'Z'], 'Undo · redo'], [['Ctrl', 'C'], ['X'], ['V'], ['A'], 'Copy · cut · paste · select all'], [['Del'], ['Esc'], ['Enter'], 'Delete selection · deselect · drop pasted pixels'], [['+'], ['−'], ['0'], ['#'], 'Zoom in · out · fit · grid lines'], [['Space'], 'Hold and drag to pan (also middle mouse or two fingers)']]]];
const GESTURES = [['One finger', 'Draw with the current tool. A magnifier above your finger shows the pixels underneath.'], ['Two fingers', 'Drag to pan, pinch to zoom'], ['Two-finger tap', 'Undo'], ['Three-finger tap', 'Redo'], ['Long-press the canvas', 'Pick the colour under your finger (pencil, eraser and shapes)'], ['Long-press a tool', 'Shows what it does'], ['The 3D picture', 'Drag to turn it, pinch to zoom, double-tap to stand it up again']];
const keysHTML = () => KEYS.map(([h, l]) => `<h3>${esc(T(h))}</h3><dl class="keys">` + l.map(r => `<dt>${r.slice(0, -1).map(c => c.map(k => `<kbd>${esc(kname(k))}</kbd>`).join('')).join(' ')}</dt><dd>${esc(T(r[r.length - 1]))}</dd>`).join('') + '</dl>').join('');
const gestHTML = head => (head ? `<h3>${esc(T('Gestures'))}</h3>` : '') + '<dl class="keys gest">' + GESTURES.map(([a, b]) => `<dt><b>${esc(T(a))}</b></dt><dd>${esc(T(b))}</dd>`).join('') + '</dl>';
function toggleHelp() { const h = $('edHelp'); if (!h.hidden) { h.hidden = true; return; }
  $('helpBody').innerHTML = `<div class="row nowrap"><h2 class="grow">${esc(T(FINE ? 'Shortcuts' : 'Gestures'))}</h2><button type="button" class="ghost icon" data-close aria-label="${esc(T('Close'))}">${ic('x')}</button></div>` + (FINE ? keysHTML() + (HASTOUCH ? gestHTML(true) : '') : gestHTML()); h.hidden = false; }
$('edHelp').addEventListener('click', e => { if (e.target === $('edHelp') || e.target.closest('[data-close]')) $('edHelp').hidden = true; });

/* ---- drop files anywhere; paste a picture ---- */
{ let depth = 0; const has = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  addEventListener('dragenter', e => { if (has(e)) { depth++; $('dropVeil').hidden = false; } }); addEventListener('dragleave', e => { if (has(e) && --depth <= 0) { depth = 0; $('dropVeil').hidden = true; } });
  addEventListener('dragover', e => { if (has(e)) e.preventDefault(); });
  addEventListener('drop', e => { if (!has(e)) return; e.preventDefault(); depth = 0; $('dropVeil').hidden = true; openFiles([...e.dataTransfer.files]); });
  addEventListener('paste', e => { if (e.target.closest && e.target.closest('input,textarea')) return; const f = [...(e.clipboardData && e.clipboardData.files || [])].filter(f => /^image\//.test(f.type)); if (f.length) { e.preventDefault(); openFiles(f); } }); }
const isPic = f => isSVG(f) || /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif)$/i.test(f.name);
async function openFiles(list) {
  const proj = list.find(f => /\.(forge|json)$/i.test(f.name)); if (proj) return fileImport(proj);
  const pics = list.filter(isPic), cut = list.find(f => /\.(gcode|3mf)$/i.test(f.name)); if (!pics.length && cut) return void slicedDrop(cut); if (!pics.length) { toast(T('Drop an SVG or PNG file.')); return; }
  if (PH.D) return void phTake(pics[0]); if (pics.length === 1 && !(VIEW === 'draw' && E.page === 'back') && await phWants(pics[0])) return void phOpen(pics[0], true);
  if (VIEW === 'draw') { docStash(); if (pics.length > 1) await openPairInEditor(pics); else await openInEditor(pics[0]); E.docId = null; docState(); }
  else { docStash(); await loadPair(pics); go('mini'); }
}
