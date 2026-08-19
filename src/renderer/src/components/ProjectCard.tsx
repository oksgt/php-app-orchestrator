import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Square,
  RotateCw,
  ExternalLink,
  Terminal,
  Folder,
  Code2,
  Sliders,
  Trash2,
  Package,
  Wrench,
  ChevronDown,
  Database,
  Sparkles,
  MoreVertical,
  Flame,
  Star,
  GitBranch,
  FileCode,
  Layers,
  AlertTriangle,
  Globe,
} from 'lucide-react';
import { LaravelProject, PhpBinary } from '../types';

interface ProjectCardProps {
  project: LaravelProject;
  phpBinaries?: PhpBinary[];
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
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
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
}) => {
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  const isRunning = project.status === 'running';
  const isStarting = project.status === 'starting';
  const isStopping = project.status === 'stopping';
  const isError = project.status === 'error';

  const activeUrl = project.activePort ? `http://127.0.0.1:${project.activePort}` : null;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(event.target as Node)) {
        setShowToolsMenu(false);
      }
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToolClick = async (
    toolType:
      | 'composer-install'
      | 'composer-update'
      | 'composer-dump'
      | 'artisan-optimize'
      | 'artisan-migrate'
      | 'npm-install'
  ) => {
    setShowToolsMenu(false);
    onOpenLogs(project);
    await onRunToolCommand(project.id, toolType);
  };

  return (
    <div
      className={`group relative flex flex-col justify-between rounded-xl transition-all duration-200 border p-5 shadow-sm hover:shadow-md ${
        isRunning
          ? 'bg-white dark:bg-[#0f172a] border-emerald-500/40 shadow-emerald-500/5 ring-1 ring-emerald-500/15'
          : 'bg-white dark:bg-[#0f172a] border-slate-200/90 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      {/* 1. Header Area */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-3.5">
          {/* Brand Flame Icon + Title & Path */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-all ${
                isRunning
                  ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-200 dark:border-orange-800/50 text-orange-500'
                  : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
              }`}
            >
              <Flame className={`w-5 h-5 ${isRunning ? 'text-orange-500 animate-pulse' : ''}`} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate cursor-pointer hover:text-orange-500 transition-colors"
                  onClick={() => onOpenSettings(project)}
                  title={project.name}
                >
                  {project.name}
                </h3>

                {/* Status Pill */}
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                    isRunning
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                      : isStarting
                      ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 animate-pulse'
                      : isError
                      ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isRunning ? 'bg-emerald-500' : isStarting ? 'bg-amber-500' : isError ? 'bg-rose-500' : 'bg-slate-400'
                    }`}
                  />
                  {project.status}
                </span>

                {/* Git branch badge */}
                {project.gitBranch && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                    <GitBranch className="w-2.5 h-2.5 text-slate-400" />
                    <span>{project.gitBranch}</span>
                  </span>
                )}
              </div>

              {/* Directory Path */}
              <p
                className="text-[11px] text-slate-400 dark:text-slate-500 font-mono truncate hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer transition-colors mt-0.5"
                onClick={() => onOpenExplorer(project.path)}
                title="Click to open directory in Explorer"
              >
                {project.path}
              </p>
            </div>
          </div>

          {/* Right Header: Star + Port Button + More Menu */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Favorite Star */}
            <button
              onClick={() => onToggleFavorite(project.id)}
              className={`p-1.5 rounded-lg transition-colors ${
                project.favorite
                  ? 'text-amber-500 hover:text-amber-600 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40'
                  : 'text-slate-300 dark:text-slate-600 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={project.favorite ? 'Unpin favorite' : 'Pin to top'}
            >
              <Star className={`w-3.5 h-3.5 ${project.favorite ? 'fill-current' : ''}`} />
            </button>

            {/* Port Button with /up healthcheck validation */}
            {isRunning && activeUrl ? (
              project.healthStatus === 'online' ? (
                <button
                  onClick={() => onOpenBrowser(activeUrl)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-500/10 hover:bg-orange-100 dark:hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-500/30 text-xs font-mono font-bold transition-all shadow-sm group/link animate-in fade-in"
                  title={`Open ${activeUrl} in browser (Latency: ${project.latencyMs ?? 0}ms)`}
                >
                  <ExternalLink className="w-3 h-3 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform" />
                  <span>:{project.activePort}</span>
                  {project.latencyMs && project.latencyMs > 0 && (
                    <span className="text-[10px] text-orange-500/80 font-normal font-sans">
                      ({project.latencyMs}ms)
                    </span>
                  )}
                </button>
              ) : (
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40 text-xs font-semibold shadow-sm cursor-wait select-none"
                  title={`Server is booting on port :${project.activePort}... Waiting for /up endpoint`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                  <span className="font-mono text-[11px] font-bold">starting...</span>
                </div>
              )
            ) : (
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-800/60">
                :{project.defaultPort || 8000}
              </span>
            )}

            {/* Public Tunnel Active Badge / Launcher */}
            {isRunning && (
              <button
                onClick={() => onOpenTunnelModal(project)}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border transition-all shadow-sm ${
                  project.tunnelUrl
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-300 dark:border-sky-700/60'
                    : 'bg-white dark:bg-slate-800 text-slate-400 hover:text-sky-500 hover:bg-sky-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
                }`}
                title={project.tunnelUrl ? `Tunnel Active: ${project.tunnelUrl} (Click for QR Code)` : 'Share via 1-Click HTTPS Tunnel'}
              >
                <Globe className={`w-3.5 h-3.5 ${project.tunnelUrl ? 'text-sky-500 animate-pulse' : ''}`} />
                {project.tunnelUrl && <span>Live</span>}
              </button>
            )}

            {/* More Menu Dropdown */}
            <div className="relative" ref={moreRef}>
              <button
                onClick={() => setShowMoreMenu(!showMoreMenu)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="More options"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {showMoreMenu && (
                <div className="absolute right-0 top-8 z-50 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 text-xs text-slate-700 dark:text-slate-200 animate-in fade-in zoom-in-95">
                  <button
                    onClick={() => {
                      setShowMoreMenu(false);
                      onOpenTunnelModal(project);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-sky-600 dark:text-sky-400 font-semibold"
                  >
                    <Globe className="w-3.5 h-3.5 text-sky-500" />
                    <span>{project.tunnelUrl ? 'Tunnel QR Code / Manage' : '1-Click Public Tunnel'}</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowMoreMenu(false);
                      onOpenCommandPalette(project);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-orange-600 dark:text-orange-400 font-semibold"
                  >
                    <Terminal className="w-3.5 h-3.5 text-orange-500" />
                    <span>Artisan Palette (Ctrl+K)</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowMoreMenu(false);
                      onOpenEnvModal(project);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300"
                  >
                    <FileCode className="w-3.5 h-3.5 text-amber-500" />
                    <span>Edit .env</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowMoreMenu(false);
                      onOpenSettings(project);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300"
                  >
                    <Sliders className="w-3.5 h-3.5 text-slate-400" />
                    <span>Project Settings</span>
                  </button>

                  <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

                  <button
                    onClick={() => {
                      setShowMoreMenu(false);
                      onDelete(project.id);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center gap-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove from List</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. Bento Metrics Grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 my-3 p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 text-xs">
          {/* PHP Metric */}
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">PHP RUNTIME</span>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-800 dark:text-slate-200 font-mono text-xs">
                {project.resolvedPhpVersion || project.detectedPhpConstraint || 'Auto'}
              </span>
              {project.selectedPhpId && project.selectedPhpId !== 'auto' && (
                <span className="text-[9px] px-1.5 py-0.2 rounded font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800/50">
                  LOCK
                </span>
              )}
            </div>
          </div>

          {/* Host / Port Metric */}
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">PORT / HOST</span>
            <p className="font-bold text-slate-800 dark:text-slate-200 font-mono text-xs truncate">
              127.0.0.1:{project.activePort || project.defaultPort || 8000}
            </p>
          </div>

          {/* Framework Metric */}
          <div className="space-y-0.5 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">FRAMEWORK</span>
            <p className="font-bold text-orange-600 dark:text-orange-400 truncate text-xs">
              {project.laravelVersion ? `Laravel v${project.laravelVersion}` : 'Laravel App'}
            </p>
          </div>

          {/* Workers / Frontend Metric */}
          <div className="space-y-0.5 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">SERVICES ACTIVE</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {project.autoRunNpm && (
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Vite ✓
                </span>
              )}
              {project.autoRunQueue && (
                <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  Queue ✓
                </span>
              )}
              {project.autoRunSchedule && (
                <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                  Cron ✓
                </span>
              )}
              {!project.autoRunNpm && !project.autoRunQueue && !project.autoRunSchedule && (
                <span className="text-[10px] text-slate-400 font-medium">Artisan Only</span>
              )}
            </div>
          </div>
        </div>

        {/* Vendor Missing warning */}
        {!project.hasVendor && (
          <div className="my-2.5 p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Missing <code>vendor</code></span>
            </div>
            <button
              onClick={() => handleToolClick('composer-install')}
              className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold text-[10px] shrink-0 shadow-sm"
            >
              Composer Install
            </button>
          </div>
        )}

        {/* Error alert banner if error */}
        {isError && project.errorMessage && (
          <div className="my-2.5 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span className="truncate">{project.errorMessage}</span>
          </div>
        )}
      </div>

      {/* 3. Footer Action Bar */}
      <div className="mt-3.5 pt-3.5 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2">
        {/* Left Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isRunning ? (
            <>
              <button
                onClick={() => onStop(project.id)}
                disabled={isStopping}
                className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                title="Stop Server"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>

              <button
                onClick={() => onRestart(project.id)}
                className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm flex items-center justify-center shrink-0"
                title="Restart Server"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              onClick={() => onStart(project.id)}
              disabled={isStarting}
              className="h-8 px-3.5 rounded-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs font-semibold shadow-sm shadow-orange-500/20 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
              title="Start Server"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Start</span>
            </button>
          )}

          {/* Logs */}
          <button
            onClick={() => onOpenLogs(project)}
            className="h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-medium transition-colors shadow-sm flex items-center justify-center gap-1.5"
            title="View Command Log"
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Logs</span>
          </button>
        </div>

        {/* Right Tools */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick Tools */}
          <div className="relative" ref={toolsRef}>
            <button
              onClick={() => setShowToolsMenu(!showToolsMenu)}
              className="h-8 px-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-orange-500 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center gap-1 text-xs shadow-sm"
              title="Composer & Artisan Tools"
            >
              <Wrench className="w-3.5 h-3.5 text-orange-500 dark:text-orange-400" />
              <ChevronDown className="w-2.5 h-2.5 text-slate-400" />
            </button>

            {showToolsMenu && (
              <div className="absolute right-0 top-9 z-50 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 text-xs text-slate-700 dark:text-slate-200 animate-in fade-in zoom-in-95 text-left">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Composer Actions
                </div>
                <button
                  onClick={() => handleToolClick('composer-install')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  <Package className="w-3.5 h-3.5 text-sky-500" />
                  <span>composer install</span>
                </button>
                <button
                  onClick={() => handleToolClick('composer-update')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  <RotateCw className="w-3.5 h-3.5 text-emerald-500" />
                  <span>composer update</span>
                </button>
                <button
                  onClick={() => handleToolClick('composer-dump')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  <Package className="w-3.5 h-3.5 text-purple-500" />
                  <span>dump-autoload</span>
                </button>

                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Artisan Actions
                </div>
                <button
                  onClick={() => handleToolClick('artisan-optimize')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>optimize:clear</span>
                </button>
                <button
                  onClick={() => handleToolClick('artisan-migrate')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  <Database className="w-3.5 h-3.5 text-orange-500" />
                  <span>migrate</span>
                </button>

                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <button
                  onClick={() => handleToolClick('npm-install')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  <Layers className="w-3.5 h-3.5 text-amber-500" />
                  <span>npm install</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Code/Editor Button */}
          <button
            onClick={() => onOpenEditor(project.path)}
            className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm flex items-center justify-center shrink-0"
            title="Open in VS Code / Editor"
          >
            <Code2 className="w-3.5 h-3.5 text-sky-500" />
          </button>

          {/* Quick Explorer Button */}
          <button
            onClick={() => onOpenExplorer(project.path)}
            className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm flex items-center justify-center shrink-0"
            title="Open in Explorer"
          >
            <Folder className="w-3.5 h-3.5 text-amber-500" />
          </button>
        </div>
      </div>
    </div>
  );
};
