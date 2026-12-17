'use strict';
const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  Notification,
  screen,
  powerMonitor,
  ipcMain,
  dialog,
} = require('electron');
const path = require('node:path'),
  fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { profile, nearBall } = require('./profile.cjs');
const { fitBounds, validRect, restoreWindow } = require('../desktop/layout.cjs');
const { loadPreferences, savePreferences } = require('../desktop/preferences.cjs');
const title = 'Dayleaf Glass',
  appId = 'com.dayperch.glass';
app.setName(title);
if (process.platform === 'win32') app.setAppUserModelId(appId);
const dir =
  !app.isPackaged && process.env.DAYPERCH_DATA_DIR
    ? path.resolve(process.env.DAYPERCH_DATA_DIR, 'glass')
    : path.join(app.getPath('appData'), 'Dayleaf Glass');
fs.mkdirSync(dir, { recursive: true });
app.setPath('userData', dir);
app.setPath('sessionData', dir);
const prefFile = path.join(dir, 'desktop.json'),
  icon = path.join(__dirname, '../desktop/leaf.png');
let model,
  prefs,
  tray,
  wide = false,
  quitting = false,
  saveTimer,
  timer,
  hoverTimer,
  exitTimer,
  hold = false,
  inPeek = false,
  inBall = false;
const windows = {},
  urls = {},
  alerts = new Set();
function persist() {
  clearTimeout(saveTimer);
  try {
    savePreferences(prefFile, prefs);
  } catch (err) {
    console.error(err.message);
  }
}
function push(name, value, except) {
  for (const win of Object.values(windows))
    if (win !== except && !win.isDestroyed()) win.webContents.send('glass:change', name, value);
}
function update(except) {
  push('state', model.read(), except);
}
function panelBounds() {
  const previous = validRect(prefs.panel) ? prefs.panel : null;
  const area = (previous ? screen.getDisplayMatching(previous) : screen.getPrimaryDisplay()).workArea;
  const width = Math.min(wide ? 1300 : 480, area.width),
    height = Math.min(wide ? 884 : 786, area.height);
  const center = previous ? previous.x + previous.width / 2 : area.x + area.width / 2;
  const top = previous ? previous.y : area.y + (area.height - height) / 2;
  return fitBounds(
    area,
    { x: Math.round(center - width / 2), y: Math.round(top), width, height },
    { width, height },
  );
}
function placePeek() {
  const ball = windows.ball.getBounds();
  windows.peek.setBounds(nearBall(screen.getDisplayMatching(ball).workArea, ball));
}
function layout() {
  windows.ball.setBounds(restoreWindow(screen, 'launcher', prefs.launcher).bounds);
  windows.panel.setBounds(panelBounds());
  placePeek();
}
function closePeek() {
  clearTimeout(hoverTimer);
  clearTimeout(exitTimer);
  hold = false;
  inPeek = false;
  windows.peek.hide();
  windows.peek.webContents.send('glass:change', 'closed');
}
function leave() {
  clearTimeout(exitTimer);
  exitTimer = setTimeout(() => {
    if (!hold && !inPeek && !inBall) closePeek();
  }, 450);
}
function preview() {
  if (!windows.ball.isVisible()) return;
  placePeek();
  windows.peek.showInactive();
}
function show(today = false) {
  closePeek();
  if (today) windows.panel.webContents.send('glass:change', 'today');
  windows.panel.show();
}
function toggle() {
  if (windows.panel.isVisible()) {
    closePeek();
    windows.panel.hide();
  } else show();
}
function reset() {
  prefs.launcher = null;
  layout();
  windows.ball.showInactive();
  persist();
}
function hide() {
  closePeek();
  windows.ball.hide();
}
const actions = [
  { label: '打开今日清单', click: () => show(true) },
  { label: '重置悬浮球位置', click: reset },
  { label: '隐藏悬浮球', click: hide },
  { type: 'separator' },
  { label: '退出 ' + title, click: () => app.quit() },
];
function notify(t) {
  if (!Notification.isSupported()) return false;
  const n = new Notification({ title: t.title, body: title + ' · ' + t.dueAt.replace('T', ' '), icon });
  alerts.add(n);
  n.once('click', () => show(true));
  for (const event of ['close', 'failed']) n.once(event, () => alerts.delete(n));
  n.show();
  return true;
}
function tick(refresh = true) {
  clearTimeout(timer);
  try {
    const { changed, receipts } = model.tick(Date.now(), prefs.sent, notify);
    if (changed) update();
    if (receipts) persist();
    if (refresh) push('tick');
  } catch (e) {
    console.error(e.message);
  }
  timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
}
function sender(event) {
  return Object.keys(windows).find((k) => {
    let w = windows[k];
    return (
      !w.isDestroyed() &&
      w.webContents === event.sender &&
      event.senderFrame === event.sender.mainFrame &&
      event.senderFrame.url === urls[k]
    );
  });
}
function register() {
  ipcMain.on('glass:read', (e) => {
    e.returnValue = sender(e) ? { ...model.read(), pinned: prefs.pinned } : null;
  });
  ipcMain.on('glass:write', (e, payload) => {
    const who = sender(e);
    if (!['panel', 'peek'].includes(who)) {
      e.returnValue = null;
      return;
    }
    try {
      e.returnValue = model.commit(payload.revision, payload.data);
      update(windows[who]);
      setImmediate(tick, false);
    } catch (err) {
      e.returnValue = { ...model.read(), error: err.message };
    }
  });
  ipcMain.on('glass:command', (e, name, arg) => {
    const who = sender(e);
    if (!who) return;
    if (who === 'ball') {
      if (name === 'toggle') toggle();
      if (name === 'enter') {
        inBall = true;
        clearTimeout(hoverTimer);
        clearTimeout(exitTimer);
        hoverTimer = setTimeout(preview, 260);
      }
      if (name === 'leave') {
        inBall = false;
        clearTimeout(hoverTimer);
        leave();
      }
      if (name === 'move' && [arg?.x, arg?.y].every((v) => Number.isFinite(v) && Math.abs(v) < 1e6)) {
        closePeek();
        let rect = { ...windows.ball.getBounds(), x: Math.round(arg.x), y: Math.round(arg.y) };
        prefs.launcher = restoreWindow(screen, 'launcher', rect).bounds;
        windows.ball.setBounds(prefs.launcher);
        clearTimeout(saveTimer);
        saveTimer = setTimeout(persist, 300);
      }
      if (name === 'preview') preview();
    }
    if (who === 'peek') {
      if (name === 'enter') {
        inPeek = true;
        clearTimeout(exitTimer);
      }
      if (name === 'leave') {
        inPeek = false;
        leave();
      }
      if (name === 'hold') {
        hold = !!arg;
        if (!hold && !inPeek) leave();
      }
      if (name === 'dismiss') closePeek();
      if (name === 'today') show(true);
    }
    if (who !== 'panel') return;
    if (name === 'wide' && wide !== !!arg) {
      wide = !!arg;
      windows.panel.setBounds(panelBounds());
    }
    if (name === 'hide') windows.panel.hide();
    if (name === 'reset') reset();
    if (name === 'pin') {
      prefs.pinned = !prefs.pinned;
      windows.panel.setAlwaysOnTop(prefs.pinned);
      persist();
      push('pin', prefs.pinned);
    }
    if (name === 'quit') app.quit();
  });
}
function create(role) {
  const panel = role === 'panel';
  const win = (windows[role] = new BrowserWindow({
    title,
    icon,
    show: false,
    transparent: true,
    frame: false,
    resizable: false,
    fullscreenable: false,
    maximizable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: !panel || prefs.pinned,
    webPreferences: {
      preload: path.join(__dirname, 'bridge.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
    },
  }));
  if (panel && process.platform === 'darwin') win.setVibrancy('under-window');
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event) => event.preventDefault());
  win.webContents.session.setPermissionRequestHandler((_, __, cb) => cb(false));
  win.on('close', (e) => {
    if (!quitting) {
      e.preventDefault();
      if (role === 'peek') closePeek();
      else win.hide();
    }
  });
  win.webContents.on('render-process-gone', () => {
    if (!quitting) win.reload();
  });
  if (role === 'ball')
    win.webContents.on('context-menu', () => {
      closePeek();
      Menu.buildFromTemplate(actions).popup({ window: win });
    });
  if (panel)
    win.on('moved', () => {
      if (!wide) {
        prefs.panel = win.getBounds();
        persist();
      }
    });
  urls[role] = pathToFileURL(path.join(__dirname, 'ui', 'index.html')).href + '?role=' + role;
  return win.loadURL(urls[role]);
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (tray) show();
  });
  app.on('before-quit', () => {
    quitting = true;
    clearTimeout(timer);
    if (prefs) persist();
    tray?.destroy();
  });
  app
    .whenReady()
    .then(async () => {
      prefs = loadPreferences(prefFile);
      model = profile(path.join(dir, 'tasks.json'));
      register();
      if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
      await Promise.all(['panel', 'peek', 'ball'].map(create));
      tray = new Tray(icon);
      tray.setToolTip(title);
      tray.setContextMenu(Menu.buildFromTemplate(actions));
      tray.on('click', () => show());
      layout();
      tick();
      windows.ball.showInactive();
      show();
      for (const event of ['display-added', 'display-removed', 'display-metrics-changed'])
        screen.on(event, layout);
      powerMonitor.on('resume', tick);
      app.on('activate', () => show());
    })
    .catch((e) => {
      dialog.showErrorBox(title, e.message);
      app.quit();
    });
}
