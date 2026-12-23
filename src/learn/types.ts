import type { Song } from '../song/model';
import type { SongSpec } from '../song/notation';
import type { Rendered } from '../song/render';
import type { QuizId } from './quizzes';
import type { RuleRef } from './rules';

export type Rng = () => number;

export type Question = {
  prompt: string;
  clip: Rendered;
  options: string[];
  answer: number;
  /** Shown after answering, right or wrong: the lesson is in the explanation. */
  explain: string;
};

export type Layer = 'melody' | 'chords' | 'bass' | 'drums' | 'form';

export type ConceptStep = {
  kind: 'concept';
  title: string;
  body: string[];
  examples?: { label: string; spec: SongSpec }[];
};

export type QuizStep = {
  kind: 'quiz';
  title: string;
  quiz: QuizId;
  params?: Record<string, unknown>;
  rounds: number;
  pass: number;
};

export type ComposeStep = {
  kind: 'compose';
  title: string;
  brief: string;
  layers: Layer[];
  start: SongSpec;
  rules: RuleRef[];
  solution: SongSpec;
  /** Offer to keep the result in My Songs. */
  save?: boolean;
  /** Show the pop rhythm tools (16th grid, clap and open hat, fills, chord rhythm, push, swing). */
  rhythmTools?: boolean;
  /**
   * Build on a song an earlier step saved (the capstone song): start from it if it exists,
   * reshaped by `from`, and save the finished result back under `id` on Continue.
   */
  carry?: { id: string; title: string; from?: (saved: Song) => Song };
};

export type JamStep = {
  kind: 'jam';
  title: string;
  brief: string;
  spec: SongSpec;
  notes: number;
  chordToneRatio: number;
};

export type Step = ConceptStep | QuizStep | ComposeStep | JamStep;

export type Lesson = { id: string; title: string; summary: string; steps: Step[] };

export type Unit = { id: string; title: string; blurb: string; lessons: Lesson[] };

/** Seeded PRNG so tests can replay any question. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
