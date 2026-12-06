import type { AlgorithmMeta, CompareFn, SortGenerator } from './types';

function* selectionSort<T>(a: T[], cmp: CompareFn<T>): SortGenerator<T> {
  const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    yield { type: 'pivot', index: min, line: 1 };
    for (let j = i + 1; j < n; j++) {
      yield { type: 'compare', i: j, j: min, line: 3 };
      if (cmp(a[j], a[min]) < 0) {
        min = j;
        yield { type: 'pivot', index: min, line: 4 };
      }
    }
    if (min !== i) {
      [a[i], a[min]] = [a[min], a[i]];
      yield { type: 'swap', i, j: min, line: 5 };
    }
    yield { type: 'sorted', indices: [i], line: 6 };
  }
  if (n > 0) yield { type: 'sorted', indices: [n - 1], line: 6 };
}

export const selection: AlgorithmMeta = {
  id: 'selection',
  name: 'Selection Sort',
  summary:
    'Finds the smallest remaining item and moves it to the front, one position at a time. It always does about n²/2 comparisons, but never more than n − 1 swaps.',
  complexity: { best: 'O(n²)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
  stable: false,
  inPlace: true,
  useCase: 'When writes are expensive (e.g. flash memory): it performs the fewest swaps of the simple sorts.',
  pseudocode: [
    'for i ← 0 to n − 2',
    '  min ← i',
    '  for j ← i + 1 to n − 1',
    '    if A[j] < A[min]',
    '      min ← j',
    '  swap(A[i], A[min])',
    '  mark A[i] as sorted',
  ],
  run: selectionSort,
};
