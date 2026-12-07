---
name: new-feature
description: Scaffold and implement a new modular feature slice in src/features/ while preserving cross-platform adapter boundaries and clean code rules. Use when adding a new capability, panel, or workflow to the editor.
---

# New Feature Workflow

When adding a new feature to the Markdown editor, execute these steps in order:

1. **Inspect Existing Boundaries:** Check `src/adapters/`, `src/core/`, and `src/features/` to reuse existing types and storage abstractions instead of duplicating logic.
2. **Design Contracts First:** Define clean TypeScript interfaces for the feature's state and inputs before writing UI code.
3. **Create a Self-Contained Slice:** Place all feature files under `src/features/<feature-name>/`:
   - `types.ts` — Feature-specific interfaces and state shapes
   - `<FeatureName>.tsx` — Primary UI component
   - `use<FeatureName>.ts` — State and side-effect hook (if needed)
   - `index.ts` — Clean public exports
4. **Integrate Minimally:** Wire the feature into the application shell using only its public `index.ts` export.
5. **Verify:** Run `npx tsc --noEmit` and confirm zero TypeScript errors, zero emojis, and no direct Node/Electron/Capacitor imports inside `src/`.