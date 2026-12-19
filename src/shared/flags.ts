// Compile-time flags (spec §3, §11): gate every UI entry point of a later iteration so
// unfinished work never shows. Constants, so the bundler drops disabled code.
// Bump CURRENT_ITERATION only when that iteration meets its definition of done.
export const CURRENT_ITERATION = 1 as const;

const from = (iteration: number): boolean => CURRENT_ITERATION >= iteration;

export const flags = {
  dueDates: from(2),
  durations: from(2),
  recurrence: from(2),
  filters: from(2),
  reminders: from(2),
  autoSnapshots: from(2),
  todoistImport: from(2),
  calendar: from(3),
  triage: from(3),
  planner: from(4),
  estimateLearning: from(4),
  reporting: from(4),
  ai: from(5),
  onboarding: from(7),
} as const;
