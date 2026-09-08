import * as Tone from 'tone';
import { releaseAll } from './synths';

export type Transport = ReturnType<typeof Tone.getTransport>;

export function transport(): Transport {
  return Tone.getTransport();
}

export function setBpm(bpm: number): void {
  transport().bpm.value = bpm;
}

export function startTransport(): void {
  transport().start();
}

/** Stops playback and clears every scheduled event, leaving the transport reusable. */
export function stopTransport(): void {
  const t = transport();
  t.stop();
  t.cancel(0);
  t.position = 0;
  releaseAll();
}

/** Schedules a UI callback synced to an audio-clock time, without drifting off the beat. */
export function drawAt(time: number, fn: () => void): void {
  Tone.getDraw().schedule(fn, time);
}

export function secondsPerBeat(bpm: number): number {
  return 60 / bpm;
}
