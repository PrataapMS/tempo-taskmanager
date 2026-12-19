import { fileOpen, fileSave } from 'browser-fs-access';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { browserBackupStore } from './browser-backup-store';

vi.mock('browser-fs-access', () => ({ fileOpen: vi.fn(), fileSave: vi.fn() }));

const abort = () => new DOMException('The user aborted a request.', 'AbortError');

describe('browserBackupStore', () => {
  beforeEach(() => {
    vi.mocked(fileOpen).mockReset();
    vi.mocked(fileSave).mockReset();
  });

  it('saves the text as a JSON file with the given name', async () => {
    vi.mocked(fileSave).mockResolvedValue(null);
    expect(await browserBackupStore.save('tempo-2026-12-19.json', '{"a":1}')).toBe('saved');
    const [blob, options] = vi.mocked(fileSave).mock.calls[0] ?? [];
    expect(options).toMatchObject({ fileName: 'tempo-2026-12-19.json', extensions: ['.json'] });
    expect(blob).toBeInstanceOf(Blob);
    expect(await (blob as Blob).text()).toBe('{"a":1}');
    expect((blob as Blob).type).toBe('application/json');
  });

  it('reports a cancelled save dialog', async () => {
    vi.mocked(fileSave).mockRejectedValue(abort());
    expect(await browserBackupStore.save('x.json', '{}')).toBe('cancelled');
  });

  it('returns the picked file text, or undefined when cancelled', async () => {
    vi.mocked(fileOpen).mockResolvedValue(new File(['{"b":2}'], 'b.json'));
    expect(await browserBackupStore.open()).toBe('{"b":2}');
    vi.mocked(fileOpen).mockRejectedValue(abort());
    expect(await browserBackupStore.open()).toBeUndefined();
  });

  it('passes other failures on', async () => {
    vi.mocked(fileOpen).mockRejectedValue(new Error('disk'));
    await expect(browserBackupStore.open()).rejects.toThrow('disk');
  });
});
