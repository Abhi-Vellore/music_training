import { parseProgression, type Mode } from '../theory/harmony';
import {
  DRUM_PRESETS,
  STEPS_PER_BAR,
  uid,
  type BassStyle,
  type Drums,
  type Note,
  type Section,
  type Song,
} from './model';

/**
 * Melody shorthand, one character per eighth note:
 *   0-9  start a note on that scale degree (0 = tonic)
 *   y z  degrees -2 and -1 (below the tonic)
 *   -    hold the previous note
 *   .    rest
 * Spaces and "|" are ignored, so "2-4- 1-0- | 0-------" reads bar by bar.
 */
export function parseMelody(text: string): Note[] {
  const notes: Note[] = [];
  let step = 0;
  for (const ch of text) {
    if (ch === ' ' || ch === '|') continue;
    if (ch === '-') {
      const last = notes[notes.length - 1];
      if (last && last.step + last.len === step) last.len++;
    } else if (ch !== '.') {
      const degree = ch === 'y' ? -2 : ch === 'z' ? -1 : Number(ch);
      if (Number.isNaN(degree)) throw new Error(`Bad melody char "${ch}" in ${text}`);
      notes.push({ step, degree, len: 1 });
    }
    step++;
  }
  return notes;
}

export function formatMelody(notes: Note[], total: number): string {
  const chars = Array(total).fill('.');
  for (const n of notes) {
    chars[n.step] = n.degree === -2 ? 'y' : n.degree === -1 ? 'z' : String(n.degree);
    for (let i = 1; i < n.len; i++) chars[n.step + i] = '-';
  }
  return chars.join('').replace(new RegExp(`(.{${STEPS_PER_BAR}})(?!$)`, 'g'), '$1 ');
}

export type SectionSpec = {
  name?: string;
  chords: string;
  melody?: string;
  bass?: BassStyle;
  drums?: string | Drums;
  inversions?: number[];
};

export type SongSpec = {
  key?: number;
  mode?: Mode;
  bpm?: number;
  title?: string;
  sections: SectionSpec[];
  /** Indices into sections. Defaults to each section once, in order. */
  arrangement?: number[];
};

export function drumsFrom(spec: string | Drums | undefined): Drums {
  if (!spec) return DRUM_PRESETS[0].drums;
  if (typeof spec !== 'string') return spec;
  const preset = DRUM_PRESETS.find((p) => p.id === spec);
  if (!preset) throw new Error(`Unknown drum preset ${spec}`);
  return preset.drums;
}

export function sectionFromSpec(spec: SectionSpec, mode: Mode): Section {
  const chords = parseProgression(spec.chords, mode);
  return {
    id: uid('sec'),
    name: spec.name ?? 'Loop',
    bars: chords.length,
    chords,
    inversions: spec.inversions ?? chords.map(() => 0),
    melody: spec.melody ? parseMelody(spec.melody) : [],
    bass: spec.bass ?? 'roots',
    drums: drumsFrom(spec.drums),
  };
}

export function songFromSpec(spec: SongSpec): Song {
  const mode = spec.mode ?? 'major';
  const sections = spec.sections.map((s) => sectionFromSpec(s, mode));
  const order = spec.arrangement ?? sections.map((_, i) => i);
  const now = Date.now();
  return {
    id: uid('song'),
    title: spec.title ?? 'Sketch',
    key: spec.key ?? 0,
    mode,
    bpm: spec.bpm ?? 100,
    sections,
    arrangement: order.map((i) => sections[i].id),
    createdAt: now,
    updatedAt: now,
  };
}

/** Shorthand for the common one-section case. */
export function loop(chords: string, extra: Omit<SectionSpec, 'chords'> & Omit<SongSpec, 'sections'> = {}): SongSpec {
  const { key, mode, bpm, title, arrangement, ...section } = extra;
  return { key, mode, bpm, title, arrangement, sections: [{ chords, ...section }] };
}
