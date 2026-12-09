import type { Editor } from "@tiptap/react";
import type {
  DocumentStats,
  PageOrientation,
  PageSize,
} from "@/types/document";

const MM_TO_PX = 3.7795275591;

export const PAGE_DIMENSIONS_MM: Record<
  PageSize,
  { width: number; height: number; label: string }
> = {
  a4: { width: 210, height: 297, label: "A4 (210 × 297 mm)" },
  letter: { width: 215.9, height: 279.4, label: "Letter (8.5 × 11 in)" },
  legal: { width: 215.9, height: 355.6, label: "Legal (8.5 × 14 in)" },
  a5: { width: 148, height: 210, label: "A5 (148 × 210 mm)" },
};

export function mmToPx(mm: number): number {
  return Math.round(mm * MM_TO_PX);
}

export function getPagePixelSize(
  size: PageSize,
  orientation: PageOrientation
): { widthPx: number; heightPx: number; widthMm: number; heightMm: number } {
  const base = PAGE_DIMENSIONS_MM[size];
  const widthMm = orientation === "portrait" ? base.width : base.height;
  const heightMm = orientation === "portrait" ? base.height : base.width;
  return {
    widthPx: mmToPx(widthMm),
    heightPx: mmToPx(heightMm),
    widthMm,
    heightMm,
  };
}

export function computeDocumentStats(editor: Editor | null): DocumentStats {
  if (!editor) {
    return {
      words: 0,
      characters: 0,
      charactersNoSpaces: 0,
      paragraphs: 0,
      readingTimeMinutes: 0,
    };
  }

  const text = editor.getText({ blockSeparator: "\n" });
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, "").length;

  let paragraphs = 0;
  editor.state.doc.descendants((node) => {
    if (
      (node.type.name === "paragraph" || node.type.name === "heading") &&
      node.textContent.trim().length > 0
    ) {
      paragraphs += 1;
    }
  });

  const readingTimeMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 225));

  return {
    words,
    characters,
    charactersNoSpaces,
    paragraphs,
    readingTimeMinutes,
  };
}
