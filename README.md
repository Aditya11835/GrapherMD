# GrapherMD

A local-first Markdown note-taking app. Your notes are plain `.md` files in folders you choose, edited in a clean, block-style writing surface.

> Status: **desktop only (Windows, macOS, Linux).** Download the installers from [Releases](https://github.com/Aditya11835/GrapherMD/releases), or visit the [website](https://aditya11835.github.io/GrapherMD/). Web and mobile are planned; see [Roadmap](#roadmap).

## Overview

### What it is

GrapherMD is a note-taking app in the spirit of Obsidian and Notion. Every note is an ordinary Markdown file on your own disk, so you can open it in any other editor, back it up, or put it under version control. Nothing is locked inside a database or a company's cloud.

The name comes from the Greek *graph-*, "to write": a *grapher* is a writer, and *MD* is Markdown.

### What it does today

- **Vaults and pages:** a vault is a folder of notes, and each page is one Markdown file. A page can have sub-pages, shown as a tree in the sidebar. You can sort the tree, expand or collapse it, and rename pages inline.
- **A WYSIWYG editor:** you see formatted text, but the file saved to disk is plain Markdown.
  - Headings, text styles, text and background colors, lists, quotes, and code blocks.
  - LaTeX math, inline (`$...$`) or as blocks (`$$...$$`).
  - A `/` menu for inserting blocks, and a right-click menu with Styles and Table submenus.  
  - Images, added from the `/` menu, pasted, or dropped onto the page. Images are copied into the vault's `attachments` folder and can be resized by dragging; the width is saved in the Markdown (`![alt|320](path)`).
  - File attachments such as PDFs, shown as a file card that opens the file in its default app.
  - Markdown tables with Notion-style editing.
- **Tabs:** each open page gets a tab, and your tabs come back when you reopen the app. Each tab keeps its own undo history. Pages save themselves a second after you stop typing (and when you switch away from the app), and the app only asks before closing if a page could not be saved. Autosave can be turned off in Settings.
- **Links between pages,** even across vaults. Links stay correct when you rename or move a page, and each page shows which other pages link to it.
- **A Bin:** deleted pages and vaults can be restored for 7 days.
- **A page tree you can rearrange:** drag a page onto another page to make it a sub-page, or onto the empty space below to move it to the top. The sidebar can be resized by dragging its edge.
- **Google Drive sync:** sign in with Google and your vaults sync through a `GrapherMD` folder in your own Drive.
  - Choose which vaults sync; the choice applies to all your devices. A vault can also be deleted from Drive from the same list. Choose how often: every hour, 6 hours, 12 hours or day, plus when the app opens and before it closes. Or choose Manual only and use Sync now.
  - Saving with Ctrl+S, renaming or moving a page, switching vaults, and adding or removing an attachment also sync a moment later, even with Manual only.
  - Pages, attachments and page titles sync. Renamed and moved pages arrive renamed or moved, and a page deleted on one device goes to the Bin on the others.
  - If a page was changed on two devices, both versions are kept, for example `Ideas.md` and `Ideas (conflict, phone, 2026-12-24).md`, so nothing is lost.
  - GrapherMD can only see the files it creates in your Drive, never the rest of it.
- **Settings in their own window:** searchable, covering the default theme (Dark, Light or System), the location of your vaults, autosave, and sync.
- **Dark and light themes,** and hardware-accelerated rendering on the best graphics card available.

### Where it's headed

The finished GrapherMD will run on desktop, and on Android. All versions will read the same plain Markdown files and keep them in step through your own Google Drive. There is no paid sync service: your notes sync through storage you already own.

### Why it exists

GrapherMD was built for two reasons.

1. **To learn by building something real.** It's a hands-on way to learn Electron, React, TypeScript and cross-platform architecture, by making a tool that is actually used every day.
2. **To fill a personal need.** The goal is an Obsidian-like app for personal notes without a paid subscription for syncing between devices. It should be independent of any one platform, so notes are available on every device.

Owning the code also means any missing feature can be added directly, without waiting for Notion or Obsidian to get to it. If it solves this problem for its author, it may well be useful to others too.

## Installation

### Prerequisites

- **[Git](https://git-scm.com/)**
- **[Node.js](https://nodejs.org/) 22 or newer**, which includes npm. Vite 8 needs Node 20.19+ or 22.12+; the project is developed on Node 22.
- **On Linux,** the usual libraries any Electron app needs. Most desktop distributions already have them.

### Run it from source

1. Clone the repository:

   ```bash
   git clone <your-repo-url> GrapherMD
   cd GrapherMD
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the app in development mode:

   ```bash
   npm run dev
   ```

   This starts the Vite dev server and opens the GrapherMD window. Changes to the interface reload instantly, and changes to the main process restart the window.

4. On first launch, choose where your vaults should live. The default is `Documents/GrapherMD Vaults`. Then create your first vault.

5. Optional, for Google Drive sync: create a Google Cloud project with the Google Drive API turned on and a **Desktop app** OAuth client that asks for the `drive.file`, `openid` and email scopes. Put its credentials in a `.env.local` file in the project root, which git ignores:

   ```
   GRAPHERMD_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GRAPHERMD_GOOGLE_CLIENT_SECRET=your-client-secret
   ```

   They are built into the desktop app's main process only. Without them, everything except sync works.

Other useful commands:

| Command | What it does |
|---|---|
| `npm run build` | Type-checks everything and builds the production bundle into `dist/` and `dist-electron/` |
| `npm run typecheck` | Type-checks the interface code (`src/`) |
| `npx tsc -p tsconfig.node.json` | Type-checks the Electron code and the Vite config |
| `npm run lint` | Lints `src/` and `electron/` with Oxlint |

### Build an installer

GrapherMD uses [electron-builder](https://www.electron.build/) to package the app. Installers are written to `release/<version>/`.

| Platform | Command | Output |
|---|---|---|
| Windows | `npm run dist:win` | `GrapherMD-<version>-Setup.exe`, an installer that lets you choose the install folder |
| macOS | `npm run dist:mac` | `GrapherMD-<version>-arm64.dmg` (Apple Silicon) and `GrapherMD-<version>-x64.dmg` (Intel) |
| Linux | `npm run dist:linux` | Installers `graphermd_<version>_amd64.deb` (Ubuntu, Debian, Mint) and `graphermd-<version>.x86_64.rpm` (Fedora, openSUSE), plus the portable `GrapherMD-<version>.AppImage` and `graphermd-<version>.tar.gz` |
| The current OS | `npm run dist` | The installer for whatever system you're on |

Steps:

1. Follow steps 1 and 2 of [Run it from source](#run-it-from-source).
2. Run the command for your platform, for example:

   ```bash
   npm run dist:linux
   ```

   The first run downloads Electron and the packaging tools, so it takes a few minutes. Later runs are faster.

3. Find the result in `release/<version>/` and install or run it:
   - **Windows:** run the `Setup.exe`.
   - **macOS:** open the `.dmg` for your Mac and drag GrapherMD into Applications.
   - **Linux:** install the package for your distribution, which adds GrapherMD to the app menu:

     ```bash
     sudo apt install ./graphermd_<version>_amd64.deb      # Ubuntu, Debian, Mint
     sudo dnf install ./graphermd-<version>.x86_64.rpm     # Fedora
     ```

     Or run the AppImage without installing:

     ```bash
     chmod +x GrapherMD-<version>.AppImage
     ./GrapherMD-<version>.AppImage
     ```

     Or extract the `.tar.gz` and run the `graphermd` binary inside.

Notes:

- **Build on the system you're building for.** macOS installers can only be built on macOS. A Windows installer can be built on Linux only if [Wine](https://www.winehq.org/) is installed, so building it on Windows is simpler. The `.deb` and `.rpm` need extra packages: `sudo apt install rpm` on Ubuntu, or `sudo dnf install rpm-build libxcrypt-compat` on Fedora.
- **Releases are built automatically.** Pushing a version tag builds every installer on GitHub's Windows, macOS and Linux machines and attaches them to a [GitHub Release](../../releases) (see `.github/workflows/release.yml`):

  ```bash
  git tag v0.2.1
  git push origin v0.2.1
  ```

  The tag sets the version the installers are named after. Versions before 1.0.0, and tags with a suffix such as `v1.2.0-beta.1`, are published as pre-releases (betas), so they never show as the latest release. For Google Drive sync to work in released builds, add `GRAPHERMD_GOOGLE_CLIENT_ID` and `GRAPHERMD_GOOGLE_CLIENT_SECRET` as repository secrets under **Settings → Secrets and variables → Actions**.
- **The builds are not signed with a certificate yet.** Windows SmartScreen and macOS Gatekeeper will warn the first time you open the app.
  - On Windows, choose "More info", then "Run anyway".
  - On macOS, drag the app into Applications, try to open it, then choose **Open Anyway** in **System Settings → Privacy & Security**. The Mac app has an ad-hoc signature (`mac.identity` is `"-"`), so Apple Silicon Macs do not report it as damaged. If one still does, run `xattr -cr /Applications/GrapherMD.app` in Terminal.

## Tech Stack

| Technology | What it is | Why it was picked |
|---|---|---|
| [Electron](https://www.electronjs.org/) | Builds desktop apps from web technologies by bundling Chromium and Node.js | One codebase for Windows, macOS and Linux, with full access to the local file system that a local-first notes app needs |
| [React](https://react.dev/) 19 | Component-based UI library | A mature, well-understood way to build an interactive interface, and the same UI code can later serve the web and mobile versions |
| [TypeScript](https://www.typescriptlang.org/) | JavaScript with static types, in strict mode | Catches mistakes before they run, and makes the boundaries between layers (UI, platform adapters, main process) explicit and safe to change |
| [Vite](https://vite.dev/) 8 | Development server and bundler | Very fast startup and instant reloads; [vite-plugin-electron](https://github.com/electron-vite/vite-plugin-electron) builds and restarts the Electron main process alongside the interface |
| [TipTap](https://tiptap.dev/) 3 (built on [ProseMirror](https://prosemirror.net/)) | A framework for rich-text editors | Gives a Notion-style block editor with full control over behavior, plus `@tiptap/markdown`, which reads and writes Markdown so files stay plain text. Math is rendered with [KaTeX](https://katex.org/) |
| [electron-builder](https://www.electron.build/) | Packages Electron apps into installers | One configuration produces a Windows installer, a macOS disk image, and Linux AppImage and archive builds |
| [Oxlint](https://oxc.rs/) | A JavaScript and TypeScript linter written in Rust | Fast enough to run constantly, and catches common bugs and React hook mistakes |
| [Fontsource](https://fontsource.org/) | Self-hosted open-source fonts | The fonts ship inside the app, so it works offline and looks the same everywhere. It uses Instrument Sans for the interface, Literata for reading and JetBrains Mono for code |

Sync uses the [Google Drive API](https://developers.google.com/drive) with the `drive.file` scope. Sign-in runs in the system browser, and the saved sign-in is encrypted with the operating system's keychain through Electron's `safeStorage`.

Planned addition: [Capacitor](https://capacitorjs.com/) for the Android and iOS apps.

### How the code is organized

The code is split so the same app can later run on other platforms. All file access goes through a platform adapter (`src/adapters/`), so the web and mobile versions only need new adapters, not a new app.

- `src/core/`: pure logic with no UI or system dependencies.
- `src/features/`: one self-contained folder per feature (editor, sidebar, settings, and so on).
- `src/components/`: shared UI building blocks.
- `src/sync/`: the Google Drive sync engine (Drive client, sync manifest, conflict handling), free of UI code.
- `site/`: the project website, built by `npm run site` and published to GitHub Pages by `.github/workflows/pages.yml`.
- `electron/`: the desktop main process and a secure bridge to the interface. The bridge runs with `contextIsolation` on, `nodeIntegration` off, and a sandboxed preload script.

## Roadmap

- [x] Desktop app: vaults, pages and sub-pages, tabs, WYSIWYG Markdown editing, links and backlinks, Bin, settings window
- [x] Find and replace within a page
- [x] Images, attachments and tables
- [x] Autosave a second or two after you stop typing, so pages rarely sit with unsaved edits
- [x] Google Drive sync, with a sync status indicator
  - Changes made on other devices show up in open tabs and the sidebar
  - When a page was edited on two devices, both versions are kept: yours stays as `Ideas.md`, the other is saved as `Ideas (conflict, phone, 2026-12-24).md`, and a notice tells you to merge them
- [ ] Android versions with Capacitor
- [x] App icon
- [ ] Code-signed installers

## License

GrapherMD is released under the [MIT License](LICENSE): you may use, copy, change and share it freely, as long as the copyright notice and license text are kept. It is provided "as is", without warranty of any kind.

GrapherMD is a free, non-commercial hobby project. It has no ads, paid features or subscriptions, and its author makes no money from it. There is no guaranteed support, so keep your own backups of notes that matter.

The app is built with open-source software, each under its own license: MIT-licensed packages such as React, TipTap, ProseMirror and KaTeX, and fonts under the SIL Open Font License (Instrument Sans, JetBrains Mono and Literata). Their full license texts ship with every installer as `THIRD_PARTY_NOTICES.txt` and appear in the app under **Settings > About > Open-source software**. Electron and Chromium ship their own notices in the app folder. To regenerate the list after changing dependencies, run `npm run notices` (`npm run build` does this too).

See the [Privacy Policy](PRIVACY.md) for what the app does with your data. In short: notes stay on your devices and in your own Google Drive, and nothing is sent to the developer.

Google and Google Drive are trademarks of Google LLC. GrapherMD is an independent project and is not made by, affiliated with, or endorsed by Google, Notion or Obsidian. Other product names belong to their owners and are used only to describe what GrapherMD works with or resembles.
