import { useMemo, useState } from "react";
import { BarChart3, LineChart, PieChart } from "lucide-react";
import { Dialog } from "@/components/ui";
import type { WorksheetData } from "@/types/office";
import {
  cellKey,
  colIndexToLetter,
  type EvaluatedValue,
  formatCellValue,
  parseCellKey,
} from "../utils/formulaEngine";

export interface SelectionBounds {
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
}

interface ChartModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sheet: WorksheetData;
  evaluated: Record<string, EvaluatedValue>;
  selection: SelectionBounds;
}

type ChartKind = "bar" | "line" | "donut";

interface ChartSeries {
  name: string;
  values: number[];
  color: string;
}

interface ExtractedChartData {
  labels: string[];
  series: ChartSeries[];
  rangeLabel: string;
}

const CHART_PALETTE = [
  "#4f46e5",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#14b8a6",
  "#f97316",
];

function toFiniteNumber(val: EvaluatedValue | undefined): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const n = Number(val.trim());
    if (!Number.isNaN(n) && Number.isFinite(n)) return n;
  }
  return null;
}

function detectBounds(
  sheet: WorksheetData,
  selection: SelectionBounds
): SelectionBounds {
  const isMultiCell =
    selection.maxRow > selection.minRow || selection.maxCol > selection.minCol;
  if (isMultiCell) return selection;

  let minRow = Number.POSITIVE_INFINITY;
  let maxRow = -1;
  let minCol = Number.POSITIVE_INFINITY;
  let maxCol = -1;

  for (const key of Object.keys(sheet.cells)) {
    const cell = sheet.cells[key];
    if (!cell || cell.raw.trim() === "") continue;
    const pos = parseCellKey(key);
    if (!pos) continue;
    if (pos.row < minRow) minRow = pos.row;
    if (pos.row > maxRow) maxRow = pos.row;
    if (pos.col < minCol) minCol = pos.col;
    if (pos.col > maxCol) maxCol = pos.col;
  }

  if (maxRow < 0 || maxCol < 0) {
    return selection;
  }

  return {
    minRow,
    maxRow: Math.min(maxRow, minRow + 24),
    minCol,
    maxCol: Math.min(maxCol, minCol + 8),
  };
}

function extractChartData(
  sheet: WorksheetData,
  evaluated: Record<string, EvaluatedValue>,
  selection: SelectionBounds
): ExtractedChartData {
  const bounds = detectBounds(sheet, selection);
  const rangeLabel = `${cellKey(bounds.minRow, bounds.minCol)}:${cellKey(bounds.maxRow, bounds.maxCol)}`;

  // Check if first row looks like headers (mostly non-numeric strings)
  let firstRowNumericCount = 0;
  let firstRowNonEmptyCount = 0;
  for (let c = bounds.minCol; c <= bounds.maxCol; c++) {
    const val = evaluated[cellKey(bounds.minRow, c)];
    if (val !== undefined && val !== "") {
      firstRowNonEmptyCount++;
      if (toFiniteNumber(val) !== null) firstRowNumericCount++;
    }
  }
  const hasHeaderRow =
    bounds.maxRow > bounds.minRow &&
    firstRowNonEmptyCount > 0 &&
    firstRowNumericCount === 0;

  const dataStartRow = hasHeaderRow ? bounds.minRow + 1 : bounds.minRow;

  // Check if first column is text labels
  let firstColNumericCount = 0;
  let firstColNonEmptyCount = 0;
  for (let r = dataStartRow; r <= bounds.maxRow; r++) {
    const val = evaluated[cellKey(r, bounds.minCol)];
    if (val !== undefined && val !== "") {
      firstColNonEmptyCount++;
      if (toFiniteNumber(val) !== null) firstColNumericCount++;
    }
  }
  const hasLabelCol =
    bounds.maxCol > bounds.minCol &&
    firstColNonEmptyCount > 0 &&
    firstColNumericCount === 0;

  const seriesStartCol = hasLabelCol ? bounds.minCol + 1 : bounds.minCol;

  // Find candidate numeric columns
  const numericCols: number[] = [];
  for (let c = seriesStartCol; c <= bounds.maxCol; c++) {
    let numericCount = 0;
    for (let r = dataStartRow; r <= bounds.maxRow; r++) {
      if (toFiniteNumber(evaluated[cellKey(r, c)]) !== null) {
        numericCount++;
      }
    }
    if (numericCount > 0) {
      numericCols.push(c);
    }
  }

  // Collect rows that have at least one numeric value in numericCols
  const validRows: number[] = [];
  for (let r = dataStartRow; r <= bounds.maxRow; r++) {
    const hasVal = numericCols.some(
      (c) => toFiniteNumber(evaluated[cellKey(r, c)]) !== null
    );
    if (hasVal) validRows.push(r);
  }

  const labels = validRows.map((r) => {
    if (hasLabelCol) {
      const rawLabel = evaluated[cellKey(r, bounds.minCol)];
      if (rawLabel !== undefined && String(rawLabel).trim() !== "") {
        return String(rawLabel).trim();
      }
    }
    return `Row ${r + 1}`;
  });

  const series: ChartSeries[] = numericCols.slice(0, 6).map((c, idx) => {
    const headerVal = hasHeaderRow
      ? evaluated[cellKey(bounds.minRow, c)]
      : undefined;
    const name =
      headerVal !== undefined && String(headerVal).trim() !== ""
        ? String(headerVal).trim()
        : `Column ${colIndexToLetter(c)}`;

    const values = validRows.map((r) => {
      const n = toFiniteNumber(evaluated[cellKey(r, c)]);
      return n ?? 0;
    });

    return {
      name,
      values,
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
    };
  });

  return { labels, series, rangeLabel };
}

function formatCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

interface TooltipState {
  label: string;
  seriesName: string;
  value: number;
  percent?: number;
  color: string;
}

export function ChartModal({
  open,
  onOpenChange,
  sheet,
  evaluated,
  selection,
}: ChartModalProps) {
  const [chartKind, setChartKind] = useState<ChartKind>("bar");
  const [donutSeriesIdx, setDonutSeriesIdx] = useState(0);
  const [hovered, setHovered] = useState<TooltipState | null>(null);

  const chartData = useMemo(
    () => extractChartData(sheet, evaluated, selection),
    [sheet, evaluated, selection]
  );

  const safeDonutIdx =
    donutSeriesIdx < chartData.series.length ? donutSeriesIdx : 0;

  const hasData =
    chartData.labels.length > 0 && chartData.series.length > 0;

  // Shared axis math for bar & line charts
  const allValues = chartData.series.flatMap((s) => s.values);
  const rawMax = allValues.length > 0 ? Math.max(0, ...allValues) : 100;
  const rawMin = allValues.length > 0 ? Math.min(0, ...allValues) : 0;
  const yMax = rawMax === rawMin ? rawMax + 10 : rawMax * 1.1;
  const yMin = rawMin < 0 ? rawMin * 1.1 : 0;
  const ySpan = yMax - yMin || 1;

  const svgWidth = 640;
  const svgHeight = 300;
  const padLeft = 56;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 46;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const yToSvg = (val: number) =>
    padTop + plotH - ((val - yMin) / ySpan) * plotH;

  const zeroY = yToSvg(0);
  const ticks = 4;
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => {
    const v = yMin + (ySpan * i) / ticks;
    return { value: v, y: yToSvg(v) };
  });

  // Donut geometry
  const donutSeries = chartData.series[safeDonutIdx];
  const donutSlices = useMemo(() => {
    if (!donutSeries) return [];
    const positiveEntries = donutSeries.values
      .map((v, i) => ({
        label: chartData.labels[i] ?? `Item ${i + 1}`,
        value: Math.max(0, v),
        color: CHART_PALETTE[i % CHART_PALETTE.length],
      }))
      .filter((e) => e.value > 0);

    const total = positiveEntries.reduce((sum, e) => sum + e.value, 0);
    if (total <= 0) return [];

    let accAngle = -Math.PI / 2;
    return positiveEntries.map((entry) => {
      const fraction = entry.value / total;
      const sweep = fraction * Math.PI * 2;
      const startAngle = accAngle;
      const endAngle = accAngle + sweep;
      accAngle = endAngle;
      return {
        ...entry,
        fraction,
        startAngle,
        endAngle,
      };
    });
  }, [donutSeries, chartData.labels]);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Chart Visualizer"
      description={`Data range: ${chartData.rangeLabel} · ${sheet.name}`}
      maxWidthClass="max-w-3xl"
    >
      <div className="flex flex-col gap-4">
        {/* Controls bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
            {(
              [
                { id: "bar", label: "Bar", icon: BarChart3 },
                { id: "line", label: "Line", icon: LineChart },
                { id: "donut", label: "Donut", icon: PieChart },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = chartKind === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setChartKind(id);
                    setHovered(null);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--bg-surface)] text-[var(--accent)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          {chartKind === "donut" && chartData.series.length > 1 ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-secondary)]">Series:</span>
              <select
                value={safeDonutIdx}
                onChange={(e) => setDonutSeriesIdx(Number(e.target.value))}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              >
                {chartData.series.map((s, idx) => (
                  <option key={s.name} value={idx}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>

        {/* Chart Area */}
        {!hasData ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-6 text-center">
            <BarChart3 className="mb-2 h-8 w-8 text-[var(--text-muted)]" />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No numeric data found to chart
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Select a range containing numeric columns or add numbers to your sheet first.
            </p>
          </div>
        ) : (
          <div className="relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4">
            {/* Hover readout pill */}
            <div className="mb-2 flex min-h-6 items-center justify-between text-xs">
              {hovered ? (
                <div className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[var(--text-primary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: hovered.color }}
                  />
                  <span className="font-medium">{hovered.label}</span>
                  <span className="text-[var(--text-secondary)]">· {hovered.seriesName}:</span>
                  <span className="font-semibold tabular-nums">
                    {formatCellValue(hovered.value, "number")}
                    {hovered.percent !== undefined
                      ? ` (${(hovered.percent * 100).toFixed(1)}%)`
                      : ""}
                  </span>
                </div>
              ) : (
                <span className="text-[var(--text-secondary)]">
                  Hover over any data point to inspect exact values
                </span>
              )}
            </div>

            {chartKind === "bar" ? (
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="h-72 w-full select-none"
                role="img"
                aria-label="Bar chart"
              >
                {/* Horizontal gridlines */}
                {yTicks.map((t) => (
                  <g key={t.value}>
                    <line
                      x1={padLeft}
                      x2={svgWidth - padRight}
                      y1={t.y}
                      y2={t.y}
                      stroke="var(--border-subtle)"
                      strokeDasharray={t.value === 0 ? undefined : "3 3"}
                    />
                    <text
                      x={padLeft - 8}
                      y={t.y + 4}
                      textAnchor="end"
                      fill="var(--text-secondary)"
                      fontSize="10"
                    >
                      {formatCompact(t.value)}
                    </text>
                  </g>
                ))}

                {/* Bars */}
                {chartData.labels.map((label, rowIdx) => {
                  const groupW = plotW / chartData.labels.length;
                  const innerW = groupW * 0.74;
                  const barW = Math.max(
                    4,
                    innerW / chartData.series.length - 2
                  );
                  const groupStartX =
                    padLeft + rowIdx * groupW + (groupW - innerW) / 2;

                  return (
                    <g key={`${label}-${rowIdx}`}>
                      {chartData.series.map((s, sIdx) => {
                        const val = s.values[rowIdx] ?? 0;
                        const yVal = yToSvg(val);
                        const rectY = Math.min(yVal, zeroY);
                        const rectH = Math.max(1.5, Math.abs(zeroY - yVal));
                        const x =
                          groupStartX +
                          sIdx * (innerW / chartData.series.length);

                        return (
                          <rect
                            key={s.name}
                            x={x}
                            y={rectY}
                            width={barW}
                            height={rectH}
                            rx={3}
                            fill={s.color}
                            className="cursor-pointer transition-opacity hover:opacity-80"
                            onMouseEnter={() =>
                              setHovered({
                                label,
                                seriesName: s.name,
                                value: val,
                                color: s.color,
                              })
                            }
                            onMouseLeave={() => setHovered(null)}
                          />
                        );
                      })}
                      <text
                        x={padLeft + rowIdx * groupW + groupW / 2}
                        y={svgHeight - 16}
                        textAnchor="middle"
                        fill="var(--text-secondary)"
                        fontSize="10"
                      >
                        {label.length > 12 ? `${label.slice(0, 11)}…` : label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : null}

            {chartKind === "line" ? (
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="h-72 w-full select-none"
                role="img"
                aria-label="Line chart"
              >
                {yTicks.map((t) => (
                  <g key={t.value}>
                    <line
                      x1={padLeft}
                      x2={svgWidth - padRight}
                      y1={t.y}
                      y2={t.y}
                      stroke="var(--border-subtle)"
                      strokeDasharray={t.value === 0 ? undefined : "3 3"}
                    />
                    <text
                      x={padLeft - 8}
                      y={t.y + 4}
                      textAnchor="end"
                      fill="var(--text-secondary)"
                      fontSize="10"
                    >
                      {formatCompact(t.value)}
                    </text>
                  </g>
                ))}

                {/* X labels */}
                {chartData.labels.map((label, idx) => {
                  const step =
                    chartData.labels.length > 1
                      ? plotW / (chartData.labels.length - 1)
                      : 0;
                  const x =
                    chartData.labels.length > 1
                      ? padLeft + idx * step
                      : padLeft + plotW / 2;
                  return (
                    <text
                      key={`${label}-${idx}`}
                      x={x}
                      y={svgHeight - 16}
                      textAnchor="middle"
                      fill="var(--text-secondary)"
                      fontSize="10"
                    >
                      {label.length > 12 ? `${label.slice(0, 11)}…` : label}
                    </text>
                  );
                })}

                {/* Series polylines & dots */}
                {chartData.series.map((s) => {
                  const step =
                    chartData.labels.length > 1
                      ? plotW / (chartData.labels.length - 1)
                      : 0;
                  const points = s.values.map((val, idx) => {
                    const x =
                      chartData.labels.length > 1
                        ? padLeft + idx * step
                        : padLeft + plotW / 2;
                    return { x, y: yToSvg(val), val, label: chartData.labels[idx] };
                  });
                  const pathD = points
                    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
                    .join(" ");

                  return (
                    <g key={s.name}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {points.map((p, i) => (
                        <circle
                          key={`${s.name}-${i}`}
                          cx={p.x}
                          cy={p.y}
                          r={4.5}
                          fill="var(--bg-surface)"
                          stroke={s.color}
                          strokeWidth={2.5}
                          className="cursor-pointer transition-transform hover:scale-125"
                          onMouseEnter={() =>
                            setHovered({
                              label: p.label,
                              seriesName: s.name,
                              value: p.val,
                              color: s.color,
                            })
                          }
                          onMouseLeave={() => setHovered(null)}
                        />
                      ))}
                    </g>
                  );
                })}
              </svg>
            ) : null}

            {chartKind === "donut" ? (
              <div className="flex flex-col items-center justify-center gap-6 py-2 sm:flex-row">
                {donutSlices.length === 0 ? (
                  <p className="py-12 text-xs text-[var(--text-secondary)]">
                    Donut chart requires positive numeric values in the selected series.
                  </p>
                ) : (
                  <>
                    <svg
                      viewBox="0 0 240 240"
                      className="h-56 w-56 shrink-0 select-none"
                      role="img"
                      aria-label="Donut chart"
                    >
                      {donutSlices.map((slice) => {
                        const cx = 120;
                        const cy = 120;
                        const outerR = 96;
                        const innerR = 54;

                        if (slice.fraction >= 0.9999) {
                          return (
                            <circle
                              key={slice.label}
                              cx={cx}
                              cy={cy}
                              r={(outerR + innerR) / 2}
                              fill="none"
                              stroke={slice.color}
                              strokeWidth={outerR - innerR}
                            />
                          );
                        }

                        const x1 = cx + outerR * Math.cos(slice.startAngle);
                        const y1 = cy + outerR * Math.sin(slice.startAngle);
                        const x2 = cx + outerR * Math.cos(slice.endAngle);
                        const y2 = cy + outerR * Math.sin(slice.endAngle);
                        const x3 = cx + innerR * Math.cos(slice.endAngle);
                        const y3 = cy + innerR * Math.sin(slice.endAngle);
                        const x4 = cx + innerR * Math.cos(slice.startAngle);
                        const y4 = cy + innerR * Math.sin(slice.startAngle);
                        const largeArc = slice.fraction > 0.5 ? 1 : 0;

                        const d = [
                          `M ${x1} ${y1}`,
                          `A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2}`,
                          `L ${x3} ${y3}`,
                          `A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4}`,
                          "Z",
                        ].join(" ");

                        return (
                          <path
                            key={slice.label}
                            d={d}
                            fill={slice.color}
                            stroke="var(--bg-app)"
                            strokeWidth={2}
                            className="cursor-pointer transition-opacity hover:opacity-85"
                            onMouseEnter={() =>
                              setHovered({
                                label: slice.label,
                                seriesName: donutSeries?.name ?? "Value",
                                value: slice.value,
                                percent: slice.fraction,
                                color: slice.color,
                              })
                            }
                            onMouseLeave={() => setHovered(null)}
                          />
                        );
                      })}
                      <text
                        x={120}
                        y={116}
                        textAnchor="middle"
                        fill="var(--text-secondary)"
                        fontSize="10"
                      >
                        Total
                      </text>
                      <text
                        x={120}
                        y={134}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="14"
                        fontWeight="600"
                      >
                        {formatCompact(
                          donutSlices.reduce((sum, s) => sum + s.value, 0)
                        )}
                      </text>
                    </svg>

                    <div className="grid max-h-56 w-full grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:max-w-xs">
                      {donutSlices.map((slice) => (
                        <div
                          key={slice.label}
                          onMouseEnter={() =>
                            setHovered({
                              label: slice.label,
                              seriesName: donutSeries?.name ?? "Value",
                              value: slice.value,
                              percent: slice.fraction,
                              color: slice.color,
                            })
                          }
                          onMouseLeave={() => setHovered(null)}
                          className="flex cursor-default items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs hover:bg-[var(--bg-elevated)]"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: slice.color }}
                            />
                            <span className="truncate text-[var(--text-primary)]">
                              {slice.label}
                            </span>
                          </div>
                          <span className="shrink-0 font-medium tabular-nums text-[var(--text-secondary)]">
                            {(slice.fraction * 100).toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : null}

            {/* Legend for Bar / Line */}
            {chartKind !== "donut" ? (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-4 border-t border-[var(--border-subtle)] pt-3">
                {chartData.series.map((s) => (
                  <div
                    key={s.name}
                    className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span>{s.name}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </Dialog>
  );
}
