import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import svgr from 'vite-plugin-svgr';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  envPrefix: 'REACT_APP_',
  plugins: [
    {
      name: 'runtime-env-placeholders',
      apply: 'build',
      enforce: 'pre',
      // Runtime substitution supports only direct import.meta.env.REACT_APP_* access.
      // Bracket notation, destructuring and dynamic keys are not supported.
      transform(code, id) {
        if (!/\.[cm]?[jt]sx?(?:\?|$)/.test(id) || !code.includes('import.meta.env.REACT_APP_')) return;
        return code.replace(/\bimport\.meta\.env\.(REACT_APP_[A-Z0-9_]+)\b/g, 'globalThis.__runtime_$1__');
      },
    },
    react(),
    tsconfigPaths(),
    svgr(),
    // TODO: Remove after @buerokratt-ria/header and @buerokratt-ria/common-gui-components
    // migrate their SVG imports from the legacy named ReactComponent export to ?react,
    // and the GUI adopts package releases containing that migration.
    svgr({
      include: '**/node_modules/@buerokratt-ria/**/*.svg',
      svgrOptions: { exportType: 'named' },
    }),
  ],
  base: 'chat',
  css: {
    preprocessorOptions: {
      scss: {
        loadPaths: [path.resolve(__dirname)],
      },
    },
  },
  build: {
    outDir: './build',
    target: 'es2015',
    emptyOutDir: true,
  },
  server: {
    headers: {
      ...(process.env.REACT_APP_CSP && {
        'Content-Security-Policy': process.env.REACT_APP_CSP,
      }),
    },
  },
  resolve: {
    alias: {
      '~@fontsource': path.resolve(__dirname, 'node_modules/@fontsource'),
      '@': `${path.resolve(__dirname, './src')}`,
    },
  },
});
