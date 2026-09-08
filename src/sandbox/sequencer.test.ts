import { describe, expect, it } from 'vitest';
import { STEPS, generateSketch } from './sequencer';
import { constraintForDate } from './constraint';
import { applyMutation } from './mutations';

const constraint = constraintForDate(new Date('2026-09-07T00:00:00Z'));

describe('generateSketch', () => {
  it('never opens on a blank grid', () => {
    const sketch = generateSketch(constraint, 'test');
    expect(sketch.melody.filter((d) => d !== null).length).toBeGreaterThan(0);
    expect(sketch.chords.length).toBe(4);
  });

  it('produces exactly 16 steps', () => {
    expect(generateSketch(constraint, 'test').melody).toHaveLength(STEPS);
  });

  it('honours the constraint note budget', () => {
    const sketch = generateSketch(constraint, 'test');
    const distinct = new Set(sketch.melody.filter((d): d is number => d !== null));
    expect(distinct.size).toBeLessThanOrEqual(constraint.noteCount);
  });

  it('is deterministic for a given constraint', () => {
    const a = generateSketch(constraint, 'a');
    const b = generateSketch(constraint, 'b');
    expect(a.melody).toEqual(b.melody);
    expect(a.chords).toEqual(b.chords);
  });
});

describe('constraintForDate', () => {
  it('gives the same constraint for the same day', () => {
    const a = constraintForDate(new Date('2026-09-07T06:00:00Z'));
    const b = constraintForDate(new Date('2026-09-07T22:00:00Z'));
    expect(a.label).toBe(b.label);
  });
});

describe('mutations', () => {
  const sketch = generateSketch(constraint, 'test');

  it('keeps the step count stable', () => {
    for (const name of [
      'transpose +1 scale degree',
      'invert melody',
      'rotate pattern',
      'halve note density',
      'double note density',
    ]) {
      expect(applyMutation(sketch, name).melody).toHaveLength(STEPS);
    }
  });

  it('transposing twice by opposite amounts is a round trip', () => {
    const up = applyMutation(sketch, 'transpose +1 scale degree');
    const back = applyMutation(up, 'transpose -1 scale degree');
    expect(back.melody).toEqual(sketch.melody);
  });

  it('inverting twice returns the original', () => {
    const once = applyMutation(sketch, 'invert melody');
    const twice = applyMutation(once, 'invert melody');
    expect(twice.melody).toEqual(sketch.melody);
  });

  it('doubling density adds notes without filling every step', () => {
    const before = sketch.melody.filter((d) => d !== null).length;
    const doubled = applyMutation(sketch, 'double note density').melody;
    const after = doubled.filter((d) => d !== null).length;
    expect(after).toBeGreaterThan(before);
    expect(after).toBeLessThanOrEqual(before * 2);
    expect(doubled.some((d) => d === null)).toBe(true);
  });

  it('halving density never adds notes', () => {
    const before = sketch.melody.filter((d) => d !== null).length;
    const after = applyMutation(sketch, 'halve note density').melody.filter((d) => d !== null).length;
    expect(after).toBeLessThanOrEqual(before);
  });

  it('swapping to the relative key changes mode', () => {
    const swapped = applyMutation(sketch, 'swap chord for relative minor/major');
    expect(swapped.mode).not.toBe(sketch.mode);
  });

  it('rejects an unknown mutation', () => {
    expect(() => applyMutation(sketch, 'nope')).toThrow();
  });
});
