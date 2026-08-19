import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { LogMessage } from '../../types';

export class LogManager {
  private logsDir: string;
  private inMemoryLogs: Map<string, LogMessage[]> = new Map();
  private maxInMemoryLogs = 1000;

  constructor() {
    const userDataPath = app ? app.getPath('userData') : path.join(process.env.APPDATA || '.', 'LaraRunner');
    this.logsDir = path.join(userDataPath, 'logs');
    if (!fs.existsSync(this.logsDir)) {
      try {
        fs.mkdirSync(this.logsDir, { recursive: true });
      } catch (err) {
        console.error('Failed to create logs dir:', err);
      }
    }
  }

  public getLogFilePath(projectId: string): string {
    const sanitizedId = projectId.replace(/[^a-zA-Z0-9_-]/g, '_');
    return path.join(this.logsDir, `${sanitizedId}.log`);
  }

  public appendLog(
    projectId: string,
    source: LogMessage['source'],
    type: 'stdout' | 'stderr' | 'info' | 'error',
    text: string
  ): LogMessage {
    const message: LogMessage = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      projectId,
      source,
      type,
      text,
      timestamp: Date.now(),
    };

    // Store in memory
    if (!this.inMemoryLogs.has(projectId)) {
      this.inMemoryLogs.set(projectId, []);
    }
    const projectLogs = this.inMemoryLogs.get(projectId)!;
    projectLogs.push(message);
    if (projectLogs.length > this.maxInMemoryLogs) {
      projectLogs.splice(0, projectLogs.length - this.maxInMemoryLogs);
    }

    // Write to disk asynchronously
    const logFile = this.getLogFilePath(projectId);
    const dateStr = new Date(message.timestamp).toISOString();
    // Clean ANSI codes for file output if needed or keep raw
    const line = `[${dateStr}] [${source.toUpperCase()}] [${type.toUpperCase()}] ${text}\n`;

    fs.appendFile(logFile, line, (err) => {
      if (err) {
        console.error('Failed to write log file:', err);
      }
    });

    return message;
  }

  public getLogs(projectId: string): LogMessage[] {
    return this.inMemoryLogs.get(projectId) || [];
  }

  public clearLogs(projectId: string): void {
    this.inMemoryLogs.set(projectId, []);
    const logFile = this.getLogFilePath(projectId);
    if (fs.existsSync(logFile)) {
      try {
        fs.writeFileSync(logFile, '');
      } catch (err) {
        console.error('Failed to clear log file:', err);
      }
    }
  }

  public getLogsDirectory(): string {
    return this.logsDir;
  }
}
