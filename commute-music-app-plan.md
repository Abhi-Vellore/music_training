# Commute Music App — Implementation Plan

An offline-first PWA for learning music in ~25 minute commute chunks. No AI, no network, no decisions required from the user.

---

## 1. Goal and non-goals

**Goal:** build musical understanding — rhythm, phrasing, harmonic function — in a way that transfers directly to guitar and DJing, using time that is currently wasted.

**Non-goals for v1:**
- Not a DAW. Not a GarageBand replacement.
- Not a guitar tutor (you can't hold a guitar on a train).
- No AI, no server, no accounts, no sync.
- No sound design, mixing, or effects.

**The anti-feature list is the product.** Decision paralysis is the failure mode being designed against, so these are hard constraints, not v2 deferrals:

| Banned in v1 | Why |
|---|---|
| Instrument picker | Choice without taste = paralysis |
| Effects, mixer, volume faders | Not the skill being trained |
| Blank canvas / empty grid | Editing is easy, originating is hard |
| Tempo/key selection at session start | The daily constraint decides |
| Settings screen | If it needs config, it's wrong |

Every session opens with a constraint already chosen and four bars already populated. The user edits; they never start from nothing.

---

## 2. The two modes

The commute is ~5 min walk / ~15 min train / ~5 min walk. The app has exactly two modes matching that split.

### Walk mode — eyes-free, audio only, phone in pocket
Input is headphone transport buttons only. Screen is off.

### Train mode — screen and hands
Sequencer sandbox and screen-based drills.

The app should detect nothing and auto-switch nothing. Two big buttons on launch: **Walk** and **Train**. That is the entire navigation.

---

## 3. Content: what actually gets built

Ordered by transfer value across understanding-music / guitar / DJing.

### 3.1 Phrase counting (walk mode) — highest priority
Play a loop. User taps on every downbeat, double-taps on the **1** of each 4-bar phrase.

- Trains: feeling the 1, hearing 4/8/16-bar structure.
- Transfers to: DJ phrase awareness and beatmatching, guitar strumming and song form.
- Scoring: timing deviation in ms, phrase-boundary accuracy.
- Progression: 4-bar loops with a clear downbeat → loops with a syncopated intro → loops where the phrase boundary is only implied by harmony.

### 3.2 Interval recognition (walk mode)
Two notes play. Answer via two buttons — this requires binary or small-N answers, so ask **"was that bigger or smaller than a fifth?"** rather than "name the interval."

- Progression: octave/fifth/unison → thirds vs fourths → minor vs major thirds → sevenths.

### 3.3 Chord function (walk / train)
Play a four-chord progression in a fixed key. Ask which chord was the **vi**, or whether the progression resolved.

- Transfers to: guitar (same six shapes forever), DJing (harmonic mixing / Camelot wheel is just the circle of fifths).
- Always name chords by Roman numeral. The naming *is* the lesson.

### 3.4 Fretboard recall (train mode)
"Where is C on the A string?" Tap the fret on a static fretboard diagram.

- Pure flashcard. Impossible to drill while holding a guitar because your eyes are on your hands, which is exactly why it belongs on the train.
- Start: natural notes, strings E and A, frets 0–12. Expand later.

### 3.5 Sequencer sandbox (train mode)
Where experimenting happens. Constrained hard:

- 16 steps, 2 tracks: **chords** and **melody**.
- Key and tempo fixed per sketch, set by the daily constraint.
- Melody snaps to the diatonic scale. Nothing can sound wrong.
- Chords chosen from the six diatonic triads, labelled **I ii iii IV V vi**.
- Opens pre-populated with a generated-by-rule starting pattern.

**Mutate button** — deterministic transformations, no generation:
`transpose ±1 scale degree` · `invert melody` · `rotate pattern by N steps` · `swap chord for its relative minor/major` · `halve/double note density`

Each mutation is labelled with what it did. Hearing "invert melody" applied fifty times teaches inversion better than any explanation.

**Daily constraint** — a rotating deterministic prompt keyed to the date:
> *"4 bars · three notes only · minor · 92 BPM"*

This is the Twitter-replacement mechanic. There is always already something to do.

---

## 4. Architecture

```
Vite + TypeScript (no framework)
Tone.js            → all audio, synthesis only, zero samples
vite-plugin-pwa    → service worker, manifest, offline shell
IndexedDB (idb)    → sketches
localStorage       → drill scheduling state
```

**No framework.** Four screens and a sequencer grid do not need React, and every dependency is another thing to configure instead of building. If you strongly prefer React, use it — but do not add a router, a state library, or a component kit.

**No audio files.** Every sound is `Tone.Synth` / `Tone.MembraneSynth` / `Tone.NoiseSynth`. This means the entire app is a few hundred KB, offline works by default, and there is no sample-loading state to manage. Accept that it sounds like a cheap synth; that is not the skill being trained.

**Timing:** use `Tone.Transport` and schedule ahead. Never use `setTimeout` for musical events.

### Storage model

```ts
type Sketch = {
  id: string;
  createdAt: number;
  constraint: string;       // "4 bars · three notes · minor · 92bpm"
  key: string;              // "A"
  mode: 'major' | 'minor';
  bpm: number;
  chords: number[];         // scale degrees, one per bar
  melody: (number | null)[]; // 16 steps, scale degrees
  reviewed: boolean;
};

type DrillCard = {
  id: string;
  type: 'phrase' | 'interval' | 'function' | 'fretboard';
  bucket: 1 | 2 | 3 | 4 | 5;
  dueAtSession: number;
};
```

**Scheduling:** five-bucket Leitner. Correct → promote, wrong → back to bucket 1. Review intervals in *sessions*, not days: 1, 2, 4, 8, 16. Do not build SM-2; it is unnecessary at this scale and adds tuning parameters you'll fiddle with instead of practising.

Call `navigator.storage.persist()` on first launch so iOS doesn't evict IndexedDB.

---

## 5. Phase 0 — the spike (do this first, one evening)

**The whole eyes-free half of the design rests on one unverified assumption:** that headphone buttons can be captured as drill input on your phone. Test it before writing anything else.

The known approach:
1. A silent looping `<audio>` element (`playsinline`, started from a user gesture) to hold an active media session. Web Audio alone often does not register one on iOS.
2. Route drill audio through Tone.js independently.
3. `navigator.mediaSession.setActionHandler('nexttrack' | 'previoustrack', fn)` for the two answer inputs.

**Verify all of:**
- [ ] Handlers fire from physical headphone buttons (not just lock-screen controls)
- [ ] They still fire with the screen locked and phone in a pocket
- [ ] Tone.js audio keeps playing while the app is backgrounded
- [ ] Behaviour holds in the installed home-screen PWA, not just in Safari
- [ ] It survives being connected to Bluetooth ANC headphones specifically

**If the spike fails:** fall back to a single large full-screen tap target with the screen on and brightness at minimum. The drill design is unchanged; only the input is worse. Decide this before building, not after.

---

## 6. Build phases

Each phase ends with something usable on an actual commute. Do not start a phase before the previous one has survived two weeks of real use.

**Phase 1 — Walk mode, phrase counting only** *(target: one weekend)*
Offline shell, installable PWA, one drill, tap-on-the-1 scoring, a results screen. No sandbox, no other drills, no sketches. This is the smallest thing that is genuinely useful.

**Phase 2 — Train mode sandbox**
Sequencer grid, scale-locked, daily constraint, mutate button, save to IndexedDB.

**Phase 3 — Remaining drills + scheduling**
Interval and chord-function drills reusing the phrase-drill engine. Leitner buckets. A single session queue that mixes drill types.

**Phase 4 — Review queue and guitar**
Home-screen list of the week's unreviewed sketches, for listening back on real speakers. Fretboard recall drill. MIDI export.

**Explicitly deferred:** multiple keys per session, custom tempo, drum kit swapping, audio recording, sharing, streaks, any statistics beyond "sketches this week."

---

## 7. Risks

| Risk | Mitigation |
|---|---|
| mediaSession doesn't work as needed | Phase 0 spike; tap-target fallback |
| iOS PWA audio dies when backgrounded | Silent audio element keeps session alive; test in Phase 0 |
| Sandbox becomes GarageBand | Enforce the anti-feature table; every new control needs a written justification |
| Building the app replaces learning music | Phase gates: two weeks of real commute use before the next phase |
| Competes with the existing reading queue | Decide the split explicitly — e.g. music on the walk segments, reading on the train |
| Sub-bass judgment is unreliable on ANC | Review queue at home before deciding a sketch is good |

---

## 8. Suggested layout

```
src/
  audio/       tone-setup.ts, synths.ts, transport.ts
  drills/      phrase.ts, interval.ts, function.ts, fretboard.ts, engine.ts
  sandbox/     sequencer.ts, mutations.ts, constraint.ts
  theory/      scales.ts, chords.ts, intervals.ts   ← pure functions, unit-testable
  storage/     sketches.ts, schedule.ts
  ui/          walk.ts, train.ts, review.ts, shell.ts
  input/       media-session.ts, tap.ts
```

Keep `theory/` completely pure — no audio, no DOM. It's the part worth testing and the part you'll reuse if this ever becomes something else.
