# Strata Energy

The launch and reservation site for Strata One, a solid-state home battery ("The battery that outlasts the house"). The whole site is built around one procedural product model. The live exploded view uses that model directly, and every still and photo composite is path traced from it, so the product never changes between images.

![The charge strip fills to 87% on load, the battery explodes into its parts on scroll, then the capacity picker switches between 30 and 10 kWh](docs/scroll.gif)

**Case study (67 s)** · click the frame to play

[![Strata Energy case study video, 67 seconds](docs/case-study-poster.jpg)](https://isaiahbjork.github.io/strata-energy/case-study.mp4)

**Live site:** https://isaiahbjork.github.io/strata-energy/ · [Reserve page](https://isaiahbjork.github.io/strata-energy/preorder.html)

## What's inside

- **The loader and the gauge.** The product's 8-segment charge strip, one segment per ceramic plate, is the site's motion language. On load it fills segment by segment to 87%, through an additive light layer, while the readout counts to "2.3 days of essentials", and then it breathes. The same strip appears as the scroll-progress gauge, the button hover and the reserve-page step indicator.
- **Inside Strata.** A 420vh sticky section. The live three.js model explodes on scroll into its parts: the layered casing, the controller, the inverter, eight ceramic plates on copper busbars, the finned heat spreader and the rear plate, each with a chip label and a spec.
- **The kWh picker.** A capacity radio group switches the rendered unit at true relative size. It also updates the days of essentials and the glowing essentials and whole-house bars on a 4-day scale.
- **A day with Strata.** A 24-hour energy model (`src/day-model.js`) drives a house drawing: scroll or drag the clock.
- **Safety.** A cell-failure diagram counts as it plays (600+ °C and 0 of 24 cells, against 38 °C and 7 of 8 plates), with the failed plate bridged out.
- **The reserve flow** (`preorder.html`). A sticky column holds the rendered product in six states (three capacities × two finishes, one camera, so the sizes are true) and the estimate breakdown with the $499 deposit. The form covers capacity, finish swatches, a zip lookup and contact details.

## Screens

| Desktop | |
|---|---|
| ![Hero](docs/screens/desktop-1.jpg) | ![Inside Strata, exploded](docs/screens/desktop-2.jpg) |
| ![Sizing](docs/screens/desktop-3.jpg) | ![Reserve](docs/screens/desktop-4.jpg) |

| Mobile | | | |
|---|---|---|---|
| ![Hero](docs/screens/mobile-1.jpg) | ![Inside](docs/screens/mobile-2.jpg) | ![Sizing](docs/screens/mobile-3.jpg) | ![Reserve](docs/screens/mobile-4.jpg) |

## Stack

Vite 5 (multi-page), vanilla JavaScript, three.js r187, GSAP ScrollTrigger and Lenis. Stills are made with three-gpu-pathtracer (build time only) and composited in Python.

## How it's built

- **One model, every image.** `src/three/unit.js` is procedural three.js geometry with its spec locked at the top of the file: radius, layers, panel inset, strip position, mark, gland, and the heights for each capacity. The exploded view renders it live. `tools/pt.html`, `tools/pt-shots.js` and `tools/pt-run.mjs` path-trace the same model on WebGPU in headless Chrome for every studio still.
- **Physically matched composites.** `tools/composite.py` matches the camera to a real wall photo and renders the scene with and without the unit. Shadows and the strip's light spill come from the ratio of the two passes. The unit is then white-balanced to the photo, and the photo's own light pattern (palm shade, leaf dapple) falls across it.
- **three.js loads on intent.** The 3D chunk is fetched only after the first scroll, pointer or key event, so the hero costs no blocking time. The LCP element is the headline.
- **Shared partials.** A small Vite plugin injects the SVG sprite, the footer and the diagram cells into each page. A post-build step (`tools/inline-css.mjs`) inlines the stylesheet into each page to remove a render-blocking round trip.
- **Menus lock the page.** The lock uses `lenis.stop()`, a fixed-body lock that holds on iOS, and overscroll containment, and it restores the scroll position. There is no `scroll-padding-top`: anchor targets carry `scroll-margin-top`, so tabbing through the fixed bar never moves the page.
- **Cross-document View Transition** from the CTA product to the reserve page's product (Chrome, when motion is allowed).
- **Reduced motion.** No Lenis, no pinning and no 3D: an exploded still and a parts list replace them. The hero strip is shown already lit, and the failure diagram shows its end state.

## Performance

Lighthouse 12.8, mobile, on the live home page (measured 2026-12-05, median of three runs):

| Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|
| 99 | 100 | 100 | 100 | 1.9 s | 20 ms | 0 |

## Run locally

```bash
npm ci
npm run dev       # http://localhost:5186
npm run build     # dist/ with base /strata-energy/, stylesheet inlined
```

Rendering the stills (optional):

```bash
npx vite --config tools/vite.render.config.js           # renderer on :5188
BASE=http://localhost:5188 node tools/pt-run.mjs studio-frost detail-mark cfg-frost-20 hero
python3 tools/export-images.py && python3 tools/hero-export.py
```

`tools/deploy.sh` publishes the build to `gh-pages`.

## Credits

The background wall photos are from Unsplash (Unsplash License), and the HDRIs are from Poly Haven (CC0, offline only). Archivo and Martian Mono are SIL OFL. The product, mark and diagrams are original work. See [CREDITS.md](CREDITS.md).

Designed and built by [Isaiah Bjorklund](https://isaiahbjork.com).
