export type Mode = 'major' | 'minor';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10];

export function stepsForMode(mode: Mode): number[] {
  return mode === 'major' ? MAJOR_STEPS : MINOR_STEPS;
}

export function noteName(semitoneFromC: number): string {
  const idx = ((semitoneFromC % 12) + 12) % 12;
  return NOTE_NAMES[idx];
}

export function keyToSemitone(key: string): number {
  const idx = NOTE_NAMES.indexOf(key);
  if (idx === -1) throw new Error(`Unknown key: ${key}`);
  return idx;
}

/**
 * Scale degree (0-indexed, may exceed 6 to climb octaves, may be negative)
 * -> absolute semitone offset from C4.
 */
export function degreeToSemitone(degree: number, key: string, mode: Mode): number {
  const steps = stepsForMode(mode);
  const root = keyToSemitone(key);
  const octave = Math.floor(degree / steps.length);
  const withinOctave = ((degree % steps.length) + steps.length) % steps.length;
  return root + steps[withinOctave] + octave * 12;
}

export function degreeToNoteName(degree: number, key: string, mode: Mode, baseOctave = 4): string {
  const semitone = degreeToSemitone(degree, key, mode);
  const octave = baseOctave + Math.floor(semitone / 12);
  return `${noteName(semitone)}${octave}`;
}

export function relativeKey(key: string, mode: Mode): { key: string; mode: Mode } {
  const root = keyToSemitone(key);
  if (mode === 'major') {
    return { key: noteName(root - 3), mode: 'minor' };
  }
  return { key: noteName(root + 3), mode: 'major' };
}
