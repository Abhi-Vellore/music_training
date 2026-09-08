import { relativeKey, type Mode } from '../theory/scales';
import type { Sketch } from '../storage/types';

export type Mutation = {
  name: string;
  apply: (sketch: Sketch) => Sketch;
};

function transpose(melody: (number | null)[], amount: number): (number | null)[] {
  return melody.map((degree) => (degree === null ? null : degree + amount));
}

export const mutations: Mutation[] = [
  {
    name: 'transpose +1 scale degree',
    apply: (s) => ({ ...s, melody: transpose(s.melody, 1) }),
  },
  {
    name: 'transpose -1 scale degree',
    apply: (s) => ({ ...s, melody: transpose(s.melody, -1) }),
  },
  {
    name: 'invert melody',
    apply: (s) => {
      const sounded = s.melody.filter((d): d is number => d !== null);
      if (sounded.length === 0) return s;
      const axis = sounded[0];
      return { ...s, melody: s.melody.map((d) => (d === null ? null : axis - (d - axis))) };
    },
  },
  {
    name: 'rotate pattern',
    apply: (s) => {
      const n = s.melody.length;
      const shift = Math.max(1, Math.floor(n / 4));
      const rotated = s.melody.map((_, i) => s.melody[(i - shift + n) % n]);
      return { ...s, melody: rotated };
    },
  },
  {
    name: 'swap chord for relative minor/major',
    apply: (s) => {
      const { key, mode } = relativeKey(s.key, s.mode as Mode);
      return { ...s, key, mode };
    },
  },
  {
    name: 'halve note density',
    apply: (s) => ({ ...s, melody: s.melody.map((d, i) => (i % 2 === 0 ? d : null)) }),
  },
  {
    name: 'double note density',
    apply: (s) => {
      // Echo each note onto the next free step, so the count roughly doubles
      // instead of flooding every empty slot in the bar.
      const melody = [...s.melody];
      s.melody.forEach((degree, index) => {
        if (degree === null) return;
        const next = index + 1;
        if (next < melody.length && s.melody[next] === null) melody[next] = degree;
      });
      return { ...s, melody };
    },
  },
];

export function applyMutation(sketch: Sketch, mutationName: string): Sketch {
  const mutation = mutations.find((m) => m.name === mutationName);
  if (!mutation) throw new Error(`Unknown mutation: ${mutationName}`);
  return mutation.apply(sketch);
}
