# Layered Mini Maker — BerkayMakes

Forge 2.5D layered pixel-art tabletop miniatures in the browser: a base-colour slab, raised colour layers, an optional coloured back, a tab and a slotted round base. It comes with a pixel editor for drawing the front and back.

**Open it:** https://berkayra.github.io/berkaymakes-mini-maker/

**Box maker:** https://berkayra.github.io/berkaymakes-mini-maker/box/ designs 3D-printable carry boxes for the minis and their bases (slots, bulk slots with a click follower, base troughs or wells, sliding or hinged lid with BerkayMakes lid art). It exports an STL per part and a colour 3MF, and also works offline once opened.

## On the iPhone

1. Open the link above in **Safari**.
2. Tap **Share → Add to Home Screen**.
3. Open it once from the new icon while online; after that it also works offline.

**From Photos** (next to each Upload / Open button) opens the photo library.

## Files

| File | What it is |
| --- | --- |
| `index.html` | the app |
| `three.min.js` | three.js r128 (MIT), bundled so the app runs offline |
| `sw.js` | offline copy; bump `VERSION` when you change files so installed phones offer a reload |
| `manifest.webmanifest`, `*.png` | app name, colours and BerkayMakes icons |
| `box/` | the box maker: `index.html`, its own offline copy (`sw.js`, `manifest.webmanifest`) and bundled libraries in `box/vendor/` (three.js r170, manifold-3d 3.3.2, fflate 0.8.2, all MIT or Apache-2.0) |

[berkaymakes.vercel.app](https://berkaymakes.vercel.app) · [@berkaymakes](https://instagram.com/berkaymakes)
