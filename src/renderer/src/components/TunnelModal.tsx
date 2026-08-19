import React, { useState, useEffect } from 'react';
import {
  X,
  Globe,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Power,
  Smartphone,
  Zap,
  Package,
  AlertCircle,
  Sparkles,
  FileCode,
  ChevronDown,
} from 'lucide-react';
import QRCode from 'qrcode';
import { LaravelProject } from '../types';

interface TunnelModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: LaravelProject | null;
  onStartTunnel: (projectId: string, port: number) => Promise<{ success: boolean; url?: string; error?: string }>;
  onStopTunnel: (projectId: string) => Promise<boolean>;
  onOpenEnvModal?: (project: LaravelProject) => void;
}

export const TunnelModal: React.FC<TunnelModalProps> = ({
  isOpen,
  onClose,
  project,
  onStartTunnel,
  onStopTunnel,
  onOpenEnvModal,
}) => {
  const [copied, setCopied] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [isBuildingAssets, setIsBuildingAssets] = useState(false);
  const [buildSuccess, setBuildSuccess] = useState(false);
  const [showTroubleshoot, setShowTroubleshoot] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tunnelUrl = project?.tunnelUrl;
  const isTunnelActive = Boolean(tunnelUrl);
  const isLaravel = Boolean(project?.laravelVersion);

  // Generate QR Code whenever tunnelUrl changes
  useEffect(() => {
    if (tunnelUrl) {
      QRCode.toDataURL(tunnelUrl, {
        width: 200,
        margin: 1.5,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('QR code error:', err));
    } else {
      setQrDataUrl(null);
    }
  }, [tunnelUrl]);

  if (!isOpen || !project) return null;

  const handleCopy = () => {
    if (tunnelUrl) {
      navigator.clipboard.writeText(tunnelUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleBuildAssets = async () => {
    setIsBuildingAssets(true);
    setBuildSuccess(false);
    setErrorMsg(null);
    try {
      const ok = await window.api.process.runToolCommand(project.id, 'npm-build');
      if (ok) {
        setBuildSuccess(true);
        setTimeout(() => setBuildSuccess(false), 5000);
      } else {
        setErrorMsg('Asset build failed. Please check the Command Log for errors.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to build assets');
    } finally {
      setIsBuildingAssets(false);
    }
  };

  const handleToggleTunnel = async () => {
    setErrorMsg(null);
    if (isTunnelActive) {
      setIsStopping(true);
      try {
        await onStopTunnel(project.id);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to stop tunnel');
      } finally {
        setIsStopping(false);
      }
    } else {
      if (!project.activePort) {
        setErrorMsg('Please start the Laravel server first before establishing a tunnel.');
        return;
      }
      setIsStarting(true);
      try {
        // Automatically compile assets (npm run build) when starting tunnel if Laravel/package.json exists
        if (project.hasPackageJson) {
          window.api.process.runToolCommand(project.id, 'npm-build').catch((err) => {
            console.warn('Auto build assets on tunnel start:', err);
          });
        }

        const res = await onStartTunnel(project.id, project.activePort);
        if (!res.success) {
          setErrorMsg(res.error || 'Failed to connect to tunnel service.');
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to connect to tunnel service.');
      } finally {
        setIsStarting(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 flex flex-col relative text-slate-800 dark:text-slate-100 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-sm">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Localhost Public Tunnel</span>
              {isTunnelActive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  Live HTTPS
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Share <span className="font-semibold text-slate-700 dark:text-slate-300">{project.name}</span> with a secure public HTTPS URL
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Main Content */}
        {isTunnelActive ? (
          <div className="space-y-4">
            {/* Public URL Box */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shadow-sm">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Public HTTPS URL</span>
                <p className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400 truncate mt-0.5 select-all">
                  {tunnelUrl}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={handleCopy}
                  className="p-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
                  title="Copy URL"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </button>

                <button
                  onClick={() => window.api.system.openBrowser(tunnelUrl!)}
                  className="p-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white transition-colors shadow-sm"
                  title="Open in Browser"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* QR Code & Mobile Testing Section */}
            <div className="p-4 rounded-xl bg-slate-50/60 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800/80 flex items-center gap-4">
              {qrDataUrl && (
                <div className="p-1.5 rounded-lg bg-white shadow-sm shrink-0 border border-slate-200">
                  <img src={qrDataUrl} alt="Tunnel QR Code" className="w-24 h-24 rounded" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <Smartphone className="w-4 h-4 text-sky-500" />
                  <span>Scan to Test on Mobile</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Point your phone's camera at the QR code to test payment gateways, layouts, and forms on real mobile devices.
                </p>
                <div className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-2">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Free SSL / HTTPS Encrypted</span>
                </div>
              </div>
            </div>

            {/* Collapsible Quick Fix Section for White Screen / Mixed Content (Exclusively for Laravel) */}
            {isLaravel && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 overflow-hidden bg-amber-50/50 dark:bg-amber-950/20 shadow-sm">
                {/* Accordion Header */}
                <button
                  type="button"
                  onClick={() => setShowTroubleshoot(!showTroubleshoot)}
                  className="w-full flex items-center justify-between p-3.5 text-left bg-amber-50/80 dark:bg-amber-950/30 hover:bg-amber-100/70 dark:hover:bg-amber-950/50 transition-colors"
                >
                  <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300 text-xs">
                    <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Solusi Layar Putih / Mixed Content (Laravel)</span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-amber-600 dark:text-amber-400 transition-transform duration-200 ${
                      showTroubleshoot ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Collapsible Body */}
                {showTroubleshoot && (
                  <div className="p-4 pt-2 border-t border-amber-200/60 dark:border-amber-900/40 text-xs space-y-3 animate-in fade-in duration-150">
                    <p className="text-[11px] text-amber-900/90 dark:text-amber-300/90 font-semibold pt-1">
                      ⚡ Cara Mengatasinya (Pilih Salah Satu Cara Paling Cepat):
                    </p>

                    {/* Cara 1 */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-900/40 space-y-1.5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                          ✅ Cara 1: Cukup Tambahkan di file .env (Paling Cepat 1 Detik)
                        </span>
                        {onOpenEnvModal && (
                          <button
                            onClick={() => {
                              onClose();
                              onOpenEnvModal(project);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-[10px] text-amber-800 dark:text-amber-300 font-semibold transition-colors"
                          >
                            <FileCode className="w-3 h-3" />
                            <span>Edit .env</span>
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Buka file <code>.env</code> project Anda (bisa langsung klik icon <b>Edit .env</b> di app ini), lalu tambahkan baris berikut di paling bawah:
                      </p>
                      <pre className="p-2 rounded bg-slate-100 dark:bg-slate-950 font-mono text-[11px] font-bold text-amber-700 dark:text-amber-400 border border-slate-200 dark:border-slate-800 select-all">
ASSET_URL=/
                      </pre>
                    </div>

                    {/* Cara 2 */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-900/40 space-y-1.5 shadow-sm">
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-xs block">
                        ✅ Cara 2: Force HTTPS di AppServiceProvider.php (Standar Resmi Laravel)
                      </span>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Buka file <code>app/Providers/AppServiceProvider.php</code>, lalu di dalam method <code>boot()</code> tambahkan kode berikut:
                      </p>
                      <pre className="p-2.5 rounded bg-slate-100 dark:bg-slate-950 font-mono text-[11px] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 overflow-x-auto leading-relaxed select-all">
{`use Illuminate\\Support\\Facades\\URL;

public function boot(): void
{
    // Force HTTPS jika diakses lewat HTTPS Tunnel / Proxy
    if (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https') {
        URL::forceScheme('https');
    }
}`}
                      </pre>
                    </div>

                    {/* 1-Click Rebuild Button */}
                    <div className="pt-1">
                      <button
                        onClick={handleBuildAssets}
                        disabled={isBuildingAssets}
                        className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {isBuildingAssets ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Compiling Frontend Assets (npm run build)...</span>
                          </>
                        ) : buildSuccess ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Assets Berhasil Di-Build! Silakan Refresh Halaman di HP / Tunnel.</span>
                          </>
                        ) : (
                          <>
                            <Package className="w-3.5 h-3.5" />
                            <span>⚡ 1-Click Build Assets untuk Tunnel (npm run build)</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900/40 flex items-center justify-center text-sky-500 shadow-sm">
              <Globe className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Tunnel Offline</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mt-0.5">
                Generate a live public URL for port <b>:{project.activePort || project.defaultPort}</b> to test webhooks and mobile responsive designs.
              </p>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors"
          >
            Close
          </button>

          <button
            type="button"
            disabled={isStarting || isStopping}
            onClick={handleToggleTunnel}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-50 ${
              isTunnelActive
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-sky-600 hover:bg-sky-700 text-white shadow-sky-600/20'
            }`}
          >
            {isStarting || isStopping ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>{isStarting ? 'Connecting...' : 'Disconnecting...'}</span>
              </>
            ) : isTunnelActive ? (
              <>
                <Power className="w-3.5 h-3.5" />
                <span>Stop Tunnel</span>
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5" />
                <span>Start 1-Click Tunnel</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
