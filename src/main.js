import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { simulate, at } from './day-model.js';
import { initNav, initSignup } from './nav.js';
import STRIP from './data/hero-led.json';

gsap.registerPlugin(ScrollTrigger);
document.documentElement.classList.add('js');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const webgl = (() => {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
})();

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.1, anchors: { offset: 0 }, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------------- nav: menu, theme, scroll gauge ---------------- */
const nav = initNav({ lenis });
const navEl = $('[data-nav]');
const lightUnder = new Set();
const lightIO = new IntersectionObserver((es) => {
  es.forEach((e) => (e.isIntersecting ? lightUnder.add(e.target) : lightUnder.delete(e.target)));
  navEl.classList.toggle('is-on-light', lightUnder.size > 0);
}, { rootMargin: '0px 0px -94% 0px' });
$$('.is-light').forEach((el) => lightIO.observe(el));
const gaugeSegs = $$('[data-scroll-gauge] i');
let lastLit = -1;
const onScroll = () => {
  navEl.classList.toggle('is-scrolled', scrollY > 24);
  const max = document.documentElement.scrollHeight - innerHeight;
  const lit = Math.round((scrollY / Math.max(1, max)) * 8);
  if (lit !== lastLit) { lastLit = lit; gaugeSegs.forEach((g, i) => g.classList.toggle('is-on', i < lit)); }
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------------- hero: the strip fills, the readout counts ---------------- */
// Image-space geometry of the charge strip in the two hero crops, measured from the renders (tools/out/hero-led.json).
const heroMedia = $('[data-hero-media]');
const heroLed = $('[data-hero-led]');
const readout = $('[data-readout]');
const mobile = () => innerWidth < 768;
function coverMap(el, g) {
  // object-fit: cover, object-position 60% 50% on desktop and 50% 50% on mobile (matches the CSS)
  const r = el.getBoundingClientRect();
  const s = Math.max(r.width / g.w, r.height / g.h);
  const ox = (r.width - g.w * s) * (mobile() ? 0.5 : 0.6), oy = (r.height - g.h * s) * 0.5;
  return (x, y) => [ox + x * s, oy + y * s];
}
function heroGeom() {
  const g = mobile() ? STRIP.m : STRIP.d;
  const map = coverMap(heroMedia, g);
  const [x, top] = map(g.x, g.top);
  const [, bottom] = map(g.x, g.bottom);
  const [ux] = map(g.right, 0);
  const [lx] = map(g.left, 0);
  return { x, ux, lx, top, bottom, seg: (bottom - top) / 8 };
}
function placeReadout() {
  const { ux, lx, top, seg } = heroGeom();
  const w = readout.offsetWidth, r = heroMedia.getBoundingClientRect();
  if (mobile()) {
    // phones: on the wall to the left of the unit, level with the top of the strip (never over the mark)
    readout.style.setProperty('--ro-x', `${Math.max(10, Math.min(16, lx - w - 10))}px`);
    readout.style.setProperty('--ro-y', `${top}px`);
    return;
  }
  const { bottom } = heroGeom();
  let left = ux + 28, y = top + seg * 0.4;
  // no room on the wall to the right: hang it under the unit, right-aligned with it, never in the copy column
  if (left + w > r.width - 10) { left = Math.max(lx, ux - w); y = bottom + seg * 1.55 + 18; }
  readout.style.setProperty('--ro-x', `${left}px`);
  readout.style.setProperty('--ro-y', `${y}px`);
}
// The strip's light: a bloom around the lit part of the strip, and the pulse that runs down it while the house is on Strata.
function placeLight(c) {
  const { x, top, bottom } = heroGeom();
  const len = bottom - top, lit = len * c, litTop = bottom - lit;
  const m = heroMedia.style;
  m.setProperty('--bx', `${x}px`);
  m.setProperty('--bt', `${litTop - len * 0.06}px`);
  m.setProperty('--bh', `${lit + len * 0.12}px`);
  m.setProperty('--bw', `${Math.max(40, len * 0.14)}px`);
  m.setProperty('--glow', (0.25 + 0.5 * c).toFixed(3));
  m.setProperty('--ct', `${litTop}px`);
  m.setProperty('--cs', `${len / 8}px`);
  m.setProperty('--cd', `${Math.max(0, lit - len / 8)}px`);
}
function runHero() {
  // the bloom and the pulse are added after the photo has painted, so they never sit in the LCP frame
  const zoomEl = $('[data-hero-zoom]');
  for (const cls of ['hero_bloom', 'hero_chase']) {
    const el = document.createElement('span');
    el.className = cls;
    el.setAttribute('aria-hidden', 'true');
    zoomEl.append(el);
  }
  const pct = $('[data-readout-pct]'), days = $('[data-readout-days]');
  const segs = $$('[data-readout-gauge] i');
  const target = 0.87;
  let done = false;
  const show = (c) => {
    const { top, bottom } = heroGeom();
    heroLed.style.setProperty('--led-top', `${Math.max(0, bottom - (bottom - top) * c)}px`);
    placeLight(c);
    pct.textContent = Math.round(c * 100);
    days.textContent = `${((c / target) * 2.3).toFixed(1)} days of essentials`;
    segs.forEach((s, i) => s.classList.toggle('is-on', i < Math.round(c * 8)));
  };
  placeReadout();
  addEventListener('resize', () => { placeReadout(); placeLight(target); if (!done) show(target); }, { passive: true });

  // The signature beat: the grid drops. The room browns out for a third of a second, Strata takes the house over,
  // the strip pulses as it discharges and the readout keeps time. It runs once on its own; the button replays it.
  const gridTxt = $('[data-grid-txt]'), cut = $('[data-grid-cut]');
  let outT = 0, secs = 0, live = false;
  const clock = (n) => `0:${String(n).padStart(2, '0')}`;
  const restore = () => {
    clearTimeout(outT);
    if (!live) return;
    live = false;
    heroMedia.classList.remove('is-outage');
    gridTxt.textContent = secs ? `Back after ${clock(secs)}` : 'Grid on';
    days.textContent = '2.3 days of essentials';
    cut.textContent = 'Cut the grid';
    cut.setAttribute('aria-pressed', 'false');
    outT = setTimeout(() => { if (!live) gridTxt.textContent = 'Grid on'; }, 4200);
  };
  const outage = () => {
    if (live) return restore();
    clearTimeout(outT);
    live = true; secs = 0;
    heroMedia.classList.remove('is-outage'); void heroMedia.offsetWidth; heroMedia.classList.add('is-outage');
    gridTxt.textContent = 'Switched in 8 ms';
    days.textContent = 'Running the essentials';
    cut.textContent = 'Restore';
    cut.setAttribute('aria-pressed', 'true');
    const tick = () => {
      secs++;
      gridTxt.textContent = `Grid down · ${clock(secs)}`;
      outT = secs >= 9 ? setTimeout(restore, 1000) : setTimeout(tick, 1000);
    };
    outT = setTimeout(tick, 1600);
  };
  cut.addEventListener('click', outage);
  let heroInView = true;
  new IntersectionObserver(([e]) => { heroInView = e.intersectionRatio > 0.4; if (!heroInView && live) restore(); }, { threshold: [0, 0.4, 1] }).observe(heroMedia);
  const autoOutage = () => setTimeout(() => { if (heroInView && !document.hidden && !live) outage(); }, 1300);
  // a slow settle toward the unit while the strip fills (origin on the strip, so the unit holds still)
  const zoom = $('[data-hero-zoom]');
  if (zoom) {
    const g = heroGeom();
    zoom.style.setProperty('--zx', `${g.x}px`);
    zoom.style.setProperty('--zy', `${(g.top + g.bottom) / 2}px`);
    requestAnimationFrame(() => zoom.classList.add('is-settled'));
  }
  if (reduce) { show(target); heroLed.style.setProperty('--led-top', '0px'); readout.classList.add('is-on'); done = true; return; } // the button still works, without the brown-out
  show(0);
  readout.classList.add('is-on');
  const o = { c: 0 };
  gsap.to(o, {
    c: target, duration: 2, delay: 0.55, ease: 'power2.inOut', onUpdate: () => show(o.c),
    onComplete: () => { done = true; heroLed.style.setProperty('--led-top', '0px'); heroLed.classList.add('is-breathing'); autoOutage(); },
  });
}
const heroImg = $('.hero_img');
const startHero = () => requestAnimationFrame(() => requestAnimationFrame(runHero));
heroImg.complete ? startHero() : heroImg.addEventListener('load', startHero, { once: true });

/* ---------------- sticky reserve pill (mobile) ---------------- */
const pill = $('[data-pill]');
let heroGone = false, ctaNear = false;
const syncPill = () => {
  const on = heroGone && !ctaNear;
  pill.classList.toggle('is-on', on);
  pill.setAttribute('aria-hidden', String(!on));
  pill.tabIndex = on ? 0 : -1;
};
new IntersectionObserver(([e]) => { heroGone = !e.isIntersecting; syncPill(); }).observe($('[data-hero]'));
new IntersectionObserver(([e]) => { ctaNear = e.isIntersecting || e.boundingClientRect.top < 0; syncPill(); }).observe($('.cta'));
let lastY = scrollY;
addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - lastY) > 6) { pill.classList.toggle('is-down', y > lastY); lastY = y; } }, { passive: true });
const tucked = new Set();
if (!reduce) {
  ['[data-inside]', '[data-day]'].forEach((sel) => ScrollTrigger.create({
    trigger: sel, start: 'top 60%', end: 'bottom 40%',
    onToggle: (self) => { self.isActive ? tucked.add(sel) : tucked.delete(sel); pill.classList.toggle('is-tucked', tucked.size > 0); },
  }));
}

// Everything below the fold initialises when the main thread is idle, keeping first paint and TBT clean.
function lateInit() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('[data-reveal]').forEach((el) => io.observe(el));
  // the reservation count runs up its last few hundred as it comes into view
  function countUp(root) {
    const el = root.querySelector('[data-count-to]');
    if (!el || reduce) return;
    const to = Number(el.dataset.countTo), o = { v: to - 240 };
    gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('en-US'); } });
  }

  if (fine && !reduce) {
    $$('[data-magnetic]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.14, y: (e.clientY - r.top - r.height / 2) * 0.24, duration: 0.4, ease: 'power3.out' });
      });
      b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, .45)' }));
    });
  }

  /* the macro band drifts a little against the scroll (it is an abstract crop, so nothing important leaves the frame) */
  if (!reduce) {
    const macro = $('.gaugeband_img img');
    gsap.fromTo(macro, { yPercent: -4, scale: 1.1 }, { yPercent: 4, scale: 1.1, ease: 'none', scrollTrigger: { trigger: '.gaugeband', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* three.js loads only after user intent (keeps LCP and TBT clean) */
  let threeIntent = false;
  const intentEvents = ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown', 'scroll'];
  const intentHooks = [];
  function onIntent() {
    if (threeIntent) return;
    threeIntent = true;
    intentHooks.forEach((f) => f());
    intentEvents.forEach((ev) => removeEventListener(ev, onIntent));
  }
  if (webgl && !reduce) intentEvents.forEach((ev) => addEventListener(ev, onIntent, { passive: true }));

  /* 01 Inside Strata */
  const inside = $('[data-inside]');
  if (reduce || !webgl) {
    inside.classList.add('is-static');
  } else {
    let ctrl = null, progress = 0, loading = false;
    const boot = () => {
      if (loading) return; loading = true;
      import('./three/inside.js').then((m) => {
        ctrl = m.startInside({
          canvas: $('[data-inside-canvas]'), section: inside, leaders: $('[data-leaders]'), labels: $('[data-labels]'),
          slot: $('[data-house-slot]'), gauge: $('[data-inside-gauge]'), stepEl: $('[data-step]'), panel: $('[data-part-panel]'),
        });
        ctrl.set(progress);
      }).catch(() => inside.classList.add('is-static'));
    };
    let near = false;
    new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && threeIntent) boot(); }, { rootMargin: '120% 0px' }).observe(inside);
    intentHooks.push(() => near && setTimeout(boot, 300));
    ScrollTrigger.create({ trigger: inside, start: 'top top', end: 'bottom bottom', onUpdate: (self) => { progress = self.progress; ctrl?.set(progress); } });
  }

  /* 02 A day with Strata */
  const rows = simulate(0.5);
  const day = $('[data-day]');
  const range = $('[data-day-range]');
  const sun = $('[data-sun]'), moon = $('[data-moon]');
  const flows = Object.fromEntries($$('[data-flow]').map((p) => [p.dataset.flow, p]));
  const out = Object.fromEntries($$('[data-out]').map((e) => [e.dataset.out, e]));
  const now = Object.fromEntries($$('[data-now]').map((e) => [e.dataset.now, e]));
  const sums = Object.fromEntries($$('[data-sum]').map((e) => [e.dataset.sum, e]));
  const clock = $('[data-clock]'), caption = $('[data-day-caption]'), beat = $('[data-day-beat]'), led = $('[data-unit-led]');
  const CAPTIONS = [
    [0, '02:00', 'The house runs on yesterday&rsquo;s sun. The grid meter hasn&rsquo;t moved since lunchtime yesterday.'],
    [6.7, '06:42', 'Sunrise. Breakfast is the morning peak, and Strata covers it while the panels warm up.'],
    [10, '10:00', 'The panels outrun the house. Every spare kilowatt goes into Strata first.'],
    [12.67, '12:40', 'Full. The surplus goes out to the grid, about 20&nbsp;kWh of it by sunset.'],
    [17.6, '17:36', 'The panels drop below what the house uses. Strata picks up the difference; the grid meter stays still.'],
    [18.5, '18:30', 'Peak rates, 4&ndash;9&nbsp;pm. Dinner, laundry and the car top-up all run from the wall.'],
    [22, '22:00', 'Bedtime with more than half left. Today the house bought 0&nbsp;kWh from the grid.'],
  ];
  const ticks = $('[data-day-ticks]');
  const beatMarks = CAPTIONS.map(([h]) => { const i = document.createElement('i'); i.style.left = `${(h / 24) * 100}%`; ticks.append(i); return i; });
  const fmt = (h) => { const m = Math.round(h * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const ARC = { cx: 480, cy: 300, rx: 420, ry: 270 };
  let lastCap = -1;
  function renderDay(h) {
    const o = at(rows, h);
    const sp = (h - 6.7) / 12.9;
    const placeOnArc = (el, t) => { const th = Math.PI * (1 - t); el.setAttribute('transform', `translate(${ARC.cx + ARC.rx * Math.cos(th)} ${ARC.cy - ARC.ry * Math.sin(th)})`); };
    const sunUp = sp >= 0 && sp <= 1;
    placeOnArc(sun, Math.min(1, Math.max(0, sp)));
    sun.style.opacity = sunUp ? Math.min(1, Math.sin(Math.PI * sp) * 4) : 0;
    const mp = h >= 19.6 ? (h - 19.6) / 11.1 : (h + 4.4) / 11.1;
    placeOnArc(moon, Math.min(1, Math.max(0, mp)));
    moon.style.opacity = sunUp ? 0 : Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, mp))) * 4);
    const f = {
      'solar-batt': Math.max(0, o.batt), 'solar-home': Math.min(o.solar, o.load), 'batt-home': Math.max(0, -o.batt),
      'batt-grid': Math.max(0, -o.grid), 'grid-home': Math.max(0, o.grid),
    };
    for (const k in f) {
      flows[k].style.opacity = f[k] > 0.05 ? Math.min(1, 0.35 + f[k] / 3) : 0;
      flows[k].style.strokeWidth = 1.5 + Math.min(4, f[k] * 0.6);
    }
    const gridK = o.grid < -0.05 ? 'TO GRID' : o.grid > 0.05 ? 'FROM GRID' : 'GRID';
    out.solar.textContent = now.solar.textContent = `${o.solar.toFixed(1)} kW`;
    out.load.textContent = now.load.textContent = `${o.load.toFixed(1)} kW`;
    out.grid.textContent = now.grid.textContent = `${Math.abs(o.grid).toFixed(1)} kW`;
    out.gridk.textContent = now.gridk.textContent = gridK;
    out.soc.textContent = now.soc.textContent = `${Math.round(o.soc * 100)}%`;
    sums.solar.textContent = o.sSolar.toFixed(1);
    sums.load.textContent = o.sLoad.toFixed(1);
    sums.import.textContent = o.sImport.toFixed(1);
    sums.export.textContent = o.sExport.toFixed(1);
    const lh = 32 * o.soc;
    led.setAttribute('height', lh.toFixed(1));
    led.setAttribute('y', (478 - lh).toFixed(1));
    clock.textContent = fmt(h);
    range.value = Math.round((h * 60) / 10) * 10;
    range.setAttribute('aria-valuetext', `${fmt(h)}, battery ${Math.round(o.soc * 100)}%`);
    range.style.setProperty('--fill', `${(h / 24) * 100}%`);
    const ci = CAPTIONS.reduce((k, [start], i) => (h >= start ? i : k), 0);
    if (ci !== lastCap) {
      lastCap = ci;
      caption.innerHTML = CAPTIONS[ci][2];
      beat.textContent = CAPTIONS[ci][1];
      beatMarks.forEach((m, i) => m.classList.toggle('is-on', i === ci));
    }
  }
  let dayST = null;
  range.addEventListener('input', () => {
    const h = Number(range.value) / 60;
    if (dayST && !reduce) {
      const y = dayST.start + (h / 24) * (dayST.end - dayST.start);
      lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
    }
    renderDay(h);
  });
  if (!reduce) {
    dayST = ScrollTrigger.create({ trigger: day, start: 'top top', end: 'bottom bottom', onUpdate: (self) => renderDay(Math.min(23.99, self.progress * 24)) });
    ScrollTrigger.create({ trigger: day, start: 'top 30%', end: 'bottom top', onToggle: (self) => day.classList.toggle('is-live', self.isActive) });
    renderDay(0);
  } else {
    day.classList.add('is-live');
    renderDay(18.5);
  }

  /* 03 cell-failure diagram + comparison switch (mobile) */
  const fail = $('[data-fail]');
  const liquid = $('.is-liquid', fail);
  const temp = { liquid: $('[data-fail-temp="liquid"]'), solid: $('[data-fail-temp="solid"]') };
  const left = { liquid: $('[data-fail-left="liquid"]'), solid: $('[data-fail-left="solid"]') };
  const rings = [1, 2, 3].map((n) => $$(`.cell.d${n}`, liquid).length);
  const mix = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
  // t in seconds, in step with the CSS keyframes: the origin cell at 0.2 s, then one ring every 0.7 s
  const showFail = (t) => {
    const hot = t < 1.2 ? mix(25, 180, (t - 0.2) / 1) : mix(180, 600, (t - 1.2) / 2.4);
    temp.liquid.textContent = t >= 3.6 ? '600+' : String(Math.round(hot / 5) * 5);
    let n = 24 - (t > 0.6 ? 1 : 0);
    rings.forEach((c, i) => { if (t > 2.5 + i * 0.7) n -= c; });
    left.liquid.textContent = String(Math.max(0, n));
    liquid.classList.toggle('is-hot', t > 0.9);
    temp.solid.textContent = String(Math.round(mix(25, 38, (t - 0.2) / 0.7)));
    left.solid.textContent = t > 0.5 ? '7' : '8';
  };
  let failTween = null;
  const play = () => {
    fail.classList.remove('is-playing'); void fail.offsetWidth; fail.classList.add('is-playing');
    failTween?.kill();
    const o = { t: 0 };
    failTween = gsap.to(o, { t: 4.6, duration: 4.6, ease: 'none', onUpdate: () => showFail(o.t) });
  };
  if (reduce) fail.classList.add('is-done');
  else {
    showFail(0);
    new IntersectionObserver(([e], obs) => { if (e.isIntersecting) { obs.disconnect(); play(); } }, { threshold: 0.45 }).observe(fail);
  }
  $('[data-fail-replay]').addEventListener('click', () => (reduce ? null : play()));
  const table = $('[data-vs-table]');
  $$('[data-vs]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-vs]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    table.dataset.show = b.dataset.vs;
  }));

  /* 05 sizing: capacity is a radio group (arrow keys move and select) */
  const PRICES = { 10: 8900, 20: 13900, 30: 18900 };
  const sizeBtns = $$('[data-kwh]');
  const sizeOut = $('.size_out');
  const setSize = (kwh) => {
    const usable = kwh * 0.95;
    const days = usable / 0.305 / 24;
    const hours = usable / 1.35;
    sizeBtns.forEach((b) => { const on = Number(b.dataset.kwh) === kwh; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    $('[data-size-days]').textContent = days.toFixed(1);
    $('[data-size-ess]').textContent = `${days.toFixed(1)} days`;
    $('[data-size-all]').textContent = `${Math.round(hours)} hours`;
    $('[data-size-price]').textContent = `$${PRICES[kwh].toLocaleString('en-US')}`;
    sizeOut.style.setProperty('--ess', String(Math.min(100, (days / 4) * 100)));
    sizeOut.style.setProperty('--all', String(Math.min(100, (hours / 96) * 100)));
    const link = $('[data-size-link]');
    link.href = `preorder.html?kwh=${kwh}`;
    link.firstChild.textContent = `Reserve the ${kwh} kWh`;
    $$('[data-size-img]').forEach((img) => img.classList.toggle('is-on', Number(img.dataset.sizeImg) === kwh));
  };
  sizeBtns.forEach((b, i) => {
    b.addEventListener('click', () => setSize(Number(b.dataset.kwh)));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const n = sizeBtns[(i + d + sizeBtns.length) % sizeBtns.length];
      n.focus(); setSize(Number(n.dataset.kwh));
    });
  });
  setSize(20);

  initSignup();
  document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('is-hidden', document.hidden));
  ScrollTrigger.refresh();
}
('requestIdleCallback' in window) ? requestIdleCallback(lateInit, { timeout: 1200 }) : setTimeout(lateInit, 1);

window.__strata = { lenis, ScrollTrigger, nav };
