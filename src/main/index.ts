import { app, BrowserWindow, Tray, Menu, nativeImage, Notification } from 'electron';
import path from 'path';
import { ConfigStore } from './store/configStore';
import { PhpManager } from './services/PhpManager';
import { LogManager } from './services/LogManager';
import { ProcessRunner } from './services/ProcessRunner';
import { TunnelManager } from './services/TunnelManager';
import { registerProjectIpc } from './ipc/projectIpc';
import { registerProcessIpc } from './ipc/processIpc';
import { registerPhpIpc } from './ipc/phpIpc';
import { registerSystemIpc } from './ipc/systemIpc';
import { registerTunnelIpc } from './ipc/tunnelIpc';

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isCleaningUp = false;

// Initialize core services
const configStore = new ConfigStore();
const phpManager = new PhpManager();
const logManager = new LogManager();
const tunnelManager = new TunnelManager(configStore, logManager, () => mainWindow);
const processRunner = new ProcessRunner(phpManager, logManager, configStore, () => mainWindow);
processRunner.setTunnelManager(tunnelManager);

function createTray() {
  if (tray) return;

  // Create tray icon from public/icon.png or fallback
  const iconPath = path.join(__dirname, '../../public/icon.png');
  const icon = nativeImage.createFromPath(iconPath);

  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
  tray.setToolTip('PHP App Orchestrator - Modern Multi-PHP Application Runner');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show PHP App Orchestrator',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Start All Projects',
      click: async () => {
        await processRunner.startAll();
      },
    },
    {
      label: 'Stop All Projects',
      click: async () => {
        await processRunner.stopAll();
      },
    },
    { type: 'separator' },
    {
      label: 'Exit',
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 980,
    minHeight: 650,
    backgroundColor: '#0a0e17',
    title: 'PHP App Orchestrator',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });

  // Ready to show
  mainWindow.on('ready-to-show', () => {
    mainWindow?.show();
  });

  // Handle minimize to tray if configured
  mainWindow.on('minimize', () => {
    const settings = configStore.getSettings();
    if (settings.minimizeToTray) {
      mainWindow?.hide();
    }
  });

  // Register IPC handlers
  registerProjectIpc(configStore, () => mainWindow);
  registerProcessIpc(processRunner, logManager);
  registerPhpIpc(phpManager, configStore, () => mainWindow);
  registerSystemIpc(configStore);
  registerTunnelIpc(tunnelManager);

  // Load renderer
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }
}

// Single instance handler
app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.focus();
  }
});

// App lifecycle
app.whenReady().then(async () => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Clean up child processes cleanly before exit
app.on('before-quit', async (e) => {
  if (!isCleaningUp) {
    e.preventDefault();
    isCleaningUp = true;
    try {
      await tunnelManager.cleanup();
      await processRunner.cleanup();
    } catch (err) {
      console.error('Error during process cleanup:', err);
    } finally {
      if (tray) tray.destroy();
      app.exit(0);
    }
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
