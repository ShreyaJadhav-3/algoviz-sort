import { useCallback, useEffect, useState } from 'react';
import { AppProvider } from './context/AppProvider';
import { useAppContext } from './context/appState';
import Sidebar from './components/Sidebar';
import HotelGrid from './components/HotelGrid';
import VisualizationEngine from './components/VisualizationEngine';
import PerformanceDashboard from './components/PerformanceDashboard';
import BenchmarkLab from './components/BenchmarkLab';
import './index.css';

type Tab = 'explorer' | 'lab';

function AppContent() {
  const { dataset, metrics, theme, toggleTheme } = useAppContext();
  const [tab, setTab] = useState<Tab>(() => (new URLSearchParams(window.location.search).get('tab') === 'lab' ? 'lab' : 'explorer'));
  const [view, setView] = useState<'catalog' | 'visualize'>('catalog');
  const [runKey, setRunKey] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const startSort = () => {
    setTab('explorer');
    setView('visualize');
    setShowResults(false);
    setRunKey((k) => k + 1); // remount = fresh recording that auto-plays
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const share = useCallback(async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    try {
      await navigator.clipboard.writeText(url.toString());
      setToast('Link copied: it reopens this exact algorithm, dataset and view');
    } catch {
      setToast(url.toString());
    }
  }, [tab]);

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="brand">
          <svg className="brand-icon" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <line x1="5" y1="20" x2="5" y2="14" />
            <line x1="10" y1="20" x2="10" y2="10" />
            <line x1="15" y1="20" x2="15" y2="7" />
            <line x1="20" y1="20" x2="20" y2="4" />
          </svg>
          <div>
            <h1 className="animated-title">Sorting Algorithm Visualizer</h1>
            <p className="subtitle">Six algorithms, one real-world hotel catalogue, every step explained</p>
          </div>
        </div>

        <nav className="tabs" aria-label="Sections">
          <button className={`tab ${tab === 'explorer' ? 'active' : ''}`} onClick={() => setTab('explorer')}>
            Sort Explorer
          </button>
          <button className={`tab ${tab === 'lab' ? 'active' : ''}`} onClick={() => setTab('lab')}>
            Benchmark Lab
          </button>
        </nav>

        <div className="header-actions">
          <button className="icon-btn" onClick={share} title="Copy a shareable link to this view" aria-label="Share">
            🔗
          </button>
          <button className="icon-btn" onClick={toggleTheme} title="Toggle dark mode" aria-label="Toggle dark mode">
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </header>

      <main className="main-layout">
        {tab === 'explorer' && <Sidebar onApplySort={startSort} />}
        <section className="content-area">
          {tab === 'lab' ? (
            <BenchmarkLab />
          ) : (
            <div className="explorer-flow">
              {view === 'catalog' ? (
                <HotelGrid hotels={dataset} heading="Unsorted catalogue:" />
              ) : (
                <>
                  <VisualizationEngine key={runKey} autoPlay />
                  {metrics && (
                    <div className="animate-fade-in">
                      <PerformanceDashboard />
                      <div className="btn-row">
                        <button className="btn btn-primary" onClick={() => setShowResults((s) => !s)}>
                          {showResults ? 'Hide sorted hotels' : 'Show sorted hotels'}
                        </button>
                        <button className="btn" onClick={() => setTab('lab')}>
                          Compare at scale in the Benchmark Lab →
                        </button>
                        <button className="btn" onClick={() => setView('catalog')}>
                          Back to catalogue
                        </button>
                      </div>
                      {showResults && <HotelGrid hotels={metrics.result.output} ranked heading="Sorted result:" />}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
