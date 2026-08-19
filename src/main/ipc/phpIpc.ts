import { ipcMain, BrowserWindow } from 'electron';
import { PhpManager } from '../services/PhpManager';
import { ConfigStore } from '../store/configStore';
import { DownloadProgressPayload } from '../../types';

export function registerPhpIpc(
  phpManager: PhpManager,
  configStore: ConfigStore,
  getMainWindow: () => BrowserWindow | null
) {
  // Get all discovered PHP versions
  ipcMain.handle('php:get-installed', async () => {
    const settings = configStore.getSettings();
    return phpManager.discoverPhpBinaries(settings.laragonPath, settings.customPhpPaths);
  });

  // Get OTA releases catalog with install status
  ipcMain.handle('php:get-ota-releases', async () => {
    const settings = configStore.getSettings();
    const installed = await phpManager.discoverPhpBinaries(settings.laragonPath, settings.customPhpPaths);
    return phpManager.getOtaReleases(installed);
  });

  // Download and install PHP version OTA
  ipcMain.handle('php:download-install', async (_, version: string) => {
    const win = getMainWindow();

    const onProgress = (payload: DownloadProgressPayload) => {
      if (win && !win.isDestroyed()) {
        win.webContents.send('php:download-progress', payload);
      }
    };

    return phpManager.downloadAndInstallPhp(version, onProgress);
  });

  // Test resolving PHP for constraint
  ipcMain.handle('php:resolve-for-constraint', async (_, constraint: string) => {
    const settings = configStore.getSettings();
    const installed = await phpManager.discoverPhpBinaries(settings.laragonPath, settings.customPhpPaths);
    return phpManager.resolvePhpForConstraint(constraint, installed);
  });
}
