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
- App shell with the Inbox, Today, Upcoming and Browse tabs.
- CI: lint, types, layers, unit and end-to-end tests, licence and audit checks, Lighthouse, CodeQL,
  GitHub Pages deploy.
