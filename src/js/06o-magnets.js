/* ================= magnets under minis: round pockets in the bottom of a round base, open below, so that a mini holds on a steel tray, in a tin or on tiles with magnets =================
   S.bm: the disc, '6x2' for 6 mm wide and 2 mm high, '' for none. It is a print preference: it counts for every mini on the plates as well
   S.tlQ: the same for a tile, one pocket under the middle of every square. The marked side of a magnet looks down in bases and in tiles, so they attract each other */
const BM_SIZES = [[4, 2], [5, 2], [6, 2], [6, 3], [8, 2], [8, 3], [10, 2]]; S.bm = ''; Object.assign(OWN0, {tlQ:''}); S.tlQ = '';
const bmRead = v => { const m = /^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/.exec(v || ''); return m ? {D:+m[1], H:+m[2], r:m[1] / 2 + fitOf('bmfit', 0.1), h:r02(+m[2] + 0.2)} : null; }, bmSay = v => { const q = bmRead(v); return q ? `Ø ${loc(String(q.D))} × ${loc(String(q.H))} mm` : ''; };
/* the pockets of a base: {r, h, at: [[x, y]...]}, beside the slot of the figure with a wall of 0.8 mm all round; at is empty where a magnet does not fit */
function bmPlan(P) {
  const q = P.kind === 'mini' && !P.bd ? bmRead(S.bm) : null; if (!q) return null; const wall = 0.8, out = P.rb + (P.rt - P.rb) * (q.h - BAND) / (P.Hb - BAND) - wall - q.r, s = P.slot, front = s.cy - s.t / 2 - wall - q.r, back = s.cy + s.t / 2 + wall + q.r, o = {D:q.D, H:q.H, r:q.r, h:q.h, at:[]}; if (q.h > P.Hb - wall || out < 0) return o;
  const n = P.D < 34 ? 1 : P.D < 63 ? 2 : P.D < 88 ? 3 : 4, far = Math.min(out, 0.68 * P.rb), ring = (k, t) => Array.from({length:k}, (_, i) => { const a = t + i * 2 * Math.PI / k; return [far * Math.cos(a), far * Math.sin(a)]; }), free = ([x, y]) => Math.abs(x) > s.w / 2 + wall + q.r || y <= front + 1e-6 || y >= back - 1e-6;
  if (n > 1) { const l = ring(n, n === 4 ? Math.PI / 4 : -Math.PI / 2); if (l.every(free)) { o.at = l; return o; } } if (-front <= out) o.at = [[0, front]]; else if (back <= out) o.at = [[0, back]]; return o;
}
/* where the wordmark goes when there are pockets: beside a single one, and smaller if it has to be. w, h: its size; gives back [how much smaller, how far back] */
function bmWords(B, w, h, R) {
  const hit = (k, y) => B.at.some(([a, b]) => { const u = Math.max(0, Math.abs(a) - w * k / 2), v = Math.max(0, Math.abs(b - y) - h * k / 2); return Math.hypot(u, v) < B.r + 0.6; }); for (let k = 1; k > 0.55; k -= 0.03) for (let i = 0; i <= 24; i++) for (const s of [1, -1]) { const y = s * i * 0.5; if (Math.hypot(w * k / 2, Math.abs(y) + h * k / 2) <= 0.92 * R && !hit(k, y)) return [k, y]; } return [0, 0];
}
/* a base with pockets, above its first layers: slices one on another, each a ring with holes that may widen toward the top (the mouth of the slot) */
function bmBase(P, N = 128) {
  const {slot:s, Hb} = P, B = P.bm, R = z => P.rb + (P.rt - P.rb) * (z - BAND) / (Hb - BAND), rect = a => { const u = s.w / 2 + a, v = s.t / 2 + a; return [[-u, s.cy - v], [u, s.cy - v], [u, s.cy + v], [-u, s.cy + v]]; }, zf = +(Hb - s.depth).toFixed(3), zs = [...new Set([BAND, zf, B.h, Hb - LEAD, Hb].map(z => +z.toFixed(3)))].filter(z => z >= BAND && z <= Hb).sort((a, b) => a - b), out = [];
  for (let i = 1; i < zs.length; i++) { const a = zs[i - 1], b = zs[i], lo = [circle(R(a), N)], hi = [circle(R(b), N)]; if (b <= B.h + 1e-6) for (const [x, y] of B.at) { const c = circle(B.r, 48).map(p => [p[0] + x, p[1] + y]); lo.push(c); hi.push(c); } if (a >= zf - 1e-6) { lo.push(rect(0)); hi.push(rect(b > Hb - 1e-6 ? LEAD : 0)); } out.push(bmSlab(lo, hi, a, b)); } return out;
}
/* a closed body between two heights; lo and hi: [outline, holes...] with the same number of corners */
function bmSlab(lo, hi, z0, z1) {
  const pos = [], idx = []; let n = 0; const at = []; for (const [l, z] of [[lo, z0], [hi, z1]]) { at.push(n); for (const c of l) for (const p of c) { pos.push(p[0], p[1], z); n++; } } const m = at[1];
  let k = 0; lo.forEach((c, i) => { for (let j = 0; j < c.length; j++) { const a = k + j, b = k + (j + 1) % c.length; if (i) idx.push(a, b + m, b, a, a + m, b + m); else idx.push(a, b, b + m, a, b + m, a + m); } k += c.length; });
  for (const [l, o, up] of [[lo, 0, 0], [hi, m, 1]]) { const {flat, t} = capTriangulate(l, m + 4); for (let i = 0; i < t.length; i += 3) { let [a, b, c] = [t[i], t[i + 1], t[i + 2]]; const s = (flat[2 * b] - flat[2 * a]) * (flat[2 * c + 1] - flat[2 * a + 1]) - (flat[2 * c] - flat[2 * a]) * (flat[2 * b + 1] - flat[2 * a + 1]); if (s > 0 !== !!up) [b, c] = [c, b]; idx.push(a + o, b + o, c + o); } } return {pos, idx};
}
/* how many a mini needs, for the plates: it depends on the size of its base alone */
const bmCount = d => { if (!S.bm || !d) return 0; return withMini(d, () => { const P = params(), p = P.fly && P.fly.pl; return (P.bm ? P.bm.at.length : 0) + (p && p.B ? p.B.at.length : 0); }) || 0; };
/* the choice in the Mini Maker and on the plates */
const bmList = () => `<option value="">${esc(T('None'))}</option>` + BM_SIZES.map(([d, h]) => `<option value="${d}x${h}">Ø ${d} × ${h} mm</option>`).join('');
function bmUI() { for (const id of ['bmSel', 'plMag']) { const s = $(id); if (!s) continue; if (!s.options.length) s.innerHTML = bmList(); s.value = S.bm; } const n = $('bmNote'); if (n) n.hidden = !S.bm; }
const bmSet = v => { S.bm = bmRead(v) ? v : ''; miniRemember(); bmUI(); PL.size.clear(); PL.mass.clear(); if (PL.items.length) plChanged(); };
