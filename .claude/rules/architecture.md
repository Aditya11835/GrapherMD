# Cross-Platform Architecture Rules

## Platform Isolation
- Code inside `src/` must never import `electron`, `node:fs`, `node:path`, or `@capacitor/*` directly.
- All file reads, writes, directory listings, and file-watching operations in `src/` must go through the `FileSystemAdapter` interface in `src/adapters/`.
- Electron main-process capabilities must be exposed exclusively via typed IPC handlers in `electron/ipc/*Handlers.ts` (registered from `electron/main.ts`, channel names in `electron/ipc/channels.ts`) and `contextBridge` in `electron/preload.ts` (`contextIsolation: true`, `nodeIntegration: false`). The renderer reaches them only through `PlatformShell` or `FileSystemAdapter` in `src/adapters/`.

## Feature Expansion Pattern
- Build new capabilities inside `src/features/<feature-name>/` with colocated components, hooks, and types rather than adding files to flat global folders.
- Export only the public API of a feature through `src/features/<feature-name>/index.ts`. Do not reach into another feature's internal files.
- Keep Google Drive sync logic in `src/sync/` decoupled from React components; UI components should subscribe to sync state rather than calling Drive endpoints directly.

## Windows
- The app has two window kinds, both created by `createAppWindow` in `electron/appWindows.ts` from the same renderer page: the workspace (`App.tsx`) and settings (`?window=settings`, `SettingsApp.tsx`); `src/main.tsx` picks the view.
- The workspace window owns vault state, open tabs, and unsaved edits. Other windows never change them directly: they send a request through the main process, which relays it to the workspace window (see vault relocation in `electron/ipc/settingsHandlers.ts` and `useVaultRelocationRequests`).
- Each window has its own JS stores. Share state across windows through the main process (for example the `config:changed` broadcast after the app config is saved) or `localStorage` plus `storage` events (the theme). Keep `index.html`'s pre-paint script in step with any theme storage keys.

## Settings
- Every setting lives in `src/features/settings/settingsCatalog.ts`: sections (such as Options) hold categories (Appearance, Files), and categories hold settings with a name, description, search keywords, and a `Control` component. Navigation and search pick up new entries automatically; add a setting by adding an entry and its control, not by editing the window layout.
- A setting's value belongs to the feature that uses it (for example the default theme in `src/features/theme/defaultTheme.ts`); the control in `src/features/settings/` only reads and writes it through that feature's `index.ts`.

## Editor and Shell Conventions
- StarterKit's `codeBlock`, `strike`, and `undoRedo` are turned off and replaced by local extensions in `src/features/editor/` (`codeBlock.ts`, `strikethrough.ts`, `undoRedo.ts`). Change behavior there rather than re-enabling the StarterKit versions. Every way of starting a code block (slash menu, fence plus Enter, fence plus Space) must run the same command.
- The right-click menu is drawn by the renderer (`src/features/context-menu/`) in every window; do not reattach the native Electron context menu.
- Shortcut labels come from `src/components/shortcutLabel.ts` so menus and tooltips match the platform (Redo shows Ctrl+Y on Windows, Ctrl+Shift+Z elsewhere; both keys work everywhere).
- Graphics: Chromium switches are applied in `electron/graphicsSwitches.ts`. Linux GPU driver variables (`electron/gpuEnvironment.ts`) only reach the GPU process if set before Electron starts, so they are set in `vite.config.ts` for development and by a one-time relaunch in packaged Linux builds. Setting them later in `main.ts` has no effect.
