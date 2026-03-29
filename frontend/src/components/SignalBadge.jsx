/**
 * Small badge for a signal type.
 */
export function SignalBadge({ type, strength }) {
  const base = 'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium';

  // Strength coloring (Strong=Green, Medium=Yellow, Weak=Gray)
  const strengthClass =
    strength === 'Strong'
      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
      : strength === 'Medium'
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200';

  if (type === 'Breakout' || type === 'Momentum Breakout') {
    return <span className={`${base} ${strengthClass}`}>🚀 Momentum Breakout</span>;
  }
  if (type === 'Reversal') {
    return <span className={`${base} ${strengthClass}`}>🔄 Reversal</span>;
  }
  if (type === 'High Volume' || type === 'Demand Surge') {
    return <span className={`${base} ${strengthClass}`}>📊 Demand Surge</span>;
  }
  if (type === 'Potential Setup') {
    return <span className={`${base} ${strengthClass}`}>🟢 Potential Setup</span>;
  }
  if (type === 'Monitoring') {
    return <span className={`${base} bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200`}>🔵 Monitoring</span>;
  }
  if (type === 'Weak Signal') {
    return <span className={`${base} ${strengthClass}`}>🟡 Weak Signal</span>;
  }

  // Fallback to a non-dead label.
  return <span className={`${base} bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200`}>🔵 Monitoring</span>;
}
