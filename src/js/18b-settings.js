/* ================= Settings: language, theme, offline copy, passwords, backup ================= */
const APP_VERSION = '__VERSION__', OFF = {ready:false, prompt:null, reg:null};
function setTheme(t) { lsSet('forge-theme', t); const r = t === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t; root.setAttribute('data-theme', r); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = r === 'light' ? '#E6D9B8' : '#0E0B0A'; document.querySelectorAll('#themeSw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); }
$('themeSw').onclick = e => { const b = e.target.closest('button'); if (b) setTheme(b.dataset.t); };
try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (lsGet('forge-theme') === 'auto') setTheme('auto'); }); } catch (e) {}
function settingsDraw() {
  setTheme(lsGet('forge-theme') || 'dark'); $('verTxt').textContent = APP_VERSION; $('setKeys').innerHTML = FINE ? keysHTML() + (HASTOUCH ? gestHTML(true) : '') : gestHTML(); $('setKeysHead').textContent = T(FINE ? 'Keyboard' : 'Gestures');
  const box = $('setLocks'); box.innerHTML = ''; const line = (n, on, kind, d) => { const r = document.createElement('div'); r.className = 'lockline'; r.innerHTML = `${ic(on ? 'unlock' : 'lock')}<span class="grow"><b>${esc(T(n))}</b><small>${esc(T(d))}</small></span>`; if (!on) { const b = document.createElement('button'); b.type = 'button'; b.textContent = T('Unlock'); b.onclick = async () => { await lockGate(kind); settingsDraw(); }; r.append(b); } else r.append(Object.assign(document.createElement('span'), {className:'badge ok', textContent:T('open')})); box.append(r); };
  if (OPEN) { const p = document.createElement('p'); p.className = 'note'; p.textContent = T('This is your own offline copy: nothing in it needs a password, so keep the file to yourself.'); box.append(p); }
  else { if (!window.FORGE_LEAN) line('Gallery', !!LOCK_KEY, 'gallery', 'The BerkayMakes collections, their earlier versions and the Archive'); line('Print files', !!XKEY, 'print', 'STL, 3MF and Bambu Studio projects');
    if (LOCK_KEY || XKEY) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = ic('lock') + `<span>${esc(T('Forget the passwords on this device'))}</span>`; b.onclick = () => { lockForget(); settingsDraw(); toast(T('Locked.')); }; box.append(b); } }
  offDraw(); ofDraw(); cuDraw();
}
onShow.settings = settingsDraw; document.addEventListener('forge-lock', () => { if (VIEW === 'settings') settingsDraw(); });
$('bkSave').onclick = backupSave; $('bkLoad').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) fileImport(f); };

/* ---- the offline copy: the app keeps itself; collections are kept when you ask, or as you open them. The whole section opens with the Gallery password ---- */
const PARTS = 'forge-parts-v1';
const mb = b => b > 1e6 ? T('{0} MB', (b / 1e6).toFixed(b > 1e7 ? 0 : 1)) : T('{0} KB', Math.max(1, Math.round(b / 1e3)));
async function partHave() { try { const c = await caches.open(PARTS), s = new Set(); for (const r of await c.keys()) s.add(r.url); return s; } catch (e) { return new Set(); } }
const partFull = f => new URL(partURL(f), document.baseURI).href;
let offRun = 0;
async function offDraw() {
  const my = ++offRun, shut = !LOCK_KEY && !SOLO, lock = $('offLock'); $('offOpen').hidden = shut; lock.hidden = !shut; lock.innerHTML = ''; if (shut) { const r = el$('div', 'lockline', `${ic('lock')}<span class="grow"><b>${esc(T('Locked'))}</b><small>${esc(T('This part opens with the Gallery password.'))}</small></span>`), b = el$('button', '', esc(T('Unlock'))); b.type = 'button'; b.onclick = async () => { await lockGate('gallery'); settingsDraw(); }; r.append(b); lock.append(r); return; }
  const file = location.protocol === 'file:', sw = 'serviceWorker' in navigator && !file; $('offCheck').hidden = !sw;
  $('offText').textContent = T(file ? 'This is the offline file: everything it needs is inside it.' : OFF.ready ? 'The app is saved on this device and opens without a connection.' : sw ? 'The app is being saved on this device.' : 'This browser cannot keep an offline copy. Use the offline file instead.');
  $('offInstall').hidden = !OFF.prompt; const box = $('offParts'); box.innerHTML = '';
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || ''))) if (!STANDALONE && !file) { const p = document.createElement('p'); p.className = 'note'; p.textContent = T('On iPhone and iPad: tap Share, then Add to Home Screen, and open it once from the new icon.'); box.append(p); }
  if (!SOLO) { const p = document.createElement('p'); p.className = 'note'; p.innerHTML = `${esc(T('On an old iPad or iPhone, from iOS 9 on, this same address opens a small edition for drawing:'))} <a href="classic/">Forge Classic</a>`; box.append(p); }
  if (!sw || !LOCK_KEY) return; try { await galLoad(); } catch (e) { return; } const have = await partHave(); if (my !== offRun) return; const size = f => ((window.FORGE_PARTS || {})[f] || [0])[0];
  if (window.FORGE_ARCHIVE) { const r = document.createElement('div'); r.className = 'lockline'; r.innerHTML = `${ic('archive')}<span class="grow"><b>${esc(T('Archive'))}</b><small>${esc(T('Kept family by family, on its own page'))}</small></span><a class="btn" href="archive/#offline">${esc(T('Open'))}</a>`; box.append(r); }
  const packs = [['The latest collections', galChunksOf('all').map(c => c.f)], ['Every earlier version', GAL.data.chunks.filter(c => !c.a).map(c => c.f)], ['3D models', (GAL.data.sculpts || []).map(s => s.f)]];
  for (const [n, fs] of packs) { if (!fs.length) continue; const miss = fs.filter(f => !have.has(partFull(f))), tot = fs.reduce((s, f) => s + size(f), 0), left = miss.reduce((s, f) => s + size(f), 0), r = document.createElement('div'); r.className = 'lockline'; r.innerHTML = `${ic(miss.length ? 'cloud' : 'check')}<span class="grow"><b>${esc(T(n))}</b><small>${esc(miss.length ? T('{0} of {1} still online', mb(left), mb(tot)) : T('kept on this device, {0}', mb(tot)))}</small></span>`;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = T(miss.length ? 'Keep offline' : 'Remove'); b.onclick = async () => { b.disabled = true; const c = await caches.open(PARTS); if (miss.length) { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {} let k = 0; for (const f of miss) { b.textContent = `${++k} / ${miss.length}`; try { const u = partFull(f), q = await fetch(u); if (!q.ok) throw 0; if (!(await c.match(u))) await c.put(u, q); } catch (e) { toast(T('The connection dropped. Press Keep offline again to go on.')); break; } } } else for (const f of fs) await c.delete(partFull(f)); offDraw(); }; r.append(b); box.append(r); }
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); OFF.prompt = e; if (VIEW === 'settings') offDraw(); });
$('offInstall').onclick = async () => { if (OFF.prompt) { OFF.prompt.prompt(); await OFF.prompt.userChoice; OFF.prompt = null; offDraw(); } };
$('offCheck').onclick = async () => { const m = $('offMsg'); if (!OFF.reg) { m.textContent = T('The offline copy is not ready yet.'); return; } m.textContent = T('Checking…'); try { await OFF.reg.update(); m.textContent = OFF.reg.waiting || OFF.reg.installing ? T('A new version is ready.') : T('You have the newest version.'); } catch (e) { m.textContent = T('No connection right now.'); } };
function swStart() {
  if (!('serviceWorker' in navigator) || (location.protocol !== 'https:' && location.hostname !== 'localhost') || SOLO) return; let reloading = false; const had = !!navigator.serviceWorker.controller;
  const offer = w => toast(T('A new version is ready.'), {sticky:true, id:'sw', label:T('Reload'), action:() => w.postMessage('skip')});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => { OFF.reg = reg; const watch = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting); watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing));
    navigator.serviceWorker.ready.then(() => { OFF.ready = true; if (VIEW === 'home') homeDraw(); if (VIEW === 'settings') offDraw(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); }); }).catch(e => console.warn('offline copy unavailable', e));
}
