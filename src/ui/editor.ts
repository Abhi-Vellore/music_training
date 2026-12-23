import { h, clear, icon } from './dom';
import { PALETTE } from '../learn/palette';
import {
  ALL_DRUM_PRESETS,
  BASS_STYLES,
  CHORD_RHYTHMS,
  DRUM_KINDS,
  DRUM_LABEL,
  FEELS,
  FILLS,
  MELODY_ROWS,
  POP_PRESETS,
  STEPS_PER_BAR,
  chordAtStep,
  drumsFitEighths,
  drumsToEighths,
  drumsToSixteenths,
  lane16,
  newSection,
  noteAt,
  placeNote,
  removeNoteAt,
  sectionSteps,
  setBars,
  uid,
  usesSixteenths,
  type DrumKind,
  type Section,
  type Song,
} from '../song/model';
import { melodyMidi, render, voiceChord, bassPcFor } from '../song/render';
import {
  FUNCTION_FEEL,
  chordName,
  degreeName,
  fitsChord,
  functionOf,
  memberOf,
  mod,
  parseRoman,
  romanOf,
  type Chord,
  type Func,
} from '../theory/harmony';
import { currentStep, play, previewChord, previewDrum, previewMelody, stop } from '../audio/engine';
import type { Layer } from '../learn/types';

export type EditorOptions = {
  song: Song;
  layers: Layer[];
  onChange: (song: Song) => void;
  /** Studio allows resizing sections, presets and song settings; lessons keep the task fixed. */
  studio?: boolean;
  /**
   * Pop rhythm tools: the 16th grid, clap and open hat, fills, chord rhythm, the push and
   * swing. Always on in Studio; lessons turn them on once the course has taught them.
   */
  rhythmTools?: boolean;
};

export type EditorHandle = { el: HTMLElement; dispose: () => void; stopPlayback: () => void };

const LAYER_LABEL: Record<Layer, string> = { melody: 'Melody', chords: 'Chords', bass: 'Bass', drums: 'Drums', form: 'Song' };

const LENGTHS = [
  { len: 0.5, label: '¼ beat', fine: true },
  { len: 1, label: '½ beat', fine: false },
  { len: 2, label: '1 beat', fine: false },
  { len: 4, label: '2 beats', fine: false },
  { len: 8, label: 'Bar', fine: false },
];

const NEXT_HINT: Record<Func, { text: string; good: Func[] }> = {
  tonic: { text: 'From home, you can go anywhere. Moving away (ii, IV) or pulling (V) are the classic choices.', good: ['predominant', 'dominant', 'tonic'] },
  predominant: { text: 'A moving-away chord usually heads to a pull chord (V), or back home.', good: ['dominant', 'tonic'] },
  dominant: { text: 'A pull chord wants to go home: I (or vi for a surprise).', good: ['tonic'] },
  color: { text: 'Outside chords usually lead home or to V.', good: ['tonic', 'dominant'] },
};

const SECTION_NAMES = ['Verse', 'Chorus', 'Bridge', 'Pre-chorus', 'Intro', 'Outro'];
const KEYS = ['C', 'C#/Db', 'D', 'Eb', 'E', 'F', 'F#/Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Counting syllable for a step: 1 e & a, 2 e & a... (steps are eighths; halves are sixteenths). */
const count = (step: number) => {
  const pos = step - Math.floor(step / STEPS_PER_BAR) * STEPS_PER_BAR;
  const sub = Math.round(pos * 2) % 4;
  return sub === 0 ? String(Math.floor(pos / 2) + 1) : ['', 'e', '&', 'a'][sub];
};

export function songEditor(opts: EditorOptions): EditorHandle {
  let song = opts.song;
  const rich = !!(opts.studio || opts.rhythmTools);
  let sectionId = song.sections[0].id;
  let layer: Layer = opts.layers[0];
  let noteLen = 2;
  let selectedBar = 0;
  let keysOpen = false;
  let recording = false;
  let playing: 'loop' | 'song' | null = null;
  let playStep = -1;

  const root = h('div', { class: 'editor' });
  const sectionBar = h('div', { class: 'ed-sections' });
  const layerBar = h('div', { class: 'ed-layers', attrs: { role: 'tablist' } });
  const feedback = h('p', { class: 'ed-feedback', attrs: { 'aria-live': 'polite' } });
  const panel = h('div', { class: 'ed-panel' });
  const transport = h('div', { class: 'ed-transport' });
  root.append(sectionBar, layerBar, feedback, panel, transport);

  const section = (): Section => song.sections.find((s) => s.id === sectionId) ?? song.sections[0];
  const mode = () => song.mode;
  /** Sixteenth view: on when the section asks for it, and forced when anything sits on a sixteenth. */
  const fine = () => !!section().sixteenths || usesSixteenths(section());
  const unit = () => (fine() ? 0.5 : 1);
  const lenNow = () => (fine() ? noteLen : Math.max(1, noteLen));

  function setFine(on: boolean) {
    const s = section();
    if (!on && usesSixteenths(s)) {
      say('Some notes or hits sit on sixteenths, so this section stays on the 16th grid. Remove them to switch back.');
      return;
    }
    updateSection((x) => {
      const next: Section = { ...x, drums: on ? drumsToSixteenths(x.drums) : drumsFitEighths(x.drums) ? drumsToEighths(x.drums) : x.drums };
      if (on) next.sixteenths = true;
      else delete next.sixteenths;
      return next;
    });
    say(on ? 'Sixteenth grid: every beat splits into four (1 e & a). Short, syncopated pop rhythms live here.' : 'Eighth grid: every beat splits into two (1 &).');
  }

  function gridToggle(): HTMLElement {
    return h(
      'span',
      { class: 'seg' },
      h('button', { class: `chip small${fine() ? '' : ' active'}`, text: '8ths', onclick: () => fine() && setFine(false) }),
      h('button', { class: `chip small${fine() ? ' active' : ''}`, text: '16ths', onclick: () => !fine() && setFine(true) }),
    );
  }
  const say = (text: string) => (feedback.textContent = text);

  const commit = (next: Song, rerender = true) => {
    song = { ...next, updatedAt: Date.now() };
    opts.onChange(song);
    if (rerender) renderAll();
  };
  const updateSection = (fn: (s: Section) => Section, rerender = true) =>
    commit({ ...song, sections: song.sections.map((s) => (s.id === section().id ? fn(s) : s)) }, rerender);

  const chordLabel = (c: Chord, bass = 0) => chordName(c, song.key, mode(), bass);

  // --- Sections and layer tabs --------------------------------------------

  function renderSections() {
    const show = opts.studio || opts.layers.includes('form') || song.sections.length > 1;
    sectionBar.hidden = !show;
    if (!show) return;
    clear(
      sectionBar,
      ...song.sections.map((s) =>
        h('button', {
          class: `chip${s.id === section().id ? ' active' : ''}`,
          text: s.name,
          onclick: () => {
            sectionId = s.id;
            selectedBar = 0;
            renderAll();
          },
        }),
      ),
    );
  }

  function renderLayers() {
    layerBar.hidden = opts.layers.length < 2;
    clear(
      layerBar,
      ...opts.layers.map((l) =>
        h('button', {
          class: `tab${l === layer ? ' active' : ''}`,
          text: LAYER_LABEL[l],
          attrs: { role: 'tab', 'aria-selected': String(l === layer) },
          onclick: () => {
            layer = l;
            renderAll();
          },
        }),
      ),
    );
  }

  // --- Melody ---------------------------------------------------------------

  function explainNote(degree: number, step: number): string {
    const chord = chordAtStep(section(), step);
    const note = degreeName(degree, song.key, mode());
    const member = memberOf(degree, chord, mode());
    const name = chordLabel(chord);
    if (member) return `${note} over ${name}: the ${member} of the chord, so it sounds settled.`;
    const targets = [degree - 1, degree + 1]
      .filter((d) => fitsChord(d, chord, mode()))
      .map((d) => degreeName(d, song.key, mode()));
    return `${note} over ${name}: not in the chord, so it pulls. Stepping to ${targets.join(' or ') || 'a green note'} next releases it.`;
  }

  function melodyPanel(): HTMLElement {
    const s = section();
    const total = sectionSteps(s);
    const tools = h(
      'div',
      { class: 'roll-tools' },
      rich ? gridToggle() : null,
      h('span', { class: 'tool-label', text: 'New notes:' }),
      ...LENGTHS.filter((l) => !l.fine || fine()).map((l) =>
        h('button', {
          class: `chip small${lenNow() === l.len ? ' active' : ''}`,
          text: l.label,
          onclick: () => {
            noteLen = l.len;
            renderPanel();
          },
        }),
      ),
      h('button', {
        class: `chip small keys-toggle${keysOpen ? ' active' : ''}`,
        text: keysOpen ? 'Hide keyboard' : 'Keyboard',
        onclick: () => {
          keysOpen = !keysOpen;
          if (!keysOpen) recording = false;
          renderPanel();
          renderTransport();
        },
      }),
    );

    const u = unit();
    const positions = Array.from({ length: total / u }, (_, i) => i * u);
    const onBeat = (step: number) => step % 2 === 0;
    const grid = h('div', { class: `roll${fine() ? ' fine' : ''}`, style: `grid-template-columns: 2.6rem repeat(${positions.length}, var(--cell))` });
    grid.append(h('div', { class: 'roll-corner' }));
    for (let bar = 0; bar < s.bars; bar++) {
      const c = s.chords[bar];
      grid.append(
        h(
          'div',
          { class: `roll-chord func-${functionOf(c, mode())}`, style: `grid-column: span ${STEPS_PER_BAR / u}` },
          h('b', { text: chordLabel(c) }),
          h('small', { text: romanOf(c, mode()) + (s.push && bar > 0 ? ' · early' : '') }),
        ),
      );
    }
    grid.append(h('div', { class: 'roll-corner' }));
    for (const step of positions) {
      grid.append(h('div', { class: `roll-count${onBeat(step) ? '' : ' off'}${step % STEPS_PER_BAR === 0 ? ' bar-start' : ''}`, text: count(step) }));
    }

    for (const degree of MELODY_ROWS) {
      const tonic = mod(degree, 7) === 0;
      grid.append(h('div', { class: `roll-label${tonic ? ' tonic' : ''}`, text: degreeName(degree, song.key, mode()) }));
      for (const step of positions) {
        const chord = chordAtStep(s, step);
        const fits = fitsChord(degree, chord, mode());
        const hit = noteAt(s, step);
        const mine = hit && hit.degree === degree;
        const cls = ['cell'];
        if (fits) cls.push('fits');
        if (step % STEPS_PER_BAR === 0) cls.push('bar-start');
        if (onBeat(step)) cls.push('beat');
        if (mine) {
          const noteFits = fitsChord(hit.degree, chordAtStep(s, hit.step), mode());
          cls.push(hit.step === step ? 'on' : 'held', noteFits ? 'n-fit' : 'n-tension');
        }
        const bar = Math.floor(step / STEPS_PER_BAR);
        grid.append(
          h('button', {
            class: cls.join(' '),
            data: { step: String(step), degree: String(degree) },
            attrs: { 'aria-label': `${degreeName(degree, song.key, mode())}, ${count(step)} of bar ${bar + 1}${mine ? ', note' : ''}` },
            onclick: () => {
              if (mine) {
                updateSection((x) => removeNoteAt(x, step));
                say(`Removed ${degreeName(degree, song.key, mode())}.`);
              } else if (hit && hit.step === step) {
                // Tapping another row where a note starts moves it there and keeps its length,
                // so a rhythm tapped in first can be given its pitches afterwards.
                updateSection((x) => placeNote(x, step, degree, hit.len));
                say(`${explainNote(degree, step)} (Same rhythm, new pitch.)`);
                void previewMelody(melodyMidi(degree, song.key, mode()), (hit.len * 30) / song.bpm);
              } else {
                updateSection((x) => placeNote(x, step, degree, lenNow()));
                say(explainNote(degree, step));
                void previewMelody(melodyMidi(degree, song.key, mode()), (lenNow() * 30) / song.bpm);
              }
              selectedBar = bar;
            },
          }),
        );
      }
    }

    const scroller = h('div', { class: 'roll-scroll' }, grid);
    const legend = h(
      'p',
      { class: 'legend' },
      h('i', { class: 'swatch fit' }), ' in the chord: settled  ',
      h('i', { class: 'swatch tension' }), ' not in it: tension',
    );
    const parts: HTMLElement[] = [tools, scroller, legend];
    if (keysOpen) parts.push(keyboard());
    return h('div', { class: 'melody-panel' }, ...parts);
  }

  function keyboard(): HTMLElement {
    const s = section();
    const bar = playStep >= 0 ? Math.floor(playStep / STEPS_PER_BAR) : selectedBar;
    const chord = s.chords[bar % s.bars];
    const pads = h('div', { class: 'keys' });
    for (const degree of [5, 6, 7, 8, 9, 0, 1, 2, 3, 4]) {
      const fits = fitsChord(degree, chord, mode());
      pads.append(
        h(
          'button',
          {
            class: `key${fits ? ' fits' : ''}`,
            data: { degree: String(degree) },
            on: {
              pointerdown: (e) => {
                e.preventDefault();
                void previewMelody(melodyMidi(degree, song.key, mode()), (lenNow() * 30) / song.bpm);
                if (recording && playing === 'loop') {
                  // Live taps snap to eighths: Bluetooth and touch latency can exceed a sixteenth.
                  const at = currentStep();
                  if (at !== null) {
                    updateSection((x) => placeNote(x, at, degree, Math.max(1, lenNow())), false);
                    refreshRollOnly();
                  }
                }
              },
            },
          },
          h('b', { text: degreeName(degree, song.key, mode()) }),
          h('small', { text: String(mod(degree, 7) + 1) }),
        ),
      );
    }
    return h(
      'div',
      { class: 'keys-wrap' },
      h('p', { class: 'keys-hint', text: `Now: ${chordLabel(chord)}. Green keys are in this chord.${recording ? ' Recording: notes snap to the grid.' : ''}` }),
      pads,
    );
  }

  /** While recording, redraw the grid without rebuilding the keyboard under the finger. */
  function refreshRollOnly() {
    const scroller = panel.querySelector('.roll-scroll');
    const left = scroller?.scrollLeft ?? 0;
    const fresh = melodyPanel();
    const oldRoll = panel.querySelector('.roll-scroll');
    const newRoll = fresh.querySelector('.roll-scroll');
    if (oldRoll && newRoll) {
      oldRoll.replaceWith(newRoll);
      newRoll.scrollLeft = left;
      highlight();
    }
  }

  // --- Chords -----------------------------------------------------------------

  function chordsPanel(): HTMLElement {
    const s = section();
    const bars = h('div', { class: 'bars' });
    s.chords.forEach((c, i) => {
      bars.append(
        h(
          'button',
          {
            class: `bar-card func-${functionOf(c, mode())}${i === selectedBar ? ' active' : ''}`,
            data: { bar: String(i) },
            onclick: () => {
              selectedBar = i;
              void previewChord(voiceChord(c, song.key), 36 + mod(song.key + c.root - 36, 12));
              say(`${chordLabel(c)} (${romanOf(c, mode())}): ${FUNCTION_FEEL[functionOf(c, mode())]}.`);
              renderPanel();
            },
          },
          h('small', { text: `Bar ${i + 1}` }),
          h('b', { text: chordLabel(c) }),
          h('small', { text: romanOf(c, mode()) }),
        ),
      );
    });

    const prev = s.chords[(selectedBar - 1 + s.bars) % s.bars];
    const prevFunc = functionOf(prev, mode());
    const hint = selectedBar > 0 ? NEXT_HINT[prevFunc] : null;

    const groups = PALETTE[mode()].map((g) =>
      h(
        'div',
        { class: 'palette-group' },
        h('p', { class: 'palette-title', text: g.title }),
        h(
          'div',
          { class: 'palette' },
          ...g.chords.map((r) => {
            const c = parseRoman(r, mode());
            const f = functionOf(c, mode());
            const current = romanOf(s.chords[selectedBar], mode()) === romanOf(c, mode());
            const suggested = hint?.good.includes(f) && g.title === 'In the key';
            return h(
              'button',
              {
                class: `chord-chip func-${f}${current ? ' active' : ''}${suggested ? ' suggested' : ''}`,
                onclick: () => {
                  updateSection((x) => ({ ...x, chords: x.chords.map((old, i) => (i === selectedBar ? c : old)) }));
                  void previewChord(voiceChord(c, song.key), 36 + mod(song.key + c.root - 36, 12));
                  say(`Bar ${selectedBar + 1} is now ${chordLabel(c)} (${romanOf(c, mode())}): ${FUNCTION_FEEL[f]}. Melody colors updated to match.`);
                },
              },
              h('b', { text: chordLabel(c) }),
              h('small', { text: romanOf(c, mode()) }),
            );
          }),
        ),
      ),
    );

    const legend = h(
      'p',
      { class: 'legend' },
      h('i', { class: 'swatch f-tonic' }), ' home ',
      h('i', { class: 'swatch f-predominant' }), ' moving away ',
      h('i', { class: 'swatch f-dominant' }), ' pull home ',
      h('i', { class: 'swatch f-color' }), ' outside color',
    );

    const parts: (HTMLElement | null)[] = [bars, legend];
    if (rich) parts.push(chordRhythmControls());
    if (opts.studio) {
      parts.push(
        h(
          'div',
          { class: 'row' },
          h('span', { class: 'tool-label', text: 'Bars in this section:' }),
          ...[2, 4, 8].map((n) =>
            h('button', {
              class: `chip small${s.bars === n ? ' active' : ''}`,
              text: String(n),
              onclick: () => {
                selectedBar = Math.min(selectedBar, n - 1);
                updateSection((x) => setBars(x, n));
              },
            }),
          ),
        ),
      );
    }
    parts.push(h('p', { class: 'palette-hint', text: hint ? `After ${chordLabel(prev)}: ${hint.text} Suggestions are outlined.` : `Pick a chord for bar ${selectedBar + 1}.` }));
    parts.push(...groups);
    return h('div', { class: 'chords-panel' }, ...parts.filter((p): p is HTMLElement => !!p));
  }

  function chordRhythmControls(): HTMLElement {
    const s = section();
    const current = CHORD_RHYTHMS.find((r) => r.id !== 'held' && r.pattern === s.comp)?.id ?? (s.comp ? 'custom' : 'held');
    return h(
      'div',
      { class: 'comp-controls' },
      h('p', { class: 'tool-label', text: 'Chord rhythm' }),
      h(
        'div',
        { class: 'row wrap' },
        ...CHORD_RHYTHMS.map((r) =>
          h('button', {
            class: `chip small${current === r.id ? ' active' : ''}`,
            text: r.label,
            title: r.hint,
            onclick: () => {
              updateSection((x) => {
                const next = { ...x };
                if (r.id === 'held') delete next.comp;
                else next.comp = r.pattern;
                return next;
              });
              say(`${r.label}: ${r.hint}. Press Play to hear it.`);
            },
          }),
        ),
      ),
      h(
        'div',
        { class: 'row wrap' },
        h('button', {
          class: `chip small push-toggle${s.push ? ' active' : ''}`,
          text: s.push ? 'Push: on' : 'Push: off',
          attrs: { 'aria-pressed': String(!!s.push) },
          onclick: () => {
            updateSection((x) => {
              const next = { ...x };
              if (x.push) delete next.push;
              else next.push = true;
              return next;
            });
            say(
              s.push
                ? 'Push off: every chord changes right on beat 1.'
                : 'Push on: each chord (and its bass note) arrives an eighth early, on the last "&" before the bar line. The melody grid colors follow it.',
            );
          },
        }),
      ),
    );
  }

  // --- Bass -------------------------------------------------------------------

  function bassPanel(): HTMLElement {
    const s = section();
    const styles = h(
      'div',
      { class: 'row wrap' },
      ...BASS_STYLES.map((b) =>
        h('button', {
          class: `chip${s.bass === b.id ? ' active' : ''}`,
          text: b.label,
          title: b.hint,
          onclick: () => {
            updateSection((x) => ({ ...x, bass: b.id }));
            say(`${b.label}: ${b.hint}. Press Play to hear it.`);
          },
        }),
      ),
    );
    const rows = s.chords.map((c, bar) =>
      h(
        'div',
        { class: 'inv-row' },
        h('span', { class: 'inv-bar', text: `Bar ${bar + 1}` }),
        ...['Root', '3rd', '5th'].map((label, member) =>
          h(
            'button',
            {
              class: `chip small${(s.inversions[bar] ?? 0) === member ? ' active' : ''}`,
              onclick: () => {
                updateSection((x) => ({ ...x, inversions: x.inversions.map((v, i) => (i === bar ? member : v)) }));
                const bassPc = bassPcFor(c, member);
                void previewChord(voiceChord(c, song.key), 36 + mod(song.key + bassPc - 36, 12));
                say(member === 0 ? `${chordLabel(c)} with its root in the bass: solid and grounded.` : `${chordLabel(c, member)}: the ${label} is in the bass. Slash chords make smooth, stepping bass lines.`);
              },
            },
            h('b', { text: chordLabel(c, member) }),
            h('small', { text: label }),
          ),
        ),
      ),
    );
    return h(
      'div',
      { class: 'bass-panel' },
      h('p', { class: 'tool-label', text: 'Style' }),
      styles,
      h('p', { class: 'tool-label', text: 'Bass note for each bar' }),
      ...rows,
    );
  }

  // --- Drums ------------------------------------------------------------------

  function setHit(kind: DrumKind, pos16: number, value: string) {
    updateSection((x) => {
      const chars = [...lane16(x.drums[kind])];
      chars[pos16] = value;
      const wide = { ...drumsToSixteenths(x.drums), [kind]: chars.join('') };
      return { ...x, drums: fine() ? wide : drumsToEighths(wide) };
    });
  }

  function drumsPanel(): HTMLElement {
    const s = section();
    const kinds = rich ? DRUM_KINDS : (['hat', 'snare', 'kick'] as DrumKind[]);
    const u = unit();
    const perRow = 8;
    const cellsPerBar = STEPS_PER_BAR / u;
    // A sixteenth bar is 16 cells: too small across a phone, so it is drawn as two rows of eight.
    const halves = cellsPerBar / perRow;
    const blocks: HTMLElement[] = [];
    for (let half = 0; half < halves; half++) {
      const grid = h('div', { class: 'drum-grid' });
      grid.append(h('span', { class: 'drum-half', text: halves > 1 ? (half === 0 ? 'Beats 1–2' : 'Beats 3–4') : '' }));
      for (let i = 0; i < perRow; i++) {
        const step = (half * perRow + i) * u;
        grid.append(h('span', { class: `roll-count${step % 2 === 0 ? '' : ' off'}`, text: count(step) }));
      }
      for (const kind of kinds) {
        grid.append(h('span', { class: 'drum-label', text: DRUM_LABEL[kind] }));
        const lane = lane16(s.drums[kind]);
        for (let i = 0; i < perRow; i++) {
          const step = (half * perRow + i) * u;
          const pos16 = step * 2;
          const c = lane[pos16];
          const on = c !== '.';
          const roll = c === 'r';
          grid.append(
            h('button', {
              class: `drum-cell${on ? ' on' : ''}${roll ? ' hat-roll' : ''}${step % 2 === 0 ? ' beat' : ''} lane-${kind}`,
              data: { step: String(step), kind },
              attrs: { 'aria-label': `${DRUM_LABEL[kind]} on ${count(step)}${roll ? ', roll' : on ? ', on' : ''}` },
              onclick: () => {
                // In the 16th grid a hi-hat cycles off → hit → roll → off; everything else toggles.
                const next = kind === 'hat' && fine() ? (c === '.' ? 'x' : c === 'x' ? 'r' : '.') : on ? '.' : 'x';
                setHit(kind, pos16, next);
                if (next !== '.') void previewDrum(kind);
                if (next === 'r') say('Hi-hat roll: two quick hits in one sixteenth. Trap and modern pop sprinkle these in.');
              },
            }),
          );
        }
      }
      blocks.push(grid);
    }

    const parts: HTMLElement[] = [];
    parts.push(
      h(
        'div',
        { class: 'row wrap' },
        rich ? gridToggle() : null,
        h('span', { class: 'tool-label', text: 'One bar, repeated through the whole section.' }),
      ),
      ...blocks,
    );
    if (rich) {
      parts.push(
        h('p', { class: 'tool-label', text: 'Last bar' }),
        h(
          'div',
          { class: 'row wrap' },
          ...FILLS.map((f) =>
            h('button', {
              class: `chip small${(s.fill ?? 'none') === f.id ? ' active' : ''}`,
              text: f.label,
              title: f.hint,
              onclick: () => {
                updateSection((x) => {
                  const next = { ...x };
                  if (f.id === 'none') delete next.fill;
                  else next.fill = f.id;
                  return next;
                });
                say(`${f.label}: ${f.hint}.`);
              },
            }),
          ),
        ),
      );
      parts.push(drumPads());
    }
    if (opts.studio) {
      parts.push(
        h('p', { class: 'tool-label', text: 'Start from a groove' }),
        h(
          'div',
          { class: 'row wrap' },
          ...ALL_DRUM_PRESETS.map((p) =>
            h('button', {
              class: 'chip small',
              text: p.label,
              onclick: () => {
                const pop = POP_PRESETS.includes(p);
                const swingIt = p.id === 'shuffle' && !song.swing;
                updateSection((x) => {
                  const next: Section = { ...x, drums: pop ? p.drums : x.sixteenths ? drumsToSixteenths(p.drums) : p.drums };
                  if (pop) next.sixteenths = true;
                  return next;
                });
                if (swingIt) commit({ ...song, swing: 1 });
                say(`${p.label} loaded.${swingIt ? ' Feel set to Shuffle (Song tab).' : ''} Edit any hit to make it yours.`);
              },
            }),
          ),
        ),
      );
    }
    return h('div', { class: 'drums-panel' }, ...parts);
  }

  /** Finger-drum pads: tap to hear, or record into the bar while the loop plays. */
  function drumPads(): HTMLElement {
    const pads = h('div', { class: 'drum-pads' });
    for (const kind of ['kick', 'snare', 'clap', 'hat', 'open'] as DrumKind[]) {
      pads.append(
        h('button', {
          class: `drum-pad lane-${kind}`,
          text: DRUM_LABEL[kind],
          data: { kind },
          on: {
            pointerdown: (e) => {
              e.preventDefault();
              void previewDrum(kind);
              if (recording && playing === 'loop') {
                const at = currentStep();
                if (at === null) return;
                const pos16 = (at % STEPS_PER_BAR) * 2;
                setHit(kind, pos16, 'x');
              }
            },
          },
        }),
      );
    }
    return h(
      'div',
      { class: 'pads-wrap' },
      h('p', { class: 'keys-hint', text: recording ? 'Recording: hits snap to the nearest eighth and repeat every bar.' : 'Drum pads: tap to play. Press Record to tap a beat in while the loop plays.' }),
      pads,
    );
  }

  // --- Song form --------------------------------------------------------------

  function formPanel(): HTMLElement {
    const settings = h(
      'div',
      { class: 'settings' },
      opts.studio
        ? h('label', { class: 'field' }, 'Title', h('input', {
            value: song.title,
            on: { change: (e) => commit({ ...song, title: (e.target as HTMLInputElement).value || 'Untitled song' }) },
          }))
        : null,
      h(
        'label',
        { class: 'field' },
        'Key',
        (() => {
          const sel = h('select', {
            on: { change: (e) => commit({ ...song, key: Number((e.target as HTMLSelectElement).value) }) },
          });
          KEYS.forEach((k, i) => sel.append(h('option', { text: k, value: String(i) })));
          sel.value = String(song.key);
          return sel;
        })(),
      ),
      h(
        'label',
        { class: 'field' },
        'Tempo',
        h(
          'span',
          { class: 'stepper' },
          h('button', { class: 'chip small', text: '−', onclick: () => commit({ ...song, bpm: Math.max(50, song.bpm - 5) }) }),
          h('b', { class: 'bpm', text: `${song.bpm} BPM` }),
          h('button', { class: 'chip small', text: '+', onclick: () => commit({ ...song, bpm: Math.min(180, song.bpm + 5) }) }),
        ),
      ),
      rich
        ? h(
            'div',
            { class: 'field' },
            'Feel',
            h(
              'span',
              { class: 'row wrap' },
              ...FEELS.map((f) =>
                h('button', {
                  class: `chip small${(song.swing ?? 0) === f.swing ? ' active' : ''}`,
                  text: f.label,
                  title: f.hint,
                  onclick: () => {
                    const next = { ...song };
                    if (f.swing) next.swing = f.swing;
                    else delete next.swing;
                    commit(next);
                    say(`${f.label}: ${f.hint}.`);
                  },
                }),
              ),
            ),
          )
        : null,
    );

    const sections = song.sections.map((s) =>
      h(
        'div',
        { class: `section-row${s.id === section().id ? ' active' : ''}` },
        h('input', {
          class: 'section-name',
          value: s.name,
          attrs: { 'aria-label': 'Section name' },
          on: {
            change: (e) => {
              const name = (e.target as HTMLInputElement).value.trim() || s.name;
              commit({ ...song, sections: song.sections.map((x) => (x.id === s.id ? { ...x, name } : x)) });
            },
          },
        }),
        h('small', { text: `${s.bars} bars` }),
        h('button', {
          class: 'chip small',
          text: 'Edit',
          onclick: () => {
            sectionId = s.id;
            layer = opts.layers.includes('melody') ? 'melody' : opts.layers[0];
            renderAll();
          },
        }),
        h('button', {
          class: 'chip small',
          text: 'Copy',
          onclick: () => {
            const copy = { ...s, id: uid('sec'), name: `${s.name} 2` };
            commit({ ...song, sections: [...song.sections, copy] });
          },
        }),
        song.sections.length > 1
          ? h('button', {
              class: 'chip small danger',
              text: 'Remove',
              onclick: () => {
                if (!confirm(`Remove the ${s.name} section?`)) return;
                const sections2 = song.sections.filter((x) => x.id !== s.id);
                if (sectionId === s.id) sectionId = sections2[0].id;
                commit({ ...song, sections: sections2, arrangement: song.arrangement.filter((id) => id !== s.id) });
              },
            })
          : null,
      ),
    );

    const addSection = h(
      'div',
      { class: 'row wrap add-section' },
      h('span', { class: 'tool-label', text: 'New section:' }),
      ...SECTION_NAMES.map((name) =>
        h('button', {
          class: 'chip small',
          text: `+ ${name}`,
          onclick: () => {
            const prog = mode() === 'major' ? (name === 'Bridge' ? 'IV V iii vi' : 'I IV V I') : name === 'Bridge' ? 'VI VII III VI' : 'i iv v i';
            const s = newSection(name, prog.split(' ').map((r) => parseRoman(r, mode())));
            commit({ ...song, sections: [...song.sections, s], arrangement: [...song.arrangement, s.id] });
            say(`Added a ${name}. It's also been added to the end of the song order below.`);
          },
        }),
      ),
    );

    const order = h('div', { class: 'arrangement' });
    song.arrangement.forEach((id, i) => {
      const s = song.sections.find((x) => x.id === id);
      if (!s) return;
      const move = (dir: number) => {
        const arr = [...song.arrangement];
        const j = i + dir;
        if (j < 0 || j >= arr.length) return;
        [arr[i], arr[j]] = [arr[j], arr[i]];
        commit({ ...song, arrangement: arr });
      };
      order.append(
        h(
          'div',
          { class: 'arr-item' },
          h('span', { class: 'arr-num', text: String(i + 1) }),
          h('b', { text: s.name }),
          h('button', { class: 'chip small', text: '↑', attrs: { 'aria-label': `Move ${s.name} earlier` }, onclick: () => move(-1) }),
          h('button', { class: 'chip small', text: '↓', attrs: { 'aria-label': `Move ${s.name} later` }, onclick: () => move(1) }),
          h(
            'button',
            {
              class: 'chip small',
              attrs: { 'aria-label': `Take ${s.name} out of the order` },
              onclick: () => commit({ ...song, arrangement: song.arrangement.filter((_, k) => k !== i) }),
            },
            icon('close'),
          ),
        ),
      );
    });

    const addToOrder = h(
      'div',
      { class: 'row wrap add-order' },
      h('span', { class: 'tool-label', text: 'Add to song order:' }),
      ...song.sections.map((s) =>
        h('button', {
          class: 'chip small',
          text: `+ ${s.name}`,
          onclick: () => commit({ ...song, arrangement: [...song.arrangement, s.id] }),
        }),
      ),
    );

    return h(
      'div',
      { class: 'form-panel' },
      settings,
      h('p', { class: 'tool-label', text: 'Sections' }),
      ...sections,
      addSection,
      h('p', { class: 'tool-label', text: 'Song order (top to bottom)' }),
      order,
      addToOrder,
    );
  }

  // --- Transport and playhead -------------------------------------------------

  function highlight() {
    panel.querySelectorAll<HTMLElement>('.playing').forEach((n) => n.classList.remove('playing'));
    if (playStep < 0) return;
    // The clock ticks in sixteenths; the eighth grid shows the eighth each tick falls in.
    const shown = fine() ? playStep : Math.floor(playStep);
    const cells = panel.querySelectorAll<HTMLElement>(`.cell[data-step="${shown}"]`);
    cells.forEach((n) => n.classList.add('playing'));
    panel.querySelectorAll<HTMLElement>(`.drum-cell[data-step="${shown % STEPS_PER_BAR}"]`).forEach((n) => n.classList.add('playing'));
    const bar = Math.floor(playStep / STEPS_PER_BAR);
    panel.querySelectorAll<HTMLElement>(`.bar-card[data-bar="${bar}"]`).forEach((n) => n.classList.add('playing'));
    const scroller = panel.querySelector<HTMLElement>('.roll-scroll');
    const cell = cells[0];
    if (scroller && cell) {
      const left = cell.offsetLeft - scroller.scrollLeft;
      if (left < 48 || left > scroller.clientWidth - 40) scroller.scrollLeft = cell.offsetLeft - 60;
    }
    if (keysOpen && playStep % STEPS_PER_BAR === 0) {
      const wrap = panel.querySelector('.keys-wrap');
      wrap?.replaceWith(keyboard());
    }
  }

  function startPlayback(kind: 'loop' | 'song') {
    // Stop first so the previous run's end callback can't clear the new state.
    stop();
    playing = kind;
    const id = kind === 'loop' ? section().id : undefined;
    void play(() => render(song, id), {
      loop: true,
      onStep: (step) => {
        if (kind === 'song') {
          const r = render(song);
          const mark = [...r.marks].reverse().find((m) => step >= m.start);
          if (mark && mark.sectionId !== section().id) {
            sectionId = mark.sectionId;
            renderAll();
          }
          playStep = mark ? step - mark.start : -1;
        } else {
          playStep = step;
        }
        highlight();
      },
      onEnd: () => {
        playing = null;
        recording = false;
        playStep = -1;
        highlight();
        renderTransport();
      },
    });
    renderTransport();
  }

  function stopPlayback() {
    stop();
    playing = null;
    recording = false;
    playStep = -1;
    highlight();
    renderTransport();
  }

  function renderTransport() {
    const multi = song.arrangement.length > 1;
    const loopBtn = h('button', {
      class: `play-button${playing === 'loop' ? ' playing' : ''}`,
      text: playing === 'loop' ? 'Stop' : multi ? `Play ${section().name}` : 'Play',
      onclick: () => (playing === 'loop' ? stopPlayback() : startPlayback('loop')),
    });
    const parts: HTMLElement[] = [loopBtn];
    if (multi) {
      parts.push(
        h('button', {
          class: `ghost-button${playing === 'song' ? ' playing' : ''}`,
          text: playing === 'song' ? 'Stop' : 'Play song',
          onclick: () => (playing === 'song' ? stopPlayback() : startPlayback('song')),
        }),
      );
    }
    if ((layer === 'melody' && keysOpen) || (layer === 'drums' && rich)) {
      parts.push(
        h(
          'button',
          {
            class: `ghost-button record${recording ? ' on' : ''}`,
            onclick: () => {
              recording = !recording;
              if (recording && playing !== 'loop') startPlayback('loop');
              say(
                !recording
                  ? 'Recording off.'
                  : layer === 'drums'
                    ? 'Recording: tap the pads along with the loop. Tap a square in the grid to remove a hit.'
                    : 'Recording: play the keyboard along with the loop. Tap a note in the grid to remove it.',
              );
              renderTransport();
              if (layer === 'drums') panel.querySelector('.pads-wrap')?.replaceWith(drumPads());
              else panel.querySelector('.keys-wrap')?.replaceWith(keyboard());
            },
          },
          icon('dot', '0.8em'),
          recording ? ' Recording' : ' Record',
        ),
      );
    }
    clear(transport, ...parts);
  }

  function renderPanel() {
    const scroller = panel.querySelector('.roll-scroll');
    const left = scroller?.scrollLeft ?? 0;
    const builders: Record<Layer, () => HTMLElement> = {
      melody: melodyPanel,
      chords: chordsPanel,
      bass: bassPanel,
      drums: drumsPanel,
      form: formPanel,
    };
    clear(panel, builders[layer]());
    const fresh = panel.querySelector('.roll-scroll');
    if (fresh) fresh.scrollLeft = left;
    highlight();
  }

  function renderAll() {
    renderSections();
    renderLayers();
    renderPanel();
    renderTransport();
  }

  say(
    layer === 'melody'
      ? 'Tap the grid to add notes. Green squares are in the chord above them.'
      : layer === 'chords'
        ? 'Tap a bar, then pick its chord from the palette.'
        : layer === 'drums'
          ? 'Tap squares to add drum hits.'
          : layer === 'bass'
            ? 'Pick a bass style, and optionally which chord note sits in the bass.'
            : 'Build the song from sections.',
  );
  renderAll();

  return {
    el: root,
    stopPlayback,
    dispose: () => {
      if (playing) stop();
    },
  };
}
