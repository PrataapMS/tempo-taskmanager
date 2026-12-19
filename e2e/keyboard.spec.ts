import { expect, test, type Page } from '@playwright/test';

async function tabTo(page: Page, name: string, role: string, max = 40) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    const hit = await page.evaluate(
      ([n, r]) => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return false;
        const label = el.getAttribute('aria-label') ?? el.textContent ?? '';
        const labelledBy = (el as HTMLInputElement).labels?.[0]?.textContent ?? '';
        const tag = el.tagName.toLowerCase();
        const kind = el.getAttribute('role') ?? (tag === 'a' ? 'link' : tag === 'input' ? 'checkbox' : tag);
        return kind === r && (label.includes(n!) || labelledBy.includes(n!));
      },
      [name, role],
    );
    if (hit) return;
  }
  throw new Error(`Tab never reached ${role} "${name}"`);
}

test('the keyboard reaches tabs, rows, the complete control and the add button', async ({ page }) => {
  await page.goto('./inbox');
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('textbox', { name: 'Title' }).fill('Keyboard task');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.locator('body').click({ position: { x: 1, y: 1 } });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

  for (const name of ['Inbox', 'Today', 'Upcoming', 'Browse']) await tabTo(page, name, 'link');
  await tabTo(page, 'Keyboard task', 'checkbox');
  await page.keyboard.press('Space');
  await expect(page.getByRole('region', { name: 'Completed' }).getByRole('checkbox')).toBeChecked();
  await page.getByRole('region', { name: 'Completed' }).getByRole('checkbox').uncheck();
  await tabTo(page, 'Keyboard task', 'button');
  await tabTo(page, 'Add task', 'button');
  await expect(page.getByRole('button', { name: 'Add task' })).toBeFocused();
});

test('a sheet opened by keyboard traps focus, closes with Escape and returns focus', async ({ page }) => {
  await page.goto('./inbox');
  const add = page.getByRole('button', { name: 'Add task' });
  await add.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'New task' });
  await expect(dialog).toBeVisible();

  // A modal <dialog> makes the page inert: focus stays inside it, or leaves the page for the browser UI.
  const trapped = () =>
    dialog.evaluate((d) => d.contains(document.activeElement) || document.activeElement === document.body);
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press(key);
      expect(await trapped()).toBe(true);
    }
  }

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(add).toBeFocused();
});

test('completing a task keeps focus in the list, and Undo returns it to the restored row', async ({
  page,
}) => {
  await page.goto('./inbox');
  for (const title of ['First', 'Second', 'Third']) {
    await page.getByRole('button', { name: 'Add task' }).click();
    await page.getByRole('textbox', { name: 'Title' }).fill(title);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Add task' })).toBeFocused();
  }
  const open = page.getByRole('region', { name: 'To do' });
  await expect(open.getByRole('checkbox')).toHaveCount(3);

  await open.getByRole('checkbox', { name: 'Second' }).focus();
  await page.keyboard.press('Space');
  await expect(open.getByRole('checkbox', { name: 'Third' })).toBeFocused();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(open.getByRole('checkbox', { name: 'Second' })).toBeFocused();

  await open.getByRole('checkbox', { name: 'Third' }).focus();
  await page.keyboard.press('Space');
  await expect(open.getByRole('checkbox', { name: 'Second' })).toBeFocused();

  await open.getByRole('checkbox', { name: 'Second' }).click();
  await expect(open.getByRole('checkbox', { name: 'First' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: 'Inbox', level: 1 })).toBeFocused();
});
