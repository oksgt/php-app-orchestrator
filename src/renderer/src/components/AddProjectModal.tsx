import React, { useState } from 'react';
import { X, FolderOpen, Zap, Layers, AlertCircle, CheckCircle2 } from 'lucide-react';
import { PhpBinary, ScanResult } from '../types';

interface AddProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (data: {
    path: string;
    name: string;
    defaultPort: number;
    selectedPhpId: string;
    autoRunNpm: boolean;
  }) => Promise<void>;
  phpBinaries: PhpBinary[];
}

export const AddProjectModal: React.FC<AddProjectModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  phpBinaries,
}) => {
  const [projectPath, setProjectPath] = useState('');
  const [projectName, setProjectName] = useState('');
  const [defaultPort, setDefaultPort] = useState(8000);
  const [selectedPhpId, setSelectedPhpId] = useState('auto');
  const [autoRunNpm, setAutoRunNpm] = useState(true);
  const [inspected, setInspected] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleBrowseFolder = async () => {
    try {
      setError(null);
      const res = await window.api.projects.selectFolderDialog();
      if (res && res.path) {
        setProjectPath(res.path);
        if (res.inspected) {
          setInspected(res.inspected);
          setProjectName(res.inspected.name);
          setAutoRunNpm(res.inspected.hasDevScript);
        } else {
          setError('Selected directory is not a valid Laravel project (missing artisan/composer.json)');
          setInspected(null);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to select directory');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectPath.trim()) {
      setError('Please select a project path.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onAdd({
        path: projectPath.trim(),
        name: projectName.trim() || 'Laravel Project',
        defaultPort: Number(defaultPort) || 8000,
        selectedPhpId,
        autoRunNpm,
      });
      setProjectPath('');
      setProjectName('');
      setInspected(null);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to add project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 relative text-slate-800 dark:text-slate-100">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">Add Laravel Project</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose any Laravel project folder on your computer.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-start gap-2.5 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Project Path Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Project Folder Path <span className="text-orange-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={projectPath}
                onChange={(e) => setProjectPath(e.target.value)}
                placeholder="D:\laragon\www\my-app"
                className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 font-mono"
              />
              <button
                type="button"
                onClick={handleBrowseFolder}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
              >
                <FolderOpen className="w-4 h-4 text-orange-500" />
                <span>Browse</span>
              </button>
            </div>
          </div>

          {/* Inspected info banner */}
          {inspected && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-xs space-y-1.5">
              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Valid Laravel Project Detected</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800">
                  <Zap className="w-3 h-3 text-orange-500" />
                  Laravel v{inspected.laravelVersion || 'Unknown'}
                </span>
                <span className="bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800 font-mono">
                  PHP: {inspected.phpConstraint || 'Any'}
                </span>
                {inspected.hasDevScript && (
                  <span className="flex items-center gap-1 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800">
                    <Layers className="w-3 h-3 text-amber-500" />
                    {inspected.packageManager} dev
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Project Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Project Display Name
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. My Awesome Shop"
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>

          {/* Default Port & PHP Version selection */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Default Port
              </label>
              <input
                type="number"
                value={defaultPort}
                onChange={(e) => setDefaultPort(Number(e.target.value))}
                min={1024}
                max={65535}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                PHP Runtime
              </label>
              <select
                value={selectedPhpId}
                onChange={(e) => setSelectedPhpId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              >
                <option value="auto">⚡ Auto-match (composer.json)</option>
                {phpBinaries.map((php) => (
                  <option key={php.id} value={php.id}>
                    {php.name} ({php.source})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Frontend auto-dev check */}
          <div className="pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRunNpm}
                onChange={(e) => setAutoRunNpm(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-orange-500 focus:ring-orange-500 bg-slate-100 dark:bg-slate-900"
              />
              <span>Automatically run frontend compiler (<code>npm run dev</code>)</span>
            </label>
          </div>

          {/* Submit Actions */}
          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !projectPath}
              className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs font-semibold shadow-sm shadow-orange-500/20 transition-all disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
