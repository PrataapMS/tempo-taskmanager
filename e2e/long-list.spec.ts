import { expect, test, type Page } from '@playwright/test';

const COUNT = 500;
const name = (n: number) => `Task ${String(n).padStart(3, '0')}`;

// Spec §12: lists are virtualised above 300 rows. Tasks are written straight into IndexedDB.
async function seedInbox(page: Page) {
  await page.evaluate(async (count) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('tempo');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const tx = db.transaction('tasks', 'readwrite');
    for (let i = 1; i <= count; i++) {
      tx.objectStore('tasks').put({
        id: `seed-${i}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        rev: 1,
        title: `Task ${String(i).padStart(3, '0')}`,
        projectId: null,
        labelIds: [],
        priority: 4,
        status: 'open',
        order: `a${String(i).padStart(4, '0')}`,
        reminders: [],
      });
    }
    await new Promise((resolve) => (tx.oncomplete = resolve));
    db.close();
  }, COUNT);
  await page.reload();
}

test('a 500-task Inbox mounts a window of rows and scrolls to the last task', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto('./inbox');
  await expect(page.getByRole('region', { name: 'Inbox zero' })).toBeVisible();
  await seedInbox(page);

  const rows = page.getByRole('region', { name: 'To do' }).getByRole('listitem');
  await expect(page.getByRole('checkbox', { name: name(1) })).toBeVisible();
  expect(await rows.count()).toBeLessThan(100);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.getByRole('checkbox', { name: name(COUNT) })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: name(1) })).toHaveCount(0);
  expect(await rows.count()).toBeLessThan(100);

  // The saved scroll position (spec §10) brings the end of the list back after a reload.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem('tempo.place') ?? '{}').scroll?.['/inbox'];
        return saved > 1000 && saved === Math.round(window.scrollY);
      }),
    )
    .toBe(true);
  await page.reload();
  await expect(page.getByRole('checkbox', { name: name(COUNT) })).toBeVisible();

  // Completing a task from the virtualised list still works.
  await page.getByRole('checkbox', { name: name(COUNT) }).check();
  await expect(page.getByRole('region', { name: 'Completed' }).getByText(name(COUNT))).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByRole('checkbox', { name: name(1) })).toBeVisible();
  expect(errors).toEqual([]);
});
