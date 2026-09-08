import { audioNow } from '../audio/tone-setup';
import { playNote } from '../audio/synths';
import { NATURAL_NOTES, STRINGS, fretsFor, noteAt } from '../theory/fretboard';
import type { Drill, DrillIO, DrillResult } from './engine';

const MAX_FRET = 12;

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Screen-only (plan 3.4): the reason this drill belongs on the train is that you
 * cannot do it holding a guitar, because your eyes are on your hands.
 * Level 1 is the low E and A strings; level 2 opens up all six.
 */
export function fretboardDrill(cardId: string, level: number): Drill {
  const stringPool = level === 1 ? [0, 1] : [0, 1, 2, 3, 4, 5];

  return {
    cardId,
    type: 'fretboard',
    instructions: 'Fretboard recall. Tap the fret.',
    answers: null,

    async run(io: DrillIO): Promise<DrillResult> {
      const container = io.container;
      if (!container) {
        return { cardId, correct: false, detail: 'Fretboard needs the screen.' };
      }

      const stringIndex = pick(stringPool);
      const target = pick(NATURAL_NOTES);
      const answers = fretsFor(stringIndex, target, MAX_FRET);

      container.innerHTML = `
        <div class="drill-screen">
          <p class="drill-question">Where is <strong>${target}</strong> on the ${STRINGS[stringIndex].label} string?</p>
          <div class="fretboard" role="group" aria-label="Fretboard"></div>
          <p class="drill-hint">Frets 0 to ${MAX_FRET}. Open string counts.</p>
        </div>
      `;

      const board = container.querySelector<HTMLDivElement>('.fretboard')!;
      for (let fret = 0; fret <= MAX_FRET; fret++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'fret';
        cell.dataset.fret = String(fret);
        cell.textContent = String(fret);
        board.appendChild(cell);
      }

      const chosen = await new Promise<number | null>((resolve) => {
        const onClick = (event: Event) => {
          const button = (event.target as HTMLElement).closest<HTMLElement>('.fret');
          if (!button) return;
          board.removeEventListener('click', onClick);
          resolve(Number(button.dataset.fret));
        };
        board.addEventListener('click', onClick);
        io.signal.addEventListener('abort', () => {
          board.removeEventListener('click', onClick);
          resolve(null);
        }, { once: true });
      });

      if (chosen === null) {
        return { cardId, correct: false, detail: 'Stopped early.' };
      }

      const correct = answers.includes(chosen);

      // Hearing the fret you actually picked is the correction.
      const semitone = STRINGS[stringIndex].openSemitone + chosen;
      playNote(`${noteAt(stringIndex, chosen)}${Math.floor(semitone / 12)}`, '4n', audioNow() + 0.05);

      board.querySelectorAll<HTMLElement>('.fret').forEach((cell) => {
        const fret = Number(cell.dataset.fret);
        if (answers.includes(fret)) cell.classList.add('fret-correct');
        if (fret === chosen && !correct) cell.classList.add('fret-wrong');
      });

      return {
        cardId,
        correct,
        detail: correct
          ? `Correct — fret ${chosen}.`
          : `That was ${noteAt(stringIndex, chosen)}. ${target} is at fret ${answers.join(' and ')}.`,
      };
    },
  };
}
