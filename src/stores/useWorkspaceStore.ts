import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { EditorTheme, ToolbarMode } from "@/types/document";

export type LeftSidebarPanel = "none" | "outline" | "templates";
export type RightSidebarPanel = "none" | "comments" | "history" | "find-replace";

interface WorkspacePreferencesState {
  theme: EditorTheme;
  toolbarMode: ToolbarMode;
  pagelessMode: boolean;
  leftSidebar: LeftSidebarPanel;
  rightSidebar: RightSidebarPanel;
  showRuler: boolean;
  showStatsModal: boolean;
  showAboutModal: boolean;
  autoSaveEnabled: boolean;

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

export const useWorkspaceStore = create<WorkspacePreferencesState>()(
  persist(
    (set) => ({
      theme: "system",
      toolbarMode: "ribbon",
      pagelessMode: false,
      leftSidebar: "outline",
      rightSidebar: "none",
      showRuler: true,
      showStatsModal: false,
      showAboutModal: false,
      autoSaveEnabled: true,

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
      name: "cekcok-office-workspace-v2",
      partialize: (state) => ({
        theme: state.theme,
        toolbarMode: state.toolbarMode,
        pagelessMode: state.pagelessMode,
        showRuler: state.showRuler,
        autoSaveEnabled: state.autoSaveEnabled,
      }),
    }
  )
);
