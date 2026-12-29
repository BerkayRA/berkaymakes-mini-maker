/* ---------- language (EN / TR) ---------- */
let LANG = 'en';
try { LANG = localStorage.getItem('lmm-lang') || ((navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en'); } catch (e) {}
const TR = __TR__;
const low = s => String(s).toLocaleLowerCase(LANG === 'tr' ? 'tr-TR' : 'en-GB');      // İ and I
const loc = v => LANG === 'tr' ? String(v).replace(/(\d)\.(\d)/g, '$1,$2') : String(v);   // display only, never in files
const MISSING = new Set();                        // strings without a Turkish translation, for the checks
function T(key, ...a) { if (key && !TR[key]) MISSING.add(key); let s = (LANG === 'tr' && TR[key]) || key;
  if (!a.length) return s; s = s.replace(/\{(\d+)\}/g, (m, i) => /^-?\d+(\.\d+)?$/.test(String(a[+i])) ? loc(a[+i]) : a[+i]);
  return LANG === 'en' ? s.replace(/(^|[^\d.,])1 (minis|plates|figures|sets|versions|files|bases|designs|spools|days|colour changes|pages|cards|labels|copies|pictures|slots|boxes)\b/g, (m, p, w) => p + '1 ' + (w === 'copies' ? 'copy' : w === 'boxes' ? 'box' : w.slice(0, -1))) : s; }
const STATIC = {nodes:[], attrs:[]};
function collectStatic(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:n => n.parentElement.closest('script,style,svg,canvas,[data-no-t]') || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  for (let n; (n = walk.nextNode());) { const v = n.nodeValue, key = v.replace(/\s+/g, ' ').trim(); if (/[A-Za-z]/.test(key)) STATIC.nodes.push({n, key, lead:v.match(/^\s*/)[0], trail:v.match(/\s*$/)[0]}); }
  for (const el of root.querySelectorAll('[title],[aria-label],[placeholder]')) for (const at of ['title', 'aria-label', 'placeholder']) if (el.hasAttribute(at) && !el.closest('[data-no-t]')) STATIC.attrs.push({el, at, key:el.getAttribute(at)});
}
function applyStatic() {
  for (const s of STATIC.nodes) s.n.nodeValue = s.lead + T(s.key) + s.trail;
  for (const a of STATIC.attrs) a.el.setAttribute(a.at, T(a.key)); barName();
  document.documentElement.lang = LANG;
  document.querySelectorAll('#langSw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === LANG));
}
/* one icon from the sprite */
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
