import { expect, test, type Page } from '@playwright/test';

interface Seed {
  title: string;
  /** Days from today. */
  dueIn?: number;
  priority?: number;
}

// Due dates cannot be set from the UI until iteration 2, so tests write tasks straight into IndexedDB.
async function seed(page: Page, tasks: Seed[]) {
  await page.evaluate(async (rows) => {
    const local = (days: number) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('tempo');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const tx = db.transaction('tasks', 'readwrite');
    rows.forEach((row, i) =>
      tx.objectStore('tasks').put({
        id: `seed-${i}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        rev: 1,
        title: row.title,
        projectId: null,
        labelIds: [],
        priority: row.priority ?? 4,
        status: 'open',
        order: `a${String(i).padStart(3, '0')}`,
        reminders: [],
        ...(row.dueIn === undefined ? {} : { due: { date: local(row.dueIn) } }),
      }),
    );
    await new Promise((resolve) => (tx.oncomplete = resolve));
    db.close();
  }, tasks);
  await page.reload();
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}

test('Today lists overdue and due tasks and celebrates when it is clear', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./today');
  await expect(page.getByRole('region', { name: 'Nothing due' })).toBeVisible();
  await seed(page, [
    { title: 'Renew licence', dueIn: -2 },
    { title: 'Water plants', dueIn: 0, priority: 1 },
    { title: 'Book flights', dueIn: 3 },
  ]);

  await expect(page.getByRole('region', { name: 'Overdue' }).getByText('Renew licence')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Due today' }).getByText('Water plants')).toBeVisible();
  await expect(page.getByText('Book flights')).toHaveCount(0);
  const ring = page.getByRole('progressbar', { name: "Today's progress" });
  await expect(ring).toHaveAttribute('aria-valuetext', '0 of 2 done');

  await page.getByRole('checkbox', { name: 'Water plants' }).check();
  await page.getByRole('checkbox', { name: 'Renew licence' }).check();
  await expect(page.getByRole('region', { name: "Today's clear" })).toBeVisible();
  await expect(ring).toHaveAttribute('aria-valuetext', '2 of 2 done');
  await expect(page.getByText('1-day streak')).toBeVisible();

  // Upcoming has the rest, under the week strip.
  await page.getByRole('link', { name: 'Upcoming' }).click();
  const week = page.getByRole('navigation', { name: 'This week' });
  await expect(week.getByRole('button')).toHaveCount(7);
  await week.getByRole('button', { name: /, 1 task$/ }).click();
  await expect(page.getByText('Book flights')).toBeInViewport();

  expect(errors).toEqual([]);
});

test('the app reopens on the last tab at the same scroll position', async ({ page, context }) => {
  await page.goto('./inbox');
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox' })).toBeVisible();
  await seed(
    page,
    Array.from({ length: 40 }, (_, i) => ({ title: `Task ${i}` })),
  );
  await expect(page.getByText('Task 39')).toBeAttached();
  await page.getByText('Task 30').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => window.scrollY > 200);
  const scrolled = await page.evaluate(() => window.scrollY);
  await page.waitForFunction(
    (y) =>
      (JSON.parse(localStorage.getItem('tempo.place') ?? '{}') as { scroll?: Record<string, number> })
        .scroll?.['/inbox'] === y,
    scrolled,
  );
  await page.close();

  const again = await context.newPage();
  await again.goto('./');
  await expect(again).toHaveURL(/\/inbox$/);
  await expect(again.getByText('Task 30')).toBeInViewport();
  await again.waitForFunction((y) => Math.abs(window.scrollY - y) < 2, scrolled);
});
