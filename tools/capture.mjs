// Deliverable capture: raw screenshots for cover/shots + frame-by-frame demo video.
// Usage: node tools/capture.mjs [shots|video]   (BASE defaults to the local Pages mirror)
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';

const BASE = process.env.BASE || 'http://localhost:5187/strata-energy/';
const mode = process.argv[2] || 'shots';
const OUT = 'tools/out';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });

async function open(url, w, h, dsf = 2, mobile = false) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, isMobile: mobile, hasTouch: mobile });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.mouse.move(w * 0.6, h * 0.4);
  await p.evaluate(() => window.dispatchEvent(new Event('scroll')));
  await p.waitForTimeout(2500);
  return p;
}
const scrollTo = (p, sel, frac) => p.evaluate(([sel, frac]) => {
  const el = document.querySelector(sel);
  const top = el.getBoundingClientRect().top + scrollY;
  const y = top + Math.max(0, el.offsetHeight - innerHeight) * frac;
  window.__strata?.lenis ? window.__strata.lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
  return y;
}, [sel, frac]);

if (mode === 'shots') {
  let p = await open(BASE, 1440, 900);
  await p.screenshot({ path: `${OUT}/d-hero.png` });
  for (const [name, sel, f, off = 0] of [['d-inside', '[data-inside]', 0.6], ['d-house', '[data-inside]', 0.985], ['d-day', '[data-day]', 0.6], ['d-gauge', '.gaugeband', 0], ['d-compare', '[data-fail]', 0, -380], ['d-wall', '.wall_bleed', 0, -60], ['d-grid', '.wall_grid', 0, 40], ['d-size', '#size', 0], ['d-cta', '.cta', 0]]) {
    const y = await scrollTo(p, sel, f); if (off) await p.evaluate((y) => window.__strata.lenis.scrollTo(y, { immediate: true }), y + off);
    await p.waitForTimeout(name === 'd-compare' ? 5200 : 1600);
    await p.screenshot({ path: `${OUT}/${name}.png` });
  }
  p = await open(BASE + 'preorder.html', 1440, 900);
  await p.screenshot({ path: `${OUT}/d-preorder.png` });
  for (const [name, url, sel, f] of [['m-hero', BASE, null], ['m-inside', BASE, '[data-inside]', 0.55], ['m-wall', BASE, '.wall_bleed', 0], ['m-preorder', BASE + 'preorder.html', null]]) {
    p = await open(url, 390, 844, 3, true);
    if (sel) { await scrollTo(p, sel, f); await p.waitForTimeout(1600); }
    await p.screenshot({ path: `${OUT}/${name}.png` });
  }
} else {
  const FR = `${OUT}/frames`;
  rmSync(FR, { recursive: true, force: true });
  mkdirSync(FR, { recursive: true });
  const p = await open(BASE, 1600, 900, 1.2);
  await p.waitForTimeout(2500);
  // keyframes: [seconds, selector, fraction]
  const keys = [
    [0, '[data-hero]', 0], [2.2, '[data-hero]', 0],
    [3.0, '[data-inside]', 0], [4.6, '[data-inside]', 0.12], [7.0, '[data-inside]', 0.4], [11.2, '[data-inside]', 0.79],
    [12.6, '[data-inside]', 0.99], [13.4, '[data-inside]', 0.99],
    [14.2, '[data-day]', 0], [18.6, '[data-day]', 0.93],
    [20.0, '.gaugeband', 0], [21.4, '.gaugeband', 0], [22.4, '#safety', 0.0], [23.8, '[data-fail]', 0], [26.0, '[data-fail]', 0], [27.6, '.wall_bleed', 0], [29.4, '.wall_grid', 0], [31.4, '.proof', 0], [32.8, '#size', 0], [33.8, '#size', 0], [35.2, '.cta', 0], [36.6, '.cta', 0],
  ];

  const ys = [];
  for (const [, sel, f] of keys) ys.push(await p.evaluate(([sel, f]) => {
    const el = document.querySelector(sel);
    const top = el.getBoundingClientRect().top + scrollY;
    return top + Math.max(0, el.offsetHeight - innerHeight) * f;
  }, [sel, f]));
  const ease = (t) => t; // linear between dense keys keeps a constant pace through the story
  const FPS = 30, T = keys.at(-1)[0];
  for (let i = 0; i <= T * FPS; i++) {
    const t = i / FPS;
    let k = keys.findIndex((x) => x[0] > t) - 1; if (k < 0) k = keys.length - 2;
    const [t0] = keys[k], [t1] = keys[k + 1];
    const u = t1 > t0 ? ease(Math.min(1, (t - t0) / (t1 - t0))) : 1;
    const y = ys[k] + (ys[k + 1] - ys[k]) * u;
    await p.evaluate((y) => window.__strata.lenis.scrollTo(y, { immediate: true }), y);
    if (t < 3) await p.mouse.move(800 + Math.sin(t * 1.4) * 260, 380 + Math.cos(t) * 90);
    await p.waitForTimeout(16);
    await p.screenshot({ path: `${FR}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 });
  }
  execSync(`ffmpeg -loglevel error -y -framerate ${FPS} -i ${FR}/f%04d.jpg -vf "scale=1920:1080:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -crf 20 -movflags +faststart demo.mp4`);
  rmSync(FR, { recursive: true, force: true });
  console.log('demo.mp4 written');
}
await browser.close();
