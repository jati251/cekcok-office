import CharacterCount from "@tiptap/extension-character-count";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Color from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import Table from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import TextAlign from "@tiptap/extension-text-align";
import TextStyle from "@tiptap/extension-text-style";
import Typography from "@tiptap/extension-typography";
import Underline from "@tiptap/extension-underline";
import { type Editor, EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { common, createLowlight } from "lowlight";
import { useEffect, useMemo } from "react";
import {
  FontSize,
  Indent,
  LineHeight,
  PageBreak,
} from "@/features/editor/extensions";
import type { FormatPainterMarks } from "@/features/editor/types";
import { getPagePixelSize, mmToPx } from "@/features/editor/utils/pageLayout";
import type { DocumentTab, PageSettings } from "@/types/document";
import { FloatingBubbleMenu } from "./FloatingBubbleMenu";
import { SlashCommandMenu } from "./SlashCommandMenu";

const lowlight = createLowlight(common);

interface EditorCanvasProps {
  tab: DocumentTab;
  pagelessMode: boolean;
  showRuler: boolean;
  formatPainterMarks: FormatPainterMarks | null;
  onClearFormatPainter: () => void;
  onContentChange: (html: string, json: Record<string, unknown>) => void;
  onUpdatePageSettings: (patch: Partial<PageSettings>) => void;
  onEditorReady: (editor: Editor | null) => void;
  onInsertImage: () => void;
  onOpenComments: () => void;
}

function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image"));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("Read error"));
    reader.readAsDataURL(file);
  });
}

function applyFormatPainter(editor: Editor, marks: FormatPainterMarks) {
  let chain = editor.chain().focus();
  chain = marks.bold ? chain.setBold() : chain.unsetBold();
  chain = marks.italic ? chain.setItalic() : chain.unsetItalic();
  chain = marks.underline ? chain.setUnderline() : chain.unsetUnderline();
  chain = marks.strike ? chain.setStrike() : chain.unsetStrike();
  chain = marks.code ? chain.setCode() : chain.unsetCode();
  chain = marks.color ? chain.setColor(marks.color) : chain.unsetColor();
  chain = marks.highlight
    ? chain.setHighlight({ color: marks.highlight })
    : chain.unsetHighlight();
  chain = marks.fontFamily
    ? chain.setFontFamily(marks.fontFamily)
    : chain.unsetFontFamily();
  chain = marks.fontSize
    ? chain.setFontSize(marks.fontSize)
    : chain.unsetFontSize();
  chain.run();
}

function PageRuler({
  widthPx,
  marginLeftPx,
  marginRightPx,
  widthMm,
}: {
  widthPx: number;
  marginLeftPx: number;
  marginRightPx: number;
  widthMm: number;
}) {
  const cmCount = Math.floor(widthMm / 10);
  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let i = 1; i < cmCount; i += 1) {
      arr.push(i);
    }
    return arr;
  }, [cmCount]);

  return (
    <div
      style={{ width: widthPx }}
      className="no-print relative mb-3 h-6 select-none overflow-hidden rounded-t-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[9px] text-[var(--text-muted)]"
      aria-hidden="true"
    >
      {/* Left margin shade */}
      <div
        style={{ width: marginLeftPx }}
        className="absolute inset-y-0 left-0 bg-[var(--bg-elevated)]/80"
      />
      {/* Right margin shade */}
      <div
        style={{ width: marginRightPx }}
        className="absolute inset-y-0 right-0 bg-[var(--bg-elevated)]/80"
      />
      {/* Margin boundary markers */}
      <div
        style={{ left: marginLeftPx }}
        className="absolute top-0 bottom-0 w-px bg-[var(--accent)]/60"
      />
      <div
        style={{ right: marginRightPx }}
        className="absolute top-0 bottom-0 w-px bg-[var(--accent)]/60"
      />
      {/* Centimeter ticks */}
      {ticks.map((cm) => {
        const leftPx = mmToPx(cm * 10);
        return (
          <div
            key={cm}
            style={{ left: leftPx }}
            className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center"
          >
            <span className="leading-none">{cm}</span>
            <span className="mt-0.5 h-1.5 w-px bg-[var(--border-default)]" />
          </div>
        );
      })}
    </div>
  );
}

export function EditorCanvas({
  tab,
  pagelessMode,
  showRuler,
  formatPainterMarks,
  onClearFormatPainter,
  onContentChange,
  onUpdatePageSettings,
  onEditorReady,
  onInsertImage,
  onOpenComments,
}: EditorCanvasProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
      }),
      CodeBlockLowlight.configure({
        lowlight,
      }),
      Underline,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      TextStyle,
      Color,
      Highlight.configure({
        multicolor: true,
      }),
      FontFamily,
      FontSize,
      LineHeight,
      Subscript,
      Superscript,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: true,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Placeholder.configure({
        placeholder: "Start writing, or type '/' for commands…",
      }),
      CharacterCount,
      Typography,
      Indent,
      PageBreak,
    ],
    content: tab.contentHtml,
    editorProps: {
      attributes: {
        spellcheck: "true",
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved || !event.dataTransfer?.files?.length) {
          return false;
        }
        const imageFiles = Array.from(event.dataTransfer.files).filter((f) =>
          f.type.startsWith("image/")
        );
        if (imageFiles.length === 0) return false;
        event.preventDefault();
        const coords = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        });
        void Promise.all(imageFiles.map(readImageFileAsDataUrl))
          .then((urls) => {
            if (view.isDestroyed) return;
            for (const src of urls) {
              const node = view.state.schema.nodes.image?.create({ src });
              if (node) {
                const pos = coords?.pos ?? view.state.selection.from;
                view.dispatch(view.state.tr.insert(pos, node));
              }
            }
          })
          .catch(() => {});
        return true;
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        const imageFiles: File[] = [];
        for (const item of Array.from(items)) {
          if (item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) imageFiles.push(file);
          }
        }
        if (imageFiles.length === 0) return false;
        event.preventDefault();
        void Promise.all(imageFiles.map(readImageFileAsDataUrl))
          .then((urls) => {
            if (view.isDestroyed) return;
            for (const src of urls) {
              const node = view.state.schema.nodes.image?.create({ src });
              if (node) {
                view.dispatch(view.state.tr.replaceSelectionWith(node));
              }
            }
          })
          .catch(() => {});
        return true;
      },
    },
    onUpdate: ({ editor: ed }) => {
      onContentChange(ed.getHTML(), ed.getJSON() as Record<string, unknown>);
    },
  });

  useEffect(() => {
    onEditorReady(editor);
    return () => {
      onEditorReady(null);
    };
  }, [editor, onEditorReady]);

  const { pageSettings, zoom } = tab;
  const pageDims = getPagePixelSize(pageSettings.size, pageSettings.orientation);
  const marginTopPx = mmToPx(pageSettings.margins.top);
  const marginRightPx = mmToPx(pageSettings.margins.right);
  const marginBottomPx = mmToPx(pageSettings.margins.bottom);
  const marginLeftPx = mmToPx(pageSettings.margins.left);

  const scale = zoom / 100;
  const hasHeaderOrFooter =
    Boolean(pageSettings.headerText) ||
    Boolean(pageSettings.footerText) ||
    pageSettings.showPageNumbers;

  const handleMouseUp = () => {
    if (!editor || !formatPainterMarks) return;
    if (editor.state.selection.empty) return;
    applyFormatPainter(editor, formatPainterMarks);
    onClearFormatPainter();
  };

  return (
    <div
      className={`print-canvas-wrapper relative flex-1 overflow-auto bg-[var(--bg-canvas)] ${
        formatPainterMarks ? "cursor-crosshair" : ""
      }`}
      onMouseUp={handleMouseUp}
    >
      {editor ? (
        <>
          <FloatingBubbleMenu editor={editor} onAddComment={onOpenComments} />
          <SlashCommandMenu editor={editor} onInsertImage={onInsertImage} />
        </>
      ) : null}

      {pagelessMode ? (
        <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-6 py-10 sm:px-12">
          <div
            style={{
              zoom: scale,
              lineHeight: pageSettings.lineSpacing,
            }}
            className={`print-paper-sheet flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-paper)] px-8 py-10 shadow-[var(--shadow-paper)] sm:px-14 sm:py-12 ${
              pageSettings.columns === 2 ? "editor-columns-2" : ""
            }`}
          >
            <EditorContent editor={editor} className="min-h-[65vh]" />
          </div>
        </div>
      ) : (
        <div className="flex min-h-full flex-col items-center px-6 py-8">
          <div
            style={{
              zoom: scale,
            }}
            className="flex flex-col items-center"
          >
            {showRuler ? (
              <PageRuler
                widthPx={pageDims.widthPx}
                marginLeftPx={marginLeftPx}
                marginRightPx={marginRightPx}
                widthMm={pageDims.widthMm}
              />
            ) : null}

            <div
              style={{
                width: pageDims.widthPx,
                minHeight: pageDims.heightPx,
                paddingTop: Math.max(24, marginTopPx * 0.65),
                paddingRight: marginRightPx,
                paddingBottom: Math.max(24, marginBottomPx * 0.65),
                paddingLeft: marginLeftPx,
                lineHeight: pageSettings.lineSpacing,
              }}
              className={`print-paper-sheet relative flex flex-col rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-paper)] shadow-[var(--shadow-paper)] transition-[width,padding] duration-150 ${
                pageSettings.columns === 2 ? "editor-columns-2" : ""
              }`}
            >
              {/* Editable Header Strip */}
              <div className="print-header-strip mb-4 flex items-center justify-between border-b border-transparent pb-1.5 text-[11px] text-[var(--text-muted)] transition-colors focus-within:border-[var(--border-subtle)] hover:border-[var(--border-subtle)]">
                <input
                  type="text"
                  value={pageSettings.headerText}
                  onChange={(e) =>
                    onUpdatePageSettings({ headerText: e.target.value })
                  }
                  placeholder="Click to add header…"
                  aria-label="Document header"
                  className="w-full bg-transparent text-[11px] text-[var(--text-muted)] placeholder:text-transparent focus:placeholder:text-[var(--text-muted)]/60 hover:placeholder:text-[var(--text-muted)]/60 outline-none"
                />
              </div>

              {/* Main Document Editor */}
              <div
                className="flex-1 cursor-text"
                onClick={() => {
                  if (editor && !editor.isFocused) {
                    editor.commands.focus();
                  }
                }}
              >
                <EditorContent editor={editor} className="min-h-[680px]" />
              </div>

              {/* Editable Footer Strip & Page Number */}
              {hasHeaderOrFooter || !pagelessMode ? (
                <div className="print-footer-strip mt-6 flex items-center justify-between gap-4 border-t border-transparent pt-2 text-[11px] text-[var(--text-muted)] transition-colors focus-within:border-[var(--border-subtle)] hover:border-[var(--border-subtle)]">
                  <input
                    type="text"
                    value={pageSettings.footerText}
                    onChange={(e) =>
                      onUpdatePageSettings({ footerText: e.target.value })
                    }
                    placeholder="Click to add footer…"
                    aria-label="Document footer"
                    className="flex-1 bg-transparent text-[11px] text-[var(--text-muted)] placeholder:text-transparent focus:placeholder:text-[var(--text-muted)]/60 hover:placeholder:text-[var(--text-muted)]/60 outline-none"
                  />
                  {pageSettings.showPageNumbers ? (
                    <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)] select-none">
                      Page 1
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
