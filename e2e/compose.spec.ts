import { expect, test, type Page } from '@playwright/test';
import { audioNotes, freshStart, openLesson, skipStep, tapCell, watchErrors } from './helpers';

/** Tap a bar, then the palette chip whose numeral is exactly `roman`. */
async function pickChord(page: Page, bar: number, roman: string) {
  await page.locator(`.bar-card[data-bar="${bar}"]`).click();
  const chip = page.locator('.chord-chip').filter({ has: page.locator('small', { hasText: new RegExp(`^${roman.replace(/[/]/g, '\\/')}$`) }) });
  await expect(chip).toHaveCount(1);
  await chip.click();
  await expect(page.locator(`.bar-card[data-bar="${bar}"] small`).last()).toHaveText(roman);
}

async function toCompose(page: Page, lesson: string, heading: string) {
  await openLesson(page, lesson);
  for (let i = 0; i < 4 && !(await page.getByRole('heading', { name: heading }).isVisible()); i++) await skipStep(page);
  await expect(page.getByRole('heading', { name: heading })).toBeVisible();
}

async function finishCompose(page: Page) {
  await expect(page.locator('.step.compose .checklist li:not(.ok)')).toHaveCount(0);
  await page.getByRole('button', { name: /Done: continue/ }).click();
}

for (const [lesson, heading, picks] of [
  ['The blues', 'Bluesy four', [[0, 'I7'], [1, 'IV7'], [3, 'V7']]],
  ['The strong V', 'Strong minor cadence', [[2, 'V']]],
  ['Secondary dominants', 'Point somewhere', [[1, 'V/V']]],
] as const) {
  test(`palette task by tapping: ${heading}`, async ({ page }) => {
    const errors = watchErrors(page);
    await freshStart(page);
    await toCompose(page, lesson, heading);
    for (const [bar, roman] of picks) await pickChord(page, bar, roman);
    await finishCompose(page);
    expect(errors).toEqual([]);
  });
}

test('the capstone carries your chorus from lesson to lesson', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);

  // u17-l2: chords, bass and a backbeat.
  await toCompose(page, 'Chorus: chords and groove', 'Chorus foundation');
  await pickChord(page, 1, 'IV');
  await pickChord(page, 2, 'vi');
  await pickChord(page, 3, 'V');
  await page.getByRole('tab', { name: 'Bass' }).click();
  await page.getByRole('button', { name: 'Roots', exact: true }).click();
  await page.getByRole('tab', { name: 'Drums' }).click();
  await page.locator('.drum-cell.lane-snare[data-step="2"]').click();
  await page.locator('.drum-cell.lane-snare[data-step="6"]').click();
  await finishCompose(page);
  await page.getByRole('button', { name: /Next: Chorus: the hook/ }).click();

  // u17-l3: the hook is written over *my* chords (C F Am G), not the lesson's default.
  await skipStep(page);
  await expect(page.getByRole('heading', { name: 'Chorus hook' })).toBeVisible();
  await expect(page.locator('.roll-chord b')).toHaveText(['C', 'F', 'Am', 'G']);
  for (const [step, degree] of [[1, 2], [4, 4], [17, 2], [20, 4], [24, 4]] as const) await tapCell(page, step, degree);
  await finishCompose(page);
  await page.getByRole('button', { name: /Next: Verse/ }).click();

  // u17-l4: a verse has been added in front of my chorus, which kept its chords and hook.
  await skipStep(page);
  await expect(page.getByRole('heading', { name: 'Write the verse' })).toBeVisible();
  await expect(page.locator('.ed-sections')).toContainText('Verse');
  await page.locator('.ed-sections .chip', { hasText: 'Chorus' }).click();
  await expect(page.locator('.roll-chord b')).toHaveText(['C', 'F', 'Am', 'G']);
  await expect(page.locator('.roll .cell.on')).toHaveCount(5);

  // Write a low verse and lighten its beat (it started with the chorus beat).
  await page.locator('.ed-sections .chip', { hasText: 'Verse' }).click();
  for (let i = 0; i < 8; i++) await tapCell(page, i * 2, i % 2);
  await page.getByRole('tab', { name: 'Drums' }).click();
  await page.locator('.drum-cell.lane-snare[data-step="6"]').click();
  await finishCompose(page);
  await page.getByRole('button', { name: /Next: Bridge and form/ }).click();

  // u17-l5: add a bridge and arrange V C V C B C with the Song tab.
  await skipStep(page);
  await expect(page.getByRole('heading', { name: 'Full form' })).toBeVisible();
  await expect(page.locator('.arr-item b')).toHaveText(['Verse', 'Chorus']);
  await page.getByRole('tab', { name: 'Song' }).click();
  const addOrder = (name: string) => page.locator('.add-order .chip', { hasText: new RegExp(`^\\+ ${name}$`) }).click();
  await addOrder('Verse');
  await addOrder('Chorus');
  await page.locator('.add-section .chip', { hasText: /^\+ Bridge$/ }).click();
  await addOrder('Chorus');
  await expect(page.locator('.arr-item b')).toHaveText(['Verse', 'Chorus', 'Verse', 'Chorus', 'Bridge', 'Chorus']);
  await finishCompose(page);
  await page.getByRole('button', { name: /Next: Finish your song/ }).click();

  // u17-l6: melody for the bridge; the chorus chords and hook are still mine.
  await skipStep(page);
  await expect(page.getByRole('heading', { name: 'Finished song' })).toBeVisible();
  await page.getByRole('tab', { name: 'Melody' }).click();
  await page.locator('.ed-sections .chip', { hasText: 'Chorus' }).click();
  await expect(page.locator('.roll-chord b')).toHaveText(['C', 'F', 'Am', 'G']);
  await expect(page.locator('.roll .cell.on')).toHaveCount(5);
  await tapCell(page, 28, 2); // one more chorus note: this lesson wants six per section
  await page.locator('.ed-sections .chip', { hasText: 'Bridge' }).click();
  for (let i = 0; i < 6; i++) await tapCell(page, i * 4, [3, 4, 5, 4, 3, 2][i]);
  await finishCompose(page);
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();

  // And it is in Studio as one finished song.
  await page.getByRole('button', { name: 'Back to lessons' }).click();
  await page.getByRole('button', { name: 'Studio' }).click();
  const row = page.locator('.song-row', { hasText: 'My song' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Verse, Chorus, Bridge');
  expect(errors).toEqual([]);
});

test('capstone work autosaves, even if you close the lesson before finishing', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  await toCompose(page, 'Chorus: the hook', 'Chorus hook');
  await tapCell(page, 0, 2);
  await tapCell(page, 2, 4);
  await expect(page.getByRole('button', { name: /Done: continue/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Close lesson' }).click();
  await page.waitForTimeout(500); // let the IndexedDB write land before the hard reload

  await page.reload();
  await openLesson(page, 'Chorus: the hook');
  for (let i = 0; i < 2 && !(await page.getByRole('heading', { name: 'Chorus hook' }).isVisible()); i++) await skipStep(page);
  await expect(page.locator('.roll .cell.on')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('a Song-tab lesson done by tapping: slow it down to a ballad', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  await toCompose(page, 'Tempo and feel', 'Make it a ballad');
  await page.getByRole('tab', { name: 'Song' }).click();
  await expect(page.locator('.bpm')).toHaveText('110 BPM');
  for (let i = 0; i < 6; i++) await page.locator('.form-panel .chip', { hasText: '−' }).click();
  await expect(page.locator('.bpm')).toHaveText('80 BPM');
  await page.getByRole('tab', { name: 'Drums' }).click();
  // Turn the rock beat into half time: snare only on 3.
  await page.locator('.drum-cell.lane-snare[data-step="2"]').click();
  await page.locator('.drum-cell.lane-snare[data-step="4"]').click();
  await page.locator('.drum-cell.lane-snare[data-step="6"]').click();
  for (const st of [2, 4, 6]) {
    const kick = page.locator(`.drum-cell.lane-kick[data-step="${st}"]`);
    if (await kick.evaluate((e) => e.classList.contains('on'))) await kick.click();
  }
  await finishCompose(page);
  expect(errors).toEqual([]);
});

test('compose naturally: keyboard + record in Studio, and it persists', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  await page.getByRole('button', { name: 'Studio' }).click();
  await page.getByRole('button', { name: '+ New song' }).click();
  await expect(page.locator('.roll .cell.on')).toHaveCount(0);

  await page.getByRole('button', { name: 'Keyboard' }).click();
  await expect(page.locator('.keys .key')).toHaveCount(10);
  const before = await audioNotes(page);
  await page.getByRole('button', { name: /Record/ }).click();
  await expect(page.locator('.keys-hint')).toContainText('Recording');
  for (let i = 0; i < 6; i++) {
    await page.locator('.keys .key.fits').first().dispatchEvent('pointerdown');
    await page.waitForTimeout(300);
  }
  await expect.poll(() => page.locator('.roll .cell.on').count()).toBeGreaterThanOrEqual(3);
  expect(await audioNotes(page)).toBeGreaterThan(before);
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  const recorded = await page.locator('.roll .cell.on').count();

  await expect(page.getByText('Saved', { exact: true })).toBeVisible({ timeout: 5_000 });
  await page.waitForTimeout(600);
  await page.reload();
  await page.getByRole('button', { name: 'Studio' }).click();
  await page.locator('.song-row').first().click();
  await expect(page.locator('.roll .cell.on')).toHaveCount(recorded);
  expect(errors).toEqual([]);
});

test('the feedback line never changes height, so the grid never jumps under a finger', async ({ page }) => {
  await freshStart(page);
  await page.getByRole('button', { name: 'Studio' }).click();
  await page.getByRole('button', { name: '+ New song' }).click();
  const feedback = page.locator('.ed-feedback');
  const heights = new Set<number>();
  const gridTop = new Set<number>();
  const measure = async () => {
    heights.add(Math.round((await feedback.boundingBox())!.height));
    gridTop.add(Math.round(await page.locator('.roll-scroll').evaluate((e) => e.getBoundingClientRect().top + window.scrollY)));
  };
  await measure();
  await tapCell(page, 0, 0); // "C over Am: the 3rd…" (one/two lines)
  await measure();
  await tapCell(page, 0, 0); // "Removed C." (one line)
  await measure();
  await tapCell(page, 2, 6); // tension message (two lines)
  await measure();
  expect([...heights]).toHaveLength(1);
  expect([...gridTop]).toHaveLength(1);
  // Long chord messages still fit in the same box.
  await page.getByRole('tab', { name: 'Chords' }).click();
  await page.locator('.bar-card[data-bar="1"]').click();
  await page.locator('.chord-chip').filter({ has: page.locator('small', { hasText: /^V\/vi$/ }) }).click();
  heights.add(Math.round((await feedback.boundingBox())!.height));
  expect([...heights]).toHaveLength(1);
});
