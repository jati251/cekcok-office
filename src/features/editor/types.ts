export interface FormatPainterMarks {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  color: string | null;
  highlight: string | null;
  fontFamily: string | null;
  fontSize: string | null;
}

export type RibbonTab = "home" | "insert" | "layout" | "view";
