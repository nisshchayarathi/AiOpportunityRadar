import { Link, Outlet, useLocation } from 'react-router-dom';
import { useExplainMode } from '../utils/explainMode.jsx';
import { useTheme } from '../utils/theme.jsx';

export function Layout() {
  const location = useLocation();
  const { mode, toggle } = useExplainMode();
  const { theme, toggle: toggleTheme } = useTheme();

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="min-w-0">
            <Link to="/" className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              AI Opportunity Radar
            </Link>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Indian Stocks • Signals + beginner-friendly AI
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggle}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              title="Toggle AI explanation style"
            >
              Explain Like Beginner:{' '}
              <span className="text-slate-900 dark:text-slate-50">{mode === 'beginner' ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              title="Toggle dark mode"
            >
              {theme === 'dark' ? '🌙 Dark: ON' : '☀️ Dark: OFF'}
            </button>
            <Link
              to="/"
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                location.pathname === '/'
                  ? 'bg-slate-900 text-white dark:bg-slate-50 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-slate-500 dark:text-slate-400">
          Demo app using mock market data. AI text is a placeholder.
        </div>
      </footer>
    </div>
  );
}
