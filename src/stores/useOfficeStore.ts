import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_PAGE_SETTINGS,
  type DocumentComment,
  type DocumentFormat,
  type DocumentSnapshot,
  type DocumentTab,
  type PageSettings,
} from "@/types/document";
import type {
  OfficeRecentFile,
  OfficeTab,
  PresentationDeck,
  SheetFileFormat,
  SheetTab,
  SlideFileFormat,
  SlideTab,
  SpreadsheetWorkbook,
  WriterTab,
} from "@/types/office";

export type OfficeView = "dashboard" | "workspace";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createFallbackWorkbook(): SpreadsheetWorkbook {
  const sheetId = createId();
  return {
    activeSheetId: sheetId,
    sheets: [
      {
        id: sheetId,
        name: "Sheet 1",
        rowCount: 50,
        colCount: 16,
        cells: {},
        colWidths: {},
        freezeHeader: true,
      },
    ],
  };
}

function createFallbackDeck(): PresentationDeck {
  const slideId = createId();
  return {
    activeSlideId: slideId,
    themeId: "minimal-light",
    transition: "fade",
    slides: [
      {
        id: slideId,
        title: "Title Slide",
        notes: "",
        elements: [
          {
            id: createId(),
            type: "text",
            x: 80,
            y: 170,
            width: 800,
            height: 90,
            zIndex: 1,
            content: "Untitled Presentation",
            fontSize: 44,
            fontWeight: "bold",
            textAlign: "center",
          },
          {
            id: createId(),
            type: "text",
            x: 160,
            y: 280,
            width: 640,
            height: 56,
            zIndex: 2,
            content: "Click to add subtitle",
            fontSize: 20,
            fontWeight: "normal",
            textAlign: "center",
          },
        ],
      },
    ],
  };
}

export function createWriterTab(partial?: Partial<DocumentTab>): WriterTab {
  const now = new Date().toISOString();
  return {
    kind: "writer",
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

export function createSheetTab(
  partial?: Partial<Omit<SheetTab, "kind">>
): SheetTab {
  const now = new Date().toISOString();
  return {
    kind: "sheets",
    id: partial?.id ?? createId(),
    title: partial?.title ?? "Untitled Spreadsheet",
    filePath: partial?.filePath ?? null,
    format: partial?.format ?? "cksheet",
    isDirty: partial?.isDirty ?? false,
    lastSavedAt: partial?.lastSavedAt ?? null,
    createdAt: partial?.createdAt ?? now,
    updatedAt: partial?.updatedAt ?? now,
    workbook: partial?.workbook ?? createFallbackWorkbook(),
  };
}

export function createSlideTab(
  partial?: Partial<Omit<SlideTab, "kind">>
): SlideTab {
  const now = new Date().toISOString();
  return {
    kind: "slides",
    id: partial?.id ?? createId(),
    title: partial?.title ?? "Untitled Presentation",
    filePath: partial?.filePath ?? null,
    format: partial?.format ?? "ckdeck",
    isDirty: partial?.isDirty ?? false,
    lastSavedAt: partial?.lastSavedAt ?? null,
    createdAt: partial?.createdAt ?? now,
    updatedAt: partial?.updatedAt ?? now,
    deck: partial?.deck ?? createFallbackDeck(),
  };
}

export interface WriterTabPatch {
  contentHtml?: string;
  contentJson?: Record<string, unknown>;
  title?: string;
  pageSettings?: Partial<PageSettings>;
  zoom?: number;
  comments?: DocumentComment[];
  snapshots?: DocumentSnapshot[];
  markDirty?: boolean;
  markSaved?: {
    filePath: string;
    format: DocumentFormat;
    title?: string;
  };
}

export interface SheetTabPatch {
  workbook?: SpreadsheetWorkbook;
  title?: string;
  markDirty?: boolean;
  markSaved?: {
    filePath: string;
    format: SheetFileFormat;
    title?: string;
  };
}

export interface SlideTabPatch {
  deck?: PresentationDeck;
  title?: string;
  markDirty?: boolean;
  markSaved?: {
    filePath: string;
    format: SlideFileFormat;
    title?: string;
  };
}

interface OfficeState {
  activeView: OfficeView;
  tabs: OfficeTab[];
  activeTabId: string | null;
  recentFiles: OfficeRecentFile[];

  // View & Tab lifecycle
  setActiveView: (view: OfficeView) => void;
  openWriterTab: (partial?: Partial<DocumentTab>) => string;
  openSheetTab: (partial?: Partial<Omit<SheetTab, "kind">>) => string;
  openSlideTab: (partial?: Partial<Omit<SlideTab, "kind">>) => string;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;

  // Updates
  updateWriterTab: (tabId: string, patch: WriterTabPatch) => void;
  updateSheetTab: (tabId: string, patch: SheetTabPatch) => void;
  updateSlideTab: (tabId: string, patch: SlideTabPatch) => void;

  // Writer comments & snapshots
  addWriterComment: (
    tabId: string,
    payload: { author: string; content: string; quotedText: string }
  ) => void;
  toggleResolveWriterComment: (tabId: string, commentId: string) => void;
  deleteWriterComment: (tabId: string, commentId: string) => void;
  replyToWriterComment: (
    tabId: string,
    commentId: string,
    payload: { author: string; content: string }
  ) => void;
  createWriterSnapshot: (
    tabId: string,
    label: string,
    wordCount: number,
    isAuto?: boolean
  ) => void;
  restoreWriterSnapshot: (tabId: string, snapshotId: string) => string | null;
  deleteWriterSnapshot: (tabId: string, snapshotId: string) => void;

  // Recent files
  addRecentFile: (file: Omit<OfficeRecentFile, "lastOpenedAt">) => void;
  togglePinRecentFile: (path: string) => void;
  removeRecentFile: (path: string) => void;
}

export const useOfficeStore = create<OfficeState>()(
  persist(
    (set, get) => ({
      activeView: "dashboard",
      tabs: [],
      activeTabId: null,
      recentFiles: [],

      setActiveView: (activeView) => set({ activeView }),

      openWriterTab: (partial) => {
        const next = createWriterTab(partial);
        set((state) => ({
          tabs: [...state.tabs, next],
          activeTabId: next.id,
          activeView: "workspace",
        }));
        return next.id;
      },

      openSheetTab: (partial) => {
        const next = createSheetTab(partial);
        set((state) => ({
          tabs: [...state.tabs, next],
          activeTabId: next.id,
          activeView: "workspace",
        }));
        return next.id;
      },

      openSlideTab: (partial) => {
        const next = createSlideTab(partial);
        set((state) => ({
          tabs: [...state.tabs, next],
          activeTabId: next.id,
          activeView: "workspace",
        }));
        return next.id;
      },

      closeTab: (tabId) => {
        set((state) => {
          const idx = state.tabs.findIndex((t) => t.id === tabId);
          const remaining = state.tabs.filter((t) => t.id !== tabId);
          if (remaining.length === 0) {
            return {
              tabs: [],
              activeTabId: null,
              activeView: "dashboard",
            };
          }
          const nextActive =
            state.activeTabId === tabId
              ? remaining[Math.min(idx, remaining.length - 1)].id
              : state.activeTabId;
          return {
            tabs: remaining,
            activeTabId: nextActive,
          };
        });
      },

      setActiveTab: (tabId) =>
        set({
          activeTabId: tabId,
          activeView: "workspace",
        }),

      updateWriterTab: (tabId, patch) => {
        const now = new Date().toISOString();
        set((state) => ({
          tabs: state.tabs.map((tab) => {
            if (tab.id !== tabId || tab.kind !== "writer") return tab;

            let next: WriterTab = { ...tab };
            let mutated = false;

            if (patch.contentHtml !== undefined) {
              next.contentHtml = patch.contentHtml;
              if (patch.contentJson !== undefined) {
                next.contentJson = patch.contentJson;
              }
              mutated = true;
            }
            if (patch.title !== undefined) {
              next.title = patch.title.trim() || "Untitled Document";
              mutated = true;
            }
            if (patch.pageSettings !== undefined) {
              next.pageSettings = {
                ...next.pageSettings,
                ...patch.pageSettings,
                margins: {
                  ...next.pageSettings.margins,
                  ...patch.pageSettings.margins,
                },
              };
              mutated = true;
            }
            if (patch.zoom !== undefined) {
              next.zoom = Math.min(200, Math.max(50, Math.round(patch.zoom)));
            }
            if (patch.comments !== undefined) {
              next.comments = patch.comments;
              mutated = true;
            }
            if (patch.snapshots !== undefined) {
              next.snapshots = patch.snapshots;
              mutated = true;
            }
            if (mutated && patch.markDirty !== false) {
              next.isDirty = true;
              next.updatedAt = now;
            }
            if (patch.markSaved) {
              next = {
                ...next,
                filePath: patch.markSaved.filePath,
                format: patch.markSaved.format,
                title: patch.markSaved.title ?? next.title,
                isDirty: false,
                lastSavedAt: now,
                updatedAt: now,
              };
            }
            return next;
          }),
        }));
      },

      updateSheetTab: (tabId, patch) => {
        const now = new Date().toISOString();
        set((state) => ({
          tabs: state.tabs.map((tab) => {
            if (tab.id !== tabId || tab.kind !== "sheets") return tab;

            let next: SheetTab = { ...tab };
            let mutated = false;

            if (patch.workbook !== undefined) {
              next.workbook = patch.workbook;
              mutated = true;
            }
            if (patch.title !== undefined) {
              next.title = patch.title.trim() || "Untitled Spreadsheet";
              mutated = true;
            }
            if (mutated && patch.markDirty !== false) {
              next.isDirty = true;
              next.updatedAt = now;
            }
            if (patch.markSaved) {
              next = {
                ...next,
                filePath: patch.markSaved.filePath,
                format: patch.markSaved.format,
                title: patch.markSaved.title ?? next.title,
                isDirty: false,
                lastSavedAt: now,
                updatedAt: now,
              };
            }
            return next;
          }),
        }));
      },

      updateSlideTab: (tabId, patch) => {
        const now = new Date().toISOString();
        set((state) => ({
          tabs: state.tabs.map((tab) => {
            if (tab.id !== tabId || tab.kind !== "slides") return tab;

            let next: SlideTab = { ...tab };
            let mutated = false;

            if (patch.deck !== undefined) {
              next.deck = patch.deck;
              mutated = true;
            }
            if (patch.title !== undefined) {
              next.title = patch.title.trim() || "Untitled Presentation";
              mutated = true;
            }
            if (mutated && patch.markDirty !== false) {
              next.isDirty = true;
              next.updatedAt = now;
            }
            if (patch.markSaved) {
              next = {
                ...next,
                filePath: patch.markSaved.filePath,
                format: patch.markSaved.format,
                title: patch.markSaved.title ?? next.title,
                isDirty: false,
                lastSavedAt: now,
                updatedAt: now,
              };
            }
            return next;
          }),
        }));
      },

      addWriterComment: (tabId, payload) => {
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
            tab.id === tabId && tab.kind === "writer"
              ? {
                  ...tab,
                  comments: [comment, ...tab.comments],
                  isDirty: true,
                }
              : tab
          ),
        }));
      },

      toggleResolveWriterComment: (tabId, commentId) => {
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId && tab.kind === "writer"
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

      deleteWriterComment: (tabId, commentId) => {
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId && tab.kind === "writer"
              ? {
                  ...tab,
                  comments: tab.comments.filter((c) => c.id !== commentId),
                  isDirty: true,
                }
              : tab
          ),
        }));
      },

      replyToWriterComment: (tabId, commentId, payload) => {
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId && tab.kind === "writer"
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

      createWriterSnapshot: (tabId, label, wordCount, isAuto = false) => {
        const target = get().tabs.find(
          (t): t is WriterTab => t.id === tabId && t.kind === "writer"
        );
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
            tab.id === tabId && tab.kind === "writer"
              ? {
                  ...tab,
                  snapshots: [snapshot, ...tab.snapshots].slice(0, 50),
                  isDirty: true,
                }
              : tab
          ),
        }));
      },

      restoreWriterSnapshot: (tabId, snapshotId) => {
        const target = get().tabs.find(
          (t): t is WriterTab => t.id === tabId && t.kind === "writer"
        );
        const snap = target?.snapshots.find((s) => s.id === snapshotId);
        if (!target || !snap) return null;
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId && tab.kind === "writer"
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

      deleteWriterSnapshot: (tabId, snapshotId) => {
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.id === tabId && tab.kind === "writer"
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
          const filtered = state.recentFiles.filter(
            (r) => r.path !== file.path
          );
          const next: OfficeRecentFile = {
            ...file,
            pinned: existing?.pinned ?? file.pinned ?? false,
            lastOpenedAt: now,
          };
          return {
            recentFiles: [next, ...filtered].slice(0, 30),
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
    }),
    {
      name: "cekcok-office-workspace-v1",
      partialize: (state) => ({
        recentFiles: state.recentFiles,
      }),
    }
  )
);
