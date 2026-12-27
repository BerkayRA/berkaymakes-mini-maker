/* ================= test pieces: small prints that tell which room this printer needs at a joint, where the thing itself would be too big to try =================
   S.moR.t  s: a square with the tongue of the chess board on its right side and the pocket for it on its left, g mm of room
            d: a plate with three pockets for a disc magnet of D × H mm, each with a little more room */
const BM_TRY = [0.05, 0.1, 0.15], PRB = {A:26, d:5, roof:0.8};
Object.assign(MORE, {probe:{n:'Test piece', h:[26, 10, 120], t:'s', no:0, g:0, D:6, H:2}}); KINDS.probe = MORE.probe.n; FLAT.probe = NOCLASS.probe = 1;
const probeDoc = (name, hex, r) => ({id:null, name, W:8, H:8, cls:'medium', pal:[hex.toLowerCase()], f:new Uint8Array(64).fill(1), b:null, s:{kind:'probe', moR:Object.entries(r).map(([k, v]) => k + '=' + v).join(';'), wm:false, col:{slab:hex, base:hex, wm:hex}}, t:Date.now(), u:Date.now()});
function probeParams(P, o) {
  const w = o.D + PRB.d, m = o.t === 'd', W = m ? 3 * w + 2 : PRB.A, H = m ? o.D + 6 : PRB.A, e = m ? 0 : BRD.c + BRD.R, T_ = m ? r02(o.H + 0.2 + PRB.roof) : BRD.z[4]; Object.assign(o, {W, h_:H, w}); for (const k of Object.keys(P.tops)) P.tops[k] = T_; Object.assign(P, {cell:W / 8, T:T_, backD:0, ft:r02(T_ + 0.4), figW:W + e, figH:H, tabCx:W / 2, raiseTop:T_, rN:0, nSunk:0, sinkD:0, ring:null, hull:[[0, 0], [W, 0], [W, H], [0, H]], reliefIdx:[], levels:[], pb:o}); return P;
}
function buildProbe(G, P) {
  const o = P.pb, {W, h_:H, w} = o, bodies = [], add = (gs, a, b) => { if (gs.length && b > a) bodies.push(extrude(gs, a, b)); }, word = (n, x, y, s) => { const q = gfSet([String(n)], s, s, 1.1); return q ? gfWord(q, x, y + q.H / 2, false) : []; }, out = [{parts:[{role:'figure', ci:S.slab, bodies}], P, warn:[]}];
  if (o.t === 'd') { const at = i => 1 + (i + 0.5) * w, hole = (r, e) => BM_TRY.map((g, i) => circle(r + g + e, 48).map(p => [p[0] + at(i), p[1] + H / 2])), box = e => moRect(e, e, W - e, H - e), z = r02(o.H + 0.2); add([{outer:box(0.15), holes:hole(o.D / 2, 0.12)}], 0, 0.4); add([{outer:box(0), holes:hole(o.D / 2, 0)}], 0.4, z); add([{outer:box(0), holes:[]}], z, P.T); add(BM_TRY.flatMap((g, i) => word(i + 1, at(i), H / 2, o.D)), P.T, P.ft); return out[0]; }
  const T_ = brdKey(0), C = brdKey(o.g), y = H / 2, shape = tongue => { const l = [[0, 0], [W, 0]]; if (tongue) for (const [d, t] of T_) l.push([W + d, y + t]); l.push([W, H], [0, H]); for (const [d, t] of C) l.push([d, y - t]); return [{outer:l, holes:[]}]; }, z = BRD.z; add(shape(1), 0, z[1]); add(shape(0), z[1], z[2]); add([{outer:moRect(0, 0, W, H), holes:[]}], z[2], P.T); if (o.no) add(word(o.no, W * 0.62, H / 2, 10), P.T, P.ft); return out[0];
}
TH_KIND.probe = [probeParams, buildProbe];
