import { fireEvent, render, screen, within } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import type { ErrorEntry, PersistenceState } from '@/application/ports';
import { createBackupUseCases } from '@/application/usecases/backup';
import { createBackupFile, serializeBackupFile } from '@/application/usecases/backup/backup-file';
import type { Task } from '@/domain';
import { aBackupData, aTask } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import { createMemoryErrorLog, fakeStoragePersistence } from '../../../tests/support/fake-platform';
import { createInMemoryBackupRepository, FakeBackupStore } from '../../../tests/support/in-memory-backup';
import {
  createInMemorySettingsRepository,
  createInMemoryTaskRepository,
} from '../../../tests/support/in-memory-repositories';
import { SettingsScreen } from './SettingsScreen';

const NOW = Date.UTC(2026, 11, 19, 12);
const DAY = 24 * 60 * 60 * 1000;

function setup({
  theme,
  storage = 'granted',
  errors = [],
  tasks = [],
  lastExportAt,
}: {
  theme?: unknown;
  storage?: PersistenceState;
  errors?: ErrorEntry[];
  tasks?: Task[];
  lastExportAt?: number;
} = {}) {
  const clock = new FakeClock(NOW);
  const settings = createInMemorySettingsRepository({
    ...(theme ? { theme } : {}),
    ...(lastExportAt ? { lastExportAt } : {}),
  });
  const persistence = fakeStoragePersistence(storage, 'granted');
  const errorLog = createMemoryErrorLog(errors);
  const backups = createInMemoryBackupRepository();
  const backupFiles = new FakeBackupStore();
  const backup = createBackupUseCases({
    clock,
    backups,
    backupFiles,
    settings,
    tasks: createInMemoryTaskRepository(clock, tasks),
  });
  render(
    <SettingsScreen
      settings={settings}
      storage={persistence}
      backup={backup}
      errorLog={errorLog}
      clock={clock}
      appVersion="1.2.3"
    />,
  );
  return { settings, persistence, errorLog, backups, backupFiles };
}

describe('Settings: appearance', () => {
  it('shows the saved theme', async () => {
    setup({ theme: { mode: 'light', accent: 'mint', textScale: 1.2 } });
    expect(await screen.findByRole('radio', { name: 'Light' })).toBeChecked();
    expect(await screen.findByRole('radio', { name: 'Mint' })).toBeChecked();
    expect(screen.getByRole('slider', { name: 'Text size' })).toHaveValue('120');
  });

  it('saves mode, accent and text size', async () => {
    const { settings } = setup();
    expect(await screen.findByRole('radio', { name: 'Dark' })).toBeChecked();

    fireEvent.click(screen.getByRole('radio', { name: 'AMOLED' }));
    await vi.waitFor(async () => expect((await settings.get('theme'))?.mode).toBe('amoled'));

    fireEvent.click(screen.getByRole('radio', { name: 'Coral' }));
    await vi.waitFor(async () => expect((await settings.get('theme'))?.accent).toBe('coral'));

    fireEvent.input(screen.getByRole('slider', { name: 'Text size' }), { target: { value: '130' } });
    await vi.waitFor(async () =>
      expect(await settings.get('theme')).toEqual({ mode: 'amoled', accent: 'coral', textScale: 1.3 }),
    );
    expect(screen.getByText('130%')).toBeInTheDocument();
  });

  it('keeps every change when several come before the store answers', async () => {
    const { settings } = setup();
    await screen.findByRole('radio', { name: 'Dark' });
    fireEvent.click(screen.getByRole('radio', { name: 'Light' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Sky' }));
    fireEvent.input(screen.getByRole('slider', { name: 'Text size' }), { target: { value: '90' } });
    await vi.waitFor(async () =>
      expect(await settings.get('theme')).toEqual({ mode: 'light', accent: 'sky', textScale: 0.9 }),
    );
  });

  it('offers all 8 accents', () => {
    setup();
    const group = screen.getByRole('group', { name: 'Accent colour' });
    expect(within(group).getAllByRole('radio')).toHaveLength(8);
  });
});

describe('Settings: backup and data', () => {
  it('shows that persistent storage is on', async () => {
    setup({ storage: 'granted' });
    expect(await screen.findByText(/^On\./)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ask again' })).not.toBeInTheDocument();
  });

  it('asks again when it was not granted', async () => {
    const { persistence } = setup({ storage: 'denied' });
    fireEvent.click(await screen.findByRole('button', { name: 'Ask again' }));
    expect(await screen.findByText(/^On\./)).toBeInTheDocument();
    expect(persistence.request).toHaveBeenCalledOnce();
  });

  it('says when the browser cannot keep data', async () => {
    setup({ storage: 'unsupported' });
    expect(await screen.findByText(/can't promise/)).toBeInTheDocument();
  });
});

describe('Settings: backup', () => {
  it('exports a file and remembers when', async () => {
    const { backupFiles, settings } = setup({ tasks: [aTask({ createdAt: NOW - 30 * DAY })] });
    expect(await screen.findByText(/been a while since your last backup/)).toBeInTheDocument();
    expect(screen.getByText('No backup yet.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Export backup' }));
    expect(await screen.findByText('Backup saved as tempo-2026-12-19.json.')).toBeInTheDocument();
    expect(backupFiles.saved).toHaveLength(1);
    expect(await settings.get('lastExportAt')).toBe(NOW);
    await vi.waitFor(() =>
      expect(screen.queryByText(/been a while since your last backup/)).not.toBeInTheDocument(),
    );
    expect(screen.getByText(/^Last backup:/)).toBeInTheDocument();
  });

  it('does not remind a recent backup', async () => {
    setup({ tasks: [aTask({ createdAt: NOW - 30 * DAY })], lastExportAt: NOW - 2 * DAY });
    expect(await screen.findByText(/^Last backup:/)).toBeInTheDocument();
    expect(screen.queryByText(/been a while/)).not.toBeInTheDocument();
  });

  it('explains a file that is not a backup', async () => {
    const { backupFiles } = setup();
    backupFiles.nextOpen = '{"hello": 1}';
    fireEvent.click(screen.getByRole('button', { name: 'Import backup' }));
    expect(await screen.findByText("That file isn't a Tempo backup.")).toBeInTheDocument();
  });

  it('previews a backup and merges it', async () => {
    const { backupFiles, backups } = setup();
    const data = aBackupData();
    backupFiles.nextOpen = serializeBackupFile(await createBackupFile(data, NOW - DAY, false));

    fireEvent.click(screen.getByRole('button', { name: 'Import backup' }));
    const dialog = await screen.findByRole('dialog', { name: 'Restore this backup?' });
    expect(within(dialog).getByText(/^Made on .*Tasks: \d+, projects: 1, labels: 1\.$/)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Merge' }));
    expect(await screen.findByText('Backup restored.')).toBeInTheDocument();
    expect((await backups.readAll()).projects).toHaveLength(1);
  });
});

describe('Settings: error log', () => {
  const errors = [
    { at: Date.UTC(2026, 11, 19, 9), message: 'TypeError: boom' },
    { at: Date.UTC(2026, 11, 19, 10), message: 'Rejected: Bearer abc123' },
  ];

  it('says when nothing is logged', () => {
    setup();
    expect(screen.getByText('No errors logged. All good.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy report' })).not.toBeInTheDocument();
  });

  it('copies a report without keys', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    setup({ errors });
    expect(screen.getByText(/^2 errors logged/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Copy report' }));
    expect(await screen.findByText(/Report copied/)).toBeInTheDocument();
    const report = writeText.mock.calls[0]![0] as string;
    expect(report).toContain('Version: 1.2.3');
    expect(report).toContain('TypeError: boom');
    expect(report).not.toContain('abc123');
  });

  it('says so when the clipboard is blocked', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    setup({ errors });
    fireEvent.click(screen.getByRole('button', { name: 'Copy report' }));
    expect(await screen.findByText(/Couldn't copy/)).toBeInTheDocument();
  });

  it('clears the log', () => {
    const { errorLog } = setup({ errors });
    fireEvent.click(screen.getByRole('button', { name: 'Clear log' }));
    expect(errorLog.list()).toEqual([]);
    expect(screen.getByText('No errors logged. All good.')).toBeInTheDocument();
  });
});

describe('Settings: about', () => {
  it('shows the version, licence and links', () => {
    setup();
    expect(screen.getByText('Tempo 1.2.3')).toBeInTheDocument();
    expect(screen.getByText(/MIT licence/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Source code' })).toHaveAttribute(
      'href',
      'https://github.com/PrataapMS/tempo-taskmanager',
    );
    expect(screen.getByRole('link', { name: 'Open-source licences' })).toHaveAttribute(
      'href',
      '/third-party-licenses.txt',
    );
  });
});
