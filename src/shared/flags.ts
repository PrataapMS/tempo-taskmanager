// Compile-time flags (spec §3, §11): gate every UI entry point of a later iteration so
// unfinished work never shows. Bump CURRENT_ITERATION only when that iteration meets its
// definition of done.
// Use `import * as flags from '@/shared/flags'` and `flags.calendar && ...`, or import a flag by name.
// Each flag is a standalone constant compared inline so the bundler folds it and drops disabled code.
// Properties of an object are not folded (#63). tests/flags-build.test.ts checks the build output.
export const CURRENT_ITERATION = 1 as const;

export const dueDates = CURRENT_ITERATION >= 2;
export const durations = CURRENT_ITERATION >= 2;
export const recurrence = CURRENT_ITERATION >= 2;
export const filters = CURRENT_ITERATION >= 2;
export const reminders = CURRENT_ITERATION >= 2;
export const autoSnapshots = CURRENT_ITERATION >= 2;
export const todoistImport = CURRENT_ITERATION >= 2;
export const calendar = CURRENT_ITERATION >= 3;
export const triage = CURRENT_ITERATION >= 3;
export const planner = CURRENT_ITERATION >= 4;
export const estimateLearning = CURRENT_ITERATION >= 4;
export const reporting = CURRENT_ITERATION >= 4;
export const ai = CURRENT_ITERATION >= 5;
export const onboarding = CURRENT_ITERATION >= 7;

/** Design system gallery at /gallery (spec §9): a developer tool, left out of production builds. */
export const galleryEnabled: boolean = import.meta.env.DEV;
