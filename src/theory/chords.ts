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

const mod7 = (n: number) => ((n % 7) + 7) % 7;

/** Short chord name in a key, e.g. degree 5 in C major -> "Am". */
export function chordName(degree: number, key: string, mode: Mode): string {
  const root = degreeToNoteName(degree, key, mode).replace(/\d+$/, '');
  const quality = triadQuality(degree, mode);
  return root + (quality === 'minor' ? 'm' : quality === 'diminished' ? 'dim' : '');
}

export type ChordRole = 'root' | '3rd' | '5th';

/** Which part of the chord a melody note is, or null if it is outside the chord. */
export function roleInChord(melodyDegree: number, chordDegree: number): ChordRole | null {
  const interval = mod7(melodyDegree - chordDegree);
  if (interval === 0) return 'root';
  if (interval === 2) return '3rd';
  if (interval === 4) return '5th';
  return null;
}

/** Scale-step neighbours of a non-chord note that are in the chord: where the tension resolves. */
export function resolutionsOf(melodyDegree: number, chordDegree: number): number[] {
  return [melodyDegree - 1, melodyDegree + 1].filter((d) => roleInChord(d, chordDegree) !== null);
}
