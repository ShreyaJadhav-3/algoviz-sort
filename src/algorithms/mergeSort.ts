import type { AlgorithmMeta, CompareFn, SortGenerator } from './types';

function* mergeSort<T>(a: T[], cmp: CompareFn<T>): SortGenerator<T> {
  const n = a.length;
  if (n === 0) return;

  function* sort(lo: number, hi: number): SortGenerator<T> {
    if (lo >= hi) return;
    const mid = lo + Math.floor((hi - lo) / 2);
    yield { type: 'note', message: `Split [${lo}..${hi}] at ${mid}`, line: 2, range: [lo, hi] };
    yield* sort(lo, mid);
    yield* sort(mid + 1, hi);
    yield* merge(lo, mid, hi);
  }

  function* merge(lo: number, mid: number, hi: number): SortGenerator<T> {
    const isFinal = lo === 0 && hi === n - 1;
    const L = a.slice(lo, mid + 1);
    const R = a.slice(mid + 1, hi + 1);
    yield { type: 'note', message: `Merge [${lo}..${mid}] with [${mid + 1}..${hi}]`, line: 4, range: [lo, hi] };
    let i = 0;
    let j = 0;
    let k = lo;

    const write = function* (value: T, line: number): SortGenerator<T> {
      a[k] = value;
      yield { type: 'overwrite', index: k, value, line };
      if (isFinal) yield { type: 'sorted', indices: [k], line };
      k++;
    };

    while (i < L.length && j < R.length) {
      // L[i] lives in the temp buffer; R[j] is still at mid + 1 + j.
      yield { type: 'compare', i: k, j: mid + 1 + j, line: 5 };
      if (cmp(L[i], R[j]) <= 0) yield* write(L[i++], 6);
      else yield* write(R[j++], 6);
    }
    while (i < L.length) yield* write(L[i++], 7);
    while (j < R.length) yield* write(R[j++], 7);
  }

  if (n === 1) {
    yield { type: 'sorted', indices: [0], line: 1 };
    return;
  }
  yield* sort(0, n - 1);
}

export const merge: AlgorithmMeta = {
  id: 'merge',
  name: 'Merge Sort',
  summary:
    'Divide and conquer: split the list in half, sort each half, then merge the two sorted halves. Always O(n log n), and stable, at the cost of O(n) extra memory.',
  complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' },
  stable: true,
  inPlace: false,
  useCase: 'Multi-key sorts that need stability (price, then rating), linked lists and external sorting of huge files.',
  pseudocode: [
    'mergeSort(A, lo, hi)',
    '  if lo ≥ hi: return',
    '  mid ← ⌊(lo + hi) / 2⌋',
    '  mergeSort(A, lo, mid); mergeSort(A, mid + 1, hi)',
    '  L ← A[lo..mid]; R ← A[mid+1..hi]',
    '  while L and R are non-empty',
    '    A[k++] ← L[i] ≤ R[j] ? L[i++] : R[j++]',
    '  copy what remains of L or R into A',
  ],
  run: mergeSort,
};
