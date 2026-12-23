import type { SongSpec } from '../../song/notation';
import { loop } from '../../song/notation';
import type { QuizId } from '../quizzes';
import type { RuleRef } from '../rules';
import type { ComposeStep, ConceptStep, JamStep, Layer, Lesson, QuizStep, Step, Unit } from '../types';

export { loop };

export function concept(title: string, body: string[], examples: [string, SongSpec][] = []): ConceptStep {
  return { kind: 'concept', title, body, examples: examples.map(([label, spec]) => ({ label, spec })) };
}

/** Passing is 70%: enough to show the ear has it, without demanding perfection. */
export function quiz(title: string, id: QuizId, rounds = 10, params?: Record<string, unknown>): QuizStep {
  return { kind: 'quiz', title, quiz: id, rounds, pass: Math.ceil(rounds * 0.7), params };
}

export function compose(o: {
  title: string;
  brief: string;
  layers: Layer[];
  start: SongSpec;
  rules: RuleRef[];
  solution: SongSpec;
  save?: boolean;
  carry?: ComposeStep['carry'];
  rhythmTools?: boolean;
}): ComposeStep {
  return { kind: 'compose', ...o };
}

export function jam(title: string, brief: string, spec: SongSpec, notes = 16, chordToneRatio = 0.6): JamStep {
  return { kind: 'jam', title, brief, spec, notes, chordToneRatio };
}

export function lesson(id: string, title: string, summary: string, ...steps: Step[]): Lesson {
  return { id, title, summary, steps };
}

export function unit(id: string, title: string, blurb: string, lessons: Lesson[]): Unit {
  return { id, title, blurb, lessons };
}

export const NO_DRUMS = { kick: '........', snare: '........', hat: '........' };
export const drums = (kick: string, snare: string, hat: string) => ({ kick, snare, hat });
