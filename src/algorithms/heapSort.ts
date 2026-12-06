import type { AlgorithmMeta, CompareFn, SortGenerator } from './types';

function* heapSort<T>(a: T[], cmp: CompareFn<T>): SortGenerator<T> {
  const n = a.length;

  function* siftDown(start: number, size: number): SortGenerator<T> {
    let i = start;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let largest = i;
      if (l < size) {
        yield { type: 'compare', i: l, j: largest, line: 5 };
        if (cmp(a[l], a[largest]) > 0) largest = l;
      }
      if (r < size) {
        yield { type: 'compare', i: r, j: largest, line: 5 };
        if (cmp(a[r], a[largest]) > 0) largest = r;
      }
      if (largest === i) return;
      [a[i], a[largest]] = [a[largest], a[i]];
      yield { type: 'swap', i, j: largest, line: 6 };
      i = largest;
    }
  }

  if (n > 1) yield { type: 'note', message: 'Build a max-heap', line: 0, range: [0, n - 1] };
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) yield* siftDown(i, n);

  for (let end = n - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    yield { type: 'swap', i: 0, j: end, line: 2 };
    yield { type: 'sorted', indices: [end], line: 2 };
    yield* siftDown(0, end);
  }
  if (n > 0) yield { type: 'sorted', indices: [0], line: 2 };
}

export const heap: AlgorithmMeta = {
  id: 'heap',
  name: 'Heap Sort',
  summary:
    'Turns the array into a max-heap (a tree where every parent is larger than its children), then repeatedly moves the root, the largest item, to the end and repairs the heap.',
  complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)' },
  stable: false,
  inPlace: true,
  useCase: 'Guaranteed O(n log n) with O(1) memory; heaps also power "top-k" queries like the 10 cheapest hotels.',
  pseudocode: [
    'for i ← ⌊n/2⌋ − 1 down to 0: siftDown(i, n)',
    'for end ← n − 1 down to 1',
    '  swap(A[0], A[end]); mark A[end] sorted',
    '  siftDown(0, end)',
    'siftDown(i, size):',
    '  largest ← max of A[i], A[2i+1], A[2i+2]',
    '  if largest ≠ i: swap(A[i], A[largest]); repeat',
  ],
  run: heapSort,
};
