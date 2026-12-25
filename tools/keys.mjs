// Makes or updates src/keyring.json.   LMM_PW='…' LMM_XPW='…' node tools/keys.mjs
// The first key never changes here (its files stay valid). Giving a new LMM_XPW changes only the second password.
import fs from 'node:fs';
import { RING, derive, seal, open, raw, rand, b64 } from './keyring.mjs';
const { LMM_PW, LMM_XPW } = process.env; if (!LMM_PW || !LMM_XPW) { console.error('set LMM_PW and LMM_XPW'); process.exit(1); }
let R; if (fs.existsSync(RING)) R = JSON.parse(fs.readFileSync(RING, 'utf8')); else { const m = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/const LOCK = (\{[^}]+\});/); R = { g: JSON.parse(m[1]) }; }
const g = await derive(LMM_PW, R.g.s, R.g.i); if (new TextDecoder().decode(await open(g, R.g)) !== 'berkaymakes-ok') { console.error('wrong first password'); process.exit(1); }
const x = R.gx ? await open(g, R.gx) : rand(32); if (!R.gx) R.gx = await seal(g, x);
const s = b64(rand(16)), i = 600000; R.x = { s, i, ...(await seal(await derive(LMM_XPW, s, i), x)) };
fs.writeFileSync(RING, JSON.stringify(R)); console.log('keyring written');
