import { listen } from "@tauri-apps/api/event";
import type { Editor } from "@tiptap/react";
import { Minimize2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TooltipProvider } from "@/components/ui";
import { CommentsPanel } from "@/features/comments";
import {
  DocumentStatsModal,
  EditorCanvas,
  EditorToolbar,
  StatusBar,
  TabBar,
  TopBar,
  computeDocumentStats,
  type FormatPainterMarks,
} from "@/features/editor";
import {
  insertImageFromDisk,
  openDocumentFromDisk,
  openRecentDocument,
  printOrExportPdf,
  saveDocument,
  saveDocumentAs,
} from "@/features/files";
import { FindReplacePanel } from "@/features/find-replace";
import { HistoryPanel } from "@/features/history";
import { OutlinePanel } from "@/features/outline";
import { TemplatesPanel } from "@/features/templates";
import {
  AboutModal,
  UpdateBanner,
  useUpdaterStore,
} from "@/features/updater";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import type { DocumentFormat, DocumentTemplate } from "@/types/document";

function isTauriApp(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function App() {
  const tabs = useWorkspaceStore((s) => s.tabs);
  const activeTabId = useWorkspaceStore((s) => s.activeTabId);
  const theme = useWorkspaceStore((s) => s.theme);
  const toolbarMode = useWorkspaceStore((s) => s.toolbarMode);
  const pagelessMode = useWorkspaceStore((s) => s.pagelessMode);
  const leftSidebar = useWorkspaceStore((s) => s.leftSidebar);
  const rightSidebar = useWorkspaceStore((s) => s.rightSidebar);
  const showRuler = useWorkspaceStore((s) => s.showRuler);
  const showStatsModal = useWorkspaceStore((s) => s.showStatsModal);
  const showAboutModal = useWorkspaceStore((s) => s.showAboutModal);
  const autoSaveEnabled = useWorkspaceStore((s) => s.autoSaveEnabled);
  const recentFiles = useWorkspaceStore((s) => s.recentFiles);

  const createTab = useWorkspaceStore((s) => s.createTab);
  const closeTab = useWorkspaceStore((s) => s.closeTab);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab);
  const updateTabContent = useWorkspaceStore((s) => s.updateTabContent);
  const updateTabTitle = useWorkspaceStore((s) => s.updateTabTitle);
  const updateTabPageSettings = useWorkspaceStore(
    (s) => s.updateTabPageSettings
  );
  const setTabZoom = useWorkspaceStore((s) => s.setTabZoom);
  const markTabSaved = useWorkspaceStore((s) => s.markTabSaved);
  const addRecentFile = useWorkspaceStore((s) => s.addRecentFile);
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
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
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

  const handleNewDocument = useCallback(() => {
    createTab();
  }, [createTab]);

  const handleOpenDocument = useCallback(async () => {
    try {
      const opened = await openDocumentFromDisk();
      if (!opened) return;
      createTab({ ...opened, isDirty: false });
      if (opened.filePath && opened.title && opened.format) {
        addRecentFile({
          path: opened.filePath,
          name: opened.title,
          format: opened.format,
        });
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to open document."
      );
    }
  }, [createTab, addRecentFile, showToast]);

  const handleOpenRecent = useCallback(
    async (path: string) => {
      try {
        const existing = useWorkspaceStore
          .getState()
          .tabs.find((t) => t.filePath === path);
        if (existing) {
          setActiveTab(existing.id);
          return;
        }
        const opened = await openRecentDocument(path);
        if (!opened) return;
        createTab({ ...opened, isDirty: false });
        if (opened.filePath && opened.title && opened.format) {
          addRecentFile({
            path: opened.filePath,
            name: opened.title,
            format: opened.format,
          });
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Could not open recent file."
        );
      }
    },
    [createTab, setActiveTab, addRecentFile, showToast]
  );

  const handleSave = useCallback(async () => {
    if (!activeTab) return;
    try {
      const result = await saveDocument(activeTab);
      if (!result) return;
      markTabSaved(activeTab.id, result.filePath, result.format, result.title);
      if (isTauriApp()) {
        addRecentFile({
          path: result.filePath,
          name: result.title,
          format: result.format,
        });
      }
      showToast(`Saved ${result.title}.${result.format}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save document."
      );
    }
  }, [activeTab, markTabSaved, addRecentFile, showToast]);

  const handleSaveAs = useCallback(
    async (preferredFormat?: DocumentFormat) => {
      if (!activeTab) return;
      try {
        const result = await saveDocumentAs(activeTab, preferredFormat);
        if (!result) return;
        markTabSaved(
          activeTab.id,
          result.filePath,
          result.format,
          result.title
        );
        if (isTauriApp()) {
          addRecentFile({
            path: result.filePath,
            name: result.title,
            format: result.format,
          });
        }
        showToast(`Exported ${result.title}.${result.format}`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to export document."
        );
      }
    },
    [activeTab, markTabSaved, addRecentFile, showToast]
  );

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

  const handleSelectTemplate = useCallback(
    (template: DocumentTemplate) => {
      createTab({
        title: template.name,
        contentHtml: template.contentHtml,
        pageSettings: template.pageSettings
          ? {
              ...activeTab.pageSettings,
              ...template.pageSettings,
              margins: {
                ...activeTab.pageSettings.margins,
                ...template.pageSettings.margins,
              },
            }
          : undefined,
        isDirty: true,
      });
      setLeftSidebar("none");
    },
    [createTab, activeTab.pageSettings, setLeftSidebar]
  );

  const handleCheckUpdates = useCallback(() => {
    setShowAboutModal(true);
    void checkForUpdates(false);
  }, [setShowAboutModal, checkForUpdates]);

  // Keep latest handlers in a ref for global keyboard & Tauri menu listeners
  const actionsRef = useRef({
    handleNewDocument,
    handleOpenDocument,
    handleSave,
    handleSaveAs,
    handleCheckUpdates,
    closeActiveTab: () => closeTab(activeTab.id),
    toggleFindReplace: () => toggleRightSidebar("find-replace"),
    toggleOutline: () => toggleLeftSidebar("outline"),
    toggleFocus: () =>
      setToolbarMode(toolbarMode === "focus" ? "ribbon" : "focus"),
    exitFocus: () => {
      if (toolbarMode === "focus") setToolbarMode("ribbon");
    },
    openAbout: () => setShowAboutModal(true),
  });

  actionsRef.current = {
    handleNewDocument,
    handleOpenDocument,
    handleSave,
    handleSaveAs,
    handleCheckUpdates,
    closeActiveTab: () => closeTab(activeTab.id),
    toggleFindReplace: () => toggleRightSidebar("find-replace"),
    toggleOutline: () => toggleLeftSidebar("outline"),
    toggleFocus: () =>
      setToolbarMode(toolbarMode === "focus" ? "ribbon" : "focus"),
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
        void actionsRef.current.handleSaveAs();
      } else if (key === "s") {
        event.preventDefault();
        void actionsRef.current.handleSave();
      } else if (key === "o") {
        event.preventDefault();
        void actionsRef.current.handleOpenDocument();
      } else if (key === "n") {
        event.preventDefault();
        actionsRef.current.handleNewDocument();
      } else if (key === "p") {
        event.preventDefault();
        printOrExportPdf();
      } else if (key === "f" || key === "h") {
        event.preventDefault();
        actionsRef.current.toggleFindReplace();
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
          actionsRef.current.handleNewDocument();
          break;
        case "file:open":
          void actionsRef.current.handleOpenDocument();
          break;
        case "file:save":
          void actionsRef.current.handleSave();
          break;
        case "file:save-as":
          void actionsRef.current.handleSaveAs();
          break;
        case "file:export-docx":
          void actionsRef.current.handleSaveAs("docx");
          break;
        case "file:export-md":
          void actionsRef.current.handleSaveAs("md");
          break;
        case "file:export-html":
          void actionsRef.current.handleSaveAs("html");
          break;
        case "file:print":
          printOrExportPdf();
          break;
        case "edit:find-replace":
          actionsRef.current.toggleFindReplace();
          break;
        case "view:focus":
          actionsRef.current.toggleFocus();
          break;
        case "view:outline":
          actionsRef.current.toggleOutline();
          break;
        case "help:check-updates":
          actionsRef.current.handleCheckUpdates();
          break;
        case "help:about":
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

  // Auto-save timer (Tauri desktop only, when file already has a disk path)
  useEffect(() => {
    if (!isTauriApp() || !autoSaveEnabled || !activeTab.filePath || !activeTab.isDirty) {
      return;
    }

    const timer = window.setTimeout(() => {
      void saveDocument(activeTab)
        .then((res) => {
          if (res) {
            markTabSaved(activeTab.id, res.filePath, res.format, res.title);
          }
        })
        .catch(() => {
          // Silent auto-save failure; user still sees dirty indicator
        });
    }, 15000);

    return () => window.clearTimeout(timer);
  }, [autoSaveEnabled, activeTab, markTabSaved]);

  const stats = useMemo(
    () => computeDocumentStats(editor),
    // Recompute whenever activeTab.contentHtml or active editor changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editor, activeTab.contentHtml]
  );

  const isFocusMode = toolbarMode === "focus";
  const hasUpdateAvailable =
    updateStatus === "available" || updateStatus === "ready";

  return (
    <TooltipProvider>
      <div
        data-theme={theme}
        className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]"
      >
        {/* Top Bar (hidden in Focus Mode) */}
        {!isFocusMode ? (
          <TopBar
            editor={editor}
            activeTab={activeTab}
            theme={theme}
            toolbarMode={toolbarMode}
            leftSidebar={leftSidebar}
            rightSidebar={rightSidebar}
            recentFiles={recentFiles}
            hasUpdateAvailable={hasUpdateAvailable}
            onUpdateTitle={(title) => updateTabTitle(activeTab.id, title)}
            onNewDocument={handleNewDocument}
            onOpenDocument={() => void handleOpenDocument()}
            onOpenRecent={(path) => void handleOpenRecent(path)}
            onSave={() => void handleSave()}
            onSaveAs={(format) => void handleSaveAs(format)}
            onPrint={printOrExportPdf}
            onSetTheme={setTheme}
            onSetToolbarMode={setToolbarMode}
            onToggleLeftSidebar={toggleLeftSidebar}
            onToggleRightSidebar={toggleRightSidebar}
            onOpenAbout={() => setShowAboutModal(true)}
            onCheckUpdates={handleCheckUpdates}
          />
        ) : null}

        {/* Multi-Tab Strip (hidden in Focus Mode) */}
        {!isFocusMode ? (
          <TabBar
            tabs={tabs}
            activeTabId={activeTab.id}
            onSelectTab={setActiveTab}
            onCloseTab={closeTab}
            onCreateTab={handleNewDocument}
          />
        ) : null}

        {/* Non-blocking Auto-Update Banner */}
        <div className="no-print">
          <UpdateBanner />
        </div>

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
            updateTabPageSettings(activeTab.id, patch)
          }
          onSetPagelessMode={setPagelessMode}
          onSetZoom={(z) => setTabZoom(activeTab.id, z)}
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

        {/* Main Workspace Body */}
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
                  onSelectTemplate={handleSelectTemplate}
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
            onContentChange={(html, json) =>
              updateTabContent(activeTab.id, html, json)
            }
            onUpdatePageSettings={(patch) =>
              updateTabPageSettings(activeTab.id, patch)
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

        {/* Bottom Status Bar */}
        <StatusBar
          stats={stats}
          activeTab={activeTab}
          pagelessMode={pagelessMode}
          autoSaveEnabled={autoSaveEnabled}
          onOpenStats={() => setShowStatsModal(true)}
          onTogglePageless={() => setPagelessMode(!pagelessMode)}
          onSetZoom={(z) => setTabZoom(activeTab.id, z)}
        />

        {/* Modals */}
        <DocumentStatsModal
          open={showStatsModal}
          onClose={() => setShowStatsModal(false)}
          stats={stats}
          tab={activeTab}
        />

        <AboutModal
          open={showAboutModal}
          onClose={() => setShowAboutModal(false)}
        />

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
