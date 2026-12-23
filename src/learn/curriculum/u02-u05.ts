import { compose, concept, jam, lesson, loop, quiz, unit } from './helpers';

export const u02 = unit('u02', 'High and low', 'Pitch direction, steps and leaps, and the shapes melodies make.', [
  lesson(
    'u02-l1',
    'Higher or lower',
    'The first melody skill: hearing which way the pitch moved.',
    concept(
      'Pitch has direction',
      [
        "Every melody is a path through pitch: up, down, or staying put. Before names or theory, the most useful thing an ear can do is hear direction.",
        "Big moves are easy to hear. Small moves, a half step or a whole step, are subtle, and they're where most real melodies live. Sing along quietly; your voice will tell you which way it went.",
      ],
      [['A melody that climbs, then falls', loop('I I', { melody: '0-1-2-3- 4-3-2-0-', drums: 'none', bass: 'off' })]],
    ),
    quiz('Higher or lower', 'upDown', 10),
    quiz('Tiny moves', 'upDown', 8, { maxGap: 3 }),
  ),
  lesson(
    'u02-l2',
    'Steps and leaps',
    'Most good melodies move by step, with a leap for drama.',
    concept(
      'Next door, or skipping over',
      [
        'A step moves to the neighboring note of the scale. A leap skips over one or more notes.',
        'Melodies people can sing move mostly by step, maybe three moves in four. Leaps are the spice: they grab attention, so they land on important words and moments.',
      ],
      [
        ['All steps', loop('I V', { melody: '0-1-2-1- 0-z-0---', drums: 'ballad' })],
        ['A leap for drama', loop('I V', { melody: '0-1-2-7- 6-4-1---', drums: 'ballad' })],
      ],
    ),
    quiz('Step or leap', 'stepLeap', 10),
    compose({
      title: 'A stepwise melody',
      brief: 'Write a melody that mostly moves to neighboring notes. Tap a square to place a note; tap it again to remove it.',
      layers: ['melody'],
      start: loop('I IV V I', { drums: 'ballad' }),
      rules: [['notesAtLeast', 8], ['stepwise', 0.75]],
      solution: loop('I IV V I', { melody: '0-1-2-3- 4-3-2-1- 2-3-4-5- 4-3-2-0-' }),
    }),
  ),
  lesson(
    'u02-l3',
    'Melody shapes',
    'Rising, falling, arches and valleys: contour is what people remember.',
    concept(
      'Contour comes first',
      [
        "Ask someone to hum a song and they'll get the shape right long before they get the exact notes. That shape is the contour.",
        'The most common shape in songs is the arch: start mid-range, climb to a single high point, and come back down. Saving the highest note for one moment makes that moment feel like the emotional peak.',
      ],
      [['An arch with one peak', loop('I IV V I', { melody: '0-2-4--- 5-4-3--- 4-5-7--- 4-2-0---' })]],
    ),
    quiz('Name the shape', 'contour', 10),
    compose({
      title: 'Build an arch',
      brief: 'Write a melody that climbs to one highest note somewhere in the middle bars, then comes back down.',
      layers: ['melody'],
      start: loop('I IV V I'),
      rules: [['peakInMiddle'], ['notesAtLeast', 8]],
      solution: loop('I IV V I', { melody: '0-2-4--- 5-4-3--- 4-5-7--- 4-2-0---' }),
    }),
  ),
  lesson(
    'u02-l4',
    'Same or different',
    'Remembering a melody well enough to repeat or change it.',
    concept(
      'Melodic memory',
      [
        "Songwriting is mostly repeating ideas with small changes. To do that you have to hold an idea in your head long enough to compare.",
        'The trick is to listen for the shape and the rhythm first, then for the one note that moved.',
      ],
    ),
    quiz('Same or different', 'sameDifferent', 10),
    compose({
      title: 'Say it twice',
      brief: 'Write a one-bar idea, then repeat it exactly in bar 2. Repetition is the simplest way to make something catchy.',
      layers: ['melody'],
      start: loop('I IV I V'),
      rules: [['repeatBar', 0, 1], ['notesAtLeast', 6]],
      solution: loop('I IV I V', { melody: '0-2-4-2- 0-2-4-2- 3-2-1--- 4-------' }),
    }),
  ),
  lesson(
    'u02-l5',
    'Range',
    'Keeping a melody where a voice can actually sing it.',
    concept(
      'Singable range',
      [
        'Most untrained voices are comfortable across about an octave. Pop melodies often sit inside just six notes for a verse, then reach higher in the chorus.',
        'A narrow range is not a limitation; it is what makes a melody easy to sing back. Writing inside a small box also forces you to get creative with rhythm.',
      ],
    ),
    quiz('Step or leap', 'stepLeap', 8),
    compose({
      title: 'Write inside a box',
      brief: 'Keep your whole melody within six neighboring scale notes, and end on a green note.',
      layers: ['melody'],
      start: loop('vi IV I V'),
      rules: [['range', 5], ['notesAtLeast', 10], ['endsFit']],
      solution: loop('vi IV I V', { melody: '5-4-2-0- 3-2-0--- 2-4-5-4- 4-------' }),
    }),
  ),
  lesson(
    'u02-l6',
    'Leap, then step back',
    'The oldest rule in melody writing, and why it works.',
    concept(
      'Fill the gap',
      [
        'After a big leap, great melodies almost always step back the other way. A leap opens a gap; the listener wants it filled.',
        "You'll find this in folk songs, Bach and pop hooks alike. It keeps a melody feeling balanced instead of jumpy.",
      ],
      [['Leap up, step back down', loop('I vi', { melody: '0-4-3-2- 0-5-4-2-' })]],
    ),
    quiz('Melody shape', 'contour', 8),
    compose({
      title: 'Leap and recover',
      brief: 'Include at least one leap of four or more notes, and after every big leap, step back in the opposite direction.',
      layers: ['melody'],
      start: loop('I vi IV V'),
      rules: [['hasLeap'], ['leapRecovers'], ['notesAtLeast', 8]],
      solution: loop('I vi IV V', { melody: '0-4-3-2- 0-5-4-2- 3-0-1-2- 1-------' }),
    }),
  ),
]);

export const u03 = unit('u03', 'Home base', 'The major scale, the home note, and hearing every scale step.', [
  lesson(
    'u03-l1',
    'The major scale',
    'Seven notes, one of which is home.',
    concept(
      'Do, re, mi',
      [
        'A key is a family of seven notes, the scale, with one note that feels like home: the tonic. In the key of C, home is C.',
        "We'll name notes by their number in the scale, 1 to 7 (do, re, mi, fa, sol, la, ti). Numbers work in every key, so once you can hear \"5\" you can hear it in any song.",
        'In the grids, rows are scale notes and the home note is in bold.',
      ],
      [
        ['The C major scale', loop('I I', { melody: '0-1-2-3- 4-5-6-7-', drums: 'none', bass: 'roots' })],
        ['The same scale from D', loop('I I', { key: 2, melody: '0-1-2-3- 4-5-6-7-', drums: 'none', bass: 'roots' })],
      ],
    ),
    quiz('Finished or not?', 'homeNote', 10),
  ),
  lesson(
    'u03-l2',
    'Coming home',
    'Why ending on 1 sounds finished.',
    concept(
      'The pull of home',
      [
        'Every note in a key has a relationship with home. Ending on 1 over the home chord sounds like a full stop. Ending anywhere else sounds like a question.',
        'Songwriters use this on purpose: verses often end away from home to pull you into the chorus, and the chorus lands home.',
      ],
    ),
    quiz('Finished or not?', 'homeNote', 12),
    compose({
      title: 'Land it',
      brief: 'Write a phrase that comes home: end on 1, right on beat 1 of the last bar.',
      layers: ['melody'],
      start: loop('I IV V I'),
      rules: [['endsTonic'], ['endsOnDownbeat'], ['notesAtLeast', 6]],
      solution: loop('I IV V I', { melody: '4-2-3-4- 5-4-3--- 1-2-1--- 0-------' }),
    }),
  ),
  lesson(
    'u03-l3',
    'Hearing 1, 3 and 5',
    'The three stable notes of the key.',
    concept(
      'The stable three',
      [
        '1, 3 and 5 are the notes of the home chord. They feel stable, like places a melody can rest.',
        '1 is home. 5 is strong but open, like home with the door left open. 3 is warm, the note that makes major sound major.',
        "Each question plays the key first, so your ear knows where home is. Then judge the last note's feeling, not its height.",
      ],
    ),
    quiz('1, 3 or 5', 'degree', 12, { pool: [0, 2, 4] }),
  ),
  lesson(
    'u03-l4',
    'Adding 2 and 4',
    'The restless neighbors of home.',
    concept(
      'Notes that lean',
      [
        '2 sits right above home and wants to fall back to 1. 4 sits right above 3 and wants to fall to it.',
        "These leaning notes are where tension in a melody comes from. You'll learn to aim them on purpose.",
      ],
    ),
    quiz('1 through 5', 'degree', 12, { pool: [0, 1, 2, 3, 4] }),
  ),
  lesson(
    'u03-l5',
    'The leading tone',
    '7 pulls up to home harder than any other note.',
    concept(
      'Ti wants to be do',
      [
        "7 (ti) is a half step below home, so close it's practically begging to resolve up. That's why it's called the leading tone.",
        'Sing do-re-mi-fa-sol-la-ti and stop. It is very hard not to finish with "do".',
      ],
      [['7 resolving up to 1', loop('V I', { melody: '4-5-6--- 7-------' })]],
    ),
    quiz('1, 5 or 7', 'degree', 10, { pool: [0, 4, 6] }),
    compose({
      title: 'Lead it home',
      brief: 'Use 7 (ti, the B row in C) and step straight up to home, then end on home.',
      layers: ['melody'],
      start: loop('I IV V I'),
      rules: [['leadingTone'], ['endsTonic']],
      solution: loop('I IV V I', { melody: '0-2-4--- 5-3-1--- 4-1-2-6- 7-------' }),
    }),
  ),
  lesson(
    'u03-l6',
    'All seven',
    'Every scale step, in any key.',
    concept(
      'Scale-step hearing',
      [
        "This is the skill professional musicians use to play songs by ear: hearing a note's job in the key, not its absolute pitch.",
        "Recap: 1 home, 2 leans to 1, 3 warm and stable, 4 leans to 3, 5 strong and open, 6 soft, 7 pulls up to 1. Don't worry about perfection; Practice will keep sharpening this.",
      ],
    ),
    quiz('All seven steps', 'degree', 15),
  ),
  lesson(
    'u03-l7',
    'Intervals',
    'The distance between two notes, and what each one feels like.',
    concept(
      'Measuring distance',
      [
        'An interval is the distance between two notes. Each has its own color: a 5th sounds open and strong, a 3rd sounds sweet, an octave sounds like the same note higher.',
        'Many musicians learn intervals from the start of famous tunes. The explanations after each answer give one for each.',
      ],
    ),
    quiz('2nd, 3rd, 5th or octave', 'interval', 12),
    quiz('3rds, 4ths and 5ths', 'interval', 10, { pool: [3, 4, 5, 7] }),
  ),
]);

export const u04 = unit('u04', 'Chords', 'Stacking notes, major vs minor, the chords in a key, and chord tones in melody.', [
  lesson(
    'u04-l1',
    'What is a chord?',
    'Three notes, stacked by skipping every other scale note.',
    concept(
      'Stacked thirds',
      [
        'A chord is three or more notes played together. The basic chord, a triad, takes a note and stacks the scale notes two and four above it: C, skip D, E, skip F, G. C-E-G is a C chord.',
        'The bottom note is the root and names the chord. The others are its 3rd and 5th.',
      ],
      [
        ['C chord, then its notes one by one', loop('I I', { melody: '0-2-4--- 0-------', drums: 'none', bass: 'roots' })],
      ],
    ),
    quiz('Major or minor chord', 'chordQuality', 10),
  ),
  lesson(
    'u04-l2',
    'Major and minor',
    'One note changes the whole mood.',
    concept(
      'Bright and dark',
      [
        "Major and minor chords differ by one note: the 3rd. In a major chord it's 4 half steps above the root; in a minor chord, 3. That one half step is the difference between bright and dark.",
        "Hearing chord quality is the foundation for hearing progressions, so this one's worth drilling.",
      ],
      [
        ['C major', loop('I', { drums: 'none', bass: 'roots' })],
        ['C minor', loop('i', { mode: 'minor', drums: 'none', bass: 'roots' })],
      ],
    ),
    quiz('Major or minor', 'chordQuality', 12),
  ),
  lesson(
    'u04-l3',
    'The chords in a key',
    'Build a triad on each scale step and you get a whole family.',
    concept(
      'Seven chords for free',
      [
        'Build a triad on every note of the scale and you get the chords of the key: I ii iii IV V vi vii°. Roman numerals name them by scale step, so I is the home chord in any key.',
        'Capital numerals are major, lowercase are minor, and ° is diminished. In C: C, Dm, Em, F, G, Am, Bdim.',
        'These chords share the same seven notes, which is why any of them sound good together.',
      ],
      [['I – vi – IV – V in C', loop('I vi IV V', { drums: 'ballad' })]],
    ),
    quiz('Major or minor', 'chordQuality', 8),
    compose({
      title: 'Your first progression',
      brief: 'Tap a bar, then pick a chord from the palette. Start on home (I), use at least three different chords, and don\'t repeat a chord twice in a row.',
      layers: ['chords'],
      start: loop('I I I I'),
      rules: [['startsTonic'], ['distinctChords', 3], ['noRepeat']],
      solution: loop('I vi IV V'),
    }),
  ),
  lesson(
    'u04-l4',
    'Chord tones in a melody',
    'Why some notes sound settled over a chord and others don\'t.',
    concept(
      'Green means it fits',
      [
        "When a melody note is one of the chord's notes, it blends: settled and consonant. In the grids, those squares are green, and they change every time the chord changes.",
        'The most important places are beat 1 of each bar. Melodies that land on chord tones on beat 1 sound confident and "correct".',
      ],
    ),
    quiz('In the chord?', 'fitTone', 12),
    compose({
      title: 'Strong downbeats',
      brief: 'Start every bar with a green note on beat 1. What happens in between is up to you.',
      layers: ['melody'],
      start: loop('I V vi IV'),
      rules: [['downbeatsFit'], ['notesAtLeast', 8]],
      solution: loop('I V vi IV', { melody: '2-1-0-1- 6-4-1--- 5-0-2-0- 3-5-0---' }),
    }),
  ),
  lesson(
    'u04-l5',
    'Arpeggios',
    'A melody built only from the notes of each chord.',
    concept(
      'Broken chords',
      [
        'An arpeggio plays a chord one note at a time. Melodies built from arpeggios outline the harmony, so you can hear the chords even without accompaniment.',
        'Lots of famous hooks are just arpeggios with a good rhythm.',
      ],
      [['Arpeggios over I–IV–V–I', loop('I IV V I', { melody: '0-2-4-7- 3-5-7-5- 4-6-8-6- 7-4-2-0-' })]],
    ),
    quiz('In the chord?', 'fitTone', 8),
    compose({
      title: 'Outline the chords',
      brief: 'Use only green notes, at least 12 of them, with something in every bar.',
      layers: ['melody'],
      start: loop('I IV V I'),
      rules: [['allFit'], ['notesAtLeast', 12], ['everyBar']],
      solution: loop('I IV V I', { melody: '0-2-4-7- 3-5-7-5- 4-6-8-6- 7-4-2-0-' }),
    }),
  ),
  lesson(
    'u04-l6',
    'Diminished',
    'The tense chord on 7.',
    concept(
      'Squeezed tight',
      [
        'The chord built on 7 (vii°) is diminished: both upper notes are squeezed down, which makes it sound tense and unstable.',
        "It's used as a quick, dramatic pull toward home. Rare in pop, but common in classical and jazz.",
      ],
      [['vii° pulling to I', loop('vii° I', { drums: 'none', bass: 'roots' })]],
    ),
    quiz('Major, minor or diminished', 'chordQuality', 12, { pool: ['maj', 'min', 'dim'] }),
  ),
]);

export const u05 = unit('u05', 'Tension and release', 'Passing tones, neighbor tones, suspensions: the notes that make melodies move.', [
  lesson(
    'u05-l1',
    'Tension is good',
    'Notes outside the chord create pull, and pull creates motion.',
    concept(
      'Amber is not wrong',
      [
        'Amber notes (not in the chord) are not mistakes. They create tension, and tension is what makes music feel like it\'s going somewhere.',
        'The art is in the release: an amber note that steps to a green one sounds intentional and expressive. An amber note that just sits there sounds like a wrong note.',
        'Time to improvise. Play along on the keyboard; green keys are in the current chord.',
      ],
    ),
    quiz('In the chord?', 'fitTone', 12),
    jam(
      'Play over the loop',
      'Press Start, then tap the keys along with the loop. Aim for green keys on the beat, and try amber ones in between. Notes only count while the loop is playing.',
      loop('I IV V I', { drums: 'rock', bpm: 90 }),
      16,
      0.6,
    ),
  ),
  lesson(
    'u05-l2',
    'Passing tones',
    'Connecting two chord tones by stepping through the note between them.',
    concept(
      'Walking between',
      [
        'A passing tone fills the gap between two chord tones a 3rd apart: C, D, E over a C chord. The D is amber, but because it keeps moving in the same direction, it sounds smooth.',
        'This is the most common non-chord tone in all of music.',
      ],
      [['C – D – E: D passes through', loop('I IV', { melody: '0-1-2-4- 5-4-3---' })]],
    ),
    compose({
      title: 'Pass through',
      brief: 'Include a passing tone: green, amber, green, all stepping the same direction. Keep beat 1 of each bar green.',
      layers: ['melody'],
      start: loop('I IV'),
      rules: [['passingTone'], ['downbeatsFit']],
      solution: loop('I IV', { melody: '0-1-2-4- 5-4-3---' }),
    }),
  ),
  lesson(
    'u05-l3',
    'Neighbor tones',
    'Step off a note and right back: a little ornament.',
    concept(
      'Next door and back',
      [
        'A neighbor tone steps away from a chord tone and immediately back: E, F, E over a C chord.',
        'It decorates a note without going anywhere: a tiny wobble of tension that makes a held note feel alive.',
      ],
      [['E – F – E', loop('I V', { melody: '2-3-2-0- 4-5-4---' })]],
    ),
    compose({
      title: 'Add a neighbor',
      brief: 'Step from a green note to an amber neighbor and straight back. Keep beat 1 of each bar green.',
      layers: ['melody'],
      start: loop('I V'),
      rules: [['neighborTone'], ['downbeatsFit']],
      solution: loop('I V', { melody: '2-3-2-0- 4-5-4---' }),
    }),
  ),
  lesson(
    'u05-l4',
    'Resolve every tension',
    'Aim each amber note at a green one.',
    concept(
      'Tension, then release',
      [
        'The simplest rule that makes melodies sound professional: every amber note steps to a green note next.',
        'Follow it strictly for a while. Later you can break it on purpose, and it will sound like a choice.',
      ],
    ),
    compose({
      title: 'Everything resolves',
      brief: 'Use some amber notes, but make every one of them step to a green note right after.',
      layers: ['melody'],
      start: loop('I IV V I'),
      rules: [['tensionResolves'], ['notesAtLeast', 8]],
      solution: loop('I IV V I', { melody: '0-1-2-4- 5-6-7--- 4-5-6--- 7-------' }),
    }),
    quiz('In the chord?', 'fitTone', 8),
  ),
  lesson(
    'u05-l5',
    'Suspensions',
    'Hold a note while the chord changes under it, then let it fall.',
    concept(
      'The held clash',
      [
        "A suspension holds a note from one chord into the next, where it suddenly doesn't fit, then lets it step down into the new chord.",
        'That moment of clash and release is one of the most emotional sounds in music. Ballads and film scores are full of them.',
      ],
      [['C held over G, then falling to B', loop('I V', { melody: '2-4-0--- --z-----' })]],
    ),
    compose({
      title: 'Write a suspension',
      brief: 'Hold a note across the bar line so it clashes with the new chord, then step down to a green note. Tip: use a long note length.',
      layers: ['melody'],
      start: loop('I V'),
      rules: [['suspension'], ['endsFit']],
      solution: loop('I V', { melody: '2-4-0--- --z-----' }),
    }),
  ),
  lesson(
    'u05-l6',
    'Improvise with tension',
    'A longer jam, mixing settled and tense notes.',
    concept(
      'Play with it',
      [
        'Improvising is composing in real time. Lean on green notes on the beat, and use amber notes in between to create motion.',
        "If a note sounds wrong, move it one key up or down: you're never more than a step from a green note.",
      ],
    ),
    jam('Longer jam', 'Play at least 24 notes along with the loop, with more than half of them green.', loop('I vi IV V', { drums: 'four', bpm: 100 }), 24, 0.55),
    quiz('In the chord?', 'fitTone', 8),
  ),
]);
