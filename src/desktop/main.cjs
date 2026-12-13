'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const {
  app, BrowserWindow, dialog, ipcMain, Menu, net, Notification, powerMonitor, protocol, screen, session, Tray,
} = require('electron');
const { createStore, countPending } = require('../core/store.cjs');
const { restoreWindow, fitBounds, getWindowBounds } = require('./layout.cjs');
const { themes, dataDirectory, loadPreferences, savePreferences } = require('./preferences.cjs');
const { checkReminders, localDay } = require('./reminders.cjs');

const APP_ID = 'com.dayperch.planner';
const LAUNCHER_URL = 'dayperch://launcher/index.html';
const PANEL_URL = 'dayperch://panel/index.html';
const assetRoots = new Map([
  ['launcher', path.join(__dirname, 'launcher')],
  ['panel', path.join(__dirname, '..', 'renderer')],
]);

let launcher;
let panel;
let panelLoaded = false;
let panelRequested = false;
let tray;
let quitting = false;
let preferences;
let saveTimer;
let reminderTimer;
let pending = null;
const activeNotifications = new Set();

protocol.registerSchemesAsPrivileged([
  { scheme: 'dayperch', privileges: { standard: true, secure: true } },
]);

app.setName('Dayleaf');
if (process.platform === 'win32') app.setAppUserModelId(APP_ID);
const dataDir = dataDirectory(app.getPath('appData'), app.isPackaged, process.env.DAYPERCH_DATA_DIR);
fs.mkdirSync(dataDir, { recursive: true });
app.setPath('userData', dataDir);
app.setPath('sessionData', dataDir);
const store = createStore(path.join(dataDir, 'planner.json'));
const preferencesPath = path.join(dataDir, 'desktop.json');

function save() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  try {
    savePreferences(preferencesPath, preferences);
  } catch (error) {
    console.warn('无法保存 Dayleaf 设置。', error.message);
  }
}

function saveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 200);
}

function serveAsset(request) {
  const url = new URL(request.url);
  const root = assetRoots.get(url.hostname);
  if (!root || request.method !== 'GET') return new Response(null, { status: 404 });

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return new Response(null, { status: 400 });
  }

  if (/[\\:\0]/.test(pathname)) return new Response(null, { status: 400 });
  const asset = path.resolve(root, `.${pathname}`);
  const relative = path.relative(root, asset);
  if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    return new Response(null, { status: 404 });
  }

  return net.fetch(pathToFileURL(asset).href);
}

function configureLocalPages() {
  protocol.handle('dayperch', serveAsset);
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
}

function createWindow(kind) {
  const isPanel = kind === 'panel';
  const isMac = process.platform === 'darwin';
  const { bounds, minimum } = restoreWindow(screen, kind, preferences[kind]);
  const win = new BrowserWindow({
    ...bounds,
    title: 'Dayleaf',
    show: false,
    frame: false,
    thickFrame: isPanel,
    alwaysOnTop: !isPanel || preferences.pinned,
    skipTaskbar: true,
    movable: true,
    resizable: isPanel,
    minWidth: minimum.width,
    minHeight: minimum.height,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    acceptFirstMouse: true,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: isMac && isPanel,
    roundedCorners: isMac && isPanel,
    ...(isMac && isPanel ? {
      vibrancy: 'under-window',
      visualEffectState: 'active',
    } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload-' + kind + '.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  if (isPanel && process.platform === 'win32' && Number(require('node:os').release().split('.')[2]) >= 22621) {
    // Windows 11 22H2+. Keep the translucent CSS surface on older systems.
    try {
      win.setBackgroundMaterial('acrylic');
    } catch (error) {
      console.warn('未启用系统背景材质。', error.message);
    }
  }
  if (isMac) win.setVisibleOnAllWorkspaces(true);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-frame-navigate', (event) => event.preventDefault());
  return win;
}

// Keep the user's chosen geometry separate from temporary adjustments when
// a monitor is unplugged or its work area changes.
function layoutWindows() {
  if (quitting) return;
  for (const [kind, win] of [['launcher', launcher], ['panel', panel]]) {
    if (!win) continue;
    const { bounds, minimum } = restoreWindow(screen, kind, preferences[kind]);
    win.setMinimumSize(minimum.width, minimum.height);
    win.setBounds(bounds);
  }
}

function rememberPanel() {
  if (!panel || quitting) return;
  const current = panel.getBounds();
  const { bounds } = restoreWindow(screen, 'panel', preferences.panel);
  if (Object.keys(bounds).every(key => bounds[key] === current[key])) return;
  preferences.panel = current;
  saveSoon();
}

function resizePanel({ width, height }) {
  if (!Number.isFinite(width) || !Number.isFinite(height)) return;
  const bounds = panel.getBounds();
  const area = screen.getDisplayMatching(bounds).workArea;
  const { minimum } = getWindowBounds(area);
  const next = fitBounds(area, {
    ...bounds,
    width: Math.min(Math.round(width), area.x + area.width - bounds.x),
    height: Math.min(Math.round(height), area.y + area.height - bounds.y),
  }, minimum);
  panel.setBounds(next);
  rememberPanel();
}

function moveLauncher({ x, y }) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) >= 1e6 || Math.abs(y) >= 1e6) return;
  const rect = { ...launcher.getBounds(), x: Math.round(x), y: Math.round(y) };
  const { bounds } = restoreWindow(screen, 'launcher', rect);
  launcher.setBounds(bounds);
  preferences.launcher = bounds;
  saveSoon();
}

function syncLauncher() {
  if (launcher && !launcher.webContents.isLoadingMainFrame()) {
    launcher.webContents.send('dayperch:panel-visibility', panelRequested);
    launcher.webContents.send('dayperch:theme', preferences.theme);
    launcher.webContents.send('dayperch:count', pending);
  }
}

function notify(task) {
  if (!Notification.isSupported()) return false;
  try {
    const alert = new Notification({ title: task.title, body: 'Dayleaf · ' + task.dueAt.replace('T', ' ') });
    const release = () => activeNotifications.delete(alert);
    activeNotifications.add(alert);
    alert.once('click', () => {
      release();
      if (!quitting) showPanel();
    });
    alert.once('close', release);
    alert.once('failed', release);
    alert.show();
    return true;
  } catch (error) {
    console.warn('无法显示 Dayleaf 提醒。', error.message);
    return false;
  }
}

function refreshToday() {
  if (quitting) return;
  const now = new Date();
  try {
    const snapshot = store.getDay(localDay(now));
    pending = countPending(snapshot);
    if (checkReminders(snapshot.tasks, now.getTime(), preferences.sent, notify)) save();
  } catch (error) {
    // A failed refresh must not report a successful mutation as a failed one.
    pending = null;
    console.warn('无法刷新 Dayleaf 待办。', error.message);
  }
  syncLauncher();
}

function tick() {
  clearTimeout(reminderTimer);
  if (quitting) return;
  refreshToday();
  // Re-align every time so a resume or clock change cannot shift midnight.
  reminderTimer = setTimeout(tick, 60_000 - Date.now() % 60_000);
}

const showItem = { label: '显示待办', click: showPanel };
const recoverItem = { label: '显示悬浮球', click: bringBackLauncher };
const quitItem = { label: '退出 Dayleaf', click: () => app.quit() };

function hideLauncher() {
  if (!launcher || !launcher.isVisible()) return;
  // Create a recovery route before hiding the last visible window.
  if (!tray) {
    const icon = process.platform === 'darwin' ? 'leafTemplate.png' : 'leaf.png';
    tray = new Tray(path.join(__dirname, icon));
    tray.setToolTip('Dayleaf');
    tray.setContextMenu(Menu.buildFromTemplate([recoverItem, showItem, { type: 'separator' }, quitItem]));
    if (process.platform !== 'darwin') tray.on('click', bringBackLauncher);
  }
  launcher.hide();
}

function loadLauncher() {
  if (launcher) return;
  const win = createWindow('launcher');
  launcher = win;
  const menu = Menu.buildFromTemplate([
    showItem,
    { label: '移回右上角', click: () => {
      preferences.launcher = null;
      win.setBounds(restoreWindow(screen, 'launcher', null).bounds);
      save();
    } },
    { label: '隐藏悬浮球', click: hideLauncher },
    { type: 'separator' },
    quitItem,
  ]);

  win.webContents.on('context-menu', () => menu.popup({ window: win }));
  win.on('close', (event) => {
    if (quitting) return;
    event.preventDefault();
    app.quit();
  });
  win.on('closed', () => { launcher = undefined; });

  win.loadURL(LAUNCHER_URL).then(() => {
    if (launcher !== win || quitting) return;
    syncLauncher();
    win.showInactive();
  }).catch((error) => {
    if (launcher === win && !quitting) {
      dialog.showErrorBox('Dayleaf 启动失败', error.message);
      app.quit();
    }
  });
}

function loadPanel() {
  const win = createWindow('panel');
  panel = win;
  panelLoaded = false;
  win.on('move', rememberPanel);
  win.on('resize', rememberPanel);

  win.on('close', (event) => {
    if (quitting) return;
    event.preventDefault();
    hidePanel();
  });
  win.on('closed', () => {
    panel = undefined;
    panelLoaded = false;
    panelRequested = false;
    if (!quitting) syncLauncher();
  });
  win.webContents.on('render-process-gone', () => {
    if (panel === win && !quitting) win.destroy();
  });

  win.loadURL(PANEL_URL).then(() => {
    if (panel !== win || quitting) return;
    panelLoaded = true;
    if (panelRequested) win.show();
  }).catch((error) => {
    if (panel === win && !quitting) {
      win.destroy();
      dialog.showErrorBox('暂时无法打开 Dayleaf 面板', error.message);
    }
  });
}

function showPanel() {
  panelRequested = true;
  if (!panel) loadPanel();
  if (panelLoaded) panel.show();
  syncLauncher();
}

function hidePanel() {
  panelRequested = false;
  panel?.hide();
  syncLauncher();
}

function registerHandlers() {
  function handle(channel, getWindow, url, execute) {
    ipcMain.handle('dayperch:' + channel, (event, input) => {
      const contents = getWindow()?.webContents;
      const frame = event.senderFrame;
      if (!contents || !frame || event.sender !== contents || frame !== contents.mainFrame || frame.url !== url) {
        throw new Error('无法验证 Dayleaf 窗口。');
      }
      return execute(input);
    });
  }

  const panelHandler = (channel, execute) => handle(channel, () => panel, PANEL_URL, execute);
  panelHandler('get-day', (day) => store.getDay(day));
  panelHandler('mutate', (action) => {
    const result = store.mutate(action);
    refreshToday();
    return result;
  });
  panelHandler('hide-panel', hidePanel);
  panelHandler('hide-launcher', hideLauncher);
  panelHandler('resize-panel', resizePanel);
  panelHandler('get-pinned', () => preferences.pinned);
  panelHandler('set-pinned', (pinned) => {
    if (typeof pinned !== 'boolean') throw new Error('无效的置顶设置。');
    panel.setAlwaysOnTop(pinned);
    preferences.pinned = pinned;
    save();
    return pinned;
  });
  panelHandler('set-theme', (theme) => {
    if (themes.includes(theme) && theme !== preferences.theme) {
      preferences.theme = theme;
      save();
      syncLauncher();
    }
  });
  panelHandler('quit', () => { setImmediate(() => app.quit()); });
  handle('move-launcher', () => launcher, LAUNCHER_URL, moveLauncher);
  handle('toggle-panel', () => launcher, LAUNCHER_URL, () => {
    if (panelRequested) hidePanel();
    else showPanel();
  });
}

function bringBackLauncher() {
  tray?.destroy();
  tray = undefined;
  if (!launcher) {
    loadLauncher();
    return;
  }
  if (!launcher.webContents.isLoadingMainFrame() && !launcher.isVisible()) launcher.showInactive();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('before-quit', () => {
    quitting = true;
    clearTimeout(reminderTimer);
    if (saveTimer) save();
    tray?.destroy();
  });
  app.on('window-all-closed', () => app.quit());

  app.whenReady().then(() => {
    preferences = loadPreferences(preferencesPath);
    configureLocalPages();
    registerHandlers();
    if (process.platform === 'darwin') {
      Menu.setApplicationMenu(Menu.buildFromTemplate([
        {
          label: 'Dayleaf',
          submenu: [
            showItem, recoverItem,
            { type: 'separator' },
            { role: 'quit', label: '退出 Dayleaf' },
          ],
        },
        { role: 'editMenu', label: '编辑' },
      ]));
    } else {
      Menu.setApplicationMenu(null);
    }
    for (const event of ['display-added', 'display-removed', 'display-metrics-changed']) {
      screen.on(event, layoutWindows);
    }
    app.on('activate', () => {
      if (!quitting) bringBackLauncher();
    });
    app.on('second-instance', () => {
      if (quitting) return;
      bringBackLauncher();
      showPanel();
    });
    powerMonitor.on('resume', tick);
    tick();
    loadLauncher();
  }).catch((error) => {
    dialog.showErrorBox('Dayleaf 启动失败', error.message);
    app.quit();
  });
}
