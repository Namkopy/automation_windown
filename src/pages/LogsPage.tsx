import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { formatDateTime, StatusBadge } from '../components/StatusBadge';
import { extractApiErrorMessage } from '../services/api';
import { csxApiService } from '../services/csx-api.service';
import {
  AutomationLogItem,
  LogLevel,
  PaginationMeta,
} from '../types/api.types';

export const LogsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [logs, setLogs] = useState<AutomationLogItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 30,
    total: 0,
    totalPages: 1,
  });
  const [jobId, setJobId] = useState(searchParams.get('jobId') || '');
  const [level, setLevel] = useState<LogLevel | ''>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await csxApiService.getLogs({
          page,
          limit: 30,
          jobId: jobId.trim() || undefined,
          level,
          search: search.trim() || undefined,
        });
        setLogs(res.items);
        setMeta(res.meta);
      } catch (err) {
        setError(extractApiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [jobId, level, search],
  );

  useEffect(() => {
    void loadLogs(1);
  }, [loadLogs]);

  const inputClass =
    'rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
          Logs
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Inspect INFO, WARNING, and ERROR logs recorded in PostgreSQL.
        </p>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadLogs(1);
        }}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none md:grid-cols-4"
      >
        <input
          type="text"
          value={jobId}
          onChange={(e) => setJobId(e.target.value)}
          placeholder="Filter by Job UUID..."
          className={`${inputClass} font-mono text-xs`}
        />

        <select
          value={level}
          onChange={(e) => setLevel(e.target.value as LogLevel | '')}
          className={inputClass}
        >
          <option value="">All Levels</option>
          <option value="INFO">INFO</option>
          <option value="WARN">WARNING</option>
          <option value="ERROR">ERROR</option>
          <option value="DEBUG">DEBUG</option>
        </select>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search log messages..."
          className={inputClass}
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Search Logs'}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="space-y-2">
        {logs.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            {loading ? 'Loading logs...' : 'No logs matched the current filters.'}
          </div>
        ) : (
          logs.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
            >
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge value={entry.level} />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {entry.module}
                </span>
                {entry.jobId && (
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    job:{entry.jobId.slice(0, 8)}...
                  </span>
                )}
                <span className="ml-auto text-slate-500">
                  {formatDateTime(entry.createdAt)}
                </span>
              </div>
              <div className="mt-2 text-sm text-slate-900 dark:text-slate-100">
                {entry.message}
              </div>
              {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                <pre className="mt-2 overflow-x-auto rounded bg-slate-100 p-2 font-mono text-[11px] text-slate-700 dark:bg-slate-950 dark:text-slate-400">
                  {JSON.stringify(entry.metadata, null, 2)}
                </pre>
              )}
            </div>
          ))
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          Page {meta.page} of {meta.totalPages} ({meta.total} total)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={meta.page <= 1 || loading}
            onClick={() => void loadLogs(meta.page - 1)}
            className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={meta.page >= meta.totalPages || loading}
            onClick={() => void loadLogs(meta.page + 1)}
            className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
