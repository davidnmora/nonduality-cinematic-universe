import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

/** Three pages: the map at the root, and one folder down the Universe and Suzanne over time. */
export default defineConfig({
  base: './',
  plugins: [svelte()],
  build: { rolldownOptions: { input: ['index.html', 'universe/index.html', 'suzanne/index.html'] }, chunkSizeWarningLimit: 900 },
});
