import fs from 'fs';
import path from 'path';
import semver from 'semver';
import { ScanResult } from '../../types';

export class ProjectScanner {
  /**
   * Inspect a directory to see if it is a valid Laravel project
   */
  static inspectProject(projectPath: string): ScanResult | null {
    if (!fs.existsSync(projectPath) || !fs.statSync(projectPath).isDirectory()) {
      return null;
    }

    const artisanPath = path.join(projectPath, 'artisan');
    const composerJsonPath = path.join(projectPath, 'composer.json');

    const isLaravel = fs.existsSync(artisanPath) && fs.existsSync(composerJsonPath);
    if (!isLaravel) {
      return null;
    }

    let phpConstraint = '^8.2';
    let platformCheckMinPhp: string | null = null;

    // Clean up any legacy .env.lararunner.bak file
    const legacyBak = path.join(projectPath, '.env.lararunner.bak');
    if (fs.existsSync(legacyBak)) {
      try {
        fs.unlinkSync(legacyBak);
      } catch {}
    }

    let laravelVersion: string | null = null;
    let name = path.basename(projectPath);

    // 1. Read composer.json
    try {
      const composerRaw = fs.readFileSync(composerJsonPath, 'utf8');
      const composerData = JSON.parse(composerRaw);
      if (composerData.name) {
        const parts = composerData.name.split('/');
        if (parts.length > 1 && parts[1] !== 'laravel') {
          name = parts[1];
        }
      }
      if (composerData.require && composerData.require.php) {
        phpConstraint = composerData.require.php;
      }
    } catch (err) {
      console.error(`Error reading composer.json in ${projectPath}:`, err);
    }

    // 2. Check vendor/composer/platform_check.php if vendor exists
    const platformCheckPath = path.join(projectPath, 'vendor', 'composer', 'platform_check.php');
    if (fs.existsSync(platformCheckPath)) {
      try {
        const platformCheckRaw = fs.readFileSync(platformCheckPath, 'utf8');
        // Match: if (!(PHP_VERSION_ID >= 80400))
        const versionIdMatch = platformCheckRaw.match(/PHP_VERSION_ID\s*>=\s*(\d{5})/);
        if (versionIdMatch) {
          const rawId = parseInt(versionIdMatch[1], 10);
          const major = Math.floor(rawId / 10000);
          const minor = Math.floor((rawId % 10000) / 100);
          const patch = rawId % 100;
          platformCheckMinPhp = `${major}.${minor}.${patch}`;
        } else {
          // Fallback match: require a PHP version ">= 8.4.0"
          const stringMatch = platformCheckRaw.match(/require\s+a\s+PHP\s+version\s+">=?\s*([0-9.]+)"/i);
          if (stringMatch) {
            platformCheckMinPhp = stringMatch[1];
          }
        }

        // If platform check requires a higher PHP version than composer.json, upgrade constraint
        if (platformCheckMinPhp) {
          const semPlatform = semver.coerce(platformCheckMinPhp);
          const semConstraint = semver.coerce(phpConstraint);
          if (semPlatform && semConstraint && semver.gt(semPlatform, semConstraint)) {
            phpConstraint = `>=${platformCheckMinPhp}`;
          }
        }
      } catch (err) {
        console.error(`Error reading platform_check.php in ${projectPath}:`, err);
      }
    }

    // 3. Read composer.lock for exact Laravel Framework version and highest package PHP requirement
    const composerLockPath = path.join(projectPath, 'composer.lock');
    if (fs.existsSync(composerLockPath)) {
      try {
        const lockRaw = fs.readFileSync(composerLockPath, 'utf8');
        const lockData = JSON.parse(lockRaw);
        
        const allPackages = [
          ...(Array.isArray(lockData.packages) ? lockData.packages : []),
          ...(Array.isArray(lockData['packages-dev']) ? lockData['packages-dev'] : [])
        ];

        let highestMinPhp: semver.SemVer | null = platformCheckMinPhp ? semver.coerce(platformCheckMinPhp) : null;

        for (const pkg of allPackages) {
          // Detect framework version
          if (pkg.name === 'laravel/framework' && pkg.version) {
            laravelVersion = pkg.version.replace(/^v/, '');
          }

          // Check if any installed dependency requires a higher PHP version
          if (pkg.require && pkg.require.php) {
            const reqPhp = pkg.require.php.toString().trim();
            const coerced = semver.coerce(reqPhp);
            if (coerced) {
              if (!highestMinPhp || semver.gt(coerced, highestMinPhp)) {
                highestMinPhp = coerced;
              }
            }
          }
        }

        if (highestMinPhp) {
          const semConstraint = semver.coerce(phpConstraint);
          if (semConstraint && semver.gt(highestMinPhp, semConstraint)) {
            phpConstraint = `>=${highestMinPhp.version}`;
            if (!platformCheckMinPhp) {
              platformCheckMinPhp = highestMinPhp.version;
            }
          }
        }
      } catch (err) {
        console.error(`Error reading composer.lock in ${projectPath}:`, err);
      }
    }

    // 4. Read .env if available to get APP_NAME
    const envPath = path.join(projectPath, '.env');
    if (fs.existsSync(envPath)) {
      try {
        const envContent = fs.readFileSync(envPath, 'utf8');
        const appNameMatch = envContent.match(/^APP_NAME=(.+)$/m);
        if (appNameMatch && appNameMatch[1]) {
          const cleanedName = appNameMatch[1].trim().replace(/^["']|["']$/g, '');
          if (cleanedName && cleanedName.toLowerCase() !== 'laravel') {
            name = cleanedName;
          }
        }
      } catch (err) {
        // Ignore .env read errors
      }
    }

    // 5. Read package.json & node_modules
    const packageJsonPath = path.join(projectPath, 'package.json');
    let hasPackageJson = false;
    let hasDevScript = false;
    let packageManager: 'npm' | 'pnpm' | 'yarn' | 'bun' = 'npm';

    if (fs.existsSync(packageJsonPath)) {
      hasPackageJson = true;
      try {
        const pkgRaw = fs.readFileSync(packageJsonPath, 'utf8');
        const pkgData = JSON.parse(pkgRaw);
        if (pkgData.scripts && (pkgData.scripts.dev || pkgData.scripts.watch || pkgData.scripts.start)) {
          hasDevScript = true;
        }
      } catch (err) {
        // Ignore
      }

      // Check lock files to determine preferred package manager
      if (fs.existsSync(path.join(projectPath, 'pnpm-lock.yaml'))) {
        packageManager = 'pnpm';
      } else if (fs.existsSync(path.join(projectPath, 'yarn.lock'))) {
        packageManager = 'yarn';
      } else if (fs.existsSync(path.join(projectPath, 'bun.lockb')) || fs.existsSync(path.join(projectPath, 'bun.lock'))) {
        packageManager = 'bun';
      } else {
        packageManager = 'npm';
      }
    }

    const hasVendor = fs.existsSync(path.join(projectPath, 'vendor', 'autoload.php'));
    const hasNodeModules = hasPackageJson ? fs.existsSync(path.join(projectPath, 'node_modules')) : true;

    // 6. Read .git/HEAD for active branch
    let gitBranch: string | null = null;
    const gitHeadPath = path.join(projectPath, '.git', 'HEAD');
    if (fs.existsSync(gitHeadPath)) {
      try {
        const headContent = fs.readFileSync(gitHeadPath, 'utf8').trim();
        if (headContent.startsWith('ref: refs/heads/')) {
          gitBranch = headContent.replace('ref: refs/heads/', '');
        } else if (headContent.length >= 7) {
          gitBranch = headContent.substring(0, 7);
        }
      } catch {
        // Ignore git read error
      }
    }

    return {
      path: projectPath,
      name,
      isLaravel: true,
      laravelVersion,
      phpConstraint,
      platformCheckMinPhp,
      hasPackageJson,
      hasDevScript,
      hasVendor,
      hasNodeModules,
      gitBranch,
      packageManager,
      alreadyAdded: false,
    };
  }

  /**
   * Scan a folder (e.g. D:\laragon\www) for all Laravel projects in its immediate subfolders
   */
  static scanDirectory(directoryPath: string, existingPaths: string[] = []): ScanResult[] {
    const results: ScanResult[] = [];
    if (!fs.existsSync(directoryPath) || !fs.statSync(directoryPath).isDirectory()) {
      return results;
    }

    const items = fs.readdirSync(directoryPath);
    for (const item of items) {
      const fullPath = path.join(directoryPath, item);
      try {
        if (fs.statSync(fullPath).isDirectory()) {
          const inspected = this.inspectProject(fullPath);
          if (inspected) {
            inspected.alreadyAdded = existingPaths.some(
              (p) => path.normalize(p).toLowerCase() === path.normalize(fullPath).toLowerCase()
            );
            results.push(inspected);
          }
        }
      } catch (err) {
        // Skip inaccessible folders
      }
    }

    // Sort strictly alphabetically by folder name (case-insensitive, natural sort)
    return results.sort((a, b) => {
      const folderA = path.basename(a.path).toLowerCase();
      const folderB = path.basename(b.path).toLowerCase();
      return folderA.localeCompare(folderB, undefined, { numeric: true, sensitivity: 'base' });
    });
  }
}
