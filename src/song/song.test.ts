import { describe, expect, it } from 'vitest';
import { noteAt, placeNote, setBars, newSong } from './model';
import { formatMelody, loop, parseMelody, songFromSpec } from './notation';
import { melodyMidi, render, voiceChord } from './render';
import { songToMidi } from './midi';
import { parseRoman } from '../theory/harmony';

describe('melody notation', () => {
  it('round-trips', () => {
    const text = '2-4- 1-0- 0------- ';
    expect(formatMelody(parseMelody(text), 16)).toBe('2-4-1-0- 0-------');
  });
  it('handles low degrees and rests', () => {
    expect(parseMelody('y.z.')).toEqual([
      { step: 0, degree: -2, len: 1 },
      { step: 2, degree: -1, len: 1 },
    ]);
  });
});

describe('placeNote', () => {
  const section = songFromSpec(loop('I V', { melody: '0---4--- ........' })).sections[0];
  it('trims a ringing note when a new one starts inside it', () => {
    const next = placeNote(section, 2, 2, 2);
    expect(formatMelody(next.melody, 16)).toBe('0-2-4--- ........');
  });
  it('replaces notes it covers', () => {
    const next = placeNote(section, 0, 5, 8);
    expect(next.melody).toEqual([{ step: 0, degree: 5, len: 8 }]);
    expect(noteAt(next, 7)?.degree).toBe(5);
  });
  it('clamps at the end of the section', () => {
    expect(placeNote(section, 15, 1, 4).melody.at(-1)).toEqual({ step: 15, degree: 1, len: 1 });
  });
});

describe('render', () => {
  it('places melody in a singable register', () => {
    expect(melodyMidi(0, 0, 'major')).toBe(60);
    expect(melodyMidi(0, 9, 'minor')).toBe(57);
  });
  it('voices chords in one register', () => {
    for (const r of ['I', 'IV', 'V', 'vi', 'bVII']) {
      const v = voiceChord(parseRoman(r, 'major'), 0);
      expect(Math.min(...v)).toBeGreaterThanOrEqual(52);
      expect(Math.max(...v)).toBeLessThan(64);
    }
  });
  it('renders the whole arrangement end to end', () => {
    const song = newSong();
    const r = render(song);
    expect(r.total).toBe(4 * 4 * 8);
    expect(r.marks.map((m) => m.start)).toEqual([0, 32, 64, 96]);
    expect(r.events.filter((e) => e.kind === 'pad')).toHaveLength(16);
  });
  it('can resize a section', () => {
    const s = setBars(newSong().sections[0], 8);
    expect(s.chords).toHaveLength(8);
    expect(s.chords[4]).toEqual(s.chords[0]);
  });
});

describe('MIDI export', () => {
  it('writes a valid type-1 header and one track per layer plus tempo', () => {
    const bytes = songToMidi(newSong());
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('MThd');
    expect(bytes[9]).toBe(1);
    expect(bytes[11]).toBe(5);
    const trackCount = [...bytes].reduce((n, _, i) => n + (String.fromCharCode(...bytes.slice(i, i + 4)) === 'MTrk' ? 1 : 0), 0);
    expect(trackCount).toBe(5);
  });
});
