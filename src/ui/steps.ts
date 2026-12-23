import { h, clear, icon } from './dom';
import { songEditor } from './editor';
import { play, previewMelody, stop, currentStep, unlockAudio } from '../audio/engine';
import { songFromSpec } from '../song/notation';
import { melodyMidi, render, type Rendered } from '../song/render';
import { STEPS_PER_BAR, type Song } from '../song/model';
import { checkRule, jamScore, ruleText } from '../learn/rules';
import type { ComposeStep, ConceptStep, JamStep, Question } from '../learn/types';
import { chordName, degreeName, fitsChord } from '../theory/harmony';
import { getSong, saveSong } from '../storage/songs';

export type StepHandle = { el: HTMLElement; dispose: () => void };

/** End-to-end tests set localStorage.e2e = '1' to expose answers and a step skipper. */
export const E2E = (() => {
  try {
    return localStorage.getItem('e2e') === '1';
  } catch {
    return false;
  }
})();

/** A play/stop button for a one-shot clip that resets itself when the clip ends. */
export function clipButton(label: string, clip: () => Rendered, cls = 'listen-button'): HTMLButtonElement {
  let playing = false;
  const btn = h('button', { class: cls, text: `▶ ${label}` });
  const reset = () => {
    playing = false;
    btn.textContent = `▶ ${label}`;
    btn.classList.remove('playing');
  };
  btn.addEventListener('click', () => {
    if (playing) {
      stop();
      return;
    }
    stop();
    playing = true;
    btn.textContent = `■ ${label}`;
    btn.classList.add('playing');
    void play(clip, { loop: false, onEnd: reset });
  });
  return btn;
}

export function conceptStep(step: ConceptStep, done: () => void): StepHandle {
  const el = h(
    'div',
    { class: 'step concept' },
    h('h2', { text: step.title }),
    ...step.body.map((p) => h('p', { text: p })),
    step.examples?.length
      ? h(
          'div',
          { class: 'examples' },
          ...step.examples.map((ex) => {
            const song = songFromSpec(ex.spec);
            return clipButton(ex.label, () => render(song));
          }),
        )
      : null,
    h('button', { class: 'primary-button continue', text: 'Continue', onclick: done }),
  );
  return { el, dispose: stop };
}

export type QuizRunnerOptions = {
  title: string;
  rounds: number;
  pass: number;
  next: () => Question;
  onAnswer?: (correct: boolean) => void;
  onFinish: (passed: boolean) => void;
  finishLabel?: string;
};

export function quizRunner(o: QuizRunnerOptions): StepHandle {
  const el = h('div', { class: 'step quiz' });
  let round = 0;
  let score = 0;
  let q: Question | null = null;

  const intro = () => {
    clear(
      el,
      h('h2', { text: o.title }),
      h('p', { class: 'muted', text: `${o.rounds} questions. Use headphones if you can.${o.pass > 0 ? ` You need ${o.pass} right to pass.` : ''} You can replay each one as often as you like.` }),
      h('button', {
        class: 'primary-button big',
        text: 'Start',
        onclick: () => {
          void unlockAudio();
          ask();
        },
      }),
    );
  };

  const ask = () => {
    q = o.next();
    const question = q;
    const replay = clipButton('Play again', () => question.clip, 'listen-button big');
    const explain = h('p', { class: 'explain', hidden: true });
    const nextBtn = h('button', { class: 'primary-button', hidden: true, text: round + 1 >= o.rounds ? 'See results' : 'Next' });
    const options = h('div', { class: 'options' });
    question.options.forEach((label, i) => {
      options.append(
        h('button', {
          class: 'option',
          text: label,
          attrs: E2E && i === question.answer ? { 'data-correct': '' } : undefined,
          onclick: () => {
            if (!explain.hidden) return;
            const correct = i === question.answer;
            if (correct) score++;
            o.onAnswer?.(correct);
            options.querySelectorAll('button').forEach((b, j) => {
              b.classList.add(j === question.answer ? 'right' : j === i ? 'wrong' : 'dim');
            });
            explain.textContent = `${correct ? 'Yes!' : 'Not quite.'} ${question.explain}`;
            explain.className = `explain ${correct ? 'good' : 'bad'}`;
            explain.hidden = false;
            nextBtn.hidden = false;
          },
        }),
      );
    });
    nextBtn.addEventListener('click', () => {
      stop();
      round++;
      if (round >= o.rounds) results();
      else ask();
    });
    clear(
      el,
      h('div', { class: 'quiz-head' }, h('span', { text: `Question ${round + 1} of ${o.rounds}` }), h('span', { text: `${score} right` })),
      h('div', { class: 'meter' }, h('i', { style: `width:${(round / o.rounds) * 100}%` })),
      h('h2', { class: 'prompt', text: question.prompt }),
      replay,
      options,
      explain,
      nextBtn,
    );
    replay.click();
  };

  const results = () => {
    const passed = score >= o.pass;
    clear(
      el,
      h('h2', { text: passed ? 'Nice ear.' : 'Almost there.' }),
      h('p', { class: 'score', text: `${score} / ${o.rounds}` }),
      h('p', { class: 'muted', text: passed ? 'That is a pass.' : `You need ${o.pass} to pass. New questions each time, so another round is real practice.` }),
      passed
        ? h('button', { class: 'primary-button big', text: o.finishLabel ?? 'Continue', onclick: () => o.onFinish(true) })
        : h('button', {
            class: 'primary-button big',
            text: 'Try again',
            onclick: () => {
              round = 0;
              score = 0;
              ask();
            },
          }),
    );
  };

  intro();
  return { el, dispose: stop };
}

export function composeStep(step: ComposeStep, done: () => void): StepHandle {
  let song: Song = songFromSpec(step.start);
  const checks = h('ul', { class: 'checklist' });
  const carry = step.carry;
  let disposed = false;
  let touched = false;
  const continueBtn = h('button', {
    class: 'primary-button continue',
    text: 'Continue',
    disabled: true,
    onclick: async () => {
      if (carry) {
        clearTimeout(saveTimer);
        saveTimer = undefined;
        await saveSong({ ...song, id: carry.id, title: carry.title });
      }
      done();
    },
  });
  const saved = h('span', { class: 'muted small', text: carry ? `This builds "${carry.title}" in Studio. It saves as you go.` : '' });
  // Capstone steps autosave (debounced) so closing the lesson never loses work.
  let ready = !carry;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    if (saveTimer === undefined || !carry) return;
    clearTimeout(saveTimer);
    saveTimer = undefined;
    void saveSong({ ...song, id: carry.id, title: carry.title });
  };
  const autosave = () => {
    if (!carry || !ready) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 400);
  };
  const saveBtn = carry
    ? null
    : h('button', {
        class: 'ghost-button',
        text: 'Save to My Songs',
        onclick: async () => {
          await saveSong({ ...song, title: step.title });
          saved.textContent = 'Saved. Find it in Studio.';
        },
      });

  const refresh = () => {
    const results = step.rules.map((r) => checkRule(song, r));
    clear(
      checks,
      ...step.rules.map((r, i) =>
        h('li', { class: results[i] ? 'ok' : '' }, h('span', { class: 'tick' }, icon(results[i] ? 'check' : 'ring')), ruleText(r)),
      ),
    );
    const all = results.every(Boolean);
    continueBtn.disabled = !all;
    continueBtn.textContent = all ? 'Done: continue' : 'Continue';
  };

  const editorHost = h('div');
  let editor: ReturnType<typeof songEditor> | null = null;
  const mountEditor = () => {
    editor?.dispose();
    editor = songEditor({
      song,
      layers: step.layers,
      rhythmTools: step.rhythmTools,
      onChange: (s) => {
        song = s;
        touched = true;
        refresh();
        autosave();
      },
    });
    clear(editorHost, editor.el);
    refresh();
  };
  mountEditor();
  // Leaving the app (switching away on a phone, closing the tab) saves immediately.
  const onHide = () => flush();
  if (carry) {
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onHide);
    // Pick up the song from the previous capstone lesson, unless the user has already started editing.
    void getSong(carry.id).then((prev) => {
      ready = true;
      if (!prev || disposed || touched) return;
      song = carry.from ? carry.from(prev) : prev;
      mountEditor();
    });
  }

  const solution = songFromSpec(step.solution);
  const el = h(
    'div',
    { class: 'step compose' },
    h('h2', { text: step.title }),
    h('p', { text: step.brief }),
    h('p', { class: 'tool-label', text: 'Goals (they tick off as you go)' }),
    checks,
    editorHost,
    h('div', { class: 'row wrap end' }, clipButton('Hear an example answer', () => render(solution), 'ghost-button'), saveBtn, saved),
    continueBtn,
  );
  return {
    el,
    dispose: () => {
      disposed = true;
      flush();
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
      editor?.dispose();
      stop();
    },
  };
}

export function jamStep(step: JamStep, done: () => void): StepHandle {
  const song = songFromSpec(step.spec);
  const s = song.sections[0];
  const taps: { step: number; degree: number }[] = [];
  let playing = false;
  let bar = 0;

  const now = h('p', { class: 'jam-now' });
  const stats = h('p', { class: 'jam-stats' });
  const pads = h('div', { class: 'keys big' });
  const continueBtn = h('button', { class: 'primary-button continue', text: 'Continue', disabled: true, onclick: () => (stop(), done()) });

  const drawPads = () => {
    const chord = s.chords[bar];
    now.textContent = playing ? `Now playing: ${chordName(chord, song.key, song.mode)}` : `Press Start, then play along. First chord: ${chordName(chord, song.key, song.mode)}`;
    clear(
      pads,
      ...[5, 6, 7, 8, 9, 0, 1, 2, 3, 4].map((degree) =>
        h(
          'button',
          {
            class: `key${fitsChord(degree, chord, song.mode) ? ' fits' : ''}`,
            on: {
              pointerdown: (e) => {
                e.preventDefault();
                void previewMelody(melodyMidi(degree, song.key, song.mode), 0.4);
                const at = currentStep();
                if (playing && at !== null) {
                  taps.push({ step: at, degree });
                  drawStats();
                }
              },
            },
          },
          h('b', { text: degreeName(degree, song.key, song.mode) }),
        ),
      ),
    );
  };

  const drawStats = () => {
    const score = jamScore(song, taps);
    const pct = Math.round(score.ratio * 100);
    stats.textContent = `${score.notes} of ${step.notes} notes · ${pct}% green (goal ${Math.round(step.chordToneRatio * 100)}%)`;
    const ok = score.notes >= step.notes && score.ratio >= step.chordToneRatio;
    continueBtn.disabled = !ok;
    if (ok) continueBtn.textContent = 'Done: continue';
  };

  const toggle = h('button', {
    class: 'play-button',
    text: 'Start the loop',
    onclick: () => {
      if (playing) {
        stop();
        return;
      }
      playing = true;
      toggle.textContent = 'Stop';
      void play(() => render(song), {
        loop: true,
        onStep: (st) => {
          const b = Math.floor(st / STEPS_PER_BAR);
          if (b !== bar) {
            bar = b;
            drawPads();
          }
        },
        onEnd: () => {
          playing = false;
          toggle.textContent = 'Start the loop';
          drawPads();
        },
      });
      drawPads();
    },
  });

  drawPads();
  drawStats();
  const el = h('div', { class: 'step jam' }, h('h2', { text: step.title }), h('p', { text: step.brief }), toggle, now, pads, stats, continueBtn);
  return { el, dispose: stop };
}
