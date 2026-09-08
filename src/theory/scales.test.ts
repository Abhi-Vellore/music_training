import { describe, expect, it } from 'vitest';
import { degreeToNoteName, degreeToSemitone, relativeKey } from './scales';

describe('degreeToSemitone', () => {
  it('maps degree 0 to the key root', () => {
    expect(degreeToSemitone(0, 'C', 'major')).toBe(0);
    expect(degreeToSemitone(0, 'A', 'minor')).toBe(9);
  });

  it('wraps octaves for degree 7', () => {
    expect(degreeToSemitone(7, 'C', 'major')).toBe(12);
  });

  it('handles negative degrees', () => {
    expect(degreeToSemitone(-1, 'C', 'major')).toBe(-1);
  });
});

describe('degreeToNoteName', () => {
  it('names C major scale degrees', () => {
    expect(degreeToNoteName(0, 'C', 'major')).toBe('C4');
    expect(degreeToNoteName(4, 'C', 'major')).toBe('G4');
  });
});

describe('relativeKey', () => {
  it('finds the relative minor of C major', () => {
    expect(relativeKey('C', 'major')).toEqual({ key: 'A', mode: 'minor' });
  });

  it('finds the relative major of A minor', () => {
    expect(relativeKey('A', 'minor')).toEqual({ key: 'C', mode: 'major' });
  });
});
