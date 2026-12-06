import { createRng, shuffle, type Rng } from './random';
import type { CompareFn } from '../algorithms/types';

/**
 * Input distributions. Real data is rarely uniformly random, and the "best"
 * algorithm depends heavily on how the input is already ordered.
 */
export type InputPattern = 'random' | 'nearlySorted' | 'reversed' | 'sorted' | 'fewUnique';

export const PATTERNS: { id: InputPattern; label: string; hint: string }[] = [
  { id: 'random', label: 'Random', hint: 'Uniformly shuffled' },
  { id: 'nearlySorted', label: 'Nearly sorted', hint: '~5% of items slightly out of place' },
  { id: 'reversed', label: 'Reversed', hint: 'Sorted in the opposite direction' },
  { id: 'sorted', label: 'Already sorted', hint: 'Best case for adaptive sorts' },
  { id: 'fewUnique', label: 'Few unique', hint: 'Only 5 distinct values (numbers only)' },
];

/** Re-orders existing items to follow a pattern relative to `cmp`. */
export function arrange<T>(items: T[], pattern: InputPattern, cmp: CompareFn<T>, rng: Rng): T[] {
  const sorted = items.slice().sort(cmp);
  switch (pattern) {
    case 'sorted':
      return sorted;
    case 'reversed':
      return sorted.reverse();
    case 'nearlySorted': {
      const n = sorted.length;
      const swaps = Math.max(1, Math.ceil(n * 0.05));
      for (let s = 0; s < swaps && n > 1; s++) {
        const i = Math.floor(rng() * n);
        const j = Math.min(n - 1, i + 1 + Math.floor(rng() * 4));
        [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
      }
      return sorted;
    }
    case 'random':
    case 'fewUnique':
    default:
      return shuffle(items, rng);
  }
}

/** Numeric datasets for the benchmark lab. */
export function generateNumbers(n: number, pattern: InputPattern, seed: number): number[] {
  const rng = createRng(seed);
  const values =
    pattern === 'fewUnique'
      ? Array.from({ length: n }, () => 1 + Math.floor(rng() * 5))
      : Array.from({ length: n }, () => Math.floor(rng() * n * 10));
  return arrange(values, pattern, (a, b) => a - b, rng);
}
