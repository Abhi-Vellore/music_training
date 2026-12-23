import type { Song } from '../../song/model';
import { sectionFromSpec, type SectionSpec, type SongSpec } from '../../song/notation';
import type { ComposeStep } from '../types';
import { compose, concept, jam, lesson, loop, quiz, unit } from './helpers';

/**
 * The pop rhythm track. Everything here is on the sixteenth grid with the rhythm tools
 * turned on, and the last lesson of each unit adds to one song, "My pop song".
 */

/** A drum bar in sixteenths (16 characters per lane). */
const d16 = (kick: string, snare: string, hat: string, clap = '................', open = '................') => ({ kick, snare, hat, clap, open });

const POP_BEAT = d16('x......x..x.....', '....x.......x...', 'xxxxxxxxxxxxxxxx', '....x.......x...');
const PLAIN16 = d16('x.......x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.');
const SPARSE16 = d16('x.......x.......', '........x.......', 'x...x...x...x...');
const NO_DRUMS16 = d16('................', '................', '................');

/** A one-section loop on the 16th grid. */
const pl = (chords: string, extra: Parameters<typeof loop>[1] = {}) => loop(chords, { sixteenths: true, ...extra });

/** Compose steps in this track always show the rhythm tools. */
const pop = (o: Parameters<typeof compose>[0]): ComposeStep => compose({ ...o, rhythmTools: true });

// --- The growing song ----------------------------------------------------------

const POP_SONG = { id: 'pop-song', title: 'My pop song' };

const CHORUS_GROOVE = d16('x......x..x.....', '................', 'xxxxxxxxxxxxxrxx', '....x.......x...');
const CHORUS_HOOK = '4.44.4-.2-..1.1- --..1.11.6-.4.4- --..0.00.2-.0.5- --..3.33.0-.0---';
const VERSE_TALK = '..00.0.1.2.2.1.0 ..44.4.4.2.1.1.. ..00.0.1.2.2.1.0 ..1.1.2.1-0-z---';
const PRE_LINE = '3-------4------- 3-------4---6---';

const chorusSpec = (more: Partial<SectionSpec> = {}): SectionSpec => ({
  name: 'Chorus',
  chords: 'I V vi IV',
  sixteenths: true,
  drums: CHORUS_GROOVE,
  bass: 'roots',
  ...more,
});
const verseSpec = (more: Partial<SectionSpec> = {}): SectionSpec => ({
  name: 'Verse',
  chords: 'vi IV I V',
  sixteenths: true,
  drums: CHORUS_GROOVE,
  bass: 'roots',
  ...more,
});
const preSpec = (more: Partial<SectionSpec> = {}): SectionSpec => ({
  name: 'Pre-chorus',
  chords: 'IV V IV V',
  sixteenths: true,
  drums: SPARSE16,
  bass: 'roots',
  ...more,
});

const POCKET = { comp: '332', push: true, bass: 'kick' as const };
const songOf = (sections: SectionSpec[], arrangement?: number[]): SongSpec => ({ bpm: 104, sections, arrangement });

/** Lessons that work on the chorus check the first section, so the Chorus goes first. */
function chorusFirst(saved: Song): Song {
  const i = saved.sections.findIndex((s) => s.name === 'Chorus');
  if (i <= 0) return saved;
  return { ...saved, sections: [saved.sections[i], ...saved.sections.filter((_, k) => k !== i)] };
}

/** Adds a Verse before the Chorus. It starts with the chorus beat, so there is something to pull back. */
function addVerse(saved: Song): Song {
  if (saved.sections.some((s) => s.name === 'Verse')) return saved;
  const chorus = saved.sections.find((s) => s.name === 'Chorus') ?? saved.sections[0];
  const verse = { ...sectionFromSpec(verseSpec(), saved.mode), drums: chorus.drums };
  return { ...saved, sections: [verse, ...saved.sections], arrangement: [verse.id, ...saved.arrangement] };
}

/** Adds a Pre-chorus between the first Verse and Chorus. */
function addPre(saved: Song): Song {
  const withVerse = addVerse(saved);
  if (withVerse.sections.some((s) => s.name === 'Pre-chorus')) return withVerse;
  const verse = withVerse.sections.find((s) => s.name === 'Verse');
  const pre = { ...sectionFromSpec(preSpec(), withVerse.mode), drums: verse?.drums ?? sectionFromSpec(preSpec(), withVerse.mode).drums };
  const at = withVerse.arrangement.findIndex((id) => withVerse.sections.find((s) => s.id === id)?.name === 'Chorus');
  const arrangement = [...withVerse.arrangement];
  arrangement.splice(at < 0 ? arrangement.length : at, 0, pre.id);
  const i = withVerse.sections.findIndex((s) => s.name === 'Chorus');
  const sections = [...withVerse.sections];
  sections.splice(i < 0 ? sections.length : i, 0, pre);
  return { ...withVerse, sections, arrangement };
}

// --- Unit: Pop grooves ---------------------------------------------------------

export const u18 = unit('u18', 'Pop grooves', 'Sixteenth notes, claps, dance-pop, trap, reggaeton, swing and fills: the beats under modern pop.', [
  lesson(
    'u18-l1',
    'Sixteenths',
    'Split every beat into four: 1 e & a.',
    concept(
      'Count in sixteenths',
      [
        'So far every beat split in two: 1 & 2 &. Modern pop splits it in four: 1 e & a, 2 e & a. Those in-between spots ("e" and "a") are sixteenth notes.',
        'A slow song with sixteenth hi-hats feels relaxed and busy at the same time: the tempo is calm, the hats are quick. Press the 16ths button in the editor to see the finer grid.',
      ],
      [
        ['Eighth hats (1 & 2 &)', pl('I V vi IV', { drums: PLAIN16, bpm: 90 })],
        ['Sixteenth hats (1 e & a)', pl('I V vi IV', { drums: d16('x.......x.......', '....x.......x...', 'xxxxxxxxxxxxxxxx'), bpm: 90 })],
      ],
    ),
    quiz('Eighths or sixteenths?', 'subdivision', 10),
    pop({
      title: 'Sixteenth hats',
      brief: 'Fill the hi-hat in on every sixteenth, keep the snare on 2 and 4, and add a kick on an "e" or "a" for a little kick.',
      layers: ['drums'],
      start: pl('I V vi IV', { drums: PLAIN16, bpm: 90 }),
      rules: [['hatSixteenths'], ['backbeat'], ['kickSixteenth']],
      solution: pl('I V vi IV', { drums: d16('x.......x..x....', '....x.......x...', 'xxxxxxxxxxxxxxxx'), bpm: 90 }),
    }),
  ),
  lesson(
    'u18-l2',
    'The clap',
    'The sound of the pop backbeat.',
    concept(
      'Snare, clap, or both',
      [
        'Pop records often put a clap on 2 and 4, alone or stacked on the snare. The clap is brighter and wider; the stack is the classic chart sound.',
        'Fewer kicks hit harder. Three or four well-placed kicks per bar, one of them on a sixteenth, is the shape of a lot of pop beats.',
      ],
      [
        ['Snare only', pl('vi IV I V', { drums: d16('x.......x.......', '....x.......x...', 'xxxxxxxxxxxxxxxx'), bpm: 96 })],
        ['Snare + clap', pl('vi IV I V', { drums: POP_BEAT, bpm: 96 })],
      ],
    ),
    pop({
      title: 'Clap the backbeat',
      brief: 'Clap on 2 and 4, put a kick on an "e" or "a", and use no more than four kicks.',
      layers: ['drums'],
      start: pl('vi IV I V', { drums: d16('x...x...x...x...', '....x.......x...', 'xxxxxxxxxxxxxxxx'), bpm: 96 }),
      rules: [['clapBackbeat'], ['kickSixteenth'], ['kickAtMost', 4]],
      solution: pl('vi IV I V', { drums: POP_BEAT, bpm: 96 }),
    }),
    quiz('Eighths or sixteenths?', 'subdivision', 6),
  ),
  lesson(
    'u18-l3',
    'Dance pop',
    'Four on the floor, open hats and a clap.',
    concept(
      'Dance-floor recipe',
      [
        'Kick on every beat. Clap on 2 and 4. An open hi-hat ("tss") on every "&", in between the kicks. Tempo around 118 to 128 BPM.',
        'That off-beat open hat is what makes it bounce: the kick says "down", the hat says "up".',
      ],
      [['Dance pop at 122 BPM', pl('vi IV I V', { drums: 'dance', bpm: 122, bass: 'octaves' })]],
    ),
    pop({
      title: 'Build a dance beat',
      brief: 'Kick on every beat, open hat on every "&", clap on 2 and 4, and set the tempo (Song tab) between 118 and 128 BPM.',
      layers: ['drums', 'form'],
      start: pl('vi IV I V', { drums: PLAIN16, bpm: 100 }),
      rules: [['fourOnFloor'], ['openHatOffbeats'], ['clapBackbeat'], ['tempoRange', 118, 128]],
      solution: pl('vi IV I V', { drums: 'dance', bpm: 122 }),
    }),
  ),
  lesson(
    'u18-l4',
    'Trap and half-time',
    'Fast hats, slow backbeat.',
    concept(
      'Two speeds at once',
      [
        'Trap-style pop puts the clap only on beat 3, so the groove feels half as fast, while the hi-hats run in sixteenths with quick rolls. Kicks land in odd places, often on an "a".',
        'In the 16th grid, tap a lit hi-hat square once more to make it a roll: two hits squeezed into one sixteenth. Tap it again to clear it.',
      ],
      [['Trap at 140 BPM', pl('vi IV I V', { drums: 'trap', bpm: 140, bass: 'kick' })]],
    ),
    pop({
      title: 'Make it trap',
      brief: 'Move the backbeat to beat 3 only (snare or clap), add a hi-hat roll, and put a kick on an "e" or "a".',
      layers: ['drums'],
      start: pl('vi IV I V', { drums: 'pop16', bpm: 140 }),
      rules: [['halfTimeAny'], ['hatRoll'], ['kickSixteenth']],
      solution: pl('vi IV I V', { drums: 'trap', bpm: 140 }),
    }),
    quiz('Which pop groove?', 'popGroove', 8, { pool: ['pop16', 'dance', 'trap'] }),
  ),
  lesson(
    'u18-l5',
    'Reggaeton',
    'The dembow rhythm.',
    concept(
      '3-3-2',
      [
        'Reggaeton and a lot of Latin pop run on the dembow: kick on every beat, and a snare on the "a" of 1, the "&" of 2, the "a" of 3 and the "&" of 4.',
        'Count it in sixteenths and the snare falls 3, then 3, then 2 sixteenths apart. That 3-3-2 shape comes back all through this track.',
      ],
      [['Dembow at 94 BPM', pl('vi IV I V', { drums: 'dembow', bpm: 94, bass: 'kick' })]],
    ),
    pop({
      title: 'Write the dembow',
      brief: 'Keep the kick on every beat, put the snare on the dembow, and set the tempo between 88 and 100 BPM.',
      layers: ['drums', 'form'],
      start: pl('vi IV I V', { drums: d16('x...x...x...x...', '....x.......x...', 'x.x.x.x.x.x.x.x.'), bpm: 110 }),
      rules: [['dembow'], ['fourOnFloor'], ['tempoRange', 88, 100]],
      solution: pl('vi IV I V', { drums: 'dembow', bpm: 94 }),
    }),
    quiz('Which pop groove?', 'popGroove', 8),
  ),
  lesson(
    'u18-l6',
    'Swing and shuffle',
    'Long-short, long-short.',
    concept(
      'Late off-beats',
      [
        'Swing delays every off-beat a little. A light swing gives a laid-back bounce; a full shuffle makes the eighths long-short, long-short, like a triplet.',
        'Swing is a feel for the whole song, so it lives in the Song tab. Try the same beat both ways.',
      ],
      [
        ['Straight', loop('I IV', { drums: 'rock', bass: 'pulse', bpm: 96, melody: '0-2-4-2- 3-3-2-1-' })],
        ['Shuffle', loop('I IV', { drums: 'rock', bass: 'pulse', bpm: 96, swing: 1, melody: '0-2-4-2- 3-3-2-1-' })],
      ],
    ),
    quiz('Straight or swung?', 'swingFeel', 10),
    pop({
      title: 'Shuffle it',
      brief: 'Put the hi-hat on every eighth, keep the backbeat, and swing the song (Song tab: Light swing or Shuffle).',
      layers: ['drums', 'form'],
      start: loop('I IV', { drums: { kick: 'x...x...', snare: '..x...x.', hat: 'x.x.x.x.' }, bpm: 96, melody: '0-2-4-2- 3-3-2-1-' }),
      rules: [['swung'], ['hatEighths'], ['backbeat']],
      solution: loop('I IV', { drums: 'rock', bpm: 96, swing: 1, melody: '0-2-4-2- 3-3-2-1-' }),
    }),
  ),
  lesson(
    'u18-l7',
    'Fills into the chorus',
    'Run-ups and drop-outs.',
    concept(
      'Announce the chorus',
      [
        'The last bar before a chorus is a signal. A snare roll builds a run-up. A drop-out (everything stops but the voice) leaves a gap the chorus crashes into.',
        'In the Drums tab, "Last bar" sets what the final bar of a section does.',
      ],
      [
        [
          'Verse with a snare roll, then the chorus',
          { bpm: 104, sections: [{ name: 'Verse', chords: 'vi IV', sixteenths: true, drums: SPARSE16, fill: 'roll' }, { name: 'Chorus', chords: 'I V', sixteenths: true, drums: POP_BEAT }] },
        ],
        [
          'Pre-chorus that drops out',
          { bpm: 104, sections: [{ name: 'Pre-chorus', chords: 'IV V', sixteenths: true, drums: PLAIN16, fill: 'stop' }, { name: 'Chorus', chords: 'I V', sixteenths: true, drums: POP_BEAT }] },
        ],
      ],
    ),
    pop({
      title: 'Roll into the chorus',
      brief: 'Give the Verse a lighter beat than the Chorus, and end the Verse with a snare roll. Switch sections with the buttons at the top.',
      layers: ['drums', 'form'],
      start: { bpm: 104, sections: [{ name: 'Verse', chords: 'vi IV', sixteenths: true, drums: POP_BEAT }, { name: 'Chorus', chords: 'I V', sixteenths: true, drums: POP_BEAT }] },
      rules: [['fillIs', 'Verse', 'roll'], ['busierThan', 'Chorus', 'Verse']],
      solution: { bpm: 104, sections: [{ name: 'Verse', chords: 'vi IV', sixteenths: true, drums: SPARSE16, fill: 'roll' }, { name: 'Chorus', chords: 'I V', sixteenths: true, drums: POP_BEAT }] },
    }),
    pop({
      title: 'The drop-out',
      brief: 'End the Pre-chorus with a drop-out, so the Chorus lands on silence.',
      layers: ['drums', 'form'],
      start: { bpm: 104, sections: [{ name: 'Pre-chorus', chords: 'IV V', sixteenths: true, drums: PLAIN16, melody: '3-------4------- 3-------4---6---' }, { name: 'Chorus', chords: 'I V', sixteenths: true, drums: POP_BEAT }] },
      rules: [['fillIs', 'Pre-chorus', 'stop'], ['backbeatIn', 'Chorus']],
      solution: {
        bpm: 104,
        sections: [{ name: 'Pre-chorus', chords: 'IV V', sixteenths: true, drums: PLAIN16, fill: 'stop', melody: '3-------4------- 3-------4---6---' }, { name: 'Chorus', chords: 'I V', sixteenths: true, drums: POP_BEAT }],
      },
    }),
  ),
  lesson(
    'u18-l8',
    'Your chorus groove',
    'Start "My pop song".',
    concept(
      'Start with the beat',
      [
        'Plenty of pop songs start as a beat and four chords. This lesson starts a song that the rest of the track builds on, saved in Studio as "My pop song".',
        'Pick a tempo you like between 96 and 124, then write a beat with a backbeat, a kick on a sixteenth and at least one hi-hat roll.',
      ],
    ),
    pop({
      title: 'Chorus groove',
      brief: 'Set the tempo between 96 and 124 BPM, put a snare or clap on 2 and 4, a kick on an "e" or "a", and a hi-hat roll.',
      layers: ['drums', 'form'],
      start: { bpm: 90, sections: [chorusSpec({ drums: NO_DRUMS16 })] },
      rules: [['tempoRange', 96, 124], ['backbeatAny'], ['kickSixteenth'], ['hatRoll']],
      solution: songOf([chorusSpec()]),
      carry: { ...POP_SONG, from: chorusFirst },
    }),
  ),
]);

// --- Unit: Hook rhythm -----------------------------------------------------------

export const u19 = unit('u19', 'Hook rhythm', 'Toplines that groove: sixteenths, pushed notes, repeated-note hooks and rhythm-first writing.', [
  lesson(
    'u19-l1',
    'Sixteenth melodies',
    'Quick syllables, catchy lines.',
    concept(
      'Words make rhythm',
      [
        'A pop vocal moves like speech: quick syllables on sixteenths, then a long note to land on. Say a line out loud and you will hear its rhythm before you pick a single note.',
        'Pick "¼ beat" in the editor for sixteenth notes.',
      ],
      [
        ['Eighths only', pl('I V vi IV', { drums: POP_BEAT, bpm: 92, melody: '2...2...4...0--- 1...1...6...4--- 0...0...2...5--- 5...5...3...0---' })],
        ['With sixteenths', pl('I V vi IV', { drums: POP_BEAT, bpm: 92, melody: '2.22.4-.0------- 1.11.6-.4------- 0.00.2-.5------- 5.55.3-.0-------' })],
      ],
    ),
    pop({
      title: 'Sixteenth topline',
      brief: 'Write at least 10 notes, start at least three on an "e" or "a", keep most of them green, and end on green.',
      layers: ['melody'],
      start: pl('I V vi IV', { drums: POP_BEAT, bpm: 92, bass: 'roots' }),
      rules: [['sixteenthNotes', 3], ['notesAtLeast', 10], ['fitRatio', 0.6], ['endsFit']],
      solution: pl('I V vi IV', { drums: POP_BEAT, bpm: 92, bass: 'roots', melody: '2.22.4-.0------- 1.11.6-.4------- 0.00.2-.5------- 5.55.3-.0-------' }),
    }),
    quiz('On or off the beat?', 'syncopation', 8),
  ),
  lesson(
    'u19-l2',
    'Push the beat',
    'Land a note before the bar line.',
    concept(
      'Anticipation',
      [
        'Instead of singing the big note right on beat 1, sing it a sixteenth or an eighth early and hold it over the bar line. It sounds eager, like the singer can\'t wait.',
        'A pushed note belongs to the chord that is coming, so pick a note from the next bar\'s chord.',
      ],
      [
        ['On the beat', pl('I V vi IV', { drums: POP_BEAT, bpm: 96, melody: '0...2...4....... 4...1...6...4... 0...2........... 5...3...0-------' })],
        ['Pushed', pl('I V vi IV', { drums: POP_BEAT, bpm: 96, melody: '0...2...4.....4- ---.1...6...4... 0...2.......0.5- ---.3...0-------' })],
      ],
    ),
    pop({
      title: 'Push a note',
      brief: 'Push at least one note: start it on the last "&" or "a" of a bar and hold it over beat 1, using a note from the coming chord. Use at least 8 notes.',
      layers: ['melody'],
      start: pl('I V vi IV', { drums: POP_BEAT, bpm: 96, melody: '0...2...4....... 4...1...6...4... 0...2........... 5...3...0-------' }),
      rules: [['pushNote'], ['pushNoteFits'], ['notesAtLeast', 8]],
      solution: pl('I V vi IV', { drums: POP_BEAT, bpm: 96, melody: '0...2...4.....4- ---.1...6...4... 0...2.......0.5- ---.3...0-------' }),
    }),
  ),
  lesson(
    'u19-l3',
    'One-note hooks',
    'When the rhythm is the hook.',
    concept(
      'Hammer one pitch',
      [
        'A lot of pop hooks stay on one note and let the rhythm do the work. If the rhythm is catchy, the melody barely needs to move.',
        'Pick a note that fits every chord, or nudge it a step when the chord changes.',
      ],
      [['A rhythm hook', pl('I V vi IV', { drums: POP_BEAT, bpm: 100, melody: '4.4.44.4-....... 4.4.44.4-....... 2.2.22.2-....... 0.0.00.0-.......' })]],
    ),
    pop({
      title: 'Rhythm hook',
      brief: 'Hit the same note at least four times in a row, start at least two notes on an "e" or "a", and keep at least 70% of notes green.',
      layers: ['melody'],
      start: pl('I V vi IV', { drums: POP_BEAT, bpm: 100 }),
      rules: [['repeatedNotes', 4], ['sixteenthNotes', 2], ['fitRatio', 0.7]],
      solution: pl('I V vi IV', { drums: POP_BEAT, bpm: 100, melody: '4.4.44.4-....... 4.4.44.4-....... 2.2.22.2-....... 0.0.00.0-.......' }),
    }),
    quiz('Same or different?', 'sameDifferent', 8),
  ),
  lesson(
    'u19-l4',
    'Rhythm first',
    'Tap the rhythm, then choose the notes.',
    concept(
      'Write the rhythm, then the pitches',
      [
        'Many writers find the rhythm of a line first, then give it pitches. In the editor, tap a rhythm on one row, then tap a different row where a note starts: it changes pitch and keeps its rhythm.',
        'You can also open the Keyboard, press Record, and tap along with the loop. Taps snap to the nearest eighth.',
      ],
    ),
    pop({
      title: 'Same rhythm, new notes',
      brief: 'Give bars 1, 2 and 3 the same rhythm (with at least two sixteenths) but different notes. Use at least 12 notes.',
      layers: ['melody'],
      start: pl('I V vi IV', { drums: POP_BEAT, bpm: 96, melody: '2.22.4-.0------- ................ ................ ................' }),
      rules: [['sameRhythm', [0, 1, 2]], ['sixteenthNotes', 2], ['notesAtLeast', 12]],
      solution: pl('I V vi IV', { drums: POP_BEAT, bpm: 96, melody: '2.22.4-.0------- 1.11.6-.4------- 0.00.2-.5------- 0-------........' }),
    }),
    jam('Tap along', 'Tap a rhythm on the keys while the groove plays. Play at least 24 notes, mostly green.', pl('I V vi IV', { drums: POP_BEAT, bpm: 96, bass: 'kick' }), 24, 0.6),
  ),
  lesson(
    'u19-l5',
    'Come in late',
    'Leave beat 1 to the drums.',
    concept(
      'Start after the one',
      [
        'Pop vocals rarely start right on beat 1. The kick owns the downbeat; the voice comes in just after, on the "e" or the "&". It sounds conversational.',
      ],
      [['Late entries', pl('I V vi IV', { drums: POP_BEAT, bpm: 100, melody: '...22.4-0-...... ...11.6-4-...... ...00.2-5-...... ...55.3-0-------' })]],
    ),
    pop({
      title: 'After the one',
      brief: 'In at least three bars, leave beat 1 silent and come in after it. Start at least two notes on an "e" or "a", and end on green.',
      layers: ['melody'],
      start: pl('I V vi IV', { drums: POP_BEAT, bpm: 100, melody: '2...2...4....... 1...1...6....... 0...0...2....... 5...5...3...0---' }),
      rules: [['restOnOne', 3], ['sixteenthNotes', 2], ['endsFit']],
      solution: pl('I V vi IV', { drums: POP_BEAT, bpm: 100, melody: '...22.4-0-...... ...11.6-4-...... ...00.2-5-...... ...55.3-0-------' }),
    }),
  ),
  lesson(
    'u19-l6',
    'Talk, then sing',
    'Busy verse, long chorus.',
    concept(
      'Contrast in rhythm',
      [
        'A classic pop move: the verse talks (lots of short notes, like speech) and the chorus sings (fewer, longer notes you can belt). The change of rhythm alone makes the chorus feel bigger.',
      ],
      [
        [
          'Verse then chorus',
          {
            bpm: 100,
            sections: [
              { name: 'Verse', chords: 'vi IV I V', sixteenths: true, drums: SPARSE16, melody: VERSE_TALK },
              { name: 'Chorus', chords: 'I V vi IV', sixteenths: true, drums: POP_BEAT, melody: '4-------4---2--- 1-------1---6--- 0-------0---2--- 3---------------' },
            ],
          },
        ],
      ],
    ),
    pop({
      title: 'Talk, then sing',
      brief: 'Give the Chorus a melody of at least 4 notes, with longer notes than the Verse and fewer of them.',
      layers: ['melody', 'form'],
      start: {
        bpm: 100,
        sections: [
          { name: 'Verse', chords: 'vi IV I V', sixteenths: true, drums: SPARSE16, melody: VERSE_TALK },
          { name: 'Chorus', chords: 'I V vi IV', sixteenths: true, drums: POP_BEAT },
        ],
      },
      rules: [['sectionMelody', 'Chorus', 4], ['longerNotes', 'Chorus', 'Verse'], ['melodyBusier', 'Verse', 'Chorus']],
      solution: {
        bpm: 100,
        sections: [
          { name: 'Verse', chords: 'vi IV I V', sixteenths: true, drums: SPARSE16, melody: VERSE_TALK },
          { name: 'Chorus', chords: 'I V vi IV', sixteenths: true, drums: POP_BEAT, melody: '4-------4---2--- 1-------1---6--- 0-------0---2--- 3---------------' },
        ],
      },
    }),
  ),
  lesson(
    'u19-l7',
    'Your chorus hook',
    'A topline for "My pop song".',
    concept(
      'The hook',
      [
        'Back to your song. Write the chorus hook over the beat you made: sixteenths, a repeated note, and a push into the next bar.',
        'If you skipped the groove lesson, you start from a ready-made beat.',
      ],
    ),
    pop({
      title: 'Chorus hook',
      brief: 'Start at least three notes on an "e" or "a", repeat a note three times in a row, push a note over a bar line, and end on green.',
      layers: ['melody'],
      start: songOf([chorusSpec()]),
      rules: [['sixteenthNotes', 3], ['repeatedNotes', 3], ['pushNote'], ['endsFit']],
      solution: songOf([chorusSpec({ melody: CHORUS_HOOK })]),
      carry: { ...POP_SONG, from: chorusFirst },
    }),
  ),
]);

// --- Unit: In the pocket ------------------------------------------------------------

export const u20 = unit('u20', 'In the pocket', 'Chord rhythm, the 3-3-2, pushed chords and bass that locks to the kick.', [
  lesson(
    'u20-l1',
    'Chord rhythm',
    'Same chords, new song.',
    concept(
      'How you play the chords',
      [
        'Four chords can sound like a ballad, a reggae tune or a dance track depending only on their rhythm. Held chords float; off-beat stabs bounce; pumping eighths drive.',
        'In the Chords tab, "Chord rhythm" picks how each bar\'s chord is played.',
      ],
      [
        ['Held', pl('I V vi IV', { comp: 'held', drums: PLAIN16, bpm: 100 })],
        ['Off-beat stabs', pl('I V vi IV', { comp: 'offbeats', drums: PLAIN16, bpm: 100 })],
        ['Pumping eighths', pl('I V vi IV', { comp: 'pump', drums: PLAIN16, bpm: 100 })],
      ],
    ),
    quiz('Chord rhythm', 'chordRhythm', 10),
    pop({
      title: 'Make the chords bounce',
      brief: 'Give the chords a rhythm that strikes on at least two off-beats.',
      layers: ['chords'],
      start: pl('I V vi IV', { drums: PLAIN16, bpm: 100 }),
      rules: [['compRhythm'], ['compOffbeats', 2]],
      solution: pl('I V vi IV', { drums: PLAIN16, bpm: 100, comp: 'offbeats' }),
    }),
  ),
  lesson(
    'u20-l2',
    'The 3-3-2',
    'The most common rhythm in pop.',
    concept(
      'Tresillo',
      [
        'Strike on beat 1, the "&" of 2, and beat 4: three eighths, three eighths, two. It is the same 3-3-2 shape as the dembow, slowed down, and it sits under a huge number of pop songs.',
        'When the chords and kick share that rhythm, the whole track hits as one.',
      ],
      [['3-3-2 chords and kick', pl('vi IV I V', { comp: '332', drums: d16('x.....x.....x...', '....x.......x...', 'xxxxxxxxxxxxxxxx'), bpm: 98, bass: 'kick' })]],
    ),
    pop({
      title: 'Chords with the kick',
      brief: 'Put the kick on the 3-3-2 (beat 1, the "&" of 2, beat 4) and make the chords strike exactly where the kick does.',
      layers: ['chords', 'drums'],
      start: pl('vi IV I V', { drums: PLAIN16, bpm: 98 }),
      rules: [['compMatchesKick'], ['kickOffbeat']],
      solution: pl('vi IV I V', { comp: '332', drums: d16('x.....x.....x...', '....x.......x...', 'x.x.x.x.x.x.x.x.'), bpm: 98 }),
    }),
    quiz('Chord rhythm', 'chordRhythm', 8, { pool: ['held', 'beats', 'offbeats', '332'] }),
  ),
  lesson(
    'u20-l3',
    'Push the chords',
    'Chords that arrive early.',
    concept(
      'Leaning forward',
      [
        'Pushed chords change an eighth note before the bar line, then hold through the downbeat. Bass usually pushes with them. It is one of the clearest marks of a pop production.',
        'Turn on "Push" in the Chords tab. The melody grid recolors: the last "&" of each bar now belongs to the next chord.',
      ],
      [
        ['On the one', pl('I V vi IV', { comp: 'beats', drums: PLAIN16, bpm: 100 })],
        ['Pushed', pl('I V vi IV', { comp: 'beats', push: true, drums: PLAIN16, bpm: 100 })],
      ],
    ),
    quiz('Pushed or not?', 'pushFeel', 10),
    pop({
      title: 'Push the chords',
      brief: 'Turn on the push and give the chords a rhythm.',
      layers: ['chords'],
      start: pl('I V vi IV', { drums: PLAIN16, bpm: 100 }),
      rules: [['pushed'], ['compRhythm']],
      solution: pl('I V vi IV', { drums: PLAIN16, bpm: 100, comp: '332', push: true }),
    }),
    pop({
      title: 'Push together',
      brief: 'Push the chords, and push a melody note with them: start it on the last "&" or "a" of a bar, hold it over beat 1, and make it fit the coming chord.',
      layers: ['chords', 'melody'],
      start: pl('I V vi IV', { drums: PLAIN16, bpm: 100, comp: '332', melody: '0...2...4....... 4...1...6...4... 0...2........... 5...3...0-------' }),
      rules: [['pushed'], ['pushNote'], ['pushNoteFits']],
      solution: pl('I V vi IV', { drums: PLAIN16, bpm: 100, comp: '332', push: true, melody: '0...2...4.....4- ---.1...6...4... 0...2.......0.5- ---.3...0-------' }),
    }),
  ),
  lesson(
    'u20-l4',
    'Lock the bass to the kick',
    'Bass and kick as one instrument.',
    concept(
      'One rhythm, two sounds',
      [
        'In most pop, the bass plays exactly when the kick does. The kick gives the punch, the bass gives the note. Choose "Lock to kick" in the Bass tab, and the kick pattern becomes the bass rhythm.',
        'So writing the kick is writing the bass line. Keep it to a few hits, with one on a sixteenth.',
      ],
      [['Bass locked to a syncopated kick', pl('vi IV I V', { drums: d16('x..x..x...x.....', '....x.......x...', 'xxxxxxxxxxxxxxxx'), bass: 'kick', bpm: 98 })]],
    ),
    pop({
      title: 'Lock it',
      brief: 'Lock the bass to the kick, then shape the kick: at least one on an "e" or "a", and no more than five.',
      layers: ['bass', 'drums'],
      start: pl('vi IV I V', { drums: d16('x...x...x...x...', '....x.......x...', 'xxxxxxxxxxxxxxxx'), bpm: 98 }),
      rules: [['bassIs', 'kick'], ['kickSixteenth'], ['kickAtMost', 5]],
      solution: pl('vi IV I V', { drums: d16('x..x..x...x.....', '....x.......x...', 'xxxxxxxxxxxxxxxx'), bass: 'kick', bpm: 98 }),
    }),
    quiz('Bass styles', 'bassStyle', 8, { pool: ['roots', 'pulse', 'octaves', 'walk'] }),
  ),
  lesson(
    'u20-l5',
    'Dance-pop pocket',
    'Everything off the beat that the kick isn\'t on.',
    concept(
      'Fill the gaps',
      [
        'Dance pop is a game of up and down: kick on every beat (down), chords and open hats on every "&" (up). Nothing collides, so everything is heard.',
      ],
      [['Up and down', pl('vi IV I V', { drums: 'dance', comp: 'offbeats', bass: 'octaves', bpm: 122 })]],
    ),
    pop({
      title: 'Up and down',
      brief: 'Kick on every beat, open hat on every "&", chords on at least four off-beats, at 118 to 128 BPM.',
      layers: ['chords', 'drums', 'form'],
      start: pl('vi IV I V', { drums: PLAIN16, bpm: 104 }),
      rules: [['fourOnFloor'], ['openHatOffbeats'], ['compOffbeats', 4], ['tempoRange', 118, 128]],
      solution: pl('vi IV I V', { drums: 'dance', comp: 'offbeats', bpm: 122 }),
    }),
  ),
  lesson(
    'u20-l6',
    'Your chorus pocket',
    'Chord rhythm, push and bass for "My pop song".',
    concept('Back to your song', ['Give your chorus chords a rhythm, push them, and lock the bass to your kick. Play it: the hook you wrote should sit right on top.']),
    pop({
      title: 'Chorus pocket',
      brief: 'Give the chorus chords a rhythm, push them, and lock the bass to the kick.',
      layers: ['chords', 'bass', 'melody'],
      start: songOf([chorusSpec({ melody: CHORUS_HOOK })]),
      rules: [['compRhythm'], ['pushed'], ['bassIs', 'kick']],
      solution: songOf([chorusSpec({ melody: CHORUS_HOOK, ...POCKET })]),
      carry: { ...POP_SONG, from: chorusFirst },
    }),
  ),
]);

// --- Unit: Pop song ---------------------------------------------------------------

const FULL_CHORUS = chorusSpec({ melody: CHORUS_HOOK, ...POCKET });

export const u21 = unit('u21', 'Write a pop song', 'Verse, pre-chorus and chorus, shaped by rhythm: finish "My pop song".', [
  lesson(
    'u21-l1',
    'Pop song shapes',
    'How rhythm builds a song.',
    concept(
      'Verse, pre, chorus',
      [
        'A typical pop song goes verse, pre-chorus, chorus, then again, then a bridge or a breakdown, then the last chorus.',
        'Much of the build is rhythm: a half-time or sparse verse, a pre-chorus that gets busier and ends with a fill or a drop-out, and a chorus with the full beat and long, belted notes.',
      ],
      [
        [
          'Verse, pre-chorus, chorus',
          {
            bpm: 104,
            sections: [
              verseSpec({ drums: SPARSE16, melody: VERSE_TALK }),
              preSpec({ drums: PLAIN16, fill: 'roll', melody: PRE_LINE }),
              FULL_CHORUS,
            ],
          },
        ],
      ],
    ),
    quiz('Which is bigger?', 'sectionContrast', 8),
    quiz('Which pop groove?', 'popGroove', 8),
  ),
  lesson(
    'u21-l2',
    'Half-time verse',
    'Hold back, then hit.',
    concept('Half the backbeat', ['Moving the verse backbeat to beat 3 only makes it feel slower without changing the tempo. When the chorus brings back 2 and 4, it feels like it speeds up.']),
    pop({
      title: 'Half-time verse',
      brief: 'Make the Verse half-time (snare or clap on beat 3 only), keep a full backbeat in the Chorus, and give the Chorus more drum hits.',
      layers: ['drums', 'form'],
      start: { bpm: 104, sections: [verseSpec({ drums: POP_BEAT }), chorusSpec({ drums: POP_BEAT })] },
      rules: [['halfTimeIn', 'Verse'], ['backbeatIn', 'Chorus'], ['busierThan', 'Chorus', 'Verse']],
      solution: { bpm: 104, sections: [verseSpec({ drums: SPARSE16 }), chorusSpec({ drums: POP_BEAT })] },
    }),
  ),
  lesson(
    'u21-l3',
    'Build the pre-chorus',
    'Tension before the release.',
    concept(
      'The ramp',
      [
        'The pre-chorus is a ramp. Busier drums than the verse, chords pushed forward, and a fill at the end that announces the chorus.',
      ],
    ),
    pop({
      title: 'Build the ramp',
      brief: 'Give the Pre-chorus more drum hits than the Verse, push its chords, and end it with a snare roll.',
      layers: ['drums', 'chords', 'form'],
      start: { bpm: 104, sections: [verseSpec({ drums: SPARSE16 }), preSpec({ drums: SPARSE16 }), chorusSpec({ drums: POP_BEAT })] },
      rules: [['busierThan', 'Pre-chorus', 'Verse'], ['pushedIn', 'Pre-chorus'], ['fillIs', 'Pre-chorus', 'roll']],
      solution: { bpm: 104, sections: [verseSpec({ drums: SPARSE16 }), preSpec({ drums: PLAIN16, push: true, fill: 'roll' }), chorusSpec({ drums: POP_BEAT })] },
    }),
  ),
  lesson(
    'u21-l4',
    'Your verse',
    'Add a Verse to "My pop song".',
    concept('The verse talks', ['Your song now gets a Verse before the Chorus. Make it half-time, and write a busy, speech-like melody with shorter notes than the chorus.']),
    pop({
      title: 'Write the verse',
      brief: 'Make the Verse half-time, write at least 10 Verse notes, more of them than the Chorus has, with the Chorus notes longer on average.',
      layers: ['melody', 'drums', 'form'],
      start: songOf([verseSpec(), FULL_CHORUS], [0, 1]),
      rules: [['halfTimeIn', 'Verse'], ['sectionMelody', 'Verse', 10], ['melodyBusier', 'Verse', 'Chorus'], ['longerNotes', 'Chorus', 'Verse']],
      solution: songOf([verseSpec({ drums: SPARSE16, melody: VERSE_TALK }), FULL_CHORUS], [0, 1]),
      carry: { ...POP_SONG, from: addVerse },
    }),
  ),
  lesson(
    'u21-l5',
    'Your pre-chorus',
    'The ramp into your chorus.',
    concept('Ramp up', ['A Pre-chorus now sits between your Verse and Chorus. Give it a melody, a busier beat than the verse, and a fill into the chorus.']),
    pop({
      title: 'Pre-chorus lift',
      brief: 'Write at least 4 Pre-chorus notes, give it more drum hits than the Verse, and end it with a snare roll.',
      layers: ['melody', 'drums', 'chords', 'form'],
      start: songOf([verseSpec({ drums: SPARSE16, melody: VERSE_TALK }), preSpec(), FULL_CHORUS], [0, 1, 2]),
      rules: [['sectionMelody', 'Pre-chorus', 4], ['busierThan', 'Pre-chorus', 'Verse'], ['fillIs', 'Pre-chorus', 'roll']],
      solution: songOf(
        [verseSpec({ drums: SPARSE16, melody: VERSE_TALK }), preSpec({ drums: PLAIN16, fill: 'roll', melody: PRE_LINE }), FULL_CHORUS],
        [0, 1, 2],
      ),
      carry: { ...POP_SONG, from: addPre },
    }),
  ),
  lesson(
    'u21-l6',
    'Finish your pop song',
    'Order it, play it, keep it.',
    concept(
      'The whole song',
      [
        'Put it in order: Verse, Pre-chorus, Chorus, and around again, ending on the Chorus. Then press Play song and listen all the way through.',
        'It stays in Studio as "My pop song". Keep shaping it there, or export MIDI to finish it in GarageBand, Logic or Ableton.',
      ],
    ),
    pop({
      title: 'Full pop song',
      brief: 'Start with the Verse, play the Chorus at least twice, put the Pre-chorus right before the last Chorus, and end on the Chorus.',
      layers: ['form', 'melody', 'chords', 'bass', 'drums'],
      start: songOf(
        [verseSpec({ drums: SPARSE16, melody: VERSE_TALK }), preSpec({ drums: PLAIN16, fill: 'roll', melody: PRE_LINE }), FULL_CHORUS],
        [0, 1, 2],
      ),
      rules: [['startsWith', 'Verse'], ['playsAtLeast', 'Chorus', 2], ['beforeLast', 'Pre-chorus', 'Chorus'], ['endsWith', 'Chorus']],
      solution: songOf(
        [verseSpec({ drums: SPARSE16, melody: VERSE_TALK }), preSpec({ drums: PLAIN16, fill: 'roll', melody: PRE_LINE }), FULL_CHORUS],
        [0, 1, 2, 0, 1, 2],
      ),
      carry: POP_SONG,
    }),
  ),
]);
