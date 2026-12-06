// Run path-traced shots in Chrome (WebGPU). Dev server must be up: npx vite --port 5186
// Usage: node tools/pt-run.mjs <shot>[:pass] ...   → tools/out/pt/<shot>[-pass].png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:5186';
mkdirSync('tools/out/pt', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: process.env.HEADED ? false : true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--enable-features=Vulkan,WebGPU'] });
for (const arg of process.argv.slice(2)) {
  const [shot, pass = 'beauty', spp] = arg.split(':');
  const page = await browser.newPage({ viewport: { width: 400, height: 400 }, deviceScaleFactor: 1 });
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/powerPreference|GPUAdapter/.test(m.text()) && console.log('  console:', m.text().slice(0, 300)));
  page.on('pageerror', (e) => console.log('  pageerror:', e.message));
  const t = Date.now();
  await page.goto(`${base}/tools/pt.html?shot=${shot}&pass=${pass}${spp ? `&spp=${spp}` : ''}`);
  await page.waitForFunction(() => window.__done === true, null, { timeout: 30 * 60 * 1000, polling: 1000 });
  const size = await page.evaluate(() => [document.querySelector('canvas').width, document.querySelector('canvas').height]);
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.waitForTimeout(400);
  const out = `tools/out/pt/${shot}${pass === 'beauty' ? '' : '-' + pass}.png`;
  await page.locator('canvas').screenshot({ path: out });
  console.log(out, size.join('x'), ((Date.now() - t) / 1000).toFixed(1) + 's');
  await page.close();
}
await browser.close();
