import type { DrillCard, DrillType } from '../storage/types';
import type { Unsubscribe } from '../input/hub';

export type DrillIO = {
  onPrimary: (fn: () => void) => Unsubscribe;
  onSecondary: (fn: () => void) => Unsubscribe;
  /** Eyes-free feedback. No-op when the screen is the interface. */
  speak: (text: string) => Promise<void>;
  /** Present only in train mode; screen drills require it. */
  container: HTMLElement | null;
  /** Set the tap fallback's interpretation for the drill about to run. */
  setTapMode: (mode: 'rhythm' | 'binary') => void;
  signal: AbortSignal;
};

export type DrillResult = {
  cardId: string;
  correct: boolean;
  /** One short line, spoken in walk mode and shown in train mode. */
  detail: string;
};

export interface Drill {
  cardId: string;
  type: DrillType;
  /** Spoken before the drill starts, so walk mode never needs the screen. */
  instructions: string;
  /**
   * What the two inputs mean for this drill, as [primary, secondary].
   * Train mode labels its buttons with these; walk mode speaks them.
   * `null` for drills answered by tapping the drill's own screen.
   */
  answers: [string, string] | null;
  run(io: DrillIO): Promise<DrillResult>;
}

export type DrillFactory = (cardId: string, level: number) => Drill;

/** Which drills can run with no screen. Fretboard is inherently visual. */
export const WALK_DRILL_TYPES: DrillType[] = ['phrase', 'interval', 'function'];
export const TRAIN_DRILL_TYPES: DrillType[] = ['phrase', 'interval', 'function', 'fretboard'];

/** Card ids are `type:level`, so a card is a drill type at a difficulty. */
export function cardId(type: DrillType, level: number): string {
  return `${type}:${level}`;
}

export function parseCardId(id: string): { type: DrillType; level: number } {
  const [type, level] = id.split(':');
  return { type: type as DrillType, level: Number(level) };
}

/** The full catalogue. Progressions come from plan section 3. */
export const CARD_CATALOGUE: Array<{ type: DrillType; level: number }> = [
  { type: 'phrase', level: 1 },
  { type: 'phrase', level: 2 },
  { type: 'phrase', level: 3 },
  { type: 'interval', level: 1 },
  { type: 'interval', level: 2 },
  { type: 'interval', level: 3 },
  { type: 'function', level: 1 },
  { type: 'function', level: 2 },
  { type: 'fretboard', level: 1 },
  { type: 'fretboard', level: 2 },
];

/**
 * Picks the session's cards: everything due, lowest bucket first. If nothing is
 * due we still return work — an empty session is a wasted commute.
 */
export function selectSessionCards(
  cards: DrillCard[],
  currentSession: number,
  allowedTypes: DrillType[],
  limit: number,
): DrillCard[] {
  const eligible = cards.filter((c) => allowedTypes.includes(c.type));
  const due = eligible.filter((c) => c.dueAtSession <= currentSession);
  const pool = due.length > 0 ? due : eligible;

  return [...pool]
    .sort((a, b) => a.bucket - b.bucket || a.dueAtSession - b.dueAtSession)
    .slice(0, limit);
}

export function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const id = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(id);
      resolve();
    }, { once: true });
  });
}
