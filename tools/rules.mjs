// Makes src/rules/monsters.json, the numbers of the monsters for the Cards tool:   node tools/rules.mjs MONSTERS-2014.json MONSTERS-2024.json SPELLS-2024.json
// The files are 5e-SRD-Monsters.json (src/2014/en and src/2024/en) and 5e-SRD-Spells.json (src/2024/en) of https://github.com/5e-bits/5e-database; src/rules/README.md has the licences.
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(new URL('..', import.meta.url).pathname), [a, b, c] = process.argv.slice(2); if (!c) { console.error('usage: node tools/rules.mjs MONSTERS-2014.json MONSTERS-2024.json SPELLS-2024.json'); process.exit(1); }
const slug = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), cap = s => s[0].toUpperCase() + s.slice(1), sign = n => (n < 0 ? '−' : '+') + Math.abs(n);
/* places where the files differ from the printed rules (checked against two other copies of them) */
const FIX = { '14': { azer: { ac: 17, note: 'natural armor, shield' }, lizardfolk: { ac: 15, note: 'natural armor, shield' }, basilisk: { ac: 15 }, 'cult-fanatic': { dice: '6d8+6' }, 'giant-wasp': { speed: { walk: '10 ft.', fly: '50 ft.' } } }, '24': {} };
/* a text that the files cut off after its first sentence */
const WEAK = stake => "The vampire has these weaknesses:\nForbiddance: The vampire can't enter a residence without an invitation from an occupant.\nRunning Water: The vampire takes 20 Acid damage if it ends its turn in running water.\nStake to the Heart: " + stake + "\nSunlight: The vampire takes 20 Radiant damage if it starts its turn in sunlight. While in sunlight, it has Disadvantage on attack rolls and ability checks.";
const TEXT = { 'Vampire Weakness': m => WEAK(m.index === 'vampire-spawn' ? "The vampire is destroyed if a weapon that deals Piercing damage is driven into the vampire's heart while the vampire has the Incapacitated condition." : "If a weapon that deals Piercing damage is driven into the vampire's heart while the vampire has the Incapacitated condition in its resting place, the vampire has the Paralyzed condition until the weapon is removed.") };
const ABI = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
function acNote(m, ed) { if (ed === '24') return ''; const q = m.armor_class[0]; if (q.type === 'natural') return 'natural armor'; if (q.armor) return q.armor.map(x => x.name.toLowerCase()).join(', '); if (q.desc) return q.desc.toLowerCase(); const more = m.armor_class[1]; if (more && more.spell) return `${more.value} with ${more.spell.name.toLowerCase()}`; return ''; }
const speed = s => { const l = ['walk', 'burrow', 'climb', 'fly', 'swim'].filter(k => s[k]).map(k => (k === 'walk' ? '' : k + ' ') + s[k].replace(/\s*ft\.?.*$/, '') + ' ft.' + (k === 'fly' && s.hover ? ' (hover)' : '')); return l.join(', '); };
const dice = s => s.replace(/\s+/g, '').replace(/(\d)([+-])(\d)/, (_, x, y, z) => `${x} ${y === '-' ? '−' : '+'} ${z}`);
const clean = s => String(s || '').replace(/’/g, "'").replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{2,}/g, '\n').replace(/\*/g, '').replace(/ +([.,;])/g, '$1').replace(/\.\./g, '.').replace(/\ban 90-foot/g, 'a 90-foot').replace(/must make on a DC/g, 'must make a DC').replace(/(\d)-footwide/g, '$1-foot-wide').trim();
const stop = s => s && !/[.!?:)]$/.test(s) && !/(^|\n)[^\n]*\d\/day[^\n]*$/i.test(s) ? s + '.' : s;
const use = x => { const u = x.usage; if (!u || /\(/.test(x.name)) return ''; if (u.type === 'recharge on roll') return u.min_value === 6 ? ' (Recharge 6)' : ` (Recharge ${u.min_value}–6)`; if (u.type === 'per day') return ` (${u.times}/Day${u.times_in_lair ? `, or ${u.times_in_lair}/Day in lair` : ''})`; if (u.type === 'recharge after rest') return ' (Recharges after a Short or Long Rest)'; return ''; };
const LEVEL = Object.fromEntries(JSON.parse(fs.readFileSync(c, 'utf8')).map(s => [s.index, s.level])), each = (n, l) => n === 'at will' ? 'At Will' : `${n}/Day${l.length > 1 ? ' Each' : ''}`;
function spells(x) {             // the newer file keeps the lists of spells apart from the text
  const by = new Map(); for (const s of x.spellcasting.spells) { const u = !s.usage || s.usage.type === 'at will' ? 'at will' : s.usage.times, more = [s.level > LEVEL[s.index] ? `level ${s.level} version` : '', clean(s.notes)].filter(Boolean).join('; '); if (!by.has(u)) by.set(u, []); by.get(u).push(s.name.replace(/’/g, "'") + (more ? ` (${more})` : '')); }
  return [...by].sort((p, q) => (p[0] === 'at will' ? -9 : -p[0]) - (q[0] === 'at will' ? -9 : -q[0])).map(([u, l]) => `${each(u, l)}: ${l.join(', ')}`).join('\n');
}
const list = (l, m) => (l || []).map(x => { let t = (TEXT[x.name] && TEXT[x.name](m)) || clean(x.desc); if (t.endsWith(':') && x.spellcasting) t += '\n' + spells(x); else if (t.endsWith(':')) t = t.slice(0, -1) + '.'; return [clean(x.name) + use(x), stop(t)]; }).filter(x => x[0]);
const prof = (m, w) => m.proficiencies.filter(p => p.proficiency.name.startsWith(w)).map(p => { const n = p.proficiency.name.split(': ')[1]; return (w === 'Skill' ? n : cap(n.toLowerCase())) + ' ' + sign(p.value); }).join(', ');
function one(m, ed) {
  const f = FIX[ed][m.index] || {}, sen = Object.entries(m.senses).filter(([k]) => k !== 'passive_perception').map(([k, v]) => k + ' ' + v), size = Array.isArray(m.size) ? m.size[0] : m.size;
  const r = [m.name.replace(/’/g, "'"), m.index === slug(m.name) ? 0 : m.index, /medium/i.test(size) ? 'M' : size[0], m.type.toLowerCase() + (m.subtype ? ` (${m.subtype})` : ''), m.alignment, f.ac || m.armor_class[0].value, f.note || acNote(m, ed), m.hit_points, dice(f.dice || m.hit_points_roll), speed(f.speed || m.speed), ABI.map(k => m[k]), prof(m, 'Saving Throw'), prof(m, 'Skill'),
    ...['damage_vulnerabilities', 'damage_resistances', 'damage_immunities'].map(k => m[k].map(clean).join(m[k].some(x => /,/.test(x)) ? '; ' : ', ')), m.condition_immunities.map(c => c.name.toLowerCase()).join(', '), [...sen, `passive Perception ${m.senses.passive_perception}`].join(', '), m.languages || '', m.challenge_rating, m.xp,
    ...['special_abilities', 'actions', 'bonus_actions', 'reactions', 'legendary_actions'].map(k => list(m[k], m))];
  while (Array.isArray(r[r.length - 1]) && !r[r.length - 1].length) r.pop(); return r;
}
const read = (f, ed) => JSON.parse(fs.readFileSync(f, 'utf8')).map(m => one(m, ed)).sort((x, y) => x[0] < y[0] ? -1 : 1), out = { 14: read(a, '14'), 24: read(b, '24') };
fs.mkdirSync(path.join(ROOT, 'src/rules'), { recursive: true }); const o = path.join(ROOT, 'src/rules/monsters.json');
fs.writeFileSync(o, '{"14":[\n' + out[14].map(x => JSON.stringify(x)).join(',\n') + '\n],"24":[\n' + out[24].map(x => JSON.stringify(x)).join(',\n') + '\n]}\n'); console.log(o, out[14].length, out[24].length, (fs.statSync(o).size / 1024).toFixed(0) + ' KB');
