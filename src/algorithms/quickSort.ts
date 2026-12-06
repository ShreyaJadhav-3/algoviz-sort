import type { AlgorithmMeta, CompareFn, SortGenerator } from './types';

/**
 * Lomuto-partition quick sort, written iteratively with an explicit stack.
 * (A recursive generator would pay O(depth) per yielded event because every
 * `yield*` level is resumed; on sorted input the depth reaches n.)
 */
function* quickSort<T>(a: T[], cmp: CompareFn<T>): SortGenerator<T> {
  const stack: Array<[number, number]> = [[0, a.length - 1]];

  while (stack.length > 0) {
    const [lo, hi] = stack.pop()!;
    if (lo > hi) continue;
    if (lo === hi) {
      yield { type: 'sorted', indices: [lo], line: 0 };
      continue;
    }

    yield { type: 'note', message: `Partition [${lo}..${hi}]`, line: 0, range: [lo, hi] };
    yield { type: 'pivot', index: hi, line: 1 };
    let i = lo - 1;
    for (let j = lo; j < hi; j++) {
      yield { type: 'compare', i: j, j: hi, line: 4 };
      if (cmp(a[j], a[hi]) < 0) {
        i++;
        if (i !== j) {
          [a[i], a[j]] = [a[j], a[i]];
          yield { type: 'swap', i, j, line: 5 };
        }
      }
    }
    const p = i + 1;
    if (p !== hi) {
      [a[p], a[hi]] = [a[hi], a[p]];
      yield { type: 'swap', i: p, j: hi, line: 6 };
    }
    yield { type: 'sorted', indices: [p], line: 6 };

    // Push right first so the left side is processed first (like recursion).
    stack.push([p + 1, hi]);
    stack.push([lo, p - 1]);
  }
}

export const quick: AlgorithmMeta = {
  id: 'quick',
  name: 'Quick Sort',
  summary:
    'Picks a pivot (here: the last element), moves everything smaller to its left, and repeats on both sides. Fastest in practice on random data, but a fixed pivot degrades to O(n²) on already-sorted input. Try it in the Benchmark Lab.',
  complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)' },
  stable: false,
  inPlace: true,
  useCase: 'General in-memory sorting. With a smarter pivot it is the core of introsort (C++ std::sort).',
  pseudocode: [
    'partition(A, lo, hi)',
    '  pivot ← A[hi]',
    '  i ← lo − 1',
    '  for j ← lo to hi − 1',
    '    if A[j] < pivot',
    '      i ← i + 1; swap(A[i], A[j])',
    '  swap(A[i + 1], A[hi])  // pivot is final',
    '  recurse on [lo..p−1] and [p+1..hi]',
  ],
  run: quickSort,
};
