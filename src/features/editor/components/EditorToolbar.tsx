import type { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  BookOpen,
  Check,
  CheckSquare,
  ChevronDown,
  Code,
  Code2,
  Columns2,
  Eraser,
  FileText,
  Focus,
  Highlighter,
  History,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTree,
  MessageSquare,
  Minus,
  Monitor,
  Moon,
  Paintbrush,
  Palette,
  Quote,
  Ruler,
  Scissors,
  ScrollText,
  Smile,
  Strikethrough,
  Subscript as SubscriptIcon,
  Sun,
  Superscript as SuperscriptIcon,
  Table as TableIcon,
  Trash2,
  Underline,
  Unlink,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  IconButton,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui";
import type { FormatPainterMarks, RibbonTab } from "@/features/editor/types";
import { PAGE_DIMENSIONS_MM } from "@/features/editor/utils/pageLayout";
import type {
  LeftSidebarPanel,
  RightSidebarPanel,
} from "@/stores/useWorkspaceStore";
import type {
  DocumentTab,
  EditorTheme,
  PageSettings,
  PageSize,
  ToolbarMode,
} from "@/types/document";

interface EditorToolbarProps {
  editor: Editor | null;
  activeTab: DocumentTab;
  toolbarMode: ToolbarMode;
  theme: EditorTheme;
  pagelessMode: boolean;
  showRuler: boolean;
  leftSidebar: LeftSidebarPanel;
  rightSidebar: RightSidebarPanel;
  formatPainterActive: boolean;
  onToggleFormatPainter: (marks: FormatPainterMarks | null) => void;
  onInsertImage: () => void;
  onUpdatePageSettings: (patch: Partial<PageSettings>) => void;
  onSetPagelessMode: (pageless: boolean) => void;
  onSetZoom: (zoom: number) => void;
  onToggleRuler: () => void;
  onToggleLeftSidebar: (panel: Exclude<LeftSidebarPanel, "none">) => void;
  onToggleRightSidebar: (panel: Exclude<RightSidebarPanel, "none">) => void;
  onSetTheme: (theme: EditorTheme) => void;
  onSetToolbarMode: (mode: ToolbarMode) => void;
}

const FONT_FAMILIES: { label: string; value: string }[] = [
  { label: "Inter", value: "Inter, sans-serif" },
  { label: "System Sans", value: "-apple-system, BlinkMacSystemFont, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Merriweather", value: "Merriweather, Georgia, serif" },
  { label: "Times New Roman", value: '"Times New Roman", Times, serif' },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "JetBrains Mono", value: '"JetBrains Mono", monospace' },
];

const FONT_SIZES = [
  "8pt",
  "9pt",
  "10pt",
  "11pt",
  "12pt",
  "14pt",
  "16pt",
  "18pt",
  "20pt",
  "24pt",
  "28pt",
  "32pt",
  "36pt",
  "48pt",
  "72pt",
];

const LINE_SPACINGS = [
  { label: "Single (1.0)", value: "1.0" },
  { label: "Tight (1.15)", value: "1.15" },
  { label: "Normal (1.5)", value: "1.5" },
  { label: "Relaxed (1.6)", value: "1.6" },
  { label: "Double (2.0)", value: "2.0" },
];

const TEXT_COLORS = [
  "#0f172a",
  "#475569",
  "#dc2626",
  "#ea580c",
  "#d97706",
  "#16a34a",
  "#0284c7",
  "#4f46e5",
  "#9333ea",
  "#db2777",
];

const HIGHLIGHT_COLORS = [
  "#fef08a",
  "#fed7aa",
  "#fecaca",
  "#bbf7d0",
  "#bfdbfe",
  "#e9d5ff",
  "#fbcfe8",
  "#e2e8f0",
];

const SPECIAL_CHARS = [
  "—",
  "–",
  "…",
  "©",
  "®",
  "™",
  "§",
  "¶",
  "•",
  "→",
  "←",
  "↔",
  "±",
  "×",
  "÷",
  "≠",
  "≤",
  "≥",
  "°",
  "€",
  "£",
  "¥",
  "✓",
  "★",
  "✨",
  "📌",
  "💡",
  "⚠️",
  "✅",
  "🚀",
];

const MARGIN_PRESETS: {
  id: string;
  label: string;
  mm: number;
}[] = [
  { id: "normal", label: "Normal (25mm)", mm: 25.4 },
  { id: "narrow", label: "Narrow (13mm)", mm: 12.7 },
  { id: "wide", label: "Wide (38mm)", mm: 38.1 },
];

function Divider() {
  return <span className="mx-1 h-4 w-px shrink-0 bg-[var(--border-subtle)]" />;
}

function captureFormatPainterMarks(editor: Editor): FormatPainterMarks {
  const textStyle = editor.getAttributes("textStyle");
  const highlight = editor.getAttributes("highlight");
  return {
    bold: editor.isActive("bold"),
    italic: editor.isActive("italic"),
    underline: editor.isActive("underline"),
    strike: editor.isActive("strike"),
    code: editor.isActive("code"),
    color: typeof textStyle.color === "string" ? textStyle.color : null,
    highlight: typeof highlight.color === "string" ? highlight.color : null,
    fontFamily:
      typeof textStyle.fontFamily === "string" ? textStyle.fontFamily : null,
    fontSize:
      typeof textStyle.fontSize === "string" ? textStyle.fontSize : null,
  };
}

function TableGridPicker({
  onSelect,
}: {
  onSelect: (rows: number, cols: number) => void;
}) {
  const [hover, setHover] = useState<{ r: number; c: number }>({ r: 3, c: 3 });

  return (
    <div className="w-44">
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)]">
        <span>Insert Table</span>
        <span className="font-mono text-[var(--accent)]">
          {hover.r} × {hover.c}
        </span>
      </div>
      <div className="grid grid-cols-6 gap-1">
        {Array.from({ length: 36 }).map((_, idx) => {
          const r = Math.floor(idx / 6) + 1;
          const c = (idx % 6) + 1;
          const active = r <= hover.r && c <= hover.c;
          return (
            <button
              key={`${r}-${c}`}
              type="button"
              onMouseEnter={() => setHover({ r, c })}
              onClick={() => onSelect(r, c)}
              aria-label={`Insert ${r} by ${c} table`}
              className={`h-5 w-5 cursor-pointer rounded-xs border transition-colors ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--accent)]"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

function LinkPopoverButton({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");

  const handleOpenChange = (next: boolean) => {
    if (next) {
      const existing = editor.getAttributes("link").href;
      setUrl(typeof existing === "string" ? existing : "");
    }
    setOpen(next);
  };

  const apply = () => {
    const trimmed = url.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const href = /^https?:\/\/|^mailto:/i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    }
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <IconButton label="Insert Link" active={editor.isActive("link")}>
          <Link2 className="h-3.5 w-3.5" />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent className="w-72">
        <div className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
          Insert / Edit Link
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                apply();
              }
            }}
            placeholder="https://example.com"
            autoFocus
            className="h-8 flex-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={apply}
            className="inline-flex h-8 cursor-pointer items-center justify-center rounded-lg bg-[var(--accent)] px-2.5 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          {editor.isActive("link") ? (
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().unsetLink().run();
                setOpen(false);
              }}
              title="Remove link"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--danger)] hover:bg-[var(--bg-hover)]"
            >
              <Unlink className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function EditorToolbar({
  editor,
  activeTab,
  toolbarMode,
  theme,
  pagelessMode,
  showRuler,
  leftSidebar,
  rightSidebar,
  formatPainterActive,
  onToggleFormatPainter,
  onInsertImage,
  onUpdatePageSettings,
  onSetPagelessMode,
  onSetZoom,
  onToggleRuler,
  onToggleLeftSidebar,
  onToggleRightSidebar,
  onSetTheme,
  onSetToolbarMode,
}: EditorToolbarProps) {
  const [ribbonTab, setRibbonTab] = useState<RibbonTab>("home");
  const [tablePopoverOpen, setTablePopoverOpen] = useState(false);
  const [, setEditorTick] = useState(0);

  useEffect(() => {
    if (!editor) return;
    const bump = () => setEditorTick((t) => (t + 1) % 100000);
    editor.on("selectionUpdate", bump);
    editor.on("transaction", bump);
    return () => {
      editor.off("selectionUpdate", bump);
      editor.off("transaction", bump);
    };
  }, [editor]);

  if (toolbarMode === "focus" || !editor) {
    return null;
  }

  const currentHeadingLabel = editor.isActive("heading", { level: 1 })
    ? "Heading 1"
    : editor.isActive("heading", { level: 2 })
      ? "Heading 2"
      : editor.isActive("heading", { level: 3 })
        ? "Heading 3"
        : editor.isActive("heading", { level: 4 })
          ? "Heading 4"
          : "Normal";

  const activeFontFamilyAttr = editor.getAttributes("textStyle").fontFamily;
  const currentFontLabel =
    FONT_FAMILIES.find((f) => f.value === activeFontFamilyAttr)?.label ??
    "Inter";

  const activeFontSizeAttr = editor.getAttributes("textStyle").fontSize;
  const currentFontSize =
    typeof activeFontSizeAttr === "string" && activeFontSizeAttr
      ? activeFontSizeAttr
      : "11pt";

  const activeColorAttr = editor.getAttributes("textStyle").color;
  const currentColor =
    typeof activeColorAttr === "string" ? activeColorAttr : "var(--text-primary)";

  const inTable = editor.isActive("table");
  const { pageSettings } = activeTab;

  const formattingControls = (
    <div className="flex flex-wrap items-center gap-0.5">
      {/* Heading / Block Style */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="inline-flex h-7 min-w-[92px] cursor-pointer items-center justify-between gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <span className="truncate">{currentHeadingLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-44">
          <DropdownMenuItem
            onSelect={() => editor.chain().focus().setParagraph().run()}
          >
            <span className="text-xs">Normal Text</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              editor.chain().focus().toggleHeading({ level: 1 }).run()
            }
          >
            <span className="text-base font-bold">Heading 1</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
          >
            <span className="text-sm font-semibold">Heading 2</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              editor.chain().focus().toggleHeading({ level: 3 }).run()
            }
          >
            <span className="text-[13px] font-semibold">Heading 3</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              editor.chain().focus().toggleHeading({ level: 4 }).run()
            }
          >
            <span className="text-xs font-semibold">Heading 4</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Font Family */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="inline-flex h-7 min-w-[96px] cursor-pointer items-center justify-between gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <span className="truncate">{currentFontLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-48">
          {FONT_FAMILIES.map((font) => (
            <DropdownMenuItem
              key={font.label}
              onSelect={() =>
                editor.chain().focus().setFontFamily(font.value).run()
              }
            >
              <span style={{ fontFamily: font.value }}>{font.label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Font Size */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="inline-flex h-7 w-16 cursor-pointer items-center justify-between gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2 font-mono text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <span>{currentFontSize}</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-64 w-24 overflow-y-auto">
          {FONT_SIZES.map((sz) => (
            <DropdownMenuItem
              key={sz}
              onSelect={() => editor.chain().focus().setFontSize(sz).run()}
            >
              <span className="font-mono text-xs">{sz}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Divider />

      {/* Basic Marks */}
      <IconButton
        label="Bold"
        shortcut="⌘B"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Italic"
        shortcut="⌘I"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Underline"
        shortcut="⌘U"
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <Underline className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Strikethrough"
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <Strikethrough className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Inline Code"
        active={editor.isActive("code")}
        onClick={() => editor.chain().focus().toggleCode().run()}
      >
        <Code className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Subscript"
        active={editor.isActive("subscript")}
        onClick={() => editor.chain().focus().toggleSubscript().run()}
      >
        <SubscriptIcon className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Superscript"
        active={editor.isActive("superscript")}
        onClick={() => editor.chain().focus().toggleSuperscript().run()}
      >
        <SuperscriptIcon className="h-3.5 w-3.5" />
      </IconButton>

      <Divider />

      {/* Text Color Popover */}
      <Popover>
        <PopoverTrigger asChild>
          <IconButton label="Text Color">
            <span className="flex flex-col items-center">
              <Palette className="h-3.5 w-3.5" />
              <span
                style={{ backgroundColor: currentColor }}
                className="mt-0.5 h-0.5 w-3.5 rounded-full"
              />
            </span>
          </IconButton>
        </PopoverTrigger>
        <PopoverContent className="w-48">
          <div className="mb-2 flex items-center justify-between text-xs font-medium">
            <span>Text Color</span>
            <button
              type="button"
              onClick={() => editor.chain().focus().unsetColor().run()}
              className="cursor-pointer text-[11px] text-[var(--accent)] hover:underline"
            >
              Reset
            </button>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {TEXT_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => editor.chain().focus().setColor(hex).run()}
                style={{ backgroundColor: hex }}
                aria-label={`Set text color ${hex}`}
                className="h-6 w-6 cursor-pointer rounded-md border border-black/10 transition-transform hover:scale-110"
              />
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {/* Highlight Color Popover */}
      <Popover>
        <PopoverTrigger asChild>
          <IconButton label="Highlight" active={editor.isActive("highlight")}>
            <Highlighter className="h-3.5 w-3.5" />
          </IconButton>
        </PopoverTrigger>
        <PopoverContent className="w-48">
          <div className="mb-2 flex items-center justify-between text-xs font-medium">
            <span>Highlight</span>
            <button
              type="button"
              onClick={() => editor.chain().focus().unsetHighlight().run()}
              className="cursor-pointer text-[11px] text-[var(--accent)] hover:underline"
            >
              None
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {HIGHLIGHT_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() =>
                  editor.chain().focus().toggleHighlight({ color: hex }).run()
                }
                style={{ backgroundColor: hex }}
                aria-label={`Highlight ${hex}`}
                className="h-6 w-full cursor-pointer rounded-md border border-black/10 transition-transform hover:scale-105"
              />
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <Divider />

      {/* Alignment */}
      <IconButton
        label="Align Left"
        active={editor.isActive({ textAlign: "left" })}
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
      >
        <AlignLeft className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Align Center"
        active={editor.isActive({ textAlign: "center" })}
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
      >
        <AlignCenter className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Align Right"
        active={editor.isActive({ textAlign: "right" })}
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
      >
        <AlignRight className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Justify"
        active={editor.isActive({ textAlign: "justify" })}
        onClick={() => editor.chain().focus().setTextAlign("justify").run()}
      >
        <AlignJustify className="h-3.5 w-3.5" />
      </IconButton>

      {/* Line Spacing */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title="Line Spacing"
            className="inline-flex h-7 cursor-pointer items-center gap-0.5 rounded-md px-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <span>{pageSettings.lineSpacing}×</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-40">
          {LINE_SPACINGS.map((ls) => (
            <DropdownMenuItem
              key={ls.value}
              onSelect={() => {
                editor.chain().focus().setLineHeight(ls.value).run();
                onUpdatePageSettings({ lineSpacing: Number(ls.value) });
              }}
            >
              <span>{ls.label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Divider />

      {/* Lists & Indentation */}
      <IconButton
        label="Bullet List"
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Numbered List"
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Checklist"
        active={editor.isActive("taskList")}
        onClick={() => editor.chain().focus().toggleTaskList().run()}
      >
        <CheckSquare className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Decrease Indent"
        onClick={() => editor.chain().focus().outdent().run()}
      >
        <IndentDecrease className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Increase Indent"
        onClick={() => editor.chain().focus().indent().run()}
      >
        <IndentIncrease className="h-3.5 w-3.5" />
      </IconButton>

      <Divider />

      {/* Link, Image, Table (in Compact mode) */}
      <LinkPopoverButton editor={editor} />

      {toolbarMode === "compact" ? (
        <>
          <IconButton label="Insert Image" onClick={onInsertImage}>
            <ImageIcon className="h-3.5 w-3.5" />
          </IconButton>
          <Popover open={tablePopoverOpen} onOpenChange={setTablePopoverOpen}>
            <PopoverTrigger asChild>
              <IconButton label="Insert Table">
                <TableIcon className="h-3.5 w-3.5" />
              </IconButton>
            </PopoverTrigger>
            <PopoverContent>
              <TableGridPicker
                onSelect={(rows, cols) => {
                  editor
                    .chain()
                    .focus()
                    .insertTable({ rows, cols, withHeaderRow: true })
                    .run();
                  setTablePopoverOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>
          <Divider />
        </>
      ) : null}

      {/* Format Painter & Clear Formatting */}
      <IconButton
        label={
          formatPainterActive
            ? "Format Painter active (select text to apply)"
            : "Format Painter"
        }
        active={formatPainterActive}
        onClick={() =>
          onToggleFormatPainter(
            formatPainterActive ? null : captureFormatPainterMarks(editor)
          )
        }
      >
        <Paintbrush className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Clear Formatting"
        onClick={() =>
          editor.chain().focus().unsetAllMarks().clearNodes().run()
        }
      >
        <Eraser className="h-3.5 w-3.5" />
      </IconButton>
    </div>
  );

  return (
    <div className="no-print shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] select-none">
      {/* Ribbon Tab Header */}
      {toolbarMode === "ribbon" ? (
        <div className="flex items-center gap-1 border-b border-[var(--border-subtle)]/70 px-3 pt-1">
          {(["home", "insert", "layout", "view"] as const).map((tabKey) => {
            const active = ribbonTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setRibbonTab(tabKey)}
                className={`relative cursor-pointer rounded-t-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  active
                    ? "text-[var(--accent)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tabKey}
                {active ? (
                  <span className="absolute right-1.5 bottom-0 left-1.5 h-0.5 rounded-full bg-[var(--accent)]" />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Main Toolbar Body */}
      <div className="px-3 py-1.5">
        {toolbarMode === "compact" || ribbonTab === "home"
          ? formattingControls
          : null}

        {toolbarMode === "ribbon" && ribbonTab === "insert" ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <Popover open={tablePopoverOpen} onOpenChange={setTablePopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <TableIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Table</span>
                </button>
              </PopoverTrigger>
              <PopoverContent>
                <TableGridPicker
                  onSelect={(rows, cols) => {
                    editor
                      .chain()
                      .focus()
                      .insertTable({ rows, cols, withHeaderRow: true })
                      .run();
                    setTablePopoverOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>

            <RibbonPillButton onClick={onInsertImage}>
              <ImageIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Image</span>
            </RibbonPillButton>

            <LinkPopoverButton editor={editor} />

            <Divider />

            <RibbonPillButton
              onClick={() => editor.chain().focus().setPageBreak().run()}
            >
              <Scissors className="h-3.5 w-3.5" />
              <span>Page Break</span>
            </RibbonPillButton>

            <RibbonPillButton
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
            >
              <Minus className="h-3.5 w-3.5" />
              <span>Divider</span>
            </RibbonPillButton>

            <RibbonPillButton
              active={editor.isActive("codeBlock")}
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Code Block</span>
            </RibbonPillButton>

            <RibbonPillButton
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <Quote className="h-3.5 w-3.5" />
              <span>Blockquote</span>
            </RibbonPillButton>

            <Divider />

            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <Smile className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Symbols & Emoji</span>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-64">
                <div className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
                  Insert Symbol
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {SPECIAL_CHARS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() =>
                        editor.chain().focus().insertContent(ch).run()
                      }
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-sm hover:bg-[var(--bg-hover)]"
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        ) : null}

        {toolbarMode === "ribbon" && ribbonTab === "layout" ? (
          <div className="flex flex-wrap items-center gap-2">
            {/* Page vs Pageless */}
            <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
              <button
                type="button"
                onClick={() => onSetPagelessMode(false)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
                  !pagelessMode
                    ? "bg-[var(--bg-surface)] text-[var(--accent)] shadow-2xs"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <FileText className="h-3 w-3" />
                <span>Page</span>
              </button>
              <button
                type="button"
                onClick={() => onSetPagelessMode(true)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
                  pagelessMode
                    ? "bg-[var(--bg-surface)] text-[var(--accent)] shadow-2xs"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <ScrollText className="h-3 w-3" />
                <span>Pageless</span>
              </button>
            </div>

            {/* Page Size */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <span className="uppercase">{pageSettings.size}</span>
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-48">
                {(Object.keys(PAGE_DIMENSIONS_MM) as PageSize[]).map((sz) => (
                  <DropdownMenuItem
                    key={sz}
                    onSelect={() => onUpdatePageSettings({ size: sz })}
                  >
                    <span>{PAGE_DIMENSIONS_MM[sz].label}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Orientation */}
            <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
              {(["portrait", "landscape"] as const).map((orient) => (
                <button
                  key={orient}
                  type="button"
                  onClick={() => onUpdatePageSettings({ orientation: orient })}
                  className={`cursor-pointer rounded-md px-2 py-0.5 text-xs font-medium capitalize ${
                    pageSettings.orientation === orient
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {orient}
                </button>
              ))}
            </div>

            {/* Margins */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <span>Margins</span>
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-44">
                {MARGIN_PRESETS.map((preset) => (
                  <DropdownMenuItem
                    key={preset.id}
                    onSelect={() =>
                      onUpdatePageSettings({
                        margins: {
                          top: preset.mm,
                          right: preset.mm,
                          bottom: preset.mm,
                          left: preset.mm,
                        },
                      })
                    }
                  >
                    <span>{preset.label}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Columns */}
            <RibbonPillButton
              active={pageSettings.columns === 2}
              onClick={() =>
                onUpdatePageSettings({
                  columns: pageSettings.columns === 1 ? 2 : 1,
                })
              }
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span>{pageSettings.columns === 2 ? "2 Columns" : "1 Column"}</span>
            </RibbonPillButton>

            <Divider />

            {/* Header / Footer / Page Numbers */}
            <input
              type="text"
              value={pageSettings.headerText}
              onChange={(e) =>
                onUpdatePageSettings({ headerText: e.target.value })
              }
              placeholder="Header text…"
              className="h-7 w-32 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <input
              type="text"
              value={pageSettings.footerText}
              onChange={(e) =>
                onUpdatePageSettings({ footerText: e.target.value })
              }
              placeholder="Footer text…"
              className="h-7 w-32 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={pageSettings.showPageNumbers}
                onChange={(e) =>
                  onUpdatePageSettings({ showPageNumbers: e.target.checked })
                }
                className="accent-[var(--accent)]"
              />
              <span>Page #</span>
            </label>
          </div>
        ) : null}

        {toolbarMode === "ribbon" && ribbonTab === "view" ? (
          <div className="flex flex-wrap items-center gap-2">
            {/* Zoom */}
            <div className="flex items-center gap-1">
              <IconButton
                label="Zoom Out"
                onClick={() => onSetZoom(activeTab.zoom - 10)}
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </IconButton>
              <button
                type="button"
                onClick={() => onSetZoom(100)}
                className="h-7 cursor-pointer rounded-md border border-[var(--border-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                {activeTab.zoom}%
              </button>
              <IconButton
                label="Zoom In"
                onClick={() => onSetZoom(activeTab.zoom + 10)}
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </IconButton>
            </div>

            <Divider />

            <RibbonPillButton active={showRuler} onClick={onToggleRuler}>
              <Ruler className="h-3.5 w-3.5" />
              <span>Ruler</span>
            </RibbonPillButton>
            <RibbonPillButton
              active={leftSidebar === "outline"}
              onClick={() => onToggleLeftSidebar("outline")}
            >
              <ListTree className="h-3.5 w-3.5" />
              <span>Outline</span>
            </RibbonPillButton>
            <RibbonPillButton
              active={rightSidebar === "comments"}
              onClick={() => onToggleRightSidebar("comments")}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Comments</span>
            </RibbonPillButton>
            <RibbonPillButton
              active={rightSidebar === "history"}
              onClick={() => onToggleRightSidebar("history")}
            >
              <History className="h-3.5 w-3.5" />
              <span>History</span>
            </RibbonPillButton>
            <RibbonPillButton onClick={() => onSetToolbarMode("focus")}>
              <Focus className="h-3.5 w-3.5" />
              <span>Focus Mode</span>
            </RibbonPillButton>

            <Divider />

            {/* Theme Cards */}
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "system", label: "System", icon: <Monitor className="h-3 w-3" /> },
                  { id: "light", label: "Light", icon: <Sun className="h-3 w-3" /> },
                  { id: "sepia", label: "Sepia", icon: <BookOpen className="h-3 w-3" /> },
                  { id: "dark", label: "Dark", icon: <Moon className="h-3 w-3" /> },
                ] as { id: EditorTheme; label: string; icon: React.ReactNode }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSetTheme(item.id)}
                  className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                    theme === item.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Contextual Table Bar */}
      {inTable ? (
        <div className="flex flex-wrap items-center gap-1 border-t border-[var(--border-subtle)] bg-[var(--accent-soft)]/50 px-3 py-1 text-[11px]">
          <span className="mr-1.5 font-semibold text-[var(--accent)]">
            Table:
          </span>
          <TableActionBtn
            onClick={() => editor.chain().focus().addRowBefore().run()}
          >
            + Row Above
          </TableActionBtn>
          <TableActionBtn
            onClick={() => editor.chain().focus().addRowAfter().run()}
          >
            + Row Below
          </TableActionBtn>
          <TableActionBtn
            onClick={() => editor.chain().focus().deleteRow().run()}
          >
            Delete Row
          </TableActionBtn>
          <Divider />
          <TableActionBtn
            onClick={() => editor.chain().focus().addColumnBefore().run()}
          >
            + Col Left
          </TableActionBtn>
          <TableActionBtn
            onClick={() => editor.chain().focus().addColumnAfter().run()}
          >
            + Col Right
          </TableActionBtn>
          <TableActionBtn
            onClick={() => editor.chain().focus().deleteColumn().run()}
          >
            Delete Col
          </TableActionBtn>
          <Divider />
          <TableActionBtn
            onClick={() => editor.chain().focus().mergeCells().run()}
          >
            Merge
          </TableActionBtn>
          <TableActionBtn
            onClick={() => editor.chain().focus().splitCell().run()}
          >
            Split
          </TableActionBtn>
          <TableActionBtn
            onClick={() => editor.chain().focus().toggleHeaderRow().run()}
          >
            Header Row
          </TableActionBtn>
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteTable().run()}
            className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 font-medium text-[var(--danger)] hover:bg-[var(--danger)]/10"
          >
            <Trash2 className="h-3 w-3" />
            <span>Delete Table</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

function RibbonPillButton({
  active = false,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
        active
          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
      }`}
    >
      {children}
    </button>
  );
}

function TableActionBtn({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cursor-pointer rounded px-2 py-0.5 font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface)]"
    >
      {children}
    </button>
  );
}
