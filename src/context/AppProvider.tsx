import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { generateMockHotels } from '../data/mockHotels';
import { ALGORITHMS, type AlgorithmId } from '../algorithms';
import { arrange } from '../engine/patterns';
import { createRng, randomSeed } from '../engine/random';
import { getCompareFunction } from '../utils/compare';
import {
  AppContext,
  defaultFilters,
  type FilterConfig,
  type RunMetrics,
  type SortConfig,
  type Theme,
  type ViewMode,
} from './appState';

/* ---------- URL <-> state, so any configuration can be shared as a link ---------- */

const params = new URLSearchParams(window.location.search);
const oneOf = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  value && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
const intParam = (key: string, fallback: number, min: number, max: number) => {
  const v = Number(params.get(key));
  return Number.isFinite(v) && v >= min && v <= max && params.has(key) ? Math.round(v) : fallback;
};

const initialSort: SortConfig = {
  algorithm: oneOf(params.get('algo'), Object.keys(ALGORITHMS) as AlgorithmId[], 'quick'),
  field: oneOf(params.get('field'), ['price', 'rating', 'name'] as const, 'price'),
  direction: oneOf(params.get('dir'), ['asc', 'desc'] as const, 'asc'),
  initialOrder: oneOf(params.get('order'), ['random', 'nearlySorted', 'reversed', 'sorted'] as const, 'random'),
};

const storedTheme = (): Theme => {
  try {
    const t = localStorage.getItem('sav-theme');
    if (t === 'light' || t === 'dark') return t;
  } catch {
    /* storage unavailable */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [seed, setSeed] = useState(() => intParam('seed', 42, 0, 999_999));
  const [sampleSize, setSampleSize] = useState(() => intParam('n', 40, 10, 200));
  const [filters, setFilters] = useState<FilterConfig>(defaultFilters);
  const [sortConfig, setSortConfig] = useState<SortConfig>(initialSort);
  const [viewMode, setViewMode] = useState<ViewMode>(() => oneOf(params.get('view'), ['bars', 'cards'] as const, 'bars'));
  const [theme, setTheme] = useState<Theme>(storedTheme);
  const [metrics, setMetrics] = useState<RunMetrics | null>(null);

  const hotels = useMemo(() => generateMockHotels(sampleSize, seed), [sampleSize, seed]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return hotels.filter(
      (h) =>
        (!q || h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q)) &&
        h.price <= filters.maxPrice &&
        h.rating >= filters.minRating &&
        (!filters.availableOnly || h.available),
    );
  }, [hotels, filters]);

  const { field, direction, initialOrder } = sortConfig;
  const dataset = useMemo(
    () => arrange(filtered, initialOrder, getCompareFunction(field, direction), createRng(seed + 1)),
    [filtered, field, direction, initialOrder, seed],
  );

  // Keep the URL in sync (replaceState: no history spam).
  useEffect(() => {
    const p = new URLSearchParams({
      algo: sortConfig.algorithm,
      field: sortConfig.field,
      dir: sortConfig.direction,
      order: sortConfig.initialOrder,
      n: String(sampleSize),
      seed: String(seed),
      view: viewMode,
    });
    window.history.replaceState(null, '', `${window.location.pathname}?${p}`);
  }, [sortConfig, sampleSize, seed, viewMode]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('sav-theme', theme);
    } catch {
      /* storage unavailable */
    }
  }, [theme]);

  const reshuffle = useCallback(() => setSeed(randomSeed()), []);
  const resetFilters = useCallback(() => setFilters(defaultFilters), []);
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'light' ? 'dark' : 'light')), []);

  return (
    <AppContext.Provider
      value={{
        seed,
        reshuffle,
        hotels,
        dataset,
        filters,
        setFilters,
        resetFilters,
        sortConfig,
        setSortConfig,
        sampleSize,
        setSampleSize,
        viewMode,
        setViewMode,
        theme,
        toggleTheme,
        metrics,
        setMetrics,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export type { RunMetrics };
