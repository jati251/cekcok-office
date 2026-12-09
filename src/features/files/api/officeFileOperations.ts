import { open } from "@tauri-apps/plugin-dialog";
import { readFileBytes } from "@/lib/tauriFiles";
import {
  isTauriRuntime,
  openRecentDocument,
} from "@/features/files/api/fileOperations";
import {
  detectFormatFromFilename,
  extractBodyHtml,
  importDocxBytes,
  markdownToHtml,
  parseCkDoc,
  plainTextToHtml,
  stripExtension,
} from "@/features/files/utils/formatConverters";
import type { DocumentTab } from "@/types/document";
import type { OfficeAppKind, SheetTab, SlideTab } from "@/types/office";

export type OpenedOfficeFile =
  | { kind: "writer"; data: Partial<DocumentTab> }
  | { kind: "sheets"; data: Partial<SheetTab> }
  | { kind: "slides"; data: Partial<SlideTab> };

export function detectOfficeAppFromFilename(filename: string): OfficeAppKind {
  const lower = filename.toLowerCase();
  if (
    lower.endsWith(".cksheet") ||
    lower.endsWith(".xlsx") ||
    lower.endsWith(".xls") ||
    lower.endsWith(".csv")
  ) {
    return "sheets";
  }
  if (lower.endsWith(".ckdeck") || lower.endsWith(".pptx")) {
    return "slides";
  }
  return "writer";
}

function pickAnyBrowserFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept =
      ".ckdoc,.docx,.md,.markdown,.html,.htm,.txt,.cksheet,.xlsx,.xls,.csv,.ckdeck";
    input.style.display = "none";

    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.addEventListener("change", () => {
      const file = input.files?.[0] ?? null;
      cleanup();
      resolve(file);
    });

    input.addEventListener("cancel", () => {
      cleanup();
      resolve(null);
    });

    document.body.appendChild(input);
    input.click();
  });
}

async function decodeBrowserWriterFile(file: File): Promise<Partial<DocumentTab>> {
  const format = detectFormatFromFilename(file.name);
  const title = stripExtension(file.name);

  if (format === "ckdoc") {
    return parseCkDoc(await file.text(), null, title);
  }
  if (format === "docx") {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentHtml = await importDocxBytes(bytes);
    return {
      title,
      filePath: null,
      format: "docx",
      contentHtml,
      isDirty: false,
      lastSavedAt: new Date().toISOString(),
    };
  }
  if (format === "md") {
    return {
      title,
      filePath: null,
      format: "md",
      contentHtml: await markdownToHtml(await file.text()),
      isDirty: false,
      lastSavedAt: new Date().toISOString(),
    };
  }
  if (format === "html") {
    return {
      title,
      filePath: null,
      format: "html",
      contentHtml: extractBodyHtml(await file.text()),
      isDirty: false,
      lastSavedAt: new Date().toISOString(),
    };
  }
  return {
    title,
    filePath: null,
    format: "txt",
    contentHtml: plainTextToHtml(await file.text()),
    isDirty: false,
    lastSavedAt: new Date().toISOString(),
  };
}

export async function openOfficeFileByPath(
  path: string
): Promise<OpenedOfficeFile | null> {
  if (!isTauriRuntime()) {
    return null;
  }

  const kind = detectOfficeAppFromFilename(path);
  if (kind === "sheets") {
    const [{ parseSheetFileBytes }, bytes] = await Promise.all([
      import("@/features/sheets/utils/sheetFiles"),
      readFileBytes(path),
    ]);
    const data = await parseSheetFileBytes(path, bytes);
    return { kind: "sheets", data: { ...data, filePath: path, isDirty: false } };
  }
  if (kind === "slides") {
    const [{ parseSlideFileBytes }, bytes] = await Promise.all([
      import("@/features/slides/utils/slideFiles"),
      readFileBytes(path),
    ]);
    const data = parseSlideFileBytes(path, bytes);
    return { kind: "slides", data: { ...data, filePath: path, isDirty: false } };
  }

  const data = await openRecentDocument(path);
  if (!data) return null;
  return { kind: "writer", data: { ...data, isDirty: false } };
}

export async function openAnyOfficeFile(): Promise<OpenedOfficeFile | null> {
  if (isTauriRuntime()) {
    const selected = await open({
      multiple: false,
      directory: false,
      filters: [
        {
          name: "All Cekcok Office Files",
          extensions: [
            "ckdoc",
            "docx",
            "md",
            "markdown",
            "html",
            "htm",
            "txt",
            "cksheet",
            "xlsx",
            "xls",
            "csv",
            "ckdeck",
          ],
        },
        {
          name: "Documents (Writer)",
          extensions: ["ckdoc", "docx", "md", "markdown", "html", "htm", "txt"],
        },
        {
          name: "Spreadsheets (Sheets)",
          extensions: ["cksheet", "xlsx", "xls", "csv"],
        },
        {
          name: "Presentations (Slides)",
          extensions: ["ckdeck"],
        },
      ],
    });

    if (!selected || Array.isArray(selected)) {
      return null;
    }

    return openOfficeFileByPath(selected);
  }

  const file = await pickAnyBrowserFile();
  if (!file) return null;

  const kind = detectOfficeAppFromFilename(file.name);
  if (kind === "sheets") {
    const [{ parseSheetFileBytes }, buffer] = await Promise.all([
      import("@/features/sheets/utils/sheetFiles"),
      file.arrayBuffer(),
    ]);
    const data = await parseSheetFileBytes(file.name, new Uint8Array(buffer));
    return { kind: "sheets", data: { ...data, filePath: null, isDirty: false } };
  }
  if (kind === "slides") {
    const [{ parseSlideFileBytes }, buffer] = await Promise.all([
      import("@/features/slides/utils/slideFiles"),
      file.arrayBuffer(),
    ]);
    const data = parseSlideFileBytes(file.name, new Uint8Array(buffer));
    return { kind: "slides", data: { ...data, filePath: null, isDirty: false } };
  }

  const data = await decodeBrowserWriterFile(file);
  return { kind: "writer", data };
}
