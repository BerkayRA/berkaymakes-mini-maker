/* ---------- what a window had when it was left: words that were typed, choices, somebody's half-finished work ----------
   MEMO.o: name of the window and what it was about -> {v, t: when}. The newest 300 stay, and all of it is in the backup. Two windows of the Forge share it: the later one of the same thing counts */
const MEMO = {o:null, due:0, told:0}, MEMO_K = 'forge-memo';
const memoRead = () => { try { const o = JSON.parse(lsGet(MEMO_K) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }, memoAll = () => MEMO.o || (MEMO.o = memoRead());
const memoJoin = (a, b) => { const o = Object.assign({}, a); for (const [k, q] of Object.entries(b || {})) if (q && typeof q === 'object' && (!o[k] || (+q.t || 0) > (+o[k].t || 0))) o[k] = q; return o; };
const memoGet = (k, dflt) => { const q = memoAll()[k]; return q && q.v !== null && q.v !== undefined ? q.v : dflt; };
/* nothing, or an empty text, forgets it */
function memoPut(k, v) { const o = memoAll(), none = v === undefined || v === null || v === ''; if (none && !o[k]) return; o[k] = {v:none ? null : v, t:Date.now()}; clearTimeout(MEMO.due); MEMO.due = setTimeout(memoKeep, 200); }
function memoKeep() { clearTimeout(MEMO.due); MEMO.due = 0; if (!MEMO.o) return; let n = 0; MEMO.o = Object.fromEntries(Object.entries(memoJoin(memoRead(), MEMO.o)).sort((a, b) => b[1].t - a[1].t).slice(0, 300).filter(([k, q]) => (n += k.length + JSON.stringify(q.v).length) < 6e5)); lsSet(MEMO_K, JSON.stringify(MEMO.o)); }
/* what one or several minis are called here: by name and size; without a name by the drawing itself */
const memoOf = l => (Array.isArray(l) ? l : [l]).map(d => { const n = cpClean(d.name || '').trim(); return n && !/^mini( \d+)?$/i.test(n) ? n + '/' + (d.cls || '') : docSig(d); }).join('+').slice(0, 400);
/* the small store of the browser is full, or shut: said out loud, once in a while, instead of losing things without a word */
function lsFull(k) { if (/^forge-(kv|view|hub-at)$/.test(k) || Date.now() - MEMO.told < 6e5) return; MEMO.told = Date.now(); console.warn('not kept: ' + k); try { dbTell(); } catch (e) {} }
/* a text that is still being typed counts as well when the page is put away: the field says so itself, as if one had left it */
{ let at = null, was = ''; const typed = e => e && /^(INPUT|TEXTAREA)$/.test(e.tagName) && !/^(checkbox|radio|range|color|file|button|password)$/.test(e.type); addEventListener('focusin', e => { at = typed(e.target) ? e.target : null; was = at ? at.value : ''; });
  const done = () => { if (at && at.isConnected && at === document.activeElement && at.value !== was) { was = at.value; at.dispatchEvent(new Event('change', {bubbles:true})); } if (MEMO.due) memoKeep(); }; addEventListener('pagehide', done); document.addEventListener('visibilitychange', () => { if (document.hidden) done(); }); }
