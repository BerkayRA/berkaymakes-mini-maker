/* Layered Mini Maker — offline copy.
   Serves the saved copy first (instant, works with no signal) and refreshes it in the background,
   so an updated index.html shows up on the launch after next. To push an update at once (the app then
   offers a "Reload" button), also bump VERSION below when you upload new files. */
const VERSION = 'lmm-2026-12-22-01';
const FILES = ['./', 'index.html', 'three.min.js', 'gallery.enc', 'exporter.enc', 'manifest.webmanifest',
  'gal/ds24.enc', 'gal/cd1.enc', 'gal/ds25.enc', 'gal/cd2.enc', 'gal/ds26.enc', 'gal/cd3.enc', 'gal/ds27.enc', 'gal/cd4.enc', 'gal/ds28.enc', 'gal/cd5.enc', 'gal/ds29.enc', 'gal/cd6.enc', 'gal/ds30.enc', 'gal/cd7.enc', 'gal/ds31.enc', 'gal/ds32.enc', 'gal/ds33.enc', 'gal/ds34.enc', 'gal/ds35.enc', 'gal/ds36.enc', 'gal/ds37.enc', 'gal/ds38.enc', 'gal/ds39.enc', 'gal/ds40.enc', 'gal/ds41.enc', 'gal/ds42.enc', 'gal/ds43.enc', 'gal/ds44.enc', 'gal/ds45.enc', 'gal/ds46.enc', 'gal/vd21.enc', 'gal/hl.enc', 'gal/med.enc', 'gal/phx.enc', 'gal/cs2.enc', 'gal/hh4.enc', 'gal/rh3.enc', 'gal/nov.enc', 'gal/sea.enc',
  'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'favicon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('lmm-') && k !== VERSION) await caches.delete(k);   // leave the box maker's cache alone
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.startsWith(new URL('box/', self.registration.scope).pathname)) return;   // the box maker has its own offline copy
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
