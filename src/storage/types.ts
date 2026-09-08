export type Sketch = {
  id: string;
  createdAt: number;
  constraint: string; // "4 bars · three notes · minor · 92bpm"
  key: string; // "A"
  mode: 'major' | 'minor';
  bpm: number;
  chords: number[]; // scale degrees, one per bar
  melody: (number | null)[]; // 16 steps, scale degrees
  reviewed: boolean;
};

export type DrillType = 'phrase' | 'interval' | 'function' | 'fretboard';

export type DrillCard = {
  id: string;
  type: DrillType;
  bucket: 1 | 2 | 3 | 4 | 5;
  dueAtSession: number;
};
