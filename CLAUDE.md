# Tempo: rules for every session

Offline-first task planner (Preact + TypeScript PWA, later wrapped with Capacitor for F-Droid).

## Source of truth

- `docs/SPEC.md` is the product and architecture spec (copied from the Claude Doc
  https://claude.ai/artifact/W5weAED9RkaFqutYgLb8BA). Read the relevant section before starting a task.
- Work one iteration at a time (spec §11). An iteration is done only when it meets the shared definition
  of done and its own acceptance tests. If the build differs from the spec, correct the spec section in
  the same change.
- Gate any UI for a later iteration behind `src/shared/flags.ts`. No dead buttons, no half-built screens.
- When a feature ships, update its status in the README features table and add it to `CHANGELOG.md`.

## Task tracking

- Every task is a GitHub issue in `PrataapMS/tempo-taskmanager`, on the project board **Tempo roadmap**,
  with the milestone of its iteration. Create the issue before starting work that has none.
- Move the issue on the board as work progresses (Todo, In Progress, Done). Close it from the commit or PR
  (`Closes #12`) or reference it (`Refs #12`).

## Sessions and handover

- `docs/HANDOVER.md` holds the process, current state, task queue and open questions. Read it at the
  start of every session, and follow it.
- One issue per session, to keep context small. A coordinator session starts each task in a fresh
  sub-session (sub-agent in its own worktree) with a brief pointing to `docs/HANDOVER.md` and the issue,
  running independent tasks in parallel.
- Before a session ends: leave a `Handover` comment on any unfinished issue, and update and commit
  `docs/HANDOVER.md` (only the coordinator, or a task session running on its own, edits it).

## GitHub account

- Use the **PrataapMS** account for this repo. The active `gh` login on this machine may be another
  account, so run repo commands with `GH_TOKEN=$(gh auth token -u PrataapMS) gh ...` instead of switching
  the active login.
- Commits are signed with the PrataapMS SSH key `~/.ssh/id_ed25519_prataapms.pub`, set as the repo-local
  `user.signingkey`. Never sign with or upload the other account's key (`~/.ssh/id_ed25519`).

## Commits

- Small commits, one per task or logical step. Never one big commit for unrelated changes.
- Short imperative subject (about 60 characters at most). Add a body only when the change needs context.
- No co-author or attribution trailers (no `Co-Authored-By`).
- Commit only on the user's request or as part of an agreed task; push to `main` unless told to use a branch.

## Repository protection

- `main` is protected by the "Protect main" ruleset: no deletion, no force-push, linear history, and
  changes through PRs with passing CI and CodeQL checks. The repo admin bypasses it, which is how direct
  pushes to `main` work. Never force-push `main` or rewrite pushed history.
- Release tags `v*` cannot be moved or deleted. Tag once, then bump the version for a fix.
- Dependabot and outside contributions go through PRs and must pass every required check before merge.
  Required check names match the job names in the workflows; rename both together.
- Every push to `main` that passes CI deploys to GitHub Pages (https://prataapms.github.io/tempo-taskmanager/).
  Do not loosen the workflow token (read-only by default) or the allowed-actions policy.

## Code

- Prefer a well-maintained library to hand-written code whenever one fits. Every dependency must be free
  software (F-Droid, spec §13); `npm run licenses` enforces the allow list.
- Keep code simple and readable for long-term maintenance. Avoid clever abstractions.
- Comments: minimal. Only where intent is not obvious from the code (a spec rule, a workaround, a
  non-obvious constraint). No restating the code, no large doc blocks.
- Layering (spec §3) is enforced by `npm run lint:layers`:
  `domain` (pure TS, no framework, no clock, no network) ← `application` (use-cases, ports) ←
  `infrastructure` (adapters) and `features` (screens). Only `src/app` wires adapters to ports.
  Features never import infrastructure or each other.
- Colours only from `src/ui/tokens`; stylelint rejects raw colours elsewhere. Every user-facing string
  goes in `src/shared/i18n/messages.en.ts`.
- Data: floating local dates for due dates, epoch ms for instants, soft delete only, only repositories
  write, every write bumps `updatedAt` and `rev`. Schema changes are a new Dexie version with an upgrade
  function and a fixture test; never edit a released version.

## Security

- Strict CSP with Trusted Types (`vite.config.ts`); no inline scripts, no third-party scripts, no
  `data:` fonts. Do not loosen it to make something work. Fix the cause.
- Never render imported or AI text as HTML (`dangerouslySetInnerHTML`, `innerHTML` are lint errors).
- No analytics, no telemetry. API keys never go into logs, error reports or default backups.
- Pin GitHub Actions to commit SHAs. Keep `npm audit --omit=dev` clean.

## Checks before every commit

```sh
npm run check        # types, lint, layers, format, unit tests
npm run test:e2e     # when UI, routing, PWA or CSP changed
```

CI (`.github/workflows/ci.yml`) runs all of this plus licences, audit, Lighthouse, and deploys `main` to
GitHub Pages. CodeQL runs on every push.
