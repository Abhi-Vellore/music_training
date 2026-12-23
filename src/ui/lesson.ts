import { h, clear, icon } from './dom';
import type { Navigator, Screen } from './shell';
import { ALL_LESSONS, findLesson } from '../learn/curriculum';
import { makeQuestion } from '../learn/quizzes';
import { lessonMinutes } from '../learn/estimate';
import type { Step } from '../learn/types';
import { loadProgress, markComplete, markStep } from '../storage/progress';
import { E2E, composeStep, conceptStep, jamStep, quizRunner, type StepHandle } from './steps';
import { stop } from '../audio/engine';

const STEP_KIND: Record<Step['kind'], string> = { concept: 'Learn', quiz: 'Ear', compose: 'Write', jam: 'Play' };

export function lessonScreen(lessonId: string): Screen {
  let current: StepHandle | null = null;

  return {
    render(root: HTMLElement, nav: Navigator) {
      const entry = findLesson(lessonId);
      if (!entry) {
        nav.back();
        return;
      }
      const { lesson, unit } = entry;
      const progress = loadProgress();
      const done = progress.completed.includes(lesson.id);
      let index = done ? 0 : Math.min(progress.step[lesson.id] ?? 0, lesson.steps.length - 1);

      const dots = h('div', { class: 'step-dots' });
      const body = h('div', { class: 'lesson-body' });
      const header = h(
        'header',
        { class: 'lesson-head' },
        h('button', { class: 'icon-button', attrs: { 'aria-label': 'Close lesson' }, onclick: () => nav.back() }, icon('close')),
        h('div', { class: 'lesson-title' }, h('small', { text: unit.title }), h('b', { text: lesson.title })),
      );
      root.append(header, dots, body);

      const drawDots = () =>
        clear(
          dots,
          ...lesson.steps.map((s, i) =>
            h('button', {
              class: `dot${i < index ? ' done' : ''}${i === index ? ' here' : ''}`,
              text: STEP_KIND[s.kind],
              attrs: { 'aria-label': `Step ${i + 1}: ${STEP_KIND[s.kind]}` },
              disabled: i > Math.max(index, loadProgress().step[lesson.id] ?? 0) && !done,
              onclick: () => {
                index = i;
                mount();
              },
            }),
          ),
        );

      const next = () => {
        index++;
        markStep(lesson.id, index);
        if (index >= lesson.steps.length) finish();
        else mount();
      };

      const mount = () => {
        current?.dispose();
        stop();
        drawDots();
        const step = lesson.steps[index];
        current =
          step.kind === 'concept'
            ? conceptStep(step, next)
            : step.kind === 'quiz'
              ? quizRunner({
                  title: step.title,
                  rounds: step.rounds,
                  pass: step.pass,
                  next: () => makeQuestion(step.quiz, Math.random, step.params),
                  onFinish: next,
                })
              : step.kind === 'compose'
                ? composeStep(step, next)
                : jamStep(step, next);
        clear(body, current.el);
        if (E2E) (window as unknown as { __e2eNext?: () => void }).__e2eNext = next;
        window.scrollTo(0, 0);
      };

      const finish = () => {
        current?.dispose();
        current = null;
        markComplete(lesson.id);
        drawDots();
        const following = ALL_LESSONS[entry.index + 1];
        clear(
          body,
          h(
            'div',
            { class: 'step finish' },
            h('p', { class: 'big-check' }, icon('check')),
            h('h2', { text: 'Lesson complete' }),
            h('p', { text: lesson.summary }),
            following
              ? h(
                  'button',
                  {
                    class: 'primary-button big',
                    onclick: () => {
                      nav.back();
                      nav.go(lessonScreen(following.lesson.id));
                    },
                  },
                  `Next: ${following.lesson.title}`,
                  h('small', { text: ` · ~${Math.round(lessonMinutes(following.lesson))} min` }),
                )
              : h('p', { text: 'That was the last lesson. Head to Studio and write something of your own.' }),
            h('button', { class: 'ghost-button', text: 'Back to lessons', onclick: () => nav.back() }),
          ),
        );
      };

      mount();
    },
    dispose() {
      current?.dispose();
      stop();
    },
  };
}
