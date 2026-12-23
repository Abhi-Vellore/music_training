import { chordTones, degreeSemitones, mod, type Chord, type Mode } from '../theory/harmony';
import { DRUM_KINDS, STEPS_PER_BAR, arrangedSections, lane16, sectionSteps, usesSixteenths, type Section, type Song } from './model';

export type EventKind = 'melody' | 'pad' | 'bass' | 'kick' | 'snare' | 'clap' | 'hat' | 'open';

/**
 * `step` is in eighth notes and may be a half step (a sixteenth). `nudge` delays the
 * event by a fraction of a step without moving it off the grid: swing and roll hits.
 */
export type PlayEvent = { step: number; dur: number; kind: EventKind; midi: number[]; nudge?: number };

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

/** Where the kick lands in one bar, in steps (eighths, halves allowed). */
function kickSteps(section: Section): number[] {
  return [...lane16(section.drums.kick)].flatMap((c, i) => (c === 'x' ? [i / 2] : []));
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
    case 'kick': {
      const hits = kickSteps(section);
      if (!hits.length) return [at(0, 8, low)];
      // Before the first kick, the bar's root still sounds from beat 1.
      const starts = hits[0] === 0 ? hits : [0, ...hits];
      return starts.map((st, i) => at(st, (starts[i + 1] ?? 8) - st, low));
    }
  }
}

function renderDrums(section: Section, offset: number, lastBar: boolean): PlayEvent[] {
  const out: PlayEvent[] = [];
  for (const kind of DRUM_KINDS) {
    const lane = [...lane16(section.drums[kind])];
    if (lastBar && section.fill === 'roll') {
      for (let i = 8; i < 16; i++) {
        if (kind === 'snare') lane[i] = 'x';
        if (kind === 'kick' || kind === 'clap' || kind === 'open') lane[i] = i === 8 && kind === 'kick' ? 'x' : '.';
      }
    }
    lane.forEach((c, i) => {
      if (c === '.') return;
      out.push({ step: offset + i / 2, dur: 0.5, kind, midi: [] });
      if (c === 'r') out.push({ step: offset + i / 2, dur: 0.25, kind, midi: [], nudge: 0.25 });
    });
  }
  return out;
}

/** Chord strikes for one bar, from the section's chord rhythm (steps within the bar). */
function compSteps(section: Section): number[] {
  const hits = [...lane16(section.comp ?? 'x.......')].flatMap((c, i) => (c === 'x' ? [i / 2] : []));
  return hits.length ? hits : [0];
}

/**
 * Pads, honoring chord rhythm and the push: with a push the last eighth of each bar
 * already strikes the next chord, and the downbeat it anticipated is tied, not re-struck.
 */
function renderPads(song: Song, section: Section, offset: number, next: Section | null): PlayEvent[] {
  const strikes: { at: number; midi: number[] }[] = [];
  const pattern = compSteps(section);
  for (let bar = 0; bar < section.bars; bar++) {
    const voicing = voiceChord(section.chords[bar], song.key);
    for (const p of pattern) {
      if (section.push && p >= STEPS_PER_BAR - 1) continue;
      if (section.push && p === 0 && bar > 0) continue;
      strikes.push({ at: bar * STEPS_PER_BAR + p, midi: voicing });
    }
    if (section.push) {
      const target = bar + 1 < section.bars ? section.chords[bar + 1] : next?.chords[0];
      if (target) strikes.push({ at: (bar + 1) * STEPS_PER_BAR - 1, midi: voiceChord(target, song.key) });
    }
  }
  strikes.sort((a, b) => a.at - b.at);
  const end = sectionSteps(section);
  return strikes.map((s, i) => ({ step: offset + s.at, dur: (strikes[i + 1]?.at ?? end) - s.at, kind: 'pad' as const, midi: s.midi }));
}

/** With a push, each bar's first bass note moves an eighth earlier, cutting off what was sounding. */
function pushBass(events: PlayEvent[], section: Section, song: Song, offset: number, next: Section | null): PlayEvent[] {
  if (!section.push) return events;
  const total = sectionSteps(section);
  const pushed = (bar: number) => bar + 1 < section.bars || !!next;
  const out: PlayEvent[] = [];
  for (const e of events) {
    const rel = e.step - offset;
    const bar = Math.floor(rel / STEPS_PER_BAR);
    const cut = offset + (bar + 1) * STEPS_PER_BAR - 1;
    // A bar's downbeat note moves back into the previous bar's last eighth.
    const moved = bar >= 1 && rel === bar * STEPS_PER_BAR ? { ...e, step: e.step - 1, dur: e.dur + 1 } : e;
    if (!pushed(bar)) out.push(moved);
    else if (e.step < cut) out.push(moved.step + moved.dur > cut ? { ...moved, dur: cut - moved.step } : moved);
  }
  if (next && next.bass !== 'off' && section.bass !== 'off') {
    const low = 36 + mod(song.key + bassPcFor(next.chords[0], next.inversions[0] ?? 0) - 36, 12);
    out.push({ step: offset + total - 1, dur: 1, kind: 'bass', midi: [low] });
  }
  return out;
}

/** Off-beat events (eighths, or sixteenths in a 16th section) are delayed by up to a third of a step. */
export function swingNudge(step: number, swing: number, sixteenths: boolean): number {
  if (!swing) return 0;
  const unit = sixteenths ? 0.5 : 1;
  const pos = step / unit;
  return Math.abs(pos - Math.round(pos)) < 1e-9 && Math.round(pos) % 2 === 1 ? (swing * unit) / 3 : 0;
}

/**
 * Renders one section starting at `offset`. `next` is the section that follows (for pushes
 * across the boundary); a section rendered on its own loops back into itself.
 */
export function renderSection(song: Song, section: Section, offset = 0, next: Section | null = section): PlayEvent[] {
  let events: PlayEvent[] = [];
  let bass: PlayEvent[] = [];
  for (let bar = 0; bar < section.bars; bar++) {
    const barStart = offset + bar * STEPS_PER_BAR;
    bass.push(...renderBass(section, song.key, bar, barStart));
    events.push(...renderDrums(section, barStart, bar === section.bars - 1));
  }
  bass = pushBass(bass, section, song, offset, next);
  events.push(...renderPads(song, section, offset, next), ...bass);

  if (section.fill === 'stop') {
    const cut = offset + sectionSteps(section) - 4;
    events = events
      .filter((e) => e.step < cut)
      .map((e) => (e.step + e.dur > cut ? { ...e, dur: cut - e.step } : e));
  }

  for (const n of section.melody) {
    events.push({ step: offset + n.step, dur: n.len, kind: 'melody', midi: [melodyMidi(n.degree, song.key, song.mode)] });
  }
  const swing = song.swing ?? 0;
  if (swing) {
    // Swing follows what is written, not the grid view: a section with no sixteenths swings
    // its eighths, so switching the view never changes the sound.
    const fine = usesSixteenths(section);
    for (const e of events) {
      const extra = swingNudge(e.step - offset, swing, fine);
      if (extra) e.nudge = (e.nudge ?? 0) + extra;
    }
  }
  return events;
}

/** Renders one section as a loop, or the whole arrangement when no section is given. */
export function render(song: Song, sectionId?: string): Rendered {
  const sections = sectionId ? song.sections.filter((s) => s.id === sectionId) : arrangedSections(song);
  const events: PlayEvent[] = [];
  const marks: Rendered['marks'] = [];
  let offset = 0;
  sections.forEach((section, i) => {
    marks.push({ start: offset, sectionId: section.id });
    const next = sectionId ? section : (sections[i + 1] ?? null);
    events.push(...renderSection(song, section, offset, next));
    offset += sectionSteps(section);
  });
  return { bpm: song.bpm, total: Math.max(offset, STEPS_PER_BAR), events, marks };
}
