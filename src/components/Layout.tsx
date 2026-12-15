import React, { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useMonitoring } from '../context/MonitoringContext';
import { useTheme } from '../context/ThemeContext';
import { UpdaterStatusEvent } from '../vite-env';
import { formatDateTime } from './StatusBadge';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/automation', label: 'Automation' },
  { to: '/documents', label: 'Documents' },
  { to: '/history', label: 'Execution History' },
  { to: '/logs', label: 'Logs' },
  { to: '/settings', label: 'Settings' },
];

export const Layout: React.FC = () => {
  const {
    health,
    status,
    lastRefreshedAt,
    refreshing,
    error,
    refreshAll,
    clearError,
  } = useMonitoring();
  const { theme, toggleTheme } = useTheme();
  const [updateStatus, setUpdateStatus] = useState<UpdaterStatusEvent | null>(
    null,
  );

  useEffect(() => {
    if (!window.electronAPI?.onUpdateStatus) return;
    return window.electronAPI.onUpdateStatus((event) => {
      setUpdateStatus(event);
    });
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            CSX Monitor
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Publication Automation
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-600/20 dark:text-blue-300 dark:border-blue-600/40'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 space-y-1.5">
          <div className="flex items-center justify-between">
            <span>API Status</span>
            <span
              className={
                health?.status === 'ok'
                  ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                  : 'text-rose-600 dark:text-rose-400 font-medium'
              }
            >
              {health?.status === 'ok' ? 'Connected' : 'Offline'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Automation</span>
            <span
              className={
                status?.isRunning
                  ? 'inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-medium'
                  : 'text-slate-600 dark:text-slate-300'
              }
            >
              {status?.isRunning && (
                <span className="h-2 w-2 rounded-full bg-blue-500 animate-ping" />
              )}
              {status?.isRunning ? 'Processing...' : 'Idle'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white/80 px-6 py-3 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Last Refreshed:{' '}
            <span className="text-slate-800 dark:text-slate-200 font-medium">
              {formatDateTime(lastRefreshedAt)}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
              className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {theme === 'dark' ? '☀ Light Mode' : '🌙 Dark Mode'}
            </button>

            <button
              type="button"
              onClick={() => void refreshAll()}
              disabled={refreshing}
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </header>

        {updateStatus &&
          (updateStatus.state === 'downloading' ||
            updateStatus.state === 'downloaded') && (
            <div className="mx-6 mt-4 flex items-center justify-between rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2.5 text-sm text-indigo-900 dark:border-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-200">
              <span>{updateStatus.message}</span>
              {updateStatus.state === 'downloaded' && (
                <button
                  type="button"
                  onClick={() => void window.electronAPI?.quitAndInstallUpdate()}
                  className="ml-4 rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  Restart &amp; Install Update
                </button>
              )}
            </div>
          )}

        {error && (
          <div className="mx-6 mt-4 flex items-center justify-between rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={clearError}
              className="ml-4 text-xs text-rose-600 hover:text-rose-900 dark:text-rose-300 dark:hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
