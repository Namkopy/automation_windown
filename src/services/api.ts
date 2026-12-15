import axios, { AxiosError } from 'axios';

const STORAGE_URL_KEY = 'csx_monitor_api_base_url';
const STORAGE_API_KEY = 'csx_monitor_api_key';

export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3001/api';

export const DEFAULT_API_KEY = import.meta.env.VITE_API_KEY || '';

export function getApiConnectionConfig(): { baseUrl: string; apiKey: string } {
  const storedUrl = localStorage.getItem(STORAGE_URL_KEY);
  const storedKey = localStorage.getItem(STORAGE_API_KEY);
  return {
    baseUrl: (storedUrl && storedUrl.trim()) || DEFAULT_API_BASE_URL,
    apiKey: storedKey !== null ? storedKey : DEFAULT_API_KEY,
  };
}

export function saveApiConnectionConfig(baseUrl: string, apiKey: string): void {
  const trimmedUrl = baseUrl.trim().replace(/\/+$/, '');
  if (trimmedUrl) {
    localStorage.setItem(STORAGE_URL_KEY, trimmedUrl);
  } else {
    localStorage.removeItem(STORAGE_URL_KEY);
  }
  localStorage.setItem(STORAGE_API_KEY, apiKey.trim());
}

export const apiClient = axios.create({
  baseURL: DEFAULT_API_BASE_URL,
  timeout: Number(import.meta.env.VITE_API_TIMEOUT_MS || 15000),
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const { baseUrl, apiKey } = getApiConnectionConfig();
  config.baseURL = baseUrl;
  if (apiKey) {
    config.headers['X-API-Key'] = apiKey;
  } else {
    delete config.headers['X-API-Key'];
  }
  return config;
});

export function extractApiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<{
      error?: { message?: string; details?: unknown };
      message?: string;
    }>;
    const apiMsg = axiosErr.response?.data?.error?.message;
    const details = axiosErr.response?.data?.error?.details;
    if (apiMsg && Array.isArray(details) && details.length > 0) {
      return `${apiMsg}: ${details.join(', ')}`;
    }
    if (apiMsg) {
      return apiMsg;
    }
    if (axiosErr.code === 'ECONNREFUSED' || !axiosErr.response) {
      const { baseUrl } = getApiConnectionConfig();
      return `Cannot connect to CSX Automation API at ${baseUrl}. Ensure the API service is running.`;
    }
    return axiosErr.message;
  }

  return err instanceof Error ? err.message : 'Unexpected request error';
}
