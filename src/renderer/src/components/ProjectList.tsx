import React from 'react';
import { ProjectCard } from './ProjectCard';
import { ProjectRow } from './ProjectRow';
import { LaravelProject, PhpBinary } from '../types';
import { FolderSearch, Plus, Flame, SearchX } from 'lucide-react';

interface ProjectListProps {
  projects: LaravelProject[];
  phpBinaries: PhpBinary[];
  searchQuery: string;
  filterStatus: 'all' | 'running' | 'stopped' | 'favorites';
  viewMode: 'list' | 'grid';
  onStart: (id: string) => void;
  onStop: (id: string) => void;
  onRestart: (id: string) => void;
  onOpenLogs: (project: LaravelProject) => void;
  onOpenSettings: (project: LaravelProject) => void;
  onOpenEnvModal: (project: LaravelProject) => void;
  onOpenCommandPalette: (project: LaravelProject) => void;
  onOpenTunnelModal: (project: LaravelProject) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenBrowser: (url: string) => void;
  onOpenExplorer: (path: string) => void;
  onOpenEditor: (path: string) => void;
  onOpenTerminal: (path: string) => void;
  onRunToolCommand: (
    projectId: string,
    toolType:
      | 'composer-install'
      | 'composer-update'
      | 'composer-dump'
      | 'artisan-optimize'
      | 'artisan-migrate'
      | 'npm-install'
  ) => Promise<void>;
  onOpenAddModal: () => void;
  onOpenScanModal: () => void;
}

export const ProjectList: React.FC<ProjectListProps> = ({
  projects,
  phpBinaries,
  searchQuery,
  filterStatus,
  viewMode,
  onStart,
  onStop,
  onRestart,
  onOpenLogs,
  onOpenSettings,
  onOpenEnvModal,
  onOpenCommandPalette,
  onOpenTunnelModal,
  onToggleFavorite,
  onDelete,
  onOpenBrowser,
  onOpenExplorer,
  onOpenEditor,
  onOpenTerminal,
  onRunToolCommand,
  onOpenAddModal,
  onOpenScanModal,
}) => {
  // Sort with favorites pinned to top
  const sorted = [...projects].sort((a, b) => {
    if (a.favorite && !b.favorite) return -1;
    if (!a.favorite && b.favorite) return 1;
    return a.name.localeCompare(b.name);
  });

  const filtered = sorted.filter((project) => {
    if (filterStatus === 'favorites' && !project.favorite) return false;
    if (filterStatus === 'running' && project.status !== 'running') return false;
    if (filterStatus === 'stopped' && project.status === 'running') return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      project.name.toLowerCase().includes(q) ||
      project.path.toLowerCase().includes(q) ||
      (project.resolvedPhpVersion && project.resolvedPhpVersion.toLowerCase().includes(q)) ||
      (project.gitBranch && project.gitBranch.toLowerCase().includes(q)) ||
      (project.activePort && project.activePort.toString().includes(q))
    );
  });

  // Empty State - No Projects Added Yet
  if (projects.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-300">
        <div className="w-16 h-16 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900/40 flex items-center justify-center mb-4 text-orange-500 shadow-lg shadow-orange-500/10">
          <Flame className="w-8 h-8" />
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">No Projects Added</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-1 mb-6">
          Add an existing project folder to manage runtimes, ports, and workers effortlessly.
        </p>

        <div className="flex items-center gap-3">

          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-semibold text-xs shadow-md shadow-orange-500/20 transition-all hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4 text-orange-500" />
            <span>Add Folder Manually</span>
          </button>
        </div>
      </div>
    );
  }

  // Filter Empty State
  if (filtered.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-200">
        <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3 text-slate-400">
          <SearchX className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No matching projects found</h3>
        <p className="text-xs text-slate-400 mt-1">Try adjusting your search query or status filter.</p>
      </div>
    );
  }

  // 1. Table / List View
  if (viewMode === 'list') {
    return (
      <div className="p-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Project & Location</th>
                <th className="py-3 px-4">Framework & PHP</th>
                <th className="py-3 px-4">Port / Link</th>
                <th className="py-3 px-4">Services Active</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
              {filtered.map((project) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  phpBinaries={phpBinaries}
                  onStart={onStart}
                  onStop={onStop}
                  onRestart={onRestart}
                  onOpenLogs={onOpenLogs}
                  onOpenSettings={onOpenSettings}
                  onOpenEnvModal={onOpenEnvModal}
                  onOpenCommandPalette={onOpenCommandPalette}
                  onOpenTunnelModal={onOpenTunnelModal}
                  onToggleFavorite={onToggleFavorite}
                  onDelete={onDelete}
                  onOpenBrowser={onOpenBrowser}
                  onOpenExplorer={onOpenExplorer}
                  onOpenEditor={onOpenEditor}
                  onOpenTerminal={onOpenTerminal}
                  onRunToolCommand={onRunToolCommand}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 2. Grid / Bento Card View
  return (
    <div className="p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {filtered.map((project) => (
        <ProjectCard
          key={project.id}
          project={project}
          phpBinaries={phpBinaries}
          onStart={onStart}
          onStop={onStop}
          onRestart={onRestart}
          onOpenLogs={onOpenLogs}
          onOpenSettings={onOpenSettings}
          onOpenEnvModal={onOpenEnvModal}
          onOpenCommandPalette={onOpenCommandPalette}
          onOpenTunnelModal={onOpenTunnelModal}
          onToggleFavorite={onToggleFavorite}
          onDelete={onDelete}
          onOpenBrowser={onOpenBrowser}
          onOpenExplorer={onOpenExplorer}
          onOpenEditor={onOpenEditor}
          onOpenTerminal={onOpenTerminal}
          onRunToolCommand={onRunToolCommand}
        />
      ))}
    </div>
  );
};
