import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

/** Two pages: the map at the root, and the Universe page one folder down. */
export default defineConfig({
  base: './',
  plugins: [svelte()],
  build: { rolldownOptions: { input: ['index.html', 'universe/index.html'] }, chunkSizeWarningLimit: 900 },
});
