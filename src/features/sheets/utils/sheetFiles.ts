import { open, save } from "@tauri-apps/plugin-dialog";
import type * as XLSXTypes from "xlsx";
import {
  extractFileName,
  isTauriRuntime,
  stripExtension,
} from "@/features/files";
import {
  readFileBytes,
  writeFileBytes,
  writeFileText,
} from "@/lib/tauriFiles";
import type {
  CkSheetEnvelope,
  SheetCell,
  SheetFileFormat,
  SheetTab,
  SpreadsheetWorkbook,
  WorksheetData,
} from "@/types/office";
import {
  cellKey,
  evaluateSheet,
  isFormulaError,
  parseCellKey,
} from "./formulaEngine";

export const DEFAULT_ROW_COUNT = 50;
export const DEFAULT_COL_COUNT = 16;

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeFilename(title: string): string {
  const cleaned = title.replace(/[<>:"/\\|?*]+/g, "").trim();
  return cleaned || "Untitled Spreadsheet";
}

function detectSheetFormat(pathOrName: string): SheetFileFormat {
  const lower = pathOrName.toLowerCase();
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) return "xlsx";
  if (lower.endsWith(".csv")) return "csv";
  return "cksheet";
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

/**
 * Create a fresh empty worksheet with default dimensions.
 */
export function createEmptyWorksheet(name = "Sheet 1"): WorksheetData {
  return {
    id: generateId("sheet"),
    name,
    rowCount: DEFAULT_ROW_COUNT,
    colCount: DEFAULT_COL_COUNT,
    cells: {},
    colWidths: {},
    freezeHeader: true,
  };
}

/**
 * Create a new empty SpreadsheetWorkbook (50 rows x 16 cols, freezeHeader: true).
 */
export function createEmptyWorkbook(sheetName = "Sheet 1"): SpreadsheetWorkbook {
  const sheet = createEmptyWorksheet(sheetName);
  return {
    activeSheetId: sheet.id,
    sheets: [sheet],
  };
}

function worksheetFromXlsx(
  XLSX: typeof XLSXTypes,
  name: string,
  ws: XLSXTypes.WorkSheet
): WorksheetData {
  const cells: Record<string, SheetCell> = {};
  let maxRow = DEFAULT_ROW_COUNT;
  let maxCol = DEFAULT_COL_COUNT;

  const ref = ws["!ref"];
  if (ref) {
    const range = XLSX.utils.decode_range(ref);
    maxRow = Math.max(DEFAULT_ROW_COUNT, range.e.r + 10);
    maxCol = Math.max(DEFAULT_COL_COUNT, range.e.c + 4);
  }

  for (const key of Object.keys(ws)) {
    if (key.startsWith("!")) continue;
    const parsedKey = parseCellKey(key);
    if (!parsedKey) continue;

    const cellObj = ws[key] as XLSXTypes.CellObject | undefined;
    if (!cellObj) continue;

    let raw = "";
    if (typeof cellObj.f === "string" && cellObj.f.trim() !== "") {
      raw = cellObj.f.startsWith("=") ? cellObj.f : `=${cellObj.f}`;
    } else if (cellObj.v !== undefined && cellObj.v !== null) {
      raw = String(cellObj.v);
    }

    if (raw !== "") {
      const canonical = cellKey(parsedKey.row, parsedKey.col);
      cells[canonical] = { raw };
    }
  }

  const colWidths: Record<number, number> = {};
  const cols = ws["!cols"];
  if (Array.isArray(cols)) {
    cols.forEach((colInfo, idx) => {
      if (colInfo && typeof colInfo.wpx === "number" && colInfo.wpx > 40) {
        colWidths[idx] = Math.round(colInfo.wpx);
      } else if (colInfo && typeof colInfo.wch === "number" && colInfo.wch > 4) {
        colWidths[idx] = Math.round(colInfo.wch * 8.5);
      }
    });
  }

  return {
    id: generateId("sheet"),
    name,
    rowCount: maxRow,
    colCount: maxCol,
    cells,
    colWidths,
    freezeHeader: true,
  };
}

function workbookToXlsx(
  XLSX: typeof XLSXTypes,
  workbook: SpreadsheetWorkbook
): XLSXTypes.WorkBook {
  const wb = XLSX.utils.book_new();
  const usedNames = new Set<string>();

  for (const sheet of workbook.sheets) {
    const evaluated = evaluateSheet(sheet.cells);
    const ws: XLSXTypes.WorkSheet = {};
    let maxRow = 0;
    let maxCol = 0;

    for (const [key, cell] of Object.entries(sheet.cells)) {
      const pos = parseCellKey(key);
      if (!pos) continue;
      if (pos.row > maxRow) maxRow = pos.row;
      if (pos.col > maxCol) maxCol = pos.col;

      const evalVal = evaluated[key];
      const cellObj: XLSXTypes.CellObject = { t: "s", v: "" };

      if (cell.raw.startsWith("=")) {
        cellObj.f = cell.raw.slice(1);
        if (typeof evalVal === "number" && Number.isFinite(evalVal)) {
          cellObj.t = "n";
          cellObj.v = evalVal;
        } else if (typeof evalVal === "string" && isFormulaError(evalVal)) {
          cellObj.t = "s";
          cellObj.v = evalVal;
        } else {
          cellObj.t = "s";
          cellObj.v = String(evalVal ?? "");
        }
      } else if (typeof evalVal === "number" && Number.isFinite(evalVal)) {
        cellObj.t = "n";
        cellObj.v = evalVal;
      } else {
        cellObj.t = "s";
        cellObj.v = cell.raw;
      }

      ws[key] = cellObj;
    }

    ws["!ref"] = XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: maxRow, c: maxCol },
    });

    const cols: XLSXTypes.ColInfo[] = [];
    for (let c = 0; c <= maxCol; c++) {
      const px = sheet.colWidths[c];
      cols.push(px ? { wpx: px } : { wch: 14 });
    }
    ws["!cols"] = cols;

    // Sheet names in Excel cannot exceed 31 chars, contain : \ / ? * [ ], or duplicate
    const baseSafeName =
      sheet.name.replace(/[:\\/?*[\]]/g, " ").trim().slice(0, 31) || "Sheet";
    let safeName = baseSafeName;
    let suffix = 2;
    while (usedNames.has(safeName.toLowerCase())) {
      const tag = ` (${suffix++})`;
      safeName = `${baseSafeName.slice(0, 31 - tag.length)}${tag}`;
    }
    usedNames.add(safeName.toLowerCase());
    XLSX.utils.book_append_sheet(wb, ws, safeName);
  }

  return wb;
}

function escapeCsvCell(value: string): string {
  if (
    value.includes(",") ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r")
  ) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function worksheetToCsv(sheet: WorksheetData): string {
  const evaluated = evaluateSheet(sheet.cells);
  let maxRow = -1;
  let maxCol = -1;

  for (const key of Object.keys(sheet.cells)) {
    const pos = parseCellKey(key);
    if (!pos) continue;
    const cell = sheet.cells[key];
    if (!cell || cell.raw === "") continue;
    if (pos.row > maxRow) maxRow = pos.row;
    if (pos.col > maxCol) maxCol = pos.col;
  }

  if (maxRow < 0 || maxCol < 0) return "";

  const lines: string[] = [];
  for (let r = 0; r <= maxRow; r++) {
    const rowVals: string[] = [];
    for (let c = 0; c <= maxCol; c++) {
      const k = cellKey(r, c);
      const val = evaluated[k];
      rowVals.push(escapeCsvCell(val !== undefined ? String(val) : ""));
    }
    lines.push(rowVals.join(","));
  }
  return lines.join("\n");
}

function normalizeWorkbook(candidate: unknown): SpreadsheetWorkbook {
  if (
    typeof candidate === "object" &&
    candidate !== null &&
    "sheets" in candidate &&
    Array.isArray((candidate as SpreadsheetWorkbook).sheets) &&
    (candidate as SpreadsheetWorkbook).sheets.length > 0
  ) {
    const wb = candidate as SpreadsheetWorkbook;
    const sheets: WorksheetData[] = wb.sheets.map((s, idx) => ({
      id: typeof s.id === "string" && s.id ? s.id : generateId("sheet"),
      name: typeof s.name === "string" && s.name ? s.name : `Sheet ${idx + 1}`,
      rowCount:
        typeof s.rowCount === "number" && s.rowCount > 0
          ? s.rowCount
          : DEFAULT_ROW_COUNT,
      colCount:
        typeof s.colCount === "number" && s.colCount > 0
          ? s.colCount
          : DEFAULT_COL_COUNT,
      cells: typeof s.cells === "object" && s.cells !== null ? s.cells : {},
      colWidths:
        typeof s.colWidths === "object" && s.colWidths !== null
          ? s.colWidths
          : {},
      freezeHeader:
        typeof s.freezeHeader === "boolean" ? s.freezeHeader : true,
    }));
    const activeExists = sheets.some((s) => s.id === wb.activeSheetId);
    return {
      activeSheetId: activeExists ? wb.activeSheetId : sheets[0].id,
      sheets,
    };
  }
  return createEmptyWorkbook();
}

/**
 * Parse raw file bytes (.cksheet, .xlsx, .csv) into a Partial<SheetTab>.
 */
export async function parseSheetFileBytes(
  path: string,
  bytes: Uint8Array
): Promise<Partial<SheetTab>> {
  const filename = extractFileName(path);
  const title = stripExtension(filename);
  const format = detectSheetFormat(filename);
  const now = new Date().toISOString();

  if (format === "cksheet") {
    const text = new TextDecoder("utf-8").decode(bytes);
    try {
      const parsed = JSON.parse(text) as Partial<CkSheetEnvelope>;
      const workbook = normalizeWorkbook(parsed.workbook);
      return {
        kind: "sheets",
        title: parsed.title || title,
        filePath: path || null,
        format: "cksheet",
        workbook,
        isDirty: false,
        lastSavedAt: now,
        createdAt: parsed.createdAt || now,
        updatedAt: parsed.updatedAt || now,
      };
    } catch {
      return {
        kind: "sheets",
        title,
        filePath: path || null,
        format: "cksheet",
        workbook: createEmptyWorkbook(),
        isDirty: false,
        lastSavedAt: now,
      };
    }
  }

  if (format === "csv") {
    const XLSX = await import("xlsx");
    const text = new TextDecoder("utf-8").decode(bytes);
    const wb = XLSX.read(text, { type: "string" });
    const firstName = wb.SheetNames[0] || "Sheet 1";
    const ws = wb.Sheets[firstName];
    const sheet = ws
      ? worksheetFromXlsx(XLSX, title || "Sheet 1", ws)
      : createEmptyWorksheet("Sheet 1");

    return {
      kind: "sheets",
      title,
      filePath: path || null,
      format: "csv",
      workbook: {
        activeSheetId: sheet.id,
        sheets: [sheet],
      },
      isDirty: false,
      lastSavedAt: now,
    };
  }

  // .xlsx
  const XLSX = await import("xlsx");
  const wb = XLSX.read(bytes, { type: "array", cellFormula: true });
  const sheets: WorksheetData[] = wb.SheetNames.map((name) => {
    const ws = wb.Sheets[name];
    return ws ? worksheetFromXlsx(XLSX, name, ws) : createEmptyWorksheet(name);
  });

  if (sheets.length === 0) {
    sheets.push(createEmptyWorksheet("Sheet 1"));
  }

  return {
    kind: "sheets",
    title,
    filePath: path || null,
    format: "xlsx",
    workbook: {
      activeSheetId: sheets[0].id,
      sheets,
    },
    isDirty: false,
    lastSavedAt: now,
  };
}

/**
 * Open a spreadsheet file (.cksheet, .xlsx, .csv) from disk (Tauri dialog or browser file input).
 */
export async function openSheetFromDisk(): Promise<Partial<SheetTab> | null> {
  if (isTauriRuntime()) {
    const selected = await open({
      multiple: false,
      title: "Open Spreadsheet",
      filters: [
        {
          name: "Spreadsheets",
          extensions: ["cksheet", "xlsx", "csv"],
        },
        { name: "Cekcok Sheet", extensions: ["cksheet"] },
        { name: "Excel Workbook", extensions: ["xlsx"] },
        { name: "CSV File", extensions: ["csv"] },
      ],
    });

    if (!selected || Array.isArray(selected)) return null;
    const bytes = await readFileBytes(selected);
    return parseSheetFileBytes(selected, bytes);
  }

  // Browser fallback
  const file = await pickBrowserFile(".cksheet,.xlsx,.csv,text/csv");
  if (!file) return null;
  const buffer = await file.arrayBuffer();
  const parsed = await parseSheetFileBytes(file.name, new Uint8Array(buffer));
  return {
    ...parsed,
    filePath: null,
  };
}

export interface SaveSheetResult {
  filePath: string;
  format: SheetFileFormat;
  title: string;
}

/**
 * Save a SheetTab to disk in .cksheet, .xlsx, or .csv format.
 * Uses Tauri save dialog + filesystem when running in Tauri, or triggers a browser download.
 */
export async function saveSheetToDisk(
  tab: SheetTab,
  preferredFormat?: SheetFileFormat
): Promise<SaveSheetResult | null> {
  const targetFormat: SheetFileFormat = preferredFormat ?? tab.format ?? "cksheet";
  const baseName = sanitizeFilename(tab.title);
  const now = new Date().toISOString();

  const buildCkSheetJson = (title: string): string => {
    const envelope: CkSheetEnvelope = {
      schemaVersion: 1,
      app: "cekcok-office",
      kind: "sheets",
      title,
      workbook: tab.workbook,
      createdAt: tab.createdAt || now,
      updatedAt: now,
    };
    return JSON.stringify(envelope, null, 2);
  };

  const buildXlsxBytes = async (): Promise<Uint8Array> => {
    const XLSX = await import("xlsx");
    const wb = workbookToXlsx(XLSX, tab.workbook);
    const out = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
    return new Uint8Array(out);
  };

  const buildCsvText = (): string => {
    const active =
      tab.workbook.sheets.find((s) => s.id === tab.workbook.activeSheetId) ??
      tab.workbook.sheets[0];
    return active ? worksheetToCsv(active) : "";
  };

  if (isTauriRuntime()) {
    let targetPath =
      !preferredFormat && tab.filePath ? tab.filePath : null;

    if (!targetPath) {
      const filtersByFormat: Record<
        SheetFileFormat,
        Array<{ name: string; extensions: string[] }>
      > = {
        cksheet: [
          { name: "Cekcok Sheet", extensions: ["cksheet"] },
          { name: "Excel Workbook", extensions: ["xlsx"] },
          { name: "CSV File", extensions: ["csv"] },
        ],
        xlsx: [
          { name: "Excel Workbook", extensions: ["xlsx"] },
          { name: "Cekcok Sheet", extensions: ["cksheet"] },
          { name: "CSV File", extensions: ["csv"] },
        ],
        csv: [
          { name: "CSV File", extensions: ["csv"] },
          { name: "Excel Workbook", extensions: ["xlsx"] },
          { name: "Cekcok Sheet", extensions: ["cksheet"] },
        ],
      };

      const chosen = await save({
        title: "Save Spreadsheet",
        defaultPath: `${baseName}.${targetFormat}`,
        filters: filtersByFormat[targetFormat],
      });

      if (!chosen) return null;
      const chosenLower = extractFileName(chosen).toLowerCase();
      const hasKnownExt =
        chosenLower.endsWith(".cksheet") ||
        chosenLower.endsWith(".xlsx") ||
        chosenLower.endsWith(".xls") ||
        chosenLower.endsWith(".csv");
      targetPath = hasKnownExt ? chosen : `${chosen}.${targetFormat}`;
    }

    const actualFormat = detectSheetFormat(targetPath);
    const newTitle = stripExtension(extractFileName(targetPath));

    if (actualFormat === "xlsx") {
      await writeFileBytes(targetPath, await buildXlsxBytes());
    } else if (actualFormat === "csv") {
      await writeFileText(targetPath, buildCsvText());
    } else {
      await writeFileText(targetPath, buildCkSheetJson(newTitle));
    }

    return {
      filePath: targetPath,
      format: actualFormat,
      title: newTitle,
    };
  }

  // Browser fallback: download file
  const filename = `${baseName}.${targetFormat}`;
  if (targetFormat === "xlsx") {
    const bytes = await buildXlsxBytes();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    triggerBrowserDownload(
      new Blob([copy], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      filename
    );
  } else if (targetFormat === "csv") {
    triggerBrowserDownload(
      new Blob([buildCsvText()], { type: "text/csv;charset=utf-8" }),
      filename
    );
  } else {
    triggerBrowserDownload(
      new Blob([buildCkSheetJson(tab.title)], {
        type: "application/json;charset=utf-8",
      }),
      filename
    );
  }

  return {
    filePath: filename,
    format: targetFormat,
    title: tab.title,
  };
}
