import type { Editor } from "@tiptap/react";
import {
  BookOpen,
  ChevronDown,
  Clock,
  Download,
  FilePlus,
  FileText,
  FolderOpen,
  History,
  Info,
  LayoutTemplate,
  ListTree,
  MessageSquare,
  Monitor,
  Moon,
  Printer,
  Redo2,
  Save,
  Search,
  Sparkles,
  Sun,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  IconButton,
} from "@/components/ui";
import type {
  DocumentFormat,
  DocumentTab,
  EditorTheme,
  RecentFile,
  ToolbarMode,
} from "@/types/document";
import type {
  LeftSidebarPanel,
  RightSidebarPanel,
} from "@/stores/useWorkspaceStore";

interface TopBarProps {
  editor: Editor | null;
  activeTab: DocumentTab;
  theme: EditorTheme;
  toolbarMode: ToolbarMode;
  leftSidebar: LeftSidebarPanel;
  rightSidebar: RightSidebarPanel;
  recentFiles: RecentFile[];
  hasUpdateAvailable: boolean;
  onUpdateTitle: (title: string) => void;
  onNewDocument: () => void;
  onOpenDocument: () => void;
  onOpenRecent: (path: string) => void;
  onSave: () => void;
  onSaveAs: (format?: DocumentFormat) => void;
  onPrint: () => void;
  onSetTheme: (theme: EditorTheme) => void;
  onSetToolbarMode: (mode: ToolbarMode) => void;
  onToggleLeftSidebar: (panel: Exclude<LeftSidebarPanel, "none">) => void;
  onToggleRightSidebar: (panel: Exclude<RightSidebarPanel, "none">) => void;
  onOpenAbout: () => void;
  onCheckUpdates: () => void;
}

const THEME_META: Record<EditorTheme, { label: string; icon: React.ReactNode }> = {
  system: { label: "System", icon: <Monitor className="h-3.5 w-3.5" /> },
  light: { label: "Light", icon: <Sun className="h-3.5 w-3.5" /> },
  sepia: { label: "Sepia", icon: <BookOpen className="h-3.5 w-3.5" /> },
  dark: { label: "Dark", icon: <Moon className="h-3.5 w-3.5" /> },
};

export function TopBar({
  editor,
  activeTab,
  theme,
  toolbarMode,
  leftSidebar,
  rightSidebar,
  recentFiles,
  hasUpdateAvailable,
  onUpdateTitle,
  onNewDocument,
  onOpenDocument,
  onOpenRecent,
  onSave,
  onSaveAs,
  onPrint,
  onSetTheme,
  onSetToolbarMode,
  onToggleLeftSidebar,
  onToggleRightSidebar,
  onOpenAbout,
  onCheckUpdates,
}: TopBarProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(activeTab.title);

  const openCommentsCount = activeTab.comments.filter((c) => !c.resolved).length;

  const startTitleEdit = () => {
    setDraftTitle(activeTab.title);
    setEditingTitle(true);
  };

  const commitTitleEdit = () => {
    setEditingTitle(false);
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== activeTab.title) {
      onUpdateTitle(trimmed);
    }
  };

  return (
    <header className="no-print flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 select-none">
      {/* Left: Brand + File Menu + Editable Title + Undo/Redo */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenAbout}
          title="Cekcok Office"
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-transform hover:scale-105"
        >
          <img
            src="/logo.svg"
            alt="Cekcok Office"
            className="h-6 w-6 rounded-md"
          />
        </button>

        {/* File Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <span>File</span>
              <ChevronDown className="h-3 w-3 opacity-70" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            <DropdownMenuItem onSelect={onNewDocument} shortcut="⌘N">
              <FilePlus className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <span>New Document</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenDocument} shortcut="⌘O">
              <FolderOpen className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <span>Open…</span>
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <span className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  <span>Recent Files</span>
                </span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-64">
                {recentFiles.length === 0 ? (
                  <div className="px-2.5 py-3 text-center text-xs text-[var(--text-muted)]">
                    No recent documents
                  </div>
                ) : (
                  recentFiles.slice(0, 10).map((file) => (
                    <DropdownMenuItem
                      key={file.path}
                      onSelect={() => onOpenRecent(file.path)}
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                      <span className="truncate">{file.name}</span>
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            <DropdownMenuSeparator />

            <DropdownMenuItem onSelect={onSave} shortcut="⌘S">
              <Save className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <span>Save</span>
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <span className="flex items-center gap-2">
                  <Download className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  <span>Save As / Export</span>
                </span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-52">
                <DropdownMenuLabel>Format</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => onSaveAs("ckdoc")}>
                  <span>Cekcok Document (.ckdoc)</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onSaveAs("docx")}>
                  <span>Microsoft Word (.docx)</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onSaveAs("md")}>
                  <span>Markdown (.md)</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onSaveAs("html")}>
                  <span>Web Page (.html)</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onSaveAs("txt")}>
                  <span>Plain Text (.txt)</span>
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onSelect={() => onToggleLeftSidebar("templates")}
            >
              <LayoutTemplate className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <span>Templates Gallery</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onPrint} shortcut="⌘P">
              <Printer className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <span>Print / Export PDF</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <span className="h-4 w-px bg-[var(--border-subtle)]" />

        {/* Inline Editable Title + Format Pill + Dirty Dot */}
        <div className="flex min-w-0 items-center gap-1.5">
          {editingTitle ? (
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitTitleEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitTitleEdit();
                if (e.key === "Escape") setEditingTitle(false);
              }}
              autoFocus
              className="h-7 w-44 rounded-md border border-[var(--accent)] bg-[var(--bg-elevated)] px-2 text-xs font-medium text-[var(--text-primary)] outline-none sm:w-56"
            />
          ) : (
            <button
              type="button"
              onClick={startTitleEdit}
              title="Click to rename document"
              className="max-w-[160px] cursor-text truncate rounded-md px-1.5 py-1 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] sm:max-w-[240px]"
            >
              {activeTab.title}
            </button>
          )}

          <span className="hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-[var(--text-muted)] sm:inline-block">
            .{activeTab.format}
          </span>

          {activeTab.isDirty ? (
            <span
              title="Unsaved changes"
              className="h-2 w-2 shrink-0 rounded-full bg-[var(--warning)]"
            />
          ) : null}
        </div>

        {/* Quick Undo / Redo */}
        <div className="ml-1 hidden items-center gap-0.5 md:flex">
          <IconButton
            label="Undo"
            shortcut="⌘Z"
            disabled={!editor?.can().undo()}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label="Redo"
            shortcut="⌘⇧Z"
            disabled={!editor?.can().redo()}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      {/* Center: Segmented Toolbar Mode Switcher */}
      <div className="hidden items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 lg:flex">
        {(["ribbon", "compact", "focus"] as const).map((mode) => {
          const active = toolbarMode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => onSetToolbarMode(mode)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                active
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {mode}
            </button>
          );
        })}
      </div>

      {/* Right: Theme Picker + Sidebar Toggles + Updates/About */}
      <div className="flex shrink-0 items-center gap-1">
        {/* Theme Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              title={`Theme: ${THEME_META[theme].label}`}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {THEME_META[theme].icon}
              <span className="hidden xl:inline">{THEME_META[theme].label}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuLabel>Appearance</DropdownMenuLabel>
            {(["system", "light", "sepia", "dark"] as const).map((t) => (
              <DropdownMenuItem
                key={t}
                onSelect={() => onSetTheme(t)}
                className={
                  theme === t ? "bg-[var(--accent-soft)] text-[var(--accent)]" : ""
                }
              >
                {THEME_META[t].icon}
                <span>{THEME_META[t].label}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <span className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" />

        {/* Sidebar Toggles */}
        <IconButton
          label="Document Outline"
          active={leftSidebar === "outline"}
          onClick={() => onToggleLeftSidebar("outline")}
        >
          <ListTree className="h-3.5 w-3.5" />
        </IconButton>

        <IconButton
          label="Templates"
          active={leftSidebar === "templates"}
          onClick={() => onToggleLeftSidebar("templates")}
        >
          <LayoutTemplate className="h-3.5 w-3.5" />
        </IconButton>

        <IconButton
          label="Find & Replace"
          shortcut="⌘F"
          active={rightSidebar === "find-replace"}
          onClick={() => onToggleRightSidebar("find-replace")}
        >
          <Search className="h-3.5 w-3.5" />
        </IconButton>

        <div className="relative">
          <IconButton
            label="Comments"
            active={rightSidebar === "comments"}
            onClick={() => onToggleRightSidebar("comments")}
          >
            <MessageSquare className="h-3.5 w-3.5" />
          </IconButton>
          {openCommentsCount > 0 ? (
            <span className="pointer-events-none absolute -top-0.5 -right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-bold text-[var(--accent-foreground)]">
              {openCommentsCount}
            </span>
          ) : null}
        </div>

        <IconButton
          label="Version History"
          active={rightSidebar === "history"}
          onClick={() => onToggleRightSidebar("history")}
        >
          <History className="h-3.5 w-3.5" />
        </IconButton>

        <span className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" />

        {/* Updates / About Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="About & Updates"
              className="relative inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <Info className="h-3.5 w-3.5" />
              {hasUpdateAvailable ? (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg-surface)]" />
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
    </header>
  );
}
