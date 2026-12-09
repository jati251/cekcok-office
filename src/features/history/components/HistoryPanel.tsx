import { useState, type FormEvent } from "react";
import type { Editor } from "@tiptap/react";
import {
  Clock,
  Eye,
  EyeOff,
  History,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useOfficeStore } from "@/stores/useOfficeStore";
import type { DocumentTab } from "@/types/document";

interface HistoryPanelProps {
  editor: Editor | null;
  tab: DocumentTab;
  onClose: () => void;
}

function countWordsFromHtml(html: string): number {
  const plain = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim();
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

function getPreviewExcerpt(html: string): string {
  const plain = html
    .replace(/<\/(p|h1|h2|h3|h4|h5|h6|li|blockquote|div)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return plain || "(Empty document)";
}

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function HistoryPanel({ editor, tab, onClose }: HistoryPanelProps) {
  const createSnapshot = useOfficeStore((s) => s.createWriterSnapshot);
  const restoreSnapshot = useOfficeStore((s) => s.restoreWriterSnapshot);
  const deleteSnapshot = useOfficeStore((s) => s.deleteWriterSnapshot);

  const [label, setLabel] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);

  const handleSaveSnapshot = (e: FormEvent) => {
    e.preventDefault();
    const html = editor ? editor.getHTML() : tab.contentHtml;
    const words = countWordsFromHtml(html);
    createSnapshot(tab.id, label.trim() || "Manual Snapshot", words, false);
    setLabel("");
  };

  const handleRestore = (snapshotId: string) => {
    const restoredHtml = restoreSnapshot(tab.id, snapshotId);
    if (restoredHtml !== null && editor) {
      editor.commands.setContent(restoredHtml, false);
    }
  };

  return (
    <aside
      aria-label="Version History"
      className="flex h-full w-80 flex-col border-l border-slate-200 bg-white text-slate-800 [[data-theme='dark']_&]:border-slate-800 [[data-theme='dark']_&]:bg-[#171a23] [[data-theme='dark']_&]:text-slate-200 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#f5efe6] [[data-theme='sepia']_&]:text-[#2c241b]"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5 [[data-theme='dark']_&]:border-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8]">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-indigo-600 [[data-theme='dark']_&]:text-indigo-400 [[data-theme='sepia']_&]:text-amber-800" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#5c4d3c]">
            Version History
          </h2>
          {tab.snapshots.length > 0 && (
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 [[data-theme='dark']_&]:bg-slate-800 [[data-theme='dark']_&]:text-slate-400 [[data-theme='sepia']_&]:bg-[#e8decb] [[data-theme='sepia']_&]:text-[#5c4d3c]">
              {tab.snapshots.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close Version History"
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='dark']_&]:hover:text-slate-200 [[data-theme='sepia']_&]:hover:bg-[#e8decb]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Save snapshot form */}
      <form
        onSubmit={handleSaveSnapshot}
        className="border-b border-slate-200 p-3 [[data-theme='dark']_&]:border-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8]"
      >
        <label
          htmlFor="cekcok-snapshot-label"
          className="mb-1.5 block text-[11px] font-medium text-slate-500 [[data-theme='dark']_&]:text-slate-400 [[data-theme='sepia']_&]:text-[#6b5b47]"
        >
          Save a named checkpoint
        </label>
        <div className="flex items-center gap-1.5">
          <input
            id="cekcok-snapshot-label"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Draft 1, Before review…"
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 [[data-theme='dark']_&]:border-slate-700 [[data-theme='dark']_&]:bg-[#0f1117] [[data-theme='dark']_&]:text-slate-100 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#efe7db] [[data-theme='sepia']_&]:text-[#2c241b]"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 [[data-theme='dark']_&]:bg-indigo-500 [[data-theme='dark']_&]:hover:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" />
            Save
          </button>
        </div>
      </form>

      {/* Snapshots list */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {tab.snapshots.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400 [[data-theme='dark']_&]:bg-slate-800 [[data-theme='sepia']_&]:bg-[#eae2d6] [[data-theme='sepia']_&]:text-[#8a7964]">
              <Clock className="h-5 w-5" />
            </div>
            <p className="text-xs font-medium text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#4a3d2f]">
              No snapshots saved
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400 [[data-theme='dark']_&]:text-slate-500 [[data-theme='sepia']_&]:text-[#7a6a57]">
              Create a named snapshot anytime to safely experiment and restore earlier drafts.
            </p>
          </div>
        ) : (
          tab.snapshots.map((snap) => {
            const isPreviewing = previewId === snap.id;
            return (
              <div
                key={snap.id}
                className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs [[data-theme='dark']_&]:border-slate-700/80 [[data-theme='dark']_&]:bg-[#1e2230] [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#faf5ee]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-semibold text-slate-800 [[data-theme='dark']_&]:text-slate-100 [[data-theme='sepia']_&]:text-[#2c241b]">
                        {snap.label}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                          snap.isAuto
                            ? "bg-slate-100 text-slate-500 [[data-theme='dark']_&]:bg-slate-800 [[data-theme='dark']_&]:text-slate-400 [[data-theme='sepia']_&]:bg-[#eae2d6] [[data-theme='sepia']_&]:text-[#6b5b47]"
                            : "bg-indigo-50 text-indigo-700 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='sepia']_&]:bg-amber-900/15 [[data-theme='sepia']_&]:text-amber-900"
                        }`}
                      >
                        {snap.isAuto ? "Auto" : "Manual"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400 [[data-theme='dark']_&]:text-slate-500 [[data-theme='sepia']_&]:text-[#7a6a57]">
                      {formatTimestamp(snap.createdAt)} · {snap.wordCount.toLocaleString()} words
                    </p>
                  </div>
                </div>

                {isPreviewing && (
                  <div className="mt-2.5 max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-sans text-[11px] leading-relaxed whitespace-pre-wrap text-slate-600 [[data-theme='dark']_&]:border-slate-700 [[data-theme='dark']_&]:bg-[#0f1117] [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#efe7db] [[data-theme='sepia']_&]:text-[#4a3d2f]">
                    {getPreviewExcerpt(snap.contentHtml)}
                  </div>
                )}

                <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2 [[data-theme='dark']_&]:border-slate-700/60 [[data-theme='sepia']_&]:border-[#e4d8c7]">
                  <button
                    type="button"
                    onClick={() => setPreviewId(isPreviewing ? null : snap.id)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 [[data-theme='dark']_&]:text-slate-300 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='sepia']_&]:text-[#5c4d3c] [[data-theme='sepia']_&]:hover:bg-[#eae2d6]"
                  >
                    {isPreviewing ? (
                      <>
                        <EyeOff className="h-3 w-3" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" />
                        Preview
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleRestore(snap.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-100 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='dark']_&]:hover:bg-indigo-500/30 [[data-theme='sepia']_&]:bg-amber-900/15 [[data-theme='sepia']_&]:text-amber-900"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSnapshot(tab.id, snap.id)}
                      title="Delete snapshot"
                      className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 [[data-theme='dark']_&]:hover:bg-rose-500/10 [[data-theme='dark']_&]:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
