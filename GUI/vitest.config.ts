import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    css: false,
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      '~@fontsource': path.resolve(import.meta.dirname, 'node_modules/@fontsource'),
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
});
