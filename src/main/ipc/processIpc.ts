import { ipcMain } from 'electron';
import { ProcessRunner } from '../services/ProcessRunner';
import { LogManager } from '../services/LogManager';

export function registerProcessIpc(processRunner: ProcessRunner, logManager: LogManager) {
  // Start project
  ipcMain.handle('process:start', async (_, projectId: string) => {
    return processRunner.startProject(projectId);
  });

  // Stop project
  ipcMain.handle('process:stop', async (_, projectId: string) => {
    return processRunner.stopProject(projectId);
  });

  // Restart project
  ipcMain.handle('process:restart', async (_, projectId: string) => {
    return processRunner.restartProject(projectId);
  });

  // Start all projects
  ipcMain.handle('process:start-all', async () => {
    await processRunner.startAll();
    return true;
  });

  // Stop all projects
  ipcMain.handle('process:stop-all', async () => {
    await processRunner.stopAll();
    return true;
  });

  // Get in-memory logs for a project
  ipcMain.handle('process:get-logs', async (_, projectId: string) => {
    return logManager.getLogs(projectId);
  });

  // Clear logs for a project
  ipcMain.handle('process:clear-logs', async (_, projectId: string) => {
    logManager.clearLogs(projectId);
    return true;
  });

  // Get path to disk log file
  ipcMain.handle('process:get-log-file-path', async (_, projectId: string) => {
    return logManager.getLogFilePath(projectId);
  });

  // Run Custom Artisan Command (from Command Palette)
  ipcMain.handle(
    'process:run-artisan-command',
    async (_, { projectId, args }: { projectId: string; args: string[] }) => {
      return processRunner.runCustomArtisanCommand(projectId, args);
    }
  );

  // Run Project Tool Command (composer install, composer update, artisan optimize, npm install)
  ipcMain.handle(
    'process:run-tool-command',
    async (
      _,
      {
        projectId,
        toolType,
      }: {
        projectId: string;
        toolType:
          | 'composer-install'
          | 'composer-update'
          | 'composer-dump'
          | 'artisan-optimize'
          | 'artisan-migrate'
          | 'npm-install'
          | 'npm-build';
      }
    ) => {
      return processRunner.runProjectToolCommand(projectId, toolType);
    }
  );
}
