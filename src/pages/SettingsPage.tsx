import React, { useCallback, useEffect, useState } from 'react';
import { formatDateTime, StatusBadge } from '../components/StatusBadge';
import { useMonitoring } from '../context/MonitoringContext';
import {
  extractApiErrorMessage,
  getApiConnectionConfig,
  saveApiConnectionConfig,
} from '../services/api';
import { csxApiService } from '../services/csx-api.service';
import { ScheduleFrequency, ScheduleStatusInfo } from '../types/api.types';
import { UpdaterStatusEvent } from '../vite-env';

const TIME_PRESETS = ['08:00', '12:00', '17:00', '20:00'];
const HOURS_24 = Array.from({ length: 24 }, (_, h) => {
  const padded = String(h).padStart(2, '0');
  const period = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { value: padded, label: `${padded}:xx (${h12} ${period})` };
});
const MINUTES_60 = Array.from({ length: 60 }, (_, m) =>
  String(m).padStart(2, '0'),
);
const COMMON_TIMEZONES = [
  'Asia/Phnom_Penh',
  'Asia/Bangkok',
  'Asia/Singapore',
  'UTC',
];
const DAYS_OF_WEEK = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

export const SettingsPage: React.FC = () => {
  const { refreshAll } = useMonitoring();

  // CRON schedule state
  const [enabled, setEnabled] = useState(true);
  const [triggerFrequency, setTriggerFrequency] =
    useState<ScheduleFrequency>('DAILY');
  const [scheduleTime, setScheduleTime] = useState('08:00');
  const [scheduleDayOfWeek, setScheduleDayOfWeek] = useState(1);
  const [scheduleDayOfMonth, setScheduleDayOfMonth] = useState(1);
  const [intervalHours, setIntervalHours] = useState(6);
  const [customCronExpression, setCustomCronExpression] =
    useState('0 0 8 * * *');
  const [timezone, setTimezone] = useState('Asia/Phnom_Penh');
  const [scheduleStatus, setScheduleStatus] =
    useState<ScheduleStatusInfo | null>(null);

  // Storage & document limit state
  const [storagePath, setStoragePath] = useState('../csx-storage');
  const [maxDocumentsPerCategory, setMaxDocumentsPerCategory] = useState(2);

  // Desktop REST API connection state
  const initialConn = getApiConnectionConfig();
  const [apiBaseUrl, setApiBaseUrl] = useState(initialConn.baseUrl);
  const [apiKey, setApiKey] = useState(initialConn.apiKey);

  const [loading, setLoading] = useState(false);
  const [savingCron, setSavingCron] = useState(false);
  const [savingStorage, setSavingStorage] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [appVersion, setAppVersion] = useState('1.0.0');
  const [updateStatus, setUpdateStatus] = useState<UpdaterStatusEvent | null>(
    null,
  );
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadSettingsAndSchedule = useCallback(async () => {
    setLoading(true);
    try {
      const [s, sched] = await Promise.all([
        csxApiService.getSettings(),
        csxApiService.getScheduleStatus(),
      ]);
      setEnabled(sched.enabled);
      setTriggerFrequency(sched.triggerFrequency);
      setScheduleTime(sched.scheduleTime);
      setScheduleDayOfWeek(sched.scheduleDayOfWeek ?? 1);
      setScheduleDayOfMonth(sched.scheduleDayOfMonth ?? 1);
      setIntervalHours(sched.intervalHours ?? 6);
      setCustomCronExpression(sched.cronExpression || '0 0 8 * * *');
      setTimezone(sched.timezone);
      setStoragePath(s.storagePath);
      setMaxDocumentsPerCategory(s.maxDocumentsPerCategory);
      setScheduleStatus(sched);
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettingsAndSchedule();
  }, [loadSettingsAndSchedule]);

  useEffect(() => {
    if (!window.electronAPI) return;
    void window.electronAPI.getAppVersion().then(setAppVersion);
    return window.electronAPI.onUpdateStatus((event) => {
      setUpdateStatus(event);
      if (event.state !== 'checking') {
        setCheckingUpdate(false);
      }
    });
  }, []);

  const handleCheckForUpdates = async () => {
    if (!window.electronAPI) {
      setUpdateStatus({
        state: 'error',
        message: 'Auto-updater is available inside the Electron desktop app.',
      });
      return;
    }
    setCheckingUpdate(true);
    await window.electronAPI.checkForUpdates();
    setCheckingUpdate(false);
  };

  const handleSaveCronSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCron(true);
    setFeedback(null);
    try {
      const liveSchedule = await csxApiService.setCronSchedule({
        enabled,
        triggerFrequency,
        scheduleTime,
        scheduleDayOfWeek: Number(scheduleDayOfWeek),
        scheduleDayOfMonth: Number(scheduleDayOfMonth),
        intervalHours: Number(intervalHours),
        cronExpression:
          triggerFrequency === 'CUSTOM_CRON'
            ? customCronExpression.trim()
            : undefined,
        timezone: timezone.trim(),
      });
      setScheduleStatus(liveSchedule);
      if (liveSchedule.cronExpression) {
        setCustomCronExpression(liveSchedule.cronExpression);
      }
      setFeedback({
        type: 'success',
        message: liveSchedule.enabled
          ? `CRON auto-run saved (${liveSchedule.triggerFrequency}: ${liveSchedule.cronExpression}). Next run: ${formatDateTime(liveSchedule.nextRunAt)}.`
          : 'Auto-run CRON schedule disabled on the API.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setSavingCron(false);
    }
  };

  const handleSaveStorageSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStorage(true);
    setFeedback(null);
    try {
      const updated = await csxApiService.updateSettings({
        storagePath: storagePath.trim(),
        maxDocumentsPerCategory: Number(maxDocumentsPerCategory),
      });
      setStoragePath(updated.storagePath);
      setMaxDocumentsPerCategory(updated.maxDocumentsPerCategory);
      setFeedback({
        type: 'success',
        message: 'Storage directory and document limit settings saved.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setSavingStorage(false);
    }
  };

  const handleSaveConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingConn(true);
    setFeedback(null);
    saveApiConnectionConfig(apiBaseUrl, apiKey);
    try {
      const health = await csxApiService.getHealth();
      await Promise.all([refreshAll(), loadSettingsAndSchedule()]);
      setFeedback({
        type: 'success',
        message: `Connected to ${health.service} (${health.status}, DB: ${health.database}).`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setTestingConn(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white';

  const needsTimeInput =
    triggerFrequency === 'DAILY' ||
    triggerFrequency === 'WEEKLY' ||
    triggerFrequency === 'MONTHLY';

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
          Settings & Auto-Run CRON Schedule
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Configure automatic NestJS CRON execution (Daily, Weekly, Monthly, Hourly, or Custom CRON), storage path, and API connection.
        </p>
      </div>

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

      {/* Live Auto-Run Cron Status Banner */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Live API CRON Scheduler Status
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Runs automatically inside the NestJS API service even when this desktop app is closed.
            </p>
          </div>
          <StatusBadge
            value={
              scheduleStatus?.enabled && scheduleStatus?.isJobRegistered
                ? 'COMPLETED'
                : 'IDLE'
            }
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-slate-500 dark:text-slate-400">Trigger Mode</div>
            <div className="mt-1 font-semibold text-slate-900 dark:text-white">
              {scheduleStatus?.enabled
                ? scheduleStatus.triggerFrequency.replace(/_/g, ' ')
                : 'DISABLED'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-slate-500 dark:text-slate-400">CRON Expression</div>
            <div className="mt-1 font-mono font-semibold text-blue-600 dark:text-blue-400">
              {scheduleStatus?.cronExpression || '—'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-slate-500 dark:text-slate-400">Last Triggered</div>
            <div className="mt-1 font-medium text-slate-800 dark:text-slate-200">
              {formatDateTime(scheduleStatus?.lastTriggeredAt, scheduleStatus?.timezone)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-slate-500 dark:text-slate-400">Next Run At ({scheduleStatus?.timezone || timezone})</div>
            <div className="mt-1 font-semibold text-emerald-600 dark:text-emerald-400">
              {formatDateTime(scheduleStatus?.nextRunAt, scheduleStatus?.timezone)}
            </div>
          </div>
        </div>
      </div>

      {/* Auto-Run CRON Schedule Form (POST /api/settings/cron) */}
      <form
        onSubmit={(e) => void handleSaveCronSchedule(e)}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Auto-Run CRON Configuration
        </h2>

        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">
              Enable Auto-Run CRON Schedule
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Activates or pauses the NestJS Schedule cron job immediately.
            </div>
          </div>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            disabled={loading}
            className="h-5 w-5 accent-blue-600"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Trigger Frequency
            </label>
            <select
              value={triggerFrequency}
              onChange={(e) =>
                setTriggerFrequency(e.target.value as ScheduleFrequency)
              }
              disabled={loading}
              className={inputClass}
            >
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
              <option value="INTERVAL_HOURS">Every N Hours</option>
              <option value="CUSTOM_CRON">Custom CRON Expression</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Timezone
            </label>
            <input
              type="text"
              list="csx-timezones"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              disabled={loading}
              required
              className={inputClass}
            />
            <datalist id="csx-timezones">
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz} />
              ))}
            </datalist>
          </div>
        </div>

        {/* Conditional Schedule Controls */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {needsTimeInput && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Execution Time (24h: AM 00:00–11:59, PM 12:00–23:59)
              </label>
              <div className="mt-1 flex items-center gap-2">
                <select
                  value={(scheduleTime.split(':')[0] || '08').padStart(2, '0')}
                  onChange={(e) => {
                    const mins = (scheduleTime.split(':')[1] || '00').padStart(2, '0');
                    setScheduleTime(`${e.target.value}:${mins}`);
                  }}
                  disabled={loading}
                  className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {HOURS_24.map((h) => (
                    <option key={h.value} value={h.value}>
                      {h.label}
                    </option>
                  ))}
                </select>
                <span className="font-bold text-slate-500">:</span>
                <select
                  value={(scheduleTime.split(':')[1] || '00').padStart(2, '0')}
                  onChange={(e) => {
                    const hrs = (scheduleTime.split(':')[0] || '08').padStart(2, '0');
                    setScheduleTime(`${hrs}:${e.target.value}`);
                  }}
                  disabled={loading}
                  className="w-24 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {MINUTES_60.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setScheduleTime(preset)}
                    className={`rounded border px-2 py-0.5 text-xs ${
                      scheduleTime === preset
                        ? 'border-blue-500 bg-blue-600 text-white'
                        : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          {triggerFrequency === 'WEEKLY' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Day of Week
              </label>
              <select
                value={scheduleDayOfWeek}
                onChange={(e) => setScheduleDayOfWeek(Number(e.target.value))}
                disabled={loading}
                className={inputClass}
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {triggerFrequency === 'MONTHLY' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Day of Month (1–28)
              </label>
              <input
                type="number"
                min={1}
                max={28}
                value={scheduleDayOfMonth}
                onChange={(e) => setScheduleDayOfMonth(Number(e.target.value))}
                disabled={loading}
                required
                className={inputClass}
              />
            </div>
          )}

          {triggerFrequency === 'INTERVAL_HOURS' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Run Every N Hours (1–24)
              </label>
              <input
                type="number"
                min={1}
                max={24}
                value={intervalHours}
                onChange={(e) => setIntervalHours(Number(e.target.value))}
                disabled={loading}
                required
                className={inputClass}
              />
            </div>
          )}

          {triggerFrequency === 'CUSTOM_CRON' && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Custom CRON Expression (6-field with seconds or 5-field)
              </label>
              <input
                type="text"
                value={customCronExpression}
                onChange={(e) => setCustomCronExpression(e.target.value)}
                disabled={loading}
                required
                placeholder="0 0 8 * * 1-5"
                className={`${inputClass} font-mono`}
              />
              <p className="mt-1 text-xs text-slate-500">
                Examples: <code>0 0 8 * * *</code> (daily 08:00),{' '}
                <code>0 0 8 * * 1-5</code> (weekdays 08:00),{' '}
                <code>0 */30 * * * *</code> (every 30 min).
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="submit"
            disabled={loading || savingCron}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {savingCron ? 'Applying CRON...' : 'Set Auto-Run CRON'}
          </button>
        </div>
      </form>

      {/* Storage & Document Limits Form */}
      <form
        onSubmit={(e) => void handleSaveStorageSettings(e)}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Storage & Download Limits
        </h2>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Storage Directory (PATH_FILE)
          </label>
          <input
            type="text"
            value={storagePath}
            onChange={(e) => setStoragePath(e.target.value)}
            disabled={loading}
            required
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Maximum Documents Per Category (1–10)
          </label>
          <input
            type="number"
            min={1}
            max={10}
            value={maxDocumentsPerCategory}
            onChange={(e) => setMaxDocumentsPerCategory(Number(e.target.value))}
            disabled={loading}
            required
            className="mt-1 w-32 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="submit"
            disabled={loading || savingStorage}
            className="rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            {savingStorage ? 'Saving...' : 'Save Storage Settings'}
          </button>
        </div>
      </form>

      {/* Desktop API Connection Settings */}
      <form
        onSubmit={(e) => void handleSaveConnection(e)}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Desktop REST API Connection
        </h2>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            API Base URL
          </label>
          <input
            type="url"
            value={apiBaseUrl}
            onChange={(e) => setApiBaseUrl(e.target.value)}
            required
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            API Key (X-API-Key)
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            required
            className={`${inputClass} font-mono`}
          />
        </div>

        <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="submit"
            disabled={testingConn}
            className="rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            {testingConn ? 'Testing...' : 'Save & Test Connection'}
          </button>
        </div>
      </form>

      {/* Application Auto-Updates (GitHub Releases) */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Application Updates (GitHub Releases)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current Version: <span className="font-mono font-semibold">v{appVersion}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCheckForUpdates()}
              disabled={checkingUpdate}
              className="rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
            >
              {checkingUpdate ? 'Checking...' : 'Check for Updates'}
            </button>
            {updateStatus?.state === 'downloaded' && (
              <button
                type="button"
                onClick={() => void window.electronAPI?.quitAndInstallUpdate()}
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                Restart &amp; Install
              </button>
            )}
          </div>
        </div>
        {updateStatus?.message && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
            {updateStatus.message}
          </div>
        )}
      </div>
    </div>
  );
};
