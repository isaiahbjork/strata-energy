// Offline path-traced renders of the canonical model (WebGPU, three-gpu-pathtracer).
// /tools/pt.html?shot=<name>&pass=beauty|plate|mask&spp=600
import {
  WebGPURenderer, Scene, Mesh, PlaneGeometry, MeshStandardMaterial, RectAreaLight, DirectionalLight, Color,
  AgXToneMapping, NoToneMapping, SRGBColorSpace, EquirectangularReflectionMapping, CylinderGeometry, CanvasTexture, RepeatWrapping,
} from 'three/webgpu';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import { createUnit, setCharge, setExplode, DIM, HEIGHT_FOR } from '../src/three/unit.js';
import { SHOTS } from './pt-shots.js';

const q = new URLSearchParams(location.search);
const name = q.get('shot') || 'studio-34';
const pass = q.get('pass') || 'beauty';
// &o=<json> merges overrides into the shot (exposure, size, lights ...) for quick calibration previews
const shot = { ...SHOTS[name], ...JSON.parse(q.get('o') || '{}') };
const spp = Number(q.get('spp') || shot.spp || 500);
const [w, h] = shot.size;
const canvas = document.getElementById('c');
canvas.style.width = w + 'px'; canvas.style.height = h + 'px';

const renderer = new WebGPURenderer({ canvas, antialias: false });
await renderer.init();
renderer.setPixelRatio(1);
renderer.setSize(w, h, false);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = shot.linear || pass !== 'beauty' ? NoToneMapping : AgXToneMapping;
renderer.toneMappingExposure = shot.exposure ?? 1;

const scene = new Scene();
const hdr = await new HDRLoader().loadAsync(`/tools/hdr/${shot.env || 'studio_small_09'}.hdr`);
hdr.mapping = EquirectangularReflectionMapping;
scene.environment = hdr;
scene.environmentIntensity = shot.envIntensity ?? 1;
scene.environmentRotation.y = shot.envRot ?? 0;
scene.background = shot.bg ? new Color(shot.bg) : null;
scene.backgroundIntensity = 1;

// units
const units = [];
for (const u of shot.units) {
  const unit = createUnit({ finish: u.finish || "frost", h: HEIGHT_FOR[u.kwh || 20], charge: u.charge ?? 0.87, internals: u.explode != null });
  if (u.explode != null) setExplode(unit, u.explode, u.charge ?? 1);
  unit.position.set(u.x || 0, u.y || 0, (u.z ?? 0) + DIM.D / 2 + 0.012);
  if (u.charge != null && u.explode == null) setCharge(unit, u.charge);
  if (u.rotY) unit.rotation.y = u.rotY;
  if (u.ledOff) setCharge(unit, 0);
  scene.add(unit);
  units.push(unit);
}
if (pass === 'plate') units.forEach((u) => (u.visible = false));

// wall (z = 0) and floor
const wallMat = new MeshStandardMaterial({ color: shot.wall || '#e7e2d9', roughness: 0.96, metalness: 0 });
if (shot.wallTex) wallMat.map = limewash();
function limewash() {
  // soft, low-contrast limewash blotches so the studio wall reads as plaster, not a CG plane
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) {
    const r = 20 + Math.random() * 140, x0 = Math.random() * 1024, y0 = Math.random() * 1024;
    const v = Math.random() < 0.5 ? 0 : 255, al = 0.018 + Math.random() * 0.02;
    // every blotch is also drawn wrapped across the edges, so the texture tiles with no seam on the wall
    for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) {
      const x = x0 + dx, y = y0 + dy;
      if (x + r < 0 || x - r > 1024 || y + r < 0 || y - r > 1024) continue;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, `rgba(${v},${v},${v},${al})`); grd.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  const img = g.getImageData(0, 0, 1024, 1024);
  for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 10; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(4, 3);
  return t;
}
if (shot.wall !== false) {
  const wall = new Mesh(new PlaneGeometry(30, 20), wallMat);
  wall.position.set(0, 5, 0);
  scene.add(wall);
}
if (shot.floor != null) {
  const floor = new Mesh(new PlaneGeometry(30, 20), new MeshStandardMaterial({ color: shot.floorColor || '#bdb8b0', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, shot.floor, 10);
  scene.add(floor);
}
// conduit from the gland down to the floor / out of frame
for (const c of shot.conduits || []) {
  const mat = new MeshStandardMaterial({ color: c.color || '#b9bcbf', metalness: 0.9, roughness: 0.38 });
  const p = new Mesh(new CylinderGeometry(0.0125, 0.0125, c.len, 24), mat);
  p.position.set(c.x, c.y - c.len / 2, c.z ?? 0.05);
  scene.add(p);
}
for (const L of shot.lights || []) {
  if (L.type === 'rect') {
    const l = new RectAreaLight(new Color(L.color || '#ffffff'), L.intensity, L.w, L.h);
    l.position.set(...L.pos); l.lookAt(...(L.target || [0, 0, 0]));
    scene.add(l);
  } else if (L.type === 'sun') {
    const l = new DirectionalLight(new Color(L.color || '#fff4e6'), L.intensity);
    l.position.set(...L.pos); l.target.position.set(...(L.target || [0, 0, 0]));
    scene.add(l, l.target);
  }
}

// mask pass: unit emissive white, everything else black, no environment
if (pass === 'mask') {
  scene.environment = null; scene.background = null;
  scene.traverse((o) => { if (o.isLight) o.visible = false; });
  const white = new MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveIntensity: 1, roughness: 1 });
  const black = new MeshStandardMaterial({ color: '#000', roughness: 1 });
  scene.traverse((o) => { if (o.isMesh) o.material = units.some((u) => isChild(u, o)) ? white : black; });
}
function isChild(root, o) { while (o) { if (o === root) return true; o = o.parent; } return false; }

const cam = new PhysicalCamera(shot.cam.fov || 28, w / h, 0.05, 60);
cam.position.set(...shot.cam.pos);
cam.lookAt(...shot.cam.target);
if (shot.cam.shift) { cam.setViewOffset(w, h, shot.cam.shift[0] * w, shot.cam.shift[1] * h, w, h); }
cam.fStop = shot.cam.fStop || 32;
cam.focusDistance = shot.cam.focus || cam.position.distanceTo({ x: shot.cam.target[0], y: shot.cam.target[1], z: shot.cam.target[2] });
cam.updateProjectionMatrix();

const pt = new WebGPUPathTracer(renderer);
pt.maxSamples = pass === 'mask' ? 16 : spp;
pt.minSamples = 1;
pt.renderDelay = 0; pt.fadeDuration = 0;
pt.dynamicLowRes = false;
pt.frameBudget = 2_000_000;
pt.filterGlossyFactor = 0.2;
if ('stableNoise' in pt) pt.stableNoise = true;
await pt.setScene(scene, cam);
let done = false;
pt.addEventListener('complete', () => { done = true; });
const t0 = performance.now();
(function loop() {
  pt.renderSample();
  if (!done) requestAnimationFrame(loop);
  else { window.__done = true; window.__ms = performance.now() - t0; }
})();
