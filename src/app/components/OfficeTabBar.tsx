import {
  BookOpen,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Home,
  Info,
  Monitor,
  Moon,
  Plus,
  Presentation,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import logoSvg from "@/assets/logo.svg";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui";
import type { OfficeView } from "@/stores/useOfficeStore";
import type { EditorTheme } from "@/types/document";
import type { OfficeAppKind, OfficeTab } from "@/types/office";

interface OfficeTabBarProps {
  activeView: OfficeView;
  tabs: OfficeTab[];
  activeTabId: string | null;
  theme: EditorTheme;
  hasUpdateAvailable: boolean;
  onGoHome: () => void;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewWriter: () => void;
  onNewSheet: () => void;
  onNewSlide: () => void;
  onOpenFile: () => void;
  onSetTheme: (theme: EditorTheme) => void;
  onOpenAbout: () => void;
  onCheckUpdates: () => void;
}

const APP_ACCENT: Record<
  OfficeAppKind,
  {
    icon: React.ReactNode;
    badgeClass: string;
    activeBorderClass: string;
  }
> = {
  writer: {
    icon: <FileText className="h-3.5 w-3.5" />,
    badgeClass:
      "text-indigo-600 [[data-theme='dark']_&]:text-indigo-400 [[data-theme='sepia']_&]:text-indigo-800",
    activeBorderClass: "border-t-2 border-t-indigo-500",
  },
  sheets: {
    icon: <FileSpreadsheet className="h-3.5 w-3.5" />,
    badgeClass:
      "text-emerald-600 [[data-theme='dark']_&]:text-emerald-400 [[data-theme='sepia']_&]:text-emerald-800",
    activeBorderClass: "border-t-2 border-t-emerald-500",
  },
  slides: {
    icon: <Presentation className="h-3.5 w-3.5" />,
    badgeClass:
      "text-amber-600 [[data-theme='dark']_&]:text-amber-400 [[data-theme='sepia']_&]:text-amber-800",
    activeBorderClass: "border-t-2 border-t-amber-500",
  },
};

const THEME_META: Record<EditorTheme, { label: string; icon: React.ReactNode }> = {
  system: { label: "System", icon: <Monitor className="h-3.5 w-3.5" /> },
  light: { label: "Light", icon: <Sun className="h-3.5 w-3.5" /> },
  sepia: { label: "Sepia", icon: <BookOpen className="h-3.5 w-3.5" /> },
  dark: { label: "Dark", icon: <Moon className="h-3.5 w-3.5" /> },
};

export function OfficeTabBar({
  activeView,
  tabs,
  activeTabId,
  theme,
  hasUpdateAvailable,
  onGoHome,
  onSelectTab,
  onCloseTab,
  onNewWriter,
  onNewSheet,
  onNewSlide,
  onOpenFile,
  onSetTheme,
  onOpenAbout,
  onCheckUpdates,
}: OfficeTabBarProps) {
  const isHome = activeView === "dashboard";

  return (
    <div
      role="tablist"
      aria-label="Cekcok Office tabs"
      className="no-print flex h-10 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 select-none"
    >
      {/* Left: Home Button + Open Tabs + New Dropdown */}
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1">
        {/* Home Dashboard Toggle */}
        <button
          type="button"
          onClick={onGoHome}
          title="Cekcok Office Home Dashboard"
          className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition ${
            isHome
              ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs ring-1 ring-[var(--border-subtle)]"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          }`}
        >
          <img
            src={logoSvg}
            alt="Cekcok Office"
            className="h-4.5 w-4.5 rounded"
          />
          <Home className="h-3.5 w-3.5 opacity-80" />
          <span className="hidden sm:inline">Home</span>
        </button>

        <span className="mx-0.5 h-4 w-px shrink-0 bg-[var(--border-subtle)]" />

        {/* Cross-App Tabs */}
        {tabs.map((tab) => {
          const isActive = !isHome && tab.id === activeTabId;
          const accent = APP_ACCENT[tab.kind];
          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(tab.id)}
              className={`group flex h-7 max-w-[210px] min-w-[116px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs transition ${
                isActive
                  ? `bg-[var(--bg-surface)] font-medium text-[var(--text-primary)] shadow-2xs ring-1 ring-[var(--border-subtle)] ${accent.activeBorderClass}`
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span className={`shrink-0 ${accent.badgeClass}`}>
                {accent.icon}
              </span>
              <span className="truncate">{tab.title}</span>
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
                className="ml-auto flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded opacity-60 transition hover:bg-[var(--bg-hover)] hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}

        {/* + New Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              title="New file or open from disk"
              aria-label="New file"
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            <DropdownMenuLabel>Create New</DropdownMenuLabel>
            <DropdownMenuItem onSelect={onNewWriter}>
              <FileText className="h-3.5 w-3.5 text-indigo-500" />
              <span>New Document</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onNewSheet}>
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
              <span>New Spreadsheet</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onNewSlide}>
              <Presentation className="h-3.5 w-3.5 text-amber-500" />
              <span>New Presentation</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onOpenFile} shortcut="⌘O">
              <FolderOpen className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <span>Open File…</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Right: Theme Switcher + About/Updates */}
      <div className="flex shrink-0 items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              title={`Theme: ${THEME_META[theme].label}`}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {THEME_META[theme].icon}
              <span className="hidden lg:inline">{THEME_META[theme].label}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuLabel>Appearance</DropdownMenuLabel>
            {(["system", "light", "sepia", "dark"] as const).map((t) => (
              <DropdownMenuItem
                key={t}
                onSelect={() => onSetTheme(t)}
                className={
                  theme === t
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : ""
                }
              >
                {THEME_META[t].icon}
                <span>{THEME_META[t].label}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="About & Updates"
              className="relative inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <Info className="h-3.5 w-3.5" />
              {hasUpdateAvailable ? (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg-elevated)]" />
              ) : null}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onSelect={onCheckUpdates}>
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Check for Updates</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenAbout}>
              <Info className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <span>About Cekcok Office</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
