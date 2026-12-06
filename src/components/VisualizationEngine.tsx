import React, { useCallback, useEffect, useMemo } from 'react';
import { useAppContext } from '../context/appState';
import { ALGORITHMS } from '../algorithms';
import { runSort } from '../engine/runner';
import { SortTimeline, type Frame } from '../engine/timeline';
import { formatHotelValue, getCompareFunction, type SortField } from '../utils/compare';
import { usePlayer } from '../hooks/usePlayer';
import type { Hotel } from '../data/mockHotels';
import styles from './VisualizationEngine.module.css';

interface Props {
  autoPlay?: boolean;
  onComplete?: () => void;
}

const sliderToSpeed = (v: number) => Math.round(2 * Math.pow(10, (v / 100) * 3.3));
const speedToSlider = (s: number) => Math.round((Math.log10(s / 2) / 3.3) * 100);

const shortValue = (h: Hotel, field: SortField) =>
  field === 'price' ? `${(h.price / 1000).toFixed(1)}k` : field === 'rating' ? h.rating.toFixed(1) : h.name.charAt(0);

const VisualizationEngine: React.FC<Props> = ({ autoPlay = false, onComplete }) => {
  const { dataset, sortConfig, viewMode, setViewMode, setMetrics } = useAppContext();
  const algorithm = ALGORITHMS[sortConfig.algorithm];
  const { field, direction } = sortConfig;

  // Record the whole sort once; playback then just seeks through the timeline.
  const recording = useMemo(() => {
    const compare = getCompareFunction(field, direction);
    const result = runSort(algorithm, dataset, compare, { record: true });
    const timeline = new SortTimeline(dataset, result.events!, formatHotelValue(field));
    return { result, timeline };
  }, [algorithm, dataset, field, direction]);

  useEffect(() => setMetrics(null), [recording, setMetrics]);

  const handleFinish = useCallback(() => {
    const { result } = recording;
    setMetrics({
      algorithm: algorithm.id,
      result: { ...result, events: undefined },
      n: dataset.length,
      initialOrder: sortConfig.initialOrder,
      field,
    });
    onComplete?.();
  }, [recording, algorithm.id, dataset.length, sortConfig.initialOrder, field, setMetrics, onComplete]);

  const { timeline } = recording;
  const player = usePlayer(timeline.length, { autoPlay, onFinish: handleFinish });
  const frame: Frame<Hotel> = useMemo(() => timeline.frameAt(player.frame), [timeline, player.frame]);
  const done = player.frame === timeline.length - 1;

  // Keyboard shortcuts: Space play/pause, ←/→ step, Home/End jump.
  const { setPlaying, step, seek } = player;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') step(e.shiftKey ? 10 : 1);
      else if (e.key === 'ArrowLeft') step(e.shiftKey ? -10 : -1);
      else if (e.key === 'Home') seek(0);
      else if (e.key === 'End') {
        seek(timeline.length - 1);
        handleFinish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setPlaying, step, seek, timeline.length, handleFinish]);

  // Bar heights: numeric fields map directly; names map to alphabetical rank.
  const { values, min, max } = useMemo(() => {
    const map = new Map<string, number>();
    if (field === 'name') {
      dataset
        .slice()
        .sort(getCompareFunction('name', 'asc'))
        .forEach((h, i) => map.set(h.id, i + 1));
    } else {
      for (const h of dataset) map.set(h.id, field === 'price' ? h.price : h.rating);
    }
    const all = [...map.values()];
    return { values: map, min: Math.min(...all), max: Math.max(...all) };
  }, [dataset, field]);
  const valueOf = (h: Hotel) => values.get(h.id) ?? 0;

  const statusOf = (i: number) => {
    if (frame.highlight?.indices.includes(i)) return frame.highlight.kind;
    if (frame.pivot === i) return 'pivot';
    if (frame.sorted[i]) return 'sorted';
    return 'idle';
  };
  const outOfRange = (i: number) => !!frame.range && (i < frame.range[0] || i > frame.range[1]);

  const n = dataset.length;
  const fmt = formatHotelValue(field);

  if (n === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.empty}>No hotels match the current filters. Loosen them to start sorting.</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h2 className={styles.title}>{algorithm.name}</h2>
          <p className={styles.caption}>
            Sorting {n} hotels by {field} ({direction === 'asc' ? 'low → high' : 'high → low'}) ·{' '}
            {algorithm.complexity.average} average · {algorithm.stable ? 'stable' : 'not stable'}
          </p>
        </div>
        <div className={styles.segmented} role="group" aria-label="View mode">
          <button className={viewMode === 'bars' ? styles.segActive : ''} onClick={() => setViewMode('bars')}>
            Bars
          </button>
          <button className={viewMode === 'cards' ? styles.segActive : ''} onClick={() => setViewMode('cards')}>
            Hotel cards
          </button>
        </div>
      </header>

      <div className={styles.controls}>
        <button className={styles.ctrl} onClick={() => seek(0)} title="Restart (Home)" aria-label="Restart">
          ⏮
        </button>
        <button className={styles.ctrl} onClick={() => step(-1)} title="Step back (←)" aria-label="Step back">
          ◀
        </button>
        <button
          className={styles.play}
          onClick={() => setPlaying((p) => !p)}
          title="Play / pause (Space)"
          aria-label={player.playing ? 'Pause' : 'Play'}
        >
          {player.playing ? '❚❚' : done ? '↻' : '▶'}
        </button>
        <button className={styles.ctrl} onClick={() => step(1)} title="Step forward (→)" aria-label="Step forward">
          ▶
        </button>
        <button
          className={styles.ctrl}
          onClick={() => {
            seek(timeline.length - 1);
            handleFinish();
          }}
          title="Jump to result (End)"
          aria-label="Jump to end"
        >
          ⏭
        </button>

        <input
          className={styles.scrubber}
          type="range"
          min={0}
          max={timeline.length - 1}
          value={player.frame}
          onChange={(e) => {
            setPlaying(false);
            seek(Number(e.target.value));
          }}
          aria-label="Timeline"
        />
        <span className={styles.stepCount}>
          {player.frame.toLocaleString()} / {(timeline.length - 1).toLocaleString()}
        </span>

        <label className={styles.speed}>
          <span>{player.speed.toLocaleString()} steps/s</span>
          <input
            type="range"
            min={0}
            max={100}
            value={speedToSlider(player.speed)}
            onChange={(e) => player.setSpeed(sliderToSpeed(Number(e.target.value)))}
            aria-label="Speed"
          />
        </label>
      </div>

      <div className={styles.console} aria-live="polite">
        <span className={styles.consoleTag}>{done ? 'DONE' : `STEP ${player.frame}`}</span>
        {done ? `Sorted ${n} hotels in ${(timeline.length - 1).toLocaleString()} steps.` : frame.message}
      </div>

      <div className={styles.body}>
        <div className={styles.stage}>
          <div className={styles.legend}>
            <span><i className={styles.kCompare} /> Comparing</span>
            <span><i className={styles.kSwap} /> Swapping</span>
            <span><i className={styles.kWrite} /> Writing</span>
            <span><i className={styles.kPivot} /> Pivot / key</span>
            <span><i className={styles.kSorted} /> Final position</span>
            {frame.range && <span><i className={styles.kDim} /> Outside active range</span>}
          </div>

          {viewMode === 'bars' ? (
            <div className={styles.bars} style={{ gap: n > 120 ? 1 : 2 }}>
              {frame.array.map((h, i) => {
                const v = valueOf(h);
                const pct = max === min ? 60 : 8 + ((v - min) / (max - min)) * 92;
                return (
                  // Keyed by slot, not hotel: shifting/merging briefly holds a value twice.
                  <div
                    key={i}
                    className={`${styles.barSlot} ${outOfRange(i) ? styles.dim : ''}`}
                    title={`#${i} · ${h.name} · ₹${h.price.toLocaleString('en-IN')} · ${h.rating}★`}
                  >
                    <div className={`${styles.bar} ${styles[statusOf(i)]}`} style={{ height: `${pct}%` }} />
                    {n <= 36 && <span className={styles.barLabel}>{shortValue(h, field)}</span>}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={styles.cards}>
              {frame.array.map((h, i) => (
                <div
                  key={i}
                  className={`${styles.card} ${styles['c_' + statusOf(i)]} ${outOfRange(i) ? styles.dim : ''}`}
                  title={h.name}
                >
                  <img src={h.imageUrl} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
                  <span className={styles.cardIndex}>{i}</span>
                  <span className={styles.cardValue}>{field === 'name' ? h.name.split(',')[0] : fmt(h)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className={styles.panel}>
          <section>
            <h3 className={styles.panelTitle}>Pseudocode</h3>
            <ol className={styles.code}>
              {algorithm.pseudocode.map((line, i) => (
                <li key={i} className={frame.line === i && !done ? styles.codeActive : ''}>
                  <code>{line}</code>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h3 className={styles.panelTitle}>Live counters</h3>
            <div className={styles.counters}>
              <div><strong>{frame.stats.comparisons.toLocaleString()}</strong><span>comparisons</span></div>
              <div><strong>{frame.stats.swaps.toLocaleString()}</strong><span>swaps</span></div>
              <div><strong>{frame.stats.writes.toLocaleString()}</strong><span>array writes</span></div>
            </div>
            <p className={styles.theory}>
              For n = {n}: n²/2 ≈ {Math.round((n * n) / 2).toLocaleString()} · n log₂ n ≈{' '}
              {Math.round(n * Math.log2(Math.max(n, 2))).toLocaleString()}
            </p>
          </section>

          <section>
            <h3 className={styles.panelTitle}>Complexity</h3>
            <table className={styles.cx}>
              <tbody>
                <tr><td>Best</td><td>{algorithm.complexity.best}</td></tr>
                <tr><td>Average</td><td>{algorithm.complexity.average}</td></tr>
                <tr><td>Worst</td><td>{algorithm.complexity.worst}</td></tr>
                <tr><td>Space</td><td>{algorithm.complexity.space}</td></tr>
              </tbody>
            </table>
            <p className={styles.about}>{algorithm.summary}</p>
          </section>

          <p className={styles.keys}>
            <kbd>Space</kbd> play · <kbd>←</kbd>/<kbd>→</kbd> step · <kbd>Shift</kbd> ×10 · <kbd>Home</kbd>/<kbd>End</kbd>
          </p>
        </aside>
      </div>
    </div>
  );
};

export default VisualizationEngine;
