import { open, save } from "@tauri-apps/plugin-dialog";
import {
  readFileBytes,
  readFileText,
  writeFileBytes,
  writeFileText,
} from "@/lib/tauriFiles";
import type { DocumentFormat, DocumentTab } from "@/types/document";
import {
  detectFormatFromFilename,
  extractBodyHtml,
  extractFileName,
  htmlToMarkdown,
  htmlToPlainText,
  htmlToStandaloneHtml,
  importDocxBytes,
  markdownToHtml,
  parseCkDoc,
  plainTextToHtml,
  sanitizeFilename,
  serializeCkDoc,
  stripExtension,
} from "@/features/files/utils/formatConverters";

export interface SaveDocumentResult {
  filePath: string;
  format: DocumentFormat;
  title: string;
}

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pickBrowserFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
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

async function decodeDocumentFromSource(
  filename: string,
  filePath: string | null,
  readText: () => Promise<string>,
  readBytes: () => Promise<Uint8Array>
): Promise<Partial<DocumentTab>> {
  const format = detectFormatFromFilename(filename);
  const title = stripExtension(filename);

  if (format === "ckdoc") {
    const raw = await readText();
    return parseCkDoc(raw, filePath, title);
  }

  if (format === "docx") {
    const bytes = await readBytes();
    const contentHtml = await importDocxBytes(bytes);
    return {
      title,
      filePath,
      format: "docx",
      contentHtml,
      isDirty: false,
      lastSavedAt: new Date().toISOString(),
    };
  }

  if (format === "md") {
    const raw = await readText();
    return {
      title,
      filePath,
      format: "md",
      contentHtml: await markdownToHtml(raw),
      isDirty: false,
      lastSavedAt: new Date().toISOString(),
    };
  }

  if (format === "html") {
    const raw = await readText();
    return {
      title,
      filePath,
      format: "html",
      contentHtml: extractBodyHtml(raw),
      isDirty: false,
      lastSavedAt: new Date().toISOString(),
    };
  }

  const raw = await readText();
  return {
    title,
    filePath,
    format: "txt",
    contentHtml: plainTextToHtml(raw),
    isDirty: false,
    lastSavedAt: new Date().toISOString(),
  };
}

export async function openDocumentFromDisk(): Promise<Partial<DocumentTab> | null> {
  if (isTauriRuntime()) {
    const selected = await open({
      multiple: false,
      directory: false,
      filters: [
        {
          name: "Supported Documents",
          extensions: ["ckdoc", "docx", "md", "markdown", "html", "htm", "txt"],
        },
        { name: "Cekcok Document", extensions: ["ckdoc"] },
        { name: "Microsoft Word", extensions: ["docx"] },
        { name: "Markdown", extensions: ["md", "markdown"] },
        { name: "HTML Document", extensions: ["html", "htm"] },
        { name: "Plain Text", extensions: ["txt"] },
      ],
    });

    if (!selected || Array.isArray(selected)) {
      return null;
    }

    return openRecentDocument(selected);
  }

  const file = await pickBrowserFile(".ckdoc,.docx,.md,.markdown,.html,.htm,.txt");
  if (!file) return null;

  return decodeDocumentFromSource(
    file.name,
    null,
    () => file.text(),
    async () => new Uint8Array(await file.arrayBuffer())
  );
}

export async function openRecentDocument(
  path: string
): Promise<Partial<DocumentTab> | null> {
  if (!isTauriRuntime()) {
    return null;
  }

  const filename = extractFileName(path);
  return decodeDocumentFromSource(
    filename,
    path,
    () => readFileText(path),
    () => readFileBytes(path)
  );
}

async function writeDocumentToPath(
  tab: DocumentTab,
  filePath: string,
  format: DocumentFormat
): Promise<void> {
  if (format === "docx") {
    const { exportDocumentToDocxBytes } = await import(
      "@/features/files/utils/docxExport"
    );
    const bytes = await exportDocumentToDocxBytes(tab);
    await writeFileBytes(filePath, bytes);
    return;
  }

  if (format === "ckdoc") {
    await writeFileText(filePath, serializeCkDoc(tab));
    return;
  }

  if (format === "md") {
    await writeFileText(filePath, await htmlToMarkdown(tab.contentHtml));
    return;
  }

  if (format === "html") {
    await writeFileText(filePath, htmlToStandaloneHtml(tab));
    return;
  }

  await writeFileText(filePath, htmlToPlainText(tab.contentHtml));
}

async function downloadDocumentInBrowser(
  tab: DocumentTab,
  format: DocumentFormat
): Promise<SaveDocumentResult> {
  const baseName = sanitizeFilename(tab.title);
  const filename = `${baseName}.${format}`;

  if (format === "docx") {
    const { exportDocumentToDocxBytes } = await import(
      "@/features/files/utils/docxExport"
    );
    const bytes = await exportDocumentToDocxBytes(tab);
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    triggerBrowserDownload(blob, filename);
  } else if (format === "ckdoc") {
    const blob = new Blob([serializeCkDoc(tab)], {
      type: "application/json;charset=utf-8",
    });
    triggerBrowserDownload(blob, filename);
  } else if (format === "md") {
    const blob = new Blob([await htmlToMarkdown(tab.contentHtml)], {
      type: "text/markdown;charset=utf-8",
    });
    triggerBrowserDownload(blob, filename);
  } else if (format === "html") {
    const blob = new Blob([htmlToStandaloneHtml(tab)], {
      type: "text/html;charset=utf-8",
    });
    triggerBrowserDownload(blob, filename);
  } else {
    const blob = new Blob([htmlToPlainText(tab.contentHtml)], {
      type: "text/plain;charset=utf-8",
    });
    triggerBrowserDownload(blob, filename);
  }

  return {
    filePath: filename,
    format,
    title: baseName,
  };
}

function getSaveFilters(preferredFormat?: DocumentFormat) {
  const all: { format: DocumentFormat; name: string; extensions: string[] }[] = [
    { format: "ckdoc", name: "Cekcok Document (.ckdoc)", extensions: ["ckdoc"] },
    { format: "docx", name: "Microsoft Word (.docx)", extensions: ["docx"] },
    { format: "md", name: "Markdown (.md)", extensions: ["md"] },
    { format: "html", name: "HTML Document (.html)", extensions: ["html"] },
    { format: "txt", name: "Plain Text (.txt)", extensions: ["txt"] },
  ];

  if (!preferredFormat) {
    return all.map(({ name, extensions }) => ({ name, extensions }));
  }

  const primary = all.find((item) => item.format === preferredFormat);
  const rest = all.filter((item) => item.format !== preferredFormat);
  return (primary ? [primary, ...rest] : all).map(({ name, extensions }) => ({
    name,
    extensions,
  }));
}

export async function saveDocument(
  tab: DocumentTab
): Promise<SaveDocumentResult | null> {
  if (isTauriRuntime() && tab.filePath) {
    const format = detectFormatFromFilename(tab.filePath);
    await writeDocumentToPath(tab, tab.filePath, format);
    return {
      filePath: tab.filePath,
      format,
      title: stripExtension(extractFileName(tab.filePath)),
    };
  }

  return saveDocumentAs(tab, tab.format);
}

export async function saveDocumentAs(
  tab: DocumentTab,
  preferredFormat?: DocumentFormat
): Promise<SaveDocumentResult | null> {
  const targetFormat = preferredFormat ?? tab.format ?? "ckdoc";

  if (!isTauriRuntime()) {
    return downloadDocumentInBrowser(tab, targetFormat);
  }

  const defaultName = `${sanitizeFilename(tab.title)}.${targetFormat}`;
  const chosenPath = await save({
    defaultPath: defaultName,
    filters: getSaveFilters(targetFormat),
  });

  if (!chosenPath) {
    return null;
  }

  const chosenFilename = extractFileName(chosenPath);
  const hasExt = chosenFilename.includes(".");
  const finalFormat = detectFormatFromFilename(chosenFilename);
  const finalPath = hasExt ? chosenPath : `${chosenPath}.${targetFormat}`;
  const effectiveFormat = hasExt ? finalFormat : targetFormat;

  await writeDocumentToPath(tab, finalPath, effectiveFormat);

  return {
    filePath: finalPath,
    format: effectiveFormat,
    title: stripExtension(extractFileName(finalPath)),
  };
}

function getMimeTypeForImage(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export async function insertImageFromDisk(): Promise<string | null> {
  if (isTauriRuntime()) {
    const selected = await open({
      multiple: false,
      directory: false,
      filters: [
        {
          name: "Images",
          extensions: ["png", "jpg", "jpeg", "webp", "gif", "svg"],
        },
      ],
    });

    if (!selected || Array.isArray(selected)) {
      return null;
    }

    const bytes = await readFileBytes(selected);
    const mime = getMimeTypeForImage(selected);
    return `data:${mime};base64,${bytesToBase64(bytes)}`;
  }

  const file = await pickBrowserFile(".png,.jpg,.jpeg,.webp,.gif,.svg,image/*");
  if (!file) return null;

  return new Promise<string | null>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === "string" ? reader.result : null);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function printOrExportPdf(): void {
  if (typeof window !== "undefined" && typeof window.print === "function") {
    window.print();
  }
}
