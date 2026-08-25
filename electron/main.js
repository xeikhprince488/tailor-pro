const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { fork } = require('child_process');

let mainWindow = null;
let backendProcess = null;

// Determine persistent application data directory in Windows %APPDATA%
const userDataPath = app.getPath('userData');
const appDataDir = path.join(userDataPath, 'TailorShop');

function initializeAppDataDirectory() {
  const dirs = [
    appDataDir,
    path.join(appDataDir, 'data'),
    path.join(appDataDir, 'backups'),
    path.join(appDataDir, 'logs'),
  ];

  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const dbPath = path.join(appDataDir, 'data', 'dev.db');

  // Try finding template.db — in packaged app it's in resources/
  const templatePaths = [
    path.join(process.resourcesPath || '', 'template.db'),
    path.join(__dirname, 'template.db'),
    path.join(__dirname, '../electron/template.db'),
  ];

  const templateDbPath = templatePaths.find(p => fs.existsSync(p));

  if (!fs.existsSync(dbPath) && templateDbPath) {
    fs.copyFileSync(templateDbPath, dbPath);
    console.log(`[Electron Main] Initialized new production database at: ${dbPath}`);
  }
}

// Initialize persistent directories before starting backend
initializeAppDataDirectory();

const dbPath = path.join(appDataDir, 'data', 'dev.db');
const normalizedDbPath = dbPath.replace(/\\/g, '/');

// Set production environment variables
process.env.DATABASE_URL = `file:${normalizedDbPath}`;
process.env.APPDATA_DIR = appDataDir;
process.env.PORT = process.env.PORT || '5000';
process.env.NODE_ENV = 'production';

function resolveBackendEntry() {
  // In packaged app: backend is in extraResources → process.resourcesPath/backend/dist/src/server.js
  // In dev (npm start): relative to __dirname
  const candidates = [
    path.join(process.resourcesPath || '', 'backend', 'dist', 'src', 'server.js'),
    path.join(__dirname, '../backend/dist/src/server.js'),
  ];
  return candidates.find(p => fs.existsSync(p)) || null;
}

function startBackendServer() {
  const backendEntry = resolveBackendEntry();
  if (!backendEntry) {
    console.error('[Electron Main] Backend entry point not found. Checked multiple locations.');
    return;
  }

  console.log(`[Electron Main] Starting backend from: ${backendEntry}`);

  backendProcess = fork(backendEntry, [], {
    env: {
      ...process.env,
      DATABASE_URL: `file:${normalizedDbPath}`,
      APPDATA_DIR: appDataDir,
      PORT: process.env.PORT || '5000',
      NODE_ENV: 'production',
    },
    stdio: 'inherit',
  });

  backendProcess.on('exit', (code) => {
    console.log(`[Electron Main] Backend process exited with code ${code}`);
  });
}

function pollBackendHealth(url, maxRetries = 60, intervalMs = 300) {
  return new Promise((resolve, reject) => {
    let retries = 0;
    const check = () => {
      http.get(url, (res) => {
        if (res.statusCode === 200) {
          resolve(true);
        } else {
          retry();
        }
      }).on('error', () => {
        retry();
      });
    };

    const retry = () => {
      retries++;
      if (retries >= maxRetries) {
        reject(new Error('Backend server failed to start within timeout'));
      } else {
        setTimeout(check, intervalMs);
      }
    };

    check();
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1300,
    height: 850,
    minWidth: 1024,
    minHeight: 700,
    title: 'Tailor Pro — Management System',
    icon: path.join(__dirname, 'assets', 'main_logo.ico'),
    // Remove native frame — we use a custom title bar
    frame: false,
    titleBarStyle: 'hidden',
    show: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error(`[Electron Main] Failed to load: ${validatedURL} — ${errorDescription} (${errorCode})`);
  });

  const frontendIndex = path.join(__dirname, '../frontend/dist/index.html');
  if (fs.existsSync(frontendIndex)) {
    await mainWindow.loadFile(frontendIndex);
  } else {
    console.error(`[Electron Main] Frontend build not found at: ${frontendIndex}`);
  }

  // Notify renderer about maximize state changes
  mainWindow.on('maximize', () => {
    if (mainWindow) mainWindow.webContents.send('window-maximize-change', true);
  });
  mainWindow.on('unmaximize', () => {
    if (mainWindow) mainWindow.webContents.send('window-maximize-change', false);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Register IPC handlers
ipcMain.handle('get-app-data-path', () => appDataDir);
ipcMain.handle('get-downloads-path', () => app.getPath('downloads'));

// Custom title bar window controls
ipcMain.handle('window-minimize', () => { if (mainWindow) mainWindow.minimize(); });
ipcMain.handle('window-maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.handle('window-close', () => { if (mainWindow) mainWindow.close(); });
ipcMain.handle('window-is-maximized', () => mainWindow ? mainWindow.isMaximized() : false);

ipcMain.handle('show-save-dialog', async (_event, options) => {
  const defaultOptions = {
    defaultPath: path.join(app.getPath('downloads'), options?.defaultFileName || 'export.csv'),
    ...options,
  };
  return dialog.showSaveDialog(mainWindow, defaultOptions);
});

ipcMain.handle('show-open-dialog', async (_event, options) => {
  return dialog.showOpenDialog(mainWindow, {
    defaultPath: app.getPath('downloads'),
    properties: ['openFile'],
    ...options,
  });
});

app.whenReady().then(async () => {
  startBackendServer();
  const healthUrl = `http://127.0.0.1:${process.env.PORT || '5000'}/api/health`;

  try {
    await pollBackendHealth(healthUrl);
    console.log('[Electron Main] Backend API is ready. Launching UI window...');
  } catch (err) {
    console.error('[Electron Main] Backend health check failed:', err);
  }

  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

function stopBackendProcess() {
  if (backendProcess) {
    console.log('[Electron Main] Shutting down backend process...');
    backendProcess.kill('SIGTERM');
    backendProcess = null;
  }
}

app.on('window-all-closed', () => {
  stopBackendProcess();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  stopBackendProcess();
});
