/// <reference lib="webworker" />
/**
 * Runs benchmarks off the main thread so the UI stays responsive while a
 * 4 000-item bubble sort grinds through ~16 million operations.
 */
import { ALGORITHMS } from '../algorithms';
import { generateNumbers } from '../engine/patterns';
import { isSortedBy, runSort } from '../engine/runner';
import type { BenchmarkMessage, BenchmarkRequest } from './benchmarkProtocol';

const post = (m: BenchmarkMessage) => (self as DedicatedWorkerGlobalScope).postMessage(m);
const num = (a: number, b: number) => a - b;

self.onmessage = (e: MessageEvent<BenchmarkRequest>) => {
  const { algorithms, sizes, pattern, seed } = e.data;
  const total = sizes.length * (algorithms.length + 1);
  let done = 0;
  try {
    for (const n of sizes) {
      const input = generateNumbers(n, pattern, seed + n);

      for (const id of algorithms) {
        // Take the best of up to 3 runs for small inputs to reduce timer noise.
        let best = runSort(ALGORITHMS[id], input, num);
        if (!isSortedBy(best.output, num)) throw new Error(`${id} produced unsorted output`);
        for (let r = 1; r < 3 && best.timeMs < 50; r++) {
          const again = runSort(ALGORITHMS[id], input, num);
          if (again.timeMs < best.timeMs) best = again;
        }
        post({ type: 'cell', cell: { algorithm: id, n, ...best.stats, timeMs: best.timeMs }, progress: ++done / total });
      }

      // Reference: the engine's built-in sort (TimSort in V8), timing only.
      let nativeMs = Infinity;
      for (let r = 0; r < 3; r++) {
        const copy = input.slice();
        const t = performance.now();
        copy.sort(num);
        nativeMs = Math.min(nativeMs, performance.now() - t);
      }
      post({
        type: 'cell',
        cell: { algorithm: 'native', n, comparisons: 0, swaps: 0, writes: 0, timeMs: nativeMs },
        progress: ++done / total,
      });
    }
    post({ type: 'done' });
  } catch (err) {
    post({ type: 'error', message: err instanceof Error ? err.message : String(err) });
  }
};
