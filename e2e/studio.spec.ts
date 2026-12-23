import { expect, test } from '@playwright/test';
import { audioNotes, freshStart, tapCell, watchErrors } from './helpers';

test('write a song in Studio, reload, it is still there, and export MIDI', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  await page.getByRole('button', { name: 'Studio' }).click();
  await page.getByRole('button', { name: '+ New song' }).click();
  await expect(page.locator('.ed-sections')).toContainText('Verse');

  // Melody: four notes in the verse.
  for (const [step, degree] of [[0, 0], [2, 2], [4, 4], [8, 5]] as const) {
    await tapCell(page, step, degree);
  }
  await expect(page.locator('.roll .cell.on')).toHaveCount(4);

  // Chords: make bar 1 of the verse a IV.
  await page.getByRole('tab', { name: 'Chords' }).click();
  await page.locator('.bar-card[data-bar="0"]').click();
  await page.locator('.palette-group').first().locator('.chord-chip', { hasText: /^FIV$/ }).click();
  await expect(page.locator('.bar-card[data-bar="0"]')).toContainText('F');

  // Bass and drums.
  await page.getByRole('tab', { name: 'Bass' }).click();
  await page.getByRole('button', { name: 'Walking' }).click();
  await page.getByRole('tab', { name: 'Drums' }).click();
  await page.locator('.drum-cell.lane-snare[data-step="3"]').click();

  // Form: add a bridge, rename the song.
  await page.getByRole('tab', { name: 'Song' }).click();
  await page.getByRole('button', { name: '+ Bridge' }).click();
  await expect(page.locator('.ed-sections')).toContainText('Bridge');
  const title = page.getByLabel('Title');
  await title.fill('Commute song');
  await title.blur();

  // Playback schedules real notes.
  const before = await audioNotes(page);
  await page.getByRole('button', { name: /Play song/ }).click();
  await expect.poll(() => audioNotes(page), { timeout: 10_000 }).toBeGreaterThan(before);
  await page.getByRole('button', { name: /Stop/ }).first().click();

  // Autosave, then reload and reopen.
  await expect(page.getByText('Saved', { exact: true })).toBeVisible({ timeout: 5_000 });
  await page.waitForTimeout(600);
  await page.reload();
  await page.getByRole('button', { name: 'Studio' }).click();
  const row = page.locator('.song-row', { hasText: 'Commute song' });
  await expect(row).toContainText('Verse, Chorus, Bridge');
  await row.click();
  await expect(page.locator('.roll .cell.on')).toHaveCount(4);
  await page.getByRole('tab', { name: 'Chords' }).click();
  await expect(page.locator('.bar-card[data-bar="0"]')).toContainText('IV');
  await page.getByRole('tab', { name: 'Bass' }).click();
  await expect(page.getByRole('button', { name: 'Walking' })).toHaveClass(/active/);

  // Export MIDI.
  await page.getByRole('button', { name: 'Song menu' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export MIDI/ }).click()]);
  expect(download.suggestedFilename()).toMatch(/Commute song\.mid$/);
  const path = await download.path();
  const fs = await import('node:fs');
  const bytes = fs.readFileSync(path!);
  expect(bytes.subarray(0, 4).toString('latin1')).toBe('MThd');
  expect(bytes.length).toBeGreaterThan(200);

  expect(errors).toEqual([]);
});

test('Practice unlocks after a lesson and records answers', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  await page.getByRole('button', { name: 'Practice' }).click();
  await expect(page.getByText(/unlock as you finish lessons/)).toBeVisible();

  await page.evaluate(() => {
    localStorage.setItem('music-progress-v1', JSON.stringify({ completed: ['u01-l1', 'u01-l2'], step: {}, last: null, buckets: {}, practiced: 0 }));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Practice' }).click();
  await page.getByRole('button', { name: /Mixed/ }).first().click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.locator('.option[data-correct]').click();
  await expect(page.locator('.explain.good')).toBeVisible();
  const practiced = await page.evaluate(() => JSON.parse(localStorage.getItem('music-progress-v1')!).practiced);
  expect(practiced).toBe(1);
  expect(errors).toEqual([]);
});
