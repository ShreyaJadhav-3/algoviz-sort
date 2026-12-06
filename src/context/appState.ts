import { createContext, useContext } from 'react';
import type { Hotel } from '../data/mockHotels';
import type { AlgorithmId } from '../algorithms';
import type { InputPattern } from '../engine/patterns';
import type { SortDirection, SortField } from '../utils/compare';
import type { RunResult } from '../engine/runner';

export interface FilterConfig {
  search: string;
  maxPrice: number;
  minRating: number;
  availableOnly: boolean;
}

export interface SortConfig {
  field: SortField;
  direction: SortDirection;
  algorithm: AlgorithmId;
  /** How the data is ordered before sorting starts. */
  initialOrder: Exclude<InputPattern, 'fewUnique'>;
}

export type ViewMode = 'bars' | 'cards';
export type Theme = 'light' | 'dark';

export interface RunMetrics {
  algorithm: AlgorithmId;
  result: RunResult<Hotel>;
  n: number;
  initialOrder: SortConfig['initialOrder'];
  field: SortField;
}

export interface AppState {
  seed: number;
  reshuffle: () => void;
  hotels: Hotel[];
  /** Filtered hotels, arranged in `sortConfig.initialOrder`: the input to the sort. */
  dataset: Hotel[];
  filters: FilterConfig;
  setFilters: React.Dispatch<React.SetStateAction<FilterConfig>>;
  resetFilters: () => void;
  sortConfig: SortConfig;
  setSortConfig: React.Dispatch<React.SetStateAction<SortConfig>>;
  sampleSize: number;
  setSampleSize: React.Dispatch<React.SetStateAction<number>>;
  viewMode: ViewMode;
  setViewMode: React.Dispatch<React.SetStateAction<ViewMode>>;
  theme: Theme;
  toggleTheme: () => void;
  metrics: RunMetrics | null;
  setMetrics: React.Dispatch<React.SetStateAction<RunMetrics | null>>;
}

export const defaultFilters: FilterConfig = {
  search: '',
  maxPrice: 30000,
  minRating: 0,
  availableOnly: false,
};

export const AppContext = createContext<AppState | undefined>(undefined);

export const useAppContext = (): AppState => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within an AppProvider');
  return ctx;
};
