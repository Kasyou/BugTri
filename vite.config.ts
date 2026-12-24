import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base keeps every asset path valid inside chrome-extension://<id>/index.html
// as well as in a standalone static preview.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
    sourcemap: false,
  },
});
