# Tempo

An offline-first task planner. It breaks big tasks into steps, estimates their size and proposes when to
do them. No account, no server, no AI key required. Working name.

- Spec: [docs/SPEC.md](docs/SPEC.md)
- Live app: https://prataapms.github.io/tempo-taskmanager/
- Roadmap: the **Tempo roadmap** GitHub project and the iteration milestones

## Status

Iteration 1 (core todo) in progress. The project scaffold, design tokens, database schema, app shell and
CI are in place.

## Development

Requires Node 24 (`.nvmrc`).

```sh
npm install
npm run dev            # http://localhost:5173
npm run check          # types, lint, layer rules, format, unit tests
npm run test:e2e       # Playwright at a phone viewport (first run: npx playwright install chromium)
npm run build          # production build in dist/
```

| Script                  | What it does                                                 |
| ----------------------- | ------------------------------------------------------------ |
| `npm run lint:layers`   | Enforces the layer rules of spec §3 with dependency-cruiser  |
| `npm run test:contrast` | Checks every theme mode and accent against WCAG AA (spec §9) |
| `npm run licenses`      | Fails on any dependency that is not free software (F-Droid)  |

## Project layout

```
src/
  app/             composition root, router, boot
  domain/          pure TypeScript: entities, scheduling, recurrence
  application/     use-cases and ports (interfaces)
  infrastructure/  adapters: Dexie, clock, platform
  features/        screens: inbox, today, upcoming, browse, ...
  ui/              design system: tokens, theme, primitives
  shared/          ids, result type, feature flags, messages
tests/  e2e/
```

## Licence

Not chosen yet (see spec §13 and the open decision issue). Until a licence is added, all rights are
reserved.
