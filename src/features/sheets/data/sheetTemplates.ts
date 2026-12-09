import type {
  CellFormat,
  OfficeTemplate,
  SheetCell,
  SpreadsheetWorkbook,
} from "@/types/office";
import {
  createEmptyWorkbook,
  DEFAULT_COL_COUNT,
  DEFAULT_ROW_COUNT,
} from "../utils/sheetFiles";

export interface SheetTemplate extends OfficeTemplate {
  kind: "sheets";
  createWorkbook: () => SpreadsheetWorkbook;
}

function makeSheetId(slug: string): string {
  return `sheet_${slug}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

const HEADER_FMT: CellFormat = {
  bold: true,
  bgColor: "#eef2ff",
  color: "#1e1b4b",
  align: "left",
};

const HEADER_RIGHT_FMT: CellFormat = {
  ...HEADER_FMT,
  align: "right",
};

const HEADER_CENTER_FMT: CellFormat = {
  ...HEADER_FMT,
  align: "center",
};

const TOTAL_LABEL_FMT: CellFormat = {
  bold: true,
  bgColor: "#f1f5f9",
  color: "#0f172a",
  align: "left",
};

function makeMonthlyBudgetWorkbook(): SpreadsheetWorkbook {
  const id = makeSheetId("budget");
  const cells: Record<string, SheetCell> = {
    // Title row
    A1: { raw: "Category", format: HEADER_FMT },
    B1: { raw: "Type", format: HEADER_CENTER_FMT },
    C1: { raw: "Budget (IDR)", format: HEADER_RIGHT_FMT },
    D1: { raw: "Actual (IDR)", format: HEADER_RIGHT_FMT },
    E1: { raw: "Variance", format: HEADER_RIGHT_FMT },
    F1: { raw: "% of Budget", format: HEADER_RIGHT_FMT },
    G1: { raw: "Status", format: HEADER_CENTER_FMT },

    // Income
    A2: { raw: "Primary Salary", format: { bold: true } },
    B2: { raw: "Income", format: { align: "center", color: "#15803d" } },
    C2: { raw: "22000000", format: { numberFormat: "currency-idr", align: "right" } },
    D2: { raw: "22000000", format: { numberFormat: "currency-idr", align: "right" } },
    E2: { raw: "=D2-C2", format: { numberFormat: "currency-idr", align: "right" } },
    F2: { raw: "=D2/C2", format: { numberFormat: "percent", align: "right" } },
    G2: { raw: '=IF(D2>=C2,"On Target","Below")', format: { align: "center" } },

    A3: { raw: "Freelance Consulting" },
    B3: { raw: "Income", format: { align: "center", color: "#15803d" } },
    C3: { raw: "5000000", format: { numberFormat: "currency-idr", align: "right" } },
    D3: { raw: "6500000", format: { numberFormat: "currency-idr", align: "right" } },
    E3: { raw: "=D3-C3", format: { numberFormat: "currency-idr", align: "right" } },
    F3: { raw: "=D3/C3", format: { numberFormat: "percent", align: "right" } },
    G3: { raw: '=IF(D3>=C3,"On Target","Below")', format: { align: "center" } },

    // Expenses
    A4: { raw: "Housing & Utilities" },
    B4: { raw: "Expense", format: { align: "center", color: "#b91c1c" } },
    C4: { raw: "7500000", format: { numberFormat: "currency-idr", align: "right" } },
    D4: { raw: "7250000", format: { numberFormat: "currency-idr", align: "right" } },
    E4: { raw: "=C4-D4", format: { numberFormat: "currency-idr", align: "right" } },
    F4: { raw: "=D4/C4", format: { numberFormat: "percent", align: "right" } },
    G4: { raw: '=IF(D4<=C4,"Under Budget","Over Budget")', format: { align: "center" } },

    A5: { raw: "Groceries & Dining" },
    B5: { raw: "Expense", format: { align: "center", color: "#b91c1c" } },
    C5: { raw: "4500000", format: { numberFormat: "currency-idr", align: "right" } },
    D5: { raw: "4850000", format: { numberFormat: "currency-idr", align: "right" } },
    E5: { raw: "=C5-D5", format: { numberFormat: "currency-idr", align: "right" } },
    F5: { raw: "=D5/C5", format: { numberFormat: "percent", align: "right" } },
    G5: { raw: '=IF(D5<=C5,"Under Budget","Over Budget")', format: { align: "center" } },

    A6: { raw: "Transportation" },
    B6: { raw: "Expense", format: { align: "center", color: "#b91c1c" } },
    C6: { raw: "2000000", format: { numberFormat: "currency-idr", align: "right" } },
    D6: { raw: "1750000", format: { numberFormat: "currency-idr", align: "right" } },
    E6: { raw: "=C6-D6", format: { numberFormat: "currency-idr", align: "right" } },
    F6: { raw: "=D6/C6", format: { numberFormat: "percent", align: "right" } },
    G6: { raw: '=IF(D6<=C6,"Under Budget","Over Budget")', format: { align: "center" } },

    A7: { raw: "Software & Cloud" },
    B7: { raw: "Expense", format: { align: "center", color: "#b91c1c" } },
    C7: { raw: "1500000", format: { numberFormat: "currency-idr", align: "right" } },
    D7: { raw: "1450000", format: { numberFormat: "currency-idr", align: "right" } },
    E7: { raw: "=C7-D7", format: { numberFormat: "currency-idr", align: "right" } },
    F7: { raw: "=D7/C7", format: { numberFormat: "percent", align: "right" } },
    G7: { raw: '=IF(D7<=C7,"Under Budget","Over Budget")', format: { align: "center" } },

    A8: { raw: "Savings & Investments" },
    B8: { raw: "Expense", format: { align: "center", color: "#b91c1c" } },
    C8: { raw: "6000000", format: { numberFormat: "currency-idr", align: "right" } },
    D8: { raw: "6000000", format: { numberFormat: "currency-idr", align: "right" } },
    E8: { raw: "=C8-D8", format: { numberFormat: "currency-idr", align: "right" } },
    F8: { raw: "=D8/C8", format: { numberFormat: "percent", align: "right" } },
    G8: { raw: '=IF(D8<=C8,"Under Budget","Over Budget")', format: { align: "center" } },

    // Summary rows
    A10: { raw: "Total Income", format: TOTAL_LABEL_FMT },
    C10: { raw: "=SUM(C2:C3)", format: { bold: true, numberFormat: "currency-idr", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    D10: { raw: "=SUM(D2:D3)", format: { bold: true, numberFormat: "currency-idr", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    E10: { raw: "=D10-C10", format: { bold: true, numberFormat: "currency-idr", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    F10: { raw: "=D10/C10", format: { bold: true, numberFormat: "percent", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },

    A11: { raw: "Total Expenses", format: TOTAL_LABEL_FMT },
    C11: { raw: "=SUM(C4:C8)", format: { bold: true, numberFormat: "currency-idr", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    D11: { raw: "=SUM(D4:D8)", format: { bold: true, numberFormat: "currency-idr", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    E11: { raw: "=C11-D11", format: { bold: true, numberFormat: "currency-idr", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    F11: { raw: "=D11/C11", format: { bold: true, numberFormat: "percent", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },

    A12: { raw: "Net Cash Flow", format: { bold: true, bgColor: "#dcfce7", color: "#14532d" } },
    C12: { raw: "=C10-C11", format: { bold: true, numberFormat: "currency-idr", align: "right", bgColor: "#dcfce7", color: "#14532d" } },
    D12: { raw: "=D10-D11", format: { bold: true, numberFormat: "currency-idr", align: "right", bgColor: "#dcfce7", color: "#14532d" } },
    E12: { raw: "=D12-C12", format: { bold: true, numberFormat: "currency-idr", align: "right", bgColor: "#dcfce7", color: "#14532d" } },
    F12: { raw: "=D12/D10", format: { bold: true, numberFormat: "percent", align: "right", bgColor: "#dcfce7", color: "#14532d" } },
    G12: { raw: '=IF(D12>0,"Surplus","Deficit")', format: { bold: true, align: "center", bgColor: "#dcfce7", color: "#14532d" } },
  };

  return {
    activeSheetId: id,
    sheets: [
      {
        id,
        name: "Monthly Budget",
        rowCount: DEFAULT_ROW_COUNT,
        colCount: DEFAULT_COL_COUNT,
        cells,
        colWidths: {
          0: 210,
          1: 100,
          2: 145,
          3: 145,
          4: 135,
          5: 110,
          6: 130,
        },
        freezeHeader: true,
      },
    ],
  };
}

function makeSalesKpiWorkbook(): SpreadsheetWorkbook {
  const id = makeSheetId("sales");
  const cells: Record<string, SheetCell> = {
    A1: { raw: "Region / Channel", format: HEADER_FMT },
    B1: { raw: "Q1 (USD)", format: HEADER_RIGHT_FMT },
    C1: { raw: "Q2 (USD)", format: HEADER_RIGHT_FMT },
    D1: { raw: "Q3 (USD)", format: HEADER_RIGHT_FMT },
    E1: { raw: "Q4 (USD)", format: HEADER_RIGHT_FMT },
    F1: { raw: "Annual Total", format: HEADER_RIGHT_FMT },
    G1: { raw: "Quarterly Avg", format: HEADER_RIGHT_FMT },
    H1: { raw: "Q4 vs Q1 Growth", format: HEADER_RIGHT_FMT },

    A2: { raw: "North America" },
    B2: { raw: "145000", format: { numberFormat: "currency-usd", align: "right" } },
    C2: { raw: "162000", format: { numberFormat: "currency-usd", align: "right" } },
    D2: { raw: "178500", format: { numberFormat: "currency-usd", align: "right" } },
    E2: { raw: "210000", format: { numberFormat: "currency-usd", align: "right" } },
    F2: { raw: "=SUM(B2:E2)", format: { bold: true, numberFormat: "currency-usd", align: "right" } },
    G2: { raw: "=AVERAGE(B2:E2)", format: { numberFormat: "currency-usd", align: "right" } },
    H2: { raw: "=(E2-B2)/B2", format: { numberFormat: "percent", align: "right" } },

    A3: { raw: "Europe (EMEA)" },
    B3: { raw: "98000", format: { numberFormat: "currency-usd", align: "right" } },
    C3: { raw: "112000", format: { numberFormat: "currency-usd", align: "right" } },
    D3: { raw: "119500", format: { numberFormat: "currency-usd", align: "right" } },
    E3: { raw: "141000", format: { numberFormat: "currency-usd", align: "right" } },
    F3: { raw: "=SUM(B3:E3)", format: { bold: true, numberFormat: "currency-usd", align: "right" } },
    G3: { raw: "=AVERAGE(B3:E3)", format: { numberFormat: "currency-usd", align: "right" } },
    H3: { raw: "=(E3-B3)/B3", format: { numberFormat: "percent", align: "right" } },

    A4: { raw: "Asia-Pacific" },
    B4: { raw: "76500", format: { numberFormat: "currency-usd", align: "right" } },
    C4: { raw: "89000", format: { numberFormat: "currency-usd", align: "right" } },
    D4: { raw: "104000", format: { numberFormat: "currency-usd", align: "right" } },
    E4: { raw: "128500", format: { numberFormat: "currency-usd", align: "right" } },
    F4: { raw: "=SUM(B4:E4)", format: { bold: true, numberFormat: "currency-usd", align: "right" } },
    G4: { raw: "=AVERAGE(B4:E4)", format: { numberFormat: "currency-usd", align: "right" } },
    H4: { raw: "=(E4-B4)/B4", format: { numberFormat: "percent", align: "right" } },

    A5: { raw: "Self-Serve Online" },
    B5: { raw: "54000", format: { numberFormat: "currency-usd", align: "right" } },
    C5: { raw: "61500", format: { numberFormat: "currency-usd", align: "right" } },
    D5: { raw: "68200", format: { numberFormat: "currency-usd", align: "right" } },
    E5: { raw: "79400", format: { numberFormat: "currency-usd", align: "right" } },
    F5: { raw: "=SUM(B5:E5)", format: { bold: true, numberFormat: "currency-usd", align: "right" } },
    G5: { raw: "=AVERAGE(B5:E5)", format: { numberFormat: "currency-usd", align: "right" } },
    H5: { raw: "=(E5-B5)/B5", format: { numberFormat: "percent", align: "right" } },

    A6: { raw: "Enterprise Partners" },
    B6: { raw: "42000", format: { numberFormat: "currency-usd", align: "right" } },
    C6: { raw: "45000", format: { numberFormat: "currency-usd", align: "right" } },
    D6: { raw: "52500", format: { numberFormat: "currency-usd", align: "right" } },
    E6: { raw: "64000", format: { numberFormat: "currency-usd", align: "right" } },
    F6: { raw: "=SUM(B6:E6)", format: { bold: true, numberFormat: "currency-usd", align: "right" } },
    G6: { raw: "=AVERAGE(B6:E6)", format: { numberFormat: "currency-usd", align: "right" } },
    H6: { raw: "=(E6-B6)/B6", format: { numberFormat: "percent", align: "right" } },

    // Totals
    A8: { raw: "Total Revenue", format: TOTAL_LABEL_FMT },
    B8: { raw: "=SUM(B2:B6)", format: { bold: true, numberFormat: "currency-usd", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    C8: { raw: "=SUM(C2:C6)", format: { bold: true, numberFormat: "currency-usd", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    D8: { raw: "=SUM(D2:D6)", format: { bold: true, numberFormat: "currency-usd", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    E8: { raw: "=SUM(E2:E6)", format: { bold: true, numberFormat: "currency-usd", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    F8: { raw: "=SUM(F2:F6)", format: { bold: true, numberFormat: "currency-usd", align: "right", bgColor: "#eef2ff", color: "#1e1b4b" } },
    G8: { raw: "=AVERAGE(B8:E8)", format: { bold: true, numberFormat: "currency-usd", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    H8: { raw: "=(E8-B8)/B8", format: { bold: true, numberFormat: "percent", align: "right", bgColor: "#dcfce7", color: "#14532d" } },

    A9: { raw: "Channel Average", format: { italic: true, color: "#475569" } },
    B9: { raw: "=AVERAGE(B2:B6)", format: { numberFormat: "currency-usd", align: "right" } },
    C9: { raw: "=AVERAGE(C2:C6)", format: { numberFormat: "currency-usd", align: "right" } },
    D9: { raw: "=AVERAGE(D2:D6)", format: { numberFormat: "currency-usd", align: "right" } },
    E9: { raw: "=AVERAGE(E2:E6)", format: { numberFormat: "currency-usd", align: "right" } },
    F9: { raw: "=AVERAGE(F2:F6)", format: { numberFormat: "currency-usd", align: "right" } },
  };

  return {
    activeSheetId: id,
    sheets: [
      {
        id,
        name: "Sales & KPI",
        rowCount: DEFAULT_ROW_COUNT,
        colCount: DEFAULT_COL_COUNT,
        cells,
        colWidths: {
          0: 190,
          1: 120,
          2: 120,
          3: 120,
          4: 120,
          5: 135,
          6: 130,
          7: 130,
        },
        freezeHeader: true,
      },
    ],
  };
}

function makeProjectCostWorkbook(): SpreadsheetWorkbook {
  const id = makeSheetId("project");
  const cells: Record<string, SheetCell> = {
    A1: { raw: "Task / Deliverable", format: HEADER_FMT },
    B1: { raw: "Owner", format: HEADER_FMT },
    C1: { raw: "Hours", format: HEADER_RIGHT_FMT },
    D1: { raw: "Rate ($/hr)", format: HEADER_RIGHT_FMT },
    E1: { raw: "Total Cost", format: HEADER_RIGHT_FMT },
    F1: { raw: "Status", format: HEADER_CENTER_FMT },
    G1: { raw: "Priority", format: HEADER_CENTER_FMT },

    A2: { raw: "Product Architecture & RFC" },
    B2: { raw: "Ayu Pratama" },
    C2: { raw: "18", format: { numberFormat: "number", align: "right" } },
    D2: { raw: "95", format: { numberFormat: "currency-usd", align: "right" } },
    E2: { raw: "=C2*D2", format: { numberFormat: "currency-usd", align: "right", bold: true } },
    F2: { raw: "Done", format: { align: "center", color: "#15803d" } },
    G2: { raw: '=IF(E2>=2500,"High","Standard")', format: { align: "center" } },

    A3: { raw: "UI/UX Design System" },
    B3: { raw: "Dimas Wijaya" },
    C3: { raw: "32", format: { numberFormat: "number", align: "right" } },
    D3: { raw: "85", format: { numberFormat: "currency-usd", align: "right" } },
    E3: { raw: "=C3*D3", format: { numberFormat: "currency-usd", align: "right", bold: true } },
    F3: { raw: "Done", format: { align: "center", color: "#15803d" } },
    G3: { raw: '=IF(E3>=2500,"High","Standard")', format: { align: "center" } },

    A4: { raw: "Core Frontend Implementation" },
    B4: { raw: "Rina Kusuma" },
    C4: { raw: "56", format: { numberFormat: "number", align: "right" } },
    D4: { raw: "90", format: { numberFormat: "currency-usd", align: "right" } },
    E4: { raw: "=C4*D4", format: { numberFormat: "currency-usd", align: "right", bold: true } },
    F4: { raw: "In Progress", format: { align: "center", color: "#d97706" } },
    G4: { raw: '=IF(E4>=2500,"High","Standard")', format: { align: "center" } },

    A5: { raw: "Backend API & Storage Sync" },
    B5: { raw: "Budi Santoso" },
    C5: { raw: "44", format: { numberFormat: "number", align: "right" } },
    D5: { raw: "95", format: { numberFormat: "currency-usd", align: "right" } },
    E5: { raw: "=C5*D5", format: { numberFormat: "currency-usd", align: "right", bold: true } },
    F5: { raw: "In Progress", format: { align: "center", color: "#d97706" } },
    G5: { raw: '=IF(E5>=2500,"High","Standard")', format: { align: "center" } },

    A6: { raw: "QA Automation & Release" },
    B6: { raw: "Siti Rahma" },
    C6: { raw: "24", format: { numberFormat: "number", align: "right" } },
    D6: { raw: "75", format: { numberFormat: "currency-usd", align: "right" } },
    E6: { raw: "=C6*D6", format: { numberFormat: "currency-usd", align: "right", bold: true } },
    F6: { raw: "Planned", format: { align: "center", color: "#475569" } },
    G6: { raw: '=IF(E6>=2500,"High","Standard")', format: { align: "center" } },

    A8: { raw: "Project Totals", format: TOTAL_LABEL_FMT },
    B8: { raw: '=CONCAT(COUNTA(A2:A6)," tasks")', format: { bold: true, bgColor: "#f1f5f9", color: "#0f172a" } },
    C8: { raw: "=SUM(C2:C6)", format: { bold: true, numberFormat: "number", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    D8: { raw: "=AVERAGE(D2:D6)", format: { bold: true, numberFormat: "currency-usd", align: "right", bgColor: "#f1f5f9", color: "#0f172a" } },
    E8: { raw: "=SUM(E2:E6)", format: { bold: true, numberFormat: "currency-usd", align: "right", bgColor: "#eef2ff", color: "#1e1b4b" } },
    F8: { raw: '=IF(E8<=18000,"Within Cap","Review")', format: { bold: true, align: "center", bgColor: "#dcfce7", color: "#14532d" } },
  };

  return {
    activeSheetId: id,
    sheets: [
      {
        id,
        name: "Project Tracker",
        rowCount: DEFAULT_ROW_COUNT,
        colCount: DEFAULT_COL_COUNT,
        cells,
        colWidths: {
          0: 230,
          1: 140,
          2: 85,
          3: 110,
          4: 130,
          5: 115,
          6: 105,
        },
        freezeHeader: true,
      },
    ],
  };
}

export const SHEET_TEMPLATES: SheetTemplate[] = [
  {
    id: "sheet-blank",
    kind: "sheets",
    name: "Blank Spreadsheet",
    category: "General",
    description: "Clean 50×16 grid ready for formulas, analysis, and charts.",
    createWorkbook: () => createEmptyWorkbook("Sheet 1"),
  },
  {
    id: "sheet-monthly-budget",
    kind: "sheets",
    name: "Monthly Budget Tracker",
    category: "Finance",
    description:
      "Track income, expenses, variance, and % of budget with live IDR formulas.",
    createWorkbook: makeMonthlyBudgetWorkbook,
  },
  {
    id: "sheet-sales-kpi",
    kind: "sheets",
    name: "Sales & Revenue KPI",
    category: "Business",
    description:
      "Quarterly revenue breakdown across regions with totals, averages, and growth %.",
    createWorkbook: makeSalesKpiWorkbook,
  },
  {
    id: "sheet-project-cost",
    kind: "sheets",
    name: "Project Task & Cost Tracker",
    category: "Operations",
    description:
      "Plan deliverables, hours, hourly rates, automated cost totals, and status.",
    createWorkbook: makeProjectCostWorkbook,
  },
];
