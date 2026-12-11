import { previewResolver } from './scripts/preview-profiles.mjs';
import { statSync } from 'node:fs';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { catalogPlugin } from './scripts/catalog-plugin.mjs';
export default defineConfig({ plugins: [previewResolver(), vue(), catalogPlugin()], base: './', optimizeDeps: { noDiscovery: true, include: ['vue'] }, define: { __MAP_BOUNDARY_BYTES__: statSync(new URL('./cases/echarts/layered-texture-geo/luxian.json', import.meta.url)).size } });
