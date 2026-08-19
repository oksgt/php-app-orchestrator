import { ipcMain, shell } from 'electron';
import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import http from 'http';
import net from 'net';
import { ConfigStore } from '../store/configStore';
import { AppSettings } from '../../types';

export function registerSystemIpc(configStore: ConfigStore) {
  // Open URL in default browser
  ipcMain.handle('system:open-browser', async (_, url: string) => {
    return shell.openExternal(url);
  });

  // Open directory or file in Windows Explorer
  ipcMain.handle('system:open-in-explorer', async (_, targetPath: string) => {
    return shell.openPath(targetPath);
  });

  // Show item in Windows Explorer folder
  ipcMain.handle('system:show-in-folder', async (_, filePath: string) => {
    shell.showItemInFolder(filePath);
    return true;
  });

  // Open directory in VS Code / Cursor / Default editor
  ipcMain.handle('system:open-in-editor', async (_, projectPath: string) => {
    return new Promise((resolve) => {
      exec(`code "${projectPath}"`, (err) => {
        if (err) {
          exec(`cursor "${projectPath}"`, (cursorErr) => {
            if (cursorErr) {
              shell.openPath(projectPath);
            }
            resolve(true);
          });
        } else {
          resolve(true);
        }
      });
    });
  });

  // Open project in Windows Terminal / PowerShell
  ipcMain.handle('system:open-terminal', async (_, projectPath: string) => {
    return new Promise((resolve) => {
      exec(`wt.exe -d "${projectPath}"`, (wtErr) => {
        if (wtErr) {
          exec(`start powershell.exe -NoExit -Command "Set-Location '${projectPath}'"`, () => {
            resolve(true);
          });
        } else {
          resolve(true);
        }
      });
    });
  });

  // Read .env file for a project
  ipcMain.handle('system:read-env', async (_, projectPath: string) => {
    const envPath = path.join(projectPath, '.env');
    if (fs.existsSync(envPath)) {
      try {
        return fs.readFileSync(envPath, 'utf8');
      } catch (err: any) {
        throw new Error(`Failed to read .env file: ${err.message}`);
      }
    }
    return '';
  });

  // Save .env file cleanly
  ipcMain.handle('system:save-env', async (_, { projectPath, content }: { projectPath: string; content: string }) => {
    const envPath = path.join(projectPath, '.env');
    const backupPath = path.join(projectPath, '.env.lararunner.bak');
    try {
      fs.writeFileSync(envPath, content, 'utf8');
      // Clean up legacy .bak file if present
      if (fs.existsSync(backupPath)) {
        shell.trashItem(backupPath).catch(() => fs.unlinkSync(backupPath));
      }
      return true;
    } catch (err: any) {
      throw new Error(`Failed to save .env file: ${err.message}`);
    }
  });

  // Read storage/logs/laravel.log (tail last 500 lines)
  ipcMain.handle('system:read-laravel-log', async (_, projectPath: string) => {
    const logPath = path.join(projectPath, 'storage', 'logs', 'laravel.log');
    if (fs.existsSync(logPath)) {
      try {
        const content = fs.readFileSync(logPath, 'utf8');
        const lines = content.split('\n');
        return lines.slice(-500).join('\n');
      } catch (err: any) {
        return `[Error reading storage/logs/laravel.log: ${err.message}]`;
      }
    }
    return '[storage/logs/laravel.log does not exist or is empty]';
  });

  // Clear storage/logs/laravel.log
  ipcMain.handle('system:clear-laravel-log', async (_, projectPath: string) => {
    const logPath = path.join(projectPath, 'storage', 'logs', 'laravel.log');
    if (fs.existsSync(logPath)) {
      try {
        fs.writeFileSync(logPath, '', 'utf8');
        return true;
      } catch (err: any) {
        throw new Error(`Failed to clear log: ${err.message}`);
      }
    }
    return true;
  });

  // Check MySQL service status (port 3306)
  ipcMain.handle('system:check-mysql', async () => {
    return new Promise((resolve) => {
      const socket = new net.Socket();
      socket.setTimeout(800);
      socket.once('connect', () => {
        socket.destroy();
        resolve(true); // Active
      });
      socket.once('timeout', () => {
        socket.destroy();
        resolve(false);
      });
      socket.once('error', () => {
        socket.destroy();
        resolve(false);
      });
      socket.connect(3306, '127.0.0.1');
    });
  });

  // Open Database Client (HeidiSQL from Laragon / TablePlus / DBeaver)
  ipcMain.handle('system:open-db-client', async () => {
    const settings = configStore.getSettings();
    const candidatePaths = [
      path.join(settings.laragonPath || 'D:\\laragon', 'bin', 'heidisql', 'heidisql.exe'),
      'C:\\Program Files\\HeidiSQL\\heidisql.exe',
      'C:\\Program Files\\TablePlus\\TablePlus.exe',
      'C:\\Program Files\\DBeaver\\dbeaver.exe',
    ];

    for (const clientPath of candidatePaths) {
      if (fs.existsSync(clientPath)) {
        exec(`"${clientPath}"`, () => {});
        return true;
      }
    }

    // Default: try heidisql command
    exec('heidisql', (err) => {
      if (err) {
        shell.openExternal('http://127.0.0.1/phpmyadmin');
      }
    });
    return true;
  });

  // Ping project HTTP server for live latency & health readiness
  ipcMain.handle('system:ping-port', async (_, port: number) => {
    const start = Date.now();
    return new Promise<{ online: boolean; latencyMs: number }>((resolve) => {
      let resolved = false;

      const finish = (online: boolean, latency: number) => {
        if (!resolved) {
          resolved = true;
          clearTimeout(safetyTimer);
          resolve({ online, latencyMs: latency });
        }
      };

      const safetyTimer = setTimeout(() => {
        finish(false, 0);
      }, 1500);

      const makeRequest = (reqPath: string, onFail: () => void) => {
        let finishedReq = false;

        const req = http.get(`http://127.0.0.1:${port}${reqPath}`, { timeout: 800 }, (res) => {
          if (finishedReq) return;
          finishedReq = true;
          res.resume();
          const latency = Date.now() - start;

          // As long as the HTTP server responded with ANY status code (e.g. 200, 302, 404, 500), server is online
          if (res.statusCode !== undefined) {
            finish(true, latency);
          } else {
            onFail();
          }
        });

        req.on('error', (err: any) => {
          if (finishedReq) return;
          finishedReq = true;
          if (err && err.code === 'ECONNREFUSED') {
            // Port is closed / not listening yet, no need to probe other endpoints
            finish(false, 0);
          } else {
            onFail();
          }
        });

        req.on('timeout', () => {
          if (finishedReq) return;
          finishedReq = true;
          req.destroy();
          onFail();
        });
      };

      let fallbackRan = false;
      const doFallback = () => {
        if (fallbackRan || resolved) return;
        fallbackRan = true;
        makeRequest('/', () => {
          finish(false, 0);
        });
      };

      makeRequest('/up', doFallback);
    });
  });

  // Get App Settings
  ipcMain.handle('system:get-settings', async () => {
    return configStore.getSettings();
  });

  // Save App Settings
  ipcMain.handle('system:save-settings', async (_, settings: Partial<AppSettings>) => {
    return configStore.saveSettings(settings);
  });
}
