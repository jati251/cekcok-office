import { Extension } from "@tiptap/react";
import type { Transaction } from "@tiptap/pm/state";

export interface IndentOptions {
  types: string[];
  minLevel: number;
  maxLevel: number;
  stepPx: number;
}

declare module "@tiptap/react" {
  interface Commands<ReturnType> {
    indent: {
      indent: () => ReturnType;
      outdent: () => ReturnType;
    };
  }
}

export const Indent = Extension.create<IndentOptions>({
  name: "indent",

  addOptions() {
    return {
      types: ["paragraph", "heading", "blockquote"],
      minLevel: 0,
      maxLevel: 8,
      stepPx: 28,
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element: HTMLElement) => {
              const marginLeft = element.style.marginLeft;
              if (!marginLeft) return 0;
              const px = Number.parseInt(marginLeft, 10);
              if (Number.isNaN(px) || px <= 0) return 0;
              return Math.min(
                this.options.maxLevel,
                Math.round(px / this.options.stepPx)
              );
            },
            renderHTML: (attributes: Record<string, unknown>) => {
              const level =
                typeof attributes.indent === "number" ? attributes.indent : 0;
              if (level <= 0) {
                return {};
              }
              return {
                style: `margin-left: ${level * this.options.stepPx}px`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    const updateIndentLevel = (delta: 1 | -1) =>
      ({
        tr,
        state,
        dispatch,
      }: {
        tr: Transaction;
        state: { selection: { from: number; to: number }; doc: Transaction["doc"] };
        dispatch?: (tr: Transaction) => void;
      }) => {
        const { from, to } = state.selection;
        let changed = false;

        state.doc.nodesBetween(from, to, (node, pos) => {
          if (!this.options.types.includes(node.type.name)) {
            return;
          }
          const current =
            typeof node.attrs.indent === "number" ? node.attrs.indent : 0;
          const next = Math.max(
            this.options.minLevel,
            Math.min(this.options.maxLevel, current + delta)
          );
          if (next !== current) {
            tr.setNodeMarkup(pos, undefined, {
              ...node.attrs,
              indent: next,
            });
            changed = true;
          }
        });

        if (changed && dispatch) {
          dispatch(tr);
        }
        return changed;
      };

    return {
      indent: () => updateIndentLevel(1),
      outdent: () => updateIndentLevel(-1),
    };
  },

  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (
          this.editor.isActive("bulletList") ||
          this.editor.isActive("orderedList") ||
          this.editor.isActive("taskList") ||
          this.editor.isActive("table")
        ) {
          return false;
        }
        return this.editor.commands.indent();
      },
      "Shift-Tab": () => {
        if (
          this.editor.isActive("bulletList") ||
          this.editor.isActive("orderedList") ||
          this.editor.isActive("taskList") ||
          this.editor.isActive("table")
        ) {
          return false;
        }
        return this.editor.commands.outdent();
      },
    };
  },
});
