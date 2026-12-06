import React from 'react';
import { useAppContext, type SortConfig } from '../context/appState';
import { ALGORITHM_LIST, ALGORITHMS, type AlgorithmId } from '../algorithms';
import { PATTERNS } from '../engine/patterns';
import type { SortDirection, SortField } from '../utils/compare';
import styles from './Sidebar.module.css';

interface SidebarProps {
  onApplySort: () => void;
}

const ORDER_OPTIONS = PATTERNS.filter((p) => p.id !== 'fewUnique');

const Sidebar: React.FC<SidebarProps> = ({ onApplySort }) => {
  const { filters, setFilters, sortConfig, setSortConfig, resetFilters, sampleSize, setSampleSize, dataset, seed, reshuffle } =
    useAppContext();
  const algo = ALGORITHMS[sortConfig.algorithm];
  const set = <K extends keyof SortConfig>(key: K, value: SortConfig[K]) => setSortConfig((c) => ({ ...c, [key]: value }));

  return (
    <aside className={styles.sidebar}>
      <div className={styles.section}>
        <h2 className={styles.title}>Sorting</h2>

        <div className={styles.controlGroup}>
          <label className={styles.label} htmlFor="algo">Algorithm</label>
          <select
            id="algo"
            className={styles.select}
            value={sortConfig.algorithm}
            onChange={(e) => set('algorithm', e.target.value as AlgorithmId)}
          >
            {ALGORITHM_LIST.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {a.complexity.average}
              </option>
            ))}
          </select>
        </div>
        <p className={styles.hint}>{algo.useCase}</p>

        <div className={styles.row}>
          <div className={styles.controlGroup}>
            <label className={styles.label} htmlFor="field">Sort by</label>
            <select id="field" className={styles.select} value={sortConfig.field} onChange={(e) => set('field', e.target.value as SortField)}>
              <option value="price">Price</option>
              <option value="rating">Rating</option>
              <option value="name">Name</option>
            </select>
          </div>
          <div className={styles.controlGroup}>
            <label className={styles.label} htmlFor="dir">Direction</label>
            <select id="dir" className={styles.select} value={sortConfig.direction} onChange={(e) => set('direction', e.target.value as SortDirection)}>
              <option value="asc">Low → high</option>
              <option value="desc">High → low</option>
            </select>
          </div>
        </div>

        <div className={styles.controlGroup}>
          <label className={styles.label} htmlFor="order">Starting order</label>
          <select
            id="order"
            className={styles.select}
            value={sortConfig.initialOrder}
            onChange={(e) => set('initialOrder', e.target.value as SortConfig['initialOrder'])}
          >
            {ORDER_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <p className={styles.hint}>{ORDER_OPTIONS.find((p) => p.id === sortConfig.initialOrder)?.hint}. Real data is rarely random; this changes which algorithm wins.</p>

        <button className={styles.applyButton} onClick={onApplySort} disabled={dataset.length === 0}>
          Visualize sort ({dataset.length} hotels)
        </button>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.title}>Data & filters</h2>
          <button className={styles.textButton} onClick={resetFilters}>Reset</button>
        </div>

        <input
          type="search"
          placeholder="Search by name or city…"
          className={styles.input}
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          aria-label="Search hotels"
        />

        <div className={styles.controlGroup}>
          <label className={styles.label}>Sample size: {sampleSize} hotels</label>
          <input type="range" min="10" max="200" step="10" className={styles.slider} value={sampleSize} onChange={(e) => setSampleSize(Number(e.target.value))} />
        </div>

        <div className={styles.controlGroup}>
          <label className={styles.label}>Max price: ₹{filters.maxPrice.toLocaleString('en-IN')}</label>
          <input type="range" min="1000" max="30000" step="500" className={styles.slider} value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: Number(e.target.value) })} />
        </div>

        <div className={styles.controlGroup}>
          <label className={styles.label}>Min rating: {filters.minRating}★</label>
          <input type="range" min="0" max="5" step="0.5" className={styles.slider} value={filters.minRating} onChange={(e) => setFilters({ ...filters, minRating: Number(e.target.value) })} />
        </div>

        <div className={styles.controlGroupToggle}>
          <label className={styles.label}>Available hotels only</label>
          <label className={styles.toggleSwitch}>
            <input type="checkbox" checked={filters.availableOnly} onChange={(e) => setFilters({ ...filters, availableOnly: e.target.checked })} />
            <span className={styles.sliderRound}></span>
          </label>
        </div>

        <div className={styles.seedRow}>
          <span>Dataset seed <code>{seed}</code></span>
          <button className={styles.textButton} onClick={reshuffle}>New data ↻</button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
