import { NO_DRUMS, compose, concept, drums, lesson, loop, quiz, unit } from './helpers';

export const u01 = unit('u01', 'Feel the beat', 'Pulse, tempo, bars and the grooves under every song.', [
  lesson(
    'u01-l1',
    'The pulse',
    'The steady clock under every song, and how fast it ticks.',
    concept(
      'Every song has a pulse',
      [
        "Tap your foot to any song and you're feeling the pulse, or beat. It's the steady clock everything else hangs on.",
        'How fast the beats come is the tempo, counted in beats per minute (BPM). Around 70 BPM feels like a slow walk; around 125 feels like dancing.',
        'Play both examples and tap along with each.',
      ],
      [
        ['Slow: 72 BPM', loop('I I', { drums: 'ballad', bass: 'off', bpm: 72 })],
        ['Fast: 128 BPM', loop('I I', { drums: 'four', bass: 'off', bpm: 128 })],
      ],
    ),
    quiz('Which is faster?', 'tempo', 8),
    compose({
      title: 'Program a pulse',
      brief:
        'This is a drum grid. Each row is a drum and each column is half a beat; the labels on top count "1 & 2 & 3 & 4 &". Put a kick under 1, 2, 3 and 4, then press Play.',
      layers: ['drums'],
      start: loop('I I', { drums: NO_DRUMS, bass: 'roots' }),
      rules: [['fourOnFloor']],
      solution: loop('I I', { drums: drums('x.x.x.x.', '........', '........') }),
    }),
  ),
  lesson(
    'u01-l2',
    'Bars and the "1"',
    'Beats come in groups of four, and the first one is the strongest.',
    concept(
      'Counting in fours',
      [
        'Beats come in groups, usually of four. Each group is a bar (or measure), counted "ONE two three four".',
        'The "1" is the strongest beat. Chords usually change on it, and the kick drum usually lands on it. Feeling the 1 is how musicians stay together.',
        'Some songs count in three instead ("ONE two three"), which gives a swaying waltz feel.',
      ],
      [
        ['In four: chords change every 4 beats', loop('I IV V I', { drums: drums('x.......', '........', 'x.x.x.x.'), bass: 'roots' })],
      ],
    ),
    quiz('Three or four?', 'meter', 10),
    compose({
      title: 'Mark the 1',
      brief: 'Put a kick on beat 1 of the bar so the "1" is obvious, and a hi-hat on every beat so you can count along.',
      layers: ['drums'],
      start: loop('I V', { drums: NO_DRUMS }),
      rules: [['kickOnOne'], ['hatBeats']],
      solution: loop('I V', { drums: drums('x.......', '........', 'x.x.x.x.') }),
    }),
  ),
  lesson(
    'u01-l3',
    'The backbeat',
    'Snare on 2 and 4: the most important rhythm in pop music.',
    concept(
      'Snare on 2 and 4',
      [
        'Count "1 2 3 4" and clap only on 2 and 4. That\'s the backbeat. A snare there, with the kick on 1 and 3, is the foundation of rock, pop, soul and most of what you hear on the radio.',
        "The kick says where the bar starts; the snare answers it. That back-and-forth is what makes people nod their heads.",
      ],
      [
        ['Kick and snare only', loop('I I', { drums: drums('x...x...', '..x...x.', '........'), bass: 'off' })],
        ['Full rock beat', loop('I I', { drums: 'rock', bass: 'roots' })],
      ],
    ),
    quiz('Backbeat or four on the floor?', 'groove', 8, { pool: ['rock', 'four'] }),
    compose({
      title: 'Build a rock beat',
      brief: 'Kick on 1 and 3, snare on 2 and 4, and hi-hat on every eighth note. Columns are counted "1 & 2 & 3 & 4 &".',
      layers: ['drums'],
      start: loop('I IV', { drums: NO_DRUMS }),
      rules: [['kickOneThree'], ['backbeat'], ['hatEighths']],
      solution: loop('I IV', { drums: 'rock' }),
    }),
  ),
  lesson(
    'u01-l4',
    'Counting eighths',
    'Splitting each beat in half: "1 & 2 & 3 & 4 &".',
    concept(
      '1 & 2 & 3 & 4 &',
      [
        'Each beat can be split in half. Musicians count the halves as "&" ("and"): "1 & 2 & 3 & 4 &". Those halves are eighth notes, and they\'re the columns of every grid in this app.',
        'Notes on the numbers feel solid. Notes on the "&"s feel like they\'re leaning forward.',
      ],
      [['Hi-hat on every eighth', loop('I I', { drums: drums('x...x...', '..x...x.', 'xxxxxxxx'), bass: 'off' })]],
    ),
    quiz('Match the rhythm', 'rhythm', 10),
    compose({
      title: 'Push with the kick',
      brief: 'Keep the backbeat and eighth-note hats, then add a kick under one of the "&" columns to push the groove forward.',
      layers: ['drums'],
      start: loop('vi IV', { drums: drums('x.......', '..x...x.', 'xxxxxxxx') }),
      rules: [['kickOnOne'], ['backbeat'], ['hatEighths'], ['kickOffbeat']],
      solution: loop('vi IV', { drums: drums('x..x....', '..x...x.', 'xxxxxxxx') }),
    }),
  ),
  lesson(
    'u01-l5',
    'Grooves you know',
    'Four on the floor, half-time and syncopated beats.',
    concept(
      'A few grooves cover a lot of music',
      [
        'Four on the floor: a kick on every beat. The heartbeat of house, disco and dance-pop.',
        'Half-time: the snare only on beat 3, so the song feels half as fast even at the same tempo. Hip-hop, trap and big ballads use it.',
        'Syncopated: the kick lands between beats, which makes funk and R&B feel bouncy.',
      ],
      [
        ['Four on the floor', loop('I I', { drums: 'four', bass: 'octaves', bpm: 120 })],
        ['Half-time', loop('vi vi', { drums: 'half', bass: 'roots', bpm: 90 })],
        ['Syncopated', loop('ii V', { drums: 'funk', bass: 'pulse', bpm: 100 })],
      ],
    ),
    quiz('Name the groove', 'groove', 12),
    compose({
      title: 'Half-time feel',
      brief: 'Make a half-time beat: kick on 1, snare only on beat 3, hats on every beat. Hear how slow and heavy it feels.',
      layers: ['drums'],
      start: loop('vi IV', { drums: NO_DRUMS, bpm: 90 }),
      rules: [['kickOnOne'], ['halfTime'], ['hatBeats']],
      solution: loop('vi IV', { drums: drums('x.......', '....x...', 'x.x.x.x.'), bpm: 90 }),
    }),
  ),
  lesson(
    'u01-l6',
    'Syncopation',
    'Playing between the beats is where groove comes from.',
    concept(
      'Between the beats',
      [
        'Syncopation means stressing the "&"s instead of the numbers. A note that starts on an "&" and holds across the next beat creates a little push that pulls you forward.',
        'Nearly every catchy vocal line uses it. Listen to the same notes played straight, then syncopated.',
      ],
      [
        ['Straight', loop('I IV', { drums: 'rock', melody: '0-2-4-2- 3-1-0---' })],
        ['Syncopated', loop('I IV', { drums: 'rock', melody: '0-.2-4-2 3-.1-0--' })],
      ],
    ),
    quiz('On or off the beat?', 'syncopation', 10),
    quiz('Match the syncopated rhythm', 'rhythm', 8, { sync: true }),
    compose({
      title: 'Write a syncopated line',
      brief:
        'Now the grid is a melody. Rows are notes, low at the bottom. Tap to place notes; the length buttons set how long new notes last. Start a note under an "&" and hold it across the next beat.',
      layers: ['melody'],
      start: loop('I IV', { drums: 'rock' }),
      rules: [['syncopated'], ['notesAtLeast', 5]],
      solution: loop('I IV', { drums: 'rock', melody: '0-.2-4-2 1-.0----' }),
    }),
  ),
]);
