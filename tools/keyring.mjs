// Shared by the build tools: opens src/keyring.json with the passwords from the environment.
//   LMM_PW   the first password (also opens the second key)      LMM_XPW   the second one
// Passwords are only ever read from the environment; nothing here writes them anywhere.
import { webcrypto as wc } from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';
export const b64 = u => Buffer.from(u).toString('base64'), un = s => new Uint8Array(Buffer.from(s, 'base64'));
export const RING = new URL('../src/keyring.json', import.meta.url);
export const rand = n => wc.getRandomValues(new Uint8Array(n));
export async function derive(pw, s, i) {
  const base = await wc.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return wc.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un(s), iterations: i }, base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}
export const seal = async (key, data) => { const v = rand(12); return { v: b64(v), c: b64(new Uint8Array(await wc.subtle.encrypt({ name: 'AES-GCM', iv: v }, key, data))) }; };
export const open = async (key, box) => new Uint8Array(await wc.subtle.decrypt({ name: 'AES-GCM', iv: un(box.v) }, key, un(box.c)));
export const raw = u => wc.subtle.importKey('raw', u, 'AES-GCM', true, ['encrypt', 'decrypt']);
export async function keys() {
  const R = JSON.parse(fs.readFileSync(RING, 'utf8')), out = { R };
  if (process.env.LMM_PW) { const g = await derive(process.env.LMM_PW, R.g.s, R.g.i); if (new TextDecoder().decode(await open(g, R.g)) !== 'berkaymakes-ok') throw new Error('wrong password'); out.g = g; if (R.gx) out.p = await raw(await open(g, R.gx)); }
  if (!out.p && process.env.LMM_XPW && R.x) out.p = await raw(await open(await derive(process.env.LMM_XPW, R.x.s, R.x.i), R.x));
  if (out.p) out.x = R.f ? await raw(await open(out.p, R.f)) : out.p;      // the key of the file itself: f holds it for the two passwords, c for each customer
  if (out.g && R.w) out.w = await raw(await open(out.g, R.w));      // own words under a base: opened by the first password, and by the customers of the second list
  return out;
}
// file format: "LMM1", 12-byte iv, AES-GCM over gzip; "LMM2" is the same without the gzip, for data that is packed already
export async function encFile(key, data, packed = false) { const iv = rand(12), ct = new Uint8Array(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, packed ? data : zlib.gzipSync(data, { level: 9 }))); return Buffer.concat([Buffer.from(packed ? 'LMM2' : 'LMM1'), Buffer.from(iv), Buffer.from(ct)]); }
export async function decFile(key, buf) { const kind = buf.subarray(0, 4).toString(); if (kind !== 'LMM1' && kind !== 'LMM2') throw new Error('bad file'); const raw = Buffer.from(await wc.subtle.decrypt({ name: 'AES-GCM', iv: buf.subarray(4, 16) }, key, buf.subarray(16))); return kind === 'LMM2' ? raw : zlib.gunzipSync(raw); }
