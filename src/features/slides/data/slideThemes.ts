import type { SlideThemeId } from "@/types/office";

export interface SlideThemeDefinition {
  id: SlideThemeId;
  name: string;
  description: string;
  background: string;
  surface: string;
  primaryText: string;
  mutedText: string;
  accent: string;
  accentForeground: string;
  stroke: string;
  headingFont: string;
  bodyFont: string;
  swatchColors: [string, string, string];
}

export const SLIDE_THEMES: SlideThemeDefinition[] = [
  {
    id: "minimal-light",
    name: "Minimal Light",
    description: "Crisp white canvas with deep slate typography and indigo accents.",
    background: "#ffffff",
    surface: "#f1f5f9",
    primaryText: "#0f172a",
    mutedText: "#475569",
    accent: "#4f46e5",
    accentForeground: "#ffffff",
    stroke: "#cbd5e1",
    headingFont: "Inter, system-ui, sans-serif",
    bodyFont: "Inter, system-ui, sans-serif",
    swatchColors: ["#ffffff", "#0f172a", "#4f46e5"],
  },
  {
    id: "executive-slate",
    name: "Executive Slate",
    description: "Boardroom dark slate with refined silver text and emerald highlights.",
    background: "#1e293b",
    surface: "#334155",
    primaryText: "#f8fafc",
    mutedText: "#cbd5e1",
    accent: "#10b981",
    accentForeground: "#06281e",
    stroke: "#475569",
    headingFont: "Inter, system-ui, sans-serif",
    bodyFont: "Inter, system-ui, sans-serif",
    swatchColors: ["#1e293b", "#f8fafc", "#10b981"],
  },
  {
    id: "cobalt-indigo",
    name: "Cobalt Indigo",
    description: "High-impact deep navy keynote palette with electric sky accents.",
    background: "#172554",
    surface: "#1e3a8a",
    primaryText: "#f8fafc",
    mutedText: "#bfdbfe",
    accent: "#38bdf8",
    accentForeground: "#082f49",
    stroke: "#3b82f6",
    headingFont: "Inter, system-ui, sans-serif",
    bodyFont: "Inter, system-ui, sans-serif",
    swatchColors: ["#172554", "#f8fafc", "#38bdf8"],
  },
  {
    id: "warm-paper",
    name: "Warm Paper",
    description: "Editorial cream paper with espresso ink and terracotta highlights.",
    background: "#faf6ef",
    surface: "#efe6d8",
    primaryText: "#2c241b",
    mutedText: "#6b5b49",
    accent: "#b45309",
    accentForeground: "#fffaf3",
    stroke: "#d6c7b2",
    headingFont: "Georgia, Cambria, serif",
    bodyFont: "Inter, system-ui, sans-serif",
    swatchColors: ["#faf6ef", "#2c241b", "#b45309"],
  },
  {
    id: "midnight-dark",
    name: "Midnight Dark",
    description: "True dark stage with vibrant violet-indigo highlights for demos.",
    background: "#09090b",
    surface: "#18181b",
    primaryText: "#fafafa",
    mutedText: "#a1a1aa",
    accent: "#818cf8",
    accentForeground: "#09090b",
    stroke: "#27272a",
    headingFont: "Inter, system-ui, sans-serif",
    bodyFont: "Inter, system-ui, sans-serif",
    swatchColors: ["#09090b", "#fafafa", "#818cf8"],
  },
];

export const SLIDE_THEMES_MAP: Record<SlideThemeId, SlideThemeDefinition> =
  SLIDE_THEMES.reduce<Record<SlideThemeId, SlideThemeDefinition>>(
    (acc, theme) => {
      acc[theme.id] = theme;
      return acc;
    },
    {} as Record<SlideThemeId, SlideThemeDefinition>
  );

export function getSlideTheme(themeId: SlideThemeId): SlideThemeDefinition {
  return SLIDE_THEMES_MAP[themeId] ?? SLIDE_THEMES[0];
}
