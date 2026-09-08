export const INTERVAL_NAMES = [
  'unison', 'minor 2nd', 'major 2nd', 'minor 3rd', 'major 3rd', 'perfect 4th',
  'tritone', 'perfect 5th', 'minor 6th', 'major 6th', 'minor 7th', 'major 7th', 'octave',
];

/** Semitone distance between two absolute semitone values, folded to 0-12. */
export function intervalSemitones(a: number, b: number): number {
  const diff = Math.abs(a - b) % 12;
  return diff;
}

export function intervalName(semitones: number): string {
  const idx = ((semitones % 13) + 13) % 13;
  return INTERVAL_NAMES[idx];
}

/** "Was that bigger or smaller than a fifth?" — the only comparison the drill asks. */
export function isBiggerThanFifth(semitones: number): boolean {
  return semitones > 7;
}

export function isSmallerThanFifth(semitones: number): boolean {
  return semitones < 7;
}
