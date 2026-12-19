import { expect, test } from '@playwright/test';

test('create a project, add a task to it, archive it and see it hidden', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('./browse');
  await expect(page.getByRole('region', { name: 'Your projects live here' })).toBeVisible();

  // Create
  await page.getByRole('button', { name: 'Add project' }).click();
  const sheet = page.getByRole('dialog', { name: 'New project' });
  await sheet.getByRole('textbox', { name: 'Name' }).fill('Garden');
  await sheet.getByRole('radio', { name: 'Mint' }).check();
  await sheet.getByRole('textbox', { name: /Emoji/ }).fill('🌱');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toBeHidden();

  // Open it and add a task, which starts in this project.
  await page.getByRole('link', { name: 'Garden' }).click();
  await expect(page).toHaveURL(/\/project\/\w+$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Garden' })).toBeVisible();
  await page.getByRole('button', { name: 'Add task' }).click();
  const editor = page.getByRole('dialog', { name: 'New task' });
  await expect(editor.getByRole('combobox', { name: 'Project' })).toHaveValue(/\w+/);
  await editor.getByRole('textbox', { name: 'Title' }).fill('Plant tomatoes');
  await editor.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('region', { name: 'Priority 4' }).getByText('Plant tomatoes')).toBeVisible();

  // The task is in the project, not the Inbox.
  await page.getByRole('link', { name: 'Inbox' }).click();
  await expect(page.getByRole('region', { name: 'Inbox zero' })).toBeVisible();
  await page.getByRole('link', { name: 'Browse' }).click();
  await page.getByRole('link', { name: 'Garden' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Garden' })).toBeVisible();

  // Archive from the project menu; Back closes the menu first.
  await page.getByRole('button', { name: 'Project options' }).click();
  await page.getByRole('dialog', { name: 'Edit project' }).getByRole('button', { name: 'Archive' }).click();
  await expect(page.getByRole('button', { name: 'Unarchive' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByText('Archived')).toBeVisible();

  // Hidden from Browse and from the task editor, shown under Archived.
  await page.getByRole('link', { name: 'Browse' }).click();
  await expect(page.getByRole('link', { name: 'Garden' })).toHaveCount(0);
  await page.getByRole('radio', { name: 'Archived' }).check();
  await expect(page.getByRole('link', { name: 'Garden' })).toBeVisible();

  await page.getByRole('link', { name: 'Inbox' }).click();
  await page.getByRole('button', { name: 'Add task' }).click();
  await expect(page.getByRole('combobox', { name: 'Project' })).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('Undo restores a deleted project and its tasks', async ({ page }) => {
  await page.goto('./browse');
  await page.getByRole('button', { name: 'Add project' }).click();
  await page.getByRole('dialog', { name: 'New project' }).getByRole('textbox', { name: 'Name' }).fill('Old');
  await page.getByRole('dialog', { name: 'New project' }).getByRole('button', { name: 'Save' }).click();
  await page.getByRole('link', { name: 'Old' }).click();
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('textbox', { name: 'Title' }).fill('Leftover');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Leftover')).toBeVisible();

  await page.getByRole('button', { name: 'Project options' }).click();
  const menu = page.getByRole('dialog', { name: 'Edit project' });
  await menu.getByRole('button', { name: 'Delete' }).click();
  await menu.getByRole('button', { name: 'Delete project' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Browse' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Old' })).toHaveCount(0);

  const snackbar = page.getByRole('status');
  await expect(snackbar).toContainText('Project deleted');
  await snackbar.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('link', { name: 'Old' }).click();
  await expect(page.getByText('Leftover')).toBeVisible();
});
