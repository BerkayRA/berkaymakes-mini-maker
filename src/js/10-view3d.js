/* ---------- 3D preview ---------- */
const V = {ok:false};
function initThree() {
  if (!window.THREE) { const m = $('viewMsg'); m.hidden = false; m.textContent = T('The 3D preview could not load here. The lineup below and the export still work.'); return; }
  const cv = $('c3d');
  V.r = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true}); V.r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  V.scene = new THREE.Scene(); V.cam = new THREE.PerspectiveCamera(30, 1, 0.5, 5000); V.cam.up.set(0, 0, 1);
  V.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f94, 0.75));
  const d1 = new THREE.DirectionalLight(0xffffff, 0.7); d1.position.set(-60, -120, 160); V.scene.add(d1);
  const d2l = new THREE.DirectionalLight(0xffffff, 0.35); d2l.position.set(90, 120, 60); V.scene.add(d2l);
  V.root = new THREE.Group(); V.scene.add(V.root);
  V.mats = new Map(); V.theta = -Math.PI / 2 - 0.5; V.phi = 0.32; V.dist = 1; V.target = new THREE.Vector3();
  const ro = new ResizeObserver(() => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; V.r.setSize(w, h, false); V.cam.aspect = w / h; V.cam.updateProjectionMatrix(); $('viewHint').hidden = h < 330; draw3(); });
  ro.observe(cv);
  // if the browser drops the graphics context (GPU reset, switching apps, a file picker on some systems), wait for it and redraw
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); const m = $('viewMsg'); m.hidden = false; m.textContent = T('The 3D preview paused while the browser reset its graphics. It comes back by itself.'); });
  cv.addEventListener('webglcontextrestored', () => { $('viewMsg').hidden = true; if (MODEL) show3(MODEL, true); draw3(); });
  const pts = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (err) {} pts.set(e.pointerId, [e.clientX, e.clientY]); cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointerup', e => { pts.delete(e.pointerId); pinch = 0; cv.style.cursor = 'grab'; });
  cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pinch = 0; });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId);
    if (pts.size === 1) { V.theta -= (e.clientX - p[0]) * 0.008; V.phi = Math.max(-1.2, Math.min(1.45, V.phi + (e.clientY - p[1]) * 0.008)); }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) V.dist = Math.max(0.25, Math.min(4, V.dist * pinch / d)); pinch = d; }
    V.spin && spinStop(); draw3(); });
  cv.addEventListener('dblclick', () => viewReset());
  cv.addEventListener('wheel', e => { e.preventDefault(); V.dist = Math.max(0.25, Math.min(4, V.dist * Math.exp(e.deltaY * 0.001))); draw3(); }, {passive:false});
  V.ok = true;
}
function draw3() {
  if (!V.ok || !V.size) return;
  /* the picture stays clear of the buttons that float over the top edge, and wide minis fit narrow screens */
  const cv = V.r.domElement, w = cv.clientWidth || cv.width, h = cv.clientHeight || cv.height, tl = $('view').querySelector('.tools'), top = V.free || !tl || !tl.offsetParent ? 0 : Math.min(h * 0.22, tl.offsetHeight + 14);
  if (top) V.cam.setViewOffset(w, h, 0, -top / 2, w, h); else if (V.cam.view) V.cam.clearViewOffset();
  const t = Math.tan(15 * Math.PI / 180), R = Math.max(V.size * 1.25 / (1 - top / h), (V.halfW || 0) * 1.12 / (V.cam.aspect || 1)) / t * V.dist, c = V.target;
  V.cam.position.set(c.x + R * Math.cos(V.phi) * Math.cos(V.theta), c.y + R * Math.cos(V.phi) * Math.sin(V.theta), c.z + R * Math.sin(V.phi));
  V.cam.lookAt(c); V.r.render(V.scene, V.cam);
}
function mat(ci) { let m = V.mats.get(ci); if (!m) { m = new THREE.MeshStandardMaterial({roughness:0.62, metalness:0.02, flatShading:true}); V.mats.set(ci, m); } m.color.set(monoSeen(S.colors[ci])); return m; }
function show3(M, keepView) {
  if (!V.ok) return;
  while (V.root.children.length) { const o = V.root.children.pop(); o.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }
  const P = M.P, fig = new THREE.Group(), base = new THREE.Group();
  for (const p of M.parts) { const m = merge(p.bodies), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3)); g.setIndex(m.idx);
    const ng = g.toNonIndexed(); g.dispose(); ng.computeVertexNormals();
    (p.role === 'figure' ? fig : base).add(new THREE.Mesh(ng, mat(p.ci))); }
  if (P.mag) { const g = new THREE.CylinderGeometry(P.mag.r - 0.1, P.mag.r - 0.1, S.magH, 40).toNonIndexed(), m = new THREE.Mesh(g, V.steel || (V.steel = new THREE.MeshStandardMaterial({color:0x9aa0a6, roughness:0.35, metalness:0.5}))); g.rotateX(Math.PI / 2); m.position.set(P.mag.x, P.mag.y, S.magH / 2 + 0.05); fig.add(m); }      // the magnet, only to look at
  const grid = new THREE.GridHelper(25.4 * 12, 12, 0xb3aa98, 0xcfc8b8); grid.rotation.x = Math.PI / 2; grid.material.transparent = true; grid.material.opacity = 0.5;
  if (S.view === 'print') {
    const total = P.figW + (P.D ? 12 + P.D : 0), sx = -total / 2;
    fig.position.set(sx, -(P.figH - P.tabD) / 2, 0); base.position.set(sx + P.figW + 12 + P.D / 2, 0, 0);
    const bed = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(BED, BED)), new THREE.LineBasicMaterial({color:0xd7263d}));
    V.root.add(bed); V.target.set(0, 0, P.kind === 'solid' ? P.ft * 0.45 : 0); V.size = Math.max(total, P.figH, P.kind === 'solid' ? P.ft * 1.25 : 0) * 0.62; V.halfW = total / 2;
  } else if (P.vx && !(P.kind === 'kit' && S.view === 'back')) {      // a 3D piece stands; a kit stands put together behind its card
    const v = vxMake(P.vx), w = v.W * VX, d = v.D * VX, h = v.H, kit = P.kind === 'kit', far = kit ? P.figH + 8 : 0; fig.matrixAutoUpdate = false; if (kit || P.hv) { fig.matrix.set(1, 0, 0, -P.figW / 2, 0, 1, 0, -P.figH, 0, 0, 1, 0, 0, 0, 0, 1); fig.visible = kit; const g = new THREE.Group(); if (kit) g.position.y = 8 + d / 2; for (const [ci, l] of vxStand(P.vx, kit ? 1 : 0)) { const m = merge(l), q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3)); q.setIndex(m.idx); const e = q.toNonIndexed(); q.dispose(); e.computeVertexNormals(); g.add(new THREE.Mesh(e, mat(ci))); } V.root.add(g); }
    else if (P.pose === 'flip') fig.matrix.set(1, 0, 0, -w / 2, 0, -1, 0, d / 2, 0, 0, -1, h, 0, 0, 0, 1); else if (P.pose === 'back') fig.matrix.set(1, 0, 0, -w / 2, 0, 0, -1, d / 2, 0, 1, 0, 0, 0, 0, 0, 1); else fig.matrix.set(1, 0, 0, -w / 2, 0, 1, 0, -d / 2, 0, 0, 1, 0, 0, 0, 0, 1);
    V.target.set(0, kit ? (8 + d - P.figH) / 2 : 0, kit ? h * 0.2 : h * 0.47); V.size = kit ? Math.max(P.figW * 0.55, (far + d) * 0.52) : Math.max(h * 0.6, Math.hypot(w, d) * 0.56); V.halfW = Math.max(kit ? P.figW : 0, Math.hypot(w, d)) / 2;
  } else if (P.stp) {                              // a step stands on the table, its front to the viewer
    fig.matrixAutoUpdate = false; fig.matrix.set(-1, 0, 0, P.figW / 2, 0, 0, 1, -P.ft / 2, 0, 1, 0, 0, 0, 0, 0, 1); V.target.set(0, 0, P.figH * 0.45); V.size = Math.max(P.figH, P.figW * 0.5, P.ft) * 0.62; V.halfW = P.figW / 2;
  } else if (P.fly) {                              // put together, with the mini it was made for
    const q = flyStage(M); fig.visible = false; V.root.add(q.g); V.target.set(0, 0, q.h * 0.48); V.size = Math.max(q.h, q.r * 2) * 0.56; V.halfW = q.r;
  } else if (P.flat) {                             // a token or ring lies on the table; "Back" turns it over
    fig.matrixAutoUpdate = false; if (S.view === 'back') fig.matrix.set(-1, 0, 0, P.figW / 2, 0, 1, 0, -P.figH / 2, 0, 0, -1, P.ft, 0, 0, 0, 1); else fig.matrix.set(1, 0, 0, -P.figW / 2, 0, 1, 0, -P.figH / 2, 0, 0, 1, 0, 0, 0, 0, 1);
    V.target.set(0, 0, P.ft / 2); V.size = Math.max(P.figW, P.figH) * 0.58; V.halfW = P.figW / 2;
    if (P.rng && S.view !== 'back') { const Hb = baseHb(P.rng.D), g = new THREE.CylinderGeometry(P.rng.D / 2 - 0.25 * Hb, P.rng.D / 2, Hb, 64), m = new THREE.Mesh(g, V.ghost || (V.ghost = new THREE.MeshStandardMaterial({color:0x8d8576, roughness:0.8, transparent:true, opacity:0.32, depthWrite:false}))); g.rotateX(Math.PI / 2); m.position.set(0, P.figH / 2 - P.rng.ro, Hb / 2); V.root.add(m); }      // the base that stands in it, only to look at
  } else {
    const up = P.figH + P.Hb + (P.ring ? P.ring.ext : 0); fig.matrixAutoUpdate = false;
    fig.matrix.set(1, 0, 0, -P.tabCx, 0, 0, -1, P.ft / 2 + (P.fy || 0), 0, 1, 0, P.Hb, 0, 0, 0, 1);
    V.target.set(0, 0, up * 0.45); V.size = Math.max(up, P.D) * 0.55; V.halfW = Math.max(P.figW, P.D) / 2;
  }
  V.root.add(grid, fig, base);
  const lies = P.flat && !P.fly && !P.stp && P.kind !== 'solid' && S.view !== 'print'; if (V.kind !== P.kind) { V.kind = P.kind; keepView = false; }
  if (!keepView) { V.dist = 1; V.theta = lies ? -Math.PI / 2 - 0.25 : S.view === 'back' ? Math.PI / 2 - 0.5 : -Math.PI / 2 - 0.5; V.phi = S.view === 'print' ? 0.95 : P.kind === 'kit' ? 0.78 : lies ? 0.98 : P.vx ? 0.5 : 0.3; }
  draw3();
}

function viewReset() { if (MODEL) show3(MODEL, false); }
/* a slow turntable; it stops as soon as you take hold of the mini */
function spinStop() { V.spin = 0; $('spin').setAttribute('aria-pressed', 'false'); }
function spinGo() { V.spin = performance.now(); $('spin').setAttribute('aria-pressed', 'true'); let last = V.spin;
  const step = t => { if (!V.spin) return; if ($('view').offsetParent) { V.theta += Math.min(60, t - last) * 0.0009; draw3(); } last = t; requestAnimationFrame(step); }; requestAnimationFrame(step); }
$('spin').onclick = () => V.spin ? spinStop() : spinGo();
$('viewReset').onclick = viewReset;
