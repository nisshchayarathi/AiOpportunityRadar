import { useEffect, useMemo, useState } from 'react';
import { apiGet } from '../api/client';
import { SkeletonCard } from '../components/SkeletonCard';
import { StockCard } from '../components/StockCard';
import { useExplainMode } from '../utils/explainMode.jsx';

const FILTERS = [
  { key: 'all', label: 'Top Opportunities' },
  { key: 'gainers', label: 'Top Gainers' },
  { key: 'volume', label: 'Volume Spike' },
];

export function DashboardPage() {
  const { mode } = useExplainMode();
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payload, setPayload] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await apiGet(
          `/stocks?filter=${encodeURIComponent(filter)}&explainMode=${encodeURIComponent(mode)}`
        );
        if (!cancelled) setPayload(data);
      } catch (e) {
        if (!cancelled) setError(e.message || 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [filter, mode]);

  const top = useMemo(() => payload?.topOpportunities ?? [], [payload]);
  const missed = useMemo(() => payload?.missedOpportunities ?? [], [payload]);
  const banner = useMemo(() => payload?.story?.missedOpportunityBanner ?? '', [payload]);

  return (
    <div className="space-y-8">
      {banner ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="font-semibold">⚠️ Missed Opportunity:</span> {banner}
        </div>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Top Opportunities Today</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Signals are computed from the last 30 trading days (mock data).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200 ${
                filter === f.key
                  ? 'bg-slate-900 text-white shadow-sm scale-[1.02] dark:bg-slate-50 dark:text-slate-950'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-slate-950 dark:text-slate-200 dark:border-slate-800 dark:hover:bg-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-200">
          {error}
        </div>
      ) : null}

      <section>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => <SkeletonCard key={idx} />)
            : top.map((s, idx) => <StockCard key={s.symbol} stock={s} highlight={idx === 0} />)}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Missed Opportunities (Bonus)</h2>
          <div className="text-xs text-slate-500 dark:text-slate-400">High movement but weak signals</div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, idx) => <SkeletonCard key={`m-${idx}`} />)
            : missed.map((s) => <StockCard key={s.symbol} stock={s} />)}
        </div>
      </section>
    </div>
  );
}
