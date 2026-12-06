import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALGORITHM_LIST, ALGORITHMS, type AlgorithmId } from '../algorithms';
import { PATTERNS, type InputPattern } from '../engine/patterns';
import type { BenchmarkCell, BenchmarkMessage, BenchmarkRequest } from '../workers/benchmarkProtocol';
import LineChart, { type Series } from './LineChart';
import styles from './BenchmarkLab.module.css';

type Metric = 'comparisons' | 'writes' | 'timeMs';

const METRICS: { id: Metric; label: string; axis: string }[] = [
  { id: 'comparisons', label: 'Comparisons', axis: 'Comparisons' },
  { id: 'writes', label: 'Array writes', axis: 'Array writes' },
  { id: 'timeMs', label: 'Time (ms)', axis: 'Time (ms)' },
];

const MAX_N_OPTIONS = [1000, 2000, 4000, 8000];
const sizesUpTo = (max: number) => {
  const out: number[] = [];
  for (let n = max; n >= 250; n /= 2) out.unshift(n);
  return out;
};

/** Colour follows the algorithm, never its rank. */
const COLOR: Record<AlgorithmId, string> = Object.fromEntries(
  ALGORITHM_LIST.map((a, i) => [a.id, `var(--series-${i + 1})`]),
) as Record<AlgorithmId, string>;

const compact = (v: number) =>
  v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${+(v / 1e3).toFixed(1)}k` : v >= 10 ? `${Math.round(v)}` : `${+v.toFixed(2)}`;

const BenchmarkLab: React.FC = () => {
  const [pattern, setPattern] = useState<InputPattern>('random');
  const [maxN, setMaxN] = useState(4000);
  const [metric, setMetric] = useState<Metric>('comparisons');
  const [log, setLog] = useState(false);
  const [selected, setSelected] = useState<AlgorithmId[]>(ALGORITHM_LIST.map((a) => a.id));
  const [nonce, setNonce] = useState(0);
  const [stopped, setStopped] = useState<string | null>(null);
  const [results, setResults] = useState<{ runId: string; cells: BenchmarkCell[]; progress: number; done: boolean; error: string | null }>({
    runId: '',
    cells: [],
    progress: 0,
    done: false,
    error: null,
  });
  const workerRef = useRef<Worker | null>(null);

  const sizes = useMemo(() => sizesUpTo(maxN), [maxN]);
  const runId = `${pattern}|${maxN}|${nonce}`;

  // One worker per experiment. All state updates happen in the worker callback;
  // results from an outdated run are ignored by comparing run ids.
  useEffect(() => {
    const worker = new Worker(new URL('../workers/benchmark.worker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    let cells: BenchmarkCell[] = [];
    worker.onmessage = (e: MessageEvent<BenchmarkMessage>) => {
      const m = e.data;
      if (m.type === 'cell') {
        cells = [...cells, m.cell];
        setResults({ runId, cells, progress: m.progress, done: false, error: null });
      } else {
        setResults({ runId, cells, progress: 1, done: true, error: m.type === 'error' ? m.message : null });
        worker.terminate();
      }
    };
    const req: BenchmarkRequest = { type: 'run', algorithms: ALGORITHM_LIST.map((a) => a.id), sizes, pattern, seed: 2024 };
    worker.postMessage(req);
    return () => worker.terminate();
  }, [runId, sizes, pattern]);

  const current = results.runId === runId;
  const cells = useMemo(() => (current ? results.cells : []), [current, results.cells]);
  const progress = current ? results.progress : 0;
  const error = current ? results.error : null;
  const running = !(current && results.done) && stopped !== runId;

  const stop = () => {
    workerRef.current?.terminate();
    setStopped(runId);
  };
  const run = () => setNonce((x) => x + 1);

  const series: Series[] = useMemo(() => {
    const s: Series[] = selected.map((id) => ({
      id,
      label: ALGORITHMS[id].name,
      color: COLOR[id],
      points: cells.filter((c) => c.algorithm === id).map((c) => ({ x: c.n, y: c[metric] })),
    }));
    if (metric === 'timeMs') {
      s.push({
        id: 'native',
        label: 'Array.sort (TimSort)',
        color: 'var(--text-secondary)',
        reference: true,
        points: cells.filter((c) => c.algorithm === 'native').map((c) => ({ x: c.n, y: c.timeMs })),
      });
    } else if (metric === 'comparisons') {
      const done = [...new Set(cells.map((c) => c.n))];
      s.push(
        { id: 'n2', label: 'n²/2', color: 'var(--text-secondary)', reference: true, points: done.map((n) => ({ x: n, y: (n * n) / 2 })) },
        { id: 'nlogn', label: 'n log₂ n', color: 'var(--text-secondary)', reference: true, points: done.map((n) => ({ x: n, y: n * Math.log2(n) })) },
      );
    }
    return s;
  }, [cells, selected, metric]);

  // Insight at the largest size finished so far.
  const insight = useMemo(() => {
    const finishedN = sizes.filter((n) => cells.filter((c) => c.n === n && c.algorithm !== 'native').length === ALGORITHM_LIST.length);
    const n = finishedN[finishedN.length - 1];
    if (!n) return null;
    const row = cells.filter((c) => c.n === n && c.algorithm !== 'native' && selected.includes(c.algorithm as AlgorithmId));
    if (row.length < 2) return null;
    const sorted = row.slice().sort((a, b) => a[metric] - b[metric]);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];
    const ratio = worst[metric] / Math.max(best[metric], 1e-9);
    const name = (id: BenchmarkCell['algorithm']) => (id === 'native' ? 'Array.sort' : ALGORITHMS[id].name);
    const label = METRICS.find((m) => m.id === metric)!.label.toLowerCase();
    return `At n = ${n.toLocaleString()} on ${PATTERNS.find((p) => p.id === pattern)!.label.toLowerCase()} input, ${name(best.algorithm)} is best and ${name(
      worst.algorithm,
    )} is worst on ${label}, a ${ratio >= 10 ? Math.round(ratio).toLocaleString() : ratio.toFixed(1)}× gap.`;
  }, [cells, sizes, selected, metric, pattern]);

  const toggle = (id: AlgorithmId) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const metricFmt = metric === 'timeMs' ? (v: number) => `${compact(v)}` : compact;

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>Benchmark Lab</h2>
          <p className={styles.sub}>
            Every algorithm on the same inputs, n = {sizes.map((s) => s.toLocaleString()).join(', ')}. Runs in a Web Worker, so the page stays responsive.
          </p>
        </div>
        <button className={`btn ${running ? '' : 'btn-primary'}`} onClick={running ? stop : run}>
          {running ? 'Stop' : 'Run again'}
        </button>
      </header>

      <div className={styles.filters}>
        <label>
          Input
          <select value={pattern} onChange={(e) => setPattern(e.target.value as InputPattern)}>
            {PATTERNS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>
        <label>
          Largest n
          <select value={maxN} onChange={(e) => setMaxN(Number(e.target.value))}>
            {MAX_N_OPTIONS.map((n) => (
              <option key={n} value={n}>{n.toLocaleString()}</option>
            ))}
          </select>
        </label>
        <div className={styles.segmented} role="group" aria-label="Metric">
          {METRICS.map((m) => (
            <button key={m.id} className={metric === m.id ? styles.segActive : ''} onClick={() => setMetric(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        <label className={styles.check}>
          <input type="checkbox" checked={log} onChange={(e) => setLog(e.target.checked)} /> Log scale
        </label>
      </div>

      <div className={styles.chips}>
        {ALGORITHM_LIST.map((a) => (
          <button key={a.id} className={`${styles.chip} ${selected.includes(a.id) ? styles.chipOn : ''}`} onClick={() => toggle(a.id)} aria-pressed={selected.includes(a.id)}>
            <i style={{ background: COLOR[a.id] }} /> {a.name}
          </button>
        ))}
      </div>

      <section className={styles.card}>
        {running && (
          <div className={styles.progress}>
            <div style={{ width: `${progress * 100}%` }} />
          </div>
        )}
        {error && <p className={styles.error}>Benchmark failed: {error}</p>}
        {insight && <p className={styles.insight}>{insight}</p>}
        <LineChart series={series} xValues={sizes} xLabel="Input size (n)" yLabel={METRICS.find((m) => m.id === metric)!.axis} log={log} format={metricFmt} />
        {metric === 'timeMs' && (
          <p className={styles.footnote}>
            Times include the generator overhead used to drive the animation, so compare algorithms with each other; the dashed line is the engine's native Array.prototype.sort for scale.
          </p>
        )}
      </section>

      <section className={styles.card}>
        <h3 className={styles.cardTitle}>Results table · {METRICS.find((m) => m.id === metric)!.label}</h3>
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Algorithm</th>
                {sizes.map((n) => (
                  <th key={n} className={styles.num}>n = {n.toLocaleString()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ALGORITHM_LIST.filter((a) => selected.includes(a.id)).map((a) => (
                <tr key={a.id}>
                  <td><i className={styles.swatch} style={{ background: COLOR[a.id] }} />{a.name}</td>
                  {sizes.map((n) => {
                    const c = cells.find((x) => x.algorithm === a.id && x.n === n);
                    return <td key={n} className={styles.num}>{c ? (metric === 'timeMs' ? c.timeMs.toFixed(2) : c[metric].toLocaleString()) : '…'}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.card}>
        <h3 className={styles.cardTitle}>Complexity cheat sheet</h3>
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Algorithm</th><th>Best</th><th>Average</th><th>Worst</th><th>Space</th><th>Stable</th><th>In place</th><th>When to use it</th>
              </tr>
            </thead>
            <tbody>
              {ALGORITHM_LIST.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.name}</strong></td>
                  <td className={styles.mono}>{a.complexity.best}</td>
                  <td className={styles.mono}>{a.complexity.average}</td>
                  <td className={styles.mono}>{a.complexity.worst}</td>
                  <td className={styles.mono}>{a.complexity.space}</td>
                  <td>{a.stable ? 'Yes' : 'No'}</td>
                  <td>{a.inPlace ? 'Yes' : 'No'}</td>
                  <td className={styles.use}>{a.useCase}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default BenchmarkLab;
