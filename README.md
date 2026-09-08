# Commute Music

An offline-first PWA for learning music in ~25 minute commute chunks. No AI, no
network, no accounts, no decisions required at the start of a session.

Built to [`commute-music-app-plan.md`](./commute-music-app-plan.md).

## Running it

```bash
npm install
npm run dev
```

```bash
npm test
```

```bash
npm run build && npm run preview
```

## Phase 0 — the spike (do this before trusting walk mode)

The eyes-free half of the design rests on one assumption that **cannot be
verified on a laptop**: that headphone buttons reach the app as drill input.

The implementation is already in place — a silent looping `<audio>` element
holds the media session ([`src/audio/tone-setup.ts`](src/audio/tone-setup.ts)),
and `nexttrack` / `previoustrack` become the two answers
([`src/input/media-session.ts`](src/input/media-session.ts)). What is unverified
is whether iOS actually delivers those events on your phone and headphones.

To test: build, serve over HTTPS or `localhost`, add to the home screen, open
Walk mode, and check all of:

- [ ] Handlers fire from physical headphone buttons (not just lock-screen controls)
- [ ] They still fire with the screen locked and the phone in a pocket
- [ ] Tone.js audio keeps playing while the app is backgrounded
- [ ] Behaviour holds in the installed home-screen PWA, not just in Safari
- [ ] It survives Bluetooth ANC headphones specifically

**If it fails,** the fallback is already built and needs no code changes: walk
mode falls back to a full-screen tap target where a tap is a beat and a
double-tap marks the 1 ([`src/input/tap.ts`](src/input/tap.ts)). The drill
design is unchanged; only the input is worse.

## Architecture

```
Vite + TypeScript (no framework)
Tone.js            → all audio, synthesis only, zero samples
vite-plugin-pwa    → service worker, manifest, offline shell
IndexedDB (idb)    → sketches
localStorage       → drill scheduling state
```

```
src/
  audio/       tone-setup.ts, synths.ts, transport.ts
  drills/      phrase.ts, interval.ts, function.ts, fretboard.ts, engine.ts
  sandbox/     sequencer.ts, mutations.ts, constraint.ts
  theory/      scales.ts, chords.ts, intervals.ts, fretboard.ts  ← pure, unit-tested
  storage/     sketches.ts, schedule.ts
  ui/          walk.ts, train.ts, sandbox.ts, review.ts, shell.ts, session.ts
  input/       media-session.ts, tap.ts, hub.ts
```

`theory/` is pure — no audio, no DOM. It is the part worth testing and the part
that survives if this ever becomes something else.

### Notes on a few decisions

**Two logical inputs, three sources.** Headphone buttons, a full-screen tap
target, and two on-screen buttons all collapse into `primary` / `secondary`
through [`InputHub`](src/input/hub.ts). Drills never learn which one fired, so
every drill works in both modes without branching.

**Timing is measured on the audio clock.** Beat times come from
`Tone.Transport`'s scheduled callbacks and taps are stamped with
`AudioContext.currentTime`, so scoring compares two values from the same clock.
`setTimeout` is never used for a musical event.

**Progress saves after every drill, not at the end of the session.** You get off
the train mid-queue; the Leitner state should survive that. Card updates flush
immediately at the current session number, and only finishing the queue advances
the counter that review intervals are measured in.

**Audio start never blocks the UI.** `startAudio()` is called inside the user
gesture (which is what the autoplay policy requires) but is never awaited before
navigating, and it times out rather than hanging — a device that refuses to
start audio still leaves the app usable.

## Build phases

- [x] **Phase 1** — Walk mode, phrase counting, offline shell, installable PWA
- [x] **Phase 2** — Train mode sandbox: sequencer, daily constraint, mutations, IndexedDB
- [x] **Phase 3** — Interval and chord-function drills, Leitner buckets, mixed session queue
- [x] **Phase 4** — Review queue, fretboard recall
- [ ] MIDI export

The plan says not to start a phase before the previous one has survived two
weeks of real use. All four are implemented, but none have survived a single
commute yet — treat everything past Phase 1 as unvalidated against reality.

**Explicitly deferred:** multiple keys per session, custom tempo, drum kit
swapping, audio recording, sharing, streaks, statistics beyond "sketches this
week".

## The anti-feature list

These are hard constraints, not v2 deferrals. Decision paralysis is the failure
mode being designed against.

| Banned | Why |
|---|---|
| Instrument picker | Choice without taste = paralysis |
| Effects, mixer, volume faders | Not the skill being trained |
| Blank canvas / empty grid | Editing is easy, originating is hard |
| Tempo/key selection at session start | The daily constraint decides |
| Settings screen | If it needs config, it's wrong |

Every session opens with a constraint already chosen and four bars already
populated. Every new control needs a written justification.
