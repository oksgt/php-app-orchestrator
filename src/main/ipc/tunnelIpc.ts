import { ipcMain } from 'electron';
import { TunnelManager } from '../services/TunnelManager';

export function registerTunnelIpc(tunnelManager: TunnelManager) {
  // Start Tunnel
  ipcMain.handle(
    'tunnel:start',
    async (_, { projectId, port }: { projectId: string; port: number }) => {
      return tunnelManager.startTunnel(projectId, port);
    }
  );

  // Stop Tunnel
  ipcMain.handle('tunnel:stop', async (_, projectId: string) => {
    return tunnelManager.stopTunnel(projectId);
  });

  // Get Tunnel
  ipcMain.handle('tunnel:get', async (_, projectId: string) => {
    return tunnelManager.getTunnel(projectId);
  });
}
