import { expect, test } from '@playwright/test';

test('quick add files a task by #project, @label and !priority', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // A project to file into.
  await page.goto('./browse');
  await page.getByRole('button', { name: 'Add project' }).click();
  const sheet = page.getByRole('dialog', { name: 'New project' });
  await sheet.getByRole('textbox', { name: 'Name' }).fill('Home');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toBeHidden();

  await page.getByRole('link', { name: 'Inbox' }).click();
  const line = page.getByRole('textbox', { name: 'Quick add a task' });

  // Chips appear as you type; an unknown project is flagged and can be corrected.
  await line.fill('Call mum #Hom @phone !1');
  await expect(page.getByRole('button', { name: '@phone (new)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'P1' })).toBeVisible();
  await page.getByRole('button', { name: 'No project "Hom"' }).click();
  await page.getByRole('group', { name: 'Change project' }).getByRole('button', { name: 'Home' }).click();
  await expect(line).toHaveValue('Call mum #Home @phone !1');

  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText('Added to Home')).toBeVisible();
  await expect(line).toHaveValue('');

  // A plain line lands in the Inbox.
  await line.fill('Buy milk');
  await line.press('Enter');
  await expect(
    page.getByRole('region', { name: 'To do' }).getByRole('button', { name: 'Buy milk' }),
  ).toBeVisible();

  // The first task is in the project, with its label and priority.
  await page.getByRole('link', { name: 'Browse' }).click();
  await page.getByRole('link', { name: /Home/ }).click();
  await expect(page.getByRole('button', { name: 'Call mum' })).toBeVisible();
  await expect(page.getByText('phone')).toBeVisible();

  expect(errors).toEqual([]);
});
