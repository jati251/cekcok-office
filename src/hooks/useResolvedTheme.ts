import { useEffect, useSyncExternalStore } from "react";
import type { EditorTheme } from "@/types/document";

export type ResolvedTheme = "light" | "sepia" | "dark";

const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

function subscribeSystemTheme(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const media = window.matchMedia(DARK_MEDIA_QUERY);
  const handler = () => callback();
  if (typeof media.addEventListener === "function") {
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }
  media.addListener(handler);
  return () => media.removeListener(handler);
}

function getSystemThemeSnapshot(): "light" | "dark" {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia(DARK_MEDIA_QUERY).matches ? "dark" : "light";
}

function getServerSnapshot(): "light" | "dark" {
  return "light";
}

export function useResolvedTheme(theme: EditorTheme): ResolvedTheme {
  const systemTheme = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemThemeSnapshot,
    getServerSnapshot
  );

  const resolved: ResolvedTheme = theme === "system" ? systemTheme : theme;

  // Sync to <html> so Radix portals (menus, dialogs, popovers) and native scrollbars inherit the theme
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved === "dark" ? "dark" : "light";
  }, [resolved]);

  return resolved;
}
