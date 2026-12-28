/* ================= the letter writer: a page of its own with the letterhead for kraft paper (letter/). It lies there encrypted and opens with the key of this device, so only its owner writes on this paper. The owner's offline file carries it inside ================= */
const letHas = () => SOLO ? !!FORGE_FILES['letter.enc'] : !!LOCK_KEY || !!lsGet('lmm-key-v1') || !!ssKey();
/* text: how a new letter begins */
async function letterOpen(text) {
  if (!SOLO || FORGE_FILES['letter.enc']) { if (!(await lockGate('gallery'))) return; } else { toast(T('The letter writer is not in this file.')); return; }
  try { if (text) sessionStorage.setItem('bm-letter-new', text); if (!SOLO && !lsGet('lmm-key-v1')) ssKey(lock64(new Uint8Array(await crypto.subtle.exportKey('raw', LOCK_KEY)))); } catch (e) { console.warn(e); }
  if (!SOLO) { location.href = 'letter/'; return; }
  try { const h = new TextDecoder().decode(await openEnc('letter.enc', LOCK_KEY)); document.open(); document.write(h.replace('<head>', '<head><script>window.FORGE_HOME=' + JSON.stringify(location.href.split('#')[0]).replace(/</g, '\\u003c') + '<\/script>')); document.close(); } catch (e) { console.error(e); toast(e.message); }
}
/* a letter to a customer: the greeting is there already */
const letterTo = who => letterOpen(LANG === 'tr' ? `Sevgili ${who || '…'},\n\n` : `Dear ${who || '…'},\n\n`);
act$('Workshop', 'Letter writer: your letterhead on A5 or A4', 'pencil', () => letterOpen(), null, letHas); HSETS.push({n:'Letter writer', d:'Write on your letterhead for kraft paper, A5 or A4, and get a black-ink PDF', icon:'pencil', run:() => letterOpen(), when:letHas});
/* kept for a journey without a connection as soon as this device may open it */
const letKeep = () => { if (!SOLO && LOCK_KEY && 'serviceWorker' in navigator && navigator.serviceWorker.controller) fetch(partURL('letter.enc')).catch(() => {}); };
document.addEventListener('forge-lock', () => { setTimeout(letKeep, 4000); if (VIEW === 'home') homeSets(); }); lockReady.then(() => { setTimeout(letKeep, 6000); if (VIEW === 'home') homeSets(); if (location.hash === '#letter') { history.replaceState(null, '', location.pathname + location.search); letterOpen(); } });
