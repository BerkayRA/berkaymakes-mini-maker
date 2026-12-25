/* ================= offline files: the same page inside one file, linked to the files beside it =================
   FORGE_FILES lists the data files the page carries, each in a <script type="text/plain" id="file:name">.
   FORGE_FOLDER comes from forge-offline.js in the same folder: {forge, box, archive: [[name, file], …]}. */
const FOLDER = window.FORGE_FOLDER || null, SITE = LINK_BASE;
const soloHref = h => !SOLO ? h : /^box\//.test(h) && FOLDER && FOLDER.box ? encodeURI(FOLDER.box) + h.slice(4) : /^archive\//.test(h) && FOLDER && FOLDER.archive ? '#files' : SITE + h;
if (SOLO) {
  for (const t of TOOLS) if (t.href) t.href = soloHref(t.href);
  for (const a of document.querySelectorAll('.rail a[href="box/"], .rail a[href="archive/"]')) a.setAttribute('href', soloHref(a.getAttribute('href')));
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="' + SITE + '"]'); if (a) { a.target = '_blank'; a.rel = 'noopener'; } }, true);      // what is not in the folder opens on the website, in a new tab
}
function archFiles() {
  const box = document.createElement('div'); box.className = 'stack tight'; for (const [n, f] of FOLDER && FOLDER.archive || []) { const a = document.createElement('a'); a.className = 'btn'; a.href = encodeURI(f); a.innerHTML = ic('archive') + `<span>${esc(n)}</span>`; box.append(a); }
  const p = document.createElement('p'); p.className = 'note'; p.textContent = T('These are files of their own. They open when they lie in the same folder as this one.'); box.append(p); ask({title:T('Archive'), body:box, ok:T('Close'), only:true});
}
