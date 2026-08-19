import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Terminal,
  Play,
  Search,
  Sparkles,
  Database,
  Route,
  Zap,
  RotateCcw,
  CheckCircle2,
  FileCode,
} from 'lucide-react';
import { LaravelProject } from '../types';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: LaravelProject[];
  activeProjectId?: string;
  onRunCommand: (projectId: string, args: string[]) => Promise<boolean>;
}

interface CommandPreset {
  id: string;
  name: string;
  command: string;
  category: 'Routing' | 'Database' | 'Optimization' | 'Generators' | 'Debug';
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const PRESETS: CommandPreset[] = [
  {
    id: 'route-list',
    name: 'List all registered routes',
    command: 'route:list',
    category: 'Routing',
    icon: Route,
    description: 'Display all HTTP routes registered in your application',
  },
  {
    id: 'migrate',
    name: 'Run database migrations',
    command: 'migrate',
    category: 'Database',
    icon: Database,
    description: 'Execute pending migrations against the database',
  },
  {
    id: 'migrate-rollback',
    name: 'Rollback last database migration',
    command: 'migrate:rollback',
    category: 'Database',
    icon: RotateCcw,
    description: 'Rollback the last migration batch',
  },
  {
    id: 'migrate-fresh-seed',
    name: 'Fresh migration & Database Seeding',
    command: 'migrate:fresh --seed',
    category: 'Database',
    icon: Database,
    description: 'Drop all tables, re-run migrations, and execute seeders',
  },
  {
    id: 'optimize-clear',
    name: 'Clear all cached bootstrap data',
    command: 'optimize:clear',
    category: 'Optimization',
    icon: Zap,
    description: 'Clear cache, route cache, config cache, and compiled views',
  },
  {
    id: 'config-cache',
    name: 'Cache application configuration',
    command: 'config:cache',
    category: 'Optimization',
    icon: Zap,
    description: 'Create a cache file for faster configuration loading',
  },
  {
    id: 'view-clear',
    name: 'Clear compiled Blade view files',
    command: 'view:clear',
    category: 'Optimization',
    icon: Sparkles,
    description: 'Clear all compiled Blade template views',
  },
  {
    id: 'queue-restart',
    name: 'Restart all queue worker daemons',
    command: 'queue:restart',
    category: 'Optimization',
    icon: RotateCcw,
    description: 'Signal queue workers to restart gracefully',
  },
  {
    id: 'about',
    name: 'Display application environment details',
    command: 'about',
    category: 'Debug',
    icon: Sparkles,
    description: 'Show PHP version, Laravel version, cache, and drivers info',
  },
];

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  projects,
  activeProjectId,
  onRunCommand,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [query, setQuery] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [executedSuccess, setExecutedSuccess] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (activeProjectId && projects.some((p) => p.id === activeProjectId)) {
        setSelectedProjectId(activeProjectId);
      } else if (projects.length > 0) {
        setSelectedProjectId(projects[0].id);
      }
      setQuery('');
      setExecutedSuccess(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen, activeProjectId, projects]);

  if (!isOpen) return null;

  const currentProject = projects.find((p) => p.id === selectedProjectId) || projects[0];

  const handleExecute = async (commandStr: string) => {
    if (!currentProject || !commandStr.trim()) return;
    setIsExecuting(true);
    setExecutedSuccess(null);
    try {
      const args = commandStr.trim().split(/\s+/);
      await onRunCommand(currentProject.id, args);
      setExecutedSuccess(`php artisan ${commandStr}`);
      setTimeout(() => {
        onClose();
      }, 1200);
    } finally {
      setIsExecuting(false);
    }
  };

  const filteredPresets = PRESETS.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.command.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 modal-backdrop p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-2xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col relative text-slate-800 dark:text-slate-100">
        {/* Header Search & Project Selector */}
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <Terminal className="w-5 h-5 text-orange-500 shrink-0" />

          {/* Project selector dropdown */}
          {projects.length > 1 && (
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-orange-500 shrink-0"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          {/* Search input */}
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim()) {
                  handleExecute(query);
                }
              }}
              placeholder={`Run artisan command on ${currentProject?.name || 'project'} (e.g. route:list, make:model Post)...`}
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none font-mono"
            />
          </div>

          {query.trim() && (
            <button
              onClick={() => handleExecute(query)}
              disabled={isExecuting}
              className="flex items-center gap-1 px-3 py-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold shrink-0 shadow-sm transition-all"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Run</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {executedSuccess && (
          <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-xs animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Sent command to background log: <code>{executedSuccess}</code></span>
          </div>
        )}

        {/* Command Presets List */}
        <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Suggested Artisan Commands
          </div>

          {filteredPresets.map((preset) => {
            const Icon = preset.icon;
            return (
              <button
                key={preset.id}
                onClick={() => handleExecute(preset.command)}
                disabled={isExecuting}
                className="w-full p-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent hover:border-slate-200 dark:hover:border-slate-700/60 flex items-center justify-between text-left transition-all group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900/40 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {preset.name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                        {preset.command}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                      {preset.description}
                    </p>
                  </div>
                </div>

                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-[11px] font-semibold text-orange-500 flex items-center gap-1">
                    Execute <Play className="w-2.5 h-2.5 fill-current" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-2.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>Press <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[10px]">Enter</kbd> to run</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[10px]">Esc</kbd> to close</span>
          </div>
          <span className="font-mono text-slate-400">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
};
