import { expect, test } from '@playwright/test';
import { audioNotes, freshStart, openLesson, passQuiz, tapCell, watchErrors } from './helpers';

test('first lesson end to end through the real UI, then progress survives a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);

  const hero = page.locator('.hero');
  await expect(hero).toContainText('Start here');
  await expect(hero).toContainText('The pulse');
  await hero.click();

  // Concept: play an example, which must actually schedule notes.
  await expect(page.getByRole('heading', { name: 'Every song has a pulse' })).toBeVisible();
  const before = await audioNotes(page);
  await page.getByRole('button', { name: /Slow: 72 BPM/ }).click();
  await expect.poll(() => audioNotes(page), { timeout: 10_000 }).toBeGreaterThan(before);
  await page.getByRole('button', { name: /Slow: 72 BPM/ }).click(); // stop
  await page.getByRole('button', { name: 'Continue', exact: true }).click();

  // Ear quiz.
  await expect(page.getByRole('heading', { name: 'Which is faster?' })).toBeVisible();
  await passQuiz(page);

  // Compose: program a kick on every beat by tapping the drum grid.
  await expect(page.getByRole('heading', { name: 'Program a pulse' })).toBeVisible();
  const done = page.locator('.step.compose .continue');
  await expect(done).toBeDisabled();
  for (const step of [0, 2, 4, 6]) await page.locator(`.drum-cell.lane-kick[data-step="${step}"]`).click();
  await expect(page.locator('.checklist li.ok')).toHaveCount(1);
  await expect(done).toBeEnabled();
  await done.click();

  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to lessons' }).click();

  await page.reload();
  await expect(page.getByText(/^1 of 131 lessons/)).toBeVisible();
  await expect(hero).toContainText('Continue');
  await expect(hero).toContainText('Bars and the');
  await expect(page.locator('.lesson-row.done')).toHaveCount(1);

  expect(errors).toEqual([]);
});

test('a lesson resumes where you left it', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  await page.locator('.hero').click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Which is faster?' })).toBeVisible();

  await page.reload();
  await expect(page.locator('.hero')).toContainText('Continue');
  await page.locator('.hero').click();
  await expect(page.getByRole('heading', { name: 'Which is faster?' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('writing a melody: tapping the grid ticks off goals', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  // Jump to the end of unit 1 through the lesson list.
  await page.getByRole('button', { name: /Syncopation/ }).click();
  await page.evaluate(() => (window as unknown as { __e2eNext: () => void }).__e2eNext()); // concept
  await passQuiz(page);
  await passQuiz(page);

  await expect(page.getByRole('heading', { name: 'Write a syncopated line' })).toBeVisible();
  // Notes on the "&"s, each one beat long, so each is held across the next beat.
  for (const [step, degree] of [[1, 0], [3, 2], [5, 4], [7, 2], [9, 3]] as const) {
    await tapCell(page, step, degree);
  }
  await expect(page.locator('.ed-feedback')).toContainText(/F over F/);
  await expect(page.locator('.checklist li.ok')).toHaveCount(2);

  // Removing a note un-ticks the count goal.
  await tapCell(page, 9, 3);
  await expect(page.locator('.checklist li.ok')).toHaveCount(1);
  await tapCell(page, 11, 5);
  await expect(page.locator('.checklist li.ok')).toHaveCount(2);

  await page.getByRole('button', { name: 'Save to My Songs' }).click();
  await expect(page.getByText('Saved. Find it in Studio.')).toBeVisible();
  await page.getByRole('button', { name: /Done: continue/ }).click();
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Next: Higher or lower/ })).toBeVisible();

  // The saved melody is in Studio.
  await page.getByRole('button', { name: 'Back to lessons' }).click();
  await page.getByRole('button', { name: 'Studio' }).click();
  await expect(page.locator('.song-row')).toContainText('Write a syncopated line');
  expect(errors).toEqual([]);
});

test('choosing chords from the palette', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  await page.locator('summary', { has: page.locator('b', { hasText: /^Chords$/ }) }).click();
  await page.getByRole('button', { name: /The chords in a key/ }).click();
  await page.evaluate(() => (window as unknown as { __e2eNext: () => void }).__e2eNext());
  await passQuiz(page);

  await expect(page.getByRole('heading', { name: 'Your first progression' })).toBeVisible();
  const chips = page.locator('.palette-group').first().locator('.chord-chip');
  for (const [bar, roman] of [[1, 'vi'], [2, 'IV'], [3, 'V']] as const) {
    await page.locator(`.bar-card[data-bar="${bar}"]`).click();
    await chips.filter({ has: page.locator('small', { hasText: new RegExp(`^${roman}$`) }) }).click();
  }
  await expect(page.locator('.bar-card')).toHaveText([/Bar 1C\s*I/, /Bar 2Am\s*vi/, /Bar 3F\s*IV/, /Bar 4G\s*V/]);
  await expect(page.locator('.checklist li.ok')).toHaveCount(3);
  await page.getByRole('button', { name: /Done: continue/ }).click();
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('every one of the 131 lessons renders every step without errors', async ({ page }) => {
  test.setTimeout(300_000);
  const errors = watchErrors(page);
  await freshStart(page);
  const total = await page.locator('.lesson-row').count();
  expect(total).toBe(131);
  let steps = 0;
  for (let i = 0; i < total; i++) {
    const row = page.locator('.lesson-row').nth(i);
    // Units are <details>; open the one holding this row.
    await row.evaluate((el) => ((el.closest('details') as HTMLDetailsElement).open = true));
    await row.click();
    for (;;) {
      await expect(page.locator('.lesson-body h2').first()).toBeVisible();
      const title = await page.locator('.lesson-body h2').first().textContent();
      if (title === 'Lesson complete') break;
      steps++;
      await page.evaluate(() => (window as unknown as { __e2eNext: () => void }).__e2eNext());
    }
    await page.getByRole('button', { name: 'Back to lessons' }).click();
  }
  console.log(`walked ${steps} steps across ${total} lessons`);
  await expect(page.getByText(/^131 of 131 lessons/)).toBeVisible();
  await expect(page.locator('.hero')).toContainText('Course complete');
  expect(errors).toEqual([]);
});

test('jamming: tapping green keys along with the loop meets the goal', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  await openLesson(page, 'Tension is good');
  await page.evaluate(() => (window as unknown as { __e2eNext: () => void }).__e2eNext());
  await page.evaluate(() => (window as unknown as { __e2eNext: () => void }).__e2eNext());
  await expect(page.getByRole('heading', { name: 'Play over the loop' })).toBeVisible();

  const done = page.locator('.step.jam .continue');
  // Taps before the loop starts don't count.
  await page.locator('.keys.big .key.fits').first().click();
  await expect(page.locator('.jam-stats')).toContainText('0 of 16');

  await page.getByRole('button', { name: 'Start the loop' }).click();
  await expect(page.locator('.jam-now')).toContainText('Now playing');
  for (let i = 0; i < 60 && (await done.isDisabled()); i++) {
    await page.locator('.keys.big .key.fits').first().click();
    await page.waitForTimeout(120);
  }
  await expect(done).toBeEnabled();
  await expect(page.locator('.jam-stats')).toContainText('100% green');
  await page.getByRole('button', { name: 'Stop' }).click();
  await done.click();
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
  expect(errors).toEqual([]);
});
