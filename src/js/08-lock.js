/* ---------- access: the Gallery and the print files open with different passwords ----------
   LOCK.g  the Gallery's key, checked against a known text; LOCK.x the print files' key wrapped by their own password;
   LOCK.gx the same print key wrapped by the Gallery's key, so whoever opens the Gallery can export too. */
const LOCK = __LOCK__;
const lockB = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const lock64 = u => btoa(String.fromCharCode(...u));
const SOLO = !!window.FORGE_FILES, OPEN = !!window.FORGE_OPEN;      // one file with everything inside; OPEN = its owner's copy, without passwords
let LOCK_KEY = OPEN || null, XKEY = OPEN || null, lockWait = null, lockKind = 'gallery';
const hasCrypto = () => !!(window.crypto && crypto.subtle);
async function pwKey(pw, s, i, use) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', hash:'SHA-256', salt:lockB(s), iterations:i}, base, {name:'AES-GCM', length:256}, true, use || ['decrypt']);
}
const rawKey = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', true, ['decrypt']);
const openBox = async (key, v, c) => new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:lockB(v)}, key, lockB(c)));
async function lockCheck(key) { try { return new TextDecoder().decode(await openBox(key, LOCK.g.v, LOCK.g.c)) === 'berkaymakes-ok'; } catch (e) { return false; } }
async function xFromG(key) { try { return await rawKey(await openBox(key, LOCK.gx.v, LOCK.gx.c)); } catch (e) { return null; } }
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const lockReady = (async () => { try { if (OPEN || !hasCrypto()) return;
  const r = lsGet('lmm-key-v1'); if (r) { const k = await rawKey(lockB(r)); if (await lockCheck(k)) { LOCK_KEY = k; XKEY = await xFromG(k); } else lsSet('lmm-key-v1', null); }
  const x = lsGet('forge-xkey-v1'); if (x && !XKEY) XKEY = await rawKey(lockB(x)); } catch (e) {} })();
const unlocked = kind => kind === 'print' ? !!XKEY : !!LOCK_KEY;
function lockEnd(ok) { $('lock').hidden = true; $('lockPw').value = ''; const w = lockWait; lockWait = null; if (w) w(ok); lockChanged(); }
function lockChanged() { document.dispatchEvent(new Event('forge-lock')); }
async function lockGate(kind = 'gallery') {
  await lockReady; if (unlocked(kind)) return true;
  if (lockWait) lockEnd(false); lockKind = kind;
  $('lockTitle').textContent = T(kind === 'print' ? 'Print files are locked' : 'The Gallery is locked');
  $('lockWhy').textContent = T(kind === 'print' ? 'Drawing, the 3D preview and saving your own artwork are free. STL and 3MF files need the exports password.' : 'Enter the Gallery password to continue.');
  $('lockMsg').textContent = hasCrypto() ? '' : T('This needs a secure (https) connection.');
  $('lock').hidden = false; setTimeout(() => { try { $('lockPw').focus(); } catch (e) {} }, 50);
  return new Promise(res => { lockWait = res; });
}
async function lockTry(pw) {                       // the Gallery password opens both; the exports password only the print files
  const gk = await pwKey(pw, LOCK.g.s, LOCK.g.i);
  if (await lockCheck(gk)) { LOCK_KEY = gk; XKEY = await xFromG(gk); return 'gallery'; }
  if (LOCK.x) try { const xk = await pwKey(pw, LOCK.x.s, LOCK.x.i); XKEY = await rawKey(await openBox(xk, LOCK.x.v, LOCK.x.c)); return 'print'; } catch (e) {}
  return null;
}
$('lockForm').addEventListener('submit', async e => {
  e.preventDefault(); const pw = $('lockPw').value; if (!pw || !hasCrypto()) return;
  $('lockGo').disabled = true; $('lockMsg').textContent = T('Checking…');
  try { const got = await lockTry(pw);
    if (got && $('lockKeep').checked) try {
      if (got === 'gallery') lsSet('lmm-key-v1', lock64(new Uint8Array(await crypto.subtle.exportKey('raw', LOCK_KEY))));
      else lsSet('forge-xkey-v1', lock64(new Uint8Array(await crypto.subtle.exportKey('raw', XKEY)))); } catch (er) {}
    if (got && unlocked(lockKind)) lockEnd(true);
    else { $('lockMsg').textContent = T(got ? 'That password opens print files, not the Gallery.' : 'Wrong password.'); if (got) lockChanged();
      const b = $('lockForm'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); $('lockPw').select(); } }
  finally { $('lockGo').disabled = false; }
});
$('lockCancel').onclick = () => lockEnd(false);
$('lockEye').onclick = () => { const i = $('lockPw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; $('lockEye').setAttribute('aria-pressed', on); i.focus(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('lock').hidden) { e.stopImmediatePropagation(); lockEnd(false); } }, true);
function lockForget() { LOCK_KEY = null; XKEY = null; XP = null; xpLoading = null; lsSet('lmm-key-v1', null); lsSet('forge-xkey-v1', null); GAL.data = null; GAL.loading = null; GAL.cards.clear(); GAL.chunks.clear(); lockChanged(); }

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
async function xp(say) {
  if (!(await lockGate('print'))) { say(T('Print files need the exports password.')); return null; }
  const x = await xpLoad(); if (!x) say(T('The print files could not start. Connect to the internet once, then try again.')); return x;
}
