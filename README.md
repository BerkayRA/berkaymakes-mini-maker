# BerkayMakes Forge

Draw pixel art, see it as a layered 3D tabletop mini while you draw, and get it ready to print. Everything runs in the browser, on your own device.

**Open it:** https://berkayra.github.io/berkaymakes-mini-maker/

| Tool | What it does |
| --- | --- |
| Pixel Editor | Draw the front and the back of a mini, with checks for a 0.4 mm nozzle and a live 3D preview; or put the head of one mini on the body of another |
| Mini Maker | Turn a drawing, an SVG or a pixel-art picture into a layered mini: size, layers, colours, and a base with a plain or textured top (cobbles, planks, grass, lava, water and more); or make it a keychain, a fridge magnet or a numbered token, and check that it fits a vending machine's capsule |
| Plate Planner | Put many minis on one plate, grouped so the fewest spools are open |
| Showcase | Pictures, turntable videos and making-of films for posts, stories and listings |
| Cards and Labels | Mini cards, box labels, price tags, paper minis and a catalogue as PDF |
| Workshop | Filament spools, prices, orders and a print log |
| Box Maker | Carry boxes with slots, wells, trays and seven kinds of lid; minis from the other tools go in at their real sizes |

An old iPad or iPhone (iOS 9 and later) gets **Forge Classic** at the same address: a small drawing board that hands its minis over with a QR code.

The suite has separate layouts for computers, iPad and iPhone, works in English and Turkish, and works offline. On iPhone and iPad: Share, then Add to Home Screen. In Chrome or Edge on a computer: the install button in the address bar.

## Working on it

The app is plain HTML, CSS and JavaScript. The sources are in `src/`; `index.html` and `sw.js` are built from them.

```
npm i esbuild typescript@5
node tools/build.mjs
```

[src/README.md](src/README.md) explains how the parts fit together.
