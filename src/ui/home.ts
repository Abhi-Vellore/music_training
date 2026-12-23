import { h, clear, icon } from './dom';
import type { Navigator, Screen } from './shell';
import { ALL_LESSONS, COURSE } from '../learn/curriculum';
import { courseMinutes, lessonMinutes, unitMinutes } from '../learn/estimate';
import { QUIZ_NAMES, makeQuestion, type QuizId } from '../learn/quizzes';
import { loadProgress, update } from '../storage/progress';
import { listSongs, saveSong } from '../storage/songs';
import { newSong } from '../song/model';
import { keyName } from '../theory/harmony';
import { lessonScreen } from './lesson';
import { songScreen } from './song-screen';
import { quizRunner, type StepHandle } from './steps';

type Tab = 'learn' | 'studio' | 'practice';
let lastTab: Tab = 'learn';

const fmtHours = (min: number) => (min >= 90 ? `${(min / 60).toFixed(1)} h` : `${Math.round(min)} min`);

export function homeScreen(): Screen {
  let practice: StepHandle | null = null;

  return {
    render(root: HTMLElement, nav: Navigator) {
      const content = h('main', { class: 'home-content' });
      const tabs = h('nav', { class: 'tabbar', attrs: { 'aria-label': 'Sections' } });
      root.append(content, tabs);

      const drawTabs = () =>
        clear(
          tabs,
          ...(['learn', 'studio', 'practice'] as Tab[]).map((t) =>
            h('button', {
              class: `tabbar-item${t === lastTab ? ' active' : ''}`,
              text: t === 'learn' ? 'Learn' : t === 'studio' ? 'Studio' : 'Practice',
              attrs: { 'aria-current': t === lastTab ? 'page' : 'false' },
              onclick: () => {
                lastTab = t;
                draw();
              },
            }),
          ),
        );

      const draw = () => {
        practice?.dispose();
        practice = null;
        drawTabs();
        if (lastTab === 'learn') learnTab();
        else if (lastTab === 'studio') void studioTab();
        else practiceTab();
        window.scrollTo(0, 0);
      };

      // --- Learn ----------------------------------------------------------------
      const learnTab = () => {
        const p = loadProgress();
        const nextEntry = ALL_LESSONS.find((e) => !p.completed.includes(e.lesson.id));
        const total = courseMinutes(COURSE);
        const doneMin = ALL_LESSONS.filter((e) => p.completed.includes(e.lesson.id)).reduce((a, e) => a + lessonMinutes(e.lesson), 0);

        const hero = nextEntry
          ? h(
              'button',
              { class: 'hero', onclick: () => nav.go(lessonScreen(nextEntry.lesson.id)) },
              h('small', { text: p.completed.length || Object.keys(p.step).length ? 'Continue' : 'Start here' }),
              h('b', { text: nextEntry.lesson.title }),
              h('span', { text: nextEntry.lesson.summary }),
              h('small', { text: `${nextEntry.unit.title} · lesson ${nextEntry.index + 1} of ${ALL_LESSONS.length} · ~${Math.round(lessonMinutes(nextEntry.lesson))} min` }),
            )
          : h('div', { class: 'hero' }, h('b', { text: 'Course complete' }), h('span', { text: 'Every lesson done. Keep writing in Studio and sharpening your ear in Practice.' }));

        const units = COURSE.map((u, ui) => {
          const doneCount = u.lessons.filter((l) => p.completed.includes(l.id)).length;
          const details = h('details', { class: 'unit' });
          if (nextEntry?.unit.id === u.id) details.open = true;
          details.append(
            h(
              'summary',
              {},
              h('span', { class: 'unit-num', text: String(ui + 1) }),
              h('span', { class: 'unit-text' }, h('b', { text: u.title }), h('small', { text: u.blurb })),
              h('span', { class: 'unit-count', text: `${doneCount}/${u.lessons.length}` }),
            ),
            ...u.lessons.map((l) =>
              h(
                'button',
                { class: `lesson-row${p.completed.includes(l.id) ? ' done' : ''}`, onclick: () => nav.go(lessonScreen(l.id)) },
                h('span', { class: 'tick' }, p.completed.includes(l.id) ? icon('check') : null),
                h('span', { class: 'lesson-row-text' }, h('b', { text: l.title }), h('small', { text: l.summary })),
                h('small', { class: 'mins', text: `${Math.round(lessonMinutes(l))}m` }),
              ),
            ),
            h('p', { class: 'unit-foot', text: `About ${fmtHours(unitMinutes(u))}` }),
          );
          return details;
        });

        clear(
          content,
          h('h1', { class: 'screen-title', text: 'Learn to write music' }),
          h('p', { class: 'muted', text: `${p.completed.length} of ${ALL_LESSONS.length} lessons · ${fmtHours(doneMin)} of about ${fmtHours(total)} done` }),
          hero,
          ...units,
          h('p', { class: 'build-id', text: `Version ${__BUILD__}` }),
        );
      };

      // --- Studio ---------------------------------------------------------------
      const studioTab = async () => {
        const list = h('div', { class: 'song-list' }, h('p', { class: 'muted', text: 'Loading…' }));
        const create = async (mode: 'major' | 'minor') => {
          const song = newSong(mode === 'major' ? 'New song' : 'New minor song', mode, mode === 'major' ? 0 : 9);
          await saveSong(song);
          nav.go(songScreen(song.id));
        };
        clear(
          content,
          h('h1', { class: 'screen-title', text: 'Studio' }),
          h('p', { class: 'muted', text: 'Write whole songs: chords, bass, drums, melody and sections. New songs open with a verse and chorus ready to change.' }),
          h(
            'div',
            { class: 'row' },
            h('button', { class: 'primary-button', text: '+ New song', onclick: () => void create('major') }),
            h('button', { class: 'ghost-button', text: '+ New minor song', onclick: () => void create('minor') }),
          ),
          list,
        );
        const songs = await listSongs();
        clear(
          list,
          ...(songs.length
            ? songs.map((s) =>
                h(
                  'button',
                  { class: 'song-row', onclick: () => nav.go(songScreen(s.id)) },
                  h('b', { text: s.title }),
                  h('small', {
                    text: `${keyName(s.key, s.mode)} · ${s.bpm} BPM · ${s.sections.map((x) => x.name).join(', ')} · ${new Date(s.updatedAt).toLocaleDateString()}`,
                  }),
                ),
              )
            : [h('p', { class: 'empty', text: 'No songs yet. Start one above, or save one from a lesson.' })]),
        );
      };

      // --- Practice -------------------------------------------------------------
      const practiceTab = () => {
        const p = loadProgress();
        const unlocked = new Set<QuizId>();
        const params = new Map<QuizId, Record<string, unknown> | undefined>();
        for (const e of ALL_LESSONS) {
          if (!p.completed.includes(e.lesson.id)) continue;
          for (const s of e.lesson.steps) {
            if (s.kind === 'quiz') {
              unlocked.add(s.quiz);
              params.set(s.quiz, s.params);
            }
          }
        }
        const pool = [...unlocked];

        const start = (ids: QuizId[], title: string) => {
          const pickId = () => {
            // Leitner weighting: low buckets come up far more often.
            const weights = ids.map((id) => 1 / 2 ** ((p.buckets[id] ?? 1) - 1));
            let r = Math.random() * weights.reduce((a, b) => a + b, 0);
            for (let i = 0; i < ids.length; i++) {
              r -= weights[i];
              if (r <= 0) return ids[i];
            }
            return ids[ids.length - 1];
          };
          let lastId: QuizId = ids[0];
          practice = quizRunner({
            title,
            rounds: 10,
            pass: 0,
            finishLabel: 'Done',
            next: () => {
              lastId = pickId();
              return makeQuestion(lastId, Math.random, params.get(lastId));
            },
            onAnswer: (correct) => {
              update((x) => {
                const b = x.buckets[lastId] ?? 1;
                x.buckets[lastId] = correct ? Math.min(5, b + 1) : 1;
                x.practiced++;
              });
            },
            onFinish: () => draw(),
          });
          clear(content, h('button', { class: 'ghost-button', text: '← Practice', onclick: () => draw() }), practice.el);
        };

        if (!pool.length) {
          clear(
            content,
            h('h1', { class: 'screen-title', text: 'Practice' }),
            h('p', { class: 'muted', text: 'Ear games unlock as you finish lessons. Finish your first lesson and they appear here.' }),
          );
          return;
        }

        clear(
          content,
          h('h1', { class: 'screen-title', text: 'Practice' }),
          h('p', { class: 'muted', text: `Ten mixed questions from what you've learned, weighted toward what you miss. ${p.practiced} answered so far.` }),
          h('button', { class: 'primary-button big', text: 'Mixed practice', onclick: () => start(pool, 'Mixed practice') }),
          h('p', { class: 'tool-label', text: 'Or drill one skill' }),
          h(
            'div',
            { class: 'skill-grid' },
            ...pool.map((id) =>
              h(
                'button',
                { class: 'skill', onclick: () => start([id], QUIZ_NAMES[id]) },
                h('b', { text: QUIZ_NAMES[id] }),
                h(
                  'small',
                  { class: 'level', attrs: { 'aria-label': `Level ${p.buckets[id] ?? 1} of 5` } },
                  ...[1, 2, 3, 4, 5].map((n) => icon(n <= (p.buckets[id] ?? 1) ? 'dot' : 'ring', '0.8em')),
                ),
              ),
            ),
          ),
        );
      };

      draw();
    },
    dispose() {
      practice?.dispose();
    },
  };
}
