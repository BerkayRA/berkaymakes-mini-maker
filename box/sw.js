/* Layered Mini Box Maker — offline copy. Serves the saved copy first and refreshes it in the background;
   bump VERSION when files change so installed copies pick the update up. */
const VERSION = 'lmbox-2026-12-14-01';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'vendor/three.module.min.js', 'vendor/jsm/controls/OrbitControls.js',
  'vendor/manifold.js', 'vendor/fflate.js', '../icon-192.png', '../icon-512.png', '../favicon.png', '../apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('lmbox-') && k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  const nav = req.mode === 'navigate';
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const key = nav ? 'index.html' : req;
    const hit = await cache.match(key, {ignoreSearch: nav});
    const fresh = fetch(req).then(r => { if (r && r.ok && r.type === 'basic') cache.put(key, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(fresh); return hit; }
    return (await fresh) || (nav ? cache.match('index.html') : Response.error());
  })());
});
