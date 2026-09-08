import type { Navigator, Screen } from './shell';
import { el } from './shell';
import { constraintForDate } from '../sandbox/constraint';
import {
  MELODY_DEGREES,
  STEPS,
  STEPS_PER_BAR,
  generateSketch,
  playSketch,
  type PlaybackHandle,
} from '../sandbox/sequencer';
import { applyMutation, mutations } from '../sandbox/mutations';
import { romanNumeral } from '../theory/chords';
import { saveSketch } from '../storage/sketches';
import { startAudio } from '../audio/tone-setup';
import type { Sketch } from '../storage/types';

/** The six diatonic triads, labelled by function. No chord picker beyond these. */
const CHORD_CHOICES = [0, 1, 2, 3, 4, 5];

export function sandboxScreen(): Screen {
  let playback: PlaybackHandle | null = null;

  return {
    render(root: HTMLElement, nav: Navigator) {
      const constraint = constraintForDate();
      let sketch: Sketch = generateSketch(constraint, crypto.randomUUID());

      const header = el('header', 'sandbox-header');
      header.append(
        el('p', 'constraint', constraint.label),
        el('p', 'sandbox-key', `${sketch.key} ${sketch.mode}`),
      );

      const chordRow = el('div', 'chord-row');
      const grid = el('div', 'melody-grid');
      const mutationLabel = el('p', 'mutation-label', 'Opens pre-populated. Edit, do not originate.');

      const controls = el('div', 'sandbox-controls');
      const playButton = el('button', 'primary-button', 'Play');
      const mutateButton = el('button', 'primary-button', 'Mutate');
      const saveButton = el('button', 'primary-button', 'Save');
      const backButton = el('button', 'ghost-button', 'Back');
      controls.append(playButton, mutateButton, saveButton, backButton);

      root.append(header, chordRow, grid, mutationLabel, controls);

      const renderChords = () => {
        chordRow.innerHTML = '';
        sketch.chords.forEach((degree, bar) => {
          const button = el('button', 'chord-cell', romanNumeral(degree, sketch.mode));
          button.addEventListener('click', () => {
            const next = (CHORD_CHOICES.indexOf(degree) + 1) % CHORD_CHOICES.length;
            sketch = { ...sketch, chords: sketch.chords.map((d, i) => (i === bar ? CHORD_CHOICES[next] : d)) };
            renderChords();
          });
          chordRow.append(button);
        });
      };

      const renderGrid = () => {
        grid.innerHTML = '';
        for (const degree of MELODY_DEGREES) {
          for (let step = 0; step < STEPS; step++) {
            const cell = el('button', 'step-cell');
            cell.dataset.step = String(step);
            cell.dataset.degree = String(degree);
            if (sketch.melody[step] === degree) cell.classList.add('on');
            if (step % STEPS_PER_BAR === 0) cell.classList.add('bar-start');
            cell.addEventListener('click', () => {
              const melody = [...sketch.melody];
              // One note per step: the melody track is monophonic on purpose.
              melody[step] = melody[step] === degree ? null : degree;
              sketch = { ...sketch, melody };
              renderGrid();
            });
            grid.append(cell);
          }
        }
      };

      const highlightStep = (step: number) => {
        grid.querySelectorAll<HTMLElement>('.step-cell').forEach((cell) => {
          cell.classList.toggle('playing', Number(cell.dataset.step) === step);
        });
      };

      renderChords();
      renderGrid();

      playButton.addEventListener('click', async () => {
        await startAudio();
        if (playback) {
          playback.stop();
          playback = null;
          playButton.textContent = 'Play';
          highlightStep(-1);
          return;
        }
        playback = playSketch(sketch, highlightStep);
        playButton.textContent = 'Stop';
      });

      mutateButton.addEventListener('click', () => {
        const mutation = mutations[Math.floor(Math.random() * mutations.length)];
        sketch = applyMutation(sketch, mutation.name);
        // Naming what just happened is the lesson (plan 3.5).
        mutationLabel.textContent = mutation.name;
        header.querySelector('.sandbox-key')!.textContent = `${sketch.key} ${sketch.mode}`;
        renderChords();
        renderGrid();
        if (playback) {
          playback.stop();
          playback = playSketch(sketch, highlightStep);
        }
      });

      saveButton.addEventListener('click', async () => {
        await saveSketch({ ...sketch, createdAt: Date.now() });
        saveButton.textContent = 'Saved';
        setTimeout(() => (saveButton.textContent = 'Save'), 1200);
        // A fresh id so the next save is a new sketch, not an overwrite.
        sketch = { ...sketch, id: crypto.randomUUID() };
      });

      backButton.addEventListener('click', () => nav.back());
    },

    dispose() {
      playback?.stop();
      playback = null;
    },
  };
}
