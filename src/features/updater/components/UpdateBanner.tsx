import { ArrowDownToLine, RefreshCw, Sparkles, X } from "lucide-react";
import { useUpdaterStore } from "@/features/updater/stores/useUpdaterStore";

export function UpdateBanner() {
  const state = useUpdaterStore((s) => s.state);
  const bannerDismissed = useUpdaterStore((s) => s.bannerDismissed);
  const downloadAndInstall = useUpdaterStore((s) => s.downloadAndInstall);
  const relaunchApp = useUpdaterStore((s) => s.relaunchApp);
  const dismissBanner = useUpdaterStore((s) => s.dismissBanner);

  const visible =
    !bannerDismissed &&
    (state.status === "available" ||
      state.status === "downloading" ||
      state.status === "ready");

  if (!visible) return null;

  const snippet = state.releaseNotes
    ? state.releaseNotes.replace(/\s+/g, " ").trim().slice(0, 120)
    : null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-3 border-b border-indigo-200/80 bg-indigo-50/90 px-4 py-2 text-xs text-indigo-950 backdrop-blur-xs [[data-theme='dark']_&]:border-indigo-500/30 [[data-theme='dark']_&]:bg-indigo-950/60 [[data-theme='dark']_&]:text-indigo-100 [[data-theme='sepia']_&]:border-amber-800/25 [[data-theme='sepia']_&]:bg-amber-900/10 [[data-theme='sepia']_&]:text-[#2c241b]"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white [[data-theme='dark']_&]:bg-indigo-500">
          <Sparkles className="h-2.5 w-2.5" />
          v{state.availableVersion ?? "New"}
        </span>

        <div className="min-w-0 truncate">
          {state.status === "available" && (
            <>
              <span className="font-medium">
                A new version of Cekcok Office Writer is available.
              </span>
              {snippet && (
                <span className="ml-1.5 opacity-75">— {snippet}</span>
              )}
            </>
          )}
          {state.status === "downloading" && (
            <div className="flex items-center gap-2.5">
              <span className="font-medium">
                Downloading update… {state.progress}%
              </span>
              <div className="h-1.5 w-32 overflow-hidden rounded-full bg-indigo-200 [[data-theme='dark']_&]:bg-indigo-900">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-200 [[data-theme='dark']_&]:bg-indigo-400"
                  style={{ width: `${state.progress}%` }}
                />
              </div>
            </div>
          )}
          {state.status === "ready" && (
            <span className="font-medium">
              Update downloaded and ready to install.
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {state.status === "available" && (
          <button
            type="button"
            onClick={() => void downloadAndInstall()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-indigo-700 [[data-theme='dark']_&]:bg-indigo-500 [[data-theme='dark']_&]:hover:bg-indigo-600"
          >
            <ArrowDownToLine className="h-3 w-3" />
            Update &amp; Restart
          </button>
        )}
        {state.status === "ready" && (
          <button
            type="button"
            onClick={() => void relaunchApp()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
          >
            <RefreshCw className="h-3 w-3" />
            Restart Now
          </button>
        )}
        {state.status !== "downloading" && (
          <button
            type="button"
            onClick={dismissBanner}
            title="Dismiss update notice"
            className="rounded-md p-1 opacity-60 transition hover:bg-indigo-200/50 hover:opacity-100 [[data-theme='dark']_&]:hover:bg-indigo-800/50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
