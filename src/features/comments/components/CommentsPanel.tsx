import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Editor } from "@tiptap/react";
import {
  CheckCircle2,
  CornerDownRight,
  MessageSquare,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useOfficeStore } from "@/stores/useOfficeStore";
import type { DocumentComment, DocumentTab } from "@/types/document";

interface CommentsPanelProps {
  editor: Editor | null;
  tab: DocumentTab;
  onClose: () => void;
}

type CommentFilter = "all" | "open" | "resolved";

function formatShortTime(iso: string): string {
  try {
    const date = new Date(iso);
    const now = Date.now();
    const diffSec = Math.floor((now - date.getTime()) / 1000);
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

function getSelectedText(editor: Editor | null): string {
  if (!editor) return "";
  const { from, to } = editor.state.selection;
  if (from === to) return "";
  return editor.state.doc.textBetween(from, to, " ").trim().slice(0, 220);
}

interface CommentCardProps {
  comment: DocumentComment;
  onToggleResolve: (id: string) => void;
  onDelete: (id: string) => void;
  onReply: (id: string, content: string) => void;
}

function CommentCard({
  comment,
  onToggleResolve,
  onDelete,
  onReply,
}: CommentCardProps) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");

  const handleReplySubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    onReply(comment.id, trimmed);
    setReplyText("");
    setReplyOpen(false);
  };

  return (
    <div
      className={`rounded-xl border p-3 transition ${
        comment.resolved
          ? "border-slate-200/70 bg-slate-50/70 opacity-75 [[data-theme='dark']_&]:border-slate-800/80 [[data-theme='dark']_&]:bg-slate-900/40 [[data-theme='sepia']_&]:border-[#dfd3c0] [[data-theme='sepia']_&]:bg-[#efe7db]/70"
          : "border-slate-200 bg-white shadow-2xs [[data-theme='dark']_&]:border-slate-700/80 [[data-theme='dark']_&]:bg-[#1e2230] [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#faf5ee]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-semibold text-indigo-700 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='sepia']_&]:bg-amber-900/15 [[data-theme='sepia']_&]:text-amber-900">
            {comment.author.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <p className="text-xs font-semibold leading-tight text-slate-800 [[data-theme='dark']_&]:text-slate-100 [[data-theme='sepia']_&]:text-[#2c241b]">
              {comment.author}
            </p>
            <p className="text-[10px] text-slate-400 [[data-theme='dark']_&]:text-slate-500 [[data-theme='sepia']_&]:text-[#7a6a57]">
              {formatShortTime(comment.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onToggleResolve(comment.id)}
            title={comment.resolved ? "Reopen comment" : "Resolve comment"}
            className={`rounded-md p-1 transition ${
              comment.resolved
                ? "text-emerald-600 hover:bg-emerald-50 [[data-theme='dark']_&]:text-emerald-400 [[data-theme='dark']_&]:hover:bg-emerald-500/10"
                : "text-slate-400 hover:bg-slate-100 hover:text-emerald-600 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='dark']_&]:hover:text-emerald-400"
            }`}
          >
            {comment.resolved ? (
              <RotateCcw className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onDelete(comment.id)}
            title="Delete comment"
            className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 [[data-theme='dark']_&]:hover:bg-rose-500/10 [[data-theme='dark']_&]:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {comment.quotedText && (
        <blockquote className="mt-2 line-clamp-2 border-l-2 border-indigo-400 pl-2 text-[11px] italic text-slate-500 [[data-theme='dark']_&]:border-indigo-500 [[data-theme='dark']_&]:text-slate-400 [[data-theme='sepia']_&]:border-amber-700 [[data-theme='sepia']_&]:text-[#6b5b47]">
          &ldquo;{comment.quotedText}&rdquo;
        </blockquote>
      )}

      <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 [[data-theme='dark']_&]:text-slate-200 [[data-theme='sepia']_&]:text-[#2c241b]">
        {comment.content}
      </p>

      {comment.replies.length > 0 && (
        <div className="mt-2.5 space-y-2 border-t border-slate-100 pt-2.5 [[data-theme='dark']_&]:border-slate-700/60 [[data-theme='sepia']_&]:border-[#e4d8c7]">
          {comment.replies.map((reply) => (
            <div key={reply.id} className="flex gap-2 pl-1">
              <CornerDownRight className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-700 [[data-theme='dark']_&]:text-slate-200 [[data-theme='sepia']_&]:text-[#2c241b]">
                    {reply.author}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {formatShortTime(reply.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 whitespace-pre-wrap text-xs text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#4a3d2f]">
                  {reply.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-2.5">
        {replyOpen ? (
          <form onSubmit={handleReplySubmit} className="flex items-center gap-1.5">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write a reply…"
              autoFocus
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs outline-none focus:border-indigo-500 focus:bg-white [[data-theme='dark']_&]:border-slate-700 [[data-theme='dark']_&]:bg-[#0f1117] [[data-theme='dark']_&]:text-slate-100 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#efe7db]"
            />
            <button
              type="submit"
              disabled={!replyText.trim()}
              title="Send reply"
              className="rounded-lg bg-indigo-600 p-1.5 text-white transition hover:bg-indigo-700 disabled:opacity-40"
            >
              <Send className="h-3 w-3" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setReplyOpen(true)}
            className="text-[11px] font-medium text-indigo-600 hover:underline [[data-theme='dark']_&]:text-indigo-400 [[data-theme='sepia']_&]:text-amber-800"
          >
            Reply
          </button>
        )}
      </div>
    </div>
  );
}

export function CommentsPanel({ editor, tab, onClose }: CommentsPanelProps) {
  const addComment = useOfficeStore((s) => s.addWriterComment);
  const toggleResolveComment = useOfficeStore((s) => s.toggleResolveWriterComment);
  const deleteComment = useOfficeStore((s) => s.deleteWriterComment);
  const replyToComment = useOfficeStore((s) => s.replyToWriterComment);

  const [filter, setFilter] = useState<CommentFilter>("open");
  const [draft, setDraft] = useState("");
  const [selectionRevision, setSelectionRevision] = useState(0);

  useEffect(() => {
    if (!editor) return;
    const handleSelection = () => setSelectionRevision((r) => r + 1);
    editor.on("selectionUpdate", handleSelection);
    return () => {
      editor.off("selectionUpdate", handleSelection);
    };
  }, [editor]);

  const quotedSelection = useMemo(() => {
    void selectionRevision;
    return getSelectedText(editor);
  }, [editor, selectionRevision]);

  const counts = useMemo(() => {
    const open = tab.comments.filter((c) => !c.resolved).length;
    const resolved = tab.comments.length - open;
    return { all: tab.comments.length, open, resolved };
  }, [tab.comments]);

  const filteredComments = useMemo(() => {
    if (filter === "open") return tab.comments.filter((c) => !c.resolved);
    if (filter === "resolved") return tab.comments.filter((c) => c.resolved);
    return tab.comments;
  }, [tab.comments, filter]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content) return;
    addComment(tab.id, {
      author: "You",
      content,
      quotedText: quotedSelection,
    });
    setDraft("");
    if (filter === "resolved") {
      setFilter("open");
    }
  };

  return (
    <aside
      aria-label="Document Comments"
      className="flex h-full w-80 flex-col border-l border-slate-200 bg-white text-slate-800 [[data-theme='dark']_&]:border-slate-800 [[data-theme='dark']_&]:bg-[#171a23] [[data-theme='dark']_&]:text-slate-200 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#f5efe6] [[data-theme='sepia']_&]:text-[#2c241b]"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5 [[data-theme='dark']_&]:border-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8]">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-indigo-600 [[data-theme='dark']_&]:text-indigo-400 [[data-theme='sepia']_&]:text-amber-800" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#5c4d3c]">
            Comments
          </h2>
          {counts.open > 0 && (
            <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='sepia']_&]:bg-amber-900/15 [[data-theme='sepia']_&]:text-amber-900">
              {counts.open}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close Comments"
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='dark']_&]:hover:text-slate-200 [[data-theme='sepia']_&]:hover:bg-[#e8decb]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Add comment composer */}
      <form
        onSubmit={handleSubmit}
        className="border-b border-slate-200 p-3 [[data-theme='dark']_&]:border-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8]"
      >
        {quotedSelection && (
          <div className="mb-2 rounded-lg border border-indigo-200/70 bg-indigo-50/70 px-2.5 py-1.5 text-[11px] text-indigo-900 [[data-theme='dark']_&]:border-indigo-500/30 [[data-theme='dark']_&]:bg-indigo-500/10 [[data-theme='dark']_&]:text-indigo-200 [[data-theme='sepia']_&]:border-amber-800/30 [[data-theme='sepia']_&]:bg-amber-900/10 [[data-theme='sepia']_&]:text-amber-950">
            <span className="font-semibold">Selected text: </span>
            <span className="italic line-clamp-2">&ldquo;{quotedSelection}&rdquo;</span>
          </div>
        )}
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={2}
          placeholder="Add a comment or note…"
          className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 [[data-theme='dark']_&]:border-slate-700 [[data-theme='dark']_&]:bg-[#0f1117] [[data-theme='dark']_&]:text-slate-100 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#efe7db] [[data-theme='sepia']_&]:text-[#2c241b]"
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[10px] text-slate-400">
            {quotedSelection ? "Will attach selection" : "Select text to quote"}
          </span>
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 [[data-theme='dark']_&]:bg-indigo-500 [[data-theme='dark']_&]:hover:bg-indigo-600"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            Comment
          </button>
        </div>
      </form>

      {/* Filter pills */}
      <div className="flex items-center gap-1 border-b border-slate-200 px-3 py-2 [[data-theme='dark']_&]:border-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8]">
        {(
          [
            { key: "all", label: "All", count: counts.all },
            { key: "open", label: "Open", count: counts.open },
            { key: "resolved", label: "Resolved", count: counts.resolved },
          ] as const
        ).map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`flex-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                active
                  ? "bg-indigo-50 text-indigo-700 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='sepia']_&]:bg-amber-900/15 [[data-theme='sepia']_&]:text-amber-900"
                  : "text-slate-500 hover:bg-slate-100 [[data-theme='dark']_&]:text-slate-400 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='sepia']_&]:text-[#6b5b47] [[data-theme='sepia']_&]:hover:bg-[#eae2d6]"
              }`}
            >
              {item.label} ({item.count})
            </button>
          );
        })}
      </div>

      {/* Comment list */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {filteredComments.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400 [[data-theme='dark']_&]:bg-slate-800 [[data-theme='sepia']_&]:bg-[#eae2d6] [[data-theme='sepia']_&]:text-[#8a7964]">
              <MessageSquare className="h-5 w-5" />
            </div>
            <p className="text-xs font-medium text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#4a3d2f]">
              {filter === "resolved"
                ? "No resolved comments"
                : filter === "open"
                  ? "No open comments"
                  : "No comments yet"}
            </p>
            <p className="mt-1 text-[11px] text-slate-400 [[data-theme='dark']_&]:text-slate-500 [[data-theme='sepia']_&]:text-[#7a6a57]">
              Highlight a passage or jot a note above to start a thread.
            </p>
          </div>
        ) : (
          filteredComments.map((comment) => (
            <CommentCard
              key={comment.id}
              comment={comment}
              onToggleResolve={(id) => toggleResolveComment(tab.id, id)}
              onDelete={(id) => deleteComment(tab.id, id)}
              onReply={(id, content) =>
                replyToComment(tab.id, id, { author: "You", content })
              }
            />
          ))
        )}
      </div>
    </aside>
  );
}
