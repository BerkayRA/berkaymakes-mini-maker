// The reverse of encrypt.mjs; write the plain files outside this repo.   LMM_PW='…' node tools/decrypt.mjs [g|x] in out [in out …]
import fs from 'node:fs';
import { keys, decFile } from './keyring.mjs';
const [which, ...f] = process.argv.slice(2), K = await keys(), key = K[which]; if (!key || f.length < 2) { console.error("usage: LMM_PW='…' node tools/decrypt.mjs g|x in out …"); process.exit(1); }
for (let i = 0; i + 1 < f.length; i += 2) { fs.writeFileSync(f[i + 1], await decFile(key, fs.readFileSync(f[i]))); console.log(f[i + 1]); }
