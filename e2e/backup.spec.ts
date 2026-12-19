import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

// Headless Chromium has the File System Access pickers but cannot drive them; without them the
// app falls back to a download and a file input, which Playwright can.
const withoutPickers = () => {
  const w = window as unknown as Record<string, unknown>;
  delete w.showSaveFilePicker;
  delete w.showOpenFilePicker;
};

async function exportBackup(page: Page): Promise<string> {
  await page.goto('./settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  const file = await (await download).path();
  await expect(page.getByText(/^Backup saved as tempo-\d{4}-\d{2}-\d{2}\.json\.$/)).toBeVisible();
  await expect(page.getByText(/^Last backup:/)).toBeVisible();
  return readFile(file, 'utf8');
}

test('an export restores into a fresh install with the same checksum', async ({ browser }) => {
  const errors: string[] = [];
  const open = async () => {
    const context = await browser.newContext({ acceptDownloads: true });
    await context.addInitScript(withoutPickers);
    const page = await context.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    return page;
  };

  const first = await open();
  await first.goto('./inbox');
  await first.getByRole('button', { name: 'Add task' }).click();
  await first.getByRole('textbox', { name: 'Title' }).fill('Renew passport');
  await first.getByRole('button', { name: 'Save' }).click();
  await expect(first.getByRole('button', { name: 'Renew passport' })).toBeVisible();
  const backup = await exportBackup(first);

  const fresh = await open();
  await fresh.goto('./settings');
  const chooser = fresh.waitForEvent('filechooser');
  await fresh.getByRole('button', { name: 'Import backup' }).click();
  await (
    await chooser
  ).setFiles({
    name: 'tempo.json',
    mimeType: 'application/json',
    buffer: Buffer.from(backup),
  });
  const dialog = fresh.getByRole('dialog', { name: 'Restore this backup?' });
  await expect(dialog.getByText(/Tasks: 1, projects: 0, labels: 0\./)).toBeVisible();
  await dialog.getByRole('button', { name: 'Replace everything' }).click();
  await expect(fresh.getByText('Backup restored.')).toBeVisible();
  await expect(dialog).toBeHidden();

  await fresh.goto('./inbox');
  await expect(fresh.getByRole('button', { name: 'Renew passport' })).toBeVisible();
  const again = await exportBackup(fresh);
  expect(JSON.parse(again).checksum).toBe(JSON.parse(backup).checksum);
  expect(errors).toEqual([]);
});
