import { Box3, Vector3 } from 'three';
import { createStage } from './stage.js';
import { createUnit, setExplode, setCharge, anchors, smooth, clamp, DIM } from './unit.js';

export const ORDER = ['front', 'ctl', 'inv', 'cells', 'cool'];
const SIDE = { front: 1, ctl: -1, inv: 1, cells: -1, cool: 1 }; // -1 above, 1 below
const STEP0 = 0.4, STEPW = 0.075;

const lerp = (a, b, t) => a + (b - a) * t;

// Scroll timeline, all pure functions of p ∈ [0,1].
export function timeline(p, portrait) {
  const out = smooth((p - 0.08) / 0.3);
  const back = smooth((p - 0.78) / 0.09);
  const explode = out * (1 - back);
  const charge = smooth((p - 0.2) / 0.22);
  const yawMax = portrait ? 1.05 : 1.2;
  let yaw = lerp(-0.45, yawMax, smooth(p / 0.4));
  yaw += (p - 0.4) * 0.25 * (p > 0.4 ? 1 : 0);
  yaw = lerp(yaw, 0, back);
  let pitch = lerp(0.1, portrait ? 0.42 : 0.26, smooth(p / 0.4));
  pitch = lerp(pitch, 0, back);
  const house = smooth((p - 0.87) / 0.11);
  const step = p < STEP0 ? -1 : Math.min(4, Math.floor((p - STEP0) / STEPW));
  const labels = p > STEP0 - 0.02 && p < 0.8;
  return { explode, charge, yaw, pitch, house, step, labels, back };
}

export function fitCamera(camera, unit, yaw, pitch, margin = { x: 0.8, y: 0.62, cy: -0.06 }) {
  const box = new Box3().setFromObject(unit);
  const c = box.getCenter(new Vector3());
  const dir = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const d0 = 4;
  camera.position.copy(c).addScaledVector(dir, d0);
  camera.lookAt(c);
  camera.updateMatrixWorld();
  const pts = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) pts.push(new Vector3(x, y, z).project(camera));
  let ex = 0, ey = 0;
  for (const q of pts) { ex = Math.max(ex, Math.abs(q.x)); ey = Math.max(ey, Math.abs(q.y)); }
  const d = d0 * Math.max(ex / margin.x, ey / margin.y);
  camera.position.copy(c).addScaledVector(dir, d);
  camera.lookAt(c);
  // shift framing so the object sits slightly below centre (heading lives top-left)
  const h = 2 * d * Math.tan((camera.fov * Math.PI) / 360);
  camera.position.y -= margin.cy * h * 0.5;
  camera.lookAt(c.x, c.y - margin.cy * h * 0.5, c.z);
  camera.updateMatrixWorld();
  return d;
}

export function startInside({ canvas, section, leaders, labels, slot, gauge, stepEl, panel }) {
  const gaugeSegs = gauge ? [...gauge.children] : [];
  const st = createStage(canvas, { fov: 30, exposure: 1.05 });
  const unit = createUnit({ charge: 0.87 });
  unit.userData.materials.mark.color.set('#5f6264'); // live light is flatter than the renders; keep the etched mark legible
  st.scene.add(unit);
  let size = st.setSize();

  const NS = 'http://www.w3.org/2000/svg';
  const lines = {}, dots = {};
  for (const k of ORDER) {
    const l = document.createElementNS(NS, 'line');
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', 3.5);
    leaders.append(l, c);
    lines[k] = l; dots[k] = c;
  }
  const callouts = Object.fromEntries(ORDER.map((k) => [k, labels.querySelector(`[data-part="${k}"]`)]));
  const P = panel && {
    root: panel, n: panel.querySelector('[data-part-n]'), name: panel.querySelector('[data-part-name]'),
    num: panel.querySelector('[data-part-num]'), unit: panel.querySelector('[data-part-unit]'), text: panel.querySelector('[data-part-text]'),
  };

  let p = 0, dirty = true, visible = false, lastStep = -2;

  function frame() {
    const portrait = size.w / size.h < 0.9;
    const narrow = size.w < 768;
    const tl = timeline(p, portrait);
    setExplode(unit, tl.explode, tl.charge);
    setCharge(unit, 0.87);
    unit.scale.setScalar(1);
    unit.position.set(0, 0, 0);
    unit.rotation.set(0, 0, 0);
    unit.updateMatrixWorld(true);
    // desktop: the model sits right of the copy column; mobile: centred, a little high (the part panel is at the bottom)
    const sx = narrow ? 0 : Math.round(size.w * 0.13);
    // phones: the closed slab sits mid-screen; it rises as it opens to leave room for the part panel below
    const sy = narrow ? Math.round(size.h * lerp(0.08, -0.02, Math.max(tl.explode, tl.labels ? 1 : 0))) : Math.round(size.h * 0.04);
    st.camera.setViewOffset(size.w, size.h, -sx, -sy, size.w, size.h);
    fitCamera(st.camera, unit, tl.yaw, tl.pitch, narrow ? { x: 0.84, y: 0.44, cy: 0 } : { x: 0.6, y: 0.66, cy: 0 });

    section.classList.toggle('is-house', tl.house > 0.02);
    if (tl.house > 0) {
      const r = slot.getBoundingClientRect();
      const cr = canvas.getBoundingClientRect();
      const cam = st.camera;
      const d = cam.position.z;
      const Hv = 2 * d * Math.tan((cam.fov * Math.PI) / 360);
      const target = (r.height / cr.height) * Hv / DIM.H;
      const ndcX = ((r.left + r.width / 2 - cr.left) / cr.width) * 2 - 1;
      const ndcY = 1 - ((r.top + r.height / 2 - cr.top) / cr.height) * 2;
      const world = new Vector3(ndcX, ndcY, 0.5).unproject(cam);
      const dir = world.sub(cam.position).normalize();
      const t = -cam.position.z / dir.z;
      const hit = cam.position.clone().addScaledVector(dir, t);
      const e = tl.house;
      unit.scale.setScalar(lerp(1, target, e));
      unit.position.set(hit.x * e, hit.y * e, 0);
      unit.updateMatrixWorld(true);
    }

    st.renderer.render(st.scene, st.camera);

    const a = anchors(unit);
    const W = size.w, H = size.h;
    const chips = ORDER.map((k, i) => {
      const el = callouts[k];
      const v = a[k].clone().project(st.camera);
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
      const visited = tl.labels && i <= tl.step;
      const active = tl.labels && i === tl.step;
      const show = narrow ? active : visited;
      const side = SIDE[k];
      const off = narrow ? 34 : (side < 0 ? 64 : k === 'front' ? 96 : 52);
      const lw = el.offsetWidth, lh = el.offsetHeight;
      const lx = clamp(x - 14, 12, W - lw - 12);
      const ly = side < 0 ? y - off - lh : y + off;
      return { k, el, x, y, side, lw, lh, lx, ly, show, active };
    });
    // two chips on the same side that would collide: the earlier one steps further out, and its leader grows with it
    for (let i = 0; i < chips.length; i++) for (let j = i + 1; j < chips.length; j++) {
      const A = chips[i], B = chips[j];
      if (!A.show || !B.show || A.side !== B.side) continue;
      if (A.lx < B.lx + B.lw + 8 && B.lx < A.lx + A.lw + 8 && A.ly < B.ly + B.lh + 6 && B.ly < A.ly + A.lh + 6) {
        A.ly = A.side < 0 ? B.ly - A.lh - 8 : B.ly + B.lh + 8;
      }
    }
    for (const c of chips) {
      c.el.classList.toggle('is-on', c.show);
      c.el.classList.toggle('is-active', c.active);
      c.el.style.transform = `translate3d(${c.lx}px, ${c.ly}px, 0)`;
      const ln = lines[c.k], dt = dots[c.k];
      ln.setAttribute('x1', c.x); ln.setAttribute('y1', c.y);
      ln.setAttribute('x2', c.x); ln.setAttribute('y2', c.side < 0 ? c.ly + c.lh : c.ly);
      dt.setAttribute('cx', c.x); dt.setAttribute('cy', c.y);
      ln.style.opacity = dt.style.opacity = c.show ? 1 : 0;
      ln.classList.toggle('is-active', c.active); dt.classList.toggle('is-active', c.active);
    }

    if (tl.step !== lastStep) {
      lastStep = tl.step;
      stepEl.textContent = String(Math.max(0, tl.step + 1)).padStart(2, '0');
      gaugeSegs.forEach((g, i) => g.classList.toggle('is-on', i <= tl.step));
      if (P) {
        const el = tl.step >= 0 ? callouts[ORDER[tl.step]] : null;
        if (el) {
          P.n.textContent = el.querySelector('.callout_n').textContent;
          P.name.textContent = el.querySelector('.callout_t').textContent;
          P.num.textContent = el.dataset.num; P.unit.textContent = el.dataset.unit; P.text.textContent = el.dataset.text;
        }
      }
    }
    if (P) P.root.classList.toggle('is-on', tl.labels && tl.step >= 0);
  }

  const tick = () => { if (dirty && visible) { dirty = false; frame(); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; requestAnimationFrame(tick); }).observe(section);
  new ResizeObserver(() => { size = st.setSize(); dirty = true; requestAnimationFrame(tick); }).observe(canvas);

  return {
    set(progress) { p = progress; dirty = true; requestAnimationFrame(tick); },
  };
}
