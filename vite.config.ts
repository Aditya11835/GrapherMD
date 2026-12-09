// Vite build for the renderer plus the Electron main and preload bundles. Also sets the Linux GPU
// driver environment before the dev server starts Electron.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron/simple';
import { missingGpuEnvironment } from './electron/gpuEnvironment.ts';

// The plugin starts Electron with this process's environment, which is the only point early
// enough for the GPU driver variables to reach Chromium's GPU process.
Object.assign(process.env, missingGpuEnvironment(process.env));

export default defineConfig({
  base: './',
  plugins: [
    react(),
    electron({
      main: {
        entry: 'electron/main.ts',
      },
      preload: {
        input: 'electron/preload.ts',
      },
    }),
  ],
});