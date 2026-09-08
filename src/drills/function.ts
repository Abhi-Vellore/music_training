import { audioNow } from '../audio/tone-setup';
import { playChord } from '../audio/synths';
import { romanNumeral, triadNoteNames } from '../theory/chords';
import type { Mode } from '../theory/scales';
import type { Drill, DrillIO, DrillResult } from './engine';
import { wait } from './engine';
import { awaitBinaryAnswer } from './binary';

const CHORD_SECONDS = 1.6;

/** Progressions that land home, and ones deliberately left hanging. */
const RESOLVING = [
  [0, 5, 3, 0],
  [0, 3, 4, 0],
  [0, 5, 1, 0],
];
const UNRESOLVED = [
  [0, 3, 0, 4],
  [0, 5, 3, 4],
  [0, 1, 5, 4],
];

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function playProgression(degrees: number[], key: string, mode: Mode): number {
  const start = audioNow() + 0.15;
  degrees.forEach((degree, index) => {
    playChord(
      triadNoteNames(degree, key, mode, 3),
      '2n',
      start + index * CHORD_SECONDS,
    );
  });
  return degrees.length * CHORD_SECONDS;
}

export function functionDrill(cardId: string, level: number): Drill {
  const key = 'C';
  const mode: Mode = 'major';

  const instructions = level === 1
    ? 'Chord function. Four chords in C major. Answer resolved, or unresolved.'
    : 'Chord function. Four chords in C major. Answer yes if the third chord was the six minor.';

  return {
    cardId,
    type: 'function',
    instructions,
    answers: level === 1
      ? ['Resolved', 'Unresolved']
      : ['Third was vi', 'Third was not vi'],

    async run(io: DrillIO): Promise<DrillResult> {
      io.setTapMode('binary');

      await io.speak(instructions);
      if (io.signal.aborted) return { cardId, correct: false, detail: 'Stopped early.' };
      await wait(500, io.signal);

      const resolves = Math.random() < 0.5;
      const degrees = resolves ? pick(RESOLVING) : pick(UNRESOLVED);
      const seconds = playProgression(degrees, key, mode);
      await wait(seconds * 1000 + 400, io.signal);

      const numerals = degrees.map((d) => romanNumeral(d, mode)).join(' ');

      if (level === 1) {
        await io.speak('Resolved, or unresolved?');
        const answer = await awaitBinaryAnswer(io);
        if (answer === null) {
          return { cardId, correct: false, detail: `No answer. It was ${numerals}.` };
        }
        const saidResolved = answer === 'primary';
        const correct = saidResolved === resolves;
        return {
          cardId,
          correct,
          detail: `${correct ? 'Correct' : 'Wrong'} — ${numerals}. ` +
            `${resolves ? 'It landed on the one.' : 'It was left on the five.'}`,
        };
      }

      const thirdWasVi = degrees[2] === 5;
      await io.speak('Was the third chord the six minor? Yes, or no?');
      const answer = await awaitBinaryAnswer(io);
      if (answer === null) {
        return { cardId, correct: false, detail: `No answer. It was ${numerals}.` };
      }
      const saidYes = answer === 'primary';
      const correct = saidYes === thirdWasVi;
      return {
        cardId,
        correct,
        detail: `${correct ? 'Correct' : 'Wrong'} — ${numerals}. ` +
          `The third chord was the ${romanNumeral(degrees[2], mode)}.`,
      };
    },
  };
}
