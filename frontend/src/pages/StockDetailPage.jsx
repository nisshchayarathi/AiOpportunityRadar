import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiGet } from '../api/client';
import { formatCompactNumber, formatINR, formatPct } from '../utils/format';
import { SignalBadge } from '../components/SignalBadge';
import { useExplainMode } from '../utils/explainMode.jsx';
import { useTheme } from '../utils/theme.jsx';

function toChartData(history) {
  return history.map((d) => ({
    date: d.date,
    close: d.close,
    volume: d.volume,
  }));
}

export function StockDetailPage() {
  const { symbol } = useParams();
  const { mode } = useExplainMode();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  const isDark = theme === 'dark';

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const payload = await apiGet(
          `/stock/${encodeURIComponent(symbol)}?explainMode=${encodeURIComponent(mode)}`
        );
        if (!cancelled) setData(payload);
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
  }, [symbol, mode]);

  const chartData = useMemo(() => (data?.history ? toChartData(data.history) : []), [data]);

  const last = data?.history?.[data.history.length - 1];
  const prev = data?.history?.[data.history.length - 2];
  const changePct = prev?.close ? ((last.close - prev.close) / prev.close) * 100 : 0;
  const bullish = changePct >= 0;

  const statusLabel = data?.signals?.statusLabel || 'Monitoring';
  const strength = data?.signals?.strength || 'Weak';
  const opportunityType = data?.signals?.opportunityType || 'Monitoring';
  const confidence = data?.signals?.confidence || 'Low';
  const winRate = data?.signals?.whyThisMatters?.winRatePct;

  const line1 = data?.aiInsight?.line1 || data?.aiExplanation || '';
  const line2 = data?.aiInsight?.line2 || '';
  const aiSource = data?.aiInsight?.source || 'Fallback System';

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            to="/"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
          >
            ← Back
          </Link>
          <h1 className="mt-2 truncate text-xl font-semibold text-slate-900 dark:text-slate-100">
            {loading ? 'Loading…' : data?.name}
          </h1>
          <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">{symbol}</div>
        </div>
        <SignalBadge type={statusLabel === 'Breakout' ? 'Momentum Breakout' : statusLabel} strength={strength} />
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-200">
          {error}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Price (Last 1 Month)</h2>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Daily close • mock trading days</div>
          </div>
          {!loading && last ? (
            <div className="text-right">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-50">{formatINR(last.close)}</div>
              <div className={`text-xs font-semibold ${bullish ? 'text-emerald-700' : 'text-rose-700'}`}>
                {formatPct(changePct)}
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-4 h-64 text-slate-900 dark:text-slate-100">
          {loading ? (
            <div className="h-full w-full animate-pulse rounded bg-slate-100 dark:bg-slate-900" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={4} />
                <YAxis tick={{ fontSize: 10 }} width={50} domain={['auto', 'auto']} />
                <Tooltip
                  formatter={(value) => [formatINR(value), 'Close']}
                  labelFormatter={(label) => `Date: ${label}`}
                  contentStyle={{
                    backgroundColor: isDark ? 'rgb(2 6 23)' : 'rgb(255 255 255)',
                    border: `1px solid ${isDark ? 'rgb(51 65 85)' : 'rgb(226 232 240)'}`,
                    borderRadius: '12px',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                  }}
                  labelStyle={{
                    color: isDark ? 'rgb(226 232 240)' : 'rgb(15 23 42)',
                    fontWeight: 700,
                    marginBottom: 4,
                  }}
                  itemStyle={{
                    color: isDark ? 'rgb(226 232 240)' : 'rgb(15 23 42)',
                  }}
                  cursor={{
                    stroke: isDark ? 'rgb(148 163 184)' : 'rgb(100 116 139)',
                    strokeDasharray: '3 3',
                  }}
                />
                <Line type="monotone" dataKey="close" stroke="currentColor" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Detected Signals</h2>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">🚀 Momentum Breakout</span>
              <span
                className={
                  data?.signals?.breakout
                    ? 'text-emerald-700 font-semibold dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }
              >
                {data?.signals?.breakout ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">📊 Demand Surge</span>
              <span
                className={
                  data?.signals?.volumeSpike
                    ? 'text-emerald-700 font-semibold dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }
              >
                {data?.signals?.volumeSpike ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">🔄 Reversal</span>
              <span
                className={
                  data?.signals?.reversal
                    ? 'text-emerald-700 font-semibold dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }
              >
                {data?.signals?.reversal ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">Score</span>
              <span className="font-semibold text-slate-900 dark:text-slate-50">{data?.signals?.score ?? '—'}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Today’s Snapshot</h2>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">Volume</span>
              <span className="font-semibold text-slate-900 dark:text-slate-50">{formatCompactNumber(last?.volume)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">Opportunity Type</span>
              <span className="font-semibold text-slate-900 dark:text-slate-50">{opportunityType}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">Confidence</span>
              <span className="font-semibold text-slate-900 dark:text-slate-50">{confidence}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">Why this matters</span>
              <span className="font-semibold text-slate-900 dark:text-slate-50">{winRate ?? 50}%</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">🧠 AI Insight</h2>
          <div className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {aiSource === 'Gemini AI' ? '🧠 Generated by Gemini AI' : '⚠️ Using fallback system'}
          </div>
          <div className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-200">
            <p>{loading ? 'Loading…' : line1}</p>
            {line2 ? <p className="text-slate-600 dark:text-slate-300">{line2}</p> : null}
          </div>
        </div>
      </section>
    </div>
  );
}
