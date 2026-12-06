import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022',
    modulePreload: {
      polyfill: false,
      resolveDependencies(_filename, deps) {
        return deps.filter(
          (dep) =>
            !dep.includes('workbench-deep') &&
            !dep.includes('Contract') &&
            !dep.includes('CapTable') &&
            !dep.includes('Practice') &&
            !dep.includes('Partners') &&
            !dep.includes('Consultation') &&
            !dep.includes('SavedDrafts'),
        );
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Rule 5: Normalize Windows backslashes to forward slashes first
          const norm = id.split('\\').join('/');

          if (norm.includes('/node_modules/three/') || norm.includes('/src/stage3d/')) {
            return 'vendor-three';
          }

          if (
            norm.includes('/node_modules/react/') ||
            norm.includes('/node_modules/react-dom/') ||
            norm.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }

          if (
            norm.includes('/src/components/WorkbenchDeepSuite') ||
            norm.includes('/src/engines/interactiveArchitectureRfcExporter') ||
            norm.includes('/src/engines/contractEngine') ||
            norm.includes('/src/engines/retainer')
          ) {
            return 'workbench-deep';
          }

          return undefined;
        },
      },
    },
  },
});
