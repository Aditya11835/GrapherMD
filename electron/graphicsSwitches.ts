// Chromium startup switches that make the app draw hardware accelerated on the most capable
// graphics card the device has, and that drop Linux's trailing wheel-scroll animation. A packaged
// Linux build restarts itself once when the graphics driver environment still needs setting.
// Must run before the app is ready, because the GPU process reads these when it starts.

import { app } from 'electron';
import { missingGpuEnvironment } from './gpuEnvironment';

const GPU_RELAUNCH_MARKER = 'MARKDOWN_EDITOR_GPU_RELAUNCHED';

// Returns true when the app is restarting and must not start up in this process. In development
// vite.config.ts sets the same variables before Electron starts, so no restart happens there.
export function relaunchWithGpuEnvironment(): boolean {
  if (process.platform !== 'linux' || !app.isPackaged) return false;
  if (process.env[GPU_RELAUNCH_MARKER] !== undefined) return false;
  const missingEnvironment = missingGpuEnvironment(process.env);
  if (Object.keys(missingEnvironment).length === 0) return false;
  Object.assign(process.env, missingEnvironment, { [GPU_RELAUNCH_MARKER]: '1' });
  app.relaunch();
  app.exit(0);
  return true;
}

export function applyGraphicsSwitches(): void {
  // Without this, Chromium renders in software on any driver missing from its allowlist, which
  // includes the WSL d3d12 driver. A driver that really fails crashes the GPU process, and
  // Chromium then falls back to software on its own.
  app.commandLine.appendSwitch('ignore-gpu-blocklist');
  // On Windows and macOS machines with both an integrated and a discrete card, use the discrete one.
  app.commandLine.appendSwitch('force_high_performance_gpu');
  // Chromium animates every wheel step on Linux, which trails behind the wheel; Linux desktop apps
  // scroll immediately.
  if (process.platform === 'linux') app.commandLine.appendSwitch('disable-smooth-scrolling');
}
