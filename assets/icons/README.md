# App icons

The GrapherMD icon is a clay tablet with a reed stylus. The tablet spells the app's name in Old Persian cuneiform: ga-ra-fa / u-ra, then the word divider, read "grafur".

electron-builder reads these files when packaging (`win.icon`, `mac.icon` and `linux.icon` in `package.json`). Nothing in this folder is bundled into the app itself.

| File | Used for | Made from |
|---|---|---|
| `icon.ico` | Windows installer and app | `source/desktop.svg`, at 16, 24, 32, 48, 64, 128 and 256 px |
| `icon.icns` | macOS app and disk image | `source/macos.svg`, at 16 to 1024 px including Retina sizes |
| `linux/<size>x<size>.png` | Linux menus and launchers (deb, rpm, AppImage) | `source/desktop.svg`, at 16 to 1024 px |
| `icon.png` | Fallback for tools that want one large image | `source/desktop.svg`, at 1024 px |

The window icon on Windows and Linux is `public/app-icon.png` (256 px, from `source/desktop.svg`). Vite copies it into `dist/`, and `electron/appWindows.ts` sets it on each window.

The two sources differ only in their plate. `desktop.svg` has a rounded square with transparent corners. `macos.svg` follows Apple's icon grid: an 824 px squircle centered on the 1024 px canvas, with a drop shadow in the margin.

To change the icon, edit both sources and render every size again from the vector. Don't scale down one large PNG, because the small sizes come out blurry.
