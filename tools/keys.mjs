// Makes or updates src/keyring.json. Nothing here prints or writes a password in the clear.
//   LMM_PW='…' LMM_XPW='…' node tools/keys.mjs        the first key never changes (its files stay valid); a new LMM_XPW changes only the second password
//   LMM_PW='…' node tools/keys.mjs slots 48           tops up the ready-made customer keys to 48
//   LMM_PW='…' node tools/keys.mjs end 3 7            customers 3 and 7 are out: a new key for print.enc, wrapped again for everybody else
// g    a known text under the first password          gx   the second key under the first password
// x    the second key under the second password       f    the key of print.enc under the second key
// c    one box per customer: the key of print.enc under his own password; g = that password, readable with the first one
import fs from 'node:fs';
import { RING, derive, seal, open, raw, rand, b64, encFile, decFile } from './keyring.mjs';
const { LMM_PW, LMM_XPW } = process.env, [cmd, ...arg] = process.argv.slice(2), PRINT = new URL('../print.enc', import.meta.url), ABC = '23456789ABCDEFGHJKMNPQRSTVWXYZ'; if (!LMM_PW || (!cmd && !LMM_XPW)) { console.error('set LMM_PW' + (cmd ? '' : ' and LMM_XPW')); process.exit(1); }
let R; if (fs.existsSync(RING)) R = JSON.parse(fs.readFileSync(RING, 'utf8')); else { const m = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/const LOCK = (\{[^}]+\});/); R = { g: JSON.parse(m[1]) }; }
const g = await derive(LMM_PW, R.g.s, R.g.i); if (new TextDecoder().decode(await open(g, R.g)) !== 'berkaymakes-ok') { console.error('wrong first password'); process.exit(1); }
const x = R.gx ? await open(g, R.gx) : rand(32), xk = await raw(x), txt = new TextEncoder(); if (!R.gx) R.gx = await seal(g, x);
if (!cmd) { const s = b64(rand(16)), i = 600000; R.x = { s, i, ...(await seal(await derive(LMM_XPW, s, i), x)) }; }
else {
  const old = R.f ? await open(xk, R.f) : x, key = async f => { if (fs.existsSync(PRINT)) fs.writeFileSync(PRINT, await encFile(await raw(f), await decFile(await raw(old), fs.readFileSync(PRINT)))); R.f = await seal(xk, f); };
  const word = () => { let w = ''; while (w.length < 12) { const b = rand(1)[0]; if (b < 240) w += ABC[b % 30]; } return w; }, box = async (n, w, f) => ({ n, ...(await seal(await derive(w, R.c.s, R.c.i), f)), g: await seal(g, txt.encode(w)) });
  let f = old; if (!R.f) await key(f = rand(32)); if (!R.c) R.c = { s: b64(rand(16)), i: 600000, last: 0, l: [] };
  if (cmd === 'end') { const out = arg.map(Number), have = R.c.l.filter(q => out.includes(q.n)).map(q => q.n); if (!have.length) { console.error('no such customer'); process.exit(1); } await key(f = rand(32)); const keep = []; for (const q of R.c.l) if (!out.includes(q.n)) keep.push(await box(q.n, new TextDecoder().decode(await open(g, q.g)), f)); R.c.l = keep; console.log('ended', have.join(', ') + ';', keep.length, 'left'); }
  else if (cmd === 'slots') { const want = Math.max(1, Math.min(200, +arg[0] || 48)); while (R.c.l.length < want) R.c.l.push(await box(++R.c.last, word(), f)); console.log(R.c.l.length, 'customer keys'); }
  else { console.error('slots N or end N N …'); process.exit(1); }
}
fs.writeFileSync(RING, JSON.stringify(R)); console.log('keyring written');
