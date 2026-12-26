/* ---------- 2D to-scale lineup ---------- */
let REF = null;
function refGrid() { // parse the default sprite's rects (no rendering needed)
  const g = new Map(); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (const [, fill, d] of DEFAULT_FRONT.matchAll(/<path fill="(#[0-9a-fA-F]{6})" d="([^"]+)"/g))
    for (const [, x, y, w, h] of d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/g))
      for (let yy = +y; yy < +y + +h; yy++) for (let xx = +x; xx < +x + +w; xx++) { g.set(xx + ',' + yy, fill); x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); }
  REF = {g, x0, y0, W:x1 - x0 + 1, H:y1 - y0 + 1};
}
function draw2() {
  const cv = $('c2d'), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || !MODEL) return;
  const dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr;
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const ink = '#2A2521', mute = '#6d6558';
  const P = MODEL.P, refHb = 4, refD = 25, gap = 18, fq = P.fly ? flyNow() : null;
  const needH = Math.max(REF_H + refHb, P.vx ? vxMake(P.vx).H : P.fly ? flyTall(P, fq) : P.figH + P.Hb + (P.ring ? P.ring.ext : 0)) + 10;
  const uW = P.vx ? vxMake(P.vx).W * VX + 4 : P.fly ? flyWide(P, fq) + 4 : Math.max(P.D, P.figW + 4), needW = refD + gap + uW;
  const k = Math.min((h - 44) / needH, (w - 40) / needW);
  const ground = h - 30, left = (w - needW * k) / 2;
  ctx.strokeStyle = '#D9D4C7'; ctx.lineWidth = 1;
  for (let x = left % (25.4 * k) + 0.5; x < w; x += 25.4 * k) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ground); ctx.stroke(); }
  for (let y = ground + 0.5; y > 0; y -= 25.4 * k) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  const baseShape = (c2, cx, D, Hb, col) => { const rt = D / 2 - 0.25 * Hb; c2.fillStyle = col; c2.beginPath();
    c2.moveTo(cx - D / 2 * k, ground); c2.lineTo(cx + D / 2 * k, ground); c2.lineTo(cx + D / 2 * k, ground - BAND * k); c2.lineTo(cx + rt * k, ground - Hb * k); c2.lineTo(cx - rt * k, ground - Hb * k); c2.lineTo(cx - D / 2 * k, ground - BAND * k); c2.fill(); };
  // reference (Medium cultist), drawn off-screen then faded so pixel seams don't show
  const off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height;
  const oc = off.getContext('2d'); oc.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rcx = left + refD / 2 * k;
  baseShape(oc, rcx, refD, refHb, '#3a3f42');
  const rx0 = rcx - (REF.W / 2) * k, rTop = ground - refHb * k - REF.H * k;
  for (const [key, fill] of REF.g) { const [x, y] = key.split(',').map(Number); oc.fillStyle = fill; oc.fillRect(rx0 + (x - REF.x0) * k, rTop + (y - REF.y0) * k, k + 0.5, k + 0.5); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.4; ctx.drawImage(off, 0, 0); ctx.restore();
  // the user's mini at its real size
  const G = S.grid, ucx = left + (refD + gap + uW / 2) * k;
  if (P.D && !P.fly) baseShape(ctx, ucx, P.D, P.Hb, S.colors[S.baseC]);
  const c = P.cell * k, ux0 = ucx - P.tabCx * k, uTop = ground - P.Hb * k - P.figH * k;
  if (P.ring) ringShape(ctx, P.ring, ux0, ground, k, S.colors[S.slab]);
  if (P.vx) { const v = vxMake(P.vx), z = v.W * VX * k, zh = v.H * k; ctx.imageSmoothingEnabled = true; ctx.drawImage(vxLook({kit:P.kind === 'kit', az:0, el:0, k:Math.max(1, Math.ceil(z * dpr / v.W / 2))}), ucx - z / 2, ground - zh, z, zh); }
  else if (P.fly) flyFront(ctx, P, ucx, ground, k, fq, dpr); else if (P.flat) { const z = P.figW * k, zh = P.figH * k; ctx.imageSmoothingEnabled = true; ctx.drawImage(P.tok ? tokenPic(Math.max(8, Math.round(z * dpr))) : flatPic(MODEL, Math.max(8, Math.round(Math.max(z, zh) * dpr))), ucx - z / 2, ground - zh, z, zh); }
  else for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) { const l = G.front[y * G.W + x]; if (l < 0) continue; ctx.fillStyle = S.colors[l]; ctx.fillRect(ux0 + x * c, uTop + y * c, c + 0.5, c + 0.5); }
  ctx.fillStyle = mute; ctx.font = '500 12.5px "IBM Plex Mono", ui-monospace, monospace'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
  const nm = SIZES[S.size] ? SIZES[S.size].label : T('Custom');
  let t1 = T('Reference · {0} mm', REF_H), t2 = P.vx ? `${T('Put together')} · ${T('{0} mm tall', vxMake(P.vx).H)}` : P.fly ? `${T(KINDS[P.kind])} · ${T('{0} mm higher', fx(P.fly.lift, 0))}` : P.flat ? `${T(KINDS[P.kind])} · ${flatSize(P, 0)}` : P.D ? T('{0} · {1} mm tall · {2} mm base', nm, fx(P.figH), fx(P.D, 0)) : `${T(KINDS[P.kind])} · ${T('{0} mm tall', fx(P.figH + (P.ring ? P.ring.ext : 0)))}`;
  if (ctx.measureText(t1 + t2).width + 40 > w) { t1 = T('Ref. {0} mm', REF_H); t2 = P.fly ? T('{0} mm higher', fx(P.fly.lift, 0)) : P.D ? `${nm} · ${fx(P.figH)} mm` : P.vx ? T('{0} mm tall', vxMake(P.vx).H) : `${T(KINDS[P.kind])} · ${fx(P.figH)} mm`; }
  const w1 = ctx.measureText(t1).width, w2 = ctx.measureText(t2).width;
  let x1 = Math.max(6 + w1 / 2, rcx), x2 = Math.min(w - 6 - w2 / 2, ucx);
  if (x1 + w1 / 2 + 12 > x2 - w2 / 2) { x1 = 6 + w1 / 2; x2 = w - 6 - w2 / 2; }
  ctx.fillText(t1, x1, h - 10); ctx.fillText(t2, x2, h - 10); ctx.textAlign = 'start';
  ctx.fillStyle = ink;
}
new ResizeObserver(() => draw2()).observe($('c2d'));

