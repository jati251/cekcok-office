import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import type { Editor } from "@tiptap/react";
import {
  CaseSensitive,
  ChevronDown,
  ChevronUp,
  Replace,
  ReplaceAll,
  Search,
  WholeWord,
  X,
} from "lucide-react";

interface FindReplacePanelProps {
  editor: Editor | null;
  onClose: () => void;
}

interface MatchRange {
  from: number;
  to: number;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findMatchesInEditor(
  editor: Editor | null,
  query: string,
  caseSensitive: boolean,
  wholeWord: boolean
): MatchRange[] {
  if (!editor || !query) return [];

  const escaped = escapeRegExp(query);
  const pattern = wholeWord ? `\\b${escaped}\\b` : escaped;
  const flags = caseSensitive ? "g" : "gi";

  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch {
    return [];
  }

  const matches: MatchRange[] = [];

  editor.state.doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    regex.lastIndex = 0;
    let result = regex.exec(node.text);
    while (result !== null) {
      if (result[0].length === 0) {
        regex.lastIndex += 1;
      } else {
        matches.push({
          from: pos + result.index,
          to: pos + result.index + result[0].length,
        });
      }
      result = regex.exec(node.text);
    }
  });

  return matches;
}

export function FindReplacePanel({ editor, onClose }: FindReplacePanelProps) {
  const [query, setQuery] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [docRevision, setDocRevision] = useState(0);

  useEffect(() => {
    if (!editor) return;
    const handleUpdate = () => setDocRevision((r) => r + 1);
    editor.on("update", handleUpdate);
    return () => {
      editor.off("update", handleUpdate);
    };
  }, [editor]);

  const matches = useMemo(() => {
    void docRevision;
    return findMatchesInEditor(editor, query, caseSensitive, wholeWord);
  }, [editor, query, caseSensitive, wholeWord, docRevision]);

  const safeIndex =
    matches.length === 0 ? 0 : Math.min(activeIndex, matches.length - 1);

  const focusMatch = (index: number, list: MatchRange[]) => {
    if (!editor || list.length === 0) return;
    const normalized = ((index % list.length) + list.length) % list.length;
    setActiveIndex(normalized);
    const match = list[normalized];
    editor.chain().focus().setTextSelection({ from: match.from, to: match.to }).run();

    try {
      const domAt = editor.view.domAtPos(match.from);
      const el =
        domAt.node.nodeType === Node.ELEMENT_NODE
          ? (domAt.node as HTMLElement)
          : domAt.node.parentElement;
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      editor.commands.scrollIntoView();
    }
  };

  const handleNext = () => {
    if (matches.length === 0) return;
    focusMatch(safeIndex + 1, matches);
  };

  const handlePrev = () => {
    if (matches.length === 0) return;
    focusMatch(safeIndex - 1, matches);
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setActiveIndex(0);
    if (value && editor) {
      const nextMatches = findMatchesInEditor(editor, value, caseSensitive, wholeWord);
      if (nextMatches.length > 0) {
        const first = nextMatches[0];
        editor.chain().setTextSelection({ from: first.from, to: first.to }).run();
      }
    }
  };

  const handleFindKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (e.shiftKey) {
        handlePrev();
      } else {
        handleNext();
      }
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  const handleReplaceCurrent = () => {
    if (!editor || matches.length === 0) return;
    const match = matches[safeIndex];
    if (!match) return;

    editor
      .chain()
      .focus()
      .insertContentAt({ from: match.from, to: match.to }, replaceText)
      .run();
  };

  const handleReplaceAll = () => {
    if (!editor || matches.length === 0) return;
    const { tr } = editor.state;
    // Apply replacements in reverse order so earlier positions remain valid
    for (let i = matches.length - 1; i >= 0; i -= 1) {
      const m = matches[i];
      tr.insertText(replaceText, m.from, m.to);
    }
    editor.view.dispatch(tr);
    editor.commands.focus();
    setActiveIndex(0);
  };

  return (
    <aside
      aria-label="Find and Replace"
      className="flex h-full w-80 flex-col border-l border-slate-200 bg-white text-slate-800 [[data-theme='dark']_&]:border-slate-800 [[data-theme='dark']_&]:bg-[#171a23] [[data-theme='dark']_&]:text-slate-200 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#f5efe6] [[data-theme='sepia']_&]:text-[#2c241b]"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5 [[data-theme='dark']_&]:border-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8]">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-indigo-600 [[data-theme='dark']_&]:text-indigo-400 [[data-theme='sepia']_&]:text-amber-800" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#5c4d3c]">
            Find &amp; Replace
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close Find & Replace"
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='dark']_&]:hover:text-slate-200 [[data-theme='sepia']_&]:hover:bg-[#e8decb]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-4 p-3.5">
        {/* Find field */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="cekcok-find-input"
              className="text-xs font-medium text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#5c4d3c]"
            >
              Find
            </label>
            <span className="text-[11px] font-medium tabular-nums text-slate-500 [[data-theme='dark']_&]:text-slate-400 [[data-theme='sepia']_&]:text-[#7a6a57]">
              {query
                ? matches.length > 0
                  ? `${safeIndex + 1} of ${matches.length}`
                  : "0 matches"
                : "Type to search"}
            </span>
          </div>

          <div className="relative flex items-center">
            <input
              id="cekcok-find-input"
              type="text"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              onKeyDown={handleFindKeyDown}
              placeholder="Search in document…"
              autoFocus
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 pr-16 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 [[data-theme='dark']_&]:border-slate-700 [[data-theme='dark']_&]:bg-[#0f1117] [[data-theme='dark']_&]:text-slate-100 [[data-theme='dark']_&]:focus:border-indigo-400 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#efe7db] [[data-theme='sepia']_&]:text-[#2c241b] [[data-theme='sepia']_&]:focus:border-amber-700"
            />
            <div className="absolute right-1.5 flex items-center gap-0.5">
              <button
                type="button"
                onClick={handlePrev}
                disabled={matches.length === 0}
                title="Previous match (Shift+Enter)"
                className="rounded p-1 text-slate-500 transition hover:bg-slate-200/70 disabled:opacity-35 [[data-theme='dark']_&]:text-slate-400 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='sepia']_&]:hover:bg-[#dfd3c0]"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={matches.length === 0}
                title="Next match (Enter)"
                className="rounded p-1 text-slate-500 transition hover:bg-slate-200/70 disabled:opacity-35 [[data-theme='dark']_&]:text-slate-400 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='sepia']_&]:hover:bg-[#dfd3c0]"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Search options */}
          <div className="flex items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setCaseSensitive((prev) => !prev);
                setActiveIndex(0);
              }}
              aria-pressed={caseSensitive}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition ${
                caseSensitive
                  ? "border-indigo-500/40 bg-indigo-50 text-indigo-700 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='sepia']_&]:border-amber-800/40 [[data-theme='sepia']_&]:bg-amber-900/15 [[data-theme='sepia']_&]:text-amber-900"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 [[data-theme='dark']_&]:border-slate-700 [[data-theme='dark']_&]:text-slate-400 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:text-[#5c4d3c]"
              }`}
            >
              <CaseSensitive className="h-3.5 w-3.5" />
              Match case
            </button>
            <button
              type="button"
              onClick={() => {
                setWholeWord((prev) => !prev);
                setActiveIndex(0);
              }}
              aria-pressed={wholeWord}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition ${
                wholeWord
                  ? "border-indigo-500/40 bg-indigo-50 text-indigo-700 [[data-theme='dark']_&]:bg-indigo-500/20 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='sepia']_&]:border-amber-800/40 [[data-theme='sepia']_&]:bg-amber-900/15 [[data-theme='sepia']_&]:text-amber-900"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 [[data-theme='dark']_&]:border-slate-700 [[data-theme='dark']_&]:text-slate-400 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:text-[#5c4d3c]"
              }`}
            >
              <WholeWord className="h-3.5 w-3.5" />
              Whole word
            </button>
          </div>
        </div>

        {/* Replace field */}
        <div className="space-y-1.5">
          <label
            htmlFor="cekcok-replace-input"
            className="text-xs font-medium text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#5c4d3c]"
          >
            Replace with
          </label>
          <input
            id="cekcok-replace-input"
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder="Replacement text…"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 [[data-theme='dark']_&]:border-slate-700 [[data-theme='dark']_&]:bg-[#0f1117] [[data-theme='dark']_&]:text-slate-100 [[data-theme='dark']_&]:focus:border-indigo-400 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#efe7db] [[data-theme='sepia']_&]:text-[#2c241b] [[data-theme='sepia']_&]:focus:border-amber-700"
          />
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleReplaceCurrent}
            disabled={matches.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 [[data-theme='dark']_&]:border-slate-700 [[data-theme='dark']_&]:bg-slate-800/70 [[data-theme='dark']_&]:text-slate-200 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#efe7db] [[data-theme='sepia']_&]:text-[#2c241b]"
          >
            <Replace className="h-3.5 w-3.5" />
            Replace
          </button>
          <button
            type="button"
            onClick={handleReplaceAll}
            disabled={matches.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 [[data-theme='dark']_&]:bg-indigo-500 [[data-theme='dark']_&]:hover:bg-indigo-600"
          >
            <ReplaceAll className="h-3.5 w-3.5" />
            Replace All
          </button>
        </div>
      </div>
    </aside>
  );
}
