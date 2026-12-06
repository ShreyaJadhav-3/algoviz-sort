import type { AlgorithmMeta, CompareFn, SortEvent } from '../algorithms/types';

export interface SortStats {
  comparisons: number;
  swaps: number;
  /** Individual array slot writes (a swap = 2 writes). */
  writes: number;
  /** Total events yielded, i.e. animation frames. */
  steps: number;
}

export interface RunResult<T> {
  output: T[];
  stats: SortStats;
  /** Wall-clock time to run the algorithm (no rendering), in ms. */
  timeMs: number;
  events?: SortEvent<T>[];
}

export const emptyStats = (): SortStats => ({ comparisons: 0, swaps: 0, writes: 0, steps: 0 });

export function countEvent<T>(stats: SortStats, e: SortEvent<T>): void {
  stats.steps++;
  if (e.type === 'compare') stats.comparisons++;
  else if (e.type === 'swap') {
    stats.swaps++;
    stats.writes += 2;
  } else if (e.type === 'overwrite') stats.writes++;
}

/**
 * Runs an algorithm to completion on a copy of `input`.
 * With `record: true` every event is kept (for animation); otherwise events are
 * only counted, which keeps memory flat for large benchmark inputs.
 */
export function runSort<T>(
  algorithm: AlgorithmMeta,
  input: readonly T[],
  compare: CompareFn<T>,
  { record = false }: { record?: boolean } = {},
): RunResult<T> {
  const arr = input.slice();
  const stats = emptyStats();
  const events: SortEvent<T>[] | undefined = record ? [] : undefined;

  const start = performance.now();
  for (const e of algorithm.run(arr, compare)) {
    countEvent(stats, e);
    if (events) events.push(e);
  }
  const timeMs = performance.now() - start;

  return { output: arr, stats, timeMs, events };
}

export function isSortedBy<T>(arr: readonly T[], compare: CompareFn<T>): boolean {
  for (let i = 1; i < arr.length; i++) if (compare(arr[i - 1], arr[i]) > 0) return false;
  return true;
}
