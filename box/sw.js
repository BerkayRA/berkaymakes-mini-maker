/* The Box Maker used to keep an offline copy of its own. The suite's worker (../sw.js) keeps it now, so this one tidies up,
   leaves, and lets the open page load the current version. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('lmbox-')) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({type: 'window'})) { try { await c.navigate(c.url); } catch (err) {} }
})()));
