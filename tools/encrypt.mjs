// Encrypts files for the app.   LMM_PW='…' node tools/encrypt.mjs [g|x] in out [in out …]
import fs from 'node:fs';
import { keys, encFile } from './keyring.mjs';
const [which, ...f] = process.argv.slice(2), K = await keys(), key = K[which]; if (!key || f.length < 2) { console.error("usage: LMM_PW='…' node tools/encrypt.mjs g|x in out …"); process.exit(1); }
for (let i = 0; i + 1 < f.length; i += 2) { const o = await encFile(key, fs.readFileSync(f[i])); fs.writeFileSync(f[i + 1], o); console.log(f[i + 1], o.length); }
