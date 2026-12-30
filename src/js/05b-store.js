/* ---------- storage: minis and the tools' data stay in this browser (IndexedDB, or memory where it is off) ----------
   A phone may cut the connection while the page is in the background: then it is opened anew, and nothing is called saved that is not.
   Two windows of the Forge write into the same store. Each one tells the others what it has written (DB.old), and a window that knows an older state joins it with what is stored instead of writing over it; the same for what could not be read (DB.bad) */
const DB = {p:null, mem:{docs:new Map(), kv:new Map()}, ok:true, old:new Set(), bad:new Set(), told:0, stay:0, me:Math.random().toString(36).slice(2, 8)};
function dbOpen() {
  if (DB.p) return DB.p; const p = DB.p = new Promise(res => { const gone = () => { if (DB.p === p) DB.p = null; }; try {
      const q = indexedDB.open('forge', 1); let late = false;
      q.onupgradeneeded = () => { const d = q.result; if (!d.objectStoreNames.contains('docs')) d.createObjectStore('docs', {keyPath:'id'}); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv', {keyPath:'k'}); };
      q.onsuccess = () => { const d = q.result; d.onversionchange = () => { d.close(); gone(); }; d.onclose = gone; if (late) dbLate(d); res(d); }; q.onerror = () => { DB.ok = false; res(null); }; q.onblocked = () => {}; setTimeout(() => { late = true; res(null); }, 4000);
    } catch (e) { DB.ok = false; res(null); } });
  return p;
}
/* the store answered after all: what was only in memory until now goes in */
async function dbLate(d) { DB.p = Promise.resolve(d); d.onclose = () => { DB.p = null; }; const kv = [...DB.mem.kv.values()], docs = [...DB.mem.docs.values()]; DB.mem.kv.clear(); DB.mem.docs.clear(); try { for (const {k, v} of kv) { DB.bad.add(k); await kvSet(k, v); } for (const v of docs) await dbDo('docs', 'readwrite', s => s.put(v)); } catch (e) { console.warn(e); } document.dispatchEvent(new CustomEvent('forge-other', {detail:'late'})); }
async function dbDo(store, mode, fn, again) {
  const d = await dbOpen(); if (!d) return undefined; let wait = 0;
  try { return await new Promise((res, rej) => { let out; const t = d.transaction(store, mode), r = fn(t.objectStore(store)); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error || new Error('store')); t.onabort = () => rej(t.error || new Error('store')); if (!again) wait = setTimeout(() => rej(new Error('store: no answer')), 15000); }); }
  catch (e) { if (again || e && /Quota|Data|Constraint/.test(e.name)) throw e; console.warn(e); if (DB.p && await DB.p === d) DB.p = null; try { d.close(); } catch (x) {} return dbDo(store, mode, fn, true); } finally { clearTimeout(wait); }
}
async function dbAll(store) { const d = await dbOpen(); return d ? dbDo(store, 'readonly', s => s.getAll()) : [...DB.mem[store].values()]; }
async function dbPut(store, v) { const d = await dbOpen(); if (!d) { DB.mem[store].set(v.id || v.k, v); dbTell(); return false; } await dbDo(store, 'readwrite', s => s.put(v)); dbMark(store === 'kv' ? v.k : store); return true; }
async function dbDel(store, id) { const d = await dbOpen(); if (!d) { DB.mem[store].delete(id); return; } await dbDo(store, 'readwrite', s => s.delete(id)); dbMark(store === 'kv' ? id : store); }
/* a word to the other windows, and one to the person when nothing can be kept */
const dbMark = k => lsSet('forge-kv', k + '|' + DB.me + '|' + Date.now()), dbTell = () => { if (Date.now() - DB.told < 20000) return; DB.told = Date.now(); toast(T('This browser is not keeping anything right now. Reload the page before you go on, or save your work as a file.'), {id:'store', sticky:true, label:T('Reload'), action:() => location.reload()}); };
addEventListener('storage', e => { if (e.key !== 'forge-kv' || !e.newValue) return; const [k, who] = e.newValue.split('|'); if (who === DB.me) return; DB.old.add(k); document.dispatchEvent(new CustomEvent('forge-other', {detail:k})); });
/* asks the browser once not to clear the store when it needs room */
const dbStay = () => { if (DB.stay) return; DB.stay = 1; try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {}); } catch (e) {} };
/* for a moment a tool can work with other settings than its own: key -> value. What it keeps meanwhile goes there too (22s-product.js) */
const KV_ALT = new Map();
async function kvGet(k, dflt) { if (KV_ALT.has(k)) return KV_ALT.get(k); try { const d = await dbOpen(), r = d ? await dbDo('kv', 'readonly', s => s.get(k)) : DB.mem.kv.get(k); if (d) { DB.old.delete(k); DB.bad.delete(k); } else DB.bad.add(k); return r ? r.v : dflt; } catch (e) { console.warn(e); DB.bad.add(k); return dflt; } }
/* what is written and what is stored become one: lists of things with an id keep the things of both, the later one of the same thing counts. keep: what is stored has the last word about everything else */
function kvJoin(mine, was, keep) {
  const id = x => x && typeof x === 'object' && x.id || '', obj = x => !!x && typeof x === 'object' && !Array.isArray(x); if (was === undefined || was === null) return mine; if (mine === undefined || mine === null) return was;
  if (Array.isArray(mine) && Array.isArray(was)) { if (![...mine, ...was].every(id)) return keep && was.length ? was : mine; const l = new Map(was.map(x => [id(x), x])), out = mine.map(x => { const o = l.get(id(x)); l.delete(id(x)); return o && (+o.u || 0) > (+x.u || 0) ? o : x; }); return out.concat([...l.values()]); }
  if (!obj(mine) || !obj(was)) return keep ? was : mine; const o = Object.assign({}, was, mine); for (const k of Object.keys(mine)) if (k in was) o[k] = kvJoin(mine[k], was[k], keep); return o;
}
/* true: it is kept */
async function kvSet(k, v) {
  if (KV_ALT.has(k)) { KV_ALT.set(k, v); return true; } try { const d = await dbOpen(); if (!d) { DB.mem.kv.set(k, {k, v}); dbTell(); return false; } const bad = DB.bad.has(k); if (bad || DB.old.has(k)) await dbDo('kv', 'readwrite', s => { const q = s.get(k); q.onsuccess = () => { s.put({k, v:kvJoin(v, q.result ? q.result.v : undefined, bad)}); }; }); else await dbDo('kv', 'readwrite', s => s.put({k, v})); dbMark(k); return true; } catch (e) { console.warn(e); dbTell(); return false; }
}
/* reads, changes and writes in one go, so that nothing comes in between. Gives back what is stored now; throws when it is not */
async function kvEdit(k, fn) { const d = await dbOpen(); let v; if (!d) throw new Error('store'); await dbDo('kv', 'readwrite', s => { const q = s.get(k); q.onsuccess = () => { v = fn(q.result ? q.result.v : undefined); s.put({k, v}); }; }); dbMark(k); return v; }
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
  try { await dbPut('docs', d); dbStay(); } catch (e) { console.warn(e); dbTell(); } document.dispatchEvent(new Event('forge-docs')); }
async function docDel(id) { DOCS.list = DOCS.list.filter(d => d.id !== id); await dbDel('docs', id); document.dispatchEvent(new Event('forge-docs')); }
