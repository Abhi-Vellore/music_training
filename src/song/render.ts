import { chordTones, degreeSemitones, mod, type Chord, type Mode } from '../theory/harmony';
import { STEPS_PER_BAR, arrangedSections, sectionSteps, type Section, type Song } from './model';

export type EventKind = 'melody' | 'pad' | 'bass' | 'kick' | 'snare' | 'hat';

export type PlayEvent = { step: number; dur: number; kind: EventKind; midi: number[] };

export type Rendered = {
  bpm: number;
  total: number;
  events: PlayEvent[];
  /** Where each arranged section starts, for playhead display. */
  marks: { start: number; sectionId: string }[];
};

export function tonicMidi(key: number): number {
  const t = 60 + mod(key, 12);
  return t > 66 ? t - 12 : t;
}

export function melodyMidi(degree: number, key: number, mode: Mode): number {
  return tonicMidi(key) + degreeSemitones(degree, mode);
}

/** Close-position pad voicing kept in one register so changes sound smooth. */
export function voiceChord(chord: Chord, key: number): number[] {
  return chordTones(chord)
    .map((pc) => 52 + mod(key + pc - 52, 12))
    .sort((a, b) => a - b);
}

function bassMidi(pc: number, key: number): number {
  return 36 + mod(key + pc - 36, 12);
}

export function bassPcFor(chord: Chord, member: number): number {
  const tones = chordTones(chord);
  return tones[Math.min(member, tones.length - 1)];
}

function renderBass(section: Section, key: number, bar: number, offset: number): PlayEvent[] {
  const chord = section.chords[bar];
  const next = section.chords[(bar + 1) % section.bars];
  const low = bassMidi(bassPcFor(chord, section.inversions[bar] ?? 0), key);
  const root = bassMidi(chord.root, key);
  const fifthPc = chordTones(chord)[2] ?? chord.root + 7;
  const fifth = bassMidi(fifthPc, key);
  const at = (step: number, dur: number, midi: number): PlayEvent => ({ step: offset + step, dur, kind: 'bass', midi: [midi] });

  switch (section.bass) {
    case 'off':
      return [];
    case 'roots':
      return [at(0, 8, low)];
    case 'pulse':
      return Array.from({ length: 8 }, (_, i) => at(i, 1, low));
    case 'root-fifth':
      return [at(0, 4, low), at(4, 4, fifth)];
    case 'octaves':
      return Array.from({ length: 8 }, (_, i) => at(i, 1, i % 2 ? low + 12 : low));
    case 'walk': {
      const third = bassMidi(chordTones(chord)[1], key);
      const target = bassMidi(next.root, key);
      const approach = target - 1 >= 36 ? target - 1 : target + 1;
      return [at(0, 2, low), at(2, 2, third === low ? root : third), at(4, 2, fifth), at(6, 2, approach)];
    }
  }
}

function renderDrums(section: Section, offset: number): PlayEvent[] {
  const out: PlayEvent[] = [];
  for (const kind of ['kick', 'snare', 'hat'] as const) {
    const lane = section.drums[kind];
    for (let i = 0; i < STEPS_PER_BAR; i++) {
      if (lane[i] === 'x') out.push({ step: offset + i, dur: 1, kind, midi: [] });
    }
  }
  return out;
}

export function renderSection(song: Song, section: Section, offset = 0): PlayEvent[] {
  const events: PlayEvent[] = [];
  for (let bar = 0; bar < section.bars; bar++) {
    const barStart = offset + bar * STEPS_PER_BAR;
    events.push({ step: barStart, dur: STEPS_PER_BAR, kind: 'pad', midi: voiceChord(section.chords[bar], song.key) });
    events.push(...renderBass(section, song.key, bar, barStart));
    events.push(...renderDrums(section, barStart));
  }
  for (const n of section.melody) {
    events.push({ step: offset + n.step, dur: n.len, kind: 'melody', midi: [melodyMidi(n.degree, song.key, song.mode)] });
  }
  return events;
}

/** Renders one section as a loop, or the whole arrangement when no section is given. */
export function render(song: Song, sectionId?: string): Rendered {
  const sections = sectionId ? song.sections.filter((s) => s.id === sectionId) : arrangedSections(song);
  const events: PlayEvent[] = [];
  const marks: Rendered['marks'] = [];
  let offset = 0;
  for (const section of sections) {
    marks.push({ start: offset, sectionId: section.id });
    events.push(...renderSection(song, section, offset));
    offset += sectionSteps(section);
  }
  return { bpm: song.bpm, total: Math.max(offset, STEPS_PER_BAR), events, marks };
}
