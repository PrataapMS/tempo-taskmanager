import { expect, test } from '@playwright/test';

test('create a label, tag a task with it, rename and delete the label', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // Create a label from Browse.
  await page.goto('./browse');
  await page.getByRole('link', { name: 'Labels' }).click();
  await expect(page).toHaveURL(/\/labels$/);
  await expect(page.getByRole('region', { name: 'No labels yet' })).toBeVisible();
  await page.getByRole('button', { name: 'Add label' }).click();
  const sheet = page.getByRole('dialog', { name: 'New label' });
  await sheet.getByRole('textbox', { name: 'Name' }).fill('errand');
  await sheet.getByRole('radio', { name: 'Mint' }).check();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('button', { name: 'errand' })).toBeVisible();

  // A second label with the same name is refused.
  await page.getByRole('button', { name: 'Add label' }).click();
  await sheet.getByRole('textbox', { name: 'Name' }).fill('Errand');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet.getByText('You already have a label with that name.')).toBeVisible();
  await page.goBack();
  await expect(sheet).toBeHidden();

  // Tag a new task with it, at priority P2.
  await page.getByRole('link', { name: 'Inbox' }).click();
  await page.getByRole('button', { name: 'Add task' }).click();
  const editor = page.getByRole('dialog', { name: 'New task' });
  await editor.getByRole('textbox', { name: 'Title' }).fill('Buy stamps');
  await editor.getByRole('radio', { name: 'P2' }).check();
  await editor.getByRole('button', { name: 'errand' }).click();
  await editor.getByRole('button', { name: 'Save' }).click();
  await expect(editor).toBeHidden();

  // The row shows the label by name and announces the priority.
  const todo = page.getByRole('region', { name: 'To do' });
  await expect(todo.getByRole('button', { name: /Buy stamps/ })).toContainText('errand');
  await expect(todo.getByRole('checkbox', { name: 'Buy stamps' })).toHaveAccessibleDescription('Priority 2');

  // The label survives a reload and shows selected in the editor.
  await page.reload();
  await todo.getByRole('button', { name: /Buy stamps/ }).click();
  await expect(
    page.getByRole('dialog', { name: 'Edit task' }).getByRole('button', { name: 'errand' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();

  // Rename: the row follows.
  await page.getByRole('link', { name: 'Browse' }).click();
  await page.getByRole('link', { name: 'Labels' }).click();
  await page.getByRole('button', { name: 'errand' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit label' });
  await edit.getByRole('textbox', { name: 'Name' }).fill('post office');
  await edit.getByRole('button', { name: 'Save' }).click();
  await expect(edit).toBeHidden();
  await page.getByRole('link', { name: 'Inbox' }).click();
  await expect(todo.getByRole('button', { name: /Buy stamps/ })).toContainText('post office');

  // Delete: the task keeps existing, without the label.
  await page.getByRole('link', { name: 'Browse' }).click();
  await page.getByRole('link', { name: 'Labels' }).click();
  await page.getByRole('button', { name: 'post office' }).click();
  await edit.getByRole('button', { name: 'Delete', exact: true }).click();
  await edit.getByRole('button', { name: 'Delete label' }).click();
  await expect(edit).toBeHidden();
  await expect(page.getByRole('region', { name: 'No labels yet' })).toBeVisible();
  await page.getByRole('link', { name: 'Inbox' }).click();
  await expect(todo.getByRole('button', { name: 'Buy stamps' })).not.toContainText('post office');

  expect(errors).toEqual([]);
});
