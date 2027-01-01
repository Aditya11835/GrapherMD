// Vite build for the renderer plus the Electron main and preload bundles. Also sets the Linux GPU
// driver environment before the dev server starts Electron, gives the renderer the app version, and
// bakes the Google sign-in client (from .env.local, never committed) into the main bundle only.

import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron/simple';
import { missingGpuEnvironment } from './electron/gpuEnvironment.ts';

// The plugin starts Electron with this process's environment, which is the only point early
// enough for the GPU driver variables to reach Chromium's GPU process.
Object.assign(process.env, missingGpuEnvironment(process.env));

const appVersion = (JSON.parse(readFileSync('package.json', 'utf-8')) as { version: string }).version;

const GOOGLE_CLIENT_KEYS = ['GRAPHERMD_GOOGLE_CLIENT_ID', 'GRAPHERMD_GOOGLE_CLIENT_SECRET'];

function googleClientDefines(mode: string): Record<string, string> {
  const environment = loadEnv(mode, process.cwd(), 'GRAPHERMD_');
  return Object.fromEntries(GOOGLE_CLIENT_KEYS.map((key) => [`process.env.${key}`, JSON.stringify(environment[key] ?? '')]));
}

export default defineConfig(({ mode }) => ({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(appVersion) },
  plugins: [
    react(),
    electron({
      main: {
        entry: 'electron/main.ts',
        vite: { define: googleClientDefines(mode) },
      },
      preload: {
        input: 'electron/preload.ts',
      },
    }),
  ],
}));
