# Code Style and Maintainability

## Formatting and Characters
- Never use emojis anywhere: not in code, comments, console logs, error messages, UI labels, commit messages, or Markdown documentation.
- Prefer plain, direct English in all UI strings, logs, and errors.

## Comments
- Write comments sparingly. Code must explain *what* it does through clear structure and naming; comments should only explain *why* when a non-obvious constraint, edge case, or external API quirk is involved.
- Never add banner comments, section dividers (`// --- Helpers ---`), or JSDoc blocks that merely restate the function signature.
- Delete commented-out code immediately instead of leaving it in files.
- Exception: every `.ts`, `.tsx`, and `.css` file starts with a 1 to 5 line summary of its purpose, placed before any import statements (`//` lines in code, a `/* */` block in CSS). Add one to each new file, and update it when a file's responsibility changes.

## Naming and Readability
- Use explicit, intention-revealing names (`vaultRootPath`, `debounceSaveTimer`, `remoteModifiedAt`).
- Avoid vague names (`data`, `item`, `info`, `temp`, `handleStuff`) and single-letter variables outside short inline callbacks (`.map((file) => ...)`).
- Prefix boolean variables and functions with `is`, `has`, `can`, or `should` (`isSyncing`, `hasUnsavedChanges`).

## Modularity and Control Flow
- Keep files focused on a single responsibility and under ~250 lines. Split larger files into cohesive submodules.
- Keep functions short (under ~40 lines) and pure where possible.
- Use early returns (guard clauses) to avoid deep `if/else` nesting.
- Use strict TypeScript types, interfaces, and discriminated unions. Never use `any` or suppress errors with `@ts-ignore`.