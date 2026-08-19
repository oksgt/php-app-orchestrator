import React, { useState, useEffect } from 'react';
import { X, FolderSearch, Check, Zap, Layers, RefreshCw, FolderOpen } from 'lucide-react';
import { ScanResult } from '../types';

interface ScanLaragonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (selected: ScanResult[]) => Promise<void>;
  defaultLaragonPath: string;
}

export const ScanLaragonModal: React.FC<ScanLaragonModalProps> = ({
  isOpen,
  onClose,
  onImport,
  defaultLaragonPath,
}) => {
  const [scanDir, setScanDir] = useState('');
  const [results, setResults] = useState<ScanResult[]>([]);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [isScanning, setIsScanning] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const initialPath = defaultLaragonPath ? `${defaultLaragonPath}\\www` : 'D:\\laragon\\www';
      setScanDir(initialPath);
      handleScan(initialPath);
    }
  }, [isOpen, defaultLaragonPath]);

  if (!isOpen) return null;

  const handleScan = async (dirToScan?: string) => {
    const target = dirToScan || scanDir;
    if (!target) return;
    setIsScanning(true);
    try {
      const found = await window.api.projects.scanDirectory(target);
      setResults(found);
      const newPaths = new Set<string>();
      found.forEach((item) => {
        if (!item.alreadyAdded) {
          newPaths.add(item.path);
        }
      });
      setSelectedPaths(newPaths);
    } catch (err) {
      console.error('Scan error:', err);
    } finally {
      setIsScanning(false);
    }
  };

  const handleBrowseCustomDir = async () => {
    const res = await window.api.projects.selectFolderDialog();
    if (res && res.path) {
      setScanDir(res.path);
      handleScan(res.path);
    }
  };

  const toggleSelect = (path: string) => {
    const next = new Set(selectedPaths);
    if (next.has(path)) {
      next.delete(path);
    } else {
      next.add(path);
    }
    setSelectedPaths(next);
  };

  const toggleSelectAll = () => {
    const available = results.filter((r) => !r.alreadyAdded);
    if (selectedPaths.size === available.length) {
      setSelectedPaths(new Set());
    } else {
      setSelectedPaths(new Set(available.map((r) => r.path)));
    }
  };

  const handleImportSubmit = async () => {
    const selectedItems = results.filter((r) => selectedPaths.has(r.path));
    if (selectedItems.length === 0) return;

    setIsImporting(true);
    try {
      await onImport(selectedItems);
      onClose();
    } catch (err) {
      console.error('Import error:', err);
    } finally {
      setIsImporting(false);
    }
  };

  const importableCount = results.filter((r) => !r.alreadyAdded).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-3xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 flex flex-col max-h-[85vh] relative text-slate-800 dark:text-slate-100">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-500/20">
              <FolderSearch className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">Scan & Import Laravel Projects</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Discover all Laravel projects inside Laragon or any directory on your system.
              </p>
            </div>
          </div>
        </div>

        {/* Directory Input & Scan Trigger */}
        <div className="flex items-center gap-2 mb-4">
          <input
            type="text"
            value={scanDir}
            onChange={(e) => setScanDir(e.target.value)}
            placeholder="Folder to scan (e.g. D:\laragon\www)"
            className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          />
          <button
            onClick={handleBrowseCustomDir}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-medium transition-colors shadow-sm"
          >
            <FolderOpen className="w-4 h-4 text-orange-500" />
            <span>Browse</span>
          </button>
          <button
            onClick={() => handleScan()}
            disabled={isScanning || !scanDir}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs font-semibold shadow-sm shadow-orange-500/20 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'Scanning...' : 'Scan Now'}</span>
          </button>
        </div>

        {/* Results List Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800 text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Discovered Projects ({results.length})
          </span>
          {importableCount > 0 && (
            <button
              onClick={toggleSelectAll}
              className="text-xs text-orange-600 dark:text-orange-400 hover:underline font-medium"
            >
              {selectedPaths.size === importableCount ? 'Deselect All' : 'Select All New'}
            </button>
          )}
        </div>

        {/* Results Scroll Area */}
        <div className="flex-1 overflow-y-auto py-2 space-y-2 min-h-[220px]">
          {isScanning ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 space-y-2">
              <RefreshCw className="w-8 h-8 animate-spin text-orange-500" />
              <p className="text-xs">Scanning directory for Laravel projects...</p>
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 space-y-1">
              <FolderSearch className="w-8 h-8 opacity-40 text-slate-400" />
              <p className="text-xs font-medium">No Laravel projects discovered in this path.</p>
              <p className="text-[11px] text-slate-400">Make sure the folder contains Laravel projects with artisan.</p>
            </div>
          ) : (
            [...results]
              .sort((a, b) => {
                const folderA = (a.path.split(/[/\\]/).filter(Boolean).pop() || '').toLowerCase();
                const folderB = (b.path.split(/[/\\]/).filter(Boolean).pop() || '').toLowerCase();
                return folderA.localeCompare(folderB, undefined, { numeric: true, sensitivity: 'base' });
              })
              .map((item) => {
              const isSelected = selectedPaths.has(item.path);
              const isAlready = item.alreadyAdded;

              return (
                <div
                  key={item.path}
                  onClick={() => !isAlready && toggleSelect(item.path)}
                  className={`p-3 rounded-lg border transition-all flex items-center justify-between gap-3 ${
                    isAlready
                      ? 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed'
                      : isSelected
                      ? 'bg-orange-50/60 dark:bg-orange-950/20 border-orange-300 dark:border-orange-500/40 cursor-pointer shadow-sm'
                      : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={isAlready || isSelected}
                      disabled={isAlready}
                      onChange={() => {}}
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-orange-500 focus:ring-orange-500 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{item.name}</span>
                        {isAlready && (
                          <span className="px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-semibold">
                            Already Added
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono truncate">{item.path}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900/40 text-orange-600 dark:text-orange-400">
                      <Zap className="w-3 h-3" />
                      {item.laravelVersion ? `v${item.laravelVersion}` : 'Laravel'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-mono">
                      PHP {item.phpConstraint || 'Any'}
                    </span>
                    {item.hasDevScript && (
                      <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 text-amber-600 dark:text-amber-300">
                        <Layers className="w-3 h-3" />
                        {item.packageManager}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {selectedPaths.size} project(s) selected for import
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedPaths.size === 0 || isImporting}
              onClick={handleImportSubmit}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs font-semibold shadow-sm shadow-orange-500/20 transition-all disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isImporting ? 'Importing...' : `Import ${selectedPaths.size} Projects`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
