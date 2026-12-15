# CSX Monitoring Desktop — Windows Deployment Guide

## Build Windows Installer (`.exe`)

```powershell
cd csx-monitoring-desktop
npm.cmd ci
npm.cmd run package:win
```

Output installer is created under `csx-monitoring-desktop/release/`:
- `CSX Monitoring Desktop Setup 1.0.0.exe`

## Clean Windows Machine Installation & Verification

1. Copy `CSX Monitoring Desktop Setup 1.0.0.exe` to the target Windows machine and run the installer.
2. Launch **CSX Monitoring Desktop** from the Start Menu or Desktop shortcut.
3. Open **Settings** → **Desktop REST API Connection**:
   - Set **API Base URL** (e.g. `http://127.0.0.1:3001/api` or your internal API host).
   - Enter the matching **API Key (`X-API-Key`)**.
   - Click **Save & Test Connection** to verify `Connected to csx-automation-api (ok, DB: connected)`.
4. Verify manual refresh behavior:
   - Click **Refresh** in the top bar; confirm status, history, documents, logs, and `Last Refreshed` update.
5. Verify independence:
   - Close **CSX Monitoring Desktop** and confirm `http://127.0.0.1:3001/api/health` remains online and scheduled jobs continue running.

## Automatic Updates via GitHub Releases (`electron-updater`)

1. Set your GitHub repository in `csx-monitoring-desktop/electron-builder.yml`:
   ```yaml
   publish:
     - provider: github
       owner: <your-github-username-or-org>
       repo: csx-monitoring-desktop
   ```
2. Bump `"version"` in `csx-monitoring-desktop/package.json` (e.g. `1.0.0` → `1.0.1`).
3. Set a GitHub Personal Access Token (`repo` scope) in PowerShell and publish:
   ```powershell
   $env:GH_TOKEN="ghp_your_github_token"
   cd csx-monitoring-desktop
   npm.cmd run publish:win
   ```
4. Publish the draft release on GitHub Releases (`latest.yml`, `.exe`, `.blockmap` are uploaded automatically).
5. Installed Desktop apps automatically detect the new release on launch (or via **Settings → Check for Updates**), download it in the background, and show a **Restart & Install Update** button.
