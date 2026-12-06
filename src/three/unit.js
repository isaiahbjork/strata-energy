// Strata One: the one canonical product model. Every product image on the site comes from this file:
// the live exploded view, the path-traced studio shots, the in-home composites and the configurator states.
//
// Locked spec (mm):
//   body            760 W x 1120 H x 165 D (20 kWh) · 760 x 940 (15 kWh) · 760 x 760 (10 kWh)
//   corner radius   50 in elevation; 1.2 mm radius on every layer edge
//   casing          eight machined aluminium layers, 2.2 mm grooves between them (one per cell plate inside)
//   front panel     inset 8 mm, 1.5 mm shadow gap all round
//   charge strip    8 segments, centre at 88% of the width, from 14% to 84% of the height
//   mark            etched serpentine S, 34 mm, centre at 12% of the width and 91% of the height
//   conduit gland   underside, centred on the charge strip
import {
  Group, Mesh, MeshStandardMaterial, MeshPhysicalMaterial, Shape, Path, ExtrudeGeometry,
  BoxGeometry, CylinderGeometry, TorusGeometry, Vector3, Color, CanvasTexture, RepeatWrapping,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries as mg } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const mergeGeometries = (arr) => mg(arr.map((g) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  return n;
}));

export const DIM = { W: 0.76, H: 1.12, D: 0.165, R: 0.05 };
export const HEIGHT_FOR = { 10: 0.76, 15: 0.94, 20: 1.12 };
export const CHARGE = '#3FE3CB';
const LAYERS = 8;
const GROOVE = 0.0022;
const REAR_T = 0.010;
const EDGE = 0.0012;

export const FINISH = {
  frost: { body: '#d3d4d0', layer: '#c9cac6', rough: 0.5, mark: '#7d807f' },
  graphite: { body: '#45484d', layer: '#3c3f44', rough: 0.5, mark: '#7a7e84' },
};

function rr(path, x, y, w, h, r) {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x + w, y + h - r);
  path.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  path.lineTo(x + r, y + h);
  path.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x, y + r);
  path.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}
const rrShape = (w, h, r, inset = 0) => rr(new Shape(), -w / 2 + inset, -h / 2 + inset, w - 2 * inset, h - 2 * inset, Math.max(0.001, r - inset));
const rrPath = (w, h, r, inset = 0) => rr(new Path(), -w / 2 + inset, -h / 2 + inset, w - 2 * inset, h - 2 * inset, Math.max(0.001, r - inset));

// fine bead-blast noise for roughness, so highlights break up like real anodised aluminium
let _noise = null;
function noiseTexture() {
  if (_noise) return _noise;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 150 + Math.random() * 70;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  _noise = new CanvasTexture(c);
  _noise.wrapS = _noise.wrapT = RepeatWrapping;
  _noise.repeat.set(6, 6);
  return _noise;
}

// The mark: three horizontal runs joined at alternate ends, the way cells in series are wired. Also reads as an S.
// Unit box 24 x 24, stroke 4 (the SVG logo uses the same numbers).
export function markShapes(size = 0.034) {
  const s = size / 24;
  const shapes = [];
  const rect = (x0, y0, x1, y1) => { const p = new Shape(); p.moveTo(x0 * s, y0 * s); p.lineTo(x1 * s, y0 * s); p.lineTo(x1 * s, y1 * s); p.lineTo(x0 * s, y1 * s); p.closePath(); shapes.push(p); };
  const arc = (cx, cy, a0, a1) => {
    const p = new Shape();
    p.absarc(cx * s, cy * s, 7 * s, a0, a1, false);
    p.absarc(cx * s, cy * s, 3 * s, a1, a0, true);
    p.closePath();
    shapes.push(p);
  };
  rect(7, 20, 24, 24); arc(7, 17, Math.PI / 2, Math.PI * 1.5); rect(7, 10, 17, 14); arc(17, 7, -Math.PI / 2, Math.PI / 2); rect(0, 0, 17, 4);
  return shapes;
}

export function createUnit({ finish = 'frost', h = DIM.H, charge = 0.87, internals = true, gland = true } = {}) {
  const { W, D, R } = DIM;
  const H = h;
  const f = FINISH[finish] || FINISH.frost;
  const noise = noiseTexture();

  const mat = {
    body: new MeshPhysicalMaterial({ color: f.body, metalness: 1, roughness: f.rough, roughnessMap: noise }),
    layer: new MeshPhysicalMaterial({ color: f.layer, metalness: 1, roughness: f.rough - 0.14, roughnessMap: noise }),
    core: new MeshStandardMaterial({ color: '#232527', metalness: 0.4, roughness: 0.6 }),
    mark: new MeshStandardMaterial({ color: f.mark, metalness: 0.9, roughness: 0.62 }),
    slot: new MeshStandardMaterial({ color: '#0b0d0e', metalness: 0.2, roughness: 0.35 }),
    rear: new MeshStandardMaterial({ color: '#7c8085', metalness: 1, roughness: 0.48, roughnessMap: noise }),
    gasket: new MeshStandardMaterial({ color: '#151617', metalness: 0, roughness: 0.85 }),
    screw: new MeshStandardMaterial({ color: '#b9bcc0', metalness: 1, roughness: 0.3 }),
    ceramic: new MeshPhysicalMaterial({ color: '#e9e5db', metalness: 0, roughness: 0.48, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    active: new MeshStandardMaterial({ color: '#2d3034', metalness: 0.55, roughness: 0.42 }),
    copper: new MeshStandardMaterial({ color: '#c27a45', metalness: 1, roughness: 0.28 }),
    alu: new MeshStandardMaterial({ color: '#c9ccd0', metalness: 1, roughness: 0.32, roughnessMap: noise }),
    fin: new MeshStandardMaterial({ color: '#3b3d40', metalness: 0.3, roughness: 0.7 }),
    pcb: new MeshStandardMaterial({ color: '#10241a', metalness: 0.15, roughness: 0.55 }),
    chip: new MeshStandardMaterial({ color: '#0c0d0f', metalness: 0.2, roughness: 0.4 }),
    cap: new MeshStandardMaterial({ color: '#1c2330', metalness: 0.2, roughness: 0.45 }),
    capTop: new MeshStandardMaterial({ color: '#c9cdd2', metalness: 1, roughness: 0.3 }),
    plastic: new MeshStandardMaterial({ color: '#e6e4df', metalness: 0, roughness: 0.55 }),
    shield: new MeshStandardMaterial({ color: '#d6d9dc', metalness: 1, roughness: 0.22 }),
    status: new MeshStandardMaterial({ color: '#06110f', emissive: new Color(CHARGE), emissiveIntensity: 2 }),
  };

  const root = new Group();
  root.name = 'strata';
  const parts = {};

  // ---------- Front casing: eight machined layers + recessed core + front panel ----------
  const front = new Group();
  front.name = 'casing-front';
  const z0 = -D / 2 + REAR_T;
  const span = D - REAR_T;
  const slice = (span - (LAYERS - 1) * GROOVE) / LAYERS;
  const layerGeos = [];
  for (let i = 0; i < LAYERS; i++) {
    const s = rrShape(W, H, R, EDGE);
    const last = i === LAYERS - 1;
    s.holes.push(rrPath(W, H, R, last ? 0.0072 : 0.012));
    const g = new ExtrudeGeometry(s, { depth: slice - 2 * EDGE, bevelEnabled: true, bevelThickness: EDGE, bevelSize: EDGE, bevelSegments: 3, curveSegments: 12 });
    g.translate(0, 0, z0 + i * (slice + GROOVE) + EDGE);
    layerGeos.push(g);
  }
  front.add(new Mesh(mergeGeometries(layerGeos), mat.layer));
  const coreGeo = new ExtrudeGeometry(rrShape(W, H, R, 0.0028), { depth: span - 0.006, bevelEnabled: false, curveSegments: 12 });
  coreGeo.translate(0, 0, z0 + 0.0005);
  front.add(new Mesh(coreGeo, mat.core));
  // front panel, 1.5 mm shadow gap to the frame
  const panelGeo = new ExtrudeGeometry(rrShape(W, H, R, 0.008 + EDGE), { depth: 0.003, bevelEnabled: true, bevelThickness: EDGE, bevelSize: EDGE, bevelSegments: 4, curveSegments: 14 });
  panelGeo.translate(0, 0, D / 2 - 0.0035 - EDGE);
  front.add(new Mesh(panelGeo, mat.body));
  const zFace = D / 2 - 0.0005 + 0.0002;

  // charge strip: 8 segments in a dark slot
  const L = 0.70 * H;
  const yMid = (0.14 + 0.84) / 2 * H - H / 2;
  const xStrip = 0.88 * W - W / 2;
  const slot = new Mesh(new RoundedBoxGeometry(0.011, L + 0.012, 0.0012, 2, 0.0005), mat.slot);
  slot.position.set(xStrip, yMid, zFace);
  front.add(slot);
  const gap = 0.0042;
  const segLen = (L - 7 * gap) / 8;
  const segGeo = new RoundedBoxGeometry(0.0046, segLen, 0.0012, 2, 0.0006);
  parts.segments = [];
  for (let i = 0; i < 8; i++) {
    const m = new MeshStandardMaterial({ color: '#0a1716', emissive: new Color(CHARGE), emissiveIntensity: 0, roughness: 0.3 });
    const seg = new Mesh(segGeo, m);
    seg.position.set(xStrip, yMid - L / 2 + segLen / 2 + i * (segLen + gap), zFace + 0.0004);
    front.add(seg);
    parts.segments.push(m);
  }
  // etched mark
  const markGeo = new ExtrudeGeometry(markShapes(0.034), { depth: 0.0003, bevelEnabled: false, curveSegments: 10 });
  markGeo.translate(-0.017, -0.017, 0);
  const mark = new Mesh(markGeo, mat.mark);
  mark.position.set(0.12 * W - W / 2, 0.91 * H - H / 2, zFace - 0.00005);
  front.add(mark);
  // conduit gland on the underside, under the strip
  if (gland) {
    const glandGeo = mergeGeometries([
      new RoundedBoxGeometry(0.09, 0.006, 0.07, 2, 0.002).translate(0, -0.003, 0),
      new CylinderGeometry(0.016, 0.016, 0.018, 24).translate(0, -0.015, 0),
      new CylinderGeometry(0.0125, 0.0125, 0.012, 24).translate(0, -0.029, 0),
    ]);
    const g = new Mesh(glandGeo, mat.rear);
    g.position.set(xStrip, -H / 2, -0.01);
    front.add(g);
  }
  parts.front = front;

  // ---------- Rear plate, gasket, fasteners, wall bracket ----------
  const rear = new Group();
  rear.name = 'casing-rear';
  const rearGeo = new ExtrudeGeometry(rrShape(W, H, R, 0.0035), { depth: REAR_T - 2 * EDGE, bevelEnabled: true, bevelThickness: EDGE, bevelSize: EDGE, bevelSegments: 2, curveSegments: 12 });
  rearGeo.translate(0, 0, -D / 2 + EDGE);
  rear.add(new Mesh(rearGeo, mat.rear));
  const gs = rrShape(W, H, R, 0.006); gs.holes.push(rrPath(W, H, R, 0.012));
  const gasketGeo = new ExtrudeGeometry(gs, { depth: 0.003, bevelEnabled: false, curveSegments: 12 });
  gasketGeo.translate(0, 0, -D / 2 + REAR_T);
  rear.add(new Mesh(gasketGeo, mat.gasket));
  const screws = [];
  const sx = W / 2 - 0.022, sy = H / 2 - 0.022;
  for (const [x, y] of [[-sx, sy], [0, sy], [sx, sy], [-sx, 0], [sx, 0], [-sx, -sy], [0, -sy], [sx, -sy]]) {
    screws.push(new CylinderGeometry(0.0045, 0.0045, 0.003, 16).rotateX(Math.PI / 2).translate(x, y, -D / 2 + REAR_T + 0.0015));
  }
  rear.add(new Mesh(mergeGeometries(screws), mat.screw));
  rear.add(new Mesh(mergeGeometries([
    new BoxGeometry(W * 0.78, 0.05, 0.012).translate(0, H * 0.34, -D / 2 - 0.006),
    new BoxGeometry(W * 0.78, 0.05, 0.012).translate(0, -H * 0.34, -D / 2 - 0.006),
  ]), mat.rear));
  parts.rear = rear;

  if (internals) {
    // ---------- Heat spreader: aluminium plate, graphite fins ----------
    const cool = new Group();
    cool.name = 'cooling';
    cool.add(new Mesh(new RoundedBoxGeometry(W - 0.05, H - 0.07, 0.006, 2, 0.0025), mat.alu));
    const fins = [];
    const nF = 19;
    for (let i = 0; i < nF; i++) fins.push(new RoundedBoxGeometry(0.005, H - 0.17, 0.016, 1, 0.0015).translate(-(W - 0.13) / 2 + i * ((W - 0.13) / (nF - 1)), 0, 0.011));
    cool.add(new Mesh(mergeGeometries(fins), mat.fin));
    cool.position.z = -D / 2 + 0.024;
    parts.cool = cool;

    // ---------- Cell stack: 8 ceramic plates, copper busbars ----------
    const cells = new Group();
    cells.name = 'cells';
    const pw = W - 0.09, ph = H - 0.13;
    const plateGeo = new RoundedBoxGeometry(pw, ph, 0.0052, 2, 0.002);
    const activeGeo = new RoundedBoxGeometry(pw - 0.05, ph - 0.07, 0.0056, 2, 0.002);
    const tabGeo = mergeGeometries([
      new BoxGeometry(0.05, 0.034, 0.0032).translate(-0.2, ph / 2 + 0.014, 0),
      new BoxGeometry(0.05, 0.034, 0.0032).translate(0.2, ph / 2 + 0.014, 0),
    ]);
    const edgeGeo = new BoxGeometry(pw - 0.16, 0.0045, 0.006);
    parts.cellPlates = [];
    parts.cellEdges = [];
    for (let i = 0; i < 8; i++) {
      const g = new Group();
      g.add(new Mesh(plateGeo, mat.ceramic));
      g.add(new Mesh(activeGeo, mat.active));
      g.add(new Mesh(tabGeo, mat.copper));
      const em = new MeshStandardMaterial({ color: '#0d1414', emissive: new Color(CHARGE), emissiveIntensity: 0, roughness: 0.4 });
      const edge = new Mesh(edgeGeo, em);
      edge.position.y = ph / 2 - 0.0005;
      g.add(edge);
      g.userData.baseZ = -0.03 + i * 0.0076;
      g.position.z = g.userData.baseZ;
      cells.add(g);
      parts.cellPlates.push(g);
      parts.cellEdges.push(em);
    }
    // busbars run front-to-back through the tabs and stretch with the explode
    const busGeo = new BoxGeometry(0.056, 0.008, 1);
    const busL = new Mesh(busGeo, mat.copper), busR = new Mesh(busGeo, mat.copper);
    busL.position.set(-0.2, ph / 2 + 0.031, 0); busR.position.set(0.2, ph / 2 + 0.031, 0);
    cells.add(busL, busR);
    parts.bus = [busL, busR];
    parts.cells = cells;

    // ---------- Inverter (lower half) ----------
    const inv = new Group();
    inv.name = 'inverter';
    inv.add(new Mesh(new RoundedBoxGeometry(W - 0.12, 0.46, 0.0036, 2, 0.0015), mat.pcb));
    const capG = [], capT = [], heat = [], chips = [], conns = [], cu = [];
    for (let i = 0; i < 5; i++) {
      capG.push(new CylinderGeometry(0.019, 0.019, 0.046, 24).rotateX(Math.PI / 2).translate(-0.05 + i * 0.044, 0.13, 0.025));
      capT.push(new CylinderGeometry(0.0175, 0.0175, 0.002, 24).rotateX(Math.PI / 2).translate(-0.05 + i * 0.044, 0.13, 0.0485));
    }
    for (let i = 0; i < 2; i++) cu.push(new TorusGeometry(0.03, 0.013, 14, 36).translate(0.2, 0.12 - i * 0.09, 0.016));
    for (let i = 0; i < 13; i++) heat.push(new BoxGeometry(0.0035, 0.15, 0.034).translate(-0.27 + i * 0.011, 0.07, 0.019));
    heat.push(new BoxGeometry(0.15, 0.15, 0.004).translate(-0.204, 0.07, 0.004));
    for (let i = 0; i < 6; i++) chips.push(new BoxGeometry(0.028, 0.028, 0.004).translate(-0.24 + i * 0.05, -0.08, 0.004));
    for (let i = 0; i < 10; i++) chips.push(new BoxGeometry(0.016, 0.009, 0.003).translate(-0.24 + i * 0.03, -0.13, 0.0035));
    chips.push(new BoxGeometry(0.06, 0.06, 0.005).translate(0.08, -0.1, 0.0045));
    conns.push(new BoxGeometry(0.11, 0.024, 0.018).translate(0.2, -0.18, 0.011));
    conns.push(new BoxGeometry(0.07, 0.02, 0.014).translate(-0.17, -0.19, 0.009));
    inv.add(new Mesh(mergeGeometries(capG), mat.cap), new Mesh(mergeGeometries(capT), mat.capTop), new Mesh(mergeGeometries(cu), mat.copper));
    inv.add(new Mesh(mergeGeometries(heat), mat.alu), new Mesh(mergeGeometries(chips), mat.chip), new Mesh(mergeGeometries(conns), mat.plastic));
    inv.position.set(0, -0.26 * (H / 1.12), 0.03);
    parts.inv = inv;

    // ---------- Smart controller ----------
    const ctl = new Group();
    ctl.name = 'controller';
    ctl.add(new Mesh(new RoundedBoxGeometry(0.22, 0.14, 0.003, 2, 0.0012), mat.pcb));
    ctl.add(new Mesh(mergeGeometries([
      new BoxGeometry(0.036, 0.036, 0.004).translate(-0.05, 0.01, 0.0035),
      new BoxGeometry(0.02, 0.012, 0.003).translate(0.0, -0.04, 0.003),
      new BoxGeometry(0.02, 0.012, 0.003).translate(0.03, -0.04, 0.003),
    ]), mat.chip));
    ctl.add(new Mesh(new RoundedBoxGeometry(0.07, 0.05, 0.007, 2, 0.001).translate(0.05, 0.02, 0.005), mat.shield));
    ctl.add(new Mesh(new BoxGeometry(0.05, 0.016, 0.012).translate(-0.06, -0.05, 0.0075), mat.plastic));
    const st = new Mesh(new BoxGeometry(0.008, 0.004, 0.002), mat.status);
    st.position.set(0.09, -0.055, 0.003);
    ctl.add(st);
    ctl.position.set(0.12, 0.3 * (H / 1.12), 0.034);
    parts.ctl = ctl;
  }

  parts.status = mat.status;
  const order = internals ? [rear, parts.cool, parts.cells, parts.inv, parts.ctl, front] : [rear, front];
  root.add(...order);
  for (const p of order) p.userData.base = p.position.clone();
  root.userData.parts = parts;
  root.userData.materials = mat;
  root.userData.H = H;
  setCharge(root, charge);
  if (internals) setExplode(root, 0, charge);
  return root;
}

// 0..1 → how many of the 8 strip segments are lit (the top one fades in, like a real gauge)
export function setCharge(root, c, intensity = 2.4) {
  root.userData.parts.segments.forEach((m, i) => {
    const t = clamp(c * 8 - i, 0, 1);
    m.emissiveIntensity = t * intensity;
  });
}

// Explode amount e ∈ [0,1]. Pure function of e so scroll scrubbing is deterministic.
export const EXPLODE = { rear: -0.44, cool: -0.25, cells: 0, inv: 0.22, ctl: 0.42, front: 0.72 };
export function setExplode(root, e, charge = 0) {
  const p = root.userData.parts;
  const s = smooth(e);
  for (const k of ['rear', 'cool', 'inv', 'ctl', 'front']) {
    if (!p[k]) continue;
    const b = p[k].userData.base;
    p[k].position.set(b.x, b.y + (k === 'ctl' ? 0.12 * s : 0), b.z + EXPLODE[k] * s);
  }
  if (p.cellPlates) {
    p.cellPlates.forEach((g, i) => { g.position.z = g.userData.baseZ + (i - 3.5) * 0.028 * s; });
    const first = p.cellPlates[0].position.z, last = p.cellPlates[7].position.z;
    p.bus.forEach((b) => { b.scale.z = last - first + 0.008; b.position.z = (first + last) / 2; });
    p.cellEdges.forEach((m, i) => { m.emissiveIntensity = clamp(charge * 8 - i, 0, 1) * 3.0; });
  }
}

export function anchors(root) {
  // World-space anchor points for HTML callouts.
  const p = root.userData.parts;
  const H = root.userData.H;
  const v = (obj, x, y, z) => obj.localToWorld(new Vector3(x, y, z));
  const { W, D } = DIM;
  return {
    front: v(p.front, -W / 2 + 0.14, -H / 2 + 0.06, D / 2),
    cells: v(p.cellPlates[7], 0, (H - 0.13) / 2, 0),
    cool: v(p.cool, -0.18, (H - 0.17) / 2, 0.012),
    inv: v(p.inv, -0.1, -0.2, 0.01),
    ctl: v(p.ctl, -0.05, 0.07, 0.01),
  };
}

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
