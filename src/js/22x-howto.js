/* ================= how a product goes together, how it is used and what keeps it nice: one list for the leaflet in the parcel (22xa-leaflet.js) and for the page behind its code (22xc-howpage.js) =================
   HOW[k], for every kind of product. steps() → [{t words, ta what goes into their {0}, th, ph the view, g() the group with everything in its place, parts: the parts in the order of its children, off(part): from where a new one comes, in mm, pose(group, f): instead of off, f from 1 taken apart to 0 together}]
   use() → sentences about using it. as: what it is in the eyes of the rules for toys (HOW_SAFE). mag(): magnets lie in it, and a child could reach one that has come loose */
const HOW_SAFE = {toy:'Warning! Not suitable for children under 36 months. Small parts. Choking hazard.', adult:'For collectors aged 14 and over, not a toy. Small parts.', home:'Not a toy. Small parts: keep it away from children under three.',
  /* offered to somebody else than children, on purpose (22ze-toys.js) */ a14:'From 14 years, not a toy. Small parts.', p14:'For players aged 14 and over, not a toy for children. Small parts.', s14:'For performers and collectors aged 14 and over, not a toy. Small parts.', h14:'A chart for the household: parents put it up and move the mini. Not a toy. Small parts.'}, HOW_MAG = 'There are magnets inside. If one ever comes loose, keep it away from children: swallowed magnets are very dangerous.';
const howTb = l => l.map(s => ({t:s.t, ta:s.ta, th:s.th, ph:s.ph, off:s.off, parts:s.parts, g:() => tbGroup(s.parts, null, s.more || [])})), HOW_TAB = 'A figure has come off its base? Push its tab back into the slot, with a tiny drop of glue.';
const howCa = c => { CA = c; const o = caLook(); return caSteps(o).map((s, i) => ({t:s.t, th:s.th, ph:s.ph, off:s.o.off, parts:s.parts, g:() => i === 3 ? pdDoors(c, 1) : caGroup(o, Object.assign({parts:s.parts}, s.o, {off:null}))})); };
const HOW = {
  chest:{as:'toy', /* never the word that opens it: these pictures show another one */ steps:() => { const o = Object.assign(pqState(), {word:'ABC'}), right = pqRight(o), parts = pcParts(o); return PQ_STEPS.map(([t, only, off, th, ph], i) => ({t, th, ph, off, g:() => pcScene(o, {at:right, right, bar:i === 7 ? 0 : 1, lid:0}, {only, parts}).group})); }, use:() => [PQ_NEW, PQ_LOST]},
  village:{as:'home', first:() => VL_SAFE, steps:() => vlStepList().map(s => Object.assign({}, s, {g:() => s.g(() => [0, 0, 0])})), use:() => ['The roofs are not glued on, so that you can reach the lights.']},
  theatre:{as:'toy', steps:() => { const l = KZ_STEPS.map(([t, keys, off], i) => ({t, th:i < 5 ? 2.5 : 2.2, ph:i < 5 ? 0.42 : 0.5, off:p => off(p.key), g:() => kzGroup({keys:keys.includes('phone') ? null : keys, figs:i > 3, phone:i > 4})})); if (kzMany()) l.splice(4, 0, {t:KZ_LAY, th:0.55, ph:0.2, wide:1, g:() => kzApart(true)}); return l; }, use:() => ['The darker the room, the clearer the shadows. If they look soft, move the phone a little further back.']},
  bouquet:{as:'home', steps:() => howTb(bqSteps()), use:() => ['The flowers need no water, and the vase is not made for it.']},
  duo:{as:'home', use:() => DUX.way === 'cake' ? ['It is not made for contact with food: put its two sticks into drinking straws, or wrap them, before they go into the cake.'] : [HOW_TAB]},
  wave:{as:'adult', steps:() => mvStepList(), use:() => ['Move it gently, and hold it close to the point where it turns.']},
  class:{as:'toy', use:() => [{mark:'It goes between the pages, and the animal looks out at the top.', pen:'It fits on an ordinary pencil. Turn it a little while you push it on.', medal:'It wants to be worn: a ribbon goes through the loop.'}[CLG.thing]].filter(q => CLG.thing !== 'medal' || CLG.loop)},
  reward:{as:'toy', mag:() => true, use:() => ['Lay the road on the door of the fridge. It holds on everything that is made of steel.']},
  oldgame:{as:'toy', mag:() => OG.game === 'mangala' && !!OG.close, steps:() => {
    const S = ogMake3(), l = [], B = S.l.concat(S.r), cut = B.length > 1; if (cut) l.push({t:'Hook the parts of the board into each other from above: the tongue of one goes into the pocket of the next.', th:-0.32, ph:0.75, parts:B.map((_, i) => ({i})), off:p => p.i ? [0, 0, S.W * 0.16 * p.i] : [0, 0, 0], g:() => tbGroup([], null, B.map(g => g.clone()))});
    if (S.game === 'mangala' && OG.close) l.push({t:'To put it away, put the stones into the pits and turn the right half over like the page of a book. The magnets hold it shut.', th:-0.32, ph:0.6, room:0.06, g:() => ogBook(S), pose:(g, f) => g.userData.turn(0.62 - 0.62 * f)}); return l; }, use:() => ['The rules are on a sheet of their own.']},
  game:{as:'toy', use:() => ['The rules are on pages of their own.']},
  castle:{as:'home', steps:() => howCa(CAC), use:() => ['Only wrapped sweets go behind the doors.']},
  inn:{as:'home', steps:() => howCa(CAI), use:() => ['Only wrapped sweets go behind the doors.']},
  tower:{as:'adult', steps:() => howTb(tbSteps('tower'))},
  tray:{as:'adult', steps:() => TB.tray.gate ? howTb(tbSteps('tray')) : []},
  screen:{as:'adult', steps:() => howTb(tbSteps('screen'))},
  order:{as:'adult', steps:() => howTb(tbSteps('order'))},
  pen:{as:'home', steps:() => howTb(dkSteps('pen'))},
  hold:{as:'home', steps:() => howTb(dkSteps('hold')), use:() => ['The cable goes through between the two feet.']},
  bend:{as:'home', steps:() => howTb(dkSteps('bend'))},
  loot:{as:'adult', use:() => [LTU.how === 'cube' && LTU.kit ? 'Push the parts out of their cards and build them up in the order of the numbers. The sheet shows every step.' : '', 'Give a player the piece together with its card: the card says what it does.']},
  quests:{as:'adult', steps:() => qbSteps(), use:() => ['Every quest hangs on its own pin. When it is done, it goes into the pocket.']},
  pboard:{as:'adult', use:() => ['Turn every dial once with a little force before the first evening: after that it runs freely and clicks at every number.', 'To the right the number goes up, to the left it goes down.']},
  world:{as:'adult', steps:() => wwSteps(), use:() => [WWU.set.mark === 'none' ? '' : 'The figure shows where the party is.', WWU.set.bits ? 'The round pieces mark a treasure, a camp, a quest, and places where the party has been.' : '']},
  sign:{as:'home', use:() => ['Hold it at its stick when you push it into the soil. Indoors or in the shade it lasts longest.']},
  scene:{as:'home', steps:() => { const o = diLook(); return diSteps(o).map(s => ({t:s.t, th:s.th, ph:s.ph, off:s.off, parts:s.parts, g:() => diGroup(o, {parts:s.parts, minis:s.minis})})); }, use:() => ['Only an LED strip may light it: other lamps get too hot.']},
  minis:{as:'adult', use:() => [HOW_TAB]}
};
/* what holds for everything that comes out of the printer. The third one only where parts are pressed together */
const HOW_CARE = ['Keep it out of hot cars and direct sun: it gets soft at about 55 °C.', 'Dust it with a soft, dry brush. No dishwasher and no hot water.'], HOW_TIGHT = 'A joint is too tight? Go over its edge once or twice with a nail file. Too loose? An adult puts a tiny drop of superglue on it.', HOW_LOST = 'Something is missing or broken? Write to us, and we will put it right.';
/* the words of a building step for a customer: in Turkish they are more polite than in the windows of the Forge */
const howT = (t, ...a) => LANG === 'tr' && TR['§' + t] ? T('§' + t, ...a) : T(t, ...a), howSay = (l, t, ...a) => tIn(l, () => howT(t, ...a));
const howSteps = k => { const H = HOW[k]; return H && H.steps ? H.steps() : []; }, howUse = k => { const H = HOW[k]; return H && H.use ? H.use().filter(Boolean) : []; }, howFirst = k => HOW[k] && HOW[k].first ? HOW[k].first() : '', howMag = k => !!(HOW[k] && HOW[k].mag && HOW[k].mag()), howAs = (k, p) => HOW_SAFE[p && p.as] ? p.as : ADM && ADM.toyK && ADM.toyK(k, p) || (HOW[k] || HOW.minis).as;

/* ---- a step in 3D: its new parts can slide into their place. pose(1) taken apart, pose(0) together. The picture has room for both ---- */
function howRig(s) {
  const R = s.g(), I = R.children[0], u = R.userData, mv = []; if (s.pose) { s.pose(R, 1); return {group:R, moves:true, pose:f => s.pose(R, f)}; }
  if (s.off && I) I.children.forEach((c, i) => { const p = c.userData.part || (s.parts || [])[i] || (c.userData.key === undefined ? null : c.userData), v = p && s.off(p); if (!v || !v.some(Boolean)) return; if (c.matrixAutoUpdate) { c.updateMatrix(); c.matrixAutoUpdate = false; } mv.push({c, i, v, m:c.matrix.clone()}); });
  if (!mv.length) return {group:R, moves:false, pose() {}}; const all = u.pts.concat(mv.flatMap(q => u.pts.slice(q.i * 8, q.i * 8 + 8).map(p => p.map((a, n) => a + q.v[n])))), lo = [0, 1, 2].map(n => Math.min(...all.map(p => p[n]))), hi = [0, 1, 2].map(n => Math.max(...all.map(p => p[n]))), at = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]];
  I.position.set(I.position.x - at[0], I.position.y - at[1], I.position.z - at[2]); R.userData = Object.assign({}, u, {l:(hi[0] - lo[0]) / 2, r:(hi[0] - lo[0]) / 2, h:hi[2] - lo[2], D:hi[1] - lo[1], sh:[hi[0] - lo[0], hi[1] - lo[1]], pts:all.map(p => p.map((a, n) => a - at[n]))});
  const T_ = new THREE.Matrix4(), pose = f => { for (const q of mv) { q.c.matrix.copy(q.m).premultiply(T_.makeTranslation(q.v[0] * f, q.v[1] * f, q.v[2] * f)); q.c.matrixWorldNeedsUpdate = true; } }; pose(1); return {group:R, moves:true, pose};
}
const howFree = r => { if (r) r.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); };
/* the stage is only set up again when something else stood on it */
const HWV = {g:null, key:''};
function howView(W, H, r, o = {}) { if (HWV.g !== r.group || SP.key !== HWV.key) SP.key = ''; const c = spView(W, H, {items:[], add:[r.group], scene:o.scene || 'white', th:o.th, ph:o.ph, room:o.room === undefined ? 0.03 : o.room}).c; Object.assign(HWV, {g:r.group, key:SP.key}); return c; }
/* a step on paper, without the empty room around it */
function howPic(s, W, H) { const r = howRig(s), c = tbTrim(howView(W, H, r, s)); howFree(r); HWV.g = null; SP.key = ''; SC.dirty = true; return c; }
