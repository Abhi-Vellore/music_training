import { describe, expect, it } from 'vitest';
import { applyCardResult, applyResults, demote, endSession, newCard, promote } from './schedule';
import { selectSessionCards } from '../drills/engine';
import type { DrillCard } from './types';

describe('Leitner buckets', () => {
  it('promotes on correct and pushes the review further out', () => {
    const card = newCard('interval:1', 'interval', 0);
    const promoted = promote(card, 5);
    expect(promoted.bucket).toBe(2);
    expect(promoted.dueAtSession).toBe(7); // 5 + 2 sessions
  });

  it('caps at bucket 5 with a 16-session interval', () => {
    let card: DrillCard = { id: 'x', type: 'interval', bucket: 5, dueAtSession: 0 };
    card = promote(card, 10);
    expect(card.bucket).toBe(5);
    expect(card.dueAtSession).toBe(26);
  });

  it('sends a wrong answer straight back to bucket 1', () => {
    const card: DrillCard = { id: 'x', type: 'interval', bucket: 4, dueAtSession: 0 };
    const demoted = demote(card, 10);
    expect(demoted.bucket).toBe(1);
    expect(demoted.dueAtSession).toBe(11);
  });
});

describe('applyResults', () => {
  it('advances the session counter once, not once per card', () => {
    const state = {
      session: 3,
      cards: [newCard('a', 'interval', 0), newCard('b', 'phrase', 0)],
    };
    const next = applyResults(state, [
      { cardId: 'a', correct: true },
      { cardId: 'b', correct: false },
    ]);
    expect(next.session).toBe(4);
    expect(next.cards.find((c) => c.id === 'a')!.bucket).toBe(2);
    expect(next.cards.find((c) => c.id === 'b')!.bucket).toBe(1);
  });

  it('ignores results for cards it does not know', () => {
    const state = { session: 1, cards: [newCard('a', 'interval', 0)] };
    expect(() => applyResults(state, [{ cardId: 'ghost', correct: true }])).not.toThrow();
  });
});

describe('applyCardResult', () => {
  it('records the answer without advancing the session', () => {
    const state = { session: 3, cards: [newCard('a', 'interval', 0)] };
    const next = applyCardResult(state, { cardId: 'a', correct: true });
    expect(next.session).toBe(3);
    expect(next.cards[0].bucket).toBe(2);
  });

  it('keeps every card scheduled off the same session number mid-session', () => {
    // Two drills answered in one session must not compound the interval.
    let state = { session: 5, cards: [newCard('a', 'interval', 0), newCard('b', 'phrase', 0)] };
    state = applyCardResult(state, { cardId: 'a', correct: true });
    state = applyCardResult(state, { cardId: 'b', correct: true });
    expect(state.cards.every((c) => c.dueAtSession === 7)).toBe(true);
    expect(endSession(state).session).toBe(6);
  });

  it('leaves state untouched for an unknown card', () => {
    const state = { session: 1, cards: [newCard('a', 'interval', 0)] };
    expect(applyCardResult(state, { cardId: 'ghost', correct: true })).toEqual(state);
  });
});

describe('selectSessionCards', () => {
  const cards: DrillCard[] = [
    { id: 'phrase:1', type: 'phrase', bucket: 1, dueAtSession: 1 },
    { id: 'interval:1', type: 'interval', bucket: 3, dueAtSession: 1 },
    { id: 'fretboard:1', type: 'fretboard', bucket: 1, dueAtSession: 1 },
  ];

  it('excludes screen-only drills from a walk session', () => {
    const picked = selectSessionCards(cards, 5, ['phrase', 'interval', 'function'], 10);
    expect(picked.map((c) => c.id)).not.toContain('fretboard:1');
  });

  it('puts the weakest cards first', () => {
    const picked = selectSessionCards(cards, 5, ['phrase', 'interval'], 10);
    expect(picked[0].id).toBe('phrase:1');
  });

  it('never returns an empty session when nothing is due', () => {
    const notDue = cards.map((c) => ({ ...c, dueAtSession: 99 }));
    expect(selectSessionCards(notDue, 1, ['phrase', 'interval'], 10).length).toBeGreaterThan(0);
  });

  it('respects the session length cap', () => {
    expect(selectSessionCards(cards, 5, ['phrase', 'interval', 'fretboard'], 2)).toHaveLength(2);
  });
});
