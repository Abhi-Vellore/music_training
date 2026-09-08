import type { Navigator, Screen } from './shell';
import { el } from './shell';
import { allSketches, saveSketch } from '../storage/sketches';
import { playSketch, type PlaybackHandle } from '../sandbox/sequencer';
import { startAudio } from '../audio/tone-setup';
import type { Sketch } from '../storage/types';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * For listening back on real speakers at home — sub-bass judgment on ANC
 * headphones is not trustworthy (plan section 7).
 */
export function reviewScreen(): Screen {
  let playback: PlaybackHandle | null = null;

  return {
    async render(root: HTMLElement, nav: Navigator) {
      const heading = el('h1', 'screen-title', 'This week');
      const list = el('div', 'sketch-list');
      const back = el('button', 'ghost-button', 'Back');
      root.append(heading, list, back);
      back.addEventListener('click', () => nav.back());

      const sketches = (await allSketches())
        .filter((s) => Date.now() - s.createdAt < WEEK_MS)
        .sort((a, b) => b.createdAt - a.createdAt);

      if (sketches.length === 0) {
        list.append(el('p', 'empty', 'No sketches yet. Make one on the train.'));
        return;
      }

      for (const sketch of sketches) {
        list.append(renderRow(sketch, (handle) => {
          playback?.stop();
          playback = handle;
        }));
      }
    },

    dispose() {
      playback?.stop();
      playback = null;
    },
  };
}

function renderRow(sketch: Sketch, adopt: (handle: PlaybackHandle | null) => void): HTMLElement {
  const row = el('div', 'sketch-row');
  const meta = el('div', 'sketch-meta');
  meta.append(
    el('p', 'sketch-constraint', sketch.constraint),
    el('p', 'sketch-sub', `${sketch.key} ${sketch.mode} · ${new Date(sketch.createdAt).toLocaleDateString()}`),
  );

  const play = el('button', 'primary-button', 'Play');
  const mark = el('button', 'ghost-button', sketch.reviewed ? 'Reviewed' : 'Mark reviewed');

  let local = sketch;
  let handle: PlaybackHandle | null = null;

  play.addEventListener('click', async () => {
    await startAudio();
    if (handle) {
      handle.stop();
      handle = null;
      adopt(null);
      play.textContent = 'Play';
      return;
    }
    handle = playSketch(local);
    adopt(handle);
    play.textContent = 'Stop';
  });

  mark.addEventListener('click', async () => {
    local = { ...local, reviewed: !local.reviewed };
    await saveSketch(local);
    mark.textContent = local.reviewed ? 'Reviewed' : 'Mark reviewed';
    row.classList.toggle('reviewed', local.reviewed);
  });

  if (sketch.reviewed) row.classList.add('reviewed');
  row.append(meta, play, mark);
  return row;
}
