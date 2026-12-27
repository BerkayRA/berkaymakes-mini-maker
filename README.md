# BerkayMakes Forge

Draw pixel art, see it as a layered 3D tabletop mini while you draw, and get it ready to print. Everything runs in the browser, on your own device.

**Open it:** https://berkayra.github.io/berkaymakes-mini-maker/

| Tool | What it does |
| --- | --- |
| Pixel Editor | Draw the front and the back of a mini, with checks for a 0.4 mm nozzle and a live 3D preview; put the head of one mini on the body of another; or dress it from the parts shelf: 48 hats, helmets, beards, weapons, shields, capes and wings that find their place on any mini, front and back, five plain figures to start from, parts cut out of your own minis, and a die that rolls a whole hero; then let a first draft of the back be drawn from the front: the face goes, hair, hood, cloak and armour close over it, and you correct the rest |
| Photo to mini | Turn a photo of a pet or a toy, or a child's drawing on paper, into pixel art with an outline: the figure is cut out on your device, and you choose the size and the colours |
| Mini Maker | Turn a drawing, an SVG or a pixel-art picture into a layered mini: size, layers, colours, and a base with a plain or textured top (cobbles, planks, grass, lava, water and more), a name around it, pockets for disc magnets below, or a slim strip instead; or make it a keychain, a fridge magnet, a numbered token or a condition ring that slips over a base; a pin badge, a pair of earrings, a bookmark, a cake topper with a name, a cookie cutter with a stamp for the lines inside, a stamp with a handle, or a small lamp that lets light through its pixels; lift it into the air on a stand of wind, flames or stone; or print it in one colour, with its lines as grooves, to paint it yourself |
| Plate Planner | Put many minis on one plate, grouped so the fewest spools are open; fill the empty corners with minis that run low, without one more colour change; a print calendar that lets long plates run at night and puts the times into your own calendar; send a whole list as a link |
| Terrain Maker | Paint floors, walls and doors on a 25.4 mm grid, raise squares in steps of 12 mm for stages, ledges and hills, or roll a random place: a dungeon that hides a trap or a treasure room now and then, a cave, a crypt, a tavern, a village street, a forest path or a ship's deck, each one furnished and with a name of its own; doors, barred doors and secret doors can really open: their leaves turn on two pins, without glue; trapdoors and false floors have a lid to lift, with spikes or a skull below; let the encounter builder choose monsters for a party (how many heroes, their level, how hard, and one of 14 themes, from a goblin ambush to a storm at sea), with your own minis, and set them up on such a place, on the plates or on a fight sheet to print; stand your minis on it and walk around it in 3D, by day or by torchlight; put the map on paper in its true size and play tonight; make a film in which the camera flies through the opening doors and past the minis, for a story or a post; print it as tiles on an exact 1 inch grid that hold together with clips, with locking edges or with magnets, walls, low or 2 inches high, that click onto their edges, and frames with brick, rock or board sides that lift the raised tiles; in several colours, or in one colour with the stone, wood and water carved in as real recesses and a painting guide that shows every step; or make a set of loose tiles; save it with walls, doors and lights for an online table. Its chests, thrones, market stalls, trees and 34 more things also come as solid 3D pixel art, in one piece or as kit cards: flat parts to push out and press together, with the building steps as pictures |
| Voxel Editor | Draw a 3D piece one layer at a time, with the brushes of the Pixel Editor and the piece turning beside the drawing: from above, from the front, the back or the sides, several layers at once, or straight onto the surface; start empty, from a drawing that gets thick, or from any of the 38 built-in pieces; it prints in one piece without supports, or the editor finds the flat parts of a kit by itself, with tabs, slots and pegs, lays them on a card and draws the building steps; your piece also stands on your maps |
| Showcase | Pictures, turntable videos and making-of films for posts, stories and listings: the drawing stroke by stroke, or the print layer by layer and colour by colour until the mini stands up; a kit with pictures, film and words in Turkish and English for one post; all pictures of a product page in one go (front, back, close-up, true size beside a coin, a card with the facts); round tokens for online tables; and moving minis that breathe, blink, glow and beat their wings on a small pixel stage: as a GIF, a video, a moving token or a sheet of frames |
| Cards and Labels | Mini cards and table tents that find their monster by its name and fill in armour class, hit points, speed and, if you like, the whole block on the back, from the free fifth edition rules of 2014 or 2024; monster sheets with the picture and boxes to tick off hit points; box labels, price tags, paper minis, sticker sheets with lines for scissors or a cutting machine, cards that close a bag, folding boxes with a window in the size of each mini and a scene behind it (a preview folds them up), a catalogue, and painting guides that show which paints a mini needs, in which order, and where; all as PDF |
| Workshop | One list of what is waiting today, filament spools, prices, orders, a stock that shows what is ready and what runs low, a till for market days that works without internet and reads the price tags with the camera of the phone, a stand of steps for the table with strips of names and prices for its edges and a sign on top, a print log with notes on how each test came out, the month in numbers (what came in, what it cost, what is left), what to ask in each shop after its commission and parcel, a diary of the capsule machine that says when it runs empty, print times that learn from your own printer, colour chips of every spool, a shop window that shows the minis with their prices on any screen, and sets for a capsule machine that are checked against the real inside of the capsule |
| Box Maker | Carry boxes with slots, wells, trays and seven kinds of lid; minis from the other tools go in at their real sizes. Trays that slide onto each other hold tiles, walls, cards, dice or a whole dungeon, with its plan on the lid and a booklet to print. A Dungeon Master’s box comes from a few numbers: heroes, monsters, a named place for every die, tokens and rings on edge like chips, cards, pens and a notebook |

An old iPad or iPhone (iOS 9 and later) gets **Forge Classic** at the same address: a small drawing board that hands its minis over with a QR code, and a shop window for a stall that shows minis with their prices, one after another.

The suite has separate layouts for computers, iPad and iPhone, works in English and Turkish, and works offline. On iPhone and iPad: Share, then Add to Home Screen. In Chrome or Edge on a computer: the install button in the address bar.

## Working on it

The app is plain HTML, CSS and JavaScript. The sources are in `src/`; `index.html` and `sw.js` are built from them.

```
npm i esbuild typescript@5
node tools/build.mjs
```

[src/README.md](src/README.md) explains how the parts fit together.

The names and colours of the paints come from [miniature-paints](https://github.com/Arcturus5404/miniature-paints) by Rick Fleuren (MIT licence, a copy is in `src/licences/`). The names belong to their makers; the Forge has no connection with them.

## Rules

The numbers of the monsters come from the free fifth edition rules.

This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
