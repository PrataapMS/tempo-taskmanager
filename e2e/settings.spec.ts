import { expect, test } from '@playwright/test';

// The no-flash check blocks the app script, which page.route cannot do once a service worker
// serves it.
test.use({ serviceWorkers: 'block' });

test('a theme change persists across reload and applies before the app script runs', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('./browse');
  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();

  await page.getByRole('radio', { name: 'Light' }).check();
  await page.getByRole('radio', { name: 'Coral' }).check();
  await page.getByRole('slider', { name: 'Text size' }).fill('120');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-mode', 'light');
  await expect(html).toHaveAttribute('data-accent', 'coral');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#F6F7FB');

  // Without the app script only public/boot.js can apply the theme: no flash of the default.
  await page.route(/\/assets\/index-[\w-]+\.js$/, (route) => route.abort());
  await page.reload();
  await expect(html).toHaveAttribute('data-mode', 'light');
  await expect(html).toHaveAttribute('data-accent', 'coral');
  expect(await html.evaluate((el) => getComputedStyle(el).fontSize)).toBe('19.2px');
  expect(await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(246, 247, 251)',
  );

  // With the app back, the settings table is the source of truth and Settings shows the choice.
  await page.unrouteAll();
  errors.length = 0;
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Coral' })).toBeChecked();
  await expect(page.getByRole('slider', { name: 'Text size' })).toHaveValue('120');
  expect(errors).toEqual([]);
});

test('Settings shows whether storage is persistent', async ({ page }) => {
  await page.goto('./settings');
  await expect(page.getByRole('heading', { level: 2, name: 'Backup and data' })).toBeVisible();
  await expect(page.getByText(/^(On|Off)\./)).toBeVisible();
});

test('About links to the third-party licence notice', async ({ page, request }) => {
  await page.goto('./settings');
  const href = await page.getByRole('link', { name: 'Open-source licences' }).getAttribute('href');
  const notice = await (await request.get(href!)).text();
  expect(notice).toMatch(/^Third-party software in Tempo/);
  expect(notice).toContain('preact@');
  expect(notice).toContain('Licence: MIT');
});
