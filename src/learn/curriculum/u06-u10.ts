import { compose, concept, jam, lesson, loop, quiz, unit } from './helpers';

export const u06 = unit('u06', 'Chord jobs', 'Home, moving away, pulling home: why chords go where they go.', [
  lesson(
    'u06-l1',
    'Home, away, pull',
    'Every chord in a key has one of three jobs.',
    concept(
      'Three feelings',
      [
        'Chords have jobs. Home chords (tonic: I, and its cousins vi and iii) feel at rest. Moving-away chords (predominant: ii, IV) take you somewhere. Pull chords (dominant: V, vii°) want to go home.',
        'Most progressions cycle home → away → pull → home. Once you hear the jobs, progressions stop being random lists of chords.',
        'In the editor, chords are colored by job: blue home, purple away, orange pull.',
      ],
      [['Home → away → pull → home', loop('I IV V I', { drums: 'ballad' })]],
    ),
    quiz('Name the feeling', 'func', 12),
  ),
  lesson(
    'u06-l2',
    'I, IV and V',
    'Three chords cover thousands of songs.',
    concept(
      'The big three',
      [
        'I, IV and V are the three major chords in a major key, one of each job. Folk, blues, punk, country and a huge amount of pop use nothing else.',
        "IV sounds like a lift, an opening up. V sounds like a lean, a question. Listen for the bass: up four notes for IV, up five for V.",
      ],
      [['I – IV – I – V', loop('I IV I V', { drums: 'rock' })]],
    ),
    quiz('I, IV or V', 'roman', 12, { pool: ['I', 'IV', 'V'] }),
    compose({
      title: 'Three-chord song',
      brief: 'Write a four-bar progression with only I, IV and V that starts home and ends with V → I.',
      layers: ['chords'],
      start: loop('I I I I', { drums: 'rock' }),
      rules: [['startsTonic'], ['usesChord', 'IV'], ['cadence', 'authentic']],
      solution: loop('I IV V I', { drums: 'rock' }),
    }),
  ),
  lesson(
    'u06-l3',
    'V pulls home',
    'The strongest move in music: V to I.',
    concept(
      'The dominant',
      [
        "V contains 7, the leading tone, which pulls up to home, plus 2, which falls to home. That's why V → I sounds so final.",
        'One rule keeps progressions sounding natural: once you reach a pull chord, go home (or somewhere close) rather than backing up to a moving-away chord.',
      ],
    ),
    quiz('Full stop or comma?', 'cadence', 10, { pool: ['authentic', 'half'] }),
    compose({
      title: 'Follow the flow',
      brief: 'Fix this progression: it goes V → IV, which backs away from the pull. Rewrite it so it flows and ends V → I.',
      layers: ['chords'],
      start: loop('I V IV I'),
      rules: [['startsTonic'], ['flow'], ['cadence', 'authentic']],
      solution: loop('I ii V I'),
    }),
  ),
  lesson(
    'u06-l4',
    'Moving away: ii and IV',
    'The chords that set up the pull.',
    concept(
      'Predominants',
      [
        'ii and IV both lead naturally to V. ii is the minor, softer version; IV is the major, brighter one.',
        'Home → away → pull → home (I → ii → V → I, or I → IV → V → I) is the most common shape in Western music.',
      ],
      [
        ['I – IV – V – I', loop('I IV V I', { drums: 'ballad' })],
        ['I – ii – V – I', loop('I ii V I', { drums: 'ballad' })],
      ],
    ),
    quiz('I, ii, IV or V', 'roman', 12, { pool: ['I', 'ii', 'IV', 'V'] }),
    compose({
      title: 'Add a predominant',
      brief: 'This one jumps straight from home to pull. Put a moving-away chord in, keep the flow, and end V → I.',
      layers: ['chords'],
      start: loop('I I V I'),
      rules: [['usesFunction', 'predominant'], ['flow'], ['cadence', 'authentic']],
      solution: loop('I IV V I'),
    }),
  ),
  lesson(
    'u06-l5',
    'vi and iii',
    'The minor chords that stand in for home.',
    concept(
      'Relative minor',
      [
        'vi shares two notes with I, so it can stand in for home with a sadder color. It\'s called the relative minor. iii shares two notes with I too, and sounds even more fragile.',
        'Swapping I for vi is one of the simplest ways to make a progression more emotional.',
      ],
      [['I – iii – vi – IV', loop('I iii vi IV', { drums: 'ballad' })]],
    ),
    quiz('All six chords', 'roman', 12, { pool: ['I', 'ii', 'iii', 'IV', 'V', 'vi'] }),
    compose({
      title: 'Darker shades',
      brief: 'Write a progression that starts home and uses both vi and iii, keeping the flow.',
      layers: ['chords'],
      start: loop('I IV V I'),
      rules: [['startsTonic'], ['usesChord', 'vi'], ['usesChord', 'iii'], ['flow']],
      solution: loop('I iii vi IV'),
    }),
  ),
  lesson(
    'u06-l6',
    'Seventh chords',
    'A fourth note on top adds color and pull.',
    concept(
      'One more third',
      [
        'Stack one more third on a triad and you get a seventh chord. V7 has even more pull than V. Imaj7 sounds dreamy, and ii7 and vi7 sound smooth and soulful.',
        "Seventh chords are the sound of jazz, R&B and neo-soul. Swap them in anywhere a triad feels plain.",
      ],
      [
        ['Triads', loop('I vi ii V', { drums: 'ballad' })],
        ['Sevenths', loop('Imaj7 vi7 ii7 V7', { drums: 'ballad' })],
      ],
    ),
    quiz('Triad or 7th', 'seventh', 10),
    compose({
      title: 'Smooth it out',
      brief: 'Turn this into a sevenths progression: use V7 and Imaj7, and end V7 → Imaj7.',
      layers: ['chords'],
      start: loop('I vi V I'),
      rules: [['usesChord', 'V7'], ['usesChord', 'Imaj7'], ['cadence', 'authentic']],
      solution: loop('Imaj7 vi7 V7 Imaj7'),
    }),
  ),
]);

export const u07 = unit('u07', 'Cadences', 'How phrases end: full stops, commas, amens and surprises.', [
  lesson(
    'u07-l1',
    'The full stop',
    'V → I: the authentic cadence.',
    concept(
      'Punctuation in music',
      [
        'A cadence is how a phrase ends, like punctuation. V → I is the authentic cadence, a full stop.',
        "Songs use full stops sparingly, usually at the end of a chorus. Too many and the song keeps sounding over.",
      ],
      [['Authentic: …V → I', loop('I IV V I', { drums: 'ballad' })]],
    ),
    quiz('Full stop or comma?', 'cadence', 10, { pool: ['authentic', 'half'] }),
  ),
  lesson(
    'u07-l2',
    'The comma',
    'Ending on V: the half cadence.',
    concept(
      'Leave them hanging',
      [
        'A half cadence ends on V. The phrase pauses, but clearly isn\'t done. It\'s the perfect way to end a verse and launch into a chorus.',
      ],
      [['Half: …ii → V', loop('I vi ii V', { drums: 'ballad' })]],
    ),
    compose({
      title: 'End on a comma',
      brief: 'Write a progression that starts home, flows, and ends on V.',
      layers: ['chords'],
      start: loop('I IV V I'),
      rules: [['startsTonic'], ['flow'], ['cadence', 'half']],
      solution: loop('I vi IV V'),
    }),
    quiz('Full stop or comma?', 'cadence', 8, { pool: ['authentic', 'half'] }),
  ),
  lesson(
    'u07-l3',
    'The amen',
    'IV → I: the plagal cadence.',
    concept(
      'Soft landing',
      [
        'IV → I is the plagal or "amen" cadence (it\'s literally the amen at the end of hymns). It lands home gently, without the pull of V.',
        'Rock and gospel love it.',
      ],
      [['Plagal: …IV → I', loop('I vi IV I', { drums: 'ballad' })]],
    ),
    quiz('Three cadences', 'cadence', 12, { pool: ['authentic', 'plagal', 'half'] }),
    compose({
      title: 'Amen',
      brief: 'Start home and end with IV → I.',
      layers: ['chords'],
      start: loop('I V vi I'),
      rules: [['startsTonic'], ['cadence', 'plagal']],
      solution: loop('I vi IV I'),
    }),
  ),
  lesson(
    'u07-l4',
    'The surprise',
    'V → vi: the deceptive cadence.',
    concept(
      'Bait and switch',
      [
        'Set up home with V, then go to vi instead. The ear expected I, got a sad cousin of I, and the phrase has to keep going.',
        'Songwriters use this to extend a section: one more time around before the real ending.',
      ],
      [['Deceptive: …V → vi', loop('I IV V vi', { drums: 'ballad' })]],
    ),
    quiz('All four cadences', 'cadence', 12, { pool: ['authentic', 'half', 'plagal', 'deceptive'] }),
    compose({
      title: 'Fake them out',
      brief: 'Start home and end with V → vi.',
      layers: ['chords'],
      start: loop('I IV V I'),
      rules: [['startsTonic'], ['cadence', 'deceptive']],
      solution: loop('I IV V vi'),
    }),
  ),
  lesson(
    'u07-l5',
    'Cadences in the melody',
    'The melody lands with the chords.',
    concept(
      'Melody and harmony agree',
      [
        'At a full cadence, the melody usually lands on 1 (or 3) right as the I chord arrives on beat 1. When melody and chords land together, the ending feels earned.',
      ],
    ),
    compose({
      title: 'Land with the chords',
      brief: 'Over I–IV–V–I, keep beat 1 green in every bar and end on 1, right on beat 1 of the last bar.',
      layers: ['melody'],
      start: loop('I IV V I'),
      rules: [['downbeatsFit'], ['endsTonic'], ['endsOnDownbeat'], ['notesAtLeast', 8]],
      solution: loop('I IV V I', { melody: '2-3-4-2- 0-3-5-3- 6-4-2-1- 0-------' }),
    }),
  ),
  lesson(
    'u07-l6',
    'Cadence review',
    'Hearing phrase endings fast.',
    concept('Review', ['Mixed practice on cadences and phrase endings. Listen for the last two chords.']),
    quiz('All four cadences', 'cadence', 15, { pool: ['authentic', 'half', 'plagal', 'deceptive'] }),
    quiz('Question or answer', 'phraseEnd', 8),
  ),
]);

export const u08 = unit('u08', 'Famous progressions', 'The handful of chord loops behind a huge share of popular music.', [
  lesson(
    'u08-l1',
    'I – V – vi – IV',
    'The most-used loop in modern pop.',
    concept(
      'The pop loop',
      [
        'I–V–vi–IV is behind an enormous number of hits across every decade. It cycles home → pull → soft home → away, and it never fully stops, which makes it perfect for looping.',
        "Knowing it isn't cheating: it's a canvas. What makes each song different is the melody, rhythm and sound on top.",
      ],
      [['I – V – vi – IV', loop('I V vi IV', { drums: 'four', bass: 'octaves', bpm: 116 })]],
    ),
    quiz('Which progression?', 'progression', 10, { pool: ['I V vi IV', 'I IV V I', 'vi IV I V'] }),
    jam('Jam on the pop loop', 'Play along. Try finding a short pattern you like and repeating it.', loop('I V vi IV', { drums: 'four', bass: 'octaves', bpm: 108 }), 20, 0.6),
  ),
  lesson(
    'u08-l2',
    'vi – IV – I – V',
    'Same four chords, starting on the sad one.',
    concept(
      'Rotate the loop',
      [
        'Start the pop loop on vi and it feels minor and moody, even though the chords are identical. Where a loop starts changes what feels like home.',
      ],
      [['vi – IV – I – V', loop('vi IV I V', { drums: 'half', bass: 'roots', bpm: 84 })]],
    ),
    quiz('Which progression?', 'progression', 12),
    compose({
      title: 'Melody over the moody loop',
      brief: 'Write a melody over vi–IV–I–V: green on every beat 1, and end on a green note.',
      layers: ['melody'],
      start: loop('vi IV I V', { drums: 'half', bpm: 84 }),
      rules: [['downbeatsFit'], ['endsFit'], ['notesAtLeast', 10]],
      solution: loop('vi IV I V', { drums: 'half', bpm: 84, melody: '0-2-0-z- 0-3-5-3- 4-2-0-2- 1-------' }),
    }),
  ),
  lesson(
    'u08-l3',
    'The fifties',
    'I – vi – IV – V: the doo-wop progression.',
    concept(
      'Doo-wop',
      [
        'I–vi–IV–V powered fifties doo-wop and still shows up everywhere. It\'s the classic home → soft home → away → pull cycle, ending on a half cadence so it loops forever.',
      ],
      [['I – vi – IV – V', loop('I vi IV V', { drums: 'ballad', bass: 'walk', bpm: 96 })]],
    ),
    quiz('Which progression?', 'progression', 12, { pool: ['I vi IV V', 'I V vi IV', 'I IV V I', 'vi IV I V'] }),
    compose({
      title: 'Rebuild it',
      brief: 'Rebuild the fifties progression from memory: I, vi, IV, V.',
      layers: ['chords'],
      start: loop('I I I I'),
      rules: [['inOrder', ['I', 'vi', 'IV', 'V']]],
      solution: loop('I vi IV V'),
    }),
  ),
  lesson(
    'u08-l4',
    'ii – V – I',
    'The backbone of jazz.',
    concept(
      'Away, pull, home',
      [
        'ii–V–I is the purest version of the away → pull → home cycle, and jazz standards are built almost entirely from chains of it. With sevenths (ii7–V7–Imaj7) it\'s instantly jazzy.',
      ],
      [['ii7 – V7 – Imaj7', loop('ii7 V7 Imaj7 Imaj7', { drums: 'ballad', bass: 'walk', bpm: 110 })]],
    ),
    quiz('ii, IV, V or I', 'roman', 10, { pool: ['I', 'ii', 'IV', 'V'] }),
    compose({
      title: 'Write a ii–V–I',
      brief: 'Start on home and include ii → V → I in a row.',
      layers: ['chords'],
      start: loop('I IV V I'),
      rules: [['inOrder', ['ii', 'V', 'I']], ['startsTonic']],
      solution: loop('I ii V I'),
    }),
  ),
  lesson(
    'u08-l5',
    'The blues',
    'Dominant 7ths on I, IV and V.',
    concept(
      'Twelve bars',
      [
        'The 12-bar blues: I I I I | IV IV I I | V IV I V. Every chord is a dominant 7th, which gives blues its gritty, unresolved sound.',
        'Rock and roll, R&B and a lot of funk grew straight out of it.',
      ],
      [['A 12-bar blues', loop('I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7', { drums: 'rock', bass: 'walk', bpm: 120 })]],
    ),
    quiz('Triad or 7th', 'seventh', 8),
    compose({
      title: 'Bluesy four',
      brief: 'Make a four-bar blues phrase using I7, IV7 and V7 (I7 and IV7 are under Color, V7 under Sevenths).',
      layers: ['chords'],
      start: loop('I IV I V', { bass: 'walk' }),
      rules: [['usesChord', 'I7'], ['usesChord', 'IV7'], ['usesChord', 'V7']],
      solution: loop('I7 IV7 I7 V7', { bass: 'walk' }),
    }),
  ),
  lesson(
    'u08-l6',
    'Your own loop',
    'Chords, bass and drums of your own.',
    concept('Make one', ['Put the last few lessons together: write a progression that flows, give it a bass line and a beat, and save it to My Songs.']),
    compose({
      title: 'My first loop',
      brief: 'Write a progression that starts home, flows, and uses three different chords with no repeats. Then turn on a bass style and program a beat with a backbeat.',
      layers: ['chords', 'bass', 'drums'],
      start: loop('I I I I', { bass: 'off', drums: 'none' }),
      rules: [['startsTonic'], ['flow'], ['distinctChords', 3], ['noRepeat'], ['bassOn'], ['backbeat']],
      solution: loop('I iii IV V', { bass: 'roots', drums: 'rock' }),
      save: true,
    }),
  ),
]);

export const u09 = unit('u09', 'Motifs', 'Small ideas, repeated and developed: how melodies become memorable.', [
  lesson(
    'u09-l1',
    'The motif',
    'A short idea that the rest of the melody grows from.',
    concept(
      'Small seeds',
      [
        'A motif is a short musical idea, a few notes with a distinctive rhythm. Strong melodies are mostly a motif repeated and changed, not a stream of new ideas.',
        "Listeners need to recognize something to care about it. Repetition is how you get recognition.",
      ],
      [['A motif and its repeat', loop('I IV', { melody: '0-12-0-. 0-12-0-.' })]],
    ),
    quiz('Repeat or new?', 'motif', 10, { pool: ['Repeat', 'Something new'] }),
  ),
  lesson(
    'u09-l2',
    'Repetition',
    'Bring the idea back.',
    concept('Bring it back', ['The simplest structure: idea, something else, idea again (A B A). Bringing bar 1 back in bar 3 makes four bars feel designed.']),
    compose({
      title: 'Bring it back',
      brief: 'Write an idea in bar 1 and repeat it exactly in bar 3. End on a green note.',
      layers: ['melody'],
      start: loop('I IV I V'),
      rules: [['repeatBar', 0, 2], ['endsFit'], ['notesAtLeast', 8]],
      solution: loop('I IV I V', { melody: '0-2-4-2- 3-5-3--- 0-2-4-2- 1-------' }),
    }),
    quiz('Same or different', 'sameDifferent', 8),
  ),
  lesson(
    'u09-l3',
    'Sequence',
    'The same shape, moved to a new starting note.',
    concept(
      'Move it',
      [
        'A sequence repeats a motif\'s shape and rhythm starting on a different note. It develops the idea while keeping it recognizable.',
        'Sequences often move with the chords: when the chord goes up, the motif goes up.',
      ],
      [['Motif, then moved up one step', loop('I ii', { melody: '0-1-2-0- 1-2-3-1-' })]],
    ),
    quiz('Repeat or sequence?', 'motif', 10, { pool: ['Repeat', 'Sequence (moved)'] }),
    compose({
      title: 'Write a sequence',
      brief: 'Write an idea in bar 1, then copy its shape and rhythm in bar 2 starting on a different note.',
      layers: ['melody'],
      start: loop('I ii'),
      rules: [['sequenceBar', 0, 1], ['notesAtLeast', 6]],
      solution: loop('I ii', { melody: '0-1-2-0- 1-2-3-1-' }),
    }),
  ),
  lesson(
    'u09-l4',
    'Inversion',
    'Flip the idea upside down.',
    concept(
      'Mirror image',
      [
        'Inversion keeps a motif\'s rhythm but flips its direction: every step up becomes a step down. It sounds related but fresh, like an answer to the original.',
      ],
      [['A motif and its mirror', loop('I V', { melody: '2-3-4-2- 4-3-2-4-' })]],
    ),
    quiz('Repeat, sequence or inversion?', 'motif', 12, { pool: ['Repeat', 'Sequence (moved)', 'Inversion (flipped)'] }),
    compose({
      title: 'Flip it',
      brief: 'Write a motif of at least three notes in bar 1. In bar 2, keep the rhythm but flip every move: up becomes down by the same amount.',
      layers: ['melody'],
      start: loop('I V'),
      rules: [['invertBar', 0, 1]],
      solution: loop('I V', { melody: '2-3-4-2- 4-3-2-4-' }),
    }),
  ),
  lesson(
    'u09-l5',
    'Rhythmic motifs',
    'Keep the rhythm, change the notes.',
    concept(
      'Rhythm carries identity',
      [
        "Often the rhythm, not the pitches, is what makes an idea recognizable. Keep a rhythm constant and change the notes to follow the chords, and the melody stays unified while the harmony moves.",
      ],
    ),
    compose({
      title: 'Same rhythm, new notes',
      brief: 'Give bars 1, 2 and 3 the same rhythm, but change the notes, and end on home.',
      layers: ['melody'],
      start: loop('I vi IV I'),
      rules: [['sameRhythm', [0, 1, 2]], ['endsTonic']],
      solution: loop('I vi IV I', { melody: '0.2-4--- 0.2-5--- 0.3-5--- 0-------' }),
    }),
    quiz('Match the rhythm', 'rhythm', 8),
  ),
  lesson(
    'u09-l6',
    'Hooks',
    'Short, repeated, singable and rhythmic.',
    concept(
      'What makes a hook',
      [
        'A hook is the part people sing back. The ingredients: short, repeated, in a narrow singable range, and with a distinctive (often syncopated) rhythm.',
        "You now know every one of those tools. Put them together.",
      ],
      [['A hook over vi–IV–I–V', loop('vi IV I V', { drums: 'four', bass: 'octaves', melody: '2-2-.4-2 0-z-0--- 2-2-.4-2 4-2-1---', bpm: 112 })]],
    ),
    compose({
      title: 'Write a hook',
      brief: 'Repeat bar 1 in bar 3, keep it within six scale notes, include a syncopated note, and use at least 10 notes.',
      layers: ['melody'],
      start: loop('vi IV I V', { drums: 'four', bass: 'octaves', bpm: 112 }),
      rules: [['repeatBar', 0, 2], ['range', 5], ['syncopated'], ['notesAtLeast', 10]],
      solution: loop('vi IV I V', { drums: 'four', bass: 'octaves', bpm: 112, melody: '2-2-.4-2 0-z-0--- 2-2-.4-2 4-2-1---' }),
      save: true,
    }),
  ),
]);

export const u10 = unit('u10', 'Rhythm in melody', 'Long and short notes, space, syncopation and pickups.', [
  lesson(
    'u10-l1',
    'Long and short',
    'Mixing note lengths makes a melody speak.',
    concept(
      'Like speech',
      [
        "Melodies that use only one note length sound mechanical. Speech has quick syllables and long ones, and singable melodies do too.",
        'Use the length buttons above the grid to set how long new notes are.',
      ],
    ),
    compose({
      title: 'Vary the lengths',
      brief: 'Use at least two different note lengths, and end on home.',
      layers: ['melody'],
      start: loop('I IV V I'),
      rules: [['variedLengths'], ['notesAtLeast', 6], ['endsTonic']],
      solution: loop('I IV V I', { melody: '0-2-4--- 5---3-.. 4.2.1--- 0-------' }),
    }),
    quiz('Match the rhythm', 'rhythm', 8),
  ),
  lesson(
    'u10-l2',
    'Space',
    'Rests let a melody breathe.',
    concept(
      'Leave gaps',
      [
        'Singers need to breathe, and listeners need a moment to absorb an idea. Rests also make the next note hit harder.',
        'Many great hooks are as much silence as sound.',
      ],
    ),
    compose({
      title: 'Let it breathe',
      brief: 'Leave at least a full beat of silence between two notes somewhere, and end on a green note.',
      layers: ['melody'],
      start: loop('I V vi IV'),
      rules: [['hasRest'], ['notesAtLeast', 6], ['endsFit']],
      solution: loop('I V vi IV', { melody: '0-2-4-.. 4-2-1-.. 0-2-0-.. 0-------' }),
    }),
    quiz('On or off the beat?', 'syncopation', 8),
  ),
  lesson(
    'u10-l3',
    'Syncopated melodies',
    'Notes that start between beats.',
    concept(
      'Push the phrase',
      [
        'Almost every modern vocal melody anticipates the beat: notes land just before beat 1 or between beats. That push is what makes melodies groove instead of march.',
      ],
    ),
    quiz('On or off the beat?', 'syncopation', 10),
    compose({
      title: 'Groove the melody',
      brief: 'Start at least three notes on an "&", hold at least one across the next beat, and end on home.',
      layers: ['melody'],
      start: loop('I IV V I', { drums: 'funk' }),
      rules: [['offbeats', 3], ['syncopated'], ['endsTonic']],
      solution: loop('I IV V I', { drums: 'funk', melody: '0-.2-4-. 5-.3-.2- 1-.2-4-- 0-------' }),
    }),
  ),
  lesson(
    'u10-l4',
    'Pickups',
    'Notes that lead into the downbeat.',
    concept(
      'Lead in',
      [
        'A pickup (or anacrusis) is a note just before beat 1 that leads into it, like the "Hap-" in "Happy birthday". It gives a phrase momentum across the bar line.',
      ],
    ),
    compose({
      title: 'Use a pickup',
      brief: 'Put a short note on the last "&" of a bar, leading into a note on beat 1 of the next bar. End on home.',
      layers: ['melody'],
      start: loop('I IV V I'),
      rules: [['pickup'], ['notesAtLeast', 6], ['endsTonic']],
      solution: loop('I IV V I', { melody: '0-2-4--4 5-3-1--2 4-2-1--1 0-------' }),
    }),
    quiz('Match the rhythm', 'rhythm', 8, { sync: true }),
  ),
  lesson(
    'u10-l5',
    'Rhythm dictation',
    'Hearing and reading rhythms.',
    concept('Ears to grid', ['Hearing a rhythm and placing it on the grid is how you capture ideas before you forget them. Count "1 & 2 & 3 & 4 &" along with the tick.']),
    quiz('Straight rhythms', 'rhythm', 12),
    quiz('Syncopated rhythms', 'rhythm', 10, { sync: true }),
  ),
  lesson(
    'u10-l6',
    'Groove jam',
    'Improvise rhythmically over a funky loop.',
    concept('Play the rhythm', ["This time, focus on rhythm more than notes. Repeat one or two notes with a syncopated pattern; that's how riffs are born."]),
    jam('Funk jam', 'Play at least 24 notes along with the groove, with more than half green.', loop('vi IV I V', { drums: 'funk', bass: 'pulse', bpm: 98 }), 24, 0.55),
  ),
]);
