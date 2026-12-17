import React, { useCallback, useEffect, useState } from 'react';
import {
  formatDateTime,
  formatDuration,
  StatusBadge,
} from '../components/StatusBadge';
import { extractApiErrorMessage } from '../services/api';
import { csxApiService } from '../services/csx-api.service';
import {
  AutomationJob,
  AutomationLogItem,
  LogLevel,
  PaginationMeta,
} from '../types/api.types';

export const HistoryPage: React.FC = () => {
  const [jobs, setJobs] = useState<AutomationJob[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Job Logs Modal State
  const [selectedJob, setSelectedJob] = useState<AutomationJob | null>(null);
  const [modalLogs, setModalLogs] = useState<AutomationLogItem[]>([]);
  const [modalMeta, setModalMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 1,
  });
  const [modalLevel, setModalLevel] = useState<LogLevel | ''>('');
  const [modalSearch, setModalSearch] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadJobs = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await csxApiService.getJobs({
          page,
          limit: 20,
          status: statusFilter || undefined,
        });
        setJobs(res.items);
        setMeta(res.meta);
      } catch (err) {
        setError(extractApiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [statusFilter],
  );

  useEffect(() => {
    void loadJobs(1);
  }, [loadJobs]);

  const loadJobLogs = useCallback(
    async (
      jobId: string,
      page = 1,
      level: LogLevel | '' = modalLevel,
      search = modalSearch,
    ) => {
      setModalLoading(true);
      setModalError(null);
      try {
        const res = await csxApiService.getLogs({
          jobId,
          page,
          limit: 50,
          level,
          search: search.trim() || undefined,
        });
        setModalLogs(res.items);
        setModalMeta(res.meta);
      } catch (err) {
        setModalError(extractApiErrorMessage(err));
      } finally {
        setModalLoading(false);
      }
    },
    [modalLevel, modalSearch],
  );

  const openLogsModal = (job: AutomationJob) => {
    setSelectedJob(job);
    setModalLevel('');
    setModalSearch('');
    setModalLogs([]);
    void loadJobLogs(job.id, 1, '', '');
  };

  const closeLogsModal = () => {
    setSelectedJob(null);
    setModalLogs([]);
    setModalError(null);
  };

  // Close modal on Escape key
  useEffect(() => {
    if (!selectedJob) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLogsModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedJob]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            Execution History
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Audit trail of manual, scheduled, retry, and recovery automation runs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="">All Statuses</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="PARTIAL_SUCCESS">PARTIAL SUCCESS</option>
            <option value="RUNNING">RUNNING</option>
            <option value="FAILED">FAILED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <button
            type="button"
            onClick={() => void loadJobs(1)}
            disabled={loading}
            className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            Reload
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Job ID</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Started</th>
              <th className="px-4 py-3">Finished</th>
              <th className="px-4 py-3">Duration</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Downloaded</th>
              <th className="px-4 py-3 text-right">Failed</th>
              <th className="px-4 py-3 text-right">Logs</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm dark:divide-slate-800/80">
            {jobs.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                  {loading ? 'Loading history...' : 'No execution history yet.'}
                </td>
              </tr>
            ) : (
              jobs.map((job) => (
                <tr
                  key={job.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <td
                    className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300"
                    title={job.id}
                  >
                    {job.id.slice(0, 8)}...
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {job.triggerType}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {formatDateTime(job.startedAt || job.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {formatDateTime(job.finishedAt)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {formatDuration(job.startedAt, job.finishedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={job.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-emerald-600 dark:text-emerald-400">
                    {job.totalDownloaded}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-rose-600 dark:text-rose-400">
                    {job.totalFailed}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openLogsModal(job)}
                      className="rounded border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      View Logs
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          Page {meta.page} of {meta.totalPages} ({meta.total} total)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={meta.page <= 1 || loading}
            onClick={() => void loadJobs(meta.page - 1)}
            className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={meta.page >= meta.totalPages || loading}
            onClick={() => void loadJobs(meta.page + 1)}
            className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Next
          </button>
        </div>
      </div>

      {/* Job Logs Popup Modal */}
      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={closeLogsModal}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Execution Logs
                  </h2>
                  <StatusBadge value={selectedJob.status} />
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {selectedJob.triggerType}
                  </span>
                </div>
                <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                  Job ID: {selectedJob.id}
                </div>
                <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>Started: {formatDateTime(selectedJob.startedAt || selectedJob.createdAt)}</span>
                  <span>Finished: {formatDateTime(selectedJob.finishedAt)}</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Downloaded: {selectedJob.totalDownloaded}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    Skipped: {selectedJob.totalSkipped}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400">
                    Failed: {selectedJob.totalFailed}
                  </span>
                </div>
                {selectedJob.errorMessage && (
                  <div className="mt-2 rounded border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                    {selectedJob.errorMessage}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={closeLogsModal}
                aria-label="Close logs modal"
                className="rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1 text-sm font-medium text-slate-600 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                ✕
              </button>
            </div>

            {/* Modal Filters */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void loadJobLogs(selectedJob.id, 1, modalLevel, modalSearch);
              }}
              className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <select
                value={modalLevel}
                onChange={(e) => {
                  const nextLevel = e.target.value as LogLevel | '';
                  setModalLevel(nextLevel);
                  void loadJobLogs(selectedJob.id, 1, nextLevel, modalSearch);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="">All Levels</option>
                <option value="INFO">INFO</option>
                <option value="WARN">WARNING</option>
                <option value="ERROR">ERROR</option>
                <option value="DEBUG">DEBUG</option>
              </select>

              <input
                type="text"
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
                placeholder="Search log messages..."
                className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500"
              />

              <button
                type="submit"
                disabled={modalLoading}
                className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {modalLoading ? 'Loading...' : 'Search'}
              </button>
            </form>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
              {modalError && (
                <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
                  {modalError}
                </div>
              )}

              {modalLoading && modalLogs.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Loading job logs...
                </div>
              ) : modalLogs.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  No logs found for this job.
                </div>
              ) : (
                modalLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge value={entry.level} />
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {entry.module}
                      </span>
                      <span className="ml-auto font-mono text-[11px] text-slate-500">
                        {formatDateTime(entry.createdAt)}
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm text-slate-900 dark:text-slate-100">
                      {entry.message}
                    </div>
                    {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                      <pre className="mt-2 overflow-x-auto rounded bg-slate-100 p-2 font-mono text-[11px] text-slate-700 dark:bg-slate-900 dark:text-slate-400">
                        {JSON.stringify(entry.metadata, null, 2)}
                      </pre>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
              <span>
                Page {modalMeta.page} of {modalMeta.totalPages} ({modalMeta.total} logs)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={modalMeta.page <= 1 || modalLoading}
                  onClick={() =>
                    void loadJobLogs(
                      selectedJob.id,
                      modalMeta.page - 1,
                      modalLevel,
                      modalSearch,
                    )
                  }
                  className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={modalMeta.page >= modalMeta.totalPages || modalLoading}
                  onClick={() =>
                    void loadJobLogs(
                      selectedJob.id,
                      modalMeta.page + 1,
                      modalLevel,
                      modalSearch,
                    )
                  }
                  className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={closeLogsModal}
                  className="ml-2 rounded-lg bg-slate-800 px-3.5 py-1 text-white hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
