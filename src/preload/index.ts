import { contextBridge, ipcRenderer } from 'electron';
import {
  LaravelProject,
  ScanResult,
  PhpBinary,
  OtaPhpRelease,
  AppSettings,
  LogMessage,
  DownloadProgressPayload,
} from '../types';

export const electronApi = {
  projects: {
    getAll: (): Promise<LaravelProject[]> => ipcRenderer.invoke('project:get-all'),
    reinspect: (projectId: string): Promise<LaravelProject | null> =>
      ipcRenderer.invoke('project:reinspect', projectId),
    selectFolderDialog: (): Promise<{ path: string; inspected: ScanResult | null } | null> =>
      ipcRenderer.invoke('project:select-folder-dialog'),
    add: (data: Partial<LaravelProject> & { path: string }): Promise<LaravelProject> =>
      ipcRenderer.invoke('project:add', data),
    update: (id: string, updates: Partial<LaravelProject>): Promise<LaravelProject> =>
      ipcRenderer.invoke('project:update', { id, updates }),
    remove: (id: string): Promise<boolean> => ipcRenderer.invoke('project:remove', id),
    scanDirectory: (customDir?: string): Promise<ScanResult[]> =>
      ipcRenderer.invoke('project:scan-directory', customDir),
    batchAdd: (results: ScanResult[]): Promise<LaravelProject[]> =>
      ipcRenderer.invoke('project:batch-add', results),
  },

  process: {
    start: (projectId: string): Promise<LaravelProject> => ipcRenderer.invoke('process:start', projectId),
    stop: (projectId: string): Promise<LaravelProject> => ipcRenderer.invoke('process:stop', projectId),
    restart: (projectId: string): Promise<LaravelProject> => ipcRenderer.invoke('process:restart', projectId),
    startAll: (): Promise<boolean> => ipcRenderer.invoke('process:start-all'),
    stopAll: (): Promise<boolean> => ipcRenderer.invoke('process:stop-all'),
    runArtisanCommand: (projectId: string, args: string[]): Promise<boolean> =>
      ipcRenderer.invoke('process:run-artisan-command', { projectId, args }),
    runToolCommand: (
      projectId: string,
      toolType:
        | 'composer-install'
        | 'composer-update'
        | 'composer-dump'
        | 'artisan-optimize'
        | 'artisan-migrate'
        | 'npm-install'
        | 'npm-build'
    ): Promise<boolean> => ipcRenderer.invoke('process:run-tool-command', { projectId, toolType }),
    getLogs: (projectId: string): Promise<LogMessage[]> => ipcRenderer.invoke('process:get-logs', projectId),
    clearLogs: (projectId: string): Promise<boolean> => ipcRenderer.invoke('process:clear-logs', projectId),
    getLogFilePath: (projectId: string): Promise<string> =>
      ipcRenderer.invoke('process:get-log-file-path', projectId),
  },

  tunnel: {
    start: (projectId: string, port: number): Promise<{ success: boolean; url?: string; error?: string }> =>
      ipcRenderer.invoke('tunnel:start', { projectId, port }),
    stop: (projectId: string): Promise<boolean> => ipcRenderer.invoke('tunnel:stop', projectId),
    get: (projectId: string): Promise<any> => ipcRenderer.invoke('tunnel:get', projectId),
  },

  php: {
    getInstalled: (): Promise<PhpBinary[]> => ipcRenderer.invoke('php:get-installed'),
    getOtaReleases: (): Promise<OtaPhpRelease[]> => ipcRenderer.invoke('php:get-ota-releases'),
    downloadInstall: (version: string): Promise<PhpBinary> =>
      ipcRenderer.invoke('php:download-install', version),
    resolveForConstraint: (constraint: string): Promise<PhpBinary | null> =>
      ipcRenderer.invoke('php:resolve-for-constraint', constraint),
  },

  system: {
    openBrowser: (url: string): Promise<void> => ipcRenderer.invoke('system:open-browser', url),
    openInExplorer: (path: string): Promise<string> => ipcRenderer.invoke('system:open-in-explorer', path),
    showInFolder: (path: string): Promise<boolean> => ipcRenderer.invoke('system:show-in-folder', path),
    openInEditor: (path: string): Promise<boolean> => ipcRenderer.invoke('system:open-in-editor', path),
    openTerminal: (path: string): Promise<boolean> => ipcRenderer.invoke('system:open-terminal', path),
    readEnv: (projectPath: string): Promise<string> => ipcRenderer.invoke('system:read-env', projectPath),
    saveEnv: (projectPath: string, content: string): Promise<boolean> =>
      ipcRenderer.invoke('system:save-env', { projectPath, content }),
    readLaravelLog: (projectPath: string): Promise<string> =>
      ipcRenderer.invoke('system:read-laravel-log', projectPath),
    clearLaravelLog: (projectPath: string): Promise<boolean> =>
      ipcRenderer.invoke('system:clear-laravel-log', projectPath),
    checkMySql: (): Promise<boolean> => ipcRenderer.invoke('system:check-mysql'),
    openDbClient: (): Promise<boolean> => ipcRenderer.invoke('system:open-db-client'),
    pingPort: (port: number): Promise<{ online: boolean; latencyMs: number }> =>
      ipcRenderer.invoke('system:ping-port', port),
    getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('system:get-settings'),
    saveSettings: (settings: Partial<AppSettings>): Promise<AppSettings> =>
      ipcRenderer.invoke('system:save-settings', settings),
  },

  events: {
    onProjectStatusChanged: (callback: (data: any) => void) => {
      const listener = (_: any, data: any) => callback(data);
      ipcRenderer.on('project:status-changed', listener);
      return () => ipcRenderer.removeListener('project:status-changed', listener);
    },
    onProcessLog: (callback: (log: LogMessage) => void) => {
      const listener = (_: any, log: LogMessage) => callback(log);
      ipcRenderer.on('process:log', listener);
      return () => ipcRenderer.removeListener('process:log', listener);
    },
    onPhpDownloadProgress: (callback: (progress: DownloadProgressPayload) => void) => {
      const listener = (_: any, progress: DownloadProgressPayload) => callback(progress);
      ipcRenderer.on('php:download-progress', listener);
      return () => ipcRenderer.removeListener('php:download-progress', listener);
    },
  },
};

contextBridge.exposeInMainWorld('api', electronApi);
