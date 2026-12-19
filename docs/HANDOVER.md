# Handover

Any session picks up work from this file. Read it after `CLAUDE.md` and before starting anything.

## How sessions work

- **One task, one session.** A task is one GitHub issue. Keep each session small so its context stays
  small. Read only what the task needs: this file, the issue, the spec sections it names, and the code it
  touches.
- **Coordinator and task sessions.** A coordinator session picks the next tasks from the queue below and
  starts each in a fresh sub-session (a sub-agent in its own git worktree), with a brief that points here
  and names the issue. Tasks that touch separate areas run in parallel. The coordinator collects the
  results, updates this file and starts the next wave. A session started by hand on one issue is a task
  session too.
- **Handover at the end of every session.**
  - A task left unfinished gets a comment on its issue headed `Handover`: what is done, what is left,
    decisions made, and the exact next step. The next session starts from that comment.
  - The coordinator, or a task session that ran on its own, updates **State**, **Queue** and **Log**
    below and commits that alone (`Update handover`). Task sessions that run in parallel do not edit this
    file, to avoid conflicts. They report back to the coordinator instead.
- **Pushing from a worktree.** Commit small steps on the worktree branch, then
  `git fetch origin && git rebase origin/main`, run the checks again and `git push origin HEAD:main`. If
  the push is rejected, fetch, rebase and check again. Never force-push.
- **Questions for the user** go under **Waiting on the user**, never into a blocked session. Pick other
  work meanwhile.

## State

- Iteration 1 (Core todo) is in progress. The scaffold is done (#1): toolchain, layering rules, domain
  types and ports, Dexie schema v1, tokens and themes, the four-tab shell, CI, CodeQL, Pages deploy.
- Repositories are done (#5): `TaskRepository`, `ProjectRepository`, `LabelRepository` with `get`, `list`,
  `save`, `softDelete`, `watch`, in `src/infrastructure/db`. Fractional order keys in
  `src/domain/ordering`. `useWatch` / `watchSignal` in `src/shared/watch-signal.ts` (`undefined` while
  loading). In-memory fakes and builders in `tests/support/`. Saving a soft-deleted record without
  `deletedAt` restores it.
- Design system is done (#2): 14 primitives in `src/ui/primitives` (Dialog and BottomSheet use the
  native modal `<dialog>`, stubbed in `tests/setup.ts`). Dev-only gallery at `/gallery`. `t()` fills
  `{placeholders}`.
- Licence is MIT (#59).
- CI is green on `main`, and the app is live at https://prataapms.github.io/tempo-taskmanager/.

## Queue

Iteration 1, in waves. Every issue in a wave can run in parallel, and each wave needs the one before it.

| Wave | Issues                                                                     | Area                    |
| ---- | -------------------------------------------------------------------------- | ----------------------- |
| 1    | done: #2, #5                                                               |                         |
| 2    | #6 tasks, #14 export and import, #15 settings with #3 theme, #63 flags fix | features, application   |
| 2b   | #8 projects, #64 back asks to exit (after #6)                              | features                |
| 3    | #7 subtasks, #9 labels and priorities, #12 undo, #13 the four screens, #62 | features                |
| 4    | #10 quick add (needs projects, labels, priorities)                         | domain parser, features |
| 5    | #17 iteration 1 acceptance gate                                            | tests                   |

Notes for queued tasks:

- #14 started early (needs only #5). It builds the backup format, use-cases and file adapters; #15 adds
  the export and import buttons and the 14-day export reminder to Settings.
- #7: `TaskQuery` cannot ask for top-level tasks only yet; add it.
- Sheet and dialog routes: #6 sets the pattern; #8, #12 and #13 reuse it.
- #64 (user request): tab switches replace history; Back on a tab with nothing open asks "Exit Tempo?"
  instead of walking tab history. Sheets still push, and Back closes them first.
- Haptic tick and confetti (spec §9) are not built yet; add them with #6 (complete) or #13.
- #8: decide what happens to a project's tasks when the project is deleted.

## Waiting on the user

- **Dependabot major bumps**: PRs #4, #11, #16 and #26 (stylelint-config-standard 41, TypeScript 7,
  stylelint 18, jsdom 31) need review. CI fails on TypeScript 7, stylelint 18 and
  stylelint-config-standard 41; jsdom 31 passes.
- **Dependabot alerts**: 23 open (17 high, 6 moderate). `npm audit --omit=dev` is clean, so they are
  likely dev-only; not triaged yet.
- **Failed Dependabot security-update runs** for dev-only packages (glob, tar, minimatch, css-what): not
  investigated yet.

## Log

Newest first, one line per session.

- 2026-12-19: Filed #64 (Back asks to exit) from a user request; queued after #6.
- 2026-12-19: #2 design system done. Filed #63. Started #6, #15 with #3, #63.
- 2026-12-19: #5 repositories done. MIT licence added (#59). Filed #62. Started #14.
- 2026-12-19: Added this handover process. Started wave 1 (#2, #5).
- 2026-12-19: Scaffold, CI, hosting, repo protection, 56 issues on the board (#1).
