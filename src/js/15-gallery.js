/* ================= Gallery: your own minis (free) and the BerkayMakes collections (with the password) ================= */
const GAL = {data:null, loading:null, set:'mine', q:'', size:'', star:false, cards:new Map(), chunks:new Map(), ver:{}, list:[], shown:0, io:null, sel:null, dest:null, cmp:null};
const GAL_WORDS = {'default':'default varsayılan', 'default-wide':'default wide varsayılan geniş', bold:'bold kalın', mixed:'mixed karışık', prime:'prime', 'goblin-gang':'goblin gang çete', creatures:'creatures creature monsters yaratıklar yaratık canavar', dragons:'dragons dragon vintage v14 ejderha ejderhalar klasik serpent serpents yılan', 'dragons-v18':'dragons dragon vintage v18 ejderha ejderhalar klasik serpent serpents yılan', 'vintage-r':'dragons dragon vintage revised draft yenilenmiş taslak ejderha ejderhalar klasik', vintage:'dragons dragon vintage v19 revised reference ejderha ejderhalar klasik serpent serpents yılan', 'vintage-v20':'dragons dragon vintage v20 experimental deneysel ejderha ejderhalar klasik serpent serpents yılan', 'vintage-v21':'dragons dragon vintage v21 experimental deneysel ejderha ejderhalar klasik serpent serpents yılan', 'vintage-old':'dragons dragon vintage earlier scrapped ejderha ejderhalar klasik eski iptal serpent serpents yılan', 'dragon-sheets':'dragons dragon sheets v46 ejderha ejderhalar sayfa', 'class-dragons':'class classes archetypes archetype dragons dragon v7 v6 v5 v4 v3 v2 v1 sınıf sınıflar ejderha ejderhalar', 'dragon-sheets-old':'dragons dragon sheets earlier scrapped v45 v44 v43 v42 v41 v40 v39 v38 v37 v36 v35 v34 v33 v32 v31 v30 v29 v28 v27 v26 v25 v24 v23 ejderha ejderhalar eski iptal', 'creatures-hl':'creatures creature monsters yaratıklar yaratık canavar huge large devasa büyük', 'creatures-med':'creatures creature monsters yaratıklar yaratık canavar medium orta', phoenix:'phoenix bird anka kuş', 'class-sheets':'class sheets sınıf sayfa human dwarf insan cüce', 'human-heroes':'heroes hero kahraman kahramanlar human insan', 'dec-earlier':'earlier scrapped eski iptal', 'race-heroes':'race races heroes hero class classes commoner commoners dwarf tiefling elf dragonborn orc human ırk kahraman kahramanlar sınıf cüce ejderdoğan ork insan', 'race-heroes-old':'race races heroes hero class classes commoner commoners dwarf tiefling elf dragonborn orc human earlier scrapped ırk kahraman eski iptal', 'nov-minis':'single singles filament recolour recolor dwarf mountaineer rifleman murkfang panther class heroes tekil filament renk', 'nov-earlier':'earlier scrapped creatures copper green yellow chimera lizardfolk class heroes first eski iptal yaratık kahraman', sea:'sea minis deniz kuo-toa kuotoa kuo toa fish balık axolotl aksolotl hermit crab yengeç bean fasulye creature yaratık', 'sea-earlier':'sea minis deniz kuo-toa kuotoa kuo toa fish balık bean fasulye earlier scrapped eski iptal', sculpts:'3d 3b sculpt sculpts model models stl full heykel üç boyutlu kuo-toa kuotoa berserker', custom:'custom özel mine my'};
const galB64 = u => { let r = ''; for (let i = 0; i < u.length; i += 0x8000) r += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(r); };
const galUnB64 = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const galDigit = (str, i) => { const ch = str.charCodeAt(i); return ch === 46 ? 0 : ch > 96 ? ch - 86 : ch - 47; };   // '.' = empty, '0' = colour 1 … '9', then ':' or 'a' = colour 11
const galJSON = async url => JSON.parse(new TextDecoder().decode(await openEnc(url, LOCK_KEY)));
function galLoad() {
  if (GAL.data) return Promise.resolve(GAL.data);
  if (!GAL.loading) GAL.loading = galJSON('gallery.enc').then(async j => { if (SOLO && !OPEN) galInside(j); await fixLoad(); fixOn(j.models, ''); return GAL.data = j; }).catch(e => { GAL.loading = null; throw e; });
  return GAL.loading;
}
/* big collections come in parts ("chunks"), loaded only when needed; several parts of one set show a version picker */
/* an offline file holds the newest version of every collection: what is not in it is not listed either */
function galInside(j) { j.chunks = j.chunks.filter(c => FORGE_FILES[c.f]); j.sculpts = (j.sculpts || []).filter(s => FORGE_FILES[s.f]); const has = new Set([...j.models.map(m => m.s), ...j.chunks.map(c => c.s)]); j.sets = j.sets.filter(s => has.has(s.k)); }
const galChunksOf = set => (GAL.data && GAL.data.chunks || []).filter(c => set === 'all' ? c.a : c.s === set);
const galWithFavs = () => (GAL.data && GAL.data.chunks || []).filter(c => c.a || [...FAV].some(k => k.startsWith(`s:${c.v || 'vintage/' + c.l}/`)));      // starred minis of the experimental sets count too
const galCurChunk = set => { const cs = galChunksOf(set); return cs.find(c => c.id === GAL.ver[set]) || cs[0]; };
const galChunkNow = id => { const c = GAL.chunks.get(id); return c && c.models || null; };
function galChunk(id) {
  const have = GAL.chunks.get(id); if (have && have.models) return Promise.resolve(have.models); if (have && have.p) return have.p;
  const meta = (GAL.data.chunks || []).find(c => c.id === id);
  const p = galJSON(meta.f).then(async j => { await fixLoad(); fixOn(j.models, id); GAL.chunks.set(id, {models:j.models}); return j.models; }, e => { GAL.chunks.set(id, {err:e}); throw e; });
  GAL.chunks.set(id, {p}); return p;
}
/* grids in parts are run-length coded: '.' or a..j, each followed by an optional count */
const galRLE = s => s.replace(/([.a-j])(\d*)/g, (_, c, n) => (c === '.' ? '.' : String.fromCharCode(c.charCodeAt(0) - 49)).repeat(n ? +n : 1));
const galGrid = (m, k) => m.r ? galRLE(m[k]) : m[k];
/* one side as a small picture, cropped to the figure; cell(i) gives a 1-based palette number, 0 = empty */
function galPic(W, H, cell, pal) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (cell(y * W + x)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const c = document.createElement('canvas'), pic = () => { const im = new Image(); im.alt = ''; im.width = c.width; im.height = c.height; im.decoding = 'async'; im.src = c.toDataURL(); return im; };
  if (x1 < 0) { c.width = c.height = 1; return pic(); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1; c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h);
  const rgb = pal.map(hx => [parseInt(hx.slice(1, 3), 16), parseInt(hx.slice(3, 5), 16), parseInt(hx.slice(5, 7), 16)]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v0 = cell((y + y0) * W + x + x0), v = v0 === 200 ? 1 : v0, p = v > 0 && rgb[v - 1]; if (!p) continue;
    const o = (y * w + x) * 4; im.data[o] = p[0]; im.data[o + 1] = p[1]; im.data[o + 2] = p[2]; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); return pic();
}

/* ---- collections, grouped ---- */
const GAL_GROUPS = [['Dragons', ['vintage-r', 'vintage', 'dragons-v18', 'dragons', 'dragon-sheets', 'class-dragons']], ['Heroes and races', ['hero-bases', 'characters', 'paper', 'human-heroes', 'race-heroes', 'class-sheets', 'default', 'default-wide', 'bold', 'mixed', 'new-races', 'race-variants']],
  ['Creatures', ['monsters', 'creatures', 'creatures-hl', 'creatures-med', 'phoenix', 'sea', 'goblin-gang', 'sheets']], ['Specials', ['prime', 'symbols', 'two-faced', 'spell-minis', 'table-figures', 'nov-minis', 'sculpts']], ['Experimental', ['vintage-v21', 'vintage-v20']]];
const MINE = {mine:['My minis', 'heart'], drafts:['Put away by itself', 'clock'], favs:['Favourites', 'star'], fixes:['My corrections', 'pencil']};
const isMine = k => k in MINE;
function galSetLabel(k) { if (MINE[k]) return T(MINE[k][0]); const st = GAL.data && GAL.data.sets.find(x => x.k === k); return T(st ? st.l : k === 'all' ? 'Everything' : k); }
const galSetN = k => k === 'mine' ? DOCS.list.filter(d => !d.auto).length : k === 'drafts' ? DOCS.list.filter(d => d.auto).length : k === 'favs' ? FAV.size : k === 'fixes' ? fixN()
  : !GAL.data ? 0 : k === 'sculpts' ? (GAL.data.sculpts || []).length : k === 'all' ? GAL.data.models.length + galChunksOf('all').reduce((n, c) => n + c.n, 0) : galChunksOf(k).length ? galCurChunk(k).n : GAL.data.models.filter(m => m.s === k).length;
function galGroups() {
  const out = [['Yours', ['mine'].concat(DOCS.list.some(d => d.auto) ? ['drafts'] : [], GAL.data && FAV.size ? ['favs'] : [], GAL.data && fixN() ? ['fixes'] : [])]]; if (!GAL.data) return out;
  const have = GAL.data.sets.map(s => s.k), seen = new Set(); out.push(['BerkayMakes collections', ['all']]);
  for (const [g, ks] of GAL_GROUPS) { const l = ks.filter(k => have.includes(k)); l.forEach(k => seen.add(k)); if (l.length) out.push([g, l]); }
  const rest = GAL.data.sets.filter(s => !seen.has(s.k)), old = rest.filter(s => /scrapped|earlier/i.test(s.l)), more = rest.filter(s => !old.includes(s));
  if (more.length) out.push(['More', more.map(s => s.k)]); if (old.length) out.push(['Earlier versions', old.map(s => s.k)]); return out;
}
function galSide() {
  const box = $('galSets'), pick = $('galPick'); box.innerHTML = ''; pick.innerHTML = '';
  for (const [g, ks] of galGroups()) { const h = document.createElement('div'); h.className = 'gh'; h.textContent = T(g); box.append(h); const og = document.createElement('optgroup'); og.label = T(g);
    for (const k of ks) { const b = document.createElement('button'); b.type = 'button'; b.dataset.s = k; if (k === GAL.set) b.setAttribute('aria-current', 'true'); b.innerHTML = (MINE[k] ? ic(MINE[k][1]) : '') + `<span>${esc(g === 'Earlier versions' ? galSetLabel(k).replace(/,? earlier versions/i, '').replace(/ \(scrapped\)/i, '') : galSetLabel(k))}</span><span class="n">${galSetN(k) || ''}</span>`; box.append(b);
      const o = document.createElement('option'); o.value = k; o.textContent = galSetLabel(k); og.append(o); } pick.append(og); }
  if (!GAL.data && !window.FORGE_LEAN) { const h = document.createElement('div'); h.className = 'gh'; h.textContent = T('BerkayMakes collections'); const b = document.createElement('button'); b.type = 'button'; b.dataset.s = '__open'; b.innerHTML = ic('lock') + `<span>${esc(T(GAL.loading ? 'Loading…' : 'Open with the password'))}</span>`; box.append(h, b); const o = document.createElement('option'); o.value = '__open'; o.textContent = '🔒 ' + T('BerkayMakes collections'); pick.append(o); }
  pick.value = GAL.set; $('galLock').hidden = !LOCK_KEY || OPEN;
}
async function galUnlock() { if (!(await lockGate('gallery'))) return false; galSide(); try { await galLoad(); if (isMine(GAL.set) && !DOCS.list.some(d => !d.auto)) GAL.set = 'all'; } catch (e) { toast(T('The gallery could not be loaded. Connect to the internet once, then try again.')); } galSide(); galRender(); return !!GAL.data; }
function galGo(k) { if (k === '__open') { galUnlock(); return; } GAL.set = k; GAL.sel = null; galInfo(null); for (const c of galChunksOf(k)) { const x = GAL.chunks.get(c.id); if (x && x.err) GAL.chunks.delete(c.id); } galSide(); galRender(); $('galGrid').scrollTop = 0; }

/* ---- favourites ---- */
const FAV = new Set(); try { for (const k of JSON.parse(lsGet('forge-favs') || '[]')) FAV.add(k); } catch (e) {}
const favSave = () => lsSet('forge-favs', JSON.stringify([...FAV]));
const itFav = it => it.kind === 'mine' ? !!it.d.star : FAV.has(it.key);
function favFlip(it) { if (it.kind === 'mine') { it.d.star = !it.d.star; docPut(it.d); } else { FAV.has(it.key) ? FAV.delete(it.key) : FAV.add(it.key); favSave(); } }

/* ---- what a collection holds ---- */
const itSet = m => ({key:'s:' + m.id, kind:'set', m, set:m.s, name:m.n});
const itMine = d => ({key:'d:' + d.id, kind:'mine', d, set:d.auto ? 'drafts' : 'mine', name:d.name});
function galItems(k = GAL.set) {
  if (k === 'mine' || k === 'drafts') return docsSorted().filter(d => !!d.auto === (k === 'drafts')).map(itMine); if (!GAL.data) return [];
  const out = [], push = m => out.push(itSet(m));
  if (k === 'fixes') { for (const l of fixLists()) for (const m of l) if (m.was) push(m); return out; }
  if (k === 'all' || k === 'favs') { GAL.data.models.forEach(push); for (const c of k === 'favs' ? galWithFavs() : galChunksOf('all')) (galChunkNow(c.id) || []).forEach(push); }
  else if (galChunksOf(k).length) { const c = galCurChunk(k); (galChunkNow(c.id) || []).forEach(push); }
  else for (const m of GAL.data.models) if (m.s === k) push(m);
  if (['all', 'favs', 'sculpts'].includes(k)) for (const s of GAL.data.sculpts || []) out.push({key:'3d:' + s.id, kind:'sculpt', m:s, set:'sculpts', name:s.n});
  if (k === 'favs') return DOCS.list.filter(d => d.star).map(itMine).concat(out.filter(it => FAV.has(it.key))); return out;
}
const itSize = it => it.kind === 'mine' ? it.d.cls : it.m.z || 'medium';
const splitW = t => t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const itWords = it => splitW(it.name + ' ' + (GAL_WORDS[it.set] || it.set) + ' ' + galSetLabel(it.set) + ' ' + (it.m && it.m.g || ''));
const itHit = (it, q) => { const w = itWords(it); return q.every(t => w.some(x => x.startsWith(t))); };   // "male" does not match "female"
function galSearch(q) { const out = []; if (!GAL.data) return out; const see = m => { const it = itSet(m); if (itHit(it, q)) out.push(it); }; GAL.data.models.forEach(see); for (const c of galChunksOf('all')) (galChunkNow(c.id) || []).forEach(see); return out; }
/* the parts this view needs: start loading the missing ones; true while any is still on its way */
function galNeed() {
  if (!GAL.data || isMine(GAL.set) && GAL.set !== 'favs' && GAL.set !== 'fixes') return false;
  const ids = GAL.set === 'favs' ? galWithFavs().map(c => c.id) : GAL.set === 'fixes' ? [...new Set(Object.values(FIX.l).map(q => q.c))].filter(c => (GAL.data.chunks || []).some(x => x.id === c)) : GAL.set === 'all' ? galChunksOf('all').map(c => c.id) : galChunksOf(GAL.set).length ? [galCurChunk(GAL.set).id] : []; let wait = false;
  for (const id of ids) { const c = GAL.chunks.get(id); if (c && (c.models || c.err)) continue; wait = true; if (!c) galChunk(id).then(() => galRender(true), () => galRender(true)); }
  return wait;
}
const galFailed = () => GAL.data && !isMine(GAL.set) && (GAL.set === 'all' ? galChunksOf('all') : galChunksOf(GAL.set).length ? [galCurChunk(GAL.set)] : []).some(c => { const x = GAL.chunks.get(c.id); return x && x.err; });
function galVerUI() {
  const row = $('galVerRow'), sel = $('galVer'), cs = GAL.set === 'all' || isMine(GAL.set) ? [] : galChunksOf(GAL.set); if (cs.length < 2) { row.hidden = true; return; }
  row.hidden = false; $('galVerLbl').textContent = T(['dec-earlier', 'nov-earlier'].includes(GAL.set) ? 'Group' : 'Version'); const key = GAL.set + '|' + LANG;
  if (sel.dataset.k !== key) { sel.dataset.k = key; sel.replaceChildren(...cs.map(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = T(c.l) + ' · ' + T('{0} figures', c.n); return o; })); }
  sel.value = galCurChunk(GAL.set).id;
}
/* cards go in a few dozen at a time as the list scrolls, so a set with thousands of minis opens at once */
const GAL_STEP = 60;
function galMore(n) {
  const grid = $('galGrid'), old = $('galMore'); if (old) { if (GAL.io) GAL.io.unobserve(old); old.remove(); }
  const end = Math.min(GAL.list.length, GAL.shown + (n || GAL_STEP)), frag = document.createDocumentFragment(); for (let i = GAL.shown; i < end; i++) frag.append(galCard(GAL.list[i])); GAL.shown = end; grid.append(frag);
  if (GAL.shown < GAL.list.length) { const sen = document.createElement('div'); sen.id = 'galMore'; sen.className = 'galmore'; sen.textContent = T('{0} of {1}', GAL.shown, GAL.list.length); grid.append(sen);
    if (!GAL.io) GAL.io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) galMore(); }, {root:grid, rootMargin:'900px 0px'}); GAL.io.observe(sen); }
}
/* small art is enlarged by whole screen pixels, so every block keeps the same size; big art shrinks to fit by itself */
function fitPic(im, w, h) { im.style.width = 'auto'; if (im.dataset.any) { im.style.height = Math.min(w / im.width, h / im.height) * im.height + 'px'; im.style.imageRendering = 'auto'; return im; } const r = window.devicePixelRatio >= 2 ? 2 : 1, k = Math.floor(Math.min(w / im.width, h / im.height) * r) / r; if (k >= 1) { im.style.height = k * im.height + 'px'; im.style.imageRendering = 'pixelated'; } else { im.style.height = Math.min(w / im.width, h / im.height) * im.height + 'px'; im.style.imageRendering = 'auto'; } return im; }
const galFront = it => it.kind === 'mine' ? docPic(it.d, 'f') : (F => galPic(it.m.w, it.m.h, i => galDigit(F, i), it.m.p))(galGrid(it.m, 'f'));
const galBack = it => it.kind === 'mine' ? docPic(it.d, 'b') : (B => galPic(it.m.w, it.m.h, i => galDigit(B, i), it.m.p))(galGrid(it.m, 'b'));
function galCard(it) {
  const ck = it.key + '|' + (it.d ? it.d.u : it.m.fx || ''); let card = GAL.cards.get(ck);
  if (!card) { card = document.createElement('div'); card.className = 'galcard'; const open = document.createElement('button'); open.type = 'button'; open.className = 'galopen';
    const pics = document.createElement('div'); pics.className = 'galpics';
    if (it.kind === 'sculpt') { const im = new Image(); im.alt = ''; im.className = 'galsculpt'; im.decoding = 'async'; im.src = it.m.pv; pics.append(im); } else { const a = galFront(it), b = galBack(it), one = a.width > a.height * 0.95 && a.width > 40; fitPic(a, one ? 146 : 72, 86); fitPic(b, one ? 146 : 72, 86); pics.append(a, b); if (one) pics.classList.add('one', 'two'); }
    const nm = document.createElement('span'); nm.className = 'galname'; nm.textContent = it.name; const st = document.createElement('span'); st.className = 'galset'; open.append(pics, nm, st);
    open.onclick = () => galPick(it); open.ondblclick = () => galOpen(it); card.append(open); if (it.m && it.m.fx) { const s = document.createElement('span'); s.className = 'galfix'; s.innerHTML = ic('pencil'); s.title = T('Your correction'); card.append(s); } if (GAL.cards.size > 3000) GAL.cards.clear(); GAL.cards.set(ck, card); }
  card.querySelector('.galset').textContent = it.kind === 'mine' ? [classWord(it.d), kindWord(it.d)].filter(Boolean).join(' · ') : [GAL.set === it.set ? '' : galSetLabel(it.set), it.m && it.m.g || ''].filter(Boolean).join(' · ') || galSetLabel(it.set);
  card.classList.toggle('sel', !!GAL.sel && GAL.sel.key === it.key); const f = card.querySelector('.galfav'); if (itFav(it)) { if (!f) { const s = document.createElement('span'); s.className = 'galfav'; s.innerHTML = ic('star'); card.append(s); } } else if (f) f.remove(); return card;
}
function galRender(keep) {
  if (VIEW !== 'gallery') return; galVerUI(); const waiting = galNeed(), shown = keep === true ? GAL.shown : 0, q = splitW(GAL.q);
  GAL.list = galItems().filter(it => (!GAL.star || itFav(it)) && (!GAL.size || itSize(it) === GAL.size) && (!q.length || itHit(it, q)));
  GAL.shown = 0; if (GAL.io) GAL.io.disconnect(); $('galGrid').replaceChildren(); galMore(Math.max(GAL_STEP, shown)); $('galTitle').textContent = galSetLabel(GAL.set); $('galCount').textContent = GAL.list.length ? T('{0} minis', GAL.list.length) : '';
  $('galTools').hidden = GAL.set !== 'mine' || !GAL.list.length; $('galFixes').hidden = GAL.set !== 'fixes' || !GAL.list.length; { const m = $('galMsg'), on = !$('galFixes').hidden; if (on || m.dataset.fix) { m.textContent = on ? T(OPEN || SOLO ? 'Only in this browser so far, and in its backup. Save them as a file and send it to the workshop: then they become part of the Gallery for good, on every device.' : HUB.tok ? hubWord() : 'Only in this browser so far. With one key from GitHub they stay for good, on every device and in the archive.') : ''; { const b = $('galFixHub'); b.hidden = OPEN || SOLO; b.classList.toggle('primary', !HUB.tok); b.querySelector('span').textContent = T(HUB.tok ? 'How it stands' : 'Keep them for good'); } if (on) m.dataset.fix = 1; else delete m.dataset.fix; } } $('galStar').setAttribute('aria-pressed', GAL.star); const em = $('galEmpty'); em.hidden = GAL.list.length > 0; if (em.hidden) return; em.innerHTML = '';
  const say = (t, b, fn, icon) => { const p = document.createElement('p'); p.textContent = t; em.append(p); if (b) { const x = document.createElement('button'); x.type = 'button'; x.className = 'primary'; x.innerHTML = (icon ? ic(icon) : '') + `<span>${esc(b)}</span>`; x.onclick = fn; em.append(x); } };
  if (waiting) say(T('Loading the gallery…')); else if (galFailed()) say(T('The gallery could not be loaded. Connect to the internet once, then try again.'), T('Try again'), () => galGo(GAL.set));
  else if (q.length || GAL.size || GAL.star) say(q.length ? T('No models match “{0}”.', GAL.q.trim()) : T('Nothing matches these filters.'), T('Clear the filters'), () => { GAL.q = ''; $('galQ').value = ''; GAL.size = ''; $('galSize').value = ''; GAL.star = false; galRender(); });
  else if (GAL.set === 'mine') { say(T('Minis you keep appear here. Draw one, or open a file, and press Keep.'), T('New drawing'), () => { drawNew(); go('draw'); }, 'draw'); if (!GAL.data && !window.FORGE_LEAN) { const x = document.createElement('button'); x.type = 'button'; x.innerHTML = ic('lock') + `<span>${esc(T('Open the BerkayMakes collections'))}</span>`; x.onclick = galUnlock; em.append(x); } }
  else say(T('Nothing here yet.'));
}

/* ---- one mini as an editable document ---- */
function galDoc(it) {
  if (it.kind === 'mine') return it.d; const m = it.m, w = m.w, h = m.h, MF = galGrid(m, 'f'), MB = galGrid(m, 'b'), L = new Int16Array(w * h); for (let i = 0; i < w * h; i++) L[i] = galDigit(MF, i) - 1;
  const o = orderPalette(L, m.p.slice(), w, h), pal = o.pal.slice(); for (const c of m.p) if (!pal.includes(c)) pal.push(c);           // colours used only on the back
  const W = w + 4, H = h + 2, f = new Uint8Array(W * H), b = new Uint8Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { f[(y + 2) * W + x + 2] = o.labels[y * w + x] + 1; const q = galDigit(MB, y * w + x) - 1; b[(y + 2) * W + x + 2] = o.labels[y * w + (w - 1 - x)] < 0 ? 0 : q < 0 ? 1 : pal.indexOf(m.p[q]) + 1; }
  for (const i of m.u || []) f[(Math.floor(i / w) + 2) * W + i % w + 2] = RAISED;      // outline details that stand up, as in the file they came from
  return {id:null, name:m.n, W, H, pal, cls:SIZES[m.z] ? m.z : 'medium', f, b, s:m.o ? JSON.parse(JSON.stringify(m.o)) : m.mm > 0 && SIZES[m.z] ? {hMed:Math.round(m.mm / SIZES[m.z].f * 100) / 100, size:m.z, baseD:SIZES[m.z].base, factor:SIZES[m.z].f} : null, t:Date.now(), u:Date.now(), gid:m.id, gck:m.ck || ''};
}
function galOpen(it, where) { if (it.kind === 'sculpt') { scOpen(it.m); return; } const to = where || GAL.dest || 'draw'; GAL.dest = null; closeSheet(true); docOpen(galDoc(it), to); }
function galPick(it) { GAL.sel = it; document.querySelectorAll('#galGrid .galcard.sel').forEach(c => c.classList.remove('sel')); const c = GAL.cards.get(it.key + '|' + (it.d ? it.d.u : it.m.fx || '')); if (c) c.classList.add('sel'); galInfo(it); }

/* ---- details: big pictures, colours, every action, and a comparison with earlier versions ---- */
const GAL_FAMILY = [['dragon-sheets', 'dragon-sheets-old'], ['class-dragons'], ['vintage-r', 'vintage', 'vintage-v21', 'vintage-v20', 'dragons-v18', 'dragons', 'vintage-old'], ['race-heroes', 'race-heroes-old'], ['sea', 'sea-earlier'], ['new-races', 'races-earlier'], ['nov-minis', 'nov-earlier']];
const GAL_DO = [];                                    // extra actions added by the other tools: {n, icon, run(doc, item)}
function galInfo(it) {
  const old = $('galInfo'); if (!it) { if (old) old.hidden = true; return; }
  const box = document.createElement('div'); box.className = 'stack'; const btn = (n, icon, run, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = ic(icon) + `<span>${esc(T(n))}</span>`; b.onclick = run; return b; }, row = (c, ...k) => { const r = document.createElement('div'); r.className = c; r.append(...k); return r; };
  if (it.kind === 'sculpt') { const im = new Image(); im.src = it.m.pv; im.alt = ''; im.style.cssText = 'width:100%;border-radius:10px'; const h = document.createElement('h2'); h.textContent = it.name; const p = document.createElement('p'); p.className = 'note'; p.textContent = it.m.g || ''; box.append(im, h, p, btn('Open the 3D model', 'cube', () => scOpen(it.m), 'primary')); }
  else { const pics = document.createElement('div'); pics.className = 'gi-pics'; for (const im of [galFront(it), galBack(it)]) { const d = document.createElement('div'); d.append(fitPic(im, 140, 166)); pics.append(d); } box.append(pics);
    const h = document.createElement('div'); h.className = 'row nowrap'; const t = document.createElement('h2'); t.className = 'grow'; t.textContent = it.name; const st = btn('Favourite', 'star', () => { favFlip(it); galInfo(it); galRender(true); galSide(); }, 'ghost icon'); st.innerHTML = ic('star'); st.setAttribute('aria-label', T('Favourite')); st.setAttribute('aria-pressed', itFav(it)); h.append(t, st); box.append(h);
    const m = it.m, d = it.d, pal = m ? m.p : d.pal, bb = d ? bbox(d.f, d.W, d.H) : {w:m.w, h:m.h}, meta = document.createElement('p'); meta.className = 'note'; meta.textContent = [...new Set([d && kindWord(d) || null, m && m.g || null, galSetLabel(it.set), SIZES[itSize(it)].label, `${bb ? bb.w : 0} × ${bb ? bb.h : 0} px`].filter(Boolean))].join(' · '); box.append(meta); const nt = NT.list.length ? ntLast(galDoc(it)) : null; if (nt) { const p = document.createElement('p'); p.className = 'note ntg'; p.innerHTML = nvDot(nt.v) + esc(T('Last test print, {0} mm tall: {1}.', loc(fx(nt.h, 0)), nt.v === 'good' ? low(T(NV.good[0])) : ntWhat(nt))); box.append(p); }
    const sw = document.createElement('div'); sw.className = 'row'; for (const c of pal) { const s = document.createElement('span'); s.className = 'badge'; s.innerHTML = `<i class="dot" style="background:${esc(c)};margin:0"></i>${esc(c)}`; sw.append(s); } box.append(sw);
    box.append(row('two', btn('Draw', 'draw', () => galOpen(it, 'draw'), GAL.dest ? '' : 'primary'), btn('Mini', 'mini', () => galOpen(it, 'mini'), GAL.dest === 'mini' ? 'primary' : ''))); if (it.kind === 'set') fixInfo(it, box, btn, row);
    const extra = GAL_DO.map(a => btn(a.n, a.icon, () => a.run(galDoc(it), it))); if (extra.length) box.append(row('two', ...extra));
    box.append(row('two', btn('SVG pair', 'down', () => docSVG(galDoc(it))), btn('Link and QR', 'qr', () => shareLink(galDoc(it)))));
    if (it.kind === 'mine') { box.append(row('two', btn('Rename', 'pencil', async () => { const n = await ask({title:T('Rename'), field:T('Name'), value:d.name, ok:T('Rename')}); if (n) { d.name = n; d.u = Date.now(); await docPut(d); if (E.docId === d.id) { E.name = n; $('edName').value = n; docState(); } galInfo(it = itMine(d)); galRender(true); } }), btn('Duplicate', 'copy', async () => { const c = Object.assign({}, d, {id:newId(), name:d.name + ' ' + T('copy'), auto:undefined, t:Date.now(), u:Date.now()}); await docPut(c); galSide(); galRender(true); toast(T('Duplicated.')); })),
        row('two', btn('Project file', 'file', () => docFile(d)), btn('Delete', 'trash', async () => { if (!(await ask({title:T('Delete “{0}”?', d.name), text:T('It is removed from this device.'), ok:T('Delete'), danger:true}))) return; const keep = d; await docDel(d.id); if (E.docId === d.id) { E.docId = null; docState(); } galInfo(null); closeSheet(); galSide(); galRender(true); toast(T('Deleted.'), {label:T('Undo'), action:async () => { await docPut(keep); galSide(); galRender(true); }}); }, 'danger')));
      if (d.auto) box.append(btn('Keep in My minis', 'heart', async () => { d.auto = undefined; d.u = Date.now(); await docPut(d); GAL.set = 'mine'; galSide(); galRender(); galInfo(itMine(d)); })); }
    else { const fam = GAL_FAMILY.find(f => f.includes(m.s)); if (fam || m.was) box.append(galCompare(it, fam || [])); } }
  if (form() === 'phone') { openSheet('info', T('Details'), box, true); return; } const el = $('galInfo'); el.innerHTML = ''; const x = btn('Close', 'x', () => { GAL.sel = null; galInfo(null); document.querySelectorAll('#galGrid .galcard.sel').forEach(c => c.classList.remove('sel')); }, 'ghost icon end'); x.innerHTML = ic('x'); x.setAttribute('aria-label', T('Close')); if (form() === 'pad') el.append(x); el.append(box); el.hidden = false; el.scrollTop = 0;
}
async function docSVG(d) { const n = slug(d.name), P = sideSVG(d); await saveMany([{name:n + '.svg', blob:new Blob([P.front], {type:'image/svg+xml'})}, {name:n + '_back.svg', blob:new Blob([P.back], {type:'image/svg+xml'})}], m => toast(m, {id:'ed'})); }
/* the two pixel SVGs of a document, trimmed with a one-pixel margin; the back is seen from behind */
function sideSVG(d) {
  const bb = bbox(d.f, d.W, d.H) || {x:0, y:0, w:1, h:1}, W = bb.w + 2, H = bb.h + 2, F = (x, y) => { const X = bb.x + x - 1, Y = bb.y + y - 1; return x > 0 && y > 0 && x < W - 1 && y < H - 1 ? d.f[Y * d.W + X] : 0; };
  const B = (x, y) => { const fx = W - 1 - x; if (!F(fx, y)) return 0; const v = d.b ? d.b[(bb.y + y - 1) * d.W + (d.W - 1 - (bb.x + fx - 1))] : 1; return v && v !== RAISED ? v : 1; };
  const svg = get => { const runs = new Map(); for (let y = 0; y < H; y++) for (let x = 0; x < W;) { const v = get(x, y); if (!v) { x++; continue; } const xs = x; while (x < W && get(x, y) === v) x++; if (!runs.has(v)) runs.set(v, []); runs.get(v).push(`M${xs} ${y}h${x - xs}v1h-${x - xs}z`); }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">\n` + [...runs].sort((a, b) => a[0] - b[0]).map(([v, r]) => v === RAISED ? `<path fill="${d.pal[0]}" data-lmm="raised" d="${r.join('')}"/>` : `<path fill="${d.pal[v - 1]}" d="${r.join('')}"/>`).join('\n') + '\n</svg>\n'; };
  return {front:svg(F), back:svg(B)};
}
/* before and after: pick another version and drag the line */
function galCompare(it, fam) {
  const wrap = document.createElement('div'); wrap.className = 'stack tight'; const stem = it.m.o || it.m.id.split('/').pop(), lab = document.createElement('label'); lab.className = 'fld'; lab.textContent = T('Compare with another version'); const sel = document.createElement('select'); lab.append(sel); wrap.append(lab);
  const opts = [['', T('Choose a version')]]; if (it.m.was) opts.push(['o:', T('The drawing of the Gallery')]); for (const s of fam) { const cs = galChunksOf(s); if (cs.length) for (const c of cs) opts.push(['c:' + c.id, galSetLabel(s) + ' · ' + T(c.l)]); else if (GAL.data.models.some(m => m.s === s)) opts.push(['s:' + s, galSetLabel(s)]); }
  sel.innerHTML = opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join(''); const box = document.createElement('div'), msg = document.createElement('p'); msg.className = 'note'; box.className = 'cmpbox'; box.hidden = true; const cv = document.createElement('canvas'); box.append(cv); wrap.append(box, msg); let other = null, at = 0.5, back = false;
  const draw = () => { if (!other) return; const w = box.clientWidth, h = box.clientHeight, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'); g.scale(d, d); g.imageSmoothingEnabled = false; const A = other, B = it.m, mw = Math.max(A.w, B.w), mh = Math.max(A.h, B.h), k = Math.max(1, Math.floor(Math.min((w - 20) / mw, (h - 34) / mh) * 2) / 2), X = Math.round(w * at);
    const one = (m, x0, x1) => { g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, h); g.clip(); const s = galGrid(m, back ? 'b' : 'f'), ox = Math.round((w - m.w * k) / 2), oy = Math.round(h - 14 - m.h * k); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const q = galDigit(s, y * m.w + x); if (q) { g.fillStyle = m.p[q - 1]; g.fillRect(ox + x * k, oy + y * k, k + 0.3, k + 0.3); } } g.restore(); }; one(A, 0, X); one(B, X, w);
    g.fillStyle = '#F56425'; g.fillRect(X - 1, 0, 2, h); g.beginPath(); g.arc(X, h / 2, 9, 0, 7); g.fill(); g.fillStyle = '#5d5548'; g.font = '500 11.5px "IBM Plex Mono", monospace'; g.fillText(T('Before'), 8, 16); g.textAlign = 'right'; g.fillText(T('This one'), w - 8, 16); };
  sel.onchange = async () => { other = null; box.hidden = true; msg.textContent = ''; const v = sel.value; if (!v) return; if (v === 'o:') { other = fixWas(it.m); msg.textContent = T('Drag the line. Click the picture to see the back.'); box.hidden = false; draw(); return; } msg.textContent = T('Loading…'); try { const list = v[0] === 'c' ? await galChunk(v.slice(2)) : GAL.data.models.filter(m => m.s === v.slice(2)); other = list.find(m => m.id.split('/').pop() === stem) || null; msg.textContent = other ? T('Drag the line. Click the picture to see the back.') : T('This mini is not in that version.'); box.hidden = !other; draw(); } catch (e) { msg.textContent = T('That version could not be loaded.'); } };
  let dr = null; const mv = e => { const r = box.getBoundingClientRect(); at = Math.max(0.03, Math.min(0.97, (e.clientX - r.left) / r.width)); draw(); };
  box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); dr = {x:e.clientX, m:false}; }); box.addEventListener('pointermove', e => { if (!dr) return; if (Math.abs(e.clientX - dr.x) > 3) dr.m = true; if (dr.m) mv(e); }); box.addEventListener('pointerup', () => { if (dr && !dr.m) { back = !back; draw(); } dr = null; }); if (it.m.was) { sel.value = 'o:'; setTimeout(() => { if (sel.isConnected) sel.onchange(); }, 40); } return wrap;
}

/* ---- wiring ---- */
$('galSets').onclick = e => { const b = e.target.closest('button'); if (b) galGo(b.dataset.s); };
$('galPick').onchange = e => { const v = e.target.value; if (v === '__open') e.target.value = GAL.set; galGo(v); };
$('galQ').addEventListener('input', e => { GAL.q = e.target.value; galRender(); }); $('galQ').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('galSize').onchange = e => { GAL.size = e.target.value; galRender(); }; $('galStar').onclick = () => { GAL.star = !GAL.star; galRender(); };
$('galVer').addEventListener('change', e => { GAL.ver[GAL.set] = e.target.value; const x = GAL.chunks.get(e.target.value); if (x && x.err) GAL.chunks.delete(e.target.value); galRender(); $('galGrid').scrollTop = 0; });
$('galLock').onclick = () => { lockForget(); GAL.set = 'mine'; GAL.sel = null; galInfo(null); galSide(); galRender(); toast(T('Locked.')); };
$('galExport').onclick = async () => { const b = $('galExport'), l = DOCS.list.filter(d => !d.auto); if (!l.length) return; b.disabled = true; $('galMsg').textContent = T('Packing {0} drawings…', l.length); try { const z = await customZip(l); await save(z.name, z.blob, m => { $('galMsg').textContent = m; }); } catch (e) { console.error(e); $('galMsg').textContent = T('Export failed: ') + e.message; } finally { b.disabled = false; } };
$('edGalAdd').onclick = () => docKeep(E.fix);
const galFirst = () => { if (GAL.data && !GAL.been && GAL.set === 'mine' && !DOCS.list.some(d => !d.auto)) GAL.set = 'all'; if (GAL.data) GAL.been = true; };
onShow.gallery = async fresh => { galFirst(); if (fresh) { galSide(); galRender(); if (GAL.sel) galInfo(GAL.sel); } await lockReady; if (LOCK_KEY && !GAL.data) { try { await galLoad(); } catch (e) {} galFirst(); galSide(); galRender(true); } };
onHide.gallery = () => { GAL.dest = null; };
document.addEventListener('forge-docs', () => { if (VIEW === 'gallery') { galSide(); if (isMine(GAL.set)) galRender(true); } homeDraw(); });
document.addEventListener('forge-lock', () => { if (VIEW === 'gallery') galSide(); });
