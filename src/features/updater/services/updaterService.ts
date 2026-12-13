import { getVersion } from "@tauri-apps/api/app";
import { relaunch } from "@tauri-apps/plugin-process";
import {
  check,
  type DownloadEvent,
  type Update,
} from "@tauri-apps/plugin-updater";

export function isTauriEnvironment(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function fetchCurrentAppVersion(): Promise<string> {
  if (!isTauriEnvironment()) {
    return __APP_VERSION__;
  }
  try {
    return await getVersion();
  } catch {
    return __APP_VERSION__;
  }
}

export async function checkForTauriUpdate(): Promise<Update | null> {
  if (!isTauriEnvironment()) {
    return null;
  }
  return check();
}

export async function downloadAndInstallTauriUpdate(
  update: Update,
  onProgress: (percent: number) => void
): Promise<void> {
  let downloaded = 0;
  let totalLength = 0;

  await update.downloadAndInstall((event: DownloadEvent) => {
    switch (event.event) {
      case "Started": {
        totalLength = event.data.contentLength ?? 0;
        downloaded = 0;
        onProgress(0);
        break;
      }
      case "Progress": {
        downloaded += event.data.chunkLength;
        if (totalLength > 0) {
          const percent = Math.min(
            99,
            Math.round((downloaded / totalLength) * 100)
          );
          onProgress(percent);
        }
        break;
      }
      case "Finished": {
        onProgress(100);
        break;
      }
    }
  });
}

export async function relaunchTauriApplication(): Promise<void> {
  if (!isTauriEnvironment()) {
    return;
  }
  await relaunch();
}
