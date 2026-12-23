import type { Song } from './model';
import { render, type EventKind } from './render';

const PPQ = 480;
const TICKS_PER_STEP = PPQ / 2;

const CHANNEL: Record<EventKind, number> = { melody: 0, pad: 1, bass: 2, kick: 9, snare: 9, clap: 9, hat: 9, open: 9 };
const PROGRAM: Partial<Record<EventKind, number>> = { melody: 80, pad: 89, bass: 33 };
const DRUM_NOTE: Record<Exclude<EventKind, 'melody' | 'pad' | 'bass'>, number> = { kick: 36, snare: 38, clap: 39, hat: 42, open: 46 };
const TRACKS: { name: string; kinds: EventKind[] }[] = [
  { name: 'Melody', kinds: ['melody'] },
  { name: 'Chords', kinds: ['pad'] },
  { name: 'Bass', kinds: ['bass'] },
  { name: 'Drums', kinds: ['kick', 'snare', 'clap', 'hat', 'open'] },
];

function vlq(value: number): number[] {
  const bytes = [value & 0x7f];
  let v = value >> 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const u16 = (n: number) => [(n >> 8) & 0xff, n & 0xff];

function chunk(type: string, data: number[]): number[] {
  return [...ascii(type), ...u32(data.length), ...data];
}

function track(raw: { tick: number; bytes: number[] }[]): number[] {
  // Note-offs sort before note-ons at the same tick so repeated notes retrigger.
  raw.sort((a, b) => a.tick - b.tick || (a.bytes[0] & 0xf0) - (b.bytes[0] & 0xf0));
  const data: number[] = [];
  let last = 0;
  for (const e of raw) {
    data.push(...vlq(e.tick - last), ...e.bytes);
    last = e.tick;
  }
  data.push(0, 0xff, 0x2f, 0);
  return chunk('MTrk', data);
}

/** The whole arrangement as a type-1 Standard MIDI File, one track per layer. */
export function songToMidi(song: Song): Uint8Array<ArrayBuffer> {
  const { events } = render(song);
  const tempo = Math.round(60_000_000 / song.bpm);
  const tracks: number[][] = [
    track([
      { tick: 0, bytes: [0xff, 0x51, 0x03, (tempo >> 16) & 0xff, (tempo >> 8) & 0xff, tempo & 0xff] },
      { tick: 0, bytes: [0xff, 0x58, 0x04, 4, 2, 24, 8] },
    ]),
  ];

  for (const spec of TRACKS) {
    const raw: { tick: number; bytes: number[] }[] = [
      { tick: 0, bytes: [0xff, 0x03, spec.name.length, ...ascii(spec.name)] },
    ];
    const ch = CHANNEL[spec.kinds[0]];
    const program = PROGRAM[spec.kinds[0]];
    if (program !== undefined) raw.push({ tick: 0, bytes: [0xc0 | ch, program] });
    for (const e of events) {
      if (!spec.kinds.includes(e.kind)) continue;
      const notes = e.midi.length ? e.midi : [DRUM_NOTE[e.kind as keyof typeof DRUM_NOTE]];
      // Swing and roll hits are nudged off the grid, exactly as playback hears them.
      const start = Math.round((e.step + (e.nudge ?? 0)) * TICKS_PER_STEP);
      const end = start + Math.max(1, Math.round(e.midi.length ? e.dur * TICKS_PER_STEP : TICKS_PER_STEP / 4) - 1);
      for (const n of notes) {
        raw.push({ tick: start, bytes: [0x90 | ch, n, e.kind === 'pad' ? 70 : 96] });
        raw.push({ tick: end, bytes: [0x80 | ch, n, 0] });
      }
    }
    tracks.push(track(raw));
  }

  const header = chunk('MThd', [...u16(1), ...u16(tracks.length), ...u16(PPQ)]);
  return new Uint8Array([...header, ...tracks.flat()]);
}
