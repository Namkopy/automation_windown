import React from 'react';
import { Link } from 'react-router-dom';
import { formatDateTime, StatusBadge } from '../components/StatusBadge';
import { useMonitoring } from '../context/MonitoringContext';

export const DashboardPage: React.FC = () => {
  const { status, recentJobs, recentDocuments, lastRefreshedAt } =
    useMonitoring();

  const summary = status?.summary;

  const cards = [
    {
      label: 'Total Executions',
      value: summary?.totalExecutions ?? 0,
      accent: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Successful Executions',
      value: summary?.successfulExecutions ?? 0,
      accent: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Failed Executions',
      value: summary?.failedExecutions ?? 0,
      accent: 'text-rose-600 dark:text-rose-400',
    },
    {
      label: 'Downloaded Documents',
      value: summary?.totalDownloadedDocuments ?? 0,
      accent: 'text-blue-600 dark:text-blue-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Overview of CSX publication automation status and recent activity.
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-slate-500 dark:text-slate-400">Status:</span>
          <StatusBadge value={status?.isRunning ? 'RUNNING' : 'IDLE'} />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
          >
            <div className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {card.label}
            </div>
            <div className={`mt-2 text-2xl font-bold ${card.accent}`}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Timestamps */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Last Execution Time
          </div>
          <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
            {formatDateTime(summary?.lastExecutionTime)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Last Refresh Time
          </div>
          <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
            {formatDateTime(lastRefreshedAt)}
          </div>
        </div>
      </div>

      {/* Recent Executions & Documents */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recent Executions
            </h2>
            <Link
              to="/history"
              className="text-xs text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
            >
              View all
            </Link>
          </div>
          {recentJobs.length === 0 ? (
            <p className="text-sm text-slate-500">No executions recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {recentJobs.slice(0, 5).map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800/80 dark:bg-slate-950/60"
                >
                  <div>
                    <div className="font-mono text-slate-700 dark:text-slate-300">
                      {job.id.slice(0, 8)}... ({job.triggerType})
                    </div>
                    <div className="text-slate-500">
                      {formatDateTime(job.startedAt || job.createdAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500 dark:text-slate-400">
                      ↓{job.totalDownloaded} / ✕{job.totalFailed}
                    </span>
                    <StatusBadge value={job.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Latest Downloaded Documents
            </h2>
            <Link
              to="/documents"
              className="text-xs text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
            >
              View all
            </Link>
          </div>
          {recentDocuments.length === 0 ? (
            <p className="text-sm text-slate-500">No documents downloaded yet.</p>
          ) : (
            <div className="space-y-2">
              {recentDocuments.slice(0, 5).map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800/80 dark:bg-slate-950/60"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-800 dark:text-slate-200">
                      {doc.title}
                    </div>
                    <div className="text-slate-500">
                      {doc.category.replace(/_/g, ' ')} •{' '}
                      {doc.publicationDate.slice(0, 10)}
                    </div>
                  </div>
                  <StatusBadge value={doc.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
