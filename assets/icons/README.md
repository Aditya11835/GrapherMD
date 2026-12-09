# App icons

electron-builder reads the app icon from this folder (`directories.buildResources` in `package.json`). Until these files exist, builds use the default Electron icon.

| File | Used for | Format |
|---|---|---|
| `icon.png` | Linux (AppImage, archive), and the source for other sizes | PNG, at least 512 x 512, ideally 1024 x 1024, square with transparency |
| `icon.ico` | Windows installer and app | ICO containing 16, 32, 48, 64, 128 and 256 px sizes |
| `icon.icns` | macOS app and disk image | ICNS, built from a 1024 x 1024 PNG |

If only `icon.png` is present, electron-builder converts it for Windows and macOS. Providing `icon.ico` and `icon.icns` gives sharper results at small sizes.

This folder is only used when packaging; nothing in it is bundled into the app itself.
