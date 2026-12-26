const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // ==================== 窗口控制 ====================
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
  isMaximized: () => ipcRenderer.invoke('is-maximized'),
  onMaximizeChange: (callback) => {
    ipcRenderer.on('maximize-change', (_event, maximized) => callback(maximized));
  },
  showWindowMenu: () => ipcRenderer.send('show-window-menu'),

  // ==================== 文件操作 ====================
  saveProject: (data) => ipcRenderer.invoke('save-project', data),
  openProject: () => ipcRenderer.invoke('open-project'),
  exportImage: (dataUrl) => ipcRenderer.invoke('export-image', dataUrl),

  // ==================== 右键菜单 ====================
  showContextMenu: (params) => ipcRenderer.invoke('show-context-menu', params),
  onContextMenuAction: (callback) => {
    ipcRenderer.on('context-menu-action', (_event, action, data) => callback(action, data));
  },

  // ==================== 主题 ====================
  getSystemTheme: () => ipcRenderer.invoke('get-system-theme'),
  onSystemThemeChanged: (callback) => {
    ipcRenderer.on('system-theme-changed', (_event, theme) => callback(theme));
  },

  // ==================== 菜单操作 ====================
  onMenuAction: (callback) => {
    ipcRenderer.on('menu-action', (_event, action, ...args) => callback(action, ...args));
  },

  // ==================== 最近文件 ====================
  getRecentFiles: () => ipcRenderer.invoke('get-recent-files'),
  onRecentFilesChanged: (callback) => {
    ipcRenderer.on('recent-files-changed', (_event, files) => callback(files));
  },
});
