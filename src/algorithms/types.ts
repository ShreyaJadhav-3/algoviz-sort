/**
 * Core types for the sorting engine.
 *
 * Every algorithm is written once, as a generator that sorts an array in place
 * and *yields an event* for each primitive operation it performs (compare,
 * swap, overwrite, ...). The same generator then powers three consumers:
 *
 *  - the animated visualizer (events are replayed into frames),
 *  - the benchmark lab (events are only counted, never stored),
 *  - the unit tests (the final array is checked against Array.prototype.sort).
 *
 * This keeps a single source of truth for each algorithm: what you see animated
 * is exactly the code that is measured and tested.
 */

export type AlgorithmId =
  | 'bubble'
  | 'selection'
  | 'insertion'
  | 'merge'
  | 'quick'
  | 'heap';

/** Returns < 0 if a should come before b, > 0 if after, 0 if equal. */
export type CompareFn<T> = (a: T, b: T) => number;

export type SortEvent<T> =
  /** Two indices are being compared. */
  | { type: 'compare'; i: number; j: number; line: number }
  /** Values at i and j are exchanged (counts as 2 array writes). */
  | { type: 'swap'; i: number; j: number; line: number }
  /** A single slot is written with a value (merge / insertion shifting). */
  | { type: 'overwrite'; index: number; value: T; line: number }
  /** An index is chosen as pivot (quick sort). */
  | { type: 'pivot'; index: number; line: number }
  /** Indices are now in their final sorted position. */
  | { type: 'sorted'; indices: number[]; line: number }
  /** A pure narration step (e.g. "split [0..7]"), no array change. */
  | { type: 'note'; message: string; line: number; range?: [number, number] };

export type SortGenerator<T> = Generator<SortEvent<T>, void, unknown>;

export interface Complexity {
  best: string;
  average: string;
  worst: string;
  space: string;
}

export interface AlgorithmMeta {
  id: AlgorithmId;
  name: string;
  /** One-paragraph explanation shown in the UI. */
  summary: string;
  complexity: Complexity;
  stable: boolean;
  inPlace: boolean;
  /** When this algorithm is a sensible choice in a real product. */
  useCase: string;
  /** Pseudocode lines; SortEvent.line indexes into this array. */
  pseudocode: string[];
  /** Sorts `arr` in place, yielding an event for every primitive step. */
  run: <T>(arr: T[], compare: CompareFn<T>) => SortGenerator<T>;
}
