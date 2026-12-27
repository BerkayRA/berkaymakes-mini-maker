/* ================= what a random dungeon hides: a trap in a corridor now and then, and a small room behind a secret door =================
   With random numbers of its own, so that a map from an older link still has the same rooms. It runs before the walls are set: tmWallEdges closes the rest */
function tmHide(m) {
  const r = tmRand(m.seed + 4242), W = m.w, H = m.h, c = [...m.c], e = [...m.e], at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? '' : c[y * W + x], line = (s, x, y) => e[eAt(m, s, x, y)], halls = [], spots = [];
  /* traps wait in straight pieces of corridor, never beside a door */
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === 'c' && TM_SIDE.every(([s, a, b]) => line(s, x + a, y + b) === '.')) { const n = TM_SIDE.map(q => at(x + q[3], y + q[4])); if (n[0] === 'c' && n[2] === 'c' && !'cf'.includes(n[1] || 'c') && !'cf'.includes(n[3] || 'c') || n[1] === 'c' && n[3] === 'c' && !'cf'.includes(n[0] || 'c') && !'cf'.includes(n[2] || 'c')) halls.push([x, y]); }
  for (let i = r() < 0.85 ? W * H > 260 ? 2 : 1 : 0; i > 0 && halls.length; i--) { const [x, y] = halls.splice(Math.floor(r() * halls.length), 1)[0]; c[y * W + x] = TERR[r() < 0.5 ? 'trap' : 'loose'].l; }
  /* a hidden room: two or four free squares behind the wall of a room */
  const firm = 'fmpr'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [w, h, v] of [[2, 2, 3], [2, 1, 1], [1, 2, 1]]) {
    if (x + w > W || y + h > H) continue; let free = true; const doors = []; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { if (at(i, j) !== '.') free = false; for (const [s, a, b, u, t] of TM_SIDE) { const X = i + u, Y = j + t, l = at(X, Y); if ((X < x || Y < y || X >= x + w || Y >= y + h) && l && firm.includes(l) && !zAt(m, X, Y)) doors.push([s, i + a, j + b]); } } if (free && doors.length) for (let k = 0; k < v; k++) spots.push([x, y, w, h, doors]);
  }
  if (spots.length && r() < 0.8) { const [x, y, w, h, doors] = spots[Math.floor(r() * spots.length)], d = doors[Math.floor(r() * doors.length)]; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) c[j * W + i] = 'f'; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) for (const [s, a, b, u, t] of TM_SIDE) { const X = i + u, Y = j + t; if (X < x || Y < y || X >= x + w || Y >= y + h) e[eAt(m, s, i + a, j + b)] = SCEN.wall.l; } e[eAt(m, ...d)] = SCEN.secret.l; }
  m.c = c.join(''); m.e = e.join('');
}
