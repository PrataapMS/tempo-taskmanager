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

test('Undo brings back a completed and a deleted task', async ({ page }) => {
  await page.goto('./inbox');
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('textbox', { name: 'Title' }).fill('Water plants');
  await page.getByRole('button', { name: 'Save' }).click();
  const todo = page.getByRole('region', { name: 'To do' });
  const snackbar = page.getByRole('status');

  await todo.getByRole('checkbox', { name: 'Water plants' }).check();
  await expect(snackbar).toContainText('Task completed');
  await snackbar.getByRole('button', { name: 'Undo' }).click();
  await expect(snackbar).toBeEmpty();
  await expect(todo.getByRole('checkbox', { name: 'Water plants' })).not.toBeChecked();

  await todo.getByRole('button', { name: 'Water plants' }).click();
  await page.getByRole('dialog', { name: 'Edit task' }).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Water plants')).toHaveCount(0);
  await expect(snackbar).toContainText('Task deleted');
  await snackbar.getByRole('button', { name: 'Undo' }).click();
  await expect(todo.getByRole('checkbox', { name: 'Water plants' })).toBeVisible();

  // The snackbar leaves on its own after 6 seconds.
  await todo.getByRole('checkbox', { name: 'Water plants' }).check();
  await expect(snackbar).toContainText('Task completed');
  await expect(snackbar).toBeEmpty({ timeout: 8000 });
});

test('subtasks show as progress on the parent row and survive a reload', async ({ page }) => {
  await page.goto('./inbox');
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('textbox', { name: 'Title' }).fill('Plan trip');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  const todo = page.getByRole('region', { name: 'To do' });
  await expect(todo.getByText('1/')).toHaveCount(0);

  await todo.getByRole('button', { name: 'Plan trip' }).click();
  const editor = page.getByRole('dialog', { name: 'Edit task' });
  const subtasks = editor.getByRole('region', { name: 'Subtasks' });
  const input = subtasks.getByRole('textbox', { name: 'New subtask' });
  await input.fill('Book flights');
  await input.press('Enter');
  const titles = subtasks.getByRole('textbox', { name: 'Subtask title' });
  await expect(titles).toHaveValue('Book flights');
  await input.fill('Pack bags');
  await subtasks.getByRole('button', { name: 'Add subtask' }).click();
  await expect(titles).toHaveCount(2);
  await expect(titles.nth(1)).toHaveValue('Pack bags');
  // Enter in the field added the subtask and did not save or close the editor.
  await expect(editor).toBeVisible();

  await subtasks.getByRole('checkbox', { name: 'Book flights' }).check();
  await editor.getByRole('button', { name: 'Save' }).click();
  await expect(editor).toBeHidden();

  // Subtasks are not rows of their own; the parent shows the progress.
  await expect(todo.getByText('1 of 2 subtasks done')).toBeVisible();
  await expect(todo.getByText('1/2')).toBeVisible();
  await expect(todo.getByRole('button', { name: 'Book flights' })).toHaveCount(0);

  await page.reload();
  await expect(todo.getByText('1/2')).toBeVisible();

  // Deleting the parent takes its subtasks along.
  await todo.getByRole('button', { name: 'Plan trip' }).click();
  await page
    .getByRole('dialog', { name: 'Edit task' })
    .getByRole('button', { name: 'Delete', exact: true })
    .click();
  await expect(page.getByText('Plan trip')).toHaveCount(0);
});

test('Undo puts a completed or deleted task back in its place', async ({ page }) => {
  await page.goto('./inbox');
  for (const title of ['One', 'Two', 'Three']) {
    await page.getByRole('button', { name: 'Add task' }).click();
    await page.getByRole('textbox', { name: 'Title' }).fill(title);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  }
  const todo = page.getByRole('region', { name: 'To do' });
  const rows = todo.getByRole('listitem');
  const snackbar = page.getByRole('status');
  await expect(rows).toHaveText([/One/, /Two/, /Three/]);

  await todo.getByRole('checkbox', { name: 'Two' }).check();
  await expect(rows).toHaveText([/One/, /Three/]);
  await snackbar.getByRole('button', { name: 'Undo' }).click();
  await expect(rows).toHaveText([/One/, /Two/, /Three/]);

  await todo.getByRole('button', { name: 'Two', exact: true }).click();
  await page.getByRole('dialog', { name: 'Edit task' }).getByRole('button', { name: 'Delete' }).click();
  await expect(rows).toHaveText([/One/, /Three/]);
  await snackbar.getByRole('button', { name: 'Undo' }).click();
  await expect(rows).toHaveText([/One/, /Two/, /Three/]);
  await expect(page.getByRole('region', { name: 'Completed' })).toHaveCount(0);
});
