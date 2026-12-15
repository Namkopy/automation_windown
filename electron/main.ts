import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { autoUpdater } from 'electron-updater';
import * as fs from 'fs';
import * as path from 'path';

const isDev = !app.isPackaged;
const ALLOWED_DOCUMENT_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.zip',
]);

let mainWindowRef: BrowserWindow | null = null;

interface UpdaterStatusEvent {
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

function sendUpdateStatus(payload: UpdaterStatusEvent): void {
  if (mainWindowRef && !mainWindowRef.isDestroyed()) {
    mainWindowRef.webContents.send('updater:status', payload);
  }
}

function setupAutoUpdater(): void {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus({
      state: 'checking',
      message: 'Checking GitHub Releases for updates...',
    });
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdateStatus({
      state: 'available',
      version: info.version,
      message: `Update v${info.version} found. Downloading in background...`,
    });
  });

  autoUpdater.on('update-not-available', (info) => {
    sendUpdateStatus({
      state: 'not-available',
      version: info.version,
      message: 'You are already running the latest version.',
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendUpdateStatus({
      state: 'downloading',
      percent: Math.round(progress.percent),
      message: `Downloading update (${Math.round(progress.percent)}%)...`,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateStatus({
      state: 'downloaded',
      version: info.version,
      percent: 100,
      message: `Update v${info.version} is ready to install.`,
    });

    if (mainWindowRef && !mainWindowRef.isDestroyed()) {
      void dialog
        .showMessageBox(mainWindowRef, {
          type: 'info',
          title: 'Update Ready',
          message: `CSX Monitoring Desktop v${info.version} has been downloaded.`,
          detail: 'Restart the application now to install the update?',
          buttons: ['Restart Now', 'Later'],
          defaultId: 0,
          cancelId: 1,
        })
        .then((result) => {
          if (result.response === 0) {
            autoUpdater.quitAndInstall();
          }
        });
    }
  });

  autoUpdater.on('error', (err) => {
    sendUpdateStatus({
      state: 'error',
      message: err?.message || 'Update check failed',
    });
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle(
    'document:open-local',
    async (_event, rawFilePath: unknown): Promise<{ ok: boolean; error?: string }> => {
      if (typeof rawFilePath !== 'string' || !rawFilePath.trim()) {
        return { ok: false, error: 'Invalid file path' };
      }

      const resolvedPath = path.resolve(rawFilePath.trim());
      const ext = path.extname(resolvedPath).toLowerCase();

      if (!ALLOWED_DOCUMENT_EXTENSIONS.has(ext)) {
        return {
          ok: false,
          error: `Opening file type "${ext || 'unknown'}" is not permitted`,
        };
      }

      if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) {
        return {
          ok: false,
          error: `Local file not found: ${resolvedPath}`,
        };
      }

      const shellError = await shell.openPath(resolvedPath);
      if (shellError) {
        return { ok: false, error: shellError };
      }

      return { ok: true };
    },
  );

  ipcMain.handle('updater:get-version', () => app.getVersion());

  ipcMain.handle(
    'updater:check',
    async (): Promise<{ ok: boolean; error?: string }> => {
      if (isDev) {
        sendUpdateStatus({
          state: 'not-available',
          version: app.getVersion(),
          message: 'Auto-update checks run only in packaged Windows builds.',
        });
        return { ok: true };
      }
      try {
        await autoUpdater.checkForUpdates();
        return { ok: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        sendUpdateStatus({ state: 'error', message });
        return { ok: false, error: message };
      }
    },
  );

  ipcMain.handle('updater:quit-and-install', () => {
    if (!isDev) {
      autoUpdater.quitAndInstall();
    }
  });
}

function createMainWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1080,
    minHeight: 720,
    title: 'CSX Monitoring Desktop',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindowRef = mainWindow;

  // Prevent renderer from opening arbitrary external popups or navigating away
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    const allowedDevOrigin = 'http://127.0.0.1:5173';
    if (isDev && targetUrl.startsWith(allowedDevOrigin)) {
      return;
    }
    if (!isDev && targetUrl.startsWith('file://')) {
      return;
    }
    event.preventDefault();
  });

  if (isDev) {
    void mainWindow.loadURL('http://127.0.0.1:5173');
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    if (!isDev) {
      void autoUpdater.checkForUpdates().catch(() => undefined);
    }
  });
}

app.whenReady().then(() => {
  setupAutoUpdater();
  registerIpcHandlers();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
