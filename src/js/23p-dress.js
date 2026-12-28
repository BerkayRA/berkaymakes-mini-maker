/* ================= garlands and what falls from the sky: the dress of a Showcase picture for a special day ================= */
/* a picture of SZ_ART with its dark line. 'bauble:rbRB' wears blue instead of red: pairs of letters, from and to */
const szCache = new Map();
function szPic(name) {
  let c = szCache.get(name); if (c) return c; const [k, sw = ''] = name.split(':'), rows = SZ_ART[k].split('/'), W = rows[0].length + 2, H = rows.length + 2, at = (x, y) => (rows[y - 1] || '')[x - 1] || '.', to = new Map(); for (let i = 0; i + 1 < sw.length; i += 2) to.set(sw[i], sw[i + 1]);
  c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = at(i, j), line = q === '.' && (at(i - 1, j) !== '.' || at(i + 1, j) !== '.' || at(i, j - 1) !== '.' || at(i, j + 1) !== '.'); if (q !== '.' || line) { x.fillStyle = line ? SZ_PAL.k : SZ_PAL[to.get(q) || q]; x.fillRect(i, j, 1, 1); } } szCache.set(name, c); return c;
}
/* a picture as an element, z screen points for one pixel */
const szEl = (name, z = 3) => { const c = szPic(name), q = document.createElement('canvas'), k = Math.ceil(z * Math.min(2, devicePixelRatio || 1)); q.width = c.width * k; q.height = c.height * k; const x = q.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, q.width, q.height); q.style.width = c.width * z + 'px'; q.style.height = c.height * z + 'px'; q.className = 'sapic'; q.setAttribute('aria-hidden', 'true'); return q; };
/* l: what hangs on the string, f: what falls or rises, c: its colours */
const SZ_DRESS = {newyear:{n:'New Year', i:'fir', l:['fir', 'bauble', 'star', 'bauble:rbRB', 'flake', 'bauble:rgRG'], f:'snow', s:'#2E6A35'}, hearts:{n:'Hearts', i:'heart', l:['heart', 'heart:rpRP', 'heart', 'heart:rwRp'], f:'heart', c:['#D2352D', '#F09AB6']}, flowers:{n:'Flowers', i:'tulip', l:['daisy', 'tulip', 'daisy:WpyYoy', 'tulip:pyPo'], f:'petal', c:['#F09AB6', '#FBE08A', '#FFFFFF'], s:'#5BA84F'},
  flags:{n:'Red and white', i:'pennant', l:['pennant', 'pennant:rWRswr'], f:'paper', c:['#D2352D', '#FFFFFF'], tight:1}, bayram:{n:'Lanterns', i:'lantern', l:['lantern', 'moon', 'lantern:bvBV', 'sweet', 'lantern:btBG', 'star'], f:'star', c:['#F2B632', '#FBE08A']}, school:{n:'School', i:'pencil', l:['pencil', 'apple', 'book', 'leaf'], f:'leaf', c:['#F56425', '#F2B632', '#A06A3E']}, night:{n:'Halloween', i:'pumpkin', l:['pumpkin', 'bat', 'ghost', 'bat'], f:'bat', c:['#5C3C8E', '#2A1B3D']},
  paws:{n:'Paws', i:'paw', l:['paw', 'cat', 'paw:nsNS', 'fish'], f:''}, party:{n:'Party', i:'balloon', l:['balloon', 'pennant:rbRB', 'balloon:ryRo', 'pennant:rgRG', 'balloon:rvRV', 'pennant:ryRo'], f:'paper', c:['#D2352D', '#4A90D0', '#F2B632', '#5BA84F', '#8F62C8']}, dice:{n:'Game night', i:'dice', l:['dice', 'potion', 'star', 'dice:rbRB', 'potion:trgy', 'tower'], f:''}, sea:{n:'Sea', i:'shark', l:['shark', 'shell', 'fish', 'shell:pyPo', 'fish:bolyBO'], f:'bubble', c:['#A9D6F2']}, forge:{n:'Sparks', i:'flame', l:['flame', 'spool', 'star', 'spool:obOB'], f:'spark', c:['#F56425', '#F2B632', '#FBE08A']}};
const SZ_HI = 132, SZ_BIT = {heart:['.#.#.', '#####', '.###.', '..#..'], leaf:['.#.', '###', '.##', '..#'], bat:['#.....#', '##.#.##', '.#####.', '..#.#..'], bubble:['.##.', '#..#', '#..#', '.##.'], star:['.#.', '###', '.#.']};
/* where a film is: whole turns, so that the last picture meets the first */
const szPhase = () => SC.mode === 'film' ? SC.at * 3 % 1 : ((SC.spin / (Math.PI * 2)) % 1 + 1) % 1;
function szFall(x, W, H, key, u, ph = 0) {
  const D = SZ_DRESS[key]; if (!D || !D.f) return; const q = scRnd(1234), up = ['heart', 'bubble', 'spark'].includes(D.f), n = {snow:70, bat:7, star:34, bubble:26, heart:22, leaf:20}[D.f] || 44, z = Math.max(0.8, 5 * u), hues = D.c || ['#FFFFFF'];
  for (let i = 0; i < n; i++) {
    const a = q(), b = q(), c = q(), d = q(), k = 1 + (c > 0.6 ? 1 : 0); let Y = D.f === 'star' ? b * 0.62 : ((up ? b - ph * k : b + ph * k) % 1 + 1) % 1, X = a * W; if (D.f === 'bat') { X = ((a + ph * (c > 0.5 ? 1 : -1)) % 1 + 1) % 1 * W * 1.1 - W * 0.05; Y = 0.12 + b * 0.5 + Math.sin((ph + d) * Math.PI * 4) * 0.02; } else X += Math.sin((ph * k + d) * Math.PI * 2) * 16 * u; Y = Y * H * 1.06 - H * 0.03;
    const s = z * (0.7 + 0.7 * c), bit = SZ_BIT[D.f]; x.globalAlpha = D.f === 'star' ? 0.35 + 0.65 * Math.abs(Math.sin((ph + d) * Math.PI * 2)) : D.f === 'bat' ? 0.95 : 0.55 + 0.4 * d; x.fillStyle = hues[i % hues.length]; const put = (i, j, w = 1, h = 1) => x.fillRect(X + i * s, Y + j * s, s * w + 0.4, s * h + 0.4);
    if (bit) bit.forEach((r, j) => [...r].forEach((v, i) => { if (v === '#') put(i, j); })); else if (D.f === 'snow') { if (c > 0.66) { put(1, 0, 1, 3); put(0, 1, 3, 1); } else put(0, 0, c > 0.3 ? 2 : 1, c > 0.3 ? 2 : 1); } else if (D.f === 'petal') { put(0, 0, 2, 1); put(1, 1, 2, 1); } else if (D.f === 'spark') put(0, 0, 1, 1 + (d > 0.5)); else put(0, 0, d > 0.5 ? 2 : 1, d > 0.5 ? 1 : 2);
  } x.globalAlpha = 1;
}
/* crisp: the canvas is scaled itself, so its pixels stay sharp */
function szGarland(x, W, H, key, u, crisp) {
  const D = SZ_DRESS[key]; if (!D) return; const z = 6 * u, n = Math.max(4, Math.round(W / ((D.tight ? 92 : 112) * u))), step = W / n, per = n >= 8 ? n / Math.round(n / 4) : n, y = X => { const t = X / (per * step) % 1; return 8 * u + 26 * u * 4 * t * (1 - t); };
  x.save(); x.fillStyle = D.s || '#8A5A34'; for (let X = 0; X < W; X += z) x.fillRect(X, Math.round(y(X + z / 2) / z) * z, z + 0.5, z); const whole = !crisp && Math.abs(z - Math.round(z)) < 0.02; x.imageSmoothingEnabled = !crisp && !whole && z < 3; x.imageSmoothingQuality = 'high';
  for (let i = 0; i < n; i++) { const c = szPic(D.l[i % D.l.length]), X = (i + 0.5) * step, Y = Math.round(y(X) / z) * z + (D.tight ? 0 : z); x.drawImage(c, Math.round((X - c.width * z / 2) / (whole ? z : 1)) * (whole ? z : 1), Y, c.width * z, c.height * z); } x.restore();
}
/* the choice in the Showcase */
function szDraw() { const s = $('scDress'); if (!s) return; s.innerHTML = ''; for (const k of ['', ...Object.keys(SZ_DRESS)]) { const b = btn$('', '', () => { SC.dress = k; SC.dirty = true; scDraw(); }), i = el$('i'); if (k) i.append(szEl(SZ_DRESS[k].i, 2)); b.append(i, el$('span', '', esc(T(k ? SZ_DRESS[k].n : 'None')))); b.setAttribute('aria-pressed', (SC.dress || '') === k); s.append(b); } }
