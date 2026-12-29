/* ================= the chest that bites: our chest again, only that its lid is a jaw. Flat on a foot like 06i-furniture.js, and in three dimensions like 06k-voxpieces.js, in one piece or as a kit card ================= */
FURN.mimic = {l:'j', n:'Chest mimic', W:20, H:24, c:'wgsr',
  f(g) {
    g.box(3, 1, 14, 1, 'w'); g.box(2, 2, 16, 1, 'w'); g.box(1, 3, 18, 7, 'w'); g.box(1, 4, 18, 1, 'k'); for (const x of [3, 15]) g.box(x, 1, 2, 3, 'g'); g.half(1, 5, ['kkkkk    ', 'ggkkkk   ', 'gkgggk   ', 'gggggk   ', 'kkkkkk   ']);
    g.box(1, 10, 18, 6, 'k'); g.half(1, 11, ['ssssksssk', 'kssk ks k', 'kk ssk ss', 's ssssk  ']); g.box(7, 13, 6, 7, 'k'); g.box(8, 13, 4, 6, 'r'); g.box(9, 14, 2, 3, 'k');
    g.box(1, 16, 6, 7, 'w'); g.box(13, 16, 6, 7, 'w'); g.box(7, 20, 6, 3, 'w'); g.box(1, 19, 6, 1, 'k'); g.box(13, 19, 6, 1, 'k'); for (const x of [3, 15]) g.box(x, 16, 2, 7, 'g'); },
  b(g) { g.over(1, 3, 18, 20, 'w'); for (const y of [4, 9, 15, 19]) g.over(1, y, 18, 1, 'k'); for (const x of [3, 15]) { g.over(x, 1, 2, 22, 'g'); g.over(x, 9, 2, 1, 'k'); } },
  t(g) { FURN.chest.t(g); g.box(9, 15, 6, 8, 'k'); g.box(10, 16, 4, 6, 'r'); g.box(11, 17, 2, 3, 'k'); for (const x of [6, 16]) { g.box(x - 1, 15, 4, 3, 'k'); g.box(x, 15, 2, 2, 's'); } }};
FURL.j = 'mimic';
/* a side, its front on the right: the arched lid, the corner of the mouth, the box below with its handle */
const mmSide = g => {
  g.half(0, 0, ['....kkk', '..kkkkk', '.kkkkkk', '.kkkkkk']); g.box(0, 4, 14, 18, 'k'); g.half(0, 0, ['.......', '....www', '..wwwww', '.wwwwww', '.wwwwww']); g.box(1, 5, 12, 1, 'k'); g.box(1, 6, 12, 4, 'w'); g.box(1, 8, 12, 1, 'k');
  g.box(1, 11, 12, 10, 'w'); g.box(1, 13, 12, 1, 'k'); g.box(3, 14, 7, 5, 'k'); g.box(4, 15, 5, 3, 'g'); g.box(5, 16, 3, 2, 'k'); g.box(7, 9, 7, 4, 'k'); g.art(8, 9, ['sksks', 'ksssk', 'sssss', 'sssss']);
};
VOX.mimic = {p:() => [
  vL('Left side', 1, 1, 0, 14, 22, mmSide), vR('Right side', 19, 1, 0, 14, 22, g => { mmSide(g); g.c.splice(0, g.c.length, ...g.flip().c); }),
  vF('Lower jaw', 1, 2, 0, 20, 9, g => { g.box(0, 0, 20, 9, 'k'); g.box(3, 1, 14, 7, 'w'); g.box(3, 4, 14, 1, 'k'); for (const x of [5, 13]) g.box(x, 1, 2, 7, 'g'); g.box(3, 4, 14, 1, 'k'); }),
  vF('Upper jaw', 1, 2, 13, 20, 6, g => { g.box(0, 0, 20, 6, 'k'); g.box(2, 1, 16, 4, 'w'); g.half(2, 1, ['kkk     ', 'ggkkk   ', 'gkggk   ', 'ggggk   ']); }),
  vF('Teeth', 1, 2, 9, 20, 4, g => { g.box(0, 0, 20, 4, 's'); g.half(2, 0, ['sssksssk', 'kskkkskk', 'kkkskkks', 'skssskss']); }, {cc:'s'}),
  vB('Back', 1, 12, 0, 20, 19, g => { g.box(0, 0, 20, 19, 'k'); g.box(3, 0, 14, 18, 'w'); for (const y of [2, 6, 9, 13]) g.box(3, y, 14, 1, 'k'); for (const x of [5, 13]) g.box(x, 0, 2, 18, 'g'); for (const y of [2, 9]) g.box(3, y, 14, 1, 'k'); }),
  vT('Lid', 1, 3, 19, 20, 10, g => { g.box(0, 0, 20, 10, 'k'); g.box(3, 1, 14, 8, 'w'); g.box(3, 3, 14, 1, 'k'); g.box(3, 6, 14, 1, 'k'); for (const x of [5, 13]) g.box(x, 1, 2, 8, 'g'); }),
  vT('Tongue', 8, -4, 9, 6, 8, g => { g.box(0, 0, 6, 8, 'r'); g.box(2, 2, 2, 4, 'k'); g.put(0, 7, '.'); g.put(5, 7, '.'); }, {cc:'r'})
], pose:'back', flat:1};
