/* BerkayMakes Forge: offline copy (built by tools/build.mjs from src/sw.js, do not edit sw.js itself).
   The app's own files are kept per version. The big data files live in one store that outlives versions, each under
   its name and a checksum (name?v=checksum), so a page always reads the data it was built with and nothing is
   downloaded twice. */
const VERSION = "forge-2026.12.25-39e6aee9", PARTS = 'forge-parts-v1';
const SHELL = ["./","index.html","box/index.html","box/engine.js","box/manifest.webmanifest","three.min.js","manifest.webmanifest","fonts/germania-one.woff2","fonts/alegreya.woff2","fonts/grenze-gotisch.woff2","fonts/ibm-plex-mono.woff2","apple-touch-icon.png","icon-192.png","icon-512.png","icon-maskable-512.png","favicon.png"];
const KEEP = ["print.enc"];        // data files every visitor needs offline
const TAGS = {"print.enc":"9386c56dc2","gallery.enc":"79a077e43a","gal/3d-berserker.enc":"0b80acc0e8","gal/3d-kuo-hunched-nl-v1.enc":"f9968d10ff","gal/3d-kuo-hunched-nl.enc":"79d698e46f","gal/3d-kuo-hunched-v1.enc":"961f80ffe0","gal/3d-kuo-hunched.enc":"06a8bdaaf5","gal/3d-kuo-standing-v1.enc":"ccc9aa2f3b","gal/3d-kuo-standing.enc":"218af93974","gal/cd1.enc":"39c1c04bd5","gal/cd2.enc":"1210aa384f","gal/cd3.enc":"130469d522","gal/cd4.enc":"c2471df690","gal/cd5.enc":"43175767dc","gal/cd6.enc":"8a02c20b08","gal/cd7.enc":"c4bdf2e7a4","gal/cs2.enc":"1abd21e0a0","gal/ds1.enc":"259fb239a6","gal/ds10.enc":"601fddae23","gal/ds11.enc":"5e6cfad8c9","gal/ds12.enc":"b00b9e497f","gal/ds13.enc":"9cd69ba864","gal/ds14.enc":"2311b82750","gal/ds15.enc":"6ae2fd9ac7","gal/ds16.enc":"bc9b661488","gal/ds17.enc":"48243aab25","gal/ds18.enc":"f8a0b514bc","gal/ds19.enc":"48275f724a","gal/ds2.enc":"f88975761d","gal/ds20.enc":"30718ec1cf","gal/ds21.enc":"f231b2d942","gal/ds22.enc":"16067b66be","gal/ds23.enc":"a6a1eaee76","gal/ds24.enc":"3089b753a0","gal/ds25.enc":"b96a84826d","gal/ds26.enc":"dab290fe73","gal/ds27.enc":"08a2e1a56f","gal/ds28.enc":"e63ac6da5c","gal/ds29.enc":"eb53a45ed8","gal/ds30.enc":"0c4ebab97e","gal/ds31.enc":"943e48320f","gal/ds32.enc":"99aeb81e06","gal/ds33.enc":"0f8d0411af","gal/ds34.enc":"ce7e58e681","gal/ds35.enc":"2e2bc037c6","gal/ds36.enc":"aad0531b95","gal/ds37.enc":"5eb353e15b","gal/ds38.enc":"96dbdbe292","gal/ds39.enc":"42c3c0f2fb","gal/ds4.enc":"691aeed91e","gal/ds40.enc":"f476407808","gal/ds41.enc":"0065cfb930","gal/ds42.enc":"57861fb995","gal/ds43.enc":"9a5549dcd5","gal/ds44.enc":"4c13a05768","gal/ds45.enc":"7672651f12","gal/ds46.enc":"c47e667b79","gal/ds5.enc":"f48cb3b61c","gal/ds6.enc":"407b400100","gal/ds7.enc":"813d1f8bc4","gal/ds8.enc":"a65ddb2b96","gal/ds9.enc":"58ba34daf9","gal/hh4.enc":"28813d27ef","gal/hl.enc":"f3c7795276","gal/med.enc":"47d9adc534","gal/nov-old-cre.enc":"3e8c8ec89f","gal/nov-old-hero.enc":"33e350c187","gal/nov.enc":"ca22c54808","gal/old-cre.enc":"231228c9ca","gal/old-cs-phx.enc":"8afd4ebb2c","gal/old-hero.enc":"d28e6c751b","gal/phx.enc":"99e1032040","gal/rc-old.enc":"7fab89c127","gal/rh-v1.enc":"34283ffccd","gal/rh-v2.enc":"20473d5124","gal/rh-v2t.enc":"6f9e8ce74c","gal/rh-x.enc":"2c72e09070","gal/rh3.enc":"ed4cde0e72","gal/sea-old.enc":"f5926d8f52","gal/sea.enc":"2a573adce2","gal/vd1.enc":"8d7d6e4533","gal/vd10.enc":"4657f2d9b2","gal/vd11.enc":"2090310dda","gal/vd12.enc":"c5d7840239","gal/vd13.enc":"f8e044205c","gal/vd15.enc":"57b64c35fb","gal/vd16.enc":"b6131a357c","gal/vd17.enc":"681fe8b3dc","gal/vd19.enc":"362569e7d3","gal/vd2.enc":"fbfcb29593","gal/vd20.enc":"cdc802ae52","gal/vd21.enc":"e1f59965e0","gal/vd3.enc":"a11803ae6a","gal/vd4.enc":"fe25ad2801","gal/vd5.enc":"c7067e2703","gal/vd6.enc":"75c833569f","gal/vd7.enc":"972a9404b9","gal/vd8.enc":"17bb134196","gal/vd9.enc":"9ef845726a"};       // data file -> checksum
const scope = new URL(self.registration.scope);
const rel = url => { const u = new URL(url); return u.origin === scope.origin && u.pathname.startsWith(scope.pathname) ? u.pathname.slice(scope.pathname.length) : null; };
const keyOf = f => f + '?v=' + TAGS[f], current = r => { const f = rel(r.url); return !!f && !!TAGS[f] && new URL(r.url).search === '?v=' + TAGS[f]; };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

self.addEventListener('install', e => { e.waitUntil((async () => {
  const c = await caches.open(VERSION); await c.addAll(SHELL.map(f => new Request(f, {cache:'reload'})));
  const p = await caches.open(PARTS), want = new Set(KEEP);
  for (const r of await p.keys()) { const f = rel(r.url); if (f && TAGS[f] && !current(r)) want.add(f); }            // kept files that changed are fetched again, so they stay kept
  for (const k of await caches.keys()) if (k.startsWith('lmm-')) { const old = await caches.open(k);               // the same for files kept by the earlier app
    for (const r of await old.keys()) { const f = rel(r.url); if (!f || !TAGS[f] || want.has(f)) continue; const q = await old.match(r); if (q && !hex(await crypto.subtle.digest('SHA-256', await q.arrayBuffer())).startsWith(TAGS[f])) want.add(f); } }
  for (const f of want) if (!(await p.match(keyOf(f)))) try { const r = await fetch(keyOf(f), {cache:'reload'}); if (r.ok) await p.put(keyOf(f), r); else throw new Error(f); } catch (err) { if (KEEP.includes(f)) throw err; }
})()); });

self.addEventListener('activate', e => { e.waitUntil((async () => {
  const p = await caches.open(PARTS);
  for (const k of await caches.keys()) {
    if (k.startsWith('lmm-')) {                      // copies made by the earlier app move over when they are still the same
      const old = await caches.open(k);
      for (const r of await old.keys()) { const f = rel(r.url); if (!f || !TAGS[f] || await p.match(keyOf(f))) continue; const q = await old.match(r); if (!q) continue;
        if (hex(await crypto.subtle.digest('SHA-256', await q.clone().arrayBuffer())).startsWith(TAGS[f])) await p.put(keyOf(f), q); }
      await caches.delete(k);
    } else if (k.startsWith('forge-2') && k !== VERSION) await caches.delete(k);
  }
  for (const r of await p.keys()) if (!current(r)) await p.delete(r);
  await self.clients.claim();
})()); });

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return; const f = rel(q.url); if (f === null || /^(classic|archive|offline)\//.test(f)) return;
  if (/\.enc$/.test(f)) { e.respondWith((async () => {
    const p = await caches.open(PARTS), hit = await p.match(q.url); if (hit) return hit;
    try { const r = await fetch(q); if (r.status === 200) e.waitUntil(p.put(q.url, r.clone())); return r; } catch (err) { return (await p.match(q.url, {ignoreSearch:true})) || Response.error(); }
  })()); return; }
  const nav = q.mode === 'navigate', page = /^(index\.html)?$/.test(f) ? 'index.html' : /^box\/(index\.html)?$/.test(f) ? 'box/index.html' : null; if (nav && !page) return;
  e.respondWith((async () => { const c = await caches.open(VERSION), hit = await c.match(nav ? page : q, {ignoreSearch:nav}); return hit || fetch(q); })());
});
