// Shot list for tools/pt.js. Units: metres; the wall is the plane z = 0, the unit hangs 12 mm off it.
import { DIM, HEIGHT_FOR } from '../src/three/unit.js';

export const STUDIO_LIGHTS = [
  { type: 'rect', pos: [-1.8, 2.0, 2.2], target: [0, 0, 0], w: 1.8, h: 1.8, intensity: 4.5, color: '#fff6ec' },
  { type: 'rect', pos: [0.6, 0.4, 4.2], target: [0, 0, 0], w: 2.4, h: 2.6, intensity: 1.6, color: '#ffffff' },
  { type: 'rect', pos: [2.0, 0.3, 0.9], target: [0, 0, 0.1], w: 0.35, h: 2.2, intensity: 6, color: '#f2f6ff' },
];

// Composite onto a photo of a wall shot square-on. ppm = photo pixels per metre at the wall plane.
// units: [{ cx, top, kwh, finish }] in photo pixels. Conduit runs from the gland down `drop` metres.
function comp({ size, ppm, fov = 30, camY = 1.2, camX = 0, units, lights, env = 'studio_small_09', envIntensity = 0.5, envRot = 0, wall = '#d8d6d2', drop = 3, spp = 700, charge = 0.87, ledOff = false }) {
  // drop: metres of conduit below the gland
  const [W, H] = size;
  const dist = H / (2 * ppm * Math.tan((fov * Math.PI) / 360));
  const us = units.map((u) => {
    const h = HEIGHT_FOR[u.kwh || 20];
    const x = (u.cx - W / 2) / ppm;
    const yTop = camY - (u.top - H / 2) / ppm;
    return { finish: u.finish || 'frost', kwh: u.kwh || 20, x, y: yTop - h / 2, charge: ledOff ? 0 : charge, h };
  });
  const conduits = drop ? us.map((u) => ({ x: u.x + 0.88 * DIM.W - DIM.W / 2, y: u.y - u.h / 2 - 0.035, len: drop, z: DIM.D / 2 + 0.012 - 0.01 })) : [];
  // camX: shift-lens move. The camera slides along the wall and the frame is shifted back, so the wall stays square-on
  // and the photo still lines up, but the unit is seen a little from the side (its machined layers show).
  const cam = { pos: [camX, camY, dist], target: [camX, camY, 0], fov, ...(camX ? { shift: [(-camX * ppm) / W, 0] } : {}) };
  return { size, linear: true, spp, wall, env, envIntensity, envRot, units: us, conduits, cam, lights };
}

const HERO = {
  size: [2400, 1600], ppm: 780, camY: 1.2, wall: '#e2ddd6', envIntensity: 0.35,
  units: [{ cx: 1560, top: 230, finish: 'frost' }],
  lights: [
    { type: 'rect', pos: [-2.6, 2.3, 2.2], target: [0.3, 1.3, 0], w: 2.2, h: 2.2, intensity: 3.2, color: '#ffe4c4' },
    { type: 'rect', pos: [0.8, 1.4, 4.5], target: [0.3, 1.3, 0], w: 3, h: 2.4, intensity: 0.7, color: '#f3f5f8' },
  ],
};

// Studio wall: the site's Plaster. Exposure is set so the rendered wall sits just under the page colour (#ECE8E1),
// which lets the stills hang on the page instead of reading as grey boxes.
const PLASTER = '#ece3d4';
const studio = (o) => ({ wall: PLASTER, wallTex: true, env: 'studio_small_09', envIntensity: 0.45, lights: STUDIO_LIGHTS, spp: 700, exposure: 2.0, ...o });
// The macro band is a darker, moodier frame (white type sits on it); it keeps the earlier exposure.
const MOODY = { wall: '#e8e3da', exposure: 1.05 };
// Two slabs side by side: a second, weaker fill on the left so both faces read as the same finish.
const PAIR_LIGHTS = [...STUDIO_LIGHTS, { type: 'rect', pos: [-1.9, 0.4, 4.2], target: [-0.4, 0, 0], w: 2.4, h: 2.6, intensity: 0.5, color: '#ffffff' }];
// One camera for every configurator state, so 10 / 20 / 30 kWh are shown at true relative size, bottoms aligned.
const CFG_CAM = { pos: [0.9, 0.2, 3.7], target: [0.0, -0.06, 0.08], fov: 30 };
const cfg = (finish, kwh) => {
  const units = kwh === 30
    ? [{ finish, kwh: 15, x: -0.42, y: -0.09 }, { finish, kwh: 15, x: 0.42, y: -0.09 }]
    : [{ finish, kwh, y: kwh === 10 ? -0.18 : 0 }];
  return studio({ size: [1400, 1400], units, cam: CFG_CAM, spp: 450, lights: kwh === 30 ? PAIR_LIGHTS : STUDIO_LIGHTS });
};

const EXTERIOR = {
  size: [2400, 1800], ppm: 960, camY: 1.4, wall: '#c9a982', envIntensity: 0.5, spp: 600,
  units: [{ cx: 1340, top: 330, finish: 'graphite' }],
  lights: [
    { type: 'sun', pos: [-1.2, 6, 2.2], target: [0, 1.4, 0], intensity: 3.2, color: '#ffe6c8' },
    { type: 'rect', pos: [0.5, 2.5, 5], target: [0, 1.4, 0], w: 4, h: 3, intensity: 0.5, color: '#dfe8f5' },
  ],
};
const GARAGE = {
  size: [2400, 3600], ppm: 1300, camY: 0.377, wall: '#e4e2df', envIntensity: 0.55, spp: 500, fov: 36,
  units: [{ cx: 760, top: 250, finish: 'frost' }], drop: 0.5,
  lights: [
    { type: 'rect', pos: [2.6, 1.4, 2.4], target: [-0.3, 0.9, 0], w: 2.5, h: 2.5, intensity: 2.4, color: '#f6f7f8' },
    { type: 'rect', pos: [-1, 1.0, 4.5], target: [-0.3, 0.9, 0], w: 3, h: 2.4, intensity: 0.6, color: '#ffffff' },
  ],
};
const UTILITY = {
  size: [2400, 3606], ppm: 480, camY: 1.93, wall: '#cfd3d6', envIntensity: 0.6, spp: 500, fov: 40,
  units: [{ cx: 1560, top: 1955, finish: 'frost' }], drop: 0.55,
  lights: [
    { type: 'rect', pos: [0.6, 3.6, 1.2], target: [0.6, 1.2, 0], w: 2.2, h: 0.25, intensity: 6, color: '#eef4ff' },
    { type: 'rect', pos: [2.5, 3.2, 2.5], target: [0.5, 1.1, 0], w: 0.4, h: 0.4, intensity: 20, color: '#fff6ea' },
  ],
};
const CTA = {
  size: [2400, 1600], ppm: 820, camY: 1.35, wall: '#cfccc8', envIntensity: 0.45, spp: 600,
  units: [{ cx: 1530, top: 300, finish: 'graphite' }], drop: 0,
  lights: [
    { type: 'sun', pos: [-3, 5, 3], target: [0, 1.3, 0], intensity: 2.6, color: '#fff1df' },
    { type: 'rect', pos: [0.5, 2, 5], target: [0, 1.3, 0], w: 4, h: 3, intensity: 0.5, color: '#e6edf7' },
  ],
};

// Retina hero: 3600 x 2400 on the same photo at 1.5x, shift-lens so the layered edge reads.
const HERO_HD = { ...HERO, size: [3600, 2400], ppm: 1170, camX: -0.45, spp: 520, units: [{ cx: 2340, top: 345, finish: 'frost' }] };

export const SHOTS = {
  'hero-hd': comp(HERO_HD),
  'hero-hd-off': comp({ ...HERO_HD, ledOff: true }),
  'studio-frost': studio({ size: [1600, 2000], units: [{ finish: 'frost' }], cam: { pos: [1.2, 0.28, 3.0], target: [0.02, -0.02, 0.08], fov: 25 } }),
  'studio-graphite': studio({ size: [1600, 2000], units: [{ finish: 'graphite' }], cam: { pos: [1.2, 0.28, 3.0], target: [0.02, -0.02, 0.08], fov: 25 } }),
  'profile': studio({ ...MOODY, size: [1600, 2000], units: [{ finish: 'frost' }], cam: { pos: [2.55, 0.05, 0.9], target: [0.12, 0, 0.09], fov: 17 } }),
  'macro': studio({ ...MOODY, size: [2400, 1500], units: [{ finish: 'frost' }], cam: { pos: [0.75, 0.32, 0.62], target: [0.31, 0.12, 0.165], fov: 22, fStop: 2.2, focus: 0.56 }, spp: 900 }),
  'profile2': studio({ size: [1600, 2000], units: [{ finish: 'frost' }], cam: { pos: [2.05, 0.32, 1.55], target: [0.02, -0.03, 0.07], fov: 27 },
    lights: [...STUDIO_LIGHTS, { type: 'rect', pos: [2.4, 0.6, 0.4], target: [0.3, 0, 0.08], w: 0.8, h: 2.4, intensity: 5, color: '#ffffff' }] }),
  'macro2': studio({ ...MOODY, size: [2400, 1500], units: [{ finish: 'frost' }], envIntensity: 0.8, cam: { pos: [0.7, 0.3, 0.6], target: [0.3, 0.12, 0.165], fov: 24, fStop: 5.6, focus: 0.52 }, spp: 900,
    lights: [...STUDIO_LIGHTS, { type: 'rect', pos: [0.1, 0.9, 1.7], target: [0.3, 0.12, 0.16], w: 1.4, h: 1.4, intensity: 4, color: '#fffaf3' }] }),
  // square-on camera so the two identical slabs render at identical size; 80 mm gap, as installed
  'pair': studio({ size: [2400, 1500], units: [{ finish: 'frost', kwh: 15, x: -0.42 }, { finish: 'frost', kwh: 15, x: 0.42 }], cam: { pos: [0, 0.12, 5.6], target: [0, -0.02, 0.08], fov: 18 }, lights: PAIR_LIGHTS }),
  // Details of the same model: the etched mark at the top-left corner, and the conduit gland on the underside.
  'detail-mark': studio({ size: [1600, 2000], units: [{ finish: 'frost' }], spp: 900,
    cam: { pos: [-0.66, 0.72, 0.84], target: [-0.30, 0.47, 0.17], fov: 22, fStop: 3.2, focus: 0.80 } }),
  'detail-gland': studio({ size: [1600, 2000], units: [{ finish: 'frost' }], spp: 900, envRot: 3.14,
    conduits: [{ x: 0.88 * DIM.W - DIM.W / 2, y: -DIM.H / 2 - 0.035, len: 1.4, z: DIM.D / 2 + 0.012 - 0.01 }],
    cam: { pos: [0.98, -1.0, 0.86], target: [0.24, -0.5, 0.1], fov: 21, fStop: 3.2, focus: 1.17 },
    // seen from below, the face mirrors the key light: a softer key, and a low fill to open up the underside
    lights: [{ ...STUDIO_LIGHTS[0], intensity: 1.2 }, STUDIO_LIGHTS[1], STUDIO_LIGHTS[2], { type: 'rect', pos: [0.6, -1.6, 1.6], target: [0.25, -0.55, 0.1], w: 1.6, h: 1.0, intensity: 0.9, color: '#fffaf2' }] }),
  'cfg-frost-10': cfg('frost', 10), 'cfg-frost-20': cfg('frost', 20), 'cfg-frost-30': cfg('frost', 30),
  'cfg-graphite-10': cfg('graphite', 10), 'cfg-graphite-20': cfg('graphite', 20), 'cfg-graphite-30': cfg('graphite', 30),
  'exploded': { size: [1600, 1000], spp: 600, wall: false, bg: '#1a1c1f', env: 'studio_small_09', envIntensity: 0.9, exposure: 1.1,
    units: [{ finish: 'frost', explode: 1, charge: 1, z: -0.0945, y: 0 }], cam: { pos: [2.6, 0.95, 2.1], target: [0, -0.02, 0.06], fov: 30 }, lights: STUDIO_LIGHTS },
  'exterior': comp(EXTERIOR),
  'garage': comp(GARAGE),
  'utility': comp(UTILITY),
  'cta': comp(CTA),
  'test': {
    size: [800, 1000], spp: 160, wall: '#e3ded4', env: 'studio_small_09', envIntensity: 0.5,
    units: [{ finish: 'frost' }],
    cam: { pos: [1.15, 0.25, 2.9], target: [0.02, -0.02, 0.08], fov: 26 },
    lights: STUDIO_LIGHTS,
  },
  'hero': comp(HERO),
  'hero-off': comp({ ...HERO, ledOff: true }),
};
