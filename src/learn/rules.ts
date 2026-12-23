import { fitsChord, functionOf, isDiatonic, mod, romanOf, type Func } from '../theory/harmony';
import {
  STEPS_PER_BAR,
  DRUM_KINDS,
  arrangedSections,
  chordAtStep,
  lane16,
  type DrumKind,
  type Fill,
  type Note,
  type Section,
  type Song,
} from '../song/model';
import { bassPcFor, melodyMidi } from '../song/render';

/** A rule id plus its arguments, e.g. ['notesAtLeast', 6] or ['bassIs', 'walk']. */
export type RuleRef = [RuleId, ...unknown[]];

type Ctx = { song: Song; s: Section; notes: Note[] };

type RuleDef = {
  text: (...args: never[]) => string;
  check: (ctx: Ctx, ...args: never[]) => boolean;
};

const barOf = (n: Note) => Math.floor(n.step / STEPS_PER_BAR);
const isChordTone = (ctx: Ctx, n: Note) => fitsChord(n.degree, chordAtStep(ctx.s, n.step), ctx.song.mode);
const isTonic = (n: Note) => mod(n.degree, 7) === 0;
const notesInBar = (ctx: Ctx, bar: number) => ctx.notes.filter((n) => barOf(n) === bar);

function moves(notes: Note[]): number[] {
  return notes.slice(1).map((n, i) => n.degree - notes[i].degree);
}

function barShape(ctx: Ctx, bar: number): { rhythm: string; degrees: number[] } {
  const ns = notesInBar(ctx, bar);
  return { rhythm: ns.map((n) => `${n.step - bar * STEPS_PER_BAR}:${n.len}`).join(','), degrees: ns.map((n) => n.degree) };
}

const romans = (ctx: Ctx) => ctx.s.chords.map((c) => romanOf(c, ctx.song.mode));
const funcs = (ctx: Ctx) => ctx.s.chords.map((c) => functionOf(c, ctx.song.mode));
const last = <T>(xs: T[]) => xs[xs.length - 1];
/** A lane as 16 sixteenth-note characters; positions below are sixteenths (0, 4, 8, 12 are the beats). */
const lane = (s: Section, kind: DrumKind) => lane16(s.drums[kind]);
const hitsAt = (pattern: string, sixteenths: number[]) => sixteenths.every((i) => pattern[i] !== '.');
const hitSet = (pattern: string) => [...pattern].flatMap((c, i) => (c === '.' ? [] : [i]));
const countHits = (s: Section) => DRUM_KINDS.reduce((a, k) => a + hitSet(lane(s, k)).length, 0);
/** Snare or clap: either one can carry the backbeat. */
const backHits = (s: Section) => new Set([...hitSet(lane(s, 'snare')), ...hitSet(lane(s, 'clap'))]);
const BEATS = [0, 4, 8, 12];
const ANDS = [2, 6, 10, 14];
const isHalf = (x: number) => x % 1 !== 0;
const posInBar = (step: number) => step - Math.floor(step / STEPS_PER_BAR) * STEPS_PER_BAR;
const avgLen = (s: Section) => (s.melody.length ? s.melody.reduce((a, n) => a + n.len, 0) / s.melody.length : 0);
const FILL_TEXT: Record<Fill, string> = { roll: 'a snare roll', stop: 'a drop-out' };
const byName = (song: Song, name: string) => song.sections.find((x) => x.name.toLowerCase() === name.toLowerCase());
const avgPitch = (song: Song, s: Section) =>
  s.melody.length ? s.melody.reduce((a, n) => a + melodyMidi(n.degree, song.key, song.mode), 0) / s.melody.length : 0;

const FUNC_TEXT: Record<Func, string> = {
  tonic: 'home (tonic)',
  predominant: 'moving-away (predominant)',
  dominant: 'pull (dominant)',
  color: 'outside-the-key',
};

const CADENCE_RULE: Record<string, { text: string; ok: (r: string[]) => boolean }> = {
  authentic: { text: 'End with V → I (a full stop)', ok: (r) => /^V7?$/.test(r[r.length - 2]) && /^I(maj7)?$/.test(last(r)) },
  half: { text: 'End on V (a comma that asks for more)', ok: (r) => /^V7?$/.test(last(r)) },
  plagal: { text: 'End with IV → I (the "amen" ending)', ok: (r) => r[r.length - 2] === 'IV' && last(r) === 'I' },
  deceptive: { text: 'End with V → vi (a surprise)', ok: (r) => /^V7?$/.test(r[r.length - 2]) && last(r) === 'vi' },
  minor: { text: 'End with V → i (the strong minor cadence)', ok: (r) => /^V7?$/.test(r[r.length - 2]) && last(r) === 'i' },
};

export const RULES = {
  // --- melody amount and placement
  notesAtLeast: { text: (n: number) => `Use at least ${n} notes`, check: (c: Ctx, n: number) => c.notes.length >= n },
  notesAtMost: { text: (n: number) => `Use no more than ${n} notes`, check: (c: Ctx, n: number) => c.notes.length <= n },
  everyBar: {
    text: () => 'Put at least one note in every bar',
    check: (c: Ctx) => Array.from({ length: c.s.bars }, (_, b) => notesInBar(c, b).length > 0).every(Boolean),
  },
  downbeatsFit: {
    text: () => 'Start every bar with a green note on beat 1',
    check: (c: Ctx) =>
      Array.from({ length: c.s.bars }, (_, b) => c.notes.find((n) => n.step === b * STEPS_PER_BAR)).every((n) => !!n && isChordTone(c, n)),
  },
  allFit: { text: () => 'Use only green notes (chord tones)', check: (c: Ctx) => c.notes.length > 0 && c.notes.every((n) => isChordTone(c, n)) },
  fitRatio: {
    text: (r: number) => `Make at least ${Math.round(r * 100)}% of your notes green`,
    check: (c: Ctx, r: number) => c.notes.length > 0 && c.notes.filter((n) => isChordTone(c, n)).length / c.notes.length >= r,
  },
  endsTonic: { text: () => 'End on the home note (1)', check: (c: Ctx) => c.notes.length > 0 && isTonic(last(c.notes)) },
  endsOpen: { text: () => "End on a note that isn't home (leave it open)", check: (c: Ctx) => c.notes.length > 0 && !isTonic(last(c.notes)) },
  endsFit: { text: () => 'End on a green note', check: (c: Ctx) => c.notes.length > 0 && isChordTone(c, last(c.notes)) },
  endsOnDownbeat: {
    text: () => 'Land your last note on beat 1 of the last bar',
    check: (c: Ctx) => c.notes.length > 0 && last(c.notes).step === (c.s.bars - 1) * STEPS_PER_BAR,
  },
  // --- melody shape
  stepwise: {
    text: (r: number) => `Move mostly by step: ${Math.round(r * 100)}% of moves go to a neighboring note`,
    check: (c: Ctx, r: number) => {
      const m = moves(c.notes).filter((x) => x !== 0);
      return m.length >= 3 && m.filter((x) => Math.abs(x) === 1).length / m.length >= r;
    },
  },
  hasLeap: { text: () => 'Include at least one leap of a 4th or more', check: (c: Ctx) => moves(c.notes).some((m) => Math.abs(m) >= 3) },
  leapRecovers: {
    text: () => 'After every leap of a 4th or more, step back the other way',
    check: (c: Ctx) => {
      const m = moves(c.notes);
      return m.every((x, i) => Math.abs(x) < 3 || (i + 1 < m.length && Math.abs(m[i + 1]) === 1 && Math.sign(m[i + 1]) === -Math.sign(x)));
    },
  },
  peakInMiddle: {
    text: () => 'Put your single highest note in the middle (not the first or last bar)',
    check: (c: Ctx) => {
      if (c.notes.length < 3) return false;
      const top = Math.max(...c.notes.map((n) => n.degree));
      const peaks = c.notes.filter((n) => n.degree === top);
      const bar = barOf(peaks[0]);
      return peaks.length === 1 && bar > 0 && bar < c.s.bars - 1;
    },
  },
  range: {
    text: (n: number) => `Keep the melody within ${n + 1} scale notes, lowest to highest`,
    check: (c: Ctx, n: number) => c.notes.length > 0 && Math.max(...c.notes.map((x) => x.degree)) - Math.min(...c.notes.map((x) => x.degree)) <= n,
  },
  wideRange: {
    text: (n: number) => `Span at least ${n + 1} scale notes, lowest to highest`,
    check: (c: Ctx, n: number) => c.notes.length > 0 && Math.max(...c.notes.map((x) => x.degree)) - Math.min(...c.notes.map((x) => x.degree)) >= n,
  },
  // --- non-chord tones
  passingTone: {
    text: () => 'Include a passing tone: green, amber, green, stepping the same way',
    check: (c: Ctx) =>
      c.notes.some((n, i) => {
        const a = c.notes[i - 1];
        const b = c.notes[i + 1];
        if (!a || !b || isChordTone(c, n) || !isChordTone(c, a) || !isChordTone(c, b)) return false;
        const d1 = n.degree - a.degree;
        const d2 = b.degree - n.degree;
        return Math.abs(d1) === 1 && d1 === d2;
      }),
  },
  neighborTone: {
    text: () => 'Include a neighbor tone: step off a green note to amber and straight back',
    check: (c: Ctx) =>
      c.notes.some((n, i) => {
        const a = c.notes[i - 1];
        const b = c.notes[i + 1];
        return !!a && !!b && !isChordTone(c, n) && isChordTone(c, a) && a.degree === b.degree && Math.abs(n.degree - a.degree) === 1;
      }),
  },
  tensionResolves: {
    text: () => 'Every amber note steps to a green note next',
    check: (c: Ctx) =>
      c.notes.some((n) => !isChordTone(c, n)) &&
      c.notes.every((n, i) => {
        if (isChordTone(c, n)) return true;
        const next = c.notes[i + 1];
        return !!next && isChordTone(c, next) && Math.abs(next.degree - n.degree) === 1;
      }),
  },
  leadingTone: {
    text: () => 'Use 7 (ti) and resolve it straight up to home',
    check: (c: Ctx) => c.notes.some((n, i) => mod(n.degree, 7) === 6 && c.notes[i + 1]?.degree === n.degree + 1),
  },
  suspension: {
    text: () => 'Hold a note across a bar line so it clashes with the new chord, then step down to green',
    check: (c: Ctx) =>
      c.notes.some((n, i) => {
        const end = n.step + n.len;
        const crossing = Math.floor((end - 1) / STEPS_PER_BAR) > barOf(n);
        if (!crossing) return false;
        const newChord = chordAtStep(c.s, end - 1);
        const next = c.notes[i + 1];
        return (
          !fitsChord(n.degree, newChord, c.song.mode) &&
          !!next && next.degree === n.degree - 1 && fitsChord(next.degree, chordAtStep(c.s, next.step), c.song.mode)
        );
      }),
  },
  // --- rhythm in melody
  variedLengths: { text: () => 'Use at least two different note lengths', check: (c: Ctx) => new Set(c.notes.map((n) => n.len)).size >= 2 },
  hasRest: {
    text: () => 'Leave at least one full beat of silence between notes',
    check: (c: Ctx) => c.notes.some((n, i) => i + 1 < c.notes.length && c.notes[i + 1].step - (n.step + n.len) >= 2),
  },
  syncopated: {
    text: () => 'Start a note on an "&" and hold it across the next beat',
    check: (c: Ctx) => c.notes.some((n) => n.step % 2 === 1 && n.len >= 1.5),
  },
  offbeats: {
    text: (n: number) => `Start at least ${n} notes on an "&" (between beats)`,
    check: (c: Ctx, n: number) => c.notes.filter((x) => x.step % 2 === 1).length >= n,
  },
  pickup: {
    text: () => 'Use a pickup: a note on the last "&" of a bar leading into beat 1 of the next',
    check: (c: Ctx) =>
      c.notes.some((n) => (n.step + 1) % STEPS_PER_BAR === 0 && n.len === 1 && c.notes.some((m) => m.step === n.step + 1)),
  },
  // --- motifs
  repeatBar: {
    text: (a: number, b: number) => `Make bar ${b + 1} an exact repeat of bar ${a + 1}`,
    check: (c: Ctx, a: number, b: number) => {
      const x = barShape(c, a);
      const y = barShape(c, b);
      return x.degrees.length >= 2 && x.rhythm === y.rhythm && x.degrees.join() === y.degrees.join();
    },
  },
  sequenceBar: {
    text: (a: number, b: number) => `Make bar ${b + 1} copy bar ${a + 1}'s shape and rhythm, moved up or down`,
    check: (c: Ctx, a: number, b: number) => {
      const x = barShape(c, a);
      const y = barShape(c, b);
      if (x.degrees.length < 2 || x.rhythm !== y.rhythm) return false;
      const shift = y.degrees[0] - x.degrees[0];
      return shift !== 0 && y.degrees.every((d, i) => d - x.degrees[i] === shift);
    },
  },
  invertBar: {
    text: (a: number, b: number) => `Make bar ${b + 1} flip bar ${a + 1}: same rhythm, every up becomes a down`,
    check: (c: Ctx, a: number, b: number) => {
      const x = barShape(c, a);
      const y = barShape(c, b);
      if (x.degrees.length < 3 || x.rhythm !== y.rhythm) return false;
      const mx = x.degrees.slice(1).map((d, i) => d - x.degrees[i]);
      const my = y.degrees.slice(1).map((d, i) => d - y.degrees[i]);
      return mx.some((m) => m !== 0) && mx.every((m, i) => my[i] === -m);
    },
  },
  sameRhythm: {
    text: (bars: number[]) => `Give bars ${bars.map((b) => b + 1).join(', ')} the same rhythm but not all the same notes`,
    check: (c: Ctx, bars: number[]) => {
      const shapes = bars.map((b) => barShape(c, b));
      return (
        shapes[0].degrees.length >= 2 &&
        shapes.every((s) => s.rhythm === shapes[0].rhythm) &&
        new Set(shapes.map((s) => s.degrees.join())).size > 1
      );
    },
  },
  // --- phrases
  questionAnswer: {
    text: () => 'Bar 2 ends open (not on 1); the last bar ends home (on 1)',
    check: (c: Ctx) => {
      const q = notesInBar(c, 1);
      return q.length > 0 && !isTonic(last(q)) && c.notes.length > 0 && isTonic(last(c.notes));
    },
  },
  parallelStart: {
    text: () => 'Start bar 3 the same way as bar 1 (same first two notes)',
    check: (c: Ctx) => {
      const a = barShape(c, 0);
      const b = barShape(c, 2);
      return a.degrees.length >= 2 && a.degrees.slice(0, 2).join() === b.degrees.slice(0, 2).join() && a.rhythm.split(',').slice(0, 2).join() === b.rhythm.split(',').slice(0, 2).join();
    },
  },
  contrastStart: {
    text: () => 'Start bar 3 differently from bar 1',
    check: (c: Ctx) => {
      const a = barShape(c, 0);
      const b = barShape(c, 2);
      return a.degrees.length > 0 && b.degrees.length > 0 && a.degrees.slice(0, 2).join() !== b.degrees.slice(0, 2).join();
    },
  },
  // --- chords
  startsTonic: { text: () => 'Start on the home chord', check: (c: Ctx) => funcs(c)[0] === 'tonic' && c.s.chords[0].root === 0 },
  cadence: { text: (k: string) => CADENCE_RULE[k].text, check: (c: Ctx, k: string) => CADENCE_RULE[k].ok(romans(c)) },
  noRepeat: {
    text: () => 'Never repeat the same chord twice in a row',
    check: (c: Ctx) => romans(c).every((r, i, all) => i === 0 || all[i - 1] !== r),
  },
  distinctChords: { text: (n: number) => `Use at least ${n} different chords`, check: (c: Ctx, n: number) => new Set(romans(c)).size >= n },
  flow: {
    text: () => 'Keep the flow: never go straight from a pull chord (V) to a moving-away chord (ii, IV)',
    check: (c: Ctx) => funcs(c).every((f, i, all) => i === 0 || !(all[i - 1] === 'dominant' && f === 'predominant')),
  },
  usesChord: { text: (r: string) => `Use the ${r} chord`, check: (c: Ctx, r: string) => romans(c).includes(r) },
  usesFunction: { text: (f: Func) => `Include a ${FUNC_TEXT[f]} chord`, check: (c: Ctx, f: Func) => funcs(c).includes(f) },
  borrowed: { text: () => 'Use a chord from outside the key', check: (c: Ctx) => c.s.chords.some((ch) => !isDiatonic(ch, c.song.mode)) },
  inOrder: {
    text: (seq: string[]) => `Include ${seq.join(' → ')} in a row`,
    check: (c: Ctx, seq: string[]) => romans(c).some((_, i, r) => seq.every((x, j) => r[i + j] === x)),
  },
  secondaryResolves: {
    text: () => 'Use a secondary dominant (V/something) and follow it with the chord it points to',
    check: (c: Ctx) =>
      romans(c).some((r, i, all) => {
        const m = /^V7?\/(.+)$/.exec(r);
        return !!m && all[i + 1] === m[1];
      }),
  },
  // --- bass
  bassOn: { text: () => 'Turn the bass on (any style)', check: (c: Ctx) => c.s.bass !== 'off' },
  bassIs: { text: (style: string) => `Use the ${style} bass style`, check: (c: Ctx, style: string) => c.s.bass === style },
  usesInversion: {
    text: () => "Put a chord's 3rd or 5th in the bass somewhere (a slash chord)",
    check: (c: Ctx) => c.s.inversions.some((i) => i > 0),
  },
  bassStepsDown: {
    text: (bars: number) => `Make the bass step down (1 or 2 half steps) every bar through bar ${bars}`,
    check: (c: Ctx, bars: number) => {
      const pcs = c.s.chords.slice(0, bars).map((ch, i) => mod(bassPcFor(ch, c.s.inversions[i] ?? 0), 12));
      return pcs.slice(1).every((pc, i) => [1, 2].includes(mod(pcs[i] - pc, 12)));
    },
  },
  // --- drums
  kickOnOne: { text: () => 'Kick drum on beat 1', check: (c: Ctx) => lane(c.s, 'kick')[0] === 'x' },
  fourOnFloor: { text: () => 'Kick on every beat (1, 2, 3, 4)', check: (c: Ctx) => hitsAt(lane(c.s, 'kick'), BEATS) },
  backbeat: { text: () => 'Snare on beats 2 and 4 (the backbeat)', check: (c: Ctx) => hitsAt(lane(c.s, 'snare'), [4, 12]) },
  halfTime: {
    text: () => 'Half-time: snare only on beat 3',
    check: (c: Ctx) => hitSet(lane(c.s, 'snare')).join() === '8',
  },
  hatEighths: { text: () => 'Hi-hat on every eighth note', check: (c: Ctx) => hitsAt(lane(c.s, 'hat'), [0, 2, 4, 6, 8, 10, 12, 14]) },
  hatBeats: { text: () => 'Hi-hat on every beat', check: (c: Ctx) => hitsAt(lane(c.s, 'hat'), BEATS) },
  kickOffbeat: {
    text: () => 'Put a kick on an "&" (between beats) for a syncopated push',
    check: (c: Ctx) => ANDS.some((i) => lane(c.s, 'kick')[i] === 'x'),
  },
  kickOneThree: { text: () => 'Kick on beats 1 and 3', check: (c: Ctx) => hitsAt(lane(c.s, 'kick'), [0, 8]) },
  // --- pop drums (sixteenths)
  hatSixteenths: {
    text: () => 'Hi-hat on every sixteenth note (1 e & a, 2 e & a...)',
    check: (c: Ctx) => hitSet(lane(c.s, 'hat')).length === 16,
  },
  hatRoll: {
    text: () => 'Add a hi-hat roll somewhere (tap a lit hi-hat square once more to make it a roll)',
    check: (c: Ctx) => lane(c.s, 'hat').includes('r'),
  },
  clapBackbeat: { text: () => 'Clap on beats 2 and 4', check: (c: Ctx) => hitsAt(lane(c.s, 'clap'), [4, 12]) },
  backbeatAny: {
    text: () => 'Snare or clap on beats 2 and 4',
    check: (c: Ctx) => [4, 12].every((i) => backHits(c.s).has(i)),
  },
  halfTimeAny: {
    text: () => 'Half-time: snare or clap on beat 3, and not on 2 or 4',
    check: (c: Ctx) => backHits(c.s).has(8) && !backHits(c.s).has(4) && !backHits(c.s).has(12),
  },
  openHatOffbeats: {
    text: () => 'Open hi-hat on every "&" (the off-beat "tss")',
    check: (c: Ctx) => hitsAt(lane(c.s, 'open'), ANDS),
  },
  kickSixteenth: {
    text: () => 'Put a kick on an "e" or "a" (a sixteenth between the eighths)',
    check: (c: Ctx) => hitSet(lane(c.s, 'kick')).some((i) => i % 2 === 1),
  },
  kickAtMost: {
    text: (n: number) => `Keep it to ${n} kicks or fewer, so each one counts`,
    check: (c: Ctx, n: number) => hitSet(lane(c.s, 'kick')).length > 0 && hitSet(lane(c.s, 'kick')).length <= n,
  },
  dembow: {
    text: () => 'Snare on the dembow: the "a" of 1, the "&" of 2, the "a" of 3, the "&" of 4',
    check: (c: Ctx) => hitsAt(lane(c.s, 'snare'), [3, 6, 11, 14]),
  },
  swung: {
    text: () => 'Swing it: set the feel to Light swing or Shuffle (Song tab)',
    check: (c: Ctx) => (c.song.swing ?? 0) > 0,
  },
  fillIs: {
    text: (name: string, fill: Fill) => `End the ${name} with ${FILL_TEXT[fill]}`,
    check: (c: Ctx, name: string, fill: Fill) => byName(c.song, name)?.fill === fill,
  },
  fillHere: {
    text: (fill: Fill) => `End with ${FILL_TEXT[fill]} (Drums tab, "Last bar")`,
    check: (c: Ctx, fill: Fill) => c.s.fill === fill,
  },
  halfTimeIn: {
    text: (name: string) => `Make the ${name} half-time: snare or clap on beat 3 only`,
    check: (c: Ctx, name: string) => {
      const s = byName(c.song, name);
      return !!s && backHits(s).has(8) && !backHits(s).has(4) && !backHits(s).has(12);
    },
  },
  backbeatIn: {
    text: (name: string) => `Give the ${name} a full backbeat: snare or clap on 2 and 4`,
    check: (c: Ctx, name: string) => {
      const s = byName(c.song, name);
      return !!s && backHits(s).has(4) && backHits(s).has(12);
    },
  },
  // --- chord rhythm and the push
  compRhythm: {
    text: () => 'Give the chords a rhythm instead of holding them (Chords tab, "Chord rhythm")',
    check: (c: Ctx) => !!c.s.comp && hitSet(lane16(c.s.comp)).length > 1,
  },
  compOffbeats: {
    text: (n: number) => `Strike the chords on at least ${n} off-beats (between the beats)`,
    check: (c: Ctx, n: number) => hitSet(lane16(c.s.comp ?? 'x')).filter((i) => i % 4 !== 0).length >= n,
  },
  compNotOnOne: {
    text: () => 'Leave beat 1 out of the chord rhythm, so the chords answer the kick',
    check: (c: Ctx) => !!c.s.comp && lane16(c.s.comp)[0] === '.' && hitSet(lane16(c.s.comp)).length > 0,
  },
  compMatchesKick: {
    text: () => 'Make the chords strike exactly where the kick hits (at least 3 hits)',
    check: (c: Ctx) => {
      const comp = hitSet(lane16(c.s.comp ?? 'x'));
      const kick = hitSet(lane(c.s, 'kick'));
      return comp.length >= 3 && comp.join() === kick.join();
    },
  },
  pushed: {
    text: () => 'Push the chords: they arrive an eighth early, before each bar line (Chords tab)',
    check: (c: Ctx) => !!c.s.push,
  },
  pushedIn: {
    text: (name: string) => `Push the chords in the ${name}`,
    check: (c: Ctx, name: string) => !!byName(c.song, name)?.push,
  },
  compIn: {
    text: (name: string) => `Give the ${name}'s chords a rhythm (not held)`,
    check: (c: Ctx, name: string) => {
      const s = byName(c.song, name);
      return !!s?.comp && hitSet(lane16(s.comp)).length > 1;
    },
  },
  bassKickIn: {
    text: (name: string) => `Lock the ${name}'s bass to the kick`,
    check: (c: Ctx, name: string) => byName(c.song, name)?.bass === 'kick',
  },
  // --- hook rhythm (sixteenths)
  sixteenthNotes: {
    text: (n: number) => `Start at least ${n} notes on an "e" or "a" (sixteenths between the eighths)`,
    check: (c: Ctx, n: number) => c.notes.filter((x) => isHalf(x.step)).length >= n,
  },
  shortNotes: {
    text: (n: number) => `Use at least ${n} short notes (half a beat or less)`,
    check: (c: Ctx, n: number) => c.notes.filter((x) => x.len <= 1).length >= n,
  },
  pushNote: {
    text: () => 'Push a note: start it just before a bar line (on the last "&" or "a") and hold it over beat 1',
    check: (c: Ctx) =>
      c.notes.some((n) => {
        const pos = posInBar(n.step);
        const nextBar = n.step - pos + STEPS_PER_BAR;
        return pos >= STEPS_PER_BAR - 1 && n.step + n.len > nextBar && nextBar < c.s.bars * STEPS_PER_BAR;
      }),
  },
  pushNoteFits: {
    text: () => 'Make a pushed note belong to the chord that is coming (it lands early on that chord)',
    check: (c: Ctx) =>
      c.notes.some((n) => {
        const pos = posInBar(n.step);
        const nextBar = n.step - pos + STEPS_PER_BAR;
        const coming = c.s.chords[Math.floor(nextBar / STEPS_PER_BAR) % c.s.bars];
        return pos >= STEPS_PER_BAR - 1 && n.step + n.len > nextBar && fitsChord(n.degree, coming, c.song.mode);
      }),
  },
  repeatedNotes: {
    text: (n: number) => `Hit the same note ${n} times in a row (a rhythmic hook)`,
    check: (c: Ctx, n: number) => {
      let run = 1;
      for (let i = 1; i < c.notes.length; i++) {
        run = c.notes[i].degree === c.notes[i - 1].degree ? run + 1 : 1;
        if (run >= n) return true;
      }
      return n <= 1 && c.notes.length > 0;
    },
  },
  startsAfterOne: {
    text: () => 'Start the melody after beat 1: leave the downbeat empty and come in late',
    check: (c: Ctx) => c.notes.length > 0 && c.notes[0].step > 0 && c.notes[0].step < STEPS_PER_BAR,
  },
  restOnOne: {
    text: (n: number) => `In at least ${n} bars, leave beat 1 silent and come in after it`,
    check: (c: Ctx, n: number) =>
      Array.from({ length: c.s.bars }, (_, b) => {
        const start = b * STEPS_PER_BAR;
        const covered = c.notes.some((x) => x.step <= start && x.step + x.len > start);
        return !covered && notesInBar(c, b).length > 0;
      }).filter(Boolean).length >= n,
  },
  melodyBusier: {
    text: (a: string, b: string) => `Give the ${a} more melody notes than the ${b} (it talks, the other sings)`,
    check: (c: Ctx, a: string, b: string) => {
      const sa = byName(c.song, a);
      const sb = byName(c.song, b);
      return !!sa && !!sb && sb.melody.length > 0 && sa.melody.length > sb.melody.length;
    },
  },
  longerNotes: {
    text: (a: string, b: string) => `Make the ${a}'s notes longer on average than the ${b}'s`,
    check: (c: Ctx, a: string, b: string) => {
      const sa = byName(c.song, a);
      const sb = byName(c.song, b);
      return !!sa && !!sb && sa.melody.length > 0 && sb.melody.length > 0 && avgLen(sa) > avgLen(sb);
    },
  },
  tempoRange: {
    text: (lo: number, hi: number) => `Set the tempo between ${lo} and ${hi} BPM`,
    check: (c: Ctx, lo: number, hi: number) => c.song.bpm >= lo && c.song.bpm <= hi,
  },
  // --- song form
  hasSection: { text: (name: string) => `Have a section called ${name}`, check: (c: Ctx, name: string) => !!byName(c.song, name) },
  playsAtLeast: {
    text: (name: string, n: number) => `Play the ${name} at least ${n} times in the arrangement`,
    check: (c: Ctx, name: string, n: number) => arrangedSections(c.song).filter((s) => s.name.toLowerCase() === name.toLowerCase()).length >= n,
  },
  startsWith: {
    text: (name: string) => `Start the song with the ${name}`,
    check: (c: Ctx, name: string) => arrangedSections(c.song)[0]?.name.toLowerCase() === name.toLowerCase(),
  },
  endsWith: {
    text: (name: string) => `End the song with the ${name}`,
    check: (c: Ctx, name: string) => last(arrangedSections(c.song))?.name.toLowerCase() === name.toLowerCase(),
  },
  beforeLast: {
    text: (a: string, b: string) => `Put the ${a} right before the last ${b}`,
    check: (c: Ctx, a: string, b: string) => {
      const names = arrangedSections(c.song).map((s) => s.name.toLowerCase());
      const lastB = names.lastIndexOf(b.toLowerCase());
      return lastB > 0 && names[lastB - 1] === a.toLowerCase();
    },
  },
  higherThan: {
    text: (a: string, b: string) => `Make the ${a} melody sit higher on average than the ${b}`,
    check: (c: Ctx, a: string, b: string) => {
      const sa = byName(c.song, a);
      const sb = byName(c.song, b);
      return !!sa && !!sb && sa.melody.length > 0 && sb.melody.length > 0 && avgPitch(c.song, sa) >= avgPitch(c.song, sb) + 2;
    },
  },
  busierThan: {
    text: (a: string, b: string) => `Give the ${a} more drum hits than the ${b}`,
    check: (c: Ctx, a: string, b: string) => {
      const sa = byName(c.song, a);
      const sb = byName(c.song, b);
      return !!sa && !!sb && countHits(sa) > countHits(sb);
    },
  },
  quietSection: {
    text: (name: string) => `Strip the drums out of the ${name} (a breakdown)`,
    check: (c: Ctx, name: string) => {
      const s = byName(c.song, name);
      return !!s && countHits(s) === 0;
    },
  },
  differentChords: {
    text: (a: string, b: string) => `Give the ${a} different chords from the ${b}`,
    check: (c: Ctx, a: string, b: string) => {
      const sa = byName(c.song, a);
      const sb = byName(c.song, b);
      const key = (s: Section) => s.chords.map((ch) => romanOf(ch, c.song.mode)).join(' ');
      return !!sa && !!sb && key(sa) !== key(sb);
    },
  },
  sectionStartsAway: {
    text: (name: string) => `Start the ${name} on a chord other than home`,
    check: (c: Ctx, name: string) => {
      const s = byName(c.song, name);
      return !!s && s.chords[0].root !== 0;
    },
  },
  sectionMelody: {
    text: (name: string, n: number) => `Write at least ${n} melody notes in the ${name}`,
    check: (c: Ctx, name: string, n: number) => (byName(c.song, name)?.melody.length ?? 0) >= n,
  },
  slowTempo: { text: (bpm: number) => `Set the tempo to ${bpm} BPM or slower`, check: (c: Ctx, bpm: number) => c.song.bpm <= bpm },
  fastTempo: { text: (bpm: number) => `Set the tempo to ${bpm} BPM or faster`, check: (c: Ctx, bpm: number) => c.song.bpm >= bpm },
} satisfies Record<string, RuleDef>;

export type RuleId = keyof typeof RULES;

/** Rules read the first section unless a form rule names one. */
export function checkRule(song: Song, ref: RuleRef): boolean {
  const [id, ...args] = ref;
  const s = song.sections[0];
  const ctx: Ctx = { song, s, notes: [...s.melody].sort((a, b) => a.step - b.step) };
  return (RULES[id].check as (c: Ctx, ...a: unknown[]) => boolean)(ctx, ...args);
}

export function ruleText(ref: RuleRef): string {
  const [id, ...args] = ref;
  return (RULES[id].text as (...a: unknown[]) => string)(...args);
}

/** Jam scoring: what share of the notes played landed on chord tones. */
export function jamScore(song: Song, taps: { step: number; degree: number }[]): { notes: number; ratio: number } {
  const s = song.sections[0];
  if (!taps.length) return { notes: 0, ratio: 0 };
  const fit = taps.filter((t) => fitsChord(t.degree, chordAtStep(s, t.step), song.mode)).length;
  return { notes: taps.length, ratio: fit / taps.length };
}

