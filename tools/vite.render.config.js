// Second dev server for the offline renderers, with HMR off so editing the site never reloads a render mid-way.
import { defineConfig } from 'vite';
export default defineConfig({ server: { port: 5188, strictPort: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: false } });
