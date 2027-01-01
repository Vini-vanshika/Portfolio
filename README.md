# Portfolio

Vanshika's portfolio: a 3D lake with a cottage for each kind of project. Plain HTML, CSS and JavaScript: open `index.html`. Nothing needs building except the case study pages, and only after you change their words or pictures (see below).

- `index.html`: the menu, the 3D stage, and the plain project list shown when 3D can't run. The links in that list are also where "Step inside" goes
- `projects/`: a folder per case study, and `build.js`, the one layout they all share
- `pages/`: placeholder pages for the menu links and for cottages without a case study yet
- `css/case-study.css` and `js/case-study.js`: the look of every case study (dark, in Instrument Sans), its Contents list and its carousel
- `css/style.css`: fonts, the colours for sunrise and sunset, and the inner pages
- `css/lake.css`: the opening screen
- `js/mode.js`: the Sunrise and Sunset switch, remembered between visits
- `js/paintings.js`: which painting hangs in which cottage, with its description
- `js/lake-models.js`: builds the islands, cottages, bridges, trees and easels. Colours are at the top; island places and cottage directions are in `PLACES` and `COTTAGES`; how many of each tree is in `GROVE`
- `js/lake-water.js`: the water, sky, sun, moon and ripples
- `js/lake-life.js`: fish, dolphins, fireflies and lamp glow. Their loops are in `LOOPS`
- `js/lake.js`: light, camera, dragging, zooming and visiting a cottage
- `js/kenney-models.js`: the CC0 models, packed so the page also opens straight from disk
- `js/vendor/three.custom.min.js`: Three.js r188, only the parts used here
- `CREDITS.md`: models, licences and sources

## Case studies

Each folder in `projects/` holds one project:

- `content.md`: all the words, used exactly as written
- `alt-text.md`: a description of each picture for screen readers
- `header-dark.jpg`: the large picture under the title, 16:9 and at least 2400 pixels wide. Phones show it at 4:3, trimmed at the sides
- `screens/` and `prototype.html`
- `index.html`: the finished page. Don't edit this one, it is replaced each time

The first sentence of each section becomes its large headline, so nothing is written twice. Each screen is shown once: beside its design decision, or else in the carousel. Decisions in a row with the same picture share it. Captions are the names in the `Carousel` list, numbered in the order they appear.

After changing words or pictures, run this (it needs [Node.js](https://nodejs.org)):

```bash
node projects/build.js
```

To add Gaming or E-commerce, make `projects/gaming/` or `projects/ecommerce/` with the same files and the same `##` headings (leave out any section you don't need), run the command, and point that project's link in the plain list in `index.html` to `projects/gaming/index.html` or `projects/ecommerce/index.html`. The "Next project" link appears by itself once there are two.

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
