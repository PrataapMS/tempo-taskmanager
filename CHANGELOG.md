# Changelog

## Unreleased

### Added

- MIT licence.
- Project scaffold: Vite, Preact, TypeScript (strict), PWA with offline app shell.
- Layered architecture with enforced dependency rules; domain types and ports from the spec.
- Design tokens for all modes and accents, with a WCAG contrast test.
- Dexie database schema v1.
- Task, project and label repositories with soft delete, `rev` tracking, live `watch()` queries
  feeding Preact signals, and fractional ordering; in-memory fakes for tests.
- Backup file format (versioned, validated, SHA-256 checksum) with export and import use-cases
  (Replace or Merge) and browser file save and open. The Settings buttons come with #15.
- App shell with the Inbox, Today, Upcoming and Browse tabs.
- Design system primitives (buttons, chips, round priority checkbox, task rows, list groups, dialog,
  bottom sheet, Undo snackbar, text field, segmented control, progress ring, skeleton) and a dev-only
  gallery at `/gallery`.
- CI: lint, types, layers, unit and end-to-end tests, licence and audit checks, Lighthouse, CodeQL,
  GitHub Pages deploy.

### Fixed

- Code behind a disabled iteration flag is now left out of the production build.
