import type { Lesson, Step, Unit } from './types';

/**
 * Honest-ish time model, per step:
 *   concept  1.5 min to read + 0.5 min per example to listen
 *   quiz     25 s per round (listen, maybe replay, answer, read the explanation)
 *   compose  4 min to get oriented + 1.5 min per rule to satisfy
 *   jam      3 min + 6 s per required note
 */
export function stepMinutes(step: Step): number {
  switch (step.kind) {
    case 'concept':
      return 1.5 + 0.5 * (step.examples?.length ?? 0);
    case 'quiz':
      return (step.rounds * 25) / 60;
    case 'compose':
      return 4 + 1.5 * step.rules.length;
    case 'jam':
      return 3 + step.notes / 10;
  }
}

export const lessonMinutes = (lesson: Lesson) => lesson.steps.reduce((a, s) => a + stepMinutes(s), 0);
export const unitMinutes = (unit: Unit) => unit.lessons.reduce((a, l) => a + lessonMinutes(l), 0);
export const courseMinutes = (units: Unit[]) => units.reduce((a, u) => a + unitMinutes(u), 0);
