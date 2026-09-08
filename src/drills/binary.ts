import type { DrillIO } from './engine';

export type BinaryAnswer = 'primary' | 'secondary' | null;

/**
 * Waits for one of the two answers. Shared by every two-choice drill, so walk
 * and train mode resolve answers through exactly the same path.
 */
export function awaitBinaryAnswer(io: DrillIO, timeoutMs = 12000): Promise<BinaryAnswer> {
  return new Promise((resolve) => {
    let settled = false;

    const finish = (answer: BinaryAnswer) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      offPrimary();
      offSecondary();
      resolve(answer);
    };

    const offPrimary = io.onPrimary(() => finish('primary'));
    const offSecondary = io.onSecondary(() => finish('secondary'));
    const timer = setTimeout(() => finish(null), timeoutMs);

    io.signal.addEventListener('abort', () => finish(null), { once: true });
  });
}
