import { expect, type Page } from '@playwright/test';

/** Collects uncaught errors and console errors so every test can assert there were none. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('audio trigger skipped')) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/** Fresh app with test hooks on (correct quiz answers are tagged, steps can be skipped). */
export async function freshStart(page: Page) {
  await page.goto('./');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('e2e', '1');
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Learn to write music' })).toBeVisible();
}

export async function audioNotes(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __audioStats?: { notes: number } }).__audioStats?.notes ?? 0);
}

/** Answers every question of a quiz step correctly and continues. */
export async function passQuiz(page: Page) {
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  for (;;) {
    await page.locator('.option[data-correct]').click();
    await expect(page.locator('.explain.good')).toBeVisible();
    const next = page.getByRole('button', { name: /^(Next|See results)$/ });
    const label = await next.textContent();
    await next.click();
    if (label === 'See results') break;
  }
  await expect(page.getByRole('heading', { name: 'Nice ear.' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
}

/** Taps a melody-grid cell the way a person would: swipe it into view, then tap. */
export async function tapCell(page: Page, step: number, degree: number) {
  const cell = page.locator(`.roll .cell[data-step="${step}"][data-degree="${degree}"]`);
  await cell.evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'center' }));
  await cell.click();
}

/** Opens a lesson from the Learn list, expanding its unit first. */
export async function openLesson(page: Page, title: string | RegExp) {
  const row = page.locator('.lesson-row', { hasText: title }).first();
  await row.evaluate((el) => ((el.closest('details') as HTMLDetailsElement).open = true));
  await row.click();
}

export async function skipStep(page: Page) {
  await page.evaluate(() => (window as unknown as { __e2eNext: () => void }).__e2eNext());
}
