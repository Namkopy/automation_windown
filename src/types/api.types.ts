export type JobStatus =
  | 'PENDING'
  | 'RUNNING'
  | 'COMPLETED'
  | 'PARTIAL_SUCCESS'
  | 'FAILED'
  | 'CANCELLED';

export type TriggerType = 'MANUAL' | 'SCHEDULED' | 'RETRY' | 'RECOVERY';

export type DocumentCategory =
  | 'STOCKINFO'
  | 'POST_SECURITIES'
  | 'MONTHLY_NEWSLETTER';

export type DocumentStatus = 'PENDING' | 'DOWNLOADED' | 'FAILED' | 'SKIPPED';

export type RunType = 'AUTO' | 'MANUAL';

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export type CategoryRunState =
  | 'IDLE'
  | 'PENDING'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
  timestamp: string;
}

export interface HealthStatus {
  status: 'ok' | 'degraded';
  service: string;
  database: 'connected' | 'disconnected';
  timestamp: string;
}

export interface CategoryProgress {
  category: DocumentCategory;
  tabLabel: string;
  status: CategoryRunState;
  found: number;
  downloaded: number;
  skipped: number;
  failed: number;
  errorMessage?: string;
}

export interface DashboardSummary {
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  totalDownloadedDocuments: number;
  lastExecutionTime: string | null;
}

export interface AutomationJob {
  id: string;
  status: JobStatus;
  triggerType: TriggerType;
  startedAt: string | null;
  finishedAt: string | null;
  totalFound: number;
  totalDownloaded: number;
  totalSkipped: number;
  totalFailed: number;
  errorMessage: string | null;
  createdAt: string;
}

export interface ExecutionStepEvent {
  timestamp: string;
  step: string;
  status: 'info' | 'running' | 'success' | 'warn' | 'error';
  category?: DocumentCategory;
  detail?: string;
}

export interface AutomationStatusResponse {
  isRunning: boolean;
  activeJobId: string | null;
  cancellationRequested: boolean;
  currentStep: string | null;
  steps: ExecutionStepEvent[];
  categoryStatuses: CategoryProgress[];
  summary: DashboardSummary;
  lastJob: Omit<AutomationJob, 'createdAt'> | null;
}

export interface DocumentItem {
  id: string;
  category: DocumentCategory;
  title: string;
  publicationDate: string;
  sourceUrl: string;
  filePath: string | null;
  fileHash: string | null;
  status: DocumentStatus;
  runType: RunType;
  createdAt: string;
  updatedAt: string;
}

export interface AutomationLogItem {
  id: string;
  jobId: string | null;
  level: LogLevel;
  module: string;
  message: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export type ScheduleFrequency =
  | 'DAILY'
  | 'WEEKLY'
  | 'MONTHLY'
  | 'INTERVAL_HOURS'
  | 'CUSTOM_CRON';

export interface AutomationSettings {
  id: string;
  enabled: boolean;
  triggerFrequency: ScheduleFrequency;
  scheduleTime: string;
  scheduleDayOfWeek: number | null;
  scheduleDayOfMonth: number | null;
  intervalHours: number | null;
  cronExpression: string | null;
  timezone: string;
  maxDocumentsPerCategory: number;
  storagePath: string;
  lastTriggeredAt: string | null;
  nextRunAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleStatusInfo {
  enabled: boolean;
  triggerFrequency: ScheduleFrequency;
  scheduleTime: string;
  scheduleDayOfWeek: number | null;
  scheduleDayOfMonth: number | null;
  intervalHours: number | null;
  timezone: string;
  cronExpression: string | null;
  isJobRegistered: boolean;
  lastTriggeredAt: string | null;
  nextRunAt: string | null;
}

export interface SetCronSchedulePayload {
  enabled: boolean;
  triggerFrequency: ScheduleFrequency;
  scheduleTime?: string;
  scheduleDayOfWeek?: number;
  scheduleDayOfMonth?: number;
  intervalHours?: number;
  cronExpression?: string;
  timezone?: string;
}

export interface UpdateSettingsPayload {
  enabled?: boolean;
  triggerFrequency?: ScheduleFrequency;
  scheduleTime?: string;
  scheduleDayOfWeek?: number;
  scheduleDayOfMonth?: number;
  intervalHours?: number;
  cronExpression?: string;
  timezone?: string;
  maxDocumentsPerCategory?: number;
  storagePath?: string;
}
