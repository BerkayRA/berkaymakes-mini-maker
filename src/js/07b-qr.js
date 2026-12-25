/* ---------- a small deflate (same result on every device) and a QR code maker ---------- */
function deflateSmall(d) {
  const out = []; let bb = 0, bn = 0; const put = (v, n) => { bb |= v << bn; bn += n; while (bn >= 8) { out.push(bb & 255); bb >>>= 8; bn -= 8; } };
  const rev = (v, n) => { let r = 0; while (n--) { r = r << 1 | v & 1; v >>= 1; } return r; };
  const lit = s => s < 144 ? put(rev(48 + s, 8), 8) : s < 256 ? put(rev(400 + s - 144, 9), 9) : s < 280 ? put(rev(s - 256, 7), 7) : put(rev(192 + s - 280, 8), 8);
  const LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LX = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB_ = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DX = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  const head = new Map(), prev = new Int32Array(d.length).fill(-1), key = i => d[i] | d[i + 1] << 8 | d[i + 2] << 16;
  put(1, 1); put(1, 2);
  for (let i = 0; i < d.length;) { let bl = 0, bd = 0;
    if (i + 2 < d.length) { let j = head.has(key(i)) ? head.get(key(i)) : -1, t = 64; while (j >= 0 && t-- && i - j <= 32768) { let l = 0; while (l < 258 && i + l < d.length && d[j + l] === d[i + l]) l++; if (l > bl) { bl = l; bd = i - j; } j = prev[j]; } }
    const n = bl >= 3 ? bl : 1;
    if (bl >= 3) { let a = 28; while (LB[a] > bl) a--; lit(257 + a); put(bl - LB[a], LX[a]); let b = 29; while (DB_[b] > bd) b--; put(rev(b, 5), 5); put(bd - DB_[b], DX[b]); } else lit(d[i]);
    for (let k = 0; k < n; k++, i++) if (i + 2 < d.length) { const q = key(i); prev[i] = head.has(q) ? head.get(q) : -1; head.set(q, i); } }
  lit(256); if (bn) out.push(bb & 255); return Uint8Array.from(out);
}
const QR_E = {L:[7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30], M:[10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28]};
const QR_B = {L:[1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25], M:[1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49]};
function qrMake(text, maxV = 30) {                   // {n, m} or null when it does not fit
  const data = new TextEncoder().encode(text), raw = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v > 6) r -= 36; } return r; };
  const cap = (v, e) => (raw(v) >> 3) - QR_E[e][v - 1] * QR_B[e][v - 1]; let v = 0, e = 'M';
  for (const [ec, lim] of [['M', Math.min(18, maxV)], ['L', maxV]]) { for (let q = 1; q <= lim && !v; q++) if (4 + (q < 10 ? 8 : 16) + data.length * 8 <= cap(q, ec) * 8) { v = q; e = ec; } if (v) break; }
  if (!v) return null;
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); }; put(4, 4); put(data.length, v < 10 ? 8 : 16); for (const b of data) put(b, 8);
  const C = cap(v, e) * 8; put(0, Math.min(4, C - bits.length)); while (bits.length % 8) bits.push(0); for (let p = 0xEC; bits.length < C; p ^= 0xEC ^ 0x11) put(p, 8);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(bits.slice(i, i + 8).reduce((a, b) => a << 1 | b, 0));
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (y >>> i & 1) * x; } return z & 255; };
  const el = QR_E[e][v - 1], nb = QR_B[e][v - 1], tot = raw(v) >> 3, short = nb - tot % nb, sl = Math.floor(tot / nb); const div = new Uint8Array(el); div[el - 1] = 1; { let r = 1; for (let i = 0; i < el; i++) { for (let j = 0; j < el; j++) { div[j] = mul(div[j], r); if (j + 1 < el) div[j] ^= div[j + 1]; } r = mul(r, 2); } }
  const blocks = []; for (let i = 0, k = 0; i < nb; i++) { const dat = cw.slice(k, k + sl - el + (i < short ? 0 : 1)); k += dat.length; const rem = new Uint8Array(el); for (const b of dat) { const f = b ^ rem[0]; rem.copyWithin(0, 1); rem[el - 1] = 0; for (let j = 0; j < el; j++) rem[j] ^= mul(div[j], f); } if (i < short) dat.push(-1); blocks.push(dat.concat([...rem])); }
  const seq = []; for (let i = 0; i < blocks[0].length; i++) for (const b of blocks) if (b[i] >= 0) seq.push(b[i]);
  const n = v * 4 + 17, m = new Uint8Array(n * n), fx_ = new Uint8Array(n * n), set = (x, y, d) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y * n + x] = d ? 1 : 0; fx_[y * n + x] = 1; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const q = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, q !== 2 && q !== 4); }
  if (v > 1) { const a = Math.floor(v / 7) + 2, st = v === 32 ? 26 : Math.ceil((n - 13) / (a * 2 - 2)) * 2, ps = [6]; for (let p = n - 7; ps.length < a; p -= st) ps.splice(1, 0, p);
    ps.forEach((x, i) => ps.forEach((y, j) => { if ((i === 0 && j === 0) || (i === 0 && j === a - 1) || (i === a - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
  const fmt = mk => { const d = (e === 'L' ? 1 : 0) << 3 | mk; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537; const b = (d << 10 | r) ^ 0x5412, g = i => b >>> i & 1;
    for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, g(i)); set(8, n - 8, 1); };
  fmt(0); if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1F25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, b >>> i & 1); set(c, a, b >>> i & 1); } }
  { let i = 0; for (let r = n - 1; r >= 1; r -= 2) { if (r === 6) r = 5; for (let w = 0; w < n; w++) for (let j = 0; j < 2; j++) { const x = r - j, up = (r + 1 & 2) === 0, y = up ? n - 1 - w : w; if (!fx_[y * n + x] && i < seq.length * 8) { m[y * n + x] = seq[i >>> 3] >>> (7 - (i & 7)) & 1; i++; } } } }
  const mask = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fx_[y * n + x]) { const q = [(x + y) % 2, y % 2, x % 3, (x + y) % 3, (Math.floor(x / 3) + Math.floor(y / 2)) % 2, x * y % 2 + x * y % 3, (x * y % 2 + x * y % 3) % 2, ((x + y) % 2 + x * y % 3) % 2][k]; if (q === 0) m[y * n + x] ^= 1; } };
  const score = () => { let s = 0, dark = 0; const line = g => { let run = 0, c = -1, h = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i <= n; i++) { const d = i < n ? g(i) : -2; if (d === c) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else { if (c >= 0) { h.shift(); h.push(run); if (c === 0) { const q = h[1]; if (q > 0 && h[2] === q && h[3] === q * 3 && h[4] === q && h[5] === q && (h[0] >= q * 4 || h[6] >= q * 4)) s += 40; } } run = 1; c = d; } } };
    for (let y = 0; y < n; y++) line(x => m[y * n + x]); for (let x = 0; x < n; x++) line(y => m[y * n + x]);
    for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = m[y * n + x]; if (c === m[y * n + x + 1] && c === m[(y + 1) * n + x] && c === m[(y + 1) * n + x + 1]) s += 3; }
    for (const d of m) dark += d; return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10; };
  let best = 0, bs = 1e9; for (let k = 0; k < 8; k++) { fmt(k); mask(k); const s = score(); if (s < bs) { bs = s; best = k; } mask(k); } fmt(best); mask(best);
  return {n, m, v, e};
}
