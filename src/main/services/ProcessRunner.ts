import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import treeKill from 'tree-kill';
import semver from 'semver';
import { BrowserWindow } from 'electron';
import { LaravelProject, PhpBinary } from '../../types';
import { PortManager } from './PortManager';
import { PhpManager } from './PhpManager';
import { LogManager } from './LogManager';
import { ConfigStore } from '../store/configStore';

interface RunningProjectState {
  artisanProcess?: ChildProcess;
  npmProcess?: ChildProcess;
  queueProcess?: ChildProcess;
  scheduleProcess?: ChildProcess;
  reverbProcess?: ChildProcess;
  artisanPid?: number;
  npmPid?: number;
  queuePid?: number;
  schedulePid?: number;
  reverbPid?: number;
  activePort: number;
  phpBinary: PhpBinary;
  recovering?: boolean;
}

export class ProcessRunner {
  private runningProjects: Map<string, RunningProjectState> = new Map();
  private inFlightStarts: Set<string> = new Set();
  private inFlightPorts: Set<number> = new Set();
  private phpManager: PhpManager;
  private logManager: LogManager;
  private configStore: ConfigStore;
  private getMainWindow: () => BrowserWindow | null;
  private tunnelManager?: any;

  constructor(
    phpManager: PhpManager,
    logManager: LogManager,
    configStore: ConfigStore,
    getMainWindow: () => BrowserWindow | null
  ) {
    this.phpManager = phpManager;
    this.logManager = logManager;
    this.configStore = configStore;
    this.getMainWindow = getMainWindow;
  }

  public setTunnelManager(tunnelManager: any): void {
    this.tunnelManager = tunnelManager;
  }

  private sendToRenderer(channel: string, ...args: any[]): void {
    const win = this.getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send(channel, ...args);
    }
  }

  public getReservedPorts(): number[] {
    const ports: Set<number> = new Set(this.inFlightPorts);
    for (const state of this.runningProjects.values()) {
      if (state.activePort) {
        ports.add(state.activePort);
      }
    }
    return Array.from(ports);
  }

  private startQueue: Promise<void> = Promise.resolve();

  public isProjectRunning(projectId: string): boolean {
    return this.runningProjects.has(projectId);
  }

  /**
   * Start a Laravel project with sequential mutex to prevent port allocation collisions
   */
  public async startProject(projectId: string): Promise<LaravelProject> {
    return new Promise<LaravelProject>((resolve, reject) => {
      this.startQueue = this.startQueue
        .then(async () => {
          try {
            const res = await this.doStartProject(projectId);
            resolve(res);
          } catch (err) {
            reject(err);
          }
        })
        .catch(() => {
          // Keep queue chain unbroken
        });
    });
  }

  private async doStartProject(projectId: string): Promise<LaravelProject> {
    const project = this.configStore.getProject(projectId);
    if (!project) {
      throw new Error(`Project with ID ${projectId} not found.`);
    }

    if (this.runningProjects.has(projectId) || this.inFlightStarts.has(projectId)) {
      return project;
    }

    this.inFlightStarts.add(projectId);
    let allocatedPort: number | null = null;

    try {
      if (!fs.existsSync(project.path)) {
        const errMsg = `Project directory does not exist: ${project.path}`;
        this.configStore.updateProject(projectId, { status: 'error', errorMessage: errMsg });
        this.sendToRenderer('project:status-changed', { projectId, status: 'error', errorMessage: errMsg });
        throw new Error(errMsg);
      }

      // Set starting status
      this.configStore.updateProject(projectId, { status: 'starting', errorMessage: null });
      this.sendToRenderer('project:status-changed', {
        projectId,
        status: 'starting',
        errorMessage: null,
      });

      const settings = this.configStore.getSettings();
      const availablePhp = await this.phpManager.discoverPhpBinaries(settings.laragonPath, settings.customPhpPaths);

      if (availablePhp.length === 0) {
        const errMsg = 'No PHP version found! Please install or download PHP via PHP Manager.';
        this.configStore.updateProject(projectId, { status: 'error', errorMessage: errMsg });
        this.sendToRenderer('project:status-changed', { projectId, status: 'error', errorMessage: errMsg });
        throw new Error(errMsg);
      }

      // Resolve PHP binary
      let chosenPhp: PhpBinary | null = null;
      if (project.selectedPhpId && project.selectedPhpId !== 'auto') {
        chosenPhp = availablePhp.find((p) => p.id === project.selectedPhpId) || null;
      }

      if (!chosenPhp) {
        const effectiveConstraint = project.platformCheckMinPhp
          ? `>=${project.platformCheckMinPhp}`
          : project.detectedPhpConstraint;

        chosenPhp = this.phpManager.resolvePhpForConstraint(effectiveConstraint, availablePhp);
      }

      if (!chosenPhp) {
        chosenPhp = availablePhp[0];
      }

      // Find available port
      const reserved = this.getReservedPorts();
      const startPort = project.defaultPort || settings.defaultPortRangeStart || 8000;
      try {
        allocatedPort = await PortManager.findAvailablePort(startPort, reserved);
        this.inFlightPorts.add(allocatedPort);
      } catch (err: any) {
        const errMsg = `Failed to find available port: ${err.message}`;
        this.configStore.updateProject(projectId, { status: 'error', errorMessage: errMsg });
        this.sendToRenderer('project:status-changed', { projectId, status: 'error', errorMessage: errMsg });
        throw new Error(errMsg);
      }

      // Prepare Environment Variables
      const phpDir = path.dirname(chosenPhp.path);
      const composerInfo = this.phpManager.getComposerBinary(settings.laragonPath);
      let customPathEnv = `${phpDir}${path.delimiter}${process.env.PATH || ''}`;
      if (composerInfo) {
        customPathEnv = `${composerInfo.dir}${path.delimiter}${customPathEnv}`;
      }

      const childEnv = {
        ...process.env,
        PATH: customPathEnv,
        PHP_BINARY: chosenPhp.path,
        ...(project.envVars || {}),
      };

      this.logManager.appendLog(
        projectId,
        'system',
        'info',
        `Starting Laravel server on port ${allocatedPort} using ${chosenPhp.name} (${chosenPhp.path})...`
      );
      this.sendToRenderer('process:log', this.logManager.getLogs(projectId).slice(-1)[0]);

      // Spawn PHP Artisan Serve
      const artisanArgs = ['artisan', 'serve', '--host=127.0.0.1', `--port=${allocatedPort}`];
      let artisanProc: ChildProcess;
      try {
        artisanProc = spawn(chosenPhp.path, artisanArgs, {
          cwd: project.path,
          env: childEnv,
          shell: false,
          windowsHide: true,
        });
      } catch (err: any) {
        const errMsg = `Failed to spawn PHP process: ${err.message}`;
        this.configStore.updateProject(projectId, { status: 'error', errorMessage: errMsg });
        this.sendToRenderer('project:status-changed', { projectId, status: 'error', errorMessage: errMsg });
        throw new Error(errMsg);
      }

      const state: RunningProjectState = {
        artisanProcess: artisanProc,
        artisanPid: artisanProc.pid,
        activePort: allocatedPort,
        phpBinary: chosenPhp,
      };

      this.runningProjects.set(projectId, state);

      // Artisan output handlers
      artisanProc.stdout?.on('data', (data) => {
        const text = data.toString();
        const log = this.logManager.appendLog(projectId, 'artisan', 'stdout', text);
        this.sendToRenderer('process:log', log);
        this.checkOutputForComposerMismatch(projectId, text, availablePhp, state);
      });

      artisanProc.stderr?.on('data', (data) => {
        const text = data.toString();
        const log = this.logManager.appendLog(projectId, 'artisan', 'stderr', text);
        this.sendToRenderer('process:log', log);
        this.checkOutputForComposerMismatch(projectId, text, availablePhp, state);
      });

      artisanProc.on('error', (err) => {
        const text = `Artisan process error: ${err.message}`;
        const log = this.logManager.appendLog(projectId, 'artisan', 'error', text);
        this.sendToRenderer('process:log', log);
        this.handleProcessExit(projectId, 'artisan', 1);
      });

      artisanProc.on('exit', (code) => {
        const text = `Artisan server stopped with exit code ${code ?? 0}`;
        const log = this.logManager.appendLog(projectId, 'artisan', 'info', text);
        this.sendToRenderer('process:log', log);
        this.handleProcessExit(projectId, 'artisan', code ?? 0);
      });

      // Brief wait to ensure process actually booted and didn't immediately exit (e.g. port collision)
      await new Promise((r) => setTimeout(r, 200));

      if (artisanProc.exitCode !== null) {
        const errMsg = `Artisan server exited immediately with code ${artisanProc.exitCode}.`;
        this.runningProjects.delete(projectId);
        this.configStore.updateProject(projectId, { status: 'error', errorMessage: errMsg });
        this.sendToRenderer('project:status-changed', { projectId, status: 'error', errorMessage: errMsg });
        throw new Error(errMsg);
      }

      // Spawn Frontend process if enabled
      if (project.autoRunNpm && project.hasPackageJson) {
        this.spawnNpmProcess(projectId, project, childEnv, state);
      }

      // Spawn Queue Worker if enabled
      if (project.autoRunQueue) {
        this.spawnQueueProcess(projectId, project, chosenPhp, childEnv, state);
      }

      // Spawn Task Scheduler if enabled
      if (project.autoRunSchedule) {
        this.spawnScheduleProcess(projectId, project, chosenPhp, childEnv, state);
      }

      // Spawn Reverb Websocket if enabled
      if (project.autoRunReverb) {
        this.spawnReverbProcess(projectId, project, chosenPhp, childEnv, state);
      }

      // Update project state in store
      const updated = this.configStore.updateProject(projectId, {
        status: 'running',
        activePort: allocatedPort,
        artisanPid: artisanProc.pid,
        npmPid: state.npmPid ?? null,
        queuePid: state.queuePid ?? null,
        schedulePid: state.schedulePid ?? null,
        reverbPid: state.reverbPid ?? null,
        resolvedPhpVersion: chosenPhp.version,
        resolvedPhpPath: chosenPhp.path,
        startedAt: Date.now(),
        errorMessage: null,
      });

      this.sendToRenderer('project:status-changed', {
        projectId,
        status: 'running',
        activePort: allocatedPort,
        artisanPid: artisanProc.pid,
        npmPid: state.npmPid ?? null,
        queuePid: state.queuePid ?? null,
        schedulePid: state.schedulePid ?? null,
        reverbPid: state.reverbPid ?? null,
        resolvedPhpVersion: chosenPhp.version,
        resolvedPhpPath: chosenPhp.path,
        startedAt: Date.now(),
        errorMessage: null,
      });

      return updated || project;
    } finally {
      this.inFlightStarts.delete(projectId);
      if (allocatedPort) {
        this.inFlightPorts.delete(allocatedPort);
      }
    }
  }

  /**
   * Real-time error interceptor for Composer platform mismatch
   */
  private async checkOutputForComposerMismatch(
    projectId: string,
    text: string,
    availablePhp: PhpBinary[],
    state: RunningProjectState
  ): Promise<void> {
    if (state.recovering) return;

    const match = text.match(/require\s+a\s+PHP\s+version\s+">=?\s*([0-9.]+)"/i);
    if (match) {
      state.recovering = true;
      const requiredVer = match[1];
      const semReq = semver.coerce(requiredVer);

      const betterPhp = availablePhp.find((bin) => {
        const coerced = semver.coerce(bin.version);
        return coerced && semReq && semver.gte(coerced, semReq);
      });

      if (betterPhp && betterPhp.id !== state.phpBinary.id) {
        this.logManager.appendLog(
          projectId,
          'system',
          'info',
          `⚡ [Auto-Recovery] Detected Composer requirement (PHP >= ${requiredVer}). Automatically upgrading server to ${betterPhp.name}...`
        );
        this.sendToRenderer('process:log', this.logManager.getLogs(projectId).slice(-1)[0]);

        this.configStore.updateProject(projectId, {
          platformCheckMinPhp: requiredVer,
          selectedPhpId: betterPhp.id,
          resolvedPhpVersion: betterPhp.version,
          resolvedPhpPath: betterPhp.path,
        });

        setTimeout(async () => {
          try {
            await this.restartProject(projectId);
          } catch (err) {
            console.error('Auto-recovery restart failed:', err);
          }
        }, 600);
      }
    }
  }

  private spawnNpmProcess(
    projectId: string,
    project: LaravelProject,
    env: NodeJS.ProcessEnv,
    state: RunningProjectState
  ): void {
    const pkgManager = project.npmPackageManager || 'npm';
    const script = project.npmScript || 'dev';
    const cmd = process.platform === 'win32' ? `${pkgManager}.cmd` : pkgManager;
    const args = ['run', script];

    this.logManager.appendLog(
      projectId,
      'system',
      'info',
      `Starting frontend compiler: ${pkgManager} run ${script}...`
    );
    this.sendToRenderer('process:log', this.logManager.getLogs(projectId).slice(-1)[0]);

    try {
      const npmProc = spawn(cmd, args, {
        cwd: project.path,
        env,
        shell: true,
        windowsHide: true,
      });

      state.npmProcess = npmProc;
      state.npmPid = npmProc.pid;

      npmProc.stdout?.on('data', (data) => {
        const text = data.toString();
        const log = this.logManager.appendLog(projectId, 'npm', 'stdout', text);
        this.sendToRenderer('process:log', log);
      });

      npmProc.stderr?.on('data', (data) => {
        const text = data.toString();
        const log = this.logManager.appendLog(projectId, 'npm', 'stderr', text);
        this.sendToRenderer('process:log', log);
      });

      npmProc.on('error', (err) => {
        const text = `NPM process error: ${err.message}`;
        const log = this.logManager.appendLog(projectId, 'npm', 'error', text);
        this.sendToRenderer('process:log', log);
      });

      npmProc.on('exit', (code) => {
        const text = `NPM dev process stopped (code ${code ?? 0})`;
        const log = this.logManager.appendLog(projectId, 'npm', 'info', text);
        this.sendToRenderer('process:log', log);
      });
    } catch (err: any) {
      this.logManager.appendLog(projectId, 'npm', 'error', `Failed to start npm process: ${err.message}`);
    }
  }

  private spawnQueueProcess(
    projectId: string,
    project: LaravelProject,
    phpBinary: PhpBinary,
    env: NodeJS.ProcessEnv,
    state: RunningProjectState
  ): void {
    const queueCmd = project.queueWorkerType === 'work' ? 'queue:work' : 'queue:listen';
    this.logManager.appendLog(
      projectId,
      'system',
      'info',
      `Starting Queue Worker: php artisan ${queueCmd}...`
    );
    this.sendToRenderer('process:log', this.logManager.getLogs(projectId).slice(-1)[0]);

    try {
      const queueProc = spawn(phpBinary.path, ['artisan', queueCmd], {
        cwd: project.path,
        env,
        shell: false,
        windowsHide: true,
      });

      state.queueProcess = queueProc;
      state.queuePid = queueProc.pid;

      queueProc.stdout?.on('data', (data) => {
        const log = this.logManager.appendLog(projectId, 'queue', 'stdout', data.toString());
        this.sendToRenderer('process:log', log);
      });

      queueProc.stderr?.on('data', (data) => {
        const log = this.logManager.appendLog(projectId, 'queue', 'stderr', data.toString());
        this.sendToRenderer('process:log', log);
      });

      queueProc.on('exit', (code) => {
        const log = this.logManager.appendLog(projectId, 'queue', 'info', `Queue worker stopped (exit code ${code ?? 0})`);
        this.sendToRenderer('process:log', log);
      });
    } catch (err: any) {
      this.logManager.appendLog(projectId, 'queue', 'error', `Failed to start queue worker: ${err.message}`);
    }
  }

  private spawnScheduleProcess(
    projectId: string,
    project: LaravelProject,
    phpBinary: PhpBinary,
    env: NodeJS.ProcessEnv,
    state: RunningProjectState
  ): void {
    this.logManager.appendLog(
      projectId,
      'system',
      'info',
      `Starting Task Scheduler: php artisan schedule:work...`
    );
    this.sendToRenderer('process:log', this.logManager.getLogs(projectId).slice(-1)[0]);

    try {
      const scheduleProc = spawn(phpBinary.path, ['artisan', 'schedule:work'], {
        cwd: project.path,
        env,
        shell: false,
        windowsHide: true,
      });

      state.scheduleProcess = scheduleProc;
      state.schedulePid = scheduleProc.pid;

      scheduleProc.stdout?.on('data', (data) => {
        const log = this.logManager.appendLog(projectId, 'scheduler', 'stdout', data.toString());
        this.sendToRenderer('process:log', log);
      });

      scheduleProc.stderr?.on('data', (data) => {
        const log = this.logManager.appendLog(projectId, 'scheduler', 'stderr', data.toString());
        this.sendToRenderer('process:log', log);
      });

      scheduleProc.on('exit', (code) => {
        const log = this.logManager.appendLog(projectId, 'scheduler', 'info', `Task scheduler stopped (exit code ${code ?? 0})`);
        this.sendToRenderer('process:log', log);
      });
    } catch (err: any) {
      this.logManager.appendLog(projectId, 'scheduler', 'error', `Failed to start scheduler: ${err.message}`);
    }
  }

  private spawnReverbProcess(
    projectId: string,
    project: LaravelProject,
    phpBinary: PhpBinary,
    env: NodeJS.ProcessEnv,
    state: RunningProjectState
  ): void {
    this.logManager.appendLog(
      projectId,
      'system',
      'info',
      `Starting Laravel Reverb: php artisan reverb:start...`
    );
    this.sendToRenderer('process:log', this.logManager.getLogs(projectId).slice(-1)[0]);

    try {
      const reverbProc = spawn(phpBinary.path, ['artisan', 'reverb:start'], {
        cwd: project.path,
        env,
        shell: false,
        windowsHide: true,
      });

      state.reverbProcess = reverbProc;
      state.reverbPid = reverbProc.pid;

      reverbProc.stdout?.on('data', (data) => {
        const log = this.logManager.appendLog(projectId, 'reverb', 'stdout', data.toString());
        this.sendToRenderer('process:log', log);
      });

      reverbProc.stderr?.on('data', (data) => {
        const log = this.logManager.appendLog(projectId, 'reverb', 'stderr', data.toString());
        this.sendToRenderer('process:log', log);
      });

      reverbProc.on('exit', (code) => {
        const log = this.logManager.appendLog(projectId, 'reverb', 'info', `Reverb server stopped (exit code ${code ?? 0})`);
        this.sendToRenderer('process:log', log);
      });
    } catch (err: any) {
      this.logManager.appendLog(projectId, 'reverb', 'error', `Failed to start Reverb: ${err.message}`);
    }
  }

  /**
   * Run custom artisan command directly (e.g. from Command Palette)
   */
  public async runCustomArtisanCommand(projectId: string, rawArgs: string[]): Promise<boolean> {
    const project = this.configStore.getProject(projectId);
    if (!project) throw new Error(`Project ${projectId} not found`);

    const settings = this.configStore.getSettings();
    const availablePhp = await this.phpManager.discoverPhpBinaries(settings.laragonPath, settings.customPhpPaths);
    const chosenPhp = this.phpManager.resolvePhpForConstraint(
      project.platformCheckMinPhp ? `>=${project.platformCheckMinPhp}` : project.detectedPhpConstraint,
      availablePhp
    ) || availablePhp[0];

    const phpDir = path.dirname(chosenPhp.path);
    const composerInfo = this.phpManager.getComposerBinary(settings.laragonPath);
    let customPathEnv = `${phpDir}${path.delimiter}${process.env.PATH || ''}`;
    if (composerInfo) {
      customPathEnv = `${composerInfo.dir}${path.delimiter}${customPathEnv}`;
    }

    const env = {
      ...process.env,
      PATH: customPathEnv,
      PHP_BINARY: chosenPhp.path,
    };

    const fullArgs = ['artisan', ...rawArgs];

    this.logManager.appendLog(
      projectId,
      'artisan-cmd',
      'info',
      `⚡ Executing: php artisan ${rawArgs.join(' ')} (using ${chosenPhp.name})...`
    );
    this.sendToRenderer('process:log', this.logManager.getLogs(projectId).slice(-1)[0]);

    return new Promise((resolve) => {
      try {
        const proc = spawn(chosenPhp.path, fullArgs, {
          cwd: project.path,
          env,
          shell: false,
          windowsHide: true,
        });

        proc.stdout?.on('data', (data) => {
          const log = this.logManager.appendLog(projectId, 'artisan-cmd', 'stdout', data.toString());
          this.sendToRenderer('process:log', log);
        });

        proc.stderr?.on('data', (data) => {
          const log = this.logManager.appendLog(projectId, 'artisan-cmd', 'stderr', data.toString());
          this.sendToRenderer('process:log', log);
        });

        proc.on('error', (err) => {
          const log = this.logManager.appendLog(
            projectId,
            'artisan-cmd',
            'error',
            `Artisan command error: ${err.message}`
          );
          this.sendToRenderer('process:log', log);
          resolve(false);
        });

        proc.on('close', (code) => {
          const isSuccess = code === 0;
          const log = this.logManager.appendLog(
            projectId,
            'artisan-cmd',
            isSuccess ? 'info' : 'error',
            `Finished 'artisan ${rawArgs.join(' ')}' with exit code ${code ?? 0}`
          );
          this.sendToRenderer('process:log', log);
          resolve(isSuccess);
        });
      } catch (err: any) {
        this.logManager.appendLog(projectId, 'artisan-cmd', 'error', `Failed to execute: ${err.message}`);
        resolve(false);
      }
    });
  }

  /**
   * Run tool commands for project (Composer install/update, Artisan optimize, NPM install)
   */
  public async runProjectToolCommand(
    projectId: string,
    toolType: 'composer-install' | 'composer-update' | 'composer-dump' | 'artisan-optimize' | 'artisan-migrate' | 'npm-install' | 'npm-build'
  ): Promise<boolean> {
    const project = this.configStore.getProject(projectId);
    if (!project) throw new Error(`Project ${projectId} not found`);

    const settings = this.configStore.getSettings();
    const availablePhp = await this.phpManager.discoverPhpBinaries(settings.laragonPath, settings.customPhpPaths);
    const chosenPhp = this.phpManager.resolvePhpForConstraint(
      project.platformCheckMinPhp ? `>=${project.platformCheckMinPhp}` : project.detectedPhpConstraint,
      availablePhp
    ) || availablePhp[0];

    const composerInfo = this.phpManager.getComposerBinary(settings.laragonPath);
    const phpDir = path.dirname(chosenPhp.path);
    let customPathEnv = `${phpDir}${path.delimiter}${process.env.PATH || ''}`;
    if (composerInfo) {
      customPathEnv = `${composerInfo.dir}${path.delimiter}${customPathEnv}`;
    }

    const env = {
      ...process.env,
      PATH: customPathEnv,
      PHP_BINARY: chosenPhp.path,
    };

    let cmd = '';
    let args: string[] = [];
    let source: 'composer' | 'npm' | 'artisan' = 'composer';

    switch (toolType) {
      case 'composer-install':
        source = 'composer';
        if (composerInfo && composerInfo.isPhar) {
          cmd = chosenPhp.path;
          args = [composerInfo.path, 'install'];
        } else if (composerInfo) {
          cmd = composerInfo.path;
          args = ['install'];
        } else {
          cmd = 'composer';
          args = ['install'];
        }
        break;

      case 'composer-update':
        source = 'composer';
        if (composerInfo && composerInfo.isPhar) {
          cmd = chosenPhp.path;
          args = [composerInfo.path, 'update'];
        } else if (composerInfo) {
          cmd = composerInfo.path;
          args = ['update'];
        } else {
          cmd = 'composer';
          args = ['update'];
        }
        break;

      case 'composer-dump':
        source = 'composer';
        if (composerInfo && composerInfo.isPhar) {
          cmd = chosenPhp.path;
          args = [composerInfo.path, 'dump-autoload'];
        } else if (composerInfo) {
          cmd = composerInfo.path;
          args = ['dump-autoload'];
        } else {
          cmd = 'composer';
          args = ['dump-autoload'];
        }
        break;

      case 'artisan-optimize':
        source = 'artisan';
        cmd = chosenPhp.path;
        args = ['artisan', 'optimize:clear'];
        break;

      case 'artisan-migrate':
        source = 'artisan';
        cmd = chosenPhp.path;
        args = ['artisan', 'migrate'];
        break;

      case 'npm-install':
        source = 'npm';
        cmd = process.platform === 'win32' ? `${project.npmPackageManager || 'npm'}.cmd` : (project.npmPackageManager || 'npm');
        args = ['install'];
        break;

      case 'npm-build':
        source = 'npm';
        cmd = process.platform === 'win32' ? `${project.npmPackageManager || 'npm'}.cmd` : (project.npmPackageManager || 'npm');
        args = ['run', 'build'];
        // Remove public/hot if present to force Laravel to use built assets
        try {
          const hotPath = path.join(project.path, 'public', 'hot');
          if (fs.existsSync(hotPath)) {
            fs.unlinkSync(hotPath);
          }
        } catch {
          // Ignore
        }
        break;
    }

    this.logManager.appendLog(
      projectId,
      source,
      'info',
      `🚀 Executing: ${cmd} ${args.join(' ')} (using ${chosenPhp.name})...`
    );
    this.sendToRenderer('process:log', this.logManager.getLogs(projectId).slice(-1)[0]);

    return new Promise((resolve) => {
      try {
        const proc = spawn(cmd, args, {
          cwd: project.path,
          env,
          shell: true,
          windowsHide: true,
        });

        proc.stdout?.on('data', (data) => {
          const log = this.logManager.appendLog(projectId, source, 'stdout', data.toString());
          this.sendToRenderer('process:log', log);
        });

        proc.stderr?.on('data', (data) => {
          const log = this.logManager.appendLog(projectId, source, 'stderr', data.toString());
          this.sendToRenderer('process:log', log);
        });

        proc.on('error', (err) => {
          const log = this.logManager.appendLog(
            projectId,
            source,
            'error',
            `Command execution failed: ${err.message}`
          );
          this.sendToRenderer('process:log', log);
          resolve(false);
        });

        proc.on('close', (code) => {
          const isSuccess = code === 0;
          const log = this.logManager.appendLog(
            projectId,
            source,
            isSuccess ? 'info' : 'error',
            `Finished command with exit code ${code ?? 0}`
          );
          this.sendToRenderer('process:log', log);
          resolve(isSuccess);
        });
      } catch (err: any) {
        this.logManager.appendLog(projectId, source, 'error', `Failed to spawn command: ${err.message}`);
        resolve(false);
      }
    });
  }

  /**
   * Stop a running Laravel project cleanly with process tree termination
   */
  public async stopProject(projectId: string): Promise<LaravelProject> {
    const project = this.configStore.getProject(projectId);
    const state = this.runningProjects.get(projectId);

    if (!state) {
      if (project && project.status !== 'stopped') {
        this.configStore.updateProject(projectId, {
          status: 'stopped',
          activePort: null,
          artisanPid: null,
          npmPid: null,
          queuePid: null,
          schedulePid: null,
          reverbPid: null,
          startedAt: null,
        });
        this.sendToRenderer('project:status-changed', {
          projectId,
          status: 'stopped',
          activePort: null,
          artisanPid: null,
          npmPid: null,
          queuePid: null,
          schedulePid: null,
          reverbPid: null,
        });
      }
      return project!;
    }

    this.sendToRenderer('project:status-changed', {
      projectId,
      status: 'stopping',
    });

    const killPromises: Promise<void>[] = [];

    const pidsToKill = [state.artisanPid, state.npmPid, state.queuePid, state.schedulePid, state.reverbPid].filter(
      (pid): pid is number => typeof pid === 'number' && pid > 0
    );

    for (const pid of pidsToKill) {
      killPromises.push(
        new Promise((resolve) => {
          treeKill(pid, 'SIGKILL', () => {
            resolve();
          });
        })
      );
    }

    await Promise.all(killPromises);
    this.runningProjects.delete(projectId);

    if (this.tunnelManager) {
      try {
        await this.tunnelManager.stopTunnel(projectId);
      } catch (err) {
        // Ignore
      }
    }

    const updated = this.configStore.updateProject(projectId, {
      status: 'stopped',
      activePort: null,
      artisanPid: null,
      npmPid: null,
      queuePid: null,
      schedulePid: null,
      reverbPid: null,
      startedAt: null,
    });

    this.sendToRenderer('project:status-changed', {
      projectId,
      status: 'stopped',
      activePort: null,
      artisanPid: null,
      npmPid: null,
      queuePid: null,
      schedulePid: null,
      reverbPid: null,
      startedAt: null,
    });

    return updated || project!;
  }

  /**
   * Handle unexpected exit of a sub-process
   */
  private handleProcessExit(projectId: string, source: 'artisan' | 'npm', code: number): void {
    const state = this.runningProjects.get(projectId);
    if (source === 'artisan' && state && !state.recovering) {
      this.stopProject(projectId).catch(() => {});
    }
  }

  /**
   * Restart a project
   */
  public async restartProject(projectId: string): Promise<LaravelProject> {
    await this.stopProject(projectId);
    await new Promise((r) => setTimeout(r, 500));
    return this.startProject(projectId);
  }

  /**
   * Start all projects
   */
  public async startAll(): Promise<void> {
    const projects = this.configStore.getProjects();
    for (const project of projects) {
      if (project.status !== 'running') {
        try {
          await this.startProject(project.id);
        } catch (err) {
          console.error(`Failed to auto-start project ${project.name}:`, err);
        }
      }
    }
  }

  /**
   * Stop all running projects
   */
  public async stopAll(): Promise<void> {
    const runningIds = Array.from(this.runningProjects.keys());
    await Promise.all(runningIds.map((id) => this.stopProject(id)));
  }

  /**
   * Cleanup all processes on app shutdown
   */
  public async cleanup(): Promise<void> {
    await this.stopAll();
  }
}
