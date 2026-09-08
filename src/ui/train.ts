import type { Navigator, Screen } from './shell';
import { el } from './shell';
import { sandboxScreen } from './sandbox';
import { drillsScreen } from './drills-screen';
import { reviewScreen } from './review';
import { constraintForDate } from '../sandbox/constraint';

/** Three choices, all of them work. Still no settings screen. */
export function trainScreen(): Screen {
  return {
    render(root: HTMLElement, nav: Navigator) {
      const heading = el('h1', 'screen-title', 'Train');
      const constraint = el('p', 'constraint', constraintForDate().label);

      const sketch = el('button', 'mode-button', 'Sketch');
      const drills = el('button', 'mode-button', 'Drills');
      const review = el('button', 'mode-button', 'Review');
      const back = el('button', 'ghost-button', 'Back');

      sketch.addEventListener('click', () => nav.go(sandboxScreen()));
      drills.addEventListener('click', () => nav.go(drillsScreen()));
      review.addEventListener('click', () => nav.go(reviewScreen()));
      back.addEventListener('click', () => nav.back());

      root.append(heading, constraint, sketch, drills, review, back);
    },
  };
}
