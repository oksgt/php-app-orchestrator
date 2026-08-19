import React, { useState, useRef, useEffect } from 'react';
import {
  Flame,
  Plus,
  Play,
  Square,
  Settings,
  RefreshCw,
  FolderSearch,
  Search,
  LayoutGrid,
  List,
  Sun,
  Moon,
  Laptop,
  Terminal,
  Cpu,
  Star,
  Database,
} from 'lucide-react';
import { LaravelProject } from '../types';

interface NavbarProps {
  projects: LaravelProject[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filterStatus: 'all' | 'running' | 'stopped' | 'favorites';
  onFilterStatusChange: (status: 'all' | 'running' | 'stopped' | 'favorites') => void;
  viewMode: 'list' | 'grid';
  onViewModeChange: (mode: 'list' | 'grid') => void;
  theme: 'light' | 'dark' | 'system';
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void;
  onOpenAddModal: () => void;
  onOpenScanModal: () => void;
  onOpenPhpModal: () => void;
  onOpenSettingsModal: () => void;
  onOpenCommandPalette: () => void;
  onStartAll: () => void;
  onStopAll: () => void;
  onRefresh: () => void;
  isStartingAll?: boolean;
  isStoppingAll?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  projects,
  searchQuery,
  onSearchChange,
  filterStatus,
  onFilterStatusChange,
  viewMode,
  onViewModeChange,
  theme,
  onThemeChange,
  onOpenAddModal,
  onOpenScanModal,
  onOpenPhpModal,
  onOpenSettingsModal,
  onOpenCommandPalette,
  onStartAll,
  onStopAll,
  onRefresh,
  isStartingAll = false,
  isStoppingAll = false,
}) => {
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [mysqlOnline, setMysqlOnline] = useState<boolean | null>(null);
  const themeRef = useRef<HTMLDivElement>(null);

  const runningCount = projects.filter((p) => p.status === 'running').length;
  const favoritesCount = projects.filter((p) => p.favorite).length;
  const totalCount = projects.length;

  // Poll MySQL status every 10s
  useEffect(() => {
    let mounted = true;
    const checkMysql = async () => {
      try {
        const isUp = await window.api.system.checkMySql();
        if (mounted) setMysqlOnline(isUp);
      } catch {
        if (mounted) setMysqlOnline(false);
      }
    };

    checkMysql();
    const interval = setInterval(checkMysql, 10000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // Close theme dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (themeRef.current && !themeRef.current.contains(event.target as Node)) {
        setShowThemeMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="glass-panel select-none sticky top-0 z-30 transition-colors border-b border-slate-200/80 dark:border-slate-800/80 flex flex-col shadow-sm">
      {/* ROW 1: Brand & Primary Global Actions */}
      <div className="h-14 px-6 flex items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800/60">
        {/* 1. Brand Logo & Title */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center shadow-md shadow-orange-500/20 text-white shrink-0">
            <Flame className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
                PHP App Orchestrator
              </h1>
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                v1.0
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Multi-PHP Application Runner</p>
          </div>
        </div>

        {/* 2. Primary Actions & Tools */}
        <div className="flex items-center gap-2">
          {/* MySQL Detector Indicator */}
          <button
            onClick={() => window.api.system.openDbClient()}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all shadow-sm shrink-0 ${
              mysqlOnline
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/40'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
            }`}
            title={mysqlOnline ? 'MySQL active on port 3306 (Click to open DB Client)' : 'MySQL offline (Port 3306)'}
          >
            <Database className="w-3 h-3" />
            <span>MySQL {mysqlOnline ? '✓' : '✗'}</span>
          </button>

          {/* Command Palette Button */}
          <button
            onClick={onOpenCommandPalette}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900/40 text-orange-600 dark:text-orange-400 text-xs font-semibold hover:bg-orange-100 dark:hover:bg-orange-900/50 transition-all shadow-sm shrink-0"
            title="Open Artisan Command Palette (Ctrl+K)"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ctrl+K</span>
          </button>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

          {/* Batch Start/Stop */}
          {runningCount > 0 ? (
            <button
              onClick={onStopAll}
              disabled={isStoppingAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 text-xs font-semibold transition-all shadow-sm disabled:opacity-50"
              title="Stop all running servers"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop All</span>
            </button>
          ) : (
            <button
              onClick={onStartAll}
              disabled={isStartingAll || totalCount === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs font-semibold shadow-sm shadow-orange-500/20 transition-all disabled:opacity-50"
              title="Start all projects"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Start All</span>
            </button>
          )}

          {/* Scan Project */}
          <button
            onClick={onOpenScanModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-colors shadow-sm"
            title="Scan directory for PHP / Laravel projects"
          >
            <FolderSearch className="w-3.5 h-3.5 text-orange-500" />
            <span className="hidden md:inline">Scan Project</span>
          </button>

          {/* Add Project Button */}
          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs font-semibold shadow-sm shadow-orange-500/20 transition-all"
            title="Add a project manually"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Add Project</span>
          </button>

          {/* PHP Runtime Manager */}
          <button
            onClick={onOpenPhpModal}
            className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
            title="PHP Runtime Manager & OTA Downloader"
          >
            <Cpu className="w-3.5 h-3.5 text-indigo-500" />
          </button>

          {/* Settings */}
          <button
            onClick={onOpenSettingsModal}
            className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
            title="Application Settings"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-white" />
          </button>

          {/* Refresh Discovery */}
          <button
            onClick={onRefresh}
            className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
            title="Refresh All"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-white" />
          </button>

          {/* Theme Switcher (Light / Dark / System) */}
          <div className="relative shrink-0" ref={themeRef}>
            <button
              onClick={() => setShowThemeMenu(!showThemeMenu)}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-colors shadow-sm"
              title={`Display Mode: ${theme}`}
            >
              {theme === 'light' ? (
                <Sun className="w-3.5 h-3.5 text-amber-500" />
              ) : theme === 'dark' ? (
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
              ) : (
                <Laptop className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>

            {showThemeMenu && (
              <div className="absolute right-0 top-8 z-50 w-36 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1 text-xs text-slate-700 dark:text-slate-200 animate-in fade-in zoom-in-95">
                <button
                  onClick={() => {
                    onThemeChange('light');
                    setShowThemeMenu(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 ${
                    theme === 'light'
                      ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 font-semibold'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>Light</span>
                </button>

                <button
                  onClick={() => {
                    onThemeChange('dark');
                    setShowThemeMenu(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 ${
                    theme === 'dark'
                      ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 font-semibold'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Dark</span>
                </button>

                <button
                  onClick={() => {
                    onThemeChange('system');
                    setShowThemeMenu(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 ${
                    theme === 'system'
                      ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 font-semibold'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5 text-slate-400" />
                  <span>System</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ROW 2: Search Bar, Filter Pills & View Switcher */}
      <div className="h-11 px-6 flex items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-900/30">
        {/* Search Bar */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search projects (name, port, PHP)..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-1 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors shadow-sm"
          />
        </div>

        {/* Right side of Row 2: Filter Pills & View Switcher */}
        <div className="flex items-center gap-3">
          {/* Filter Pills */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shrink-0">
            <button
              onClick={() => onFilterStatusChange('all')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                filterStatus === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-medium shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              All ({totalCount})
            </button>
            <button
              onClick={() => onFilterStatusChange('favorites')}
              className={`px-2 py-1 rounded-md flex items-center gap-1 transition-all ${
                filterStatus === 'favorites'
                  ? 'bg-white dark:bg-slate-800 text-amber-500 font-medium shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-amber-500'
              }`}
              title="Favorites only"
            >
              <Star className="w-3 h-3 fill-current text-amber-500" />
              <span>({favoritesCount})</span>
            </button>
            <button
              onClick={() => onFilterStatusChange('running')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all ${
                filterStatus === 'running'
                  ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-medium shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Running ({runningCount})
            </button>
          </div>

          {/* View Mode Switcher (List / Grid) */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shrink-0">
            <button
              onClick={() => onViewModeChange('list')}
              className={`p-1.5 rounded-md transition-all ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
              title="Table / List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onViewModeChange('grid')}
              className={`p-1.5 rounded-md transition-all ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
              title="Grid Card View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
