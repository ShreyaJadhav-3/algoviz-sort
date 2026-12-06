import type { AlgorithmMeta, CompareFn, SortGenerator } from './types';

function* bubbleSort<T>(a: T[], cmp: CompareFn<T>): SortGenerator<T> {
  const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      yield { type: 'compare', i: j, j: j + 1, line: 3 };
      if (cmp(a[j], a[j + 1]) > 0) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        swapped = true;
        yield { type: 'swap', i: j, j: j + 1, line: 4 };
      }
    }
    yield { type: 'sorted', indices: [n - i - 1], line: 5 };
    if (!swapped) {
      // Early exit: a full pass with no swaps means the rest is already sorted.
      const rest = Array.from({ length: n - i - 1 }, (_, k) => k);
      yield { type: 'sorted', indices: rest, line: 6 };
      return;
    }
  }
  if (n > 0) yield { type: 'sorted', indices: [0], line: 5 };
}

export const bubble: AlgorithmMeta = {
  id: 'bubble',
  name: 'Bubble Sort',
  summary:
    'Repeatedly walks the list, swapping adjacent items that are out of order, so the largest remaining item "bubbles" to the end on every pass. This version stops early when a pass makes no swaps.',
  complexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
  stable: true,
  inPlace: true,
  useCase: 'Teaching, and detecting whether data is already sorted in a single O(n) pass.',
  pseudocode: [
    'for i ← 0 to n − 2',
    '  swapped ← false',
    '  for j ← 0 to n − i − 2',
    '    if A[j] > A[j + 1]',
    '      swap(A[j], A[j + 1]); swapped ← true',
    '  mark A[n − i − 1] as sorted',
    '  if not swapped: stop (already sorted)',
  ],
  run: bubbleSort,
};
