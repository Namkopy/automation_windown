import React, { useState } from 'react';
import { formatDateTime, StatusBadge } from '../components/StatusBadge';
import { useMonitoring } from '../context/MonitoringContext';
import { extractApiErrorMessage } from '../services/api';
import { csxApiService } from '../services/csx-api.service';

export const AutomationPage: React.FC = () => {
  const { status, refreshing, refreshAll } = useMonitoring();
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleStart = async () => {
    setBusyAction('start');
    setFeedback(null);
    try {
      const job = await csxApiService.startAutomation();
      setFeedback({
        type: 'success',
        message: `Started automation job ${job.id}. Click Refresh Progress to update saved backend progress.`,
      });
      await refreshAll();
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setBusyAction(null);
    }
  };

  const handleStop = async () => {
    if (!status?.activeJobId) return;
    setBusyAction('stop');
    setFeedback(null);
    try {
      const res = await csxApiService.stopAutomation(status.activeJobId);
      setFeedback({ type: 'success', message: res.message });
      await refreshAll();
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRetry = async () => {
    const lastJobId = status?.lastJob?.id;
    if (!lastJobId) return;
    setBusyAction('retry');
    setFeedback(null);
    try {
      const job = await csxApiService.retryAutomation(lastJobId);
      setFeedback({
        type: 'success',
        message: `Started retry job ${job.id}. Click Refresh Progress to check updated status.`,
      });
      await refreshAll();
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setBusyAction(null);
    }
  };

  const isRunning = Boolean(status?.isRunning);
  const isProcessing = isRunning || busyAction === 'start' || busyAction === 'retry';
  const canRetry = Boolean(!isRunning && status?.lastJob?.id);

  const categories = status?.categoryStatuses ?? [];
  const finishedCategories = categories.filter(
    (c) =>
      c.status === 'COMPLETED' ||
      c.status === 'FAILED' ||
      c.status === 'CANCELLED',
  ).length;
  const activeCategory = categories.find((c) => c.status === 'RUNNING');
  const progressPercent =
    categories.length > 0
      ? Math.max(
          isProcessing ? 10 : 0,
          Math.round((finishedCategories / categories.length) * 100),
        )
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
          Automation Control
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Start, stop, retry, and manually refresh CSX publication extraction jobs.
        </p>
      </div>

      {/* Control Buttons */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <button
          type="button"
          onClick={() => void handleStart()}
          disabled={isRunning || busyAction !== null}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
        >
          {busyAction === 'start' && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          )}
          {busyAction === 'start' ? 'Starting...' : 'Start Automation'}
        </button>

        <button
          type="button"
          onClick={() => void handleStop()}
          disabled={!isRunning || busyAction !== null}
          className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-40"
        >
          {busyAction === 'stop' ? 'Stopping...' : 'Stop Automation'}
        </button>

        <button
          type="button"
          onClick={() => void handleRetry()}
          disabled={!canRetry || busyAction !== null}
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-500 disabled:opacity-40"
        >
          {busyAction === 'retry' ? 'Retrying...' : 'Retry Last Job'}
        </button>

        <button
          type="button"
          onClick={() => void refreshAll()}
          disabled={refreshing}
          className="ml-auto rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {refreshing ? 'Refreshing...' : 'Manual Refresh'}
        </button>
      </div>

      {/* Active Processing Banner & Progress Bar */}
      {isProcessing && (
        <div className="rounded-xl border border-blue-300 bg-blue-50/90 p-5 shadow-sm dark:border-blue-800/80 dark:bg-blue-950/40">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600/15 dark:bg-blue-500/20">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent dark:border-blue-400" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-950 dark:text-blue-100">
                  <span>
                    {status?.cancellationRequested
                      ? 'Stopping Automation Safely...'
                      : 'Automation Processing in Progress'}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-blue-700 dark:text-blue-300">
                  {status?.currentStep ||
                    (activeCategory
                      ? `Currently extracting & downloading: ${activeCategory.tabLabel}`
                      : 'Navigating CSX website and preparing category extraction...')}
                  {status?.activeJobId ? ` • Job ${status.activeJobId.slice(0, 8)}...` : ''}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void refreshAll()}
              disabled={refreshing}
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {refreshing ? 'Checking...' : 'Refresh Progress'}
            </button>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs text-blue-800 dark:text-blue-200">
              <span>
                Categories finished: {finishedCategories} / {categories.length || 3} (auto-updating every 2s)
              </span>
              <span className="font-semibold">{progressPercent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-blue-200 dark:bg-blue-950">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500 dark:bg-blue-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Live Step-by-Step Process Monitor */}
      {(status?.steps?.length ?? 0) > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Live Process Steps ({status?.steps.length ?? 0})
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isRunning ? 'Live REST updates active (2s)' : 'Last run trace'}
            </span>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {[...(status?.steps ?? [])].reverse().map((ev, idx) => {
              const dotClass =
                ev.status === 'success'
                  ? 'bg-emerald-500'
                  : ev.status === 'error'
                    ? 'bg-rose-500'
                    : ev.status === 'warn'
                      ? 'bg-amber-500'
                      : ev.status === 'running'
                        ? 'bg-blue-500 animate-pulse'
                        : 'bg-sky-500';
              return (
                <div
                  key={`${ev.timestamp}-${idx}`}
                  className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800/80 dark:bg-slate-950/60"
                >
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-slate-800 dark:text-slate-100">
                      {ev.step}
                    </div>
                    {ev.detail && (
                      <div className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                        {ev.detail}
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-500">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Current / Last Job Status */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Current / Last Job Status
          </h2>
          <StatusBadge
            value={
              status?.isRunning
                ? 'RUNNING'
                : status?.lastJob?.status ?? 'IDLE'
            }
          />
        </div>

        {status?.lastJob ? (
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Job ID
              </div>
              <div className="mt-0.5 font-mono text-xs text-slate-800 dark:text-slate-200">
                {status.lastJob.id}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Trigger
              </div>
              <div className="mt-0.5 text-slate-800 dark:text-slate-200">
                {status.lastJob.triggerType}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Started
              </div>
              <div className="mt-0.5 text-slate-800 dark:text-slate-200">
                {formatDateTime(status.lastJob.startedAt)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Finished
              </div>
              <div className="mt-0.5 text-slate-800 dark:text-slate-200">
                {formatDateTime(status.lastJob.finishedAt)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Found
              </div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                {status.lastJob.totalFound}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Downloaded
              </div>
              <div className="mt-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                {status.lastJob.totalDownloaded}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Skipped
              </div>
              <div className="mt-0.5 font-semibold text-slate-700 dark:text-slate-300">
                {status.lastJob.totalSkipped}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Failed
              </div>
              <div className="mt-0.5 font-semibold text-rose-600 dark:text-rose-400">
                {status.lastJob.totalFailed}
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            No automation jobs have been executed yet.
          </p>
        )}
      </div>

      {/* Per-Category Status */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
          Publication Category Status
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat.category}
              className={`rounded-lg border p-4 transition-colors ${
                cat.status === 'RUNNING'
                  ? 'border-blue-400 bg-blue-50/70 dark:border-blue-600 dark:bg-blue-950/30'
                  : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {cat.status === 'RUNNING' && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent dark:border-blue-400" />
                  )}
                  <span>{cat.tabLabel}</span>
                </div>
                <StatusBadge value={cat.status} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div>
                  Found:{' '}
                  <span className="text-slate-800 dark:text-slate-200">
                    {cat.found}
                  </span>
                </div>
                <div>
                  Downloaded:{' '}
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {cat.downloaded}
                  </span>
                </div>
                <div>
                  Skipped:{' '}
                  <span className="text-slate-700 dark:text-slate-300">
                    {cat.skipped}
                  </span>
                </div>
                <div>
                  Failed:{' '}
                  <span className="text-rose-600 dark:text-rose-400">
                    {cat.failed}
                  </span>
                </div>
              </div>
              {cat.errorMessage && (
                <div className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                  {cat.errorMessage}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
