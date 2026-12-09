export type DocumentFormat = "ckdoc" | "docx" | "md" | "html" | "txt";

export type PageSize = "a4" | "letter" | "legal" | "a5";

export type PageOrientation = "portrait" | "landscape";

export interface PageMargins {
  /** Margins in millimeters */
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PageSettings {
  size: PageSize;
  orientation: PageOrientation;
  margins: PageMargins;
  lineSpacing: number;
  showPageNumbers: boolean;
  headerText: string;
  footerText: string;
  columns: 1 | 2;
}

export interface DocumentCommentReply {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

export interface DocumentComment {
  id: string;
  author: string;
  content: string;
  quotedText: string;
  createdAt: string;
  updatedAt?: string;
  resolved: boolean;
  replies: DocumentCommentReply[];
}

export interface DocumentSnapshot {
  id: string;
  label: string;
  contentHtml: string;
  contentJson?: Record<string, unknown>;
  wordCount: number;
  createdAt: string;
  isAuto?: boolean;
}

export interface DocumentStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  paragraphs: number;
  readingTimeMinutes: number;
}

export interface DocumentTab {
  id: string;
  title: string;
  filePath: string | null;
  format: DocumentFormat;
  contentHtml: string;
  contentJson?: Record<string, unknown>;
  isDirty: boolean;
  lastSavedAt: string | null;
  createdAt: string;
  updatedAt: string;
  pageSettings: PageSettings;
  comments: DocumentComment[];
  snapshots: DocumentSnapshot[];
  zoom: number;
}

export interface RecentFile {
  path: string;
  name: string;
  format: DocumentFormat;
  lastOpenedAt: string;
  pinned?: boolean;
}

export type EditorTheme = "system" | "light" | "sepia" | "dark";

export type ToolbarMode = "ribbon" | "compact" | "focus";

export type SidebarPanel =
  | "none"
  | "outline"
  | "comments"
  | "history"
  | "templates"
  | "find-replace";

export interface OutlineHeading {
  id: string;
  level: number;
  text: string;
  pos: number;
}

export type TemplateCategory =
  | "general"
  | "business"
  | "academic"
  | "personal"
  | "technical";

export interface DocumentTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  contentHtml: string;
  pageSettings?: Partial<PageSettings>;
}

export type UpdateStatus =
  | "idle"
  | "checking"
  | "available"
  | "downloading"
  | "ready"
  | "up-to-date"
  | "error";

export interface UpdateState {
  status: UpdateStatus;
  currentVersion: string;
  availableVersion: string | null;
  releaseNotes: string | null;
  progress: number;
  error: string | null;
}

export interface FileMetadata {
  path: string;
  name: string;
  sizeBytes: number;
  modifiedAtMs: number | null;
  readonly: boolean;
}

/**
 * Native `.ckdoc` JSON document container schema.
 */
export interface CkDocEnvelope {
  schemaVersion: 1;
  app: "cekcok-office-writer";
  title: string;
  contentHtml: string;
  contentJson?: Record<string, unknown>;
  pageSettings: PageSettings;
  comments: DocumentComment[];
  snapshots: DocumentSnapshot[];
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  size: "a4",
  orientation: "portrait",
  margins: {
    top: 25.4,
    right: 25.4,
    bottom: 25.4,
    left: 25.4,
  },
  lineSpacing: 1.5,
  showPageNumbers: true,
  headerText: "",
  footerText: "",
  columns: 1,
};
