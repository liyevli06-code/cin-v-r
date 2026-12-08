import { defineConfig } from 'vite';

// Əlavə plugin tələb olunmur: JSX Vite-ın daxili esbuild transformu ilə işlənir.
export default defineConfig({
  esbuild: {
    jsx: 'automatic',
    loader: 'jsx',
    include: /src\/.*\.jsx?$/,
  },
  build: {
    chunkSizeWarningLimit: 800,
  },
});
