/* ---------- constants ---------- */
const SIZES = {
  tiny:      {name:'Tiny',       base:20,  f:0.6, sq:'¼–½ square', ex:'sprites, imps'},
  small:     {name:'Small',      base:25,  f:0.8, sq:'1×1',        ex:'goblins, halflings'},
  medium:    {name:'Medium',     base:25,  f:1,   sq:'1×1',        ex:'humans, elves'},
  large:     {name:'Large',      base:50,  f:2,   sq:'2×2',        ex:'ogres, elementals'},
  huge:      {name:'Huge',       base:75,  f:3,   sq:'3×3',        ex:'giants, treants'},
  gargantuan:{name:'Gargantuan', base:100, f:4,   sq:'4×4+',       ex:'dragons, worms'}};
for (const z of Object.values(SIZES)) Object.defineProperties(z, {label:{get() { return T(this.name); }}, eg:{get() { return T(this.ex); }}});
const REF_H = 32, VEC_RES = 360, BED = 256, BAND = 0.6, LEAD = 0.45;
const DEFAULT_ORDER = ['#555555', '#864b2d', '#ff0000'];

const S = {
  name: 'cultist',
  front:{name:'cultist (default)', svg:DEFAULT_FRONT, isDefault:true},
  back:{name:'cultist back (default)', svg:DEFAULT_BACK}, backMode:'svg',
  pixel:true, relief:'single', size:'medium', hMed:REF_H, baseD:25, factor:1,
  adv:{slab:2.4, first:0.6, next:0.4, single:1.0, back:0.6}, clear:0.15,
  sink:1, sinkMax:4, edgeIn:0.06, colGap:0.12, sinkClear:0.1, blackKeep:true, recess:false, nozzle:0.4, x2d:true, raiseLevel:'own', raiseLower:false,
  wm:true, wmSize:75, thickScale:true, grid:null, pal:[], colors:[], order:[], slab:0, baseC:0, wmC:0,
  view:'stand'};

/* ---------- small helpers ---------- */
const $ = id => document.getElementById(id);
const r02 = v => Math.max(0.2, Math.round(v / 0.2) * 0.2);
const lay02 = v => +(Math.round(v * 5) / 5).toFixed(2);      // a height on the grid of the layers. r02 is for thicknesses: it never gives 0, so a body that begins on the plate would hang one layer above it
const fx = (v, d = 1) => (+v).toFixed(d);
const hex2 = n => n.toString(16).padStart(2, '0');
const toHex = c => '#' + c.map(hex2).join('');
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const c = rgbOf(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const status = t => { $('status').textContent = T(t); };
let MODEL = null, busy = 0;

