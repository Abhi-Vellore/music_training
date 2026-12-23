import * as Tone from 'tone';
import { startAudio } from './tone-setup';
import type { EventKind, PlayEvent, Rendered } from '../song/render';

/** Counts every note actually triggered, so automated tests can prove sound is produced. */
export const audioStats = { notes: 0 };
if (typeof window !== 'undefined') {
  (window as unknown as { __audioStats: typeof audioStats }).__audioStats = audioStats;
}

type Voices = {
  melody: Tone.PolySynth;
  pad: Tone.PolySynth;
  bass: Tone.MonoSynth;
  kick: Tone.MembraneSynth;
  snare: Tone.NoiseSynth;
  hat: Tone.NoiseSynth;
};

let voices: Voices | null = null;

/** Built lazily: nodes made before the unlocking gesture stay attached to a suspended context. */
function v(): Voices {
  if (voices) return voices;
  const room = new Tone.Freeverb({ roomSize: 0.6, dampening: 3000, wet: 0.18 }).toDestination();
  const melody = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'fattriangle', count: 2, spread: 12 },
    envelope: { attack: 0.005, decay: 0.2, sustain: 0.35, release: 0.35 },
    volume: -10,
  }).connect(room);
  const padFilter = new Tone.Filter(1400, 'lowpass').connect(room);
  const pad = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'fatsawtooth', count: 3, spread: 20 },
    envelope: { attack: 0.05, decay: 0.5, sustain: 0.6, release: 0.6 },
    volume: -26,
  }).connect(padFilter);
  const bass = new Tone.MonoSynth({
    oscillator: { type: 'square' },
    filter: { Q: 1, type: 'lowpass', rolloff: -24 },
    filterEnvelope: { attack: 0.005, decay: 0.15, sustain: 0.3, baseFrequency: 120, octaves: 2.5 },
    envelope: { attack: 0.005, decay: 0.2, sustain: 0.7, release: 0.1 },
    volume: -14,
  }).toDestination();
  const kick = new Tone.MembraneSynth({
    pitchDecay: 0.04,
    envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.1 },
    volume: -8,
  }).toDestination();
  const snare = new Tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.001, decay: 0.14, sustain: 0 },
    volume: -16,
  }).toDestination();
  // Filtered white noise rather than MetalSynth: MetalSynth's oscillators can't be
  // retriggered at dense eighth-note rates ("start time must be strictly greater").
  const hatFilter = new Tone.Filter(8000, 'highpass').toDestination();
  const hat = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.001, decay: 0.045, sustain: 0 },
    volume: -22,
  }).connect(hatFilter);
  voices = { melody, pad, bass, kick, snare, hat };
  return voices;
}

const midiHz = (m: number) => Tone.Frequency(m, 'midi').toFrequency();

// Tone's synths reject a start time that isn't strictly after the previous one, which
// fast taps (or a clock that hasn't advanced) can produce. Nudge forward instead.
const lastStart = new Map<EventKind, number>();

function trigger(kind: EventKind, midi: number[], seconds: number, at: number): void {
  const vv = v();
  const prev = lastStart.get(kind) ?? -1;
  const time = at > prev ? at : prev + 0.002;
  lastStart.set(kind, time);
  try {
    play1(vv, kind, midi, seconds, time);
    audioStats.notes++;
  } catch (e) {
    console.warn('audio trigger skipped', kind, e);
  }
}

function play1(vv: ReturnType<typeof v>, kind: EventKind, midi: number[], seconds: number, time: number): void {
  switch (kind) {
    case 'melody':
      vv.melody.triggerAttackRelease(midi.map(midiHz), seconds * 0.95, time);
      break;
    case 'pad':
      vv.pad.triggerAttackRelease(midi.map(midiHz), seconds * 0.98, time);
      break;
    case 'bass':
      vv.bass.triggerAttackRelease(midiHz(midi[0]), seconds * 0.9, time);
      break;
    case 'kick':
      vv.kick.triggerAttackRelease('C1', '8n', time);
      break;
    case 'snare':
      vv.snare.triggerAttackRelease('16n', time);
      break;
    case 'hat':
      vv.hat.triggerAttackRelease('32n', time, 0.6);
      break;
  }
}

export const unlockAudio = startAudio;

const index = new WeakMap<Rendered, Map<number, PlayEvent[]>>();
function eventsAt(r: Rendered, step: number): PlayEvent[] {
  let map = index.get(r);
  if (!map) {
    map = new Map();
    for (const e of r.events) {
      const list = map.get(e.step) ?? [];
      list.push(e);
      map.set(e.step, list);
    }
    index.set(r, map);
  }
  return map.get(step) ?? [];
}

type PlayOptions = {
  loop?: boolean;
  onStep?: (step: number) => void;
  onEnd?: () => void;
};

let session = 0;
let currentTotal = 0;
let endCallback: (() => void) | null = null;

export function isPlaying(): boolean {
  return Tone.getTransport().state === 'started';
}

export function stop(): void {
  session++;
  const t = Tone.getTransport();
  t.stop();
  t.cancel(0);
  t.position = 0;
  Tone.getDraw().cancel(0);
  if (voices) {
    voices.melody.releaseAll();
    voices.pad.releaseAll();
    voices.bass.triggerRelease();
  }
  const cb = endCallback;
  endCallback = null;
  cb?.();
}

/**
 * Plays rendered music on the shared transport. `source` is re-read every step,
 * so edits made while a loop plays are heard on the next note.
 */
export async function play(source: () => Rendered, options: PlayOptions = {}): Promise<void> {
  stop();
  const mySession = session;
  await unlockAudio();
  if (mySession !== session) return;

  const t = Tone.getTransport();
  const first = source();
  t.bpm.value = first.bpm;
  currentTotal = first.total;
  endCallback = options.onEnd ?? null;
  let counter = 0;

  t.scheduleRepeat((time) => {
    const r = source();
    currentTotal = r.total;
    if (t.bpm.value !== r.bpm) t.bpm.value = r.bpm;
    if (!options.loop && counter >= r.total) {
      if (counter === r.total) Tone.getDraw().schedule(() => mySession === session && stop(), time + 0.4);
      counter++;
      return;
    }
    const step = counter % r.total;
    const stepSeconds = 30 / r.bpm;
    for (const e of eventsAt(r, step)) trigger(e.kind, e.midi, e.dur * stepSeconds, time);
    if (options.onStep) {
      const cb = options.onStep;
      Tone.getDraw().schedule(() => mySession === session && cb(step), time);
    }
    counter++;
  }, '8n', 0);
  t.start('+0.05');
}

/** Nearest eighth-note step currently sounding, for recording live input. */
export function currentStep(): number | null {
  const t = Tone.getTransport();
  if (t.state !== 'started' || currentTotal === 0) return null;
  const ticks = t.getTicksAtTime(Tone.immediate());
  const step = Math.round(ticks / (t.PPQ / 2));
  return ((step % currentTotal) + currentTotal) % currentTotal;
}

export async function previewMelody(midi: number, seconds = 0.35): Promise<void> {
  await unlockAudio();
  trigger('melody', [midi], seconds, Tone.now());
}

export async function previewChord(midi: number[], bassNote?: number, seconds = 0.9): Promise<void> {
  await unlockAudio();
  const now = Tone.now();
  trigger('pad', midi, seconds, now);
  if (bassNote !== undefined) trigger('bass', [bassNote], seconds, now);
}

export async function previewDrum(kind: 'kick' | 'snare' | 'hat'): Promise<void> {
  await unlockAudio();
  trigger(kind, [], 0.1, Tone.now());
}
