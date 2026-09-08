import { type Mode, degreeToSemitone, degreeToNoteName } from './scales';

export const ROMAN_MAJOR = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
export const ROMAN_MINOR = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];

/** Diatonic triad quality per scale degree (0-indexed), major and natural minor. */
export type TriadQuality = 'major' | 'minor' | 'diminished';

const MAJOR_TRIAD_QUALITIES: TriadQuality[] = [
  'major', 'minor', 'minor', 'major', 'major', 'minor', 'diminished',
];
const MINOR_TRIAD_QUALITIES: TriadQuality[] = [
  'minor', 'diminished', 'major', 'minor', 'minor', 'major', 'major',
];

export function romanNumeral(degree: number, mode: Mode): string {
  const table = mode === 'major' ? ROMAN_MAJOR : ROMAN_MINOR;
  return table[((degree % 7) + 7) % 7];
}

export function triadQuality(degree: number, mode: Mode): TriadQuality {
  const table = mode === 'major' ? MAJOR_TRIAD_QUALITIES : MINOR_TRIAD_QUALITIES;
  return table[((degree % 7) + 7) % 7];
}

/** The three scale degrees (root, third, fifth) making up the diatonic triad built on `degree`. */
export function triadDegrees(degree: number): [number, number, number] {
  return [degree, degree + 2, degree + 4];
}

export function triadNoteNames(degree: number, key: string, mode: Mode, baseOctave = 4): string[] {
  return triadDegrees(degree).map((d) => degreeToNoteName(d, key, mode, baseOctave));
}

export function triadSemitones(degree: number, key: string, mode: Mode): number[] {
  return triadDegrees(degree).map((d) => degreeToSemitone(d, key, mode));
}
