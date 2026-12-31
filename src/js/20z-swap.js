/* ================= one change of spools in the middle of a print =================
   The backs of the minis lie in the lowest layers, their fronts in the highest, and between them there is one colour alone. So a print with more colours than the printer holds still works: first with the spools of the backs, then a pause, then with those of the fronts */
const swTop = b => { let a = 1e9, z = -1e9; for (let i = 2; i < b.pos.length; i += 3) { const v = b.pos[i]; if (v < a) a = v; if (v > z) z = v; } return [a, z]; };
const SW_MAX = 5;      // four spools in the box and one outside
/* l: [[colour or spool, from, to]] for every body in the print, max: how many spools the printer holds. null when one change does not help or is not needed.
   Else {z: the height of the pause, one layer after the last colour of the backs where that is possible, so that none of the spools to change is in the nozzle, lo: what prints below it, hi: what prints above it, more: what has to go in at the pause} */
function swPhase(l, max) {
  if (new Set(l.map(q => q[0])).size <= max) return null; const at = [...new Set(l.map(q => r02(q[2])))].filter(z => z > 0.15 && z < 1.25).sort((a, b) => a - b);
  for (const z of at) { const lo = new Set(), hi = new Set(); for (const [k, a, b] of l) { if (a < z - 1e-3) lo.add(k); if (b > z + 1e-3) hi.add(k); } if (lo.size > max || hi.size > max) continue; const more = [...hi].filter(k => !lo.has(k)), from = Math.min(9, ...l.filter(q => more.includes(q[0])).map(q => q[1])); return {z:from > z + 0.19 ? r02(z + 0.2) : z, lo, hi, more}; } return null;
}
/* which colour is in which slot at the beginning and after the pause; used: all of them, in the order they shall lie in the slots */
function swSlots(two, used, max) { const start = used.filter(c => two.lo.has(c)), wait = two.more.slice(), swap = []; while (start.length < max && wait.length) start.push(wait.shift()); const later = start.slice(); for (const c of wait) { const k = later.findIndex(q => two.lo.has(q) && !two.hi.has(q)); swap.push([k, later[k], c]); later[k] = c; } return {start, later, swap}; }
/* one mini alone: null when it needs no change, 0 when one change does not help, else {z, swap: [[slot, from, to]]} */
function swMini(d, max = SW_MAX) { const r = swReach(d), l = [...(r.figure || []), ...(r.base || [])], n = new Set(l.map(q => q[0])).size; if (n <= max) return null; const t = swPhase(l, max); return t ? Object.assign({z:t.z, n}, swSlots(t, [...new Set(l.map(q => q[0]))], max)) : 0; }
/* where the colours of a mini lie: {figure: [[hex, from, to]], base: …} */
const SW_MEMO = new Map();
function swReach(d) { const k = setSig(d); let r = SW_MEMO.get(k); if (r) return r; r = {}; withMini(d, () => { for (const p of buildModel().parts) { const l = r[p.role] || (r[p.role] = []), h = S.colors[p.ci].toLowerCase(); for (const b of p.bodies) { const [a, z] = swTop(b); if (!l.some(q => q[0] === h && Math.abs(q[1] - a) < 0.01 && Math.abs(q[2] - z) < 0.01)) l.push([h, a, z]); } } }); if (SW_MEMO.size > 400) SW_MEMO.clear(); SW_MEMO.set(k, r); return r; }
/* the same for a whole plate, by spools. Where four are not enough, the one outside helps */
function plTwo(p) { if (p.fils.size <= Math.max(PL.max, PL.max < SW_MAX && p.fils.size <= SW_MAX ? SW_MAX : 0)) return null; const l = []; try { for (const o of new Set(p.objs.map(o => o.it.id + '|' + o.role)).size === p.objs.length ? p.objs : [...new Map(p.objs.map(o => [o.it.id + '|' + o.role, o])).values()]) for (const [h, a, b] of swReach(o.it.d)[o.role] || []) { const f = o.fil.get(h); if (f) l.push([f.id, a, b]); } } catch (e) { console.warn(e); return null; } for (const m of new Set([PL.max, SW_MAX])) { const t = swPhase(l, m); if (t) return Object.assign(t, {max:m}); } return null; }
/* which slot every spool takes before and after the pause. What has room from the start goes in at once */
function plTwoSlots(p, slots) {
  const {lo, hi, more, max:cap} = p.two, left = []; while (slots.length < cap) slots.push(0); for (const f of more) { if (slots.includes(f)) continue; let s = -1; for (let k = 0; k < cap; k++) if (!slots[k]) { s = k; break; } if (s < 0) for (let k = 0; k < cap; k++) if (!lo.has(slots[k]) && !hi.has(slots[k])) { s = k; break; } if (s < 0) { left.push(f); continue; } if (slots[s]) p.out.push(slots[s]); slots[s] = f; p.load.push(f); }
  p.slots = slots.slice(); const s2 = slots.slice(); p.swap = []; for (const f of left) for (let k = 0; k < cap; k++) if (lo.has(s2[k]) && !hi.has(s2[k])) { p.swap.push([k, s2[k], f]); s2[k] = f; break; } p.slots2 = s2; return s2.slice();
}
const plSlotName = k => k === 4 ? T('External spool') : T('AMS slot {0}', k + 1), plSwapSay = p => T(p.swap.length === 1 ? 'The printer pauses once at {0} mm. Change one spool then and press Resume.' : 'The printer pauses once at {0} mm. Change {1} spools then and press Resume.', loc(fx(p.two.z + 0.2, 1)), p.swap.length);
