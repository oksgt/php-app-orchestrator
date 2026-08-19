import React, { useState, useEffect } from 'react';
import {
  X,
  Cpu,
  Download,
  CheckCircle2,
  Folder,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  HardDrive,
  Globe,
} from 'lucide-react';
import { PhpBinary, OtaPhpRelease, DownloadProgressPayload } from '../types';

interface PhpManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  installedBinaries: PhpBinary[];
  onRefreshInstalled: () => Promise<void>;
  onOpenExplorer: (path: string) => void;
}

export const PhpManagerModal: React.FC<PhpManagerModalProps> = ({
  isOpen,
  onClose,
  installedBinaries,
  onRefreshInstalled,
  onOpenExplorer,
}) => {
  const [activeTab, setActiveTab] = useState<'installed' | 'ota'>('installed');
  const [otaReleases, setOtaReleases] = useState<OtaPhpRelease[]>([]);
  const [downloadingVersion, setDownloadingVersion] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgressPayload | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadOtaReleases = async () => {
    try {
      const releases = await window.api.php.getOtaReleases();
      setOtaReleases(releases);
    } catch (err) {
      console.error('Failed to load OTA releases:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadOtaReleases();
    }
  }, [isOpen, installedBinaries]);

  useEffect(() => {
    const removeListener = window.api.events.onPhpDownloadProgress((payload) => {
      setDownloadProgress(payload);
      if (payload.status === 'completed') {
        setDownloadingVersion(null);
        onRefreshInstalled();
      } else if (payload.status === 'error') {
        setErrorMsg(payload.error || 'Download failed');
        setDownloadingVersion(null);
      }
    });

    return () => {
      removeListener();
    };
  }, [onRefreshInstalled]);

  if (!isOpen) return null;

  const handleDownload = async (version: string) => {
    setDownloadingVersion(version);
    setErrorMsg(null);
    try {
      await window.api.php.downloadInstall(version);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to download and configure PHP runtime');
      setDownloadingVersion(null);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshInstalled();
      await loadOtaReleases();
    } finally {
      setIsRefreshing(false);
    }
  };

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
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                PHP Runtime Manager & OTA Downloader
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage local PHP versions from Laragon or download official Windows PHP runtimes on-demand.
              </p>
            </div>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-colors shadow-sm"
            title="Refresh PHP discovery"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-3 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab('installed')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'installed'
                ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/40 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Installed Runtimes ({installedBinaries.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('ota')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'ota'
                ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/40 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Download OTA Runtimes (Official Windows PHP)</span>
          </button>
        </div>

        {/* Tab 1: Installed PHP List */}
        {activeTab === 'installed' && (
          <div className="flex-1 overflow-y-auto py-3 space-y-2.5 min-h-[260px]">
            {installedBinaries.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-slate-400 space-y-1">
                <Cpu className="w-8 h-8 opacity-40 text-slate-400" />
                <p className="text-xs font-medium">No PHP runtimes discovered</p>
                <p className="text-[11px] text-slate-400">
                  Switch to the OTA tab to download PHP 8.4, 8.3, or 8.2 with auto-configured php.ini.
                </p>
              </div>
            ) : (
              installedBinaries.map((php) => (
                <div
                  key={php.id}
                  className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/40 flex items-center justify-center font-bold text-xs text-indigo-600 dark:text-indigo-400 shrink-0">
                      {php.majorMinor}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{php.name}</span>
                        <span
                          className={`text-[10px] px-2 py-0.2 rounded font-semibold uppercase ${
                            php.source === 'laragon'
                              ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800/50'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50'
                          }`}
                        >
                          {php.source}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono truncate mt-0.5">{php.path}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onOpenExplorer(php.path)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors shadow-sm"
                      title="Open folder in Explorer"
                    >
                      <Folder className="w-3.5 h-3.5 text-amber-500" />
                      <span>Folder</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: OTA Downloader */}
        {activeTab === 'ota' && (
          <div className="flex-1 overflow-y-auto py-3 space-y-3 min-h-[260px]">
            <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/40 text-xs text-orange-800 dark:text-orange-300 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Automated php.ini configuration</span>: Every downloaded runtime is automatically configured with required Laravel extensions enabled (<code>pdo_mysql</code>, <code>openssl</code>, <code>mbstring</code>, <code>curl</code>, <code>fileinfo</code>, <code>gd</code>, <code>zip</code>, <code>sodium</code>).
              </div>
            </div>

            {/* Download Progress Banner */}
            {downloadProgress && downloadingVersion && (
              <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-xs text-indigo-800 dark:text-indigo-300 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold capitalize">{downloadProgress.status}...</span>
                  <span className="font-mono">{downloadProgress.percentage}%</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-orange-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${downloadProgress.percentage}%` }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              {otaReleases.map((release) => {
                const isDownloading = downloadingVersion === release.version;

                return (
                  <div
                    key={release.version}
                    className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/40 flex items-center justify-center font-bold text-xs text-orange-600 dark:text-orange-400 shrink-0">
                        {release.version}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            PHP {release.version} ({release.arch} {release.type.toUpperCase()})
                          </span>
                          {release.isInstalled && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 text-[10px] font-semibold">
                              <CheckCircle2 className="w-3 h-3" />
                              Installed
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-mono">
                          {release.fileName}
                        </p>
                      </div>
                    </div>

                    <div>
                      {release.isInstalled ? (
                        <button
                          disabled
                          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-xs font-medium cursor-default"
                        >
                          Installed
                        </button>
                      ) : (
                        <button
                          onClick={() => handleDownload(release.version)}
                          disabled={Boolean(downloadingVersion)}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs font-semibold shadow-sm shadow-orange-500/20 transition-all disabled:opacity-50"
                        >
                          <Download className={`w-3.5 h-3.5 ${isDownloading ? 'animate-bounce' : ''}`} />
                          <span>{isDownloading ? 'Downloading...' : 'Install OTA'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
