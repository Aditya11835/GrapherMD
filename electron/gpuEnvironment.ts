// Linux graphics driver environment variables that steer Mesa to the most capable graphics card:
// the discrete card of a hybrid machine, or the real Windows GPU under WSL instead of a CPU
// renderer. Chromium's GPU process inherits its environment from a zygote forked before any app
// code runs, so these must be set before Electron starts (see vite.config.ts and main.ts).

import { existsSync, readdirSync } from 'node:fs';

// WSL exposes the Windows GPUs through this device instead of /dev/dri.
const WSL_GPU_DEVICE = '/dev/dxg';
// The Windows NVIDIA driver installs these into every WSL distro.
const WSL_NVIDIA_DRIVER_FILES = ['/usr/lib/wsl/lib/nvidia-smi', '/usr/lib/wsl/lib/libcuda.so.1'];
const DRI_DEVICE_DIR = '/dev/dri';

type GpuEnvironment = Record<string, string>;

function wslGpuEnvironment(): GpuEnvironment {
  // Without /dev/dri, Mesa picks llvmpipe, a CPU renderer; d3d12 draws on the Windows GPU.
  const environment: GpuEnvironment = { GALLIUM_DRIVER: 'd3d12' };
  // Mesa's d3d12 driver uses the first Windows adapter, usually the integrated one, unless this
  // names another. An unmatched name falls back to the first adapter.
  const hasNvidiaGpu = WSL_NVIDIA_DRIVER_FILES.some((driverFile) => existsSync(driverFile));
  if (hasNvidiaGpu) environment.MESA_D3D12_DEFAULT_ADAPTER_NAME = 'NVIDIA';
  return environment;
}

function renderNodeCount(): number {
  if (!existsSync(DRI_DEVICE_DIR)) return 0;
  return readdirSync(DRI_DEVICE_DIR).filter((deviceName) => deviceName.startsWith('renderD')).length;
}

function preferredGpuEnvironment(): GpuEnvironment {
  if (process.platform !== 'linux') return {};
  if (existsSync(WSL_GPU_DEVICE)) return wslGpuEnvironment();
  // Mesa renders on the integrated card of a hybrid machine unless DRI_PRIME asks for the other.
  return renderNodeCount() > 1 ? { DRI_PRIME: '1' } : {};
}

// Only the variables not already set: a value the user set at launch always wins.
export function missingGpuEnvironment(currentEnvironment: NodeJS.ProcessEnv): GpuEnvironment {
  const preferredEntries = Object.entries(preferredGpuEnvironment());
  return Object.fromEntries(preferredEntries.filter(([name]) => currentEnvironment[name] === undefined));
}
