/* ---------- brand text and marks as polygons (BRAND is injected by the build) ---------- */
function textPolys(str, capMM, locale) {
  const F = BRAND.font, s = capMM / F.cap, out = [];
  let x = 0;
  const up = String(str || '').toLocaleUpperCase(locale === 'tr' ? 'tr-TR' : 'en-US');
  for (const ch of up) {
    const g = F.glyphs[ch] || (ch === ' ' ? null : F.glyphs['?']);
    if (!g) { x += F.glyphs[' '] ? F.glyphs[' '][0] : 250; continue; }
    for (const p of g[1]) { const q = []; for (let i = 0; i < p.length; i += 2) q.push([(p[i] + x) * s, p[i + 1] * s]); out.push(q); }
    x += g[0];
  }
  return {polys: out, w: x * s, h: capMM};
}
const LOGO_CACHE = new Map();   // thickened logo polygons by diameter
function markPolys(kind, h) {   // wordmark: height h; logo: diameter h; centred on the origin
  const src = kind === 'logo' ? BRAND.logo : BRAND.wordmark[kind === 'stacked' ? 'stacked' : 'line'].polys;
  const out = src.map(p => { const q = []; for (let i = 0; i < p.length; i += 2) q.push([p[i] * h, p[i + 1] * h]); return q; });
  const w = kind === 'logo' ? h : BRAND.wordmark[kind === 'stacked' ? 'stacked' : 'line'].w * h;
  return {polys: out, w, h};
}

/* ---------- geometry ---------- */
function makeGeometry(wasm) {
  const {Manifold, CrossSection} = wasm;
  let TR = [];
  const k = m => { TR.push(m); return m; };
  const tr = (m, v) => k(m.translate(v));
  const cube = (x0, y0, z0, x1, y1, z1) => tr(k(Manifold.cube([x1 - x0, y1 - y0, z1 - z0])), [x0, y0, z0]);
  const union = arr => { arr = arr.filter(Boolean); return arr.length === 0 ? null : arr.length === 1 ? arr[0] : k(Manifold.union(arr)); };
  const sub = (a, b) => b ? k(a.subtract(b)) : a;
  const inter = (a, b) => k(a.intersect(b));
  const hull = arr => k(Manifold.hull(arr));
  const rrect = (x0, y0, w, h, r) => {
    r = Math.min(r, w / 2 - 0.01, h / 2 - 0.01);
    if (r <= 0.05) return k(k(CrossSection.square([w, h])).translate([x0, y0]));
    return k(k(k(CrossSection.square([w - 2 * r, h - 2 * r])).translate([x0 + r, y0 + r])).offset(r, 'Round', 2, 48));
  };
  const ext = (cs, z0, z1) => tr(k(cs.extrude(z1 - z0)), [0, 0, z0]);
  const ccw = poly => { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? [...poly].reverse() : poly; };
  const csPoly = (polys, rule = 'NonZero') => k(CrossSection.ofPolygons(polys, rule));
  // polygon in (x,z) extruded along y; polygon in (y,z) extruded along x
  const prismY = (poly, y0, y1) => tr(k(k(k(CrossSection.ofPolygons([ccw(poly)])).extrude(y1 - y0)).rotate([90, 0, 0])), [0, y1, 0]);
  const prismX = (poly, x0, x1) => tr(k(k(k(CrossSection.ofPolygons([ccw(poly)])).extrude(x1 - x0)).rotate([90, 0, 90])), [x0, 0, 0]);
  const cylY = (x, z, r, y0, y1, seg = 32) => tr(k(k(Manifold.cylinder(y1 - y0, r, r, seg)).rotate([-90, 0, 0])), [x, y0, z]);
  const cylX = (y, z, r, x0, x1, seg = 32) => tr(k(k(Manifold.cylinder(x1 - x0, r, r, seg)).rotate([0, 90, 0])), [x0, y, z]);
  const cylZ = (x, y, r, z0, z1, seg = 48) => tr(k(Manifold.cylinder(z1 - z0, r, r, seg)), [x, y, z0]);
  // horizontal hole along x with a 45° roof on the side that faces up when printed (up = +1 or -1 in z)
  const teardropX = (y, z, r, x0, x1, up = 1) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI / 4 - i * (3 * Math.PI / 2) / 24; pts.push([y + r * Math.cos(a), z + up * r * Math.sin(a)]); }
    pts.push([y, z + up * r * Math.SQRT2]);
    return prismX(pts, x0, x1);
  };
  const circlePts = (cy, cz, r, n = 40) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([cy + r * Math.cos(a), cz + r * Math.sin(a)]); } return p; };
  const finish = () => { const t = TR; TR = []; return t; };
  const free = list => { for (const m of list) { try { m.delete(); } catch (e) {} } };
  function toMesh(man) {
    const mesh = man.getMesh();
    return {pos: mesh.vertProperties.slice(), numProp: mesh.numProp, tri: mesh.triVerts.slice(), volume: man.volume(),
      bbox: man.boundingBox(), status: man.status ? String(man.status()) : 'ok', genus: man.genus()};
  }

  /* --- groove (sliding lid) dimensions shared by box, lid and tray tongue --- */
  const grooveDims = (B, P) => {
    const g = grooveOf(P), t = P.lidT;
    return {g, t, xb0: P.wall - g, xb1: P.wall + B.Xi + g, yb1: B.wF + B.Yi + g, cx: B.X / 2};
  };
  /* lid-shaped prism (dovetail), bottom at z0; also used for tray tongues */
  const dovetail = (B, P, z0, ch, cv) => {
    const G = grooveDims(B, P), t = G.t, ti = ch + (t - cv);
    let s = hull([cube(G.xb0 + ch, 0, z0, G.xb1 - ch, G.yb1 - ch, z0 + 0.01), cube(G.xb0 + ti, 0, z0 + t - cv - 0.01, G.xb1 - ti, G.yb1 - ti, z0 + t - cv)]);
    return inter(s, ext(rrect(0, 0, B.X, B.Y, B.R), z0 - 1, z0 + t + 1));
  };
  /* latch recesses cut into the underside of a lid or tray tongue whose bottom is at z0 */
  const latchCuts = (B, P, z0, tabL, topZ) => {
    const G = grooveDims(B, P), cx = G.cx, L = LATCH, c = [];
    c.push(cube(cx - L.tabW / 2 - L.slot, -1, z0 - 0.1, cx - L.tabW / 2, tabL, topZ + 0.1));
    c.push(cube(cx + L.tabW / 2, -1, z0 - 0.1, cx + L.tabW / 2 + L.slot, tabL, topZ + 0.1));
    const depth = (P.latchBump ?? L.bh) + 0.2;
    c.push(cube(cx - L.bumpW / 2 - 0.5, L.pocket0, z0 - 0.1, cx + L.bumpW / 2 + 0.5, L.pocket1, z0 + depth));
    const rampEnd = L.land1 + depth / Math.tan(35 * Math.PI / 180);
    const pre = 0.1 * (rampEnd - L.land1) / depth;   // carry the ramp just below the bottom face: no vertex on that plane
    c.push(prismX([[L.land1 - pre, z0 - 0.1], [rampEnd, z0 + depth], [G.yb1 + 2, z0 + depth], [G.yb1 + 2, z0 - 0.1]], cx - L.chW / 2, cx + L.chW / 2));
    return union(c);
  };
  /* fixed bump on the front wall top (z = zl) plus a nail notch under the tab tip */
  const latchBump = (B, P) => {
    const cx = B.X / 2, L = LATCH, zl = B.zl, bh = P.latchBump ?? L.bh, run = bh / Math.tan(35 * Math.PI / 180);
    return prismX([[L.bump0, zl - 0.05], [L.bump0 + run, zl + bh], [L.bump0 + run + 0.4, zl + bh], [L.bump0 + run + 0.65, zl - 0.05]], cx - L.bumpW / 2, cx + L.bumpW / 2);
  };

  /* --- outer shell --- */
  function shell(B, P) {
    const X = B.X, Y = B.Y, R = B.R, H = B.Hbox;
    if (B.tongue) {   // middle tray: dovetail tongue underneath, 45° flare up to the full outline
      const G = grooveDims(B, P), t = G.t, ch = P.lidClear, cv = 0.2, ti = ch + (t - cv);
      const tongue = dovetail(B, P, 0, ch, cv);
      const neck = cube(G.xb0 + ti, 0, t - cv - 0.05, G.xb1 - ti, G.yb1 - ti, t + 0.2);
      const inset = G.xb0 + ti, zt = t + 0.2;
      const flare = inter(hull([cube(inset, 0, zt, X - inset, G.yb1 - ti, zt + 0.01), ext(rrect(0, 0, X, Y, R), zt + inset, zt + inset + 0.01)]), cube(-1, -1, 0, X + 1, Y + 1, H));
      return {solid: union([tongue, neck, flare, ext(rrect(0, 0, X, Y, R), zt + inset, H)]), flareTop: zt + inset, inset, zt};
    }
    if (B.gf) {
      const nx = Math.round((X + 0.5) / GF.pitch), ny = Math.round((Y + 0.5) / GF.pitch), feet = [];
      const sq = (s, r, z) => ext(rrect(-s / 2, -s / 2, s, s, r), z, z + 0.01);
      const foot = union([hull([sq(35.6, 0.8, 0), sq(37.2, 1.6, 0.8)]), ext(rrect(-18.6, -18.6, 37.2, 37.2, 1.6), 0.8, 2.6), hull([sq(37.2, 1.6, 2.6), sq(41.5, 3.75, GF.h - 0.01)])]);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        let f = tr(foot, [20.75 + GF.pitch * i, 20.75 + GF.pitch * j, 0]);
        if (P.gfMagnets) for (const sx of [-13, 13]) for (const sy of [-13, 13]) f = sub(f, cylZ(20.75 + GF.pitch * i + sx, 20.75 + GF.pitch * j + sy, 3.25, -0.1, 2.4, 32));
        feet.push(f);
      }
      return {solid: union([...feet, ext(rrect(0, 0, X, Y, R), GF.h - 0.02, H)])};
    }
    const c = B.lip ? 1.8 + (P.stackClear ?? 0.1) : 0.6;   // the bottom nests into the 0.8 mm lip of the box below
    return {solid: hull([ext(rrect(c, c, X - 2 * c, Y - 2 * c, Math.max(0.5, R - c)), 0, 0.01), ext(rrect(0, 0, X, Y, R), c, H)])};
  }

  /* --- the box (or a tray) --- */
  function buildBox(B, P, opt = {}) {
    const w = P.wall, wF = B.wF, d = B.d, zf = B.zf, X = B.X, R = B.R, ov = 0.2, wt = B.wallTop;
    const S = shell(B, P);
    let cavity;
    if (B.tongue) {   // cavity steps in over the flare so the wall keeps its thickness
      const iTop = S.flareTop + 0.4, i0 = S.inset + 2.3;
      const f0 = B.free ? wF : i0; cavity = union([hull([ext(rrect(i0, f0, X - 2 * i0, B.Y - i0 - f0, 1), zf, zf + 0.01), ext(rrect(w, wF, B.Xi, B.Yi, Math.max(0.3, R - w)), Math.max(zf + (i0 - w), iTop), Math.max(zf + (i0 - w), iTop) + 0.01)]),
        ext(rrect(w, wF, B.Xi, B.Yi, Math.max(0.3, R - w)), Math.max(zf + (i0 - w), iTop), B.Hbox + 2)]);
    } else cavity = ext(rrect(w, wF, B.Xi, B.Yi, Math.max(0.3, R - w)), zf, B.Hbox + 2);
    let box = sub(S.solid, cavity);
    const inner = [], cuts = [];
    if (B.free) inner.push(...rings(B, P));
    B.cols.forEach((col, ci) => {
      const xw = [];
      if (ci > 0 && !B.free) inner.push(cube(col.x0 - d, wF - ov, zf - ov, col.x0, wF + B.Yi + ov, wt));
      col.blocks.forEach((b, bi) => {
        const topRib = b.H ? Math.min(wt, zf + P.ribFrac * b.H) : wt;
        if (b.kind === 'spare' && B.free) return;
        if (b.y0 > wF + 0.01 && !b.side && !B.free) xw.push(cube(b.x0 - ov, b.y0 - d, zf - ov, b.x1 + ov, b.y0, wt));
        if (b.any) anyRoom(b, B, P, inner, cuts);
        if (b.sideWall) inner.push(cube(b.x1, b.y0 - (bi ? d : ov), zf - ov, b.x1 + d, b.y1 + ov, wt));
        if (b.kind === 'single') for (let i = 1; i < b.n; i++) { const y = b.y0 + i * b.gap + (i - 1) * b.d; xw.push(cube(b.x0 - ov, y, zf - ov, b.x1 + ov, y + b.d, topRib)); }
        if (b.kind === 'ready') {
          const top = Math.min(wt, zf + b.m.Hb + 0.35 * b.m.figH);
          for (let i = 1; i < b.n; i++) { const y = b.y0 + i * b.pitch + (i - 1) * b.d; xw.push(cube(b.x0 - ov, y, zf - ov, b.x1 + ov, y + b.d, top)); }
        }
        if ((b.kind === 'bulk' || b.kind === 'trough') && b.fol) {
          const rt = Math.min(wt, zf + (b.kind === 'trough' ? railA(b) + 8 : Math.min(14, 0.55 * b.m.H)));
          inner.push(b.fv === 2 ? rack2(b, zf, Math.min(wt, Math.max(rt, zf + follower2Dims(b, P).tabTop + 2.5))) : rack(b, zf, rt));
        }
        if (b.kind === 'trough') {
          const bw = b.x1 - b.x0 - (b.fol ? 2 * bRackD(b) : 0), m = b.m;
          if (P.baseRails) {
            const a = railA(b);
            inner.push(prismY([[b.x0 - ov, zf - ov], [b.x0 + a + ov, zf - ov], [b.x0 - ov, zf + a + ov]], b.y0 - ov, b.y1 + ov));
            inner.push(prismY([[b.x1 + ov, zf - ov], [b.x1 + ov, zf + a + ov], [b.x1 - a - ov, zf - ov]], b.y0 - ov, b.y1 + ov));
          }
          if (P.pushSlot && b.y1 - b.y0 > 12) { const s = clamp(0.3 * m.D, 6, 16), cx = (b.x0 + b.x1) / 2; cuts.push(cube(cx - s / 2, b.y0 + 3, -1, cx + s / 2, b.y1 - 3 - (b.fol ? bFolRoom(b) : 0), zf + 0.05)); }
        }
        if (b.kind === 'wells') {
          const m = b.m, ri = (m.D + b.wc) / 2, ro = ri + 0.9, ringH = Math.min(wt, zf + Math.max(6, 0.55 * b.per * m.Hb)), cx = (b.x0 + b.x1) / 2;
          for (let i = 0; i < b.nw; i++) {
            const cy = b.y0 + ro - 0.3 + i * b.pitch;
            inner.push(sub(cylZ(cx, cy, ro, zf - ov, ringH, 72), cylZ(cx, cy, ri, zf - 1, ringH + 1, 72)));
            cuts.push(cylZ(cx, cy, 0.2 * m.D, -1, zf + 0.05, 40));
          }
        }
        if (b.kind === 'flat') {
          const m = b.m, ri = (m.D + (P.wellClear ?? 0.6)) / 2, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
          inner.push(sub(cylZ(cx, cy, ri + 0.9, zf - ov, zf + b.n * m.Hb - 0.3, 96), cylZ(cx, cy, ri, zf - 1, zf + b.n * m.Hb + 1, 96)));
          if (P.pushSlot) cuts.push(cylZ(cx, cy, 0.18 * m.D, -1, zf + 0.05, 40));
        }
      });
      if (xw.length) {
        let u = union(xw);
        if (P.notch && col.blocks.some(b => b.kind === 'single' || b.kind === 'bulk')) {
          const Hs = col.blocks.filter(b => b.kind === 'single' || b.kind === 'bulk').map(b => b.m.H);
          const nw = clamp(0.4 * (col.x1 - col.x0), 8, 24), r = nw / 2, cx = (col.x0 + col.x1) / 2, zb = zf + Math.max(0.35 * Math.min(...Hs), 3);
          const n0 = B.free ? col.blocks[0].y0 : wF, n1 = B.free ? col.blocks[0].y1 : wF + B.Yi;
          u = sub(u, union([cube(cx - r, n0, zb + r, cx + r, n1, B.Hbox + 1), cylY(cx, zb + r, r, n0, n1)]));
        }
        inner.push(u);
      }
    });
    let innerU = union(inner);
    if (innerU && inner.notch) innerU = sub(innerU, union(inner.notch));
    // clip inner walls to the cavity grown by 0.25 mm: they bond into walls and floor but never reach the outer skin or a curved corner exactly
    const clip = ext(rrect(w - 0.25, wF - 0.25, B.Xi + 0.5, B.Yi + 0.5, Math.max(0.3, R - w) + 0.25), zf - 0.25, B.Hbox + 3);
    box = innerU ? union([box, B.tongue ? inter(inter(innerU, clip), S.solid) : inter(innerU, clip)]) : box;      // and in an upper tray never out of its slanted foot
    if (B.tongue && P.lightFloor && B.free) cuts.push(...floorSlots(B, P));
    if (cuts.length) box = sub(box, union(cuts));
    const lid = B.lid;
    if (lid === 'slide') {
      const G = grooveDims(B, P), t = G.t;
      const groove = union([hull([cube(G.xb0, -1, B.zl, G.xb1, G.yb1, B.zl + 0.01), cube(G.xb0 + t, -1, B.zl + t - 0.01, G.xb1 - t, G.yb1 - t, B.zl + t)]),
        cube(G.xb0 + t, -1, B.zl + t - 0.02, G.xb1 - t, G.yb1 - t, B.Hbox + 3)]);
      box = sub(box, groove);
      if (P.latch || B.kind === 'stack') {
        box = union([box, latchBump(B, P)]);
        box = sub(box, cube(B.X / 2 - 4, -1, B.zl - 1.0, B.X / 2 + 4, 0.6, B.zl + 0.01));
      }
    } else if (lid === 'hinge') box = hingeBox(B, P, box);
    else if (lid === 'snap') box = union([box, ...claspBoxParts(B, P)]);
    else if (lid === 'chest') box = union([box, ...chestBoxParts(B, P), ...claspBoxParts(B, P)]);
    else if (lid === 'chestBolt') box = union([box, ...chestBoxParts(B, P), ...boltSet(B, P, B.Hbox, B.Hbox + LID2.Tbolt, 'front').keepers]);
    else if (lid === 'twist') box = union([box, ...chestBoxParts(B, P), ...twistBoxParts(B, P)]);
    else if (lid === 'bolts') box = union([box, ...boltSet(B, P, B.Hbox, B.Hbox + LID2.Tbolt, 'sides').keepers]);
    if (B.lip) {
      const ring = sub(ext(rrect(0, 0, X, B.Y, R), B.Hbox - 0.05, B.Hbox + 1.0), ext(rrect(0.8, 0.8, X - 1.6, B.Y - 1.6, Math.max(0.3, R - 0.8)), B.Hbox - 1, B.Hbox + 2));
      box = union([box, lid === 'slide' ? sub(ring, cube(-1, -1, B.Hbox - 2, X + 1, wF + 0.6, B.Hbox + 3)) : ring]);
    }
    if (P.frontTitle && B.title && (!B.tongue || B.free) && !FRONT_CLOSURES.has(lid)) {
      const zbot = (B.tongue ? S.flareTop : B.gf ? GF.h : B.lip ? 1.8 + (P.stackClear ?? 0.1) : 0.6) + 1.6;
      let ztop = (lid === 'slide' ? B.zl : B.Hbox) - (lid === 'slide' && P.latch ? 2.4 : 1.6);
      if (lid === 'hinge' && P.clasp) ztop = Math.min(ztop, B.Hbox - 21);
      const cap = Math.min(9, (ztop - zbot) * 0.62), T0 = textPolys(B.title, 1, P.locale);
      const cap2 = Math.min(cap, (X - 2 * R - 6) / Math.max(0.1, T0.w));
      if (cap2 >= 3) {
        const T = textPolys(B.title, cap2, P.locale), cs = csPoly(T.polys);
        const placed = k(cs.translate([X / 2 - T.w / 2, (ztop + zbot) / 2 - cap2 / 2]));
        box = sub(box, tr(k(k(placed.extrude(1.4)).rotate([90, 0, 0])), [0, 0.5, 0]));
      }
    }
    if (B.tongue) {   // middle tray: latch tab, pocket and channel underneath; a thin relief frees the tab tip from the front wall
      const cx = B.X / 2, hw = LATCH.tabW / 2 + LATCH.slot;
      box = sub(box, union([latchCuts(B, P, 0, LATCH.Ltray, B.zf + 0.6), cube(cx - hw, -1, B.zf - 0.01, cx + hw, wF + 0.6, B.zf + 0.6)]));
    }
    return box;
  }
  const cellTop = (b, B) => Math.min(B.zl - 0.6, B.zf + clamp(0.55 * b.H, 6, 14));
  /* walls round compartments that lie anywhere: every one gets a ring as high as it needs, neighbours share theirs, and gaps too narrow to print are filled */
  const ringTop = (b, B, P) => {
    const most = B.zl - 0.6, zf = B.zf; return Math.min(most, b.kind === 'pocket' ? most : b.kind === 'pile' ? zf + b.H + 1.2 : b.kind === 'line' ? zf + Math.max(8, 0.55 * b.H) : b.kind === 'cells' ? cellTop(b, B) : b.kind === 'slots' ? zf + b.deep : b.kind === 'rack' ? zf + Math.max(8, 0.5 * b.H) : zf + Math.max(8, P.ribFrac * b.H));
  };
  function rings(B, P) {
    const d = B.d, l = B.cols.map(c => c.blocks[0]).filter(b => b.kind !== 'spare'), sq = (b, g) => k(k(CrossSection.square([b.x1 - b.x0 + 2 * g, b.y1 - b.y0 + 2 * g])).translate([b.x0 - g, b.y0 - g])), rooms = k(CrossSection.union(l.map(b => sq(b, 0)))), tops = [...new Set(l.map(b => +ringTop(b, B, P).toFixed(2)))].sort((a, b) => a - b);
    return tops.map(t => { const u = k(CrossSection.union(l.filter(b => ringTop(b, B, P) > t - 0.02).map(b => sq(b, d)))); return ext(k(k(k(u.offset(0.8, 'Miter', 2)).offset(-0.8, 'Miter', 2)).subtract(rooms)), B.zf - 0.2, t); });
  }
  /* piles get finger notches in the walls beside them and a hole to push from below; lines get ribs; a pocket gets a slope at the front to slide small parts out */
  function anyRoom(b, B, P, inner, cuts) {
    const zf = B.zf, x0 = b.x0, x1 = b.x1, y0 = b.y0, y1 = b.y1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0;
    if (b.kind === 'pile' && B.free) {
      const nw = s => clamp(0.32 * s, 12, 26), zb = zf + Math.min(3, 0.3 * b.H), far = B.d + 0.05, top = B.zl;
      for (const [on, a] of [[x0 > B.w + 1, [x0 - far, cy, x0 + 0.05, cy, 1]], [x1 < B.X - B.w - 1, [x1 - 0.05, cy, x1 + far, cy, 1]], [y0 > B.wF + 1, [cx, y0 - far, cx, y0 + 0.05, 0]], [y1 < B.wF + B.Yi - 1, [cx, y1 - 0.05, cx, y1 + far, 0]]]) { if (!on) continue; const r = nw(a[4] ? h : w) / 2, rr = Math.min(r, 6); if (top - zb < 3) continue; const q = a[4] ? [a[0], cy - r, a[2], cy + r] : [cx - r, a[1], cx + r, a[3]]; inner.notch = inner.notch || []; inner.notch.push(cube(q[0], q[1], zb, q[2], q[3], B.Hbox + 1)); void rr; }
    }
    if (b.kind === 'pile' && P.pushSlot && !B.tongue && Math.min(w, h) > 26) cuts.push(cylZ(cx, cy + pushOff(b, B, P), 10, -1, zf + 0.05, 48));
    if (b.kind === 'line' && b.rib) for (let i = 1; i < b.lines.length; i++) { const c = b.lines[i].y - LGAP / 2 - b.rib, ax = b.ox, ay = b.oy, zt = Math.min(B.zl - 0.6, zf + clamp(0.4 * b.H, 7, 16)); inner.push(b.rot ? cube(ax + c, y0 - 0.2, zf - 0.2, ax + c + b.rib, y1 + 0.2, zt) : cube(x0 - 0.2, ay + c, zf - 0.2, x1 + 0.2, ay + c + b.rib, zt)); }
    if (b.kind === 'cells') {
      const zt = cellTop(b, B), up = c => cube(c, y0 - 0.2, zf - 0.2, c + b.rib, y1 + 0.2, zt), over = c => cube(x0 - 0.2, c, zf - 0.2, x1 + 0.2, c + b.rib, zt);
      for (let i = 1; i < b.nx; i++) { const c = i * (b.u + b.rib) - b.rib; inner.push(b.rot ? over(b.oy + c) : up(b.ox + c)); } for (let i = 1; i < b.ny; i++) { const c = i * (b.v + b.rib) - b.rib; inner.push(b.rot ? up(b.ox + c) : over(b.oy + c)); }
      if (P.floorText && b.tags) for (const [i, px, py, q] of cellPieces(b)) { const t = b.tags[i - b.from]; if (!t) continue; const w1 = q ? b.v : b.u, h1 = q ? b.u : b.v, T0 = textPolys(String(t), 1, P.locale), cap = Math.min(8, (w1 - 6) / Math.max(0.1, T0.w), (h1 - 6) * 0.6); if (cap < 2.8) continue; const T1 = textPolys(String(t), cap, P.locale); cuts.push(ext(k(csPoly(T1.polys).translate([px - T1.w / 2, py - cap / 2])), zf - (B.tongue ? 0.6 : 0.4), zf + 0.3)); }
    }
    if (b.kind === 'slots') {      // a cushion as high as the slots are deep. Every slot is a little narrower in its lower half, so that the ring stands by itself
      const zt = Math.min(B.zl - 0.6, zf + b.deep), zm = zf + Math.round(b.deep * 2.5) * 0.2, all = k(k(CrossSection.square([w + 0.4, h + 0.4])).translate([x0 - 0.2, y0 - 0.2])), holes = e => k(CrossSection.union(slotPieces(b).map(([, px, py, q]) => { const a = q ? b.v - e : b.u, c = q ? b.u : b.v - e; return k(k(CrossSection.square([a, c])).translate([px - a / 2, py - c / 2])); })));
      inner.push(ext(k(all.subtract(holes(Math.min(0.6, b.v / 4)))), zf - 0.2, zm), ext(k(all.subtract(holes(0))), zm - 0.02, zt));
    }
    if (b.kind === 'rack') {
      const a = rackA(b), c0 = b.rot ? b.oy : b.ox, s0 = b.rot ? y0 : x0, s1 = b.rot ? y1 : x1, pr = b.rot ? prismX : prismY, l0 = (b.rot ? x0 : y0) - 0.2, l1 = (b.rot ? x1 : y1) + 0.2, c1 = c0 + b.w;
      if (a > 0.5) { inner.push(pr([[s0 - 0.2, zf - 0.2], [c0 + a, zf - 0.2], [c0, zf + a], [s0 - 0.2, zf + a]], l0, l1), pr([[s1 + 0.2, zf - 0.2], [s1 + 0.2, zf + a], [c1, zf + a], [c1 - a, zf - 0.2]], l0, l1)); }
    }
    if (b.kind === 'pocket' && b.H >= 8 && h > 16) { const r = Math.min(9, 0.35 * h, B.zl - 0.6 - zf - 1), p = [[y0 - 0.2, zf - 0.2], [y0 + r, zf - 0.2]]; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; p.push([y0 + r - r * Math.sin(a), zf + r - r * Math.cos(a)]); } p.push([y0 - 0.2, zf + r]); inner.push(prismX(p.filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-4), x0 - 0.2, x1 + 0.2)); }
    if (P.floorText) { const t = roomText(b, B, P); if (t) cuts.push(ext(t.cs, zf - (B.tongue ? 0.6 : 0.4), zf + 0.3)); }
  }
  const pushOff = (b, B, P) => P.floorText && roomText(b, B, P) ? Math.min(18, (b.y1 - b.y0) / 2 - 13) : 0;
  /* the name of a compartment, cut into its floor: {cs, box: [x0, y0, x1, y1]} */
  function roomText(b, B, P) {
    if (!b.any || b.kind === 'line' && b.rib && b.lines.length > 1 || b.kind === 'cells' || b.kind === 'slots' || b.kind === 'rack') return null; const s = blockLabel(b, P); if (!s || s[0] === '×') return null; const w = b.x1 - b.x0, h = b.y1 - b.y0, T0 = textPolys(s, 1, P.locale), cap = Math.min(7, (w - 9) / Math.max(0.1, T0.w), (h - (b.kind === 'pocket' ? 18 : 6)) * 0.6); if (!(cap >= 2.8)) return null;
    const T = textPolys(s, cap, P.locale), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2 + (b.kind === 'pocket' ? 3 : 0), x = cx - T.w / 2, y = cy - cap / 2; return {cs: k(csPoly(T.polys).translate([x, y])), box: [x - 3, y - 2.5, x + T.w + 3, y + cap + 2.5]};
  }
  /* the floors of the upper trays: slots across the pieces that lie or stand on them, away from the edge, the latch and the name. A slot is narrower than the smallest tile */
  function floorSlots(B, P) {
    const SW = 14, BAR = 5, LEN = 52, out = [], cut = B.cut || 0, lim = [B.w + cut + 2, B.wF + 3, B.X - B.w - cut - 2, B.wF + B.Yi - cut - 2], cx = B.X / 2, latch = [cx - LATCH.tabW / 2 - LATCH.slot - 4, 0, cx + LATCH.tabW / 2 + LATCH.slot + 4, LATCH.Ltray + 5];
    for (const col of B.cols) { const b = col.blocks[0]; if (b.kind !== 'pile' && b.kind !== 'line') continue; const q = [Math.max(lim[0], b.x0 + 4), Math.max(lim[1], b.y0 + 4), Math.min(lim[2], b.x1 - 4), Math.min(lim[3], b.y1 - 4)], along = b.kind === 'line' ? !!b.rot : q[2] - q[0] > q[3] - q[1], t = P.floorText ? roomText(b, B, P) : null;      // along: slots run left to right
      const A = along ? 0 : 1, a0 = q[A], a1 = q[A + 2], c0 = q[1 - A], c1 = q[3 - A]; if (a1 - a0 < 12 || c1 - c0 < SW) continue; const n = Math.max(1, Math.floor((c1 - c0 + BAR) / (SW + BAR))), step = (c1 - c0 + BAR) / n, m = Math.max(1, Math.ceil((a1 - a0 + BAR) / (LEN + BAR))), run = (a1 - a0 + BAR) / m;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s0 = c0 + i * step + (step - BAR - SW) / 2, e0 = a0 + j * run; let parts = [[e0, e0 + run - BAR]]; for (const v of [latch, t && t.box]) { if (!v || !(s0 < v[3 - A] && s0 + SW > v[1 - A])) continue; parts = parts.flatMap(([a, z]) => a < v[A + 2] && z > v[A] ? [[a, v[A] - 1], [v[A + 2] + 1, z]] : [[a, z]]); }
        for (const [a, z] of parts) { if (z - a < 10) continue; const r = along ? [a, s0, z - a, SW] : [s0, a, SW, z - a]; out.push(ext(rrect(r[0], r[1], r[2], r[3], 4), -1, B.zf + 0.05)); } } }
    return out;
  }
  const railA = b => { const bw = b.x1 - b.x0 - (b.fol ? 2 * bRackD(b) : 0); return Math.min((bw - b.m.D) / 2 + b.m.Hb + 0.6, bw * 0.3); };
  /* ratchet racks on both side walls of a bulk slot or trough: steep faces look toward -y (the minis) */
  function rack(b, zf, ztop) {
    const p = RACK.p, dd = RACK.d, ov = 0.2, y0 = b.y0 + 1.7, y1 = b.y1 - 1.7;
    const L = [], Rr = [];
    L.push([b.x0 - ov, y1]); Rr.push([b.x1 + ov, y1]);
    for (let y = y1 - p; y >= y0; y -= p) { L.push([b.x0 - ov, y + p - 0.001], [b.x0 + dd, y]); Rr.push([b.x1 + ov, y + p - 0.001], [b.x1 - dd, y]); }
    const yl = L[L.length - 1][1];
    L.push([b.x0 - ov, yl]); Rr.push([b.x1 + ov, yl]);
    const a = ext(csPoly([L]), zf - ov, ztop), c = ext(csPoly([Rr]), zf - ov, ztop);
    return union([a, c]);
  }

  /* --- hinged lid: knuckles, catch and magnet pockets on the box --- */
  function hingeGeo(B, P) {
    const rk = HINGE.rk, T = lidThick(B, P), ya = B.Y + rk + 0.3, za = B.Hbox + T - rk;
    const Lh = Math.min(B.X - 2 * B.R - 6, Math.max(30, 0.75 * B.X)), n = 5, kl = (Lh - (n - 1) * HINGE.gap) / n, x0 = (B.X - Lh) / 2;
    const knuckles = []; for (let i = 0; i < n; i++) knuckles.push([x0 + i * (kl + HINGE.gap), x0 + i * (kl + HINGE.gap) + kl, i % 2 === 0 ? 'box' : 'lid']);
    return {rk, T, ya, za, Lh, kl, x0, knuckles};
  }
  const lidThick = (B, P) => B.lid === 'hinge' ? Math.max(2.0, P.magnets ? P.magH + 0.6 : 2.0) : P.lidT;
  function hingeBox(B, P, box) {
    const H = hingeGeo(B, P), parts = [], cuts = [];
    for (const [a, b, who] of H.knuckles) {
      if (who !== 'box') continue;
      const zlow = H.za - H.rk - (H.ya - B.Y) - 1.5;   // web under the barrel at about 55°, so it prints without support
      parts.push(hull([prismX(circlePts(H.ya, H.za, H.rk), a, b), prismX([[B.Y - 0.4, zlow], [B.Y - 0.4, B.Hbox - 0.3], [B.Y + 0.01, B.Hbox - 0.3], [B.Y + 0.01, zlow]], a, b)]));
    }
    box = union([box, ...parts]);
    box = sub(box, teardropX(H.ya, H.za, holeD(P) / 2, H.x0 - 1, H.x0 + H.Lh + 1, 1));
    if (P.clasp) {   // catch ridge on the front face for the clasp hook
      const zc = B.Hbox - 1 - CLASP.L, cw = CLASP.w + 2;
      box = union([box, prismX([[0.3, zc - 1.6], [-1.0, zc - 0.25], [-1.0, zc + 0.2], [0.3, zc + 1.4]], B.X / 2 - cw / 2, B.X / 2 + cw / 2)]);
    }
    if (P.magnets) for (const mx of [B.X * 0.25, B.X * 0.75]) cuts.push(cylZ(mx, B.wF / 2, P.magD / 2 + P.magFit, B.Hbox - P.magH - 0.2, B.Hbox + 1, 40));
    return sub(box, union(cuts));
  }


  /* ===== follower v2 ===== */
  const hull2 = pts => {
    const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  };
  // a ring sector in (y, z) around (cy, cz), angles in degrees from +y toward +z
  const arcPts = (cy, cz, r0, r1, a0, a1, n = 48) => {
    const p = [];
    for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; p.push([cy + r1 * Math.cos(a), cz + r1 * Math.sin(a)]); }
    for (let i = n; i >= 0; i--) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; p.push([cy + r0 * Math.cos(a), cz + r0 * Math.sin(a)]); }
    return p;
  };
  /* teeth on both side walls: walking toward -y each tooth is a square locking face, a flat valley and a ramp up to the
     next tip. The pawl sits in a valley with its back against a locking face, so the stack cannot push it back; pushed
     toward the minis it rides up the ramp. The right wall is half a tooth behind the left, so one side always locks
     within 1.25 mm. The tops are chamfered so a follower dropped in from above is guided into place. */
  function rack2(b, zf, ztop) {
    const {d, p, v} = RACK2, ov = 0.2, y0 = b.y0 + 0.6, y1 = b.y1 - 0.4, out = [];
    for (const [x0, s, phi] of [[b.x0, 1, 0], [b.x1, -1, p / 2]]) {
      const f = y => { const kk = Math.floor((y1 - phi - y) / p + 1e-9), t = y1 - phi - kk * p; return y > t - v ? 0 : d * ((t - v) - y) / (p - v); };
      // the valley floor sits 0.01 mm inside the wall, so it never meets the wall's face or a rounded corner edge to edge
      const xv = x0 - s * 0.01, at = q => q > 1e-9 ? x0 + s * q : xv;
      const pts = [[x0 - s * ov, y1], [at(f(y1 - 1e-6)), y1]];
      for (let kk = -1; ; kk++) {
        const t = y1 - phi - kk * p;
        if (t - v <= y0 && t <= y0) break;
        if (t < y1 - 1e-6 && t > y0 + 1e-6) pts.push([x0 + s * d, t], [xv, t]);
        if (t - v < y1 - 1e-6 && t - v > y0 + 1e-6) pts.push([xv, t - v]);
      }
      pts.push([at(f(y0 + 1e-6)), y0], [x0 - s * ov, y0]);
      const clean = pts.filter((q, i, a) => !i || Math.abs(q[0] - a[i - 1][0]) > 1e-6 || Math.abs(q[1] - a[i - 1][1]) > 1e-6);
      let r = ext(csPoly([ccw(clean)]), zf - ov, ztop);
      r = sub(r, prismY([[x0, ztop + 0.05], [x0 + s * (d + 2), ztop - d - 1.95], [x0 + s * (d + 2), ztop + 2], [x0, ztop + 2]], y0 - 1, y1 + 1));
      out.push(r);
    }
    return union(out);
  }
  // follower v2 sizes for a block. Each side has a spring arm, rooted near the top and free at the bottom, with the pawl
  // at its very tip. The arm is sized so that pushing the pawl all the way out of a tooth (its reach plus the plate's side
  // play) bends it under 0.8% strain, and the slot behind it leaves room for that and more. g = how far the pawl tip stays
  // short of the valley floor.
  function follower2Dims(b, P, g = RACK2.d - clamp(P.folReach ?? (RACK2.d - FOL2.g), 0.4, 0.95)) {
    const free = b.x1 - b.x0 - 2 * RACK2.d, Wf = free - 2 * FOL2.side, isT = b.kind === 'trough';
    const hf = isT ? clamp(0.9 * b.m.D, Math.min(22, b.m.D), b.m.D) : clamp(0.58 * b.m.H, Math.min(18, b.m.H - 3), b.m.H - 3);
    const armBot = isT && P.baseRails ? railA(b) + 1.6 : 1.0, armTop = Math.min(hf - 2.5, armBot + 14);
    const a = armTop - FOL2.sl / 2 - (armBot + 1.75), e = RACK2.d - g + FOL2.side;
    const aw = clamp(2 * 0.008 * a * a / (3 * e), 0.7, 1.2);
    return {free, Wf, hf, isT, armBot, armTop, tabBot: armBot, tabTop: armBot + 3.5, aw, a, e};
  }
  /* the follower, printed flat with its back face on the bed (z = 0) and its front, which meets the minis, on top.
     Local x runs across the slot, y up. g = how far the pawl tip stays short of the valley floor. */
  function follower2(b, P, g = RACK2.d - clamp(P.folReach ?? (RACK2.d - FOL2.g), 0.4, 0.95), label = '') {
    const F = follower2Dims(b, P, g), {Wf, hf, isT, armBot, armTop, aw} = F, tf = FOL2.t, d = RACK2.d, sl = FOL2.sl;
    const tabH = isT ? 0 : Math.max(0, Math.min(b.m.H - 4, hf + 9) - hf);
    let outline = [[-Wf / 2, 0], [Wf / 2, 0], [Wf / 2, hf], [-Wf / 2, hf]];
    if (isT && P.baseRails) { const a = railA(b) + 0.4; outline = [[-Wf / 2 + a, 0], [Wf / 2 - a, 0], [Wf / 2, a], [Wf / 2, hf], [-Wf / 2, hf], [-Wf / 2, a]]; }
    let plate = ext(csPoly([outline]), 0, tf);
    if (tabH > 3) plate = union([plate, sub(ext(rrect(-6, hf - 1, 12, tabH + 1, 3), 0, tf), cylZ(0, hf + tabH - 4, 2.6, -1, tf + 1))]);
    const cuts = [], adds = [];
    for (const s of [-1, 1]) {
      const xo = s * Wf / 2, xi = xo - s * aw;
      cuts.push(cube(Math.min(xi, xi - s * sl), -1, -1, Math.max(xi, xi - s * sl), armTop - sl / 2, tf + 1), cylZ(xi - s * sl / 2, armTop - sl / 2, sl / 2, -1, tf + 1, 24));   // round end: no sharp corner at the arm's root
      cuts.push(cube(Math.min(xo + s * 2, xi - s * sl), -1, -1, Math.max(xo + s * 2, xi - s * sl), armBot, tf + 1));
      // pawl: a square tab on the back face, 1 mm thick, its lower outer corner chamfered so it rides over a tooth top
      const reach = FOL2.side + d - g, y0 = F.tabBot, y1 = F.tabTop, ch = Math.min(0.6, reach - 0.1);
      adds.push(ext(csPoly([ccw([[xo - s * 0.4, y0], [xo + s * (reach - ch), y0], [xo + s * reach, y0 + ch], [xo + s * reach, y1], [xo - s * 0.4, y1]])]), 0, FOL2.tab));
    }
    // spring pad: two 0.8 mm tongues on the back face, one from each side to just past the middle, each carrying a bump that
    // stands 1 mm proud of the front face; the minis press the bumps in and the tongues bend out behind the follower
    const xin = Wf / 2 - aw - sl - 0.8, th = Math.min(4, hf * 0.18), tt = 0.8;
    const ys = isT ? [hf * 0.55] : [hf * 0.32, hf * 0.62];
    ys.forEach((yc, i) => {
      const s = i % 2 ? 1 : -1, xr = s * xin, xf = -s * 1.5, lo = Math.min(xr, xf), hi = Math.max(xr, xf);
      const slotBox = cube(s < 0 ? lo : lo - 0.8, yc - th / 2 - 0.8, -1, s < 0 ? hi + 0.8 : hi, yc + th / 2 + 0.8, tf + 1);
      cuts.push(sub(slotBox, cube(lo - 0.01, yc - th / 2, -2, hi + 0.01, yc + th / 2, tf + 2)));
      cuts.push(cube(lo + (s < 0 ? 0.6 : 0), yc - th / 2 - 0.01, tt, hi - (s > 0 ? 0.6 : 0), yc + th / 2 + 0.01, tf + 1));
      adds.push(cylZ(xf + s * 1.7, yc, Math.min(1.5, th / 2 - 0.3), tt - 0.01, tf + FOL2.pad, 32));
    });
    let f = sub(plate, union(cuts));
    f = union([f, ...adds]);
    if (label) {
      const cap = Math.min(3.6, hf - (ys[ys.length - 1] + th / 2 + 0.8) - 1.6, (Wf - 2 * (aw + sl) - 3) / Math.max(0.1, textPolys(label, 1, P.locale).w));
      const T = cap >= 1.8 ? textPolys(label, cap, P.locale) : null;
      if (T && T.polys.length) f = sub(f, ext(k(csPoly(T.polys).translate([-T.w / 2, hf - 0.8 - cap])), tf - 0.4, tf + 1));
    }
    return f;
  }

  /* ===== clasps (A3, a lift-off lid, and E2, a chest). A flap hinges at the lid's edge on two 45° cone pins and prints in
     place, lying flat in front of the lid, so it can never come off. Its lip goes under a Ø6 keeper bar on the box; the
     lip's top is an arc about the hinge axis, so a pull on the lid passes straight through the hinge and cannot swing the
     flap open. Two spring fingers along the flap's edges carry a dome that clicks into a groove in the lid's ears twice:
     shut, and open 22° so the lip clears the bar and the clasp stays put while the lid comes off. The lip is ramped
     underneath, so a lid closed onto hanging clasps pushes them aside instead of jamming. Everything that bends, bends in
     the print plane, and nothing overhangs: the flap lies flat and the lip stands up from it. The flap's inner face passes
     through the hinge axis, so folded flat it sits on the plate. ===== */
  const CL = {rk: 3.5, ya: -7.5, wf: 7.2, ki: 7.7, ko: 10.5, rc: 2.2, g: 0.5, Kd: 12, ky: -3.9, kr: 3.0, c: 0.25, lipT: 3.0,
    lipTip: -1.9, tab: 3.0, fw: 1.2, fs: 0.6, fr0: 4.4, fr1: 14.0, rb: 6.0, bh: 0.8, br: 0.8, er: 8.5, ea0: 8, ea1: 44, gw: 1.4, gd: 0.5, open: 22};
  function closurePositions(X) {
    const n = X < 50 ? 1 : X < 170 ? 2 : 3, e = Math.max(13, 0.25 * X);
    return n === 1 ? [X / 2] : n === 2 ? [e, X - e] : [0.2 * X, 0.5 * X, 0.8 * X];
  }
  // hinge axis A and keeper bar K in the box's (y, z) for the front clasps; the back ones are mirrored
  function claspGeo(B) {
    const T = lidT2(B.lid), A = [CL.ya, B.Hbox + T - CL.rk], K = [CL.ky, B.Hbox - CL.Kd];
    return {xs: closurePositions(B.X), A, K, T, Rc: Math.hypot(K[0] - A[0], K[1] - A[1]) + CL.kr + CL.c, back: B.lid === 'snap'};
  }
  const toBack = (B, m) => m ? tr(k(m.mirror([0, 1, 0])), [0, B.Y, 0]) : null;
  const bothSides = (B, G, m) => G.back ? union([m, toBack(B, m)]) : m;
  // the box's half: a Ø6 keeper bar between two cheeks that slope back into the wall
  function claspBoxParts(B, P) {
    const G = claspGeo(B), K = G.K, out = [];
    const cheek = hull2([...circlePts(K[0], K[1], CL.kr + 0.6, 48), [0.5, K[1] + CL.kr + 0.6], [0.5, Math.max(0.4, K[1] - CL.kr - 8.1)]]);
    for (const xl of G.xs) out.push(cylX(K[0], K[1], CL.kr, xl - CL.ko, xl + CL.ko, 48), prismX(cheek, xl - CL.ko, xl - CL.ki), prismX(cheek, xl + CL.ki, xl + CL.ko));
    return [bothSides(B, G, union(out))];
  }
  // the lid's half: two knuckles carrying the cone pins, an ear under each knuckle with the click groove, and the lug that
  // joins them to the lid. Between the knuckles the lid stops short of the flap's knuckle.
  function claspLidParts(B, P, z0, ztop) {
    const G = claspGeo(B), [ya, za] = G.A, rk = CL.rk, add = [], cuts = [], zb = za - CL.rb;
    const fan = [[ya, za]];
    for (let i = 0; i <= 12; i++) { const a = (CL.ea0 + (CL.ea1 - CL.ea0) * i / 12) * Math.PI / 180; fan.push([ya - CL.er * Math.sin(a), za - CL.er * Math.cos(a)]); }
    for (const xl of G.xs) {
      add.push(cube(xl - CL.ki, ya + rk + 0.4, z0, xl + CL.ki, 0.5, ztop));
      for (const s of [-1, 1]) {
        const xi = xl + s * CL.ki, xo = xl + s * CL.ko, x0 = Math.min(xi, xo), x1 = Math.max(xi, xo);
        add.push(cylX(ya, za, rk, x0, x1, 48), prismX(fan, x0, x1), cube(x0, ya, z0, x1, 0.5, ztop), coneX(ya, za, CL.rc, xi + s * 0.01, CL.rc, -s));
        // the click grooves: a V along the radius through the dome's shut position, and another where it sits when open
        for (const extra of [0, CL.open]) {
          const al = Math.atan2(rk / 2, CL.rb) + extra * Math.PI / 180, u = [-Math.sin(al), -Math.cos(al)], t = [Math.cos(al), -Math.sin(al)], gp = [];
          for (const r of [rk + 0.3, CL.er + 1]) { const cy = ya + u[0] * r, cz = za + u[1] * r;
            gp.push([xi - s * 0.05, cy - t[0] * CL.gw / 2, cz - t[1] * CL.gw / 2], [xi - s * 0.05, cy + t[0] * CL.gw / 2, cz + t[1] * CL.gw / 2], [xi + s * CL.gd, cy, cz]); }
          cuts.push(hull(gp));
        }
        // a lead-in along the ear's outer edge: a 0.6 mm chamfer where it meets the inner face, so a bump arriving
        // there is pushed aside instead of butting the edge
        const th = CL.ea1 * Math.PI / 180, d = [-Math.sin(th), -Math.cos(th)], nv = [Math.cos(th), -Math.sin(th)], e = 0.6, pts = [];
        for (const r of [rk, CL.er + 1]) {
          const ey = ya + d[0] * r, ez = za + d[1] * r;
          pts.push([xi - s * 0.05, ey - nv[0] * 0.05, ez - nv[1] * 0.05], [xi - s * 0.05, ey + nv[0] * (e + 0.05), ez + nv[1] * (e + 0.05)], [xi + s * (e + 0.05), ey - nv[0] * 0.05, ez - nv[1] * 0.05]);
        }
        cuts.push(hull(pts));
      }
    }
    return {add: [bothSides(B, G, union(add))], cuts: [bothSides(B, G, union(cuts))]};
  }
  // one flap, shut, centred on x = 0
  function claspFlap(B, P) {
    const G = claspGeo(B), [ya, za] = G.A, rk = CL.rk, Rc = G.Rc, R1 = Rc + CL.lipT, ut = CL.lipTip - ya, w = CL.wf, n = 24;
    const top = u => za - Math.sqrt(Rc * Rc - u * u), bot = u => za - Math.sqrt(R1 * R1 - u * u);
    const lip = [[ya - 0.5, top(0) + 0.6]];
    for (let i = 0; i <= n; i++) lip.push([ya + ut * i / n, top(ut * i / n)]);              // the catch: an arc about the hinge axis
    // underneath, a 45° ramp from the tip back to the full thickness: a lid lowered onto a hanging clasp meets the ramp and
    // swings the clasp aside instead of resting on the lip
    const zt = top(ut) - 0.4; let u0 = 0; for (let u = 0; u <= ut; u += 0.01) if (zt - (ut - u) >= bot(u)) { u0 = u; break; }
    lip.push([ya + ut, zt]);
    for (let i = n; i >= 0; i--) { const u = u0 * i / n; lip.push([ya + u, i === n ? zt - (ut - u0) : bot(u)]); }
    lip.push([ya - 0.5, bot(0)]);
    const fillet = [[ya - 0.01, top(0) + 1.0], [ya - 0.01, top(0) - 0.01], [ya + 1.0, top(1.0) - 0.01]];
    const vb = za - R1 - CL.tab;
    const body = [[ya - rk, vb], [ya, vb], [ya, za], [ya - rk, za]];
    const prof = k(CrossSection.union([csPoly([ccw(body)]), csPoly([ccw(lip)]), csPoly([ccw(fillet)]), csPoly([ccw(circlePts(ya, za, rk, 64))])]));
    let flap = tr(k(k(prof.extrude(2 * w)).rotate([90, 0, 90])), [-w, 0, 0]);
    // spring fingers: a slot along each edge and across the finger's free end near the knuckle
    const dn = (P.pipClear ?? 0.3) / Math.cos(Math.PI / 4), rs = CL.rc - CL.g + dn, cut = [], bumps = [];
    for (const s of [-1, 1]) {
      const xa = s * (w - CL.fw - CL.fs), xb = s * (w - CL.fw);
      cut.push(cube(Math.min(xa, xb), ya - rk - 1, za - CL.fr1, Math.max(xa, xb), ya + 1, za - CL.fr0 + CL.fs),
        cube(Math.min(xa, s * (w + 1)), ya - rk - 1, za - CL.fr0, Math.max(xa, s * (w + 1)), ya + 1, za - CL.fr0 + CL.fs),
        coneX(ya, za, rs, s * (w + 0.01), rs, -s));
      // the bump: a dome in the middle of the finger's edge, 0.8 mm proud, so whatever edge it meets it rides up a curve
      const dome = tr(k(Manifold.sphere(CL.br, 32)), [s * (w + CL.bh - CL.br), ya - rk / 2, za - CL.rb]);
      bumps.push(inter(dome, cube(Math.min(s * (w - CL.fw + 0.1), s * 9), ya - rk, za - CL.rb - 2, Math.max(s * (w - CL.fw + 0.1), s * 9), ya, za - CL.rb + 2)));
    }
    flap = union([sub(flap, union(cut)), ...bumps]);
    return flap;
  }
  // every flap of a box, shut (assembled) and folded out flat (as printed), in the box's frame
  function claspFlaps(B, P) {
    const G = claspGeo(B), [ya, za] = G.A, one = claspFlap(B, P);
    const open = k(k(k(one.translate([0, -ya, -za])).rotate([-90, 0, 0])).translate([0, ya, za]));
    const row = m => union(G.xs.map(xl => tr(m, [xl, 0, 0])));
    return {closed: bothSides(B, G, row(one)), flat: bothSides(B, G, row(open))};
  }

  // locating skirt inside the walls on the front and sides; it stops `stop` mm short of the back so the lid swings clear
  function rimSkirt(B, P, z0, stop) {
    const c = 0.3, so = rrect(P.wall + c, B.wF + c, B.Xi - 2 * c, B.Yi - 2 * c, Math.max(0.3, B.R - P.wall - c)), si = rrect(P.wall + c + 1.2, B.wF + c + 1.2, B.Xi - 2 * c - 2.4, B.Yi - 2 * c - 2.4, Math.max(0.3, B.R - P.wall - c - 1.2));
    return inter(ext(k(so.subtract(si)), z0 - HINGE.skirt + 0.3, z0 + 0.01), cube(-1, -1, z0 - HINGE.skirt, B.X + 1, B.Y - stop, z0 + 1));
  }
  function lidArt(B, P, region, ztop, avoid = []) {
    const art = artCS(B, P, region, avoid);
    if (!art) return {cut: null, part: null};
    const dep = (P.art && P.art.depth) || 0.6;
    return {cut: ext(art, ztop - dep, ztop + 1), part: P.art.style === 'inlay' ? ext(art, ztop - dep, ztop) : null};
  }

  /* ===== A3: a lift-off lid with a skirt all round and clasps on the front and the back ===== */
  function snapLid(B, P) {
    const z0 = B.Hbox, ztop = z0 + LID2.T, LL = claspLidParts(B, P, z0, ztop), F = claspFlaps(B, P);
    const add = [ext(rrect(0, 0, B.X, B.Y, B.R), z0, ztop), rimSkirt(B, P, z0, 0), ...LL.add];
    const A = lidArt(B, P, [3, 3, B.X - 3, B.Y - 3], ztop);
    const lid = sub(union(add), union([...LL.cuts, A.cut]));
    return {lid, art: A.part ? inter(A.part, ext(rrect(0, 0, B.X, B.Y, B.R), z0, ztop + 1)) : null, flip: true, top: ztop, clasps: F.closed, claspsFlat: F.flat};
  }

  /* ===== E chest: box and lid print as one piece, joined by five knuckles on 45° cones; the hinge axis sits at half the
     closed height, so the lid prints flat behind the box and opens all the way. Two lid-mounted latches hold it shut. ===== */
  const CHEST = {rk: 4.5, rc: 2.8, gap: 0.4, s0: 0.8, s1: 4.0};
  function chestGeo(B, P) {
    const T = lidT2(B.lid), rk = CHEST.rk, ya = B.Y + CHEST.s0 + rk, za = (B.Hbox + T) / 2, cl = P.pipClear ?? 0.3, g = CHEST.gap;
    const Lh = Math.min(B.X - 2 * B.R - 4, Math.max(40, 0.72 * B.X)), kl = (Lh - 4 * g) / 5, x0 = (B.X - Lh) / 2, kn = [];
    for (let i = 0; i < 5; i++) kn.push([x0 + i * (kl + g), x0 + i * (kl + g) + kl, i % 2 ? 'L' : 'B']);
    const rc = Math.min(CHEST.rc, kl * 0.3);
    return {T, rk, ya, za, cl, g, rc, kn, Pp: m => k(k(k(m.translate([0, -ya, -za])).rotate([180, 0, 0])).translate([0, ya, za]))};
  }
  const coneX = (y, z, r0, x0, len, dir) => { const cn = k(Manifold.cylinder(len, r0, 0, 48)); return dir > 0 ? tr(k(cn.rotate([0, 90, 0])), [x0, y, z]) : tr(k(cn.rotate([0, -90, 0])), [x0, y, z]); };
  function chestBoxParts(B, P) {
    const C = chestGeo(B, P), out = [];
    const web = hull2([...circlePts(C.ya, C.za, C.rk, 48), [B.Y - 0.5, Math.max(0.4, C.za - 11)], [B.Y - 0.5, C.za + C.rk]]);
    C.kn.forEach(([a, b, who], i) => {
      if (who !== 'B') return;
      out.push(prismX(web, a, b));
      if (i > 0) out.push(coneX(C.ya, C.za, C.rc, a + 0.01, C.rc, -1));
      if (i < C.kn.length - 1) out.push(coneX(C.ya, C.za, C.rc, b - 0.01, C.rc, +1));
    });
    return out;
  }
  // the lid closed (lid) and as printed (lidPrint, folded open behind the box); the art follows the lid
  function chestLid(B, P) {
    const C = chestGeo(B, P), z0 = B.Hbox, ztop = z0 + C.T, dn = C.cl / Math.cos(Math.PI / 4);
    const add = [ext(rrect(0, 0, B.X, B.Y + CHEST.s1, B.R), z0, ztop), rimSkirt(B, P, z0, 14)], cuts = [];
    let avoid = [], extra = null;
    if (B.lid === 'chest') { const LL = claspLidParts(B, P, z0, ztop); add.push(...LL.add); cuts.push(...LL.cuts); extra = {flaps: claspFlaps(B, P)}; }
    if (B.lid === 'chestBolt') { extra = boltSet(B, P, z0, ztop, 'front'); add.push(...extra.lidAdd); cuts.push(...extra.lidCut); avoid = extra.avoid; }
    if (B.lid === 'twist') { extra = twistLidParts(B, P, z0, ztop); add.push(...extra.lidAdd); cuts.push(...extra.lidCut); }
    const A = lidArt(B, P, [3, 3, B.X - 3, B.Y - 3], ztop, avoid);
    let closed = sub(union(add), union([...cuts, A.cut]));
    // knuckles built where they print: a post from the strap up to the barrel, with a sloped underside
    const yS0 = 2 * C.ya - (B.Y + CHEST.s1), yS1 = 2 * C.ya - (B.Y + CHEST.s0), kn = [];
    for (const [a, b, who] of C.kn) if (who === 'L')
      kn.push(cube(a, yS0, 0, b, yS1, C.za - 0.3), prismX(hull2([...circlePts(C.ya, C.za, C.rk, 48), [yS0 + 0.05, C.za - C.rk - (yS0 - (C.ya - C.rk))], [yS1, C.za - C.rk - 6], [yS1, C.za]]), a, b));
    let pr = union([C.Pp(closed), ...kn]);
    const sockets = [];
    for (const [a, b, who] of C.kn) if (who === 'L')
      sockets.push(coneX(C.ya, C.za, C.rc - C.g + dn, a - 0.01, C.rc - C.g + dn, +1), coneX(C.ya, C.za, C.rc - C.g + dn, b + 0.01, C.rc - C.g + dn, -1));
    pr = sub(pr, union(sockets));
    const art = A.part ? inter(A.part, ext(rrect(0, 0, B.X, B.Y + CHEST.s1, B.R), z0, ztop + 1)) : null;
    const bolts = extra && extra.bolts ? extra.bolts : null, flaps = extra && extra.flaps ? extra.flaps : null;
    return {lid: C.Pp(pr), lidPrint: pr, art, artPrint: art ? C.Pp(art) : null, top: ztop, geo: C, bolts, boltsPrint: bolts ? C.Pp(bolts) : null, boltsLocked: extra && extra.locked ? extra.locked : null,
      clasps: flaps ? flaps.closed : null, claspsPrint: flaps ? C.Pp(flaps.flat) : null};
  }


  /* ===== slide bolts: B2 (front of a chest) and G (both sides of a lift-off lid). A 7 mm bolt printed in place in a 45°
     dovetail channel in the lid pushes 5 mm into a keeper on the box; a spring tail that bends in the print plane clicks
     into a notch at each end of travel, and a step stops the bolt leaving the lid. Printed face down: 0.3 mm side gaps,
     opened to 0.7 mm at the first layer, and two layers (0.45 mm) under the bridge that covers the bolt. ===== */
  const BOLT = {hw: 3.5, fw: 4.8, travel: 5.0, zg: 0.45, yF: -3.0, yB: 13.0, tailL: 9.0};
  const boltReach = () => BOLT.yB + BOLT.tailL + 0.5;   // how far the bolt and its tail run in from the box face
  // one bolt in a local frame: x along the box face, the bolt slides toward -y, the face is y = 0 and the outside y < 0
  function boltLocal(Hb, top, cl, wallIn) {
    const {hw, fw, travel, zg, yF, yB, tailL} = BOLT, yS = 0, yD = yS + travel + cl, zb = top - 2.3;
    const mirror = R => R.concat(R.slice().reverse().map(([u, v]) => [-u, v]));
    const tongue = [[-hw, zb], [hw, zb], [hw, top], [-hw, top]];
    const dove = [[-fw, zb], [fw, zb], [hw, top - 1.0], [hw, top], [-hw, top], [-hw, top - 1.0]];
    const s45 = zb + fw + cl * Math.SQRT2;
    // the first-layer chamfer runs on 0.05 mm past the lid's face, so no corner of the cut lies in the face (no pinched vertices)
    const doveCh = mirror([[fw + cl, zb - zg], [fw + cl, s45 - fw - cl], [hw + cl, s45 - hw - cl], [hw + cl, top - 0.4], [hw + 0.45 + cl, top + 0.05], [hw + 0.45 + cl, top + 1]]);
    const narrowCh = mirror([[hw + cl, zb - zg], [hw + cl, top - 0.4], [hw + 0.45 + cl, top + 0.05], [hw + 0.45 + cl, top + 1]]);
    const yb = yB + tailL - 0.8, bumpPlan = yc => [[0.55, yc - 0.65], [1.2, yc - 0.15], [1.2, yc + 0.15], [0.55, yc + 0.65]];
    const notch = yc => k(k(CrossSection.ofPolygons([ccw(bumpPlan(yc))])).offset(cl, 'Round', 2, 24));
    const plan = k(CrossSection.union([rrect(-0.6 - cl, yB - 0.5, 1.2 + 2 * cl, tailL + 0.5 + cl, 0), notch(yb), notch(yb - travel)]));
    const tailCut = union([ext(plan, top - 1.0 - zg, top - 0.39), ext(k(plan.offset(0.2, 'Round', 2, 24)), top - 0.4, top - 0.19), ext(k(plan.offset(0.4, 'Round', 2, 24)), top - 0.2, top + 1)]);
    let bolt = union([prismY(tongue, yF, yD + 0.01), prismY(dove, yD, yB)]);
    bolt = sub(bolt, union([5.5, 7.5, 9.5].map(yy => cube(-hw + 0.7, yy, top - 0.5, hw - 0.7, yy + 0.9, top + 1))));   // thumb grooves
    bolt = union([bolt, cube(-0.6, yB - 0.01, top - 1.0, 0.6, yB + tailL, top), ext(csPoly([ccw(bumpPlan(yb))]), top - 1.0, top)]);
    const lidCut = union([prismY(narrowCh, yF - 1, yS + 0.05), prismY(doveCh, yS, yB + cl), tailCut]);
    const lidAdd = union([ext(rrect(-(fw + 4.5), -3.0, 2 * (fw + 4.5), 3.5, 1.5), Hb, top), cube(-fw - 3, wallIn + 0.3, Hb - 1.2, fw + 3, yB + tailL + 2.5, Hb + 0.01)]);
    const kx = hw + 6, kTop = top + 2.0, tw = hw + cl, tl = tw + 0.5;
    let keeper = union([prismX(hull2([[-10, Hb], [0.01, Hb], [0.01, Math.max(0.4, Hb - 18)], [-10, Math.max(0.4, Hb - 8)]]), -kx, kx), cube(-kx, -10, Hb - 0.01, kx, -3.3, kTop)]);
    keeper = sub(keeper, union([prismY([[-tw, zb - cl], [tw, zb - cl], [tw, top + cl], [-tw, top + cl]], -8.6, -3.29),
      prismY([[-tl, zb - 0.7], [tl, zb - 0.7], [tl, top + 0.7], [-tl, top + 0.7]], -3.9, -3.29)]));
    return {bolt, lidCut, lidAdd, keeper};
  }
  const placeZ = (m, rot, tx, ty) => tr(k(m.rotate([0, 0, rot])), [tx, ty, 0]);
  function boltSites(B, P, where) {   // [rotation about z, x, y, wall thickness under the boss, unit vector the bolt locks along]
    if (where === 'front') return (B.X < 170 ? [B.X / 2] : [0.3 * B.X, 0.7 * B.X]).map(x => [0, x, 0, B.wF, [0, -1]]);
    const yc = B.wF + B.Yi / 2;
    return [[-90, 0, yc, P.wall, [-1, 0]], [90, B.X, yc, P.wall, [1, 0]]];
  }
  function boltSet(B, P, z0, ztop, where) {
    const cl = P.pipClear ?? 0.3, out = {lidAdd: [], lidCut: [], keepers: [], bolts: [], locked: [], avoid: []};
    for (const [rot, x, y, wallIn, dir] of boltSites(B, P, where)) {
      const L = boltLocal(z0, ztop, cl, wallIn), pl = m => placeZ(m, rot, x, y);
      out.lidAdd.push(pl(L.lidAdd)); out.lidCut.push(pl(L.lidCut)); out.keepers.push(pl(L.keeper));
      out.bolts.push(pl(L.bolt)); out.locked.push(tr(pl(L.bolt), [dir[0] * BOLT.travel, dir[1] * BOLT.travel, 0]));
      if (where === 'front') out.avoid.push([x - BOLT.fw - 2, -1, x + BOLT.fw + 2, boltReach() + 1.5]);
      // a side bolt runs in from its wall: keep the art 6 mm either side of its axis ('side' tells the art it touches a wall)
      else out.avoid.push(dir[0] < 0 ? [-1, y - 6, boltReach() + 2, y + 6, 'side'] : [B.X - boltReach() - 2, y - 6, B.X + 1, y + 6, 'side']);
    }
    out.bolts = union(out.bolts); out.locked = union(out.locked);
    return out;
  }
  // G: a lift-off lid with a skirt all round, a finger lip front and back, and a slide bolt in each side
  function boltsLid(B, P) {
    const z0 = B.Hbox, ztop = z0 + LID2.Tbolt, S = boltSet(B, P, z0, ztop, 'sides');
    const add = [ext(rrect(0, -2.5, B.X, B.Y + 5, B.R), z0, ztop), rimSkirt(B, P, z0, 0), ...S.lidAdd];
    const A = lidArt(B, P, [3, 3, B.X - 3, B.Y - 3], ztop, S.avoid);
    const lid = sub(union(add), union([...S.lidCut, A.cut]));
    return {lid, art: A.part ? inter(A.part, ext(rrect(0, 0, B.X, B.Y, B.R), z0, ztop + 1)) : null, flip: true, top: ztop, bolts: S.bolts, boltsLocked: S.locked};
  }

  /* ===== F twist lock: a wing knob turns a tongue under a 45° ledge on the box. The ledge's slope wedges the tongue
     0.25 mm in the last few degrees, pulling the lid down and holding the knob by friction; a stop ends the turn. The
     knob drops through a keyhole in the lid lug that points at the box, so once the lid is shut it cannot come out. It
     prints on its side, so the turning and pulling loads run along its layers. ===== */
  const TW = {ya: -6, lt: 7, wt: 5.5, tt: 3, rs: 3.5, hole: 3.75, gripL: 16, gripH: 7.5, drop: 2.4, wedge: 0.25};
  const twistGeo = B => ({xs: closurePositions(B.X), zt: B.Hbox - TW.drop});
  function twistLidParts(B, P, z0, ztop) {
    const G = twistGeo(B), lidAdd = [], lidCut = [];
    for (const xk of G.xs) {
      lidAdd.push(ext(rrect(xk - 9.5, -13.5, 19, 14, 3), z0, ztop));
      lidCut.push(cylZ(xk, TW.ya, TW.hole, z0 - 1, ztop + 1, 48), cube(xk - TW.wt / 2 - 0.3, TW.ya, z0 - 1, xk + TW.wt / 2 + 0.3, TW.ya + TW.lt + 0.4, ztop + 1));
    }
    return {lidAdd, lidCut};
  }
  function twistBoxParts(B, P) {
    const G = twistGeo(B), zt = G.zt, Hb = B.Hbox, out = [];
    // the ledge's underside is the 45° line z = zc - y; it meets the tongue's back top edge (y = ya + wt/2) wedge mm low
    const yE = TW.ya + TW.wt / 2, zc0 = zt - TW.wedge + yE, yf = zc0 - (Hb - 0.2);
    for (const xk of G.xs) {
      out.push(prismX([[0.5, zc0 - 0.5], [0.5, Hb - 0.2], [yf, Hb - 0.2]], xk - 10, xk - TW.rs - 0.3));
      out.push(prismX([[0.5, zt - TW.tt - 0.5 - 3.45], [0.5, zt + 0.5], [yE + 0.3, zt + 0.5], [yE + 0.3, zt - TW.tt - 0.5]], xk - TW.lt - 0.5, xk - TW.rs - 0.1));
    }
    return out;
  }
  // the knob, unlocked (tongue toward the front), centred on its axis at x = xk
  function knobSolid(B, xk, ztop) {
    const zt = twistGeo(B).zt, y0 = TW.ya, w = TW.wt / 2, r = 2.5;
    const tongue = union([cube(xk - w, y0 - TW.lt + w, zt - TW.tt, xk + w, y0, zt), cylZ(xk, y0 - TW.lt + w, w, zt - TW.tt, zt, 40)]);
    const shaft = inter(cylZ(xk, y0, TW.rs, zt - TW.tt, ztop + 0.01, 48), cube(xk - w, y0 - 5, zt - 5, xk + w, y0 + 5, ztop + 1));
    const g = TW.gripL / 2, prof = [[y0 - g, ztop], [y0 + g, ztop]];   // the grip bar's side view, top corners rounded
    for (let i = 8; i >= 0; i--) { const a = i / 8 * Math.PI / 2; prof.push([y0 + g - r + r * Math.sin(a), ztop + TW.gripH - r + r * Math.cos(a)]); }
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; prof.push([y0 - g + r - r * Math.sin(a), ztop + TW.gripH - r + r * Math.cos(a)]); }
    return union([tongue, shaft, prismX(prof.filter((q, i, a) => !i || Math.abs(q[0] - a[i - 1][0]) + Math.abs(q[1] - a[i - 1][1]) > 1e-6), xk - w, xk + w)]);
  }
  const knobPrint = (B, ztop) => k(knobSolid(B, 0, ztop).rotate([0, -90, 0]));

  /* --- lid art: logo, wordmark, title, compartment map --- */
  function artCS(B, P, region, avoid) {
    const A = P.art || {}, parts = [], [rx0, ry0, rx1, ry1] = region, rw = rx1 - rx0, rh = ry1 - ry0;
    if (rw < 10 || rh < 10) return null;
    const place = (polys, dx, dy) => k(csPoly(polys).translate([dx, dy]));
    const brand = [];
    const wantLogo = A.logo, wantWm = A.wordmark, wantTitle = A.title && B.title;
    let band = null;
    const plan = A.plan && P.plan && P.plan.l && P.plan.l.length ? P.plan : null;
    if (plan) {   // the plan of a dungeon: walls as lines, doors as small frames. It takes the lid behind the latch tab, the names go into a band along the back
      const frontAv = avoid.filter(a => a[4] !== 'side'), y0 = frontAv.length ? Math.max(ry0, ...frontAv.map(a => a[3] + 1.5)) : ry0, want = wantLogo || wantWm || wantTitle, hb = want ? clamp(0.2 * rh, 14, 26) : 0;
      if (want) band = [rx0, ry1 - hb, rx1, ry1]; const W = rw - 2, H = ry1 - hb - (want ? 3 : 0) - y0, turn = Math.min(W / plan.h, H / plan.w) > 1.12 * Math.min(W / plan.w, H / plan.h), pw = turn ? plan.h : plan.w, ph = turn ? plan.w : plan.h, lw = 1.2, sc = Math.min((W - lw) / pw, (H - lw) / ph, 24);
      if (sc >= 3) { const ox = (rx0 + rx1) / 2 - pw * sc / 2, oy = y0 + H / 2 - ph * sc / 2, at = (x, y) => turn ? [ox + (plan.h - y) * sc, oy + (plan.w - x) * sc] : [ox + x * sc, oy + (plan.h - y) * sc], bar = (a, b, t) => { const x0 = Math.min(a[0], b[0]) - t, y0 = Math.min(a[1], b[1]) - t, x1 = Math.max(a[0], b[0]) + t, y1 = Math.max(a[1], b[1]) + t; return k(k(CrossSection.square([x1 - x0, y1 - y0])).translate([x0, y0])); };
        const add = [], gone = [], fine = 0.45; for (const [x0, y0, x1, y1, door] of plan.l) { const a = at(x0, y0), b = at(x1, y1); add.push(bar(a, b, lw / 2)); if (!door) continue; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], hz = Math.abs(a[1] - b[1]) < 1e-6, q = Math.min(0.32 * sc, 4), t = Math.max(1.25, Math.min(1.9, 0.16 * sc)); const u = hz ? [[m[0] - q, m[1]], [m[0] + q, m[1]]] : [[m[0], m[1] - q], [m[0], m[1] + q]]; gone.push([u, t]); }
        let cs = k(CrossSection.union(add)); for (const [u, t] of gone) cs = k(k(cs.add(bar(u[0], u[1], t))).subtract(bar(u[0], u[1], t - 2 * fine))); parts.push(cs); } }
    if (A.map && !plan) {
      // map: grooves along the internal walls and a label per compartment, below mapTop; returns the pieces and the label count
      const mapParts = mapTop => {
        const out = [], lw = 0.8, lines = []; let labels = 0;
        B.cols.forEach((col, ci) => {
          if (ci > 0) lines.push([col.x0 - B.d / 2 - lw / 2, Math.max(ry0, B.wF + 1), col.x0 - B.d / 2 + lw / 2, Math.min(mapTop, B.wF + B.Yi - 1)]);
          for (const b of col.blocks) {
            if (b.y0 > B.wF + 0.01 && !b.side) { const y = b.y0 - B.d / 2; if (y < mapTop && y > ry0) lines.push([b.x0 + 1, y - lw / 2, b.x1 - 1, y + lw / 2]); }
            if (b.sideWall) lines.push([b.x1 + B.d / 2 - lw / 2, Math.max(ry0, b.y0 + 1), b.x1 + B.d / 2 + lw / 2, Math.min(mapTop, b.y1 - 1)]);
          }
        });
        for (const [a, b2, c, d2] of lines) if (c - a > 0.5 && d2 - b2 > 0.5 && !hitsAvoid([a, b2, c, d2], avoid)) out.push(k(k(CrossSection.square([c - a, d2 - b2])).translate([a, b2])));
        // a row split over several compartments is named once, on its biggest compartment
        const biggest = new Map();
        for (const col of B.cols) for (const b of col.blocks) if (b.name && b.row !== undefined) {
          const a = (b.x1 - b.x0) * (b.y1 - b.y0), cur = biggest.get(b.row); if (!cur || a > cur.a) biggest.set(b.row, {a, b});
        }
        for (const col of B.cols) for (const b of col.blocks) {
          if (b.name && b.row !== undefined && biggest.get(b.row).b !== b) continue;
          const s = blockLabel(b, P); if (!s) continue;
          let x0 = Math.max(b.x0 + 1.5, rx0), x1 = Math.min(b.x1 - 1.5, rx1), y0 = Math.max(b.y0 + 1.5, ry0), y1 = Math.min(b.y1 - 1.5, mapTop - 1);
          for (const av of avoid) if (overlap([x0, y0, x1, y1], av)) {
            if (av[4] === 'side' && av[1] - 1 - y0 > y1 - av[3] - 1) y1 = Math.min(y1, av[1] - 1);   // more room in front of a side bolt
            else if (av[3] + 1 < y1) y0 = Math.max(y0, av[3] + 1);
          }
          if (x1 - x0 < 6 || y1 - y0 < 4) continue;
          const T0 = textPolys(s, 1, P.locale), cap = Math.min(6, (y1 - y0) * 0.7, (x1 - x0 - 1) / Math.max(0.1, T0.w));
          if (cap < 2.6) continue;
          const T = textPolys(s, cap, P.locale), lx = (x0 + x1) / 2 - T.w / 2, ly = (y0 + y1) / 2 - cap / 2;
          if (hitsAvoid([lx - 0.8, ly - 0.8, lx + T.w + 0.8, ly + cap + 0.8], avoid)) continue;
          out.push(place(T.polys, lx, ly)); labels++;
        }
        return {out, labels};
      };
      // the brand band along the back: tall enough for a 22 mm logo (23 mm) unless that would push a compartment label off
      // the lid (a short lid with a latch tab); then down to 14 mm, with the wordmark and title only
      const want = wantLogo || wantWm || wantTitle, hLogo = LOGO_MIN + 1;
      let hb = clamp(0.26 * rh, 14, 32), M = mapParts(want ? ry1 - hb - 1.5 : ry1);
      if (want && wantLogo && hb < hLogo) { const M2 = mapParts(ry1 - hLogo - 1.5); if (M2.labels >= M.labels) { hb = hLogo; M = M2; } }
      if (want) band = [rx0, ry1 - hb, rx1, ry1];
      parts.push(...M.out);
    }
    // brand group: in the band if there is a map, else centred in the part of the lid behind any latch tab. A side bolt
    // (an avoid box marked 'side') runs in from a side wall: the group then goes beside the bolts or behind them, whichever
    // prints better.
    const frontAv = avoid.filter(a => a[4] !== 'side'), sideAv = avoid.filter(a => a[4] === 'side');
    const fy0 = frontAv.length ? Math.max(ry0, ...frontAv.map(a => a[3] + 1.0)) : ry0, fh = ry1 - fy0;
    const box0 = band || (fh > 14 ? [rx0, fy0, rx1, ry1] : [rx0 + rw * 0.08, ry0 + rh * 0.12, rx1 - rw * 0.08, ry1 - rh * 0.12]);
    const hit = sideAv.filter(a => overlap(box0, a)), boxes = hit.length ? [
      [Math.max(box0[0], ...hit.filter(a => a[0] <= box0[0]).map(a => a[2] + 1)), box0[1], Math.min(box0[2], ...hit.filter(a => a[2] >= box0[2]).map(a => a[0] - 1)), box0[3]],
      [box0[0], Math.max(box0[1], ...hit.map(a => a[3] + 1)), box0[2], box0[3]]] : [box0];
    const WM = BRAND.wordmark.line.w, titleW = wantTitle ? Math.max(0.1, textPolys(B.title, 1, P.locale).w) : 0;
    // how well a layout prints: each wanted element against the size where its lines are comfortably printable
    // (logo 26 mm across, BERKAYMAKES 3.5 mm tall, title 4.5 mm caps); the smallest ratio counts. A layout that has to
    // leave the logo out (no room for 22 mm) scores low, so a layout with room for it wins.
    const score = f => Math.min(wantLogo ? (f.D ? Math.min(1, f.D / LOGO_GOOD) : 0.3) : 1, wantWm ? Math.min(1, f.wmH / 3.5) : 1, wantTitle ? Math.min(1, f.cap / 4.5) : 1);
    const nText = (wantWm ? 1 : 0) + (wantTitle ? 1 : 0), gap = 1.6;
    const items = [];
    if (wantLogo) items.push('logo'); if (wantWm) items.push('wm'); if (wantTitle) items.push('title');
    const wts = {logo: 2.0, wm: 0.45, title: 0.55}, g = 0.22, tot = items.reduce((s, i) => s + wts[i], 0) + g * Math.max(0, items.length - 1);
    // the best layout in one box: its score and how to draw it
    const layout = box => {
      const [bx0, by0, bx1, by1] = box, bw = bx1 - bx0, bh = by1 - by0, none = {score: -1, draw: () => {}};
      if (bw < 6 || bh < 3) return none;
      // a row: logo | wordmark over title; the text is centred on the logo and the whole group in the box
      const rowFit = D => {
        const gapX = D ? 2.0 : 0, avail = bw - D - gapX, hEach = nText ? (bh - 2 - gap * (nText - 1)) / nText : 0, f = {D, wmH: 0, cap: 0, gapX};
        if (avail > 12) {
          if (wantWm) { const h = Math.min(hEach, avail / WM, 9); if (h >= WM_MIN) f.wmH = h; }
          if (wantTitle) { const c = Math.min(hEach, avail / titleW, 10, f.wmH ? 1.5 * f.wmH : 10); if (c >= 2.6) f.cap = c; }
        }
        f.score = score(f); return f;
      };
      const drawRow = f => {
        const lines = [];
        if (f.wmH) lines.push({wm: true, h: f.wmH, w: WM * f.wmH}); if (f.cap) lines.push({h: f.cap, w: titleW * f.cap});
        const tw = lines.reduce((m, l) => Math.max(m, l.w), 0), gw = f.D + (lines.length ? f.gapX + tw : 0), x0 = bx0 + (bw - gw) / 2, cy = (by0 + by1) / 2;
        if (f.D) parts.push(k(logoCS(f.D).translate([x0 + f.D / 2, cy])));
        const tx = x0 + f.D + f.gapX, th = lines.reduce((s, l) => s + l.h, 0) + gap * Math.max(0, lines.length - 1);
        let y = cy + th / 2;
        for (const l of lines) {
          if (l.wm) { const M = markPolys('line', l.h); parts.push(place(M.polys, tx + M.w / 2, y - l.h / 2)); }
          else { const T = textPolys(B.title, l.h, P.locale); parts.push(place(T.polys, tx, y - l.h)); }
          y -= l.h + gap;
        }
      };
      // a centred stack: logo, wordmark, title
      const unit = items.length ? Math.min(bh / tot, bw / 2.0) : 0;
      const stackFit = () => {
        const D = Math.min(unit * 2.0, bw), h = Math.min(unit * 0.45, bw / WM), c = titleW ? Math.min(unit * 0.55, bw / titleW) : 0;
        const f = {D: wantLogo && D >= LOGO_MIN ? D : 0, wmH: wantWm && h >= WM_MIN ? h : 0, cap: wantTitle && c >= 2.6 ? c : 0};
        f.score = score(f); return f;
      };
      const drawStack = f => {
        const cx = (bx0 + bx1) / 2, el = [];
        if (f.D) el.push(['logo', f.D]); if (f.wmH) el.push(['wm', f.wmH]); if (f.cap) el.push(['title', f.cap]);
        const th = el.reduce((s, e) => s + e[1], 0) + unit * g * Math.max(0, el.length - 1);
        let y = (by0 + by1) / 2 + th / 2;
        for (const [it, h] of el) {
          if (it === 'logo') parts.push(k(logoCS(h).translate([cx, y - h / 2])));
          else if (it === 'wm') { const M = markPolys('line', h); parts.push(place(M.polys, cx, y - h / 2)); }
          else { const T = textPolys(B.title, h, P.locale); parts.push(place(T.polys, cx - T.w / 2, y - h)); }
          y -= h + unit * g;
        }
      };
      if (band) { const D = wantLogo ? Math.min(bh - 1, 0.45 * bw) : 0, f = rowFit(D >= LOGO_MIN ? D : 0); return {score: f.score, draw: () => drawRow(f)}; }
      if (!items.length) return none;
      // the stack is the usual look; a wide, low space (such as the strip behind a latch tab) takes the row instead when
      // the row prints clearly better. The row's logo size is chosen for the best score.
      const st = stackFit();
      let best = null;
      if (wantLogo && nText) for (let D = Math.max(LOGO_MIN, 0.25 * bw); D <= Math.min(bh - 0.5, 0.5 * bw) + 1e-9; D += 0.25) { const f = rowFit(D); if (!best || f.score > best.score + 1e-9) best = f; }
      if (nText) { const f = rowFit(0); if (!best || f.score > best.score + 1e-9) best = f; }   // the text alone, for when the logo has no room
      return best && best.score > st.score + 0.02 ? {score: best.score, draw: () => drawRow(best)} : {score: st.score, draw: () => drawStack(st)};
    };
    boxes.map(layout).reduce((a, b) => b.score > a.score + 1e-9 ? b : a).draw();
    if (!parts.length) return null;
    let cs = k(CrossSection.union(parts));
    cs = k(cs.intersect(k(k(CrossSection.square([rw, rh])).translate([rx0, ry0]))));
    for (const av of avoid) cs = k(cs.subtract(k(k(CrossSection.square([av[2] - av[0] + 1.6, av[3] - av[1] + 1.6])).translate([av[0] - 0.8, av[1] - 0.8]))));
    return cs;
  }
  // the face logo as a cross-section of diameter D centred on the origin. Its lines are about 0.03 D wide; printed as a
  // first-layer inlay, the gaps between them (glasses, moustache, beard) need room or they close up. So the logo is only
  // drawn 20 mm or larger, and its lines are thinned to 0.0225 D (0.45 mm at 20 mm, 0.5 at 22, at most 0.8 mm), which opens
  // every gap by the same amount. Results are cached by size.
  const LOGO_MIN = 20, LOGO_GOOD = 26, WM_MIN = 3.0;   // BERKAYMAKES under 3 mm tall closes its letter gaps
  function logoCS(D) {
    const key = D.toFixed(2);
    if (LOGO_CACHE.has(key)) return csPoly(LOGO_CACHE.get(key));
    const L = csPoly(markPolys('logo', D).polys), e = Math.max(0, (0.03 * D - clamp(0.0225 * D, 0.45, 0.8)) / 2);
    let out = e >= 0.005 ? k(L.offset(-e, 'Round', 2, 32)) : L;
    out = k(out.simplify(0.004));   // drop the near-duplicate points the offsets leave, so meshes stay clean at 3MF precision
    if (LOGO_CACHE.size > 64) LOGO_CACHE.clear();
    LOGO_CACHE.set(key, out.toPolygons());
    return out;
  }
  const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const hitsAvoid = (r, avoid) => avoid.some(a => overlap(r, a));

  /* --- lids --- */
  function buildLid(B, P) {
    const X = B.X, Y = B.Y, R = B.R, lid = B.lid;
    if (lid === 'snap') return snapLid(B, P);
    if (lid === 'bolts') return boltsLid(B, P);
    if (CHESTS.has(lid)) { const L = chestLid(B, P); return {lid: L.lid, art: L.art, chest: L, flip: false, top: L.top}; }
    if (lid === 'slide') {
      const G = grooveDims(B, P), t = G.t, ch = P.lidClear, cv = 0.2, zl = B.zl, ztop = zl + t - cv, ti = ch + (t - cv);
      let L = dovetail(B, P, zl, ch, cv);
      const cuts = [];
      if (P.latch || B.kind === 'stack') cuts.push(latchCuts(B, P, zl, LATCH.L, ztop));
      const region = [G.xb0 + ti + 2.2, 2.2, G.xb1 - ti - 2.2, G.yb1 - ti - 2.2];
      const avoid = (P.latch || B.kind === 'stack') ? [[G.cx - LATCH.tabW / 2 - LATCH.slot - 1, -1, G.cx + LATCH.tabW / 2 + LATCH.slot + 1, LATCH.L + 1.5]] : [];
      const art = artCS(B, P, region, avoid);
      let artPart = null;
      if (art) {
        const dep = (P.art && P.art.depth) || 0.6, solidArt = ext(art, ztop - dep, ztop + 1);
        cuts.push(solidArt);
        if (P.art.style === 'inlay') artPart = inter(ext(art, ztop - dep, ztop), L);
      }
      L = sub(L, union(cuts));
      return {lid: L, art: artPart, flip: true, top: ztop};
    }
    if (lid === 'hinge') {
      const H = hingeGeo(B, P), T = H.T, z0 = B.Hbox, ztop = z0 + T;
      let L = ext(rrect(0, 0, X, Y - 0.5, R), z0, ztop);
      // locating skirt inside the walls
      const so = rrect(P.wall + 0.25, B.wF + 0.25, B.Xi - 0.5, B.Yi - 0.5, Math.max(0.3, R - P.wall - 0.25)), si = rrect(P.wall + 1.45, B.wF + 1.45, B.Xi - 2.9, B.Yi - 2.9, Math.max(0.3, R - P.wall - 1.45));
      const skirt = ext(k(so.subtract(si)), z0 - HINGE.skirt + 0.3, z0 + 0.01);
      const add = [skirt];
      for (const [a, b, who] of H.knuckles) {
        if (who !== 'lid') continue;
        add.push(prismX(circlePts(H.ya, H.za, H.rk - 0.05), a, b), cube(a, Y - 1.2, z0, b, H.ya + 0.7, ztop));   // tab runs past the barrel top: no tangent edge
      }
      if (P.clasp) {   // two lugs for the clasp pivot
        for (const xa of [B.X / 2 - CLASP.w / 2 - 0.4 - CLASP.lug, B.X / 2 + CLASP.w / 2 + 0.4])   // keep the lug in front of the box face below the lid
          add.push(sub(hull([cube(xa, -0.01, z0, xa + CLASP.lug, 0.6, ztop), cylX(CLASP.py, z0 - 1.0, 3.0, xa, xa + CLASP.lug)]), cube(xa - 1, -0.05, z0 - 10, xa + CLASP.lug + 1, 3, z0)));
      }
      L = union([L, ...add]);
      const cuts = [teardropX(H.ya, H.za, holeD(P) / 2, H.x0 - 1, H.x0 + H.Lh + 1, -1)];
      for (const [a, b, who] of H.knuckles) if (who === 'box') cuts.push(cube(a - HINGE.gap / 2, Y - 1.4, z0 - 0.1, b + HINGE.gap / 2, H.ya + H.rk + 1, ztop + 0.1));
      if (P.clasp) cuts.push(teardropX(CLASP.py, z0 - 1.0, holeD(P) / 2, B.X / 2 - CLASP.w / 2 - CLASP.lug - 1, B.X / 2 + CLASP.w / 2 + CLASP.lug + 1, -1));
      if (P.magnets) for (const mx of [X * 0.25, X * 0.75]) cuts.push(cylZ(mx, B.wF / 2, P.magD / 2 + P.magFit, z0 - 1, z0 + P.magH, 40));
      const region = [3, 3, X - 3, Y - 6];
      const art = artCS(B, P, region, []);
      let artPart = null;
      if (art) {
        const dep = (P.art && P.art.depth) || 0.6;
        cuts.push(ext(art, ztop - dep, ztop + 1));
        if (P.art.style === 'inlay') artPart = ext(art, ztop - dep, ztop);
      }
      L = sub(L, union(cuts));
      if (artPart) artPart = inter(artPart, ext(rrect(0, 0, X, Y, R), z0, ztop + 1));
      return {lid: L, art: artPart, flip: true, top: ztop};
    }
    return null;
  }

  /* --- small parts: follower, divider cards, separator cards, hinge pin, clasp --- */
  function follower(b, P) {   // print orientation: lying flat, thickness along z
    const free = b.x1 - b.x0 - 2 * RACK.d, Wf = free - 0.6, tf = FOL.t, isT = b.kind === 'trough';
    const hf = isT ? Math.max(10, 0.62 * b.m.D) : Math.max(12, 0.58 * b.m.H);
    const tabH = isT ? 0 : Math.max(0, Math.min(b.m.H - 4, hf + 9) - hf);
    let outline = [[-Wf / 2, 0], [Wf / 2, 0], [Wf / 2, hf], [-Wf / 2, hf]];
    if (isT && P.baseRails) { const a = railA(b) + 0.4; outline = [[-Wf / 2 + a, 0], [Wf / 2 - a, 0], [Wf / 2, a], [Wf / 2, hf], [-Wf / 2, hf], [-Wf / 2, a]]; }
    let plate = ext(csPoly([outline]), 0, tf);
    if (tabH > 3) plate = union([plate, sub(ext(rrect(-6, hf - 1, 12, tabH + 1, 3), 0, tf), cylZ(0, hf + tabH - 4, 2.6, -1, tf + 1))]);
    const aw = 1.3, sl = 0.8, armBot = isT && P.baseRails ? railA(b) + 1.6 : 1.0, armTop = Math.min(hf - 2.5, armBot + Math.max(9, 0.65 * hf));
    const cuts = [];
    for (const s of [-1, 1]) {
      const xo = s * Wf / 2, xi = xo - s * aw;
      cuts.push(cube(Math.min(xi, xi - s * sl), -1, -1, Math.max(xi, xi - s * sl), armTop, tf + 1));
      cuts.push(cube(Math.min(xo + s * 2, xi - s * sl), -1, -1, Math.max(xo + s * 2, xi - s * sl), armBot, tf + 1));
    }
    plate = sub(plate, union(cuts));
    const e = 0.3 + Math.min(RACK.d, Math.max(0.1, P.folGrip ?? 0.5)), pz = [];   // the pawl tip reaches folGrip past the tooth tips
    for (const s of [-1, 1]) {
      const xo = s * Wf / 2;
      const prof = s > 0 ? [[xo - 0.2, 0], [xo + e * 0.15, 0], [xo + e, tf], [xo - 0.2, tf]] : [[xo + 0.2, 0], [xo + 0.2, tf], [xo - e, tf], [xo - e * 0.15, 0]];
      pz.push(prismYz(prof, armBot + 0.6, armBot + 4.6));
    }
    return union([plate, ...pz]);
  }
  // polygon in (x, z) extruded along y (print coordinates)
  const prismYz = (poly, y0, y1) => prismY(poly, y0, y1);
  function card(w, h, tab, label, P) {   // divider card lying flat; tab = 0..2 (left, centre, right)
    const tw = Math.max(10, 0.38 * w), tx = [-w / 2 + 1, -tw / 2, w / 2 - 1 - tw][tab % 3];
    let c = union([ext(rrect(-w / 2, 0, w, h, 1.2), 0, CARD), ext(rrect(tx, h - 2, tw, TAB_RISE + 2, 1.5), 0, CARD)]);
    if (label) {
      const T0 = textPolys(label, 1, P.locale), cap = Math.min(TAB_RISE - 0.9, (tw - 2) / Math.max(0.1, T0.w));
      if (cap >= 1.8) { const T = textPolys(label, cap, P.locale); c = union([c, ext(k(csPoly(T.polys).translate([tx + tw / 2 - T.w / 2, h + (TAB_RISE - cap) / 2 - 0.1])), CARD - 0.01, CARD + 0.4)]); }
    }
    return c;
  }
  function pin(len, P) {   // snap-in hinge pin lying on its flat: head, D-shaped shaft, split barbed tip
    const r = HINGE.pin / 2, flat = 0.35, bar = holeD(P) / 2 + 0.125 - r;   // the barb is 0.25 mm wider than the hole
    const shaft = sub(cylX(0, r - flat, r, 0, len, 32), cube(-1, -r - 1, -5, len + 1, r + 1, 0));
    const head = sub(cylX(0, 2.3 - flat, 2.3, -1.4, 0.05, 40), cube(-2, -3, -5, 1, 3, 0));
    const barb = sub(hull([cylX(0, r - flat, r, len - 0.01, len, 32), cylX(0, r - flat, r + bar, len + 0.6, len + 1.0, 32), cylX(0, r - flat, r - 0.2, len + 1.9, len + 2.2, 32)]), cube(len - 1, -r - 2, -5, len + 3, r + 2, 0));
    let p = union([shaft, head, barb]);
    p = sub(p, cube(len - 4.5, -0.3, -1, len + 3, 0.3, 2 * r + 1));
    return p;
  }
  /* clasp profile in (u, v) = (y, z) relative to the pivot: barrel, arm hanging down in front of the catch, hook lip, grip */
  function claspCS(P) {
    const t = CLASP.t, L = CLASP.L, face = -CLASP.py;          // box face at u = face
    const armIn = face - 1.3, armOut = armIn - t;
    const barrel = csPoly([circlePts(0, 0, 3.0, 48)]);
    const arm = csPoly([[[armOut, 1.0], [armOut, -L - 4.5], [armIn, -L - 4.5], [armIn, 1.0]]]);
    const lip = csPoly([[[armIn - 0.2, -L - 0.3], [face - 0.1, -L - 1.65], [face - 0.1, -L - 2.4], [armIn - 0.2, -L - 3.6]]]);
    const hole = csPoly([circlePts(0, 0, holeD(P) / 2, 32)]);
    return k(k(CrossSection.union([barrel, arm, lip])).subtract(hole));
  }

  /* Build everything for one box (or tray stack). Each part has an assembled manifold and a print manifold. */
  function buildAll(B, P) {
    const parts = [];
    const add = (name, man, role, printMan, extra = {}) => parts.push({name, man, role, printMan: printMan || man, count: 1, ...extra});
    const flip = m => k(m.rotate([180, 0, 0]));
    if (B.trays) B.trays.forEach((t, i) => add('tray-' + (i + 1) + (t.title ? '-' + fileTag(t.title) : ''), buildBox(t, P), 'box', null, {tray: i, stackOffset: t.z}));
    else if (B.kind === 'stack') {
      add('tray-bottom', buildBox(B, P), 'box');
      if (B.stackN > 1) { const mid = buildBox({...B.trayMid, title: B.title}, P); add('tray', mid, 'box', null, {count: B.stackN - 1, stackOffset: B.Hbox - P.lidT}); }
    } else add('box', buildBox(B, P), 'box', null, CHESTS.has(B.lid) ? {grp: 'chest'} : {});
    const last = B.trays ? B.trays.length - 1 : 0, L = buildLid(B.trays ? {...B.trays[last], title: B.title} : B, P), up = B.trays ? {stackOffset: B.trays[last].z} : {};
    if (L && L.chest) {   // print-in-place chest: box, lid, its art and any bolt are one print
      add('lid', L.lid, 'lid', L.chest.lidPrint, {grp: 'chest', groupOf: 'box'});
      if (L.art) add('lid-art', L.art, 'art', L.chest.artPrint, {grp: 'chest', artOf: 'box'});
      if (L.chest.bolts) add('bolt', L.chest.bolts, 'lid', L.chest.boltsPrint, {grp: 'chest', groupOf: 'box', withLid: true});
      if (L.chest.clasps) add('clasp', L.chest.clasps, 'lid', L.chest.claspsPrint, {grp: 'chest', groupOf: 'box', withLid: true});
    } else if (L) {
      add('lid', L.lid, 'lid', flip(L.lid), {grp: 'lid', ...up});
      if (L.art) add('lid-art', L.art, 'art', flip(L.art), {grp: 'lid', artOf: 'lid', ...up});
      if (L.bolts) add('bolt', L.bolts, 'lid', flip(L.bolts), {grp: 'lid', groupOf: 'lid', withLid: true});
      if (L.clasps) add('clasp', L.clasps, 'lid', flip(L.claspsFlat), {grp: 'lid', groupOf: 'lid', withLid: true});
    }
    if (B.lid === 'twist') {
      const G = twistGeo(B), zt = B.Hbox + lidT2(B.lid);
      add('knob', union(G.xs.map(xk => knobSolid(B, xk, zt))), 'box', knobPrint(B, zt), {small: true, count: G.xs.length, withLid: true});
    }
    (B.trays || [B]).forEach((T, ti) => { const tray = B.trays ? {tray: ti, stackOffset: T.z} : {}; for (const col of T.cols) for (const b of col.blocks) {
      if ((b.kind === 'bulk' || b.kind === 'trough') && b.fol) {
        const v2 = b.fv === 2, f = v2 ? follower2(b, P) : follower(b, P), n = b.kind === 'bulk' ? b.n * (b.m.thick + P.bulkGap) + (b.nd || 0) * (CARD + P.bulkGap) : b.n * (b.m.Hb + 0.25) + 0.5;
        const placed = v2 ? tr(k(f.rotate([90, 0, 0])), [(b.x0 + b.x1) / 2, b.y0 + n + 0.3 + FOL2.pad + FOL2.t, T.zf])
          : tr(k(f.rotate([90, 0, 180])), [(b.x0 + b.x1) / 2, b.y0 + n + 0.3, T.zf]);
        const tag = b.kind === 'bulk' ? 'follower-' + fileTag(b.name || (b.m.key + b.cap)) : 'trough-follower-' + b.m.D;
        add(tag, placed, 'box', f, {small: true, blockRef: b, ...tray, key: b.kind + ':' + (b.x1 - b.x0).toFixed(2) + ':' + b.m.H + ':' + b.m.D});
      }
      if (b.kind === 'bulk' && b.nd) {
        const free = b.x1 - b.x0 - (b.fol ? 2 * bRackD(b) : 0), h = b.m.H - 0.5;
        for (let i = 0; i < b.nd; i++) { const lab = b.labels[i] || String(i + 1), c = card(free - 0.6, h, i, lab, P); add('divider-' + fileTag(b.name || b.m.key) + '-' + fileTag(lab), null, 'box', c, {small: true, key: 'card:' + free.toFixed(2) + ':' + h + ':' + lab + ':' + (i % 3), noAsm: true}); }
      }
      if (b.kind === 'flat' && b.n > 1) for (let i = 1; i < b.n; i++) {
        const c = ext(rrect(0, 0, b.x1 - b.x0 - 0.8, b.y1 - b.y0 - 0.8, 2), 0, CARD);
        add('separator-' + fileTag(b.name || b.m.key), null, 'box', c, {small: true, key: 'sep:' + (b.x1 - b.x0).toFixed(2) + ':' + (b.y1 - b.y0).toFixed(2), noAsm: true});
      }
    } });
    if (B.lid === 'hinge') {
      const H = hingeGeo(B, P);
      add('hinge-pin', null, 'box', pin(H.Lh + 0.5, P), {small: true, noAsm: true});
      if (P.clasp) {
        const cs = claspCS(P);
        const asm = tr(k(k(k(cs.extrude(CLASP.w)).rotate([90, 0, 90]))), [B.X / 2 - CLASP.w / 2, CLASP.py, B.Hbox - 1.0]);
        add('clasp', asm, 'box', ext(cs, 0, CLASP.w), {small: true});
        add('clasp-pin', null, 'box', pin(CLASP.w + 2 * CLASP.lug + 1.3, P), {small: true, noAsm: true});
      }
    }
    const merged = [];
    for (const p of parts) { const same = p.key && merged.find(q => q.key === p.key); if (same) { same.count++; continue; } merged.push(p); }
    const out = finishParts(merged, p => ({count: p.count, small: !!p.small, blockRef: p.blockRef, stackOffset: p.stackOffset, tray: p.tray, withLid: !!p.withLid, assembled: p.man && !p.noAsm ? toMesh(p.man) : null}));
    free(finish());
    return out;
  }
  /* move each print mesh onto the plate origin; members of a group (a lid and its art, or a chest's box, lid and art) share
     one shift so they keep their places, and the group's first member carries the whole group's footprint */
  function finishParts(parts, extra) {
    const grpMin = new Map();
    for (const p of parts) if (p.grp) { const bb = p.printMan.boundingBox(), g = grpMin.get(p.grp); grpMin.set(p.grp, g ? g.map((v, i) => Math.min(v, bb.min[i])) : [...bb.min]); }
    const out = parts.map(p => {
      const mn = p.grp ? grpMin.get(p.grp) : p.printMan.boundingBox().min;
      // simplify merges vertices closer than 0.2 µm, which would otherwise collapse at the 3MF's 4-decimal precision
      return {name: p.name, role: p.role, grp: p.grp, groupOf: p.groupOf, artOf: p.artOf, ...extra(p), printMesh: toMesh(k(tr(p.printMan, [-mn[0], -mn[1], -mn[2]]).simplify(2e-4)))};
    });
    for (const p of out) if (p.grp && !p.groupOf && !p.artOf) {
      const mem = out.filter(q => q.grp === p.grp && q.role !== 'art');
      if (mem.length > 1) p.foot = [0, 1, 2].map(i => Math.max(...mem.map(q => q.printMesh.bbox.max[i])));
    }
    return out;
  }

  /* ---------- tolerance test kit: small pieces built with the same code as the boxes ---------- */
  function buildTestKit(P0) {
    const P = {...P0, art: {...(P0.art || {})}, fill: {on: false}};
    const parts = [];
    const add = (name, man, role = 'box', printMan = null, extra = {}) => parts.push({name, man, role, printMan: printMan || man, ...extra});
    const flip = m => k(m.rotate([180, 0, 0]));
    const txtCS = (s, cap, cx, cy) => { const T = textPolys(s, cap, P.locale); return T.polys.length ? k(csPoly(T.polys).translate([cx - T.w / 2, cy - cap / 2])) : null; };
    const topText = (s, cap, cx, cy, ztop, depth = 0.5) => { const c = txtCS(s, cap, cx, cy); return c ? ext(c, ztop - depth, ztop + 1) : null; };
    const frontText = (s, cap, cx, cz, depth = 0.5) => { const c = txtCS(s, cap, cx, cz); return c ? tr(k(k(c.extrude(depth + 1)).rotate([90, 0, 0])), [0, depth, 0]) : null; };
    const sideText = (s, cap, cy, cz, X, depth = 0.5) => { const c = txtCS(s, cap, cy, cz); return c ? tr(k(k(c.extrude(depth + 1)).rotate([90, 0, 90])), [X - depth, 0, 0]) : null; };
    const hund = c => String(Math.round(c * 100)).padStart(2, '0');
    const md = miniDims('medium', P, {});
    const plan = (Pc, Xi, Yi, Hin, kind = 'box') => {
      const wF = frontWall(Pc, kind), hts = boxHeights(Hin, Pc, kind, false), X = Xi + 2 * Pc.wall, Y = Yi + Pc.wall + wF;
      const topLimit = hts.lid === 'slide' ? hts.zl : RIM_LIDS.has(hts.lid) ? hts.Hbox - HINGE.skirt : hts.Hbox;
      return {kind, cols: [], Xi, Yi, X, Y, H: Hin, d: Pc.divider, w: Pc.wall, wF, ...hts, wallTop: topLimit - 0.6, tongue: false, gf: false, R: Pc.cornerR,
        lip: !!Pc.stackLip && !RIM_LIDS.has(hts.lid), title: '', summary: []};
    };
    // 1. slot gauge: single-relief Medium thickness with six clearances per side
    {
      const cs = [0.15, 0.2, 0.25, 0.3, 0.35, 0.4], wall = 1.6, fl = 1.2, h = 12, L = md.W + 2 * P.clearW + 2 * wall;
      const gaps = cs.map(c => md.thick + 2 * c), X = gaps.reduce((a, g) => a + g, 0) + wall * (cs.length + 1), cuts = [];
      let x = wall;
      cs.forEach((c, i) => { cuts.push(cube(x, wall, fl, x + gaps[i], L - wall, fl + h + 1), frontText(hund(c), 3.2, x + gaps[i] / 2, (fl + h) / 2)); x += gaps[i] + wall; });
      cuts.push(sideText('M ' + md.thick.toFixed(1), 3.6, L / 2, (fl + h) / 2, X));
      add('slot-gauge', sub(cube(0, 0, 0, X, L, fl + h), union(cuts)));
    }
    // 2. follower coupon and three followers
    followerTest(P, add);
    // 3. trough gauge: five Ø25 bases on edge, three widths
    {
      const D = 25, Hb = baseHb(D), n = 5, wall = 1.6, fl = 1.2, h = 16, cl = [0.6, 1.0, 1.4], Lt = n * (Hb + 0.25) + 1, ov = 0.2;
      const ws = cl.map(c => D + c), X = ws.reduce((a, b) => a + b, 0) + wall * 4, Y = Lt + 2 * wall;
      const cav = [], rails = [], cuts = []; let x = wall;
      cl.forEach((c, i) => {
        const bw = ws[i], x0 = x, x1 = x + bw, a = Math.min((bw - D) / 2 + Hb + 0.6, bw * 0.3), cx = (x0 + x1) / 2, s2 = clamp(0.3 * D, 6, 16);
        cav.push(cube(x0, wall, fl, x1, wall + Lt, fl + h + 1));
        rails.push(prismY([[x0 - ov, fl - ov], [x0 + a + ov, fl - ov], [x0 - ov, fl + a + ov]], wall - ov, wall + Lt + ov));
        rails.push(prismY([[x1 + ov, fl - ov], [x1 + ov, fl + a + ov], [x1 - a - ov, fl - ov]], wall - ov, wall + Lt + ov));
        cuts.push(cube(cx - s2 / 2, wall + 3, -1, cx + s2 / 2, wall + Lt - 3, fl + 0.05), frontText(c.toFixed(1), 3.5, cx, (fl + h) / 2));
        x = x1 + wall;
      });
      add('trough-gauge', sub(union([sub(cube(0, 0, 0, X, Y, fl + h), union(cav)), ...rails]), union(cuts)));
    }
    // 4. well gauge: stacked Ø25 bases, three diameters
    {
      const D = 25, cl = [0.6, 0.8, 1.0], ring = 0.9, fl = 1.2, hr = 8, gap = 3, ods = cl.map(c => D + c + 2 * ring), od = Math.max(...ods);
      const X = ods.reduce((a, b) => a + b, 0) + gap * 4, Y = od + 2 * gap + 7, adds = [], cuts = []; let x = gap;
      cl.forEach((c, i) => {
        const ri = (D + c) / 2, ro = ri + ring, cx = x + ro, cy = 7 + gap + od / 2;
        adds.push(sub(cylZ(cx, cy, ro, fl - 0.2, fl + hr, 96), cylZ(cx, cy, ri, fl - 1, fl + hr + 1, 96)));
        cuts.push(cylZ(cx, cy, 0.2 * D, -1, fl + 0.05, 40), topText(c.toFixed(1), 3.5, cx, 4.5, fl, 0.4));
        x += 2 * ro + gap;
      });
      add('well-gauge', sub(union([ext(rrect(0, 0, X, Y, 3), 0, fl), ...adds]), union(cuts)));
    }
    // 5. sliding lid: a real box for 20 Medium bases (four wells of five) with three lids of different clearance;
    //    keep the one that fits best. Each lid carries the brand art and its clearance number as inlay.
    const names = P.locale === 'tr' ? {bases: 'KAİDELER', dice: 'ZAR KUTUSU'} : {bases: 'BASES', dice: 'DICE BOX'};
    const artOn = {logo: true, wordmark: true, title: true, map: false, style: P.art.style || 'inlay', depth: P.art.depth || 0.6};
    const Pc = {...P, lid: 'slide', latch: true, stackLip: true, gridfinity: false, frontTitle: true, autoBases: false, boxTitles: {}, title: names.bases,
      rows: [{cls: 'medium', mode: 'bases', count: 20, store: 'wells', perWell: 5, box: '1'}], art: artOn};
    const SB = planBoxes(Pc)[0];
    add('bases-box', buildBox(SB, Pc));
    for (const c of [0.3, 0.4, 0.5]) {
      const L = buildLid(SB, {...Pc, lidClear: c}), G = grooveDims(SB, Pc), ti = c + (Pc.lidT - 0.2);
      const x0 = G.xb0 + ti + 2.2, x1 = SB.X / 2 - LATCH.tabW / 2 - LATCH.slot - 2;   // clearance number in the free front-left corner
      const cap = Math.min(5.5, (x1 - x0) / Math.max(0.1, textPolys(c.toFixed(2), 1, P.locale).w)), cs = txtCS(c.toFixed(2), cap, (x0 + x1) / 2, 4 + cap / 2);
      const lid = sub(L.lid, ext(cs, L.top - 0.6, L.top + 1)), num = inter(ext(cs, L.top - 0.6, L.top), L.lid);
      const art = artOn.style === 'inlay' ? (L.art ? union([L.art, num]) : num) : null, nm = 'bases-lid-' + c.toFixed(2);
      add(nm, lid, 'lid', flip(lid), {grp: nm}); if (art) add(nm + '-art', art, 'art', flip(art), {artOf: nm, grp: nm});
    }
    // 6. stacking bars: the back 16 mm of the bases box outline with three bottom chamfers; laid across the box they sit in its
    //    lip on the left, right and back, which is where a stacked box is held
    for (const c of [0.1, 0.2, 0.3]) {
      const Ps = {...Pc, stackClear: c}, Bs = {...SB, Hbox: 4.2, lip: true, tongue: false, gf: false}, yb = SB.Y - 16;
      const cav = ext(rrect(Pc.wall, SB.wF, SB.Xi, SB.Yi, Math.max(0.3, SB.R - Pc.wall)), 1.2, 6), cs = txtCS(c.toFixed(1), 7, SB.X / 2, yb + 7.2);
      add('stack-bar-' + c.toFixed(1), sub(inter(sub(shell(Bs, Ps).solid, cav), cube(-1, yb, -1, SB.X + 1, SB.Y + 1, 10)), ext(cs, 0.8, 2)));
    }
    // 7. a real dice box (dice up to 24 mm, a full polyhedral set) with the clasp lid: a lift-off lid with two clasps on
    //    the front and two on the back, printed in place
    {
      const Ph = {...P, lid: 'snap', frontTitle: false, stackLip: false, gridfinity: false, art: artOn};
      const B = {...plan(Ph, 88, 46, 24), title: names.dice};
      add('dice-box', buildBox(B, Ph));
      const L = buildLid(B, Ph);
      add('dice-lid', L.lid, 'lid', flip(L.lid), {grp: 'dice-lid'});
      if (L.art) add('dice-lid-art', L.art, 'art', flip(L.art), {artOf: 'dice-lid', grp: 'dice-lid'});
      add('dice-clasps', L.clasps, 'lid', flip(L.claspsFlat), {groupOf: 'dice-lid', grp: 'dice-lid'});
    }
    // 9. magnet gauge: five press-fit pockets for the magnet size in the settings
    {
      const fits = [0.05, 0.1, 0.15, 0.2, 0.25], d = P.magD, h = P.magH, cell = d + 5, X = fits.length * cell + 2, Y = d + 11, Z = h + 1.4, cuts = [];
      fits.forEach((f, i) => { const cx = 1 + cell / 2 + i * cell; cuts.push(cylZ(cx, 6.5 + d / 2, d / 2 + f, Z - h - 0.2, Z + 1, 64), topText(hund(f), 3, cx, 3.2, Z, 0.4)); });
      add('magnet-gauge', sub(ext(rrect(0, 0, X, Y, 2), 0, Z), union(cuts)));
    }
    // 10. one Gridfinity unit with magnet holes
    {
      const Bg = {kind: 'box', X: 41.5, Y: 41.5, Hbox: GF.h + 3.2, gf: true, R: 3.75, tongue: false, lip: false};
      const cav = ext(rrect(1.6, 1.6, 38.3, 38.3, 2.2), GF.h + 1.2, GF.h + 5), cs = txtCS('GF', 9, 41.5 / 2, 41.5 / 2);
      add('gridfinity-1x1', sub(sub(shell(Bg, {...P, gfMagnets: true}).solid, cav), ext(cs, GF.h + 0.8, GF.h + 2)));
    }
    const out = finishParts(parts, p => ({count: p.count || 1, small: true, assembled: p.man ? toMesh(p.man) : null}));
    free(finish());
    return out;
  }
  /* ---------- lid test plates, as real dice boxes: 'clasps' = A3 (lift-off lid, clasps front and back) and E2 (chest with
     clasps); 'bolts' = B2 (chest with a slide bolt) and G (lift-off lid with two side bolts). Everything prints in place. ---------- */
  // the follower coupon (a real bulk slot for six Medium minis, cut down to 16 mm) and three followers whose pawls reach
  // 0.50, 0.60 and 0.70 mm into the 1 mm teeth: part of the test kit, and a plate of its own
  function followerTest(P, add) {
    const Pb = {...P, folV: 2, rows: [{cls: 'medium', mode: 'bulk', count: 6, perSlot: 6}], autoBases: false, lid: 'none', stackLip: false, frontTitle: false, gridfinity: false, notch: false, follower: true, boxTitles: {}};
    const B = planBoxes(Pb)[0], blk = B.cols[0].blocks.find(b => b.kind === 'bulk'), top = B.zf + 16;
    const T = textPolys('BULK', 3.2, P.locale), depth = 0.5;
    let box = inter(buildBox(B, Pb), cube(-1, -1, -1, B.X + 1, B.Y + 1, top));
    if (T.polys.length) box = sub(box, tr(k(k(k(csPoly(T.polys).translate([B.X / 2 - T.w / 2, top / 2 + 1 - 1.6])).extrude(depth + 1)).rotate([90, 0, 0])), [0, depth, 0]));
    add('follower-coupon', box);
    for (const g of [0.5, 0.4, 0.3]) { const e = String(Math.round((RACK2.d - g) * 100)); add('follower-' + e, null, 'box', follower2(blk, Pb, g, e)); }
  }
  function buildLidPlate(P0, which = 'clasps') {
    const P = {...P0, art: {...(P0.art || {})}, fill: {on: false}};
    const parts = [];
    const add = (name, man, role = 'box', printMan = null, extra = {}) => parts.push({name, man, role, printMan: printMan || man, ...extra});
    const flip = m => k(m.rotate([180, 0, 0]));
    const dice = P.locale === 'tr' ? 'ZAR KUTUSU' : 'DICE BOX';
    const artOn = {logo: true, wordmark: true, title: true, map: false, style: P.art.style || 'inlay', depth: P.art.depth || 0.6};
    const plan = (Pc, Xi, Yi, Hin) => {
      const wF = frontWall(Pc, 'box'), hts = boxHeights(Hin, Pc, 'box', false), X = Xi + 2 * Pc.wall, Y = Yi + Pc.wall + wF;
      return {kind: 'box', cols: [], Xi, Yi, X, Y, H: Hin, d: Pc.divider, w: Pc.wall, wF, ...hts, wallTop: hts.Hbox - HINGE.skirt - 0.6, tongue: false, gf: false,
        R: Pc.cornerR, lip: false, title: dice, summary: []};
    };
    const Pl = lid => ({...P, lid, frontTitle: lid === 'bolts', stackLip: false, gridfinity: false, art: artOn});
    // a lift-off lid: the box on its own, the lid face down with its art and anything printed in place in it
    const liftOff = (tag, lid) => {
      const Pa = Pl(lid), B = plan(Pa, 88, 46, 24), L = buildLid(B, Pa);
      add(tag + '-box', buildBox(B, Pa));
      add(tag + '-lid', L.lid, 'lid', flip(L.lid), {grp: tag + '-lid'});
      if (L.art) add(tag + '-lid-art', L.art, 'art', flip(L.art), {grp: tag + '-lid', artOf: tag + '-lid'});
      if (L.clasps) add(tag + '-clasps', L.clasps, 'lid', flip(L.claspsFlat), {grp: tag + '-lid', groupOf: tag + '-lid'});
      if (L.bolts) add(tag + '-bolts', L.bolts, 'lid', flip(L.bolts), {grp: tag + '-lid', groupOf: tag + '-lid'});
    };
    // a chest: box and lid (folded open behind it) are one print, with the art and the clasps or bolt in place
    const chest = (tag, lid) => {
      const Pe = Pl(lid), B = plan(Pe, 88, 46, 24), box = buildBox(B, Pe), L = chestLid(B, Pe);
      add(tag + '-chest', box, 'box', box, {grp: tag});
      add(tag + '-chest-lid', L.lid, 'lid', L.lidPrint, {grp: tag, groupOf: tag + '-chest'});
      if (L.art) add(tag + '-chest-lid-art', L.art, 'art', L.artPrint, {grp: tag, artOf: tag + '-chest'});
      if (L.clasps) add(tag + '-clasps', L.clasps, 'lid', L.claspsPrint, {grp: tag, groupOf: tag + '-chest'});
      if (L.bolts) add(tag + '-bolt', L.bolts, 'lid', L.boltsPrint, {grp: tag, groupOf: tag + '-chest'});
    };
    if (which === 'bolts') { chest('b2', 'chestBolt'); liftOff('g', 'bolts'); }
    else if (which === 'e2') chest('e2', 'chest');
    else if (which === 'followers') followerTest(P, add);
    else { liftOff('a3', 'snap'); chest('e2', 'chest'); }
    const out = finishParts(parts, p => ({count: p.count || 1, small: true, assembled: p.man ? toMesh(p.man) : null}));
    free(finish());
    return out;
  }
  return {buildAll, buildTestKit, buildLidPlate, follower2Dims};
}

/* weight and layer times of every part; what a plate takes follows from the parts that stand on it */
function estimate(parts, P) { return parts.map(p => { const m = p.printMesh, w = ptWork([{pos: m.pos, idx: m.tri}], PT.box, m.numProp); return {s: w.s, g: w.g[0] * P.pla / 1.24, z: [m.bbox.min[2], m.bbox.max[2]]}; }); }

function stlBinary(mesh, label = 'Layered Mini Box Maker - BerkayMakes') {
  const nt = mesh.tri.length / 3, buf = new ArrayBuffer(84 + nt * 50), dv = new DataView(buf), np = mesh.numProp, p = mesh.pos;
  for (let i = 0; i < 80; i++) dv.setUint8(i, i < label.length ? label.charCodeAt(i) & 127 : 0);
  dv.setUint32(80, nt, true);
  let o = 84;
  for (let t = 0; t < nt; t++) {
    const a = mesh.tri[3 * t] * np, b = mesh.tri[3 * t + 1] * np, c = mesh.tri[3 * t + 2] * np;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    dv.setFloat32(o, nx / l, true); dv.setFloat32(o + 4, ny / l, true); dv.setFloat32(o + 8, nz / l, true); o += 12;
    for (const q of [a, b, c]) { dv.setFloat32(o, p[q], true); dv.setFloat32(o + 4, p[q + 1], true); dv.setFloat32(o + 8, p[q + 2], true); o += 12; }
    dv.setUint16(o, 0, true); o += 2;
  }
  return buf;
}

/* colour 3MF in the same shape as the Layered Mini Maker's: a colour group, one mesh object per part, the lid and its art as
   one object with two parts. Small parts are placed as many times as needed; when a plate is full the rest go on the next
   plate, one 3MF per plate. */
/* arrange parts on as few plates as possible: bottom-left packing on candidate corners, parts may turn 90° about Z,
   several orders are tried and the best arrangement wins (fewest plates, then the 4 mm gap, then the lowest last plate).
   Returns [{items: [{p, x, y, w, h, rot}]}]: x, y is the footprint's lower-left corner, w × h its size on the plate. */
function packPlates(parts, P) {
  const inst = [];
  for (const p of parts) { if (p.role === 'art' || p.groupOf) continue; const n = p.small ? (p.count || 1) : 1; for (let i = 0; i < n; i++) inst.push(p); }
  const m = P.margin, W = P.plate.x - m, H = P.plate.y - m, e = 1e-6, t0 = Date.now();
  const dim = p => p.foot ? [p.foot[0], p.foot[1]] : [p.printMesh.bbox.max[0], p.printMesh.bbox.max[1]];
  const keys = [p => dim(p)[0] * dim(p)[1], p => Math.max(...dim(p)), p => dim(p)[1], p => dim(p)[0]];
  let best = null, bestScore = null;
  const better = (a, b) => { for (let i = 0; i < a.length; i++) { if (a[i] < b[i] - e) return true; if (a[i] > b[i] + e) return false; } return false; };
  for (const gap of [4, 3]) for (const key of keys) for (const turn of [false, true]) for (const crit of [0, 1]) {
    if (best && Date.now() - t0 > 400) break;   // keep exports quick on boxes with very many small parts
    const list = inst.map((p, i) => [p, i]).sort((a, b) => key(b[0]) - key(a[0]) || a[1] - b[1]).map(a => a[0]), plates = [];
    for (const p of list) {
      const [w0, h0] = dim(p), opts = turn && Math.abs(w0 - h0) > 0.5 ? [[w0, h0, 0], [h0, w0, 1]] : [[w0, h0, 0]];
      let spot = null;
      for (const pl of plates) {
        const xs = [...new Set([m, ...pl.items.map(r => r.x + r.w + gap)])], ys = [...new Set([m, ...pl.items.map(r => r.y + r.h + gap)])];
        for (const [w, h, rot] of opts) for (const y of ys) {
          if (y + h > H + e) continue;
          for (const x of xs) {
            if (x + w > W + e) continue;
            const s0 = crit ? y + h : y;
            if (spot && (s0 > spot.s0 + e || (Math.abs(s0 - spot.s0) <= e && x >= spot.x))) continue;
            if (pl.items.every(r => x + w + gap <= r.x + e || r.x + r.w + gap <= x + e || y + h + gap <= r.y + e || r.y + r.h + gap <= y + e)) spot = {pl, x, y, w, h, rot, s0};
          }
        }
        if (spot) break;
      }
      if (!spot) { const [w, h, rot] = opts.length > 1 && h0 > w0 ? opts[1] : opts[0], pl = {items: []}; plates.push(pl); spot = {pl, x: m, y: m, w, h, rot}; }
      spot.pl.items.push({p, x: spot.x, y: spot.y, w: spot.w, h: spot.h, rot: spot.rot});
    }
    const last = plates[plates.length - 1], score = [plates.length, gap === 4 ? 0 : 1, last ? Math.max(...last.items.map(r => r.y + r.h)) : 0];
    if (!best || better(score, bestScore)) { best = plates; bestScore = score; }
  }
  // centre each plate's layout on the bed
  for (const pl of best || []) {
    const x1 = Math.max(...pl.items.map(r => r.x + r.w)), y1 = Math.max(...pl.items.map(r => r.y + r.h));
    const dx = Math.max(0, (P.plate.x - (x1 - m)) / 2 - m), dy = Math.max(0, (P.plate.y - (y1 - m)) / 2 - m);
    for (const r of pl.items) { r.x += dx; r.y += dy; }
  }
  return best || [];
}

function make3MF(parts, P, title) {
  const cols = [P.colours.box, P.colours.lid, P.colours.art].map(c => filHex(c).toUpperCase() + 'FF');
  const roleIdx = {box: 0, lid: 1, art: 2};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'}[c]));
  const meshXml = m => {
    const np = m.numProp, p = m.pos, nv = p.length / np, v = [], t = [];
    for (let i = 0; i < nv; i++) v.push(`<vertex x="${p[i * np].toFixed(4)}" y="${p[i * np + 1].toFixed(4)}" z="${p[i * np + 2].toFixed(4)}"/>`);
    for (let i = 0; i < m.tri.length; i += 3) t.push(`<triangle v1="${m.tri[i]}" v2="${m.tri[i + 1]}" v3="${m.tri[i + 2]}"/>`);
    return `<mesh><vertices>${v.join('')}</vertices><triangles>${t.join('')}</triangles></mesh>`;
  };
  const plates = packPlates(parts, P);
  const ct = `<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`;
  return plates.map((pl, pi) => {
    let id = 2; const objs = [], items = [], made = new Map();
    for (const {p, x: px, y: py, rot, w: pw} of pl.items) {
      let oid = made.get(p);
      if (!oid) {
        // a part with members (its inlay art, or a print-in-place lid with its art) becomes one object of several parts
        let mem = parts.filter(q => q !== p && (q.groupOf === p.name || q.artOf === p.name));
        if (!mem.length && p.name === 'lid') mem = parts.filter(q => q.name === 'lid-art');
        if (mem.length) {
          const ids = [];
          for (const q of [p, ...mem]) { const a = id++; ids.push(a); objs.push(`<object id="${a}" name="${esc(q.name)}" type="model" pid="1" pindex="${roleIdx[q.role] ?? 1}">${meshXml(q.printMesh)}</object>`); }
          const c = id++;
          objs.push(`<object id="${c}" name="${esc(title)} ${esc(p.name)}" type="model"><components>${ids.map(a => `<component objectid="${a}"/>`).join('')}</components></object>`);
          oid = c;
        } else {
          oid = id++;
          objs.push(`<object id="${oid}" name="${esc(p.name)}${!p.small && p.count > 1 ? ' (print ' + p.count + ')' : ''}" type="model" pid="1" pindex="${roleIdx[p.role] ?? 0}">${meshXml(p.printMesh)}</object>`);
        }
        made.set(p, oid);
      }
      // a turned part is rotated 90° about Z: (x, y) -> (-y, x), then moved back onto its footprint (pw = its own depth)
      items.push(rot ? `<item objectid="${oid}" transform="0 1 0 -1 0 0 0 0 1 ${(px + pw).toFixed(3)} ${py.toFixed(3)} 0"/>`
        : `<item objectid="${oid}" transform="1 0 0 0 1 0 0 0 1 ${px.toFixed(3)} ${py.toFixed(3)} 0"/>`);
    }
    const model = `<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:m="http://schemas.microsoft.com/3dmanufacturing/material/2015/02">\n` +
      `<metadata name="Title">${esc(title)} mini box${plates.length > 1 ? ' plate ' + (pi + 1) : ''}</metadata>\n<metadata name="Application">Layered Mini Box Maker</metadata>\n<resources>\n` +
      `<m:colorgroup id="1">${cols.map(c => `<m:color color="${c}"/>`).join('')}</m:colorgroup>\n${objs.join('\n')}\n</resources>\n<build>\n${items.join('\n')}\n</build>\n</model>\n`;
    return {name: plates.length > 1 ? `plate-${pi + 1}` : '', files: {'[Content_Types].xml': ct, '_rels/.rels': rels, '3D/3dmodel.model': model}};
  });
}

/* how to read the tolerance test kit; values in the text are the current settings */
/* the second kit: which plates it has, and what to look at */
const LID_KIT = [['followers', '1-follower'], ['clasps', '2-clasp-lids'], ['bolts', '3-bolt-lids']];
function lidReadme(P, tr) {
  const f = v => (+v).toFixed(2).replace(/0$/, ''), n = k => lidNotes({lid: k}, tr).replace(/^[^:]+: */, '').replace(/^./, c => c.toLocaleUpperCase(tr ? 'tr' : 'en'));
  return tr ? `Layered Mini Box Maker — kapaklar ve iticiler
BerkayMakes · The Living Forge

Hepsini dışa aktarıldığı gibi bas: destek yok, 0,4 mm nozul, 0,2 mm katman. Dört kutu da saklayacağın gerçek zar kutularıdır (24 mm’ye kadar zarlar, tam bir çok yüzlü zar takımı).

1-follower — toplu yuva iticisi (ayar: İtici tırnak derinliği, şu an ${f(P.folReach)}).
   Kupona altı Orta mini koy, iticiyi arkalarından tak (yuvarlak tümsekler ve sayı minilere baksın) ve it: diş diş tıklayarak ilerlemeli. Salla: geri kaçmamalı. Sıkı tutan en küçük sayıyı seç.

2-clasp-lids
   a3 — ayrı kapak, iki mandal. ${n('snap')}
   e2 — sandık. ${n('chest')}

3-bolt-lids
   b2 — sandık. ${n('chestBolt')}
   g — ayrı kapak, iki sürgü. ${n('bolts')}

Bakılacaklar: Yerinde basılan parçalar ilk harekette kırılmadan ayrılıyor mu (ayar: Yerinde basım boşluğu, şu an ${f(P.pipClear)})? Kapak kapanınca oynuyor mu? Kutuyu ters çevirip salla: kapalı kalmalı. Yirmi kez aç kapa: gevşememeli.
` : `Layered Mini Box Maker — lids and followers
BerkayMakes · The Living Forge

Print everything as exported: no supports, 0.4 mm nozzle, 0.2 mm layers. All four boxes are real dice boxes to keep (dice up to 24 mm, a full polyhedral set).

1-follower — bulk-slot follower (setting: Follower pawl reach, now ${f(P.folReach)}).
   Put six Medium minis into the coupon, drop a follower in behind them (round bumps and number toward the minis) and push: it should click forward a tooth at a time. Shake it: it must not slide back. Pick the lowest number that holds firmly.

2-clasp-lids
   a3 — a lid of its own with two clasps. ${n('snap')}
   e2 — a chest. ${n('chest')}

3-bolt-lids
   b2 — a chest. ${n('chestBolt')}
   g — a lid of its own with two bolts. ${n('bolts')}

What to look at: do the parts that print in place come free without breaking (setting: Print-in-place clearance, now ${f(P.pipClear)})? Does the closed lid wobble? Turn the box upside down and shake it: it should stay shut. Open and close it twenty times: it should not get loose.
`;
}
function kitReadme(P, lang) {
  const f = v => (+v).toFixed(2).replace(/0$/, ''), tr = lang === 'tr';
  if (tr) return `Layered Mini Box Maker — tolerans test kiti
BerkayMakes · The Living Forge

Hepsini dışa aktarıldığı gibi bas: destek yok, kutularda kullanacağın filament ve ayarlarla (0,4 mm nozul, 0,2 mm katman).
Parçalardaki sayılar mm cinsinden boşluktur; iki haneli sayılar yüzde birdir (35 = 0,35 mm).
Her testte en iyi sonucu veren değeri seç ve kutu yapıcıda "Ölçüler, duvarlar ve tabla > Boşluklar, duvarlar ve tabla" altına yaz.

1. slot-gauge — mini yuvaları (ayar: Yuva kalınlık boşluğu, şu an ${f(P.clearT)}).
   Tek kabartmalı bir Orta miniyi dil tarafından her yuvaya it. Zorlamadan giren ama sallanmayan en dar yuvayı seç. Basamaklı minilerin varsa seçtiğin yuvaya girdiğini de dene.
2. follower-coupon + follower-50/60/70 — toplu yuva iticisi (ayar: İtici tırnak derinliği, şu an ${f(P.folReach)}).
   Kuponun duvarlarında 1 mm derin dişler var. İticinin iki yanında, altta, yaylı bir kolun ucunda birer tırnak var; bu dişlere 0,50, 0,60 ya da 0,70 mm girer.
   Kupona altı Orta mini koy, iticiyi arkalarından tak (yuvarlak tümsekler ve sayı minilere baksın) ve it: diş diş tıklayarak ilerlemeli.
   Kuponu salla: itici geri kaçmamalı. Sıkı tutan en küçük sayıyı seç. Çıkarmak için düz yukarı kaldır.
3. trough-gauge — dik duran kaideler (ayar: Oluk boşluğu, şu an ${f(P.troughClear)}).
   Her oluğa beş Ø25 kaide diz. Kaidelerin kolayca girip çıktığı ama eğince yatmadığı oluğu seç.
4. well-gauge — üst üste kaideler (ayar: Kuyu boşluğu, şu an ${f(P.wellClear)}).
   Her kuyuya iki kaide koy. Serbestçe düşen ama yalpalamayanı seç.
5. bases-box + bases-lid-0.30/0.40/0.50 — sürgülü kapak (ayar: Kapak kayma boşluğu, şu an ${f(P.lidClear)}).
   Bu gerçek bir kutu: dört kuyuda beşer, toplam 20 adet Ø25 kaide alır. Her kapağı önden sür, tık diye oturmalı; açmak için öndeki dili tırnakla kaldır.
   Boşluk yapmadan rahat kayan kapağı seç ve kutunun kapağı olarak sakla; ön sol köşedeki sayı onun boşluğudur.
   Tık sesini de değerlendir: çok yumuşaksa Kilit çıkıntısı yüksekliğini (şu an ${f(P.latchBump)}) 0,1–0,2 artır, çok sertse azalt.
   Kapaklardaki logo, yazı ve sayılar iki renk kakmadır: kakma rengini de bu baskıda dene.
6. stack-bar-0.1/0.2/0.3 — istif kenarı (ayar: İstif boşluğu, şu an ${f(P.stackClear)}).
   Her çubuğu kaide kutusunun üstüne, arka kenarına yaslayarak enine koy. Kenarın içine oturup sallanmadan ve sağa sola kaymadan düz duranı seç.
7. dice-box + dice-lid (mandallarıyla) — mandallı kapak (A3).
   Bu gerçek bir zar kutusu: 24 mm’ye kadar zarlar, tam bir çok yüzlü zar takımı sığar.
   Mandallar kapağın önünde ve arkasında, düz açık hâlde yerinde basılır; konik pimlerle menteşelidir ve çıkmazlar. Soğuyunca her mandalı bir kez indirip kaldırarak serbest bırak.
   Kapağı kutuya koy, mandalları kutudaki çubukların üzerine indir ve tık diye bastır. Açmak için her mandalın altından dışarı çek.
8. magnet-gauge — mıknatıs yuvaları (ayar: Sıkı geçme boşluğu, şu an ${f(P.magFit)}; mıknatıs ${f(P.magD)} × ${f(P.magH)} mm).
   Her yuvaya bir mıknatıs bastır. Mıknatısı yapıştırıcısız sıkı tutan ama çatlatmayanı seç.
9. gridfinity-1x1 — yalnızca Gridfinity kullanıyorsan: tablana zorlamadan oturmalı; dört delik 6 × 2 mm mıknatıs alır.

Yuvanın genişliği (Yuva yan boşluğu, şu an ${f(P.clearW)}) en geniş minine göre ayarlanır; slot-gauge yuvalarının uzunluğu bu ayarla yapılır, en geniş Orta minin rahat girmeli.
`;
  return `Layered Mini Box Maker — tolerance test kit
BerkayMakes · The Living Forge

Print everything as exported: no supports, with the filament and settings you will use for the boxes (0.4 mm nozzle, 0.2 mm layers).
Numbers on the pieces are clearances in mm; two-digit numbers are hundredths (35 = 0.35 mm).
For each test pick the value that works best and type it into the box maker under "Fit, walls and plate > Clearances, walls and plate".

1. slot-gauge — mini slots (setting: Slot thickness clearance, now ${f(P.clearT)}).
   Push a single-relief Medium mini, tab first, into each slot. Pick the tightest slot it slides into without force and without rattling. If you own stepped minis, check they still fit the slot you pick.
2. follower-coupon + follower-50/60/70 — bulk-slot follower (setting: Follower pawl reach, now ${f(P.folReach)}).
   The coupon's walls have ratchet teeth 1 mm deep. Each follower has a catch at the bottom of each side, on the tip of a spring arm, that reaches 0.50, 0.60 or 0.70 mm into them.
   Put six Medium minis in, drop a follower in behind them (round bumps and number toward the minis) and push: it should click forward a tooth at a time.
   Shake the coupon: it must not slide back. Pick the lowest number that holds firmly. Lift it straight up to take it out.
3. trough-gauge — bases on edge (setting: Trough clearance, now ${f(P.troughClear)}).
   Stand five Ø25 bases in each trough. Pick the trough where they drop in and lift out easily but do not lie down when you tilt it.
4. well-gauge — stacked bases (setting: Well clearance, now ${f(P.wellClear)}).
   Stack two bases in each well. Pick the well they drop into freely without wobbling.
5. bases-box + bases-lid-0.30/0.40/0.50 — sliding lid (setting: Lid sliding clearance, now ${f(P.lidClear)}).
   This is a real box: 20 Ø25 bases in four wells of five. Slide each lid in from the front until it clicks; lift the front tab with a fingernail to open.
   Keep the lid that slides smoothly without play as the box's lid; the number in its front-left corner is its clearance.
   Judge the click too: if it is too soft, raise Latch bump height (now ${f(P.latchBump)}) by 0.1–0.2; if it is too hard, lower it.
   The logo, wordmark and numbers on the lids are a two-colour inlay, so this also tests your inlay colour.
6. stack-bar-0.1/0.2/0.3 — stacking lip (setting: Stacking clearance, now ${f(P.stackClear)}).
   Lay each bar across the top of the bases box, against its back edge. Pick the one that drops into the lip and sits flat without rocking or sliding sideways.
7. dice-box + dice-lid (with its clasps) — the clasp lid (A3).
   This is a real dice box: dice up to 24 mm, a full polyhedral set.
   The clasps print in place on the front and back of the lid, folded out flat; they hinge on cone pins and cannot come off. When it has cooled, swing each clasp down and back once to free it.
   Set the lid on the box, swing the clasps down over the bars on the box and press until they click. To open, pull the bottom of each clasp outward.
8. magnet-gauge — magnet pockets (setting: Press-fit clearance, now ${f(P.magFit)}; magnets ${f(P.magD)} × ${f(P.magH)} mm).
   Press a magnet into each pocket. Pick the one that holds the magnet firmly without glue but does not crack.
9. gridfinity-1x1 — only if you use Gridfinity: it should drop into your baseplate without force; the four holes take 6 × 2 mm magnets.

Slot width (Slot side clearance, now ${f(P.clearW)}) follows your widest mini: the slot-gauge slots are made with it, so your widest Medium mini should go in easily.
`;
}
