import net from 'net';

export class PortManager {
  /**
   * Check if a specific port is currently available on localhost
   */
  static isPortAvailable(port: number, host: string = '127.0.0.1'): Promise<boolean> {
    return new Promise((resolve) => {
      const server = net.createServer();

      server.once('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE' || err.code === 'EACCES') {
          resolve(false);
        } else {
          resolve(false);
        }
      });

      server.once('listening', () => {
        server.close(() => {
          resolve(true);
        });
      });

      server.listen(port, host);
    });
  }

  /**
   * Find the next available port starting from startPort
   * @param startPort Default starting port (e.g. 8000)
   * @param reservedPorts Array of ports already allocated to active projects in this app
   */
  static async findAvailablePort(
    startPort: number = 8000,
    reservedPorts: number[] = [],
    host: string = '127.0.0.1'
  ): Promise<number> {
    let port = startPort;
    const maxPort = startPort + 1000;

    while (port <= maxPort) {
      if (!reservedPorts.includes(port)) {
        const available = await this.isPortAvailable(port, host);
        if (available) {
          return port;
        }
      }
      port++;
    }

    throw new Error(`No available port found in range ${startPort} - ${maxPort}`);
  }
}
