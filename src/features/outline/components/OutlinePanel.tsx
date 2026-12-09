import { useEffect, useMemo, useState } from "react";
import type { Editor } from "@tiptap/react";
import { ListTree, X } from "lucide-react";
import type { OutlineHeading } from "@/types/document";

interface OutlinePanelProps {
  editor: Editor | null;
  onClose: () => void;
}

function extractHeadings(editor: Editor | null): OutlineHeading[] {
  if (!editor) return [];
  const headings: OutlineHeading[] = [];
  let index = 0;

  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === "heading") {
      const level = Number(node.attrs.level ?? 1);
      const text = node.textContent.trim();
      headings.push({
        id: `heading-${index}-${pos}`,
        level: Math.min(6, Math.max(1, level)),
        text: text || `Untitled Heading ${level}`,
        pos,
      });
      index += 1;
    }
  });

  return headings;
}

function getIndentClass(level: number): string {
  switch (level) {
    case 1:
      return "pl-2 font-semibold";
    case 2:
      return "pl-5 font-medium";
    case 3:
      return "pl-8";
    case 4:
      return "pl-11 text-xs";
    case 5:
      return "pl-14 text-xs";
    default:
      return "pl-16 text-xs";
  }
}

export function OutlinePanel({ editor, onClose }: OutlinePanelProps) {
  const [revision, setRevision] = useState(0);
  const [cursorPos, setCursorPos] = useState(0);

  useEffect(() => {
    if (!editor) return;

    const handleUpdate = () => {
      setRevision((r) => r + 1);
      setCursorPos(editor.state.selection.from);
    };

    const handleSelection = () => {
      setCursorPos(editor.state.selection.from);
    };

    editor.on("update", handleUpdate);
    editor.on("selectionUpdate", handleSelection);

    return () => {
      editor.off("update", handleUpdate);
      editor.off("selectionUpdate", handleSelection);
    };
  }, [editor]);

  const headings = useMemo(() => {
    void revision;
    return extractHeadings(editor);
  }, [editor, revision]);

  const activeHeadingId = useMemo(() => {
    let active: string | null = null;
    for (const heading of headings) {
      if (heading.pos <= cursorPos) {
        active = heading.id;
      } else {
        break;
      }
    }
    return active;
  }, [headings, cursorPos]);

  const handleSelectHeading = (heading: OutlineHeading) => {
    if (!editor) return;
    const targetPos = Math.min(heading.pos + 1, editor.state.doc.content.size);
    editor.chain().focus().setTextSelection(targetPos).run();

    try {
      const domResult = editor.view.domAtPos(targetPos);
      const node = domResult.node;
      const element =
        node.nodeType === Node.ELEMENT_NODE
          ? (node as HTMLElement)
          : node.parentElement;
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      editor.commands.scrollIntoView();
    }
  };

  return (
    <aside
      aria-label="Document Outline"
      className="flex h-full w-64 flex-col border-r border-slate-200 bg-white text-slate-800 [[data-theme='dark']_&]:border-slate-800 [[data-theme='dark']_&]:bg-[#171a23] [[data-theme='dark']_&]:text-slate-200 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#f5efe6] [[data-theme='sepia']_&]:text-[#2c241b]"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5 [[data-theme='dark']_&]:border-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8]">
        <div className="flex items-center gap-2">
          <ListTree className="h-4 w-4 text-indigo-600 [[data-theme='dark']_&]:text-indigo-400 [[data-theme='sepia']_&]:text-amber-800" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#5c4d3c]">
            Outline
          </h2>
          {headings.length > 0 && (
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 [[data-theme='dark']_&]:bg-slate-800 [[data-theme='dark']_&]:text-slate-400 [[data-theme='sepia']_&]:bg-[#e8decb] [[data-theme='sepia']_&]:text-[#5c4d3c]">
              {headings.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close Outline"
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='dark']_&]:hover:text-slate-200 [[data-theme='sepia']_&]:hover:bg-[#e8decb] [[data-theme='sepia']_&]:hover:text-[#2c241b]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {headings.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400 [[data-theme='dark']_&]:bg-slate-800/80 [[data-theme='dark']_&]:text-slate-500 [[data-theme='sepia']_&]:bg-[#eae2d6] [[data-theme='sepia']_&]:text-[#8a7964]">
              <ListTree className="h-5 w-5" />
            </div>
            <p className="text-xs font-medium text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#4a3d2f]">
              No headings yet
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400 [[data-theme='dark']_&]:text-slate-500 [[data-theme='sepia']_&]:text-[#7a6a57]">
              Add headings (H1–H6) to build a navigable table of contents.
            </p>
          </div>
        ) : (
          <nav className="space-y-0.5" aria-label="Headings">
            {headings.map((heading) => {
              const isActive = heading.id === activeHeadingId;
              return (
                <button
                  key={heading.id}
                  type="button"
                  onClick={() => handleSelectHeading(heading)}
                  className={`group flex w-full items-center gap-2 rounded-lg py-1.5 pr-2 text-left text-[13px] transition-colors ${getIndentClass(heading.level)} ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700 [[data-theme='dark']_&]:bg-indigo-500/15 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='sepia']_&]:bg-amber-900/10 [[data-theme='sepia']_&]:text-amber-900"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 [[data-theme='dark']_&]:text-slate-400 [[data-theme='dark']_&]:hover:bg-slate-800/70 [[data-theme='dark']_&]:hover:text-slate-100 [[data-theme='sepia']_&]:text-[#4a3d2f] [[data-theme='sepia']_&]:hover:bg-[#eae2d6]"
                  }`}
                >
                  <span className="shrink-0 text-[10px] font-mono uppercase opacity-45">
                    H{heading.level}
                  </span>
                  <span className="truncate">{heading.text}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </aside>
  );
}
