/* BerkayMakes Forge: offline copy (built by tools/build.mjs from src/sw.js, do not edit sw.js itself).
   The app's own files are kept per version. The big data files live in one store that outlives versions, each under
   its name and a checksum (name?v=checksum), so a page always reads the data it was built with and nothing is
   downloaded twice. */
const VERSION = '__VERSION__', PARTS = 'forge-parts-v1';
const SHELL = __SHELL__;
const KEEP = __KEEP__;        // data files every visitor needs offline
const TAGS = __PARTS__;       // data file -> checksum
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

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); else if (e.data === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION); });

/* a page: with a connection always the newest one. One short question tells whether the kept page is still the newest; no answer in time, or a very slow download, and the kept one opens */
const within = (ms, p) => Promise.race([p.catch(() => null), new Promise(ok => setTimeout(() => ok(null), ms))]), mark = r => String(r.headers.get('etag') || r.headers.get('last-modified') || '').replace(/^W\//, '').replace(/-gzip(?="?$)/, '');
async function newest(page, q) {
  const hit = await (await caches.open(VERSION)).match(page); if (!hit) return fetch(q); const h = await within(2500, fetch(page, {method:'HEAD', cache:'no-store'})); if (!h || !h.ok || !mark(h) || mark(h) === mark(hit)) return hit;
  const b = await within(9000, fetch(page, {cache:'reload'}).then(r => r.ok ? r.arrayBuffer() : null)); return b ? new Response(b, {headers:{'content-type':'text/html; charset=utf-8'}}) : hit;
}

self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return; const f = rel(q.url); if (f === null || /^offline\//.test(f)) return;
  if (/\.(enc|gz)$/.test(f)) { e.respondWith((async () => {
    const p = await caches.open(PARTS), hit = await p.match(q.url); if (hit) return hit;
    try { const r = await fetch(q); if (r.status === 200) e.waitUntil(p.put(q.url, r.clone())); return r; } catch (err) { return (await p.match(q.url, {ignoreSearch:true})) || Response.error(); }
  })()); return; }
  const nav = q.mode === 'navigate', page = /^(index\.html)?$/.test(f) ? 'index.html' : /^box\/(index\.html)?$/.test(f) ? 'box/index.html' : /^(archive|classic|pick|you|letter|approve|make)\/(index\.html)?$/.test(f) ? f.split('/')[0] + '/index.html' : null; if (nav && !page) return; if (nav) { e.respondWith(newest(page, q)); return; }
  /* a file that a page asks for by version: from the kept copy only if it is of that version */
  const v = new URL(q.url).searchParams.get('v'); e.respondWith((async () => { const c = await caches.open(VERSION), hit = await c.match(v ? f : q); if (!v || v === VERSION) return hit || fetch(q); try { return await fetch(q); } catch (err) { return hit || Response.error(); } })());
});
