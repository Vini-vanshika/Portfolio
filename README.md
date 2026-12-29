# Portfolio

Vanshika's portfolio: a 3D lake with a cottage for each kind of project. Plain HTML, CSS and JavaScript, with no build step: open `index.html`.

- `index.html`: the menu, the 3D stage, and the plain project list shown when 3D can't run
- `pages/`: one placeholder page per cottage and menu link
- `css/style.css`: fonts, the colours for sunrise and sunset, and the inner pages
- `css/lake.css`: the opening screen
- `js/mode.js`: the Sunrise and Sunset switch, remembered between visits
- `js/paintings.js`: which painting hangs in which cottage, with its description
- `js/lake-models.js`: builds the islands, cottages, bridges, trees and picture frames. Colours are at the top; island places and cottage directions are in `PLACES` and `COTTAGES`; how many of each tree is in `GROVE`
- `js/lake-water.js`: the water, sky, sun, moon and ripples
- `js/lake-life.js`: fish, dolphins, fireflies and lamp glow. Their loops are in `LOOPS`
- `js/lake-clay.js`: rounds and joins simple shapes into one smooth skin, like modelling clay. The characters are made with it
- `js/lake-people.js`: the character on each deck. Her colours are in `LOOK`, her places in `PLACES`, and what she holds, how her arms move and how far she may turn towards the cursor in `POSES`. `LOOP` is the length of each arm loop in seconds
- `js/lake.js`: light, camera, dragging, zooming and visiting a cottage
- `js/kenney-models.js`: the CC0 models, packed so the page also opens straight from disk
- `js/vendor/three.custom.min.js`: Three.js r188, only the parts used here
- `CREDITS.md`: models, licences and sources

## Changing the paintings

Put `painting-1.png` (Gaming), `painting-2.png` (Fintech) and `painting-3.png` (E-commerce) in `assets/paintings/`. Until then the earlier uploads, `assets/painting-1.jpeg` to `painting-3.jpeg`, are shown. If both are missing, a simple placeholder is.

## Updating Three.js

Only needed for a new version, or if the lake uses a part of Three.js that isn't in the file yet. Add the part to `js/vendor/three-entry.js`, then:

```bash
npm install --no-save three esbuild
```

```bash
npx esbuild js/vendor/three-entry.js --bundle --minify --format=iife --global-name=THREE --legal-comments=inline --outfile=js/vendor/three.custom.min.js
```
