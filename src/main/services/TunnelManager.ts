import localtunnel from 'localtunnel';
import { BrowserWindow } from 'electron';
import { TunnelInfo } from '../../types';
import { ConfigStore } from '../store/configStore';
import { LogManager } from './LogManager';

export class TunnelManager {
  private activeTunnels: Map<string, any> = new Map();
  private tunnelInfos: Map<string, TunnelInfo> = new Map();

  constructor(
    private configStore: ConfigStore,
    private logManager: LogManager,
    private getMainWindow: () => BrowserWindow | null
  ) {}

  /**
   * Start a public HTTPS tunnel for a project on its active local port
   */
  public async startTunnel(
    projectId: string,
    port: number
  ): Promise<{ success: boolean; url?: string; error?: string }> {
    // If already active, return existing
    if (this.activeTunnels.has(projectId)) {
      const info = this.tunnelInfos.get(projectId);
      return { success: true, url: info?.url };
    }

    try {
      this.logManager.appendLog(
        projectId,
        'system',
        'info',
        `[Tunnel] Establishing public HTTPS tunnel for port ${port}...`
      );

      // Connect via localtunnel
      const tunnel = await localtunnel({ port });

      const info: TunnelInfo = {
        projectId,
        url: tunnel.url,
        provider: 'localtunnel',
        active: true,
        startedAt: Date.now(),
      };

      this.activeTunnels.set(projectId, tunnel);
      this.tunnelInfos.set(projectId, info);

      // Update project config
      this.configStore.updateProject(projectId, { tunnelUrl: tunnel.url });

      // Log success
      this.logManager.appendLog(
        projectId,
        'system',
        'info',
        `[Tunnel] Public URL online: ${tunnel.url}`
      );

      // Notify renderer
      const win = this.getMainWindow();
      if (win) {
        win.webContents.send('project:status-changed', {
          projectId,
          tunnelUrl: tunnel.url,
        });
        win.webContents.send('tunnel:status-changed', info);
      }

      // Handle unexpected close/error
      tunnel.on('close', () => {
        this.activeTunnels.delete(projectId);
        this.tunnelInfos.delete(projectId);
        this.configStore.updateProject(projectId, { tunnelUrl: null });

        const mainWin = this.getMainWindow();
        if (mainWin) {
          mainWin.webContents.send('project:status-changed', {
            projectId,
            tunnelUrl: null,
          });
          mainWin.webContents.send('tunnel:status-changed', {
            projectId,
            url: '',
            provider: 'localtunnel',
            active: false,
            startedAt: 0,
          });
        }
      });

      tunnel.on('error', (err: any) => {
        this.logManager.appendLog(
          projectId,
          'system',
          'error',
          `[Tunnel Error] ${err?.message || err}`
        );
      });

      return { success: true, url: tunnel.url };
    } catch (err: any) {
      const errorMsg = err?.message || 'Failed to start tunnel';
      this.logManager.appendLog(
        projectId,
        'system',
        'error',
        `[Tunnel Failed] ${errorMsg}`
      );
      return { success: false, error: errorMsg };
    }
  }

  /**
   * Stop an active public tunnel
   */
  public async stopTunnel(projectId: string): Promise<boolean> {
    const tunnel = this.activeTunnels.get(projectId);
    if (tunnel) {
      try {
        tunnel.close();
      } catch (err) {
        console.error('Error closing tunnel:', err);
      }
      this.activeTunnels.delete(projectId);
      this.tunnelInfos.delete(projectId);
    }

    // Always ensure persistent store is updated
    this.configStore.updateProject(projectId, { tunnelUrl: null });

    this.logManager.appendLog(
      projectId,
      'system',
      'info',
      `[Tunnel] Public tunnel stopped.`
    );

    // Notify all renderer windows
    const win = this.getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send('project:status-changed', {
        projectId,
        tunnelUrl: null,
      });
      win.webContents.send('tunnel:status-changed', {
        projectId,
        url: '',
        provider: 'localtunnel',
        active: false,
        startedAt: 0,
      });
    }

    return true;
  }

  /**
   * Get active tunnel info for project
   */
  public getTunnel(projectId: string): TunnelInfo | null {
    return this.tunnelInfos.get(projectId) || null;
  }

  /**
   * Close all active tunnels on app shutdown
   */
  public async cleanup(): Promise<void> {
    for (const [projectId, tunnel] of this.activeTunnels.entries()) {
      try {
        tunnel.close();
      } catch (err) {
        // Ignore
      }
    }
    this.activeTunnels.clear();
    this.tunnelInfos.clear();
  }
}
