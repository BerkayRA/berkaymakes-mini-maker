/* ================= for good: what has to stay, on every device, lies in one small locked file in the repository of the Forge =================
   The Forge has no server. The file has a branch of its own and is locked like every other part. Reading it needs only the password;
   writing needs a key that the owner makes once on GitHub and that can do nothing but write into this one repository (15e-forgood.js).
   A state: {v, l: {id: the correction that counts}, h: {id: [every version that was ever saved, org: the drawing before it]}, gone: {id: when it was taken back}} */
const HUB_AT = {repo:'BerkayRA/berkaymakes-mini-maker', branch:'corrections', file:'corrections.enc'};
const hubURL = () => `https://api.github.com/repos/${HUB_AT.repo}/contents/${HUB_AT.file}`, hubFail = r => Object.assign(new Error('HTTP ' + r.status), {status:r.status});
/* two states become one: the later correction of a mini counts, every version stays, and what was taken back after it was saved is gone */
function hubJoin(a, b) {
  const o = {v:1, l:{}, h:{}, gone:{}}; for (const s of [a, b]) for (const [id, t] of Object.entries(s && s.gone || {})) o.gone[id] = Math.max(o.gone[id] || 0, +t || 0);
  for (const s of [a, b]) for (const [id, q] of Object.entries(s && s.l || {})) if (q && (+q.t || 0) > (o.gone[id] || 0) && (!o.l[id] || (+q.t || 0) > (+o.l[id].t || 0))) o.l[id] = q; for (const id of Object.keys(o.gone)) if (o.l[id]) delete o.gone[id];
  for (const s of [a, b]) for (const [id, l] of Object.entries(s && s.h || {})) { const m = o.h[id] || (o.h[id] = []); for (const q of Array.isArray(l) ? l : []) if (q && !m.some(x => x.t === q.t && !!x.org === !!q.org)) m.push(q); } for (const l of Object.values(o.h)) l.sort((x, y) => x.t - y.t); return o;
}
/* a short text that is the same for the same state */
const hubMark = s => s ? [Object.entries(s.l || {}).map(([k, q]) => k + q.t).sort().join(), Object.entries(s.h || {}).map(([k, l]) => k + l.map(q => q.t + (q.org ? 'o' : '')).join('.')).sort().join(), Object.entries(s.gone || {}).map(([k, t]) => k + t).sort().join()].join('|') : '';
async function hubFile(u) { if (String.fromCharCode(...u.subarray(0, 4)) !== 'LMM1') throw new Error('bad file'); return JSON.parse(new TextDecoder().decode(await gunzip(new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:u.subarray(4, 16)}, LOCK_KEY, u.subarray(16)))))); }
/* the state that lies there, and the sign GitHub wants to see before it takes a new one. Without the key it comes from the public address, which can be some minutes old */
async function hubGet(tok) {
  const r = tok ? await fetch(hubURL() + '?ref=' + HUB_AT.branch, {cache:'no-store', headers:{Accept:'application/vnd.github.raw+json', Authorization:'Bearer ' + tok}}) : await fetch(`https://raw.githubusercontent.com/${HUB_AT.repo}/${HUB_AT.branch}/${HUB_AT.file}?t=${Math.floor(Date.now() / 6e4)}`, {cache:'no-store'});
  if (r.status === 404 && !tok) return {data:null, sha:''}; if (!r.ok) throw hubFail(r); const u = new Uint8Array(await r.arrayBuffer()); if (!tok) return {data:await hubFile(u), sha:''};
  const h = new TextEncoder().encode(`blob ${u.length}\0`), b = new Uint8Array(h.length + u.length); b.set(h); b.set(u, h.length); return {data:await hubFile(u), sha:[...new Uint8Array(await crypto.subtle.digest('SHA-1', b))].map(v => v.toString(16).padStart(2, '0')).join('')};
}
