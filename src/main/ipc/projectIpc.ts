import { ipcMain, dialog, BrowserWindow } from 'electron';
import { ConfigStore } from '../store/configStore';
import { ProjectScanner } from '../services/ProjectScanner';
import { LaravelProject, ScanResult } from '../../types';

export function registerProjectIpc(configStore: ConfigStore, getMainWindow: () => BrowserWindow | null) {
  // Get all projects with fresh inspection
  ipcMain.handle('project:get-all', async () => {
    const projects = configStore.getProjects();
    // Refresh platformCheck and vendor status
    for (const project of projects) {
      const inspected = ProjectScanner.inspectProject(project.path);
      if (inspected) {
        project.laravelVersion = inspected.laravelVersion;
        project.detectedPhpConstraint = inspected.phpConstraint;
        project.platformCheckMinPhp = inspected.platformCheckMinPhp;
        project.hasVendor = inspected.hasVendor;
        project.hasNodeModules = inspected.hasNodeModules;
      }
    }
    configStore.saveProjects(projects);
    return projects;
  });

  // Re-inspect a specific project
  ipcMain.handle('project:reinspect', async (_, projectId: string) => {
    const project = configStore.getProject(projectId);
    if (!project) return null;
    const inspected = ProjectScanner.inspectProject(project.path);
    if (inspected) {
      const updated = configStore.updateProject(projectId, {
        laravelVersion: inspected.laravelVersion,
        detectedPhpConstraint: inspected.phpConstraint,
        platformCheckMinPhp: inspected.platformCheckMinPhp,
        hasVendor: inspected.hasVendor,
        hasNodeModules: inspected.hasNodeModules,
        hasPackageJson: inspected.hasPackageJson,
        hasDevScript: inspected.hasDevScript,
      });
      return updated;
    }
    return project;
  });

  // Select folder via native Windows dialog
  ipcMain.handle('project:select-folder-dialog', async () => {
    const win = getMainWindow();
    const result = await dialog.showOpenDialog(win!, {
      properties: ['openDirectory'],
      title: 'Select Laravel Project Directory',
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    const selectedPath = result.filePaths[0];
    const inspected = ProjectScanner.inspectProject(selectedPath);
    return {
      path: selectedPath,
      inspected,
    };
  });

  // Add project from path
  ipcMain.handle('project:add', async (_, projectData: Partial<LaravelProject> & { path: string }) => {
    const inspected = ProjectScanner.inspectProject(projectData.path);
    if (!inspected) {
      throw new Error(`The selected folder does not appear to be a valid Laravel project: ${projectData.path}`);
    }

    const settings = configStore.getSettings();

    const id = `proj-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const newProject: LaravelProject = {
      id,
      name: projectData.name || inspected.name,
      path: projectData.path,
      laravelVersion: inspected.laravelVersion,
      detectedPhpConstraint: inspected.phpConstraint,
      platformCheckMinPhp: inspected.platformCheckMinPhp,
      selectedPhpId: projectData.selectedPhpId || 'auto',
      defaultPort: projectData.defaultPort || settings.defaultPortRangeStart || 8000,
      activePort: null,
      autoRunNpm: projectData.autoRunNpm !== undefined ? projectData.autoRunNpm : inspected.hasDevScript,
      npmPackageManager: inspected.packageManager,
      npmScript: 'dev',
      hasPackageJson: inspected.hasPackageJson,
      hasDevScript: inspected.hasDevScript,
      hasVendor: inspected.hasVendor,
      hasNodeModules: inspected.hasNodeModules,
      status: 'stopped',
      errorMessage: null,
      artisanPid: null,
      npmPid: null,
      startedAt: null,
      favorite: false,
      tags: [],
    };

    configStore.addProject(newProject);
    return newProject;
  });

  // Update project
  ipcMain.handle('project:update', async (_, { id, updates }: { id: string; updates: Partial<LaravelProject> }) => {
    return configStore.updateProject(id, updates);
  });

  // Remove project
  ipcMain.handle('project:remove', async (_, id: string) => {
    configStore.removeProject(id);
    return true;
  });

  // Scan folder (e.g. Laragon www)
  ipcMain.handle('project:scan-directory', async (_, customDir?: string) => {
    const settings = configStore.getSettings();
    const scanPath = customDir || (settings.laragonPath ? `${settings.laragonPath}\\www` : 'D:\\laragon\\www');
    const existingPaths = configStore.getProjects().map((p) => p.path);
    return ProjectScanner.scanDirectory(scanPath, existingPaths);
  });

  // Batch add scanned projects
  ipcMain.handle('project:batch-add', async (_, scanResults: ScanResult[]) => {
    const settings = configStore.getSettings();
    const addedProjects: LaravelProject[] = [];

    for (const item of scanResults) {
      const id = `proj-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      const newProject: LaravelProject = {
        id,
        name: item.name,
        path: item.path,
        laravelVersion: item.laravelVersion,
        detectedPhpConstraint: item.phpConstraint,
        platformCheckMinPhp: item.platformCheckMinPhp,
        selectedPhpId: 'auto',
        defaultPort: settings.defaultPortRangeStart || 8000,
        activePort: null,
        autoRunNpm: item.hasDevScript,
        npmPackageManager: item.packageManager,
        npmScript: 'dev',
        hasPackageJson: item.hasPackageJson,
        hasDevScript: item.hasDevScript,
        hasVendor: item.hasVendor,
        hasNodeModules: item.hasNodeModules,
        status: 'stopped',
        errorMessage: null,
        artisanPid: null,
        npmPid: null,
        startedAt: null,
        favorite: false,
        tags: [],
      };

      configStore.addProject(newProject);
      addedProjects.push(newProject);
    }

    return addedProjects;
  });
}
