import { diatonic, parseProgression, type Chord, type Mode } from '../theory/harmony';

/**
 * The step unit is an eighth note: 8 steps per 4/4 bar. Sixteenth notes sit on half
 * steps (1.5 is the "a" of beat 1), so songs saved before 16ths existed load unchanged.
 */
export const STEPS_PER_BAR = 8;

/** Melody rows, high to low, as scale degrees: E5 down to A3 in C major. */
export const MELODY_ROWS = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2];

export type Note = { step: number; degree: number; len: number };

export type BassStyle = 'off' | 'roots' | 'pulse' | 'root-fifth' | 'octaves' | 'walk' | 'kick';

export const BASS_STYLES: { id: BassStyle; label: string; hint: string }[] = [
  { id: 'roots', label: 'Roots', hint: 'one long root note per bar' },
  { id: 'pulse', label: 'Pulse', hint: 'root on every eighth, driving' },
  { id: 'root-fifth', label: 'Root–fifth', hint: 'root, then the fifth' },
  { id: 'octaves', label: 'Octaves', hint: 'root jumping an octave, disco' },
  { id: 'walk', label: 'Walking', hint: 'steps toward the next chord' },
  { id: 'kick', label: 'Lock to kick', hint: 'a root note on every kick hit, so bass and kick punch together' },
  { id: 'off', label: 'Off', hint: 'no bass' },
];

/**
 * One bar of drums. Each lane is 8 characters (eighths) or 16 (sixteenths): "x" = hit,
 * "r" = a two-hit roll (hi-hat only). Clap and open hat are optional so older songs load.
 */
export type Drums = { kick: string; snare: string; hat: string; clap?: string; open?: string };

export type DrumKind = 'kick' | 'snare' | 'clap' | 'hat' | 'open';

/** Top to bottom, as the drum grid shows them. */
export const DRUM_KINDS: DrumKind[] = ['open', 'hat', 'clap', 'snare', 'kick'];

export const DRUM_LABEL: Record<DrumKind, string> = { kick: 'Kick', snare: 'Snare', clap: 'Clap', hat: 'Hi-hat', open: 'Open hat' };

/** Any lane as 16 sixteenth-note characters. */
export function lane16(lane: string | undefined): string {
  if (!lane) return '.'.repeat(16);
  if (lane.length >= 16) return lane.slice(0, 16);
  return [...lane.padEnd(8, '.')].map((c) => c + '.').join('');
}

/** True if every lane can be written in eighths without losing a hit. */
export function drumsFitEighths(d: Drums): boolean {
  return DRUM_KINDS.every((k) => [...lane16(d[k])].every((c, i) => (i % 2 === 0 ? c !== 'r' : c === '.')));
}

export function drumsToSixteenths(d: Drums): Drums {
  const out: Drums = { kick: lane16(d.kick), snare: lane16(d.snare), hat: lane16(d.hat) };
  if (d.clap) out.clap = lane16(d.clap);
  if (d.open) out.open = lane16(d.open);
  return out;
}

export function drumsToEighths(d: Drums): Drums {
  const e = (l: string | undefined) => [...lane16(l)].filter((_, i) => i % 2 === 0).join('');
  const out: Drums = { kick: e(d.kick), snare: e(d.snare), hat: e(d.hat) };
  if (d.clap) out.clap = e(d.clap);
  if (d.open) out.open = e(d.open);
  return out;
}

export const DRUM_PRESETS: { id: string; label: string; drums: Drums }[] = [
  { id: 'rock', label: 'Rock backbeat', drums: { kick: 'x...x...', snare: '..x...x.', hat: 'xxxxxxxx' } },
  { id: 'four', label: 'Four on the floor', drums: { kick: 'x.x.x.x.', snare: '..x...x.', hat: '.x.x.x.x' } },
  { id: 'half', label: 'Half-time', drums: { kick: 'x......x', snare: '....x...', hat: 'x.x.x.x.' } },
  { id: 'ballad', label: 'Ballad', drums: { kick: 'x.......', snare: '....x...', hat: 'x.x.x.x.' } },
  { id: 'funk', label: 'Syncopated', drums: { kick: 'x..x..x.', snare: '..x...x.', hat: 'xxxxxxxx' } },
  { id: 'none', label: 'No drums', drums: { kick: '........', snare: '........', hat: '........' } },
];

/** Sixteenth-note pop grooves. Kept apart from DRUM_PRESETS so early ear games stay simple. */
export const POP_PRESETS: { id: string; label: string; drums: Drums }[] = [
  {
    id: 'pop16',
    label: 'Pop 16ths',
    drums: { kick: 'x.......x.x.....', snare: '....x.......x...', clap: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx' },
  },
  {
    id: 'dance',
    label: 'Dance pop',
    drums: { kick: 'x...x...x...x...', snare: '................', clap: '....x.......x...', hat: 'x...x...x...x...', open: '..x...x...x...x.' },
  },
  {
    id: 'trap',
    label: 'Trap',
    drums: { kick: 'x......x..x.....', snare: '................', clap: '........x.......', hat: 'x.x.x.x.x.xrx.x.' },
  },
  {
    id: 'dembow',
    label: 'Reggaeton',
    drums: { kick: 'x...x...x...x...', snare: '...x..x....x..x.', hat: 'x.x.x.x.x.x.x.x.' },
  },
  {
    id: 'shuffle',
    label: 'Shuffle',
    drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  },
];

export const ALL_DRUM_PRESETS = [...DRUM_PRESETS, ...POP_PRESETS];

/** How the chords are played inside each bar: "x" marks a strike, held until the next one. */
export const CHORD_RHYTHMS: { id: string; label: string; hint: string; pattern: string }[] = [
  { id: 'held', label: 'Held', hint: 'one long chord per bar', pattern: 'x.......' },
  { id: 'beats', label: 'On the beat', hint: 'a strike on every beat, steady piano', pattern: 'x.x.x.x.' },
  { id: 'offbeats', label: 'Offbeats', hint: 'stabs on every "&", the bounce of reggae, ska and dance pop', pattern: '.x.x.x.x' },
  { id: 'pump', label: 'Pumping 8ths', hint: 'every eighth note, the drive of pop-rock and EDM', pattern: 'xxxxxxxx' },
  { id: '332', label: '3-3-2', hint: 'strikes on 1, the "&" of 2 and 4: the most common pop syncopation', pattern: 'x..x..x.' },
];

export type Fill = 'roll' | 'stop';

export const FILLS: { id: Fill | 'none'; label: string; hint: string }[] = [
  { id: 'none', label: 'No fill', hint: 'the beat just repeats' },
  { id: 'roll', label: 'Snare roll', hint: 'sixteenth-note snares on beats 3 and 4 of the last bar: a run-up into the next section' },
  { id: 'stop', label: 'Drop out', hint: 'everything but the melody stops for the last two beats, so the next section hits harder' },
];

/** Swing amounts: 0 straight, 1 full triplet shuffle. */
export const FEELS: { swing: number; label: string; hint: string }[] = [
  { swing: 0, label: 'Straight', hint: 'every eighth note even' },
  { swing: 0.5, label: 'Light swing', hint: 'off-beats a little late: a laid-back bounce' },
  { swing: 1, label: 'Shuffle', hint: 'off-beats a triplet late: long-short, long-short' },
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
  /** Show and edit this section on a sixteenth-note grid. */
  sixteenths?: boolean;
  /** Chord rhythm for one bar (8 or 16 characters); held for the whole bar when absent. */
  comp?: string;
  /** Chords (and bass) arrive an eighth note before each bar line. */
  push?: boolean;
  /** What the drums do in the last bar. */
  fill?: Fill;
};

export type Song = {
  id: string;
  title: string;
  key: number;
  mode: Mode;
  bpm: number;
  /** 0 straight, 1 full shuffle. Absent means straight. */
  swing?: number;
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
  const length = Math.max(0.5, Math.min(len, total - step));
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

/** True for the last eighth of a bar when the section pushes its chords early. */
export function isPushed(section: Section, step: number): boolean {
  return !!section.push && step - Math.floor(step / STEPS_PER_BAR) * STEPS_PER_BAR >= STEPS_PER_BAR - 1;
}

/** The chord sounding at a step, counting a push: the last eighth of a bar already belongs to the next chord. */
export function chordAtStep(section: Section, step: number): Chord {
  const bar = Math.floor(step / STEPS_PER_BAR) + (isPushed(section, step) ? 1 : 0);
  return section.chords[bar % section.chords.length] ?? diatonic(0, 'major');
}

/** True if anything in the section sits on a sixteenth (a half step). */
export function usesSixteenths(section: Section): boolean {
  const half = (x: number) => x % 1 !== 0;
  return (
    section.melody.some((n) => half(n.step) || half(n.len)) ||
    !drumsFitEighths(section.drums) ||
    (!!section.comp && section.comp.length > 8 && [...section.comp].some((c, i) => i % 2 === 1 && c !== '.'))
  );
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
