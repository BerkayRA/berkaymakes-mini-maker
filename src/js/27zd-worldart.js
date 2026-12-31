/* ================= the wide world: small drawings for the land and its places =================
   k lines, g grass, G dark grass, d leaves, D light leaves, b water, B light water, s stone, S shaded stone, w snow and walls, y sand and light, Y shaded sand, n earth and wood, r roofs */
const WW_ART = {
  tree:['...kkk...', '..kdDdk..', '.kdDdddk.', 'kdDdddddk', 'kddddDddk', 'kdddDdddk', '.kdddddk.', '..kknkk..', '...knk...'],
  bush:['..kkk..', '.kdDdk.', 'kdDdddk', 'kdddddk', '.kkkkk.'],
  pine:['....k....', '...kdk...', '...kdk...', '..kdDdk..', '..kdddk..', '.kdDdddk.', '.kkdddkk.', '.kdDdddk.', 'kdDdddddk', 'kkkkdkkkk', '...knk...', '...kkk...'],
  snowpine:['....k....', '...kwk...', '...kwk...', '..kwwdk..', '..kwddk..', '.kwwdddk.', '.kkwddkk.', '.kwwdddk.', 'kwwdddddk', 'kkkkdkkkk', '...knk...', '...kkk...'],
  dead:['k...k..k.', '.k.k..kk.', '.kk.k.k..', '..k.kk...', '..kkk..k.', '...kk.k..', '...kkk...', '...kk....', '...kk....', '..kkkk...'],
  hill:['.....kkkkkk......', '...kkgggggGkk....', '..kgggggggGGGk...', '.kgggggggggGGGk..', '.kggGggggggGGGGk.', 'kgggggggGgggGGGGk', 'kgggggggggggGGGGk'],
  hillock:['...kkkkk...', '.kkggggGkk.', 'kggggggGGGk', 'kggGggggGGk', 'kgggggggGGk'],
  peak:['..........k..........', '.........kwk.........', '........kwwwk........', '.......kwwwwSk.......', '......kwwwwSSSk......', '.....kwwswwSsSSk.....', '....kwsswssSSSSSk....', '...kssssssSSsSSSSk...', '..ksssssssSSSSSSSSk..', '..ksssSsssSSSsSSSSk..', '.ksssssssSSSSSSSSSSk.', 'kssssSssssSSSSSsSSSSk', 'kssssssssSSSSSSSSSSSk'],
  crag:['......k......', '.....kwk.....', '....kwwSk....', '...kwswSSk...', '..kssssSSSk..', '.kssssSSSSSk.', '.kssSssSSSSk.', 'kssssssSSSSSk', 'ksssssSSSSSSk'],
  vulcan:['.........y....y........', '......y...ry.r..y......', '........y.rryr.........', '..........ryrr.y.......', '.........kryyrk........', '........kkryyrkk.......', '.......ksskryrkSk......', '......ksssskryrkSk.....', '......ksssssryyrSSk....', '.....kssSssrryrSSSk....', '....ksssssSryrSSSSSk...', '....kssssSSryrrSsSSk...', '...kssssssSSryrSSSSSk..', '..ksssSsssSSrryrSSSSk..', '..kssssssSSSSryrrSSSSk.', '.ksssssssSSSSryyrSSsSk.', '.kssSssssSSSrryyrSSSSSk', 'kssssssssSSSryyyrrSSSSk'],
  wave:['.BB...BB.', 'B..BBB..B'], ripple:['.BBB.', 'B...B'],
  tuft:['G..G.', '.G.GG', '.GGG.'], flower:['.w.', 'wyw', '.w.'],
  dune:['.....YYYYYY......', '...YY......YYY...', '.YY...........YY.', 'Y...............Y'], duneS:['...YYYY...', '.YY....YY.', 'Y........Y'],
  cactus:['..kkk..', '..kdkkk', 'kkkdkdk', 'kdkdkdk', 'kdkdddk', 'kdddkkk', '.kkdk..', '..kdk..', '..kkk..'],
  reed:['.n...n..', '.n.n.n..', '.n.n.n.n', '.d.n.d.n', '.d.d.d.d', 'dd.d.ddd'], pool:['..bbbbb..', '.bbBbbbb.', 'bbbbbBbbb', '.bbbbbbb.', '...bbb...'],
  drift:['....SSSS....', '..SS....SS..', 'SS........SS'], stone:['..kkk..', '.kssSk.', 'kssSSSk', 'ksSSSSk', '.kkkkk.'], crack:['S.....S..', '.S...S...', '..SSSS...', '....S.S..', '...S...SS'],
  /* places */
  village:['....kk...........', '...krrk.....kk...', '..krrrrk...krrk..', '.krrrrrrk.krrrrk.', '.kwwwwwwkkrrrrrrk', '.kwnnwywk.kwwwwk.', '.kwnnwwwk.kwywnk.', '.kkkkkkkk.kwwwnk.', '....kk....kkkkkk.', '...krrk..........', '..krrrrk.........', '.krrrrrrk........', '..kwywnk.........', '..kwwwnk.........', '..kkkkkk.........'],
  town:['...........k.........', '...........krrk......', '...........krrrk.....', '...........kkk.......', '..........kwwwk......', '.....kk..kkwywkk.....', '....krrk.krrrrrk.kk..', '...krrrrkrrrrrrrkrrk.', '..krrrrrrkwwywwkrrrrk', '...kwywwk.kwwwwkkwwk.', 'k.kkwwwnkkkwnwkkkwyk.', 'kskskskskskskskskskks', 'ksssssssssssssssssssk', 'kSSsssSSsskkkssSSsssk', 'kssSSsssskkkkksssSSsk', 'ksssssSSskkkkkSSssssk', 'kkkkkkkkkkkkkkkkkkkkk'],
  castle:['....k...........k....', '....krrk........krrk.', '....krrrk.......krrrk', '....kk..........kk...', '..k.kk.k......k.kk.k.', '..kskksk......kskksk.', '..kssssk.k.k..kssssk.', '..kskssk.kskk.kssksk.', '..kssssskssssskssssk.', '..ksssskkskkskkssssk.', '..kssSsssssssssssSsk.', '..ksssssskkkksssssssk', '..kSssssskkkkkssssSsk', '..kssssSskkkkkSsssssk', '..ksssssskkkkkssssssk', '..kkkkkkkkkkkkkkkkkkk'],
  tower:['......k....', '.....krk...', '....krrrk..', '...krrrrrk.', '..krrrrrrrk', '...kwwwwSk.', '...kwkkwSk.', '...kwkkwSk.', '...kwwwwSk.', '...kwwSwSk.', '...kwwwwSk.', '...kwkkwSk.', '...kwkkwSk.', '..kwwkkwwSk', '..kkkkkkkkk'],
  ruin:['.kkk...........kk..', '.kSk....kkk...ksk..', '.kSk...kssSk..kSk..', '.ksk..kssSSk..ksk..', '.kSkk.kSk.kk..kSk..', '.kskk.ksk.....kskk.', '.kSSk.kSk..kk.kSSk.', '.kssk.ksk.kssk.ssk.', 'kSSSSkkSSkkSSSkSSSk', 'kssssssssssssssssSk', 'kkkkkkkkkkkkkkkkkkk'],
  cave:['......kkkkkk......', '....kkssssSSkk....', '...ksssssssSSSk...', '..kssssskkkssSSk..', '.ksssskkkkkkkSSSk.', '.kssskkkykkykkSSk.', 'kssSskkkkkkkkkSSSk', 'ksssskkkkkkkkkSSSk', 'kssssskkkkkkkSSSSk', 'kkkkkkkkkkkkkkkkkk'],
  temple:['.........k.........', '.......kkykk.......', '.....kkwwwwwkk.....', '...kkwwwwywwwwkk...', '.kkwwwwwwwwwwwwwkk.', 'kwwwwwwwwwwwwwwwwwk', 'kkkkkkkkkkkkkkkkkkk', '.kwk.kwk.kwk.kwk...', '.kwk.kwkkkwk.kwk...', '.kwk.kwkkkwk.kwk...', '.kwk.kwkkkwk.kwk...', 'kkkkkkkkkkkkkkkkkk.', 'kwwwwwwwwwwwwwwwwk.', 'kkkkkkkkkkkkkkkkkk.'],
  camp:['.......k.k.........', '........k..........', '.......kyk.........', '......kyyyk........', '.....kyyynyk....y..', '....kyyynnnyk..yr..', '...kyyynnknnyk.ryy.', '..kyyynnkkknnykrry.', '.kyyynnkkkkknnyknnk', 'kkkkkkkkkkkkkkkkkkk'],
  harbour:['........k..........', '........kk.........', '........kwk........', '....k...kwwk.......', '....kk..kwwwk......', '....kwk.kwwwwk.....', '....kwwkkwwwwwk....', '....kkkkkkkkkk.....', '........k..........', '.kkkkkkkkkkkkkkkk..', '.knnnnnnnnnnnnnk...', '..knnnynnnynnnk....', '...kkkkkkkkkkk.....'],
  inn:['..............kkk..', '..kkkkkkkkkkk.kSk..', '.krrrrrrrrrrrkkSk..', 'krrrrrrrrrrrrrkkk..', 'krrrrrrrrrrrrrrrk..', '.kwwwwwwwwwwwwwk...', '.kwyywwkkwwyywwkkkk', '.kwyywkkkkwyywwk.kn', '.kwwwwkkkkwwwwwkkyk', '.kwwwwkkykwwwwwk.kk', '.kkkkkkkkkkkkkkk...'],
  mine:['.......kkkk.......', '.....kkssSSkk.....', '...kksssssSSSkk...', '..ksssnnnnnnSSSk..', '.ksssnkkkkkknSSSk.', '.kssSnkkkkkknSSSk.', 'ksssSnkkkkkknSSSSk', 'kssssnkkyykknSSSSk', 'kssssnkyyyyknSSSSk', 'kkkkkkkkkkkkkkkkkk'],
  henge:['..kkkkk....kkkkk..', '.kssssSk..kssssSk.', '.kkkkkkk..kkkkkkk.', '.kSk.ksk..kSk.ksk.', '.ksk.kSk..ksk.kSk.', '.kSk.ksk..kSk.ksk.', '.ksk.kSk..ksk.kSk.', 'kkkk.kkkkkkkk.kkkk', '....kSSSSSSk......', '....kkkkkkkk......']
};
