import { expect, test, type Page } from '@playwright/test';

async function addTask(page: Page, title: string) {
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('reorder Inbox tasks with the buttons and by dragging, and undo it', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('./inbox');
  for (const title of ['Alpha', 'Bravo', 'Charlie']) await addTask(page, title);

  const todo = page.getByRole('region', { name: 'To do' });
  const rows = todo.getByRole('listitem');
  await expect(rows).toHaveText([/Alpha/, /Bravo/, /Charlie/]);
  await expect(todo.getByRole('button', { name: 'Move Alpha up' })).toBeDisabled();

  // Move up and down are the buttons for anyone who does not drag; focus stays on the button.
  await todo.getByRole('button', { name: 'Move Charlie up' }).click();
  await expect(rows).toHaveText([/Alpha/, /Charlie/, /Bravo/]);
  await expect(todo.getByRole('button', { name: 'Move Charlie up' })).toBeFocused();
  await todo.getByRole('button', { name: 'Move Alpha down' }).click();
  await expect(rows).toHaveText([/Charlie/, /Alpha/, /Bravo/]);

  // Undo puts the last move back.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(rows).toHaveText([/Alpha/, /Charlie/, /Bravo/]);

  // Drag Alpha's grip below Bravo.
  const dragAlphaToBottom = async () => {
    const grip = rows.nth(0).locator('[data-reorder-handle]');
    const from = (await grip.boundingBox())!;
    const to = (await rows.nth(2).boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2 + 10, { steps: 3 });
    await page.mouse.move(from.x + from.width / 2, to.y + to.height - 4, { steps: 15 });
    await page.mouse.up();
  };
  await dragAlphaToBottom();
  await expect(rows).toHaveText([/Charlie/, /Bravo/, /Alpha/]);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(rows).toHaveText([/Alpha/, /Charlie/, /Bravo/]);

  // The dragged order is saved.
  await dragAlphaToBottom();
  await expect(rows).toHaveText([/Charlie/, /Bravo/, /Alpha/]);
  await page.reload();
  await expect(rows).toHaveText([/Charlie/, /Bravo/, /Alpha/]);

  expect(errors).toEqual([]);
});
