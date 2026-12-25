/* ================= does it fit into the capsule of a vending machine? ================= */
/* the diameter of the smallest ball around the finished piece (the mini on its base). What fits this ball goes in at any angle. */
function pieceBall(P) {
  const G = S.grid, p = [], h = P.ft / 2, two = (x, z) => { p.push([x, -h, z], [x, h, z]); }, disc = (r, z) => { for (let i = 0; i < 40; i++) p.push([r * Math.cos(i * Math.PI / 20), r * Math.sin(i * Math.PI / 20), z]); };
  if (P.tok) { disc(P.figW / 2, 0); disc(P.figW / 2, P.ft); }
  else { for (let y = 0; y < G.H; y++) { let a = -1, b = -1; for (let x = 0; x < G.W; x++) if (G.front[y * G.W + x] >= 0) { if (a < 0) a = x; b = x; } if (a < 0) continue; for (const x of [a * P.cell - P.tabCx, (b + 1) * P.cell - P.tabCx]) for (const z of [(G.H - y) * P.cell, (G.H - y - 1) * P.cell]) two(x, z + P.Hb); }
    if (P.ring) for (let i = 0; i <= 12; i++) two(P.ring.x + P.ring.R * Math.cos(Math.PI * i / 12) - P.tabCx, P.ring.y + P.ring.R * Math.sin(Math.PI * i / 12)); if (P.D) { disc(P.D / 2, 0); disc(P.rt, P.Hb + (P.top || 0)); } }
  let x = 0, y = 0, z = 0, d = 0; for (const q of p) { x += q[0] / p.length; y += q[1] / p.length; z += q[2] / p.length; } for (let i = 1; i <= 2500; i++) { let b = null; d = -1; for (const q of p) { const e = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (e > d) { d = e; b = q; } } x += (b[0] - x) / (i + 1); y += (b[1] - y) / (i + 1); z += (b[2] - z) / (i + 1); }
  d = 0; for (const q of p) d = Math.max(d, (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2); return 2 * Math.sqrt(d);
}
/* room for a ball inside, with 1 mm kept free all round */
S.capD = 0;                                         // 0 = no capsule; kept as a print preference
const CAPS = [[0, 'No capsule'], [43, '2 inch, thick walls (43 mm)'], [45, '2 inch, 2 mm walls (45 mm)'], [46, '2 inch, 1 mm walls (46 mm)']];
function capUI(P) {
  const s = $('capSel'), c = +S.capD || 0; s.innerHTML = CAPS.map(([v, n]) => `<option value="${v}">${esc(T(n))}</option>`).join('') + (CAPS.some(x => x[0] === c) ? '' : `<option value="${c}">${esc(T('My own: {0} mm', loc(fx(c))))}</option>`) + `<option value="own">${esc(T('Another size…'))}</option>`; s.value = String(c); const m = $('capMsg'), b = $('capFit'); m.hidden = !c; b.hidden = true; if (!c) return null;
  const d = pieceBall(P), ok = d <= c + 1e-6; m.textContent = ok ? T('Fits at any angle. It needs room for a ball of {0} mm.', loc(fx(d))) : T('Too big by {0} mm to fit at any angle. It needs room for a ball of {1} mm.', loc(fx(Math.max(0.1, d - c))), loc(fx(d))); m.classList.toggle('ok', ok); b.hidden = ok; return ok;
}
function capFit() { const c = +S.capD || 0; if (!c || !S.grid) return; for (let i = 0; i < 12; i++) { const P = params(), d = pieceBall(P); if (d <= c) break; if (P.tok) { S.size = 'custom'; S.baseD = Math.floor(Math.sqrt(c * c - P.ft * P.ft)); } else { if (S.hMed <= 5) break; S.hMed = Math.max(5, Math.floor(S.hMed * Math.min(0.995, c / d) * 10) / 10); } } rebuild(true); }
