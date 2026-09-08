import { noteName } from './scales';

/** Standard tuning, thickest string first. Values are semitones from C0. */
export const STRINGS = [
  { name: 'E', label: 'low E', openSemitone: 28 }, // E2
  { name: 'A', label: 'A', openSemitone: 33 }, // A2
  { name: 'D', label: 'D', openSemitone: 38 }, // D3
  { name: 'G', label: 'G', openSemitone: 43 }, // G3
  { name: 'B', label: 'B', openSemitone: 47 }, // B3
  { name: 'e', label: 'high E', openSemitone: 52 }, // E4
];

export const NATURAL_NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

export function noteAt(stringIndex: number, fret: number): string {
  return noteName(STRINGS[stringIndex].openSemitone + fret);
}

/** Every fret in 0..maxFret on the given string that sounds `note`. */
export function fretsFor(stringIndex: number, note: string, maxFret = 12): number[] {
  const frets: number[] = [];
  for (let fret = 0; fret <= maxFret; fret++) {
    if (noteAt(stringIndex, fret) === note) frets.push(fret);
  }
  return frets;
}

export function isNatural(note: string): boolean {
  return NATURAL_NOTES.includes(note);
}
