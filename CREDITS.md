# Credits

## The product
Every image of Strata One comes from one model, `src/three/unit.js`, our own procedural three.js geometry with the locked spec at the top of the file. The live exploded view uses it directly. Every still is the same model path traced with three-gpu-pathtracer (MIT) on WebGPU: the hero, the gallery and its detail shots, the macro, the configurator states, the exploded still and the OG image (`tools/pt.js`, `tools/pt-shots.js`, `tools/pt-run.mjs`).

The in-home shots are composites. We render the unit with a camera matched to a real photograph, then render the same scene again without it. The shadows and the light from the strip come from the ratio of the two passes, and the unit is colour-matched to the photo (`tools/composite.py`).

## Background photographs (Unsplash licence, free to use)
- Hero, a plaster wall with window light and a leather chair, mirrored: [@breebuddy](https://unsplash.com/@breebuddy), [photo](https://unsplash.com/photos/a-chair-sitting-in-a-room-next-to-a-window-mhdDo2ndw2s)
- Stucco wall with palm shadows (exterior, Graphite): [@agatacreate](https://unsplash.com/@agatacreate), [photo](https://unsplash.com/photos/the-shadow-of-a-palm-tree-on-the-ground-kGXST_-n36w)
- Painted block wall with a fiddle-leaf fig (garage): [@shelter](https://unsplash.com/@shelter), [photo](https://unsplash.com/photos/green-plant-beside-white-wall-nPqsV8ar8TM)
- Board-formed concrete with leaf shadows (closing section): [@pawel_czerwinski](https://unsplash.com/@pawel_czerwinski), [photo](https://unsplash.com/photos/shadows-of-leaves-on-a-textured-wall-kFeaRaYVhn0)

## Lighting for the renders
Poly Haven HDRIs (CC0): `studio_small_09` and `photo_studio_loft_hall`. They're used only offline, and are not shipped to the site. The live view lights itself with a procedural studio (`src/three/stage.js`).

## Brand
- Wordmark: the serpentine mark is the "s", and "trata" is drawn from Archivo (Omnibus-Type, SIL OFL 1.1) at a fixed width and weight instance, converted to outlines (`tools/brand/wordmark3.py`).
- Mark: our own drawing.
- House elevation, energy diagram, cell-failure diagram, orthographic drawing: hand-written SVG.

## Type
Archivo (variable, width and weight) and Martian Mono (Evil Martians, variable width), both SIL OFL 1.1, self-hosted through Fontsource.

## Libraries
three.js (MIT), three-gpu-pathtracer and three-mesh-bvh (MIT, build time only), GSAP + ScrollTrigger (GSAP standard licence), Lenis (MIT), Vite (MIT).

The earlier Google Flow photographs are kept in `photos-incoming/` for reference. They are no longer used, because they each showed a slightly different product.

Strata Energy, its people, installers and numbers are invented for this site.
