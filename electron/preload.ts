import { contextBridge, ipcRenderer } from 'electron';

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

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
  openLocalDocument: (filePath: string): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('document:open-local', filePath),
  getAppVersion: (): Promise<string> => ipcRenderer.invoke('updater:get-version'),
  checkForUpdates: (): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('updater:check'),
  quitAndInstallUpdate: (): Promise<void> =>
    ipcRenderer.invoke('updater:quit-and-install'),
  onUpdateStatus: (callback: (event: UpdaterStatusEvent) => void): (() => void) => {
    const listener = (
      _ipcEvent: Electron.IpcRendererEvent,
      payload: UpdaterStatusEvent,
    ) => {
      callback(payload);
    };
    ipcRenderer.on('updater:status', listener);
    return () => {
      ipcRenderer.removeListener('updater:status', listener);
    };
  },
});
