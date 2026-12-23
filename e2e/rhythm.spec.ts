import { expect, test, type Page } from '@playwright/test';
import { audioNotes, freshStart, openLesson, skipStep, tapCell, watchErrors } from './helpers';

const drum = (page: Page, kind: string, step: number) => page.locator(`.drum-cell[data-kind="${kind}"][data-step="${step}"]`);

async function toCompose(page: Page, lesson: string, heading: string) {
  await openLesson(page, lesson);
  for (let i = 0; i < 4 && !(await page.getByRole('heading', { name: heading }).isVisible()); i++) await skipStep(page);
  await expect(page.getByRole('heading', { name: heading })).toBeVisible();
}

async function finishCompose(page: Page) {
  await expect(page.locator('.step.compose .checklist li:not(.ok)')).toHaveCount(0);
  await page.getByRole('button', { name: /Done: continue/ }).click();
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to lessons' }).click();
}

const section = (page: Page, name: string) => page.locator('.ed-sections .chip', { hasText: new RegExp(`^${name}$`) }).click();
const length = (page: Page, label: string) => page.locator('.roll-tools .chip', { hasText: label }).click();

test('"My pop song" grows across the pop units, all by tapping, and ends up in Studio', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await freshStart(page);

  // Pop grooves: the chorus beat and tempo.
  await toCompose(page, 'Your chorus groove', 'Chorus groove');
  await expect(page.getByRole('button', { name: '16ths', exact: true })).toHaveClass(/active/);
  await drum(page, 'clap', 2).click();
  await drum(page, 'clap', 6).click();
  await drum(page, 'kick', 0).click();
  await drum(page, 'kick', 3.5).click();
  await drum(page, 'hat', 5.5).click();
  await drum(page, 'hat', 5.5).click();
  await expect(drum(page, 'hat', 5.5)).toHaveClass(/hat-roll/);
  await page.getByRole('tab', { name: 'Song' }).click();
  await page.getByRole('button', { name: '+', exact: true }).click();
  await page.getByRole('button', { name: '+', exact: true }).click();
  await expect(page.locator('.bpm')).toHaveText('100 BPM');
  await finishCompose(page);

  // Hook rhythm: a sixteenth hook over that beat.
  await toCompose(page, 'Your chorus hook', 'Chorus hook');
  await expect(page.locator('.roll-chord b')).toHaveText(['C', 'G', 'Am', 'F']);
  await length(page, '¼ beat');
  for (const step of [0.5, 1, 1.5]) await tapCell(page, step, 4);
  await tapCell(page, 2.5, 2);
  await length(page, '1 beat');
  await tapCell(page, 7, 1); // pushed over the bar line into G
  await tapCell(page, 24, 0);
  await finishCompose(page);

  // In the pocket: chord rhythm, push, bass on the kick. The hook is still there.
  await toCompose(page, 'Your chorus pocket', 'Chorus pocket');
  await page.getByRole('tab', { name: 'Melody' }).click();
  await expect(page.locator('.roll .cell.on')).toHaveCount(6);
  await page.getByRole('tab', { name: 'Chords' }).click();
  await page.getByRole('button', { name: '3-3-2' }).click();
  await page.getByRole('button', { name: 'Push: off' }).click();
  await expect(page.getByRole('button', { name: 'Push: on' })).toBeVisible();
  await page.getByRole('tab', { name: 'Bass' }).click();
  await page.getByRole('button', { name: 'Lock to kick' }).click();
  await finishCompose(page);

  // Pop song: a half-time verse that talks.
  await toCompose(page, 'Your verse', 'Write the verse');
  await section(page, 'Verse');
  await page.getByRole('tab', { name: 'Drums' }).click();
  await drum(page, 'clap', 2).click();
  await drum(page, 'clap', 6).click();
  await drum(page, 'clap', 4).click();
  await page.getByRole('tab', { name: 'Melody' }).click();
  await length(page, '¼ beat');
  for (let i = 0; i < 10; i++) await tapCell(page, i * 0.5, i % 2 ? 2 : 0);
  await finishCompose(page);

  // The pre-chorus ramp.
  await toCompose(page, 'Your pre-chorus', 'Pre-chorus lift');
  await section(page, 'Pre-chorus');
  for (const [step, degree] of [[0, 3], [4, 4], [8, 3], [12, 4]] as const) await tapCell(page, step, degree);
  await page.getByRole('tab', { name: 'Drums' }).click();
  for (const step of [1, 3, 5, 7]) await drum(page, 'hat', step).click();
  await page.getByRole('button', { name: 'Snare roll' }).click();
  await finishCompose(page);

  // The whole form.
  await toCompose(page, 'Finish your pop song', 'Full pop song');
  await page.getByRole('tab', { name: 'Song' }).click();
  for (const name of ['Verse', 'Pre-chorus', 'Chorus']) await page.locator('.add-order .chip', { hasText: new RegExp(`^\\+ ${name}$`) }).click();
  await expect(page.locator('.arr-item b')).toHaveText(['Verse', 'Pre-chorus', 'Chorus', 'Verse', 'Pre-chorus', 'Chorus']);
  await finishCompose(page);

  // In Studio, after a reload, with everything the lessons added.
  await page.reload();
  await page.getByRole('button', { name: 'Studio' }).click();
  const row = page.locator('.song-row', { hasText: 'My pop song' });
  await expect(row).toContainText('100 BPM');
  await expect(row).toContainText('Verse, Pre-chorus, Chorus');
  await row.click();
  await section(page, 'Chorus');
  await expect(page.locator('.roll .cell.on')).toHaveCount(6);
  await page.getByRole('tab', { name: 'Chords' }).click();
  await expect(page.getByRole('button', { name: '3-3-2' })).toHaveClass(/active/);
  await expect(page.getByRole('button', { name: 'Push: on' })).toBeVisible();
  await page.getByRole('tab', { name: 'Drums' }).click();
  await expect(drum(page, 'hat', 5.5)).toHaveClass(/hat-roll/);

  const before = await audioNotes(page);
  await page.getByRole('button', { name: /Play song/ }).click();
  await expect.poll(() => audioNotes(page), { timeout: 10_000 }).toBeGreaterThan(before + 20);
  await page.getByRole('button', { name: /Stop/ }).first().click();

  await page.getByRole('button', { name: 'Song menu' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export MIDI/ }).click()]);
  const fs = await import('node:fs');
  const bytes = [...fs.readFileSync((await download.path())!)];
  expect(bytes.slice(0, 4)).toEqual([0x4d, 0x54, 0x68, 0x64]);
  // Drum channel note-ons for the clap (39) are in the file.
  expect(bytes.some((b, i) => b === 0x99 && bytes[i + 1] === 39)).toBe(true);
  expect(errors).toEqual([]);
});

test('Studio rhythm tools: a trap beat, pushed off-beat chords, shuffle, and it all persists', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  await page.getByRole('button', { name: 'Studio' }).click();
  await page.getByRole('button', { name: '+ New song' }).click();

  await page.getByRole('tab', { name: 'Drums' }).click();
  await page.getByRole('button', { name: 'Trap', exact: true }).click();
  await expect(page.getByRole('button', { name: '16ths', exact: true })).toHaveClass(/active/);
  await expect(page.locator('.drum-cell.hat-roll')).toHaveCount(1);
  // A 16th section can't drop back to eighths without losing hits.
  await page.getByRole('button', { name: '8ths', exact: true }).click();
  await expect(page.locator('.ed-feedback')).toContainText('stays on the 16th grid');

  await page.getByRole('tab', { name: 'Chords' }).click();
  await page.getByRole('button', { name: 'Offbeats' }).click();
  await page.getByRole('button', { name: 'Push: off' }).click();
  await page.getByRole('tab', { name: 'Song' }).click();
  await page.getByRole('button', { name: 'Shuffle' }).click();

  const before = await audioNotes(page);
  await page.getByRole('button', { name: /Play Verse/ }).click();
  await expect.poll(() => audioNotes(page), { timeout: 10_000 }).toBeGreaterThan(before + 20);
  await page.getByRole('button', { name: 'Stop' }).first().click();

  await page.waitForTimeout(600);
  await page.reload();
  await page.getByRole('button', { name: 'Studio' }).click();
  await page.locator('.song-row').first().click();
  await page.getByRole('tab', { name: 'Song' }).click();
  await expect(page.getByRole('button', { name: 'Shuffle' })).toHaveClass(/active/);
  await page.getByRole('tab', { name: 'Chords' }).click();
  await expect(page.getByRole('button', { name: 'Offbeats' })).toHaveClass(/active/);
  await expect(page.getByRole('button', { name: 'Push: on' })).toBeVisible();
  await page.getByRole('tab', { name: 'Drums' }).click();
  await expect(page.locator('.drum-cell.hat-roll')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('finger drumming: record pad taps into the beat while the loop plays', async ({ page }) => {
  const errors = watchErrors(page);
  await freshStart(page);
  await page.getByRole('button', { name: 'Studio' }).click();
  await page.getByRole('button', { name: '+ New song' }).click();
  await page.getByRole('tab', { name: 'Drums' }).click();
  await expect(page.locator('.drum-cell.on.lane-clap')).toHaveCount(0);
  await page.getByRole('button', { name: /Record/ }).click();
  await expect(page.locator('.pads-wrap')).toContainText('Recording');
  const clap = page.locator('.drum-pad', { hasText: 'Clap' });
  for (let i = 0; i < 6; i++) {
    await clap.dispatchEvent('pointerdown');
    await page.waitForTimeout(170);
  }
  await page.getByRole('button', { name: 'Stop' }).first().click();
  await expect.poll(() => page.locator('.drum-cell.on.lane-clap').count()).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
