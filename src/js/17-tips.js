/* ---- hover tooltips: name, shortcut, what it does (translated when shown) ---- */
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const TIPS = {
  plMax:['Colours per plate', [], 'Four spools in the AMS, or five with the external spool. Fewer colours mean fewer changes and less purging.'],
  plAdd:['Add minis', [], 'Choose from My minis and the Gallery, with the number of copies.'],
  plLink:['Send this list', [], 'Puts the whole list into a link or a file, to open it on your phone or another computer.'],
  plSave:['Print files', [], 'One Bambu Studio project per plate for the X2D, with a loading list, in one zip.'],
  galGaps:['Gaps board', [], 'Peoples against classes in one grid. It shows which minis you do not have yet, and starts them from one that is close.'],
  galPlate:['Add all to the plate planner', [], 'One copy of every mini shown here goes to the plate planner.'],
  themeAuto:['Auto', [], 'Follows the light or dark setting of your device.'],
  pencil:['Pencil', [['B']], 'Paints pixels in the current colour. Right-click erases.'],
  eraser:['Eraser', [['E']], 'Clears pixels. On the back it paints the base colour instead.'],
  fill:['Colour fill', [['G']], 'Fills a connected area of one colour with the current colour.'],
  swap:['Swap a colour', [['C']], 'Click a colour in the drawing: every pixel of it on this side turns into the current colour.'],
  centre:['Stand it in the middle', [], 'Moves the drawing to the bottom centre of the canvas.'],
  picker:['Pick colour', [['I']], 'Click a pixel to draw with its colour.'],
  line:['Line', [['L']], 'Drag to draw a straight line.'],
  rect:['Rectangle', [['U']], 'Drag to draw a box, outlined or filled. Hold Shift for a square.'],
  ellipse:['Ellipse', [['O']], 'Drag to draw an oval, outlined or filled. Hold Shift for a circle.'],
  text:['Write', [['T']], 'Writes words with pixel letters. Drag them into place, then press Enter.'],
  select:['Select', [['M']], 'Drag a box around pixels to copy, cut, mirror or move them. Drag inside the box to move it.'],
  move:['Move', [['V']], 'Drag the selection, or the whole drawing if nothing is selected. Arrow keys nudge it by one pixel.'],
  copy:['Copy', [['Ctrl', 'C']], 'Copies the selected pixels.'],
  cut:['Cut', [['Ctrl', 'X']], 'Copies the selected pixels and clears them.'],
  paste:['Paste', [['Ctrl', 'V']], 'Drops the copied pixels in as a floating piece. Drag it into place, then press Enter.'],
  delete:['Delete selection', [['Del']], 'Clears the selected pixels.'],
  flipH:['Mirror left–right', [['H']], 'Flips the selection horizontally.'],
  flipV:['Mirror top–bottom', [['Shift', 'H']], 'Flips the selection vertically.'],
  sym:['Symmetry drawing', [['S']], 'Everything you draw is copied to the other side of the centre line.'],
  undo:['Undo', [['Ctrl', 'Z']], 'Steps back one change.'],
  redo:['Redo', [['Ctrl', 'Shift', 'Z'], ['Ctrl', 'Y']], 'Brings back the change you undid.'],
  zoomOut:['Zoom out', [['−']], 'You can also pinch on a touchpad or use the mouse wheel over the canvas.'],
  zoomIn:['Zoom in', [['+']], 'You can also pinch on a touchpad or use the mouse wheel over the canvas.'],
  zoom:['Zoom level', [], 'Screen pixels per drawing pixel.'],
  fit:['Fit to view', [['0']], 'Zooms and centres so the whole canvas is visible.'],
  grid:['Grid lines', [['#']], 'Shows or hides the lines between pixels.'],
  help:['Keyboard shortcuts', [['?']], 'Lists every shortcut.'],
  outlineShape:['Outlined shapes', [['F']], 'Rectangles and ellipses are drawn as an outline.'],
  filledShape:['Filled shapes', [['F']], 'Rectangles and ellipses are drawn solid.'],
  front:['Front', [['P']], 'Paint the front of the mini.'],
  back:['Back', [['P']], 'Paint the back, seen from behind. Its outline follows the front.'],
  edAddCol:['Add colour', [], 'Adds a colour slot, up to 8. The mini style uses at most 4, or 5 with Fifth colour on.'],
  edPhoto:['Photo to mini', [], 'Turns a photo of a pet or a toy, or a child\'s drawing on paper, into pixel art with an outline: the background goes, and you choose the size and the colours.'],
  edOpen:['Open a file', [], 'Opens an SVG or picture into the side that is showing. Pick two files to open the front and back together: the one with "back" in its name becomes the back, or else the second one. A back is lined up with the front\'s outline, and any cells it does not cover are marked to paint.'],
  edName:['Name', [], 'Names this drawing. Saved SVG and PNG files use it, and it carries over to the Mini Maker.'],
  edShare:['Share', [], 'Shares a picture of the drawing (front and back side by side, if the back has colour) to WhatsApp, Messages and other apps. Where sharing is not available it saves the picture instead.'],
  edClearMarks:['Clear marks', [], 'Removes the highlights from cells the Back fit check marked, keeping their base colour.'],
  kMini:['Mini', [], 'Stands in the slot of a round base.'],
  kKey:['Keychain', [], 'The same drawing as one flat piece with a ring on top, printed on both sides.'],
  kMagnet:['Magnet', [], 'A flat piece with a pocket on the back for a small round magnet.'],
  kToken:['Token', [], 'A round token for the battle map: the whole figure or a portrait, with a rim and a number.'],
  bsDuo:['Wide', [], 'A wide base with two lines of words in front. Every figure in the drawing gets a slot of its own.'],
  bsStrip:['Strip', [], 'A slim foot as long as the drawing is wide, for walls, doors, fences and hedges.'],
  kTile:['Tile', [], 'The drawing as a floor tile in whole squares of 25.4 mm, with pockets for clips below. The Terrain Maker paints whole maps from such tiles.'],
  tmPaint:['Paint', ['B'], 'Drag over the squares. The right mouse button erases.'], tmRect:['Rectangle', ['U'], 'Drag from corner to corner to fill a room.'], tmFill:['Fill', ['G'], 'Fills squares that touch and have the same ground.'], tmErase:['Erase', ['E'], 'Takes squares away. Empty squares are not printed.'], tmPan:['Move', ['H'], 'Move the map. Holding the space bar does the same.'],
  tmHeights:['Heights', [], 'Raises squares by one to four steps of 12 mm, for stages, ledges and hills. Their tiles lie on printed frames with bricks, rock or boards on the sides, and a piece of steps leads up.'],
  tmGate:['A gate with a drawbridge', [], 'A gatehouse on the one-inch grid that closes the walls of this map. The gate slides up, the bridge folds down on two pins.'],
  tmCamp:['A camp for the night', [], 'Tents whose side folds up, a fire for an LED light, bedrolls and logs for the squares of this map, and cards for the watch.'],
  tmRoom:['A room that changes', [], 'Flat pieces that lie on the squares of this map round by round: water rises, the floor breaks away, vines grow.'],
  tmRiddle:['A door with a riddle', [], 'Rings with signs turn in a stone door. It opens only when the right ones stand below the gem.'],
  tmArea:['Spell areas', [], 'Circles, cones, cubes and lines in feet, as thin frames that lie on the grid. Large ones print in parts that push together.'],
  tmSetBox:['Box and booklet', [], 'A box with trays that has a place for every tile, wall and thing of this map, and a booklet with the building plan. Good for giving or selling a whole dungeon.'],
  cdRules:['Numbers from the rules', [], 'Finds the monster by the name of the mini and fills in armour class, hit points and speed from the free fifth edition rules. Tap to pick another one. You can change every number by hand.'],
  tmPlace:['More places', [], 'A crypt, a tavern, a village street, a forest path or the deck of a ship, with everything in it. Roll until you like one.'],
  tmShut:['Fixed doors', [], 'Doors are part of the wall and stay shut. Nothing to put together.'], tmOpens:['Doors that open', [], 'Every door, barred door and secret door gets a leaf of its own that turns on two pins, without glue or wire. It prints flat beside its frame. Lay it into the frame, push it up and press both into the foot.'],
  tmPlates:['Put on plates', [], 'Cuts the map into tiles, adds the clips and puts everything on the plate planner.'], tmGen:['Random dungeon', [], 'Rooms joined by corridors, now and then with a trap or a hidden room. Press it until you like one: undo brings the last one back.'], tmCave:['Random cave', [], 'One connected cave with earth, grass and water.'], tmWalls:['Rock around it', [], 'Raised blocks of rock on every empty square beside the floor.'], scShop:['Shop pictures', [], 'All pictures of a product page in one go: front, back, turned, close-up, true size beside a coin, in a scene, and a card with the facts. On white, 1200 × 1800 or square, with words for the page.'], scMonth:['A month of posts', [], 'Twelve posts at once from your newest minis: pictures, films and words, with a day for each and a calendar that reminds you.'], scKit:['Post kit', [], 'Pictures in every format, a film and the words with hashtags in Turkish and English, made in one go.'], scFar:['From across the table', [], 'Shows a mini as the others at the table see it, from 80 cm away in dim light, and marks the details that get lost.'], scMap:['Stand them in a dungeon', [], 'Puts these minis into a dungeon with walls and torches. Turn it in 3D and take a picture.'], tm3:['Stand it up in 3D', [], 'The whole map as it will stand on your table, with the real models of the walls.'], tmNight:['Torchlight', [], 'Turns the daylight off. Torches and lava light the map.'], tmShot:['Picture of this view', [], 'A large picture for posts or to show your players.'], tmFilm:['A film of this map', [], 'The camera looks at the map from above, dives in, flies past your minis and through the doors, and rises again. Saved as a video for a story or a post.'], tmLong:['Long pieces', [], 'As few parts as possible, up to six squares long with doors and windows in them, made for this map. The number under the foot is on the building plan.'], tmOne:['Pieces to use again', [], 'Every wall and door on its own and the same everywhere, for any map you build later.'], tmEdgeW:['Walls around it', [], 'Standing walls on every edge of the floor that has nothing on it yet. Doors stay where they are.'], tmSeed:['Other stones', [], 'The same map with stones, boards and waves laid differently.'], tmPlanBtn:['Building plan', [], 'The map with the number of every tile and the places of the clips. The same numbers are under the tiles.'], tmTest:['Test the fit first', [], 'A few small tiles, a wall and a door, with three different fits: marked with holes on the clips, or numbered 1 to 3 under the tiles. Set the play that sits best before you print a whole map.'], monoOn:['One colour, to paint yourself', [], 'The mini prints in one go from one spool. Its lines stay as grooves, front and back, and every colour keeps its own height, so the paint finds its edges.'], monoGuide:['Painting guide', [], 'A card with the paints this mini needs, the order to use them in, and where each one goes.'], tmPaintG:['Painting guide', [], 'For a print in one colour: which paints every ground, wall and thing needs, step by step with pictures, as a PDF to print.'], tmMono:['One colour', [], 'Stone, wood and all other textures are cut in as real recesses, and so are the words underneath. One spool, no colour changes, and ready to paint.'], tmClips:['Clips', [], 'Loose clips from below. The tiles are flat all round, and a tile lifts out of the middle.'], tmLock:['Locking edges', [], 'Tabs and gaps in pixel shape on every edge, like a jigsaw. No loose parts, and any edge fits any other in any rotation.'], tmMagnets:['Magnets', [], 'Pockets for small magnets behind every edge. Tiles snap together by themselves and come apart again just as quickly.'], tmLow:['Low walls', [], 'About 3 cm. Easy to see and reach over.'], tmFull:['Full height', [], '2 inches, or 10 feet in the game. A mini of Medium size fits through the doors.'], tmLoose:['Set of loose tiles', [], 'Tiles of one ground in several sizes, for building any room you like. No map needed.'], tmVtt:['Map with walls', [], 'One file with the picture, the grid and the walls, for online tables that import Universal VTT maps. Secret doors go in as walls.'],
  vxOne:['One piece', [], 'One solid piece, without supports. It is cheapest in one colour: in all colours every layer changes colour.'], vxEdge:['Edges of the plates', [], 'Where two plates meet, one sees the edge of one of them. In its colour: the plates are brown, grey or whatever the piece has most of, and only the lines are black. Black: the plates are black inside, as on the first kits.'], veBrick:['Brick set', [], 'Cuts the piece into bricks with studs, in seven sizes, and shows every building step.'], vxTwo:['Two halves', [], 'Cut through the middle: front and back print flat, without supports, and small pins hold them together. Best for round figures.'], rdRound:['How round', [], 'How deep the figure gets: every part gets as deep as it is wide, times this.'], rdBlack:['Black outline all around', [], 'Off: the outline takes the colour beside it, so that the sides are coloured. On: it stays black.'], vxCard:['Kit card', [], 'The piece as flat parts on a card with its name. All colours, few colour changes, and the card stores the parts.'], vxLoose:['Loose parts', [], 'The parts of the kit without a card: the least filament.'], vxSteps:['Building steps', [], 'Every step as a picture, in the right order. Save it as a leaflet to give away with the kit.'], vxMore:['Other 3D pieces', [], 'All 27 pieces, from the throne to the pine, as 3D pieces or kit cards.'], vxTest:['Test the fit', [], 'Four small cards with different room around the tabs. The one that goes together by hand and still holds is right for your printer.'],
  tmF3Flat:['Flat', [], 'Things stand as flat drawings on a foot, front and back, like your minis.'], tmF3One:['3D', [], 'Things as solid pixel-art models, each in one colour, so nothing changes colour.'], tmF3Kit:['Kit cards', [], 'Things as flat parts on cards, in all colours. Push the parts out and press them together.'], tmF3Loose:['Loose parts', [], 'The same kits without cards: the least filament.'],
  kMore:['More from one drawing', [], 'A pin badge, a pair of earrings, a bookmark, a cake topper, a cookie cutter, a stamp or a small lamp. All of them print flat, without supports.'],
  vDesk:['On your own desk', [], 'An iPhone or iPad shows this mini in its true size on the table in front of you, through the camera. On a computer you get a code to scan.'],
  tmDesk:['On your own desk', [], 'An iPhone or iPad shows the whole map in true size on the table in front of you, with its walls, things and minis.'],
  veDesk:['On your own desk', [], 'An iPhone or iPad shows this piece in its true size on the table in front of you, through the camera.'],
  scDesk:['On your own desk', [], 'An iPhone or iPad shows all minis of the picture in true size on the table in front of you, through the camera.'],
  galAsk:['Let a customer choose', [], 'Pick some minis and send a link. The customer ticks the ones they like on a small page, and their list comes back to you as an order.'],
  toSwap:['Weapons to swap', [], 'The hand of the mini gets a small peg. Swords, staffs and shields print on their own and can be pushed onto it.'],
  czOpen:['Chess set', [], 'Six minis for each side, with heights by rank and two base colours, a board in four parts and a box.'],
  kArm:['Weapon to swap', [], 'A sword, staff or shield as a piece of its own, with a hole for the peg on the hand of a mini.'],
  kCoin:['Coin', [], 'Round and in one colour, with the lines of the drawing cut in, and a magnet in the back if you like.'],
  kGift:['For presents and doors', [], 'A pixel ornament with a frame and a banner for the tree, a tag for presents with a name, or a sign for the door handle.'],
  kRing:['Ring', [], 'Goes around the base of a mini: a word all round, or a small sign with your drawing or a number. For conditions, clans and turn order.'],
  toFew:['Fewer colours', [], 'Joins the colours that look most alike, until one print is enough. You can choose which ones.'],
  toClans:['Gang colours', [], 'The same mini in several clans, each in the colour of one of your spools, ready for the plates.'],
  edSize:['Size up', [], 'Draws this mini again with twice as many pixels, for the next larger size: lines one pixel wide, sharp corners and smooth slants, front and back.'],
  edShade:['Light and shadow', [], 'Gives the colours you choose a lighter and a darker tone from your spools, front and back, always from the same side.'],
  edPose:['New pose', [], 'Raise an arm, lower a weapon, turn the head: draw a loop around the part and turn it. The outline closes again, front and back.'],
  edMove:['Moving arm', [], 'Draw a loop around an arm, a wing or a tail: it prints as a piece of its own, turns on a peg and stays on with a cap.'],
  edParts:['Parts shelf', [], 'Hats, hair, horns, beards, tails, things for the hands, capes and wings to put on your drawing, front and back. You can also build a hero from scratch, change its arms and colours, and keep parts cut out of your own minis.'],
  edRear:['First draft of the back', [], 'Draws the back from the front: the face disappears, and hair, hood, cloak and armour close over it. You only correct the rest.'],
  scAlive:['Moving mini', [], 'Makes a mini breathe, blink, glow and beat its wings: as a GIF, a video for Instagram, a moving token for an online table, or a sheet of frames.'],
  veNew:['A new piece', [], 'Start empty, from one of your drawings, or from a throne, a chest or another piece that you change.'], veMake:['Make the piece', [], 'Opens it in the Mini Maker: in one piece, as a kit card, or as loose parts, with sizes, weight and print files.'],
  vePencil:['Pencil', [['B']], 'Draws in this layer. The number beside “Layers at once” says how many layers it draws at the same time.'], veEraser:['Eraser', [['E']], 'Takes voxels away. On the surface it digs into the piece. The right mouse button erases too.'], veFill:['Colour fill', [['G']], 'Fills what hangs together in one colour. On the surface it stops at edges.'],
  veRect:['Rectangle', [['U']], 'Drag a rectangle. With several layers at once it becomes a box.'], veEllipse:['Ellipse', [['O']], 'Drag an ellipse. With several layers at once it becomes a pillar. Hold Shift for a circle.'], veMove:['Move the piece', [['V']], 'Drag the whole piece over the grid.'],
  veCopy:['Copy the layer', [['C']], 'Copies this layer to the next one and goes there: the quickest way up.'], veTurn:['Quarter turn', [['R']], 'Turns the piece by a quarter.'], veFlip:['Mirror', [['H']], 'Mirrors the piece from left to right, as you see it now.'], veClear:['Empty the layer', [['Del']], 'Takes everything out of this layer.'],
  veSide:['Where you look from', [['P']], 'From above you build floor by floor. From the front, the back and the sides you draw the walls and what is on them.'], veMode:['Layer or surface', [], 'Layer: you draw on one slice of the piece. Surface: you paint on everything you can see from this side.'], veDeep:['Layers at once', [], 'Draws in several layers at the same time: upwards from above, otherwise into the piece.'],
  veUnder:['The layer behind', [], 'Shows the layer below or behind this one faintly, so that you can follow it.'], veCut:['Cut it open', [], 'Hides everything in front of the layer you are drawing on.'], veKit:['Kit card', [], 'Finds flat parts for your piece by itself, lays them on a card and shows how they go together.'], veMap:['Stand it on a map', [], 'Your piece becomes one of the things of the Terrain Maker, on the map, in 3D and on the plates.'], vxEdit:['Draw on it', [], 'Opens this piece in the Voxel Editor, to change it or to make one of your own from it.'],
  tmWorld:['The wide world', [], 'A whole land of hexes: forests, mountains, rivers and towns. Print it as tiles that hook together or as a map on paper, and travel through it day by day.'],
  hTale:['One evening’s adventure', [], 'Eight stories for one evening, each in three places. It rolls the monsters for your heroes, draws the maps, and makes a booklet you can print and fold.'],
  hEnc:['Build an encounter', [], 'Choose how many heroes there are, their level and a theme. It picks monsters worth the right number of points, with your minis, and sets them up on a map, on the plates or on a fight sheet.'],
  prtDice:['Surprise me', [], 'Rolls a hero from the ready-made figures and parts, in colours that go together.'],
  edMix:['Mix two minis', [], 'Puts the head of one mini on the body of another, front and back, and opens the result as a new drawing.'],
  edOutline:['Auto-outline', [], 'Wraps the drawing in the base-layer colour so it prints as the bottom layer.'],
  edGround:['Add ground line', [], 'Adds a flat row under the feet, or trims an existing one, so the figure stands on its tab and the line fits on the base.'],
  edResize:['Resize canvas', [], 'Applies the width and height above, keeping the drawing where you chose.'],
  edRecommend:['Use recommended size', [], 'Sizes the canvas for the chosen mini size.'],
  edNew:['New drawing', [], 'Starts with an empty canvas. If the current drawing has changes, it is put away in My minis first.'],
  edBackFront:['Start from the mirrored front', [], 'Copies the front\'s colours onto the back as a starting point.'],
  edBackReset:['Reset to base colour', [], 'Paints the whole back in the base colour.'],
  edSavePal:['Save current colours', [], 'Saves these colours as a palette in this browser.'],
  edToMini:['Make the mini', [['Alt', '2']], 'Opens this drawing in the Mini Maker, where you choose the size, layers and base.'],
  edFixSave:['Save the correction', [['Ctrl', 'S']], 'Your version takes the place of the drawing in the Gallery, in every tool. The original can come back at any time.'],
  galFixSave:['Corrections as a file', [], 'Open the file in the Forge on another device and the corrections are there too. With a key from GitHub they become part of the Gallery for good by themselves.'],
  edGalAdd:['Keep in My minis', [['Ctrl', 'S']], 'Keeps this mini with its print settings on this device. Press it again after changes to update it.'],
  edQR:['Link and QR code', [], 'Puts the whole drawing into a link and a QR code, so another phone, iPad or computer can open it.'],
  find:['Find anything', [['Ctrl', 'K']], 'Searches tools, actions, your minis and the Gallery.'],
  spin:['Turntable', [], 'Turns the mini slowly. Drag it to stop.'],
  viewReset:['Reset the view', [], 'Back to the first angle and zoom. Double-clicking the mini does the same.'],
  miniUndo:['Undo', [['Ctrl', 'Z']], 'Steps back one change to the print settings or colours.'],
  miniRedo:['Redo', [['Ctrl', 'Shift', 'Z']], 'Brings back the change you undid.'],
  upFront:['Open artwork', [], 'Opens an SVG or a pixel-art picture. Pick two files to load the front and the back together.'],
  shareImg:['Share a picture', [], 'A square picture of the 3D mini for Instagram, WhatsApp or your photos.'],
  plMag:['Magnets under the bases', [], 'Round pockets for disc magnets in the bottom of every round base: one under a Medium mini, two under Large, three under Huge, four under Gargantuan. Glue them in with the marked side down.'],
  toFly:['Flying stand', [], 'A slim stand that lifts this mini 3 to 12 cm: a whirlwind, flames, a thunderbolt, magic or a stone pillar, with the height in feet on it. The mini stands on a small platform with its own base on, so it can land any time.'],
  tmPaper:['The map on paper', [], 'A PDF in true size, whole squares on every page, to cut, glue and play on tonight. The minis of the map can come along as paper minis.'],
  tmSq:['Magnets under the squares', [], 'A pocket under the middle of every square. Minis with a magnet in the base then hold on their square, even when the table shakes. Glue the magnets in with the marked side down, as in the bases, and only where you want them.'],
  plBox:['Box for these', [], 'Opens the Box Maker with a slot for every mini on the list, at their real sizes.'],
  toPlate:['Add to plate', [], 'Puts this mini on the plate planner, next to the others you want to print.'],
  dl:['Print files', [], 'One STL per colour, a colour 3MF, the artwork and a ready Bambu Studio project for the X2D, in one zip.'],
  toEditor:['Edit the drawing', [['Alt', '1']], 'The drawing and the mini are the same thing: change one and the other follows.'],
  galStar:['Favourites only', [], 'Shows only the minis you marked with a star.'],
  edSvg:['Save SVG', [], 'Pixel SVG that the Mini Maker reads directly.'],
  edPng:['Save PNG', [], 'PNG at the chosen scale. The Mini Maker\'s picture import reads it back.'],
  edSvg2:['Save front + back SVG', [], 'Saves both faces at once: name.svg and name_back.svg, the back seen from behind on the same canvas.'],
  edPng2:['Save front + back PNG', [], 'Saves both faces at once as PNG at the chosen scale: name.png and name_back.png.'],
};
function tipInfo(el) {
  const id = el.dataset.tip;
  if (el.dataset.q && +el.dataset.q === RAISED) return {name:T('Raised outline'), keys:[['R']], desc:T('Paints base-colour pixels that print raised on the front, like ear holes or belt edges. In the Mini Maker they get their own step, or sit with the colours.')};
  if (el.dataset.q) { const i = +el.dataset.q; return {name:i === 1 ? T('Base layer / outline') : T('Colour {0}', i), keys:[[String(i)]], desc:T(i === 1 ? 'Draws in the base colour: the outline and the bottom layer of the print.' : 'Draws with this colour. Change it in the Colours panel.')}; }
  if (id === 'brush') { const b = +el.dataset.b; return {name:T('Brush {0} × {0}', b), keys:[['['], [']']], desc:b === 1 ? T('Pencil, eraser and shape lines are 1 pixel wide.') : T('Pencil, eraser and shape lines are {0} pixels wide.', b)}; }
  const t = TIPS[id]; if (!t) return null;
  const sel = !!(E.sel || E.float), o = {name:T(t[0]), keys:t[1], desc:T(t[2]), note:''};
  if (id === 'sym' || id === 'grid') o.note = T(id === 'sym' ? (E.sym ? 'On' : 'Off') : (E.grid ? 'On' : 'Off'));
  else if (id === 'undo' && !E.undo.length) o.note = T('Nothing to undo yet.');
  else if (id === 'redo' && !E.redo.length) o.note = T('Nothing to redo.');
  else if (id === 'paste' && !newestClip()) o.note = T('Copy or cut something first.');
  else if (['copy', 'cut', 'delete', 'flipH', 'flipV'].includes(id) && !sel) o.note = T('Nothing selected: applies to the whole drawing.');
  else if (id === 'edAddCol' && E.pal.length >= 8) o.note = T('All 8 slots are in use.');
  return o;
}
const tipEl = document.createElement('div'); tipEl.className = 'tip'; tipEl.id = 'edTip'; tipEl.setAttribute('role', 'tooltip'); tipEl.hidden = true; document.body.appendChild(tipEl);
let tipT = 0, tipOn = null, tipWarm = 0;
const kname = k => MAC ? ({Ctrl:'⌘', Shift:'⇧', Del:'⌫'}[k] || k) : T(k);
function showTip(el) {
  const o = tipInfo(el); if (!o || !el.isConnected || el.closest('[hidden]')) return;
  const keys = o.keys.map(c => c.map(k => `<kbd>${esc(kname(k))}</kbd>`).join(MAC ? '' : '<span>+</span>')).join('<span class="or">/</span>');
  tipEl.innerHTML = `<div class="th"><b>${esc(o.name)}</b>${keys ? `<span class="tk">${keys}</span>` : ''}</div><p>${esc(o.desc)}</p>${o.note ? `<p class="tn">${esc(o.note)}</p>` : ''}`;
  tipEl.hidden = false; tipEl.style.left = '0px'; tipEl.style.top = '0px';
  const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight, vw = document.documentElement.clientWidth, vh = innerHeight;
  const below = r.bottom + 8 + h <= vh - 6 || r.top - 8 - h < 6, x = Math.min(Math.max(6, r.left + r.width / 2 - w / 2), vw - w - 6);
  tipEl.style.left = x + 'px'; tipEl.style.top = (below ? r.bottom + 8 : r.top - 8 - h) + 'px';
  tipEl.dataset.side = below ? 'below' : 'above'; tipEl.style.setProperty('--ax', Math.min(Math.max(12, r.left + r.width / 2 - x), w - 12) + 'px');
  if (tipOn && tipOn !== el) tipOn.removeAttribute('aria-describedby');
  tipOn = el; el.setAttribute('aria-describedby', 'edTip');
}
function hideTip() { clearTimeout(tipT); if (!tipEl.hidden) { tipEl.hidden = true; tipWarm = performance.now() + 600; } if (tipOn) tipOn.removeAttribute('aria-describedby'); tipOn = null; }
function queueTip(el, delay) { clearTimeout(tipT); if (performance.now() < tipWarm || !tipEl.hidden) { hideTip(); showTip(el); } else tipT = setTimeout(() => showTip(el), delay); }
const tipRoot = document.body;
tipRoot.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const el = e.target.closest('[data-tip]'); if (el && el !== tipOn) queueTip(el, 450); });
tipRoot.addEventListener('pointerout', e => { const el = e.target.closest('[data-tip]'); if (el && !el.contains(e.relatedTarget)) { clearTimeout(tipT); if (tipOn === el) hideTip(); } });
tipRoot.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') hideTip(); }, true);
tipRoot.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el && el.matches(':focus-visible')) queueTip(el, 0); });
tipRoot.addEventListener('focusout', () => hideTip());
/* touch: press and hold a tool to read its tooltip without using it */
let tipHold = null;
tipRoot.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; const el = e.target.closest('#edBar [data-tip], #edOpts [data-tip], .zoombar [data-tip]'); if (!el) return;
  hideTip(); tipHold = {el, x:e.clientX, y:e.clientY, shown:false, t:setTimeout(() => { tipHold.shown = true; showTip(el); }, 500)}; });
tipRoot.addEventListener('pointermove', e => { if (tipHold && !tipHold.shown && Math.hypot(e.clientX - tipHold.x, e.clientY - tipHold.y) > 10) { clearTimeout(tipHold.t); tipHold = null; } });
tipRoot.addEventListener('pointercancel', () => { if (tipHold) clearTimeout(tipHold.t); });
tipRoot.addEventListener('pointerup', () => { if (tipHold) { clearTimeout(tipHold.t); if (tipHold.shown) setTimeout(hideTip, 1600); } });
tipRoot.addEventListener('click', e => { if (tipHold) { const held = tipHold.shown && tipHold.el.contains(e.target); tipHold = null; if (held) { e.preventDefault(); e.stopPropagation(); } } }, true);
tipRoot.addEventListener('contextmenu', e => { if (e.target.closest('#edBar [data-tip], #edOpts [data-tip], .zoombar [data-tip]') && tipHold) e.preventDefault(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && tipOn) hideTip(); }, true);
addEventListener('scroll', hideTip, true); addEventListener('resize', hideTip); addEventListener('blur', hideTip);

/* ---------- rows that scroll sideways, with a mouse or touchpad ---------- */
// On a phone these rows are swiped. With a mouse the wheel scrolls them sideways (at either end it scrolls the page as
// usual), and dragging with the mouse scrolls them too; a click that did not move still clicks.
function sideScroll(el) {
  if (!el || el.__side) return; el.__side = true;
  const over = () => el.scrollWidth > el.clientWidth + 1;
  el.addEventListener('wheel', e => { if (e.ctrlKey || !over()) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, px = d * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientWidth : 1);
    const max = el.scrollWidth - el.clientWidth; if (!px || (px < 0 && el.scrollLeft <= 0) || (px > 0 && el.scrollLeft >= max - 1)) return;
    e.preventDefault(); el.scrollLeft = Math.max(0, Math.min(max, el.scrollLeft + px)); }, {passive:false});
  let d = null;
  el.addEventListener('pointerdown', e => { d = null; if (e.pointerType !== 'mouse' || e.button !== 0 || !over()) return; d = {x:e.clientX, s:el.scrollLeft, id:e.pointerId, moved:false}; });
  el.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; try { el.setPointerCapture(d.id); } catch (er) {} el.classList.add('sidedrag'); }
    if (d.moved) { el.scrollLeft = d.s - dx; e.preventDefault(); } });
  const end = e => { if (!d || (e && e.pointerId !== undefined && e.pointerId !== d.id)) return; if (d.moved) { el.__dragged = Date.now(); el.classList.remove('sidedrag'); } d = null; };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
  el.addEventListener('click', e => { if (el.__dragged && Date.now() - el.__dragged < 300) { e.preventDefault(); e.stopPropagation(); el.__dragged = 0; } }, true);
}

