import type { Mode } from '../theory/harmony';

/** The chords offered in the editor's palette, by group. Lessons may only ask for these. */
export const PALETTE: Record<Mode, { title: string; chords: string[] }[]> = {
  major: [
    { title: 'In the key', chords: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'] },
    { title: 'Sevenths', chords: ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7'] },
    { title: 'Color (outside the key)', chords: ['iv', 'bVII', 'bVI', 'bIII', 'V/V', 'V/vi', 'V/ii', 'I7', 'IV7', 'Isus4', 'Vsus4'] },
  ],
  minor: [
    { title: 'In the key', chords: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'] },
    { title: 'Sevenths', chords: ['i7', 'iv7', 'VImaj7', 'IIImaj7', 'VII7'] },
    { title: 'Color', chords: ['V', 'V7', 'IV', 'bII', 'I', 'Vsus4'] },
  ],
};
