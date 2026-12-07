# Cross-Platform Architecture Rules

## Platform Isolation
- Code inside `src/` must never import `electron`, `node:fs`, `node:path`, or `@capacitor/*` directly.
- All file reads, writes, directory listings, and file-watching operations in `src/` must go through the `FileSystemAdapter` interface in `src/adapters/`.
- Electron main-process capabilities must be exposed exclusively via typed `ipcMain.handle` channels in `electron/main.ts` and `contextBridge` in `electron/preload.ts` (`contextIsolation: true`, `nodeIntegration: false`).

## Feature Expansion Pattern
- Build new capabilities inside `src/features/<feature-name>/` with colocated components, hooks, and types rather than adding files to flat global folders.
- Export only the public API of a feature through `src/features/<feature-name>/index.ts`. Do not reach into another feature's internal files.
- Keep Google Drive sync logic in `src/sync/` decoupled from React components; UI components should subscribe to sync state rather than calling Drive endpoints directly.