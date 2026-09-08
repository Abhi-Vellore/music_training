import { describe, expect, it } from 'vitest';
import { score } from './phrase';

const BEAT = 0.6;

function beats(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    time: i * BEAT,
    beat: i,
    isPhraseStart: i % 16 === 0,
  }));
}

describe('phrase scoring', () => {
  const expected = beats(32);

  it('passes a tight performance that marks every phrase start', () => {
    const taps = expected.map((b) => ({ time: b.time + 0.02, secondary: false }));
    for (const start of expected.filter((b) => b.isPhraseStart)) {
      taps.push({ time: start.time + 0.03, secondary: true });
    }
    const result = score('phrase:1', expected, taps);
    expect(result.correct).toBe(true);
  });

  it('fails when the pulse is loose', () => {
    const taps = expected.map((b) => ({ time: b.time + 0.22, secondary: false }));
    for (const start of expected.filter((b) => b.isPhraseStart)) {
      taps.push({ time: start.time + 0.22, secondary: true });
    }
    expect(score('phrase:1', expected, taps).correct).toBe(false);
  });

  it('fails a tight pulse that never marks the 1', () => {
    const taps = expected.map((b) => ({ time: b.time + 0.01, secondary: false }));
    const result = score('phrase:1', expected, taps);
    expect(result.correct).toBe(false);
    expect(result.detail).toContain('0 of 2');
  });

  it('penalises phrase marks in the wrong place', () => {
    const taps = expected.map((b) => ({ time: b.time + 0.01, secondary: false }));
    for (const start of expected.filter((b) => b.isPhraseStart)) {
      taps.push({ time: start.time + 0.02, secondary: true });
    }
    // Three extra marks on beats that are not phrase starts.
    taps.push({ time: expected[3].time, secondary: true });
    taps.push({ time: expected[7].time, secondary: true });
    taps.push({ time: expected[11].time, secondary: true });
    expect(score('phrase:1', expected, taps).correct).toBe(false);
  });

  it('reports no taps rather than crashing', () => {
    expect(score('phrase:1', expected, []).correct).toBe(false);
  });
});
