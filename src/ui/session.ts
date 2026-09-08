import { InputHub } from '../input/hub';
import { bindMediaSession } from '../input/media-session';
import { bindTapTarget, type TapMode } from '../input/tap';
import { buildDrill } from '../drills';
import {
  TRAIN_DRILL_TYPES,
  WALK_DRILL_TYPES,
  selectSessionCards,
  wait,
  type Drill,
  type DrillIO,
  type DrillResult,
} from '../drills/engine';
import { applyCardResult, endSession, loadSchedule, saveSchedule } from '../storage/schedule';
import { startAudio } from '../audio/tone-setup';
import { stopTransport } from '../audio/transport';
import { cancelSpeech, speak } from './shell';

export type SessionMode = 'walk' | 'train';

export type SessionHandle = {
  stop: () => void;
  finished: Promise<DrillResult[]>;
};

/** How long a train-mode correction stays on screen before the next drill. */
const RESULT_HOLD_MS = 1800;

const SESSION_LENGTH: Record<SessionMode, number> = {
  walk: 6,
  train: 8,
};

/**
 * Runs one commute's worth of drills. Walk mode drives everything through
 * speech and the two logical inputs; train mode adds the screen.
 */
export function runSession(options: {
  mode: SessionMode;
  /** Where screen drills render, and the tap surface in both modes. */
  surface: HTMLElement;
  drillHost: HTMLElement;
  onProgress?: (index: number, total: number, result: DrillResult | null) => void;
  /** Lets train mode label its two buttons with what they mean for this drill. */
  onDrillStart?: (drill: Drill) => void;
}): SessionHandle {
  const { mode, surface, drillHost, onProgress, onDrillStart } = options;

  const hub = new InputHub();
  const controller = new AbortController();
  const state = loadSchedule();

  const cards = selectSessionCards(
    state.cards,
    state.session,
    mode === 'walk' ? WALK_DRILL_TYPES : TRAIN_DRILL_TYPES,
    SESSION_LENGTH[mode],
  );

  const media = mode === 'walk' ? bindMediaSession(hub) : { available: false, dispose() {} };

  // Train mode always has two labelled buttons, so left/right is unambiguous and
  // the double-tap heuristic is never needed. Only the eyes-free single surface
  // of walk mode has to infer "the 1" from a double tap.
  let tapMode: TapMode = mode === 'train' ? 'binary' : 'rhythm';
  let unbindTap = bindTapTarget(surface, hub, tapMode);
  const setTapMode = (next: TapMode) => {
    if (mode === 'train' || next === tapMode) return;
    tapMode = next;
    unbindTap();
    unbindTap = bindTapTarget(surface, hub, tapMode);
  };

  const io: DrillIO = {
    onPrimary: (fn) => hub.onPrimary(fn),
    onSecondary: (fn) => hub.onSecondary(fn),
    speak: mode === 'walk' ? speak : async () => {},
    container: mode === 'train' ? drillHost : null,
    setTapMode,
    signal: controller.signal,
  };

  const cleanup = () => {
    unbindTap();
    media.dispose();
    hub.clear();
    cancelSpeech();
    stopTransport();
  };

  const finished = (async (): Promise<DrillResult[]> => {
    await startAudio();

    const results: DrillResult[] = [];

    if (mode === 'walk') {
      await speak(
        media.available
          ? 'Walk session. Headphone next is your beat tap. Previous marks the one.'
          : 'Walk session. Tap the screen for the beat. Double tap marks the one.',
      );
    }

    let working = state;

    for (const [index, card] of cards.entries()) {
      if (controller.signal.aborted) break;
      onProgress?.(index, cards.length, null);

      const drill = buildDrill(card);
      onDrillStart?.(drill);
      const result = await drill.run(io);

      // A drill cut short by leaving the train is not a wrong answer.
      if (controller.signal.aborted) break;

      results.push(result);
      // Flushed per drill, at the same session number, so an interrupted
      // commute keeps everything answered up to that point.
      working = applyCardResult(working, result);
      saveSchedule(working);

      onProgress?.(index, cards.length, result);

      if (mode === 'walk') {
        await speak(result.detail);
      } else {
        // Hold the correction on screen. Without this the next drill's
        // instructions overwrite it — and the fretboard's right/wrong
        // highlighting would never be visible at all.
        await wait(RESULT_HOLD_MS, controller.signal);
      }
    }

    if (results.length > 0) {
      saveSchedule(endSession(working));
    }

    const correct = results.filter((r) => r.correct).length;
    if (mode === 'walk' && results.length > 0) {
      await speak(`Session done. ${correct} of ${results.length} clean.`);
    }

    cleanup();
    return results;
  })();

  return {
    stop: () => {
      controller.abort();
      cleanup();
    },
    finished,
  };
}
