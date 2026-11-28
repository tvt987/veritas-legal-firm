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
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/three/') ||
            id.includes('node_modules\\three\\')
          ) {
            return 'three';
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/scheduler/') ||
            id.includes('node_modules\\react\\') ||
            id.includes('node_modules\\react-dom\\') ||
            id.includes('node_modules\\scheduler\\')
          ) {
            return 'react';
          }
          if (
            id.includes('/src/engines/capTable3dEngine') ||
            id.includes('\\src\\engines\\capTable3dEngine')
          ) {
            return 'cap-table-3d-engine';
          }
          if (
            id.includes('/src/engines/capTableWaterfallEngine') ||
            id.includes('\\src\\engines\\capTableWaterfallEngine')
          ) {
            return 'cap-table-engine';
          }
          if (id.includes('/src/engines/') || id.includes('\\src\\engines\\')) {
            return 'engines';
          }
          return undefined;
        },
      },
    },
  },
});
