import type { QuizId } from '../learn/quizzes';

export type Progress = {
  completed: string[];
  /** Furthest step reached in each lesson, so leaving mid-lesson resumes there. */
  step: Record<string, number>;
  last?: string;
  /** Leitner bucket (1–5) per quiz type, for Practice. */
  buckets: Partial<Record<QuizId, number>>;
  practiced: number;
};

const KEY = 'music-progress-v1';
const empty = (): Progress => ({ completed: [], step: {}, buckets: {}, practiced: 0 });

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Storage full or blocked: progress just won't persist.
  }
}

export function update(fn: (p: Progress) => void): Progress {
  const p = loadProgress();
  fn(p);
  saveProgress(p);
  return p;
}

export function markStep(lessonId: string, step: number): void {
  update((p) => {
    p.step[lessonId] = Math.max(p.step[lessonId] ?? 0, step);
    p.last = lessonId;
  });
}

export function markComplete(lessonId: string): void {
  update((p) => {
    if (!p.completed.includes(lessonId)) p.completed.push(lessonId);
    p.last = lessonId;
  });
}
