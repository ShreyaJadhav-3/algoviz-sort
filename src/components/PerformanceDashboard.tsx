import React, { useMemo } from 'react';
import { useAppContext } from '../context/appState';
import { ALGORITHM_LIST, ALGORITHMS } from '../algorithms';
import { runSort } from '../engine/runner';
import { PATTERNS } from '../engine/patterns';
import { getCompareFunction } from '../utils/compare';
import styles from './PerformanceDashboard.module.css';

const fmt = (x: number) => x.toLocaleString('en-IN');

const PerformanceDashboard: React.FC = () => {
  const { metrics, dataset, sortConfig } = useAppContext();

  // Same dataset, every algorithm (count-only, no recording): a fair head-to-head.
  const ranking = useMemo(() => {
    if (!metrics) return [];
    const cmp = getCompareFunction(sortConfig.field, sortConfig.direction);
    return ALGORITHM_LIST.map((a) => ({ algo: a, stats: runSort(a, dataset, cmp).stats })).sort(
      (x, y) => x.stats.comparisons + x.stats.writes - (y.stats.comparisons + y.stats.writes),
    );
  }, [metrics, dataset, sortConfig.field, sortConfig.direction]);

  if (!metrics) return null;

  const algo = ALGORITHMS[metrics.algorithm];
  const { stats, timeMs } = metrics.result;
  const n = metrics.n;
  const nlogn = n * Math.log2(Math.max(n, 2));
  const n2 = (n * (n - 1)) / 2;
  const orderLabel = PATTERNS.find((p) => p.id === metrics.initialOrder)?.label.toLowerCase();
  const maxWork = Math.max(...ranking.map((r) => r.stats.comparisons + r.stats.writes), 1);
  const rank = ranking.findIndex((r) => r.algo.id === algo.id) + 1;

  let insight = `${algo.name} needed ${fmt(stats.comparisons)} comparisons: ${(stats.comparisons / nlogn).toFixed(2)}× n·log₂n and ${(
    (stats.comparisons / Math.max(n2, 1)) * 100
  ).toFixed(0)}% of the n(n−1)/2 worst case for a quadratic sort.`;
  if (metrics.algorithm === 'quick' && (metrics.initialOrder === 'sorted' || metrics.initialOrder === 'reversed'))
    insight = `Worst case hit: with the last element as pivot, ${orderLabel} input makes every partition peel off just one item, so Quick Sort did ${fmt(
      stats.comparisons,
    )} comparisons, the full n(n−1)/2. A random or median-of-three pivot fixes this.`;
  else if ((metrics.algorithm === 'insertion' || metrics.algorithm === 'bubble') && (metrics.initialOrder === 'sorted' || metrics.initialOrder === 'nearlySorted'))
    insight = `Adaptive best case: on ${orderLabel} input ${algo.name} ran close to O(n), only ${fmt(stats.comparisons)} comparisons for ${n} items. That is why production sorts like TimSort fall back to insertion sort for small, ordered runs.`;
  else if (metrics.algorithm === 'selection')
    insight = `Selection Sort always compares n(n−1)/2 = ${fmt(n2)} pairs whatever the input, but it made only ${fmt(stats.swaps)} swaps, the fewest writes of the simple sorts.`;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h2 className={styles.title}>Performance analysis</h2>
        <span className={styles.badge}>{algo.name}</span>
      </header>

      <div className={styles.grid}>
        <Stat label="Compute time" value={timeMs < 1 ? timeMs.toFixed(3) : timeMs.toFixed(2)} unit="ms" note="algorithm only, no rendering" />
        <Stat label="Comparisons" value={fmt(stats.comparisons)} />
        <Stat label="Swaps" value={fmt(stats.swaps)} />
        <Stat label="Array writes" value={fmt(stats.writes)} />
        <Stat label="Animation steps" value={fmt(stats.steps)} />
        <Stat label="Dataset" value={fmt(n)} unit="hotels" note={`${orderLabel} start`} />
      </div>

      <div className={styles.infoBox}>
        <h4 className={styles.infoTitle}>What this run shows</h4>
        <p className={styles.infoText}>{insight}</p>
      </div>

      <div className={styles.rankCard}>
        <h4 className={styles.infoTitle}>Same {n} hotels, every algorithm</h4>
        <p className={styles.rankNote}>
          {algo.name} ranked #{rank} of {ranking.length} by total work (comparisons + writes).
        </p>
        <table className={styles.rank}>
          <thead>
            <tr>
              <th>#</th>
              <th>Algorithm</th>
              <th className={styles.num}>Comparisons</th>
              <th className={styles.num}>Writes</th>
              <th className={styles.barCol}>Total work</th>
            </tr>
          </thead>
          <tbody>
            {ranking.map((r, i) => {
              const work = r.stats.comparisons + r.stats.writes;
              return (
                <tr key={r.algo.id} className={r.algo.id === algo.id ? styles.current : ''}>
                  <td>{i + 1}</td>
                  <td>{r.algo.name}</td>
                  <td className={styles.num}>{fmt(r.stats.comparisons)}</td>
                  <td className={styles.num}>{fmt(r.stats.writes)}</td>
                  <td className={styles.barCol}>
                    <div className={styles.track} title={`${fmt(work)} operations`}>
                      <div className={styles.fill} style={{ width: `${Math.max((work / maxWork) * 100, 1.5)}%` }} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const Stat = ({ label, value, unit, note }: { label: string; value: string; unit?: string; note?: string }) => (
  <div className={styles.card}>
    <p className={styles.label}>{label}</p>
    <h3 className={styles.value}>
      {value} {unit && <span className={styles.unit}>{unit}</span>}
    </h3>
    {note && <p className={styles.note}>{note}</p>}
  </div>
);

export default PerformanceDashboard;
