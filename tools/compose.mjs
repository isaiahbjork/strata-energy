import { chromium } from 'playwright';
const DEV = process.env.DEV || 'http://localhost:5186';
const jobs = [
  ['cover.png', 'l=cover&a=d-hero.png&t=Strata Energy&s=Hardware launch and reservation site'],
  ['shot-1.png', 'l=browser&a=d-inside.png&t=Strata Energy&s=Inside Strata: the same model, exploded on scroll'],
  ['shot-2.png', 'l=browser&a=d-day.png&t=Strata Energy&s=A day with Strata: a scroll-driven energy model'],
  ['shot-3.png', 'l=browser&a=d-grid.png&t=Strata Energy&s=One product model, path traced into every shot'],
  ['shot-4.png', 'l=phones&a=m-hero.png&b=m-inside.png&c=m-wall.png&t=Strata Energy&s=Mobile'],
  ['shot-5.png', 'l=combo&a=d-preorder.png&b=m-preorder.png&t=Strata Energy&s=Reserve page'],
];
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1 });
for (const [out, q] of jobs) {
  await p.goto(`${DEV}/tools/compose.html?${q}`);
  await p.waitForFunction(() => window.__done);
  await p.screenshot({ path: out });
  console.log(out);
}
await b.close();
