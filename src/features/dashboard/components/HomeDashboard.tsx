import {
  BookOpen,
  Clock,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Info,
  LayoutTemplate,
  Monitor,
  Moon,
  Pin,
  PinOff,
  Plus,
  Presentation,
  Search,
  Sparkles,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import logoSvg from "@/assets/logo.svg";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui";
import { SHEET_TEMPLATES } from "@/features/sheets/data/sheetTemplates";
import { SLIDE_TEMPLATES } from "@/features/slides/data/slideTemplates";
import { DOCUMENT_TEMPLATES } from "@/features/templates/data/templates";
import type { DocumentTemplate, EditorTheme } from "@/types/document";
import type {
  OfficeAppKind,
  OfficeRecentFile,
  PresentationDeck,
  SpreadsheetWorkbook,
} from "@/types/office";

type FilterKind = "all" | OfficeAppKind;

interface HomeDashboardProps {
  theme: EditorTheme;
  recentFiles: OfficeRecentFile[];
  hasUpdateAvailable: boolean;
  onSetTheme: (theme: EditorTheme) => void;
  onNewWriter: () => void;
  onNewSheet: () => void;
  onNewSlide: () => void;
  onOpenFile: () => void;
  onOpenRecent: (file: OfficeRecentFile) => void;
  onTogglePinRecent: (path: string) => void;
  onRemoveRecent: (path: string) => void;
  onSelectWriterTemplate: (template: DocumentTemplate) => void;
  onSelectSheetTemplate: (name: string, workbook: SpreadsheetWorkbook) => void;
  onSelectSlideTemplate: (name: string, deck: PresentationDeck) => void;
  onOpenAbout: () => void;
  onCheckUpdates: () => void;
}

const THEME_META: Record<EditorTheme, { label: string; icon: React.ReactNode }> = {
  system: { label: "System", icon: <Monitor className="h-3.5 w-3.5" /> },
  light: { label: "Light", icon: <Sun className="h-3.5 w-3.5" /> },
  sepia: { label: "Sepia", icon: <BookOpen className="h-3.5 w-3.5" /> },
  dark: { label: "Dark", icon: <Moon className="h-3.5 w-3.5" /> },
};

const APP_BADGE: Record<
  OfficeAppKind,
  {
    label: string;
    icon: React.ReactNode;
    pillClass: string;
    iconBgClass: string;
  }
> = {
  writer: {
    label: "Writer",
    icon: <FileText className="h-4 w-4" />,
    pillClass:
      "bg-indigo-50 text-indigo-700 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='sepia']_&]:bg-indigo-900/10 [[data-theme='sepia']_&]:text-indigo-800",
    iconBgClass:
      "bg-indigo-600/10 text-indigo-600 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300",
  },
  sheets: {
    label: "Sheets",
    icon: <FileSpreadsheet className="h-4 w-4" />,
    pillClass:
      "bg-emerald-50 text-emerald-700 [[data-theme='dark']_&]:bg-emerald-500/20 [[data-theme='dark']_&]:text-emerald-300 [[data-theme='sepia']_&]:bg-emerald-900/10 [[data-theme='sepia']_&]:text-emerald-800",
    iconBgClass:
      "bg-emerald-600/10 text-emerald-600 [[data-theme='dark']_&]:bg-emerald-500/20 [[data-theme='dark']_&]:text-emerald-300",
  },
  slides: {
    label: "Slides",
    icon: <Presentation className="h-4 w-4" />,
    pillClass:
      "bg-amber-50 text-amber-700 [[data-theme='dark']_&]:bg-amber-500/20 [[data-theme='dark']_&]:text-amber-300 [[data-theme='sepia']_&]:bg-amber-900/15 [[data-theme='sepia']_&]:text-amber-900",
    iconBgClass:
      "bg-amber-500/15 text-amber-600 [[data-theme='dark']_&]:bg-amber-500/20 [[data-theme='dark']_&]:text-amber-300",
  },
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function formatRelativeTime(iso: string): string {
  try {
    const date = new Date(iso);
    const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

interface UnifiedTemplateCard {
  id: string;
  kind: OfficeAppKind;
  name: string;
  category: string;
  description: string;
  onLaunch: () => void;
}

export function HomeDashboard({
  theme,
  recentFiles,
  hasUpdateAvailable,
  onSetTheme,
  onNewWriter,
  onNewSheet,
  onNewSlide,
  onOpenFile,
  onOpenRecent,
  onTogglePinRecent,
  onRemoveRecent,
  onSelectWriterTemplate,
  onSelectSheetTemplate,
  onSelectSlideTemplate,
  onOpenAbout,
  onCheckUpdates,
}: HomeDashboardProps) {
  const [query, setQuery] = useState("");
  const [recentFilter, setRecentFilter] = useState<FilterKind>("all");
  const [templateFilter, setTemplateFilter] = useState<FilterKind>("all");

  const greeting = useMemo(() => getGreeting(), []);
  const normalizedQuery = query.trim().toLowerCase();

  const filteredRecent = useMemo(() => {
    const sorted = [...recentFiles].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return (
        new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime()
      );
    });

    return sorted.filter((file) => {
      if (recentFilter !== "all" && file.kind !== recentFilter) return false;
      if (!normalizedQuery) return true;
      return (
        file.name.toLowerCase().includes(normalizedQuery) ||
        file.format.toLowerCase().includes(normalizedQuery) ||
        file.path.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [recentFiles, recentFilter, normalizedQuery]);

  const allTemplates = useMemo<UnifiedTemplateCard[]>(() => {
    const writerCards: UnifiedTemplateCard[] = DOCUMENT_TEMPLATES.map((tpl) => ({
      id: `writer-${tpl.id}`,
      kind: "writer",
      name: tpl.name,
      category: tpl.category,
      description: tpl.description,
      onLaunch: () => onSelectWriterTemplate(tpl),
    }));

    const sheetCards: UnifiedTemplateCard[] = SHEET_TEMPLATES.map((tpl) => ({
      id: `sheets-${tpl.id}`,
      kind: "sheets",
      name: tpl.name,
      category: tpl.category,
      description: tpl.description,
      onLaunch: () => onSelectSheetTemplate(tpl.name, tpl.createWorkbook()),
    }));

    const slideCards: UnifiedTemplateCard[] = SLIDE_TEMPLATES.map((tpl) => ({
      id: `slides-${tpl.id}`,
      kind: "slides",
      name: tpl.name,
      category: tpl.category,
      description: tpl.description,
      onLaunch: () => onSelectSlideTemplate(tpl.name, tpl.createDeck()),
    }));

    return [...writerCards, ...sheetCards, ...slideCards];
  }, [onSelectWriterTemplate, onSelectSheetTemplate, onSelectSlideTemplate]);

  const filteredTemplates = useMemo(() => {
    return allTemplates.filter((tpl) => {
      if (templateFilter !== "all" && tpl.kind !== templateFilter) return false;
      if (!normalizedQuery) return true;
      return (
        tpl.name.toLowerCase().includes(normalizedQuery) ||
        tpl.category.toLowerCase().includes(normalizedQuery) ||
        tpl.description.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [allTemplates, templateFilter, normalizedQuery]);

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {/* Top Header */}
        <header className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3.5">
            <img
              src={logoSvg}
              alt="Cekcok Office"
              className="h-11 w-11 shrink-0 rounded-2xl shadow-sm"
            />
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {greeting}
              </p>
              <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                Cekcok Office
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search input */}
            <div className="relative flex-1 sm:w-64 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search files & templates…"
                className="h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pr-8 pl-8.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            {/* Open File button */}
            <button
              type="button"
              onClick={onOpenFile}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)] shadow-2xs transition hover:border-[var(--border-default)] hover:bg-[var(--bg-hover)]"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <span>Open File…</span>
            </button>

            {/* Theme Switcher */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title={`Theme: ${THEME_META[theme].label}`}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  {THEME_META[theme].icon}
                  <span className="hidden sm:inline">
                    {THEME_META[theme].label}
                  </span>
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

            {/* Updates / About */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Updates & About"
                  className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <Info className="h-4 w-4" />
                  {hasUpdateAvailable ? (
                    <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg-surface)]" />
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

        {/* Create New 3-Card Hero Launcher */}
        <section className="mt-7">
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Create New
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Writer Card */}
            <button
              type="button"
              onClick={onNewWriter}
              className="group relative flex cursor-pointer flex-col items-start rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-indigo-400/70 hover:shadow-md"
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600/10 text-indigo-600 transition-transform group-hover:scale-105 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300">
                  <FileText className="h-5 w-5" />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition-colors group-hover:bg-indigo-600 group-hover:text-white [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='dark']_&]:group-hover:bg-indigo-500 [[data-theme='dark']_&]:group-hover:text-white">
                  <Plus className="h-3 w-3" />
                  New Doc
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
                Writer
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Documents, notes &amp; reports with Page/Pageless modes,{" "}
                <span className="font-mono text-[11px]">.docx</span>, Markdown &amp;
                PDF export.
              </p>
            </button>

            {/* Sheets Card */}
            <button
              type="button"
              onClick={onNewSheet}
              className="group relative flex cursor-pointer flex-col items-start rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-emerald-400/70 hover:shadow-md"
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-600 transition-transform group-hover:scale-105 [[data-theme='dark']_&]:bg-emerald-500/20 [[data-theme='dark']_&]:text-emerald-300">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white [[data-theme='dark']_&]:bg-emerald-500/20 [[data-theme='dark']_&]:text-emerald-300 [[data-theme='dark']_&]:group-hover:bg-emerald-500 [[data-theme='dark']_&]:group-hover:text-white">
                  <Plus className="h-3 w-3" />
                  New Sheet
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
                Sheets
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Spreadsheets with live formulas, interactive charts, multi-sheet
                workbooks, <span className="font-mono text-[11px]">.xlsx</span> &amp;
                CSV.
              </p>
            </button>

            {/* Slides Card */}
            <button
              type="button"
              onClick={onNewSlide}
              className="group relative flex cursor-pointer flex-col items-start rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-amber-400/70 hover:shadow-md"
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 transition-transform group-hover:scale-105 [[data-theme='dark']_&]:bg-amber-500/20 [[data-theme='dark']_&]:text-amber-300">
                  <Presentation className="h-5 w-5" />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 transition-colors group-hover:bg-amber-500 group-hover:text-white [[data-theme='dark']_&]:bg-amber-500/20 [[data-theme='dark']_&]:text-amber-300 [[data-theme='dark']_&]:group-hover:bg-amber-500 [[data-theme='dark']_&]:group-hover:text-slate-950">
                  <Plus className="h-3 w-3" />
                  New Deck
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
                Slides
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                16:9 presentation canvas, curated themes, fullscreen Presenter
                Mode &amp; <span className="font-mono text-[11px]">.pptx</span>{" "}
                export.
              </p>
            </button>
          </div>
        </section>

        {/* Recent Files Section */}
        <section className="mt-9">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--text-muted)]" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Recent Files
              </h2>
            </div>

            <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "writer", label: "Writer" },
                  { id: "sheets", label: "Sheets" },
                  { id: "slides", label: "Slides" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRecentFilter(tab.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    recentFilter === tab.id
                      ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-2xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredRecent.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 px-6 py-10 text-center">
              <FolderOpen className="mb-2 h-7 w-7 text-[var(--text-muted)] opacity-70" />
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {query
                  ? "No recent files match your search"
                  : "No recent files yet"}
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Create a new document, spreadsheet, or deck above—or open an
                existing file from disk.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {filteredRecent.map((file) => {
                const badge = APP_BADGE[file.kind];
                return (
                  <div
                    key={file.path}
                    className="group flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-[var(--bg-hover)]"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenRecent(file)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${badge.iconBgClass}`}
                      >
                        {badge.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {file.name}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${badge.pillClass}`}
                          >
                            {badge.label}
                          </span>
                          <span className="hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)] sm:inline">
                            .{file.format}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                          {file.path}
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="hidden text-[11px] text-[var(--text-muted)] sm:inline">
                        {formatRelativeTime(file.lastOpenedAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onTogglePinRecent(file.path)}
                        title={file.pinned ? "Unpin file" : "Pin file"}
                        className={`cursor-pointer rounded-lg p-1.5 transition ${
                          file.pinned
                            ? "text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                            : "text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {file.pinned ? (
                          <PinOff className="h-3.5 w-3.5" />
                        ) : (
                          <Pin className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveRecent(file.path)}
                        title="Remove from recent"
                        className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] opacity-0 transition group-hover:opacity-100 hover:bg-rose-500/10 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Unified Template Gallery */}
        <section className="mt-9 pb-8">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LayoutTemplate className="h-4 w-4 text-[var(--text-muted)]" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Template Gallery
              </h2>
            </div>

            <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "writer", label: "Writer" },
                  { id: "sheets", label: "Sheets" },
                  { id: "slides", label: "Slides" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTemplateFilter(tab.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    templateFilter === tab.id
                      ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-2xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 px-6 py-8 text-center text-xs text-[var(--text-muted)]">
              No templates match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map((tpl) => {
                const badge = APP_BADGE[tpl.kind];
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={tpl.onLaunch}
                    className="group flex cursor-pointer flex-col items-start rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--border-default)] hover:shadow-sm"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.pillClass}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-[10px] font-medium capitalize text-[var(--text-muted)]">
                        {tpl.category}
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                      {tpl.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {tpl.description}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
