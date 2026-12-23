import { describe, expect, it } from 'vitest';
import { chordName, resolutionsOf, roleInChord } from './chords';

describe('chordName', () => {
  it('names diatonic chords in C major', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((d) => chordName(d, 'C', 'major'))).toEqual([
      'C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim',
    ]);
  });
});

describe('roleInChord', () => {
  it('finds root, 3rd and 5th of C (degree 0)', () => {
    expect(roleInChord(0, 0)).toBe('root');
    expect(roleInChord(2, 0)).toBe('3rd');
    expect(roleInChord(4, 0)).toBe('5th');
    expect(roleInChord(7, 0)).toBe('root');
  });

  it('flags notes outside the chord', () => {
    expect(roleInChord(1, 0)).toBeNull();
    expect(roleInChord(3, 0)).toBeNull();
  });

  it('wraps for chords built higher in the scale', () => {
    // Am = A C E; C is its 3rd.
    expect(roleInChord(0, 5)).toBe('3rd');
  });
});

describe('resolutionsOf', () => {
  it('D over C resolves down to C or up to E', () => {
    expect(resolutionsOf(1, 0)).toEqual([0, 2]);
  });

  it('B over C resolves up to the octave', () => {
    expect(resolutionsOf(6, 0)).toEqual([7]);
  });
});
