// Renderer entry point: loads fonts and global styles and mounts the view this window shows. The
// workspace window also starts loading the vaults and the Bin maintenance timer; the settings window
// (opened with ?window=settings) shows only the settings.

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
import { SettingsApp } from './SettingsApp';
import { startBinMaintenance } from './features/bin';
import { initializeVaults } from './features/vault';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('The #root element is missing from index.html.');

const isSettingsWindow = new URLSearchParams(window.location.search).get('window') === 'settings';

createRoot(rootElement).render(<StrictMode>{isSettingsWindow ? <SettingsApp /> : <App />}</StrictMode>);

async function loadWorkspace(): Promise<void> {
  await initializeVaults();
  await startBinMaintenance();
}

if (!isSettingsWindow) void loadWorkspace();
