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
  (Replace or Merge) and browser file save and open.
- App shell with the Inbox, Today, Upcoming and Browse tabs.
- Design system primitives (buttons, chips, round priority checkbox, task rows, list groups, dialog,
  bottom sheet, Undo snackbar, text field, segmented control, progress ring, skeleton) and a dev-only
  gallery at `/gallery`.
- Tasks: create, edit, complete and delete from the Inbox. The task editor sheet has title, notes,
  project and priority, and Back closes it. Swipe a row right to complete it; completing gives a
  haptic tick where the device supports it.
- Subtasks: add, rename, complete and delete them in the task editor of a saved task. The parent row
  shows progress such as 1/3, and subtasks do not appear as rows of their own. Deleting or moving a
  task takes its subtasks with it.
- Settings, reached from Browse: theme (system, light, dark, AMOLED), 8 accent colours and text
  size 90 to 130%, applied before first paint on the next load; persistent storage status;
  export and import of a backup with a preview, Merge or Replace everything, and a reminder when
  there has been no backup for 14 days; a local error log of the last 200 errors with a copy-report
  button that leaves out API keys; version, licence, source link and third-party licences.
- Back on a tab with nothing open asks "Exit Tempo?" instead of stepping through earlier tabs.
  Switching tabs no longer adds history entries; Back still closes an open sheet first.
- Projects with a name, colour and emoji. Browse lists active projects, with a switch for paused and
  archived ones. The project screen groups tasks by priority, and its menu edits, pauses, archives or
  deletes the project. Deleting a project deletes its tasks with it.
- Deleted tasks, projects and labels are removed for good 30 days after deletion, when the app starts.
- Labels with a name and an optional colour. Browse, Labels lists them and its sheet creates, renames,
  recolours or deletes one; names are unique ignoring case. The task editor tags a task with any
  labels, and task rows show them by name. Priorities P1 to P4 show on every row by ring colour and
  thickness, and the checkbox announces "Priority N" to screen readers, P4 included.
- Undo: completing, deleting or moving a task, deleting a project and moving a project each show an Undo
  snackbar for 6 seconds.
- Today: overdue and due-today tasks with their project, a Done today group, a progress ring, a
  streak of days with a completed task (one skipped day a week is forgiven) and kind empty states.
  Upcoming: a week strip that jumps to a day, an overdue group and open tasks by day. Tasks in paused
  or archived projects stay out of both. Finishing a P1 task or clearing Today fires a short confetti
  burst, skipped with reduced motion.
- The Inbox also shows tasks whose project was deleted, and its Completed group shows the latest 10
  until you ask for all. `/task/<id>` links open the task.
- The app reopens on the last tab at the same scroll position.
- Quick add at the bottom of the Inbox: type `Call mum #Home @phone !1` and chips show the project,
  labels and priority as you type. Tap a chip to pick another or remove it. An unknown project stays
  in the title instead of being created; a new label is created. Dates and durations come in
  iteration 2.
- Long lists: a group of more than 300 tasks only mounts the rows near the screen (via
  `@tanstack/virtual-core`), so 500 tasks scroll smoothly. Shorter lists render as before.
- Reorder tasks in the Inbox and inside a project's priority groups: drag the grip, or use the Move up
  and Move down buttons on each row. A move shows an Undo snackbar. In a group of more than 300 tasks
  only the buttons reorder.
- CI: lint, types, layers, unit and end-to-end tests, licence and audit checks, Lighthouse, CodeQL,
  GitHub Pages deploy.

### Fixed

- Completing a task no longer loses keyboard focus: it moves to the next row, and Undo returns it to the
  restored row. A closing sheet no longer pulls focus back from where it has moved on.
- The Move up and Move down buttons and the drag grip on task rows are now 48 by 48, side by side.
- Code behind a disabled iteration flag is now left out of the production build.
- Development tools no longer pull in vulnerable versions of tar, glob, minimatch or css-what. The
  licence check and the third-party notice now read `package-lock.json`; the allow list is unchanged.
