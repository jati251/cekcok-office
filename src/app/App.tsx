import { listen } from "@tauri-apps/api/event";
import type { Editor } from "@tiptap/react";
import { Minimize2 } from "lucide-react";
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { OfficeTabBar } from "@/app/components/OfficeTabBar";
import { TooltipProvider } from "@/components/ui";
import { HomeDashboard } from "@/features/dashboard";
import type { FormatPainterMarks } from "@/features/editor/types";
import { computeDocumentStats } from "@/features/editor/utils/pageLayout";
import {
  insertImageFromDisk,
  openAnyOfficeFile,
  openOfficeFileByPath,
  printOrExportPdf,
  saveDocument,
  saveDocumentAs,
} from "@/features/files";
import {
  createEmptyWorkbook,
  saveSheetToDisk,
} from "@/features/sheets/utils/sheetFiles";
import {
  createEmptyDeck,
  saveSlideToDisk,
} from "@/features/slides/utils/slideFiles";
import { UpdateBanner, useUpdaterStore } from "@/features/updater";
import { useResolvedTheme } from "@/hooks/useResolvedTheme";

const TopBar = lazy(() =>
  import("@/features/editor/components/TopBar").then((m) => ({
    default: m.TopBar,
  }))
);
const EditorToolbar = lazy(() =>
  import("@/features/editor/components/EditorToolbar").then((m) => ({
    default: m.EditorToolbar,
  }))
);
const EditorCanvas = lazy(() =>
  import("@/features/editor/components/EditorCanvas").then((m) => ({
    default: m.EditorCanvas,
  }))
);
const StatusBar = lazy(() =>
  import("@/features/editor/components/StatusBar").then((m) => ({
    default: m.StatusBar,
  }))
);
const DocumentStatsModal = lazy(() =>
  import("@/features/editor/components/DocumentStatsModal").then((m) => ({
    default: m.DocumentStatsModal,
  }))
);
const OutlinePanel = lazy(() =>
  import("@/features/outline/components/OutlinePanel").then((m) => ({
    default: m.OutlinePanel,
  }))
);
const TemplatesPanel = lazy(() =>
  import("@/features/templates/components/TemplatesPanel").then((m) => ({
    default: m.TemplatesPanel,
  }))
);
const CommentsPanel = lazy(() =>
  import("@/features/comments/components/CommentsPanel").then((m) => ({
    default: m.CommentsPanel,
  }))
);
const HistoryPanel = lazy(() =>
  import("@/features/history/components/HistoryPanel").then((m) => ({
    default: m.HistoryPanel,
  }))
);
const FindReplacePanel = lazy(() =>
  import("@/features/find-replace/components/FindReplacePanel").then((m) => ({
    default: m.FindReplacePanel,
  }))
);
const SheetsWorkspace = lazy(() =>
  import("@/features/sheets/components/SheetsWorkspace").then((m) => ({
    default: m.SheetsWorkspace,
  }))
);
const SlidesWorkspace = lazy(() =>
  import("@/features/slides/components/SlidesWorkspace").then((m) => ({
    default: m.SlidesWorkspace,
  }))
);
const AboutModal = lazy(() =>
  import("@/features/updater/components/AboutModal").then((m) => ({
    default: m.AboutModal,
  }))
);

function WorkspaceFallback() {
  return (
    <div className="flex flex-1 items-center justify-center bg-[var(--bg-app)] text-xs text-[var(--text-muted)]">
      Loading workspace…
    </div>
  );
}
import { useOfficeStore } from "@/stores/useOfficeStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import type {
  DocumentFormat,
  DocumentTemplate,
  RecentFile,
} from "@/types/document";
import type {
  OfficeRecentFile,
  PresentationDeck,
  SheetFileFormat,
  SlideFileFormat,
  SpreadsheetWorkbook,
} from "@/types/office";

function isTauriApp(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function App() {
  // Unified Office Store (Dashboard + Tabs + Recent Files)
  const activeView = useOfficeStore((s) => s.activeView);
  const tabs = useOfficeStore((s) => s.tabs);
  const activeTabId = useOfficeStore((s) => s.activeTabId);
  const recentFiles = useOfficeStore((s) => s.recentFiles);

  const setActiveView = useOfficeStore((s) => s.setActiveView);
  const openWriterTab = useOfficeStore((s) => s.openWriterTab);
  const openSheetTab = useOfficeStore((s) => s.openSheetTab);
  const openSlideTab = useOfficeStore((s) => s.openSlideTab);
  const closeTab = useOfficeStore((s) => s.closeTab);
  const setActiveTab = useOfficeStore((s) => s.setActiveTab);
  const updateWriterTab = useOfficeStore((s) => s.updateWriterTab);
  const updateSheetTab = useOfficeStore((s) => s.updateSheetTab);
  const updateSlideTab = useOfficeStore((s) => s.updateSlideTab);
  const addRecentFile = useOfficeStore((s) => s.addRecentFile);
  const togglePinRecentFile = useOfficeStore((s) => s.togglePinRecentFile);
  const removeRecentFile = useOfficeStore((s) => s.removeRecentFile);

  // Writer & Global UI Preferences
  const theme = useWorkspaceStore((s) => s.theme);
  const toolbarMode = useWorkspaceStore((s) => s.toolbarMode);
  const pagelessMode = useWorkspaceStore((s) => s.pagelessMode);
  const leftSidebar = useWorkspaceStore((s) => s.leftSidebar);
  const rightSidebar = useWorkspaceStore((s) => s.rightSidebar);
  const showRuler = useWorkspaceStore((s) => s.showRuler);
  const showStatsModal = useWorkspaceStore((s) => s.showStatsModal);
  const showAboutModal = useWorkspaceStore((s) => s.showAboutModal);
  const autoSaveEnabled = useWorkspaceStore((s) => s.autoSaveEnabled);

  const setTheme = useWorkspaceStore((s) => s.setTheme);
  const setToolbarMode = useWorkspaceStore((s) => s.setToolbarMode);
  const setPagelessMode = useWorkspaceStore((s) => s.setPagelessMode);
  const setLeftSidebar = useWorkspaceStore((s) => s.setLeftSidebar);
  const setRightSidebar = useWorkspaceStore((s) => s.setRightSidebar);
  const toggleLeftSidebar = useWorkspaceStore((s) => s.toggleLeftSidebar);
  const toggleRightSidebar = useWorkspaceStore((s) => s.toggleRightSidebar);
  const toggleRuler = useWorkspaceStore((s) => s.toggleRuler);
  const setShowStatsModal = useWorkspaceStore((s) => s.setShowStatsModal);
  const setShowAboutModal = useWorkspaceStore((s) => s.setShowAboutModal);

  const updateStatus = useUpdaterStore((s) => s.state.status);
  const checkForUpdates = useUpdaterStore((s) => s.checkForUpdates);

  const [editor, setEditor] = useState<Editor | null>(null);
  const [formatPainterMarks, setFormatPainterMarks] =
    useState<FormatPainterMarks | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? null,
    [tabs, activeTabId]
  );

  const activeWriterTab =
    activeView === "workspace" && activeTab?.kind === "writer"
      ? activeTab
      : null;

  const writerRecentFiles = useMemo<RecentFile[]>(
    () =>
      recentFiles
        .filter((r) => r.kind === "writer")
        .map((r) => ({
          path: r.path,
          name: r.name,
          format: r.format as DocumentFormat,
          lastOpenedAt: r.lastOpenedAt,
          pinned: r.pinned,
        })),
    [recentFiles]
  );

  // Sync theme attribute to <html> so Radix portals inherit theme variables
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Silent update check once on app startup
  useEffect(() => {
    void checkForUpdates(true);
  }, [checkForUpdates]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  // Create New Handlers
  const handleNewWriter = useCallback(() => {
    openWriterTab();
  }, [openWriterTab]);

  const handleNewSheet = useCallback(() => {
    openSheetTab({ workbook: createEmptyWorkbook() });
  }, [openSheetTab]);

  const handleNewSlide = useCallback(() => {
    openSlideTab({ deck: createEmptyDeck() });
  }, [openSlideTab]);

  // Unified Open File Handler
  const handleOpenAnyFile = useCallback(async () => {
    try {
      const opened = await openAnyOfficeFile();
      if (!opened) return;

      if (opened.kind === "writer") {
        openWriterTab({ ...opened.data, isDirty: false });
        if (opened.data.filePath && opened.data.title && opened.data.format) {
          addRecentFile({
            path: opened.data.filePath,
            name: opened.data.title,
            kind: "writer",
            format: opened.data.format,
          });
        }
      } else if (opened.kind === "sheets") {
        openSheetTab({ ...opened.data, isDirty: false });
        if (opened.data.filePath && opened.data.title && opened.data.format) {
          addRecentFile({
            path: opened.data.filePath,
            name: opened.data.title,
            kind: "sheets",
            format: opened.data.format,
          });
        }
      } else {
        openSlideTab({ ...opened.data, isDirty: false });
        if (opened.data.filePath && opened.data.title && opened.data.format) {
          addRecentFile({
            path: opened.data.filePath,
            name: opened.data.title,
            kind: "slides",
            format: opened.data.format,
          });
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to open file.");
    }
  }, [openWriterTab, openSheetTab, openSlideTab, addRecentFile, showToast]);

  const handleOpenRecentPath = useCallback(
    async (path: string) => {
      try {
        const existing = useOfficeStore
          .getState()
          .tabs.find((t) => t.filePath === path);
        if (existing) {
          setActiveTab(existing.id);
          return;
        }
        const opened = await openOfficeFileByPath(path);
        if (!opened) return;

        if (opened.kind === "writer") {
          openWriterTab({ ...opened.data, isDirty: false });
          if (opened.data.filePath && opened.data.title && opened.data.format) {
            addRecentFile({
              path: opened.data.filePath,
              name: opened.data.title,
              kind: "writer",
              format: opened.data.format,
            });
          }
        } else if (opened.kind === "sheets") {
          openSheetTab({ ...opened.data, isDirty: false });
          if (opened.data.filePath && opened.data.title && opened.data.format) {
            addRecentFile({
              path: opened.data.filePath,
              name: opened.data.title,
              kind: "sheets",
              format: opened.data.format,
            });
          }
        } else {
          openSlideTab({ ...opened.data, isDirty: false });
          if (opened.data.filePath && opened.data.title && opened.data.format) {
            addRecentFile({
              path: opened.data.filePath,
              name: opened.data.title,
              kind: "slides",
              format: opened.data.format,
            });
          }
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Could not open recent file."
        );
      }
    },
    [setActiveTab, openWriterTab, openSheetTab, openSlideTab, addRecentFile, showToast]
  );

  const handleOpenRecentItem = useCallback(
    (file: OfficeRecentFile) => {
      void handleOpenRecentPath(file.path);
    },
    [handleOpenRecentPath]
  );

  // Unified Save / Save As Handlers
  const handleSaveActive = useCallback(async () => {
    if (!activeTab || activeView !== "workspace") return;
    try {
      if (activeTab.kind === "writer") {
        const res = await saveDocument(activeTab);
        if (!res) return;
        updateWriterTab(activeTab.id, {
          markSaved: {
            filePath: res.filePath,
            format: res.format,
            title: res.title,
          },
        });
        if (isTauriApp()) {
          addRecentFile({
            path: res.filePath,
            name: res.title,
            kind: "writer",
            format: res.format,
          });
        }
        showToast(`Saved ${res.title}.${res.format}`);
      } else if (activeTab.kind === "sheets") {
        const res = await saveSheetToDisk(activeTab);
        if (!res) return;
        updateSheetTab(activeTab.id, {
          markSaved: {
            filePath: res.filePath,
            format: res.format,
            title: res.title,
          },
        });
        if (isTauriApp()) {
          addRecentFile({
            path: res.filePath,
            name: res.title,
            kind: "sheets",
            format: res.format,
          });
        }
        showToast(`Saved ${res.title}.${res.format}`);
      } else {
        const res = await saveSlideToDisk(activeTab);
        if (!res) return;
        updateSlideTab(activeTab.id, {
          markSaved: {
            filePath: res.filePath,
            format: res.format,
            title: res.title,
          },
        });
        if (isTauriApp()) {
          addRecentFile({
            path: res.filePath,
            name: res.title,
            kind: "slides",
            format: res.format,
          });
        }
        showToast(`Saved ${res.title}.${res.format}`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save file.");
    }
  }, [
    activeTab,
    activeView,
    updateWriterTab,
    updateSheetTab,
    updateSlideTab,
    addRecentFile,
    showToast,
  ]);

  const handleSaveWriterAs = useCallback(
    async (preferredFormat?: DocumentFormat) => {
      if (!activeWriterTab) return;
      try {
        const res = await saveDocumentAs(activeWriterTab, preferredFormat);
        if (!res) return;
        updateWriterTab(activeWriterTab.id, {
          markSaved: {
            filePath: res.filePath,
            format: res.format,
            title: res.title,
          },
        });
        if (isTauriApp()) {
          addRecentFile({
            path: res.filePath,
            name: res.title,
            kind: "writer",
            format: res.format,
          });
        }
        showToast(`Exported ${res.title}.${res.format}`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to export document."
        );
      }
    },
    [activeWriterTab, updateWriterTab, addRecentFile, showToast]
  );

  const handleSaveSheetAs = useCallback(
    async (preferredFormat?: SheetFileFormat) => {
      if (!activeTab || activeTab.kind !== "sheets") return;
      try {
        const res = await saveSheetToDisk(activeTab, preferredFormat);
        if (!res) return;
        updateSheetTab(activeTab.id, {
          markSaved: {
            filePath: res.filePath,
            format: res.format,
            title: res.title,
          },
        });
        if (isTauriApp()) {
          addRecentFile({
            path: res.filePath,
            name: res.title,
            kind: "sheets",
            format: res.format,
          });
        }
        showToast(`Exported ${res.title}.${res.format}`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to export spreadsheet."
        );
      }
    },
    [activeTab, updateSheetTab, addRecentFile, showToast]
  );

  const handleSaveSlideAs = useCallback(
    async (preferredFormat?: SlideFileFormat) => {
      if (!activeTab || activeTab.kind !== "slides") return;
      try {
        const res = await saveSlideToDisk(activeTab, preferredFormat);
        if (!res) return;
        updateSlideTab(activeTab.id, {
          markSaved: {
            filePath: res.filePath,
            format: res.format,
            title: res.title,
          },
        });
        if (isTauriApp()) {
          addRecentFile({
            path: res.filePath,
            name: res.title,
            kind: "slides",
            format: res.format,
          });
        }
        showToast(`Exported ${res.title}.${res.format}`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to export presentation."
        );
      }
    },
    [activeTab, updateSlideTab, addRecentFile, showToast]
  );

  const handleSaveAsActive = useCallback(async () => {
    if (!activeTab || activeView !== "workspace") return;
    if (activeTab.kind === "writer") {
      await handleSaveWriterAs();
    } else if (activeTab.kind === "sheets") {
      await handleSaveSheetAs();
    } else {
      await handleSaveSlideAs();
    }
  }, [
    activeTab,
    activeView,
    handleSaveWriterAs,
    handleSaveSheetAs,
    handleSaveSlideAs,
  ]);

  const handleInsertImage = useCallback(async () => {
    if (!editor) return;
    try {
      const dataUrl = await insertImageFromDisk();
      if (!dataUrl) return;
      editor.chain().focus().setImage({ src: dataUrl }).run();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to insert image.");
    }
  }, [editor, showToast]);

  const handleSelectWriterTemplate = useCallback(
    (template: DocumentTemplate) => {
      openWriterTab({
        title: template.name,
        contentHtml: template.contentHtml,
        pageSettings: template.pageSettings
          ? {
              size: template.pageSettings.size ?? "a4",
              orientation: template.pageSettings.orientation ?? "portrait",
              margins: {
                top: template.pageSettings.margins?.top ?? 25.4,
                right: template.pageSettings.margins?.right ?? 25.4,
                bottom: template.pageSettings.margins?.bottom ?? 25.4,
                left: template.pageSettings.margins?.left ?? 25.4,
              },
              lineSpacing: template.pageSettings.lineSpacing ?? 1.5,
              showPageNumbers: template.pageSettings.showPageNumbers ?? true,
              headerText: template.pageSettings.headerText ?? "",
              footerText: template.pageSettings.footerText ?? "",
              columns: template.pageSettings.columns ?? 1,
            }
          : undefined,
        isDirty: true,
      });
      setLeftSidebar("none");
    },
    [openWriterTab, setLeftSidebar]
  );

  const handleSelectSheetTemplate = useCallback(
    (name: string, workbook: SpreadsheetWorkbook) => {
      openSheetTab({
        title: name,
        workbook,
        isDirty: true,
      });
    },
    [openSheetTab]
  );

  const handleSelectSlideTemplate = useCallback(
    (name: string, deck: PresentationDeck) => {
      openSlideTab({
        title: name,
        deck,
        isDirty: true,
      });
    },
    [openSlideTab]
  );

  const handleCheckUpdates = useCallback(() => {
    setShowAboutModal(true);
    void checkForUpdates(false);
  }, [setShowAboutModal, checkForUpdates]);

  // Keep latest handlers in a ref for global keyboard & Tauri menu listeners
  const actionsRef = useRef({
    handleNewWriter,
    handleNewSheet,
    handleNewSlide,
    handleOpenAnyFile,
    handleSaveActive,
    handleSaveAsActive,
    handleSaveWriterAs,
    handleCheckUpdates,
    goHome: () => setActiveView("dashboard"),
    closeActiveTab: () => {
      if (activeTab && activeView === "workspace") {
        closeTab(activeTab.id);
      }
    },
    toggleFindReplace: () => {
      if (activeWriterTab) toggleRightSidebar("find-replace");
    },
    toggleOutline: () => {
      if (activeWriterTab) toggleLeftSidebar("outline");
    },
    toggleFocus: () => {
      if (activeWriterTab) {
        setToolbarMode(toolbarMode === "focus" ? "ribbon" : "focus");
      }
    },
    exitFocus: () => {
      if (toolbarMode === "focus") setToolbarMode("ribbon");
    },
    openAbout: () => setShowAboutModal(true),
  });

  actionsRef.current = {
    handleNewWriter,
    handleNewSheet,
    handleNewSlide,
    handleOpenAnyFile,
    handleSaveActive,
    handleSaveAsActive,
    handleSaveWriterAs,
    handleCheckUpdates,
    goHome: () => setActiveView("dashboard"),
    closeActiveTab: () => {
      if (activeTab && activeView === "workspace") {
        closeTab(activeTab.id);
      }
    },
    toggleFindReplace: () => {
      if (activeWriterTab) toggleRightSidebar("find-replace");
    },
    toggleOutline: () => {
      if (activeWriterTab) toggleLeftSidebar("outline");
    },
    toggleFocus: () => {
      if (activeWriterTab) {
        setToolbarMode(toolbarMode === "focus" ? "ribbon" : "focus");
      }
    },
    exitFocus: () => {
      if (toolbarMode === "focus") setToolbarMode("ribbon");
    },
    openAbout: () => setShowAboutModal(true),
  };

  // Cross-platform keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        actionsRef.current.exitFocus();
        return;
      }

      const mod = event.metaKey || event.ctrlKey;
      if (!mod) return;

      const key = event.key.toLowerCase();
      if (key === "s" && event.shiftKey) {
        event.preventDefault();
        void actionsRef.current.handleSaveAsActive();
      } else if (key === "s") {
        event.preventDefault();
        void actionsRef.current.handleSaveActive();
      } else if (key === "o") {
        event.preventDefault();
        void actionsRef.current.handleOpenAnyFile();
      } else if (key === "n") {
        event.preventDefault();
        actionsRef.current.handleNewWriter();
      } else if (key === "p") {
        event.preventDefault();
        printOrExportPdf();
      } else if (key === "f" || key === "h") {
        if (useOfficeStore.getState().activeView === "workspace") {
          const cur = useOfficeStore
            .getState()
            .tabs.find((t) => t.id === useOfficeStore.getState().activeTabId);
          if (cur?.kind === "writer") {
            event.preventDefault();
            actionsRef.current.toggleFindReplace();
          }
        }
      } else if (key === "w") {
        event.preventDefault();
        actionsRef.current.closeActiveTab();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Tauri native menu action listener
  useEffect(() => {
    if (!isTauriApp()) return;
    let unlisten: (() => void) | undefined;

    void listen<string>("native-menu-action", (event) => {
      const action = event.payload;
      switch (action) {
        case "file:new":
        case "new_document":
          actionsRef.current.handleNewWriter();
          break;
        case "file:new-sheet":
          actionsRef.current.handleNewSheet();
          break;
        case "file:new-slide":
          actionsRef.current.handleNewSlide();
          break;
        case "file:open":
        case "open_document":
          void actionsRef.current.handleOpenAnyFile();
          break;
        case "file:save":
        case "save_document":
          void actionsRef.current.handleSaveActive();
          break;
        case "file:save-as":
        case "save_document_as":
          void actionsRef.current.handleSaveAsActive();
          break;
        case "file:export-docx":
        case "export_docx":
          void actionsRef.current.handleSaveWriterAs("docx");
          break;
        case "file:export-md":
        case "export_markdown":
          void actionsRef.current.handleSaveWriterAs("md");
          break;
        case "file:export-html":
        case "export_html":
          void actionsRef.current.handleSaveWriterAs("html");
          break;
        case "file:print":
        case "print_document":
          printOrExportPdf();
          break;
        case "edit:find-replace":
        case "find_replace":
          actionsRef.current.toggleFindReplace();
          break;
        case "view:home":
          actionsRef.current.goHome();
          break;
        case "view:focus":
        case "toggle_focus_mode":
          actionsRef.current.toggleFocus();
          break;
        case "view:outline":
        case "toggle_outline":
          actionsRef.current.toggleOutline();
          break;
        case "help:check-updates":
        case "check_updates":
          actionsRef.current.handleCheckUpdates();
          break;
        case "help:about":
        case "about_app":
          actionsRef.current.openAbout();
          break;
      }
    }).then((fn) => {
      unlisten = fn;
    });

    return () => {
      unlisten?.();
    };
  }, []);

  // Auto-save timer (Tauri desktop only, when active tab already has a disk path)
  useEffect(() => {
    if (
      !isTauriApp() ||
      !autoSaveEnabled ||
      activeView !== "workspace" ||
      !activeTab ||
      !activeTab.filePath ||
      !activeTab.isDirty
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (activeTab.kind === "writer") {
        void saveDocument(activeTab)
          .then((res) => {
            if (res) {
              updateWriterTab(activeTab.id, {
                markSaved: {
                  filePath: res.filePath,
                  format: res.format,
                  title: res.title,
                },
              });
            }
          })
          .catch(() => {});
      } else if (activeTab.kind === "sheets") {
        void saveSheetToDisk(activeTab)
          .then((res) => {
            if (res) {
              updateSheetTab(activeTab.id, {
                markSaved: {
                  filePath: res.filePath,
                  format: res.format,
                  title: res.title,
                },
              });
            }
          })
          .catch(() => {});
      } else if (activeTab.kind === "slides") {
        void saveSlideToDisk(activeTab)
          .then((res) => {
            if (res) {
              updateSlideTab(activeTab.id, {
                markSaved: {
                  filePath: res.filePath,
                  format: res.format,
                  title: res.title,
                },
              });
            }
          })
          .catch(() => {});
      }
    }, 15000);

    return () => window.clearTimeout(timer);
  }, [
    autoSaveEnabled,
    activeView,
    activeTab,
    updateWriterTab,
    updateSheetTab,
    updateSlideTab,
  ]);

  const stats = useMemo(
    () => computeDocumentStats(editor),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editor, activeWriterTab?.contentHtml]
  );

  const resolvedTheme = useResolvedTheme(theme);
  const isFocusMode = activeWriterTab !== null && toolbarMode === "focus";
  const hasUpdateAvailable =
    updateStatus === "available" || updateStatus === "ready";

  return (
    <TooltipProvider>
      <div
        data-theme={resolvedTheme}
        className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]"
      >
        {/* Global Office Tab Bar (hidden in Writer Focus Mode) */}
        {!isFocusMode ? (
          <OfficeTabBar
            activeView={activeView}
            tabs={tabs}
            activeTabId={activeTabId}
            theme={theme}
            hasUpdateAvailable={hasUpdateAvailable}
            onGoHome={() => setActiveView("dashboard")}
            onSelectTab={setActiveTab}
            onCloseTab={closeTab}
            onNewWriter={handleNewWriter}
            onNewSheet={handleNewSheet}
            onNewSlide={handleNewSlide}
            onOpenFile={() => void handleOpenAnyFile()}
            onSetTheme={setTheme}
            onOpenAbout={() => setShowAboutModal(true)}
            onCheckUpdates={handleCheckUpdates}
          />
        ) : null}

        {/* Non-blocking Auto-Update Banner */}
        <div className="no-print">
          <UpdateBanner />
        </div>

        {/* Dynamic View: Home Dashboard | Writer | Sheets | Slides */}
        {activeView === "dashboard" || !activeTab ? (
          <HomeDashboard
            theme={theme}
            recentFiles={recentFiles}
            hasUpdateAvailable={hasUpdateAvailable}
            onSetTheme={setTheme}
            onNewWriter={handleNewWriter}
            onNewSheet={handleNewSheet}
            onNewSlide={handleNewSlide}
            onOpenFile={() => void handleOpenAnyFile()}
            onOpenRecent={handleOpenRecentItem}
            onTogglePinRecent={togglePinRecentFile}
            onRemoveRecent={removeRecentFile}
            onSelectWriterTemplate={handleSelectWriterTemplate}
            onSelectSheetTemplate={handleSelectSheetTemplate}
            onSelectSlideTemplate={handleSelectSlideTemplate}
            onOpenAbout={() => setShowAboutModal(true)}
            onCheckUpdates={handleCheckUpdates}
          />
        ) : activeTab.kind === "writer" ? (
          <Suspense fallback={<WorkspaceFallback />}>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {/* Writer Top Bar (hidden in Focus Mode) */}
            {!isFocusMode ? (
              <TopBar
                editor={editor}
                activeTab={activeTab}
                theme={theme}
                toolbarMode={toolbarMode}
                leftSidebar={leftSidebar}
                rightSidebar={rightSidebar}
                recentFiles={writerRecentFiles}
                hasUpdateAvailable={hasUpdateAvailable}
                onUpdateTitle={(title) =>
                  updateWriterTab(activeTab.id, { title })
                }
                onNewDocument={handleNewWriter}
                onOpenDocument={() => void handleOpenAnyFile()}
                onOpenRecent={(path) => void handleOpenRecentPath(path)}
                onSave={() => void handleSaveActive()}
                onSaveAs={(format) => void handleSaveWriterAs(format)}
                onPrint={printOrExportPdf}
                onSetTheme={setTheme}
                onSetToolbarMode={setToolbarMode}
                onToggleLeftSidebar={toggleLeftSidebar}
                onToggleRightSidebar={toggleRightSidebar}
                onOpenAbout={() => setShowAboutModal(true)}
                onCheckUpdates={handleCheckUpdates}
              />
            ) : null}

            {/* Ribbon / Compact Toolbar */}
            <EditorToolbar
              editor={editor}
              activeTab={activeTab}
              toolbarMode={toolbarMode}
              theme={theme}
              pagelessMode={pagelessMode}
              showRuler={showRuler}
              leftSidebar={leftSidebar}
              rightSidebar={rightSidebar}
              formatPainterActive={formatPainterMarks !== null}
              onToggleFormatPainter={setFormatPainterMarks}
              onInsertImage={() => void handleInsertImage()}
              onUpdatePageSettings={(patch) =>
                updateWriterTab(activeTab.id, { pageSettings: patch })
              }
              onSetPagelessMode={setPagelessMode}
              onSetZoom={(zoom) => updateWriterTab(activeTab.id, { zoom })}
              onToggleRuler={toggleRuler}
              onToggleLeftSidebar={toggleLeftSidebar}
              onToggleRightSidebar={toggleRightSidebar}
              onSetTheme={setTheme}
              onSetToolbarMode={setToolbarMode}
            />

            {/* Focus Mode Floating Exit Pill */}
            {isFocusMode ? (
              <button
                type="button"
                onClick={() => setToolbarMode("ribbon")}
                className="no-print fixed top-4 right-4 z-40 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--shadow-popover)] backdrop-blur-md transition-colors hover:text-[var(--text-primary)]"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit Focus (Esc)</span>
              </button>
            ) : null}

            {/* Main Writer Workspace Body */}
            <main className="relative flex min-h-0 flex-1 overflow-hidden">
              {/* Left Sidebar */}
              {!isFocusMode && leftSidebar !== "none" ? (
                <aside className="no-print hidden h-full w-64 shrink-0 overflow-hidden border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] md:flex md:flex-col">
                  {leftSidebar === "outline" ? (
                    <OutlinePanel
                      editor={editor}
                      onClose={() => setLeftSidebar("none")}
                    />
                  ) : (
                    <TemplatesPanel
                      onSelectTemplate={handleSelectWriterTemplate}
                      onClose={() => setLeftSidebar("none")}
                    />
                  )}
                </aside>
              ) : null}

              {/* Editor Canvas (keyed by tab.id so tab switching resets editor cleanly) */}
              <EditorCanvas
                key={activeTab.id}
                tab={activeTab}
                pagelessMode={pagelessMode}
                showRuler={showRuler}
                formatPainterMarks={formatPainterMarks}
                onClearFormatPainter={() => setFormatPainterMarks(null)}
                onContentChange={(contentHtml, contentJson) =>
                  updateWriterTab(activeTab.id, { contentHtml, contentJson })
                }
                onUpdatePageSettings={(patch) =>
                  updateWriterTab(activeTab.id, { pageSettings: patch })
                }
                onEditorReady={setEditor}
                onInsertImage={() => void handleInsertImage()}
                onOpenComments={() => setRightSidebar("comments")}
              />

              {/* Right Sidebar */}
              {!isFocusMode && rightSidebar !== "none" ? (
                <aside className="no-print flex h-full w-80 shrink-0 flex-col overflow-hidden border-l border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  {rightSidebar === "comments" ? (
                    <CommentsPanel
                      editor={editor}
                      tab={activeTab}
                      onClose={() => setRightSidebar("none")}
                    />
                  ) : rightSidebar === "history" ? (
                    <HistoryPanel
                      editor={editor}
                      tab={activeTab}
                      onClose={() => setRightSidebar("none")}
                    />
                  ) : (
                    <FindReplacePanel
                      editor={editor}
                      onClose={() => setRightSidebar("none")}
                    />
                  )}
                </aside>
              ) : null}
            </main>

            {/* Bottom Writer Status Bar */}
            <StatusBar
              stats={stats}
              activeTab={activeTab}
              pagelessMode={pagelessMode}
              autoSaveEnabled={autoSaveEnabled}
              onOpenStats={() => setShowStatsModal(true)}
              onTogglePageless={() => setPagelessMode(!pagelessMode)}
              onSetZoom={(zoom) => updateWriterTab(activeTab.id, { zoom })}
            />

            {/* Writer Stats Modal */}
            {showStatsModal ? (
              <DocumentStatsModal
                open={showStatsModal}
                onClose={() => setShowStatsModal(false)}
                stats={stats}
                tab={activeTab}
              />
            ) : null}
            </div>
          </Suspense>
        ) : activeTab.kind === "sheets" ? (
          <Suspense fallback={<WorkspaceFallback />}>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <SheetsWorkspace
                key={activeTab.id}
                tab={activeTab}
                onUpdateWorkbook={(workbook) =>
                  updateSheetTab(activeTab.id, { workbook })
                }
                onUpdateTitle={(title) => updateSheetTab(activeTab.id, { title })}
                onSave={() => void handleSaveActive()}
                onSaveAs={(format) => void handleSaveSheetAs(format)}
                onOpenFile={() => void handleOpenAnyFile()}
              />
            </div>
          </Suspense>
        ) : (
          <Suspense fallback={<WorkspaceFallback />}>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <SlidesWorkspace
                key={activeTab.id}
                tab={activeTab}
                onUpdateDeck={(deck) => updateSlideTab(activeTab.id, { deck })}
                onUpdateTitle={(title) => updateSlideTab(activeTab.id, { title })}
                onSave={() => void handleSaveActive()}
                onSaveAs={(format) => void handleSaveSlideAs(format)}
                onOpenFile={() => void handleOpenAnyFile()}
              />
            </div>
          </Suspense>
        )}

        {/* Global About & Updates Modal */}
        {showAboutModal ? (
          <Suspense fallback={null}>
            <AboutModal
              open={showAboutModal}
              onClose={() => setShowAboutModal(false)}
            />
          </Suspense>
        ) : null}

        {/* Subtle Floating Toast */}
        {toastMessage ? (
          <div className="no-print fixed right-4 bottom-11 z-50 rounded-xl border border-[var(--border-subtle)] bg-[var(--text-primary)] px-3.5 py-2 text-xs font-medium text-[var(--bg-app)] shadow-[var(--shadow-popover)]">
            {toastMessage}
          </div>
        ) : null}
      </div>
    </TooltipProvider>
  );
}

export default App;
