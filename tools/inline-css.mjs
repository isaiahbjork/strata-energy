// Post-build: inline the main stylesheet into each page to remove a render-blocking round trip.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const dist = new URL('../dist/', import.meta.url);
for (const f of readdirSync(dist).filter((f) => f.endsWith('.html'))) {
  let html = readFileSync(new URL(f, dist), 'utf8');
  html = html.replace(/<link rel="stylesheet"[^>]*href="\/strata-energy\/assets\/([^"]+\.css)"[^>]*>/g, (m, file) =>
    `<style>${readFileSync(new URL(`assets/${file}`, dist), 'utf8')}</style>`);
  writeFileSync(new URL(f, dist), html);
  console.log('inlined css into', f);
}
