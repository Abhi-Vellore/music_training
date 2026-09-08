import { describe, expect, it } from 'vitest';
import { romanNumeral, triadQuality } from './chords';

describe('romanNumeral', () => {
  it('labels major key degrees', () => {
    expect(romanNumeral(0, 'major')).toBe('I');
    expect(romanNumeral(5, 'major')).toBe('vi');
  });

  it('labels minor key degrees', () => {
    expect(romanNumeral(0, 'minor')).toBe('i');
    expect(romanNumeral(5, 'minor')).toBe('VI');
  });
});

describe('triadQuality', () => {
  it('gets vi as minor in a major key', () => {
    expect(triadQuality(5, 'major')).toBe('minor');
  });

  it('gets vii as diminished in a major key', () => {
    expect(triadQuality(6, 'major')).toBe('diminished');
  });
});
