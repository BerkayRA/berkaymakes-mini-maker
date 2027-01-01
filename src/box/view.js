/* ================= the 3D preview: the box open, closed or on the print plate, with the minis standing in it ================= */
const V = {ok: false, mode: 'open', pose: 1, poseTo: 1, key: '', fit: null, c: null, R: 100, lid: null, trays: [], mats: {}, lines: {}}, O = {th: -2.08, ph: 0.6, d: 1, x: 0, y: 0, z: 0}, G = {...O};
let raf = 0; const kick = () => { if (!raf && V.ok) raf = requestAnimationFrame(tick); };
function init3D() {
  if (!window.THREE) { $('vmsg').textContent = T('3D preview is not available here; the plan and the downloads still work.'); return; }
  const cv = $('c3d'); try { V.r = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true}); } catch (e) { $('vmsg').textContent = T('3D preview is not available here; the plan and the downloads still work.'); return; }
  V.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); V.scene = new THREE.Scene(); V.cam = new THREE.PerspectiveCamera(30, 1, 2, 8000); V.cam.up.set(0, 0, 1);
  V.scene.add(new THREE.HemisphereLight(0xffffff, 0x9a938a, 0.72)); const a = new THREE.DirectionalLight(0xffffff, 0.62); a.position.set(-120, -240, 320); V.scene.add(a); const b = new THREE.DirectionalLight(0xfff1e0, 0.28); b.position.set(240, 160, 120); V.scene.add(b);
  V.root = new THREE.Group(); V.scene.add(V.root); V.ok = true;
  new ResizeObserver(() => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; V.r.setSize(w, h, false); V.cam.aspect = w / h; V.cam.updateProjectionMatrix(); $('hint').hidden = h < 300; draw(); }).observe(cv);
  cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { V.key = ''; vShow(); });
  const pts = new Map(); let last = null;
  const mid = () => { const l = [...pts.values()]; return l.length > 1 ? {x: (l[0][0] + l[1][0]) / 2, y: (l[0][1] + l[1][1]) / 2, d: Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1])} : null; };
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (er) {} pts.set(e.pointerId, [e.clientX, e.clientY]); last = mid(); cv.style.cursor = 'grabbing'; });
  const up = e => { pts.delete(e.pointerId); last = mid(); cv.style.cursor = ''; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
  const pan = (dx, dy) => { const k = V.R * G.d * 2.1 / Math.max(120, cv.clientHeight), s = Math.sin(G.th), c = Math.cos(G.th), t = Math.sin(G.ph); G.x += (s * dx - c * t * dy) * k; G.y += (-c * dx - s * t * dy) * k; G.z += Math.cos(G.ph) * dy * k; };
  cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size > 1) { const m = mid(); if (last) { zoom(last.d / Math.max(1, m.d)); pan(m.x - last.x, m.y - last.y); } last = m; } else if (e.buttons & 6 || e.shiftKey) pan(dx, dy); else { G.th -= dx * 0.008; G.ph = Math.max(-0.35, Math.min(1.5, G.ph + dy * 0.008)); } kick(); });
  const zoom = f => { G.d = Math.max(0.18, Math.min(3, G.d * f)); }; cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0011)); kick(); }, {passive: false}); cv.addEventListener('dblclick', vHome); $('vReset').onclick = vHome;
}
function vHome() { G.th = -2.08 + Math.round((O.th + 2.08) / (2 * Math.PI)) * 2 * Math.PI; G.ph = V.mode === 'plate' ? 1.05 : V.mode === 'open' && trays() ? 0.92 : 0.6; if (V.mode === 'plate') G.th += 0.51; G.d = 1; G.x = G.y = G.z = 0; kick(); }
function tick() {
  raf = 0; let more = false; for (const k in G) { const e = G[k] - O[k]; if (Math.abs(e) > (k.length > 1 || k === 'd' ? 8e-4 : 0.02)) { O[k] += e * 0.34; more = true; } else O[k] = G[k]; }
  if (Math.abs(V.poseTo - V.pose) > 0.003) { V.pose += (V.poseTo - V.pose) * 0.2; more = true; } else V.pose = V.poseTo; pose(); draw(); if (more) kick();
}
function draw() {
  if (!V.ok || !V.fit) return; { const a = V.fit[0], b = V.fit[1] || a, t = V.pose; V.c = a.c.clone().lerp(b.c, t); V.R = a.R + (b.R - a.R) * t; } const w = V.r.domElement.clientWidth, h = V.r.domElement.clientHeight; if (!w || !h) return; const top = Math.min(h * 0.16, 56);
  V.cam.setViewOffset(w, h, 0, -top / 2, w, h); const t = Math.tan(15 * Math.PI / 180), k = Math.min(1 - top / h, V.cam.aspect), D = V.R / t / Math.max(0.35, Math.min(1, k)) * O.d * (V.B && V.B.trays && !V.isPlate ? 0.98 : 0.86), c = V.c;
  const x = c.x + O.x, y = c.y + O.y, z = c.z + O.z; V.cam.position.set(x + D * Math.cos(O.ph) * Math.cos(O.th), y + D * Math.cos(O.ph) * Math.sin(O.th), z + D * Math.sin(O.ph)); V.cam.near = Math.max(1, D / 60); V.cam.far = D * 8; V.cam.updateProjectionMatrix(); V.cam.lookAt(x, y, z); V.r.render(V.scene, V.cam);
}

/* ---- materials follow the chosen spools; dark plastic gets light edge lines and the other way round ---- */
const roleHex = r => filHex(r === 'lid' ? S.colours.lid : r === 'art' ? S.colours.art : S.colours.box);
const lumOf = h => [1, 3, 5].reduce((s, i, k) => s + parseInt(h.slice(i, i + 2), 16) / 255 * [0.3, 0.59, 0.11][k], 0);
function vColour() { if (!V.ok) return; for (const r of ['box', 'lid', 'art']) { const hx = roleHex(r), dark = lumOf(hx) < 0.3; const m = V.mats[r] || (V.mats[r] = new THREE.MeshStandardMaterial({roughness: r === 'art' ? 0.42 : 0.66, metalness: r === 'art' ? 0.22 : 0.02, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1})); m.color.set(hx); if (dark) m.color.lerp(new THREE.Color('#5a534c'), 0.28); const l = V.lines[r] || (V.lines[r] = new THREE.LineBasicMaterial({transparent: true})); l.color.set(dark ? '#b9ab97' : '#1a1410'); l.opacity = dark ? 0.42 : 0.34; } kick(); draw(); }

/* ---- building the scene ---- */
function geoOf(p, k) { const c = p['g_' + k]; if (c) return c; const d = p[k]; if (!d) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 3, true)); const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(d.edge, 3)); return p['g_' + k] = {g, e}; }
function vDrop(r) { if (r && r.parts) for (const p of r.parts) for (const k of ['g_asm', 'g_print']) if (p[k]) { p[k].g.dispose(); p[k].e.dispose(); } }
function partObj(p, k) { const q = geoOf(p, k); if (!q) return null; const o = new THREE.Group(); o.add(new THREE.Mesh(q.g, V.mats[p.role] || V.mats.box), new THREE.LineSegments(q.e, V.lines[p.role] || V.lines.box)); return o; }
let OWN = [];                                         // geometries and materials made for this scene only
const own = x => { OWN.push(x); return x; };
function vClear() { while (V.root.children.length) V.root.remove(V.root.children[0]); for (const x of OWN) x.dispose(); OWN = []; V.lid = null; V.trays = []; }
function vMode(m) {
  V.mode = m; for (const b of $('views').children) b.setAttribute('aria-pressed', String(b.dataset.v === m)); $('view').classList.toggle('showplan', m === 'plan'); $('vGhost').hidden = m === 'plate' || m === 'plan'; if (m === 'plan') return; const was = V.poseTo; V.poseTo = m === 'shut' ? 0 : 1; const plate = m === 'plate';
  if (plate !== V.isPlate) { V.pose = V.poseTo; vShow(true); } else if (was !== V.poseTo) kick();
}
$('views').onclick = e => { const b = e.target.closest('button'); if (b) vMode(b.dataset.v); };
$('vGhost').onclick = () => { S.prev.ghosts = !S.prev.ghosts; $('vGhost').setAttribute('aria-pressed', String(S.prev.ghosts)); persist(); V.key = ''; vShow(); };
function vShow(turn) {
  if (!V.ok) return; const B = cur(), r = result(); if (!B) { vClear(); V.key = ''; $('vmsg').hidden = false; $('vmsg').textContent = T('Add rows to start.'); V.r.render(V.scene, V.cam); return; } if (!r) return;
  const plate = V.mode === 'plate', key = [sigOf(B), plate, S.prev.ghosts, JSON.stringify(S.rows.map(x => [x.who || 0, x.lay ? x.lay.length : 0])), PACK.items.length, B.trays ? state.tray : 0].join('|'); if (key === V.key && !turn) return; const boxKey = state.cur + ':' + plate, fresh = V.boxKey !== boxKey; V.key = key; V.boxKey = boxKey; V.isPlate = plate; $('vmsg').hidden = true; vClear(); vColour();
  if (plate) platesInto(B, r); else boxInto(B, r);
  /* the picture is framed for the open and for the closed box, and glides between the two */
  const now = V.pose, frame = o => { const bb = new THREE.Box3(); for (const x of o) if (x.children.length) bb.union(new THREE.Box3().setFromObject(x)); return {c: bb.getCenter(new THREE.Vector3()), R: Math.max(20, bb.getSize(new THREE.Vector3()).length() / 2)}; };
  if (plate) V.fit = [frame([V.root])]; else V.fit = [0, 1].map(p => { V.pose = p; pose(); return frame([...(B.trays ? V.trays.filter(o => o.visible) : [V.still]), V.lid]); }); V.pose = now; if (fresh) { G.x = G.y = G.z = O.x = O.y = O.z = 0; if (turn || !V.seen || !!B.trays !== V.set) { vHome(); Object.assign(O, G); } V.set = !!B.trays; } V.seen = true; pose(); kick(); draw();
}
/* soft shadow under the box, and a one-inch grid like the battle map */
let SHADE = null;
function ground(X, Y) {
  if (!SHADE) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), m = g.createRadialGradient(64, 64, 10, 64, 64, 64); m.addColorStop(0, 'rgba(40,28,16,.42)'); m.addColorStop(0.62, 'rgba(40,28,16,.26)'); m.addColorStop(1, 'rgba(40,28,16,0)'); g.fillStyle = m; g.fillRect(0, 0, 128, 128); SHADE = new THREE.CanvasTexture(c); }
  const s = new THREE.Mesh(own(new THREE.PlaneGeometry(X * 1.45, Y * 1.55)), own(new THREE.MeshBasicMaterial({map: SHADE, transparent: true, depthWrite: false}))); s.position.set(X / 2, Y / 2, -0.35); V.root.add(s);
  const n = Math.ceil(Math.max(X, Y) * 2.4 / 25.4 / 2) * 2, gr = new THREE.GridHelper(n * 25.4, n, 0xb8ae9c, 0xd2cabb); gr.rotation.x = Math.PI / 2; gr.position.set(X / 2, Y / 2, -0.5); gr.material.transparent = true; gr.material.opacity = 0.55; own(gr.geometry); own(gr.material); V.root.add(gr);
}
function boxInto(B, r) {
  ground(B.X, B.Y); const still = new THREE.Group(), lid = new THREE.Group(); V.root.add(still, lid); V.lid = lid; V.still = still; V.B = B;
  if (B.trays) {      // a set: every tray by itself, with what lies in it
    const seq = new Map(); V.trays = B.trays.map((t, i) => { const o = new THREE.Group(); o.userData = {z: t.z, i}; still.add(o); if (S.prev.ghosts) minisInto(o, t, 0, seq); return o; });
    for (const p of r.parts) if (p.asm) (p.role === 'lid' || p.role === 'art' || p.withLid ? lid : V.trays[p.tray || 0]).add(partObj(p, 'asm')); return;
  }
  const step = i => B.Hbox - S.lidT + (i - 1) * (B.trayMid.Hbox - S.lidT), g = S.prev.ghosts;
  for (const p of r.parts) { if (!p.asm) continue; if (p.name === 'tray') { for (let i = 1; i <= p.count; i++) { const o = partObj(p, 'asm'), t = new THREE.Group(); t.add(o); if (g) minisInto(t, B.trayMid, i); t.userData.z = step(i); V.trays.push(t); still.add(t); } continue; }
    const o = partObj(p, 'asm'); (p.role === 'lid' || p.role === 'art' || p.withLid ? lid : still).add(o); }
  if (g) minisInto(still, B, 0);
}
/* where the lid goes when the box is open: a hinged lid swings back; any other lid is lifted over and stands behind the box, art to the front */
function pose() {
  const B = V.B, L = V.lid, t = V.pose; if (!L || !B) return; const last = B.trays ? B.trays[B.trays.length - 1] : null; if (last) { const u = t * t * (3 - 2 * t); for (const o of V.trays) { const over = o.userData.i > state.tray; o.position.set(0, over ? -1.2 * B.Y * u : 0, o.userData.z); o.visible = !over || t < 0.92; } }      // open: the trays above the chosen one slide off to the front
  const top = last ? last.z : B.kind === 'stack' && B.stackN > 1 ? (B.stackN - 1) * (B.trayMid.Hbox - S.lidT) : 0, gap = V.trays.length ? 16 * t : 0; if (!last) V.trays.forEach((o, i) => { o.position.z = o.userData.z + (i + 1) * gap; });
  L.position.set(0, 0, 0); L.rotation.set(0, 0, 0);
  if (CHESTS.has(B.lid)) { const a = -1.92 * t, y = B.Y + 5.3, z = (B.Hbox + lidT2(B.lid)) / 2, c = Math.cos(a), s = Math.sin(a); L.rotation.x = a; L.position.set(0, y - (y * c - z * s), z - (y * s + z * c)); return; }
  const u = t * t * (3 - 2 * t), a = 1.22 * u, zl = last ? last.zl : B.lid === 'slide' ? B.zl : B.Hbox, y1 = B.Y + 16, c = Math.cos(a), s = Math.sin(a);   // the lid's front lower edge travels from the box's front to the table behind it
  const py = y1 * u, pz = (zl + top) * (1 - u) + Math.sin(Math.PI * u) * (B.Hbox * 0.9 + top * 0.4 + 30); L.rotation.x = a; L.position.set(0, py + zl * s, pz - zl * c);
}
function platesInto(B, r) {
  const X = S.plate.x, Y = S.plate.y, gx = X + 26; V.lid = null;
  r.plates.forEach((pl, i) => { const ox = i * gx, b = new THREE.Mesh(own(new THREE.BoxGeometry(X, Y, 1.2)), own(new THREE.MeshStandardMaterial({color: 0x4a4e54, roughness: 0.95}))); b.position.set(ox + X / 2, Y / 2, -0.62); V.root.add(b);
    const gr = new THREE.GridHelper(X, 8, 0x7b8088, 0x666b73); gr.scale.z = Y / X; gr.rotation.x = Math.PI / 2; gr.position.set(ox + X / 2, Y / 2, 0.02); own(gr.geometry); own(gr.material); V.root.add(gr);
    for (const it of pl) { const p = r.parts[it.p]; let mem = r.parts.filter(q => q !== p && (q.groupOf === p.name || q.artOf === p.name)); if (!mem.length && p.name === 'lid') mem = r.parts.filter(q => q.name === 'lid-art');
      for (const q of [p, ...mem]) { const o = partObj(q, 'print'); if (it.rot) { o.rotation.z = Math.PI / 2; o.position.set(ox + it.x + it.w, it.y, 0); } else o.position.set(ox + it.x, it.y, 0); V.root.add(o); } } });
}

/* ---- the minis: solid pixels of the real drawing, one shape per design and as many copies as needed ---- */
const PAWN = {k: 'pawn', W: 12, H: 15, pal: ['#4a3d33', '#cbbd9d'], px: null, u8: (() => { const r = ['000011110000', '000122221000', '000122221000', '000012210000', '001112211100', '012222222210', '012122221210', '012122221210', '011122221110', '000122221000', '000121121000', '000121121000', '000121121000', '001221122100', '011111111110'], u = new Uint8Array(180); r.forEach((l, y) => [...l].forEach((c, x) => { u[y * 12 + x] = +c; })); return u; })()}, SHAPE = new Map();
function shapeOf(it) {
  let g = SHAPE.get(it.k); if (g) return g; const px = it.u8 || (it.u8 = unB64(it.px)), W = it.W, H = it.H, pal = it.pal.map(h => new THREE.Color(h)), pos = [], nor = [], col = [], at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : px[y * W + x];
  const quad = (a, b, c, d, n, q) => { for (const p of [a, b, c, a, c, d]) { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(q.r, q.g, q.b); } };
  for (let y = 0; y < H; y++) for (let x = 0; x < W;) { const v = at(x, y); if (!v) { x++; continue; } let e = x + 1; while (e < W && at(e, y) === v) e++; const x0 = x / W - 0.5, x1 = e / W - 0.5, z1 = 1 - y / H, z0 = 1 - (y + 1) / H, q = pal[v - 1] || pal[0], f = 0.5;
    quad([x0, -f, z0], [x1, -f, z0], [x1, -f, z1], [x0, -f, z1], [0, -1, 0], q); quad([x1, f, z0], [x0, f, z0], [x0, f, z1], [x1, f, z1], [0, 1, 0], q); if (!at(x - 1, y)) quad([x0, f, z0], [x0, -f, z0], [x0, -f, z1], [x0, f, z1], [-1, 0, 0], q); if (!at(e, y)) quad([x1, -f, z0], [x1, f, z0], [x1, f, z1], [x1, -f, z1], [1, 0, 0], q);
    let a = x; while (a < e) { let b = a; const up = !!at(a, y - 1); while (b < e && !!at(b, y - 1) === up) b++; if (!up) quad([a / W - 0.5, -f, z1], [b / W - 0.5, -f, z1], [b / W - 0.5, f, z1], [a / W - 0.5, f, z1], [0, 0, 1], q); a = b; } a = x; while (a < e) { let b = a; const dn = !!at(a, y + 1); while (b < e && !!at(b, y + 1) === dn) b++; if (!dn) quad([a / W - 0.5, f, z0], [b / W - 0.5, f, z0], [b / W - 0.5, -f, z0], [a / W - 0.5, -f, z0], [0, 0, -1], q); a = b; } x = e; }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); SHAPE.set(it.k, g); return g;
}
function minisInto(group, B, level, seq = new Map()) {
  const jobs = new Map(), bases = new Map(), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), qb = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), v = (x, y, z) => new THREE.Vector3(x, y, z), zf = B.zf;
  const next = b => { const r = S.rows[b.row]; if (!r || !r.who || b.row === undefined) return null; let l = seq.get(b.row); if (!l) { l = r.who.flatMap(([k, n]) => Array(n).fill(PACK.by.get(k))); seq.set(b.row, l); } return l.shift() || null; };
  const fig = (b, wMax, put) => { const it = next(b), m = b.m, s = it ? {it, w: it.w, h: it.h, t: it.t, tab: it.tab} : {it: PAWN, w: Math.min(m.W, wMax) * 0.8, h: m.figH, t: m.thick, tab: m.tabD}; const l = jobs.get(s.it.k) || {it: s.it, l: []}; l.l.push(put(s)); jobs.set(s.it.k, l); };
  const base = (b, x, y, z, rot) => { const m = b.m, k = m.D + '|' + m.Hb, l = bases.get(k) || {m, l: []}; l.l.push(new THREE.Matrix4().compose(v(x, y, z), rot || q0, v(1, 1, 1))); bases.set(k, l); };
  const stand = (x, y, z) => s => new THREE.Matrix4().compose(v(x, y, z), q0, v(s.w, s.t, s.h));
  if (level > 1) for (const col of B.cols) for (const b of col.blocks) if (b.row !== undefined) for (let i = 1; i < level; i++) next(b); if (level) for (const col of B.cols) for (const b of col.blocks) if (b.row !== undefined) next(b);
  for (const col of B.cols) for (const b of col.blocks) {
    if (b.any) { anyInto(group, b, zf); continue; } if (!b.m) continue; const cx = (b.x0 + b.x1) / 2, m = b.m, w = b.x1 - b.x0;
    if (b.kind === 'single') for (let i = 0; i < b.n; i++) fig(b, w, s => stand(cx, b.y0 + i * (b.gap + b.d) + b.gap / 2, zf + s.tab)(s));
    if (b.kind === 'bulk') for (let i = 0; i < b.n; i++) fig(b, w, s => stand(cx, b.y0 + 0.3 + i * (m.thick + S.bulkGap) + m.thick / 2, zf + s.tab)(s));
    if (b.kind === 'ready') for (let i = 0; i < b.n; i++) { const cy = b.y0 + i * (b.pitch + b.d) + b.pitch / 2; base(b, cx, cy, zf + m.Hb / 2, qb); fig(b, w, s => stand(cx, cy, zf + m.Hb)(s)); }
    if (b.kind === 'trough') for (let i = 0; i < b.n; i++) base(b, cx, b.y0 + 0.5 + i * (m.Hb + 0.25) + m.Hb / 2, zf + m.D / 2);
    if (b.kind === 'wells') { let left = b.holds; for (let i = 0; i < b.nw; i++) { const n = Math.min(b.per, left), cy = b.y0 + (m.D + b.wc) / 2 + 0.6 + i * b.pitch; left -= n; for (let j = 0; j < n; j++) base(b, cx, cy, zf + j * m.Hb + m.Hb / 2, qb); } }
    if (b.kind === 'flat') { const cy = (b.y0 + b.y1) / 2; let z = zf; for (let j = 0; j < b.n; j++) { base(b, cx, cy, z + m.Hb / 2, qb); z += m.Hb; } for (let j = 0; j < b.n; j++) { const zz = z; fig(b, w, s => m4.clone().compose(v(cx, cy - s.h / 2, zz + s.t / 2), qx, v(s.w, s.t, s.h))); z += m.thick + 0.8; } }
  }
  const mm = own(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.7})), add = (g, m, l) => { const o = new THREE.InstancedMesh(g, m, l.length); l.forEach((x, i) => o.setMatrixAt(i, x)); o.frustumCulled = false; group.add(o); };
  for (const j of jobs.values()) add(shapeOf(j.it), mm, j.l);
  if (bases.size) { const bm = own(new THREE.MeshStandardMaterial({color: 0x38322d, roughness: 0.75})); for (const {m, l} of bases.values()) add(own(new THREE.CylinderGeometry(m.Dtop / 2, m.D / 2, m.Hb, 40)), bm, l); }
}

/* ---- tiles, walls, things and cards in their rooms: with their pictures when they came from the Terrain Maker, as plain blocks otherwise ---- */
const BLOCK_C = ['#8d8475', '#a1978a'];
function boxesInto(group, l) {                         // l: [x, y, z (middle), w, d, h, colour]
  if (!l.length) return; const by = new Map(); for (const q of l) { const k = q[6]; if (!by.has(k)) by.set(k, []); by.get(k).push(q); } const g = own(new THREE.BoxGeometry(1, 1, 1));
  for (const [c, list] of by) { const o = new THREE.InstancedMesh(g, own(new THREE.MeshStandardMaterial({color: c, roughness: 0.8})), list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(); list.forEach((b, i) => o.setMatrixAt(i, m.compose(new THREE.Vector3(b[0], b[1], b[2]), q, new THREE.Vector3(b[3], b[4], b[5])))); o.frustumCulled = false; group.add(o); }
}
function flatPic(it) { if (it.tex) return it.tex; const c = document.createElement('canvas'); miniPic(c, it); const t = it.tex = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }
function voxShape(it) {                                // a solid thing in cells: W wide, D deep (0 = front), H high (0 = floor)
  let g = SHAPE.get(it.k); if (g) return g; const v = it.u8 || (it.u8 = unB64(it.vx)), {W, D, H} = it, pal = it.pal.map(h => new THREE.Color(h)), pos = [], nor = [], col = [], at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= D || z >= H ? 0 : v[(z * D + y) * W + x];
  const quad = (a, b, c, d, n, q) => { for (const p of [a, b, c, a, c, d]) { pos.push(p[0] / W - 0.5, p[1] / D - 0.5, p[2] / H); nor.push(...n); col.push(q.r, q.g, q.b); } }, run = (z, y, dz, dy, mk) => { for (let x = 0; x < W;) { const c = at(x, y, z); if (!c || at(x, y + dy, z + dz)) { x++; continue; } let e = x + 1; while (e < W && at(e, y, z) === c && !at(e, y + dy, z + dz)) e++; mk(x, e, pal[c - 1] || pal[0]); x = e; } };
  for (let z = 0; z < H; z++) for (let y = 0; y < D; y++) { run(z, y, 1, 0, (a, b, q) => quad([a, y, z + 1], [b, y, z + 1], [b, y + 1, z + 1], [a, y + 1, z + 1], [0, 0, 1], q)); run(z, y, 0, -1, (a, b, q) => quad([a, y, z], [b, y, z], [b, y, z + 1], [a, y, z + 1], [0, -1, 0], q)); run(z, y, 0, 1, (a, b, q) => quad([b, y + 1, z], [a, y + 1, z], [a, y + 1, z + 1], [b, y + 1, z + 1], [0, 1, 0], q));
    for (let x = 0; x < W; x++) { const c = at(x, y, z), q = pal[c - 1] || pal[0]; if (!c) continue; if (!at(x - 1, y, z)) quad([x, y + 1, z], [x, y, z], [x, y, z + 1], [x, y + 1, z + 1], [-1, 0, 0], q); if (!at(x + 1, y, z)) quad([x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1], [1, 0, 0], q); } }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); SHAPE.set(it.k, g); return g;
}
/* dice: the seven of a set, each lying on one of its faces; 1 across. d10 has kites for sides */
const DIE = new Map(), DICE_C = ['#a8322c', '#2f5d8a', '#2f7a48', '#6b4a94', '#c98a1e', '#3d3a38', '#d8cfb8'];
function dieShape(n) {
  n = String(n || '').toUpperCase(); let g = DIE.get(n); if (g) return g; if (n === 'D4') g = new THREE.TetrahedronGeometry(0.62); else if (n === 'D8') g = new THREE.OctahedronGeometry(0.56); else if (n === 'D12') g = new THREE.DodecahedronGeometry(0.55); else if (n === 'D20') g = new THREE.IcosahedronGeometry(0.57);
  else if (/^D(10|%|00)/.test(n)) { const v = [0, 0, 1, 0, 0, -1], f = [], h = 0.105; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; v.push(Math.cos(a), Math.sin(a), i & 1 ? h : -h); } for (let i = 0; i < 10; i++) { const a = 2 + i, b = 2 + (i + 1) % 10, c = 2 + (i + 9) % 10; if (i & 1) f.push(1, b, a, 1, a, c); else f.push(0, a, b, 0, c, a); } g = new THREE.PolyhedronGeometry(v, f, 0.55, 0); for (let i = 0, p = g.attributes.position; i < p.count; i++) if (Math.abs(p.getZ(i)) > 0.4) p.setZ(i, p.getZ(i) * 0.9); g = g.index ? g.toNonIndexed() : g; }
  else g = new THREE.BoxGeometry(0.8, 0.8, 0.8); g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, a = new THREE.Vector3().fromBufferAttribute(p, 0), b = new THREE.Vector3().fromBufferAttribute(p, 1), c = new THREE.Vector3().fromBufferAttribute(p, 2); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(b.sub(a).cross(c.sub(a)).normalize(), new THREE.Vector3(0, 0, -1)))); g.computeVertexNormals(); g.computeBoundingBox(); const q = g.boundingBox; g.translate(-(q.min.x + q.max.x) / 2, -(q.min.y + q.max.y) / 2, -q.min.z); const m = Math.max(q.max.x - q.min.x, q.max.y - q.min.y); if (m > 1) g.scale(1 / m, 1 / m, 1 / m); DIE.set(n, g); return g;
}
/* a round piece on edge, its axis along y; hole: a ring */
const discShape = (D, t, hole) => { const r = D / 2, i = Math.max(0, hole / 2), g = i ? new THREE.LatheGeometry([[i, -t / 2], [r, -t / 2], [r, t / 2], [i, t / 2], [i, -t / 2]].map(p => new THREE.Vector2(p[0], p[1])), 48) : new THREE.CylinderGeometry(r, r, t, 48); return i ? (g.toNonIndexed ? (() => { const q = g.toNonIndexed(); q.computeVertexNormals(); return q; })() : g) : g; };
/* which design is the i-th piece of a row */
const whoAt = (r, i) => { for (const [k, q] of r.who || []) { if (i < q) return PACK.by.get(k) || null; i -= q; } return null; };
function anyInto(group, b, zf) {
  const r = S.rows[b.row] || {}, z = anySizes(r), solid = [], jobs = new Map(), put = (it, m, vox) => { const j = jobs.get(it.k) || {it, vox, l: []}; j.l.push(m); jobs.set(it.k, j); }, Z = new THREE.Vector3(0, 0, 1), turn = a => new THREE.Quaternion().setFromAxisAngle(Z, a);
  if (b.kind === 'pile') {
    let h = zf; const W = z.W, L = z.L, X = b.ox + PLAY, Y = b.oy + PLAY; for (let i = b.from; i < b.from + b.n; i++) {
      const t = z.each[i] || z.T, lay = (r.lay || [])[i], one = whoAt(r, i), top = i > b.from + b.n - 4, list = lay || (one ? [[one.k, (W - one.w) / 2, (L - one.h) / 2, one.w, one.h, 0]] : [[null, 0, 0, W, L, 0]]);
      for (const [k, x, y, w, l, quarter] of list) { const it = k && PACK.by.get(k), cx = b.rot ? X + y + l / 2 : X + x + w / 2, cy = b.rot ? Y + x + w / 2 : Y + y + l / 2, a = b.rot ? l : w, c = b.rot ? w : l; solid.push([cx, cy, h + t / 2, a - 0.2, c - 0.2, t - 0.12, r.hex || (it && it.pal ? it.pal[0] : BLOCK_C[i & 1])]); if (!top || !it || !it.px) continue; const q = (quarter || 0) + (b.rot ? 1 : 0), p = new THREE.Mesh(own(new THREE.PlaneGeometry(q & 1 ? c - 0.2 : a - 0.2, q & 1 ? a - 0.2 : c - 0.2)), own(new THREE.MeshStandardMaterial({map: flatPic(it), roughness: 0.85, transparent: true}))); p.position.set(cx, cy, h + t - 0.02); p.rotation.z = q * Math.PI / 2; group.add(p); }
      h += t; }
  } else if (b.kind === 'line') for (const [i, x, y, w, d, q] of linePieces(b)) {
    const it = whoAt(r, i), a = q ? Math.PI / 2 : 0; if (!it) { solid.push([x, y, zf + z.H / 2 - 0.3, (q ? d : w) - 0.6, (q ? w : d) - 0.6, z.H - 0.8, BLOCK_C[i & 1]]); continue; } if (it.vx) { put(it, new THREE.Matrix4().compose(new THREE.Vector3(x, y, zf), turn(a), new THREE.Vector3(it.w, it.d, it.h)), true); continue; }
    const f = it.foot || 0, off = it.off || 0; if (f) solid.push([x, y, zf + f / 2, q ? it.d : it.fw || it.w, q ? it.fw || it.w : it.d, f, it.pal[0]]); put(it, new THREE.Matrix4().compose(new THREE.Vector3(x + (q ? -off : 0), y + (q ? 0 : off), zf + f), turn(a), new THREE.Vector3(it.w, it.t, it.h)));
  } else if (b.kind === 'cells') {
    const by = new Map(); for (const [i, x, y, q] of cellPieces(b)) { const it = whoAt(r, i), a = q ? Math.PI / 2 : 0; if (it && it.vx) { put(it, new THREE.Matrix4().compose(new THREE.Vector3(x, y, zf), turn(a), new THREE.Vector3(it.w, it.d, it.h)), true); continue; } if (it) { const f = it.foot || 0; put(it, new THREE.Matrix4().compose(new THREE.Vector3(x, y, zf + f), turn(a), new THREE.Vector3(it.w, it.t, it.h))); continue; }
      const own = r.each && r.each[i], w = own ? own[0] : z.W, l = own ? own[1] : z.L; if (!r.dice) { solid.push([x, y, zf + z.H / 2, (q ? l : w) - 0.6, (q ? w : l) - 0.6, z.H - 0.6, BLOCK_C[i & 1]]); continue; } const n = (r.tags || [])[i] || 'D6', k = n + '|' + (b.part < 0 ? 0 : b.part), s = Math.min(w, l) - 1.5, j = Math.sin(i * 12.9898) * 43758.5453 % 1; if (!by.has(k)) by.set(k, {n, c: DICE_C[(b.part < 0 ? 0 : b.part) % DICE_C.length], l: []}); by.get(k).l.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, zf), turn(j * 1.2), new THREE.Vector3(s, s, s))); }
    for (const d of by.values()) { const o = new THREE.InstancedMesh(dieShape(d.n), own(new THREE.MeshStandardMaterial({color: d.c, roughness: 0.35, metalness: 0.05, flatShading: true})), d.l.length); d.l.forEach((m, i) => o.setMatrixAt(i, m)); o.frustumCulled = false; group.add(o); }
  } else if (b.kind === 'slots') {
    const R = (b.u - 0.9) / 2, t = Math.max(0.4, Math.min(0.95, b.v / 2 - 0.1)), l = slotPieces(b), at = (x, y, h, q, s, lie) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, h), turn(q ? Math.PI / 2 : 0).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), lie ? Math.PI / 2 : 0)), new THREE.Vector3(s, s, s)), many = (g, c, rough, f) => { const o = new THREE.InstancedMesh(own(g), own(new THREE.MeshStandardMaterial({color: c, roughness: rough, metalness: 0.15, flatShading: rough < 0.3})), l.length); l.forEach((p, i) => o.setMatrixAt(i, f(p))); o.frustumCulled = false; group.add(o); };
    many(new THREE.TorusGeometry(R - t, t, 12, 56), '#dba63a', 0.35, ([, x, y, q]) => at(x, y, zf + R, q, 1, true)); if (b.st > 1) many(new THREE.CylinderGeometry(0.46, 0.1, 0.62, 8).rotateX(Math.PI / 2), '#bfeaf2', 0.12, ([, x, y, q]) => at(x, y, zf + 2 * R + b.st * 0.5, q, Math.min(b.st, 9), false));
  } else if (b.kind === 'rack') {
    const by = new Map(), mid = (b.rot ? b.oy : b.ox) + b.w / 2, l = rackPieces(b), at = a => b.rot ? [b.ox + a, mid] : [mid, b.oy + a], qr = b.rot ? turn(Math.PI / 2) : turn(0); for (const [i, a, t] of l) { const it = whoAt(r, i), c0 = it ? it.rim || it.pal[0] : r.hex || BLOCK_C[i & 1], c = /^#[0-9a-f]{6}$/i.test(c0) && lumOf(c0) < 0.14 ? ['#2c2825', '#453e39'][i & 1] : c0, hole = it ? it.hole || 0 : z.hole, D = it ? it.D || b.D : b.D, k = [c, D, t, hole].join(); if (!by.has(k)) by.set(k, {c, D, t, hole, l: []}); const p = at(a); by.get(k).l.push(new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], zf + D / 2), qr, new THREE.Vector3(1, 1, 1))); }
    for (const d of by.values()) { const o = new THREE.InstancedMesh(own(discShape(d.D, d.t - 0.25, d.hole)), own(new THREE.MeshStandardMaterial({color: d.c, roughness: 0.7})), d.l.length); d.l.forEach((m, i) => o.setMatrixAt(i, m)); o.frustumCulled = false; group.add(o); }
    const e = l[0], it = e && whoAt(r, e[0]); if (it && it.px) { const p = at(e[1] - e[2] / 2 + 0.05), D = it.D || b.D, m = new THREE.Mesh(own(new THREE.PlaneGeometry(D, D)), own(new THREE.MeshStandardMaterial({map: flatPic(it), roughness: 0.85, transparent: true}))); m.position.set(p[0], p[1], zf + D / 2); m.rotation.set(Math.PI / 2, 0, b.rot ? -Math.PI / 2 : 0, 'ZXY'); group.add(m); }
  } else if (r.bits) { const [w, d, t, n, c] = r.bits, X = b.x1 - b.x0, Y = b.y1 - b.y0, per = Math.max(1, Math.floor((X - 2) / (w + 1.5)) * Math.floor((Y - 8) / (d + 1.5))), nx = Math.max(1, Math.floor((X - 2) / (w + 1.5))); for (let i = 0; i < Math.min(n, 60, per * Math.max(1, Math.floor((b.H - 2) / (t + 0.1)))); i++) { const k = i % per, l = Math.floor(i / per), j = Math.sin(i * 12.9898) * 43758.5453 % 1; solid.push([b.x0 + 1.5 + (k % nx + 0.5) * (w + 1.5) + j * 0.5, b.y1 - 1.5 - (Math.floor(k / nx) + 0.5) * (d + 1.5) + j * 0.4, zf + (l + 0.5) * (t + 0.1), w, d, t, c]); } }
  boxesInto(group, solid); if (!jobs.size) return; const mm = own(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.7})); for (const j of jobs.values()) { const o = new THREE.InstancedMesh(j.vox ? voxShape(j.it) : shapeOf(j.it), mm, j.l.length); j.l.forEach((m, i) => o.setMatrixAt(i, m)); o.frustumCulled = false; group.add(o); }
}
