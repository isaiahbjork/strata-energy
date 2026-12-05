import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, DirectionalLight, Mesh, PlaneGeometry,
  MeshBasicMaterial, Color, AgXToneMapping, SRGBColorSpace, BackSide, BoxGeometry,
} from 'three';

// A procedural photo studio for reflections: a dark room with softboxes and strip lights, the way
// product photographers light brushed metal. Rendered once into a PMREM; nothing is downloaded.
function studio() {
  const s = new Scene();
  const room = new Mesh(new BoxGeometry(12, 8, 12), new MeshBasicMaterial({ color: new Color('#16181b'), side: BackSide }));
  s.add(room);
  const panel = (w, h, c, k, pos, rot) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: 2 }));
    m.position.set(...pos); m.rotation.set(...rot); s.add(m);
  };
  panel(5, 3, '#fff8ef', 3.2, [-1.5, 3.9, 1.5], [Math.PI / 2, 0, 0]);   // overhead softbox
  panel(0.7, 5, '#f4f7ff', 5, [-5.5, 0.5, 0.5], [0, Math.PI / 2, 0]);  // left strip
  panel(0.7, 5, '#f4f7ff', 4, [5.5, 0.5, -1], [0, -Math.PI / 2, 0]);   // right strip (rim)
  panel(6, 3.2, '#ffffff', 2.1, [1.2, 0.9, 5.9], [0, Math.PI, 0]);     // front fill card
  panel(1.2, 6, '#fff6ea', 3.4, [-2.6, 0.4, 5.6], [0, Math.PI * 0.86, 0.35]); // tilted strip: a soft diagonal highlight across the face
  panel(12, 3, '#3a3c40', 1, [0, -3.9, 0], [-Math.PI / 2, 0, 0]);     // floor bounce
  return s;
}

export function createStage(canvas, { fov = 26, dprCap, preserve = false, exposure = 1.0 } = {}) {
  const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
  const cap = dprCap ?? (mobile ? 1.75 : 2);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: preserve });
  renderer.setPixelRatio(Math.min(devicePixelRatio, cap));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(studio(), 0.02).texture;
  pm.dispose();
  scene.environmentIntensity = 1.0;
  const key = new DirectionalLight(0xfff4e8, 1.6);
  key.position.set(-3, 4, 3);
  const rim = new DirectionalLight(0xdfeaff, 1.4);
  rim.position.set(3.5, 1.2, -2);
  scene.add(key, rim);
  const camera = new PerspectiveCamera(fov, 1, 0.05, 30);

  function setSize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    return { w, h };
  }
  return { renderer, scene, camera, setSize, mobile };
}
