// Fable desktop shell. Loads the built web app from dist/ and gives it a
// persistent home: localStorage lives in ~/Library/Application Support/Fable,
// so habits survive quits, restarts, and reboots.

const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

function createWindow() {
  const { nativeTheme } = require('electron');
  const win = new BrowserWindow({
    width: 680,
    height: 880,
    minWidth: 360,
    minHeight: 500,
    title: 'Fable',
    // Hidden title bar with inset traffic lights — the app draws its own
    // drag strip (see body.in-electron in styles.css).
    titleBarStyle: 'hiddenInset',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1c1b18' : '#f7f4ee',
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
    },
  });

  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  // Any external link opens in the default browser, not inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
