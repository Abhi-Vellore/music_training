import { diatonic, parseProgression, type Chord, type Mode } from '../theory/harmony';

/** Eighth-note grid: 8 steps per 4/4 bar. */
export const STEPS_PER_BAR = 8;

/** Melody rows, high to low, as scale degrees: E5 down to A3 in C major. */
export const MELODY_ROWS = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2];

export type Note = { step: number; degree: number; len: number };

export type BassStyle = 'off' | 'roots' | 'pulse' | 'root-fifth' | 'octaves' | 'walk';

export const BASS_STYLES: { id: BassStyle; label: string; hint: string }[] = [
  { id: 'roots', label: 'Roots', hint: 'one long root note per bar' },
  { id: 'pulse', label: 'Pulse', hint: 'root on every eighth, driving' },
  { id: 'root-fifth', label: 'Root–fifth', hint: 'root, then the fifth' },
  { id: 'octaves', label: 'Octaves', hint: 'root jumping an octave, disco' },
  { id: 'walk', label: 'Walking', hint: 'steps toward the next chord' },
  { id: 'off', label: 'Off', hint: 'no bass' },
];

/** One bar of drums: 8 characters per lane, "x" = hit. */
export type Drums = { kick: string; snare: string; hat: string };

export const DRUM_PRESETS: { id: string; label: string; drums: Drums }[] = [
  { id: 'rock', label: 'Rock backbeat', drums: { kick: 'x...x...', snare: '..x...x.', hat: 'xxxxxxxx' } },
  { id: 'four', label: 'Four on the floor', drums: { kick: 'x.x.x.x.', snare: '..x...x.', hat: '.x.x.x.x' } },
  { id: 'half', label: 'Half-time', drums: { kick: 'x......x', snare: '....x...', hat: 'x.x.x.x.' } },
  { id: 'ballad', label: 'Ballad', drums: { kick: 'x.......', snare: '....x...', hat: 'x.x.x.x.' } },
  { id: 'funk', label: 'Syncopated', drums: { kick: 'x..x..x.', snare: '..x...x.', hat: 'xxxxxxxx' } },
  { id: 'none', label: 'No drums', drums: { kick: '........', snare: '........', hat: '........' } },
];

export const EMPTY_DRUMS: Drums = { kick: '........', snare: '........', hat: '........' };

export type Section = {
  id: string;
  name: string;
  bars: number;
  chords: Chord[];
  /** Per bar: which chord member is in the bass (0 root, 1 third, 2 fifth). */
  inversions: number[];
  melody: Note[];
  bass: BassStyle;
  drums: Drums;
};

export type Song = {
  id: string;
  title: string;
  key: number;
  mode: Mode;
  bpm: number;
  sections: Section[];
  arrangement: string[];
  createdAt: number;
  updatedAt: number;
};

let counter = 0;
export function uid(prefix = 'id'): string {
  counter++;
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${random}-${counter}`;
}

export function newSection(name: string, chords: Chord[], partial: Partial<Section> = {}): Section {
  return {
    id: uid('sec'),
    name,
    bars: chords.length,
    chords,
    inversions: chords.map(() => 0),
    melody: [],
    bass: 'roots',
    drums: DRUM_PRESETS[0].drums,
    ...partial,
  };
}

export function newSong(title = 'Untitled song', mode: Mode = 'major', key = 0): Song {
  const [verseChords, chorusChords] = mode === 'major' ? ['vi IV I V', 'I V vi IV'] : ['i VI III VII', 'VI VII i i'];
  const verse = newSection('Verse', parseProgression(verseChords, mode), { drums: DRUM_PRESETS[2].drums });
  const chorus = newSection('Chorus', parseProgression(chorusChords, mode), { bass: 'pulse' });
  const now = Date.now();
  return {
    id: uid('song'),
    title,
    key,
    mode,
    bpm: 100,
    sections: [verse, chorus],
    arrangement: [verse.id, chorus.id, verse.id, chorus.id],
    createdAt: now,
    updatedAt: now,
  };
}

export function sectionSteps(section: Section): number {
  return section.bars * STEPS_PER_BAR;
}

export function noteAt(section: Section, step: number): Note | undefined {
  return section.melody.find((n) => step >= n.step && step < n.step + n.len);
}

/**
 * Monophonic placement: a new note replaces whatever sounds at that step and
 * trims the previous note so it doesn't ring through.
 */
export function placeNote(section: Section, step: number, degree: number, len: number): Section {
  const total = sectionSteps(section);
  const length = Math.max(1, Math.min(len, total - step));
  const end = step + length;
  const melody: Note[] = [];
  for (const n of section.melody) {
    const nEnd = n.step + n.len;
    if (nEnd <= step || n.step >= end) {
      melody.push(n);
    } else if (n.step < step) {
      melody.push({ ...n, len: step - n.step });
    }
  }
  melody.push({ step, degree, len: length });
  melody.sort((a, b) => a.step - b.step);
  return { ...section, melody };
}

export function removeNoteAt(section: Section, step: number): Section {
  const hit = noteAt(section, step);
  if (!hit) return section;
  return { ...section, melody: section.melody.filter((n) => n !== hit) };
}

export function chordAtStep(section: Section, step: number): Chord {
  return section.chords[Math.floor(step / STEPS_PER_BAR) % section.chords.length] ?? diatonic(0, 'major');
}

/** Resizes a section, repeating its chord pattern and cropping notes that no longer fit. */
export function setBars(section: Section, bars: number): Section {
  const chords = Array.from({ length: bars }, (_, i) => section.chords[i] ?? section.chords[i % section.chords.length]);
  const inversions = Array.from({ length: bars }, (_, i) => section.inversions[i] ?? 0);
  const total = bars * STEPS_PER_BAR;
  const melody = section.melody
    .filter((n) => n.step < total)
    .map((n) => ({ ...n, len: Math.min(n.len, total - n.step) }));
  return { ...section, bars, chords, inversions, melody };
}

export function sectionById(song: Song, id: string): Section | undefined {
  return song.sections.find((s) => s.id === id);
}

export function arrangedSections(song: Song): Section[] {
  return song.arrangement.map((id) => sectionById(song, id)).filter((s): s is Section => !!s);
}
