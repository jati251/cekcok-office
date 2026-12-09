import type { Editor } from "@tiptap/react";
import {
  CheckSquare,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  List,
  ListOrdered,
  Minus,
  Quote,
  Scissors,
  Table as TableIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

interface SlashCommandItem {
  id: string;
  label: string;
  description: string;
  keywords: string[];
  icon: ReactNode;
  run: (editor: Editor, onInsertImage: () => void) => void;
}

const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: "h1",
    label: "Heading 1",
    description: "Large section heading",
    keywords: ["h1", "heading", "title"],
    icon: <Heading1 className="h-4 w-4" />,
    run: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    id: "h2",
    label: "Heading 2",
    description: "Medium section heading",
    keywords: ["h2", "heading", "subtitle"],
    icon: <Heading2 className="h-4 w-4" />,
    run: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    id: "h3",
    label: "Heading 3",
    description: "Small subsection heading",
    keywords: ["h3", "heading", "subheading"],
    icon: <Heading3 className="h-4 w-4" />,
    run: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: "bullet",
    label: "Bullet List",
    description: "Simple unordered list",
    keywords: ["ul", "list", "bullet", "points"],
    icon: <List className="h-4 w-4" />,
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    id: "ordered",
    label: "Numbered List",
    description: "Ordered list with numbers",
    keywords: ["ol", "list", "number", "ordered"],
    icon: <ListOrdered className="h-4 w-4" />,
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    id: "task",
    label: "Checklist",
    description: "Interactive to-do task list",
    keywords: ["todo", "task", "check", "checklist"],
    icon: <CheckSquare className="h-4 w-4" />,
    run: (editor) => editor.chain().focus().toggleTaskList().run(),
  },
  {
    id: "table",
    label: "Table (3×3)",
    description: "Insert a resizable 3×3 table",
    keywords: ["table", "grid", "rows", "columns"],
    icon: <TableIcon className="h-4 w-4" />,
    run: (editor) =>
      editor
        .chain()
        .focus()
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run(),
  },
  {
    id: "quote",
    label: "Blockquote",
    description: "Highlighted callout or quote",
    keywords: ["quote", "blockquote", "callout"],
    icon: <Quote className="h-4 w-4" />,
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    id: "code",
    label: "Code Block",
    description: "Syntax-highlighted code snippet",
    keywords: ["code", "codeblock", "pre", "snippet"],
    icon: <Code2 className="h-4 w-4" />,
    run: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
  {
    id: "image",
    label: "Image",
    description: "Insert an image from disk",
    keywords: ["image", "photo", "picture", "img"],
    icon: <ImageIcon className="h-4 w-4" />,
    run: (_editor, onInsertImage) => onInsertImage(),
  },
  {
    id: "divider",
    label: "Divider",
    description: "Horizontal separator line",
    keywords: ["hr", "divider", "line", "separator"],
    icon: <Minus className="h-4 w-4" />,
    run: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
  {
    id: "pagebreak",
    label: "Page Break",
    description: "Start following content on a new page",
    keywords: ["page", "break", "pagebreak", "print"],
    icon: <Scissors className="h-4 w-4" />,
    run: (editor) => editor.chain().focus().setPageBreak().run(),
  },
];

interface SlashTriggerState {
  query: string;
  range: { from: number; to: number };
  top: number;
  left: number;
}

interface SlashCommandMenuProps {
  editor: Editor;
  onInsertImage: () => void;
}

function detectSlashTrigger(editor: Editor): SlashTriggerState | null {
  const { selection } = editor.state;
  if (!selection.empty) return null;
  if (editor.isActive("codeBlock")) return null;

  const { $from, from } = selection;
  const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, "\ufffc");
  const match = textBefore.match(/(?:^|\s)\/([a-zA-Z0-9-]*)$/);
  if (!match) return null;

  const query = match[1] ?? "";
  const slashLength = query.length + 1;
  const rangeFrom = from - slashLength;

  try {
    const coords = editor.view.coordsAtPos(from);
    const menuWidth = 264;
    const menuMaxHeight = 320;
    const clampedLeft = Math.min(
      Math.max(12, coords.left),
      window.innerWidth - menuWidth - 12
    );
    const spaceBelow = window.innerHeight - coords.bottom;
    const top =
      spaceBelow < menuMaxHeight && coords.top > menuMaxHeight
        ? coords.top - menuMaxHeight - 8
        : coords.bottom + 8;

    return {
      query,
      range: { from: rangeFrom, to: from },
      top,
      left: clampedLeft,
    };
  } catch {
    return null;
  }
}

export function SlashCommandMenu({
  editor,
  onInsertImage,
}: SlashCommandMenuProps) {
  const [trigger, setTrigger] = useState<SlashTriggerState | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const dismissedAtRef = useRef<number | null>(null);

  const filteredItems = useMemo(() => {
    if (!trigger) return [];
    const q = trigger.query.trim().toLowerCase();
    if (!q) return SLASH_COMMANDS;
    return SLASH_COMMANDS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.includes(q))
    );
  }, [trigger]);

  const safeIndex =
    filteredItems.length > 0 ? selectedIndex % filteredItems.length : 0;

  const executeItem = (item: SlashCommandItem, activeTrigger: SlashTriggerState) => {
    editor
      .chain()
      .focus()
      .deleteRange(activeTrigger.range)
      .run();
    item.run(editor, onInsertImage);
    setTrigger(null);
    setSelectedIndex(0);
  };

  useEffect(() => {
    const handleSync = () => {
      const next = detectSlashTrigger(editor);
      if (next && dismissedAtRef.current === next.range.from) {
        return;
      }
      if (!next) {
        dismissedAtRef.current = null;
      }
      setTrigger(next);
      setSelectedIndex(0);
    };

    editor.on("update", handleSync);
    editor.on("selectionUpdate", handleSync);
    return () => {
      editor.off("update", handleSync);
      editor.off("selectionUpdate", handleSync);
    };
  }, [editor]);

  useEffect(() => {
    if (!trigger) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismissedAtRef.current = trigger.range.from;
        setTrigger(null);
        return;
      }
      if (filteredItems.length === 0) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedIndex(
          (prev) => (prev - 1 + filteredItems.length) % filteredItems.length
        );
      } else if (event.key === "Enter") {
        event.preventDefault();
        const item = filteredItems[safeIndex];
        if (item) {
          executeItem(item, trigger);
        }
      }
    };

    const dom = editor.view.dom;
    dom.addEventListener("keydown", handleKeyDown, true);
    return () => {
      dom.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [editor, trigger, filteredItems, safeIndex]);

  if (!trigger) {
    return null;
  }

  return (
    <div
      style={{ top: trigger.top, left: trigger.left }}
      className="no-print fixed z-50 w-66 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)]"
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="border-b border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        Insert Block
      </div>
      <div className="max-h-72 overflow-y-auto p-1.5">
        {filteredItems.length === 0 ? (
          <div className="px-3 py-4 text-center text-xs text-[var(--text-muted)]">
            No matching commands
          </div>
        ) : (
          filteredItems.map((item, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => executeItem(item, trigger)}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  isSelected
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                    isSelected
                      ? "border-[var(--accent)]/30 bg-[var(--bg-surface)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  }`}
                >
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium leading-tight">
                    {item.label}
                  </span>
                  <span className="block truncate text-[11px] text-[var(--text-muted)]">
                    {item.description}
                  </span>
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
