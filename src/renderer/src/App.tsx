import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { ProjectList } from './components/ProjectList';
import { AddProjectModal } from './components/AddProjectModal';
import { ScanLaragonModal } from './components/ScanLaragonModal';
import { LogViewerModal } from './components/LogViewerModal';
import { PhpManagerModal } from './components/PhpManagerModal';
import { ProjectSettingsModal } from './components/ProjectSettingsModal';
import { SettingsModal } from './components/SettingsModal';
import { EnvEditorModal } from './components/EnvEditorModal';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { TunnelModal } from './components/TunnelModal';
import { LaravelProject, PhpBinary, AppSettings, ScanResult } from './types';

export const App: React.FC = () => {
  const [projects, setProjects] = useState<LaravelProject[]>([]);
  const [phpBinaries, setPhpBinaries] = useState<PhpBinary[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>(() => {
    return (localStorage.getItem('lararunner_view_mode') as 'list' | 'grid') || 'list';
  });
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
    return (localStorage.getItem('lararunner_theme') as 'light' | 'dark' | 'system') || 'system';
  });

  const [settings, setSettings] = useState<AppSettings>({
    laragonPath: 'D:\\laragon',
    customPhpPaths: [],
    defaultPortRangeStart: 8000,
    autoScanOnStartup: false,
    startMinimized: false,
    theme: 'system',
    maxLogLines: 1000,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'running' | 'stopped' | 'favorites'>('all');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [isPhpModalOpen, setIsPhpModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [activeLogProject, setActiveLogProject] = useState<LaravelProject | null>(null);
  const [activeSettingsProject, setActiveSettingsProject] = useState<LaravelProject | null>(null);
  const [activeEnvProject, setActiveEnvProject] = useState<LaravelProject | null>(null);
  const [activeTunnelProject, setActiveTunnelProject] = useState<LaravelProject | null>(null);
  const [paletteProjectId, setPaletteProjectId] = useState<string | undefined>(undefined);

  const [isStartingAll, setIsStartingAll] = useState(false);
  const [isStoppingAll, setIsStoppingAll] = useState(false);

  // Apply theme to document root (Light / Dark / System)
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyCurrentTheme = () => {
      if (theme === 'dark') {
        root.classList.add('dark');
      } else if (theme === 'light') {
        root.classList.remove('dark');
      } else {
        if (mediaQuery.matches) {
          root.classList.add('dark');
        } else {
          root.classList.remove('dark');
        }
      }
    };

    applyCurrentTheme();

    const listener = () => {
      if (theme === 'system') {
        applyCurrentTheme();
      }
    };

    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, [theme]);

  // Global Ctrl + K Keyboard Shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Load all initial data
  const loadData = useCallback(async () => {
    try {
      const [projList, phps, currentSettings] = await Promise.all([
        window.api.projects.getAll(),
        window.api.php.getInstalled(),
        window.api.system.getSettings(),
      ]);
      setProjects(projList || []);
      setPhpBinaries(phps || []);
      if (currentSettings) {
        setSettings(currentSettings);
        if (currentSettings.theme && !localStorage.getItem('lararunner_theme')) {
          setTheme(currentSettings.theme as any);
        }
      }
    } catch (err) {
      console.error('Failed to load initial data:', err);
    }
  }, []);

  const projectsRef = useRef<LaravelProject[]>(projects);
  projectsRef.current = projects;

  const checkHealth = useCallback(async () => {
    const running = projectsRef.current.filter((p) => p.status === 'running' && p.activePort);
    if (running.length === 0) return;

    try {
      const results = await Promise.all(
        running.map(async (proj) => {
          try {
            const res = await window.api.system.pingPort(proj.activePort!);
            return {
              id: proj.id,
              latencyMs: res.online ? res.latencyMs : null,
              healthStatus: (res.online ? 'online' : 'checking') as 'online' | 'checking',
            };
          } catch {
            return {
              id: proj.id,
              latencyMs: null,
              healthStatus: 'checking' as const,
            };
          }
        })
      );

      setProjects((prev) => {
        let hasChange = false;
        const next = prev.map((p) => {
          const match = results.find((r) => r.id === p.id);
          if (!match) return p;
          if (p.healthStatus === match.healthStatus && p.latencyMs === match.latencyMs) {
            return p;
          }
          hasChange = true;
          return {
            ...p,
            latencyMs: match.latencyMs,
            healthStatus: match.healthStatus,
          };
        });
        return hasChange ? next : prev;
      });
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    loadData();

    const removeStatusListener = window.api.events.onProjectStatusChanged((update) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id === update.projectId) {
            const updated = { ...p, ...update };
            if (update.status === 'stopped' || update.status === 'error') {
              updated.healthStatus = 'offline';
              updated.latencyMs = null;
            } else if (update.status === 'starting') {
              updated.healthStatus = 'checking';
              updated.latencyMs = null;
            }
            return updated;
          }
          return p;
        })
      );

      setActiveLogProject((prev) =>
        prev && prev.id === update.projectId
          ? {
              ...prev,
              ...update,
              healthStatus:
                update.status === 'stopped' || update.status === 'error'
                  ? 'offline'
                  : update.status === 'starting'
                  ? 'checking'
                  : prev.healthStatus,
              latencyMs:
                update.status === 'stopped' || update.status === 'error' || update.status === 'starting'
                  ? null
                  : prev.latencyMs,
            }
          : prev
      );

      if (update.status === 'running') {
        setTimeout(checkHealth, 150);
      }
    });

    return () => {
      removeStatusListener();
    };
  }, [loadData, checkHealth]);

  // Periodic Health Check Ping for running servers
  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 1500);

    return () => {
      clearInterval(interval);
    };
  }, [checkHealth]);

  const handleViewModeChange = (mode: 'list' | 'grid') => {
    setViewMode(mode);
    localStorage.setItem('lararunner_view_mode', mode);
  };

  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);
    localStorage.setItem('lararunner_theme', newTheme);
    window.api.system.saveSettings({ theme: newTheme });
  };

  // Project Action Handlers
  const handleStartProject = async (id: string) => {
    try {
      await window.api.process.start(id);
    } catch (err: any) {
      console.error('Start project failed:', err);
    }
  };

  const handleStopProject = async (id: string) => {
    try {
      await window.api.process.stop(id);
    } catch (err: any) {
      console.error('Stop project failed:', err);
    }
  };

  const handleRestartProject = async (id: string) => {
    try {
      await window.api.process.restart(id);
    } catch (err: any) {
      console.error('Restart project failed:', err);
    }
  };

  const handleStartAll = async () => {
    setIsStartingAll(true);
    try {
      await window.api.process.startAll();
    } finally {
      setIsStartingAll(false);
    }
  };

  const handleStopAll = async () => {
    setIsStoppingAll(true);
    try {
      await window.api.process.stopAll();
    } finally {
      setIsStoppingAll(false);
    }
  };

  const handleRunArtisanCommand = async (projectId: string, args: string[]) => {
    return window.api.process.runArtisanCommand(projectId, args);
  };

  const handleRunToolCommand = async (
    projectId: string,
    toolType:
      | 'composer-install'
      | 'composer-update'
      | 'composer-dump'
      | 'artisan-optimize'
      | 'artisan-migrate'
      | 'npm-install'
  ) => {
    await window.api.process.runToolCommand(projectId, toolType);
    const updated = await window.api.projects.reinspect(projectId);
    if (updated) {
      setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
    }
  };

  const handleToggleFavorite = async (id: string) => {
    const proj = projects.find((p) => p.id === id);
    if (!proj) return;
    const newFav = !proj.favorite;
    await window.api.projects.update(id, { favorite: newFav });
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, favorite: newFav } : p)));
  };

  const handleAddProject = async (data: {
    path: string;
    name: string;
    defaultPort: number;
    selectedPhpId: string;
    autoRunNpm: boolean;
  }) => {
    await window.api.projects.add(data);
    await loadData();
  };

  const handleBatchImport = async (selected: ScanResult[]) => {
    await window.api.projects.batchAdd(selected);
    await loadData();
  };

  const handleUpdateProject = async (id: string, updates: Partial<LaravelProject>) => {
    await window.api.projects.update(id, updates);
    await loadData();
  };

  const handleDeleteProject = async (id: string) => {
    const proj = projects.find((p) => p.id === id);
    if (proj?.status === 'running') {
      await window.api.process.stop(id);
    }
    await window.api.projects.remove(id);
    await loadData();
  };

  const handleStartTunnel = async (projectId: string, port: number) => {
    const res = await window.api.tunnel.start(projectId, port);
    if (res.success && res.url) {
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, tunnelUrl: res.url } : p))
      );
      setActiveTunnelProject((prev) =>
        prev && prev.id === projectId ? { ...prev, tunnelUrl: res.url } : prev
      );
    }
    return res;
  };

  const handleStopTunnel = async (projectId: string) => {
    try {
      await window.api.tunnel.stop(projectId);
    } finally {
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, tunnelUrl: null } : p))
      );
      setActiveTunnelProject((prev) =>
        prev && prev.id === projectId ? { ...prev, tunnelUrl: null } : prev
      );
    }
    return true;
  };

  const handleSaveSettings = async (newSettings: Partial<AppSettings>) => {
    const updated = await window.api.system.saveSettings(newSettings);
    setSettings(updated);
    await loadData();
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 dark:bg-[#0a0e17] text-slate-800 dark:text-slate-100 overflow-hidden select-none transition-colors duration-150">
      {/* Top Navbar */}
      <Navbar
        projects={projects}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterStatus={filterStatus}
        onFilterStatusChange={setFilterStatus}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        theme={theme}
        onThemeChange={handleThemeChange}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onOpenScanModal={() => setIsScanModalOpen(true)}
        onOpenPhpModal={() => setIsPhpModalOpen(true)}
        onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
        onOpenCommandPalette={() => {
          setPaletteProjectId(undefined);
          setIsCommandPaletteOpen(true);
        }}
        onStartAll={handleStartAll}
        onStopAll={handleStopAll}
        onRefresh={loadData}
        isStartingAll={isStartingAll}
        isStoppingAll={isStoppingAll}
      />

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto flex flex-col bg-slate-100/60 dark:bg-[#070b13]">
        <ProjectList
          projects={projects}
          phpBinaries={phpBinaries}
          searchQuery={searchQuery}
          filterStatus={filterStatus}
          viewMode={viewMode}
          onStart={handleStartProject}
          onStop={handleStopProject}
          onRestart={handleRestartProject}
          onOpenLogs={(p) => setActiveLogProject(p)}
          onOpenSettings={(p) => setActiveSettingsProject(p)}
          onOpenEnvModal={(p) => setActiveEnvProject(p)}
          onOpenTunnelModal={(p) => setActiveTunnelProject(p)}
          onOpenCommandPalette={(p) => {
            setPaletteProjectId(p.id);
            setIsCommandPaletteOpen(true);
          }}
          onToggleFavorite={handleToggleFavorite}
          onDelete={handleDeleteProject}
          onOpenBrowser={(url) => window.api.system.openBrowser(url)}
          onOpenExplorer={(path) => window.api.system.openInExplorer(path)}
          onOpenEditor={(path) => window.api.system.openInEditor(path)}
          onOpenTerminal={(path) => window.api.system.openTerminal(path)}
          onRunToolCommand={handleRunToolCommand}
          onOpenAddModal={() => setIsAddModalOpen(true)}
          onOpenScanModal={() => setIsScanModalOpen(true)}
        />
      </main>

      {/* Modals */}
      <AddProjectModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddProject}
        phpBinaries={phpBinaries}
      />

      <ScanLaragonModal
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
        onImport={handleBatchImport}
        defaultLaragonPath={settings.laragonPath}
      />

      <LogViewerModal
        isOpen={Boolean(activeLogProject)}
        onClose={() => setActiveLogProject(null)}
        project={projects.find((p) => p.id === activeLogProject?.id) || activeLogProject}
        onStart={handleStartProject}
        onStop={handleStopProject}
        onRestart={handleRestartProject}
        onOpenBrowser={(url) => window.api.system.openBrowser(url)}
        onRunToolCommand={handleRunToolCommand}
      />

      <PhpManagerModal
        isOpen={isPhpModalOpen}
        onClose={() => setIsPhpModalOpen(false)}
        installedBinaries={phpBinaries}
        onRefreshInstalled={async () => {
          const phps = await window.api.php.getInstalled();
          setPhpBinaries(phps);
        }}
        onOpenExplorer={(path) => window.api.system.showInFolder(path)}
      />

      <ProjectSettingsModal
        isOpen={Boolean(activeSettingsProject)}
        onClose={() => setActiveSettingsProject(null)}
        project={activeSettingsProject}
        onUpdate={handleUpdateProject}
        phpBinaries={phpBinaries}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={settings}
        theme={theme}
        onThemeChange={handleThemeChange}
        onSaveSettings={handleSaveSettings}
        onOpenExplorer={(path) => window.api.system.openInExplorer(path)}
      />

      <EnvEditorModal
        isOpen={Boolean(activeEnvProject)}
        onClose={() => setActiveEnvProject(null)}
        project={activeEnvProject}
      />

      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        projects={projects}
        activeProjectId={paletteProjectId}
        onRunCommand={handleRunArtisanCommand}
      />

      <TunnelModal
        isOpen={Boolean(activeTunnelProject)}
        onClose={() => setActiveTunnelProject(null)}
        project={activeTunnelProject}
        onStartTunnel={handleStartTunnel}
        onStopTunnel={handleStopTunnel}
        onOpenEnvModal={(p) => setActiveEnvProject(p)}
      />
    </div>
  );
};
export default App;
