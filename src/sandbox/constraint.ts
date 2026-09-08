export type Constraint = {
  bars: number;
  noteCount: number;
  mode: 'major' | 'minor';
  bpm: number;
  key: string;
  label: string;
};

const KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const BAR_OPTIONS = [4, 8];
const NOTE_COUNT_OPTIONS = [3, 4, 5];
const BPM_OPTIONS = [80, 92, 100, 112, 120];

/** Simple deterministic string hash so the same date always yields the same constraint. */
function hashDate(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function pick<T>(options: T[], seed: number, salt: number): T {
  return options[(seed + salt) % options.length];
}

/** Deterministic daily constraint, e.g. "4 bars · three notes only · minor · 92 BPM". */
export function constraintForDate(date: Date = new Date()): Constraint {
  const dateKey = date.toISOString().slice(0, 10); // YYYY-MM-DD
  const seed = hashDate(dateKey);

  const bars = pick(BAR_OPTIONS, seed, 1);
  const noteCount = pick(NOTE_COUNT_OPTIONS, seed, 2);
  const mode = pick(['major', 'minor'] as const, seed, 3);
  const bpm = pick(BPM_OPTIONS, seed, 4);
  const key = pick(KEYS, seed, 5);

  const label = `${bars} bars · ${noteCount} notes only · ${mode} · ${bpm} BPM`;
  return { bars, noteCount, mode, bpm, key, label };
}
