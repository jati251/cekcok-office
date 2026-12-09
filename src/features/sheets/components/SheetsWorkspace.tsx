import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowUpZA,
  BarChart3,
  Bold,
  ChevronDown,
  Columns3,
  Copy,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Italic,
  MoreHorizontal,
  PaintBucket,
  Palette,
  Pin,
  Plus,
  Redo2,
  Rows3,
  Save,
  Sigma,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui";
import type {
  CellFormat,
  CellNumberFormat,
  SheetCell,
  SheetFileFormat,
  SheetTab,
  SpreadsheetWorkbook,
  WorksheetData,
} from "@/types/office";
import {
  cellKey,
  colIndexToLetter,
  evaluateSheet,
  formatCellValue,
  isFormulaError,
  parseCellKey,
} from "../utils/formulaEngine";
import { createEmptyWorksheet } from "../utils/sheetFiles";
import { ChartModal, type SelectionBounds } from "./ChartModal";

export interface SheetsWorkspaceProps {
  tab: SheetTab;
  onUpdateWorkbook: (wb: SpreadsheetWorkbook) => void;
  onUpdateTitle: (title: string) => void;
  onSave: () => void;
  onSaveAs: (format?: SheetFileFormat) => void;
  onOpenFile: () => void;
}

interface CellCoord {
  row: number;
  col: number;
}

interface EditingState {
  row: number;
  col: number;
  value: string;
}

interface ResizeState {
  col: number;
  startX: number;
  startWidth: number;
}

const DEFAULT_COL_WIDTH = 112;
const MIN_COL_WIDTH = 52;
const MAX_COL_WIDTH = 420;
const MAX_HISTORY = 50;

const TEXT_COLORS = [
  { label: "Default", value: "" },
  { label: "Slate", value: "#0f172a" },
  { label: "Muted", value: "#475569" },
  { label: "Indigo", value: "#4338ca" },
  { label: "Blue", value: "#1d4ed8" },
  { label: "Emerald", value: "#15803d" },
  { label: "Amber", value: "#b45309" },
  { label: "Red", value: "#b91c1c" },
  { label: "Purple", value: "#7e22ce" },
  { label: "White", value: "#ffffff" },
];

const FILL_COLORS = [
  { label: "None", value: "" },
  { label: "Soft Indigo", value: "#eef2ff" },
  { label: "Soft Slate", value: "#f1f5f9" },
  { label: "Soft Green", value: "#dcfce7" },
  { label: "Soft Amber", value: "#fef3c7" },
  { label: "Soft Rose", value: "#ffe4e6" },
  { label: "Soft Sky", value: "#e0f2fe" },
  { label: "Soft Purple", value: "#f3e8ff" },
  { label: "Warm Cream", value: "#f5efe6" },
  { label: "Deep Slate", value: "#1e293b" },
];

const NUMBER_FORMAT_OPTIONS: Array<{ value: CellNumberFormat; label: string }> =
  [
    { value: "general", label: "General" },
    { value: "number", label: "Number (1,234.56)" },
    { value: "currency-idr", label: "Rp IDR" },
    { value: "currency-usd", label: "$ USD" },
    { value: "percent", label: "Percent (%)" },
    { value: "date", label: "Date" },
  ];

const QUICK_FORMULAS: Array<{
  name: string;
  template: (range: string) => string;
  description: string;
}> = [
  { name: "SUM", template: (r) => `=SUM(${r})`, description: "Sum of values" },
  {
    name: "AVERAGE",
    template: (r) => `=AVERAGE(${r})`,
    description: "Arithmetic mean",
  },
  {
    name: "COUNT",
    template: (r) => `=COUNT(${r})`,
    description: "Count numbers",
  },
  { name: "MIN", template: (r) => `=MIN(${r})`, description: "Minimum value" },
  { name: "MAX", template: (r) => `=MAX(${r})`, description: "Maximum value" },
  {
    name: "IF",
    template: (r) => `=IF(${r.split(":")[0]}>0,"Yes","No")`,
    description: "Conditional check",
  },
];

function normalizeBounds(a: CellCoord, b: CellCoord): SelectionBounds {
  return {
    minRow: Math.min(a.row, b.row),
    maxRow: Math.max(a.row, b.row),
    minCol: Math.min(a.col, b.col),
    maxCol: Math.max(a.col, b.col),
  };
}

function clampCoord(coord: CellCoord, sheet: WorksheetData): CellCoord {
  return {
    row: Math.max(0, Math.min(sheet.rowCount - 1, coord.row)),
    col: Math.max(0, Math.min(sheet.colCount - 1, coord.col)),
  };
}

export function SheetsWorkspace({
  tab,
  onUpdateWorkbook,
  onUpdateTitle,
  onSave,
  onSaveAs,
  onOpenFile,
}: SheetsWorkspaceProps) {
  const { workbook } = tab;

  // Derived active worksheet
  const activeSheet: WorksheetData = useMemo(() => {
    return (
      workbook.sheets.find((s) => s.id === workbook.activeSheetId) ??
      workbook.sheets[0]
    );
  }, [workbook]);

  // Selection & editing state
  const [anchor, setAnchor] = useState<CellCoord>({ row: 0, col: 0 });
  const [focus, setFocus] = useState<CellCoord>({ row: 0, col: 0 });
  const [isDraggingSelection, setIsDraggingSelection] = useState(false);
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [chartModalOpen, setChartModalOpen] = useState(false);

  // Sheet tab inline rename state
  const [renamingSheetId, setRenamingSheetId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  // Undo / Redo history
  const [history, setHistory] = useState<{
    past: SpreadsheetWorkbook[];
    future: SpreadsheetWorkbook[];
  }>({ past: [], future: [] });

  // Column resizing ref
  const resizeRef = useRef<ResizeState | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  // Clamp coordinates to active sheet bounds during render (no useEffect!)
  const safeAnchor = clampCoord(anchor, activeSheet);
  const safeFocus = clampCoord(focus, activeSheet);
  const selection = normalizeBounds(safeAnchor, safeFocus);
  const activeKey = cellKey(safeAnchor.row, safeAnchor.col);
  const activeCell: SheetCell | undefined = activeSheet.cells[activeKey];
  const activeFormat: CellFormat = activeCell?.format ?? {};

  // Evaluate entire active sheet with memoization
  const evaluated = useMemo(
    () => evaluateSheet(activeSheet.cells),
    [activeSheet.cells]
  );

  // Selection aggregates for status bar
  const selectionStats = useMemo(() => {
    let totalCells = 0;
    let nonEmpty = 0;
    let numericCount = 0;
    let sum = 0;

    for (let r = selection.minRow; r <= selection.maxRow; r++) {
      for (let c = selection.minCol; c <= selection.maxCol; c++) {
        totalCells++;
        const k = cellKey(r, c);
        const raw = activeSheet.cells[k]?.raw;
        if (raw !== undefined && raw !== "") {
          nonEmpty++;
        }
        const val = evaluated[k];
        if (typeof val === "number" && Number.isFinite(val)) {
          numericCount++;
          sum += val;
        }
      }
    }

    return {
      totalCells,
      nonEmpty,
      numericCount,
      sum,
      avg: numericCount > 0 ? sum / numericCount : 0,
    };
  }, [selection, activeSheet.cells, evaluated]);

  // Workbook mutation helper with Undo/Redo recording
  const commitWorkbook = useCallback(
    (nextWb: SpreadsheetWorkbook, recordHistory = true) => {
      if (recordHistory) {
        setHistory((prev) => ({
          past: [...prev.past.slice(-(MAX_HISTORY - 1)), workbook],
          future: [],
        }));
      }
      onUpdateWorkbook(nextWb);
    },
    [workbook, onUpdateWorkbook]
  );

  const updateActiveSheet = useCallback(
    (
      updater: (sheet: WorksheetData) => WorksheetData,
      recordHistory = true
    ) => {
      const nextSheets = workbook.sheets.map((s) =>
        s.id === activeSheet.id ? updater(s) : s
      );
      commitWorkbook({ ...workbook, sheets: nextSheets }, recordHistory);
    },
    [workbook, activeSheet.id, commitWorkbook]
  );

  const handleUndo = useCallback(() => {
    if (history.past.length === 0) return;
    const previous = history.past[history.past.length - 1];
    setHistory((prev) => ({
      past: prev.past.slice(0, -1),
      future: [workbook, ...prev.future.slice(0, MAX_HISTORY - 1)],
    }));
    setEditing(null);
    onUpdateWorkbook(previous);
  }, [history.past, workbook, onUpdateWorkbook]);

  const handleRedo = useCallback(() => {
    if (history.future.length === 0) return;
    const next = history.future[0];
    setHistory((prev) => ({
      past: [...prev.past.slice(-(MAX_HISTORY - 1)), workbook],
      future: prev.future.slice(1),
    }));
    setEditing(null);
    onUpdateWorkbook(next);
  }, [history.future, workbook, onUpdateWorkbook]);

  // Cell value commit
  const commitCellValue = useCallback(
    (row: number, col: number, rawValue: string) => {
      const k = cellKey(row, col);
      const existing = activeSheet.cells[k];
      const existingRaw = existing?.raw ?? "";
      if (existingRaw === rawValue) return;

      updateActiveSheet((sheet) => {
        const nextCells = { ...sheet.cells };
        if (rawValue === "" && !existing?.format) {
          delete nextCells[k];
        } else {
          nextCells[k] = {
            ...existing,
            raw: rawValue,
          };
        }
        return { ...sheet, cells: nextCells };
      });
    },
    [activeSheet.cells, updateActiveSheet]
  );

  const finishEditing = useCallback(
    (commit: boolean, moveDelta?: { dRow: number; dCol: number }) => {
      if (editing) {
        if (commit) {
          commitCellValue(editing.row, editing.col, editing.value);
        }
        const target = moveDelta
          ? clampCoord(
              {
                row: editing.row + moveDelta.dRow,
                col: editing.col + moveDelta.dCol,
              },
              activeSheet
            )
          : { row: editing.row, col: editing.col };
        setEditing(null);
        setAnchor(target);
        setFocus(target);
        gridRef.current?.focus();
      }
    },
    [editing, commitCellValue, activeSheet]
  );

  // Format selection helper
  const applyFormatToSelection = useCallback(
    (patch: Partial<CellFormat>) => {
      updateActiveSheet((sheet) => {
        const nextCells = { ...sheet.cells };
        for (let r = selection.minRow; r <= selection.maxRow; r++) {
          for (let c = selection.minCol; c <= selection.maxCol; c++) {
            const k = cellKey(r, c);
            const prev = nextCells[k] ?? { raw: "" };
            const mergedFormat: CellFormat = {
              ...prev.format,
              ...patch,
            };
            // Remove empty strings so default theme colors apply
            if (mergedFormat.color === "") delete mergedFormat.color;
            if (mergedFormat.bgColor === "") delete mergedFormat.bgColor;
            nextCells[k] = { ...prev, format: mergedFormat };
          }
        }
        return { ...sheet, cells: nextCells };
      });
    },
    [selection, updateActiveSheet]
  );

  const clearSelectionValues = useCallback(() => {
    updateActiveSheet((sheet) => {
      const nextCells = { ...sheet.cells };
      let changed = false;
      for (let r = selection.minRow; r <= selection.maxRow; r++) {
        for (let c = selection.minCol; c <= selection.maxCol; c++) {
          const k = cellKey(r, c);
          const existing = nextCells[k];
          if (existing && existing.raw !== "") {
            changed = true;
            if (existing.format) {
              nextCells[k] = { ...existing, raw: "" };
            } else {
              delete nextCells[k];
            }
          }
        }
      }
      return changed ? { ...sheet, cells: nextCells } : sheet;
    });
  }, [selection, updateActiveSheet]);

  // Sort active column A->Z or Z->A
  const handleSortColumn = useCallback(
    (direction: "asc" | "desc") => {
      const col = safeAnchor.col;
      const startRow = activeSheet.freezeHeader ? 1 : 0;

      // Determine last populated row
      let lastRow = startRow - 1;
      for (const k of Object.keys(activeSheet.cells)) {
        const cell = activeSheet.cells[k];
        if (!cell || cell.raw === "") continue;
        const pos = parseCellKey(k);
        if (pos && pos.row >= startRow && pos.row > lastRow) {
          lastRow = pos.row;
        }
      }
      if (lastRow <= startRow) return;

      interface RowSnapshot {
        origRow: number;
        sortVal: string | number;
        isEmpty: boolean;
        rowCells: Record<number, SheetCell>;
      }

      const rows: RowSnapshot[] = [];
      for (let r = startRow; r <= lastRow; r++) {
        const rowCells: Record<number, SheetCell> = {};
        for (let c = 0; c < activeSheet.colCount; c++) {
          const cell = activeSheet.cells[cellKey(r, c)];
          if (cell) rowCells[c] = cell;
        }
        const evalVal = evaluated[cellKey(r, col)] ?? "";
        const isEmpty = evalVal === "";
        rows.push({ origRow: r, sortVal: evalVal, isEmpty, rowCells });
      }

      rows.sort((a, b) => {
        if (a.isEmpty && b.isEmpty) return a.origRow - b.origRow;
        if (a.isEmpty) return 1;
        if (b.isEmpty) return -1;

        let cmp = 0;
        if (typeof a.sortVal === "number" && typeof b.sortVal === "number") {
          cmp = a.sortVal - b.sortVal;
        } else {
          cmp = String(a.sortVal).localeCompare(String(b.sortVal), undefined, {
            numeric: true,
            sensitivity: "base",
          });
        }
        return direction === "asc" ? cmp : -cmp;
      });

      updateActiveSheet((sheet) => {
        const nextCells: Record<string, SheetCell> = {};
        // Keep rows outside [startRow, lastRow]
        for (const [k, cell] of Object.entries(sheet.cells)) {
          const pos = parseCellKey(k);
          if (!pos || pos.row < startRow || pos.row > lastRow) {
            nextCells[k] = cell;
          }
        }
        // Place sorted rows
        rows.forEach((snap, idx) => {
          const targetRow = startRow + idx;
          for (const [cStr, cell] of Object.entries(snap.rowCells)) {
            nextCells[cellKey(targetRow, Number(cStr))] = cell;
          }
        });
        return { ...sheet, cells: nextCells };
      });
    },
    [safeAnchor.col, activeSheet, evaluated, updateActiveSheet]
  );

  // Quick formula insert
  const handleInsertQuickFormula = useCallback(
    (templateFn: (range: string) => string) => {
      const isMulti =
        selection.maxRow > selection.minRow ||
        selection.maxCol > selection.minCol;

      let rangeStr: string;
      let targetRow = safeAnchor.row;
      let targetCol = safeAnchor.col;

      if (isMulti) {
        rangeStr = `${cellKey(selection.minRow, selection.minCol)}:${cellKey(selection.maxRow, selection.maxCol)}`;
        // Place result right below the selection if within bounds
        targetRow = Math.min(activeSheet.rowCount - 1, selection.maxRow + 1);
        targetCol = selection.minCol;
      } else {
        // Scan contiguous numeric cells above active cell
        let topRow = safeAnchor.row - 1;
        while (topRow >= 0) {
          const v = evaluated[cellKey(topRow, safeAnchor.col)];
          if (typeof v === "number") {
            topRow--;
          } else {
            break;
          }
        }
        const firstNumericRow = topRow + 1;
        if (firstNumericRow < safeAnchor.row) {
          rangeStr = `${cellKey(firstNumericRow, safeAnchor.col)}:${cellKey(safeAnchor.row - 1, safeAnchor.col)}`;
        } else {
          rangeStr = "A1:A10";
        }
      }

      const formula = templateFn(rangeStr);
      commitCellValue(targetRow, targetCol, formula);
      setAnchor({ row: targetRow, col: targetCol });
      setFocus({ row: targetRow, col: targetCol });
      setEditing({ row: targetRow, col: targetCol, value: formula });
    },
    [selection, safeAnchor, activeSheet.rowCount, evaluated, commitCellValue]
  );

  // Copy & Paste (TSV)
  const buildSelectionTsv = useCallback((): string => {
    const lines: string[] = [];
    for (let r = selection.minRow; r <= selection.maxRow; r++) {
      const rowVals: string[] = [];
      for (let c = selection.minCol; c <= selection.maxCol; c++) {
        const k = cellKey(r, c);
        const val = evaluated[k];
        rowVals.push(val !== undefined ? String(val) : "");
      }
      lines.push(rowVals.join("\t"));
    }
    return lines.join("\n");
  }, [selection, evaluated]);

  const applyPastedText = useCallback(
    (text: string) => {
      if (!text) return;
      const cleanLines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
      // Drop trailing empty line commonly added by spreadsheet copy
      if (cleanLines.length > 1 && cleanLines[cleanLines.length - 1] === "") {
        cleanLines.pop();
      }

      const gridRows = cleanLines.map((line) => line.split("\t"));
      const maxPasteRows = gridRows.length;
      const maxPasteCols = Math.max(...gridRows.map((r) => r.length));

      updateActiveSheet((sheet) => {
        const neededRows = Math.max(sheet.rowCount, safeAnchor.row + maxPasteRows);
        const neededCols = Math.max(sheet.colCount, safeAnchor.col + maxPasteCols);
        const nextCells = { ...sheet.cells };

        gridRows.forEach((cols, rOffset) => {
          cols.forEach((val, cOffset) => {
            const r = safeAnchor.row + rOffset;
            const c = safeAnchor.col + cOffset;
            const k = cellKey(r, c);
            const existing = nextCells[k];
            nextCells[k] = {
              ...existing,
              raw: val,
            };
          });
        });

        return {
          ...sheet,
          rowCount: neededRows,
          colCount: neededCols,
          cells: nextCells,
        };
      });

      setFocus({
        row: safeAnchor.row + maxPasteRows - 1,
        col: safeAnchor.col + maxPasteCols - 1,
      });
    },
    [safeAnchor, updateActiveSheet]
  );

  const handleGridCopy = useCallback(
    (e: ClipboardEvent<HTMLDivElement>) => {
      if (editing) return;
      e.preventDefault();
      const tsv = buildSelectionTsv();
      e.clipboardData.setData("text/plain", tsv);
    },
    [editing, buildSelectionTsv]
  );

  const handleGridPaste = useCallback(
    (e: ClipboardEvent<HTMLDivElement>) => {
      if (editing) return;
      e.preventDefault();
      const text = e.clipboardData.getData("text/plain");
      applyPastedText(text);
    },
    [editing, applyPastedText]
  );

  // Keyboard navigation on grid
  const handleGridKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (editing) return;

      const mod = e.metaKey || e.ctrlKey;

      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        onSave();
        return;
      }
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        applyFormatToSelection({ bold: !activeFormat.bold });
        return;
      }
      if (mod && e.key.toLowerCase() === "i") {
        e.preventDefault();
        applyFormatToSelection({ italic: !activeFormat.italic });
        return;
      }
      if (mod && e.key.toLowerCase() === "c") {
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText(buildSelectionTsv());
        }
        return;
      }

      const moveTo = (nextRow: number, nextCol: number, extend: boolean) => {
        const clamped = clampCoord({ row: nextRow, col: nextCol }, activeSheet);
        if (extend) {
          setFocus(clamped);
        } else {
          setAnchor(clamped);
          setFocus(clamped);
        }
      };

      const base = e.shiftKey ? safeFocus : safeAnchor;

      switch (e.key) {
        case "ArrowUp":
          e.preventDefault();
          moveTo(base.row - 1, base.col, e.shiftKey);
          return;
        case "ArrowDown":
          e.preventDefault();
          moveTo(base.row + 1, base.col, e.shiftKey);
          return;
        case "ArrowLeft":
          e.preventDefault();
          moveTo(base.row, base.col - 1, e.shiftKey);
          return;
        case "ArrowRight":
          e.preventDefault();
          moveTo(base.row, base.col + 1, e.shiftKey);
          return;
        case "Tab":
          e.preventDefault();
          moveTo(safeAnchor.row, safeAnchor.col + (e.shiftKey ? -1 : 1), false);
          return;
        case "Enter":
          e.preventDefault();
          if (e.shiftKey) {
            moveTo(safeAnchor.row - 1, safeAnchor.col, false);
          } else {
            setEditing({
              row: safeAnchor.row,
              col: safeAnchor.col,
              value: activeCell?.raw ?? "",
            });
          }
          return;
        case "F2":
          e.preventDefault();
          setEditing({
            row: safeAnchor.row,
            col: safeAnchor.col,
            value: activeCell?.raw ?? "",
          });
          return;
        case "Delete":
        case "Backspace":
          e.preventDefault();
          clearSelectionValues();
          return;
        default:
          break;
      }

      // Direct typing starts editing with that character
      if (
        !mod &&
        !e.altKey &&
        e.key.length === 1 &&
        e.key !== " "
      ) {
        e.preventDefault();
        setEditing({
          row: safeAnchor.row,
          col: safeAnchor.col,
          value: e.key,
        });
      }
    },
    [
      editing,
      onSave,
      handleRedo,
      handleUndo,
      applyFormatToSelection,
      activeFormat.bold,
      activeFormat.italic,
      buildSelectionTsv,
      activeSheet,
      safeFocus,
      safeAnchor,
      activeCell?.raw,
      clearSelectionValues,
    ]
  );

  // Column width resize via pointer capture (no useEffect)
  const handleResizePointerDown = (
    e: PointerEvent<HTMLDivElement>,
    col: number
  ) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeRef.current = {
      col,
      startX: e.clientX,
      startWidth: activeSheet.colWidths[col] ?? DEFAULT_COL_WIDTH,
    };
  };

  const handleResizePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const state = resizeRef.current;
    if (!state) return;
    const nextWidth = Math.max(
      MIN_COL_WIDTH,
      Math.min(MAX_COL_WIDTH, Math.round(state.startWidth + (e.clientX - state.startX)))
    );
    updateActiveSheet(
      (sheet) => ({
        ...sheet,
        colWidths: { ...sheet.colWidths, [state.col]: nextWidth },
      }),
      false
    );
  };

  const handleResizePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    resizeRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  // Multi-sheet actions
  const handleAddSheet = () => {
    const nextNum = workbook.sheets.length + 1;
    const newSheet = createEmptyWorksheet(`Sheet ${nextNum}`);
    commitWorkbook({
      activeSheetId: newSheet.id,
      sheets: [...workbook.sheets, newSheet],
    });
    setAnchor({ row: 0, col: 0 });
    setFocus({ row: 0, col: 0 });
    setEditing(null);
  };

  const handleDuplicateSheet = (sheet: WorksheetData) => {
    const copy = createEmptyWorksheet(`${sheet.name} (Copy)`);
    copy.rowCount = sheet.rowCount;
    copy.colCount = sheet.colCount;
    copy.freezeHeader = sheet.freezeHeader;
    copy.colWidths = { ...sheet.colWidths };
    copy.cells = Object.fromEntries(
      Object.entries(sheet.cells).map(([k, v]) => [
        k,
        { raw: v.raw, format: v.format ? { ...v.format } : undefined },
      ])
    );
    const idx = workbook.sheets.findIndex((s) => s.id === sheet.id);
    const nextSheets = [...workbook.sheets];
    nextSheets.splice(idx + 1, 0, copy);
    commitWorkbook({ activeSheetId: copy.id, sheets: nextSheets });
    setEditing(null);
  };

  const handleDeleteSheet = (sheetId: string) => {
    if (workbook.sheets.length <= 1) return;
    const nextSheets = workbook.sheets.filter((s) => s.id !== sheetId);
    const nextActive =
      workbook.activeSheetId === sheetId
        ? nextSheets[0].id
        : workbook.activeSheetId;
    commitWorkbook({ activeSheetId: nextActive, sheets: nextSheets });
    setEditing(null);
  };

  const handleCommitSheetRename = (sheetId: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed) {
      commitWorkbook({
        ...workbook,
        sheets: workbook.sheets.map((s) =>
          s.id === sheetId ? { ...s, name: trimmed } : s
        ),
      });
    }
    setRenamingSheetId(null);
  };

  // Formula bar display value
  const formulaBarValue =
    editing && editing.row === safeAnchor.row && editing.col === safeAnchor.col
      ? editing.value
      : (activeCell?.raw ?? "");

  const rowIndices = useMemo(
    () => Array.from({ length: activeSheet.rowCount }, (_, i) => i),
    [activeSheet.rowCount]
  );

  const colIndices = useMemo(
    () => Array.from({ length: activeSheet.colCount }, (_, i) => i),
    [activeSheet.colCount]
  );

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)] select-none"
      onPointerUp={() => {
        if (isDraggingSelection) setIsDraggingSelection(false);
      }}
    >
      {/* ====================================================================
          Top Minimalist Toolbar
         ==================================================================== */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5">
        {/* File Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>File</span>
              <ChevronDown className="h-3 w-3 text-[var(--text-secondary)]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={onOpenFile} shortcut="⌘O">
              <FolderOpen className="h-3.5 w-3.5" />
              Open Spreadsheet…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onSave} shortcut="⌘S">
              <Save className="h-3.5 w-3.5" />
              Save
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Export As</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => onSaveAs("xlsx")}>
              <Download className="h-3.5 w-3.5" />
              Excel Workbook (.xlsx)
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onSaveAs("csv")}>
              <Download className="h-3.5 w-3.5" />
              CSV Spreadsheet (.csv)
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onSaveAs("cksheet")}>
              <Download className="h-3.5 w-3.5" />
              Cekcok Sheet (.cksheet)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Editable Document Title */}
        <input
          type="text"
          value={tab.title}
          onChange={(e) => onUpdateTitle(e.target.value)}
          aria-label="Spreadsheet title"
          className="h-7 w-36 truncate rounded-md border border-transparent bg-transparent px-2 text-xs font-medium text-[var(--text-primary)] outline-none transition-colors hover:border-[var(--border-subtle)] focus:border-[var(--accent)] focus:bg-[var(--bg-app)] sm:w-44"
        />

        <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

        {/* Undo / Redo */}
        <IconButton
          label="Undo"
          shortcut="⌘Z"
          disabled={history.past.length === 0}
          onClick={handleUndo}
        >
          <Undo2 className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton
          label="Redo"
          shortcut="⌘⇧Z"
          disabled={history.future.length === 0}
          onClick={handleRedo}
        >
          <Redo2 className="h-3.5 w-3.5" />
        </IconButton>

        <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

        {/* Bold / Italic */}
        <IconButton
          label="Bold"
          shortcut="⌘B"
          active={Boolean(activeFormat.bold)}
          onClick={() => applyFormatToSelection({ bold: !activeFormat.bold })}
        >
          <Bold className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton
          label="Italic"
          shortcut="⌘I"
          active={Boolean(activeFormat.italic)}
          onClick={() =>
            applyFormatToSelection({ italic: !activeFormat.italic })
          }
        >
          <Italic className="h-3.5 w-3.5" />
        </IconButton>

        {/* Alignment */}
        <IconButton
          label="Align Left"
          active={activeFormat.align === "left"}
          onClick={() => applyFormatToSelection({ align: "left" })}
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton
          label="Align Center"
          active={activeFormat.align === "center"}
          onClick={() => applyFormatToSelection({ align: "center" })}
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton
          label="Align Right"
          active={activeFormat.align === "right"}
          onClick={() => applyFormatToSelection({ align: "right" })}
        >
          <AlignRight className="h-3.5 w-3.5" />
        </IconButton>

        {/* Text Color Picker */}
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              title="Text Color"
              className="inline-flex h-7 w-7 cursor-pointer flex-col items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <Palette className="h-3.5 w-3.5" />
              <span
                className="mt-0.5 h-0.5 w-3.5 rounded-full"
                style={{
                  backgroundColor: activeFormat.color || "var(--text-primary)",
                }}
              />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-48">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Text Color
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {TEXT_COLORS.map((swatch) => (
                <PopoverClose asChild key={swatch.label}>
                  <button
                    type="button"
                    title={swatch.label}
                    onClick={() =>
                      applyFormatToSelection({ color: swatch.value })
                    }
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] transition-transform hover:scale-105"
                    style={{
                      backgroundColor: swatch.value || "var(--bg-app)",
                    }}
                  >
                    {swatch.value === "" ? (
                      <span className="text-[10px] font-medium text-[var(--text-secondary)]">
                        A
                      </span>
                    ) : null}
                  </button>
                </PopoverClose>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Fill Color Picker */}
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              title="Cell Fill Color"
              className="inline-flex h-7 w-7 cursor-pointer flex-col items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <PaintBucket className="h-3.5 w-3.5" />
              <span
                className="mt-0.5 h-0.5 w-3.5 rounded-full"
                style={{
                  backgroundColor:
                    activeFormat.bgColor || "var(--border-subtle)",
                }}
              />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-48">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Cell Fill
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {FILL_COLORS.map((swatch) => (
                <PopoverClose asChild key={swatch.label}>
                  <button
                    type="button"
                    title={swatch.label}
                    onClick={() =>
                      applyFormatToSelection({ bgColor: swatch.value })
                    }
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] transition-transform hover:scale-105"
                    style={{
                      backgroundColor: swatch.value || "var(--bg-app)",
                    }}
                  >
                    {swatch.value === "" ? (
                      <span className="text-[10px] text-[var(--text-secondary)]">
                        ∅
                      </span>
                    ) : null}
                  </button>
                </PopoverClose>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

        {/* Number Format Selector */}
        <select
          aria-label="Number format"
          value={activeFormat.numberFormat ?? "general"}
          onChange={(e) =>
            applyFormatToSelection({
              numberFormat: e.target.value as CellNumberFormat,
            })
          }
          className="h-7 cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
        >
          {NUMBER_FORMAT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

        {/* Sort A->Z / Z->A */}
        <IconButton
          label={`Sort Column ${colIndexToLetter(safeAnchor.col)} A→Z`}
          onClick={() => handleSortColumn("asc")}
        >
          <ArrowDownAZ className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton
          label={`Sort Column ${colIndexToLetter(safeAnchor.col)} Z→A`}
          onClick={() => handleSortColumn("desc")}
        >
          <ArrowUpZA className="h-3.5 w-3.5" />
        </IconButton>

        {/* Freeze Header Row Toggle */}
        <IconButton
          label={
            activeSheet.freezeHeader
              ? "Unfreeze Header Row"
              : "Freeze Header Row"
          }
          active={activeSheet.freezeHeader}
          onClick={() =>
            updateActiveSheet((sheet) => ({
              ...sheet,
              freezeHeader: !sheet.freezeHeader,
            }))
          }
        >
          <Pin className="h-3.5 w-3.5" />
        </IconButton>

        {/* Add Row / Add Column */}
        <IconButton
          label="Add Row"
          onClick={() =>
            updateActiveSheet((sheet) => ({
              ...sheet,
              rowCount: sheet.rowCount + 1,
            }))
          }
        >
          <Rows3 className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton
          label="Add Column"
          onClick={() =>
            updateActiveSheet((sheet) => ({
              ...sheet,
              colCount: sheet.colCount + 1,
            }))
          }
        >
          <Columns3 className="h-3.5 w-3.5" />
        </IconButton>

        <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

        {/* Quick Formula Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <Sigma className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Formula</span>
              <ChevronDown className="h-3 w-3" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Insert Function</DropdownMenuLabel>
            {QUICK_FORMULAS.map((fn) => (
              <DropdownMenuItem
                key={fn.name}
                onSelect={() => handleInsertQuickFormula(fn.template)}
              >
                <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                  {fn.name}
                </span>
                <span className="ml-2 text-xs text-[var(--text-secondary)]">
                  {fn.description}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Insert Chart */}
        <button
          type="button"
          onClick={() => setChartModalOpen(true)}
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md bg-[var(--accent)] px-2.5 text-xs font-medium text-[var(--accent-foreground)] transition-opacity hover:opacity-90"
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span>Chart</span>
        </button>
      </div>

      {/* ====================================================================
          Formula Bar
         ==================================================================== */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5">
        <div className="flex h-7 min-w-16 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 font-mono text-xs font-semibold text-[var(--text-primary)]">
          {selection.minRow === selection.maxRow &&
          selection.minCol === selection.maxCol
            ? activeKey
            : `${cellKey(selection.minRow, selection.minCol)}:${cellKey(selection.maxRow, selection.maxCol)}`}
        </div>

        <div className="flex h-7 flex-1 items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 focus-within:border-[var(--accent)]">
          <span className="font-serif text-xs font-semibold italic text-[var(--text-secondary)]">
            fx
          </span>
          <input
            type="text"
            value={formulaBarValue}
            placeholder="Enter value or formula (e.g. =SUM(B2:B6))"
            onFocus={() => {
              if (!editing) {
                setEditing({
                  row: safeAnchor.row,
                  col: safeAnchor.col,
                  value: activeCell?.raw ?? "",
                });
              }
            }}
            onChange={(e) => {
              setEditing({
                row: safeAnchor.row,
                col: safeAnchor.col,
                value: e.target.value,
              });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                finishEditing(true, { dRow: 1, dCol: 0 });
              } else if (e.key === "Escape") {
                e.preventDefault();
                finishEditing(false);
              }
            }}
            onBlur={() => {
              if (editing) {
                commitCellValue(editing.row, editing.col, editing.value);
                setEditing(null);
              }
            }}
            className="h-full w-full bg-transparent font-mono text-xs text-[var(--text-primary)] outline-none placeholder:font-sans placeholder:text-[var(--text-muted)]"
          />
        </div>
      </div>

      {/* ====================================================================
          Interactive Spreadsheet Grid
         ==================================================================== */}
      <div
        ref={gridRef}
        tabIndex={0}
        onKeyDown={handleGridKeyDown}
        onCopy={handleGridCopy}
        onPaste={handleGridPaste}
        className="relative flex-1 overflow-auto bg-[var(--bg-app)] outline-none"
      >
        <table className="w-max border-collapse table-fixed text-xs">
          <colgroup>
            <col style={{ width: 44 }} />
            {colIndices.map((c) => (
              <col
                key={c}
                style={{ width: activeSheet.colWidths[c] ?? DEFAULT_COL_WIDTH }}
              />
            ))}
          </colgroup>

          <thead>
            <tr>
              {/* Top-left corner select-all */}
              <th
                onClick={() => {
                  setAnchor({ row: 0, col: 0 });
                  setFocus({
                    row: activeSheet.rowCount - 1,
                    col: activeSheet.colCount - 1,
                  });
                }}
                className="sticky top-0 left-0 z-30 h-7 w-11 cursor-pointer border-r border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-center text-[10px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                #
              </th>

              {colIndices.map((c) => {
                const isColSelected =
                  c >= selection.minCol && c <= selection.maxCol;
                return (
                  <th
                    key={c}
                    onClick={(e) => {
                      if (e.shiftKey) {
                        setFocus({ row: activeSheet.rowCount - 1, col: c });
                      } else {
                        setAnchor({ row: 0, col: c });
                        setFocus({ row: activeSheet.rowCount - 1, col: c });
                      }
                      gridRef.current?.focus();
                    }}
                    className={`sticky top-0 z-20 h-7 cursor-pointer border-r border-b border-[var(--border-subtle)] px-2 text-center text-[11px] font-semibold transition-colors ${
                      isColSelected
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <span>{colIndexToLetter(c)}</span>
                    {/* Draggable column width resizer */}
                    <div
                      onPointerDown={(e) => handleResizePointerDown(e, c)}
                      onPointerMove={handleResizePointerMove}
                      onPointerUp={handleResizePointerUp}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize hover:bg-[var(--accent)]"
                    />
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {rowIndices.map((r) => {
              const isRowSelected =
                r >= selection.minRow && r <= selection.maxRow;
              const isFrozenRow = activeSheet.freezeHeader && r === 0;

              return (
                <tr key={r} className="h-7">
                  {/* Sticky Row Number */}
                  <td
                    onClick={(e) => {
                      if (e.shiftKey) {
                        setFocus({ row: r, col: activeSheet.colCount - 1 });
                      } else {
                        setAnchor({ row: r, col: 0 });
                        setFocus({ row: r, col: activeSheet.colCount - 1 });
                      }
                      gridRef.current?.focus();
                    }}
                    className={`sticky left-0 h-7 w-11 cursor-pointer border-r border-b border-[var(--border-subtle)] text-center font-mono text-[11px] transition-colors ${
                      isFrozenRow ? "top-7 z-20" : "z-10"
                    } ${
                      isRowSelected
                        ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                        : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    {r + 1}
                  </td>

                  {colIndices.map((c) => {
                    const k = cellKey(r, c);
                    const cell = activeSheet.cells[k];
                    const evalVal = evaluated[k] ?? "";
                    const fmt = cell?.format;
                    const isError = isFormulaError(evalVal);

                    const isActive =
                      safeAnchor.row === r && safeAnchor.col === c;
                    const isInSelection =
                      r >= selection.minRow &&
                      r <= selection.maxRow &&
                      c >= selection.minCol &&
                      c <= selection.maxCol;
                    const isEditingThis =
                      editing !== null &&
                      editing.row === r &&
                      editing.col === c;

                    const displayValue = formatCellValue(
                      evalVal,
                      fmt?.numberFormat
                    );

                    const align =
                      fmt?.align ??
                      (typeof evalVal === "number" ? "right" : "left");

                    const alignClass =
                      align === "right"
                        ? "text-right"
                        : align === "center"
                          ? "text-center"
                          : "text-left";

                    return (
                      <td
                        key={c}
                        onPointerDown={(e) => {
                          if (e.button !== 0) return;
                          if (editing) {
                            commitCellValue(
                              editing.row,
                              editing.col,
                              editing.value
                            );
                            setEditing(null);
                          }
                          if (e.shiftKey) {
                            setFocus({ row: r, col: c });
                          } else {
                            setAnchor({ row: r, col: c });
                            setFocus({ row: r, col: c });
                            setIsDraggingSelection(true);
                          }
                          gridRef.current?.focus();
                        }}
                        onPointerEnter={() => {
                          if (isDraggingSelection) {
                            setFocus({ row: r, col: c });
                          }
                        }}
                        onDoubleClick={() => {
                          setAnchor({ row: r, col: c });
                          setFocus({ row: r, col: c });
                          setEditing({
                            row: r,
                            col: c,
                            value: cell?.raw ?? "",
                          });
                        }}
                        style={{
                          backgroundColor: isInSelection && !isActive
                            ? undefined
                            : fmt?.bgColor,
                          color: isError ? "var(--danger)" : fmt?.color,
                        }}
                        className={`relative h-7 max-w-0 truncate border-r border-b border-[var(--border-subtle)] px-2 text-xs tabular-nums ${alignClass} ${
                          isFrozenRow
                            ? "sticky top-7 z-10 border-b-[var(--border-default)] bg-[var(--bg-surface)]"
                            : ""
                        } ${fmt?.bold ? "font-semibold" : "font-normal"} ${
                          fmt?.italic ? "italic" : ""
                        } ${
                          isActive
                            ? "z-10 outline-2 -outline-offset-2 outline-[var(--accent)]"
                            : isInSelection
                              ? "bg-[var(--selection-bg)]"
                              : ""
                        }`}
                      >
                        {isEditingThis ? (
                          <input
                            type="text"
                            autoFocus
                            value={editing.value}
                            onChange={(e) =>
                              setEditing({ ...editing, value: e.target.value })
                            }
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === "Enter") {
                                e.preventDefault();
                                finishEditing(true, {
                                  dRow: e.shiftKey ? -1 : 1,
                                  dCol: 0,
                                });
                              } else if (e.key === "Tab") {
                                e.preventDefault();
                                finishEditing(true, {
                                  dRow: 0,
                                  dCol: e.shiftKey ? -1 : 1,
                                });
                              } else if (e.key === "Escape") {
                                e.preventDefault();
                                finishEditing(false);
                              }
                            }}
                            onBlur={() => finishEditing(true)}
                            className="absolute inset-0 h-full w-full bg-[var(--bg-app)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none"
                          />
                        ) : (
                          displayValue
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ====================================================================
          Bottom Sheet Tabs + Live Status Bar
         ==================================================================== */}
      <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1">
        {/* Multi-sheet tabs */}
        <div className="flex items-center gap-1 overflow-x-auto">
          <IconButton
            label="Add Sheet"
            size="xs"
            onClick={handleAddSheet}
          >
            <Plus className="h-3.5 w-3.5" />
          </IconButton>

          {workbook.sheets.map((sheet) => {
            const isCurrent = sheet.id === activeSheet.id;
            const isRenaming = renamingSheetId === sheet.id;

            return (
              <div
                key={sheet.id}
                className={`group flex h-7 items-center gap-1 rounded-md border px-2 text-xs transition-colors ${
                  isCurrent
                    ? "border-[var(--border-subtle)] bg-[var(--bg-app)] font-semibold text-[var(--accent)] shadow-2xs"
                    : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                }`}
              >
                {isRenaming ? (
                  <input
                    type="text"
                    autoFocus
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCommitSheetRename(sheet.id);
                      } else if (e.key === "Escape") {
                        setRenamingSheetId(null);
                      }
                    }}
                    onBlur={() => handleCommitSheetRename(sheet.id)}
                    className="w-24 bg-transparent text-xs text-[var(--text-primary)] outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (editing) {
                        commitCellValue(
                          editing.row,
                          editing.col,
                          editing.value
                        );
                        setEditing(null);
                      }
                      commitWorkbook(
                        { ...workbook, activeSheetId: sheet.id },
                        false
                      );
                    }}
                    onDoubleClick={() => {
                      setRenamingSheetId(sheet.id);
                      setRenameDraft(sheet.name);
                    }}
                    className="cursor-pointer whitespace-nowrap"
                  >
                    {sheet.name}
                  </button>
                )}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label={`Options for ${sheet.name}`}
                      className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded opacity-60 transition-opacity hover:bg-[var(--bg-elevated)] hover:opacity-100"
                    >
                      <MoreHorizontal className="h-3 w-3" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem
                      onSelect={() => {
                        setRenamingSheetId(sheet.id);
                        setRenameDraft(sheet.name);
                      }}
                    >
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => handleDuplicateSheet(sheet)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      danger
                      disabled={workbook.sheets.length <= 1}
                      onSelect={() => handleDeleteSheet(sheet.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Sheet
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            );
          })}
        </div>

        {/* Live Selection Aggregates */}
        <div className="flex shrink-0 items-center gap-3 text-[11px] tabular-nums text-[var(--text-secondary)]">
          <span>
            Count:{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              {selectionStats.nonEmpty}
            </strong>
          </span>
          {selectionStats.numericCount > 0 ? (
            <>
              <span>
                Sum:{" "}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {formatCellValue(selectionStats.sum, "number")}
                </strong>
              </span>
              <span>
                Avg:{" "}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {formatCellValue(selectionStats.avg, "number")}
                </strong>
              </span>
            </>
          ) : null}
        </div>
      </div>

      {/* Chart Visualizer Modal */}
      <ChartModal
        open={chartModalOpen}
        onOpenChange={setChartModalOpen}
        sheet={activeSheet}
        evaluated={evaluated}
        selection={selection}
      />
    </div>
  );
}
