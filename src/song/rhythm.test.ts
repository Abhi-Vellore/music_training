import { describe, expect, it } from 'vitest';
import { chordAtStep, drumsFitEighths, drumsToEighths, drumsToSixteenths, lane16, placeNote, usesSixteenths } from './model';
import { formatMelody, loop, parseMelody, songFromSpec } from './notation';
import { render, swingNudge, type PlayEvent } from './render';
import { songToMidi } from './midi';
import { romanOf } from '../theory/harmony';

const of = (events: PlayEvent[], kind: PlayEvent['kind']) => events.filter((e) => e.kind === kind);

describe('sixteenth notes', () => {
  it('parses a 16th melody onto half steps and formats it back', () => {
    const text = '0.2.4-.. 0--------- ......';
    const notes = parseMelody(text.replace(/ /g, ''), true);
    expect(notes).toEqual([
      { step: 0, degree: 0, len: 0.5 },
      { step: 1, degree: 2, len: 0.5 },
      { step: 2, degree: 4, len: 1 },
      { step: 4, degree: 0, len: 5 },
    ]);
    expect(formatMelody(notes, 12, true)).toBe('0.2.4-..0------- --......');
  });

  it('expands and shrinks drum lanes without losing hits', () => {
    const d = { kick: 'x...x...', snare: '..x...x.', hat: 'xxxxxxxx' };
    const wide = drumsToSixteenths(d);
    expect(wide.kick).toBe('x.......x.......');
    expect(drumsFitEighths(wide)).toBe(true);
    expect(drumsToEighths(wide)).toEqual(d);
    expect(drumsFitEighths({ ...wide, hat: 'xxxxxxxxxxxxxxxx' })).toBe(false);
    expect(drumsFitEighths({ ...wide, hat: 'x.r.............' })).toBe(false);
  });

  it('places notes a sixteenth long', () => {
    const song = songFromSpec(loop('I I', { sixteenths: true }));
    const s = placeNote(song.sections[0], 1.5, 4, 0.5);
    expect(s.melody).toEqual([{ step: 1.5, degree: 4, len: 0.5 }]);
    expect(usesSixteenths(s)).toBe(true);
    expect(usesSixteenths(song.sections[0])).toBe(false);
  });

  it('renders 16th hats on half steps, and a roll as two hits', () => {
    const song = songFromSpec(loop('I', { drums: { kick: 'x...............', snare: '................', hat: 'xxxxxxxxxxxxxxrx' } }));
    const hats = of(render(song).events, 'hat');
    expect(hats.length).toBe(17);
    expect(hats.map((e) => e.step)).toContain(0.5);
    const roll = hats.filter((e) => e.step === 7);
    expect(roll.map((e) => e.nudge ?? 0).sort()).toEqual([0, 0.25]);
  });

  it('plays clap and open hat lanes, and exports them to MIDI', () => {
    const song = songFromSpec(loop('I', { drums: 'dance' }));
    const r = render(song);
    expect(of(r.events, 'clap').map((e) => e.step)).toEqual([2, 6]);
    expect(of(r.events, 'open').map((e) => e.step)).toEqual([1, 3, 5, 7]);
    const bytes = [...songToMidi(song)];
    const noteOns = (n: number) => bytes.filter((b, i) => b === 0x99 && bytes[i + 1] === n).length;
    expect(noteOns(39)).toBe(2);
    expect(noteOns(46)).toBe(4);
  });
});

describe('swing', () => {
  it('delays off-beats by up to a third of a step', () => {
    expect(swingNudge(0, 1, false)).toBe(0);
    expect(swingNudge(1, 1, false)).toBeCloseTo(1 / 3);
    expect(swingNudge(1, 0.5, false)).toBeCloseTo(1 / 6);
    expect(swingNudge(2, 1, false)).toBe(0);
    expect(swingNudge(0.5, 1, true)).toBeCloseTo(1 / 6);
    expect(swingNudge(1, 1, true)).toBe(0);
  });

  it('is applied in render and carried into MIDI timing', () => {
    const straight = songFromSpec(loop('I', { drums: 'rock' }));
    const swung = { ...straight, swing: 1 };
    const hat = (s: typeof straight) => of(render(s).events, 'hat').find((e) => e.step === 1)!;
    expect(hat(straight).nudge).toBeUndefined();
    expect(hat(swung).nudge).toBeCloseTo(1 / 3);
    expect(songToMidi(swung)).not.toEqual(songToMidi(straight));
  });
});

describe('swing follows the music, not the grid view', () => {
  it('the Shuffle preset swings its "&" hats on a 16th-view section', () => {
    const song = songFromSpec(loop('I', { drums: 'shuffle', sixteenths: true, swing: 1 }));
    const offHat = of(render(song).events, 'hat').find((e) => e.step === 1)!;
    expect(offHat.nudge).toBeCloseTo(1 / 3);
  });

  it('switching an eighths-only section to the 16th view sounds identical', () => {
    const eighths = songFromSpec(loop('I V', { drums: 'rock', swing: 1, melody: '0-.2-4.2 1-2-3-4-' }));
    const view16 = { ...eighths, sections: eighths.sections.map((s) => ({ ...s, sixteenths: true })) };
    expect(render(view16).events).toEqual(render(eighths).events);
  });

  it('a section with real sixteenths swings its sixteenths', () => {
    const song = songFromSpec(loop('I', { drums: 'pop16', swing: 1 }));
    const hats = of(render(song).events, 'hat');
    expect(hats.find((e) => e.step === 0.5)!.nudge).toBeCloseTo(1 / 6);
    expect(hats.find((e) => e.step === 1)!.nudge).toBeUndefined();
  });
});

describe('chord rhythm and the push', () => {
  it('strikes chords on the pattern', () => {
    const song = songFromSpec(loop('I IV', { comp: 'offbeats' }));
    const pads = of(render(song).events, 'pad');
    expect(pads.map((e) => e.step)).toEqual([1, 3, 5, 7, 9, 11, 13, 15]);
    expect(pads[0].dur).toBe(2);
  });

  it('holds by default, exactly as before', () => {
    const song = songFromSpec(loop('I IV'));
    expect(of(render(song).events, 'pad').map((e) => [e.step, e.dur])).toEqual([
      [0, 8],
      [8, 8],
    ]);
    expect(song.sections[0].comp).toBeUndefined();
  });

  it('pushes the next chord an eighth early and ties over the bar line', () => {
    const song = songFromSpec(loop('I IV V I', { push: true, bass: 'roots' }));
    const s = song.sections[0];
    const pads = of(render(song, s.id).events, 'pad');
    expect(pads.map((e) => [e.step, e.dur])).toEqual([
      [0, 7],
      [7, 8],
      [15, 8],
      [23, 8],
      [31, 1],
    ]);
    expect(romanOf(chordAtStep(s, 6.5), 'major')).toBe('I');
    expect(romanOf(chordAtStep(s, 7), 'major')).toBe('IV');
    expect(romanOf(chordAtStep(s, 7.5), 'major')).toBe('IV');
    expect(romanOf(chordAtStep(s, 31), 'major')).toBe('I');
    const bass = of(render(song, s.id).events, 'bass');
    expect(bass.map((e) => [e.step, e.dur])).toEqual([
      [0, 7],
      [7, 8],
      [15, 8],
      [23, 8],
      [31, 1],
    ]);
  });

  it('does not push past the end of the song', () => {
    const song = songFromSpec(loop('I V', { push: true }));
    const pads = of(render(song).events, 'pad');
    expect(pads[pads.length - 1]).toMatchObject({ step: 7, dur: 9 });
  });
});

describe('fills and bass that locks to the kick', () => {
  it('rolls the snare through the last two beats', () => {
    const song = songFromSpec(loop('I I', { drums: 'rock', fill: 'roll' }));
    const snares = of(render(song).events, 'snare').map((e) => e.step);
    expect(snares).toEqual([2, 6, 10, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5]);
  });

  it('drops everything but the melody for the last two beats', () => {
    const song = songFromSpec(loop('I I', { drums: 'rock', fill: 'stop', melody: '0------- 0-------' }));
    const r = render(song);
    expect(r.events.filter((e) => e.kind !== 'melody' && e.step >= 12)).toEqual([]);
    expect(r.events.filter((e) => e.kind !== 'melody').every((e) => e.step + e.dur <= 12)).toBe(true);
    expect(of(r.events, 'melody').length).toBe(2);
  });

  it('plays a bass note on every kick', () => {
    const song = songFromSpec(loop('I', { bass: 'kick', drums: { kick: 'x..x..x.........', snare: '................', hat: '................' } }));
    expect(of(render(song).events, 'bass').map((e) => [e.step, e.dur])).toEqual([
      [0, 1.5],
      [1.5, 1.5],
      [3, 5],
    ]);
  });
});

describe('older songs', () => {
  it('a song saved before 16ths renders with no new fields involved', () => {
    const legacy = {
      id: 'old',
      title: 'Old',
      key: 2,
      mode: 'major' as const,
      bpm: 96,
      sections: [
        {
          id: 's1',
          name: 'Verse',
          bars: 2,
          chords: songFromSpec(loop('I V')).sections[0].chords,
          inversions: [0, 0],
          melody: [{ step: 0, degree: 2, len: 2 }],
          bass: 'roots' as const,
          drums: { kick: 'x...x...', snare: '..x...x.', hat: 'xxxxxxxx' },
        },
      ],
      arrangement: ['s1'],
      createdAt: 0,
      updatedAt: 0,
    };
    const r = render(legacy);
    expect(r.total).toBe(16);
    expect(r.events.every((e) => Number.isInteger(e.step) && !e.nudge)).toBe(true);
    expect(of(r.events, 'hat').length).toBe(16);
    expect(lane16(legacy.sections[0].drums.hat)).toBe('x.'.repeat(8));
  });
});
