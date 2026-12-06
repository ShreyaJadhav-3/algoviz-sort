import type { AlgorithmMeta, CompareFn, SortGenerator } from './types';

function* insertionSort<T>(a: T[], cmp: CompareFn<T>): SortGenerator<T> {
  const n = a.length;
  for (let i = 1; i < n; i++) {
    const key = a[i];
    let j = i - 1;
    yield { type: 'pivot', index: i, line: 1 };
    while (j >= 0) {
      yield { type: 'compare', i: j, j: j + 1, line: 2 };
      if (cmp(a[j], key) <= 0) break;
      a[j + 1] = a[j];
      yield { type: 'overwrite', index: j + 1, value: a[j], line: 3 };
      j--;
    }
    if (j + 1 !== i) {
      a[j + 1] = key;
      yield { type: 'overwrite', index: j + 1, value: key, line: 5 };
    }
  }
  if (n > 0) yield { type: 'sorted', indices: Array.from({ length: n }, (_, k) => k), line: 5 };
}

export const insertion: AlgorithmMeta = {
  id: 'insertion',
  name: 'Insertion Sort',
  summary:
    'Builds the sorted list one item at a time: takes the next item (the key) and shifts larger items right until the key fits. Very fast when the data is already almost sorted.',
  complexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
  stable: true,
  inPlace: true,
  useCase: 'Small or nearly-sorted inputs. TimSort and introsort switch to it for short runs.',
  pseudocode: [
    'for i ← 1 to n − 1',
    '  key ← A[i]; j ← i − 1',
    '  while j ≥ 0 and A[j] > key',
    '    A[j + 1] ← A[j]   // shift right',
    '    j ← j − 1',
    '  A[j + 1] ← key',
  ],
  run: insertionSort,
};
