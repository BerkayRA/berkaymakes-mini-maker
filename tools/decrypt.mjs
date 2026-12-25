// The reverse of encrypt.mjs; write the plain files outside this repo.   LMM_PW='…' node tools/decrypt.mjs [g|x] in out [in out …]
//   or a whole folder:  … decrypt.mjs g archive OUTDIR [letters]      (letters: only the files starting with one of them, and index)
import fs from 'node:fs';
import path from 'node:path';
import { keys, decFile } from './keyring.mjs';
const [which, ...f] = process.argv.slice(2), K = await keys(), key = K[which]; if (!key || f.length < 2) { console.error("usage: LMM_PW='…' node tools/decrypt.mjs g|x in out …"); process.exit(1); }
if (fs.statSync(f[0]).isDirectory()) {
  fs.mkdirSync(f[1], { recursive: true }); let n = 0;
  for (const e of fs.readdirSync(f[0]).filter(e => e.endsWith('.enc'))) { const b = e.slice(0, -4); if (f[2] && b !== 'index' && !f[2].includes(b.split('-')[0])) continue; const buf = fs.readFileSync(path.join(f[0], e)); fs.writeFileSync(path.join(f[1], b + (buf.subarray(0, 4).toString() === 'LMM1' ? '.json' : /-s\d+$/.test(b) ? '.zst' : '.bin')), await decFile(key, buf)); n++; }
  console.log(n, 'files');
} else for (let i = 0; i + 1 < f.length; i += 2) { fs.writeFileSync(f[i + 1], await decFile(key, fs.readFileSync(f[i]))); console.log(f[i + 1]); }
