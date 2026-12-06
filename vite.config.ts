import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@brightminds/shared': path.resolve(__dirname, '../backend/shared/src/index.ts'),
      zod: path.resolve(__dirname, 'node_modules/zod'),
    },
  },
  // the shared code lives in ../backend: let the dev server read it
  server: { fs: { allow: ['..'] }, port: 5173, proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } } },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
});
