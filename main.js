const {
  app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme,
} = require('electron');
const path = require('path');
const fs = require('fs');

// ==================== 全局状态 ====================
let mainWindow = null;
let recentFiles = [];
const MAX_RECENT_FILES = 10;
const RECENT_FILES_PATH = path.join(app.getPath('userData'), 'recent-files.json');

// ==================== 最近文件管理 ====================
function loadRecentFiles() {
  try {
    if (fs.existsSync(RECENT_FILES_PATH)) {
      recentFiles = JSON.parse(fs.readFileSync(RECENT_FILES_PATH, 'utf-8'));
    }
  } catch { recentFiles = []; }
}

function saveRecentFiles() {
  try {
    const dir = path.dirname(RECENT_FILES_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(RECENT_FILES_PATH, JSON.stringify(recentFiles), 'utf-8');
  } catch { /* ignore */ }
}

function addRecentFile(filePath) {
  recentFiles = recentFiles.filter(f => f !== filePath);
  recentFiles.unshift(filePath);
  if (recentFiles.length > MAX_RECENT_FILES) recentFiles.pop();
  saveRecentFiles();
  if (mainWindow) {
    mainWindow.webContents.send('recent-files-changed', [...recentFiles]);
  }
}

// ==================== 窗口创建 ====================
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    title: '数据可视化工具',
    backgroundColor: '#f0f2f5',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.loadFile('index.html');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // 阻止外部导航
  mainWindow.webContents.on('will-navigate', (e) => e.preventDefault());
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  // 最大化/还原状态通知
  mainWindow.on('maximize', () => mainWindow.webContents.send('maximize-change', true));
  mainWindow.on('unmaximize', () => mainWindow.webContents.send('maximize-change', false));
}

// ==================== 应用菜单 ====================
function createMenu() {
  const recentFilesSubmenu = [];
  function updateRecentFilesMenu() {
    recentFilesSubmenu.length = 0;
    if (recentFiles.length === 0) {
      recentFilesSubmenu.push({ label: '无最近文件', enabled: false });
    } else {
      recentFiles.forEach((file, i) => {
        recentFilesSubmenu.push({
          label: `${i + 1}. ${path.basename(file)}`,
          toolTip: file,
          click: () => openProjectFile(file),
        });
      });
      recentFilesSubmenu.push({ type: 'separator' });
      recentFilesSubmenu.push({
        label: '清除最近文件',
        click: () => { recentFiles = []; saveRecentFiles(); createMenu(); },
      });
    }
  }
  updateRecentFilesMenu();

  const template = [
    {
      label: '文件',
      submenu: [
        { label: '新建项目', accelerator: 'CmdOrCtrl+N', click: () => mainWindow?.webContents.send('menu-action', 'newProject') },
        { label: '打开项目...', accelerator: 'CmdOrCtrl+O', click: () => mainWindow?.webContents.send('menu-action', 'openProject') },
        { label: '保存项目', accelerator: 'CmdOrCtrl+S', click: () => mainWindow?.webContents.send('menu-action', 'saveProject') },
        { label: '另存为...', accelerator: 'CmdOrCtrl+Shift+S', click: () => mainWindow?.webContents.send('menu-action', 'saveProjectAs') },
        { type: 'separator' },
        { label: '最近文件', submenu: recentFilesSubmenu },
        { type: 'separator' },
        { label: '导入文件...', accelerator: 'CmdOrCtrl+I', click: () => mainWindow?.webContents.send('menu-action', 'importFile') },
        { label: '导出图片...', accelerator: 'CmdOrCtrl+E', click: () => mainWindow?.webContents.send('menu-action', 'exportImage') },
        { type: 'separator' },
        { role: 'quit', label: '退出' },
      ],
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', accelerator: 'CmdOrCtrl+Z', click: () => mainWindow?.webContents.send('menu-action', 'undo') },
        { label: '重做', accelerator: 'CmdOrCtrl+Shift+Z', click: () => mainWindow?.webContents.send('menu-action', 'redo') },
        { type: 'separator' },
        { label: '添加行', accelerator: 'CmdOrCtrl+Shift+R', click: () => mainWindow?.webContents.send('menu-action', 'addRow') },
        { label: '添加列', accelerator: 'CmdOrCtrl+Shift+C', click: () => mainWindow?.webContents.send('menu-action', 'addCol') },
        { type: 'separator' },
        { label: '重置数据', click: () => mainWindow?.webContents.send('menu-action', 'resetData') },
      ],
    },
    {
      label: '视图',
      submenu: [
        { label: '切换深色模式', accelerator: 'CmdOrCtrl+Shift+I', click: () => mainWindow?.webContents.send('menu-action', 'toggleTheme') },
        { type: 'separator' },
        { role: 'toggleDevTools', label: '开发者工具' },
        { role: 'reload', label: '刷新' },
      ],
    },
    {
      label: '图表',
      submenu: [
        { label: '折线图', accelerator: 'CmdOrCtrl+1', click: () => mainWindow?.webContents.send('menu-action', 'setChartType', 'line') },
        { label: '柱状图', accelerator: 'CmdOrCtrl+2', click: () => mainWindow?.webContents.send('menu-action', 'setChartType', 'bar') },
        { label: '条形图', accelerator: 'CmdOrCtrl+3', click: () => mainWindow?.webContents.send('menu-action', 'setChartType', 'horizontalBar') },
        { label: '饼状图', accelerator: 'CmdOrCtrl+4', click: () => mainWindow?.webContents.send('menu-action', 'setChartType', 'pie') },
        { label: '环形图', accelerator: 'CmdOrCtrl+5', click: () => mainWindow?.webContents.send('menu-action', 'setChartType', 'doughnut') },
        { label: '散点图', accelerator: 'CmdOrCtrl+6', click: () => mainWindow?.webContents.send('menu-action', 'setChartType', 'scatter') },
      ],
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '关于',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: '关于',
              message: '数据可视化工具',
              detail: `版本: ${app.getVersion()}\n基于 Electron + Chart.js 构建`,
            });
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ==================== IPC 处理 ====================

// --- 窗口控制 ---
ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize();
  else mainWindow?.maximize();
});
ipcMain.on('window-close', () => mainWindow?.close());
ipcMain.handle('is-maximized', () => mainWindow?.isMaximized() ?? false);
ipcMain.on('show-window-menu', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const menu = Menu.buildFromTemplate([
    { role: 'minimize', label: '最小化' },
    ...(win?.isMaximized()
      ? [{ role: 'unmaximize', label: '还原' }]
      : [{ role: 'maximize', label: '最大化' }]),
    { type: 'separator' },
    { role: 'close', label: '关闭' },
  ]);
  menu.popup({ window: win });
});

// --- 保存项目 ---
ipcMain.handle('save-project', async (_event, projectData) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '保存项目',
    defaultPath: `项目_${new Date().toISOString().slice(0, 10)}.dviz`,
    filters: [
      { name: '可视化数据项目', extensions: ['dviz'] },
      { name: 'JSON 文件', extensions: ['json'] },
    ],
  });
  if (result.canceled || !result.filePath) return { canceled: true };
  try {
    fs.writeFileSync(result.filePath, JSON.stringify(projectData, null, 2), 'utf-8');
    addRecentFile(result.filePath);
    return { success: true, filePath: result.filePath };
  } catch (err) {
    dialog.showErrorBox('保存失败', `无法保存文件:\n${err.message}`);
    return { error: err.message };
  }
});

// --- 打开项目 ---
ipcMain.handle('open-project', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '打开项目',
    filters: [
      { name: '可视化数据项目', extensions: ['dviz', 'json'] },
      { name: '所有文件', extensions: ['*'] },
    ],
    properties: ['openFile'],
  });
  if (result.canceled || result.filePaths.length === 0) return { canceled: true };
  return openProjectFile(result.filePaths[0]);
});

function openProjectFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(content);
    addRecentFile(filePath);
    return { success: true, data, filePath };
  } catch (err) {
    dialog.showErrorBox('打开失败', `无法读取项目文件:\n${err.message}`);
    return { error: err.message };
  }
}

// --- 导出图片 ---
ipcMain.handle('export-image', async (_event, dataUrl) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '导出图表',
    defaultPath: `图表_${new Date().toISOString().slice(0, 10)}.png`,
    filters: [{ name: 'PNG 图片', extensions: ['png'] }],
  });
  if (result.canceled || !result.filePath) return { canceled: true };
  try {
    const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(result.filePath, Buffer.from(base64Data, 'base64'));
    return { success: true, filePath: result.filePath };
  } catch (err) {
    dialog.showErrorBox('导出失败', `无法导出图片:\n${err.message}`);
    return { error: err.message };
  }
});

// --- 右键菜单 ---
ipcMain.handle('show-context-menu', async (event, params) => {
  const { row, col, numRows, numCols } = params;
  const template = [
    { label: `单元格 (${row}, ${col})`, enabled: false },
    { type: 'separator' },
    { label: '在上方插入行', click: () => event.sender.send('context-menu-action', 'insertRowAbove', { row }) },
    { label: '在下方插入行', click: () => event.sender.send('context-menu-action', 'insertRowBelow', { row }) },
    { label: '删除行', enabled: row > 0 && numRows > 2, click: () => event.sender.send('context-menu-action', 'deleteRow', { row }) },
    { type: 'separator' },
    { label: '在左侧插入列', click: () => event.sender.send('context-menu-action', 'insertColLeft', { col }) },
    { label: '在右侧插入列', click: () => event.sender.send('context-menu-action', 'insertColRight', { col }) },
    { label: '删除列', enabled: col > 0 && numCols > 2, click: () => event.sender.send('context-menu-action', 'deleteCol', { col }) },
    { type: 'separator' },
    { label: '清空单元格', click: () => event.sender.send('context-menu-action', 'clearCell', { row, col }) },
    { label: '清空行（保留标签）', click: () => event.sender.send('context-menu-action', 'clearRow', { row }) },
    { label: '清空全部数据', click: () => event.sender.send('context-menu-action', 'clearAll') },
  ];
  const menu = Menu.buildFromTemplate(template);
  menu.popup({ window: BrowserWindow.fromWebContents(event.sender) });
});

// --- 系统主题 ---
ipcMain.handle('get-system-theme', () => nativeTheme.shouldUseDarkColors ? 'dark' : 'light');

// --- 获取最近文件 ---
ipcMain.handle('get-recent-files', () => [...recentFiles]);

// ==================== 应用生命周期 ====================

app.whenReady().then(() => {
  loadRecentFiles();
  createWindow();
  createMenu();

  nativeTheme.on('updated', () => {
    if (mainWindow) {
      mainWindow.webContents.send('system-theme-changed', nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
    }
  });

  ipcMain.on('menu-rebuild', () => createMenu());

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  saveRecentFiles();
});
