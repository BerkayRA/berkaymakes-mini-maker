/* ---------- access: the Gallery and the print files open with different passwords ----------
   LOCK.g  the Gallery's key, checked against a known text; LOCK.x the print files' key wrapped by their own password;
   LOCK.gx the same print key wrapped by the Gallery's key, so whoever opens the Gallery can export too;
   LOCK.f  the key of the file print.enc, wrapped by the print key; LOCK.c the same file key, wrapped once for every customer.
   LOCK.w  the key of words.enc (own words under a base for two), wrapped by the Gallery's key; LOCK.c.w the customers who have it as well. */
const LOCK = __LOCK__;
const lockB = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const lock64 = u => btoa(String.fromCharCode(...u));
const SOLO = !!window.FORGE_FILES, OPEN = !!window.FORGE_OPEN;      // one file with everything inside; OPEN = its owner's copy, without passwords
let WKEY = OPEN || null, WORDS = null, wordsLoading = null, LOCK_KEY = OPEN || null, XKEY = OPEN || null, xKeep = null, lockWait = null, lockKind = 'gallery';      // XKEY opens print.enc; xKeep: what this device may keep to get it again
const hasCrypto = () => !!(window.crypto && crypto.subtle);
async function pwKey(pw, s, i, use) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', hash:'SHA-256', salt:lockB(s), iterations:i}, base, {name:'AES-GCM', length:256}, true, use || ['decrypt']);
}
const rawKey = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', true, ['decrypt']);
const openBox = async (key, v, c) => new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:lockB(v)}, key, lockB(c)));
async function lockCheck(key) { try { return new TextDecoder().decode(await openBox(key, LOCK.g.v, LOCK.g.c)) === 'berkaymakes-ok'; } catch (e) { return false; } }
const fileKey = async raw => LOCK.f ? rawKey(await openBox(await rawKey(raw), LOCK.f.v, LOCK.f.c)) : rawKey(raw);
async function xFromG(key) { try { return await fileKey(await openBox(key, LOCK.gx.v, LOCK.gx.c)); } catch (e) { return null; } }
/* a customer's own password: 12 letters and digits; capitals, spaces and dashes do not matter */
const cuNorm = s => String(s).toUpperCase().replace(/[^0-9A-Z]/g, ''), cuLike = s => !!LOCK.c && /^[2-9A-HJKMNP-TV-Z]{12}$/.test(cuNorm(s));
async function cuOpen(key) { for (const q of LOCK.c ? [...LOCK.c.l, ...(LOCK.c.w || [])] : []) try { XKEY = await rawKey(await openBox(key, q.v, q.c)); if (q.wc) WKEY = await rawKey(await openBox(key, q.wv, q.wc)); return q.n; } catch (e) {} return 0; }
async function wFromG(key) { try { return LOCK.w ? await rawKey(await openBox(key, LOCK.w.v, LOCK.w.c)) : null; } catch (e) { return null; } }
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { if (v !== null && typeof lsFull === 'function') lsFull(k); return false; } };
/* a key that is not to be kept lives in this tab only, so that coming back from the letter writer finds it (24l-letter.js) */
const ssKey = v => { try { if (v === undefined) return sessionStorage.getItem('lmm-key-v1'); v === null ? sessionStorage.removeItem('lmm-key-v1') : sessionStorage.setItem('lmm-key-v1', v); } catch (e) {} return null; };
const lockReady = (async () => { try { if (OPEN || !hasCrypto()) return;
  const r = lsGet('lmm-key-v1') || ssKey(); if (r) { const k = await rawKey(lockB(r)); if (await lockCheck(k)) { LOCK_KEY = k; XKEY = await xFromG(k); WKEY = await wFromG(k); } else { lsSet('lmm-key-v1', null); ssKey(null); } }
  const x = lsGet('forge-xkey-v1'); if (x && !XKEY) try { XKEY = await fileKey(lockB(x)); } catch (e) { lsSet('forge-xkey-v1', null); }
  const c = lsGet('forge-ckey-v1'); if (c && !XKEY && !(await cuOpen(await rawKey(lockB(c))))) lsSet('forge-ckey-v1', null); } catch (e) {} })();
const unlocked = kind => kind === 'print' ? !!XKEY : kind === 'words' ? !!WKEY : !!LOCK_KEY;
function lockEnd(ok) { $('lock').hidden = true; $('lockPw').value = ''; const w = lockWait, k = lockKind; lockWait = null; if (w) w(ok); if (k !== 'prove') lockChanged(); }
function lockChanged() { document.dispatchEvent(new Event('forge-lock')); if (WKEY && typeof wordsLoad === 'function') wordsLoad(); }      // the page of the archive has only the first part of this file
/* admin: the business side, costs and prices, orders, addresses, stock (22y-business.js). It opens with the Gallery's password */
const ADM_WHY = 'Costs and prices, orders, addresses, products and stock belong to the workshop. They open with the Gallery password.';
async function lockGate(kind = 'gallery', why) {
  await lockReady; if (unlocked(kind)) return true;
  return lockShow(kind, kind === 'print' ? 'Print files are locked' : kind === 'words' ? 'Own words are locked' : kind === 'admin' ? 'The Workshop is locked' : 'The Gallery is locked', why || T(kind === 'print' ? 'Drawing, the 3D preview and saving your own artwork are free. STL and 3MF files need a password from BerkayMakes.' : kind === 'words' ? 'Under every base stands BerkayMakes. Own words in its place need a password from BerkayMakes.' : kind === 'admin' ? ADM_WHY : 'Enter the Gallery password to continue.'), 'Unlock', 'Remember on this device', true);
}
/* the Gallery password once more, although the Gallery is open: before anything that changes the Gallery itself. The tick spares the question for a quarter of an hour, in this window only */
let lockFree = 0;
async function lockProve(why, go) { await lockReady; if (OPEN || !hasCrypto() || Date.now() < lockFree) return true; return lockShow('prove', 'Gallery password', why, go, 'Do not ask again for 15 minutes', false); }
function lockShow(kind, title, why, go, keep, on) {
  if (lockWait) lockEnd(false); lockKind = kind; $('lockTitle').textContent = T(title); $('lockWhy').textContent = why; $('lockGo').textContent = T(go); $('lockKeep').checked = on; $('lockKeep').parentElement.querySelector('span').textContent = T(keep); $('lock').classList.toggle('prove', kind === 'prove');
  $('lockMsg').textContent = hasCrypto() ? '' : T('This needs a secure (https) connection.');
  $('lock').hidden = false; setTimeout(() => { try { $('lockPw').focus(); } catch (e) {} }, 50);
  return new Promise(res => { lockWait = res; });
}
async function lockTry(pw) {                       // the Gallery password opens both; the exports password and a customer's own one only the print files
  if (cuLike(pw)) { const ck = await pwKey(cuNorm(pw), LOCK.c.s, LOCK.c.i); if (await cuOpen(ck)) { xKeep = ['forge-ckey-v1', new Uint8Array(await crypto.subtle.exportKey('raw', ck))]; return 'print'; } }
  const gk = await pwKey(pw, LOCK.g.s, LOCK.g.i);
  if (await lockCheck(gk)) { LOCK_KEY = gk; XKEY = await xFromG(gk); WKEY = await wFromG(gk); return 'gallery'; }
  if (LOCK.x) try { const xk = await pwKey(pw, LOCK.x.s, LOCK.x.i); const p = await openBox(xk, LOCK.x.v, LOCK.x.c); XKEY = await fileKey(p); xKeep = ['forge-xkey-v1', p]; return 'print'; } catch (e) {}
  return null;
}
$('lockForm').addEventListener('submit', async e => {
  e.preventDefault(); const pw = $('lockPw').value; if (!pw || !hasCrypto()) return;
  $('lockGo').disabled = true; $('lockMsg').textContent = T('Checking…');
  const no = t => { $('lockMsg').textContent = T(t); const b = $('lockForm'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); $('lockPw').select(); };
  try { if (lockKind === 'prove') { if (await lockCheck(await pwKey(pw, LOCK.g.s, LOCK.g.i))) { if ($('lockKeep').checked) lockFree = Date.now() + 9e5; lockEnd(true); } else no('Wrong password.'); return; }
    const got = await lockTry(pw);
    if (got && $('lockKeep').checked) try {
      if (got === 'gallery') lsSet('lmm-key-v1', lock64(new Uint8Array(await crypto.subtle.exportKey('raw', LOCK_KEY))));
      else lsSet(xKeep[0], lock64(xKeep[1])); } catch (er) {}
    if (got && unlocked(lockKind)) lockEnd(true);
    else { no(got ? lockKind === 'words' ? 'That password opens print files, not own words under a base.' : lockKind === 'admin' ? 'That password opens print files, not the Workshop.' : 'That password opens print files, not the Gallery.' : 'Wrong password.'); if (got) lockChanged(); } }
  finally { $('lockGo').disabled = false; }
});
$('lockCancel').onclick = () => lockEnd(false);
$('lockEye').onclick = () => { const i = $('lockPw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; $('lockEye').setAttribute('aria-pressed', on); i.focus(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('lock').hidden) { e.stopImmediatePropagation(); lockEnd(false); } }, true);
function lockForget() { lockFree = 0; WKEY = null; WORDS = null; wordsLoading = null; LOCK_KEY = null; XKEY = null; XP = null; xpLoading = null; ssKey(null); lsSet('lmm-key-v1', null); lsSet('forge-xkey-v1', null); lsSet('forge-ckey-v1', null); hubForget(); GAL.data = null; GAL.loading = null; GAL.cards.clear(); GAL.chunks.clear(); lockChanged(); }

/* an encrypted file of the app: "LMM1", 12-byte iv, AES-GCM over gzip ("LMM2": over data that is packed already). Offline files carry it inside the page instead. */
const partURL = f => { const p = window.FORGE_PARTS && FORGE_PARTS[f]; return p ? f + '?v=' + p[1] : f; };      // name and checksum, see sw.js
async function encBytes(url) {
  if (SOLO && FORGE_FILES[url]) { if (document.readyState === 'loading') await new Promise(r => addEventListener('DOMContentLoaded', r, {once:true})); return lockB(document.getElementById('file:' + url).textContent); }
  const r = await fetch(partURL(url)); if (!r.ok) throw new Error('HTTP ' + r.status); return new Uint8Array(await r.arrayBuffer());
}
async function openEnc(url, key) {
  const buf = await encBytes(url); if (OPEN) return gunzip(buf); const kind = String.fromCharCode(...buf.subarray(0, 4)); if (kind !== 'LMM1' && kind !== 'LMM2') throw new Error('bad file'); if (!key) throw new Error('locked');
  const raw = new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:buf.subarray(4, 16)}, key, buf.subarray(16))); return kind === 'LMM2' ? raw : gunzip(raw);
}

/* ---------- print files: the code that makes them arrives with its key ---------- */
let XP = null, xpLoading = null;
function xpEval(src) { return eval(src); }          // direct eval, so the loaded code sees this page's names
function xpLoad() {
  if (XP) return Promise.resolve(XP); if (!XKEY) return Promise.resolve(null);
  if (!xpLoading) xpLoading = openEnc('print.enc', XKEY).then(u => (XP = xpEval(new TextDecoder().decode(u)))).catch(e => { xpLoading = null; console.error(e); return null; });
  return xpLoading;
}
/* own words under a base for two (06eb-duo.js): the code that sets them. Without it the wordmark stands there */
const wordsOn = () => !!WORDS;
function wordsLoad() {
  if (WORDS) return Promise.resolve(WORDS); if (!WKEY) return Promise.resolve(null);
  if (!wordsLoading) wordsLoading = openEnc('words.enc', WKEY).then(u => { WORDS = xpEval(new TextDecoder().decode(u)); document.dispatchEvent(new Event('forge-words')); return WORDS; }).catch(e => { wordsLoading = null; console.error(e); return null; }); return wordsLoading;
}
lockReady.then(() => { if (WKEY) wordsLoad(); });
async function xp(say) {
  if (!(await lockGate('print'))) { say(T('Print files need the exports password.')); return null; } if (WKEY) await wordsLoad();
  const x = await xpLoad(); if (!x) say(T('The print files could not start. Connect to the internet once, then try again.')); return x;
}
