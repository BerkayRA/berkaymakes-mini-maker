/* ================= Home ================= */
/* what other parts of the Forge add to the lower cards: {n, d, icon, run} */
const HSETS = [];
function homeDraw() {
  if (VIEW !== 'home') return; const l = docsSorted(), box = $('hRecents'); $('hRecentSec').hidden = !l.length; box.innerHTML = '';
  for (const d of l.slice(0, form() === 'phone' ? 6 : 8)) { const b = document.createElement('button'); b.type = 'button'; const t = document.createElement('div'); t.className = 'thumb'; t.append(docPic(d, 'f'), docPic(d, 'b')); const s = document.createElement('span'); s.textContent = d.name; b.append(t, s); if (d.auto) { const g = document.createElement('span'); g.className = 'badge'; g.textContent = T('put away'); b.append(g); } b.onclick = () => docOpen(d); box.append(b); }
  const c = $('hCont'), has = bbox(E.pages.front) && (E.undo.length || lsGet('lmm-editor-v1')); c.hidden = !has; if (has) $('hContTxt').textContent = E.name ? T('Continue “{0}”', E.name) : T('Continue drawing');
  $('toolCards').innerHTML = TOOLS.map(t => `<a href="${t.href || '#' + t.go}"${t.href ? '' : ` data-go="${t.go}"`}>${ic(t.icon)}<b>${esc(T(t.n))}</b><span>${esc(T(t.d))}</span></a>`).join(''); { const b = $('setCards'); b.innerHTML = ''; for (const t of HSETS) { const c = document.createElement('button'); c.type = 'button'; c.innerHTML = `${ic(t.icon)}<b>${esc(T(t.n))}</b><span>${esc(T(t.d))}</span>`; c.onclick = () => t.run(); b.append(c); } }
  $('offBadge').textContent = OFF.ready ? T('Works offline') : T('Version {0}', APP_VERSION); $('offBadge').classList.toggle('ok', !!OFF.ready); heroDraw(); tdHome();
}
$('hNew').onclick = () => { drawNew(); go('draw'); }; $('hCont').onclick = () => go('draw'); $('hAllMine').onclick = () => { GAL.set = 'mine'; go('gallery'); };
$('hOpen').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) { await openFiles(fs); if (VIEW === 'home' && !PH.D) go('mini'); } };
/* the picture beside the title: the current mini on its base, with sparks off the forge */
let heroRaf = 0;
function heroDraw() {
  cancelAnimationFrame(heroRaf); const cv = $('heroArt'); if (!cv.offsetParent) return; const g = cv.getContext('2d'), W = cv.width = 160, H = cv.height = 126, bb = bbox(E.pages.front); g.imageSmoothingEnabled = false;
  const d = bb ? {W:E.W, H:E.H, pal:E.pal, f:E.pages.front, b:E.pages.back} : null, k = bb ? Math.min(2, Math.max(0.5, Math.floor(Math.min(70 / bb.h, 60 / bb.w) * 2) / 2)) : 1, pics = d ? [docPic(d, 'f'), docPic(d, 'b')] : [];
  const sp = Array.from({length:26}, (_, i) => ({x:20 + (i * 47) % 120, y:(i * 31) % 100, v:0.10 + (i % 5) * 0.035, p:i * 1.7})), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = t => { if (VIEW !== 'home' || cv.hidden) return; g.clearRect(0, 0, W, H); g.save(); g.translate(80, 94); g.scale(1, 0.39); const gl = g.createRadialGradient(0, 0, 4, 0, 0, 80); gl.addColorStop(0, 'rgba(245,100,37,.42)'); gl.addColorStop(1, 'rgba(245,100,37,0)'); g.fillStyle = gl; g.fillRect(-80, -80, 160, 160); g.restore();
    pics.forEach((im, i) => { if (!im.complete || !im.width) return; const w = im.width * k, h = im.height * k, cx = i ? 115 : 47; g.fillStyle = '#0B0807'; g.fillRect(Math.round(cx - 21), 92, 42, 3); g.fillRect(Math.round(cx - 23), 95, 46, 4); g.fillStyle = '#F56425'; g.globalAlpha = 0.5; g.fillRect(Math.round(cx - 21), 92, 42, 1); g.globalAlpha = 1; g.drawImage(im, Math.round(cx - w / 2), Math.round(92 - h), w, h); });
    for (const s of sp) { s.y -= still ? 0 : s.v; if (s.y < 2) s.y = 96; const a = (0.35 + 0.65 * Math.abs(Math.sin(t / 420 + s.p))) * Math.min(1, s.y / 40); g.fillStyle = `rgba(255,${150 + Math.round(60 * Math.sin(s.p))},70,${a.toFixed(2)})`; g.fillRect(Math.round(s.x + 3 * Math.sin(t / 900 + s.p)), Math.round(s.y), 1, 1); }
    if (!still) heroRaf = requestAnimationFrame(frame); }; heroRaf = requestAnimationFrame(frame); if (still) for (const im of pics) im.onload = () => requestAnimationFrame(frame);
}
onShow.home = homeDraw; document.addEventListener('forge-form', homeDraw);
