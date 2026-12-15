import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { extractApiErrorMessage } from '../services/api';
import { csxApiService } from '../services/csx-api.service';
import {
  AutomationJob,
  AutomationLogItem,
  AutomationStatusResponse,
  DocumentItem,
  HealthStatus,
} from '../types/api.types';

interface MonitoringContextValue {
  health: HealthStatus | null;
  status: AutomationStatusResponse | null;
  recentJobs: AutomationJob[];
  recentDocuments: DocumentItem[];
  recentLogs: AutomationLogItem[];
  lastRefreshedAt: string | null;
  refreshing: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  refreshStatusOnly: () => Promise<void>;
  clearError: () => void;
}

const MonitoringContext = createContext<MonitoringContextValue | undefined>(
  undefined,
);

export const MonitoringProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [status, setStatus] = useState<AutomationStatusResponse | null>(null);
  const [recentJobs, setRecentJobs] = useState<AutomationJob[]>([]);
  const [recentDocuments, setRecentDocuments] = useState<DocumentItem[]>([]);
  const [recentLogs, setRecentLogs] = useState<AutomationLogItem[]>([]);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wasRunningRef = useRef(false);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const [healthRes, statusRes, jobsRes, docsRes, logsRes] =
        await Promise.all([
          csxApiService.getHealth(),
          csxApiService.getAutomationStatus(),
          csxApiService.getJobs({ page: 1, limit: 20 }),
          csxApiService.getDocuments({ page: 1, limit: 20 }),
          csxApiService.getLogs({ page: 1, limit: 30 }),
        ]);

      setHealth(healthRes);
      setStatus(statusRes);
      setRecentJobs(jobsRes.items);
      setRecentDocuments(docsRes.items);
      setRecentLogs(logsRes.items);
      setLastRefreshedAt(new Date().toISOString());
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setRefreshing(false);
    }
  }, []);

  const refreshStatusOnly = useCallback(async () => {
    try {
      const statusRes = await csxApiService.getAutomationStatus();
      setStatus(statusRes);
      setLastRefreshedAt(new Date().toISOString());
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  }, []);

  // Load once on initial startup
  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  // Live step-by-step REST refresh ONLY while an automation job is actively running.
  // Stops immediately when idle and performs one final refreshAll() on completion.
  useEffect(() => {
    const isCurrentlyRunning = Boolean(status?.isRunning);

    if (wasRunningRef.current && !isCurrentlyRunning) {
      wasRunningRef.current = false;
      void refreshAll();
      return;
    }

    wasRunningRef.current = isCurrentlyRunning;

    if (!isCurrentlyRunning) {
      return;
    }

    const timer = window.setInterval(() => {
      void refreshStatusOnly();
    }, 2000);

    return () => {
      window.clearInterval(timer);
    };
  }, [status?.isRunning, refreshStatusOnly, refreshAll]);

  return (
    <MonitoringContext.Provider
      value={{
        health,
        status,
        recentJobs,
        recentDocuments,
        recentLogs,
        lastRefreshedAt,
        refreshing,
        error,
        refreshAll,
        refreshStatusOnly,
        clearError: () => setError(null),
      }}
    >
      {children}
    </MonitoringContext.Provider>
  );
};

export function useMonitoring(): MonitoringContextValue {
  const ctx = useContext(MonitoringContext);
  if (!ctx) {
    throw new Error('useMonitoring must be used within MonitoringProvider');
  }
  return ctx;
}
