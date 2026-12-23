import { expect, test } from '@playwright/test';
import { audioNotes, openLesson, watchErrors } from './helpers';

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#app')).not.toBeEmpty();
  await expect(page.locator('#app button').first()).toBeVisible();
});

test('offline: the newest lessons open and play, and a song made offline is still there after a reload', async ({
  page,
  context,
}) => {
  const errors = watchErrors(page);
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  // Every request from here on must be answered by the cache.
  await context.setOffline(true);
  const network: string[] = [];
  page.on('requestfailed', (r) => network.push(r.url()));
  await page.reload();
  await expect(page.getByText(/of 131 lessons/)).toBeVisible();

  // The last lesson of the course, from the pop units, plays sound.
  await openLesson(page, 'Pop song shapes');
  const playBtn = page.locator('.step button', { hasText: /▶|Play/ }).first();
  const before = await audioNotes(page);
  await playBtn.click();
  await expect.poll(() => audioNotes(page), { timeout: 10_000 }).toBeGreaterThan(before);
  await playBtn.click();

  // A new Studio song with a trap beat, saved with no network.
  await page.goto('./');
  await page.getByRole('button', { name: 'Studio' }).click();
  await page.getByRole('button', { name: '+ New song' }).click();
  await page.getByRole('tab', { name: 'Drums' }).click();
  await page.getByRole('button', { name: 'Trap', exact: true }).click();
  // Switch away from the app right after the edit, sooner than the autosave delay (400 ms).
  // Leaving must save on its own; if it didn't, the reload below would lose the beat.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(150);
  await page.reload();
  await page.getByRole('button', { name: 'Studio' }).click();
  await expect(page.locator('.song-row').first()).toBeVisible();
  await page.locator('.song-row').first().click();
  await page.getByRole('tab', { name: 'Drums' }).click();
  await expect(page.locator('.drum-cell.on.lane-hat.hat-roll').first()).toBeVisible();

  expect(network).toEqual([]);
  expect(errors).toEqual([]);
});
