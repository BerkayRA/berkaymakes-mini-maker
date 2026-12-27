/* ---------- saving and sharing your own artwork: always free ---------- */
let DL = null;
(async () => { try { if (window.claude && window.claude.use) DL = await window.claude.use('downloads'); } catch (e) { DL = null; } })();
/* ---------- phone saving: the system share sheet ("Save Image" puts a PNG in Photos, "Save to Files" for the rest) ---------- */
const TOUCH = (() => { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } })();
const STANDALONE = (() => { try { return !!navigator.standalone || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } })();
const MIME = {png:'image/png', svg:'image/svg+xml', zip:'application/zip', stl:'model/stl', '3mf':'model/3mf', json:'application/json'};
function tapToSave(file, img, say) {             // the tap that started the save expired while the file was being made: ask for one more tap
  toast(T('Your file is ready.'), {sticky:true, id:'save', label:T('Save {0}', file.name), action:() => shareSave(file, img, say, true)});
}
async function shareSave(file, img, say, retry) {
  try { await navigator.share({files:[file]}); say(img ? T('Done. If you chose Save Image, {0} is in your Photos.', file.name) : T('Done: {0}.', file.name)); return true; }
  catch (e) {
    if (e && e.name === 'AbortError') { say(T('Saving cancelled.')); return true; }
    if (e && e.name === 'NotAllowedError' && !retry) { tapToSave(file, img, say); return true; }
    return false;
  }
}
async function sysSave(name, blob, say) {
  if (!TOUCH || !navigator.share || !navigator.canShare) return false;
  const ext = (name.split('.').pop() || '').toLowerCase(), img = ext === 'png';
  if (!img && !STANDALONE) return false;           // in Safari itself, other files download to Files as before
  const file = new File([blob], name, {type:blob.type || MIME[ext] || 'application/octet-stream'});
  let ok = false; try { ok = navigator.canShare({files:[file]}); } catch (e) {}
  if (!ok) return false;
  return await shareSave(file, img, say, false);
}
async function save(name, blob, say = status) { const status = say;
  if (DL) { try { await DL.save({filename:name, data:blob}); status(T('Saved {0}.', name)); return; }
    catch (e) { if (e && e.code === 'declined') { status('Download cancelled.'); return; } if (e && e.code === 'rate_limited') { status('A save prompt is already open.'); return; } } }
  if (await sysSave(name, blob, status)) return;
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); status(T('{0} is ready.', name)); }
  catch (e) { status('Downloads are not available in this view.'); }
}
/* several files from one tap: one share sheet on phones (Save Images / Save to Files), otherwise one download each */
function tapToSaveMany(files, say) {
  toast(T('Your files are ready.'), {sticky:true, id:'save', label:T('Save {0} files', files.length), action:async () => { try { await navigator.share({files}); say(T('Saved {0} and {1}.', files[0].name, files[1].name)); } catch (e) { say(T('Saving cancelled.')); } }});
}
async function saveMany(list, say = status) {
  const told = () => say(list.length === 1 ? T('Saved {0}.', list[0].name) : list.length === 2 ? T('Saved {0} and {1}.', list[0].name, list[1].name) : T('Saved {0} files.', list.length));
  if (TOUCH && navigator.share && navigator.canShare && !DL) {
    const files = list.map(f => new File([f.blob], f.name, {type:f.blob.type || MIME[(f.name.split('.').pop() || '').toLowerCase()] || 'application/octet-stream'}));
    let ok = false; try { ok = navigator.canShare({files}); } catch (e) {}
    if (ok) {
      try { await navigator.share({files}); told(); return; }
      catch (e) { if (e && e.name === 'AbortError') { say(T('Saving cancelled.')); return; } if (e && e.name === 'NotAllowedError') { tapToSaveMany(files, say); return; } }
    }
  }
  for (let i = 0; i < list.length; i++) { await save(list[i].name, list[i].blob, () => {}); if (i < list.length - 1) await new Promise(r => setTimeout(r, 400)); }
  told();
}
/* ---------- sharing (WhatsApp, Messages, Mail…) through the system share sheet; where that is not available the picture is saved ---------- */
async function shareFile(blob, name, title, say) {
  const file = new File([blob], name, {type:blob.type || 'image/png'});
  let can = false; try { can = !!(navigator.share && navigator.canShare && navigator.canShare({files:[file]})); } catch (e) {}
  if (can) {
    try { await navigator.share({files:[file], title}); say(T('Shared {0}.', name)); return; }
    catch (e) { if (e && e.name === 'AbortError') { say(T('Sharing cancelled.')); return; } }
  }
  await save(name, blob, say);
  say(T('Sharing is not available here, so the picture was saved instead. You can send it from your photos or files.'));
}
const SHARE = {S:1080, foot:132, bg:'#F4ECD2', ink:'#0D0D0D', bone:'#F4ECD2', fire:'#F56425'};
async function shareFonts() { try { await Promise.all([document.fonts.load('52px "Germania One"'), document.fonts.load('30px "Alegreya Num"', '0'), document.fonts.load('30px Alegreya')]); } catch (e) {} }
function shareFooter(x, caption) {             // soot band with the name on the left and the BerkayMakes mark on the right
  const {S, foot} = SHARE; x.fillStyle = SHARE.ink; x.fillRect(0, S - foot, S, foot);
  x.fillStyle = SHARE.fire; x.fillRect(0, S - foot, S, 6);
  x.textBaseline = 'middle'; x.fillStyle = SHARE.bone; x.font = '52px "Germania One", Georgia, serif'; x.textAlign = 'left';
  let t = caption; while (x.measureText(t).width > S - 440 && t.length > 4) t = t.slice(0, -2) + '…';
  x.fillText(t, 48, S - foot / 2 + 3);
  x.textAlign = 'right'; x.fillStyle = SHARE.fire; x.font = '44px "Germania One", Georgia, serif'; x.fillText('BerkayMakes', S - 48, S - foot / 2 - 10);
  x.fillStyle = '#c9bfa5'; x.font = 'italic 24px "Alegreya Num",Alegreya,Georgia,serif'; x.fillText(T('Layered Mini Maker'), S - 48, S - foot / 2 + 30);
}
const canvasBlob = c => new Promise(r => c.toBlob(r, 'image/png'));
async function shareMini() {                    // the 3D preview as a square picture
  if (!MODEL || !V.ok) return status(T('Add some artwork first.'));
  await shareFonts();
  const Q = SHARE.S, foot = SHARE.foot, c = document.createElement('canvas'); c.width = c.height = Q; const x = c.getContext('2d');
  x.fillStyle = SHARE.bg; x.fillRect(0, 0, Q, Q);
  V.free = true; draw3(); V.free = false; const src = V.r.domElement;          // read the canvas in the same task as the render
  const aw = Q - 60, ah = Q - foot - 40, k = Math.min(aw / src.width, ah / src.height);
  x.drawImage(src, (Q - src.width * k) / 2, 20 + (ah - src.height * k) / 2, src.width * k, src.height * k);
  shareFooter(x, (S.name || nameOf(S.front.name) || 'mini') + ' · ' + SIZES[S.size].label);
  const b = await canvasBlob(c); await shareFile(b, projName() + '_preview.png', S.name || 'mini', status);
}
/* the artwork as it is printed: front, and back seen from behind, in the mini's current colours */
async function zipImages(dir, name) {
  const G = S.grid, W = G.W, H = G.H, col = ci => S.colors[ci] || G.pal[ci];
  const backAt = i => G.front[i] < 0 ? null : col(S.backMode === 'mirror' ? G.front[i] : S.backMode === 'svg' && G.back && G.back[i] >= 0 ? G.back[i] : S.slab);
  const front = (x, y) => G.front[y * W + x] >= 0 ? col(G.front[y * W + x]) : null;
  const raised = (x, y) => !!(G.raise && G.raise[y * W + x] && G.front[y * W + x] === S.slab);
  const back = (x, y) => backAt(y * W + (W - 1 - x));       // back pixel X sits behind front pixel W-1-X, like the back SVGs the app reads
  const svg = (f0, rf) => { const by = new Map(), f = rf ? (x, y) => rf(x, y) ? '#R' : f0(x, y) : f0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) { const c = f(x, y); if (!c) { x++; continue; } const xs = x; while (x < W && f(x, y) === c) x++;
      if (!by.has(c)) by.set(c, []); by.get(c).push(`M${xs} ${y}h${x - xs}v1h-${x - xs}z`); }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">\n`
      + [...by].map(([c, d]) => c === '#R' ? `<path fill="${col(S.slab)}" data-lmm="raised" d="${d.join('')}"/>` : `<path fill="${c}" d="${d.join('')}"/>`).join('\n') + '\n</svg>\n'; };
  const png = async f => { const k = Math.max(1, Math.min(16, Math.floor(4096 / Math.max(W, H)))), c = document.createElement('canvas');
    c.width = W * k; c.height = H * k; const g = c.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = f(x, y); if (v) { g.fillStyle = v; g.fillRect(x * k, y * k, k, k); } }
    const b = await new Promise(r => c.toBlob(r, 'image/png')); return new Uint8Array(await b.arrayBuffer()); };
  return [{name:`${dir}/${name}_front.svg`, data:svg(front, raised)}, {name:`${dir}/${name}_front.png`, data:await png(front)},
          {name:`${dir}/${name}_back.svg`, data:svg(back)}, {name:`${dir}/${name}_back.png`, data:await png(back)}];
}
/* one editor page (front, or back seen from behind) as a PNG cropped to its drawing */
async function pagePNG(P, k) {
  const b = bbox(P); if (!b) return null;
  const c = document.createElement('canvas'); c.width = b.w * k; c.height = b.h * k; const g = c.getContext('2d');
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const v = P[(b.y + y) * E.W + b.x + x]; if (v) { g.fillStyle = edCol(v); g.fillRect(x * k, y * k, k, k); } }
  return await new Promise(r => c.toBlob(r, 'image/png'));
}
/* the Custom gallery as one zip: for every drawing name.svg + name_back.svg (pixel SVG, back seen from behind on the
   same canvas, like the editor saves them) and the same two as PNG */
async function customZip(list) {
  const files = [], used = new Set(), k = 8;
  for (const c of list) {
    const W = c.W, H = c.H, F = b64in(c.f), pal = c.pal, base = v => v === RAISED ? 1 : v;
    let B = b64in(c.b);
    const Bk = new Uint8Array(W * H);                                    // back page: the front's outline, mirrored
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const on = F[y * W + (W - 1 - x)] > 0, v = B ? B[y * W + x] : 0; Bk[y * W + x] = on ? (v && v !== RAISED ? v : 1) : 0; }
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (F[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) continue;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, SW = w + 2, SH = h + 2;
    const fv = (X, Y) => { const x = x0 + X - 1, y = y0 + Y - 1; return x >= x0 && y >= y0 && x <= x1 && y <= y1 ? F[y * W + x] : 0; };
    const bv = (X, Y) => { const fx = x0 + (SW - 1 - X) - 1, fy = y0 + Y - 1; if (fx < x0 || fy < y0 || fx > x1 || fy > y1 || !F[fy * W + fx]) return 0; return base(Bk[fy * W + (W - 1 - fx)]); };
    const svg = val => { const paths = [];
      pal.forEach((hx, i) => { const v = i + 1, runs = [];
        for (let y = 0; y < SH; y++) for (let x = 0; x < SW;) { if (val(x, y) !== v) { x++; continue; } const xs = x; while (x < SW && val(x, y) === v) x++; runs.push(`M${xs} ${y}h${x - xs}v1h-${x - xs}z`); }
        if (runs.length) paths.push(`<path fill="${hx}" d="${runs.join('')}"/>`); });
      const rr = []; for (let y = 0; y < SH; y++) for (let x = 0; x < SW;) { if (val(x, y) !== RAISED) { x++; continue; } const xs = x; while (x < SW && val(x, y) === RAISED) x++; rr.push(`M${xs} ${y}h${x - xs}v1h-${x - xs}z`); }
      if (rr.length) paths.push(`<path fill="${pal[0]}" data-lmm="raised" d="${rr.join('')}"/>`);
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}" shape-rendering="crispEdges">\n${paths.join('\n')}\n</svg>\n`; };
    const png = async val => { const cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; const g = cv.getContext('2d');
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = base(val(x + 1, y + 1)); if (v) { g.fillStyle = pal[v - 1]; g.fillRect(x * k, y * k, k, k); } }
      return new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/png'))).arrayBuffer()); };
    let n = slug(c.name), m = n, i = 2; while (used.has(m.toLowerCase())) m = `${n}_${i++}`; used.add(m.toLowerCase());
    files.push({name:`svg/${m}.svg`, data:svg(fv)}, {name:`svg/${m}_back.svg`, data:svg(bv)},
               {name:`png/${m}.png`, data:await png(fv)}, {name:`png/${m}_back.png`, data:await png(bv)});
  }
  const d = new Date(), pad = v => String(v).padStart(2, '0');
  return {name:`my_minis_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.zip`, blob:await zipNew(files)};
}
async function toPNG(k) {
  const b = bbox(); if (!b) return null;
  const c = document.createElement('canvas'); c.width = b.w * k; c.height = b.h * k; const g = c.getContext('2d');
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const v = at(b.x + x, b.y + y); if (v) { g.fillStyle = edCol(v); g.fillRect(x * k, y * k, k, k); } }
  return await new Promise(r => c.toBlob(r, 'image/png'));
}

async function edShare() {
  commitFloat(); const F = E.pages.front || E.px, bf = bbox(F); if (!bf) return edSay('Draw something first.');
  await shareFonts();
  const pages = [[F, bf, 'Front']]; if (backHasColour()) { const B = E.pages.back, bb = bbox(B); if (bb) pages.push([B, bb, 'Back']); }
  const {S, foot} = SHARE, n = pages.length, pad = 64, gap = 56, lab = n > 1 ? 64 : 0;
  const aw = (S - 2 * pad - (n - 1) * gap) / n, ah = S - foot - 2 * pad - lab;
  const k = Math.max(1, Math.floor(Math.min(...pages.map(([, b]) => Math.min(aw / b.w, ah / b.h)))));
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = SHARE.bg; x.fillRect(0, 0, S, S);
  const totalW = pages.reduce((t, [, b]) => t + b.w * k, 0) + (n - 1) * gap, hMax = Math.max(...pages.map(([, b]) => b.h * k));
  let left = Math.round((S - totalW) / 2); const top = Math.round(pad + (ah - hMax) / 2);
  for (const [P, b, label] of pages) {
    const y0 = top + (hMax - b.h * k);           // stand both figures on the same ground line
    for (let y = 0; y < b.h; y++) for (let xx = 0; xx < b.w; xx++) { const v = P[(b.y + y) * E.W + b.x + xx]; if (v) { x.fillStyle = edCol(v) || '#000'; x.fillRect(left + xx * k, y0 + y * k, k, k); } }
    if (n > 1) { x.fillStyle = '#5a4a3a'; x.font = '34px "Germania One", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillText(T(label), left + b.w * k / 2, top + hMax + 22); }
    left += b.w * k + gap;
  }
  shareFooter(x, E.name || 'drawing');
  const blob = await canvasBlob(c); await shareFile(blob, slug(E.name) + '_share.png', E.name || 'drawing', edSay);
}
const saveDrawing = (name, blob) => save(name, blob, edSay);
