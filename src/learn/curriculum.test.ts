import { describe, expect, it } from 'vitest';
import { ALL_LESSONS, COURSE } from './curriculum';
import { courseMinutes, lessonMinutes } from './estimate';
import { makeQuestion, QUIZZES, type QuizId } from './quizzes';
import { checkRule, jamScore, ruleText } from './rules';
import { seeded, type ComposeStep } from './types';
import { songFromSpec } from '../song/notation';
import { render } from '../song/render';
import { chordAtStep, STEPS_PER_BAR } from '../song/model';
import { chordTones, degreePc, parseRoman, romanOf } from '../theory/harmony';
import { PALETTE } from './palette';

describe('every quiz generator', () => {
  for (const id of Object.keys(QUIZZES) as QuizId[]) {
    it(`${id} produces well-formed questions`, () => {
      for (let seed = 1; seed <= 60; seed++) {
        const q = makeQuestion(id, seeded(seed));
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(q.clip.events.length).toBeGreaterThan(0);
        expect(q.clip.total).toBeGreaterThan(0);
        expect(q.explain.length).toBeGreaterThan(10);
        for (const e of q.clip.events) {
          for (const m of e.midi) {
            expect(m).toBeGreaterThanOrEqual(24);
            expect(m).toBeLessThanOrEqual(96);
          }
        }
      }
    });
  }
});

describe('every lesson', () => {
  for (const { lesson } of ALL_LESSONS) {
    describe(lesson.id, () => {
      it('has content', () => {
        expect(lesson.steps.length).toBeGreaterThan(0);
        expect(lesson.title.length).toBeGreaterThan(0);
      });
      lesson.steps.forEach((step, i) => {
        if (step.kind === 'concept') {
          it(`step ${i}: examples render`, () => {
            for (const ex of step.examples ?? []) expect(render(songFromSpec(ex.spec)).events.length).toBeGreaterThan(0);
          });
        }
        if (step.kind === 'quiz') {
          it(`step ${i}: quiz params generate answerable questions`, () => {
            for (let seed = 1; seed <= 25; seed++) {
              const q = makeQuestion(step.quiz, seeded(seed * 7 + i), step.params);
              expect(q.answer).toBeGreaterThanOrEqual(0);
              expect(new Set(q.options).size).toBe(q.options.length);
            }
            expect(step.pass).toBeLessThanOrEqual(step.rounds);
          });
        }
        if (step.kind === 'compose') {
          it(`step ${i}: reference solution passes every rule`, () => {
            const song = songFromSpec(step.solution);
            for (const rule of step.rules) expect([ruleText(rule), checkRule(song, rule)]).toEqual([ruleText(rule), true]);
          });
          if (step.layers.includes('chords')) {
            it(`step ${i}: every chord it needs is in the editor's palette`, () => {
              const song = songFromSpec(step.solution);
              const offered = new Set(PALETTE[song.mode].flatMap((g) => g.chords.map((r) => romanOf(parseRoman(r, song.mode), song.mode))));
              const needed = new Set<string>(song.sections.flatMap((sec) => sec.chords.map((c) => romanOf(c, song.mode))));
              for (const [id, ...args] of step.rules) {
                if (id === 'usesChord') needed.add(romanOf(parseRoman(args[0] as string, song.mode), song.mode));
                if (id === 'inOrder') for (const r of args[0] as string[]) needed.add(romanOf(parseRoman(r, song.mode), song.mode));
              }
              expect([...needed].filter((r) => !offered.has(r))).toEqual([]);
            });
          }
          it(`step ${i}: the starting point does not already pass`, () => {
            const song = songFromSpec(step.start);
            expect(step.rules.every((r) => checkRule(song, r))).toBe(false);
          });
        }
        if (step.kind === 'jam') {
          it(`step ${i}: playing chord tones meets the goal`, () => {
            const song = songFromSpec(step.spec);
            const s = song.sections[0];
            const taps = Array.from({ length: step.notes }, (_, k) => {
              const at = (k * 2) % (s.bars * STEPS_PER_BAR);
              const tones = chordTones(chordAtStep(s, at));
              const degree = [0, 1, 2, 3, 4, 5, 6].find((d) => tones.includes(degreePc(d, song.mode)))!;
              return { step: at, degree };
            });
            const score = jamScore(song, taps);
            expect(score.notes).toBeGreaterThanOrEqual(step.notes);
            expect(score.ratio).toBeGreaterThanOrEqual(step.chordToneRatio);
          });
        }
      });
    });
  }
});

describe('course size', () => {
  it('reports its estimated length', () => {
    const minutes = courseMinutes(COURSE);
    console.log(`Course: ${ALL_LESSONS.length} lessons, ${Math.round(minutes)} min (${(minutes / 60).toFixed(1)} h)`);
    const short = ALL_LESSONS.filter(({ lesson }) => lessonMinutes(lesson) <= 5).map(({ lesson }) => `${lesson.id} ${lessonMinutes(lesson).toFixed(1)}`);
    expect(short).toEqual([]);
    expect(minutes).toBeGreaterThanOrEqual(20 * 60);
  });
  it('has unique lesson ids', () => {
    expect(new Set(ALL_LESSONS.map((l) => l.lesson.id)).size).toBe(ALL_LESSONS.length);
  });
});

describe('songs that grow across lessons', () => {
  const all = ALL_LESSONS.flatMap(({ lesson }) => lesson.steps).filter((s): s is ComposeStep => s.kind === 'compose' && !!s.carry);
  const chains = new Map<string, ComposeStep[]>();
  for (const s of all) chains.set(s.carry!.id, [...(chains.get(s.carry!.id) ?? []), s]);

  it('there are two of them: "My song" and "My pop song"', () => expect([...chains.keys()].sort()).toEqual(['capstone-song', 'pop-song']));

  for (const [id, steps] of chains) {
    describe(id, () => {
      it('chains several lessons onto one song', () => expect(steps.length).toBeGreaterThanOrEqual(4));
      it('replaying a chorus lesson after the song has grown still edits the chorus', () => {
        const finished = songFromSpec(steps[steps.length - 1].solution);
        for (const step of steps.slice(0, 2)) {
          const song = step.carry!.from ? step.carry!.from(finished) : finished;
          expect(song.sections[0].name).toBe('Chorus');
          expect(song.arrangement).toEqual(finished.arrangement);
        }
      });
      steps.slice(1).forEach((step, i) => {
        it(`${step.title}: starts from the previous answer, keeps its chorus, and still has work to do`, () => {
          const before = songFromSpec(steps[i].solution);
          const song = step.carry!.from ? step.carry!.from(before) : before;
          const chorus = (x: typeof song) => x.sections.find((s) => s.name === 'Chorus')!;
          expect(chorus(song).chords).toEqual(chorus(before).chords);
          expect(chorus(song).melody).toEqual(chorus(before).melody);
          expect(song.arrangement.every((id) => song.sections.some((s) => s.id === id))).toBe(true);
          expect(step.rules.every((r) => checkRule(song, r))).toBe(false);
        });
      });
    });
  }
});
