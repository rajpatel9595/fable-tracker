// Fable desktop shell: the main journal window plus a menu bar quick-log.
// The tray window is created hidden at launch and lives for the whole app
// lifetime — it hosts the evening reminder and the tray badge, so closing
// the main window keeps Fable quietly resident in the menu bar.

const { app, BrowserWindow, Tray, ipcMain, nativeTheme, shell } = require('electron');
const path = require('path');

const INDEX = path.join(__dirname, '..', 'dist', 'index.html');

let mainWin = null;
let trayWin = null;
let tray = null;

function paperColor() {
  return nativeTheme.shouldUseDarkColors ? '#1c1b18' : '#f7f4ee';
}

function createMainWindow() {
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.show();
    mainWin.focus();
    return;
  }
  mainWin = new BrowserWindow({
    width: 680,
    height: 880,
    minWidth: 360,
    minHeight: 500,
    title: 'Fable',
    // Hidden title bar with inset traffic lights — the app draws its own
    // drag strip (see body.in-electron in styles.css).
    titleBarStyle: 'hiddenInset',
    backgroundColor: paperColor(),
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
    },
  });
  mainWin.loadFile(INDEX);
  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

function createTrayWindow() {
  trayWin = new BrowserWindow({
    width: 300,
    height: 400,
    show: false,
    frame: false,
    resizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    backgroundColor: paperColor(),
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });
  trayWin.loadFile(INDEX, { hash: 'tray' });
  trayWin.on('blur', () => trayWin.hide());
  // Never destroyed by the user — hide instead, it hosts the reminder.
  trayWin.on('close', (e) => {
    if (!app.isQuittingForReal) {
      e.preventDefault();
      trayWin.hide();
    }
  });
}

function toggleTrayWindow() {
  if (trayWin.isVisible()) {
    trayWin.hide();
    return;
  }
  const b = tray.getBounds();
  const w = trayWin.getBounds();
  trayWin.setPosition(Math.round(b.x + b.width / 2 - w.width / 2), b.y + b.height + 6, false);
  trayWin.show();
  trayWin.focus();
}

function createTray() {
  // "Template" suffix → macOS renders it correctly in light & dark menu bars.
  tray = new Tray(path.join(__dirname, 'trayTemplate.png'));
  tray.setToolTip('Fable — log today');
  tray.on('click', toggleTrayWindow);
}

app.whenReady().then(() => {
  createTrayWindow();
  createTray();
  createMainWindow();

  ipcMain.on('fable:open-main', () => {
    trayWin.hide();
    createMainWindow();
    app.focus({ steal: true });
  });

  // Badge: count of habits still open today, pushed by the tray renderer.
  ipcMain.on('fable:badge', (_e, n) => {
    tray.setTitle(n > 0 ? String(n) : '');
  });

  app.on('activate', () => createMainWindow());
});

app.on('before-quit', () => {
  app.isQuittingForReal = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
