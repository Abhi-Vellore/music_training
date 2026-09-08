import { describe, expect, it } from 'vitest';
import { fretsFor, noteAt } from './fretboard';

describe('noteAt', () => {
  it('knows the open strings', () => {
    expect(noteAt(0, 0)).toBe('E');
    expect(noteAt(1, 0)).toBe('A');
    expect(noteAt(2, 0)).toBe('D');
    expect(noteAt(3, 0)).toBe('G');
    expect(noteAt(4, 0)).toBe('B');
    expect(noteAt(5, 0)).toBe('E');
  });

  it('walks up the low E string', () => {
    expect(noteAt(0, 5)).toBe('A');
    expect(noteAt(0, 12)).toBe('E');
  });
});

describe('fretsFor', () => {
  it('finds C on the A string at fret 3', () => {
    expect(fretsFor(1, 'C')).toEqual([3]);
  });

  it('finds both octaves of the open note', () => {
    expect(fretsFor(0, 'E')).toEqual([0, 12]);
  });
});
