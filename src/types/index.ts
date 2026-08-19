export type ProjectStatus = 'stopped' | 'starting' | 'running' | 'stopping' | 'error';

export interface LaravelProject {
  id: string;
  name: string;
  path: string;
  laravelVersion: string | null;
  detectedPhpConstraint: string;
  platformCheckMinPhp?: string | null;
  selectedPhpId: string | 'auto';
  resolvedPhpVersion?: string | null;
  resolvedPhpPath?: string | null;
  defaultPort: number;
  activePort: number | null;
  autoRunNpm: boolean;
  npmPackageManager: 'npm' | 'pnpm' | 'yarn' | 'bun';
  npmScript: string;
  autoRunQueue?: boolean;
  queueWorkerType?: 'listen' | 'work';
  autoRunSchedule?: boolean;
  autoRunReverb?: boolean;
  hasPackageJson: boolean;
  hasDevScript: boolean;
  hasVendor: boolean;
  hasNodeModules: boolean;
  gitBranch?: string | null;
  latencyMs?: number | null;
  healthStatus?: 'online' | 'offline' | 'checking';
  envVars?: Record<string, string>;
  status: ProjectStatus;
  errorMessage: string | null;
  artisanPid: number | null;
  npmPid: number | null;
  queuePid?: number | null;
  schedulePid?: number | null;
  reverbPid?: number | null;
  startedAt: number | null;
  favorite?: boolean;
  tunnelUrl?: string | null;
  tags?: string[];
}

export interface TunnelInfo {
  projectId: string;
  url: string;
  provider: 'localtunnel' | 'cloudflared' | 'ngrok';
  active: boolean;
  startedAt: number;
}

export type PhpSource = 'laragon' | 'app_runtime' | 'system' | 'custom';

export interface PhpBinary {
  id: string;
  name: string;
  version: string;
  majorMinor: string;
  path: string;
  source: PhpSource;
  isValid: boolean;
  extensions?: string[];
  phpIniPath?: string | null;
}

export interface OtaPhpRelease {
  version: string;
  majorMinor: string;
  arch: 'x64' | 'x86';
  type: 'ts' | 'nts'; // Thread-safe / Non-Thread-safe
  title: string;
  downloadUrl: string;
  fileName: string;
  isInstalled: boolean;
  installedPath?: string;
  downloading?: boolean;
  downloadProgress?: number; // 0 - 100
}

export interface LogMessage {
  id: string;
  projectId: string;
  source: 'artisan' | 'npm' | 'composer' | 'system' | 'queue' | 'scheduler' | 'reverb' | 'artisan-cmd';
  type: 'stdout' | 'stderr' | 'info' | 'error';
  text: string;
  timestamp: number;
}

export interface AppSettings {
  laragonPath: string;
  customPhpPaths: string[];
  defaultPortRangeStart: number;
  autoScanOnStartup: boolean;
  startMinimized: boolean;
  minimizeToTray?: boolean;
  openAtLogin?: boolean;
  theme: 'dark' | 'light' | 'system';
  maxLogLines: number;
}

export interface ScanResult {
  path: string;
  name: string;
  isLaravel: boolean;
  laravelVersion: string | null;
  phpConstraint: string;
  platformCheckMinPhp?: string | null;
  hasPackageJson: boolean;
  hasDevScript: boolean;
  hasVendor: boolean;
  hasNodeModules: boolean;
  gitBranch?: string | null;
  packageManager: 'npm' | 'pnpm' | 'yarn' | 'bun';
  alreadyAdded: boolean;
}

export interface DownloadProgressPayload {
  version: string;
  receivedBytes: number;
  totalBytes: number;
  percentage: number;
  status: 'downloading' | 'extracting' | 'configuring' | 'completed' | 'error';
  error?: string;
}
