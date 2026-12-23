import * as Tone from 'tone';

let started = false;
let silentLoop: HTMLAudioElement | null = null;

function writeString(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
}

/**
 * A one-second silent 8-bit mono WAV built at runtime, so the app still ships
 * zero audio files. iOS only grants a media session to an <audio> element, so
 * this loop is what makes headphone buttons reach us at all.
 */
function silentWavDataUri(): string {
  const sampleRate = 8000;
  const numSamples = sampleRate;
  const buffer = new ArrayBuffer(44 + numSamples);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true); // byte rate
  view.setUint16(32, 1, true); // block align
  view.setUint16(34, 8, true); // bits per sample
  writeString(view, 36, 'data');
  view.setUint32(40, numSamples, true);
  for (let i = 0; i < numSamples; i++) view.setUint8(44 + i, 128); // 8-bit silence

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return `data:audio/wav;base64,${btoa(binary)}`;
}

/** Resolves after `ms` no matter what, so a stalled promise can't wedge the UI. */
function withTimeout(promise: Promise<unknown>, ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    promise.then(
      () => {
        clearTimeout(timer);
        resolve();
      },
      () => {
        clearTimeout(timer);
        resolve();
      },
    );
  });
}

/**
 * Must be *called* from inside a user gesture — the autoplay policy cares about
 * the call, not the await. It never rejects and never hangs: a device that
 * refuses to start audio should still leave the app navigable.
 */
export async function startAudio(): Promise<void> {
  if (started) {
    await silentLoop?.play().catch(() => {});
    return;
  }

  // Safari 17+: ask for media playback so the ring/silent switch doesn't mute Web Audio.
  // The silent <audio> loop below covers older iOS.
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) {
    try {
      session.type = 'playback';
    } catch {
      /* unsupported value: fall back to the silent loop */
    }
  }

  await withTimeout(Tone.start(), 2000);
  Tone.getContext().lookAhead = 0.1;

  silentLoop = new Audio(silentWavDataUri());
  silentLoop.loop = true;
  silentLoop.setAttribute('playsinline', '');
  silentLoop.volume = 0.001; // exactly zero can get the session dropped
  // In the document, not just in memory: iOS is markedly more willing to hand a
  // media session to an attached element.
  silentLoop.style.display = 'none';
  document.body.appendChild(silentLoop);
  await withTimeout(silentLoop.play() ?? Promise.resolve(), 1500);

  started = true;
}

export function audioReady(): boolean {
  return started;
}

/** Current audio-clock time. Use this for every timestamp compared against scheduled events. */
export function audioNow(): number {
  return Tone.getContext().currentTime;
}

export function releaseSilentLoop(): void {
  silentLoop?.pause();
}
