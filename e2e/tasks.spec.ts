import { expect, test } from '@playwright/test';

test('create, edit, complete and delete a task in the Inbox', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('./inbox');
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox' })).toBeVisible();

  // Back closes the sheet and stays on the Inbox.
  await page.getByRole('button', { name: 'Add task' }).click();
  await expect(page.getByRole('dialog', { name: 'New task' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(/\/inbox$/);

  // Create
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('textbox', { name: 'Title' }).fill('Call bank');
  await page.getByRole('radio', { name: 'P1' }).check();
  await expect(page.getByRole('radio', { name: 'P1' })).toBeChecked();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  const todo = page.getByRole('region', { name: 'To do' });
  await expect(todo.getByRole('button', { name: 'Call bank' })).toBeVisible();

  // Edit
  await todo.getByRole('button', { name: 'Call bank' }).click();
  const editor = page.getByRole('dialog', { name: 'Edit task' });
  await expect(editor.getByRole('textbox', { name: 'Title' })).toHaveValue('Call bank');
  await editor.getByRole('textbox', { name: 'Title' }).fill('Call the bank');
  await editor.getByRole('textbox', { name: 'Notes' }).fill('Ask about the fee');
  await editor.getByRole('button', { name: 'Save' }).click();
  await expect(editor).toBeHidden();

  // The edit survives a reload.
  await page.reload();
  await expect(todo.getByRole('button', { name: 'Call the bank' })).toBeVisible();

  // Complete
  await todo.getByRole('checkbox', { name: 'Call the bank' }).check();
  const completed = page.getByRole('region', { name: 'Completed' });
  await expect(completed.getByRole('checkbox', { name: 'Call the bank' })).toBeChecked();
  await expect(page.getByRole('region', { name: 'Inbox zero' })).toBeVisible();

  // Delete
  await completed.getByRole('button', { name: 'Call the bank' }).click();
  await page.getByRole('dialog', { name: 'Edit task' }).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByText('Call the bank')).toHaveCount(0);
  await expect(page).toHaveURL(/\/inbox$/);

  expect(errors).toEqual([]);
});

test('a deep link opens the editor, and closing it stays in the app', async ({ page }) => {
  await page.goto('./inbox?task=new');
  await expect(page.getByRole('dialog', { name: 'New task' })).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(/\/inbox$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox' })).toBeVisible();
});
