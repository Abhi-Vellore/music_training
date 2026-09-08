import type { DrillCard, DrillType } from './types';

/** Sessions-to-wait before a card is due again, indexed by bucket (1-5). */
const REVIEW_INTERVALS: Record<DrillCard['bucket'], number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8,
  5: 16,
};

export function newCard(id: string, type: DrillType, currentSession: number): DrillCard {
  return { id, type, bucket: 1, dueAtSession: currentSession + REVIEW_INTERVALS[1] };
}

export function isDue(card: DrillCard, currentSession: number): boolean {
  return card.dueAtSession <= currentSession;
}

/** Correct answer promotes the card up to five buckets and pushes the next review out. */
export function promote(card: DrillCard, currentSession: number): DrillCard {
  const bucket = (Math.min(5, card.bucket + 1) as DrillCard['bucket']);
  return { ...card, bucket, dueAtSession: currentSession + REVIEW_INTERVALS[bucket] };
}

/** Wrong answer resets the card to bucket 1. */
export function demote(card: DrillCard, currentSession: number): DrillCard {
  return { ...card, bucket: 1, dueAtSession: currentSession + REVIEW_INTERVALS[1] };
}

export function dueCards(cards: DrillCard[], currentSession: number): DrillCard[] {
  return cards.filter((c) => isDue(c, currentSession));
}
