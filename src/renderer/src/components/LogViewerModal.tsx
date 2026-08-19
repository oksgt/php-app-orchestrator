import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Terminal,
  Play,
  Square,
  RotateCw,
  Copy,
  Trash2,
  FileText,
  Search,
  ArrowDown,
  Check,
  ExternalLink,
  Package,
  Sparkles,
  Database,
  Layers,
  Cpu,
  Radio,
  Clock,
} from 'lucide-react';
import { LaravelProject, LogMessage } from '../types';
import { AnsiViewer } from './AnsiViewer';

interface LogViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: LaravelProject | null;
  onStart: (id: string) => void;
  onStop: (id: string) => void;
  onRestart: (id: string) => void;
  onOpenBrowser: (url: string) => void;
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

export const LogViewerModal: React.FC<LogViewerModalProps> = ({
  isOpen,
  onClose,
  project,
  onStart,
  onStop,
  onRestart,
  onOpenBrowser,
  onRunToolCommand,
}) => {
  const [logs, setLogs] = useState<LogMessage[]>([]);
  const [activeTab, setActiveTab] = useState<
    'all' | 'artisan' | 'npm' | 'queue' | 'scheduler' | 'reverb' | 'composer' | 'laravel_log'
  >('all');
  const [laravelLogContent, setLaravelLogContent] = useState<string>('');
  const [searchFilter, setSearchFilter] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [copied, setCopied] = useState(false);
  const [runningTool, setRunningTool] = useState<string | null>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const terminalContainerRef = useRef<HTMLDivElement>(null);

  // Load process logs
  useEffect(() => {
    if (!isOpen || !project) {
      setLogs([]);
      setLaravelLogContent('');
      return;
    }

    window.api.process.getLogs(project.id).then((initialLogs) => {
      setLogs(initialLogs || []);
    });

    const removeListener = window.api.events.onProcessLog((newLog) => {
      if (newLog.projectId === project.id) {
        setLogs((prev) => [...prev, newLog]);
      }
    });

    return () => {
      removeListener();
    };
  }, [isOpen, project?.id]);

  // Load physical storage/logs/laravel.log when that tab is selected
  const loadLaravelLogFile = async () => {
    if (!project) return;
    const content = await window.api.system.readLaravelLog(project.path);
    setLaravelLogContent(content || '');
  };

  useEffect(() => {
    if (activeTab === 'laravel_log' && project) {
      loadLaravelLogFile();
    }
  }, [activeTab, project]);

  useEffect(() => {
    if (autoScroll && terminalEndRef.current && activeTab !== 'laravel_log') {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll, activeTab]);

  if (!isOpen || !project) return null;

  const isRunning = project.status === 'running';
  const isStarting = project.status === 'starting';
  const isStopping = project.status === 'stopping';

  const filteredLogs = logs.filter((log) => {
    if (activeTab !== 'all' && log.source !== activeTab) {
      return false;
    }
    if (searchFilter.trim()) {
      return log.text.toLowerCase().includes(searchFilter.toLowerCase());
    }
    return true;
  });

  const handleCopyLogs = () => {
    if (activeTab === 'laravel_log') {
      navigator.clipboard.writeText(laravelLogContent);
    } else {
      const fullText = filteredLogs
        .map(
          (l) =>
            `[${new Date(l.timestamp).toLocaleTimeString()}] [${l.source.toUpperCase()}] ${l.text}`
        )
        .join('\n');
      navigator.clipboard.writeText(fullText);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClearLogs = async () => {
    if (activeTab === 'laravel_log') {
      await window.api.system.clearLaravelLog(project.path);
      setLaravelLogContent('');
    } else {
      await window.api.process.clearLogs(project.id);
      setLogs([]);
    }
  };

  const handleOpenLogFile = async () => {
    const logFilePath = await window.api.process.getLogFilePath(project.id);
    if (logFilePath) {
      window.api.system.showInFolder(logFilePath);
    }
  };

  const handleToolRun = async (
    toolType:
      | 'composer-install'
      | 'composer-update'
      | 'composer-dump'
      | 'artisan-optimize'
      | 'artisan-migrate'
      | 'npm-install'
  ) => {
    setRunningTool(toolType);
    try {
      await onRunToolCommand(project.id, toolType);
    } finally {
      setRunningTool(null);
    }
  };

  const artisanLogsCount = logs.filter((l) => l.source === 'artisan').length;
  const npmLogsCount = logs.filter((l) => l.source === 'npm').length;
  const queueLogsCount = logs.filter((l) => l.source === 'queue').length;
  const schedulerLogsCount = logs.filter((l) => l.source === 'scheduler').length;
  const reverbLogsCount = logs.filter((l) => l.source === 'reverb').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-5xl h-[88vh] rounded-xl bg-white dark:bg-[#0a0e17] border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden relative text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30">
              <Terminal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{project.name}</h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                    isRunning
                      ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isRunning ? 'bg-emerald-500 animate-ping' : 'bg-slate-400 dark:bg-slate-500'
                    }`}
                  />
                  {project.status}
                </span>
                {project.resolvedPhpVersion && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800/40 font-semibold font-mono">
                    PHP {project.resolvedPhpVersion}
                  </span>
                )}
                {project.activePort && (
                  isRunning && project.healthStatus === 'online' ? (
                    <button
                      onClick={() => onOpenBrowser(`http://127.0.0.1:${project.activePort}`)}
                      className="flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-orange-50 dark:bg-orange-500/10 hover:bg-orange-100 dark:hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-500/20 transition-colors"
                      title="Open in Browser"
                    >
                      <span>:{project.activePort}</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  ) : isRunning ? (
                    <div
                      className="flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/30 cursor-wait select-none"
                      title="Server is booting, waiting for /up..."
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                      <span>starting...</span>
                    </div>
                  ) : null
                )}
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-mono truncate">{project.path}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isRunning ? (
              <>
                <button
                  onClick={() => onStop(project.id)}
                  disabled={isStopping}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-all"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>
                <button
                  onClick={() => onRestart(project.id)}
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
                  title="Restart Project"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <button
                onClick={() => onStart(project.id)}
                disabled={isStarting}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs font-semibold shadow-sm shadow-orange-500/20 transition-all disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ml-2"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick Tools Action Bar */}
        <div className="px-5 py-2 bg-slate-100/70 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 overflow-x-auto text-xs shrink-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Tools:</span>
            <button
              onClick={() => handleToolRun('composer-install')}
              disabled={Boolean(runningTool)}
              className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-all shadow-sm disabled:opacity-50"
            >
              composer install
            </button>
            <button
              onClick={() => handleToolRun('composer-dump')}
              disabled={Boolean(runningTool)}
              className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-all shadow-sm disabled:opacity-50"
            >
              dump-autoload
            </button>
            <button
              onClick={() => handleToolRun('artisan-optimize')}
              disabled={Boolean(runningTool)}
              className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-all shadow-sm disabled:opacity-50"
            >
              optimize:clear
            </button>
            <button
              onClick={() => handleToolRun('artisan-migrate')}
              disabled={Boolean(runningTool)}
              className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-all shadow-sm disabled:opacity-50"
            >
              artisan migrate
            </button>
            <button
              onClick={() => handleToolRun('npm-install')}
              disabled={Boolean(runningTool)}
              className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-all shadow-sm disabled:opacity-50"
            >
              npm install
            </button>
          </div>
        </div>

        {/* Tab & Filter Bar */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'all'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              All ({logs.length})
            </button>
            <button
              onClick={() => setActiveTab('artisan')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'artisan'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Artisan ({artisanLogsCount})
            </button>
            {project.hasPackageJson && (
              <button
                onClick={() => setActiveTab('npm')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'npm'
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Vite/NPM ({npmLogsCount})
              </button>
            )}
            {project.autoRunQueue && (
              <button
                onClick={() => setActiveTab('queue')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'queue'
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Queue ({queueLogsCount})
              </button>
            )}
            {project.autoRunSchedule && (
              <button
                onClick={() => setActiveTab('scheduler')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'scheduler'
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Scheduler ({schedulerLogsCount})
              </button>
            )}
            {project.autoRunReverb && (
              <button
                onClick={() => setActiveTab('reverb')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'reverb'
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Reverb ({reverbLogsCount})
              </button>
            )}
            <button
              onClick={() => setActiveTab('laravel_log')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'laravel_log'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FileText className="w-3 h-3" />
              <span>laravel.log</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTab !== 'laravel_log' && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filter logs..."
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-8 pr-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500 w-36 sm:w-48"
                />
              </div>
            )}

            <button
              onClick={handleCopyLogs}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
              title="Copy current log view"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={handleClearLogs}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 dark:text-slate-300 hover:text-rose-600 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
              title="Clear logs"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>

            {activeTab !== 'laravel_log' && (
              <button
                onClick={() => setAutoScroll(!autoScroll)}
                className={`p-1.5 rounded-lg border transition-colors shadow-sm ${
                  autoScroll
                    ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-900/40'
                    : 'bg-white dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                }`}
                title="Toggle auto-scroll to bottom"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={handleOpenLogFile}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
              title="Open log folder in Windows Explorer"
            >
              <FileText className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Terminal / Log Output Area */}
        <div
          ref={terminalContainerRef}
          className="flex-1 bg-slate-950 p-4 font-mono text-xs text-slate-300 overflow-y-auto custom-scrollbar select-text selection:bg-orange-500/30"
        >
          {activeTab === 'laravel_log' ? (
            <div className="whitespace-pre-wrap leading-relaxed font-mono text-slate-300 text-xs">
              {laravelLogContent || 'Log is empty or does not exist.'}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-2">
              <Terminal className="w-8 h-8 opacity-30" />
              <p className="text-xs">No logs recorded for this view.</p>
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="py-0.5 leading-relaxed flex items-start gap-2 hover:bg-slate-900/50 rounded px-1 -mx-1">
                <span className="text-slate-500 text-[11px] shrink-0 select-none">
                  [{new Date(log.timestamp).toLocaleTimeString()}]
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-bold uppercase shrink-0 select-none ${
                    log.source === 'artisan'
                      ? 'bg-indigo-950/80 text-indigo-400 border border-indigo-800/40'
                      : log.source === 'npm'
                      ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/40'
                      : log.source === 'queue'
                      ? 'bg-amber-950/80 text-amber-400 border border-amber-800/40'
                      : log.source === 'scheduler'
                      ? 'bg-sky-950/80 text-sky-400 border border-sky-800/40'
                      : log.source === 'reverb'
                      ? 'bg-purple-950/80 text-purple-400 border border-purple-800/40'
                      : log.source === 'composer'
                      ? 'bg-sky-950/80 text-sky-400 border border-sky-800/40'
                      : log.source === 'artisan-cmd'
                      ? 'bg-orange-950/80 text-orange-400 border border-orange-800/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {log.source}
                </span>
                <div className="flex-1 min-w-0 overflow-x-auto">
                  <AnsiViewer text={log.text} />
                </div>
              </div>
            ))
          )}
          <div ref={terminalEndRef} />
        </div>
      </div>
    </div>
  );
};
