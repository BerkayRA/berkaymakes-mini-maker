/* ---------- packing and unpacking: CRC, deflate, zip, gunzip (with a plain fallback for older browsers) ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u) { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function deflateRaw(u) {
  try { if (typeof CompressionStream === 'undefined') return null;
    return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); }
  catch (e) { return null; }
}
/* raw inflate, used where DecompressionStream is missing (Safari before 16.4) */
function inflateRaw(src) {
  let out = new Uint8Array(Math.max(1 << 16, src.length * 4)), op = 0, ip = 0, bb = 0, bn = 0;
  const need = n => { if (op + n > out.length) { const o = new Uint8Array(Math.max(out.length * 2, op + n)); o.set(out); out = o; } };
  const bits = n => { while (bn < n) { if (ip > src.length + 4) throw new Error('bad data'); bb |= src[ip++] << bn; bn += 8; } const v = bb & ((1 << n) - 1); bb >>>= n; bn -= n; return v; };
  const build = lens => { const cnt = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(lens.length);
    for (const l of lens) cnt[l]++; cnt[0] = 0; for (let i = 1; i < 16; i++) off[i] = off[i - 1] + cnt[i - 1];
    for (let i = 0; i < lens.length; i++) if (lens[i]) sym[off[lens[i]]++] = i; return {cnt, sym}; };
  const dec = h => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = h.cnt[l]; if (code - c < first) return h.sym[idx + code - first]; idx += c; first = (first + c) << 1; code <<= 1; } throw new Error('bad data'); };
  const LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LX = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DX = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  let last = 0, fixL = null, fixD = null;
  while (!last) { last = bits(1); const t = bits(2);
    if (t === 3) throw new Error('bad data'); if (t === 0) { bb = 0; bn = 0; const n = src[ip] | src[ip + 1] << 8; ip += 4; if (ip + n > src.length) throw new Error('bad data'); need(n); out.set(src.subarray(ip, ip + n), op); op += n; ip += n; continue; }
    let hl, hd;
    if (t === 1) { if (!fixL) { const l = new Uint8Array(288); l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288); fixL = build(l); fixD = build(new Uint8Array(30).fill(5)); } hl = fixL; hd = fixD; }
    else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, ord = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15], cl = new Uint8Array(19);
      for (let i = 0; i < nc; i++) cl[ord[i]] = bits(3); const hc = build(cl), lens = new Uint8Array(nl + nd);
      for (let i = 0; i < nl + nd;) { const s = dec(hc); if (s < 16) lens[i++] = s; else { const p = s === 16 ? lens[i - 1] : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) lens[i++] = p; } }
      hl = build(lens.subarray(0, nl)); hd = build(lens.subarray(nl)); }
    for (;;) { const s = dec(hl); if (s < 256) { if (op >= out.length) need(1); out[op++] = s; continue; } if (s === 256) break;
      const L = LB[s - 257] + bits(LX[s - 257]), ds = dec(hd), D = DB[ds] + bits(DX[ds]); need(L); for (let k = 0; k < L; k++, op++) out[op] = out[op - D]; } }
  return out.subarray(0, op);
}
async function gunzip(u) {
  if (typeof DecompressionStream !== 'undefined') return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  let p = 10; const f = u[3]; if (f & 4) p += 2 + (u[p] | u[p + 1] << 8); if (f & 8) while (u[p++]); if (f & 16) while (u[p++]); if (f & 2) p += 2;
  return inflateRaw(u.subarray(p));
}
async function gzip(u) {
  const z = await deflateRaw(u); if (!z) return null; const o = new Uint8Array(18 + z.length); o.set([31, 139, 8, 0, 0, 0, 0, 0, 0, 255]); o.set(z, 10); u32(o, 10 + z.length, crc32(u)); u32(o, 14 + z.length, u.length); return o;
}
const u16 = (a, o, v) => { a[o] = v & 255; a[o + 1] = (v >>> 8) & 255; };
const u32 = (a, o, v) => { a[o] = v & 255; a[o + 1] = (v >>> 8) & 255; a[o + 2] = (v >>> 16) & 255; a[o + 3] = (v >>> 24) & 255; };
async function zipParts(files, start) {          // local entries and central records, local offsets counted from start
  const te = new TextEncoder(), locals = [], centrals = []; let off = start;
  for (const f of files) {
    const data = typeof f.data === 'string' ? te.encode(f.data) : f.data, name = te.encode(f.name), crc = crc32(data);
    let comp = f.store ? null : await deflateRaw(data), method = 8; if (!comp || comp.length >= data.length) { comp = data; method = 0; }
    const L = new Uint8Array(30 + name.length); u32(L, 0, 0x04034b50); u16(L, 4, 20); u16(L, 6, 0x0800); u16(L, 8, method); u16(L, 12, 0x21);
    u32(L, 14, crc); u32(L, 18, comp.length); u32(L, 22, data.length); u16(L, 26, name.length); L.set(name, 30);
    const C = new Uint8Array(46 + name.length); u32(C, 0, 0x02014b50); u16(C, 4, 20); u16(C, 6, 20); u16(C, 8, 0x0800); u16(C, 10, method); u16(C, 14, 0x21);
    u32(C, 16, crc); u32(C, 20, comp.length); u32(C, 24, data.length); u16(C, 28, name.length); u32(C, 42, off); C.set(name, 46);
    locals.push(L, comp); centrals.push(C); off += L.length + comp.length;
  }
  return {locals, centrals, end:off, cd:centrals.reduce((s, c) => s + c.length, 0)};
}
function zipEnd(n, cdSize, cdOff) { const E = new Uint8Array(22); u32(E, 0, 0x06054b50); u16(E, 8, n); u16(E, 10, n); u32(E, 12, cdSize); u32(E, 16, cdOff); return E; }
async function zipNew(files) { const z = await zipParts(files, 0); return new Blob([...z.locals, ...z.centrals, zipEnd(files.length, z.cd, z.end)], {type:'application/zip'}); }
async function zipAdd(zip, files) {              // append entries to a finished zip without unpacking it
  const u = new Uint8Array(await zip.arrayBuffer()); let e = -1;
  for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (u[i] === 0x50 && u[i + 1] === 0x4b && u[i + 2] === 5 && u[i + 3] === 6) { e = i; break; }
  if (e < 0) throw new Error('not a zip');
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), n = dv.getUint16(e + 10, true), cdSize = dv.getUint32(e + 12, true), cdOff = dv.getUint32(e + 16, true);
  if (n === 0xFFFF || cdOff === 0xFFFFFFFF || cdOff + cdSize > e) throw new Error('unsupported zip');
  const z = await zipParts(files, cdOff);
  return new Blob([u.subarray(0, cdOff), ...z.locals, u.subarray(cdOff, cdOff + cdSize), ...z.centrals, zipEnd(n + files.length, cdSize + z.cd, z.end)], {type:'application/zip'});
}
