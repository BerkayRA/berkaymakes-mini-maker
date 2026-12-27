/* ---------- 3D models: full sculpts (STL files) shown in their own viewer, downloaded as a zip ---------- */
const SC3 = {r:null, scene:null, cam:null, root:null, target:null, cur:null, files:null, buf:null, mode:'col', theta:-Math.PI / 2 - 0.5, phi:0.22, dist:1, size:20, req:0};
const galBin = url => openEnc(url, LOCK_KEY);     // one binary gallery file, unlocked and unpacked
function unzipStored(u8) {     // the files of a zip that stores them uncompressed (as the 3D models are kept)
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = []; let e = u8.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  let p = dv.getUint32(e + 16, true);
  for (let i = 0, n = dv.getUint16(e + 10, true); i < n; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('bad zip');
    const meth = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), lo = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)), at = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
    if (meth === 0 && size) out.push({name, data:u8.subarray(at, at + size)});
    p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  return out;
}
function stlGeom(u8) {         // binary STL -> flat-shaded geometry
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = dv.getUint32(80, true), pos = new Float32Array(n * 9);
  for (let i = 0, o = 96; i < n; i++, o += 50) for (let k = 0; k < 9; k++) pos[i * 9 + k] = dv.getFloat32(o + k * 4, true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
function scInit() {
  if (SC3.r) return true;
  if (!window.THREE) return false;
  const cv = $('sculptCv');
  try { SC3.r = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true}); } catch (e) { return false; }
  SC3.r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  SC3.scene = new THREE.Scene(); SC3.cam = new THREE.PerspectiveCamera(30, 1, 0.5, 5000); SC3.cam.up.set(0, 0, 1);
  SC3.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f94, 0.8));
  const d1 = new THREE.DirectionalLight(0xffffff, 0.75); d1.position.set(-60, -120, 160); SC3.scene.add(d1);
  const d2 = new THREE.DirectionalLight(0xffffff, 0.35); d2.position.set(90, 120, 60); SC3.scene.add(d2);
  SC3.root = new THREE.Group(); SC3.scene.add(SC3.root); SC3.target = new THREE.Vector3();
  new ResizeObserver(() => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; SC3.r.setSize(w, h, false); SC3.cam.aspect = w / h; SC3.cam.updateProjectionMatrix(); scDraw(); }).observe(cv);
  const pts = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (err) {} pts.set(e.pointerId, [e.clientX, e.clientY]); cv.style.cursor = 'grabbing'; });
  const up = e => { pts.delete(e.pointerId); pinch = 0; cv.style.cursor = 'grab'; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return;
    if (pts.size === 1) { SC3.theta -= (e.clientX - p[0]) * 0.008; SC3.phi = Math.max(-1.2, Math.min(1.45, SC3.phi + (e.clientY - p[1]) * 0.008)); }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) SC3.dist = Math.max(0.25, Math.min(4, SC3.dist * pinch / d)); pinch = d; }
    scDraw(); });
  cv.addEventListener('wheel', e => { e.preventDefault(); SC3.dist = Math.max(0.25, Math.min(4, SC3.dist * Math.exp(e.deltaY * 0.001))); scDraw(); }, {passive:false});
  cv.addEventListener('dblclick', () => { SC3.theta = -Math.PI / 2 - 0.5; SC3.phi = 0.22; SC3.dist = 1; scDraw(); });
  cv.addEventListener('webglcontextrestored', () => { scShow(); });
  return true;
}
function scDraw() {
  if (!SC3.r) return;
  const R = SC3.size / Math.tan(15 * Math.PI / 180) * 1.1 * SC3.dist, c = SC3.target;
  SC3.cam.position.set(c.x + R * Math.cos(SC3.phi) * Math.cos(SC3.theta), c.y + R * Math.cos(SC3.phi) * Math.sin(SC3.theta), c.z + R * Math.sin(SC3.phi));
  SC3.cam.lookAt(c); SC3.r.render(SC3.scene, SC3.cam);
}
function scClear() { if (!SC3.root) return; while (SC3.root.children.length) { const o = SC3.root.children.pop(); o.geometry.dispose(); o.material.dispose(); } }
function scShow() {
  if (!SC3.r) return; scClear();
  $('sculptCol').setAttribute('aria-pressed', SC3.mode === 'col'); $('sculptOne').setAttribute('aria-pressed', SC3.mode !== 'col');
  if (!SC3.files) { scDraw(); return; }
  const col = SC3.mode === 'col', cols = SC3.cur.c || {};
  for (const f of SC3.files) {
    if (/^colour parts\//.test(f.name) !== col || !/\.stl$/i.test(f.name)) continue;
    const key = (f.name.match(/_part\d+_([a-z]+)\.stl$/i) || [])[1];
    const mat = new THREE.MeshStandardMaterial({color:col ? cols[key] || '#9A9A9A' : '#BDB7AC', roughness:0.62, metalness:0.02, flatShading:true});
    SC3.root.add(new THREE.Mesh(stlGeom(f.data), mat));
  }
  const box = new THREE.Box3().setFromObject(SC3.root); box.getCenter(SC3.target);
  SC3.size = Math.max(5, box.getSize(new THREE.Vector3()).length() / 2); scDraw();
}
async function scOpen(m) {
  SC3.cur = m; SC3.files = null; SC3.buf = null; SC3.mode = 'col'; SC3.theta = -Math.PI / 2 - 0.5; SC3.phi = 0.22; SC3.dist = 1;
  $('sculptTitle').textContent = m.n; $('sculptDl').disabled = true; $('sculpt').hidden = false;
  const ok = scInit(); scShow();
  const req = ++SC3.req; $('sculptMsg').textContent = T('Loading the 3D model… ({0} MB)', (m.z / 1e6).toFixed(1));
  try {
    const u8 = await galBin(m.f); if (req !== SC3.req) return;
    SC3.buf = u8; SC3.files = unzipStored(u8); $('sculptDl').disabled = false;
    $('sculptMsg').textContent = ok ? '' : T('The 3D view could not start here. The download still works.'); scShow();
  } catch (e) { if (req === SC3.req) $('sculptMsg').textContent = T('The 3D model could not be loaded. Connect to the internet once, then try again.'); }
}
function scClose() { $('sculpt').hidden = true; SC3.req++; SC3.files = null; SC3.buf = null; scClear(); }
$('sculptClose').onclick = scClose;
$('sculptCol').onclick = () => { SC3.mode = 'col'; scShow(); };
$('sculptOne').onclick = () => { SC3.mode = 'one'; scShow(); };
$('sculptDl').onclick = () => { if (SC3.buf) save(SC3.cur.dl, new Blob([SC3.buf], {type:'application/zip'}), s => { $('sculptMsg').textContent = s; }); };
window.__sculpt = {SC3, scOpen, scClose, unzipStored};

/* ---- start: last draft, else the default cultist ---- */
function edInit() {
  try { const d = JSON.parse(localStorage.getItem('lmm-editor-v1') || 'null');
    if (d && d.W && d.H && d.px) { const dec = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)); E.W = d.W; E.H = d.H;
      E.pages.front = dec(d.px); E.pages.back = d.back ? dec(d.back) : null; E.page = 'front'; E.px = E.pages.front;
      E.pal = d.pal; E.cls = d.cls || 'medium'; E.name = d.name || ''; E.docId = d.id || null; if (!d.id && d.from && typeof d.from.id === 'string') { E.from = {id:d.from.id, c:String(d.from.c || ''), s:String(d.from.s || '')}; E.fix = !!d.fix; } E.cur = Math.min(2, E.pal.length); return; } } catch (e) {}
  const grid = svg => { const g = []; for (const [, fill, d] of svg.matchAll(/<path fill="(#[0-9a-fA-F]{6})" d="([^"]+)"/g)) for (const [, x, y, w, h] of d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/g)) for (let yy = +y; yy < +y + +h; yy++) for (let xx = +x; xx < +x + +w; xx++) g.push([xx, yy, fill]); return g; };
  const W = REF.W + 4, H = REF.H + 2, L = new Int16Array(W * H).fill(-1), cols = [...new Set(REF.g.values())];
  for (const [key, fill] of REF.g) { const [x, y] = key.split(',').map(Number); L[(y - REF.y0 + 2) * W + (x - REF.x0 + 2)] = cols.indexOf(fill); }
  const o = orderPalette(L, cols, W, H); E.W = W; E.H = H; E.px = E.pages.front = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) E.px[i] = o.labels[i] >= 0 ? o.labels[i] + 1 : 0; E.pal = o.pal; E.docId = null;
  const B = E.pages.back = new Uint8Array(W * H), bg = grid(DEFAULT_BACK), bx0 = Math.min(...bg.map(c => c[0])), by0 = Math.min(...bg.map(c => c[1])); for (const [x, y, c] of bg) { const k = o.pal.indexOf(c); if (y - by0 + 2 < H && x - bx0 + 2 < W) B[(y - by0 + 2) * W + (x - bx0 + 2)] = k + 1; } syncBack();
  E.name = 'cultist';
}

