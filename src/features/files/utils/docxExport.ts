import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  LevelFormat,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
  type IParagraphOptions,
  type ParagraphChild,
} from "docx";
import type { DocumentTab, PageSize } from "@/types/document";

interface InlineStyleState {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
  subScript?: boolean;
  superScript?: boolean;
  highlight?: boolean;
  color?: string;
}

const MM_TO_TWIPS = 56.6929;

function mmToTwips(mm: number): number {
  return Math.round(mm * MM_TO_TWIPS);
}

function getPageDimensionsMm(size: PageSize): { width: number; height: number } {
  switch (size) {
    case "letter":
      return { width: 215.9, height: 279.4 };
    case "legal":
      return { width: 215.9, height: 355.6 };
    case "a5":
      return { width: 148, height: 210 };
    case "a4":
    default:
      return { width: 210, height: 297 };
  }
}

function parseAlignment(el: Element): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  const styleAlign = (el as HTMLElement).style?.textAlign;
  const alignAttr = el.getAttribute("align") ?? styleAlign ?? "";
  switch (alignAttr.toLowerCase()) {
    case "center":
      return AlignmentType.CENTER;
    case "right":
      return AlignmentType.RIGHT;
    case "justify":
      return AlignmentType.JUSTIFIED;
    case "left":
      return AlignmentType.LEFT;
    default:
      return undefined;
  }
}

function normalizeHexColor(cssColor: string | undefined): string | undefined {
  if (!cssColor) return undefined;
  const trimmed = cssColor.trim();
  const hexMatch = /^#([0-9a-fA-F]{6})$/.exec(trimmed);
  if (hexMatch) return hexMatch[1].toUpperCase();
  const shortHexMatch = /^#([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortHexMatch) {
    const [r, g, b] = shortHexMatch[1].split("");
    return `${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const rgbMatch = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(trimmed);
  if (rgbMatch) {
    const toHex = (n: string) =>
      Math.min(255, Math.max(0, Number(n)))
        .toString(16)
        .padStart(2, "0")
        .toUpperCase();
    return `${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`;
  }
  return undefined;
}

function createTextRun(text: string, style: InlineStyleState): TextRun {
  return new TextRun({
    text,
    bold: style.bold,
    italics: style.italics,
    underline: style.underline ? { type: UnderlineType.SINGLE } : undefined,
    strike: style.strike,
    subScript: style.subScript,
    superScript: style.superScript,
    font: style.code ? "Courier New" : undefined,
    shading: style.code
      ? { type: ShadingType.CLEAR, color: "auto", fill: "F1F5F9" }
      : style.highlight
        ? { type: ShadingType.CLEAR, color: "auto", fill: "FEF08A" }
        : undefined,
    color: style.color,
  });
}

function collectInlineRuns(node: Node, style: InlineStyleState): ParagraphChild[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    if (!text) return [];
    return [createTextRun(text, style)];
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return [];
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === "br") {
    return [new TextRun({ break: 1 })];
  }

  if (tag === "a") {
    const href = el.getAttribute("href") ?? "";
    const linkStyle: InlineStyleState = {
      ...style,
      underline: true,
      color: style.color ?? "2563EB",
    };
    const innerText = el.textContent ?? href;
    if (href && /^https?:\/\//i.test(href)) {
      return [
        new ExternalHyperlink({
          link: href,
          children: [createTextRun(innerText, linkStyle)],
        }),
      ];
    }
    return [createTextRun(innerText, linkStyle)];
  }

  const nextStyle: InlineStyleState = { ...style };
  if (tag === "strong" || tag === "b") nextStyle.bold = true;
  if (tag === "em" || tag === "i") nextStyle.italics = true;
  if (tag === "u") nextStyle.underline = true;
  if (tag === "s" || tag === "del" || tag === "strike") nextStyle.strike = true;
  if (tag === "code") nextStyle.code = true;
  if (tag === "sub") nextStyle.subScript = true;
  if (tag === "sup") nextStyle.superScript = true;
  if (tag === "mark") nextStyle.highlight = true;

  const inlineColor = normalizeHexColor(el.style?.color);
  if (inlineColor) nextStyle.color = inlineColor;

  const runs: ParagraphChild[] = [];
  for (const child of Array.from(el.childNodes)) {
    runs.push(...collectInlineRuns(child, nextStyle));
  }
  return runs;
}

function headingLevelForTag(tag: string): (typeof HeadingLevel)[keyof typeof HeadingLevel] | null {
  switch (tag) {
    case "h1":
      return HeadingLevel.HEADING_1;
    case "h2":
      return HeadingLevel.HEADING_2;
    case "h3":
      return HeadingLevel.HEADING_3;
    case "h4":
      return HeadingLevel.HEADING_4;
    case "h5":
      return HeadingLevel.HEADING_5;
    case "h6":
      return HeadingLevel.HEADING_6;
    default:
      return null;
  }
}

function convertListElement(
  listEl: HTMLElement,
  ordered: boolean,
  level: number
): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  const isTaskList = listEl.getAttribute("data-type") === "taskList";

  for (const child of Array.from(listEl.children)) {
    if (child.tagName.toLowerCase() !== "li") continue;
    const li = child as HTMLElement;
    const isChecked = li.getAttribute("data-checked") === "true";

    const inlineChildren: ParagraphChild[] = [];
    const nestedLists: { el: HTMLElement; ordered: boolean }[] = [];

    for (const liChild of Array.from(li.childNodes)) {
      if (liChild.nodeType === Node.ELEMENT_NODE) {
        const liChildEl = liChild as HTMLElement;
        const childTag = liChildEl.tagName.toLowerCase();
        if (childTag === "ul") {
          nestedLists.push({ el: liChildEl, ordered: false });
          continue;
        }
        if (childTag === "ol") {
          nestedLists.push({ el: liChildEl, ordered: true });
          continue;
        }
        if (childTag === "label" && isTaskList) {
          continue;
        }
      }
      inlineChildren.push(...collectInlineRuns(liChild, {}));
    }

    if (isTaskList) {
      const prefix = isChecked ? "☑ " : "☐ ";
      paragraphs.push(
        new Paragraph({
          indent: { left: 360 * (level + 1) },
          spacing: { after: 80 },
          children: [new TextRun({ text: prefix }), ...inlineChildren],
        })
      );
    } else if (ordered) {
      paragraphs.push(
        new Paragraph({
          numbering: { reference: "cekcok-ordered-list", level: Math.min(level, 4) },
          spacing: { after: 80 },
          children: inlineChildren.length > 0 ? inlineChildren : [new TextRun("")],
        })
      );
    } else {
      paragraphs.push(
        new Paragraph({
          bullet: { level: Math.min(level, 4) },
          spacing: { after: 80 },
          children: inlineChildren.length > 0 ? inlineChildren : [new TextRun("")],
        })
      );
    }

    for (const nested of nestedLists) {
      paragraphs.push(...convertListElement(nested.el, nested.ordered, level + 1));
    }
  }

  return paragraphs;
}

function convertTableElement(tableEl: HTMLElement): Table {
  const rowEls = Array.from(tableEl.querySelectorAll("tr"));
  const rows: TableRow[] = rowEls.map((tr) => {
    const cellEls = Array.from(tr.children).filter((c) => {
      const t = c.tagName.toLowerCase();
      return t === "td" || t === "th";
    }) as HTMLElement[];

    const cells: TableCell[] = cellEls.map((cellEl) => {
      const isHeader = cellEl.tagName.toLowerCase() === "th";
      const cellParagraphs: Paragraph[] = [];

      const blockChildren = Array.from(cellEl.children).filter((c) => {
        const t = c.tagName.toLowerCase();
        return t === "p" || t === "div" || t === "ul" || t === "ol";
      }) as HTMLElement[];

      if (blockChildren.length > 0) {
        for (const block of blockChildren) {
          const runs = collectInlineRuns(block, { bold: isHeader || undefined });
          cellParagraphs.push(
            new Paragraph({
              children: runs.length > 0 ? runs : [new TextRun("")],
              spacing: { after: 40 },
            })
          );
        }
      } else {
        const runs = collectInlineRuns(cellEl, { bold: isHeader || undefined });
        cellParagraphs.push(
          new Paragraph({
            children: runs.length > 0 ? runs : [new TextRun("")],
          })
        );
      }

      return new TableCell({
        children: cellParagraphs,
        shading: isHeader
          ? { type: ShadingType.CLEAR, color: "auto", fill: "F1F5F9" }
          : undefined,
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
      });
    });

    return new TableRow({
      tableHeader: cellEls.every((c) => c.tagName.toLowerCase() === "th"),
      children:
        cells.length > 0
          ? cells
          : [new TableCell({ children: [new Paragraph("")] })],
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows:
      rows.length > 0
        ? rows
        : [new TableRow({ children: [new TableCell({ children: [new Paragraph("")] })] })],
  });
}

function convertBlockElement(el: HTMLElement): (Paragraph | Table)[] {
  const tag = el.tagName.toLowerCase();

  if (el.hasAttribute("data-page-break") || el.classList.contains("page-break-node")) {
    return [new Paragraph({ pageBreakBefore: true, children: [] })];
  }

  const headingLevel = headingLevelForTag(tag);
  if (headingLevel) {
    const runs = collectInlineRuns(el, {});
    return [
      new Paragraph({
        heading: headingLevel,
        alignment: parseAlignment(el),
        spacing: { before: 240, after: 120 },
        children: runs.length > 0 ? runs : [new TextRun("")],
      }),
    ];
  }

  if (tag === "p") {
    const runs = collectInlineRuns(el, {});
    const options: IParagraphOptions = {
      alignment: parseAlignment(el),
      spacing: { after: 140 },
      children: runs.length > 0 ? runs : [new TextRun("")],
    };
    return [new Paragraph(options)];
  }

  if (tag === "ul") {
    return convertListElement(el, false, 0);
  }

  if (tag === "ol") {
    return convertListElement(el, true, 0);
  }

  if (tag === "blockquote") {
    const quoteParagraphs: Paragraph[] = [];
    const innerParagraphs = Array.from(el.children);
    const targets = innerParagraphs.length > 0 ? innerParagraphs : [el];
    for (const target of targets) {
      const runs = collectInlineRuns(target, { italics: true, color: "475569" });
      quoteParagraphs.push(
        new Paragraph({
          indent: { left: 480 },
          border: {
            left: {
              color: "6366F1",
              space: 12,
              style: BorderStyle.SINGLE,
              size: 18,
            },
          },
          spacing: { before: 80, after: 120 },
          children: runs.length > 0 ? runs : [new TextRun("")],
        })
      );
    }
    return quoteParagraphs;
  }

  if (tag === "pre") {
    const codeText = el.textContent ?? "";
    const lines = codeText.split(/\r?\n/);
    return lines.map(
      (line, idx) =>
        new Paragraph({
          shading: { type: ShadingType.CLEAR, color: "auto", fill: "F8FAFC" },
          indent: { left: 240, right: 240 },
          spacing: {
            before: idx === 0 ? 120 : 0,
            after: idx === lines.length - 1 ? 160 : 0,
            line: 260,
          },
          children: [
            new TextRun({
              text: line || " ",
              font: "Courier New",
              size: 20,
              color: "1E293B",
            }),
          ],
        })
    );
  }

  if (tag === "hr") {
    return [
      new Paragraph({
        border: {
          bottom: {
            color: "CBD5E1",
            space: 6,
            style: BorderStyle.SINGLE,
            size: 6,
          },
        },
        spacing: { before: 160, after: 160 },
        children: [],
      }),
    ];
  }

  if (tag === "table") {
    return [convertTableElement(el)];
  }

  if (tag === "div" || tag === "section" || tag === "article" || tag === "header" || tag === "footer") {
    const blocks: (Paragraph | Table)[] = [];
    for (const child of Array.from(el.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        blocks.push(...convertBlockElement(child as HTMLElement));
      } else if (child.nodeType === Node.TEXT_NODE && child.textContent?.trim()) {
        blocks.push(
          new Paragraph({
            spacing: { after: 120 },
            children: [new TextRun(child.textContent.trim())],
          })
        );
      }
    }
    return blocks;
  }

  const fallbackRuns = collectInlineRuns(el, {});
  if (fallbackRuns.length > 0) {
    return [new Paragraph({ spacing: { after: 120 }, children: fallbackRuns })];
  }
  return [];
}

/**
 * Converts a Cekcok Office Writer DocumentTab into a real Microsoft Word `.docx` binary buffer.
 */
export async function exportDocumentToDocxBytes(tab: DocumentTab): Promise<Uint8Array> {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(tab.contentHtml || "<p></p>", "text/html");

  const children: (Paragraph | Table)[] = [];
  for (const node of Array.from(parsed.body.childNodes)) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      children.push(...convertBlockElement(node as HTMLElement));
    } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun(node.textContent.trim())],
        })
      );
    }
  }

  if (children.length === 0) {
    children.push(new Paragraph({ children: [new TextRun("")] }));
  }

  const dims = getPageDimensionsMm(tab.pageSettings.size);
  const isLandscape = tab.pageSettings.orientation === "landscape";

  const doc = new Document({
    title: tab.title,
    creator: "Cekcok Office Writer",
    numbering: {
      config: [
        {
          reference: "cekcok-ordered-list",
          levels: [0, 1, 2, 3, 4].map((level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.START,
            style: {
              paragraph: {
                indent: { left: 720 * (level + 1), hanging: 360 },
              },
            },
          })),
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: mmToTwips(isLandscape ? dims.height : dims.width),
              height: mmToTwips(isLandscape ? dims.width : dims.height),
              orientation: isLandscape
                ? PageOrientation.LANDSCAPE
                : PageOrientation.PORTRAIT,
            },
            margin: {
              top: mmToTwips(tab.pageSettings.margins.top),
              right: mmToTwips(tab.pageSettings.margins.right),
              bottom: mmToTwips(tab.pageSettings.margins.bottom),
              left: mmToTwips(tab.pageSettings.margins.left),
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  return new Uint8Array(await blob.arrayBuffer());
}
