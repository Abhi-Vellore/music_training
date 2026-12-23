import { NO_DRUMS, compose, concept, jam, lesson, loop, quiz, unit } from './helpers';
import { sectionFromSpec, type SongSpec } from '../../song/notation';
import type { Song } from '../../song/model';

export const u11 = unit('u11', 'Phrases', 'Questions and answers: how melodies form sentences.', [
  lesson(
    'u11-l1',
    'Phrases breathe',
    'Melodies come in sentences, usually two or four bars long.',
    concept(
      'Musical sentences',
      [
        'Melodies are organized into phrases, usually two or four bars, each ending with a little landing point, like a sentence ending in a comma or a period.',
        'A phrase that ends away from home sounds like a question. One that ends on home sounds like an answer.',
      ],
      [
        ['Question: ends open', loop('I IV V V', { melody: '0-2-4-2- 3-2-1--- 2-3-4--- 4-------' })],
        ['Answer: ends home', loop('I V I I', { melody: '0-2-4-2- 3-2-1--- 2-1-0--- 0-------' })],
      ],
    ),
    quiz('Question or answer', 'phraseEnd', 10),
  ),
  lesson(
    'u11-l2',
    'Ask a question',
    'A short phrase that ends open.',
    concept('Leave it open', ['End a phrase on 2, 5 or 7, usually over V, and it asks for a reply. That open ending is what pulls a listener into the next phrase.']),
    compose({
      title: 'Ask',
      brief: 'Write a two-bar phrase that ends on a green note that is not home.',
      layers: ['melody'],
      start: loop('I V'),
      rules: [['endsOpen'], ['endsFit'], ['notesAtLeast', 5]],
      solution: loop('I V', { melody: '0-2-4-2- 1-------' }),
    }),
    quiz('Question or answer', 'phraseEnd', 8),
  ),
  lesson(
    'u11-l3',
    'Give the answer',
    'Question, then answer: a complete four-bar thought.',
    concept('Call and response', ['Pairing a question with an answer is the oldest structure in song, from work songs and blues to pop. Two bars ask, two bars respond.']),
    compose({
      title: 'Question and answer',
      brief: 'Make bar 2 end open (not on 1), then make the last note home, landing on beat 1 of the last bar.',
      layers: ['melody'],
      start: loop('I V I I'),
      rules: [['questionAnswer'], ['endsOnDownbeat'], ['notesAtLeast', 10]],
      solution: loop('I V I I', { melody: '0-2-4-2- 3-2-1--- 0-2-4-2- 0-------' }),
    }),
  ),
  lesson(
    'u11-l4',
    'The parallel period',
    'Answer by starting the same way, then ending differently.',
    concept(
      'Same start, new ending',
      [
        'The most common phrase pair in music: the answer starts exactly like the question, then changes course to land home. Listeners recognize the start, then feel the satisfaction of the new ending.',
      ],
      [['Parallel period', loop('I V vi I', { melody: '2-0-2-4- 6-4-1--- 2-0-2-5- 0-------' })]],
    ),
    compose({
      title: 'Parallel answer',
      brief: 'Bar 2 ends open, the last note is home, and bar 3 starts with the same two notes as bar 1.',
      layers: ['melody'],
      start: loop('I V vi I'),
      rules: [['questionAnswer'], ['parallelStart'], ['endsFit']],
      solution: loop('I V vi I', { melody: '2-0-2-4- 6-4-1--- 2-0-2-5- 0-------' }),
    }),
  ),
  lesson(
    'u11-l5',
    'The contrasting answer',
    'Answer with something new.',
    concept('A fresh reply', ['A contrasting answer starts differently, often in a different register or direction, but still lands home. It feels more like a conversation than an echo.']),
    compose({
      title: 'Contrasting answer',
      brief: 'Bar 2 ends open, bar 3 starts differently from bar 1, and you land home on beat 1 of the last bar.',
      layers: ['melody'],
      start: loop('I V IV I'),
      rules: [['questionAnswer'], ['contrastStart'], ['endsOnDownbeat']],
      solution: loop('I V IV I', { melody: '0-2-4-5- 4------- 5-4-3-2- 0-------' }),
    }),
  ),
  lesson(
    'u11-l6',
    'Phrase review',
    'Hearing how phrases end.',
    concept('Review', ['Phrase endings and cadences, mixed.']),
    quiz('Question or answer', 'phraseEnd', 12),
    quiz('Cadences', 'cadence', 8, { pool: ['authentic', 'half', 'plagal', 'deceptive'] }),
  ),
]);

export const u12 = unit('u12', 'Bass lines', 'Roots, patterns, slash chords and walking lines.', [
  lesson(
    'u12-l1',
    'The root',
    'The bass grounds every chord.',
    concept(
      'Foundation',
      [
        "The bass usually plays the chord's root, the note the chord is named after. It's what makes a chord sound solid, and it's what your ear follows to hear a progression.",
        'Bass and kick drum together are the floor of a song.',
      ],
      [
        ['No bass', loop('I vi IV V', { bass: 'off', drums: 'rock' })],
        ['With root bass', loop('I vi IV V', { bass: 'roots', drums: 'rock' })],
      ],
    ),
    quiz('Long notes or pulse?', 'bassStyle', 10, { pool: ['roots', 'pulse'] }),
    compose({
      title: 'Lay the floor',
      brief: 'Turn the bass on (any style) and put a kick on beat 1.',
      layers: ['bass', 'drums'],
      start: loop('I vi IV V', { bass: 'off', drums: NO_DRUMS }),
      rules: [['bassOn'], ['kickOnOne']],
      solution: loop('I vi IV V', { bass: 'roots', drums: 'rock' }),
    }),
  ),
  lesson(
    'u12-l2',
    'Bass patterns',
    'Pulse, root-fifth and octaves.',
    concept(
      'Same notes, different energy',
      [
        'Pulsing eighth notes drive rock and pop. Root–fifth bounces like country and folk. Octaves jump like disco and dance.',
        'The chord is the same; the pattern sets the energy.',
      ],
      [
        ['Root–fifth', loop('I IV', { bass: 'root-fifth', drums: 'rock' })],
        ['Octaves', loop('I IV', { bass: 'octaves', drums: 'four' })],
      ],
    ),
    quiz('Bass styles', 'bassStyle', 12, { pool: ['roots', 'pulse', 'root-fifth', 'octaves'] }),
    compose({
      title: 'Bounce',
      brief: 'Use the root–fifth bass style and a backbeat on the snare.',
      layers: ['bass', 'drums'],
      start: loop('I IV V I', { bass: 'roots', drums: NO_DRUMS }),
      rules: [['bassIs', 'root-fifth'], ['backbeat']],
      solution: loop('I IV V I', { bass: 'root-fifth', drums: 'rock' }),
    }),
  ),
  lesson(
    'u12-l3',
    'Slash chords',
    'Putting a different chord note in the bass.',
    concept(
      'Inversions',
      [
        "The bass doesn't have to play the root. Put the 3rd in the bass and you get a slash chord like G/B (a G chord with B in the bass). It sounds lighter and less final.",
        'Slash chords are mostly used to make the bass line smoother.',
      ],
      [['C – G/B – Am – F', loop('I V vi IV', { inversions: [0, 1, 0, 0], drums: 'ballad' })]],
    ),
    quiz('Root or 3rd in the bass?', 'inversion', 12),
    compose({
      title: 'Add a slash chord',
      brief: "In the Bass tab, put a chord's 3rd or 5th in the bass for at least one bar.",
      layers: ['bass'],
      start: loop('I V vi IV', { drums: 'ballad' }),
      rules: [['usesInversion']],
      solution: loop('I V vi IV', { drums: 'ballad', inversions: [0, 1, 0, 0] }),
    }),
  ),
  lesson(
    'u12-l4',
    'Stepping bass lines',
    'A bass that walks down by step.',
    concept(
      'The descending line',
      [
        'C – B – A: a bass line that steps down while the chords change above it is one of the most emotional devices in pop and classical music.',
        "Use slash chords to get there: C, then G with B in the bass, then Am.",
      ],
    ),
    compose({
      title: 'Walk it down',
      brief: 'Choose bass notes so the bass steps down every bar through bar 3.',
      layers: ['bass'],
      start: loop('I V vi IV', { drums: 'ballad' }),
      rules: [['bassStepsDown', 3], ['bassOn']],
      solution: loop('I V vi IV', { drums: 'ballad', inversions: [0, 1, 0, 0] }),
    }),
    quiz('Root or 3rd in the bass?', 'inversion', 8),
  ),
  lesson(
    'u12-l5',
    'Walking bass',
    'Quarter notes that step toward the next chord.',
    concept(
      'Walking',
      [
        "A walking bass plays a note on every beat: root, then chord notes, then a note just above or below the next chord's root, so it always leads somewhere. It's the sound of jazz and early rock and roll.",
      ],
      [['Walking bass on ii–V–I', loop('vi ii V I', { bass: 'walk', drums: 'ballad', bpm: 112 })]],
    ),
    quiz('Bass styles', 'bassStyle', 12, { pool: ['roots', 'pulse', 'root-fifth', 'octaves', 'walk'] }),
    compose({
      title: 'Walk a ii–V–I',
      brief: 'Write chords that include ii → V → I and use the walking bass.',
      layers: ['chords', 'bass'],
      start: loop('I vi IV V', { bass: 'roots' }),
      rules: [['bassIs', 'walk'], ['inOrder', ['ii', 'V', 'I']]],
      solution: loop('vi ii V I', { bass: 'walk' }),
    }),
  ),
  lesson(
    'u12-l6',
    'Lock the groove',
    'Bass and drums as one instrument.',
    concept('The rhythm section', ['When the kick and bass hit together, a groove feels tight and powerful. Pulse bass with a rock beat is the sound of countless songs.']),
    compose({
      title: 'Rhythm section',
      brief: 'Pulse bass, kick on 1 and 3, snare on 2 and 4, and eighth-note hi-hats.',
      layers: ['bass', 'drums'],
      start: loop('vi IV I V', { bass: 'off', drums: NO_DRUMS }),
      rules: [['bassIs', 'pulse'], ['kickOneThree'], ['backbeat'], ['hatEighths']],
      solution: loop('vi IV I V', { bass: 'pulse', drums: 'rock' }),
    }),
    quiz('Name the groove', 'groove', 8),
  ),
]);

const MINOR = { mode: 'minor' as const, key: 9 };

export const u13 = unit('u13', 'Minor keys', 'The dark side: minor scales, chords and progressions.', [
  lesson(
    'u13-l1',
    'The minor scale',
    'Same notes as major, different home.',
    concept(
      'A different home',
      [
        'A minor shares its notes with C major, but A is home. Lowering the 3rd, 6th and 7th steps (compared to A major) is what gives minor its darker color.',
        'Minor is not just "sad": it can be tense, epic, moody or cool. A huge share of modern pop, hip-hop and EDM is in minor.',
      ],
      [
        ['A major', loop('I IV V I', { key: 9, melody: '0-2-4-2- 0-------' })],
        ['A minor', loop('i iv v i', { ...MINOR, melody: '0-2-4-2- 0-------' })],
      ],
    ),
    quiz('Major or minor key?', 'keyMode', 10),
  ),
  lesson(
    'u13-l2',
    'Minor scale steps',
    'Hearing steps in a minor key.',
    concept('Minor degrees', ["♭3 is what makes minor minor: dark but stable. ♭6 is heavy and sinks to 5. ♭7 leans gently up instead of pulling hard like major's 7."]),
    quiz('1, ♭3 or 5', 'degree', 10, { mode: 'minor', pool: [0, 2, 4] }),
    quiz('All seven, minor', 'degree', 12, { mode: 'minor' }),
  ),
  lesson(
    'u13-l3',
    'Minor chords',
    'i, iv, v, and the major chords VI, III and VII.',
    concept(
      'The minor family',
      [
        'In a minor key the home chord is minor (i), and so are iv and v. The major chords, III, VI and VII, provide the lift. Minor pop lives on i, VI, III and VII.',
      ],
      [['i – VI – III – VII', loop('i VI III VII', { ...MINOR, drums: 'half', bpm: 84 })]],
    ),
    quiz('Minor chords', 'roman', 12, { mode: 'minor', pool: ['i', 'iv', 'v', 'VI', 'VII'] }),
    compose({
      title: 'Minor progression',
      brief: 'Start on i, use VI and VII, and never repeat a chord twice in a row.',
      layers: ['chords'],
      start: loop('i i i i', MINOR),
      rules: [['startsTonic'], ['usesChord', 'VI'], ['usesChord', 'VII'], ['noRepeat']],
      solution: loop('i VI III VII', MINOR),
    }),
  ),
  lesson(
    'u13-l4',
    'The strong V',
    'Borrowing a major V for a real pull home.',
    concept(
      'Harmonic minor',
      [
        "Natural minor's v chord is minor and doesn't pull home very hard. Composers raise the 7th to make V major, which brings back the leading tone. That's the harmonic minor sound: dramatic and classical.",
      ],
      [
        ['i – iv – v – i (soft)', loop('i iv v i', MINOR)],
        ['i – iv – V – i (strong)', loop('i iv V i', MINOR)],
      ],
    ),
    quiz('v or V?', 'roman', 10, { mode: 'minor', pool: ['i', 'iv', 'v', 'V'] }),
    compose({
      title: 'Strong minor cadence',
      brief: 'Start on i, keep the flow, and end with a major V → i (find V under Color).',
      layers: ['chords'],
      start: loop('i iv v i', MINOR),
      rules: [['startsTonic'], ['flow'], ['cadence', 'minor']],
      solution: loop('i iv V i', MINOR),
    }),
  ),
  lesson(
    'u13-l5',
    'Epic minor loops',
    'The minor progressions behind modern pop and film.',
    concept(
      'Four loops',
      [
        'i–VI–III–VII is the minor twin of the pop loop. i–VII–VI–VII rocks. i–iv–VI–V is cinematic. Learn to tell them apart by the bass.',
      ],
      [['i – VII – VI – VII', loop('i VII VI VII', { ...MINOR, drums: 'rock' })]],
    ),
    quiz('Minor progressions', 'progression', 12, { mode: 'minor', pool: ['i VI III VII', 'i iv v i', 'i VII VI VII', 'i iv VI V'] }),
    jam('Minor jam', 'Play along in A minor.', loop('i VI III VII', { ...MINOR, drums: 'half', bpm: 86 }), 20, 0.6),
  ),
  lesson(
    'u13-l6',
    'Write in minor',
    'A full minor melody.',
    concept('Your minor melody', ['Everything you know still applies: green on the downbeats, steps more than leaps, and a clear ending. The colors in the grid update for the minor chords.']),
    compose({
      title: 'Minor melody',
      brief: 'Over i–VI–III–VII: green on every beat 1, end on green, at least 10 notes.',
      layers: ['melody'],
      start: loop('i VI III VII', { ...MINOR, drums: 'half', bpm: 86 }),
      rules: [['downbeatsFit'], ['endsFit'], ['notesAtLeast', 10]],
      solution: loop('i VI III VII', { ...MINOR, drums: 'half', bpm: 86, melody: '4-2-0-2- 5-4-2--- 4-2-4-6- 6-------' }),
      save: true,
    }),
  ),
]);

export const u14 = unit('u14', 'Color chords', 'Sevenths, sus chords, borrowed chords and secondary dominants.', [
  lesson(
    'u14-l1',
    'Seventh colors',
    'Major 7th, minor 7th and dominant 7th.',
    concept(
      'Three sevenths',
      [
        'Major 7th (Cmaj7): dreamy, soft, a little bittersweet. Minor 7th (Am7): mellow and smooth. Dominant 7th (G7): bluesy, with a strong pull.',
      ],
      [['Cmaj7 – Am7 – Dm7 – G7', loop('Imaj7 vi7 ii7 V7', { drums: 'ballad', bass: 'walk' })]],
    ),
    quiz('Triad or 7th', 'seventh', 12),
    quiz('Which 7th?', 'chordQuality', 10, { pool: ['maj7', 'm7', '7'] }),
  ),
  lesson(
    'u14-l2',
    'Sus chords',
    'Replace the 3rd for an open, unresolved sound.',
    concept(
      'Suspended',
      [
        'A sus4 chord swaps the 3rd for the 4th; a sus2 swaps it for the 2nd. Without a 3rd, they\'re neither major nor minor, just open and floating.',
        'The classic move: Vsus4 → V, where the 4th resolves down to the 3rd.',
      ],
      [['Vsus4 → V → I', loop('I Vsus4 V I', { drums: 'ballad' })]],
    ),
    quiz('Major, sus2 or sus4', 'chordQuality', 10, { pool: ['maj', 'sus2', 'sus4'] }),
    compose({
      title: 'Suspend and resolve',
      brief: 'Include Vsus4 → V → I in a row (Vsus4 is under Color).',
      layers: ['chords'],
      start: loop('I IV V I'),
      rules: [['inOrder', ['Vsus4', 'V', 'I']]],
      solution: loop('I Vsus4 V I'),
    }),
  ),
  lesson(
    'u14-l3',
    'The borrowed iv',
    'Minor iv in a major key: instant bittersweet.',
    concept(
      'Borrowing from minor',
      [
        "Major keys can borrow chords from their parallel minor. The most famous is iv: in C, F minor instead of F major. IV → iv → I is a goosebumps move in ballads.",
      ],
      [['I – IV – iv – I', loop('I IV iv I', { drums: 'ballad' })]],
    ),
    quiz('Spot the borrowed chord', 'outsideChord', 10),
    compose({
      title: 'Borrow iv',
      brief: 'Start home, use the borrowed iv, and use at least three different chords.',
      layers: ['chords'],
      start: loop('I IV V I'),
      rules: [['startsTonic'], ['usesChord', 'iv'], ['distinctChords', 3]],
      solution: loop('I IV iv I'),
    }),
  ),
  lesson(
    'u14-l4',
    '♭VII and ♭VI',
    'The rock and epic borrowed chords.',
    concept(
      'Bigger than the key',
      [
        '♭VII (B♭ in C) is all over rock: I–♭VII–IV–I. ♭VI (A♭ in C) sounds huge and cinematic, especially ♭VI–♭VII–I.',
      ],
      [
        ['I – ♭VII – IV – I', loop('I bVII IV I', { drums: 'rock' })],
        ['♭VI – ♭VII – I', loop('bVI bVII I I', { drums: 'half' })],
      ],
    ),
    quiz('Spot the borrowed chord', 'outsideChord', 12),
    compose({
      title: 'Rock it',
      brief: 'Start home, use ♭VII, and don\'t repeat chords back to back.',
      layers: ['chords'],
      start: loop('I IV I I', { drums: 'rock' }),
      rules: [['startsTonic'], ['usesChord', 'bVII'], ['noRepeat']],
      solution: loop('I bVII IV I', { drums: 'rock' }),
    }),
  ),
  lesson(
    'u14-l5',
    'Secondary dominants',
    'Give any chord its own V.',
    concept(
      'V of V',
      [
        'Any chord can be approached by its own dominant. V/V (D major in C) pulls to G. V/vi (E major in C) pulls to Am. They add a burst of forward motion.',
      ],
      [['I – V/V – V – I', loop('I V/V V I', { drums: 'ballad' })]],
    ),
    compose({
      title: 'Point somewhere',
      brief: 'Use a secondary dominant (V/V or V/vi, under Color) and follow it with the chord it points to. Start home.',
      layers: ['chords'],
      start: loop('I ii V I'),
      rules: [['secondaryResolves'], ['startsTonic']],
      solution: loop('I V/V V I'),
    }),
    quiz('Spot the borrowed chord', 'outsideChord', 8),
  ),
  lesson(
    'u14-l6',
    'Color review',
    'An eight-bar progression with every trick.',
    concept('Paint with it', ['Use outside chords like spices: one or two per section is plenty. Here you get eight bars to combine them.']),
    compose({
      title: 'Eight colorful bars',
      brief: 'Start home, include a borrowed chord and a secondary dominant that resolves, and end V → I.',
      layers: ['chords'],
      start: loop('I vi IV V I vi IV V'),
      rules: [['startsTonic'], ['borrowed'], ['secondaryResolves'], ['cadence', 'authentic']],
      solution: loop('I V/vi vi bVII IV iv V I'),
      save: true,
    }),
    quiz('Triad or 7th', 'seventh', 8),
  ),
]);

const VC = (verse: Partial<SongSpec['sections'][0]>, chorus: Partial<SongSpec['sections'][0]>, arrangement = [0, 1]): SongSpec => ({
  sections: [
    { name: 'Verse', chords: 'vi IV I V', drums: 'ballad', bass: 'roots', ...verse },
    { name: 'Chorus', chords: 'I V vi IV', drums: 'rock', bass: 'pulse', ...chorus },
  ],
  arrangement,
});

export const u15 = unit('u15', 'Song form', 'Verses, choruses, bridges and the order they come in.', [
  lesson(
    'u15-l1',
    'Sections',
    'Verse, chorus, bridge: the building blocks.',
    concept(
      'Building blocks',
      [
        'Verses tell the story; lyrics change each time while the music repeats. The chorus is the big, repeated payoff with the hook. A bridge appears once, late, to provide contrast before the final chorus.',
        'The chorus should feel like an arrival: usually higher, louder, busier, and often starting on the home chord.',
      ],
      [['Verse, then chorus', VC({ melody: '0-0-1-2- 1-0-z--- 0-0-1-2- 1-------' }, { melody: '4-4-5-4- 7---6--- 5-4-2-0- 2-------' })]],
    ),
    quiz('Which is the chorus?', 'sectionContrast', 10),
  ),
  lesson(
    'u15-l2',
    'Verse vs chorus',
    'Make the chorus lift.',
    concept('Contrast creates lift', ['Two easy levers: put the chorus melody higher than the verse, and give the chorus a busier beat. Use the section buttons at the top to switch between them.']),
    compose({
      title: 'Lift the chorus',
      brief: 'Make the Chorus melody sit higher than the Verse, and give the Chorus more drum hits than the Verse.',
      layers: ['melody', 'drums'],
      start: VC({ melody: '0-0-1-2- 1-0-z--- 0-0-1-2- 1-------', drums: 'rock' }, { melody: '0-0-1-2- 1-0-z--- 0-0-1-2- 0-------', drums: 'rock' }),
      rules: [['higherThan', 'Chorus', 'Verse'], ['busierThan', 'Chorus', 'Verse']],
      solution: VC({ melody: '0-0-1-2- 1-0-z--- 0-0-1-2- 1-------', drums: 'ballad' }, { melody: '4-4-5-4- 7---6--- 5-4-2-0- 2-------', drums: 'rock' }),
    }),
  ),
  lesson(
    'u15-l3',
    'Arrangement',
    'Putting sections in order.',
    concept(
      'Common forms',
      [
        'Verse–Chorus–Verse–Chorus is the backbone of pop. Add a bridge and a final chorus and you have the most common song form of the last 60 years.',
        'In the Song tab, the song order lists which sections play, top to bottom. You can play a section more than once.',
      ],
    ),
    compose({
      title: 'Order it',
      brief: 'In the Song tab, arrange the song so it starts with the Verse, plays the Chorus at least twice, and ends with the Chorus.',
      layers: ['form'],
      start: VC({ melody: '0-0-1-2- 1-0-z---' }, { melody: '4-4-5-4- 7---6---' }, [1, 0]),
      rules: [['startsWith', 'Verse'], ['playsAtLeast', 'Chorus', 2], ['endsWith', 'Chorus']],
      solution: VC({ melody: '0-0-1-2- 1-0-z---' }, { melody: '4-4-5-4- 7---6---' }, [0, 1, 0, 1]),
    }),
  ),
  lesson(
    'u15-l4',
    'The bridge',
    'One new section to refresh everything.',
    concept(
      'Somewhere new',
      [
        "By the third chorus, listeners need a change. The bridge gives one: new chords (often starting away from home, on IV or vi), sometimes a new groove, then it leads back into the last chorus, which now feels fresh.",
      ],
    ),
    compose({
      title: 'Add a bridge',
      brief: 'Add a Bridge section that starts on a chord other than home and uses different chords from the Chorus, and play it right before the last Chorus.',
      layers: ['form', 'chords'],
      start: VC({}, {}, [0, 1, 0, 1]),
      rules: [['hasSection', 'Bridge'], ['sectionStartsAway', 'Bridge'], ['differentChords', 'Bridge', 'Chorus'], ['beforeLast', 'Bridge', 'Chorus']],
      solution: {
        sections: [
          { name: 'Verse', chords: 'vi IV I V' },
          { name: 'Chorus', chords: 'I V vi IV' },
          { name: 'Bridge', chords: 'IV V iii vi' },
        ],
        arrangement: [0, 1, 0, 1, 2, 1],
      },
    }),
  ),
  lesson(
    'u15-l5',
    'Intro and outro',
    'How songs begin and end.',
    concept('Doors in and out', ['An intro sets the mood, often with the chorus chords and no melody. An outro lets the song wind down, or repeats the hook as it fades.']),
    compose({
      title: 'Frame the song',
      brief: 'Add an Intro and an Outro, start with the Intro, end with the Outro, and keep at least two Choruses.',
      layers: ['form'],
      start: VC({}, {}, [0, 1, 0, 1]),
      rules: [['startsWith', 'Intro'], ['endsWith', 'Outro'], ['playsAtLeast', 'Chorus', 2]],
      solution: {
        sections: [
          { name: 'Verse', chords: 'vi IV I V' },
          { name: 'Chorus', chords: 'I V vi IV' },
          { name: 'Intro', chords: 'I V vi IV' },
          { name: 'Outro', chords: 'I IV I I' },
        ],
        arrangement: [2, 0, 1, 0, 1, 3],
      },
    }),
  ),
  lesson(
    'u15-l6',
    'Form review',
    'Hearing sections and progressions.',
    concept('Review', ['Hearing where you are in a song is a skill too.']),
    quiz('Which is the chorus?', 'sectionContrast', 10),
    quiz('Which progression?', 'progression', 8),
  ),
]);

export const u16 = unit('u16', 'Arranging', 'Energy, layers, breakdowns and tempo.', [
  lesson(
    'u16-l1',
    'Layers build energy',
    'Add parts to build, take them away to drop.',
    concept(
      'Stacking',
      [
        'Producers control energy by adding and removing layers. Start sparse, add drums, then bass, then a busier beat. Each layer is a step up in intensity.',
      ],
      [
        ['Chords only', loop('I V vi IV', { drums: 'none', bass: 'off' })],
        ['+ bass and a light beat', loop('I V vi IV', { drums: 'ballad', bass: 'roots' })],
        ['+ driving beat, pulse bass and melody', loop('I V vi IV', { drums: 'four', bass: 'pulse', melody: '4-4-5-4- 2-1-2--- 4-4-5-4- 0-2-0---' })],
      ],
    ),
    quiz('Which is bigger?', 'sectionContrast', 10),
  ),
  lesson(
    'u16-l2',
    'The breakdown',
    'Pull the drums out to make the return hit harder.',
    concept('Drop it', ['A breakdown strips the drums out. When the beat comes back, it feels huge, even though nothing new was added.']),
    compose({
      title: 'Build a breakdown',
      brief: 'Strip every drum hit out of the Breakdown section (use the section buttons at the top) so the Chorus has more drums.',
      layers: ['drums', 'form'],
      start: {
        sections: [
          { name: 'Chorus', chords: 'I V vi IV', drums: 'four', bass: 'pulse' },
          { name: 'Breakdown', chords: 'vi IV I V', drums: 'four', bass: 'roots' },
        ],
        arrangement: [0, 1, 0],
      },
      rules: [['quietSection', 'Breakdown'], ['busierThan', 'Chorus', 'Breakdown']],
      solution: {
        sections: [
          { name: 'Chorus', chords: 'I V vi IV', drums: 'four', bass: 'pulse' },
          { name: 'Breakdown', chords: 'vi IV I V', drums: 'none', bass: 'roots' },
        ],
        arrangement: [0, 1, 0],
      },
    }),
  ),
  lesson(
    'u16-l3',
    'Counter-rhythm',
    'A melody that fills the gaps in the beat.',
    concept('Interlock', ['When the melody plays between the drum hits, everything interlocks, like gears. Put melody notes on the "&"s where the kick and snare aren\'t.']),
    compose({
      title: 'Interlock',
      brief: 'Start at least four notes on an "&", and use at least eight notes.',
      layers: ['melody'],
      start: loop('vi IV', { drums: 'rock' }),
      rules: [['offbeats', 4], ['notesAtLeast', 8]],
      solution: loop('vi IV', { drums: 'rock', melody: '.0.2.4.2 .3.0.z.0' }),
    }),
  ),
  lesson(
    'u16-l4',
    'Groove styles',
    'A survey of grooves and tempos.',
    concept('Genre is mostly groove', ['Swap the beat and tempo under the same chords and the genre changes completely. Ear-train both.']),
    quiz('Name the groove', 'groove', 12),
    quiz('Which is faster?', 'tempo', 8),
  ),
  lesson(
    'u16-l5',
    'Tempo and feel',
    'Slow it down for a ballad.',
    concept(
      'Tempo sets mood',
      ['Ballads sit around 60–80 BPM, most pop around 95–120, and dance music around 120–128. A half-time beat at a slow tempo is the modern ballad sound.'],
      [['A slow half-time ballad', loop('I V vi IV', { drums: 'half', bass: 'roots', bpm: 72 })]],
    ),
    compose({
      title: 'Make it a ballad',
      brief: 'In the Song tab set the tempo to 80 BPM or slower, then make a half-time beat with a kick on 1.',
      layers: ['form', 'drums'],
      start: loop('I V vi IV', { drums: 'rock', bpm: 110 }),
      rules: [['slowTempo', 80], ['halfTime'], ['kickOnOne']],
      solution: loop('I V vi IV', { drums: 'half', bpm: 75 }),
    }),
  ),
  lesson(
    'u16-l6',
    'Energy jam',
    'Improvise over a full, driving arrangement.',
    concept('Ride it', ['A faster tempo and a four-on-the-floor beat. Lock into the groove.']),
    jam('Dance jam', 'Play at least 30 notes, more than half green.', loop('I V vi IV', { drums: 'four', bass: 'octaves', bpm: 118 }), 30, 0.6),
  ),
  lesson(
    'u16-l7',
    'Producer ears',
    'Hearing the whole arrangement at once.',
    concept('Listen like a producer', ['Producers listen in layers: what is the drum groove, what is the bass doing, which section is bigger. This lesson mixes all three.']),
    quiz('Name the groove', 'groove', 10),
    quiz('Bass styles', 'bassStyle', 10, { pool: ['roots', 'pulse', 'root-fifth', 'octaves', 'walk'] }),
    quiz('Which is bigger?', 'sectionContrast', 8),
  ),
]);

/** The capstone unit builds one song across lessons, saved under a fixed id. */
const CAPSTONE = { id: 'capstone-song', title: 'My song' };

/** Puts the Chorus first, so lessons that work on the chorus (and check the first section) edit it. */
function chorusFirst(saved: Song): Song {
  const i = saved.sections.findIndex((s) => s.name === 'Chorus');
  if (i <= 0) return saved;
  return { ...saved, sections: [saved.sections[i], ...saved.sections.filter((_, k) => k !== i)] };
}

/** Turns the saved chorus into a verse + chorus song; the verse starts with the chorus beat so it has room to calm down. */
function addVerse(saved: Song): Song {
  if (saved.sections.some((s) => s.name === 'Verse')) return saved;
  const chorus = { ...(saved.sections.find((s) => s.name === 'Chorus') ?? saved.sections[0]), name: 'Chorus' };
  const verse = { ...sectionFromSpec({ name: 'Verse', chords: 'vi IV I V', bass: 'roots' }, saved.mode), drums: chorus.drums };
  return { ...saved, sections: [verse, chorus], arrangement: [verse.id, chorus.id] };
}

export const u17 = unit('u17', 'Write a song', 'Put it all together: a complete song, step by step, saved to Studio.', [
  lesson(
    'u17-l1',
    'How songs get written',
    'A practical order of work.',
    concept(
      'A workflow',
      [
        'Lots of modern songs start the same way: a chord loop and a groove for the chorus, then a hook over it, then a calmer verse, then the form.',
        "Each lesson in this unit builds one piece and saves it to Studio. By the end you'll have a complete song you can keep editing and export.",
      ],
    ),
    quiz('Which progression?', 'progression', 8),
    quiz('Cadences', 'cadence', 8, { pool: ['authentic', 'half', 'plagal', 'deceptive'] }),
  ),
  lesson(
    'u17-l2',
    'Chorus: chords and groove',
    'The foundation of your chorus.',
    concept('Start with the loop', ['Pick chords that flow and a groove with energy. The chorus usually starts on home.']),
    compose({
      title: 'Chorus foundation',
      brief: 'Write chorus chords that start home, flow, and use three different chords. Add a bass style and a backbeat.',
      layers: ['chords', 'bass', 'drums'],
      start: loop('I I I I', { name: 'Chorus', bass: 'off', drums: NO_DRUMS, bpm: 108 }),
      rules: [['startsTonic'], ['flow'], ['distinctChords', 3], ['bassOn'], ['backbeat']],
      solution: loop('I V vi IV', { name: 'Chorus', bass: 'pulse', drums: 'rock', bpm: 108 }),
      carry: { ...CAPSTONE, from: chorusFirst },
    }),
  ),
  lesson(
    'u17-l3',
    'Chorus: the hook',
    'The line people remember.',
    concept('Write the hook', ['Short, repeated, singable, syncopated. Repeat bar 1 in bar 3 and change the ending.']),
    compose({
      title: 'Chorus hook',
      brief: 'Repeat bar 1 in bar 3, keep it within six notes, include a syncopated note, and end on green.',
      layers: ['melody'],
      start: loop('I V vi IV', { name: 'Chorus', drums: 'four', bass: 'pulse', bpm: 108 }),
      rules: [['repeatBar', 0, 2], ['range', 5], ['syncopated'], ['endsFit']],
      solution: loop('I V vi IV', { name: 'Chorus', drums: 'four', bass: 'pulse', bpm: 108, melody: '4-4-.5-4 2-1-2--- 4-4-.5-4 0-2-0---' }),
      carry: { ...CAPSTONE, from: chorusFirst },
    }),
  ),
  lesson(
    'u17-l4',
    'Verse: lower and calmer',
    'Set up the chorus by holding back.',
    concept('Hold back', ['The verse should leave room to grow: lower melody, lighter beat. Switch between Verse and Chorus with the buttons at the top.']),
    compose({
      title: 'Write the verse',
      brief: 'Write a Verse melody of at least 8 notes that sits lower than the Chorus, and give the Verse a lighter beat than the Chorus.',
      layers: ['melody', 'drums'],
      start: VC({ drums: 'four' }, { drums: 'four', melody: '4-4-.5-4 2-1-2--- 4-4-.5-4 0-2-0---' }),
      rules: [['sectionMelody', 'Verse', 8], ['higherThan', 'Chorus', 'Verse'], ['busierThan', 'Chorus', 'Verse']],
      solution: VC({ drums: 'ballad', melody: '0-0-1-2- 1-0-z--- 0-0-1-2- 1-------' }, { drums: 'four', melody: '4-4-.5-4 2-1-2--- 4-4-.5-4 0-2-0---' }),
      carry: { ...CAPSTONE, from: addVerse },
    }),
  ),
  lesson(
    'u17-l5',
    'Bridge and form',
    'Order the whole song.',
    concept('Shape the song', ['Verse, chorus, verse, chorus, bridge, chorus. Add a bridge and put it in place.']),
    compose({
      title: 'Full form',
      brief: 'Start with the Verse, add a Bridge right before the last Chorus, and play the Chorus at least three times.',
      layers: ['form', 'chords'],
      start: VC({ melody: '0-0-1-2- 1-0-z---' }, { melody: '4-4-.5-4 2-1-2---' }, [0, 1]),
      rules: [['startsWith', 'Verse'], ['hasSection', 'Bridge'], ['beforeLast', 'Bridge', 'Chorus'], ['playsAtLeast', 'Chorus', 3]],
      solution: {
        sections: [
          { name: 'Verse', chords: 'vi IV I V', melody: '0-0-1-2- 1-0-z---' },
          { name: 'Chorus', chords: 'I V vi IV', melody: '4-4-.5-4 2-1-2---' },
          { name: 'Bridge', chords: 'IV V iii vi' },
        ],
        arrangement: [0, 1, 0, 1, 2, 1],
      },
      carry: CAPSTONE,
    }),
  ),
  lesson(
    'u17-l6',
    'Finish your song',
    'Melodies everywhere, then keep going in Studio.',
    concept(
      'Finishing',
      [
        "Finishing is a skill. Give every section a melody, listen through with Play song, and save it. Then keep editing in Studio, or export MIDI to take it into GarageBand, Logic or Ableton.",
        'From here: write one short loop a day in Studio, and use Practice to keep your ear sharp.',
      ],
    ),
    compose({
      title: 'Finished song',
      brief: 'Give the Verse, Chorus and Bridge each a melody of at least 6 notes, keep the Chorus at least twice, and end on the Chorus.',
      layers: ['melody', 'chords', 'bass', 'drums', 'form'],
      start: {
        sections: [
          { name: 'Verse', chords: 'vi IV I V', drums: 'ballad', bass: 'roots' },
          { name: 'Chorus', chords: 'I V vi IV', drums: 'four', bass: 'pulse' },
          { name: 'Bridge', chords: 'IV V iii vi', drums: 'half', bass: 'roots' },
        ],
        arrangement: [0, 1, 0, 1, 2, 1],
        bpm: 108,
      },
      rules: [['sectionMelody', 'Verse', 6], ['sectionMelody', 'Chorus', 6], ['sectionMelody', 'Bridge', 6], ['playsAtLeast', 'Chorus', 2], ['endsWith', 'Chorus']],
      solution: {
        sections: [
          { name: 'Verse', chords: 'vi IV I V', drums: 'ballad', bass: 'roots', melody: '0-0-1-2- 1-0-z--- 0-0-1-2- 1-------' },
          { name: 'Chorus', chords: 'I V vi IV', drums: 'four', bass: 'pulse', melody: '4-4-.5-4 2-1-2--- 4-4-.5-4 0-2-0---' },
          { name: 'Bridge', chords: 'IV V iii vi', drums: 'half', bass: 'roots', melody: '5-5-4-3- 4---1--- 2-2-4-6- 5-------' },
        ],
        arrangement: [0, 1, 0, 1, 2, 1],
        bpm: 108,
      },
      carry: CAPSTONE,
    }),
  ),
]);
