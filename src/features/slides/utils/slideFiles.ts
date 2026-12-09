import type PptxGenJS from "pptxgenjs";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readFileBytes, writeFileBytes, writeFileText } from "@/lib/tauriFiles";
import {
  extractFileName,
  isTauriRuntime,
  stripExtension,
} from "@/features/files";
import type {
  CkDeckEnvelope,
  PresentationDeck,
  SlideElement,
  SlideFileFormat,
  SlidePage,
  SlideTab,
  SlideThemeId,
  SlideTransition,
} from "@/types/office";
import {
  SLIDE_LOGICAL_HEIGHT,
  SLIDE_LOGICAL_WIDTH,
  SLIDE_TEMPLATES,
} from "../data/slideTemplates";
import { getSlideTheme } from "../data/slideThemes";

export interface SaveSlideResult {
  filePath: string;
  format: SlideFileFormat;
  title: string;
}

const VALID_THEME_IDS: ReadonlySet<string> = new Set<SlideThemeId>([
  "minimal-light",
  "executive-slate",
  "cobalt-indigo",
  "warm-paper",
  "midnight-dark",
]);

const VALID_TRANSITIONS: ReadonlySet<string> = new Set<SlideTransition>([
  "none",
  "fade",
  "slide",
]);

export function createEmptyDeck(): PresentationDeck {
  return SLIDE_TEMPLATES[0].createDeck();
}

function sanitizeFilename(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")
    .replace(/\s+/g, " ");
  return cleaned.length > 0 ? cleaned : "Untitled Presentation";
}

function detectSlideFormat(path: string): SlideFileFormat {
  const lower = path.toLowerCase();
  if (lower.endsWith(".pptx")) return "pptx";
  return "ckdeck";
}

function normalizePptxHex(color: string | undefined, fallback: string): string {
  const raw = (color ?? fallback).trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return raw.toUpperCase();
  }
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return raw
      .split("")
      .map((ch) => ch + ch)
      .join("")
      .toUpperCase();
  }
  return fallback.replace(/^#/, "").toUpperCase();
}

function pxToInchesX(px: number): number {
  return (px / SLIDE_LOGICAL_WIDTH) * 10;
}

function pxToInchesY(px: number): number {
  return (px / SLIDE_LOGICAL_HEIGHT) * 5.625;
}

function pxToPt(px: number | undefined): number {
  const size = px ?? 18;
  return Math.max(8, Math.round(size * 0.75));
}

function opacityToTransparency(opacity: number | undefined): number {
  if (opacity === undefined || opacity >= 1) return 0;
  if (opacity <= 0) return 100;
  return Math.round((1 - opacity) * 100);
}

export function serializeCkDeck(tab: SlideTab): string {
  const now = new Date().toISOString();
  const envelope: CkDeckEnvelope = {
    schemaVersion: 1,
    app: "cekcok-office",
    kind: "slides",
    title: tab.title,
    deck: tab.deck,
    createdAt: tab.createdAt || now,
    updatedAt: now,
  };
  return JSON.stringify(envelope, null, 2);
}

function normalizeDeck(rawDeck: unknown): PresentationDeck {
  if (!rawDeck || typeof rawDeck !== "object") {
    return createEmptyDeck();
  }

  const candidate = rawDeck as Partial<PresentationDeck>;
  const themeId: SlideThemeId =
    typeof candidate.themeId === "string" && VALID_THEME_IDS.has(candidate.themeId)
      ? (candidate.themeId as SlideThemeId)
      : "minimal-light";

  const transition: SlideTransition =
    typeof candidate.transition === "string" &&
    VALID_TRANSITIONS.has(candidate.transition)
      ? (candidate.transition as SlideTransition)
      : "fade";

  const slides: SlidePage[] = Array.isArray(candidate.slides)
    ? candidate.slides
        .filter((item): item is SlidePage => Boolean(item && typeof item === "object"))
        .map((slide, index) => ({
          id: typeof slide.id === "string" && slide.id ? slide.id : `slide-${index + 1}`,
          title:
            typeof slide.title === "string" && slide.title
              ? slide.title
              : `Slide ${index + 1}`,
          backgroundColor:
            typeof slide.backgroundColor === "string"
              ? slide.backgroundColor
              : undefined,
          notes: typeof slide.notes === "string" ? slide.notes : "",
          elements: Array.isArray(slide.elements)
            ? slide.elements.filter((el): el is SlideElement =>
                Boolean(el && typeof el === "object" && typeof el.id === "string")
              )
            : [],
        }))
    : [];

  if (slides.length === 0) {
    return createEmptyDeck();
  }

  const activeSlideId =
    typeof candidate.activeSlideId === "string" &&
    slides.some((s) => s.id === candidate.activeSlideId)
      ? candidate.activeSlideId
      : slides[0].id;

  return {
    activeSlideId,
    themeId,
    transition,
    slides,
  };
}

export function parseSlideFileBytes(
  path: string,
  bytes: Uint8Array
): Partial<SlideTab> {
  const filename = extractFileName(path);
  const fallbackTitle = stripExtension(filename) || "Untitled Presentation";
  const format = detectSlideFormat(path);
  const now = new Date().toISOString();

  if (format === "ckdeck") {
    const rawText = new TextDecoder("utf-8").decode(bytes);
    try {
      const parsed = JSON.parse(rawText) as Partial<CkDeckEnvelope> & {
        deck?: unknown;
      };
      const deck = normalizeDeck(parsed.deck ?? parsed);
      const title =
        typeof parsed.title === "string" && parsed.title.trim()
          ? parsed.title.trim()
          : fallbackTitle;

      return {
        kind: "slides",
        title,
        filePath: path || null,
        format: "ckdeck",
        isDirty: false,
        lastSavedAt: now,
        createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : now,
        updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : now,
        deck,
      };
    } catch {
      return {
        kind: "slides",
        title: fallbackTitle,
        filePath: path || null,
        format: "ckdeck",
        isDirty: false,
        lastSavedAt: now,
        deck: createEmptyDeck(),
      };
    }
  }

  // Fallback for non-ckdeck files
  return {
    kind: "slides",
    title: fallbackTitle,
    filePath: path || null,
    format,
    isDirty: false,
    lastSavedAt: now,
    deck: createEmptyDeck(),
  };
}

function pickBrowserFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.style.display = "none";

    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.addEventListener("change", () => {
      const file = input.files?.[0] ?? null;
      cleanup();
      resolve(file);
    });

    input.addEventListener("cancel", () => {
      cleanup();
      resolve(null);
    });

    document.body.appendChild(input);
    input.click();
  });
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function openSlideFromDisk(): Promise<Partial<SlideTab> | null> {
  if (isTauriRuntime()) {
    const selected = await open({
      multiple: false,
      directory: false,
      filters: [
        { name: "Cekcok Presentation (.ckdeck)", extensions: ["ckdeck"] },
      ],
    });

    if (!selected || Array.isArray(selected)) {
      return null;
    }

    const bytes = await readFileBytes(selected);
    return parseSlideFileBytes(selected, bytes);
  }

  const file = await pickBrowserFile(".ckdeck,application/json");
  if (!file) return null;

  const bytes = new Uint8Array(await file.arrayBuffer());
  const parsed = parseSlideFileBytes(file.name, bytes);
  return {
    ...parsed,
    filePath: null,
  };
}

export async function exportDeckToPptxBytes(tab: SlideTab): Promise<Uint8Array> {
  const { default: PptxGen } = await import("pptxgenjs");
  const pptx = new PptxGen();
  pptx.layout = "LAYOUT_16x9";
  pptx.title = tab.title || "Untitled Presentation";
  pptx.author = "Cekcok Office Slides";

  const theme = getSlideTheme(tab.deck.themeId);

  for (const slidePage of tab.deck.slides) {
    const slide = pptx.addSlide();
    const bgHex = normalizePptxHex(slidePage.backgroundColor, theme.background);
    slide.background = { color: bgHex };

    if (slidePage.notes.trim().length > 0) {
      slide.addNotes(slidePage.notes);
    }

    const orderedElements = [...slidePage.elements].sort(
      (a, b) => a.zIndex - b.zIndex
    );

    for (const el of orderedElements) {
      const x = pxToInchesX(el.x);
      const y = pxToInchesY(el.y);
      const w = Math.max(0.05, pxToInchesX(el.width));
      const h = Math.max(0.05, pxToInchesY(el.height));
      const transparency = opacityToTransparency(el.opacity);

      if (el.type === "text") {
        const textOptions: PptxGenJS.TextPropsOptions = {
          x,
          y,
          w,
          h,
          fontSize: pxToPt(el.fontSize),
          bold: el.fontWeight === "bold" || el.fontWeight === "semibold",
          italic: el.fontStyle === "italic",
          underline:
            el.textDecoration === "underline" ? { style: "sng" } : undefined,
          align: el.textAlign ?? "left",
          valign: "top",
          color: normalizePptxHex(el.color, theme.primaryText),
          margin: 4,
          wrap: true,
        };

        if (el.bgColor && el.bgColor !== "transparent") {
          textOptions.fill = {
            color: normalizePptxHex(el.bgColor, theme.surface),
            transparency,
          };
        }

        slide.addText(el.content ?? "", textOptions);
      } else if (el.type === "shape") {
        const shapeKind = el.shapeKind ?? "rect";
        let pptxShape: PptxGenJS.ShapeType = pptx.ShapeType.rect;
        if (shapeKind === "rounded") pptxShape = pptx.ShapeType.roundRect;
        else if (shapeKind === "ellipse") pptxShape = pptx.ShapeType.ellipse;
        else if (shapeKind === "line") pptxShape = pptx.ShapeType.line;

        const shapeOptions: PptxGenJS.ShapeProps = {
          x,
          y,
          w,
          h: shapeKind === "line" ? 0 : h,
        };

        if (shapeKind !== "line" && el.bgColor && el.bgColor !== "transparent") {
          shapeOptions.fill = {
            color: normalizePptxHex(el.bgColor, theme.accent),
            transparency,
          };
        }

        if (el.strokeColor && (el.strokeWidth ?? 0) > 0) {
          shapeOptions.line = {
            color: normalizePptxHex(el.strokeColor, theme.stroke),
            pt: Math.max(0.75, (el.strokeWidth ?? 1) * 0.75),
            transparency,
          };
        } else if (shapeKind === "line") {
          shapeOptions.line = {
            color: normalizePptxHex(el.strokeColor ?? el.bgColor, theme.accent),
            pt: Math.max(1, (el.strokeWidth ?? 2) * 0.75),
            transparency,
          };
        }

        if (shapeKind === "rounded") {
          shapeOptions.rectRadius = 0.08;
        }

        slide.addShape(pptxShape, shapeOptions);
      } else if (el.type === "image" && el.src) {
        const isDataUri = el.src.startsWith("data:");
        const imageOptions: PptxGenJS.ImageProps = isDataUri
          ? { data: el.src, x, y, w, h }
          : { path: el.src, x, y, w, h };

        if (transparency > 0) {
          imageOptions.transparency = transparency;
        }

        slide.addImage(imageOptions);
      }
    }
  }

  const output = await pptx.write({ outputType: "uint8array" });
  if (output instanceof Uint8Array) {
    return output;
  }
  if (output instanceof ArrayBuffer) {
    return new Uint8Array(output);
  }
  if (output instanceof Blob) {
    return new Uint8Array(await output.arrayBuffer());
  }
  return new TextEncoder().encode(String(output));
}

function getSlideSaveFilters(preferredFormat: SlideFileFormat) {
  const all: { format: SlideFileFormat; name: string; extensions: string[] }[] = [
    {
      format: "ckdeck",
      name: "Cekcok Presentation (.ckdeck)",
      extensions: ["ckdeck"],
    },
    {
      format: "pptx",
      name: "Microsoft PowerPoint (.pptx)",
      extensions: ["pptx"],
    },
  ];
  const primary = all.find((item) => item.format === preferredFormat);
  const rest = all.filter((item) => item.format !== preferredFormat);
  return (primary ? [primary, ...rest] : all).map(({ name, extensions }) => ({
    name,
    extensions,
  }));
}

async function writeSlideToPath(
  tab: SlideTab,
  filePath: string,
  format: SlideFileFormat
): Promise<void> {
  if (format === "pptx") {
    const bytes = await exportDeckToPptxBytes(tab);
    await writeFileBytes(filePath, bytes);
    return;
  }

  await writeFileText(filePath, serializeCkDeck(tab));
}

export async function saveSlideToDisk(
  tab: SlideTab,
  preferredFormat?: SlideFileFormat
): Promise<SaveSlideResult | null> {
  const targetFormat: SlideFileFormat = preferredFormat ?? tab.format ?? "ckdeck";

  // Direct save when no explicit format override and we already have a Tauri filePath
  if (isTauriRuntime() && !preferredFormat && tab.filePath) {
    const existingFormat = detectSlideFormat(tab.filePath);
    await writeSlideToPath(tab, tab.filePath, existingFormat);
    return {
      filePath: tab.filePath,
      format: existingFormat,
      title: stripExtension(extractFileName(tab.filePath)),
    };
  }

  // Browser fallback download
  if (!isTauriRuntime()) {
    const baseName = sanitizeFilename(tab.title);
    const filename = `${baseName}.${targetFormat}`;

    if (targetFormat === "pptx") {
      const bytes = await exportDeckToPptxBytes(tab);
      const buffer = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      ) as ArrayBuffer;
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      });
      triggerBrowserDownload(blob, filename);
    } else {
      const blob = new Blob([serializeCkDeck(tab)], {
        type: "application/json;charset=utf-8",
      });
      triggerBrowserDownload(blob, filename);
    }

    return {
      filePath: filename,
      format: targetFormat,
      title: baseName,
    };
  }

  // Tauri Save As dialog
  const defaultName = `${sanitizeFilename(tab.title)}.${targetFormat}`;
  const chosenPath = await save({
    defaultPath: defaultName,
    filters: getSlideSaveFilters(targetFormat),
  });

  if (!chosenPath) {
    return null;
  }

  const hasExt = chosenPath.toLowerCase().endsWith(".ckdeck") || chosenPath.toLowerCase().endsWith(".pptx");
  const finalPath = hasExt ? chosenPath : `${chosenPath}.${targetFormat}`;
  const effectiveFormat = hasExt ? detectSlideFormat(finalPath) : targetFormat;

  await writeSlideToPath(tab, finalPath, effectiveFormat);

  return {
    filePath: finalPath,
    format: effectiveFormat,
    title: stripExtension(extractFileName(finalPath)),
  };
}
