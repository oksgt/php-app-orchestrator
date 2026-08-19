import React, { useState, useEffect } from 'react';
import { X, Sliders, Save, Layers, Cpu, Clock, Radio } from 'lucide-react';
import { LaravelProject, PhpBinary } from '../types';

interface ProjectSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: LaravelProject | null;
  onUpdate: (id: string, updates: Partial<LaravelProject>) => Promise<void>;
  phpBinaries: PhpBinary[];
}

export const ProjectSettingsModal: React.FC<ProjectSettingsModalProps> = ({
  isOpen,
  onClose,
  project,
  onUpdate,
  phpBinaries,
}) => {
  const [name, setName] = useState('');
  const [defaultPort, setDefaultPort] = useState(8000);
  const [selectedPhpId, setSelectedPhpId] = useState('auto');
  const [autoRunNpm, setAutoRunNpm] = useState(true);
  const [npmPackageManager, setNpmPackageManager] = useState<'npm' | 'pnpm' | 'yarn' | 'bun'>('npm');
  const [npmScript, setNpmScript] = useState('dev');
  const [autoRunQueue, setAutoRunQueue] = useState(false);
  const [queueWorkerType, setQueueWorkerType] = useState<'listen' | 'work'>('listen');
  const [autoRunSchedule, setAutoRunSchedule] = useState(false);
  const [autoRunReverb, setAutoRunReverb] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (project) {
      setName(project.name);
      setDefaultPort(project.defaultPort || 8000);
      setSelectedPhpId(project.selectedPhpId || 'auto');
      setAutoRunNpm(project.autoRunNpm ?? true);
      setNpmPackageManager(project.npmPackageManager || 'npm');
      setNpmScript(project.npmScript || 'dev');
      setAutoRunQueue(project.autoRunQueue ?? false);
      setQueueWorkerType(project.queueWorkerType || 'listen');
      setAutoRunSchedule(project.autoRunSchedule ?? false);
      setAutoRunReverb(project.autoRunReverb ?? false);
    }
  }, [project]);

  if (!isOpen || !project) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onUpdate(project.id, {
        name: name.trim() || project.name,
        defaultPort: Number(defaultPort) || 8000,
        selectedPhpId,
        autoRunNpm,
        npmPackageManager,
        npmScript: npmScript.trim() || 'dev',
        autoRunQueue,
        queueWorkerType,
        autoRunSchedule,
        autoRunReverb,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 relative text-slate-800 dark:text-slate-100 max-h-[90vh] flex flex-col">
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
            <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/40">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">Project Settings</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">{project.path}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto pr-1 flex-1 custom-scrollbar">
          {/* Display Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Project Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>

          {/* Port and PHP Selection */}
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
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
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
                <option value="auto">⚡ Auto-match ({project.detectedPhpConstraint || 'composer.json'})</option>
                {phpBinaries.map((php) => (
                  <option key={php.id} value={php.id}>
                    {php.name} ({php.source})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Frontend Settings */}
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRunNpm}
                  onChange={(e) => setAutoRunNpm(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-orange-500 focus:ring-orange-500"
                />
                <span>Auto-run Frontend Compiler (Vite/Mix)</span>
              </label>
              <Layers className="w-4 h-4 text-slate-400" />
            </div>

            {autoRunNpm && (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800/60">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Package Manager
                  </label>
                  <select
                    value={npmPackageManager}
                    onChange={(e) => setNpmPackageManager(e.target.value as any)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500"
                  >
                    <option value="npm">npm</option>
                    <option value="pnpm">pnpm</option>
                    <option value="yarn">yarn</option>
                    <option value="bun">bun</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Script Name
                  </label>
                  <input
                    type="text"
                    value={npmScript}
                    onChange={(e) => setNpmScript(e.target.value)}
                    placeholder="dev"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Background Workers Orchestration */}
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Background Workers & Daemons
            </div>

            {/* Queue Worker */}
            <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800/60">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoRunQueue}
                    onChange={(e) => setAutoRunQueue(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-orange-500 focus:ring-orange-500"
                  />
                  <span>Auto-run Queue Worker</span>
                </label>
                <Cpu className="w-4 h-4 text-slate-400" />
              </div>

              {autoRunQueue && (
                <div className="pl-6 flex items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="queueWorkerType"
                      checked={queueWorkerType === 'listen'}
                      onChange={() => setQueueWorkerType('listen')}
                      className="text-orange-500"
                    />
                    <span className="text-[11px] font-mono">queue:listen (Auto-reload)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="queueWorkerType"
                      checked={queueWorkerType === 'work'}
                      onChange={() => setQueueWorkerType('work')}
                      className="text-orange-500"
                    />
                    <span className="text-[11px] font-mono">queue:work (Production-like)</span>
                  </label>
                </div>
              )}
            </div>

            {/* Task Scheduler */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800/60">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRunSchedule}
                  onChange={(e) => setAutoRunSchedule(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-orange-500 focus:ring-orange-500"
                />
                <span>Auto-run Task Scheduler (<code>schedule:work</code>)</span>
              </label>
              <Clock className="w-4 h-4 text-slate-400" />
            </div>

            {/* Laravel Reverb */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800/60">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRunReverb}
                  onChange={(e) => setAutoRunReverb(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-orange-500 focus:ring-orange-500"
                />
                <span>Auto-run Laravel Reverb (<code>reverb:start</code>)</span>
              </label>
              <Radio className="w-4 h-4 text-slate-400" />
            </div>
          </div>

          {/* Actions */}
          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs font-semibold shadow-sm shadow-orange-500/20 transition-all disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
