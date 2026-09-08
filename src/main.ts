import './style.css';
import { createShell, el, type Screen } from './ui/shell';
import { walkScreen } from './ui/walk';
import { trainScreen } from './ui/train';
import { spikeScreen } from './ui/spike';
import { requestPersistence } from './storage/sketches';
import { startAudio } from './audio/tone-setup';

// Keeps IndexedDB from being evicted by iOS between commutes.
void requestPersistence();

/** Two buttons. That is the entire navigation (plan section 2). */
function launchScreen(): Screen {
  return {
    render(root, nav) {
      const walk = el('button', 'mode-button', 'Walk');
      const train = el('button', 'mode-button', 'Train');

      // Kicked off inside the gesture (which is what the autoplay policy wants)
      // but never awaited here — a device that won't start audio must still navigate.
      walk.addEventListener('click', () => {
        void startAudio();
        nav.go(walkScreen());
      });
      train.addEventListener('click', () => {
        void startAudio();
        nav.go(trainScreen());
      });

      // Diagnostic, not a feature. Delete this line once the spike has passed
      // on the phone and headphones you actually commute with.
      const spike = el('button', 'spike-link', 'Phase 0 spike');
      spike.addEventListener('click', () => {
        void startAudio();
        nav.go(spikeScreen());
      });

      root.append(walk, train, spike);
    },
  };
}

const root = document.querySelector<HTMLDivElement>('#app')!;
const nav = createShell(root);
nav.go(launchScreen());
