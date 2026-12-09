import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_PAGE_SETTINGS,
  type DocumentComment,
  type DocumentFormat,
  type DocumentSnapshot,
  type DocumentTab,
  type EditorTheme,
  type PageSettings,
  type RecentFile,
  type ToolbarMode,
} from "@/types/document";

export type LeftSidebarPanel = "none" | "outline" | "templates";
export type RightSidebarPanel = "none" | "comments" | "history" | "find-replace";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const WELCOME_HTML = `<h1>Welcome to Cekcok Office Writer</h1>
<p>A lightweight, modern minimalist word processor crafted for speed, clarity, and seamless <strong>.docx</strong>, <strong>Markdown</strong>, and <strong>PDF</strong> workflows on macOS and Windows.</p>
<h2>Quick Start</h2>
<ul>
  <li><p>Type <code>/</code> anywhere to open the <strong>Slash Command Menu</strong> (headings, tables, checklists, callouts, page breaks).</p></li>
  <li><p>Select any text to use the floating <strong>Bubble Menu</strong> or add inline <strong>Comments</strong>.</p></li>
  <li><p>Switch between <strong>Compact</strong> (Google Docs style), <strong>Ribbon</strong> (MS Word style), and <strong>Focus</strong> modes from the top bar.</p></li>
  <li><p>Toggle between <strong>Page Layout</strong> (A4/Letter/Legal) and <strong>Pageless</strong> canvas anytime.</p></li>
</ul>
<blockquote><p>Tip: Press <strong>⌘/Ctrl + S</strong> to save, <strong>⌘/Ctrl + F</strong> for Find &amp; Replace, or open <strong>Templates</strong> from the left sidebar to start from a polished layout.</p></blockquote>`;

export function createNewDocumentTab(
  partial?: Partial<DocumentTab>
): DocumentTab {
  const now = new Date().toISOString();
  return {
    id: partial?.id ?? createId(),
    title: partial?.title ?? "Untitled Document",
    filePath: partial?.filePath ?? null,
    format: partial?.format ?? "ckdoc",
    contentHtml: partial?.contentHtml ?? "<p></p>",
    contentJson: partial?.contentJson,
    isDirty: partial?.isDirty ?? false,
    lastSavedAt: partial?.lastSavedAt ?? null,
    createdAt: partial?.createdAt ?? now,
    updatedAt: partial?.updatedAt ?? now,
    pageSettings: {
      ...DEFAULT_PAGE_SETTINGS,
      ...partial?.pageSettings,
      margins: {
        ...DEFAULT_PAGE_SETTINGS.margins,
        ...partial?.pageSettings?.margins,
      },
    },
    comments: partial?.comments ?? [],
    snapshots: partial?.snapshots ?? [],
    zoom: partial?.zoom ?? 100,
  };
}

interface WorkspaceState {
  tabs: DocumentTab[];
  activeTabId: string;
  theme: EditorTheme;
  toolbarMode: ToolbarMode;
  pagelessMode: boolean;
  leftSidebar: LeftSidebarPanel;
  rightSidebar: RightSidebarPanel;
  showRuler: boolean;
  showStatsModal: boolean;
  showAboutModal: boolean;
  autoSaveEnabled: boolean;
  recentFiles: RecentFile[];

  // Tab actions
  createTab: (partial?: Partial<DocumentTab>) => string;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;
  updateTabContent: (
    tabId: string,
    contentHtml: string,
    contentJson?: Record<string, unknown>
  ) => void;
  updateTabTitle: (tabId: string, title: string) => void;
  updateTabPageSettings: (
    tabId: string,
    patch: Partial<PageSettings>
  ) => void;
  setTabZoom: (tabId: string, zoom: number) => void;
  markTabSaved: (
    tabId: string,
    filePath: string,
    format: DocumentFormat,
    title?: string
  ) => void;

  // Comments
  addComment: (
    tabId: string,
    payload: { author: string; content: string; quotedText: string }
  ) => void;
  toggleResolveComment: (tabId: string, commentId: string) => void;
  deleteComment: (tabId: string, commentId: string) => void;
  replyToComment: (
    tabId: string,
    commentId: string,
    payload: { author: string; content: string }
  ) => void;

  // Snapshots / Version History
  createSnapshot: (
    tabId: string,
    label: string,
    wordCount: number,
    isAuto?: boolean
  ) => void;
  restoreSnapshot: (tabId: string, snapshotId: string) => string | null;
  deleteSnapshot: (tabId: string, snapshotId: string) => void;

  // Recent files
  addRecentFile: (file: Omit<RecentFile, "lastOpenedAt">) => void;
  togglePinRecentFile: (path: string) => void;
  removeRecentFile: (path: string) => void;

  // UI preferences
  setTheme: (theme: EditorTheme) => void;
  setToolbarMode: (mode: ToolbarMode) => void;
  setPagelessMode: (pageless: boolean) => void;
  setLeftSidebar: (panel: LeftSidebarPanel) => void;
  setRightSidebar: (panel: RightSidebarPanel) => void;
  toggleLeftSidebar: (panel: Exclude<LeftSidebarPanel, "none">) => void;
  toggleRightSidebar: (panel: Exclude<RightSidebarPanel, "none">) => void;
  toggleRuler: () => void;
  setShowStatsModal: (open: boolean) => void;
  setShowAboutModal: (open: boolean) => void;
  setAutoSaveEnabled: (enabled: boolean) => void;
}

const initialTab = createNewDocumentTab({
  title: "Welcome to Cekcok Office Writer",
  contentHtml: WELCOME_HTML,
  isDirty: false,
});

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      tabs: [initialTab],
      activeTabId: initialTab.id,
      theme: "light",
      toolbarMode: "ribbon",
      pagelessMode: false,
      leftSidebar: "outline",
      rightSidebar: "none",
      showRuler: true,
      showStatsModal: false,
      showAboutModal: false,
      autoSaveEnabled: true,
      recentFiles: [],

      createTab: (partial) => {
        const next = createNewDocumentTab(partial);
        set((state) => ({
          tabs: [...state.tabs, next],
          activeTabId: next.id,
        }));
        return next.id;
      },

      closeTab: (tabId) => {
        set((state) => {
          const remaining = state.tabs.filter((t) => t.id !== tabId);
          if (remaining.length === 0) {
            const fresh = createNewDocumentTab();
            return { tabs: [fresh], activeTabId: fresh.id };
          }
          const nextActive =
            state.activeTabId === tabId
              ? remaining[remaining.length - 1].id
              : state.activeTabId;
          return { tabs: remaining, activeTabId: nextActive };
        });
      },

      setActiveTab: (tabId) => set({ activeTabId: tabId }),

      updateTabContent: (tabId, contentHtml, contentJson) => {
        const now = new Date().toISOString();
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  contentHtml,
                  contentJson: contentJson ?? tab.contentJson,
                  isDirty: true,
                  updatedAt: now,
                }
              : tab
          ),
        }));
      },

      updateTabTitle: (tabId, title) => {
        const clean = title.trim() || "Untitled Document";
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  title: clean,
                  isDirty: true,
                  updatedAt: new Date().toISOString(),
                }
              : tab
          ),
        }));
      },

      updateTabPageSettings: (tabId, patch) => {
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  pageSettings: {
                    ...tab.pageSettings,
                    ...patch,
                    margins: {
                      ...tab.pageSettings.margins,
                      ...patch.margins,
                    },
                  },
                  isDirty: true,
                  updatedAt: new Date().toISOString(),
                }
              : tab
          ),
        }));
      },

      setTabZoom: (tabId, zoom) => {
        const clamped = Math.min(200, Math.max(50, Math.round(zoom)));
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId ? { ...tab, zoom: clamped } : tab
          ),
        }));
      },

      markTabSaved: (tabId, filePath, format, title) => {
        const now = new Date().toISOString();
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  filePath,
                  format,
                  title: title ?? tab.title,
                  isDirty: false,
                  lastSavedAt: now,
                  updatedAt: now,
                }
              : tab
          ),
        }));
      },

      addComment: (tabId, payload) => {
        const comment: DocumentComment = {
          id: createId(),
          author: payload.author || "You",
          content: payload.content,
          quotedText: payload.quotedText,
          createdAt: new Date().toISOString(),
          resolved: false,
          replies: [],
        };
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  comments: [comment, ...tab.comments],
                  isDirty: true,
                }
              : tab
          ),
        }));
      },

      toggleResolveComment: (tabId, commentId) => {
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  comments: tab.comments.map((c) =>
                    c.id === commentId ? { ...c, resolved: !c.resolved } : c
                  ),
                  isDirty: true,
                }
              : tab
          ),
        }));
      },

      deleteComment: (tabId, commentId) => {
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  comments: tab.comments.filter((c) => c.id !== commentId),
                  isDirty: true,
                }
              : tab
          ),
        }));
      },

      replyToComment: (tabId, commentId, payload) => {
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  comments: tab.comments.map((c) =>
                    c.id === commentId
                      ? {
                          ...c,
                          replies: [
                            ...c.replies,
                            {
                              id: createId(),
                              author: payload.author || "You",
                              content: payload.content,
                              createdAt: new Date().toISOString(),
                            },
                          ],
                        }
                      : c
                  ),
                  isDirty: true,
                }
              : tab
          ),
        }));
      },

      createSnapshot: (tabId, label, wordCount, isAuto = false) => {
        const target = get().tabs.find((t) => t.id === tabId);
        if (!target) return;
        const snapshot: DocumentSnapshot = {
          id: createId(),
          label: label.trim() || (isAuto ? "Auto Snapshot" : "Saved Version"),
          contentHtml: target.contentHtml,
          contentJson: target.contentJson,
          wordCount,
          createdAt: new Date().toISOString(),
          isAuto,
        };
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  snapshots: [snapshot, ...tab.snapshots].slice(0, 50),
                  isDirty: true,
                }
              : tab
          ),
        }));
      },

      restoreSnapshot: (tabId, snapshotId) => {
        const target = get().tabs.find((t) => t.id === tabId);
        const snap = target?.snapshots.find((s) => s.id === snapshotId);
        if (!target || !snap) return null;
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  contentHtml: snap.contentHtml,
                  contentJson: snap.contentJson,
                  isDirty: true,
                  updatedAt: new Date().toISOString(),
                }
              : tab
          ),
        }));
        return snap.contentHtml;
      },

      deleteSnapshot: (tabId, snapshotId) => {
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  snapshots: tab.snapshots.filter((s) => s.id !== snapshotId),
                  isDirty: true,
                }
              : tab
          ),
        }));
      },

      addRecentFile: (file) => {
        const now = new Date().toISOString();
        set((state) => {
          const existing = state.recentFiles.find((r) => r.path === file.path);
          const filtered = state.recentFiles.filter((r) => r.path !== file.path);
          const next: RecentFile = {
            ...file,
            pinned: existing?.pinned ?? file.pinned ?? false,
            lastOpenedAt: now,
          };
          return {
            recentFiles: [next, ...filtered].slice(0, 20),
          };
        });
      },

      togglePinRecentFile: (path) => {
        set((state) => ({
          recentFiles: state.recentFiles.map((r) =>
            r.path === path ? { ...r, pinned: !r.pinned } : r
          ),
        }));
      },

      removeRecentFile: (path) => {
        set((state) => ({
          recentFiles: state.recentFiles.filter((r) => r.path !== path),
        }));
      },

      setTheme: (theme) => set({ theme }),
      setToolbarMode: (toolbarMode) => set({ toolbarMode }),
      setPagelessMode: (pagelessMode) => set({ pagelessMode }),
      setLeftSidebar: (leftSidebar) => set({ leftSidebar }),
      setRightSidebar: (rightSidebar) => set({ rightSidebar }),
      toggleLeftSidebar: (panel) =>
        set((state) => ({
          leftSidebar: state.leftSidebar === panel ? "none" : panel,
        })),
      toggleRightSidebar: (panel) =>
        set((state) => ({
          rightSidebar: state.rightSidebar === panel ? "none" : panel,
        })),
      toggleRuler: () => set((state) => ({ showRuler: !state.showRuler })),
      setShowStatsModal: (showStatsModal) => set({ showStatsModal }),
      setShowAboutModal: (showAboutModal) => set({ showAboutModal }),
      setAutoSaveEnabled: (autoSaveEnabled) => set({ autoSaveEnabled }),
    }),
    {
      name: "cekcok-office-writer-workspace-v1",
      partialize: (state) => ({
        theme: state.theme,
        toolbarMode: state.toolbarMode,
        pagelessMode: state.pagelessMode,
        showRuler: state.showRuler,
        autoSaveEnabled: state.autoSaveEnabled,
        recentFiles: state.recentFiles,
      }),
    }
  )
);
