import type { Lesson, Unit } from '../types';
import { u01 } from './u01-beat';
import { u02, u03, u04, u05 } from './u02-u05';
import { u06, u07, u08, u09, u10 } from './u06-u10';
import { u11, u12, u13, u14, u15, u16, u17 } from './u11-u17';

export const COURSE: Unit[] = [u01, u02, u03, u04, u05, u06, u07, u08, u09, u10, u11, u12, u13, u14, u15, u16, u17];

export const ALL_LESSONS: { unit: Unit; lesson: Lesson; index: number }[] = COURSE.flatMap((unit) =>
  unit.lessons.map((lesson) => ({ unit, lesson })),
).map((entry, index) => ({ ...entry, index }));

export function findLesson(id: string) {
  return ALL_LESSONS.find((e) => e.lesson.id === id);
}
