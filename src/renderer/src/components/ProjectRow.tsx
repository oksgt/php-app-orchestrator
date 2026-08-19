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
  Zap,
  Layers,
  Package,
  Wrench,
  ChevronDown,
  Database,
  Sparkles,
  MoreHorizontal,
  Star,
  GitBranch,
  FileCode,
  Globe,
} from 'lucide-react';
import { LaravelProject, PhpBinary } from '../types';

interface ProjectRowProps {
  project: LaravelProject;
  phpBinaries: PhpBinary[];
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

export const ProjectRow: React.FC<ProjectRowProps> = ({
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
    <tr
      className={`group transition-colors border-b border-slate-200/80 dark:border-slate-800/80 hover:bg-slate-50/80 dark:hover:bg-slate-900/50 ${
        isRunning ? 'bg-orange-50/20 dark:bg-orange-950/10' : ''
      }`}
    >
      {/* 1. Project Name, Favorite Star & Path */}
      <td className="py-3 px-4 max-w-[280px]">
        <div className="flex items-center gap-2.5">
          {/* Favorite Star */}
          <button
            onClick={() => onToggleFavorite(project.id)}
            className={`p-1 rounded transition-colors shrink-0 ${
              project.favorite
                ? 'text-amber-500 hover:text-amber-600'
                : 'text-slate-300 dark:text-slate-600 hover:text-amber-500'
            }`}
            title={project.favorite ? 'Unpin favorite' : 'Pin to top'}
          >
            <Star className={`w-3.5 h-3.5 ${project.favorite ? 'fill-current' : ''}`} />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="font-bold text-xs text-slate-900 dark:text-slate-100 hover:text-orange-500 cursor-pointer truncate"
                onClick={() => onOpenSettings(project)}
                title={project.name}
              >
                {project.name}
              </span>

              {project.gitBranch && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                  <GitBranch className="w-2.5 h-2.5 text-slate-400" />
                  <span>{project.gitBranch}</span>
                </span>
              )}
            </div>
            <p
              className="text-[11px] text-slate-400 dark:text-slate-500 font-mono truncate hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer transition-colors mt-0.5"
              onClick={() => onOpenExplorer(project.path)}
              title="Open folder in Explorer"
            >
              {project.path}
            </p>
          </div>
        </div>
      </td>

      {/* 2. Framework & PHP Version */}
      <td className="py-3 px-4 whitespace-nowrap">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-xs text-slate-800 dark:text-slate-200 font-mono">
              {project.resolvedPhpVersion ? `PHP ${project.resolvedPhpVersion}` : project.detectedPhpConstraint || 'PHP Auto'}
            </span>
            {project.selectedPhpId && project.selectedPhpId !== 'auto' && (
              <span className="text-[9px] px-1.5 py-0.2 rounded font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800/50">
                LOCK
              </span>
            )}
          </div>
          <span className="text-[11px] text-orange-600 dark:text-orange-400 font-medium">
            {project.laravelVersion ? `Laravel v${project.laravelVersion}` : 'Laravel'}
          </span>
        </div>
      </td>

      {/* 3. Port & Live Link */}
      <td className="py-3 px-4 whitespace-nowrap">
        {isRunning && activeUrl ? (
          project.healthStatus === 'online' ? (
            <button
              onClick={() => onOpenBrowser(activeUrl)}
              className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-orange-50 dark:bg-orange-500/10 hover:bg-orange-100 dark:hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-500/20 text-xs font-mono font-bold transition-all shadow-sm group/link animate-in fade-in"
              title={`Open ${activeUrl} in browser (Latency: ${project.latencyMs ?? 0}ms)`}
            >
              <ExternalLink className="w-3 h-3 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform" />
              <span>:{project.activePort}</span>
              {project.latencyMs && project.latencyMs > 0 && (
                <span className="text-[10px] opacity-70 font-normal">({project.latencyMs}ms)</span>
              )}
            </button>
          ) : (
            <div
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40 text-[11px] font-semibold shadow-sm cursor-wait select-none"
              title={`Server running on port :${project.activePort}... Waiting for /up endpoint`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
              <span className="font-mono text-[10px] font-bold">starting...</span>
            </div>
          )
        ) : (
          <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
            :{project.defaultPort || 8000}
          </span>
        )}
      </td>

      {/* 4. Active Services (Vite / Queue / Cron) */}
      <td className="py-3 px-4 whitespace-nowrap">
        <div className="flex items-center gap-1 flex-wrap">
          {project.autoRunNpm && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
              Vite
            </span>
          )}
          {project.autoRunQueue && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
              Queue
            </span>
          )}
          {project.autoRunSchedule && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800/40">
              Cron
            </span>
          )}
          {!project.autoRunNpm && !project.autoRunQueue && !project.autoRunSchedule && (
            <span className="text-[11px] text-slate-400">Artisan Only</span>
          )}
        </div>
      </td>

      {/* 5. Status Badge */}
      <td className="py-3 px-4 whitespace-nowrap">
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
            isRunning
              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
              : isStarting
              ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 animate-pulse'
              : isError
              ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isRunning ? 'bg-emerald-500' : isStarting ? 'bg-amber-500' : isError ? 'bg-rose-500' : 'bg-slate-400'
            }`}
          />
          {project.status}
        </span>
      </td>

      {/* 6. Action Buttons */}
      <td className="py-3 px-4 whitespace-nowrap text-right">
        <div className="flex items-center justify-end gap-1.5">
          {/* Start / Stop / Restart */}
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
            className="h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-medium transition-colors shadow-sm flex items-center justify-center gap-1.5"
            title="View Logs"
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Logs</span>
          </button>

          {/* Tools Menu */}
          <div className="relative" ref={toolsRef}>
            <button
              onClick={() => setShowToolsMenu(!showToolsMenu)}
              className="h-8 px-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-orange-500 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm flex items-center justify-center gap-1 text-xs"
              title="Tools"
            >
              <Wrench className="w-3.5 h-3.5 text-orange-500" />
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
              </div>
            )}
          </div>

          {/* Quick Editor */}
          <button
            onClick={() => onOpenEditor(project.path)}
            className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm flex items-center justify-center shrink-0"
            title="Open in VS Code"
          >
            <Code2 className="w-3.5 h-3.5 text-sky-500" />
          </button>

          {/* Quick Explorer */}
          <button
            onClick={() => onOpenExplorer(project.path)}
            className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm flex items-center justify-center shrink-0"
            title="Open folder in Explorer"
          >
            <Folder className="w-3.5 h-3.5 text-amber-500" />
          </button>

          {/* More Actions */}
          <div className="relative" ref={moreRef}>
            <button
              onClick={() => setShowMoreMenu(!showMoreMenu)}
              className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center shrink-0"
              title="More"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 top-9 z-50 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 text-xs text-slate-700 dark:text-slate-200 animate-in fade-in zoom-in-95 text-left">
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
      </td>
    </tr>
  );
};
