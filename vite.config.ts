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
            !dep.includes('ProjectDocsDrawer') &&
            !dep.includes('workbench-deep') &&
            !dep.includes('three-postprocessing') &&
            !dep.includes('postprocessing') &&
            !dep.includes('stage3d') &&
            !dep.includes('vendor-three') &&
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
          // Normalize Windows backslashes to forward slashes first
          const norm = id.split('\\').join('/');

          // Keep vite/preload-helper & tiny shared core modules in lightweight core chunk
          // so Rollup never hoists them into heavy lazy chunks (workbench-deep / stage3d / vendor-three)
          if (
            norm.includes('vite/preload-helper') ||
            norm.includes('preload-helper') ||
            norm.includes('/node_modules/react/') ||
            norm.includes('/node_modules/react-dom/') ||
            norm.includes('/node_modules/scheduler/') ||
            norm.includes('/src/components/Icons') ||
            norm.includes('/src/engines/fiveVesselWaterfallEngine') ||
            norm.includes('/src/engines/studioRuntime') ||
            norm.includes('/src/engines/conflictBookingEngine')
          ) {
            return 'vendor-react';
          }

          // Isolate lazy discrete-GPU-only postprocessing passes from core Three.js
          if (norm.includes('/node_modules/three/examples/jsm/postprocessing/')) {
            return 'three-postprocessing';
          }

          if (norm.includes('/node_modules/three/')) {
            return 'vendor-three';
          }

          if (norm.includes('/src/stage3d/')) {
            return 'stage3d';
          }

          if (norm.includes('/src/components/ProjectDocsDrawer')) {
            return 'ProjectDocsDrawer';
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
