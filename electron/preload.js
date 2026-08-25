const { contextBridge, ipcRenderer } = require('electron');

/**
 * Preload script exposing safe, typed desktop APIs to the React renderer process.
 * Security rules:
 * - contextIsolation is ENABLED
 * - nodeIntegration is DISABLED
 * - No unrestricted Node fs, child_process, shell, or Prisma access
 */
contextBridge.exposeInMainWorld('electronAPI', {
  getAppDataPath: () => ipcRenderer.invoke('get-app-data-path'),
  getDownloadsPath: () => ipcRenderer.invoke('get-downloads-path'),
  showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
  showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),

  // Window controls for custom title bar
  minimizeWindow: () => ipcRenderer.invoke('window-minimize'),
  maximizeWindow: () => ipcRenderer.invoke('window-maximize'),
  closeWindow: () => ipcRenderer.invoke('window-close'),
  isWindowMaximized: () => ipcRenderer.invoke('window-is-maximized'),
  onWindowMaximizeChange: (callback) => {
    ipcRenderer.on('window-maximize-change', (_event, isMaximized) => callback(isMaximized));
  },
});
