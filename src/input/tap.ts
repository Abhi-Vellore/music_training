import type { InputHub } from './hub';

export type TapMode = 'rhythm' | 'binary';

const DOUBLE_TAP_MS = 260;

/**
 * Screen fallback for when the media-session spike fails, and the input path
 * for train mode. Two shapes, because the drills need different things:
 *
 *  - 'rhythm': every tap fires primary IMMEDIATELY (timing accuracy is the
 *    whole point, so nothing may be delayed waiting for a second tap). Two
 *    taps inside the double-tap window additionally fire secondary, which is
 *    musically right: the double-tap lands on the 1, and its first tap is
 *    still that beat's tap.
 *  - 'binary': left half primary, right half secondary, for two-choice drills.
 */
export function bindTapTarget(
  element: HTMLElement,
  hub: InputHub,
  mode: TapMode,
): () => void {
  let lastTap = 0;

  const onPointerDown = (event: PointerEvent) => {
    event.preventDefault();

    if (mode === 'binary') {
      const rect = element.getBoundingClientRect();
      if (event.clientX - rect.left < rect.width / 2) hub.emitPrimary();
      else hub.emitSecondary();
      return;
    }

    const now = performance.now();
    hub.emitPrimary();
    if (now - lastTap < DOUBLE_TAP_MS) {
      hub.emitSecondary();
      lastTap = 0; // don't let a third tap chain into another double
    } else {
      lastTap = now;
    }
  };

  element.addEventListener('pointerdown', onPointerDown);
  return () => element.removeEventListener('pointerdown', onPointerDown);
}
