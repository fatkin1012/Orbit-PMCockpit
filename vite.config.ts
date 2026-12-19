import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const PLUGIN_ID = 'pm-cockpit';

export default defineConfig({
  plugins: [
    react({
      jsxRuntime: 'classic'
    })
  ],
  resolve: {
    alias: {
      '@toolbox/sdk': path.resolve(__dirname, './sdk/index.ts')
    }
  },
  esbuild: {
    jsx: 'transform',
    jsxFactory: 'React.createElement',
    jsxFragment: 'React.Fragment'
  },
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/plugin.tsx'),
      name: 'PMCockpitPlugin',
      formats: ['es'],
      fileName: () => 'plugin.js'
    },
    rollupOptions: {
      external: ['react', 'react-dom/client', '@toolbox/sdk'],
      output: {
        inlineDynamicImports: true
      }
    },
    target: 'esnext',
    sourcemap: true
  }
});
