import type { DrillCard, DrillType } from './types';
import { CARD_CATALOGUE, cardId } from '../drills/engine';

/** Sessions-to-wait before a card is due again, indexed by bucket (1-5). */
const REVIEW_INTERVALS: Record<DrillCard['bucket'], number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8,
  5: 16,
};

const STORAGE_KEY = 'commute-music:schedule';

export type ScheduleState = {
  session: number;
  cards: DrillCard[];
};

export function newCard(id: string, type: DrillType, currentSession: number): DrillCard {
  return { id, type, bucket: 1, dueAtSession: currentSession + REVIEW_INTERVALS[1] };
}

export function isDue(card: DrillCard, currentSession: number): boolean {
  return card.dueAtSession <= currentSession;
}

/** Correct answer promotes the card up to five buckets and pushes the next review out. */
export function promote(card: DrillCard, currentSession: number): DrillCard {
  const bucket = Math.min(5, card.bucket + 1) as DrillCard['bucket'];
  return { ...card, bucket, dueAtSession: currentSession + REVIEW_INTERVALS[bucket] };
}

/** Wrong answer resets the card to bucket 1. */
export function demote(card: DrillCard, currentSession: number): DrillCard {
  return { ...card, bucket: 1, dueAtSession: currentSession + REVIEW_INTERVALS[1] };
}

export function dueCards(cards: DrillCard[], currentSession: number): DrillCard[] {
  return cards.filter((c) => isDue(c, currentSession));
}

function seedCards(session: number): DrillCard[] {
  return CARD_CATALOGUE.map(({ type, level }) =>
    newCard(cardId(type, level), type, session - 1),
  );
}

export function loadSchedule(): ScheduleState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ScheduleState;
      if (Array.isArray(parsed.cards) && typeof parsed.session === 'number') {
        // Backfill any cards added to the catalogue since this state was written.
        const known = new Set(parsed.cards.map((c) => c.id));
        const added = seedCards(parsed.session).filter((c) => !known.has(c.id));
        return { session: parsed.session, cards: [...parsed.cards, ...added] };
      }
    }
  } catch {
    // Corrupt or unavailable storage falls through to a fresh schedule.
  }
  return { session: 1, cards: seedCards(1) };
}

export function saveSchedule(state: ScheduleState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Losing scheduling state is survivable; losing the session is not.
  }
}

/**
 * Applies one result without advancing the session counter, so state can be
 * flushed after every drill. A commute gets interrupted; progress shouldn't
 * depend on reaching the end of the queue.
 */
export function applyCardResult(
  state: ScheduleState,
  result: { cardId: string; correct: boolean },
): ScheduleState {
  const card = state.cards.find((c) => c.id === result.cardId);
  if (!card) return state;

  const updated = result.correct
    ? promote(card, state.session)
    : demote(card, state.session);

  return {
    session: state.session,
    cards: state.cards.map((c) => (c.id === updated.id ? updated : c)),
  };
}

/** Closes the session out. Only this advances the counter Leitner intervals count in. */
export function endSession(state: ScheduleState): ScheduleState {
  return { session: state.session + 1, cards: state.cards };
}

/** Applies a whole session's results and advances the counter. */
export function applyResults(
  state: ScheduleState,
  results: Array<{ cardId: string; correct: boolean }>,
): ScheduleState {
  return endSession(results.reduce(applyCardResult, state));
}
