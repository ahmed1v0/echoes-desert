import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // The single Three.js runtime and chapter bundle gzip to about 162 KB.
  build: { chunkSizeWarningLimit: 650 }
});
