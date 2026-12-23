import { parseProgression, type Mode } from '../theory/harmony';
import {
  ALL_DRUM_PRESETS,
  CHORD_RHYTHMS,
  STEPS_PER_BAR,
  uid,
  type BassStyle,
  type Drums,
  type Fill,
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
 * With `sixteenths`, each character is a sixteenth note (16 per bar) instead.
 */
export function parseMelody(text: string, sixteenths = false): Note[] {
  const notes: Note[] = [];
  const unit = sixteenths ? 0.5 : 1;
  let step = 0;
  for (const ch of text) {
    if (ch === ' ' || ch === '|') continue;
    if (ch === '-') {
      const last = notes[notes.length - 1];
      if (last && last.step + last.len === step) last.len += unit;
    } else if (ch !== '.') {
      const degree = ch === 'y' ? -2 : ch === 'z' ? -1 : Number(ch);
      if (Number.isNaN(degree)) throw new Error(`Bad melody char "${ch}" in ${text}`);
      notes.push({ step, degree, len: unit });
    }
    step += unit;
  }
  return notes;
}

/** The inverse of parseMelody. `total` is in steps (eighths). */
export function formatMelody(notes: Note[], total: number, sixteenths = false): string {
  const per = sixteenths ? 2 : 1;
  const chars = Array(total * per).fill('.');
  for (const n of notes) {
    chars[n.step * per] = n.degree === -2 ? 'y' : n.degree === -1 ? 'z' : String(n.degree);
    for (let i = 1; i < n.len * per; i++) chars[n.step * per + i] = '-';
  }
  return chars.join('').replace(new RegExp(`(.{${STEPS_PER_BAR * per}})(?!$)`, 'g'), '$1 ');
}

export type SectionSpec = {
  name?: string;
  chords: string;
  melody?: string;
  bass?: BassStyle;
  drums?: string | Drums;
  inversions?: number[];
  /** Melody written one character per sixteenth, and the section shown on a 16th grid. */
  sixteenths?: boolean;
  /** Chord rhythm: a CHORD_RHYTHMS id or a pattern string. */
  comp?: string;
  push?: boolean;
  fill?: Fill;
};

export type SongSpec = {
  key?: number;
  mode?: Mode;
  bpm?: number;
  swing?: number;
  title?: string;
  sections: SectionSpec[];
  /** Indices into sections. Defaults to each section once, in order. */
  arrangement?: number[];
};

export function drumsFrom(spec: string | Drums | undefined): Drums {
  if (!spec) return ALL_DRUM_PRESETS[0].drums;
  if (typeof spec !== 'string') return spec;
  const preset = ALL_DRUM_PRESETS.find((p) => p.id === spec);
  if (!preset) throw new Error(`Unknown drum preset ${spec}`);
  return preset.drums;
}

export function compFrom(spec: string | undefined): string | undefined {
  if (!spec) return undefined;
  const named = CHORD_RHYTHMS.find((r) => r.id === spec);
  if (named) return named.id === 'held' ? undefined : named.pattern;
  if (!/^[x.]{8}$|^[x.]{16}$/.test(spec)) throw new Error(`Bad chord rhythm ${spec}`);
  return spec;
}

export function sectionFromSpec(spec: SectionSpec, mode: Mode): Section {
  const chords = parseProgression(spec.chords, mode);
  const section: Section = {
    id: uid('sec'),
    name: spec.name ?? 'Loop',
    bars: chords.length,
    chords,
    inversions: spec.inversions ?? chords.map(() => 0),
    melody: spec.melody ? parseMelody(spec.melody, spec.sixteenths) : [],
    bass: spec.bass ?? 'roots',
    drums: drumsFrom(spec.drums),
  };
  // Optional fields stay absent unless set, so older specs build exactly the same sections.
  if (spec.sixteenths) section.sixteenths = true;
  const comp = compFrom(spec.comp);
  if (comp) section.comp = comp;
  if (spec.push) section.push = true;
  if (spec.fill) section.fill = spec.fill;
  return section;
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
    ...(spec.swing ? { swing: spec.swing } : {}),
    sections,
    arrangement: order.map((i) => sections[i].id),
    createdAt: now,
    updatedAt: now,
  };
}

/** Shorthand for the common one-section case. */
export function loop(chords: string, extra: Omit<SectionSpec, 'chords'> & Omit<SongSpec, 'sections'> = {}): SongSpec {
  const { key, mode, bpm, swing, title, arrangement, ...section } = extra;
  return { key, mode, bpm, swing, title, arrangement, sections: [{ chords, ...section }] };
}
