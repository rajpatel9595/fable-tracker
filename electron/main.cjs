// Fable desktop shell. Loads the built web app from dist/ and gives it a
// persistent home: localStorage lives in ~/Library/Application Support/Fable,
// so habits survive quits, restarts, and reboots.

const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 680,
    height: 860,
    minWidth: 360,
    minHeight: 500,
    title: 'Fable',
    backgroundColor: '#faf8f4',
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
