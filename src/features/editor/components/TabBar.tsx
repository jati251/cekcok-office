import { FileText, Plus, X } from "lucide-react";
import type { DocumentTab } from "@/types/document";

interface TabBarProps {
  tabs: DocumentTab[];
  activeTabId: string;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onCreateTab: () => void;
}

export function TabBar({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onCreateTab,
}: TabBarProps) {
  return (
    <div className="no-print flex h-9 shrink-0 items-center gap-1 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2 select-none">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        return (
          <div
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectTab(tab.id)}
            className={`group flex h-7 max-w-[210px] min-w-[110px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors ${
              isActive
                ? "border-[var(--border-subtle)] bg-[var(--bg-surface)] font-medium text-[var(--text-primary)] shadow-2xs"
                : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            <FileText
              className={`h-3.5 w-3.5 shrink-0 ${
                isActive ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
              }`}
            />
            <span className="flex-1 truncate">{tab.title}</span>
            {tab.isDirty ? (
              <span
                title="Unsaved changes"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--warning)]"
              />
            ) : null}
            <button
              type="button"
              aria-label={`Close ${tab.title}`}
              onClick={(e) => {
                e.stopPropagation();
                onCloseTab(tab.id);
              }}
              className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--text-muted)] opacity-60 transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] group-hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={onCreateTab}
        title="New Document Tab (⌘N)"
        aria-label="New Document Tab"
        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
