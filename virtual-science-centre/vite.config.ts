import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// "hosted" build (default): dist/, relative paths so it runs from any folder.
// "single" build (--mode single): one self-contained index.html in dist-single/ for offline use and previews.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: {
    target: 'es2022',
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 1500,
    rollupOptions: { input: 'index.html' },
  },
  server: { port: 5173, strictPort: false },
  // (some tests walk through every step of a ground or a ride: on a busy computer they take longer than the usual five seconds)
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node', testTimeout: 30_000 },
}));
