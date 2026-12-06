import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

// Shared markup (SVG sprite, footer, failure-diagram cells) is injected into every page at build and dev time.
const part = (n) => readFileSync(resolve(__dirname, `src/partials/${n}.html`), 'utf8');
const partials = () => ({
  name: 'strata-partials',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html
      .replace('<!--SPRITE-->', part('sprite'))
      .replace('<!--FOOTER-->', part('footer'))
      .replaceAll('<g data-cells></g>', `<g>${part('cells')}</g>`),
  },
});

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/strata-energy/' : '/',
  plugins: [partials()],
  build: {
    target: 'es2020',
    sourcemap: false,
    cssCodeSplit: true,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        preorder: resolve(__dirname, 'preorder.html'),
        legal: resolve(__dirname, 'legal.html'),
        notfound: resolve(__dirname, '404.html'),
      },
      output: {
        manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined),
      },
    },
  },
  server: { port: 5186 },
}));
