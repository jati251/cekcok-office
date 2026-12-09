import { useEffect } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle2,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import logoSvg from "@/assets/logo.svg";
import { useUpdaterStore } from "@/features/updater/stores/useUpdaterStore";

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: AboutModalProps) {
  const state = useUpdaterStore((s) => s.state);
  const checkForUpdates = useUpdaterStore((s) => s.checkForUpdates);
  const downloadAndInstall = useUpdaterStore((s) => s.downloadAndInstall);
  const relaunchApp = useUpdaterStore((s) => s.relaunchApp);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cekcok-about-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-800 shadow-2xl [[data-theme='dark']_&]:border-slate-800 [[data-theme='dark']_&]:bg-[#171a23] [[data-theme='dark']_&]:text-slate-100 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#f5efe6] [[data-theme='sepia']_&]:text-[#2c241b]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          title="Close"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='dark']_&]:hover:text-slate-200 [[data-theme='sepia']_&]:hover:bg-[#e8decb]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Brand header */}
        <div className="flex items-center gap-3.5">
          <img
            src={logoSvg}
            alt="Cekcok Office"
            className="h-14 w-14 rounded-2xl shadow-sm"
          />
          <div>
            <h2
              id="cekcok-about-title"
              className="text-lg font-bold tracking-tight text-slate-900 [[data-theme='dark']_&]:text-white [[data-theme='sepia']_&]:text-[#2c241b]"
            >
              Cekcok Office
            </h2>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='sepia']_&]:bg-amber-900/15 [[data-theme='sepia']_&]:text-amber-900">
                v{state.currentVersion}
              </span>
              <span className="text-xs text-slate-400">Office Suite · Desktop Edition</span>
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#5c4d3c]">
          A fast, modern minimalist office suite unifying <strong>Writer</strong> (<code>.docx</code>, Markdown, PDF),{" "}
          <strong>Sheets</strong> (formulas, charts, <code>.xlsx</code>, CSV), and{" "}
          <strong>Slides</strong> (16:9 canvas, presenter mode, <code>.pptx</code>) in one local-first desktop app.
        </p>

        {/* Update status box */}
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 [[data-theme='dark']_&]:border-slate-800 [[data-theme='dark']_&]:bg-[#0f1117] [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#efe7db]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 [[data-theme='dark']_&]:text-slate-200 [[data-theme='sepia']_&]:text-[#2c241b]">
              Software Updates
            </span>

            {state.status === "available" ? (
              <button
                type="button"
                onClick={() => void downloadAndInstall()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white transition hover:bg-indigo-700"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" />
                Update &amp; Restart
              </button>
            ) : state.status === "ready" ? (
              <button
                type="button"
                onClick={() => void relaunchApp()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white transition hover:bg-emerald-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Restart Now
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void checkForUpdates(false)}
                disabled={
                  state.status === "checking" || state.status === "downloading"
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 [[data-theme='dark']_&]:border-slate-700 [[data-theme='dark']_&]:bg-slate-800 [[data-theme='dark']_&]:text-slate-200 [[data-theme='dark']_&]:hover:bg-slate-700 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#faf5ee] [[data-theme='sepia']_&]:text-[#2c241b]"
              >
                {state.status === "checking" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Check for Updates
              </button>
            )}
          </div>

          {/* Live status indicator */}
          <div className="mt-2.5 text-xs">
            {state.status === "idle" && (
              <p className="text-slate-500 [[data-theme='dark']_&]:text-slate-400">
                Click &ldquo;Check for Updates&rdquo; to verify you have the latest release.
              </p>
            )}
            {state.status === "checking" && (
              <p className="flex items-center gap-1.5 text-indigo-600 [[data-theme='dark']_&]:text-indigo-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Checking release channels…
              </p>
            )}
            {state.status === "up-to-date" && (
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 font-medium text-emerald-600 [[data-theme='dark']_&]:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  You&apos;re up to date (v{state.currentVersion})
                </p>
                {state.releaseNotes && (
                  <p className="text-[11px] text-slate-500 [[data-theme='dark']_&]:text-slate-400">
                    {state.releaseNotes}
                  </p>
                )}
              </div>
            )}
            {state.status === "available" && (
              <div className="space-y-1">
                <p className="font-medium text-indigo-700 [[data-theme='dark']_&]:text-indigo-300">
                  Version v{state.availableVersion} is ready to download.
                </p>
                {state.releaseNotes && (
                  <p className="line-clamp-3 text-[11px] text-slate-500 [[data-theme='dark']_&]:text-slate-400">
                    {state.releaseNotes}
                  </p>
                )}
              </div>
            )}
            {state.status === "downloading" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-indigo-700 [[data-theme='dark']_&]:text-indigo-300">
                  <span>Downloading update…</span>
                  <span className="tabular-nums font-semibold">
                    {state.progress}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 [[data-theme='dark']_&]:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-200 [[data-theme='dark']_&]:bg-indigo-400"
                    style={{ width: `${state.progress}%` }}
                  />
                </div>
              </div>
            )}
            {state.status === "ready" && (
              <p className="flex items-center gap-1.5 font-medium text-emerald-600 [[data-theme='dark']_&]:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Update installed. Restart to finish applying changes.
              </p>
            )}
            {state.status === "error" && (
              <p className="flex items-start gap-1.5 text-rose-600 [[data-theme='dark']_&]:text-rose-400">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{state.error ?? "Update check failed."}</span>
              </p>
            )}
          </div>
        </div>

        {/* Tech & license footer */}
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-[11px] text-slate-400 [[data-theme='dark']_&]:border-slate-800 [[data-theme='sepia']_&]:border-[#e4d8c7]">
          <span>Tauri v2 · React 19 · Writer · Sheets · Slides</span>
          <span>MIT License</span>
        </div>
      </div>
    </div>
  );
}
