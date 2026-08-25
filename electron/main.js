const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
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
    path.join(appDataDir, 'assets'),
    path.join(appDataDir, 'assets', 'logo'),
    path.join(appDataDir, 'assets', 'measurements'),
    path.join(appDataDir, 'assets', 'orders'),
    path.join(appDataDir, 'backups'),
    path.join(appDataDir, 'logs'),
  ];

  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const dbPath = path.join(appDataDir, 'data', 'dev.db');
  const templateDbPath = path.join(__dirname, 'template.db');

  // Copy clean empty template database on very first launch if DB does not exist
  if (!fs.existsSync(dbPath) && fs.existsSync(templateDbPath)) {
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

function startBackendServer() {
  const backendEntry = path.join(__dirname, '../backend/dist/server.js');
  if (fs.existsSync(backendEntry)) {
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
  } else {
    console.error(`[Electron Main] Backend entry point not found at: ${backendEntry}`);
  }
}

function pollBackendHealth(url, maxRetries = 40, intervalMs = 250) {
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
    title: 'Tailor Shop Management System',
    icon: path.join(__dirname, 'assets', 'main_logo.ico'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  const frontendIndex = path.join(__dirname, '../frontend/dist/index.html');
  if (fs.existsSync(frontendIndex)) {
    await mainWindow.loadFile(frontendIndex);
  } else {
    console.error(`[Electron Main] Frontend production build not found at: ${frontendIndex}`);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Register IPC handlers
ipcMain.handle('get-app-data-path', () => appDataDir);
ipcMain.handle('get-downloads-path', () => app.getPath('downloads'));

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
  const healthUrl = `http://localhost:${process.env.PORT || '5000'}/api/health`;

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
