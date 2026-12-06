import type { SortEvent } from '../algorithms/types';
import { countEvent, emptyStats, type SortStats } from './runner';

export type HighlightKind = 'compare' | 'swap' | 'write';

export interface Frame<T> {
  index: number;
  array: T[];
  sorted: boolean[];
  highlight: { kind: HighlightKind; indices: number[] } | null;
  pivot: number | null;
  range: [number, number] | null;
  line: number;
  message: string;
  stats: SortStats;
}

interface State<T> {
  array: T[];
  sorted: boolean[];
  pivot: number | null;
  range: [number, number] | null;
  stats: SortStats;
}

const cloneState = <T>(s: State<T>): State<T> => ({
  array: s.array.slice(),
  sorted: s.sorted.slice(),
  pivot: s.pivot,
  range: s.range ? [s.range[0], s.range[1]] : null,
  stats: { ...s.stats },
});

function apply<T>(s: State<T>, e: SortEvent<T>): void {
  countEvent(s.stats, e);
  switch (e.type) {
    case 'swap': {
      [s.array[e.i], s.array[e.j]] = [s.array[e.j], s.array[e.i]];
      // The pivot/key marker follows its value.
      if (s.pivot === e.i) s.pivot = e.j;
      else if (s.pivot === e.j) s.pivot = e.i;
      break;
    }
    case 'overwrite':
      s.array[e.index] = e.value;
      break;
    case 'pivot':
      s.pivot = e.index;
      break;
    case 'sorted':
      for (const i of e.indices) s.sorted[i] = true;
      if (s.pivot !== null && e.indices.includes(s.pivot)) s.pivot = null;
      break;
    case 'note':
      if (e.range) s.range = e.range;
      break;
    case 'compare':
      break;
  }
}

/**
 * A seekable recording of a sort, built like a video stream: the event log is
 * the "delta frames" and a full snapshot ("keyframe") is stored every
 * KEYFRAME_INTERVAL events. Any frame can be rebuilt by restoring the nearest
 * keyframe and replaying at most KEYFRAME_INTERVAL − 1 events, so stepping
 * backwards or scrubbing costs O(n + interval) instead of storing a full copy
 * of the array for every one of the (possibly tens of thousands of) steps.
 */
export class SortTimeline<T> {
  static readonly KEYFRAME_INTERVAL = 256;
  private readonly keyframes: State<T>[] = [];
  readonly events: SortEvent<T>[];
  private readonly describe: (value: T) => string;

  constructor(initial: readonly T[], events: SortEvent<T>[], describe: (value: T) => string) {
    this.events = events;
    this.describe = describe;
    const state: State<T> = {
      array: initial.slice(),
      sorted: initial.map(() => false),
      pivot: null,
      range: null,
      stats: emptyStats(),
    };
    for (let k = 0; k <= events.length; k++) {
      if (k % SortTimeline.KEYFRAME_INTERVAL === 0) this.keyframes.push(cloneState(state));
      if (k < events.length) apply(state, events[k]);
    }
  }

  /** Number of frames: the initial state plus one per event. */
  get length(): number {
    return this.events.length + 1;
  }

  frameAt(index: number): Frame<T> {
    const k = Math.max(0, Math.min(index, this.events.length));
    const kf = Math.floor(k / SortTimeline.KEYFRAME_INTERVAL);
    const state = cloneState(this.keyframes[kf]);
    for (let e = kf * SortTimeline.KEYFRAME_INTERVAL; e < k; e++) apply(state, this.events[e]);

    const last = k > 0 ? this.events[k - 1] : null;
    return {
      index: k,
      array: state.array,
      sorted: state.sorted,
      pivot: state.pivot,
      range: last && this.isDone(k) ? null : state.range,
      highlight: last ? this.highlightOf(last) : null,
      line: last ? last.line : -1,
      message: last ? this.messageOf(last, state.array) : 'Ready. Press play or step forward.',
      stats: state.stats,
    };
  }

  private isDone(k: number) {
    return k === this.events.length;
  }

  private highlightOf(e: SortEvent<T>): Frame<T>['highlight'] {
    if (e.type === 'compare') return { kind: 'compare', indices: [e.i, e.j] };
    if (e.type === 'swap') return { kind: 'swap', indices: [e.i, e.j] };
    if (e.type === 'overwrite') return { kind: 'write', indices: [e.index] };
    return null;
  }

  private messageOf(e: SortEvent<T>, arr: T[]): string {
    const d = (i: number) => `A[${i}] (${this.describe(arr[i])})`;
    switch (e.type) {
      case 'compare':
        return `Compare ${d(e.i)} with ${d(e.j)}`;
      case 'swap':
        return `Swap → ${d(e.i)} ↔ ${d(e.j)}`;
      case 'overwrite':
        return `Write ${this.describe(e.value)} into A[${e.index}]`;
      case 'pivot':
        return `Pivot / key is ${d(e.index)}`;
      case 'sorted':
        return e.indices.length === 1
          ? `A[${e.indices[0]}] is in its final position`
          : `${e.indices.length} items are in their final position`;
      case 'note':
        return e.message;
    }
  }
}
