# Markdown Editor

Local-first, cross-platform Markdown editor (Web, Desktop via Electron, Mobile via Capacitor) that stores plain `.md` files locally and syncs with Google Drive.

## Commands
- `npm run dev` — Start Vite dev server and Electron desktop window
- `npm run build` — Type-check and build production bundle
- `npx tsc --noEmit` — Run strict TypeScript check of the renderer without emitting files
- `npx tsc -p tsconfig.node.json` — Type-check `electron/` and `vite.config.ts`
- `npm run lint` — Run linter across `src/` and `electron/`

## Directory Architecture
Organize all new code into strict domain layers:
- `src/core/` — Pure TypeScript domain models, Markdown parsing helpers, and editor state logic (zero UI or OS dependencies)
- `src/adapters/` — Platform storage interfaces (`FileSystemAdapter`) and implementations (`electronFsAdapter`, `webFsAdapter`, `capacitorFsAdapter`)
- `src/sync/` — Google Drive REST API client, diffing engine, and `sync-manifest.json` state manager
- `src/features/` — Self-contained vertical feature slices (e.g., `file-explorer/`, `editor/`, `command-palette/`, `sync-status/`)
- `src/components/` — Reusable, stateless UI primitives (buttons, modals, split panes)
- `electron/` — Main process (`main.ts`), shared window setup (`appWindows.ts`), the settings window (`settingsWindow.ts`), IPC handlers (`ipc/`), and the secure IPC bridge (`preload.ts`)

The desktop app runs two windows from one renderer page: the workspace and a separate settings window (`?window=settings`). Settings are listed in `src/features/settings/settingsCatalog.ts`. See "Windows" and "Settings" in `.claude/rules/architecture.md` before changing either.

## Global Constraints
- Follow all conventions in `.claude/rules/code-style.md` and `.claude/rules/architecture.md`.
- Before finishing any task, run `npx tsc --noEmit` (and `npx tsc -p tsconfig.node.json` when `electron/` or `vite.config.ts` changed) to verify there are zero type errors.