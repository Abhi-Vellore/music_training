/**
 * Key-relative harmony. Chords are stored as a root in semitones above the tonic
 * plus a quality, so borrowed and secondary chords fit the same model as I–IV–V.
 * Melody notes are scale degrees (0 = tonic; may go negative or past 6).
 */

export type Mode = 'major' | 'minor';

export type Quality = 'maj' | 'min' | 'dim' | 'aug' | '7' | 'maj7' | 'm7' | 'm7b5' | 'sus2' | 'sus4';

export type Chord = { root: number; quality: Quality };

export type Func = 'tonic' | 'predominant' | 'dominant' | 'color';

export const SCALES: Record<Mode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

const INTERVALS: Record<Quality, number[]> = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  '7': [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  m7b5: [0, 3, 6, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
};

const DIATONIC_TRIADS: Record<Mode, Quality[]> = {
  major: ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'],
  minor: ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'],
};

const DIATONIC_SEVENTHS: Record<Mode, Quality[]> = {
  major: ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'],
  minor: ['m7', 'm7b5', 'maj7', 'm7', 'm7', 'maj7', '7'],
};

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

export const mod = (n: number, m: number) => ((n % m) + m) % m;

export function intervalsOf(quality: Quality): number[] {
  return INTERVALS[quality];
}

/** Pitch classes relative to the tonic. */
export function chordTones(chord: Chord): number[] {
  return INTERVALS[chord.quality].map((i) => mod(chord.root + i, 12));
}

/** Semitones above the tonic for a scale degree, octaves included. */
export function degreeSemitones(degree: number, mode: Mode): number {
  const scale = SCALES[mode];
  return scale[mod(degree, 7)] + 12 * Math.floor(degree / 7);
}

export function degreePc(degree: number, mode: Mode): number {
  return mod(degreeSemitones(degree, mode), 12);
}

export function fitsChord(degree: number, chord: Chord, mode: Mode): boolean {
  return chordTones(chord).includes(degreePc(degree, mode));
}

/** Which chord member a melody degree is ('root', '3rd', '5th', '7th'), or null. */
export function memberOf(degree: number, chord: Chord, mode: Mode): string | null {
  const rel = mod(degreePc(degree, mode) - chord.root, 12);
  const idx = INTERVALS[chord.quality].indexOf(rel);
  if (idx === -1) return null;
  if (chord.quality === 'sus2' && idx === 1) return '2nd';
  if (chord.quality === 'sus4' && idx === 1) return '4th';
  return ['root', '3rd', '5th', '7th'][idx];
}

export function diatonic(degree: number, mode: Mode, seventh = false): Chord {
  const d = mod(degree, 7);
  const qualities = seventh ? DIATONIC_SEVENTHS[mode] : DIATONIC_TRIADS[mode];
  return { root: SCALES[mode][d], quality: qualities[d] };
}

export function isDiatonic(chord: Chord, mode: Mode): boolean {
  const d = SCALES[mode].indexOf(chord.root);
  if (d === -1) return false;
  return chordTones(chord).every((pc) => SCALES[mode].includes(pc));
}

const isUpper = (q: Quality) => q === 'maj' || q === 'aug' || q === '7' || q === 'maj7' || q === 'sus2' || q === 'sus4';

function suffix(q: Quality): string {
  switch (q) {
    case 'dim': return '°';
    case 'aug': return '+';
    case '7': return '7';
    case 'maj7': return 'maj7';
    case 'm7': return '7';
    case 'm7b5': return 'ø7';
    case 'sus2': return 'sus2';
    case 'sus4': return 'sus4';
    default: return '';
  }
}

function numeralFor(root: number, mode: Mode, upper: boolean): string {
  const scale = SCALES[mode];
  let idx = scale.indexOf(root);
  let acc = '';
  if (idx === -1) {
    idx = scale.indexOf(mod(root + 1, 12));
    acc = 'b';
    if (idx === -1) {
      idx = scale.indexOf(mod(root - 1, 12));
      acc = '#';
    }
  }
  const n = NUMERALS[idx];
  return acc + (upper ? n : n.toLowerCase());
}

/** Roman numeral label, e.g. "vi", "V7", "bVII", "V/V". */
export function romanOf(chord: Chord, mode: Mode): string {
  const upper = isUpper(chord.quality);
  // A major/7 chord on the tonic reads as I7 (blues), not V7/IV.
  if (chord.root !== 0 && !isDiatonic(chord, mode) && (chord.quality === 'maj' || chord.quality === '7')) {
    const target = mod(chord.root - 7, 12);
    const targetIdx = SCALES[mode].indexOf(target);
    if (targetIdx > 0 && DIATONIC_TRIADS[mode][targetIdx] !== 'dim') {
      const targetChord = diatonic(targetIdx, mode);
      const targetLabel = numeralFor(target, mode, isUpper(targetChord.quality));
      return `V${chord.quality === '7' ? '7' : ''}/${targetLabel}`;
    }
  }
  return numeralFor(chord.root, mode, upper) + suffix(chord.quality);
}

const ROMAN_RE = /^(b|#)?(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(°|ø7|\+)?(maj7|7|sus2|sus4)?(?:\/(.+))?$/;

/** Parses "I", "vi", "V7", "bVII", "iv", "V/V", "V7/vi", "Imaj7", "ii7", "vii°", "Isus4". */
export function parseRoman(text: string, mode: Mode): Chord {
  const m = ROMAN_RE.exec(text.trim());
  if (!m) throw new Error(`Bad roman numeral: ${text}`);
  const [, acc, numeral, mark, ext, target] = m;
  const idx = NUMERALS.indexOf(numeral.toUpperCase());
  const upper = numeral === numeral.toUpperCase();

  let quality: Quality;
  if (mark === '°') quality = 'dim';
  else if (mark === 'ø7') quality = 'm7b5';
  else if (mark === '+') quality = 'aug';
  else if (ext === 'maj7') quality = 'maj7';
  else if (ext === '7') quality = upper ? '7' : 'm7';
  else if (ext === 'sus2') quality = 'sus2';
  else if (ext === 'sus4') quality = 'sus4';
  else quality = upper ? 'maj' : 'min';

  if (target) {
    const t = parseRoman(target, mode);
    return { root: mod(t.root + SCALES.major[idx], 12), quality };
  }
  const shift = acc === 'b' ? -1 : acc === '#' ? 1 : 0;
  return { root: mod(SCALES[mode][idx] + shift, 12), quality };
}

export function parseProgression(text: string, mode: Mode): Chord[] {
  return text.trim().split(/\s+/).map((t) => parseRoman(t, mode));
}

export function functionOf(chord: Chord, mode: Mode): Func {
  if (!isDiatonic(chord, mode)) {
    if (mode === 'minor' && chord.root === 7) return 'dominant';
    if (mode === 'major' && chord.root === 5 && chord.quality === 'min') return 'predominant';
    return 'color';
  }
  const d = SCALES[mode].indexOf(chord.root);
  if (d === 4 || d === 6) return mode === 'minor' && d === 6 ? 'color' : 'dominant';
  if (d === 1 || d === 3) return 'predominant';
  return 'tonic';
}

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const FLAT_MAJOR_KEYS = [5, 10, 3, 8, 1];

export function usesFlats(keyPc: number, mode: Mode): boolean {
  const major = mode === 'major' ? keyPc : mod(keyPc + 3, 12);
  return FLAT_MAJOR_KEYS.includes(major);
}

export function pcName(pc: number, flats = false): string {
  return (flats ? FLAT_NAMES : SHARP_NAMES)[mod(pc, 12)];
}

export function keyName(keyPc: number, mode: Mode): string {
  return `${pcName(keyPc, usesFlats(keyPc, mode))} ${mode}`;
}

/** Letter name of a scale degree in a key, e.g. degree 2 in C major -> "E". */
export function degreeName(degree: number, keyPc: number, mode: Mode): string {
  return pcName(keyPc + degreePc(degree, mode), usesFlats(keyPc, mode));
}

/** Absolute chord name, e.g. "Am", "G7", "Bb", "F/A" with a bass member. */
export function chordName(chord: Chord, keyPc: number, mode: Mode, bassMember = 0): string {
  const flats = usesFlats(keyPc, mode) || [1, 3, 8, 10].includes(chord.root);
  const root = pcName(keyPc + chord.root, flats);
  const q = chord.quality;
  const tail =
    q === 'maj' ? '' : q === 'min' ? 'm' : q === 'dim' ? 'dim' : q === 'aug' ? '+' : q === '7' ? '7'
    : q === 'maj7' ? 'maj7' : q === 'm7' ? 'm7' : q === 'm7b5' ? 'm7b5' : q;
  if (bassMember === 0) return root + tail;
  const bassPc = chordTones(chord)[bassMember] ?? chordTones(chord)[0];
  return `${root}${tail}/${pcName(keyPc + bassPc, flats)}`;
}

/** Plain-language description of what a function feels like. */
export const FUNCTION_FEEL: Record<Func, string> = {
  tonic: 'home: settled, at rest',
  predominant: 'moving away: sets up the pull',
  dominant: 'pull: wants to go home',
  color: 'outside the key: adds color',
};

export const QUALITY_LABEL: Record<Quality, string> = {
  maj: 'major',
  min: 'minor',
  dim: 'diminished',
  aug: 'augmented',
  '7': 'dominant 7th',
  maj7: 'major 7th',
  m7: 'minor 7th',
  m7b5: 'half-diminished',
  sus2: 'sus2',
  sus4: 'sus4',
};
