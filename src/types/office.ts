import type { DocumentTab } from "./document";

export type OfficeAppKind = "writer" | "sheets" | "slides";

export type SheetFileFormat = "cksheet" | "xlsx" | "csv";
export type SlideFileFormat = "ckdeck" | "pptx";
export type OfficeFileFormat =
  | "ckdoc"
  | "docx"
  | "md"
  | "html"
  | "txt"
  | SheetFileFormat
  | SlideFileFormat;

export type CellNumberFormat =
  | "general"
  | "number"
  | "currency-usd"
  | "currency-idr"
  | "percent"
  | "date";

export interface CellFormat {
  bold?: boolean;
  italic?: boolean;
  align?: "left" | "center" | "right";
  color?: string;
  bgColor?: string;
  numberFormat?: CellNumberFormat;
}

export interface SheetCell {
  raw: string;
  format?: CellFormat;
}

export interface WorksheetData {
  id: string;
  name: string;
  rowCount: number;
  colCount: number;
  cells: Record<string, SheetCell>;
  colWidths: Record<number, number>;
  freezeHeader: boolean;
}

export interface SpreadsheetWorkbook {
  activeSheetId: string;
  sheets: WorksheetData[];
}

export interface SheetTab {
  id: string;
  kind: "sheets";
  title: string;
  filePath: string | null;
  format: SheetFileFormat;
  isDirty: boolean;
  lastSavedAt: string | null;
  createdAt: string;
  updatedAt: string;
  workbook: SpreadsheetWorkbook;
}

export interface CkSheetEnvelope {
  schemaVersion: 1;
  app: "cekcok-office";
  kind: "sheets";
  title: string;
  workbook: SpreadsheetWorkbook;
  createdAt: string;
  updatedAt: string;
}

export type SlideElementType = "text" | "shape" | "image";
export type SlideShapeKind = "rect" | "rounded" | "ellipse" | "line";

export interface SlideElement {
  id: string;
  type: SlideElementType;
  /** Coordinates in logical 960x540 (16:9) canvas space */
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  content?: string;
  fontSize?: number;
  fontWeight?: "normal" | "semibold" | "bold";
  fontStyle?: "normal" | "italic";
  textDecoration?: "none" | "underline";
  textAlign?: "left" | "center" | "right";
  color?: string;
  bgColor?: string;
  shapeKind?: SlideShapeKind;
  strokeColor?: string;
  strokeWidth?: number;
  opacity?: number;
  src?: string;
}

export type SlideThemeId =
  | "minimal-light"
  | "executive-slate"
  | "cobalt-indigo"
  | "warm-paper"
  | "midnight-dark";

export type SlideTransition = "none" | "fade" | "slide";

export interface SlidePage {
  id: string;
  title: string;
  backgroundColor?: string;
  notes: string;
  elements: SlideElement[];
}

export interface PresentationDeck {
  activeSlideId: string;
  themeId: SlideThemeId;
  transition: SlideTransition;
  slides: SlidePage[];
}

export interface SlideTab {
  id: string;
  kind: "slides";
  title: string;
  filePath: string | null;
  format: SlideFileFormat;
  isDirty: boolean;
  lastSavedAt: string | null;
  createdAt: string;
  updatedAt: string;
  deck: PresentationDeck;
}

export interface CkDeckEnvelope {
  schemaVersion: 1;
  app: "cekcok-office";
  kind: "slides";
  title: string;
  deck: PresentationDeck;
  createdAt: string;
  updatedAt: string;
}

export interface WriterTab extends DocumentTab {
  kind: "writer";
}

export type OfficeTab = WriterTab | SheetTab | SlideTab;

export interface OfficeRecentFile {
  path: string;
  name: string;
  kind: OfficeAppKind;
  format: OfficeFileFormat;
  lastOpenedAt: string;
  pinned?: boolean;
}

export interface OfficeTemplate {
  id: string;
  kind: OfficeAppKind;
  name: string;
  category: string;
  description: string;
}
