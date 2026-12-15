import {
  ApiEnvelope,
  AutomationJob,
  AutomationLogItem,
  AutomationSettings,
  AutomationStatusResponse,
  DocumentCategory,
  DocumentItem,
  HealthStatus,
  LogLevel,
  PaginationMeta,
  ScheduleStatusInfo,
  SetCronSchedulePayload,
  UpdateSettingsPayload,
} from '../types/api.types';
import { apiClient } from './api';

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
};

export const csxApiService = {
  async getHealth(): Promise<HealthStatus> {
    const res = await apiClient.get<ApiEnvelope<HealthStatus>>('/health');
    return res.data.data;
  },

  async getAutomationStatus(): Promise<AutomationStatusResponse> {
    const res =
      await apiClient.get<ApiEnvelope<AutomationStatusResponse>>(
        '/automation/status',
      );
    return res.data.data;
  },

  async startAutomation(): Promise<AutomationJob> {
    const res =
      await apiClient.post<ApiEnvelope<AutomationJob>>('/automation/start');
    return res.data.data;
  },

  async stopAutomation(
    jobId: string,
  ): Promise<{ jobId: string; status: string; message: string }> {
    const res = await apiClient.post<
      ApiEnvelope<{ jobId: string; status: string; message: string }>
    >(`/automation/stop/${jobId}`);
    return res.data.data;
  },

  async retryAutomation(jobId: string): Promise<AutomationJob> {
    const res = await apiClient.post<ApiEnvelope<AutomationJob>>(
      `/automation/retry/${jobId}`,
    );
    return res.data.data;
  },

  async getJobs(params?: {
    page?: number;
    limit?: number;
    status?: string;
    triggerType?: string;
  }): Promise<PaginatedResponse<AutomationJob>> {
    const res = await apiClient.get<ApiEnvelope<AutomationJob[]>>(
      '/automation/jobs',
      { params },
    );
    return {
      items: res.data.data,
      meta: res.data.meta ?? DEFAULT_META,
    };
  },

  async getDocuments(params?: {
    page?: number;
    limit?: number;
    category?: DocumentCategory | '';
    search?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<PaginatedResponse<DocumentItem>> {
    const cleanParams = Object.fromEntries(
      Object.entries(params ?? {}).filter(
        ([, v]) => v !== '' && v !== undefined && v !== null,
      ),
    );
    const res = await apiClient.get<ApiEnvelope<DocumentItem[]>>('/documents', {
      params: cleanParams,
    });
    return {
      items: res.data.data,
      meta: res.data.meta ?? DEFAULT_META,
    };
  },

  async getLogs(params?: {
    page?: number;
    limit?: number;
    jobId?: string;
    level?: LogLevel | '';
    search?: string;
  }): Promise<PaginatedResponse<AutomationLogItem>> {
    const cleanParams = Object.fromEntries(
      Object.entries(params ?? {}).filter(
        ([, v]) => v !== '' && v !== undefined && v !== null,
      ),
    );
    const res = await apiClient.get<ApiEnvelope<AutomationLogItem[]>>('/logs', {
      params: cleanParams,
    });
    return {
      items: res.data.data,
      meta: res.data.meta ?? DEFAULT_META,
    };
  },

  async getSettings(): Promise<AutomationSettings> {
    const res = await apiClient.get<ApiEnvelope<AutomationSettings>>('/settings');
    return res.data.data;
  },

  async getScheduleStatus(): Promise<ScheduleStatusInfo> {
    const res =
      await apiClient.get<ApiEnvelope<ScheduleStatusInfo>>('/settings/cron');
    return res.data.data;
  },

  async setCronSchedule(
    payload: SetCronSchedulePayload,
  ): Promise<ScheduleStatusInfo> {
    const res = await apiClient.post<ApiEnvelope<ScheduleStatusInfo>>(
      '/settings/cron',
      payload,
    );
    return res.data.data;
  },

  async updateSettings(
    payload: UpdateSettingsPayload,
  ): Promise<AutomationSettings> {
    const res = await apiClient.patch<ApiEnvelope<AutomationSettings>>(
      '/settings',
      payload,
    );
    return res.data.data;
  },
};
