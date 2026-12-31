/* ================= what the monster leaves behind: the words of the pieces and how they join the treasure's ways of printing =================
   n name, t kind [English, Turkish], r how rare (0 common to 3 very rare), from: the kinds of creatures that leave it, g group on the shelf */
const REM_OF = {
  claw:['Claw of something large', ['Claw', 'Pençe'], 0, 'beast monstrosity dragon fiend', 'hard'],
  fang:['Fang with a last drop', ['Fang', 'Diş'], 1, 'beast monstrosity undead', 'hard'],
  horn:['Horn of a stubborn one', ['Horn', 'Boynuz'], 0, 'beast fiend monstrosity', 'hard'],
  twist:['Horn that was given', ['Horn', 'Boynuz'], 2, 'celestial fey', 'hard'],
  antler:['Antler, shed in spring', ['Antler', 'Geyik boynuzu'], 0, 'beast fey plant', 'hard'],
  beak:['Beak that still snaps', ['Beak', 'Gaga'], 1, 'monstrosity beast', 'hard'],
  foot:['Foot of the big bird', ['Foot', 'Ayak'], 0, 'beast monstrosity', 'hard'],
  scale:['Scale of a red dragon', ['Scale', 'Pul'], 2, 'dragon', 'skin'],
  feather:['Feather of a griffon', ['Feather', 'Tüy'], 1, 'monstrosity beast celestial', 'skin'],
  plume:['Feather that does not burn out', ['Feather', 'Tüy'], 3, 'elemental celestial', 'skin'],
  shell:['Shell of an old turtle', ['Shell', 'Kabuk'], 1, 'beast dragon', 'skin'],
  snail:['House of a giant snail', ['Shell', 'Kabuk'], 0, 'beast', 'skin'],
  fin:['Fin from deep water', ['Fin', 'Yüzgeç'], 1, 'beast monstrosity elemental', 'skin'],
  wing:['Wing of something small', ['Wing', 'Kanat'], 1, 'dragon fiend beast', 'skin'],
  hide:['Hide, rolled and tied', ['Hide', 'Post'], 0, 'beast monstrosity', 'skin'],
  skull:['Skull with both horns', ['Skull', 'Kafatası'], 1, 'beast fiend monstrosity', 'bone'],
  imp:['Skull of a small troublemaker', ['Skull', 'Kafatası'], 0, 'humanoid fiend undead', 'bone'],
  bone:['Bone with bite marks', ['Bone', 'Kemik'], 0, 'undead beast giant', 'bone'],
  jaw:['Jaw from the deep', ['Jaw', 'Çene'], 1, 'beast monstrosity', 'bone'],
  hand:['Hand that still waves', ['Bones', 'Kemik'], 1, 'undead', 'bone'],
  eye:['Eye that looks back', ['Eye', 'Göz'], 2, 'aberration giant monstrosity', 'bone'],
  heart:['Heart of a gargoyle', ['Heart', 'Kalp'], 2, 'elemental construct', 'bone'],
  tongue:['Tongue of the chest', ['Tongue', 'Dil'], 1, 'monstrosity', 'bone'],
  arm:['Arm with suckers', ['Arm', 'Kol'], 1, 'aberration beast monstrosity', 'bone'],
  hatch:['It has hatched', ['Egg', 'Yumurta'], 3, 'dragon beast', 'nest'],
  nest:['Nest with three eggs', ['Nest', 'Yuva'], 1, 'beast monstrosity dragon', 'nest'],
  silk:['Ball of spider silk', ['Silk', 'İpek'], 0, 'beast monstrosity', 'nest'],
  comb:['Comb of the giant bees', ['Honey', 'Bal'], 0, 'beast fey plant', 'nest'],
  pearl:['Pearl of the deep', ['Pearl', 'İnci'], 2, 'beast elemental fey', 'nest'],
  acorn:['Acorn of a walking tree', ['Seed', 'Tohum'], 2, 'plant fey', 'nest'],
  eyes:['Jar of eyes', ['Jar', 'Kavanoz'], 1, 'aberration undead fiend', 'jar'],
  venom:['Venom, milked by hand', ['Bottle', 'Şişe'], 1, 'beast monstrosity dragon', 'jar'],
  slime:['Slime in a jar', ['Jar', 'Kavanoz'], 0, 'ooze', 'jar'],
  ghost:['Sigh of a ghost', ['Bottle', 'Şişe'], 2, 'undead', 'jar'],
  shroom:['Cap that talks', ['Mushroom', 'Mantar'], 0, 'plant', 'wild'],
  snap:['Flower that bites', ['Flower', 'Çiçek'], 1, 'plant fey', 'wild'],
  root:['Root with a face', ['Root', 'Kök'], 2, 'plant', 'wild'],
  ember:['Ember that stays warm', ['Ember', 'Kor'], 1, 'elemental dragon fiend', 'wild'],
  ice:['Breath, frozen', ['Ice', 'Buz'], 1, 'elemental dragon giant', 'wild'],
  rune:['Stone from a golem’s chest', ['Stone', 'Taş'], 2, 'construct', 'wild'],
  gear:['Gear of a brass guard', ['Gear', 'Çark'], 0, 'construct', 'wild'],
  collar:['Collar with a name', ['Collar', 'Tasma'], 0, 'beast monstrosity fiend', 'kept'],
  boot:['Boot of the one before you', ['Boot', 'Çizme'], 0, 'giant monstrosity ooze aberration', 'kept'],
  print:['Footprint in stone', ['Track', 'Ayak izi'], 0, 'giant dragon beast', 'kept'],
  supper:['Its supper', ['Supper', 'Akşam yemeği'], 0, 'giant beast humanoid', 'kept'],
  rabbit:['Stuffed rabbit, much loved', ['Keepsake', 'Hatıra'], 2, 'giant humanoid monstrosity fiend', 'kept'],
  teeth:['Necklace of teeth', ['Necklace', 'Kolye'], 0, 'humanoid giant', 'kept'],
  mask:['Mask of leaves', ['Mask', 'Maske'], 1, 'fey plant humanoid', 'kept']
};
const REM_KEYS = Object.keys(REM_OF), REM_LIE = new Set('claw fang horn antler beak foot scale feather plume snail fin wing hide skull bone jaw hand heart tongue arm comb snap root rune gear print supper teeth mask'.split(' ')), REM_G = [['hard', 'Claws and horns'], ['skin', 'Skins and scales'], ['bone', 'Bones and insides'], ['nest', 'Nests and eggs'], ['jar', 'In jars'], ['wild', 'Plants, fire, stone'], ['kept', 'What it kept']];
/* with the fewest colours, eyes and marks take the colour beside them; they stay in relief where they are cut in */
const REM_SAME = {beak:{k:'a'}, scale:{c:'a'}, snail:{b:'a', w:'a'}, hide:{b:'a'}, skull:{k:'a'}, imp:{k:'a', w:'a'}, feather:{n:'a'}, plume:{o:'r'}, eye:{r:'a'}, tongue:{y:'n'}, hatch:{e:'a', y:'a'}, comb:{f:'a'}, acorn:{k:'a'}, venom:{u:'w'}, slime:{u:'h'}, shroom:{k:'w'}, shell:{c:'a'}, root:{k:'n'}, ember:{o:'r'}, ice:{u:'a'}, gear:{n:'y'}, boot:{b:'n', y:'n'}, supper:{k:'n', q:'n'}, rabbit:{k:'a', q:'a'}, teeth:{r:'n'}, mask:{h:'g', k:'g'}};
const REM_UNIT = 1.8, REM_STEP = 0.6, remNets = new Map();
/* the smooth bodies of a piece in mm, kept for a while: they take a moment */
function remNet(k) { let r = remNets.get(k); if (!r) { r = freNet(REM[k](), REM_UNIT, REM_STEP); if (remNets.size > 23) remNets.delete(remNets.keys().next().value); remNets.set(k, r); } return r; }
/* the cubes: what lies while it prints is turned up here, as it is looked at. At least two cubes deep, and nothing loose */
function remCube(k) {
  const S_ = REM[k](), g = freCubes(S_.cc ? Object.assign({}, S_, {c:S_.cc}) : S_), {W, D, H, L} = g, at = (x, y, z) => (z * D + y) * W + x; if (REM_LIE.has(k)) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) if (L[at(x, y, 0)] !== '.' && L[at(x, y, 1)] === '.') L[at(x, y, 1)] = L[at(x, y, 0)];
  const id = new Int32Array(L.length), size = [0]; for (let s = 0; s < L.length; s++) { if (L[s] === '.' || id[s]) continue; const l = [s], n = size.length; id[s] = n; for (const i of l) { const x = i % W, y = Math.floor(i / W) % D, z = Math.floor(i / (W * D)); for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + a, Y = y + b, Z = z + c; if (X < 0 || Y < 0 || Z < 0 || X >= W || Y >= D || Z >= H) continue; const j = at(X, Y, Z); if (L[j] !== '.' && !id[j]) { id[j] = n; l.push(j); } } } size.push(l.length); } const big = size.indexOf(Math.max(...size)); for (let i = 0; i < L.length; i++) if (id[i] !== big) L[i] = '.';
  /* no cube hangs in the air: what has nothing below it or beside that gets a cube one step closer to the rest */
  for (let z = H - 1; z > 0; z--) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const v = L[at(x, y, z)]; if (v === '.') continue; let held = false, best = 1e9, to = null; for (let Y = 0; Y < D && !held; Y++) for (let X = 0; X < W; X++) { if (L[at(X, Y, z - 1)] === '.') continue; const dx = X - x, dy = Y - y, q = dx * dx + dy * dy; if (Math.abs(dx) < 2 && Math.abs(dy) < 2) { held = true; break; } if (q < best) { best = q; to = [Math.sign(dx), Math.sign(dy)]; } } if (!held) L[at(x + (to ? to[0] : 0), y + (to ? to[1] : 0), z - 1)] = v; }
  /* without the empty layers around it */
  const lo = [W, D, H], hi = [-1, -1, -1]; for (let i = 0; i < L.length; i++) if (L[i] !== '.') [i % W, Math.floor(i / W) % D, Math.floor(i / (W * D))].forEach((v, j) => { lo[j] = Math.min(lo[j], v); hi[j] = Math.max(hi[j], v); }); const w = hi[0] - lo[0] + 1, d = hi[1] - lo[1] + 1, h = hi[2] - lo[2] + 1; if (!REM_LIE.has(k)) { const o = Array(w * d * h); for (let z = 0; z < h; z++) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) o[(z * d + y) * w + x] = L[at(x + lo[0], y + lo[1], z + lo[2])]; return {W:w, D:d, H:h, L:o}; }
  const o = Array(w * d * h); for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[(z * h + y) * w + x] = L[at(x + lo[0], z + lo[1], hi[2] - y)]; return {W:w, D:h, H:d, L:o};
}
/* the pieces take part in the ways of the treasure (06zzm-loot.js) under m_ and their name */
for (const k of REM_KEYS) { const [n, t, r, from, g] = REM_OF[k], m = 'm_' + k, u = REM_ART[k].u; LT[m] = {n, x:u[0] + u[0].toUpperCase() + '1', t, r, from:from.split(' '), g}; LT_ART[m] = REM_ART[k]; LT_CUBE[m] = () => remCube(k); LT_ROUND[m] = add => { for (const [c, b] of remNet(k)) add(c, b); }; if (REM_LIE.has(k)) LT_POSE[m] = 'back'; }
/* the drawing with a ground line for its base: the line takes the first row from below that has at least four pixels above it, what hangs lower goes. It lies under the middle of the piece and reaches what stands on it. rows -> [front, back] */
function remGround(k) {
  const A = REM_ART[k], W = A.a[0].length, H = A.a.length, on = r => [...A.a[r]].reduce((l, v, x) => v === '.' ? l : l.concat(x), []), flat = (() => { const l = on(H - 1); return l.length >= 8 && l[l.length - 1] - l[0] + 1 === l.length; })(); if (flat) return [A.a, A.z];
  let g = H - 1; while (g > H - 5 && on(g - 1).length < 4) g--; let sum = 0, n = 0; for (let r = 0; r < g; r++) for (const x of on(r)) { sum += x; n++; } const mid = sum / n, feet = on(g - 1), w = Math.max(9, Math.min(14, Math.round(W * 0.52))); let a = Math.min(Math.round(mid - (w - 1) / 2), feet[0]), b = Math.max(a + w - 1, feet[feet.length - 1]); if (b - a > 19) { if (mid - a > b - mid) a = b - 19; else b = a + 19; }
  const l = Math.max(0, -a), r = Math.max(0, b - W + 1), pad = (s, p, q) => '.'.repeat(p) + s + '.'.repeat(q), line = (p, q) => '.'.repeat(p) + 'k'.repeat(b - a + 1) + '.'.repeat(q); return [[...A.a.slice(0, g).map(s => pad(s, l, r)), line(a + l, W + r - b - 1)], [...A.z.slice(0, g).map(s => pad(s, r, l)), line(W + r - b - 1, a + l)]];
}
/* a piece in one of its ways. o: {how: mini, flat, cube, round or board, size 0 to 2, few, col}. Every pixel of a mini is one millimetre, whatever its height */
const REM_PX = 1;
function remMini(k, o = {}) { const m = 'm_' + k, [fa, ba] = remGround(k), W = fa[0].length, H = fa.length, cols = ltCols(m, o), pal = [], no = {}, side = rows => Uint8Array.from(rows.flatMap(r => [...r]), v => { if (v === '.') return 0; const h = cols[v].toLowerCase(); if (!no[h]) no[h] = pal.push(h); return no[h]; }); side(['k']); const f = side(fa), b = side(ba), t = Date.now(); return {id:null, name:T(LT[m].n), W, H, cls:'small', pal, f, b, s:{size:'small', hMed:r02(H * REM_PX / SIZES.small.f)}, t, u:t}; }
const remDoc = (k, o = {}) => o.how === 'mini' ? remMini(k, o) : o.how === 'board' ? remBoard(k, o) : ltDoc('m_' + k, Object.assign({}, o, {same:o.few ? REM_SAME[k] : null}));
/* ---- a board for the wall: the drawing on a wooden shield, with a plate for the name of the beast and the day ---- */
const REM_SHAPE = {shield:'Shield', oval:'Oval', plank:'Planks'}, REM_WOOD = {oak:['Oak', '#b98350', '#7a4a2a'], dark:['Dark wood', '#7a4a2a', '#4a2f1a'], ash:['Ash', '#ecd9ac', '#b98350']};
function remBoard(k, o = {}) {
  const a = REM_ART[k].a, w0 = a[0].length, h0 = a.length, l = [o.t1, o.t2].map(s => pxPlain(s || '')).filter(Boolean).slice(0, 2).map(s => { while (s.length > 1 && pxLine(s, 1).w > 58) s = s.slice(0, -1); return pxLine(s, 1); }), tw = l.length ? Math.max(...l.map(q => q.w)) + 8 : 0, up = l.map(q => Math.max(0, -Math.min(0, ...q.l.map(v => v[1])))), low = l.map(q => Math.max(4, ...q.l.map(v => v[1])) - 4), top = l.length ? 3 + Math.max(0, up[0] - 1) : 0, step = l.length > 1 ? Math.max(8, 7 + low[0] + up[1]) : 0, th = l.length ? top + step + 5 + Math.max(3, low[l.length - 1] + 2) : 0, sh = REM_SHAPE[o.shape] ? o.shape : 'shield', W = Math.max(w0 + 16, tw + (sh === 'plank' ? 8 : sh === 'oval' ? 18 : 14), 40) + (Math.max(w0 + 16, tw + 8, 40) % 2), H = h0 + 20 + (th ? th + 3 : 0) + (sh === 'shield' ? 9 : sh === 'oval' ? 7 : 0), c = Array(W * H).fill('.'), z = new Int8Array(W * H), put = (x, y, v, e = 5) => { if (x >= 0 && y >= 0 && x < W && y < H) { c[y * W + x] = v; z[y * W + x] = e; } }, get = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? '.' : c[y * W + x], cx = (W - 1) / 2;
  /* half the width of the board in every row */
  const half = y => { const u = (y + 0.5) / H; if (sh === 'plank') return W / 2 - ((y >> 2) * 7 % 3 === 1 ? 1 : 0); if (sh === 'oval') return W / 2 * Math.max(0, 1 - Math.abs(2 * u - 1) ** 2.7) ** (1 / 2.7); if (y < 3) return W / 2 - 3 + y; return u < 0.6 ? W / 2 : W / 2 * Math.max(0, 1 - ((u - 0.6) / 0.4) ** 2.2) ** 0.75; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.abs(x - cx) < half(y)) put(x, y, 'Ω', 4); const edge = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => get(x + p, y + q) === '.'), rim = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (c[y * W + x] !== '.' && edge(x, y)) rim.push([x, y]); for (const [x, y] of rim) put(x, y, 'k', 0);
  /* a lighter field inside a frame, with the grain of the wood; planks have gaps */
  const deep = (x, y, n) => { for (let i = 1; i <= n; i++) if ([[i, 0], [-i, 0], [0, i], [0, -i]].some(([p, q]) => get(x + p, y + q) === '.')) return false; return true; }; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (c[y * W + x] !== 'Ω') continue; if (sh === 'plank') { if (y % 12 === 11) { put(x, y, 'k', 0); continue; } put(x, y, 'Φ', 5); } else if (deep(x, y, 5)) put(x, y, 'Φ', 5); else if (deep(x, y, 4)) put(x, y, 'k', 0); }
  /* the hole for the nail, the piece, the plate */
  const hx = Math.round(cx - 0.5), hy = sh === 'plank' ? 3 : 7; for (let y = -1; y < 3; y++) for (let x = -1; x < 3; x++) put(hx + x, hy + y, 'k', 0); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) put(hx + x, hy + y, '.', 0); const x0 = Math.round(cx - (w0 - 1) / 2), y0 = hy + 5, code = {}, wd = REM_WOOD[o.wood] || REM_WOOD.oak, cols = {Ω:wd[o.few ? 1 : 2], Φ:wd[1], Ψ:o.few && o.wood === 'dark' ? '#f7f5ee' : o.few ? wd[1] : '#e6b833'}, own = ltCols('m_' + k, o); a.forEach((r, y) => [...r].forEach((v, x) => { if (v === '.') return; if (v === 'k') return put(x0 + x, y0 + y, 'k', 0); if (!code[v]) { code[v] = String.fromCharCode(0x2460 + Object.keys(code).length); cols[code[v]] = own[v]; } put(x0 + x, y0 + y, code[v], /[A-Z]/.test(v) ? 9 : /[0-9]/.test(v) ? 6 : 8); }));
  if (l.length) { const py = y0 + h0 + 2, px = Math.round(cx - (tw - 1) / 2); for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const e = y === 0 || y === th - 1 || x === 0 || x === tw - 1; if (e && (y === 0 || y === th - 1) && (x === 0 || x === tw - 1)) continue; put(px + x, py + y, e ? 'k' : 'Ψ', e ? 0 : 7); } l.forEach((q, i) => { const X = Math.round(cx - (q.w - 1) / 2); for (const [x, y] of q.l) put(X + x, py + top + i * step + y, 'k', 0); }); }
  /* the grain of the wood, away from everything else */
  for (let i = 0, n = 0; i < 900 && n < W * H / (o.few ? 330 : 130); i++) { const x = Math.floor(freRnd(i, 1) * W), y = Math.floor(freRnd(i, 2) * H), m = 2 + Math.floor(freRnd(i, 3) * 5); let free = true; for (let q = -1; q < 2 && free; q++) for (let j = -2; j < m + 2 && free; j++) free = get(x + j, y + q) === 'Φ'; if (!free) continue; n++; for (let j = 0; j < m; j++) put(x + j, y, o.few ? 'k' : 'Ω', o.few ? 0 : 4); }
  return thDoc(T('Trophy board') + ' · ' + T(LT['m_' + k].n), {W, H, c, z, cols}, 'panel', {u:1.2, t:2.4, r:0.8, h:Math.round(H * 1.2)}, {cols, one:o.one});
}
/* what a beaten creature of this kind leaves: one to four pieces, the rare ones less often. type '' : any */
function remRoll(type, rnd = Math.random) { let bag = REM_KEYS.filter(k => !type || LT['m_' + k].from.includes(type)); const n = 1 + (rnd() < 0.7 ? 1 : 0) + (rnd() < 0.4 ? 1 : 0) + (rnd() < 0.2 ? 1 : 0), out = {}; for (let i = 0; i < n && bag.length; i++) { const w = bag.map(k => [6, 3, 1.4, 0.5][LT['m_' + k].r]); let r = rnd() * w.reduce((a, b) => a + b, 0), j = 0; while (j < bag.length - 1 && (r -= w[j]) >= 0) j++; const k = bag[j], many = ['claw', 'fang', 'scale', 'feather', 'bone', 'horn'].includes(k); bag = bag.filter(q => q !== k); out[k] = many ? 1 + Math.floor(rnd() * 3) : 1; } return out; }
