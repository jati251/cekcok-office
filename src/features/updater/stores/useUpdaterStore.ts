import { create } from "zustand";
import type { Update } from "@tauri-apps/plugin-updater";
import type { UpdateState } from "@/types/document";
import {
  checkForTauriUpdate,
  downloadAndInstallTauriUpdate,
  fetchCurrentAppVersion,
  isTauriEnvironment,
  relaunchTauriApplication,
} from "@/features/updater/services/updaterService";

let pendingUpdateHandle: Update | null = null;

interface UpdaterStore {
  state: UpdateState;
  bannerDismissed: boolean;
  checkForUpdates: (silent?: boolean) => Promise<void>;
  downloadAndInstall: () => Promise<void>;
  relaunchApp: () => Promise<void>;
  dismissBanner: () => void;
}

const INITIAL_UPDATE_STATE: UpdateState = {
  status: "idle",
  currentVersion: __APP_VERSION__,
  availableVersion: null,
  releaseNotes: null,
  progress: 0,
  error: null,
};

function toErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "Unable to check for updates right now.";
}

export const useUpdaterStore = create<UpdaterStore>((set, get) => ({
  state: INITIAL_UPDATE_STATE,
  bannerDismissed: false,

  checkForUpdates: async (silent = false) => {
    const currentVersion = await fetchCurrentAppVersion();

    if (!isTauriEnvironment()) {
      set({
        state: {
          status: silent ? "idle" : "up-to-date",
          currentVersion,
          availableVersion: null,
          releaseNotes: silent
            ? null
            : "Running in browser preview. Auto-updates are active in the macOS and Windows desktop app.",
          progress: 0,
          error: null,
        },
      });
      return;
    }

    set((prev) => ({
      state: {
        ...prev.state,
        currentVersion,
        status: "checking",
        error: null,
      },
    }));

    try {
      const update = await checkForTauriUpdate();

      if (update) {
        pendingUpdateHandle = update;
        set({
          bannerDismissed: false,
          state: {
            status: "available",
            currentVersion,
            availableVersion: update.version,
            releaseNotes: update.body ?? null,
            progress: 0,
            error: null,
          },
        });
      } else {
        pendingUpdateHandle = null;
        set({
          state: {
            status: "up-to-date",
            currentVersion,
            availableVersion: null,
            releaseNotes: null,
            progress: 0,
            error: null,
          },
        });
      }
    } catch (err) {
      pendingUpdateHandle = null;
      set({
        state: {
          status: silent ? "idle" : "error",
          currentVersion,
          availableVersion: null,
          releaseNotes: null,
          progress: 0,
          error: silent ? null : toErrorMessage(err),
        },
      });
    }
  },

  downloadAndInstall: async () => {
    const handle = pendingUpdateHandle;
    if (!handle) {
      await get().checkForUpdates(false);
      return;
    }

    set((prev) => ({
      bannerDismissed: false,
      state: {
        ...prev.state,
        status: "downloading",
        progress: 0,
        error: null,
      },
    }));

    try {
      await downloadAndInstallTauriUpdate(handle, (progress) => {
        set((prev) => ({
          state: {
            ...prev.state,
            status: "downloading",
            progress,
          },
        }));
      });

      set((prev) => ({
        state: {
          ...prev.state,
          status: "ready",
          progress: 100,
          error: null,
        },
      }));

      await relaunchTauriApplication();
    } catch (err) {
      set((prev) => ({
        state: {
          ...prev.state,
          status: "error",
          error: toErrorMessage(err),
        },
      }));
    }
  },

  relaunchApp: async () => {
    await relaunchTauriApplication();
  },

  dismissBanner: () => set({ bannerDismissed: true }),
}));
