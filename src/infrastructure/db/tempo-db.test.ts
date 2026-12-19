import { afterEach, describe, expect, it } from 'vitest';
import type { Task } from '@/domain';
import { newId } from '@/shared/ids';
import { TempoDb } from './tempo-db';

const task = (over: Partial<Task> = {}): Task => ({
  id: newId(),
  createdAt: 0,
  updatedAt: 0,
  rev: 1,
  title: 'Task',
  projectId: null,
  labelIds: [],
  priority: 4,
  status: 'open',
  order: 'a0',
  reminders: [],
  ...over,
});

describe('TempoDb v1', () => {
  let db: TempoDb;
  afterEach(async () => {
    await db.delete();
  });

  it('creates every table and index from spec §4', async () => {
    db = new TempoDb(`test-${newId()}`);
    await db.open();
    const schema = Object.fromEntries(
      db.tables.map((t) => [t.name, [t.schema.primKey.name, ...t.schema.indexes.map((i) => i.name)]]),
    );
    expect(schema).toEqual({
      tasks: ['id', '[status+due.date]', '[projectId+status]', 'parentId', 'updatedAt'],
      blocks: ['id', 'start', 'taskId', 'state'],
      projects: ['id', 'state'],
      labels: ['id', 'name'],
      filters: ['id', 'name'],
      snapshots: ['id', 'takenAt'],
      settings: ['key'],
    });
  });

  it('queries open tasks by due date through the compound index', async () => {
    db = new TempoDb(`test-${newId()}`);
    await db.tasks.bulkAdd([
      task({ title: 'late', due: { date: '2026-12-01' } }),
      task({ title: 'soon', due: { date: '2026-12-20' } }),
      task({ title: 'done', status: 'done', due: { date: '2026-12-02' } }),
    ]);
    const open = await db.tasks
      .where('[status+due.date]')
      .between(['open', '2026-12-01'], ['open', '2026-12-31'])
      .toArray();
    expect(open.map((t) => t.title)).toEqual(['late', 'soon']);
  });
});
