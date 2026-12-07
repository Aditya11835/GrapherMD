// Renderer entry point: loads fonts and global styles, mounts the React app, and starts loading
// the vaults and the Bin maintenance timer.

import '@fontsource-variable/instrument-sans/wght.css';
import '@fontsource-variable/literata/opsz.css';
import '@fontsource-variable/literata/opsz-italic.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { startBinMaintenance } from './features/bin';
import { initializeVaults } from './features/vault';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('The #root element is missing from index.html.');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

async function loadWorkspace(): Promise<void> {
  await initializeVaults();
  await startBinMaintenance();
}

void loadWorkspace();
