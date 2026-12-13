import { useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Download,
  FileDown,
  FilePlus2,
  FolderOpen,
  ImagePlus,
  Italic,
  Layers,
  Minus,
  Palette,
  Play,
  Plus,
  Printer,
  Redo2,
  Save,
  Shapes,
  Sparkles,
  Square,
  SquareRoundCorner,
  StickyNote,
  Trash2,
  Type,
  Underline,
  Undo2,
} from "lucide-react";
import { insertImageFromDisk, printOrExportPdf } from "@/features/files";
import type {
  PresentationDeck,
  SlideElement,
  SlideFileFormat,
  SlidePage,
  SlideShapeKind,
  SlideTab,
  SlideThemeId,
  SlideTransition,
} from "@/types/office";
import {
  createSlideFromLayout,
  type SlideLayoutPreset,
} from "../data/slideTemplates";
import { getSlideTheme, SLIDE_THEMES } from "../data/slideThemes";
import { PresentationOverlay } from "./PresentationOverlay";
import { SlideCanvas, SlidePreviewStage } from "./SlideCanvas";

export interface SlidesWorkspaceProps {
  tab: SlideTab;
  onUpdateDeck: (deck: PresentationDeck, markDirty?: boolean) => void;
  onUpdateTitle: (title: string) => void;
  onSave: () => void;
  onSaveAs: (format?: SlideFileFormat) => void;
  onOpenFile: () => void;
}

interface DeckHistoryState {
  tabId: string;
  past: PresentationDeck[];
  future: PresentationDeck[];
}

const MAX_HISTORY = 40;

const QUICK_COLORS = [
  "#0f172a",
  "#475569",
  "#ffffff",
  "#4f46e5",
  "#0284c7",
  "#059669",
  "#d97706",
  "#dc2626",
  "#9333ea",
  "#ec4899",
];

function createElementId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `el-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function createSlideId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `slide-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function SlidesWorkspace({
  tab,
  onUpdateDeck,
  onUpdateTitle,
  onSave,
  onSaveAs,
  onOpenFile,
}: SlidesWorkspaceProps) {
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [notesOpen, setNotesOpen] = useState(true);
  const [isPresenting, setIsPresenting] = useState(false);
  const [history, setHistory] = useState<DeckHistoryState>({
    tabId: tab.id,
    past: [],
    future: [],
  });

  const deck = tab.deck;
  const activeSlideIndex = Math.max(
    0,
    deck.slides.findIndex((s) => s.id === deck.activeSlideId)
  );
  const activeSlide: SlidePage | undefined = deck.slides[activeSlideIndex];
  const theme = getSlideTheme(deck.themeId);

  // Derive scoped history for the current tab without useEffect
  const past = history.tabId === tab.id ? history.past : [];
  const future = history.tabId === tab.id ? history.future : [];

  const selectedElement: SlideElement | null =
    activeSlide?.elements.find((el) => el.id === selectedElementId) ?? null;

  const commitDeck = (nextDeck: PresentationDeck) => {
    setHistory({
      tabId: tab.id,
      past: [...past.slice(-(MAX_HISTORY - 1)), deck],
      future: [],
    });
    onUpdateDeck(nextDeck);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setHistory({
      tabId: tab.id,
      past: past.slice(0, -1),
      future: [deck, ...future.slice(0, MAX_HISTORY - 1)],
    });
    onUpdateDeck(previous);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory({
      tabId: tab.id,
      past: [...past.slice(-(MAX_HISTORY - 1)), deck],
      future: future.slice(1),
    });
    onUpdateDeck(next);
  };

  const updateActiveSlide = (updater: (slide: SlidePage) => SlidePage) => {
    if (!activeSlide) return;
    const nextSlides = deck.slides.map((s) =>
      s.id === activeSlide.id ? updater(s) : s
    );
    commitDeck({ ...deck, slides: nextSlides });
  };

  const handleSelectSlide = (slideId: string) => {
    if (slideId === deck.activeSlideId) return;
    setSelectedElementId(null);
    onUpdateDeck({ ...deck, activeSlideId: slideId }, false);
  };

  const handleAddSlide = (layout: SlideLayoutPreset) => {
    const newSlide = createSlideFromLayout(
      layout,
      deck.themeId,
      deck.slides.length + 1
    );
    const insertAt = activeSlideIndex + 1;
    const nextSlides = [
      ...deck.slides.slice(0, insertAt),
      newSlide,
      ...deck.slides.slice(insertAt),
    ];
    setSelectedElementId(null);
    commitDeck({
      ...deck,
      activeSlideId: newSlide.id,
      slides: nextSlides,
    });
  };

  const handleDuplicateSlide = (slideId: string) => {
    const idx = deck.slides.findIndex((s) => s.id === slideId);
    if (idx < 0) return;
    const source = deck.slides[idx];
    const duplicated: SlidePage = {
      ...source,
      id: createSlideId(),
      title: `${source.title} (Copy)`,
      elements: source.elements.map((el) => ({
        ...el,
        id: createElementId(),
      })),
    };
    const nextSlides = [
      ...deck.slides.slice(0, idx + 1),
      duplicated,
      ...deck.slides.slice(idx + 1),
    ];
    setSelectedElementId(null);
    commitDeck({
      ...deck,
      activeSlideId: duplicated.id,
      slides: nextSlides,
    });
  };

  const handleMoveSlide = (slideId: string, delta: -1 | 1) => {
    const idx = deck.slides.findIndex((s) => s.id === slideId);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= deck.slides.length) return;
    const nextSlides = [...deck.slides];
    const [moved] = nextSlides.splice(idx, 1);
    nextSlides.splice(target, 0, moved);
    commitDeck({ ...deck, slides: nextSlides });
  };

  const handleDeleteSlide = (slideId: string) => {
    if (deck.slides.length <= 1) return;
    const idx = deck.slides.findIndex((s) => s.id === slideId);
    if (idx < 0) return;
    const nextSlides = deck.slides.filter((s) => s.id !== slideId);
    const nextActive =
      deck.activeSlideId === slideId
        ? nextSlides[Math.min(idx, nextSlides.length - 1)].id
        : deck.activeSlideId;
    setSelectedElementId(null);
    commitDeck({
      ...deck,
      activeSlideId: nextActive,
      slides: nextSlides,
    });
  };

  const nextZIndex = (): number => {
    if (!activeSlide || activeSlide.elements.length === 0) return 1;
    return Math.max(...activeSlide.elements.map((e) => e.zIndex)) + 1;
  };

  const handleInsertText = () => {
    if (!activeSlide) return;
    const newEl: SlideElement = {
      id: createElementId(),
      type: "text",
      x: 120,
      y: 180,
      width: 420,
      height: 84,
      zIndex: nextZIndex(),
      content: "Double-click to edit text",
      fontSize: 24,
      fontWeight: "normal",
      textAlign: "left",
      color: theme.primaryText,
    };
    updateActiveSlide((slide) => ({
      ...slide,
      elements: [...slide.elements, newEl],
    }));
    setSelectedElementId(newEl.id);
  };

  const handleInsertShape = (shapeKind: SlideShapeKind) => {
    if (!activeSlide) return;
    const isLine = shapeKind === "line";
    const newEl: SlideElement = {
      id: createElementId(),
      type: "shape",
      shapeKind,
      x: 280,
      y: isLine ? 268 : 170,
      width: isLine ? 360 : 220,
      height: isLine ? 8 : 140,
      zIndex: nextZIndex(),
      bgColor: isLine ? "transparent" : theme.accent,
      strokeColor: isLine ? theme.accent : theme.stroke,
      strokeWidth: isLine ? 3 : 0,
      opacity: 1,
    };
    updateActiveSlide((slide) => ({
      ...slide,
      elements: [...slide.elements, newEl],
    }));
    setSelectedElementId(newEl.id);
  };

  const handleInsertImage = async () => {
    if (!activeSlide) return;
    const dataUrl = await insertImageFromDisk();
    if (!dataUrl) return;
    const newEl: SlideElement = {
      id: createElementId(),
      type: "image",
      x: 220,
      y: 110,
      width: 480,
      height: 300,
      zIndex: nextZIndex(),
      src: dataUrl,
      opacity: 1,
    };
    updateActiveSlide((slide) => ({
      ...slide,
      elements: [...slide.elements, newEl],
    }));
    setSelectedElementId(newEl.id);
  };

  const handleUpdateElement = (
    elementId: string,
    patch: Partial<SlideElement>
  ) => {
    updateActiveSlide((slide) => ({
      ...slide,
      elements: slide.elements.map((el) =>
        el.id === elementId ? { ...el, ...patch } : el
      ),
    }));
  };

  const handleDeleteElement = (elementId: string) => {
    updateActiveSlide((slide) => ({
      ...slide,
      elements: slide.elements.filter((el) => el.id !== elementId),
    }));
    if (selectedElementId === elementId) {
      setSelectedElementId(null);
    }
  };

  const handleDuplicateElement = (elementId: string) => {
    if (!activeSlide) return;
    const source = activeSlide.elements.find((el) => el.id === elementId);
    if (!source) return;
    const copy: SlideElement = {
      ...source,
      id: createElementId(),
      x: source.x + 24,
      y: source.y + 24,
      zIndex: nextZIndex(),
    };
    updateActiveSlide((slide) => ({
      ...slide,
      elements: [...slide.elements, copy],
    }));
    setSelectedElementId(copy.id);
  };

  const handleShiftLayer = (elementId: string, direction: "forward" | "backward") => {
    if (!activeSlide) return;
    const target = activeSlide.elements.find((el) => el.id === elementId);
    if (!target) return;
    const nextZ =
      direction === "forward"
        ? target.zIndex + 1
        : Math.max(0, target.zIndex - 1);
    handleUpdateElement(elementId, { zIndex: nextZ });
  };

  const handleApplyTheme = (nextThemeId: SlideThemeId) => {
    if (nextThemeId === deck.themeId) return;
    const oldTheme = getSlideTheme(deck.themeId);
    const newTheme = getSlideTheme(nextThemeId);

    // Remap elements whose colors match the old theme tokens so switching themes looks cohesive
    const updatedSlides: SlidePage[] = deck.slides.map((slide) => ({
      ...slide,
      backgroundColor:
        slide.backgroundColor === oldTheme.background
          ? undefined
          : slide.backgroundColor,
      elements: slide.elements.map((el) => {
        const nextEl: SlideElement = { ...el };
        if (el.color === oldTheme.primaryText) nextEl.color = newTheme.primaryText;
        else if (el.color === oldTheme.mutedText) nextEl.color = newTheme.mutedText;
        else if (el.color === oldTheme.accent) nextEl.color = newTheme.accent;
        else if (el.color === oldTheme.accentForeground)
          nextEl.color = newTheme.accentForeground;

        if (el.bgColor === oldTheme.surface) nextEl.bgColor = newTheme.surface;
        else if (el.bgColor === oldTheme.accent) nextEl.bgColor = newTheme.accent;
        else if (el.bgColor === oldTheme.background)
          nextEl.bgColor = newTheme.background;

        if (el.strokeColor === oldTheme.stroke) nextEl.strokeColor = newTheme.stroke;
        else if (el.strokeColor === oldTheme.accent)
          nextEl.strokeColor = newTheme.accent;

        return nextEl;
      }),
    }));

    commitDeck({
      ...deck,
      themeId: nextThemeId,
      slides: updatedSlides,
    });
  };

  const handleSetTransition = (transition: SlideTransition) => {
    if (transition === deck.transition) return;
    commitDeck({ ...deck, transition });
  };

  const menuContentClass =
    "z-40 min-w-[196px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs text-[var(--text-primary)] shadow-[var(--shadow-popover)]";
  const menuItemClass =
    "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left outline-none hover:bg-[var(--bg-hover)] focus:bg-[var(--bg-hover)] cursor-pointer";
  const toolbarBtnClass =
    "flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-40 transition cursor-pointer";

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Top Minimalist Toolbar */}
      <header className="no-print flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {/* File Menu */}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button type="button" className={toolbarBtnClass}>
                <span>File</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="start" sideOffset={6} className={menuContentClass}>
                <DropdownMenu.Item onSelect={onOpenFile} className={menuItemClass}>
                  <FolderOpen className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Open Presentation...</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item onSelect={onSave} className={menuItemClass}>
                  <Save className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Save</span>
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-[var(--border-subtle)]" />
                <DropdownMenu.Item
                  onSelect={() => onSaveAs("pptx")}
                  className={menuItemClass}
                >
                  <FileDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Export PowerPoint (.pptx)</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => onSaveAs("ckdeck")}
                  className={menuItemClass}
                >
                  <Download className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Save Copy (.ckdeck)</span>
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-[var(--border-subtle)]" />
                <DropdownMenu.Item
                  onSelect={printOrExportPdf}
                  className={menuItemClass}
                >
                  <Printer className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Print / Save as PDF</span>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          {/* Editable Deck Title */}
          <input
            type="text"
            value={tab.title}
            onChange={(event) => onUpdateTitle(event.target.value)}
            aria-label="Presentation title"
            className="h-7 w-40 rounded-md border border-transparent bg-transparent px-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-subtle)] focus:border-[var(--accent)] focus:bg-[var(--bg-app)] focus:outline-none truncate"
          />

          <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

          {/* Undo / Redo */}
          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            className={toolbarBtnClass}
            title="Undo"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            className={toolbarBtnClass}
            title="Redo"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

          {/* Add Slide Layout Dropdown */}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button type="button" className={toolbarBtnClass}>
                <FilePlus2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Slide</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="start" sideOffset={6} className={menuContentClass}>
                <DropdownMenu.Item
                  onSelect={() => handleAddSlide("title")}
                  className={menuItemClass}
                >
                  <span>Title Slide</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => handleAddSlide("title-content")}
                  className={menuItemClass}
                >
                  <span>Title + Content</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => handleAddSlide("two-columns")}
                  className={menuItemClass}
                >
                  <span>Two Columns</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => handleAddSlide("blank")}
                  className={menuItemClass}
                >
                  <span>Blank Slide</span>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          {/* Insert Text Box */}
          <button
            type="button"
            onClick={handleInsertText}
            className={toolbarBtnClass}
            title="Insert Text Box"
          >
            <Type className="h-3.5 w-3.5" />
            <span>Text</span>
          </button>

          {/* Insert Shape Dropdown */}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button type="button" className={toolbarBtnClass} title="Insert Shape">
                <Shapes className="h-3.5 w-3.5" />
                <span>Shape</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="start" sideOffset={6} className={menuContentClass}>
                <DropdownMenu.Item
                  onSelect={() => handleInsertShape("rect")}
                  className={menuItemClass}
                >
                  <Square className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Rectangle</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => handleInsertShape("rounded")}
                  className={menuItemClass}
                >
                  <SquareRoundCorner className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Rounded Rectangle</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => handleInsertShape("ellipse")}
                  className={menuItemClass}
                >
                  <Circle className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Circle / Ellipse</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => handleInsertShape("line")}
                  className={menuItemClass}
                >
                  <Minus className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Line</span>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          {/* Insert Image */}
          <button
            type="button"
            onClick={() => void handleInsertImage()}
            className={toolbarBtnClass}
            title="Insert Image from Disk"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>Image</span>
          </button>

          <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

          {/* Theme Picker */}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button type="button" className={toolbarBtnClass} title="Slide Theme">
                <Palette className="h-3.5 w-3.5" />
                <span>{theme.name}</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="start" sideOffset={6} className={menuContentClass}>
                {SLIDE_THEMES.map((item) => (
                  <DropdownMenu.Item
                    key={item.id}
                    onSelect={() => handleApplyTheme(item.id)}
                    className={`${menuItemClass} justify-between ${
                      item.id === deck.themeId ? "bg-[var(--bg-active)] font-semibold" : ""
                    }`}
                  >
                    <span>{item.name}</span>
                    <span className="flex items-center gap-1">
                      {item.swatchColors.map((hex, i) => (
                        <span
                          key={i}
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          {/* Transition Selector */}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button type="button" className={toolbarBtnClass} title="Slide Transition">
                <Sparkles className="h-3.5 w-3.5" />
                <span className="capitalize">{deck.transition}</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="start" sideOffset={6} className={menuContentClass}>
                {(["none", "fade", "slide"] as SlideTransition[]).map((tr) => (
                  <DropdownMenu.Item
                    key={tr}
                    onSelect={() => handleSetTransition(tr)}
                    className={`${menuItemClass} capitalize ${
                      deck.transition === tr ? "bg-[var(--bg-active)] font-semibold" : ""
                    }`}
                  >
                    <span>{tr}</span>
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>

        {/* Right: Prominent Present Button */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPresenting(true)}
            className="flex h-7 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-foreground)] shadow-sm hover:bg-[var(--accent-hover)] transition cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Present</span>
          </button>
        </div>
      </header>

      {/* Main 3-Pane Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Slide Filmstrip Sidebar */}
        <aside className="no-print flex w-56 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Slides ({deck.slides.length})
            </span>
            <button
              type="button"
              onClick={() => handleAddSlide("title-content")}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)] transition cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>New Slide</span>
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-2.5">
            {deck.slides.map((slide, idx) => {
              const isActive = slide.id === activeSlide?.id;
              return (
                <div
                  key={slide.id}
                  onClick={() => handleSelectSlide(slide.id)}
                  className={`group rounded-lg border p-1.5 transition cursor-pointer ${
                    isActive
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-app)] hover:border-[var(--border-default)]"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between px-0.5">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                      {idx + 1}. {slide.title}
                    </span>
                    <div
                      className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleMoveSlide(slide.id, -1)}
                        disabled={idx === 0}
                        className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveSlide(slide.id, 1)}
                        disabled={idx === deck.slides.length - 1}
                        className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateSlide(slide.id)}
                        className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="Duplicate Slide"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlide(slide.id)}
                        disabled={deck.slides.length <= 1}
                        className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--danger)] disabled:opacity-30 cursor-pointer"
                        title="Delete Slide"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded border border-[var(--border-subtle)] shadow-xs">
                    <SlidePreviewStage
                      slide={slide}
                      themeId={deck.themeId}
                      scale={0.185}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Stage + Collapsible Speaker Notes */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {activeSlide && (
            <SlideCanvas
              slide={activeSlide}
              themeId={deck.themeId}
              selectedElementId={selectedElementId}
              onSelectElement={setSelectedElementId}
              onUpdateElement={handleUpdateElement}
              onDeleteElement={handleDeleteElement}
            />
          )}

          {/* Collapsible Speaker Notes Bar */}
          <section className="no-print shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => setNotesOpen((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <StickyNote className="h-3.5 w-3.5" />
                <span>Speaker Notes</span>
              </span>
              {notesOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
            {notesOpen && activeSlide && (
              <div className="px-4 pb-3">
                <textarea
                  value={activeSlide.notes}
                  onChange={(event) =>
                    updateActiveSlide((slide) => ({
                      ...slide,
                      notes: event.target.value,
                    }))
                  }
                  placeholder="Add presenter talking points for this slide..."
                  rows={3}
                  className="w-full resize-none rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-2 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            )}
          </section>
        </main>

        {/* Right Contextual Inspector Panel */}
        <aside className="no-print flex w-64 shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-y-auto">
          <div className="border-b border-[var(--border-subtle)] px-3.5 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {selectedElement
                ? `${selectedElement.type} Inspector`
                : "Slide Inspector"}
            </span>
          </div>

          {selectedElement ? (
            <div className="space-y-4 p-3.5 text-xs">
              {/* Position & Size */}
              <div>
                <div className="mb-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  Position &amp; Size
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["X", "x"],
                      ["Y", "y"],
                      ["W", "width"],
                      ["H", "height"],
                    ] as const
                  ).map(([label, field]) => (
                    <label
                      key={field}
                      className="flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 py-1"
                    >
                      <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                        {label}
                      </span>
                      <input
                        type="number"
                        value={Math.round(selectedElement[field])}
                        onChange={(event) => {
                          const val = Number(event.target.value);
                          if (!Number.isNaN(val)) {
                            handleUpdateElement(selectedElement.id, {
                              [field]:
                                field === "width" || field === "height"
                                  ? Math.max(8, val)
                                  : val,
                            });
                          }
                        }}
                        className="w-full bg-transparent text-right text-xs text-[var(--text-primary)] outline-none tabular-nums"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Typography Controls (Text elements) */}
              {selectedElement.type === "text" && (
                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                  <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Typography
                  </div>

                  {/* Font Size */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--text-muted)]">Size</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateElement(selectedElement.id, {
                            fontSize: Math.max(
                              10,
                              (selectedElement.fontSize ?? 20) - 2
                            ),
                          })
                        }
                        className="h-6 w-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        value={selectedElement.fontSize ?? 20}
                        onChange={(event) => {
                          const size = Number(event.target.value);
                          if (!Number.isNaN(size) && size >= 8 && size <= 160) {
                            handleUpdateElement(selectedElement.id, {
                              fontSize: size,
                            });
                          }
                        }}
                        className="h-6 w-12 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-center text-xs tabular-nums outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateElement(selectedElement.id, {
                            fontSize: Math.min(
                              160,
                              (selectedElement.fontSize ?? 20) + 2
                            ),
                          })
                        }
                        className="h-6 w-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Bold / Italic / Underline + Alignment */}
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateElement(selectedElement.id, {
                            fontWeight:
                              selectedElement.fontWeight === "bold"
                                ? "normal"
                                : "bold",
                          })
                        }
                        className={`flex h-7 w-7 items-center justify-center rounded border cursor-pointer ${
                          selectedElement.fontWeight === "bold"
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]"
                        }`}
                        title="Bold"
                      >
                        <Bold className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateElement(selectedElement.id, {
                            fontStyle:
                              selectedElement.fontStyle === "italic"
                                ? "normal"
                                : "italic",
                          })
                        }
                        className={`flex h-7 w-7 items-center justify-center rounded border cursor-pointer ${
                          selectedElement.fontStyle === "italic"
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]"
                        }`}
                        title="Italic"
                      >
                        <Italic className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateElement(selectedElement.id, {
                            textDecoration:
                              selectedElement.textDecoration === "underline"
                                ? "none"
                                : "underline",
                          })
                        }
                        className={`flex h-7 w-7 items-center justify-center rounded border cursor-pointer ${
                          selectedElement.textDecoration === "underline"
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]"
                        }`}
                        title="Underline"
                      >
                        <Underline className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {(
                        [
                          ["left", AlignLeft],
                          ["center", AlignCenter],
                          ["right", AlignRight],
                        ] as const
                      ).map(([align, Icon]) => (
                        <button
                          key={align}
                          type="button"
                          onClick={() =>
                            handleUpdateElement(selectedElement.id, {
                              textAlign: align,
                            })
                          }
                          className={`flex h-7 w-7 items-center justify-center rounded border cursor-pointer ${
                            (selectedElement.textAlign ?? "left") === align
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]"
                          }`}
                          title={`Align ${align}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Text Color */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Text Color
                      </span>
                      <input
                        type="color"
                        value={selectedElement.color ?? theme.primaryText}
                        onChange={(event) =>
                          handleUpdateElement(selectedElement.id, {
                            color: event.target.value,
                          })
                        }
                        className="h-6 w-8 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            handleUpdateElement(selectedElement.id, { color: hex })
                          }
                          className="h-4 w-4 rounded-full border border-black/15 cursor-pointer"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Fill & Stroke (Text or Shape) */}
              {selectedElement.type !== "image" && (
                <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                  <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Fill &amp; Stroke
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Fill Color
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateElement(selectedElement.id, {
                            bgColor: "transparent",
                          })
                        }
                        className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        None
                      </button>
                      <input
                        type="color"
                        value={
                          selectedElement.bgColor &&
                          selectedElement.bgColor !== "transparent"
                            ? selectedElement.bgColor
                            : theme.surface
                        }
                        onChange={(event) =>
                          handleUpdateElement(selectedElement.id, {
                            bgColor: event.target.value,
                          })
                        }
                        className="h-6 w-8 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                      />
                    </div>
                  </div>

                  {selectedElement.type === "shape" && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Stroke Color
                        </span>
                        <input
                          type="color"
                          value={selectedElement.strokeColor ?? theme.stroke}
                          onChange={(event) =>
                            handleUpdateElement(selectedElement.id, {
                              strokeColor: event.target.value,
                              strokeWidth: Math.max(
                                1,
                                selectedElement.strokeWidth ?? 1
                              ),
                            })
                          }
                          className="h-6 w-8 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Stroke Width
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={selectedElement.strokeWidth ?? 0}
                          onChange={(event) => {
                            const val = Number(event.target.value);
                            if (!Number.isNaN(val)) {
                              handleUpdateElement(selectedElement.id, {
                                strokeWidth: Math.max(0, Math.min(20, val)),
                              });
                            }
                          }}
                          className="h-6 w-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] text-center text-xs tabular-nums outline-none"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Opacity */}
              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Opacity
                  </span>
                  <span className="text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
                    {Math.round((selectedElement.opacity ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round((selectedElement.opacity ?? 1) * 100)}
                  onChange={(event) =>
                    handleUpdateElement(selectedElement.id, {
                      opacity: Number(event.target.value) / 100,
                    })
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              {/* Layering & Actions */}
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  <Layers className="h-3.5 w-3.5" />
                  <span>Arrange &amp; Actions</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleShiftLayer(selectedElement.id, "forward")
                    }
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 py-1.5 text-[11px] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    Bring Forward
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleShiftLayer(selectedElement.id, "backward")
                    }
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 py-1.5 text-[11px] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    Send Back
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateElement(selectedElement.id)}
                    className="flex items-center justify-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 py-1.5 text-[11px] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Duplicate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteElement(selectedElement.id)}
                    className="flex items-center justify-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 py-1.5 text-[11px] text-[var(--danger)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            activeSlide && (
              <div className="space-y-4 p-3.5 text-xs">
                {/* Slide Title */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Slide Label
                  </label>
                  <input
                    type="text"
                    value={activeSlide.title}
                    onChange={(event) =>
                      updateActiveSlide((slide) => ({
                        ...slide,
                        title: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                {/* Slide Background */}
                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Background
                    </span>
                    <div className="flex items-center gap-1.5">
                      {activeSlide.backgroundColor && (
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveSlide((slide) => ({
                              ...slide,
                              backgroundColor: undefined,
                            }))
                          }
                          className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          Theme
                        </button>
                      )}
                      <input
                        type="color"
                        value={activeSlide.backgroundColor || theme.background}
                        onChange={(event) =>
                          updateActiveSlide((slide) => ({
                            ...slide,
                            backgroundColor: event.target.value,
                          }))
                        }
                        className="h-6 w-8 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                      />
                    </div>
                  </div>
                </div>

                {/* Theme Picker Cards */}
                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                  <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Presentation Theme
                  </div>
                  <div className="space-y-1.5">
                    {SLIDE_THEMES.map((item) => {
                      const active = item.id === deck.themeId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleApplyTheme(item.id)}
                          className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left transition cursor-pointer ${
                            active
                              ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]"
                          }`}
                        >
                          <span className="font-medium text-[var(--text-primary)]">
                            {item.name}
                          </span>
                          <span className="flex items-center gap-1">
                            {item.swatchColors.map((hex, i) => (
                              <span
                                key={i}
                                className="h-3.5 w-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Transition */}
                <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                  <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Transition
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(["none", "fade", "slide"] as SlideTransition[]).map((tr) => (
                      <button
                        key={tr}
                        type="button"
                        onClick={() => handleSetTransition(tr)}
                        className={`rounded-md border py-1.5 text-[11px] font-medium capitalize transition cursor-pointer ${
                          deck.transition === tr
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                        }`}
                      >
                        {tr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )
          )}
        </aside>
      </div>

      {/* Fullscreen Slideshow Presenter Mode */}
      {isPresenting && (
        <PresentationOverlay
          deck={deck}
          initialSlideIndex={activeSlideIndex}
          onExit={() => setIsPresenting(false)}
        />
      )}
    </div>
  );
}
