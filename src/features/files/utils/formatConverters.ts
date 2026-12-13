import type TurndownServiceType from "turndown";
import {
  DEFAULT_PAGE_SETTINGS,
  type CkDocEnvelope,
  type DocumentFormat,
  type DocumentTab,
} from "@/types/document";

let turndownInstance: TurndownServiceType | null = null;

async function getTurndown(): Promise<TurndownServiceType> {
  if (turndownInstance) return turndownInstance;
  const { default: TurndownService } = await import("turndown");
  const service = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "*",
    strongDelimiter: "**",
  });
  service.addRule("strikethrough", {
    filter: ["del", "s"],
    replacement: (content) => `~~${content}~~`,
  });
  service.addRule("pageBreak", {
    filter: (node) =>
      node.nodeType === 1 &&
      ((node as HTMLElement).hasAttribute("data-page-break") ||
        (node as HTMLElement).classList.contains("page-break-node")),
    replacement: () => "\n\n---\n\n",
  });
  turndownInstance = service;
  return service;
}

export function extractFileName(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/");
  const parts = normalized.split("/");
  return parts[parts.length - 1] || "Untitled Document";
}

export function stripExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, "") || "Untitled Document";
}

export function detectFormatFromFilename(filename: string): DocumentFormat {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".ckdoc")) return "ckdoc";
  if (lower.endsWith(".docx")) return "docx";
  if (lower.endsWith(".md") || lower.endsWith(".markdown")) return "md";
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "html";
  return "txt";
}

export function sanitizeFilename(title: string): string {
  const cleaned = title.replace(/[<>:"/\\|?*\u0000-\u001F]/g, "").trim();
  return cleaned || "Untitled Document";
}

export function serializeCkDoc(tab: DocumentTab): string {
  const envelope: CkDocEnvelope = {
    schemaVersion: 1,
    app: "cekcok-office-writer",
    title: tab.title,
    contentHtml: tab.contentHtml,
    contentJson: tab.contentJson,
    pageSettings: tab.pageSettings,
    comments: tab.comments,
    snapshots: tab.snapshots,
    createdAt: tab.createdAt,
    updatedAt: new Date().toISOString(),
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseCkDoc(
  rawText: string,
  filePath: string | null,
  fallbackTitle: string
): Partial<DocumentTab> {
  let parsed: Partial<CkDocEnvelope>;
  try {
    parsed = JSON.parse(rawText) as Partial<CkDocEnvelope>;
  } catch {
    throw new Error("Invalid .ckdoc file: corrupted or unreadable JSON.");
  }
  return {
    title: parsed.title || fallbackTitle,
    filePath,
    format: "ckdoc",
    contentHtml: parsed.contentHtml ?? "<p></p>",
    contentJson: parsed.contentJson,
    pageSettings: {
      ...DEFAULT_PAGE_SETTINGS,
      ...parsed.pageSettings,
      margins: {
        ...DEFAULT_PAGE_SETTINGS.margins,
        ...parsed.pageSettings?.margins,
      },
    },
    comments: Array.isArray(parsed.comments) ? parsed.comments : [],
    snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
    createdAt: parsed.createdAt ?? new Date().toISOString(),
    updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    lastSavedAt: parsed.updatedAt ?? new Date().toISOString(),
    isDirty: false,
  };
}

export async function importDocxBytes(bytes: Uint8Array): Promise<string> {
  const { default: mammoth } = await import("mammoth");
  const arrayBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const result = await mammoth.convertToHtml({ arrayBuffer });
  return result.value || "<p></p>";
}

export async function markdownToHtml(markdown: string): Promise<string> {
  const { marked } = await import("marked");
  const html = marked.parse(markdown, { async: false });
  return typeof html === "string" ? html : "<p></p>";
}

export async function htmlToMarkdown(html: string): Promise<string> {
  const service = await getTurndown();
  return service.turndown(html || "");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function plainTextToHtml(text: string): string {
  if (!text.trim()) return "<p></p>";
  const blocks = text.split(/\r?\n\r?\n/);
  return blocks
    .map((block) => {
      const lines = block.split(/\r?\n/).map(escapeHtml).join("<br />");
      return `<p>${lines}</p>`;
    })
    .join("\n");
}

export function extractBodyHtml(rawHtml: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, "text/html");
  return doc.body?.innerHTML || "<p></p>";
}

export function htmlToPlainText(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html || "", "text/html");
  const blocks = doc.body.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, tr");
  if (blocks.length === 0) {
    return (doc.body.textContent ?? "").trim();
  }
  const lines: string[] = [];
  for (const el of Array.from(doc.body.children)) {
    const text = (el.textContent ?? "").trim();
    if (text) lines.push(text);
  }
  return lines.join("\n\n");
}

export function htmlToStandaloneHtml(tab: DocumentTab): string {
  const safeTitle = escapeHtml(tab.title);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    :root { color-scheme: light; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      max-width: 780px;
      margin: 48px auto;
      padding: 0 24px;
      line-height: ${tab.pageSettings.lineSpacing};
      font-size: 16px;
    }
    h1, h2, h3, h4, h5, h6 { color: #0f172a; line-height: 1.3; margin-top: 1.5em; margin-bottom: 0.5em; }
    h1 { font-size: 2rem; }
    h2 { font-size: 1.5rem; }
    h3 { font-size: 1.25rem; }
    p { margin: 0 0 1em; }
    blockquote {
      border-left: 3px solid #4f46e5;
      margin: 1em 0;
      padding: 0.25em 0 0.25em 1em;
      color: #475569;
    }
    pre {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 14px 16px;
      overflow-x: auto;
      font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.9em;
    }
    code {
      background: #f1f5f9;
      padding: 0.15em 0.35em;
      border-radius: 4px;
      font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.9em;
    }
    pre code { background: transparent; padding: 0; }
    table { border-collapse: collapse; width: 100%; margin: 1.25em 0; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
    th { background: #f8fafc; font-weight: 600; }
    hr { border: none; border-top: 1px solid #e2e8f0; margin: 1.5em 0; }
    img { max-width: 100%; height: auto; border-radius: 6px; }
    a { color: #4f46e5; text-decoration: underline; }
    .page-break-node { page-break-after: always; break-after: page; height: 0; overflow: hidden; }
  </style>
</head>
<body>
${tab.contentHtml}
</body>
</html>`;
}
