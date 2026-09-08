import type { DrillCard } from '../storage/types';
import type { Drill } from './engine';
import { parseCardId } from './engine';
import { phraseDrill } from './phrase';
import { intervalDrill } from './interval';
import { functionDrill } from './function';
import { fretboardDrill } from './fretboard';

export function buildDrill(card: DrillCard): Drill {
  const { type, level } = parseCardId(card.id);
  switch (type) {
    case 'phrase':
      return phraseDrill(card.id, level);
    case 'interval':
      return intervalDrill(card.id, level);
    case 'function':
      return functionDrill(card.id, level);
    case 'fretboard':
      return fretboardDrill(card.id, level);
  }
}

export { phraseDrill, intervalDrill, functionDrill, fretboardDrill };
