/* ================= layouts, language and start ================= */
function applyLang() {
  root.lang = LANG; for (const el of document.querySelectorAll('[data-t]')) { if (!el.dataset.en) el.dataset.en = el.textContent; el.textContent = el.dataset.k && LANG === 'tr' ? T(el.dataset.k) : T(el.dataset.en); }
  for (const el of document.querySelectorAll('[aria-label],[title],[placeholder]')) for (const a of ['aria-label', 'title', 'placeholder']) if (el.hasAttribute(a) && !el.closest('#rows,#lid,#adv,.sw,#handoff,#openList')) { const k = 'en' + a.replace(/\W/g, ''); if (!el.dataset[k]) el.dataset[k] = el.getAttribute(a); el.setAttribute(a, T(el.dataset[k])); }
  $('hint').textContent = T(FINE ? 'Drag to turn · scroll to zoom · right-drag to move' : 'Drag to turn · pinch to zoom'); $('langBtn').textContent = LANG === 'tr' ? 'EN' : 'TR'; document.title = T('Box Maker') + ' · BerkayMakes Forge';
}
function fitBar() { const b = document.querySelector('.ws-box > .vbar'); b.classList.remove('tight', 'tighter', 'tiny'); const over = () => b.scrollWidth > b.clientWidth + 1; if (over()) b.classList.add('tight'); if (over()) b.classList.add('tighter'); if (over()) b.classList.add('tiny'); }
const PNLS = [...document.querySelectorAll('#docks .pnl')], CHIP = {now: 'Contents'}; let FORM = null;
function chip(n) { CHIP.now = n; for (const p of PNLS) p.classList.toggle('on', p.dataset.chip === n); for (const b of $('chips').children) { b.setAttribute('aria-selected', String(b.dataset.chip === n)); if (b.dataset.chip === n && form() === 'phone') b.scrollIntoView({block: 'nearest', inline: 'center'}); } }
function chips() { $('chips').innerHTML = PNLS.map(p => `<button type="button" role="tab" data-chip="${p.dataset.chip}" aria-selected="${p.dataset.chip === CHIP.now}">${esc(T(p.dataset.chip))}</button>`).join(''); }
$('chips').onclick = e => { const b = e.target.closest('button'); if (b) { chip(b.dataset.chip); document.querySelector('.boxws').scrollTop = 0; } };
function applyForm() {
  const f = window.__form(); root.classList.toggle('one-dock', innerWidth < 1400 && f === 'f-desk'); if (f !== FORM) { root.classList.remove('f-desk', 'f-pad', 'f-phone'); root.classList.add(f); FORM = f; const ph = f === 'f-phone'; PNLS.forEach((p, i) => { if (ph) p.open = true; (ph ? $('boxPhone') : i < 3 ? $('dockA') : $('dockB')).append(p); }); if (ph) $('view').append($('planBox')); else $('chips').before($('planBox')); if (V.mode === 'plan' && !ph) vMode('open'); chip(CHIP.now); }
  root.style.setProperty('--mvh', Math.round(Math.max(250, Math.min(innerHeight * 0.4, 420))) + 'px'); fitBar();
}
addEventListener('resize', applyForm);
$('langBtn').onclick = () => { LANG = LANG === 'tr' ? 'en' : 'tr'; lsSet('lmm-lang', LANG); applyLang(); chips(); renderAll(); schedule(true); fitBar(); };
$('themeBtn').onclick = () => { const t = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'; lsSet('forge-theme', t); root.setAttribute('data-theme', t); };
if (ALONE) { root.classList.add('alone'); $('langBtn').hidden = $('themeBtn').hidden = false; if (FOLDER && FOLDER.forge) { root.classList.add('infolder'); const a = $('toForge'); a.hidden = false; a.href = encodeURI(FOLDER.forge) + '#home'; } }
function swStart() {
  if (!('serviceWorker' in navigator) || (location.protocol !== 'https:' && location.hostname !== 'localhost') || ALONE) return; let again = false; const had = !!navigator.serviceWorker.controller, offer = w => toast(T('A new version is ready.'), {sticky: true, id: 'sw', label: T('Reload'), action: () => w.postMessage('skip')});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !again) { again = true; location.reload(); } });
  navigator.serviceWorker.register('../sw.js', {scope: '../'}).then(reg => { const watch = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); }; if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting); watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing)); }).catch(() => {});
  navigator.serviceWorker.getRegistrations().then(l => { for (const r of l) if (/\/box\/$/.test(r.scope)) r.unregister(); }).catch(() => {});      // the Box Maker used to keep its own copy; the suite keeps it now
}
if (!matchMedia('(any-pointer: fine)').matches) root.classList.add('touch');
{ let saved = null; try { saved = JSON.parse(lsGet(KEY) || 'null'); } catch (e) {} S = normalize(saved); }
if (location.hostname === 'localhost') window.__box = {ev: s => eval(s)};      // tests only
applyLang(); chips(); init3D(); engStart(); vColour(); applyForm(); renderAll(); histBtns();
(async () => {
  const h = location.hash; let first = ''; if (/^#s=/.test(h)) { try { const o = readCode(h), was = JSON.stringify({...S, prev: 0}); HIST.now = was; S = normalize(o); renderAll(); first = 'link'; } catch (e) { toast(T('That code could not be read')); } }
  if (/^#give=/.test(h)) try { const got = JSON.parse(new TextDecoder().decode(inflateRaw(unB64(h.slice(6).replace(/-/g, '+').replace(/_/g, '/'))))); await kvSet('boxlist', Array.isArray(got) ? {t: Date.now(), items: got} : {t: Date.now(), items: got.items || [], set: got.set}); } catch (e) { console.error(e); }
  const sent = await kvGet('boxlist', null); packTake(sent); PACK.how = lsGet('forge-box-pack') || 'auto'; if (/^#(minis$|give=)/.test(h) && sent && sent.set) { HIST.now = JSON.stringify({...S, prev: 0}); if (setTake(sent.set)) { first = 'set'; toast(T('Your set is packed. Every tray shows what belongs where.'), {label: T('Undo'), action: undo, id: 'use'}); } } else if (/^#(minis$|give=)/.test(h) && PACK.items.length) { HIST.now = JSON.stringify({...S, prev: 0}); packRows('auto', true); first = 'minis'; } if (h) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  renderAll(); rebuild(); if (first === 'link') toast(T('Box opened.'), {label: T('Undo'), action: undo, id: 'use'});
  const [sh, ca] = await Promise.all([kvGet('shelf', null), kvGet('calc', null)]); SHOP.list = sh && Array.isArray(sh.list) ? sh.list : null; SHOP.calc = ca; if (SHOP.list) { swatches('cBox', 'box'); swatches('cLid', 'lid'); swatches('cArt', 'art'); } facts(); swStart(); if (document.fonts) document.fonts.ready.then(fitBar);
})();
