import { bubble } from './bubbleSort';
import { selection } from './selectionSort';
import { insertion } from './insertionSort';
import { merge } from './mergeSort';
import { quick } from './quickSort';
import { heap } from './heapSort';
import type { AlgorithmId, AlgorithmMeta } from './types';

export * from './types';

/** Registry: adding an algorithm = one file + one line here. */
export const ALGORITHMS: Record<AlgorithmId, AlgorithmMeta> = {
  bubble,
  selection,
  insertion,
  merge,
  quick,
  heap,
};

export const ALGORITHM_LIST: AlgorithmMeta[] = [bubble, selection, insertion, merge, quick, heap];

export const isQuadratic = (id: AlgorithmId) =>
  id === 'bubble' || id === 'selection' || id === 'insertion';
