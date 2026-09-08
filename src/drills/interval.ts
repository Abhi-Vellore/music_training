import { audioNow } from '../audio/tone-setup';
import { playNote } from '../audio/synths';
import { intervalName } from '../theory/intervals';
import { noteName } from '../theory/scales';
import type { Drill, DrillIO, DrillResult } from './engine';
import { wait } from './engine';
import { awaitBinaryAnswer } from './binary';

/**
 * Answers are binary by design (plan 3.2): "bigger or smaller than a fifth?",
 * never "name the interval". Each level narrows the gap being judged.
 */
const LEVEL_POOLS: Record<number, number[]> = {
  1: [0, 12, 7, 5], // unison, octave, fifth, fourth — gross distinctions
  2: [3, 4, 5, 8, 9], // thirds and fourths against sixths
  3: [3, 4, 6, 8, 10, 11], // thirds, tritone, sevenths — fine distinctions
};

const ROOT_CHOICES = [0, 2, 4, 5, 7]; // C D E F G, so the root moves around

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function intervalDrill(cardId: string, level: number): Drill {
  const pool = LEVEL_POOLS[level] ?? LEVEL_POOLS[1];

  return {
    cardId,
    type: 'interval',
    instructions:
      'Interval recognition. Two notes. Answer bigger than a fifth, or smaller than a fifth.',
    answers: ['Bigger than a 5th', 'Smaller than a 5th'],

    async run(io: DrillIO): Promise<DrillResult> {
      io.setTapMode('binary');

      // A fifth itself has no "bigger or smaller" answer, so it never gets asked.
      let semitones = pick(pool);
      while (semitones === 7) semitones = pick(pool);

      const root = pick(ROOT_CHOICES);
      const low = `${noteName(root)}4`;
      const high = `${noteName(root + semitones)}${4 + Math.floor((root + semitones) / 12)}`;

      await io.speak(this.instructions);
      if (io.signal.aborted) return { cardId, correct: false, detail: 'Stopped early.' };
      await wait(500, io.signal);

      const now = audioNow();
      playNote(low, '4n', now + 0.1);
      playNote(high, '4n', now + 0.85);

      await wait(1800, io.signal);
      await io.speak('Bigger, or smaller?');

      const answer = await awaitBinaryAnswer(io);
      const isBigger = semitones > 7;

      if (answer === null) {
        return {
          cardId,
          correct: false,
          detail: `No answer. It was a ${intervalName(semitones)}.`,
        };
      }

      const saidBigger = answer === 'primary';
      const correct = saidBigger === isBigger;

      return {
        cardId,
        correct,
        detail: `${correct ? 'Correct' : 'Wrong'} — that was a ${intervalName(semitones)}.`,
      };
    },
  };
}
