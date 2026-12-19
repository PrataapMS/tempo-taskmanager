import { expect, test } from '@playwright/test';

test('Back at a tab asks to exit instead of walking tab history', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  const exitPrompt = page.getByRole('dialog', { name: 'Exit Tempo?' });

  await page.goto('./today');
  for (const tab of ['Inbox', 'Upcoming', 'Browse']) {
    await page.getByRole('link', { name: tab }).click();
    await expect(page.getByRole('heading', { level: 1, name: tab })).toBeVisible();
  }

  // Back asks, and Stay keeps the current tab.
  await page.goBack();
  await expect(exitPrompt).toBeVisible();
  await expect(page).toHaveURL(/\/browse$/);
  await exitPrompt.getByRole('button', { name: 'Stay' }).click();
  await expect(exitPrompt).toBeHidden();
  await expect(page.getByRole('heading', { level: 1, name: 'Browse' })).toBeVisible();

  // With a sheet open, Back closes the sheet first, then asks again.
  await page.getByRole('link', { name: 'Inbox' }).click();
  await page.getByRole('button', { name: 'Add task' }).click();
  await expect(page.getByRole('dialog', { name: 'New task' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog', { name: 'New task' })).toBeHidden();
  await expect(exitPrompt).toBeHidden();
  await expect(page).toHaveURL(/\/inbox$/);
  await page.goBack();
  await expect(exitPrompt).toBeVisible();
  await expect(page).toHaveURL(/\/inbox$/);

  expect(errors).toEqual([]);

  // Exit leaves the app for the page before it.
  await exitPrompt.getByRole('button', { name: 'Exit' }).click();
  await expect(page).toHaveURL('about:blank');
});

test('Back from a deep-linked sheet closes it and stays in the app', async ({ page }) => {
  await page.goto('./inbox?task=new');
  const editor = page.getByRole('dialog', { name: 'New task' });
  await editor.getByRole('textbox', { name: 'Title' }).click();
  await page.goBack();
  await expect(editor).toBeHidden();
  await expect(page.getByRole('dialog', { name: 'Exit Tempo?' })).toBeHidden();
  await expect(page).toHaveURL(/\/inbox$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox' })).toBeVisible();
});
