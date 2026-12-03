const { app, BrowserWindow, dialog, shell, nativeTheme } = require('electron');
const path = require('path');
const http = require('http');
const fs = require('fs');

let mainWindow;
const PORT = 3456;
const URL = `http://127.0.0.1:${PORT}`;

const logPath = path.join(app.getPath('userData'), 'debug_log.txt');
function log(msg) {
  try { fs.appendFileSync(logPath, `[${new Date().toISOString()}] ${msg}\n`); } catch {}
}

function createWindow() {
  const isMac = process.platform === 'darwin';
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    title: 'LaTeX Studio',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#191817' : '#f7f6f3',
    show: false,
    ...(isMac ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 16, y: 17 } } : {}),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Les liens externes (OpenAI, téléchargement de LaTeX…) s'ouvrent dans le navigateur
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(URL)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  const loadApp = () => {
    http.get(`${URL}/ping`, () => {
      mainWindow.loadURL(URL);
    }).on('error', (err) => {
      log(`Attente du serveur… (${err.message})`);
      setTimeout(loadApp, 300);
    });
  };
  loadApp();

  mainWindow.on('closed', () => { mainWindow = null; });
}

function startServer() {
  try {
    require('./server.js');
  } catch (err) {
    log(`CRASH SERVEUR: ${err.stack}`);
    dialog.showErrorBox('Erreur au démarrage', err.stack);
  }
}

// Une seule instance (le port 3456 est partagé)
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.on('ready', () => {
    startServer();
    createWindow();
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) createWindow();
});
