# Tempo (working name): Smart Task Planner, Product and Architecture Spec

2026-12-19

> Copied verbatim from the source Claude Doc: https://claude.ai/artifact/W5weAED9RkaFqutYgLb8BA (rev 17). Diagrams were redrawn as Mermaid.

## 1. Vision and principles

Tempo is an offline-first task planner that looks and feels like Todoist, then goes further: it breaks big tasks into steps, estimates their size, and proposes when to do them. It works with no account, no server and no AI key. The AI only makes it smarter.

This spec is written so each iteration (section 11) can be handed to a coding session on its own and ship a complete, usable app.

**Goals**

- **G1.** Capture a task in under 5 seconds: typed, shared from another app, or by voice.
- **G2.** Every iteration ships a finished app. No dead buttons, no half-built screens.
- **G3.** Works fully offline. Data leaves the device only when the user exports it or turns on an AI key.
- **G4.** Costs nothing to run: static hosting, no backend, no domain needed.
- **G5.** One codebase serves the installable PWA and the Android app for F-Droid.

**Design principles**

- **Local-first.** IndexedDB on the device is the single source of truth.
- **Propose, never impose.** The planner suggests; the user accepts. Nothing moves silently.
- **Deterministic core, AI at the edge.** Scheduling is pure code. The AI only estimates and breaks tasks down.
- **Degrade gracefully.** No key, no network or no notification permission still leaves a useful app.
- **Vertical slices.** Each iteration adds a thin feature through every layer, end to end.
- **Modular by contract.** Features talk to each other and to the platform through typed interfaces, never through each other’s internals.

**Non-goals for v1**

- Multi-user collaboration, shared projects, accounts.
- Live cross-device sync. The data model is sync-ready, but sync itself is not built.
- iOS app, Play Store listing, web push server.
- Gamified social features (leaderboards, friends).

## 2. Feature map and scope

Every feature below lands in exactly one iteration (section 11). The iteration number says when a user can first use it.

| Area | Feature | Behaviour | Iter. |
|---|---|---|---|
| Tasks | Basic task management | Create, edit, complete, delete with undo. Notes, priority P1 to P4. | 1 |
| Tasks | Subtasks | Manual subtasks and checklists, shown as progress (0/1) on the parent row. One level deep. A subtask has a title and a done state and always sits in its parent's project. Add, rename, complete and delete them in the editor of a saved task. | 1 |
| Capture | Quick add | One-line entry with #project, @label, !priority. | 1 |
| Projects | Active projects | Unlimited projects with colour and emoji. States: active, paused, archived. Only active ones show by default. | 1 |
| Views | Inbox, Today, Upcoming, Browse | The four tabs from the reference screenshots, including the overdue group and week strip. | 1 |
| Theme | Themes | Light, dark, system, AMOLED, plus 8 accent colours and a text-size setting. | 1 |
| Backup | Manual backup | Export and import one JSON file. | 1 |
| Time | Due date and time | Natural language: “call bank tomorrow 5pm”. | 2 |
| Time | Task durations | Minutes per task, shown on the row. | 2 |
| Time | Recurring tasks | Fixed or after-completion repeats. | 2 |
| Filters | Filter views and search | Saved queries such as “due this week, under 30 min, Work”. | 2 |
| Reminders | Custom reminders | At time, before due, recurring, snooze. Best-effort on the web. | 2 |
| Backup | Auto snapshots | Rolling daily snapshots stored on the device. | 2 |
| Import | Todoist import | CSV import with project and label mapping. | 2 |
| Calendar | Calendar views | Day, week and month, with drag-to-time-block and busy times from an ICS file. | 3 |
| Planning | Capacity and triage | Daily capacity meter. Overdue triage: drop, defer, break down or keep. | 3 |
| Smart planner | Complexity and schedule | Size S/M/L/XL, rule-based breakdown, suggested schedule, accept or reject, re-plan after misses. | 4 |
| Smart planner | Estimate learning | Adjusts estimates from actual time spent. | 4 |
| AI | Auto breakdown | Bring-your-own-key breakdown and estimate, always with the rule-based fallback. | 5 |
| Android | Native app | Exact alarms, share-to-Inbox, widget, folder backups, APK release. | 6 |
| Release | Store-ready | Onboarding, accessibility audit, F-Droid submission. | 7 |

**Deliberately out of scope**

- Sections and board views inside projects (revisit after iteration 7).
- Cloud sync and collaboration (designed for, not built).
- Encrypted backups (planned as a later add-on).

## 3. Architecture

Tempo uses a layered, ports-and-adapters architecture. Pure domain logic sits in the centre, features sit on top, and every platform or network dependency hides behind an interface.

```mermaid
%% Imports only point inward, so the domain never depends on a framework
flowchart TB
  app["<b>app</b><br/>Composition root: the only place that wires adapters to ports"]
  features["<b>features</b><br/>Screens and view-models<br/>Call use-cases, never adapters"]
  infra["<b>infrastructure</b><br/>Dexie, notifiers, AI providers, backup writers<br/>Implement the ports"]
  application["<b>application</b><br/>Use-cases and ports: TaskRepository, Notifier, AiProvider, Clock"]
  domain["<b>domain</b><br/>Pure TypeScript: entities, scheduler, recurrence, estimation"]
  app -- wires --> features
  app -- wires --> infra
  features -- calls use-cases --> application
  infra -- implement ports --> application
  application -- depends on --> domain
```

Arrows show who imports whom. An inner layer never imports an outer one.

**The dependency rule**

- `domain` imports nothing from the app. It is plain TypeScript: entities, the scheduler, recurrence, estimation.
- `application` holds use-cases and **ports** (interfaces such as `TaskRepository`, `Notifier`, `AiProvider`, `Clock`). It imports only `domain`.
- `infrastructure` holds **adapters** that implement ports: Dexie repositories, web and Capacitor notifiers, AI providers, backup writers.
- `features` are vertical slices (screens plus view-models). They call use-cases and never import `infrastructure`.
- `app` is the composition root. It is the only place that wires adapters to ports.
- CI enforces this with `dependency-cruiser`. A forbidden import fails the build.

**Folder structure**

```
src/
  app/              composition root, router, providers, boot
  domain/           pure TS, zero framework imports
    task/  project/  label/  ordering/  recurrence/  scheduling/  estimation/  time/
  application/
    usecases/       AddTask, CompleteTask, PlanDay, BreakDownTask, ...
    ports/          TaskRepository, ProjectRepository, LabelRepository, Notifier,
                    AiProvider, Clock, BackupStore, Haptics
  infrastructure/   adapters: db/ notifications/ ai/ backup/ calendar/ platform/
  features/         inbox/ today/ upcoming/ browse/ project/ task-editor/ project-editor/ quick-add/
                    calendar/ planner/ settings/ reporting/
  ui/               design system: tokens/ theme/ primitives/
  shared/           result type, ids, small utilities
tests/  e2e/
```

**Patterns used, and where**

| Pattern | Where | Why |
|---|---|---|
| Repository | `TaskRepository`, `ProjectRepository`, `LabelRepository` | Swap Dexie for an in-memory fake in tests, or a synced store later. |
| Use-case (application service) | One class or function per user action | Keeps screens thin and logic testable. |
| Strategy | AI providers, breakdown rules, scheduling scorers | Add behaviour without editing callers. |
| Adapter | Web vs Capacitor notifier, file backup | Same code runs as PWA and as Android app. |
| Command | Undo for complete, delete, move | Every destructive action is reversible. The `UndoManager` in `application` holds the latest command; use-cases push one after complete, delete and project move, and the snackbar offers it for 6 seconds. A newer action replaces the offer. |
| Observer | Signals over repository `watch(query)` | Screens update when data changes, without manual refresh. |
| Dependency injection | Composition root, no global singletons | Replace any dependency in tests. |
| Feature flags | Compile-time flags per iteration | Unfinished work never shows in the UI. |

**Technology choices**

| Concern | Choice | Reason |
|---|---|---|
| Language | TypeScript, `strict` on | The scheduler and data layer have enough state that plain JS gets fragile. |
| Build and PWA | Vite plus `vite-plugin-pwa` (Workbox) | Precaches the app shell for offline use. |
| UI | Preact plus `@preact/signals` | Small bundle, React-style API, fine-grained updates. |
| Routing | `wouter` (Preact build) | Tiny; sheets are routes so the Android back button works. |
| Storage | Dexie over IndexedDB | Typed tables, indexes, versioned migrations. |
| Dates and recurrence | `date-fns`, `chrono-node`, `rrule` | Natural-language dates and standard repeat rules. |
| Validation | Zod | Validates AI output and imported files. |
| Styling | CSS custom properties plus CSS Modules | Zero runtime cost, themeable. |
| Tests | Vitest, Testing Library, Playwright | Unit, component and mobile end-to-end. |
| Android | Capacitor | Wraps the same build; native alarms and file access. |
| Quality | ESLint, Prettier, stylelint, `dependency-cruiser` | Enforces layers and token-only colours. |

All choices are open-source. Check each dependency’s licence before iteration 6, because F-Droid requires every dependency to be free software.

## 4. Data model and storage

All data lives in IndexedDB through Dexie. Every record carries the fields a future sync layer needs, so sync can be added without a rewrite.

```ts
type Id = string;                      // ULID: sortable and safe to create offline
interface Base {
  id: Id; createdAt: number; updatedAt: number;   // epoch ms
  rev: number;                         // +1 on every write
  deletedAt?: number;                  // soft delete (tombstone)
}

interface Task extends Base {
  title: string; notes?: string;
  projectId: Id | null;                // null = Inbox
  parentId?: Id;                       // subtask
  labelIds: Id[];
  priority: 1 | 2 | 3 | 4;
  status: 'open' | 'done' | 'dropped'; completedAt?: number;
  due?: { date: string; time?: string };   // local 'YYYY-MM-DD' / 'HH:mm'
  recurrence?: { rrule: string; mode: 'fixed' | 'after-completion' };
  estimateMin?: number; actualMin?: number;
  complexity?: 'S' | 'M' | 'L' | 'XL';
  order: string;                       // fractional index for manual sorting
  reminders: Reminder[];
  localOnly?: boolean;                 // never send to an AI provider
}

interface Block extends Base {         // a planned work session
  taskId: Id; start: number; end: number;
  state: 'proposed' | 'accepted' | 'done' | 'skipped';
  source: 'user' | 'planner';
}

interface Project extends Base {
  name: string; color: string; emoji?: string;
  state: 'active' | 'paused' | 'archived'; order: string;
}
interface Label extends Base { name: string; color?: string }
interface SavedFilter extends Base { name: string; query: string; icon?: string }
interface Reminder { id: Id; kind: 'at' | 'before' | 'daily' | 'repeat'; offsetMin?: number; time?: string }
```

**Rules that prevent whole classes of bugs**

- **Floating dates, absolute instants.** A due date is a local calendar date (“Friday”) and does not shift with time zone. Blocks and reminders are epoch milliseconds.
- **Soft delete only.** Deleting sets `deletedAt`. The app purges tombstones older than 30 days each time it starts (a web app has no nightly job), in tasks, projects and labels.
- **A project takes its tasks with it.** Deleting a project soft deletes its tasks in the same step, all with the project's `deletedAt`. Undo restores the project and exactly those tasks; tasks deleted earlier stay deleted. Tasks are never left pointing at a deleted project, and none are moved to the Inbox.
- **A task takes its subtasks with it.** Deleting a task soft deletes its subtasks with the same `deletedAt`; undo restores the task and exactly those subtasks. Moving a task to another project moves its subtasks. Subtasks go one level deep.
- **Fractional ordering.** `order` strings let a drag-and-drop reorder write one record, not the whole list.
- **One write path.** Only repositories write to the database, and every write bumps `updatedAt` and `rev`. The one exception is restoring a backup: the backup repository writes records exactly as they are in the file, so a restore keeps the backup's checksum and Merge can compare `updatedAt` across devices.
- **No secrets in tasks.** API keys live in the `settings` table and are excluded from backups by default.

**Dexie tables and indexes**

| Table | Indexes | Used by |
|---|---|---|
| `tasks` | `id`, `[status+due.date]`, `[projectId+status]`, `parentId`, `updatedAt` | Today, Upcoming, project views, filters |
| `blocks` | `id`, `start`, `taskId`, `state` | Calendar, planner |
| `projects`, `labels`, `filters` | `id`, `state` or `name` | Browse |
| `snapshots` | `id`, `takenAt` | Auto backups |
| `settings` | `key` | Theme, planner prefs, AI provider |

**Repository port (excerpt)**

```ts
interface TaskRepository {
  get(id: Id): Promise<Task | undefined>;
  list(q: TaskQuery): Promise<Task[]>;
  save(t: Task): Promise<void>;           // bumps updatedAt and rev
  softDelete(id: Id): Promise<void>;
  purgeDeletedBefore(cutoff: number): Promise<number>; // hard deletes older tombstones
  watch(q: TaskQuery, cb: (t: Task[]) => void): Unsubscribe;
}
```

**Migrations**

- Each schema change is a numbered Dexie version with an explicit upgrade function. Changes are additive wherever possible.
- Every version ships a fixture: a database file from the previous release that the test suite upgrades and checks.
- A snapshot is taken automatically before any migration or import runs.
- On first launch the app calls `navigator.storage.persist()` so the browser does not evict the data, and Settings shows whether it was granted.

## 5. Scheduler and estimation engine

The planner is one pure function. Same input, same output, no network, no clock reads, no AI. This makes it fast, offline and testable.

```ts
plan(input: PlanInput): PlanResult

interface PlanInput {
  now: number; horizonDays: number;          // default 7
  tasks: Task[]; blocks: Block[];            // existing blocks
  busy: Interval[];                          // imported calendar events
  prefs: PlannerPrefs;
}
interface PlanResult {
  proposals: Block[];                        // state 'proposed' only
  unscheduled: { taskId: Id; reason: 'no-capacity' | 'no-estimate' | 'blocked' }[];
  warnings: CapacityWarning[];               // e.g. 11h planned, 6h available
}
```

**Planner preferences** (all editable in Settings)

| Setting | Default | Meaning |
|---|---|---|
| Working hours | Mon to Fri 09:00 to 18:00 | Where blocks may be placed. |
| Focus window | 09:00 to 12:00 | Preferred slot for L and XL tasks. |
| Max block length | 90 min | Longer tasks are split into sessions. |
| Break between blocks | 10 min | Added after each block. |
| Daily capacity | 5 h of planned work | Above this the planner warns instead of packing. |
| Default sizes | S 15, M 45, L 120, XL 240 min | Used when a task has no estimate. |
| Overdue triage after | 14 days | When a task enters the triage queue. |

**Algorithm**

1. **Collect candidates:** open tasks with no accepted block. Missing estimate falls back to the complexity default, then to M.
2. **Score each task:** a weighted sum of priority, days until due (overdue counts most, capped), and age. Weights are constants in one file.
3. **Build free slots:** working hours minus busy intervals, accepted blocks and breaks.
4. **Place by score.** L and XL go into the focus window first. Work is split into sessions of at most the max block length. A task with a due date is placed backward from it, with a safety buffer of 20%. Several S tasks are batched into one quick-wins block.
5. **Respect order:** a subtask is never placed before the subtask above it.
6. **Check capacity:** if demand before a due date exceeds supply, emit a warning and list the lowest-scored tasks as deferral suggestions.
7. **Explain:** every proposal carries a short reason (“due Friday, 2 h needed, best free morning”) shown in the UI.

**Re-plan rules (“reconsider”)**

- Triggers: app opens, a block’s end passes without completion, a new busy import, a task edit, or capacity changes.
- Re-planning replaces only `proposed` blocks. An `accepted` block never moves on its own. If it was missed, it is marked and the user is offered a new slot.
- The UI shows what changed (“2 tasks moved”) and offers one-tap undo.

**Overdue triage**

Tasks overdue beyond the threshold form a queue shown one card at a time: **Drop**, **Defer** (pick a date), **Break down**, or **Keep**. A bulk mode applies one action to many. This turns a wall of red old tasks into a short decision list.

**Estimate learning**

- When a task is completed, the user may confirm the actual minutes (pre-filled from its block).
- Per complexity bucket, keep an exponentially weighted ratio of actual to estimated time, clamped between 0.5 and 3.
- After 5 samples in a bucket, new estimates are multiplied by that ratio and the UI says so (“Your M tasks run 1.4x longer”).
- A switch lets the user turn learning off.

**Rule-based breakdown (no AI)**

A JSON template library maps verb patterns to step lists, for example: buy or purchase becomes *research options, compare and shortlist, set a budget, purchase, track delivery*. Complexity comes from simple signals: word count, keywords such as “project” or “launch”, and the number of nouns. Users can add their own templates. This is also the fallback whenever the AI layer is off or failing.

**Tests that guard it**

- Golden files: fixed inputs with expected plans checked into the repo.
- Property tests: no overlapping blocks, all blocks inside working hours, same input gives the same output.
- A fake `Clock` makes every time-dependent case reproducible.

## 6. AI layer

The AI is a plug-in behind one interface. Users bring their own key; the app works fully without one. The AI estimates and breaks tasks down. It never schedules.

```ts
interface AiProvider {
  readonly id: 'gemini' | 'openai-compatible' | 'rule-based';
  breakdown(req: BreakdownRequest, signal: AbortSignal): Promise<BreakdownResult>;
}
interface BreakdownRequest { title: string; notes?: string; projectName?: string; today: string }
interface BreakdownResult {
  complexity: 'S' | 'M' | 'L' | 'XL';
  estimateMin: number;
  subtasks: { title: string; estimateMin: number }[];   // max 8, in doing order
  clarifyingQuestion?: string;                          // when the task is too vague
}
```

**Providers**

| Provider | Settings the user enters | Notes |
|---|---|---|
| Rule-based (default) | None | Offline template engine from section 5. Always available. |
| Gemini | Google AI Studio API key, model name | Free tier available. Uses structured JSON output. |
| OpenAI-compatible | Base URL, key, model | Covers hosted services and a local Ollama server. Browser calls depend on the host allowing CORS, so test each one. |

A factory builds the chosen provider. The `BreakDownTask` use-case tries it first and falls back to the rule-based provider on any failure.

**Request and response handling**

- **Minimal data.** Only the selected task’s title, notes and project name are sent, never the task list.
- **Fixed system prompt** stored in code: output JSON only, at most 8 subtasks, each at most 120 minutes, plain text, same language as the task.
- **Validate everything** with a Zod schema. On failure, retry once with the validation error in the prompt, then fall back.
- **Clamp** values: split any subtask over 120 minutes, drop empty titles, cap the count.
- **Cache** results by a hash of title plus notes, so re-opening a task costs no call.
- **Timeout** of 20 seconds, cancellable from the UI.

**Error behaviour**

| Situation | What the user sees | What happens |
|---|---|---|
| Invalid key (401, 403) | “That key was rejected. Check it in Settings.” | Falls back to rule-based. |
| Rate limit (429) | “Free quota reached. Try again later.” | Backoff, then falls back. |
| Offline or timeout | “Couldn’t reach the AI. Used the built-in breakdown.” | Falls back. |
| Invalid output | Nothing extra | One retry, then falls back. |
| Provider blocks browser calls | “This provider can’t be used from the browser.” | Suggest another provider or the Android app. |

**Privacy and key safety**

- The key is stored on the device only. In the Android app it goes into secure storage. It is masked in the UI and left out of backups unless the user opts in.
- A one-time notice explains that free-tier providers may use prompts to improve their products. Each task has a “keep local” switch that blocks sending it.
- Model output is plain text. It is never rendered as HTML or executed.
- The content security policy forbids third-party scripts. Outgoing `connect-src` is limited to HTTPS.

**The user flow**

Tap **Break down** on a task. A bottom sheet shows the proposed subtasks with durations. The user can edit, reorder or delete any of them, then taps **Add subtasks**. Nothing is saved until then.

## 7. Reminders and notifications

Reminders are reliable only in the Android app. The web version is best-effort and says so in the interface. Both run behind one port, so the rest of the app does not know which is in use.

```ts
interface Notifier {
  permission(): Promise<'granted' | 'denied' | 'prompt'>;
  request(): Promise<'granted' | 'denied'>;
  sync(items: ScheduledReminder[]): Promise<void>;   // replace the whole schedule
  cancel(id: Id): Promise<void>;
}
```

**Reminder types**

- **At time:** fires at a task’s due time.
- **Before:** a set number of minutes or hours earlier.
- **Daily digest:** one notification at a chosen time listing today’s tasks.
- **Repeat:** follows a recurring task’s schedule.
- **Snooze:** 10 minutes, 1 hour, or tomorrow morning, from the notification itself.

**How scheduling works**

- A `ReminderService` computes the next reminders in a rolling 14-day window from tasks and plan blocks, then calls `sync()` with the full list.
- It re-syncs after any task change, on app open, and after a restore or import.
- Using a full-replace `sync` means there are no orphaned alarms to track.

**Adapters**

| Adapter | Used in | Behaviour |
|---|---|---|
| `WebNotifier` | PWA, iteration 2 | In-page timers plus the service worker. Works while the app is open or recently active. A banner says: “Install the Android app for reliable reminders.” |
| `CapacitorNotifier` | Android, iteration 6 | Native local notifications with exact alarms. Survives the app being closed. |

**Android reliability checklist** (iteration 6)

- Ask for the notification permission (Android 13 and later) at the moment a reminder is first set, not at launch.
- Declare and request exact-alarm access, and explain it in plain words before sending the user to the system screen.
- Re-register alarms after a device reboot.
- Use separate notification channels: Reminders, Daily digest, Plan nudges. Users can mute each independently.
- Add a “Make reminders reliable” screen with steps to exempt the app from battery optimisation, since several phone makers stop background work aggressively.
- Manual test matrix: app closed, phone idle overnight, after reboot, Do Not Disturb on, and at least two different phone brands.

## 8. Backups, import and export

Data is protected in three layers, because each one fails in a different way.

| Layer | What it is | Protects against | Iter. |
|---|---|---|---|
| Auto snapshots | Compressed copies in the `snapshots` table: daily for 7 days, weekly for 4 weeks. Also taken before every migration, import and restore. | Mistakes: bad import, accidental delete, buggy release. | 2 |
| Manual export | One JSON file the user saves or shares anywhere. A reminder in Settings appears if none was made in 14 days (counted from the oldest task when there was never an export, so a new user is not nagged). | Browser storage being cleared, a lost phone. | 1 |
| Folder backup | Android only. A scheduled job writes `tempo-YYYY-MM-DD.json` to a folder the user picks and keeps the last N. Works with Syncthing or any cloud-sync app on that folder. | Everything, automatically. | 6 |

A web page cannot silently write to a folder, so on the web the snapshots plus the export reminder are the safety net.

**Backup file format**

```json
{ "format": "tempo-backup", "version": 1, "exportedAt": "2026-12-19T10:00:00Z",
  "includes": { "secrets": false },
  "data": { "tasks": [], "blocks": [], "projects": [], "labels": [], "filters": [], "settings": {} },
  "checksum": "sha256:..." }
```

- A Zod schema validates the file before anything is written. A file from a newer version of the app is rejected.
- `version` follows the Dexie schema version. Older versions are upgraded through the same chain of migration functions the database uses.
- `checksum` is the SHA-256 of the `data` object as RFC 8785 canonical JSON, with each table sorted by `id`. Key order, row order and whitespace do not change it. A file whose data does not match its checksum is rejected.
- The data includes soft-deleted records, so Merge carries deletions across. Snapshots are not included.
- API keys are excluded unless the user ticks “include secrets” (the tickbox ships with the AI settings in iteration 5, when there are keys to include). They are the settings whose key starts with `secret.`. Restoring a backup without secrets keeps the device's own API keys.

**Restore flow**

1. Pick a file or a snapshot.
2. The app shows a preview: counts of tasks, projects and labels, plus the backup date.
3. The user chooses **Replace everything** or **Merge**. Merge matches records by `id` and keeps the one with the newer `updatedAt`; on a tie it keeps the local record. Settings keep their local values and gain only the keys the device does not have.
4. A snapshot of the current data is taken first, so the restore itself can be undone.

**Importers**

- **Todoist CSV:** maps projects, labels, priority, due date, recurrence text and subtask nesting. Unknown fields are listed in a report instead of silently dropped.
- **ICS file:** read-only import of busy times for the planner. It is never written back.
- Each importer is a pure function from file text to a list of domain objects plus a report, so it is easy to test with real exports.

## 9. Design system and theming

**Look and feel:** dark-first, rounded, bold type and one loud accent colour, with small moments of delight. It should feel like a friendly tool, not a corporate form. The layout follows the reference screenshots (week strip, red overdue dates, round checkboxes, project tag on the right, large round add button), with bigger tap rows and readable text.

**Theming architecture**

- **Three token tiers.** Primitive (raw palette) feeds semantic tokens (`--color-surface`, `--color-text`, `--color-accent`), which feed component tokens (`--button-bg`). Components use only semantic and component tokens.
- **Theme = mode x accent.** Mode is dark, light, system or AMOLED. Accent is one of 8 colours. They are set as `data-mode` and `data-accent` on `<html>`. A new theme is a new token file and needs no component change.
- **No flash on load.** A tiny blocking script (`public/boot.js`, external because the CSP forbids inline scripts) reads a mirrored setting from `localStorage` before first paint and also updates `<meta name="theme-color">`. The `settings` table stays the source of truth; the app re-applies it on start and whenever it changes.
- **Guard rails in CI.** Stylelint rejects raw colours outside `ui/tokens`. A script computes contrast for every mode and accent pair and fails below 4.5:1 for text and 3:1 for icons and borders.

**Surface and text tokens**

| Token | Dark | Light |
|---|---|---|
| `--color-bg` | `#0E0F14` | `#F6F7FB` |
| `--color-surface` (cards) | `#171923` | `#FFFFFF` |
| `--color-surface-raised` | `#20232F` | `#ECEEF5` |
| `--color-border` | `#2E3242` | `#D9DCE8` |
| `--color-text` | `#F3F4F8` | `#14151A` |
| `--color-text-muted` | `#A9AEC2` | `#565B6F` |

AMOLED mode sets `--color-bg` to pure black. Semantic colours: success `#4ADE9A`, warning `#FFC857`, danger `#FF6B7A` in dark; darker equivalents are chosen in light mode to pass the contrast test.

**Accent palette** (text on the accent is near-black in dark mode and white in light mode)

| Accent | Dark mode | Light mode |
|---|---|---|
| Violet (default) | `#8B7BFF` | `#6C4DFF` |
| Coral | `#FF7A59` | `#C93E16` |
| Mint | `#3DDC97` | `#0B7A50` |
| Sky | `#4DB5FF` | `#0B6FC2` |
| Pink | `#FF6FB5` | `#C21F78` |
| Lime | `#C6F135` | `#587A00` |
| Amber | `#FFB938` | `#9A5B00` |
| Red | `#FF5C5C` | `#D32F2F` |

Project colours reuse the 8 accents by name (`Project.color` is `'violet'`, `'coral'` and so on; tokens `--color-project-<name>`). A project keeps its colour whatever the app accent is, and every project colour passes 3:1 as an icon. `Project.emoji` holds at most one emoji.

Priority colours map to tokens: P1 red, P2 amber, P3 blue, P4 neutral. Colour is never the only signal; priority also shows as a ring thickness (4, 3, 2.5 and 2 px) and a label for screen readers, on every task row including P4. Labels use the same 8 colour names, or none (a neutral dot), and always show their name next to the dot.

**Typography: big enough to read one-handed**

| Role | Size / line height | Weight | Used for |
|---|---|---|---|
| Display | 32 / 38 | 800 | Screen titles |
| Title | 22 / 28 | 700 | Sheet and section titles |
| Task title | 17 / 24 | 600 | Task rows |
| Body | 16 / 24 | 500 | Notes, inputs, buttons |
| Label | 14 / 20 | 600 | Group headers, chips |
| Caption | 13 / 18 | 500 | Dates, project names. Nothing is smaller. |

Font: Plus Jakarta Sans (variable, open licence), self-hosted and subset so it works offline, with `system-ui` as fallback. Sizes are in `rem`, a text-size setting scales 90% to 130%, and the layout must still work at the phone’s largest system font size.

**Layout, shape and motion**

- 4-pixel spacing scale (4, 8, 12, 16, 20, 24, 32, 40). Card radius 12, sheet radius 20, pills fully round.
- Every tap target is at least 48 by 48. A task row is at least 56 high. The add button is 64.
- Content is centred at a maximum of 640 wide on tablets and desktop. The bottom bar respects the device safe area.
- Motion: 120, 200 and 320 ms steps. The checkbox uses a short spring. With reduced motion on, everything becomes a fade.

**Delight, kept light**

- Completing a task pops the check and gives a small haptic tick.
- Clearing Today, or finishing a P1 task, fires a short confetti burst (about 30 particles, under a second).
- A streak counter in the Today header counts days with at least one completed task. One free skip day per week (Monday to Sunday) so it never punishes, and today only adds to the streak until the day is over.
- A progress ring shows “4 of 7 done”.
- Empty states use original line-art illustrations and short, kind microcopy.

**Microcopy voice:** casual, short, never shaming. Examples: “Nothing due. Enjoy the quiet.” “Overdue pile? Let’s sort it.” “Nice. Three down.” At most one emoji per message, and no slang that will date quickly. Strings live in a message file from day one, so Hindi or Kannada can be added later.

**Component inventory** (each built once, documented in a small in-app gallery route)

Button, IconButton, Fab, Chip, Checkbox (round, priority ring), TaskRow, ListGroup, BottomNav, BottomSheet, Dialog, Snackbar with Undo, TextField, SegmentedControl, DatePicker and TimePicker (custom, finger-friendly), WeekStrip, CalendarGrid, ProgressRing, EmptyState, Skeleton, ColorPicker, ProjectMark.

## 10. Screens, navigation and key interactions

The bottom bar keeps the four tabs from the reference screenshots: **Inbox, Today, Upcoming, Browse**, with the round add button floating above. Calendar and planner features live inside these tabs, so the bar never grows.

| Screen | Purpose and main elements | Iter. |
|---|---|---|
| Inbox | Tasks with no project, including a task whose project was deleted (restored on its own afterwards). Quick add at the bottom. The Completed group shows the 10 most recent until the user asks for all. | 1 |
| Today | Streak and progress ring, overdue group with Reschedule, today’s tasks, empty state. From iteration 4: a “Plan my day” card. The ring counts tasks completed today against those plus the open overdue and due-today tasks; a Done today group lists them. Tasks in paused or archived projects, and subtasks, stay out of Today and Upcoming. Due dates are set from the editor from iteration 2, so in iteration 1 dated tasks arrive only by import, and Reschedule (which needs the date picker) arrives with them. | 1 |
| Upcoming | Week strip, overdue group, tasks by day. A switch in the header chooses List, Day, Week or Month. The list shows one group per day that has open tasks. The strip shows the seven days from today; a day with tasks jumps to its group, and a day without any cannot be picked. | 1 (list), 3 (calendar) |
| Browse | Search, Filters and Labels, Reporting, My Projects with Active, Paused and Archived, Planner entry, Settings. Active projects show by default; a switch shows paused or archived ones. Paused and archived projects are also left out of the task editor's project list. In iteration 1 Labels is a row that opens the Labels screen (`/labels`). Search and Filters arrive in iteration 2, Reporting and the Planner entry in iteration 4. | 1 |
| Project | Tasks grouped by priority (and by date from iteration 2, when due dates arrive), project menu (name, colour, emoji, pause or resume, archive or unarchive, delete). The menu is the project editor sheet (`?project=<id>`); delete asks first. A task added here starts in the project. | 1 |
| Task editor (sheet) | Title, notes, project, date and time, duration, complexity, priority, labels, reminders, subtasks, Break down button. | 1, grows each iteration |
| Labels | Every label sorted by name, each with its colour dot. A row opens the label editor sheet (`?label=<id>`; `?label=new` adds one): name (unique, ignoring case), optional colour from the 8 project colours, delete asks first. Deleting is a soft delete; tasks keep the id, so a restored label returns on them. | 1 |
| Quick add | One line with live chips for what it parsed. Iteration 1 ships the `#project`, `@label` and `!priority` chips; the date and duration chips arrive with iteration 2 (#18). It is the bar at the bottom of the Inbox, not a route-based sheet: tapping a chip opens its choices in place (another project, label or priority, or Remove), and each choice edits the typed line. `#name` matches an active project by name, ignoring case and accents; a name with spaces is quoted, `#"Home chores"`. An unknown project is not created: its chip reads `No project "name"` and the text stays in the title. `@name` uses the label of that name or creates it (the chip says `(new)`). `!1` to `!4` set P1 to P4. A marker counts only at the start of the line or after a space, and `\#` keeps it as text. When a kind appears twice, the last wins. | 1 |
| Filters | Saved queries with a live result list and a query builder. | 2 |
| Plan my day (sheet) | Proposed blocks with a reason on each, Accept all, per-block accept or skip, and what changed since last time. | 4 |
| Triage | One overdue task per card: Drop, Defer, Break down, Keep. Bulk mode. | 3 |
| Reporting | Completed per day and week, streak, estimate accuracy. | 4 |
| Settings | Appearance, planner preferences, AI provider, reminders, backup and data, about and licences. | 1, grows each iteration |
| Onboarding | Three cards: capture, plan, your data stays here. Offers Todoist import. | 7 |

**Navigation rules**

- Every sheet and dialog is a route, so the Android back button and the browser back button close it in the expected order. A sheet route is a search parameter on the screen behind it (`/inbox?task=<id>`, `?task=new`); opening it pushes a history entry and closing it goes back.
- Tabs replace the history entry instead of pushing one, so Back never walks through previously visited tabs. A sub-screen opened from a tab (a project, Settings) pushes, so Back returns to the tab; switching tabs from a sub-screen first drops its entries.
- Back on a screen with nothing open asks **Exit Tempo?** (Stay / Exit) instead of leaving. Stay keeps the current tab, and the next Back asks again. Exit leaves the app: on Android through the Capacitor App plugin (`exitApp`), on the web by going back past the app's history entries, so an installed app closes or returns to the launcher and a browser tab goes back to the previous site. This confirm is the one dialog that is not a route, since it appears at the bottom of the app's history. Back from a deep-linked sheet (opened from a link, with no entry of its own) only closes the sheet.
- The behaviour sits behind the `AppLifecycle` port (`onBack`, `stay`, `exit`). The web adapter marks the current entry as the base and pushes one guard entry on top; Back from the guard lands on the base, which asks. Browsers skip history entries added without a user gesture (Chrome's history manipulation intervention), so the guard is pushed on the first tap or key press, and again on Stay. Limits on the web: before the first interaction, and right after Back closes a deep-linked sheet, Back leaves the app without asking. When the app is the first history entry (an installed app, or a new tab opened on a link) Exit tries `window.close()`, which browsers may refuse; then the next system Back leaves.
- Deep links: `/task/:id`, `/project/:id`, `/add?title=...&notes=...`. `/task/:id` opens the task's editor over the Inbox (`/inbox?task=<id>`). The last one is the target for sharing text from other apps into the Inbox.
- The app restores the last tab and scroll position after being killed. Both are kept in `localStorage` (`tempo.place`), because the start route is picked before the first render; each tab also gets its own scroll position back when the user returns to it.

**Key interactions**

- **Swipe a row** right to complete, left to reschedule. Both have visible button equivalents, and both show an Undo snackbar for 6 seconds.
- **Long-press** a row to enter multi-select: complete, move, set date, delete.
- **Drag the handle** to reorder inside a list, and drag blocks in the calendar to move them. Task reorder is on the Inbox's To do group and on each priority group of a project (a task moves within its group; the new key sits between its neighbours and writes one record). Each row also has visible Move up and Move down buttons, disabled at the ends and labelled for screen readers; they keep focus on the moved row. A move registers an Undo like complete and delete. Today and Upcoming are sorted by date and time, so they have no reorder. Dragging uses SortableJS with pointer events and works on lists of up to 300 rows; above that (see section 12) the list is windowed, the grip is hidden and the Move buttons do the reordering.
- **Quick add parses as you type.** The parsed pieces appear as chips the user can tap to correct, before saving.
- **Break down** and **Plan my day** always open a review sheet. Nothing is committed until the user accepts.
- **No gesture-only actions.** Anything a gesture does is also reachable from a visible control, for accessibility.

## 11. Iteration roadmap

Seven iterations, each a complete app. An iteration is not finished until it meets the shared definition of done and its own acceptance tests.

```mermaid
%% Every iteration ends at a gate with a working app.
%% Gate: installable offline, tests green, export and import round-trip.
%% Highlighted: native reminders, the biggest technical risk.
flowchart TB
  i1["<b>1. Core todo</b><br/>Four tabs, tasks, projects, themes, quick add, manual export and import"]
  i2["<b>2. Time and reminders</b><br/>Due dates, durations, recurrence, filters, web reminders, snapshots, Todoist import"]
  i3["<b>3. Calendar and planning</b><br/>Day, week and month views, time blocks, ICS busy import, overdue triage"]
  i4["<b>4. Smart planner</b><br/>Complexity, rule-based breakdown, Plan my day, re-plan, estimate learning"]
  i5["<b>5. AI layer</b><br/>Bring-your-own-key breakdown with a rule-based fallback"]
  i6["<b>6. Android app</b><br/>Exact alarms, share-to-Inbox, widget, folder backup, signed APK"]
  i7["<b>7. Release polish</b><br/>Onboarding, accessibility audit, F-Droid and IzzyOnDroid listing"]
  g1{{gate}} & g2{{gate}} & g3{{gate}} & g4{{gate}} & g5{{gate}} & g6{{gate}}
  i1 --> g1 --> i2 --> g2 --> i3 --> g3 --> i4 --> g4 --> i5 --> g5 --> i6 --> g6 --> i7
  style i6 stroke-width:3px
```

Read top to bottom. Each iteration stands alone as a usable app; the diamond is the gate it must pass before the next begins.

**Definition of done, every iteration**

1. Installable and fully usable offline.
2. No UI for unbuilt features: unfinished work is behind compile-time flags.
3. Schema changes upgrade cleanly from the previous release (fixture test).
4. Export, then import on a clean install, restores identical data.
5. Lint, type-check, layer check and all tests pass in CI, and the build is deployed.
6. The contrast test and a keyboard plus TalkBack smoke test pass on every changed screen.
7. Changelog updated, and the relevant spec section corrected if the build differs from it.

### Iteration 1: Core todo

**Ships:** project scaffold, CI and hosting; design system and all themes; database and repositories; the four tabs; tasks, subtasks, projects, labels, priorities; quick add with #, @ and !; undo; manual export and import; persistent storage; PWA install.

**Done when:**

- 500 tasks scroll smoothly, and the app cold-starts in airplane mode after one online visit.
- Complete, delete and reorder each undo correctly.
- An export imported into a fresh install produces records with an identical checksum.
- The app passes the installability check, and all 8 accents pass the contrast test.

### Iteration 2: Time and reminders

**Ships:** due date and time, durations, recurrence, search, saved filters, web reminders, daily auto snapshots, Todoist CSV import.

**Done when:**

- 20 fixture phrases parse correctly, for example “tomorrow 5pm”, “every weekday”, “next fri”.
- Recurrence fixtures pass, including month-end and after-completion repeats.
- The filter “due this week, under 30 min, Work” returns the expected set.
- A real Todoist export of 1,000 or more rows imports with a clear report.
- A snapshot is taken on first open each day and can be restored.

### Iteration 3: Calendar and manual planning

**Ships:** day, week and month views; drag to time-block; ICS busy import; capacity meter; overdue triage.

**Done when:**

- A dragged block persists across reloads.
- Imported events appear as busy time.
- The capacity meter equals the sum of block minutes.
- A 50-task overdue list is cleared using only triage cards.
- Month view stays smooth with 1,000 tasks.

### Iteration 4: Smart planner (no AI)

**Ships:** complexity field, rule-based breakdown, the `plan()` engine, Plan my day sheet with reasons, accept and skip, re-plan after misses, capacity warnings, estimate learning, Reporting.

**Done when:**

- Golden and property tests pass: no overlaps, inside working hours, deterministic.
- Planning 200 tasks over 7 days takes under 100 ms on a mid-range phone, otherwise it moves to a Web Worker.
- A missed accepted block triggers an offer, never a silent move.
- After 5 completions in a size bucket, the learned ratio appears and affects new estimates.

### Iteration 5: AI layer

**Ships:** provider settings, Gemini and OpenAI-compatible adapters, validation, caching, error handling, keep-local switch, privacy notice.

**Done when:**

- With a valid key, Break down returns editable subtasks, typically within 10 seconds.
- With no key, the rule-based breakdown still works.
- An invalid key, a rate limit, being offline and malformed output each show the right message and fall back (tested with a mocked provider).
- The API key is absent from a default export (test).

### Iteration 6: Android app

**Ships:** Capacitor project; native notifier with exact alarms and reboot re-registration; share-to-Inbox; Today widget; folder backup; signed APK on GitHub Releases; written build instructions.

**Done when:**

- A reminder fires within a minute with the app closed, and again after a reboot.
- Sharing text from a browser creates an Inbox task.
- Folder backup writes a file nightly and keeps the last N.
- The APK runs on at least two phone brands, with no Google Play Services dependency.

### Iteration 7: Release polish and F-Droid

**Ships:** onboarding, accessibility audit, performance pass, privacy statement, store text and screenshots, F-Droid merge request, IzzyOnDroid listing.

**Done when:**

- TalkBack can complete capture, edit and complete flows unaided.
- Initial JavaScript is at most 150 KB gzipped, and mobile Lighthouse performance is 90 or higher.
- The F-Droid merge request is submitted and reviewer feedback is addressed.

**Later, not scheduled:** file or WebDAV sync, project sections and boards, encrypted backups, more languages.

## 12. Testing, quality, accessibility and performance

**Test pyramid**

| Level | Tool | What it covers |
|---|---|---|
| Unit | Vitest | `domain/`: scheduler, recurrence, estimation, parsers. Target 90% or more line coverage on this folder. |
| Use-case | Vitest with in-memory repositories | Each user action end to end without a browser or database. |
| Migration | Vitest with fixture databases | Every schema version upgrades from the previous release’s data. |
| Component | Testing Library | Primitives and key screens, including sheet focus handling. |
| End to end | Playwright, phone viewport | Capture, complete, plan, backup and restore, offline start. |
| Visual | Playwright screenshots | One snapshot per screen in dark and light, to catch layout breaks. |

A fake `Clock` is injected everywhere, so no test depends on the real time.

**Continuous integration** (GitHub Actions, on every push)

1. Lint, format check, type-check.
2. Layer check with `dependency-cruiser`, and the token-only colour check with stylelint.
3. Unit, use-case, migration, component tests, then end-to-end tests.
4. Contrast test across all mode and accent pairs.
5. Licence and vulnerability scan of dependencies (required for F-Droid).
6. Build, Lighthouse check, deploy from the main branch.

**Performance budgets**

- Initial JavaScript at most 150 KB gzipped. Calendar, planner and settings load as separate chunks on demand.
- Largest content paint under 2 seconds on a throttled mid-range phone profile.
- Lists are virtualised above 300 rows (`TaskList`, one window per group, with `@tanstack/virtual-core`; drag-to-reorder is off in a windowed group, the Move buttons stay). Database queries use the indexes from section 4.
- Any computation over 50 ms (the planner, imports, backup) moves to a Web Worker.

**Accessibility**

- WCAG AA contrast, enforced by CI.
- Every control has a text label for screen readers. Priority and state are never conveyed by colour alone.
- Sheets trap focus, return it on close, and close with the system back action.
- Text scales with the system setting up to 200%. Reduced motion is respected.
- Every gesture has a visible alternative control.
- Completing a task keeps keyboard focus in the list: it moves to the next row (the previous one at the end, the screen heading if the list is empty), and Undo puts it back on the restored row's checkbox.

**Errors and observability**

- No analytics and no telemetry.
- A local error log (last 200 entries) in Settings, with a “copy report” button to paste into a bug report. It lives in `localStorage`, so it still works when IndexedDB fails and stays out of backups. Key-like strings are redacted when an entry is recorded and again in the report.
- Failures are shown to the user in plain words with a next step, never as a blank screen.

**Security**

- Strict content security policy, no inline scripts, no third-party scripts.
- Keys are never logged or included in error reports.
- All imported and AI-generated text is treated as untrusted and rendered as text only.

**Language and locale**

All user-facing strings come from a message file. Dates and numbers use the device locale, defaulting to `en-IN`.

## 13. Hosting, Android wrap, F-Droid and licensing

**Web hosting (free, no domain)**

- Deploy the static build to GitHub Pages from a GitHub Actions workflow. Netlify’s free plan is an equal alternative.
- Both give an HTTPS address such as `name.github.io/tempo`, which is all a PWA needs to be installable.
- When served from a sub-path, set the Vite `base`, the manifest `start_url` and `scope`, and the service worker scope to match. Do this in iteration 1 so installs never break later.
- A custom domain is optional and can be added at any time without changing the app.

**Android app with Capacitor**

- The same build output is wrapped as a native Android project. Web code stays the single source of truth; native code is limited to platform adapters.
- Plugins needed: local notifications, haptics, filesystem or a folder-picker for backups, app lifecycle (back button and exit, behind the `AppLifecycle` port, §10), secure storage for the AI key, and a share-target intent. If no suitable open-source plugin exists for the share target, write a small one.
- Build flavour `foss`: no Firebase, no Google Play Services, no analytics, no proprietary libraries. Run the licence scan against the native dependencies too.
- Sign releases with your own keystore. Back it up offline; losing it means users cannot update.
- Platform differences are handled by adapters chosen at startup (`Notifier`, `BackupStore`, `SecretStore`, `Share`). Features never check “am I on Android”.

**Distribution path**

| Step | Channel | Why | When |
|---|---|---|---|
| 1 | GitHub Releases with a signed APK, installable with Obtainium | Fastest way to get it on your phone and test updates | Iteration 6 |
| 2 | IzzyOnDroid repository, which can pull APKs from GitHub releases | Quick public listing while F-Droid review runs | Iteration 7 |
| 3 | Main F-Droid repository | The goal. Builds from your tagged source. | Iteration 7 |

**F-Droid requirements to design for from day one**

- The app and all its dependencies must be free software, and the build must work from public source with no binary blobs.
- Keep a `fastlane/metadata/android` folder in the repo with the description, changelog and screenshots.
- Use clean version tags and keep `versionCode` increasing.
- The AI feature contacts a third-party service the user configures. F-Droid may label this with a “non-free network service” notice. That is a label, not a rejection, and the app stays fully usable without it.
- Submission is a merge request that adds a build recipe to F-Droid’s metadata repository. Review takes time, so do not make it the first release channel.

**Licence**

Decided: MIT, in `LICENSE`. A permissive licence (MIT or Apache-2.0) keeps every option open. GPL-3.0 stops closed forks but adds obligations. As the sole author you hold the copyright, so you can publish under a free licence on F-Droid and still offer a separate paid build later. That flexibility ends once you accept outside code contributions without a contributor agreement.

## 14. Risks and open decisions

**Risks**

| Risk | Effect | Mitigation |
|---|---|---|
| Web reminders fail when the app is closed, and some phone makers kill background work | Missed reminders erode trust | Label web reminders best-effort, ship native alarms in iteration 6, add the battery-settings guide |
| Free AI quota or terms change | AI breakdown stops working | Provider interface, rule-based fallback, no feature depends on a key |
| Some AI hosts block browser calls (CORS) | Provider unusable on the web | Test each listed provider, show a clear message, use native HTTP in the Android app |
| Scope creep | Nothing ships | Iteration definition of done, feature flags, the out-of-scope list in section 2 |
| A dependency is not free software | F-Droid rejects the app | Licence scan in CI from iteration 1, avoid Google Play Services, write a small plugin if needed |
| Data loss from browser storage clearing | User loses everything | Persistent storage request, daily snapshots, export reminder, folder backup on Android |
| The planner moves things unexpectedly | Users stop trusting it | Proposals only, a reason on every block, accepted blocks never move on their own, one-tap undo |
| Time zone and recurrence bugs | Wrong due dates | Floating local dates, injected clock, fixture tests for tricky rules |

**Open decisions** (each has a default, so work can start without waiting)

- **App name.** Default: “Tempo” as a working name. Check availability before publishing.
- **Licence.** Decided: MIT (section 13).
- **UI framework.** Default: Preact with signals. Svelte is a reasonable alternative; switching later is costly.
- **Working hours and capacity.** Default: Monday to Friday 09:00 to 18:00, 5 hours of planned work per day.
- **Hosting.** Default: GitHub Pages.
- **Default accent.** Default: Violet. The reference screenshots use red.
- **Streak mechanic.** Default: on, with one free skip per week. Can be switched off in Settings.
