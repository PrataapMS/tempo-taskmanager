import canonicalize from 'canonicalize';
import { z } from 'zod';
import type { BackupData } from '@/application/ports';
import type { Block, Label, Project, SavedFilter, Task } from '@/domain';
import { err, ok, type Result } from '@/shared/result';

/** Follows the Dexie schema version, so older files upgrade through the same migration chain. */
export const BACKUP_VERSION = 1;
export const BACKUP_FORMAT = 'tempo-backup';

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string; // ISO 8601, UTC
  includes: { secrets: boolean };
  data: BackupData;
  checksum: string; // see checksumOf
}

export type BackupError =
  | { kind: 'invalid-json' }
  | { kind: 'not-a-backup' }
  | { kind: 'future-version'; version: number }
  | { kind: 'invalid'; detail: string }
  | { kind: 'checksum-mismatch' };

const id = z.string().min(1);
const instant = z.number().int().nonnegative(); // epoch ms
const localTime = z.iso.time({ precision: -1 }); // 'HH:mm'
const base = {
  id,
  createdAt: instant,
  updatedAt: instant,
  rev: z.number().int().nonnegative(),
  deletedAt: instant.optional(),
};

const reminder = z.strictObject({
  id,
  kind: z.enum(['at', 'before', 'daily', 'repeat']),
  offsetMin: z.number().optional(),
  time: localTime.optional(),
});

const task = z.strictObject({
  ...base,
  title: z.string(),
  notes: z.string().optional(),
  projectId: id.nullable(),
  parentId: id.optional(),
  labelIds: z.array(id),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  status: z.enum(['open', 'done', 'dropped']),
  completedAt: instant.optional(),
  due: z.strictObject({ date: z.iso.date(), time: localTime.optional() }).optional(),
  recurrence: z.strictObject({ rrule: z.string(), mode: z.enum(['fixed', 'after-completion']) }).optional(),
  estimateMin: z.number().nonnegative().optional(),
  actualMin: z.number().nonnegative().optional(),
  complexity: z.enum(['S', 'M', 'L', 'XL']).optional(),
  order: z.string().min(1),
  reminders: z.array(reminder),
  localOnly: z.boolean().optional(),
}) satisfies z.ZodType<Task>;

const block = z.strictObject({
  ...base,
  taskId: id,
  start: instant,
  end: instant,
  state: z.enum(['proposed', 'accepted', 'done', 'skipped']),
  source: z.enum(['user', 'planner']),
}) satisfies z.ZodType<Block>;

const project = z.strictObject({
  ...base,
  name: z.string(),
  color: z.string(),
  emoji: z.string().optional(),
  state: z.enum(['active', 'paused', 'archived']),
  order: z.string().min(1),
}) satisfies z.ZodType<Project>;

const label = z.strictObject({
  ...base,
  name: z.string(),
  color: z.string().optional(),
}) satisfies z.ZodType<Label>;

const filter = z.strictObject({
  ...base,
  name: z.string(),
  query: z.string(),
  icon: z.string().optional(),
}) satisfies z.ZodType<SavedFilter>;

// Two records with one id would collapse into one on import and change the checksum.
const table = <T extends z.ZodType<{ id: string }>>(row: T) =>
  z.array(row).refine((rows) => new Set(rows.map((r) => r.id)).size === rows.length, 'Duplicate id');

const backupFileSchema = z.strictObject({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.iso.datetime(),
  includes: z.strictObject({ secrets: z.boolean() }),
  data: z.strictObject({
    tasks: table(task),
    blocks: table(block),
    projects: table(project),
    labels: table(label),
    filters: table(filter),
    settings: z.record(z.string(), z.unknown()),
  }),
  checksum: z.string().regex(/^sha256:[0-9a-f]{64}$/),
}) satisfies z.ZodType<BackupFile>;

const header = z.looseObject({ format: z.literal(BACKUP_FORMAT), version: z.number().int().positive() });

const byId = <T extends { id: string }>(rows: T[]): T[] =>
  [...rows].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

/**
 * `sha256:` plus the hex SHA-256 of the data as RFC 8785 canonical JSON, with each table sorted by
 * id. Key order, row order and whitespace do not change it, so it survives export and re-import.
 */
export async function checksumOf(data: BackupData): Promise<string> {
  const canonical = canonicalize({
    tasks: byId(data.tasks),
    blocks: byId(data.blocks),
    projects: byId(data.projects),
    labels: byId(data.labels),
    filters: byId(data.filters),
    settings: data.settings,
  });
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical ?? ''));
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return `sha256:${hex}`;
}

export async function createBackupFile(
  data: BackupData,
  now: number,
  includeSecrets: boolean,
): Promise<BackupFile> {
  const sorted: BackupData = {
    tasks: byId(data.tasks),
    blocks: byId(data.blocks),
    projects: byId(data.projects),
    labels: byId(data.labels),
    filters: byId(data.filters),
    settings: data.settings,
  };
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date(now).toISOString(),
    includes: { secrets: includeSecrets },
    data: sorted,
    checksum: await checksumOf(sorted),
  };
}

export const serializeBackupFile = (file: BackupFile): string => `${JSON.stringify(file, null, 2)}\n`;

/** Validates a file completely before anything is written (spec §8). */
export async function parseBackupFile(text: string): Promise<Result<BackupFile, BackupError>> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return err({ kind: 'invalid-json' });
  }
  const head = header.safeParse(json);
  if (!head.success) return err({ kind: 'not-a-backup' });
  if (head.data.version > BACKUP_VERSION) return err({ kind: 'future-version', version: head.data.version });
  // An older version would be upgraded here, once one exists.

  const parsed = backupFileSchema.safeParse(json);
  if (!parsed.success) return err({ kind: 'invalid', detail: z.prettifyError(parsed.error) });
  if ((await checksumOf(parsed.data.data)) !== parsed.data.checksum)
    return err({ kind: 'checksum-mismatch' });
  return ok(parsed.data);
}
