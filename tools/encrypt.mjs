// Encrypts files for the app.   LMM_PW='…' node tools/encrypt.mjs [g|x] in out [in out …]     or: … encrypt.mjs g INDIR OUTDIR (every file; .zst and .bin are packed already)
// A file whose content did not change keeps its encrypted copy, so the repo only grows by what is new. With folders, a copy without a source is removed when INDIR has its family (x.json for x-*.enc).
import fs from 'node:fs';
import path from 'node:path';
import { keys, encFile, decFile } from './keyring.mjs';
const [which, ...f] = process.argv.slice(2), K = await keys(), key = K[which]; if (!key || f.length < 2) { console.error("usage: LMM_PW='…' node tools/encrypt.mjs g|x in out …"); process.exit(1); }
let jobs = []; if (fs.statSync(f[0]).isDirectory()) { fs.mkdirSync(f[1], { recursive: true }); jobs = fs.readdirSync(f[0]).map(n => [path.join(f[0], n), path.join(f[1], n.replace(/\.\w+$/, '') + '.enc')]); const want = new Set(jobs.map(j => path.basename(j[1]))); for (const n of fs.readdirSync(f[1])) if (n.endsWith('.enc') && !want.has(n) && want.has(n.split(/[-.]/)[0] + '.enc')) { fs.unlinkSync(path.join(f[1], n)); console.log('removed', n); } } else for (let i = 0; i + 1 < f.length; i += 2) jobs.push([f[i], f[i + 1]]);
let same = 0, bytes = 0; for (const [a, b] of jobs) { const data = fs.readFileSync(a); if (fs.existsSync(b)) try { if (Buffer.compare(await decFile(key, fs.readFileSync(b)), data) === 0) { same++; continue; } } catch (e) {} const o = await encFile(key, data, /\.(zst|bin)$/.test(a)); fs.writeFileSync(b, o); bytes += o.length; if (jobs.length < 12) console.log(b, o.length); }
console.log(jobs.length - same, 'written,', same, 'unchanged,', Math.round(bytes / 1000), 'KB');
