/* ================= the newest version =================
   With a connection the service worker hands out the newest page by itself (src/sw.js). This part is for a page that is open while a new version arrives, or that came from the kept copy because the connection was slow:
   nobody has touched it yet: it is loaded again at once; somebody is working in it: a note with a button. The Forge, the Box Maker and the Archive share it. */
const BUILD = '__BUILD__';
function keepFresh(url, scope, got) {
  const N = navigator.serviceWorker, had = !!N.controller; let asked = false, used = false, gone = false; for (const k of ['pointerdown', 'keydown', 'input']) addEventListener(k, () => { used = true; }, {capture:true, once:true, passive:true});
  const again = () => { if (!gone) { gone = true; location.reload(); } }, tell = run => toast(T('A new version is ready.'), {sticky:true, id:'sw', label:T('Reload'), action:run});
  /* the version that a worker belongs to; workers from before this file do not answer */
  const say = w => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(String(e.data)); setTimeout(() => ok(''), 1500); w.postMessage('version', [c.port2]); });
  const offer = async w => { const same = await say(w) === BUILD, go = () => { asked = !same; w.postMessage('skip'); }; if (same || !used) go(); else tell(go); };
  N.addEventListener('controllerchange', async () => { if (!had || !N.controller) return; if (asked) { again(); return; } if (await say(N.controller) === BUILD) return; if (used) tell(again); else again(); });
  return N.register(url, scope ? {scope} : {}).then(reg => { const watch = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && N.controller) offer(w); }); }; if (reg.waiting && N.controller) offer(reg.waiting); watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing)); document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); }); if (got) got(reg); });
}
