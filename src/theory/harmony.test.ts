import { describe, expect, it } from 'vitest';
import {
  chordName,
  degreeName,
  diatonic,
  fitsChord,
  functionOf,
  memberOf,
  parseProgression,
  parseRoman,
  romanOf,
} from './harmony';

describe('parseRoman / romanOf round trip', () => {
  const major = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°', 'V7', 'Imaj7', 'ii7', 'bVII', 'bVI', 'iv', 'V/V', 'V/vi', 'V7/ii', 'I7', 'IV7', 'Isus4'];
  it.each(major)('major %s', (r) => {
    expect(romanOf(parseRoman(r, 'major'), 'major')).toBe(r);
  });

  const minor = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII', 'V', 'V7'];
  it.each(minor)('minor %s', (r) => {
    expect(romanOf(parseRoman(r, 'minor'), 'minor')).toBe(r);
  });
});

describe('chordName', () => {
  it('names chords in C major', () => {
    expect(parseProgression('I V vi IV', 'major').map((c) => chordName(c, 0, 'major'))).toEqual(['C', 'G', 'Am', 'F']);
  });
  it('names borrowed and secondary chords', () => {
    expect(chordName(parseRoman('bVII', 'major'), 0, 'major')).toBe('Bb');
    expect(chordName(parseRoman('V/V', 'major'), 0, 'major')).toBe('D');
  });
  it('names slash chords from a bass member', () => {
    expect(chordName(diatonic(4, 'major'), 0, 'major', 1)).toBe('G/B');
  });
  it('spells flat keys with flats', () => {
    expect(chordName(diatonic(0, 'major'), 10, 'major')).toBe('Bb');
    expect(degreeName(2, 0, 'minor')).toBe('Eb');
  });
});

describe('fit and membership', () => {
  const C = diatonic(0, 'major');
  it('knows chord tones', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((d) => fitsChord(d, C, 'major'))).toEqual([
      true, false, true, false, true, false, false, true,
    ]);
    expect(memberOf(2, C, 'major')).toBe('3rd');
    expect(memberOf(-3, C, 'major')).toBe('5th');
  });
  it('treats out-of-key chords honestly', () => {
    // B (degree 6) clashes with Bb major.
    expect(fitsChord(6, parseRoman('bVII', 'major'), 'major')).toBe(false);
  });
});

describe('functionOf', () => {
  it('classifies the major-key chords', () => {
    expect(parseProgression('I ii iii IV V vi vii°', 'major').map((c) => functionOf(c, 'major'))).toEqual([
      'tonic', 'predominant', 'tonic', 'predominant', 'dominant', 'tonic', 'dominant',
    ]);
  });
  it('treats harmonic-minor V as dominant', () => {
    expect(functionOf(parseRoman('V', 'minor'), 'minor')).toBe('dominant');
    expect(functionOf(parseRoman('bVII', 'major'), 'major')).toBe('color');
  });
});
