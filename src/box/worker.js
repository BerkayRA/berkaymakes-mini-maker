/* ---------- the engine's door: the page sends {id, do, …} and gets {id, ok, …} back. In a worker it never holds up the page. ---------- */
let GEO = null, booting = null;
const KEPT = new Map();                             // the last few boxes, so a download right after a change is instant
const boot = () => booting || (booting = (async () => { const bin = Uint8Array.from(atob(MANIFOLD_WASM_B64), c => c.charCodeAt(0)), wasm = await ManifoldModule.default({wasmBinary: bin.buffer}); wasm.setup(); GEO = makeGeometry(wasm); })());
function built(B, P) {
  const key = JSON.stringify([B, P, B.title]); let r = KEPT.get(key);
  if (!r) { const parts = GEO.buildAll(B, P); r = {parts, est: estimate(parts, P)}; KEPT.set(key, r); while (KEPT.size > 12) KEPT.delete(KEPT.keys().next().value); }
  return r;
}
/* what the page draws: flat-shaded corners, and the sharp edges as lines */
function drawn(m) {
  const np = m.numProp, p = m.pos, t = m.tri, n = t.length, pos = new Float32Array(n * 3), nor = new Int8Array(n * 3), N = new Float32Array(n);
  for (let i = 0; i < n; i += 3) {
    for (let k = 0; k < 3; k++) { const a = t[i + k] * np, o = (i + k) * 3; pos[o] = p[a]; pos[o + 1] = p[a + 1]; pos[o + 2] = p[a + 2]; }
    const o = i * 3, ux = pos[o + 3] - pos[o], uy = pos[o + 4] - pos[o + 1], uz = pos[o + 5] - pos[o + 2], vx = pos[o + 6] - pos[o], vy = pos[o + 7] - pos[o + 1], vz = pos[o + 8] - pos[o + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; N[i] = x; N[i + 1] = y; N[i + 2] = z;
    for (let k = 0; k < 3; k++) { nor[o + k * 3] = Math.round(x * 127); nor[o + k * 3 + 1] = Math.round(y * 127); nor[o + k * 3 + 2] = Math.round(z * 127); }
  }
  const nv = p.length / np, open = new Map(), E = [];                       // an edge is drawn where two faces meet at more than 30 degrees
  for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) {
    const a = t[i + k], b = t[i + (k + 1) % 3], q = open.get(b * nv + a);
    if (q === undefined) { open.set(a * nv + b, i); continue; } open.delete(b * nv + a);
    if (N[i] * N[q] + N[i + 1] * N[q + 1] + N[i + 2] * N[q + 2] < 0.866) E.push(p[a * np], p[a * np + 1], p[a * np + 2], p[b * np], p[b * np + 1], p[b * np + 2]);
  }
  return {pos, nor, edge: new Float32Array(E)};
}
const slug = s => (String(s || 'box').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'box');
const stlName = (B, p) => `${slug(B.title || 'box')}-${p.name}${p.count > 1 ? '-x' + p.count : ''}.stl`;
const enc = new TextEncoder(), zip3 = pl => { const z = {}; for (const [n, c] of Object.entries(pl.files)) z[n] = enc.encode(c); return FFLATE.zipSync(z, {level: 6}); };
async function engine(m) {
  await boot();
  if (m.do === 'build') {
    const r = built(m.B, m.P), move = [], bag = a => { for (const k of ['pos', 'nor', 'edge']) move.push(a[k].buffer); return a; };
    const parts = r.parts.map(p => ({name: p.name, role: p.role, count: p.count, small: p.small, groupOf: p.groupOf, artOf: p.artOf, withLid: p.withLid, tray: p.tray, size: p.foot || p.printMesh.bbox.max, status: p.printMesh.status,
      asm: p.assembled ? bag(drawn(p.assembled)) : null, print: bag(drawn(p.printMesh))}));
    const plates = packPlates(r.parts, m.P).map(pl => pl.items.map(i => ({p: r.parts.indexOf(i.p), x: i.x, y: i.y, w: i.w, h: i.h, rot: i.rot})));
    return [{parts, plates, est: r.est}, move];
  }
  if (m.do === 'stl') { const r = built(m.B, m.P), p = r.parts[m.i], data = new Uint8Array(stlBinary(p.printMesh)); return [{name: stlName(m.B, p), data}, [data.buffer]]; }
  if (m.do === 'zip') {
    const files = {}, est = [];
    m.boxes.forEach((B, i) => { const r = built(B, m.P), t = slug(B.title || 'box'), dir = `${String(i + 1).padStart(2, '0')}-${t}/`; est.push({grams: r.est.reduce((s, e, k) => s + e.g * (r.parts[k].count || 1), 0), parts: r.parts.map(p => ({name: p.name, count: p.count}))});
      for (const p of r.parts) files[dir + stlName(B, p)] = new Uint8Array(stlBinary(p.printMesh));
      for (const pl of make3MF(r.parts, m.P, B.title || 'box')) files[dir + t + '-colour' + (pl.name ? '-' + pl.name : '') + '.3mf'] = zip3(pl); });
    files['settings.json'] = enc.encode(m.settings); files['README.txt'] = enc.encode(readme(m.boxes, est, m.P, m.P.locale === 'tr'));
    const data = FFLATE.zipSync(files, {level: 6}); return [{data}, [data.buffer]];
  }
  if (m.do === 'kit') {
    const files = {}, parts = GEO.buildTestKit(m.P); for (const p of parts) files['tolerance-test/' + p.name + '.stl'] = new Uint8Array(stlBinary(p.printMesh));
    for (const pl of make3MF(parts, m.P, 'tolerance test')) files['tolerance-test/tolerance-test' + (pl.name ? '-' + pl.name : '') + '.3mf'] = zip3(pl);
    files['tolerance-test/README.txt'] = enc.encode(kitReadme(m.P, m.P.locale)); const data = FFLATE.zipSync(files, {level: 6}); return [{data}, [data.buffer]];
  }
  // the lids that lock and the follower: the pieces that were made after the first kit
  if (m.do === 'lids') {
    const files = {}, tr = m.P.locale === 'tr'; for (const [w, name] of LID_KIT) { const parts = GEO.buildLidPlate(m.P, w); for (const p of parts) files[name + '/stl/' + p.name + '.stl'] = new Uint8Array(stlBinary(p.printMesh)); for (const pl of make3MF(parts, m.P, name.slice(2).replace(/-/g, ' '))) files[name + '/' + name + (pl.name ? '-' + pl.name : '') + '.3mf'] = zip3(pl); }
    files['README.txt'] = enc.encode(lidReadme(m.P, tr)); const data = FFLATE.zipSync(files, {level: 6}); return [{data}, [data.buffer]];
  }
  if (m.do === 'measure') return [measureZip(FFLATE.unzipSync(new Uint8Array(m.buf)), m.name), []];
  return [{}, []];
}
/* a Mini Maker download: its README names the size; without one the flat figure STLs give it */
function measureZip(z, file) {
  const td = new TextDecoder(), names = Object.keys(z), readme = names.find(n => /README\.txt$/i.test(n)), set = names.find(n => /settings\.json$/i.test(n)); let rec = null;
  if (readme) { const t = td.decode(z[readme]), m = t.match(/Figure\s+([\d.]+)\s*x\s*([\d.]+)\s*mm\s*\(\+([\d.]+)\s*mm tab\),\s*([\d.]+)\s*mm thick/i), c = t.match(/\((Tiny|Small|Medium|Large|Huge|Gargantuan)\)/i);
    if (m) rec = {name: t.split('—')[0].trim().split('\n')[0].trim() || file, W: +m[1], H: +(+m[2] + +m[3]).toFixed(2), T: +m[4], cls: c ? c[1].toLowerCase() : null}; }
  if (set && rec && !rec.cls) { try { rec.cls = JSON.parse(td.decode(z[set])).size; } catch (e) {} }
  if (rec) return rec;
  const figs = names.filter(n => /figure_[^/]*\.stl$/i.test(n)); if (!figs.length) throw new Error('no figure');
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];                      // figures lie flat: x = width, y = height with tab, z = thickness
  for (const n of figs) { const u = z[n], dv = new DataView(u.buffer, u.byteOffset, u.byteLength), k = dv.getUint32(80, true); for (let t = 0; t < k; t++) for (let v = 0; v < 3; v++) for (let a = 0; a < 3; a++) { const x = dv.getFloat32(84 + t * 50 + 12 + v * 12 + a * 4, true); if (x < mn[a]) mn[a] = x; if (x > mx[a]) mx[a] = x; } }
  let cls = null; if (set) try { cls = JSON.parse(td.decode(z[set])).size; } catch (e) {}
  return {name: file.replace(/\.zip$/i, ''), W: +(mx[0] - mn[0]).toFixed(2), H: +(mx[1] - mn[1]).toFixed(2), T: +(mx[2] - mn[2]).toFixed(2), cls};
}
if (typeof importScripts === 'function') self.onmessage = async e => { const m = e.data; try { const [r, move] = await engine(m); self.postMessage(Object.assign({id: m.id, ok: true}, r), move); } catch (err) { self.postMessage({id: m.id, ok: false, error: String(err && err.message || err)}); } };
else self.BoxEngine = engine;
