import { describe, expect, it } from 'vitest';
import { ALGORITHM_LIST, ALGORITHMS } from '../algorithms';
import { generateNumbers, PATTERNS } from '../engine/patterns';
import { isSortedBy, runSort } from '../engine/runner';
import { SortTimeline } from '../engine/timeline';
import { generateMockHotels } from '../data/mockHotels';
import { getCompareFunction } from '../utils/compare';

const num = (a: number, b: number) => a - b;
const SIZES = [0, 1, 2, 3, 10, 64, 257];

describe.each(ALGORITHM_LIST)('$name', (algorithm) => {
  it.each(PATTERNS.map((p) => p.id))('sorts %s input of every size', (pattern) => {
    for (const n of SIZES) {
      const input = generateNumbers(n, pattern, n + 7);
      const { output } = runSort(algorithm, input, num);
      expect(output).toEqual(input.slice().sort(num));
    }
  });

  it('does not mutate its input', () => {
    const input = generateNumbers(50, 'random', 1);
    const copy = input.slice();
    runSort(algorithm, input, num);
    expect(input).toEqual(copy);
  });

  it('sorts hotels by every field and direction', () => {
    const hotels = generateMockHotels(60, 3);
    for (const field of ['price', 'rating', 'name'] as const) {
      for (const dir of ['asc', 'desc'] as const) {
        const cmp = getCompareFunction(field, dir);
        expect(isSortedBy(runSort(algorithm, hotels, cmp).output, cmp)).toBe(true);
      }
    }
  });

  it(algorithm.stable ? 'is stable' : 'is declared unstable', () => {
    // 200 records with only 4 distinct keys: an unstable sort will reorder ties.
    const records = generateNumbers(200, 'random', 9).map((v, i) => ({ key: v % 4, order: i }));
    const { output } = runSort(algorithm, records, (a, b) => a.key - b.key);
    const stable = output.every(
      (r, i) => i === 0 || output[i - 1].key !== r.key || output[i - 1].order < r.order,
    );
    if (algorithm.stable) expect(stable).toBe(true);
    else expect(stable).toBe(false);
  });

  it('replays to the same result through the timeline, from any frame', () => {
    const input = generateNumbers(300, 'random', 5);
    const { output, events, stats } = runSort(algorithm, input, num, { record: true });
    const timeline = new SortTimeline(input, events!, String);

    const last = timeline.frameAt(timeline.length - 1);
    expect(last.array).toEqual(output);
    expect(last.sorted.every(Boolean)).toBe(true);
    expect(last.stats).toEqual(stats);

    // Seeking (keyframe + replay) must equal sequential playback.
    for (const k of [0, 1, 255, 256, 257, 1000, Math.floor(timeline.length / 2)]) {
      if (k >= timeline.length) continue;
      const seq = runSort(algorithm, input, num, { record: true });
      const arr = input.slice();
      for (const e of seq.events!.slice(0, k)) {
        if (e.type === 'swap') [arr[e.i], arr[e.j]] = [arr[e.j], arr[e.i]];
        if (e.type === 'overwrite') arr[e.index] = e.value;
      }
      expect(timeline.frameAt(k).array).toEqual(arr);
    }
  });
});

describe('algorithm-specific properties', () => {
  it('bubble sort exits after one pass on sorted input (best case O(n))', () => {
    const input = generateNumbers(500, 'sorted', 1);
    expect(runSort(ALGORITHMS.bubble, input, num).stats.comparisons).toBe(499);
  });

  it('insertion sort is linear on sorted input', () => {
    const input = generateNumbers(500, 'sorted', 1);
    expect(runSort(ALGORITHMS.insertion, input, num).stats.comparisons).toBe(499);
  });

  it('selection sort makes at most n − 1 swaps', () => {
    const input = generateNumbers(500, 'random', 2);
    expect(runSort(ALGORITHMS.selection, input, num).stats.swaps).toBeLessThanOrEqual(499);
  });

  it('quick sort with a last-element pivot is quadratic on sorted input', () => {
    const input = Array.from({ length: 400 }, (_, i) => i);
    // n(n−1)/2 comparisons: every partition peels off a single element.
    expect(runSort(ALGORITHMS.quick, input, num).stats.comparisons).toBe((400 * 399) / 2);
  });

  it('merge sort never exceeds n⌈log2 n⌉ comparisons', () => {
    const n = 1024;
    const input = generateNumbers(n, 'random', 4);
    expect(runSort(ALGORITHMS.merge, input, num).stats.comparisons).toBeLessThanOrEqual(n * Math.log2(n));
  });

  it('datasets are reproducible from a seed', () => {
    expect(generateMockHotels(20, 77)).toEqual(generateMockHotels(20, 77));
    expect(generateNumbers(50, 'random', 3)).toEqual(generateNumbers(50, 'random', 3));
  });
});
