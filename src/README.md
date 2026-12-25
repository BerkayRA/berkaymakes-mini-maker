# How the source fits together

`node tools/build.mjs` builds `index.html`, `box/`, `archive/index.html` and `sw.js` from the files here. It needs esbuild, and TypeScript for the small edition (`npm i esbuild typescript@5`).

- `page.html` is the frame: head, side rail, phone tab bar, dialogs. It picks the layout before the first paint (`f-phone`, `f-pad` or `f-desk` on `<html>`).
- `views/*.html` hold one screen each. A view with `data-view="plates"`, `showcase`, `cards` or `workshop` gets its button in the rail by itself.
- `css/forge.css` has the colours, type and controls for both themes, `shell.css` the frame, `views.css` the screens. Files named `tool-*.css` are added after them.
- `js/NN-name.js` are joined in filename order inside one block, so they share names. A file may only use names from earlier files while it loads; inside functions the order does not matter.
- `js/06b-top.js` makes the textured base tops, `06c-kinds.js` the keychains, magnets and tokens, `06d-capsule.js` checks the size against a capsule, `14d-tape.js` remembers the strokes of a drawing on this device for the making-of film (`23b-making.js`), and `25b-mix.js` mixes two minis.
- `icons.json` is used as `{{i:name}}` in HTML and `ic('name')` in JavaScript.
- `i18n/*.json` maps English to Turkish. English text in the page is the key; in JavaScript wrap it in `T('…')`.
- `box/` is the Box Maker, a page of its own at `/box/` in the same shell. `layout.js` places the compartments and is used by the page and the engine; `solid.js` builds the solid parts, STL and 3MF; `worker.js` runs both beside the page (built into `box/engine.js` with manifold and fflate); `app.js`, `view.js` and `start.js` are the page. Minis arrive through the `boxlist` entry in the shared IndexedDB store.
- `archive/` is the version browser at `/archive/`: `app.js` has the list, the comparisons, the figures and the timeline, `start.js` the start and the offline list, `worker.js` unpacks and zips beside the page. The same source also makes a page for one family and an offline file (`archivePage` in `tools/build.mjs`).
- `classic/` is Forge Classic, a small drawing board for Safari 9 and later (old iPads). It is turned into ES5, keeps itself offline with an application cache, and older browsers are sent to it by two short scripts at the top of the other pages. It shares the link and QR code functions, so minis move both ways as links.
- `sw.js` keeps every page offline. Data files are requested as `name?v=checksum`, so a new version never mixes with older data.

`tools/offline.mjs forge OUT.html` and `tools/offline.mjs box OUT.html` make one self-contained page each that opens without a server. In one folder with `forge-offline.js` they link to each other.
