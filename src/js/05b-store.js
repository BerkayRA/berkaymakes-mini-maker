/* ---------- storage: minis and the tools' data stay in this browser (IndexedDB, or memory where it is off) ---------- */
const DB = {p:null, mem:{docs:new Map(), kv:new Map()}, ok:true};
function dbOpen() {
  if (!DB.p) DB.p = new Promise(res => { try {
      const q = indexedDB.open('forge', 1);
      q.onupgradeneeded = () => { const d = q.result; if (!d.objectStoreNames.contains('docs')) d.createObjectStore('docs', {keyPath:'id'}); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv', {keyPath:'k'}); };
      q.onsuccess = () => { q.result.onversionchange = () => q.result.close(); res(q.result); }; q.onerror = () => { DB.ok = false; res(null); }; q.onblocked = () => {}; setTimeout(() => res(null), 4000);
    } catch (e) { DB.ok = false; res(null); } });
  return DB.p;
}
async function dbDo(store, mode, fn) {
  const d = await dbOpen(); if (!d) return undefined;
  return new Promise((res, rej) => { let out; const t = d.transaction(store, mode), r = fn(t.objectStore(store)); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
}
async function dbAll(store) { const d = await dbOpen(); return d ? dbDo(store, 'readonly', s => s.getAll()) : [...DB.mem[store].values()]; }
async function dbPut(store, v) { const d = await dbOpen(); if (!d) { DB.mem[store].set(v.id || v.k, v); return; } await dbDo(store, 'readwrite', s => s.put(v)); }
async function dbDel(store, id) { const d = await dbOpen(); if (!d) { DB.mem[store].delete(id); return; } await dbDo(store, 'readwrite', s => s.delete(id)); }
/* for a moment a tool can work with other settings than its own: key -> value. What it keeps meanwhile goes there too (22s-product.js) */
const KV_ALT = new Map();
async function kvGet(k, dflt) { if (KV_ALT.has(k)) return KV_ALT.get(k); try { const d = await dbOpen(), r = d ? await dbDo('kv', 'readonly', s => s.get(k)) : DB.mem.kv.get(k); return r ? r.v : dflt; } catch (e) { return dflt; } }
async function kvSet(k, v) { if (KV_ALT.has(k)) { KV_ALT.set(k, v); return; } try { await dbPut('kv', {k, v}); } catch (e) { console.warn(e); } }
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* My minis: {id, name, W, H, pal, cls, f, b, s (print settings), t (made), u (changed), auto (kept by itself), star} */
const DOCS = {list:[], ready:null};
const docsSorted = () => DOCS.list.slice().sort((a, b) => b.u - a.u);
async function docsLoad() {
  try { DOCS.list = (await dbAll('docs')) || []; } catch (e) { console.warn(e); DOCS.list = []; }
  if (!(await kvGet('moved-custom'))) {                 // the earlier Custom gallery moves over once; the old copy stays where it was
    let old = []; try { old = JSON.parse(lsGet('lmm-gallery-custom-v1') || '[]'); } catch (e) {}
    for (const c of Array.isArray(old) ? old : []) { const d = {id:'c' + (c.t || newId()), name:c.name || 'mini', W:c.W, H:c.H, pal:c.pal, cls:c.cls || 'medium', f:galUnB64(c.f), b:c.b ? galUnB64(c.b) : null, s:null, t:c.t || Date.now(), u:c.t || Date.now()};
      if (!DOCS.list.some(x => x.id === d.id)) { DOCS.list.push(d); await dbPut('docs', d); } }
    await kvSet('moved-custom', Date.now());
  }
  document.dispatchEvent(new Event('forge-docs')); return DOCS.list;
}
async function docPut(d) { const i = DOCS.list.findIndex(x => x.id === d.id); if (i >= 0) DOCS.list[i] = d; else DOCS.list.push(d);
  await dbPut('docs', d); document.dispatchEvent(new Event('forge-docs')); }
async function docDel(id) { DOCS.list = DOCS.list.filter(d => d.id !== id); await dbDel('docs', id); document.dispatchEvent(new Event('forge-docs')); }
