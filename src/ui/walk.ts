import type { Navigator, Screen } from './shell';
import { el } from './shell';
import { runSession } from './session';
import type { DrillResult } from '../drills/engine';

/**
 * Deliberately almost blank. The screen is meant to be off and the phone in a
 * pocket; anything rendered here is a fallback, not the interface.
 */
export function walkScreen(): Screen {
  let session: ReturnType<typeof runSession> | null = null;

  return {
    render(root: HTMLElement, nav: Navigator) {
      const surface = el('div', 'walk-surface');
      const status = el('p', 'walk-status', 'Starting…');
      const detail = el('p', 'walk-detail', '');
      const stop = el('button', 'ghost-button', 'End session');

      surface.append(status, detail);
      root.append(surface, stop);

      const results: DrillResult[] = [];

      session = runSession({
        mode: 'walk',
        surface,
        drillHost: surface,
        onProgress: (index, total, result) => {
          status.textContent = `Drill ${index + 1} of ${total}`;
          if (result) {
            results.push(result);
            detail.textContent = result.detail;
          }
        },
      });

      session.finished.then((finalResults) => {
        const correct = finalResults.filter((r) => r.correct).length;
        status.textContent = finalResults.length
          ? `Done — ${correct} of ${finalResults.length} clean`
          : 'Session ended';
        detail.textContent = 'Screen off is fine. Tap end when you are above ground.';
      });

      stop.addEventListener('click', () => {
        session?.stop();
        nav.back();
      });
    },

    dispose() {
      session?.stop();
      session = null;
    },
  };
}
