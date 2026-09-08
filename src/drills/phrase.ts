import { audioNow } from '../audio/tone-setup';
import { playChord, playHat, playKick } from '../audio/synths';
import { setBpm, startTransport, stopTransport, transport } from '../audio/transport';
import { triadNoteNames } from '../theory/chords';
import type { Mode } from '../theory/scales';
import type { Drill, DrillIO, DrillResult } from './engine';
import { wait } from './engine';

const BEATS_PER_BAR = 4;
const BARS_PER_PHRASE = 4;
const BEATS_PER_PHRASE = BEATS_PER_BAR * BARS_PER_PHRASE;
const PHRASES = 3;

/** A tap counts as hitting a beat if it lands inside this window. */
const MATCH_WINDOW = 0.3;
/** Mean deviation at or under this reads as genuinely locked in. */
const TIGHT_ENOUGH = 0.13;

type Expected = { time: number; beat: number; isPhraseStart: boolean };
type Tap = { time: number; secondary: boolean };

/** I - vi - IV - V. Returning to I is what makes the phrase boundary audible. */
const PROGRESSION = [0, 5, 3, 4];

function grooveFor(level: number) {
  return {
    // Level 3 strips the drums entirely: only harmony marks the phrase.
    drums: level < 3,
    // Level 1 accents the 1 of the phrase; higher levels do not hand it to you.
    accentPhraseStart: level === 1,
    // Level 2 pushes the kick off the downbeat so the pulse must be inferred.
    syncopated: level >= 2,
  };
}

export function phraseDrill(cardId: string, level: number): Drill {
  const bpm = level === 1 ? 92 : 100;
  const key = 'A';
  const mode: Mode = 'minor';

  return {
    cardId,
    type: 'phrase',
    // Deliberately says nothing about *how* to answer: walk mode announces the
    // headphone or tap mapping once per session, and train mode labels buttons.
    instructions: 'Phrase counting. Mark every beat, and the one of each four bar phrase.',
    answers: ['Beat', 'The 1'],

    async run(io: DrillIO): Promise<DrillResult> {
      const groove = grooveFor(level);
      const expected: Expected[] = [];
      const taps: Tap[] = [];

      io.setTapMode('rhythm');
      setBpm(bpm);

      await io.speak(this.instructions);
      if (io.signal.aborted) return aborted(cardId);
      await wait(700, io.signal);

      const offPrimary = io.onPrimary(() => taps.push({ time: audioNow(), secondary: false }));
      const offSecondary = io.onSecondary(() => taps.push({ time: audioNow(), secondary: true }));

      const totalBeats = BEATS_PER_PHRASE * PHRASES;

      await new Promise<void>((resolve) => {
        let beat = 0;
        const t = transport();

        const onAbort = () => resolve();
        io.signal.addEventListener('abort', onAbort, { once: true });

        const eventId = t.scheduleRepeat((time: number) => {
          if (beat >= totalBeats) {
            // One extra tick so the final beat is allowed to ring out.
            t.clear(eventId);
            resolve();
            return;
          }

          const beatInBar = beat % BEATS_PER_BAR;
          const beatInPhrase = beat % BEATS_PER_PHRASE;
          const isPhraseStart = beatInPhrase === 0;
          expected.push({ time, beat, isPhraseStart });

          if (beatInBar === 0) {
            const bar = Math.floor(beatInPhrase / BEATS_PER_BAR);
            const degree = PROGRESSION[bar];
            playChord(triadNoteNames(degree, key, mode, 3), '2n', time);
          }

          if (groove.drums) {
            if (groove.syncopated) {
              // Kick on 1 and the "and" of 3 — the downbeat is stated, not hammered.
              if (beatInBar === 0) playKick(time, false);
              if (beatInBar === 2) playKick(time + (30 / bpm), false);
            } else if (beatInBar === 0) {
              playKick(time, groove.accentPhraseStart && isPhraseStart);
            }
            playHat(time);
          }

          beat++;
        }, '4n');

        startTransport();
      });

      offPrimary();
      offSecondary();
      stopTransport();

      return score(cardId, expected, taps);
    },
  };
}

function aborted(cardId: string): DrillResult {
  return { cardId, correct: false, detail: 'Stopped early.' };
}

export function score(cardId: string, expected: Expected[], taps: Tap[]): DrillResult {
  if (expected.length === 0) return aborted(cardId);

  if (taps.length === 0) {
    return { cardId, correct: false, detail: 'No taps registered.' };
  }

  const deviations: number[] = [];
  let strayTaps = 0;

  for (const tap of taps) {
    let nearest: Expected | null = null;
    let nearestDistance = Infinity;
    for (const beat of expected) {
      const distance = Math.abs(tap.time - beat.time);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = beat;
      }
    }
    if (nearest && nearestDistance <= MATCH_WINDOW) {
      if (!tap.secondary) deviations.push(nearestDistance);
    } else {
      strayTaps++;
    }
  }

  const phraseStarts = expected.filter((e) => e.isPhraseStart);
  const secondaryTaps = taps.filter((t) => t.secondary);

  let phraseHits = 0;
  for (const start of phraseStarts) {
    if (secondaryTaps.some((t) => Math.abs(t.time - start.time) <= MATCH_WINDOW)) {
      phraseHits++;
    }
  }

  const falsePhraseMarks = secondaryTaps.filter(
    (t) => !phraseStarts.some((s) => Math.abs(t.time - s.time) <= MATCH_WINDOW),
  ).length;

  const meanDeviation = deviations.length
    ? deviations.reduce((a, b) => a + b, 0) / deviations.length
    : Infinity;
  const phraseAccuracy = phraseStarts.length ? phraseHits / phraseStarts.length : 0;

  const correct =
    meanDeviation <= TIGHT_ENOUGH && phraseAccuracy >= 0.75 && falsePhraseMarks <= 1;

  const ms = Number.isFinite(meanDeviation) ? Math.round(meanDeviation * 1000) : null;
  const detail = ms === null
    ? `No beat taps. Phrase marks ${phraseHits} of ${phraseStarts.length}.`
    : `${ms} ms average. Phrase ones ${phraseHits} of ${phraseStarts.length}.` +
      (strayTaps > 0 ? ` ${strayTaps} off-grid.` : '');

  return { cardId, correct, detail };
}
