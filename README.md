<div align="center">

<img src="public/favicon.svg" width="96" height="96" alt="Tempo logo" />

# Tempo

**The task planner that plans with you.**
Capture a task in seconds. Tempo breaks big tasks into steps, estimates them, and proposes when to do
them. You stay in charge: nothing moves until you accept it.

[![CI](https://github.com/PrataapMS/tempo-taskmanager/actions/workflows/ci.yml/badge.svg)](https://github.com/PrataapMS/tempo-taskmanager/actions/workflows/ci.yml)
[![CodeQL](https://github.com/PrataapMS/tempo-taskmanager/actions/workflows/codeql.yml/badge.svg)](https://github.com/PrataapMS/tempo-taskmanager/actions/workflows/codeql.yml)
[![Live app](https://img.shields.io/badge/live-GitHub%20Pages-8B7BFF?logo=github)](https://prataapms.github.io/tempo-taskmanager/)
![Offline first](https://img.shields.io/badge/offline-first-3DDC97)
![No tracking](https://img.shields.io/badge/tracking-none-3DDC97)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-3DDC97)](LICENSE)
![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Preact](https://img.shields.io/badge/Preact-signals-673AB8?logo=preact&logoColor=white)
![F-Droid](https://img.shields.io/badge/F--Droid-planned-1976D2?logo=fdroid&logoColor=white)

[**Open the app**](https://prataapms.github.io/tempo-taskmanager/) ·
[Roadmap](https://github.com/users/PrataapMS/projects/6) ·
[Spec](docs/SPEC.md) ·
[Report a bug](https://github.com/PrataapMS/tempo-taskmanager/issues/new) ·
[Changelog](CHANGELOG.md)

</div>

---

> [!NOTE]
> Tempo is in early development. **Iteration 1 (core todo) is in progress**: the app shell, themes,
> database and offline install work today. The features below are marked with their status.

<p align="center">
  <img src="docs/assets/screenshot-upcoming.png" width="300" alt="Tempo's Upcoming tab in dark mode, showing an empty state and the four-tab bottom bar" />
  <br /><sub>Current build, dark mode, violet accent</sub>
</p>

## Why Tempo

Most to-do apps are lists. You still decide what to do, when, and how long it will take. Tempo does
that thinking with you, and it works without an account, a server or an AI subscription.

|                                   | What makes it different                                                                                                                                                          |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🧠 **Plans your day**             | A deterministic planner proposes time blocks from your priorities, due dates and free time. Every block comes with a reason, like _"due Friday, 2 h needed, best free morning"_. |
| 🤝 **Propose, never impose**      | Nothing moves without your OK. Accepted blocks never move on their own. Missed one? Tempo offers a new slot and never shuffles silently.                                         |
| 🪜 **Breaks big tasks down**      | "Plan the launch" becomes concrete steps with estimates. Built-in templates work offline; an AI provider with your own key makes it smarter.                                     |
| 📏 **Learns your pace**           | Tempo compares estimates with the time you actually spend. After a few tasks it knows that _"your M tasks run 1.4x longer"_ and adjusts.                                         |
| 🧹 **Clears the overdue pile**    | Old overdue tasks become a short card queue: drop, defer, break down or keep. A wall of red turns into a few quick decisions.                                                    |
| 🔒 **Private by design**          | Everything lives on your device. No accounts, no analytics, no telemetry. Data leaves only when you export it or turn on an AI key.                                              |
| ✈️ **Works offline**              | Install it once and it runs in airplane mode. One codebase for the web and the Android app.                                                                                      |
| 🆓 **Free to run, free software** | Static hosting, no backend. Headed for F-Droid.                                                                                                                                  |

## Features

| Feature                                                                     | Status                                                                                        |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Inbox, Today, Upcoming and Browse tabs                                      | ✅ Available; due dates to fill Today and Upcoming come in iteration 2                        |
| Light, dark, system and AMOLED themes, 8 accent colours, text size          | ✅ Available in Settings                                                                      |
| Installable, offline-first PWA                                              | ✅ Available                                                                                  |
| Tasks, subtasks, projects, labels, priorities, undo                         | 🟡 Tasks with notes, priorities, labels and subtasks, projects, undo; the rest in iteration 1 |
| Reorder tasks by dragging or with Move up and down, undoable                | ✅ Available in the Inbox and in projects                                                     |
| Quick add with `#project`, `@label`, `!priority`                            | ✅ Available at the bottom of the Inbox; dates and durations come in iteration 2              |
| Backup and restore as one JSON file                                         | ✅ Export and import in Settings, with a 14-day reminder                                      |
| Natural-language dates (_"call bank tomorrow 5pm"_), recurrence, durations  | 🔜 [Iteration 2](https://github.com/PrataapMS/tempo-taskmanager/milestone/2)                  |
| Saved filters, reminders, daily snapshots, Todoist import                   | 🔜 Iteration 2                                                                                |
| Day, week and month calendar, time blocking, ICS busy times, overdue triage | 🔜 [Iteration 3](https://github.com/PrataapMS/tempo-taskmanager/milestone/3)                  |
| Smart planner: Plan my day, re-planning, estimate learning, reporting       | 🔜 [Iteration 4](https://github.com/PrataapMS/tempo-taskmanager/milestone/4)                  |
| AI breakdown with your own Gemini or OpenAI-compatible key                  | 🔜 [Iteration 5](https://github.com/PrataapMS/tempo-taskmanager/milestone/5)                  |
| Android app: exact alarms, share to Inbox, widget, folder backups           | 🔜 [Iteration 6](https://github.com/PrataapMS/tempo-taskmanager/milestone/6)                  |
| Onboarding, accessibility audit, F-Droid release                            | 🔜 [Iteration 7](https://github.com/PrataapMS/tempo-taskmanager/milestone/7)                  |

Every iteration ships a complete, usable app. Follow progress on the
[**Tempo roadmap**](https://github.com/users/PrataapMS/projects/6) board.

## Get started

### Use the app

1. Open **https://prataapms.github.io/tempo-taskmanager/** in a modern browser.
2. Install it:
   - **Android (Chrome):** menu ⋮ → _Add to Home screen_ / _Install app_.
   - **Desktop (Chrome, Edge):** click the install icon in the address bar.
   - **iPhone (Safari):** Share → _Add to Home Screen_.
3. That's it. Tempo now opens like an app and works offline.

> [!TIP]
> Your tasks are stored only in this browser on this device. Once backup lands (iteration 1), export
> a backup now and then, especially before clearing browser data.

### Run it locally

You need **Node 24** (see [.nvmrc](.nvmrc)).

```sh
git clone https://github.com/PrataapMS/tempo-taskmanager.git
cd tempo-taskmanager
npm install
npm run dev              # http://localhost:5173
```

| Command                 | What it does                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------- |
| `npm run check`         | Types, lint, layer rules, formatting and unit tests                                 |
| `npm run test:e2e`      | Playwright tests at a phone viewport (first run: `npx playwright install chromium`) |
| `npm run test:contrast` | Every theme mode and accent against WCAG AA                                         |
| `npm run lint:layers`   | Architecture rules with dependency-cruiser                                          |
| `npm run licenses`      | Fails on any dependency that is not free software                                   |
| `npm run build`         | Production build in `dist/`                                                         |

## How it works

Tempo uses a layered, ports-and-adapters architecture. Imports only point inward, and CI fails the
build if they don't.

```mermaid
flowchart TB
  app["app: composition root"] --> features["features: screens"]
  app --> infra["infrastructure: Dexie, notifiers, AI providers"]
  features --> application["application: use-cases and ports"]
  infra --> application
  application --> domain["domain: pure TypeScript, scheduler, recurrence"]
```

- **Local-first:** IndexedDB (via Dexie) is the single source of truth.
- **Deterministic core, AI at the edge:** scheduling is pure code; the AI only estimates and breaks tasks down.
- **Degrades gracefully:** with no key, no network or no notification permission, you still have a useful app.

| Concern              | Choice                                                                                                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI                   | [Preact](https://preactjs.com) + [@preact/signals](https://preactjs.com/guide/v10/signals/), [wouter](https://github.com/molefrog/wouter), [Lucide](https://lucide.dev) icons |
| Build and PWA        | [Vite](https://vite.dev) + [vite-plugin-pwa](https://vite-pwa-org.netlify.app) (Workbox)                                                                                      |
| Storage              | [Dexie](https://dexie.org) over IndexedDB                                                                                                                                     |
| Dates and recurrence | [date-fns](https://date-fns.org), [chrono-node](https://github.com/wanasit/chrono), [rrule](https://github.com/jkbrzt/rrule)                                                  |
| Validation           | [Zod](https://zod.dev)                                                                                                                                                        |
| Tests                | [Vitest](https://vitest.dev), [Testing Library](https://testing-library.com), [Playwright](https://playwright.dev)                                                            |
| Android (planned)    | [Capacitor](https://capacitorjs.com)                                                                                                                                          |

The full product and architecture spec is in [docs/SPEC.md](docs/SPEC.md).

## Security and privacy

- Strict Content Security Policy with **Trusted Types**: no inline or third-party scripts, HTTPS-only connections.
- Imported and AI-generated text is always rendered as plain text, never as HTML.
- No analytics or telemetry. API keys stay on the device and are left out of backups by default.
- CodeQL, Dependabot, secret scanning, a licence check and `npm audit` run on every push. GitHub Actions are pinned to commit SHAs.

Found a vulnerability? Please report it privately. See [SECURITY.md](SECURITY.md).

## Contributing

Ideas and bug reports are welcome as [issues](https://github.com/PrataapMS/tempo-taskmanager/issues).
Work is planned on the [roadmap board](https://github.com/users/PrataapMS/projects/6), one milestone
per iteration. Project conventions (architecture, commits, security) are in [CLAUDE.md](CLAUDE.md).

## Licence

[MIT](LICENSE).

<div align="center">
<sub>Built with care for people who have more to do than time to do it.</sub>
</div>
