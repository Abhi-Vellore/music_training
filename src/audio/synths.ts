import * as Tone from 'tone';

/**
 * Every voice is lazily built, because constructing a Tone node before the
 * user gesture that starts the context leaves it wired to a suspended context.
 */

let melody: Tone.Synth | null = null;
let pad: Tone.PolySynth<Tone.Synth> | null = null;
let kick: Tone.MembraneSynth | null = null;
let hat: Tone.NoiseSynth | null = null;

export function melodyVoice(): Tone.Synth {
  if (!melody) {
    melody = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.01, decay: 0.15, sustain: 0.2, release: 0.3 },
      volume: -8,
    }).toDestination();
  }
  return melody;
}

export function padVoice(): Tone.PolySynth<Tone.Synth> {
  if (!pad) {
    pad = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.04, decay: 0.4, sustain: 0.5, release: 0.8 },
      volume: -20,
    }).toDestination();
  }
  return pad;
}

export function kickVoice(): Tone.MembraneSynth {
  if (!kick) {
    kick = new Tone.MembraneSynth({
      envelope: { attack: 0.001, decay: 0.25, sustain: 0, release: 0.1 },
      volume: -6,
    }).toDestination();
  }
  return kick;
}

export function hatVoice(): Tone.NoiseSynth {
  if (!hat) {
    hat = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.03, sustain: 0 },
      volume: -28,
    }).toDestination();
  }
  return hat;
}

export function playKick(time: number, accent = false): void {
  kickVoice().triggerAttackRelease(accent ? 'C1' : 'C2', '8n', time, accent ? 1 : 0.7);
}

export function playHat(time: number): void {
  hatVoice().triggerAttackRelease('32n', time);
}

export function playNote(note: string, duration: string, time: number): void {
  melodyVoice().triggerAttackRelease(note, duration, time);
}

export function playChord(notes: string[], duration: string, time: number): void {
  padVoice().triggerAttackRelease(notes, duration, time);
}

export function releaseAll(): void {
  pad?.releaseAll();
  melody?.triggerRelease();
}
