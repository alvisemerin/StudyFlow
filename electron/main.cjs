// StudyFlow — Electron main process (CommonJS so it works regardless of package "type")
const { app, BrowserWindow, Tray, Menu, ipcMain, Notification, nativeImage, shell, screen, dialog } = require('electron');
const path = require('path');
const { registerCloudIPC } = require('./cloud.cjs');

const isMac = process.platform === 'darwin';
const DEV_URL = process.env.VITE_DEV_SERVER_URL || (process.argv.includes('--dev') ? 'http://localhost:5173' : undefined);
const ROOT = path.join(__dirname, '..');
const ICON = path.join(ROOT, 'build', 'icon.png');
const TRAY_ICON = path.join(ROOT, 'build', 'tray.png');

let mainWin = null;
let miniWin = null;
let tray = null;
let lastState = null;
let miniWanted = false;
let quitting = false;

// Cloud IPC is registered once, but every handler validates its sender frame.
registerCloudIPC();

if (process.platform === 'win32') app.setAppUserModelId('com.studyflow.app');

const hasInstanceLock = app.requestSingleInstanceLock({ version: app.getVersion() });
if (!hasInstanceLock) {
  console.error(`StudyFlow ${app.getVersion()} was not opened: another StudyFlow process is already running. Quit the existing app completely from its tray menu, then launch this version again. Your data has not been reset.`);
  app.whenReady().then(async () => {
    await dialog.showMessageBox({ type: 'warning', title: `StudyFlow ${app.getVersion()} did not open`, message: 'Another StudyFlow process is already running.', detail: `The existing app was brought forward instead of this ${app.getVersion()} copy. Check its visible version. Stop any active timer, choose Quit StudyFlow from its tray menu, then open this copy again. No progress has been reset.`, buttons: ['OK'] });
    app.exit(1);
  });
} else {
  app.on('second-instance', () => showMain());
}

function load(win, hash) {
  if (DEV_URL) win.loadURL(DEV_URL + (hash ? '#' + hash : ''));
  else win.loadFile(path.join(ROOT, 'dist', 'index.html'), hash ? { hash } : undefined);
}

function createMain() {
  mainWin = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 980,
    minHeight: 640,
    title: `StudyFlow ${app.getVersion()}`,
    icon: ICON,
    show: false,
    backgroundColor: '#F4F5F7',
    autoHideMenuBar: true,
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    trafficLightPosition: isMac ? { x: 14, y: 16 } : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false, // keep timer + audio accurate in background
      spellcheck: true,
    },
  });
  load(mainWin);
  mainWin.once('ready-to-show', () => mainWin.show());
  // external links open in the system browser
  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWin.webContents.on('will-navigate', (e, url) => {
    if (DEV_URL && url.startsWith(DEV_URL)) return;
    if (/^https?:/i.test(url)) { e.preventDefault(); shell.openExternal(url); }
  });
  const refreshMini = () => updateMiniVisibility();
  mainWin.on('minimize', refreshMini);
  mainWin.on('hide', refreshMini);
  mainWin.on('restore', refreshMini);
  mainWin.on('show', refreshMini);
  mainWin.on('focus', refreshMini);
  mainWin.on('blur', refreshMini);
  // Closing hides to tray while a session is running so the timer keeps going
  mainWin.on('close', (e) => {
    if (!quitting && lastState && lastState.status !== 'idle' && tray) {
      e.preventDefault();
      mainWin.hide();
      if (Notification.isSupported()) new Notification({ title: 'StudyFlow is still running', body: 'Your timer keeps going in the tray. Quit from the tray menu.', icon: ICON, silent: true }).show();
    }
  });
  mainWin.on('closed', () => { mainWin = null; if (miniWin) miniWin.destroy(); miniWin = null; });
}

function createMini() {
  const { workArea } = screen.getPrimaryDisplay();
  miniWin = new BrowserWindow({
    width: 300,
    height: 64,
    x: workArea.x + workArea.width - 320,
    y: workArea.y + workArea.height - 90,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: true,
    show: false,
    hasShadow: false,
    fullscreenable: false,
    maximizable: false,
    minimizable: false,
    backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  miniWin.setAlwaysOnTop(true, 'floating');
  if (isMac) miniWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  load(miniWin, 'mini');
  miniWin.webContents.on('did-finish-load', () => { if (lastState) miniWin.webContents.send('mini-state', lastState); });
  miniWin.on('closed', () => { miniWin = null; });
}

function updateMiniVisibility() {
  if (!mainWin) return;
  const mainHidden = !mainWin.isVisible() || mainWin.isMinimized() || !mainWin.isFocused();
  const show = miniWanted && mainHidden;
  if (show) {
    if (!miniWin) createMini();
    if (!miniWin.isVisible()) miniWin.showInactive();
  } else if (miniWin && miniWin.isVisible()) {
    miniWin.hide();
  }
}

function showMain() {
  if (!mainWin) { createMain(); return; }
  if (mainWin.isMinimized()) mainWin.restore();
  mainWin.show();
  mainWin.focus();
}

function sendCommand(cmd) {
  if (mainWin) mainWin.webContents.send('command', cmd);
}

function trayMenu() {
  const st = lastState;
  const active = st && st.status !== 'idle';
  return Menu.buildFromTemplate([
    { label: st ? `${st.time} · ${st.label}` : 'StudyFlow', enabled: false },
    { type: 'separator' },
    { label: 'Open StudyFlow', click: showMain },
    { label: !active ? 'Start focus' : st.status === 'running' ? 'Pause' : 'Resume', click: () => sendCommand(active ? 'toggle' : 'start') },
    { label: 'Skip', enabled: !!active, click: () => sendCommand('skip') },
    { label: 'Stop', enabled: !!active, click: () => sendCommand('stop') },
    { label: 'Open focus screen', click: () => { showMain(); sendCommand('focus-view'); } },
    { type: 'separator' },
    { label: 'Quit StudyFlow', click: () => { quitting = true; app.quit(); } },
  ]);
}

function createTray() {
  try {
    let img = nativeImage.createFromPath(TRAY_ICON);
    if (isMac) img = img.resize({ width: 18, height: 18 });
    tray = new Tray(img);
    tray.setToolTip('StudyFlow');
    tray.setContextMenu(trayMenu());
    tray.on('click', () => (isMac ? tray.popUpContextMenu() : showMain()));
  } catch (e) {
    tray = null; // some Linux desktops have no tray; app still works
  }
}

function buildAppMenu() {
  if (!isMac) { Menu.setApplicationMenu(null); return; }
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' },
    { role: 'editMenu' },
    { label: 'Timer', submenu: [
      { label: 'Start / Pause', accelerator: 'CmdOrCtrl+Shift+Space', click: () => sendCommand('toggle') },
      { label: 'Skip', click: () => sendCommand('skip') },
      { label: 'Stop', click: () => sendCommand('stop') },
      { label: 'Focus screen', accelerator: 'CmdOrCtrl+Shift+F', click: () => { showMain(); sendCommand('focus-view'); } },
    ] },
    { role: 'viewMenu' },
    { role: 'windowMenu' },
  ]));
}

// ---------------- IPC ----------------
let lastTrayKey = '';
ipcMain.on('timer-state', (_e, s) => {
  lastState = s;
  if (miniWin && !miniWin.isDestroyed()) miniWin.webContents.send('mini-state', s);
  if (mainWin) {
    if (s.status === 'idle') mainWin.setProgressBar(-1);
    else mainWin.setProgressBar(Math.max(0.01, Math.min(1, s.progress || 0)), { mode: s.status === 'paused' ? 'paused' : 'normal' });
  }
  if (tray) {
    const active = s.status !== 'idle';
    tray.setToolTip(active ? `StudyFlow · ${s.time} · ${s.label}` : 'StudyFlow');
    if (isMac) tray.setTitle(active ? ` ${s.time}` : '');
    const key = `${s.status}|${s.mode}|${s.label}|${s.time.slice(0, -1)}`;
    if (key !== lastTrayKey) { lastTrayKey = key; tray.setContextMenu(trayMenu()); }
  }
});
ipcMain.on('mini-visible', (_e, v) => { miniWanted = !!v; updateMiniVisibility(); });
ipcMain.on('mini-command', (_e, cmd) => sendCommand(cmd));
ipcMain.on('show-main', () => showMain());
ipcMain.on('flash', () => {
  if (mainWin && !mainWin.isFocused()) mainWin.flashFrame(true);
  if (isMac && app.dock) app.dock.bounce('informational');
});
ipcMain.on('notify', (_e, { title, body }) => {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title: String(title || 'StudyFlow'), body: String(body || ''), icon: ICON });
  n.on('click', showMain);
  n.show();
});

// ---------------- lifecycle ----------------
app.whenReady().then(() => {
  if (!hasInstanceLock) return;
  if (isMac && app.dock) app.dock.setIcon(ICON);
  buildAppMenu();
  createMain();
  createTray();
  app.on('activate', () => showMain());
  // CI smoke test: STUDYFLOW_SMOKE=/path/out.png captures the window and quits
  if (process.env.STUDYFLOW_SMOKE) {
    mainWin.webContents.once('did-finish-load', () => setTimeout(async () => {
      const ok = await mainWin.webContents.executeJavaScript('!!window.studyflow && document.querySelectorAll("#root *").length');
      const img = await mainWin.webContents.capturePage();
      require('fs').writeFileSync(process.env.STUDYFLOW_SMOKE, img.toPNG());
      console.log('SMOKE bridge+nodes:', ok);
      quitting = true; app.quit();
    }, 3000));
  }
});
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => { if (!isMac) app.quit(); });
