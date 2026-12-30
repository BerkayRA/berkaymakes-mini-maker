/* ---------- start ---------- */
for (const el of [$('edOpts'), $('mChips'), $('factBar')]) sideScroll(el);
document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(() => { try { draw3(); if (S.grid) draw2(); } catch (e) {} }); });
addEventListener('focus', () => requestAnimationFrame(() => { try { draw3(); if (S.grid) draw2(); } catch (e) {} }));
onShow.draw = fresh => { edPanel(); requestAnimationFrame(() => { edFit(fresh && !!E.fitted); edDraw(); }); if (!lsGet('lmm-m-help') && form() === 'phone') { lsSet('lmm-m-help', '1'); setTimeout(() => { if ($('edHelp').hidden) toggleHelp(); }, 400); } };
onShow.mini = async () => { if (LINKED) await syncMini(); renderUI(); requestAnimationFrame(() => { draw2(); draw3(); }); };
new ResizeObserver(() => { if (!$('tabEditor').hidden && ec.clientWidth) { const k = ec.clientWidth + 'x' + ec.clientHeight; if (k !== E.fitKey) { const [w, h] = (E.fitKey || '0x0').split('x').map(Number); E.fitKey = k; if (Math.abs(w - ec.clientWidth) > 30 || Math.abs(h - ec.clientHeight) > 60) edFit(); edDraw(); } } }).observe(ec);
act$('Make', 'New drawing', 'plus', () => { drawNew(); go('draw'); }); act$('Make', 'Keep in My minis', 'heart', docKeep, ['Ctrl', 'S']);
act$('Make', 'Print files', 'down', () => { go('mini'); $('dl').click(); }); act$('Make', 'Share a picture', 'share', () => { go('mini'); shareMini(); }); act$('Make', 'Link and QR code', 'qr', () => shareLink(docSnap()));
act$('Drawing', 'Auto-outline', 'outline', () => { go('draw'); setPage('front'); autoOutline(); }); act$('Drawing', 'Add ground line', 'ground', () => { go('draw'); setPage('front'); addGround(); }); act$('Drawing', 'Switch front · back', 'flipH', () => { go('draw'); setPage(E.page === 'front' ? 'back' : 'front'); }, ['P']);
act$('App', 'Shortcuts and gestures', 'keyboard', toggleHelp, ['?']); act$('App', 'Settings', 'settings', () => go('settings')); act$('App', 'Dark or light theme', 'sun', () => setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'));
act$('App', 'English / Türkçe', 'globe', () => setLang(LANG === 'tr' ? 'en' : 'tr')); act$('App', 'Save a backup', 'down', backupSave);
collectStatic(document.body);
function setLang(l) { LANG = l; lsSet('lmm-lang', l); applyStatic(); hideTip(); if (S.grid) { MODEL = buildModel(); renderUI(); draw2(); } taskBar(); edPanel(); edDraw(); docState(); $('status').textContent = ''; $('edMsg').textContent = ''; viewHint(); if (VIEW && onShow[VIEW]) onShow[VIEW](true); go(VIEW, true); fitBars(); }
function viewHint() { $('viewHint').textContent = T(FINE ? 'Drag to orbit · scroll to zoom · double-click to reset' : 'Drag to orbit · pinch to zoom · double-tap to reset'); }
$('langSw').onclick = e => { const b = e.target.closest('button'); if (b) setLang(b.dataset.l); };
setTheme(lsGet('forge-theme') || 'dark'); applyStatic(); viewHint(); refGrid(); initThree(); edInit(); applyForm(true);
if (!matchMedia('(any-pointer: fine)').matches) root.classList.add('touch');
window.__forge = {go, get view() { return VIEW; }, S, E, get MODEL() { return MODEL; }, GAL, DOCS, TR, MISSING, STATIC, T, setLang, syncMini, docOpen, docKeep, docSnap, galDoc, galOpen, galPick, galLoad, galChunk, itSet, buildModel, reload, xp, linkFor, openHash, lockTry, get unlocked() { return [!!LOCK_KEY, !!XKEY]; }, sideSVG, estimate, V, drawNew, kvGet, kvSet, exp:{}};
if (location.hostname === 'localhost') window.__forge.ev = src => ADM && ADM.ev ? ADM.ev(src) : eval(src);      // tests only
if (/^#(make|how)=/.test(location.hash)) loadWordmark().catch(e => console.error(e)).then(() => /^#how=/.test(location.hash) ? hwPage(location.hash.slice(5)) : mtoPage(location.hash.slice(6))).catch(e => console.error(e)).then(() => document.dispatchEvent(new Event('forge-ready')));      // a customer: only their page, nothing of the workshop
else { const h = location.hash.slice(1), start = VIEWS[h] ? h : h === 'editor' ? 'draw' : lsGet('forge-view') && VIEWS[lsGet('forge-view')] ? lsGet('forge-view') : 'home';
  loadWordmark().catch(e => console.error(e)).then(async () => { LINKED = false; await syncMini({col:null}).catch(e => console.error(e)); if (!S.grid) await reload(true); go(start, true); docState(); await docsLoad(); docState(); homeDraw(); if (!VIEWS[h] && h) openHash(h); swStart(); document.dispatchEvent(new Event('forge-ready')); if (document.fonts) document.fonts.ready.then(fitBars); }); }
