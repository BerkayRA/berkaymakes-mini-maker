/* ================= the tape: remembers how a drawing came to be, for the making-of film. It stays on this device ================= */
/* one step = the cells changed by one stroke; a step you undo leaves the tape again. ix: cell, plus 2^20 on the back */
const TAPE = {W:0, H:0, f:null, b:null, bf:null, bb:null, st:[0], ix:[], v:[], seen:new Map(), t:0, run:0}, TAPE_B = 1 << 20, TAPE_MAX = 300000;
const tapeSig = (W, H, f, b) => `${W}x${H}|${fnv(f)}|${b && b.some(v => v > 1) ? fnv(b) : 0}`, tapePages = () => [E.pages.front, E.pages.back || new Uint8Array(E.W * E.H)];
function tapeBase() {
  const [f, b] = tapePages(), my = ++TAPE.run, sig = tapeSig(E.W, E.H, f, b); Object.assign(TAPE, {W:E.W, H:E.H, f:f.slice(), b:b.slice(), bf:f.slice(), bb:b.slice(), st:[0], ix:[], v:[], seen:new Map([[sig, 0]])});
  if (f.some(v => v)) tapeFind(sig).then(t => { if (!t || my !== TAPE.run || TAPE.st.length > 1) return; tapeTake(t); }).catch(() => {});      // a mini you drew here before goes on where it stopped
}
function tapeTake(t) { Object.assign(TAPE, {W:t.W, H:t.H, bf:Uint8Array.from(t.bf), bb:Uint8Array.from(t.bb), st:[...t.st], ix:[...t.ix], v:[...t.v], seen:new Map([[t.sig, t.st.length - 1]])}); }
const tapePack = () => ({W:TAPE.W, H:TAPE.H, bf:TAPE.bf, bb:TAPE.bb, st:Uint32Array.from(TAPE.st), ix:Uint32Array.from(TAPE.ix), v:Uint8Array.from(TAPE.v), sig:tapeSig(TAPE.W, TAPE.H, TAPE.f, TAPE.b)});
async function tapeFind(sig) { const n = await kvGet('tape:now'); return n && n.sig === sig ? n : kvGet('tape:' + sig); }
/* the canvas changed size: every remembered cell moves along with the drawing */
function tapeFit(f, b) {
  const T0 = TAPE, W2 = E.W, H2 = E.H, W = T0.W, H = T0.H; let best = null; for (const [dx, dy] of [[Math.floor((W2 - W) / 2), H2 - H], [Math.floor((W2 - W) / 2), Math.floor((H2 - H) / 2)], [0, 0]]) { const m = remap(T0.f, W, H, W2, H2, dx, dy); let n = 0; for (let i = 0; i < m.length; i++) if (m[i] !== f[i]) n++; if (!best || n < best.n) best = {n, dx, dy}; }
  const {dx, dy} = best, bx = W2 - W - dx, go = (a, x) => remap(a, W, H, W2, H2, x, dy); T0.f = go(T0.f, dx); T0.b = go(T0.b, bx); T0.bf = go(T0.bf, dx); T0.bb = go(T0.bb, bx); const st = [0], ix = [], v = [];
  for (let s = 1; s < T0.st.length; s++) { for (let k = T0.st[s - 1]; k < T0.st[s]; k++) { const q = T0.ix[k], back = q >= TAPE_B, i = back ? q - TAPE_B : q, x = i % W + (back ? bx : dx), y = Math.floor(i / W) + dy; if (x >= 0 && y >= 0 && x < W2 && y < H2) { ix.push(y * W2 + x + (back ? TAPE_B : 0)); v.push(T0.v[k]); } } st.push(ix.length); }
  Object.assign(T0, {W:W2, H:H2, st, ix, v, seen:new Map()});
}
function tapeMoved() {
  try {
    if (!TAPE.f || (!E.undo.length && !E.redo.length)) { tapeBase(); return; } const [f, b] = tapePages(); if (E.W !== TAPE.W || E.H !== TAPE.H) tapeFit(f, b);
    const n0 = TAPE.ix.length; for (let i = 0; i < f.length; i++) { if (f[i] !== TAPE.f[i]) { TAPE.ix.push(i); TAPE.v.push(f[i]); } } for (let i = 0; i < b.length; i++) if (b[i] !== TAPE.b[i]) { TAPE.ix.push(i + TAPE_B); TAPE.v.push(b[i]); } if (TAPE.ix.length === n0) return; TAPE.f = f.slice(); TAPE.b = b.slice();
    const sig = tapeSig(E.W, E.H, f, b), was = TAPE.seen.get(sig); if (was !== undefined && TAPE.st.length - was < 260) { TAPE.st.length = was + 1; TAPE.ix.length = TAPE.v.length = TAPE.st[was]; for (const [k, s] of TAPE.seen) if (s > was) TAPE.seen.delete(k); } else { TAPE.st.push(TAPE.ix.length); TAPE.seen.set(sig, TAPE.st.length - 1); }
    if (TAPE.ix.length > TAPE_MAX) { TAPE.f = null; tapeBase(); return; } clearTimeout(TAPE.t); TAPE.t = setTimeout(() => { if (TAPE.st.length > 1) kvSet('tape:now', tapePack()); }, 1500);
  } catch (e) { console.warn(e); }
}
/* kept with the mini; the 300 newest tapes stay. least: how many strokes it takes; a correction is kept from the first one on, because the recording can bring it back (15f-find.js) */
async function tapeKeep(least = 3) { if (!TAPE.f || TAPE.st.length <= least) return; const p = tapePack(), l = (await kvGet('tapes', [])).filter(x => x !== p.sig); l.push(p.sig); for (const s of l.splice(0, Math.max(0, l.length - 300))) await dbDel('kv', 'tape:' + s); await kvSet('tape:' + p.sig, p); await kvSet('tapes', l); }
