import fs from 'fs';
import path from 'path';
import { execFile, execSync } from 'child_process';
import { app } from 'electron';
import semver from 'semver';
import AdmZip from 'adm-zip';
import https from 'https';
import http from 'http';
import { PhpBinary, OtaPhpRelease, DownloadProgressPayload } from '../../types';

export class PhpManager {
  private runtimesDir: string;
  private otaCatalog: OtaPhpRelease[] = [
    {
      version: '8.4.6',
      majorMinor: '8.4',
      arch: 'x64',
      type: 'ts',
      title: 'PHP 8.4.6 (Thread Safe x64 - Latest)',
      downloadUrl: 'https://windows.php.net/downloads/releases/php-8.4.6-Win32-vs17-x64.zip',
      fileName: 'php-8.4.6-Win32-vs17-x64.zip',
      isInstalled: false,
    },
    {
      version: '8.3.16',
      majorMinor: '8.3',
      arch: 'x64',
      type: 'ts',
      title: 'PHP 8.3.16 (Thread Safe x64)',
      downloadUrl: 'https://windows.php.net/downloads/releases/php-8.3.16-Win32-vs16-x64.zip',
      fileName: 'php-8.3.16-Win32-vs16-x64.zip',
      isInstalled: false,
    },
    {
      version: '8.2.28',
      majorMinor: '8.2',
      arch: 'x64',
      type: 'ts',
      title: 'PHP 8.2.28 (Thread Safe x64)',
      downloadUrl: 'https://windows.php.net/downloads/releases/php-8.2.28-Win32-vs16-x64.zip',
      fileName: 'php-8.2.28-Win32-vs16-x64.zip',
      isInstalled: false,
    },
    {
      version: '8.1.31',
      majorMinor: '8.1',
      arch: 'x64',
      type: 'ts',
      title: 'PHP 8.1.31 (Thread Safe x64)',
      downloadUrl: 'https://windows.php.net/downloads/releases/archives/php-8.1.31-Win32-vs16-x64.zip',
      fileName: 'php-8.1.31-Win32-vs16-x64.zip',
      isInstalled: false,
    },
    {
      version: '8.0.30',
      majorMinor: '8.0',
      arch: 'x64',
      type: 'ts',
      title: 'PHP 8.0.30 (Thread Safe x64)',
      downloadUrl: 'https://windows.php.net/downloads/releases/archives/php-8.0.30-Win32-vs16-x64.zip',
      fileName: 'php-8.0.30-Win32-vs16-x64.zip',
      isInstalled: false,
    },
    {
      version: '7.4.33',
      majorMinor: '7.4',
      arch: 'x64',
      type: 'ts',
      title: 'PHP 7.4.33 (Thread Safe x64)',
      downloadUrl: 'https://windows.php.net/downloads/releases/archives/php-7.4.33-Win32-vc15-x64.zip',
      fileName: 'php-7.4.33-Win32-vc15-x64.zip',
      isInstalled: false,
    },
  ];

  constructor() {
    const userDataPath = app ? app.getPath('userData') : path.join(process.env.APPDATA || '.', 'LaraRunner');
    this.runtimesDir = path.join(userDataPath, 'php_runtimes');
    if (!fs.existsSync(this.runtimesDir)) {
      try {
        fs.mkdirSync(this.runtimesDir, { recursive: true });
      } catch (err) {
        console.error('Failed to create php_runtimes dir:', err);
      }
    }
  }

  /**
   * Discover all PHP binaries across Laragon, App Runtimes, System PATH, and custom paths
   */
  public async discoverPhpBinaries(laragonPath?: string, customPaths: string[] = []): Promise<PhpBinary[]> {
    const binaries: PhpBinary[] = [];
    const scannedPaths = new Set<string>();

    const searchDirs: { path: string; source: PhpBinary['source'] }[] = [];

    // 1. Laragon PHP directories
    const candidateLaragonPaths = [
      laragonPath,
      'D:\\laragon',
      'C:\\laragon',
      'E:\\laragon',
    ].filter((p): p is string => typeof p === 'string' && fs.existsSync(p));

    for (const lPath of candidateLaragonPaths) {
      const phpDir = path.join(lPath, 'bin', 'php');
      if (fs.existsSync(phpDir)) {
        try {
          const subdirs = fs.readdirSync(phpDir);
          for (const subdir of subdirs) {
            const fullDir = path.join(phpDir, subdir);
            if (fs.statSync(fullDir).isDirectory()) {
              searchDirs.push({ path: fullDir, source: 'laragon' });
            }
          }
        } catch (err) {
          console.error(`Error reading ${phpDir}:`, err);
        }
      }
    }

    // 2. LaraRunner managed runtimes
    if (fs.existsSync(this.runtimesDir)) {
      try {
        const subdirs = fs.readdirSync(this.runtimesDir);
        for (const subdir of subdirs) {
          const fullDir = path.join(this.runtimesDir, subdir);
          if (fs.statSync(fullDir).isDirectory()) {
            searchDirs.push({ path: fullDir, source: 'app_runtime' });
          }
        }
      } catch (err) {
        console.error(`Error reading runtimesDir:`, err);
      }
    }

    // 3. Custom paths
    for (const cPath of customPaths) {
      if (fs.existsSync(cPath)) {
        searchDirs.push({ path: cPath, source: 'custom' });
      }
    }

    // Inspect each directory
    for (const { path: dirPath, source } of searchDirs) {
      const phpExe = path.join(dirPath, 'php.exe');
      if (fs.existsSync(phpExe) && !scannedPaths.has(phpExe.toLowerCase())) {
        scannedPaths.add(phpExe.toLowerCase());
        const info = await this.inspectPhpExecutable(phpExe, source);
        if (info) {
          binaries.push(info);
        }
      }
    }

    // Sort binaries descending by version (newest first: 8.4 -> 8.3 -> 8.2 ...)
    binaries.sort((a, b) => {
      const semA = semver.coerce(a.version);
      const semB = semver.coerce(b.version);
      if (semA && semB) {
        return semver.rcompare(semA, semB);
      }
      return b.version.localeCompare(a.version);
    });

    return binaries;
  }

  /**
   * Inspect a specific php.exe to extract exact version and extensions
   */
  public inspectPhpExecutable(phpExePath: string, source: PhpBinary['source']): Promise<PhpBinary | null> {
    return new Promise((resolve) => {
      execFile(phpExePath, ['-v'], { timeout: 4000 }, (err, stdout) => {
        if (err || !stdout) {
          // If execution fails, try fallback regex on directory name
          const match = path.basename(path.dirname(phpExePath)).match(/php[-_]?(\d+\.\d+\.\d+|\d+\.\d+)/i);
          if (match) {
            const ver = match[1];
            const sem = semver.coerce(ver);
            const majorMinor = sem ? `${sem.major}.${sem.minor}` : ver;
            return resolve({
              id: `${source}-${path.basename(path.dirname(phpExePath))}`,
              name: `PHP ${ver} (${source})`,
              version: ver,
              majorMinor,
              path: phpExePath,
              source,
              isValid: true,
              phpIniPath: this.findPhpIni(path.dirname(phpExePath)),
            });
          }
          return resolve(null);
        }

        // Parse version from stdout: "PHP 8.2.28 (cli) (built: ...)"
        const versionMatch = stdout.match(/PHP\s+([0-9]+\.[0-9]+\.[0-9]+[a-zA-Z0-9.-]*)/i);
        const versionStr = versionMatch ? versionMatch[1] : '8.2.0';
        const sem = semver.coerce(versionStr);
        const majorMinor = sem ? `${sem.major}.${sem.minor}` : versionStr.split('.').slice(0, 2).join('.');

        const dirName = path.basename(path.dirname(phpExePath));
        const binary: PhpBinary = {
          id: `${source}-${dirName}`,
          name: `PHP ${versionStr} (${source === 'laragon' ? 'Laragon' : source === 'app_runtime' ? 'OTA Download' : source})`,
          version: versionStr,
          majorMinor,
          path: phpExePath,
          source,
          isValid: true,
          phpIniPath: this.findPhpIni(path.dirname(phpExePath)),
        };

        resolve(binary);
      });
    });
  }

  private findPhpIni(phpDir: string): string | null {
    const candidates = ['php.ini', 'php.ini-development', 'php.ini-production'];
    for (const c of candidates) {
      const p = path.join(phpDir, c);
      if (fs.existsSync(p)) return p;
    }
    return null;
  }

  /**
   * Find the best matching PHP binary for a composer.json PHP constraint (e.g. "^8.2", ">=8.1", "~8.3.0", "8.2.*")
   */
  public resolvePhpForConstraint(constraint: string, availableBinaries: PhpBinary[]): PhpBinary | null {
    if (!availableBinaries.length) {
      return null;
    }

    if (!constraint || constraint === '*' || constraint === 'auto') {
      return availableBinaries[0];
    }

    // Clean composer constraint for semver
    let cleanConstraint = constraint.trim();

    // 1. First priority: Exact major.minor match (e.g., if constraint targets 8.2 and 8.2.28 is installed)
    const semConstraint = semver.coerce(cleanConstraint);
    if (semConstraint) {
      const targetMajorMinor = `${semConstraint.major}.${semConstraint.minor}`;
      const exactMinor = availableBinaries.find((b) => b.majorMinor === targetMajorMinor);
      if (exactMinor) return exactMinor;
    }

    // 2. Second priority: Find highest version that satisfies range
    const validRange = semver.validRange(cleanConstraint, { loose: true });
    if (validRange) {
      const matching = availableBinaries.filter((bin) => {
        const coerced = semver.coerce(bin.version);
        return coerced && semver.satisfies(coerced, validRange, { loose: true });
      });

      if (matching.length > 0) {
        return matching[0];
      }
    }

    // 3. Third priority: Nearest compatible major
    if (semConstraint) {
      const sameMajor = availableBinaries.find((b) => {
        const semB = semver.coerce(b.version);
        return semB && semB.major === semConstraint.major && semB.minor >= semConstraint.minor;
      });
      if (sameMajor) return sameMajor;
    }

    // 4. Final fallback: return latest installed PHP version
    return availableBinaries[0];
  }

  /**
   * Find Composer executable (composer.bat, composer.phar) from Laragon or system
   */
  public getComposerBinary(laragonPath?: string): { path: string; isPhar: boolean; dir: string } | null {
    const candidates = [
      laragonPath ? path.join(laragonPath, 'bin', 'composer') : null,
      'D:\\laragon\\bin\\composer',
      'C:\\laragon\\bin\\composer',
      'E:\\laragon\\bin\\composer',
    ].filter((p): p is string => typeof p === 'string' && fs.existsSync(p));

    for (const dir of candidates) {
      const bat = path.join(dir, 'composer.bat');
      if (fs.existsSync(bat)) {
        return { path: bat, isPhar: false, dir };
      }
      const phar = path.join(dir, 'composer.phar');
      if (fs.existsSync(phar)) {
        return { path: phar, isPhar: true, dir };
      }
    }

    return null;
  }

  /**
   * Get list of OTA PHP releases along with installation status
   */
  public async getOtaReleases(installedBinaries: PhpBinary[]): Promise<OtaPhpRelease[]> {
    return this.otaCatalog.map((release) => {
      const installed = installedBinaries.find(
        (b) => b.majorMinor === release.majorMinor || b.version === release.version
      );
      return {
        ...release,
        isInstalled: Boolean(installed),
        installedPath: installed ? installed.path : undefined,
      };
    });
  }

  /**
   * Download and install a PHP version from official Windows PHP zip OTA
   */
  public async downloadAndInstallPhp(
    releaseVersion: string,
    onProgress: (progress: DownloadProgressPayload) => void
  ): Promise<PhpBinary> {
    const release = this.otaCatalog.find((r) => r.version === releaseVersion);
    if (!release) {
      throw new Error(`PHP release version ${releaseVersion} not found in catalog.`);
    }

    const targetDirName = `php-${release.version}-x64`;
    const targetDirPath = path.join(this.runtimesDir, targetDirName);
    const tempZipPath = path.join(this.runtimesDir, release.fileName);

    // If already installed, re-verify and return
    const targetPhpExe = path.join(targetDirPath, 'php.exe');
    if (fs.existsSync(targetPhpExe)) {
      const inspected = await this.inspectPhpExecutable(targetPhpExe, 'app_runtime');
      if (inspected) {
        onProgress({
          version: release.version,
          receivedBytes: 100,
          totalBytes: 100,
          percentage: 100,
          status: 'completed',
        });
        return inspected;
      }
    }

    // Step 1: Download
    onProgress({
      version: release.version,
      receivedBytes: 0,
      totalBytes: 0,
      percentage: 0,
      status: 'downloading',
    });

    await this.downloadFileWithRedirects(release.downloadUrl, tempZipPath, (received, total) => {
      const percentage = total > 0 ? Math.round((received / total) * 100) : 50;
      onProgress({
        version: release.version,
        receivedBytes: received,
        totalBytes: total,
        percentage,
        status: 'downloading',
      });
    });

    // Step 2: Extract
    onProgress({
      version: release.version,
      receivedBytes: 100,
      totalBytes: 100,
      percentage: 90,
      status: 'extracting',
    });

    try {
      if (fs.existsSync(targetDirPath)) {
        fs.rmSync(targetDirPath, { recursive: true, force: true });
      }
      fs.mkdirSync(targetDirPath, { recursive: true });

      const zip = new AdmZip(tempZipPath);
      zip.extractAllTo(targetDirPath, true);
    } catch (err: any) {
      throw new Error(`Failed to extract PHP zip: ${err.message}`);
    } finally {
      // Clean up temporary zip
      if (fs.existsSync(tempZipPath)) {
        try {
          fs.unlinkSync(tempZipPath);
        } catch (_) {}
      }
    }

    // Step 3: Configure php.ini
    onProgress({
      version: release.version,
      receivedBytes: 100,
      totalBytes: 100,
      percentage: 95,
      status: 'configuring',
    });

    this.configurePhpIni(targetDirPath);

    // Step 4: Verify installation
    const phpBinary = await this.inspectPhpExecutable(targetPhpExe, 'app_runtime');
    if (!phpBinary) {
      throw new Error(`PHP installation failed: php.exe is not functional in ${targetDirPath}`);
    }

    onProgress({
      version: release.version,
      receivedBytes: 100,
      totalBytes: 100,
      percentage: 100,
      status: 'completed',
    });

    return phpBinary;
  }

  /**
   * Automatically setup and enable essential extensions in php.ini
   */
  private configurePhpIni(phpDir: string): void {
    const phpIniTarget = path.join(phpDir, 'php.ini');
    let baseIni = path.join(phpDir, 'php.ini-development');
    if (!fs.existsSync(baseIni)) {
      baseIni = path.join(phpDir, 'php.ini-production');
    }

    if (!fs.existsSync(baseIni) && !fs.existsSync(phpIniTarget)) {
      return;
    }

    let content = fs.existsSync(phpIniTarget)
      ? fs.readFileSync(phpIniTarget, 'utf8')
      : fs.readFileSync(baseIni, 'utf8');

    // 1. Enable extension_dir = "ext"
    content = content.replace(/;\s*extension_dir\s*=\s*"ext"/i, 'extension_dir = "ext"');
    content = content.replace(/;\s*extension_dir\s*=\s*"\\ext"/i, 'extension_dir = "ext"');

    // 2. Enable essential Laravel extensions
    const extensionsToEnable = [
      'curl',
      'fileinfo',
      'gd',
      'mbstring',
      'mysqli',
      'openssl',
      'pdo_mysql',
      'pdo_sqlite',
      'sqlite3',
      'zip',
      'sodium',
      'exif',
      'bcmath',
      'intl',
    ];

    for (const ext of extensionsToEnable) {
      const regex = new RegExp(`;\\s*extension\\s*=\\s*${ext}(\\.dll)?`, 'gi');
      content = content.replace(regex, `extension=${ext}`);
    }

    // 3. Set reasonable memory_limit and upload_max_filesize
    content = content.replace(/memory_limit\s*=\s*\d+M/i, 'memory_limit = 512M');
    content = content.replace(/upload_max_filesize\s*=\s*\d+M/i, 'upload_max_filesize = 128M');
    content = content.replace(/post_max_size\s*=\s*\d+M/i, 'post_max_size = 128M');

    fs.writeFileSync(phpIniTarget, content, 'utf8');
  }

  /**
   * Helper to download file following redirects
   */
  private downloadFileWithRedirects(
    fileUrl: string,
    destPath: string,
    onProgress: (received: number, total: number) => void
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const makeRequest = (currentUrl: string, redirectCount = 0) => {
        if (redirectCount > 5) {
          return reject(new Error('Too many redirects while downloading PHP.'));
        }

        const client = currentUrl.startsWith('https') ? https : http;
        client
          .get(currentUrl, (response) => {
            if (
              response.statusCode &&
              response.statusCode >= 300 &&
              response.statusCode < 400 &&
              response.headers.location
            ) {
              const redirectUrl = new URL(response.headers.location, currentUrl).href;
              return makeRequest(redirectUrl, redirectCount + 1);
            }

            if (response.statusCode !== 200) {
              return reject(new Error(`Download failed with status code ${response.statusCode}`));
            }

            const totalBytes = parseInt(response.headers['content-length'] || '0', 10);
            let receivedBytes = 0;

            const fileStream = fs.createWriteStream(destPath);
            response.on('data', (chunk) => {
              receivedBytes += chunk.length;
              onProgress(receivedBytes, totalBytes);
            });

            response.pipe(fileStream);

            fileStream.on('finish', () => {
              fileStream.close(() => resolve());
            });

            fileStream.on('error', (err) => {
              fs.unlink(destPath, () => {});
              reject(err);
            });
          })
          .on('error', (err) => {
            fs.unlink(destPath, () => {});
            reject(err);
          });
      };

      makeRequest(fileUrl);
    });
  }
}
