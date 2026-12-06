import type { AlgorithmId } from '../algorithms/types';
import type { InputPattern } from '../engine/patterns';

export interface BenchmarkRequest {
  type: 'run';
  algorithms: AlgorithmId[];
  sizes: number[];
  pattern: InputPattern;
  seed: number;
}

export interface BenchmarkCell {
  algorithm: AlgorithmId | 'native';
  n: number;
  comparisons: number;
  swaps: number;
  writes: number;
  timeMs: number;
}

export type BenchmarkMessage =
  | { type: 'cell'; cell: BenchmarkCell; progress: number }
  | { type: 'done' }
  | { type: 'error'; message: string };
