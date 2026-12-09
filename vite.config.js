import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { catalogPlugin } from './scripts/catalog-plugin.mjs';
export default defineConfig({ plugins: [vue(), catalogPlugin()], base: './' });
