import { BubbleMenu, type Editor } from "@tiptap/react";
import {
  Bold,
  Check,
  Code,
  Highlighter,
  Italic,
  Link2,
  MessageSquarePlus,
  Strikethrough,
  Underline,
  Unlink,
  X,
} from "lucide-react";
import { useState } from "react";

interface FloatingBubbleMenuProps {
  editor: Editor;
  onAddComment: () => void;
}

export function FloatingBubbleMenu({
  editor,
  onAddComment,
}: FloatingBubbleMenuProps) {
  const [linkMode, setLinkMode] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const openLinkInput = () => {
    const existing = editor.getAttributes("link").href;
    setLinkUrl(typeof existing === "string" ? existing : "");
    setLinkMode(true);
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const normalized = /^https?:\/\/|^mailto:/i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: normalized })
        .run();
    }
    setLinkMode(false);
    setLinkUrl("");
  };

  return (
    <BubbleMenu
      editor={editor}
      tippyOptions={{
        duration: 120,
        placement: "top",
        onHide: () => setLinkMode(false),
      }}
      shouldShow={({ editor: ed, state }) => {
        if (state.selection.empty) return false;
        if (ed.isActive("codeBlock") || ed.isActive("image") || ed.isActive("pageBreak")) {
          return false;
        }
        return true;
      }}
      className="no-print flex items-center gap-0.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-[var(--shadow-popover)]"
    >
      {linkMode ? (
        <div className="flex items-center gap-1 px-1">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              } else if (e.key === "Escape") {
                setLinkMode(false);
              }
            }}
            placeholder="https://example.com"
            autoFocus
            className="h-7 w-48 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={applyLink}
            title="Apply link"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          {editor.isActive("link") ? (
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().unsetLink().run();
                setLinkMode(false);
              }}
              title="Remove link"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--danger)] hover:bg-[var(--bg-hover)]"
            >
              <Unlink className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setLinkMode(false)}
            title="Cancel"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <>
          <BubbleAction
            active={editor.isActive("bold")}
            label="Bold"
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold className="h-3.5 w-3.5" />
          </BubbleAction>
          <BubbleAction
            active={editor.isActive("italic")}
            label="Italic"
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic className="h-3.5 w-3.5" />
          </BubbleAction>
          <BubbleAction
            active={editor.isActive("underline")}
            label="Underline"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <Underline className="h-3.5 w-3.5" />
          </BubbleAction>
          <BubbleAction
            active={editor.isActive("strike")}
            label="Strikethrough"
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <Strikethrough className="h-3.5 w-3.5" />
          </BubbleAction>
          <BubbleAction
            active={editor.isActive("code")}
            label="Inline Code"
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            <Code className="h-3.5 w-3.5" />
          </BubbleAction>

          <span className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" />

          <BubbleAction
            active={editor.isActive("highlight")}
            label="Highlight"
            onClick={() =>
              editor
                .chain()
                .focus()
                .toggleHighlight({ color: "#fef08a" })
                .run()
            }
          >
            <Highlighter className="h-3.5 w-3.5" />
          </BubbleAction>
          <BubbleAction
            active={editor.isActive("link")}
            label="Link"
            onClick={openLinkInput}
          >
            <Link2 className="h-3.5 w-3.5" />
          </BubbleAction>

          <span className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" />

          <button
            type="button"
            onClick={onAddComment}
            title="Add Comment"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>Comment</span>
          </button>
        </>
      )}
    </BubbleMenu>
  );
}

function BubbleAction({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors ${
        active
          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
          : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      }`}
    >
      {children}
    </button>
  );
}
