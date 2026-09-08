import type { Navigator, Screen } from './shell';
import { el } from './shell';
import { runSession } from './session';

/** Train-mode drill runner: same engine as walk mode, with the screen attached. */
export function drillsScreen(): Screen {
  let session: ReturnType<typeof runSession> | null = null;

  return {
    render(root: HTMLElement, nav: Navigator) {
      const status = el('p', 'drill-status', 'Starting…');
      const host = el('div', 'drill-host');
      const surface = el('div', 'drill-surface');
      const detail = el('p', 'drill-detail', '');
      const answers = el('div', 'answer-row');
      const primary = el('button', 'answer-button', '');
      const secondary = el('button', 'answer-button', '');
      answers.append(primary, secondary);
      const back = el('button', 'ghost-button', 'End session');

      surface.append(host, answers);
      root.append(status, surface, detail, back);

      session = runSession({
        mode: 'train',
        surface: answers,
        drillHost: host,
        onProgress: (index, total, result) => {
          status.textContent = `Drill ${index + 1} of ${total}`;
          if (result) detail.textContent = result.detail;
        },
        onDrillStart: (drill) => {
          detail.textContent = drill.instructions;
          // Fretboard is answered on its own diagram, so the two buttons go away.
          answers.hidden = drill.answers === null;
          if (drill.answers) {
            primary.textContent = drill.answers[0];
            secondary.textContent = drill.answers[1];
          }
        },
      });

      session.finished.then((results) => {
        const correct = results.filter((r) => r.correct).length;
        status.textContent = results.length
          ? `Done — ${correct} of ${results.length} clean`
          : 'Session ended';
        answers.remove();
      });

      back.addEventListener('click', () => {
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
