import {
  CheckCircle2,
  FileText,
  Maximize2,
  Minus,
  Plus,
  ScrollText,
} from "lucide-react";
import type { DocumentStats, DocumentTab } from "@/types/document";

interface StatusBarProps {
  stats: DocumentStats;
  activeTab: DocumentTab;
  pagelessMode: boolean;
  autoSaveEnabled: boolean;
  onOpenStats: () => void;
  onTogglePageless: () => void;
  onSetZoom: (zoom: number) => void;
}

export function StatusBar({
  stats,
  activeTab,
  pagelessMode,
  autoSaveEnabled,
  onOpenStats,
  onTogglePageless,
  onSetZoom,
}: StatusBarProps) {
  const saveStatusText = activeTab.isDirty
    ? activeTab.filePath && autoSaveEnabled
      ? "Auto-save pending…"
      : "Unsaved changes"
    : activeTab.lastSavedAt
      ? "Saved"
      : "Ready";

  return (
    <footer className="no-print flex h-8 shrink-0 items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[11px] text-[var(--text-secondary)] select-none">
      {/* Left: Live Stats (clickable) */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenStats}
          title="Click for detailed document statistics"
          className="inline-flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-0.5 transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <span className="font-medium text-[var(--text-primary)]">
            {stats.words.toLocaleString()} words
          </span>
          <span className="text-[var(--text-muted)]">·</span>
          <span className="hidden sm:inline">
            {stats.characters.toLocaleString()} chars
          </span>
          <span className="hidden text-[var(--text-muted)] md:inline">·</span>
          <span className="hidden md:inline">
            {stats.readingTimeMinutes === 0
              ? "< 1 min read"
              : `${stats.readingTimeMinutes} min read`}
          </span>
        </button>

        <span className="hidden items-center gap-1 text-[var(--text-muted)] sm:inline-flex">
          <CheckCircle2
            className={`h-3 w-3 ${
              activeTab.isDirty ? "text-[var(--warning)]" : "text-[var(--success)]"
            }`}
          />
          <span>{saveStatusText}</span>
        </span>
      </div>

      {/* Right: Page/Pageless Quick Toggle + Zoom Slider */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onTogglePageless}
          title={pagelessMode ? "Switch to Page Layout" : "Switch to Pageless Mode"}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          {pagelessMode ? (
            <>
              <ScrollText className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Pageless</span>
            </>
          ) : (
            <>
              <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Page View</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => onSetZoom(activeTab.zoom - 10)}
            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded hover:bg-[var(--bg-hover)]"
          >
            <Minus className="h-3 w-3" />
          </button>

          <input
            type="range"
            min={50}
            max={200}
            step={5}
            value={activeTab.zoom}
            onChange={(e) => onSetZoom(Number(e.target.value))}
            aria-label="Zoom level"
            className="hidden h-1 w-20 cursor-pointer accent-[var(--accent)] sm:block"
          />

          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => onSetZoom(activeTab.zoom + 10)}
            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded hover:bg-[var(--bg-hover)]"
          >
            <Plus className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={() => onSetZoom(100)}
            title="Reset zoom to 100%"
            className="inline-flex min-w-[40px] cursor-pointer items-center justify-center gap-0.5 rounded px-1 py-0.5 font-mono text-[11px] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <span>{activeTab.zoom}%</span>
          </button>

          {activeTab.zoom !== 100 ? (
            <button
              type="button"
              onClick={() => onSetZoom(100)}
              title="Reset zoom"
              aria-label="Reset zoom"
              className="hidden h-5 w-5 cursor-pointer items-center justify-center rounded hover:bg-[var(--bg-hover)] md:inline-flex"
            >
              <Maximize2 className="h-2.5 w-2.5" />
            </button>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
