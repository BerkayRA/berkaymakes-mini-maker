/* ---------- unpacking and zipping, beside the page: packs come in compressed, single files and finished ZIPs go out ---------- */
const RAW = new Map(), JOB = new Map(); let held = 0, LIMIT = 170e6;
const API = {
  limit(m) { LIMIT = m.n; return [{}]; },
  put(m) {
    const raw = fzstd.decompress(m.buf), gone = []; RAW.set(m.key, raw); held += raw.length;
    for (const k of [...RAW.keys()]) { if (held <= LIMIT) break; if (k === m.key) continue; held -= RAW.get(k).length; RAW.delete(k); gone.push(k); }
    return [{gone}];
  },
  clear() { RAW.clear(); JOB.clear(); held = 0; return [{}]; },
  get(m) { const move = [], out = m.list.map(([k, o, n]) => { const r = RAW.get(k); if (!r) return null; const u = r.slice(o, o + n); move.push(u.buffer); return u; }); return [{out}, move]; },
  hold(m) { const j = JOB.get(m.job) || new Map(); JOB.set(m.job, j); let ok = true; for (const [name, k, o, n] of m.list) { const r = RAW.get(k); if (!r) { ok = false; break; } j.set(name, r.slice(o, o + n)); } return [{got: ok}]; },
  zip(m) { const j = JOB.get(m.job), files = {}, mtime = new Date(m.when); JOB.delete(m.job); for (const n of [...j.keys()].sort()) files[n] = [j.get(n), {mtime, level: /\.(png|webp|zip|3mf)$/i.test(n) ? 0 : 6}]; const data = fflate.zipSync(files); return [{data}, [data.buffer]]; }
};
if (typeof importScripts === 'function') self.onmessage = e => { const m = e.data; try { const [r, move] = API[m.do](m); self.postMessage(Object.assign({id: m.id, ok: true}, r), move || []); } catch (err) { self.postMessage({id: m.id, ok: false, error: String(err && err.message || err)}); } };
else self.ArchiveWork = m => API[m.do](m);
