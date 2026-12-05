# Strata Energy: launch and reservation site for a solid-state home battery

**Live:** https://isaiahbjork.github.io/strata-energy/

A launch and reservation site for Strata One, a solid-state home battery ("The battery that outlasts the house."). The site is built around one product model. The same procedural model drives the live exploded view, and is path traced into every still and photo composite, so the product never changes shape from image to image.

## What's on it

| Page / section | What it does |
|---|---|
| **Brand** | The mark is three runs joined at alternate ends, wired like cells in series. It's etched on the product, used as the favicon, and it is the "s" of the wordmark ("trata" outlined from Archivo at a fixed width and weight, no font at runtime). Type is Archivo (variable width) plus Martian Mono. Colour tokens are named after the finishes and the walls: Frost, Graphite, Plaster. Charge cyan appears only where something is live. |
| **The gauge** | The product's 8-segment charge strip, one segment per ceramic plate, is also the site's motion language: the nav scroll-progress gauge, the hero readout, the Inside progress, the button hover, the day-clock thumb and the reserve-page step indicator. |
| **Hero** | A path-traced unit composited into a real plaster-wall photo. On load the strip fills segment by segment to 87%, through an additive light layer clipped from the bottom, while the readout counts to "87% · 2.3 days of essentials". Then it breathes. The light layer is built from the lit segments themselves, so no render noise lands on the face. On mobile, the H1, photo and CTA are all above the fold at 390 × 844, and the readout sits on the wall beside the unit. |
| **01 Inside Strata** (420vh sticky) | The live three.js model explodes on scroll into its parts: the layered casing, controller, inverter (toroids, capacitors, heatsink), eight ceramic plates on copper busbars, the graphite-finned spreader, and the rear plate with gasket and fasteners. Chip labels track each part. The left column shows the active part's key number. At the end the unit reassembles and lands on the garage wall of the house elevation. |
| **02 A day with Strata** | The same house drawing, now with a 24-hour energy model (`src/day-model.js`): scroll or drag the clock. The caption shows which beat it belongs to, and the timeline marks each beat. The live labels sit clear of the sun's path; on phones they move out of the drawing into a row under it. |
| **The gauge band** | A full-bleed path-traced macro of the strip and the machined layers. |
| **03 Safety** | The cell-failure comparison leads with numbers that count as the diagram plays: peak temperature and how much of the pack still works (600+ °C and 0 of 24 cells, against 38 °C and 7 of 8 plates). Strata is drawn as what it is, eight plates in series with the failed one bridged out. Then a comparison table with insurer flags. On mobile the table switches between LFP, NMC and gas instead of stacking 20 cards. |
| **04 On the wall** | A full-bleed exterior composite (Graphite under palm shade). Then a set of stills that all hang on the page's own plaster: the two finishes side by side from one camera, three details of the same model (the 165 mm profile, the etched mark, the single conduit on the underside), the two-slab 30 kWh, and the garage composite. Then the quote, the path-traced exploded still, the reservation count and honest certification states. |
| **05 Sizing** | A capacity radio group switches the rendered unit at true relative size, the days of essentials, and bars for essentials and the whole house on a 4-day scale. |
| **FAQ → CTA → footer** | FAQ with a sticky reserve note. The CTA is a Graphite composite on board-formed concrete. The footer has the sign-up form, product, reserve and company links, and the legal page. |
| **Reserve** (`preorder.html`) | Plaster page. A sticky column holds the rendered product (six states: 10/20/30 kWh × Frost/Graphite, one camera so the sizes are true) and the estimate breakdown with the $499 button. The form has capacity rows, rendered finish swatches, a zip lookup returning up to 3 installers with distance and first visit week, and fields set like lines on a spec sheet: a label, a line that thickens on focus, and a segment at the end that lights when the entry is valid. A timeline, a confirmation state with the place in line, a step gauge in the nav, and an orthographic drawing beside the spec sheet. |
| **Legal** (`legal.html`) | Warranty, reservation terms, privacy and contact, in plain words. |
| **404** | "This page is at 0%." |

## How the images are made (all $0)

1. **One model**, `src/three/unit.js`. The spec is locked at the top of the file: radius, layers, panel inset, strip position and length, mark, gland, and the heights for 10/15/20 kWh.
2. **Path tracing** with three-gpu-pathtracer on WebGPU in headless Chrome: `tools/pt.html`, `tools/pt-shots.js`, `tools/pt-run.mjs`. Studio shots use a Poly Haven CC0 HDRI plus area lights, on a limewashed wall whose texture tiles without a seam and whose exposure lands just under the page's Plaster, so the stills sit on the page instead of in grey boxes. `&o=<json>` on `pt.html` overrides any shot setting for a quick low-sample preview.
3. **Composites** onto free Unsplash wall photos (`tools/composite.py`). The camera is matched to the photo. Shadows and the strip's spill come from the ratio of a with-unit pass to a without-unit pass. The unit is white-balanced to the photo, and its light pattern (palm shade, leaf dapple) falls on it too. Fireflies are removed.
4. **Export** to WebP at every size the pages use: `tools/export-images.py` and `tools/hero-export.py`.

## Build

- Vite + vanilla JS, multi-page. GSAP ScrollTrigger and Lenis. three.js r187 is loaded only after user intent.
- Shared partials (SVG sprite, footer, diagram cells) are injected by a small Vite plugin.
- Menus lock the page behind them: `lenis.stop()`, a fixed-body lock that works on iOS, overscroll containment, and the scroll position restored. The nav's blurred ground is a pseudo-element, so the fixed menu sheet is never trapped inside the bar.
- No `scroll-padding-top` anywhere; the anchor targets that need clearance under the fixed bar carry `scroll-margin-top`.
- Cross-document View Transition from the CTA product to the reserve page's product (Chrome, motion allowed).
- Reduced motion: no Lenis, no pinning, no 3D (the exploded still and list instead), the hero strip shown already lit, and the failure diagram at its end state.

## Lighthouse (live GitHub Pages, Lighthouse 12, mobile = Moto G Power on slow 4G)

| Page | Mobile Perf / A11y / BP / SEO | Desktop |
|---|---|---|
| Home | 100 / 100 / 100 / 100 (LCP 1.5 s, TBT 10 ms, CLS 0) | 100 / 100 / 100 / 100 |
| Reserve | 100 / 100 / 100 / 100 (LCP 1.5 s, CLS 0) | 100 / 100 / 100 / 100 |

Reports are in `lighthouse/`. Measured on 5 December 2026.

## Run it

```sh
npm install
npm run dev                                         # http://localhost:5186
npm run build                                       # dist/ with base /strata-energy/
./tools/deploy.sh                                   # source → main, dist → gh-pages of github.com/isaiahbjork/strata-energy
npx vite --config tools/vite.render.config.js       # :5188, renderer server (no HMR)
BASE=http://localhost:5188 node tools/pt-run.mjs studio-frost detail-mark cfg-frost-20 hero:mask hero:plate hero
python3 tools/composite.py hero-off tools/bg/sun-07-flip.jpg tools/out/hero-base.jpg --led hero ...
python3 tools/export-images.py && python3 tools/hero-export.py
```

HDRIs go in `tools/hdr/` (not committed). See CREDITS.md for photo sources.

Strata Energy, its specs, people and installers are invented for this site.
