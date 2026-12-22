import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  envPrefix: 'REACT_APP_',
  plugins: [
    react(),
    svgr(),
    // TODO: Remove after @buerokratt-ria/header and @buerokratt-ria/common-gui-components
    // migrate their SVG imports from the legacy named ReactComponent export to ?react,
    // and the GUI adopts package releases containing that migration.
    svgr({
      include: '**/node_modules/@buerokratt-ria/**/*.svg',
      svgrOptions: { exportType: 'named' },
    }),
  ],
  base: '/chat/',
  css: {
    preprocessorOptions: {
      scss: {
        loadPaths: [path.resolve(import.meta.dirname)],
      },
    },
  },
  build: {
    outDir: './build',
    target: 'es2015',
    emptyOutDir: true,
  },
  optimizeDeps: {
    // This package publishes its TypeScript source as its entry point. Rolldown's
    // dependency optimizer resolves one of its deep imports inconsistently.
    exclude: ['@buerokratt-ria/header'],
  },
  server: {
    headers: {
      ...(process.env.REACT_APP_CSP && {
        'Content-Security-Policy': process.env.REACT_APP_CSP,
      }),
    },
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      '~@fontsource': path.resolve(import.meta.dirname, 'node_modules/@fontsource'),
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
});
