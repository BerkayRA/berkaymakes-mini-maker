# How the source fits together

`node tools/build.mjs` puts everything here into one `index.html` and writes `sw.js`. Without esbuild it still works, the page is only larger.

- `page.html` is the frame: head, side rail, phone tab bar, dialogs. It picks the layout before the first paint (`f-phone`, `f-pad` or `f-desk` on `<html>`).
- `views/*.html` hold one screen each. A view with `data-view="plates"`, `showcase`, `cards` or `workshop` gets its button in the rail by itself.
- `css/forge.css` has the colours, type and controls for both themes, `shell.css` the frame, `views.css` the screens. Files named `tool-*.css` are added after them.
- `js/NN-name.js` are joined in filename order inside one block, so they share names. A file may only use names from earlier files while it loads; inside functions the order does not matter.
- `icons.json` is used as `{{i:name}}` in HTML and `ic('name')` in JavaScript.
- `i18n/*.json` maps English to Turkish. English text in the page is the key; in JavaScript wrap it in `T('…')`.
- `box/` is the Box Maker, a page of its own at `/box/` in the same shell. `layout.js` places the compartments and is used by the page and the engine; `solid.js` builds the solid parts, STL and 3MF; `worker.js` runs both beside the page (built into `box/engine.js` with manifold and fflate); `app.js`, `view.js` and `start.js` are the page. Minis arrive through the `boxlist` entry in the shared IndexedDB store.
- `sw.js` keeps the app and the Box Maker offline. Data files are requested as `name?v=checksum`, so a new version never mixes with older data.

`tools/build.mjs --offline OUT.html` makes one self-contained page that opens without a server.
