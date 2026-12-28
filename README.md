# Portfolio

Opening screen for a product design portfolio, prototype with a 3D lake. Plain HTML, CSS and JavaScript, with no build step: open `index.html`.

- `index.html`: the menu, the 3D stage, and the plain project list shown when 3D can't run
- `pages/`: one placeholder page per cottage and menu link
- `css/style.css`: type, colours and the placeholder pages
- `css/lake.css`: the opening screen
- `js/lake-models.js`: builds the islands, cottages, bridges and planting. Colours are at the top; island places and cottage directions are in `PLACES` and `COTTAGES`
- `js/lake.js`: light, water, camera, dragging, zooming and visiting a cottage
- `js/kenney-models.js`: the CC0 models, packed so the page also opens straight from disk
- `js/vendor/three.custom.min.js`: Three.js r188, only the parts used here
- `CREDITS.md`: models, licences and sources

## Updating Three.js

Only needed for a new version, or if the lake uses a part of Three.js that isn't in the file yet. Add the part to `js/vendor/three-entry.js`, then:

```bash
npm install --no-save three esbuild
```

```bash
npx esbuild js/vendor/three-entry.js --bundle --minify --format=iife --global-name=THREE --legal-comments=inline --outfile=js/vendor/three.custom.min.js
```
