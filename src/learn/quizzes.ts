import {
  FUNCTION_FEEL,
  QUALITY_LABEL,
  chordName,
  diatonic,
  functionOf,
  intervalsOf,
  keyName,
  mod,
  parseProgression,
  parseRoman,
  type Chord,
  type Mode,
  type Quality,
} from '../theory/harmony';
import { DRUM_PRESETS, POP_PRESETS, BASS_STYLES, CHORD_RHYTHMS, type BassStyle } from '../song/model';
import { loop, songFromSpec } from '../song/notation';
import { melodyMidi, render, voiceChord, type PlayEvent, type Rendered } from '../song/render';
import { pick, shuffle, type Question, type Rng } from './types';

const ev = (step: number, dur: number, kind: PlayEvent['kind'], midi: number[] = []): PlayEvent => ({ step, dur, kind, midi });

function clip(bpm: number, events: PlayEvent[], total?: number): Rendered {
  const end = total ?? Math.max(...events.map((e) => e.step + e.dur));
  return { bpm, total: end, events, marks: [] };
}

function bassOf(chord: Chord, key: number): number {
  return 36 + mod(key + chord.root - 36, 12);
}

function chordEvents(chord: Chord, key: number, step: number, dur: number): PlayEvent[] {
  return [ev(step, dur, 'pad', voiceChord(chord, key)), ev(step, dur, 'bass', [bassOf(chord, key)])];
}

/** I–IV–V–I (or i–iv–V–i) so the ear knows where home is before the question. */
function keyContext(key: number, mode: Mode): PlayEvent[] {
  const prog = parseProgression(mode === 'major' ? 'I IV V I' : 'i iv V i', mode);
  return prog.flatMap((c, i) => chordEvents(c, key, i * 3, 3));
}

/** Correct answer plus distractors from the pool, shuffled. */
function choose(rng: Rng, correct: string, pool: string[], n = 4): { options: string[]; answer: number } {
  const others = shuffle(rng, pool.filter((p) => p !== correct)).slice(0, n - 1);
  const options = shuffle(rng, [correct, ...others]);
  return { options, answer: options.indexOf(correct) };
}

/** Two-way questions keep their natural order so the buttons don't swap around. */
function fixed(options: string[], correct: string): { options: string[]; answer: number } {
  return { options, answer: options.indexOf(correct) };
}

const DEGREE_LABEL: Record<Mode, string[]> = {
  major: ['1 · do', '2 · re', '3 · mi', '4 · fa', '5 · sol', '6 · la', '7 · ti'],
  minor: ['1 · do', '2 · re', '♭3 · me', '4 · fa', '5 · sol', '♭6 · le', '♭7 · te'],
};

const DEGREE_FEEL: Record<Mode, string[]> = {
  major: [
    'home: completely at rest',
    'right next door to home; it wants to step down to 1',
    'warm and stable, the 3rd of the home chord',
    'tense; it leans down to 3',
    'strong and open: stable, but not home',
    'soft, a little wistful; it often steps down to 5',
    'the leading tone: it pulls hard up to 1',
  ],
  minor: [
    'home: at rest, but darker than major',
    'unsettled; it wants to fall back to 1',
    'the dark, stable note that makes the key minor',
    'tense; it leans down to ♭3',
    'strong and open: stable, but not home',
    'heavy and sad; it sinks down to 5',
    'a gentle lean up toward home',
  ],
};

const INTERVAL_NAMES: Record<number, string> = {
  1: 'Half step',
  2: 'Whole step (2nd)',
  3: 'Minor 3rd',
  4: 'Major 3rd',
  5: 'Perfect 4th',
  7: 'Perfect 5th',
  9: 'Major 6th',
  12: 'Octave',
};

const INTERVAL_HINT: Record<number, string> = {
  1: 'the smallest step, tense and close ("Jaws")',
  2: 'one scale step, like do→re',
  3: 'a dark skip, the start of a minor chord',
  4: 'a bright skip, the start of a major chord',
  5: 'open and bold, like "Here Comes the Bride"',
  7: 'wide, strong and hollow, like the start of "Twinkle Twinkle"',
  9: 'a sweet, wide leap, like "My Bonnie"',
  12: 'the same note name, higher',
};

const randomKey = (rng: Rng) => Math.floor(rng() * 12);

const dots = (pattern: string) => [...pattern].map((c) => (c === 'x' ? '●' : '·')).join(' ');

// --- Rhythm -----------------------------------------------------------------

function tempo(rng: Rng): Question {
  // Clip runs at 240 BPM in eighths; a "beat" of 3, 4, 5 or 6 steps gives 160–80 BPM.
  const spans = shuffle(rng, [3, 4, 5, 6]).slice(0, 2);
  const events: PlayEvent[] = [];
  let at = 0;
  for (const span of spans) {
    for (let b = 0; b < 8; b++) {
      events.push(ev(at + b * span, 1, b % 2 ? 'snare' : 'kick'), ev(at + b * span, 1, 'hat'));
    }
    at += 8 * span + 6;
  }
  const faster = spans[0] < spans[1] ? 'First' : 'Second';
  return {
    prompt: 'Two drum beats. Which one is faster?',
    clip: clip(240, events, at),
    ...fixed(['First', 'Second'], faster),
    explain: `The ${faster.toLowerCase()} one had less time between beats. Tempo is just how close together the beats are.`,
  };
}

function meter(rng: Rng): Question {
  const beats = pick(rng, [3, 4]);
  const key = randomKey(rng);
  const prog = parseProgression('I IV V I', 'major');
  const events: PlayEvent[] = [];
  for (let bar = 0; bar < 4; bar++) {
    const start = bar * beats * 2;
    events.push(...chordEvents(prog[bar], key, start, 2));
    for (let b = 0; b < beats; b++) events.push(ev(start + b * 2, 1, b === 0 ? 'kick' : 'hat'));
  }
  const correct = beats === 3 ? '3 beats per bar' : '4 beats per bar';
  return {
    prompt: 'Count from each chord change (the "1"). How many beats are in each bar?',
    clip: clip(130, events),
    ...fixed(['3 beats per bar', '4 beats per bar'], correct),
    explain:
      beats === 3
        ? 'ONE-two-three, ONE-two-three: a waltz feel. Most pop is in 4, but 3 gives a lilting, swaying feel.'
        : 'ONE-two-three-four: almost every pop, rock and dance song counts in 4.',
  };
}

function randomRhythm(rng: Rng, sync: boolean): string {
  for (;;) {
    const p = Array.from({ length: 8 }, (_, i) => {
      if (i === 0) return 'x';
      const odd = i % 2 === 1;
      return rng() < (odd ? (sync ? 0.45 : 0.15) : 0.55) ? 'x' : '.';
    }).join('');
    const hits = [...p].filter((c) => c === 'x').length;
    if (hits >= 3 && hits <= 6 && (!sync || /x/.test(p[1] + p[3] + p[5] + p[7]))) return p;
  }
}

function mutateRhythm(rng: Rng, p: string): string {
  const chars = [...p];
  const i = 1 + Math.floor(rng() * 7);
  chars[i] = chars[i] === 'x' ? '.' : 'x';
  if (rng() < 0.5) {
    const j = 1 + Math.floor(rng() * 7);
    if (j !== i) chars[j] = chars[j] === 'x' ? '.' : 'x';
  }
  return chars.join('');
}

function rhythm(rng: Rng, params: { sync?: boolean } = {}): Question {
  const pattern = randomRhythm(rng, !!params.sync);
  const distractors = new Set<string>();
  while (distractors.size < 2) {
    const d = mutateRhythm(rng, pattern);
    if (d !== pattern) distractors.add(d);
  }
  const events: PlayEvent[] = [];
  for (let rep = 0; rep < 2; rep++) {
    const off = rep * 8;
    for (let i = 0; i < 8; i += 2) events.push(ev(off + i, 1, 'hat'));
    [...pattern].forEach((c, i) => c === 'x' && events.push(ev(off + i, 1, 'melody', [72])));
  }
  const labels = [pattern, ...distractors].map(dots);
  return {
    prompt: 'Which rhythm did you hear? Each dot is half a beat; the tick marks the beats.',
    clip: clip(100, events, 16),
    ...choose(rng, dots(pattern), labels, 3),
    explain: `It was ${dots(pattern)}. Count "1 & 2 & 3 & 4 &" and notice which slots have a note.`,
  };
}

function syncopation(rng: Rng): Question {
  const sync = rng() < 0.5;
  const key = randomKey(rng);
  const onBeat = ['0-2-4-2-', '4-4-2-0-', '0-0-2-4-', '2-2-1-0-'];
  const offBeat = ['0.2-4-2-', '0-.2-.4-', '.0-2-.4-', '4.2-1.0-'];
  const melody = pick(rng, sync ? offBeat : onBeat);
  const song = songFromSpec(loop('I I', { key, melody: melody + melody, drums: 'rock', bass: 'roots' }));
  return {
    prompt: 'Is this melody on the beat, or does it land between beats?',
    clip: render(song),
    ...fixed(['On the beat', 'Syncopated (between beats)'], sync ? 'Syncopated (between beats)' : 'On the beat'),
    explain: sync
      ? 'Some notes start on an "&" and hold across the beat. That push-and-pull is syncopation, and it is what makes a melody groove.'
      : 'Every note starts on a beat. Solid and simple; great for chants and hooks.',
  };
}

function groove(rng: Rng, params: { pool?: string[] } = {}): Question {
  const pool = (params.pool as string[] | undefined) ?? ['rock', 'four', 'half', 'funk'];
  const id = pick(rng, pool);
  const preset = DRUM_PRESETS.find((p) => p.id === id)!;
  const song = songFromSpec(loop('I I', { key: randomKey(rng), drums: id, bass: 'off' }));
  const labels = pool.map((p) => DRUM_PRESETS.find((d) => d.id === p)!.label);
  const why: Record<string, string> = {
    rock: 'kick on 1 and 3, snare on 2 and 4: the backbeat under most rock and pop',
    four: 'a kick on every beat: the pulse of house, disco and dance-pop',
    half: 'the snare only on beat 3, so it feels half as fast: hip-hop and big ballads',
    ballad: 'just kick on 1 and snare on 3, leaving lots of space',
    funk: 'the kick lands between the beats, so it feels syncopated',
  };
  return {
    prompt: 'Which groove is this?',
    clip: render(song),
    ...fixed(labels, preset.label),
    explain: `${preset.label}: ${why[id]}.`,
  };
}

// --- Pop rhythm ---------------------------------------------------------------

function subdivision(rng: Rng): Question {
  const sixteen = rng() < 0.5;
  const hat = sixteen ? 'xxxxxxxxxxxxxxxx' : 'x.x.x.x.x.x.x.x.';
  const song = songFromSpec(
    loop('I I', { key: randomKey(rng), bpm: 84 + Math.floor(rng() * 16), bass: 'off', drums: { kick: 'x.......x.x.....', snare: '....x.......x...', hat } }),
  );
  return {
    prompt: 'Is the hi-hat playing eighth notes or sixteenth notes?',
    clip: render(song),
    ...fixed(['Eighths (1 & 2 &)', 'Sixteenths (1 e & a)'], sixteen ? 'Sixteenths (1 e & a)' : 'Eighths (1 & 2 &)'),
    explain: sixteen
      ? 'Four hats per beat: 1 e & a. Sixteenths make a slow tempo feel busy and modern, the trick behind most pop and R&B grooves.'
      : 'Two hats per beat: 1 & 2 &. Eighths feel open and steady; the classic pop-rock hat.',
  };
}

function swingFeel(rng: Rng): Question {
  const swung = rng() < 0.5;
  const song = songFromSpec(
    loop('I IV', { key: randomKey(rng), bpm: 92, swing: swung ? 1 : 0, drums: 'rock', melody: '0-2-4-2- 3-3-2-1-', bass: 'pulse' }),
  );
  return {
    prompt: 'Straight or swung?',
    clip: render(song),
    ...fixed(['Straight', 'Swung'], swung ? 'Swung' : 'Straight'),
    explain: swung
      ? 'The off-beats came late: long-short, long-short. That lilt is swing (or shuffle), all over pop from Motown to modern R&B.'
      : 'Every eighth note was even: tight and driving. Most pop-rock and dance music is straight.',
  };
}

function pushFeel(rng: Rng): Question {
  const pushed = rng() < 0.5;
  const prog = pick(rng, ['I V vi IV', 'vi IV I V', 'I vi IV V']);
  const song = songFromSpec(loop(prog, { key: randomKey(rng), bpm: 100, push: pushed, comp: 'beats', bass: 'roots', drums: 'rock' }));
  return {
    prompt: 'Do the chords change right on beat 1, or arrive early?',
    clip: render(song),
    ...fixed(['On beat 1', 'Pushed (early)'], pushed ? 'Pushed (early)' : 'On beat 1'),
    explain: pushed
      ? 'Each new chord landed an eighth note before the bar line. That push (anticipation) makes a progression lean forward; you hear it in countless pop choruses.'
      : 'Each chord changed exactly on beat 1: square and stable.',
  };
}

function chordRhythm(rng: Rng, params: { pool?: string[] } = {}): Question {
  const pool = (params.pool as string[] | undefined) ?? ['held', 'offbeats', 'pump', '332'];
  const id = pick(rng, pool);
  const rhythm = CHORD_RHYTHMS.find((r) => r.id === id)!;
  const song = songFromSpec(loop('I V vi IV', { key: randomKey(rng), bpm: 100, comp: id, bass: 'roots', drums: { kick: 'x...x...', snare: '..x...x.', hat: '........' } }));
  return {
    prompt: 'How are the chords being played?',
    clip: render(song),
    ...fixed(pool.map((p) => CHORD_RHYTHMS.find((r) => r.id === p)!.label), rhythm.label),
    explain: `${rhythm.label}: ${rhythm.hint}.`,
  };
}

function popGroove(rng: Rng, params: { pool?: string[] } = {}): Question {
  const pool = (params.pool as string[] | undefined) ?? ['pop16', 'dance', 'trap', 'dembow'];
  const id = pick(rng, pool);
  const preset = POP_PRESETS.find((p) => p.id === id)!;
  const bpm = { pop16: 96, dance: 122, trap: 140, dembow: 94, shuffle: 100 }[id] ?? 100;
  const song = songFromSpec(loop('vi IV', { key: randomKey(rng), bpm, drums: id, bass: 'kick', sixteenths: true }));
  const why: Record<string, string> = {
    pop16: 'backbeat on 2 and 4 with sixteenth hats: the default modern pop groove',
    dance: 'kick on every beat with an open hat on every "&": house, disco and dance-pop',
    trap: 'a clap only on beat 3, so it feels half as fast, while hats race in sixteenths and rolls',
    dembow: 'kick on every beat and a snare on the 3-3-2 dembow rhythm: reggaeton and Latin pop',
    shuffle: 'a simple backbeat with swung eighths',
  };
  return {
    prompt: 'Which pop groove is this?',
    clip: render(song),
    ...fixed(pool.map((p) => POP_PRESETS.find((d) => d.id === p)!.label), preset.label),
    explain: `${preset.label}: ${why[id]}.`,
  };
}

// --- Pitch and melody -------------------------------------------------------

function upDown(rng: Rng, params: { maxGap?: number } = {}): Question {
  const maxGap = (params.maxGap as number) ?? 12;
  const first = 55 + Math.floor(rng() * 18);
  const gap = 1 + Math.floor(rng() * maxGap);
  const up = rng() < 0.5;
  const second = up ? first + gap : first - gap;
  return {
    prompt: 'Was the second note higher or lower than the first?',
    clip: clip(90, [ev(0, 3, 'melody', [first]), ev(4, 4, 'melody', [second])]),
    ...fixed(['Higher', 'Lower'], up ? 'Higher' : 'Lower'),
    explain: `${up ? 'Higher' : 'Lower'}, by ${gap} half step${gap > 1 ? 's' : ''}. ${gap <= 2 ? 'Small moves are the hardest to hear; listen for the direction.' : ''}`,
  };
}

function stepLeap(rng: Rng): Question {
  const key = randomKey(rng);
  const start = Math.floor(rng() * 5);
  const leap = rng() < 0.5;
  const move = (leap ? 2 + Math.floor(rng() * 4) : 1) * (rng() < 0.5 ? 1 : -1);
  const a = melodyMidi(start, key, 'major');
  const b = melodyMidi(start + move, key, 'major');
  return {
    prompt: 'Did the melody move by step (to the next note) or leap (skip over notes)?',
    clip: clip(90, [ev(0, 3, 'melody', [a]), ev(4, 4, 'melody', [b])]),
    ...fixed(['Step', 'Leap'], leap ? 'Leap' : 'Step'),
    explain: leap
      ? `A leap of ${Math.abs(move) + 1} scale notes. Leaps add drama; most melodies use them sparingly.`
      : 'A step to the neighboring scale note. Most of any good melody moves by step.',
  };
}

function contour(rng: Rng): Question {
  const key = randomKey(rng);
  const shapes: Record<string, number[][]> = {
    'Rising': [[0, 1, 2, 4, 5], [-1, 0, 2, 3, 4], [2, 3, 4, 5, 7]],
    'Falling': [[7, 5, 4, 2, 0], [5, 4, 3, 2, 1], [4, 2, 1, 0, -1]],
    'Arch (up, then down)': [[0, 2, 4, 2, 0], [1, 3, 5, 4, 2], [0, 4, 5, 4, 1]],
    'Valley (down, then up)': [[4, 2, 0, 2, 4], [5, 3, 1, 2, 4], [7, 4, 2, 4, 5]],
  };
  const name = pick(rng, Object.keys(shapes));
  const degrees = pick(rng, shapes[name]);
  const events = degrees.map((d, i) => ev(i * 2, 2, 'melody', [melodyMidi(d, key, 'major')]));
  return {
    prompt: 'What shape did the melody make?',
    clip: clip(110, events),
    ...fixed(Object.keys(shapes), name),
    explain: `${name}. Contour is the first thing listeners remember about a melody, before any exact notes.`,
  };
}

function sameDifferent(rng: Rng): Question {
  const key = randomKey(rng);
  const base = Array.from({ length: 4 }, () => Math.floor(rng() * 7));
  const same = rng() < 0.5;
  const second = [...base];
  if (!same) {
    const i = 1 + Math.floor(rng() * 3);
    second[i] = base[i] + (rng() < 0.5 ? 1 : -1) * (1 + Math.floor(rng() * 2));
  }
  const events = [
    ...base.map((d, i) => ev(i * 2, 2, 'melody', [melodyMidi(d, key, 'major')])),
    ...second.map((d, i) => ev(10 + i * 2, 2, 'melody', [melodyMidi(d, key, 'major')])),
  ];
  return {
    prompt: 'Two short melodies. Were they the same or different?',
    clip: clip(110, events),
    ...fixed(['Same', 'Different'], same ? 'Same' : 'Different'),
    explain: same
      ? 'Identical. Holding a melody in your head long enough to compare is the core skill of writing variations.'
      : 'One note changed. Small changes to a repeated idea are how songwriters keep things familiar but fresh.',
  };
}

function homeNote(rng: Rng): Question {
  const key = randomKey(rng);
  const finished = rng() < 0.5;
  const prog = parseProgression(finished ? 'I IV V I' : 'I IV I V', 'major');
  const endings = finished ? [[4, 2, 1, 0], [2, 3, 1, 0], [5, 4, 6, 7]] : [[0, 2, 3, 1], [2, 1, 3, 4], [0, 2, 4, 6]];
  const line = pick(rng, endings);
  const events = [
    ...prog.flatMap((c, i) => chordEvents(c, key, i * 4, 4)),
    ...line.map((d, i) => ev(i * 4, i === 3 ? 6 : 4, 'melody', [melodyMidi(d, key, 'major')])),
  ];
  return {
    prompt: 'Does this phrase sound finished, or does it want to keep going?',
    clip: clip(100, events, 18),
    ...fixed(['Finished (home)', 'Unfinished (wants more)'], finished ? 'Finished (home)' : 'Unfinished (wants more)'),
    explain: finished
      ? 'It landed on the home note over the home chord: a full stop.'
      : 'It stopped on the V chord, away from home. Your ear expects one more step to resolve it.',
  };
}

function degree(rng: Rng, params: { pool?: number[]; mode?: Mode } = {}): Question {
  const mode = (params.mode as Mode) ?? 'major';
  const pool = (params.pool as number[]) ?? [0, 1, 2, 3, 4, 5, 6];
  const key = randomKey(rng);
  const target = pick(rng, pool);
  const events = [...keyContext(key, mode), ev(14, 6, 'melody', [melodyMidi(target, key, mode)])];
  const labels = pool.map((d) => DEGREE_LABEL[mode][d]);
  return {
    prompt: `Here's ${keyName(key, mode)}, then one note. Which scale step is it?`,
    clip: clip(120, events),
    ...fixed(labels, DEGREE_LABEL[mode][target]),
    explain: `${DEGREE_LABEL[mode][target]}: ${DEGREE_FEEL[mode][target]}.`,
  };
}

function interval(rng: Rng, params: { pool?: number[] } = {}): Question {
  const pool = (params.pool as number[]) ?? [2, 4, 7, 12];
  const size = pick(rng, pool);
  const root = 55 + Math.floor(rng() * 10);
  const events = [ev(0, 3, 'melody', [root]), ev(4, 3, 'melody', [root + size]), ev(8, 6, 'melody', [root, root + size])];
  return {
    prompt: 'Two notes, one after the other, then together. How far apart are they?',
    clip: clip(100, events),
    ...fixed(pool.map((p) => INTERVAL_NAMES[p]), INTERVAL_NAMES[size]),
    explain: `${INTERVAL_NAMES[size]}: ${INTERVAL_HINT[size]}.`,
  };
}

function motif(rng: Rng, params: { pool?: string[] } = {}): Question {
  const pool = (params.pool as string[]) ?? ['Repeat', 'Sequence (moved)', 'Inversion (flipped)', 'Something new'];
  const kind = pick(rng, pool);
  const key = randomKey(rng);
  const shapes = [[0, 1, 2, 0], [2, 4, 3, 2], [4, 2, 3, 1], [0, 2, 1, 4]];
  const a = pick(rng, shapes).map((d) => d + 1);
  let b: number[];
  if (kind === 'Repeat') b = a;
  else if (kind === 'Sequence (moved)') {
    const shift = pick(rng, [1, 2, -1]);
    b = a.map((d) => d + shift);
  } else if (kind === 'Inversion (flipped)') b = a.map((d) => a[0] - (d - a[0]) + 2);
  else b = shuffle(rng, [0, 3, 5, 6]);
  const rhythmA = [0, 2, 3, 4];
  const events = [
    ...a.map((d, i) => ev(rhythmA[i], i === 3 ? 3 : rhythmA[i + 1] - rhythmA[i], 'melody', [melodyMidi(d, key, 'major')])),
    ...b.map((d, i) => ev(8 + rhythmA[i], i === 3 ? 3 : rhythmA[i + 1] - rhythmA[i], 'melody', [melodyMidi(d, key, 'major')])),
    ...chordEvents(diatonic(0, 'major'), key, 0, 8),
    ...chordEvents(diatonic(3, 'major'), key, 8, 8),
  ];
  const why: Record<string, string> = {
    'Repeat': 'The second bar copied the first exactly. Repetition is what makes a hook stick.',
    'Sequence (moved)': 'Same shape and rhythm, started on a different note. A sequence develops an idea while keeping it recognizable.',
    'Inversion (flipped)': 'Same rhythm, but every up became a down. Inversion is a subtle way to answer an idea.',
    'Something new': 'The rhythm stayed but the notes were unrelated. Use new material sparingly, or the idea gets lost.',
  };
  return {
    prompt: 'Bar 1 plays a short idea (a motif). What does bar 2 do with it?',
    clip: clip(100, events, 16),
    ...fixed(pool, kind),
    explain: why[kind],
  };
}

// --- Harmony ----------------------------------------------------------------

function chordQuality(rng: Rng, params: { pool?: Quality[] } = {}): Question {
  const pool = (params.pool as Quality[]) ?? ['maj', 'min'];
  const quality = pick(rng, pool);
  const root = 50 + Math.floor(rng() * 9);
  const notes = intervalsOf(quality).map((i) => root + i);
  const events = [ev(0, 6, 'pad', notes), ev(0, 6, 'melody', notes), ...notes.map((n, i) => ev(8 + i * 2, 2, 'melody', [n + 12]))];
  const feel: Partial<Record<Quality, string>> = {
    maj: 'bright and stable',
    min: 'darker, sadder: the middle note is a half step lower than in major',
    dim: 'tense and unstable: both upper notes squeezed down',
    '7': 'bluesy, with a strong pull to resolve',
    maj7: 'dreamy and soft, jazzy',
    m7: 'mellow and smooth, a soft minor',
    sus2: 'open and airy, neither major nor minor',
    sus4: 'suspended: the 4th wants to fall to the 3rd',
    aug: 'stretched and eerie',
  };
  return {
    prompt: 'What kind of chord is this?',
    clip: clip(110, events),
    ...fixed(pool.map((q) => QUALITY_LABEL[q]), QUALITY_LABEL[quality]),
    explain: `${QUALITY_LABEL[quality]}: ${feel[quality] ?? ''}.`,
  };
}

function seventh(rng: Rng): Question {
  const has7 = rng() < 0.5;
  const base = pick(rng, ['maj', 'min'] as Quality[]);
  const quality: Quality = has7 ? (base === 'maj' ? pick(rng, ['7', 'maj7'] as Quality[]) : 'm7') : base;
  const root = 50 + Math.floor(rng() * 9);
  const notes = intervalsOf(quality).map((i) => root + i);
  const events = [ev(0, 8, 'pad', notes), ev(0, 8, 'melody', notes)];
  return {
    prompt: 'Three notes (a triad) or four (a seventh chord)?',
    clip: clip(100, events),
    ...fixed(['Triad (3 notes)', 'Seventh chord (4 notes)'], has7 ? 'Seventh chord (4 notes)' : 'Triad (3 notes)'),
    explain: has7
      ? `A ${QUALITY_LABEL[quality]} chord: the extra note on top adds color and a bit of tension.`
      : `A plain ${QUALITY_LABEL[quality]} triad: clean and direct.`,
  };
}

function fitTone(rng: Rng): Question {
  const key = randomKey(rng);
  const chordDegree = pick(rng, [0, 3, 4, 5]);
  const chord = diatonic(chordDegree, 'major');
  const inside = rng() < 0.5;
  const candidates = [0, 1, 2, 3, 4, 5, 6, 7].filter((d) => {
    const pc = mod(key + melodyMidi(d, 0, 'major'), 12);
    const isTone = voiceChord(chord, key).some((m) => mod(m, 12) === pc);
    return isTone === inside;
  });
  const d = pick(rng, candidates);
  const events = [...chordEvents(chord, key, 0, 8), ev(2, 6, 'melody', [melodyMidi(d, key, 'major')])];
  return {
    prompt: 'A chord, then a melody note on top. Is the note part of the chord?',
    clip: clip(100, events),
    ...fixed(['In the chord (settled)', 'Not in the chord (tension)'], inside ? 'In the chord (settled)' : 'Not in the chord (tension)'),
    explain: inside
      ? `Yes: it's one of the chord's three notes, so it blends and sounds at rest.`
      : `No: it rubs against the chord. That tension isn't wrong; it makes the listener want it to move.`,
  };
}

function roman(rng: Rng, params: { pool?: string[]; mode?: Mode } = {}): Question {
  const mode = (params.mode as Mode) ?? 'major';
  const pool = (params.pool as string[]) ?? ['I', 'IV', 'V'];
  const key = randomKey(rng);
  const target = pick(rng, pool);
  const chord = parseRoman(target, mode);
  const events = [...keyContext(key, mode), ...chordEvents(chord, key, 14, 6)];
  return {
    prompt: `Here's ${keyName(key, mode)}. Which chord comes after?`,
    clip: clip(120, events),
    ...fixed(pool, target),
    explain: `${target} (${chordName(chord, key, mode)} in this key): ${FUNCTION_FEEL[functionOf(chord, mode)]}.`,
  };
}

function func(rng: Rng): Question {
  const key = randomKey(rng);
  const groups: [string, string[]][] = [
    ['Home (tonic)', ['I', 'vi']],
    ['Moving away (predominant)', ['ii', 'IV']],
    ['Pulling home (dominant)', ['V', 'V7']],
  ];
  const [label, pool] = pick(rng, groups);
  const r = pick(rng, pool);
  const chord = parseRoman(r, 'major');
  const events = [...keyContext(key, 'major'), ...chordEvents(chord, key, 14, 6)];
  return {
    prompt: 'After the key is set, how does the last chord feel?',
    clip: clip(120, events),
    ...fixed(groups.map((g) => g[0]), label),
    explain: `That was ${r}. ${label}: ${FUNCTION_FEEL[functionOf(chord, 'major')]}.`,
  };
}

const CADENCES: Record<string, { progs: string[]; label: string; why: string }> = {
  authentic: { progs: ['I IV V I', 'I ii V I', 'vi IV V I'], label: 'Authentic (V → I)', why: 'V resolved to I: a full stop, like the end of a sentence.' },
  half: { progs: ['I IV I V', 'I vi ii V', 'I ii IV V'], label: 'Half (ends on V)', why: 'It stopped on V: a comma. The music is clearly not done.' },
  plagal: { progs: ['I V IV I', 'I vi IV I', 'vi V IV I'], label: 'Plagal (IV → I)', why: 'IV to I: the soft "amen" ending, gentler than V → I.' },
  deceptive: { progs: ['I IV V vi', 'I ii V vi', 'vi IV V vi'], label: 'Deceptive (V → vi)', why: 'V set up home, then went to vi instead. A surprise that keeps the song moving.' },
};

function cadence(rng: Rng, params: { pool?: string[] } = {}): Question {
  const pool = (params.pool as string[]) ?? ['authentic', 'half'];
  const kind = pick(rng, pool);
  const key = randomKey(rng);
  const prog = parseProgression(pick(rng, CADENCES[kind].progs), 'major');
  const events = prog.flatMap((c, i) => chordEvents(c, key, i * 4, i === 3 ? 6 : 4));
  return {
    prompt: 'How does this phrase end?',
    clip: clip(100, events),
    ...fixed(pool.map((p) => CADENCES[p].label), CADENCES[kind].label),
    explain: CADENCES[kind].why,
  };
}

function progression(rng: Rng, params: { pool?: string[]; mode?: Mode } = {}): Question {
  const mode = (params.mode as Mode) ?? 'major';
  const pool = (params.pool as string[]) ?? ['I V vi IV', 'I vi IV V', 'vi IV I V', 'I IV V I'];
  const target = pick(rng, pool);
  const key = randomKey(rng);
  const song = songFromSpec(loop(target, { key, mode, drums: 'ballad', bass: 'roots', bpm: 110 }));
  const names = parseProgression(target, mode).map((c) => chordName(c, key, mode)).join(' – ');
  return {
    prompt: 'Which progression is this? Listen to where the bass goes.',
    clip: render(song),
    ...choose(rng, target, pool, Math.min(4, pool.length)),
    explain: `${target.split(' ').join(' – ')} (here: ${names}).`,
  };
}

function bassStyle(rng: Rng, params: { pool?: BassStyle[] } = {}): Question {
  const pool = (params.pool as BassStyle[]) ?? ['roots', 'pulse', 'root-fifth', 'walk'];
  const style = pick(rng, pool);
  const song = songFromSpec(loop('I vi IV V', { key: randomKey(rng), bass: style, drums: 'ballad', bpm: 100 }));
  const label = (s: BassStyle) => BASS_STYLES.find((b) => b.id === s)!.label;
  return {
    prompt: 'Listen to the low part. Which bass style is it?',
    clip: render(song),
    ...fixed(pool.map(label), label(style)),
    explain: `${label(style)}: ${BASS_STYLES.find((b) => b.id === style)!.hint}.`,
  };
}

function inversion(rng: Rng): Question {
  const key = randomKey(rng);
  const inverted = rng() < 0.5;
  const chord = diatonic(pick(rng, [0, 3, 4]), 'major');
  const pad = voiceChord(chord, key);
  const tones = [chord.root, chord.root + (chord.quality === 'min' ? 3 : 4)];
  const bassPc = inverted ? tones[1] : tones[0];
  const bass = 36 + mod(key + bassPc - 36, 12);
  const events = [ev(0, 8, 'pad', pad), ev(0, 8, 'bass', [bass]), ev(0, 2, 'melody', [bass + 24])];
  return {
    prompt: "Listen to the lowest note. Is it the chord's root, or its 3rd?",
    clip: clip(90, events),
    ...fixed(['Root in the bass', '3rd in the bass'], inverted ? '3rd in the bass' : 'Root in the bass'),
    explain: inverted
      ? `The 3rd is in the bass (${chordName(chord, key, 'major', 1)}). It sounds lighter and less grounded, and it's great for smooth bass lines.`
      : `The root is in the bass (${chordName(chord, key, 'major')}): the most solid, grounded sound.`,
  };
}

function keyMode(rng: Rng): Question {
  const minor = rng() < 0.5;
  const mode: Mode = minor ? 'minor' : 'major';
  const prog = pick(rng, minor ? ['i VI III VII', 'i iv v i', 'i VII VI VII', 'i iv VI V'] : ['I V vi IV', 'I IV V I', 'I vi IV V', 'IV I V I']);
  const song = songFromSpec(loop(prog, { key: randomKey(rng), mode, drums: 'ballad', melody: '0-2-4-2- 0-------' }));
  return {
    prompt: 'Is this in a major key or a minor key?',
    clip: render(song),
    ...fixed(['Major (bright)', 'Minor (dark)'], minor ? 'Minor (dark)' : 'Major (bright)'),
    explain: minor
      ? 'Minor: the home chord is minor and the 3rd of the scale is lowered, which gives it the darker color.'
      : 'Major: the home chord is major, so everything sounds bright and resolved.',
  };
}

function outsideChord(rng: Rng): Question {
  const borrowed = pick(rng, ['iv', 'bVII', 'bVI', 'bIII']);
  const bar = pick(rng, [1, 2, 3]);
  const base = ['I', 'IV', 'V', 'I'];
  const prog = [...base];
  prog[bar] = borrowed;
  const key = randomKey(rng);
  const song = songFromSpec(loop(prog.join(' '), { key, drums: 'ballad' }));
  const label = `Bar ${bar + 1}`;
  return {
    prompt: 'One chord is borrowed from outside the key. Which bar?',
    clip: render(song),
    ...fixed(['Bar 2', 'Bar 3', 'Bar 4'], label),
    explain: `${label} was ${borrowed} (${chordName(parseRoman(borrowed, 'major'), key, 'major')}), borrowed from the minor key. It adds a bittersweet or epic color.`,
  };
}

function phraseEnd(rng: Rng): Question {
  const answer = rng() < 0.5;
  const key = randomKey(rng);
  const prog = answer ? 'I V I I' : 'I IV V V';
  const melody = answer ? pick(rng, ['2-1-0--- 0-------', '4-2-1--- 0-------', '2-3-1--- 0-------']) : pick(rng, ['2-3-4--- 4-------', '0-2-3--- 1-------', '4-5-6--- 4-------']);
  const song = songFromSpec(loop(prog, { key, melody: '0-2-4-2- 3-2-1--- ' + melody, drums: 'ballad' }));
  return {
    prompt: 'Does this phrase sound like a question or an answer?',
    clip: render(song),
    ...fixed(['Question (open)', 'Answer (closed)'], answer ? 'Answer (closed)' : 'Question (open)'),
    explain: answer
      ? 'It came home to 1 over the I chord: a closed answer.'
      : 'It ended away from home, over V: an open question that asks for a reply.',
  };
}

function sectionContrast(rng: Rng): Question {
  const key = randomKey(rng);
  const chorusFirst = rng() < 0.5;
  const verse = { name: 'A', chords: 'vi IV', melody: '0-0-1-2- 1-0-z---', drums: 'ballad', bass: 'roots' as BassStyle };
  const chorus = { name: 'B', chords: 'I V', melody: '4-4-5-4- 7---6---', drums: 'four', bass: 'pulse' as BassStyle };
  const sections = chorusFirst ? [chorus, verse] : [verse, chorus];
  const song = songFromSpec({ key, sections, bpm: 110 });
  return {
    prompt: 'Two sections. Which one sounds more like a chorus?',
    clip: render(song),
    ...fixed(['The first', 'The second'], chorusFirst ? 'The first' : 'The second'),
    explain: 'The chorus was higher, busier in the drums and bass, and started on the home chord. Energy comes from register, density and harmony.',
  };
}

export const QUIZZES = {
  tempo,
  meter,
  rhythm,
  syncopation,
  groove,
  subdivision,
  swingFeel,
  pushFeel,
  chordRhythm,
  popGroove,
  upDown,
  stepLeap,
  contour,
  sameDifferent,
  homeNote,
  degree,
  interval,
  motif,
  chordQuality,
  seventh,
  fitTone,
  roman,
  func,
  cadence,
  progression,
  bassStyle,
  inversion,
  keyMode,
  outsideChord,
  phraseEnd,
  sectionContrast,
} satisfies Record<string, (rng: Rng, params?: never) => Question>;

export type QuizId = keyof typeof QUIZZES;

export function makeQuestion(id: QuizId, rng: Rng, params: Record<string, unknown> = {}): Question {
  return (QUIZZES[id] as (rng: Rng, params: Record<string, unknown>) => Question)(rng, params);
}

export const QUIZ_NAMES: Record<QuizId, string> = {
  tempo: 'Faster or slower',
  meter: 'Beats per bar',
  rhythm: 'Rhythm match',
  syncopation: 'On or off the beat',
  groove: 'Name the groove',
  subdivision: 'Eighths or sixteenths',
  swingFeel: 'Straight or swung',
  pushFeel: 'Pushed chords',
  chordRhythm: 'Chord rhythm',
  popGroove: 'Pop grooves',
  upDown: 'Higher or lower',
  stepLeap: 'Step or leap',
  contour: 'Melody shape',
  sameDifferent: 'Same or different',
  homeNote: 'Finished or not',
  degree: 'Scale steps',
  interval: 'Intervals',
  motif: 'Motif moves',
  chordQuality: 'Chord color',
  seventh: 'Triad or 7th',
  fitTone: 'In the chord?',
  roman: 'Name the chord',
  func: 'Chord feeling',
  cadence: 'Cadences',
  progression: 'Progressions',
  bassStyle: 'Bass styles',
  inversion: 'Bass note',
  keyMode: 'Major or minor',
  outsideChord: 'Borrowed chords',
  phraseEnd: 'Question or answer',
  sectionContrast: 'Verse or chorus',
};

