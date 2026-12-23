import type { Screen } from './shell';
import { el } from './shell';
import { STEPS, STEPS_PER_BAR, playSketch, type PlaybackHandle } from '../sandbox/sequencer';
import { chordName, resolutionsOf, roleInChord, romanNumeral, triadNoteNames } from '../theory/chords';
import { degreeToNoteName } from '../theory/scales';
import { playChord, playNote } from '../audio/synths';
import { audioNow, startAudio } from '../audio/tone-setup';
import type { Sketch } from '../storage/types';

const KEY = 'C';
const MODE = 'major' as const;
const BPM = 96;
const ROWS = [7, 6, 5, 4, 3, 2, 1, 0];
const BARS_PER_LINE = 2;
const STORAGE_KEY = 'compose-loop-v1';

const PROGRESSIONS = [
  { name: 'Pop anthem', chords: [0, 4, 5, 3] },
  { name: 'Fifties', chords: [0, 5, 3, 4] },
  { name: 'Emotional', chords: [5, 3, 0, 4] },
  { name: 'Classic', chords: [0, 3, 4, 0] },
  { name: 'Jazz turn', chords: [1, 4, 0, 0] },
];

type Loop = { chords: number[]; melody: (number | null)[] };

/** Every starting note sits on a chord tone, so the first thing heard sounds right. */
function starterMelody(chords: number[]): (number | null)[] {
  const melody: (number | null)[] = Array(STEPS).fill(null);
  chords.forEach((chord, bar) => {
    melody[bar * STEPS_PER_BAR] = (chord + 2) % 7;
    melody[bar * STEPS_PER_BAR + 2] = chord % 7;
  });
  return melody;
}

function loadLoop(): Loop {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (saved?.chords?.length === 4 && saved?.melody?.length === STEPS) return saved;
  } catch {
    // Fall through to a fresh loop.
  }
  const chords = PROGRESSIONS[0].chords;
  return { chords: [...chords], melody: starterMelody(chords) };
}

function saveLoop(loop: Loop): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loop));
  } catch {
    // Private mode or full storage: the loop just won't survive a reload.
  }
}

const noteLetter = (degree: number) => degreeToNoteName(degree, KEY, MODE).replace(/\d+$/, '');
const chordLabel = (degree: number) => chordName(degree, KEY, MODE);
const chordNotes = (degree: number) => triadNoteNames(degree, KEY, MODE).map((n) => n.replace(/\d+$/, ''));

function explainNote(degree: number, chord: number): string {
  const note = noteLetter(degree);
  const name = chordLabel(chord);
  const role = roleInChord(degree, chord);
  if (role) return `${note} over ${name}: it's the ${role} of the chord, so it sounds settled.`;
  const targets = resolutionsOf(degree, chord).map(noteLetter).join(' or ');
  return `${note} over ${name}: not in the chord, so it pulls. Moving to ${targets} next releases that pull.`;
}

export function composeScreen(): Screen {
  let playback: PlaybackHandle | null = null;

  return {
    render(root: HTMLElement) {
      let loop = loadLoop();
      let editingBar: number | null = null;

      const asSketch = (): Sketch => ({
        id: 'compose',
        createdAt: 0,
        constraint: '',
        key: KEY,
        mode: MODE,
        bpm: BPM,
        chords: loop.chords,
        melody: loop.melody,
        reviewed: false,
      });

      const header = el('header', 'compose-header');
      header.append(
        el('h1', 'screen-title', 'Make a loop'),
        el('p', 'compose-sub', 'Tap squares to add notes. Tap a chord name to change it. Press Play to hear it loop.'),
      );

      const progRow = el('div', 'prog-row');
      const lines = el('div', 'compose-lines');
      const explain = el('p', 'compose-explain', 'Green squares are notes in the chord above them. Start there.');
      const swapRow = el('div', 'swap-row');
      swapRow.hidden = true;

      const legend = el('div', 'legend');
      const legendIn = el('span', 'legend-item');
      legendIn.append(el('i', 'swatch swatch-in'), document.createTextNode('In the chord: settled'));
      const legendOut = el('span', 'legend-item');
      legendOut.append(el('i', 'swatch swatch-out'), document.createTextNode('Not in it: tension'));
      legend.append(legendIn, legendOut);

      const controls = el('div', 'compose-controls');
      const playButton = el('button', 'play-button', 'Play');
      const clearButton = el('button', 'ghost-button', 'Clear notes');
      controls.append(playButton, clearButton);

      root.append(header, progRow, explain, legend, swapRow, lines, controls);

      const commit = (next: Loop) => {
        loop = next;
        saveLoop(loop);
        renderAll();
      };

      const preview = (degree: number | null, chord: number) => {
        void startAudio().then(() => {
          const t = audioNow() + 0.05;
          // While the loop plays, the chord is already sounding underneath.
          if (!playback) playChord(triadNoteNames(chord, KEY, MODE, 3), '4n', t);
          if (degree !== null) playNote(degreeToNoteName(degree, KEY, MODE, 5), '8n', t);
        });
      };

      const renderProgressions = () => {
        progRow.innerHTML = '';
        for (const prog of PROGRESSIONS) {
          const chip = el('button', 'prog-chip');
          const active = prog.chords.every((c, i) => loop.chords[i] === c);
          chip.classList.toggle('active', active);
          chip.append(
            el('span', 'prog-name', prog.name),
            el('span', 'prog-numerals', prog.chords.map((c) => romanNumeral(c, MODE)).join(' ')),
          );
          chip.addEventListener('click', () => {
            editingBar = null;
            commit({ chords: [...prog.chords], melody: starterMelody(prog.chords) });
            explain.textContent = `${prog.name}: ${prog.chords.map(chordLabel).join(' → ')}. The melody was reset to sit on chord notes.`;
            preview(null, prog.chords[0]);
          });
          progRow.append(chip);
        }
      };

      const renderLines = () => {
        lines.innerHTML = '';
        for (let first = 0; first < loop.chords.length; first += BARS_PER_LINE) {
          const line = el('section', 'compose-line');

          const chordBar = el('div', 'line-chords');
          chordBar.append(el('span', 'row-label', ''));
          for (let bar = first; bar < first + BARS_PER_LINE; bar++) {
            const chord = loop.chords[bar];
            const button = el('button', 'chord-name');
            button.classList.toggle('editing', editingBar === bar);
            button.append(
              el('span', 'chord-big', chordLabel(chord)),
              el('span', 'chord-small', `bar ${bar + 1} · ${romanNumeral(chord, MODE)}`),
            );
            button.addEventListener('click', () => {
              editingBar = editingBar === bar ? null : bar;
              renderAll();
              preview(null, chord);
              if (editingBar !== null) {
                explain.textContent = `${chordLabel(chord)} is made of ${chordNotes(chord).join(', ')}. Pick a different chord for bar ${bar + 1} below.`;
              }
            });
            chordBar.append(button);
          }
          line.append(chordBar);

          const grid = el('div', 'line-grid');
          for (const degree of ROWS) {
            grid.append(el('span', 'row-label', noteLetter(degree)));
            for (let col = 0; col < BARS_PER_LINE * STEPS_PER_BAR; col++) {
              const step = first * STEPS_PER_BAR + col;
              const bar = Math.floor(step / STEPS_PER_BAR);
              const chord = loop.chords[bar];
              const inChord = roleInChord(degree, chord) !== null;
              const on = loop.melody[step] === degree;

              const cell = el('button', 'note-cell');
              cell.dataset.step = String(step);
              cell.setAttribute('aria-label', `${noteLetter(degree)}, beat ${(step % STEPS_PER_BAR) + 1} of bar ${bar + 1}`);
              cell.classList.toggle('fits', inChord);
              cell.classList.toggle('on', on);

              cell.addEventListener('click', () => {
                const melody = [...loop.melody];
                melody[step] = on ? null : degree;
                commit({ ...loop, melody });
                if (on) {
                  explain.textContent = `Removed ${noteLetter(degree)}.`;
                } else {
                  explain.textContent = explainNote(degree, chord);
                  preview(degree, chord);
                }
              });
              grid.append(cell);
            }
          }
          line.append(grid);
          lines.append(line);
        }
      };

      const renderSwap = () => {
        swapRow.innerHTML = '';
        swapRow.hidden = editingBar === null;
        if (editingBar === null) return;
        const bar = editingBar;
        swapRow.append(el('p', 'swap-title', `Chord for bar ${bar + 1}:`));
        const chips = el('div', 'swap-chips');
        for (let degree = 0; degree < 6; degree++) {
          const chip = el('button', 'swap-chip');
          chip.classList.toggle('active', loop.chords[bar] === degree);
          chip.append(el('span', 'chord-big', chordLabel(degree)), el('span', 'chord-small', romanNumeral(degree, MODE)));
          chip.addEventListener('click', () => {
            const chords = loop.chords.map((c, i) => (i === bar ? degree : c));
            commit({ ...loop, chords });
            preview(null, degree);
            explain.textContent = `Bar ${bar + 1} is now ${chordLabel(degree)} (${chordNotes(degree).join(', ')}). The green squares moved to match.`;
          });
          chips.append(chip);
        }
        swapRow.append(chips);
      };

      const renderAll = () => {
        renderProgressions();
        renderLines();
        renderSwap();
      };

      const highlightStep = (step: number) => {
        lines.querySelectorAll<HTMLElement>('.note-cell').forEach((cell) => {
          cell.classList.toggle('playing', Number(cell.dataset.step) === step);
        });
      };

      renderAll();

      playButton.addEventListener('click', async () => {
        if (playback) {
          playback.stop();
          playback = null;
          playButton.textContent = 'Play';
          playButton.classList.remove('playing');
          highlightStep(-1);
          return;
        }
        await startAudio();
        playback = playSketch(asSketch, highlightStep);
        playButton.textContent = 'Stop';
        playButton.classList.add('playing');
      });

      clearButton.addEventListener('click', () => {
        commit({ ...loop, melody: Array(STEPS).fill(null) });
        explain.textContent = 'Cleared. Try one green note in each bar first.';
      });
    },

    dispose() {
      playback?.stop();
      playback = null;
    },
  };
}
