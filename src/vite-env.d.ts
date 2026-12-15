/// <reference types="vite/client" />

export interface UpdaterStatusEvent {
  state:
    | 'idle'
    | 'checking'
    | 'available'
    | 'not-available'
    | 'downloading'
    | 'downloaded'
    | 'error';
  version?: string;
  percent?: number;
  message?: string;
}

interface ElectronAPI {
  platform: string;
  versions: {
    electron: string;
    chrome: string;
    node: string;
  };
  openLocalDocument: (filePath: string) => Promise<{ ok: boolean; error?: string }>;
  getAppVersion: () => Promise<string>;
  checkForUpdates: () => Promise<{ ok: boolean; error?: string }>;
  quitAndInstallUpdate: () => Promise<void>;
  onUpdateStatus: (callback: (event: UpdaterStatusEvent) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
