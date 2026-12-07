---
name: code-audit
description: Audit recent or target code changes for emojis, redundant comments, oversized files, vague variable names, and cross-platform boundary leaks. Use when reviewing code quality or refactoring.
---

# Code Quality and Modularity Audit

Inspect the target files (or `git diff` if no files are specified) against these checks and fix any violations directly:

1. **Emoji Check:** Remove any emoji characters from code, comments, logs, and Markdown files.
2. **Comment Hygiene:** Delete comments that restate what the code already expresses clearly. Keep only comments explaining non-obvious intent, edge cases, or external API constraints. Keep the 1 to 5 line file-header summary that every `.ts`, `.tsx`, and `.css` file starts with (before its imports); add one if it is missing, and correct it if it no longer matches the file.
3. **Naming Clarity:** Rename ambiguous identifiers (`data`, `obj`, `res`, `temp`) to specific domain names.
4. **Function and File Size:** Refactor functions exceeding ~40 lines or deeply nested conditionals using early returns and small helper functions. Split files exceeding ~250 lines by responsibility.
5. **Platform Boundary Check:** Verify no file under `src/` imports Electron, Node built-ins, or Capacitor plugins outside `src/adapters/`.
6. **Type Verification:** Run `npx tsc --noEmit` after refactoring to ensure everything compiles cleanly.