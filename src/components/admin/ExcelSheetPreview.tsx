"use client";

import {
  CornersOut,
  FileXls,
  GridFour,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  ExcelCellBorderStyle,
  ExcelPreviewCell,
  ExcelSheetPreviewData,
} from "@/lib/export-lppm-xlsx";

const ROW_GUTTER_PX = 38;
const COL_HEADER_PX = 24;
const PT_TO_PX = 1.333;

function colIndexToLetters(col1: number): string {
  let n = col1;
  let result = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function borderEdgeCss(
  style: ExcelCellBorderStyle | undefined,
  showGrid: boolean
): string {
  if (style === "double") return "3px double #000000";
  if (style === "medium") return "2px solid #000000";
  if (style === "thin") return "1px solid #000000";
  return showGrid ? "1px solid #E2E8F0" : "1px solid transparent";
}

function chToPx(ch: number): number {
  return Math.max(24, Math.round(ch * 7.25));
}

function fractionalColPx(colWidthsPx: number[], col0: number): number {
  if (colWidthsPx.length === 0) return 0;
  const clamped = Math.max(0, Math.min(colWidthsPx.length - 0.01, col0));
  const whole = Math.floor(clamped);
  const frac = clamped - whole;
  let sum = 0;
  for (let i = 0; i < whole; i++) {
    sum += colWidthsPx[i];
  }
  return sum + (colWidthsPx[whole] ?? 0) * frac;
}

export function ExcelSheetPreview({
  data,
}: {
  data: ExcelSheetPreviewData;
}) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sheetBoxRef = useRef<HTMLDivElement | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [zoomMode, setZoomMode] = useState<"fit" | number>("fit");
  const [containerWidth, setContainerWidth] = useState(820);
  const [sheetNaturalHeight, setSheetNaturalHeight] = useState(720);

  const colWidthsPx = useMemo(
    () => data.colWidthsCh.map(chToPx),
    [data.colWidthsCh]
  );

  const tableWidthPx = useMemo(
    () => colWidthsPx.reduce((acc, w) => acc + w, 0),
    [colWidthsPx]
  );

  const totalNaturalWidthPx = tableWidthPx + (showGrid ? ROW_GUTTER_PX : 0);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(entry.contentRect.width);
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = sheetBoxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const h = Math.ceil(entry.target.scrollHeight);
        if (h > 0) setSheetNaturalHeight(h);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [data, showGrid]);

  const activeScale = useMemo(() => {
    if (zoomMode !== "fit") return zoomMode;
    const available = Math.max(260, containerWidth - 32);
    return Math.min(1, Math.max(0.32, available / totalNaturalWidthPx));
  }, [zoomMode, containerWidth, totalNaturalWidthPx]);

  // Build exact cell placement & skip shadowed cells from colSpan / rowSpan
  const renderedRows = useMemo(() => {
    const occupied = new Set<string>();
    return data.rows.map((row) => {
      const byCol = new Map<number, ExcelPreviewCell>();
      for (const cell of row.cells) {
        byCol.set(cell.col, cell);
      }

      const nodes: Array<{
        key: string;
        cell: ExcelPreviewCell | null;
        col: number;
      }> = [];

      for (let c = 1; c <= data.totalCols; c++) {
        if (occupied.has(`${row.rowNum}:${c}`)) continue;
        const spec = byCol.get(c) ?? null;
        if (spec) {
          const cs = Math.max(1, spec.colSpan ?? 1);
          const rs = Math.max(1, spec.rowSpan ?? 1);
          for (let dr = 0; dr < rs; dr++) {
            for (let dc = 0; dc < cs; dc++) {
              occupied.add(`${row.rowNum + dr}:${c + dc}`);
            }
          }
        }
        nodes.push({
          key: `${row.rowNum}:${c}`,
          cell: spec,
          col: c,
        });
      }

      return {
        rowNum: row.rowNum,
        heightPx: Math.max(14, Math.round(row.heightPt * PT_TO_PX)),
        nodes,
      };
    });
  }, [data]);

  const kopRowsHeightPx = useMemo(() => {
    const kopRows = data.rows.filter(
      (r) => r.rowNum < data.logos.kopBottomRow
    );
    const totalPt = kopRows.reduce((s, r) => s + r.heightPt, 0);
    return Math.round(totalPt * PT_TO_PX);
  }, [data]);

  const leftLogoX = useMemo(
    () =>
      fractionalColPx(colWidthsPx, data.logos.leftAnchorCol0) +
      (showGrid ? ROW_GUTTER_PX : 0),
    [colWidthsPx, data.logos.leftAnchorCol0, showGrid]
  );

  const rightLogoX = useMemo(
    () =>
      fractionalColPx(colWidthsPx, data.logos.rightAnchorCol0) +
      (showGrid ? ROW_GUTTER_PX : 0),
    [colWidthsPx, data.logos.rightAnchorCol0, showGrid]
  );

  const logoTopPx =
    (showGrid ? COL_HEADER_PX : 0) +
    Math.max(6, Math.round((kopRowsHeightPx - data.logos.logoPx) / 2));

  const zoomPercent = Math.round(activeScale * 100);

  function stepZoom(delta: number) {
    const next = Math.min(1.3, Math.max(0.45, Number((activeScale + delta).toFixed(2))));
    setZoomMode(next);
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-surface">
      {/* Top Spreadsheet Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-paper-deep/60 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#1D6F42]/25 bg-[#1D6F42]/10 px-2 py-0.5 font-semibold text-[#1D6F42]">
            <FileXls size={14} weight="fill" />
            <span>Excel Preview</span>
          </span>
          <span className="text-[11px] text-ink-muted">
            {data.totalCols} kolom · {data.rows.length} baris ·{" "}
            {data.orientation === "landscape" ? "A4 Landscape" : "A4 Portrait"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              showGrid
                ? "border-maroon/35 bg-maroon/10 text-maroon"
                : "border-line bg-paper text-ink-muted hover:text-ink"
            }`}
            title="Tampilkan atau sembunyikan gridline & nomor sel Excel"
          >
            <GridFour size={13} />
            <span>{showGrid ? "Grid Excel" : "Mode Kertas"}</span>
          </button>

          <div className="inline-flex items-center rounded-lg border border-line bg-paper">
            <button
              type="button"
              onClick={() => stepZoom(-0.15)}
              className="px-2 py-1 text-ink-muted hover:text-ink"
              aria-label="Perkecil zoom Excel"
            >
              <MagnifyingGlassMinus size={13} />
            </button>
            <button
              type="button"
              onClick={() => setZoomMode("fit")}
              className={`border-x border-line px-2 py-1 text-[11px] font-medium ${
                zoomMode === "fit"
                  ? "bg-paper-deep/70 text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
              title="Sesuaikan lebar layar"
            >
              {zoomMode === "fit" ? `Fit (${zoomPercent}%)` : `${zoomPercent}%`}
            </button>
            <button
              type="button"
              onClick={() => stepZoom(0.15)}
              className="px-2 py-1 text-ink-muted hover:text-ink"
              aria-label="Perbesar zoom Excel"
            >
              <MagnifyingGlassPlus size={13} />
            </button>
            <button
              type="button"
              onClick={() => setZoomMode(zoomMode === 1 ? "fit" : 1)}
              className={`border-l border-line px-2 py-1 text-[11px] font-medium ${
                zoomMode === 1
                  ? "bg-maroon/10 text-maroon"
                  : "text-ink-muted hover:text-ink"
              }`}
              title="Ukuran asli 100%"
            >
              <CornersOut size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Spreadsheet Viewport */}
      <div
        ref={scrollContainerRef}
        className="min-h-0 flex-1 overflow-auto overscroll-contain bg-[#ECEFF3] p-2.5 sm:p-4"
      >
        <div
          style={{
            width: Math.ceil(totalNaturalWidthPx * activeScale),
            height: Math.ceil(sheetNaturalHeight * activeScale),
          }}
          className="mx-auto"
        >
          <div
            ref={sheetBoxRef}
            style={{
              width: totalNaturalWidthPx,
              transform: `scale(${activeScale})`,
              transformOrigin: "top left",
            }}
            className="relative bg-white text-black shadow-md ring-1 ring-black/10"
          >
            {/* Floating Kop Surat Logos aligned to worksheet column anchors */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-unsil.png"
              alt="Logo Universitas Siliwangi"
              style={{
                position: "absolute",
                top: logoTopPx,
                left: leftLogoX,
                width: data.logos.logoPx,
                height: data.logos.logoPx,
                objectFit: "contain",
                pointerEvents: "none",
                zIndex: 10,
              }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-kelompok.png"
              alt="Logo Kelompok KKN 111"
              style={{
                position: "absolute",
                top: logoTopPx,
                left: rightLogoX,
                width: data.logos.logoPx,
                height: data.logos.logoPx,
                objectFit: "contain",
                pointerEvents: "none",
                zIndex: 10,
              }}
            />

            <table
              style={{
                width: totalNaturalWidthPx,
                tableLayout: "fixed",
                borderCollapse: "collapse",
                fontFamily: "'Times New Roman', Times, serif",
              }}
            >
              <colgroup>
                {showGrid ? (
                  <col style={{ width: ROW_GUTTER_PX }} />
                ) : null}
                {colWidthsPx.map((wPx, idx) => (
                  <col key={idx} style={{ width: wPx }} />
                ))}
              </colgroup>

              {showGrid ? (
                <thead>
                  <tr style={{ height: COL_HEADER_PX }}>
                    <th
                      style={{
                        backgroundColor: "#F3F4F6",
                        border: "1px solid #CBD5E1",
                        fontFamily: "ui-sans-serif, system-ui, sans-serif",
                        fontSize: 10,
                        color: "#64748B",
                      }}
                    />
                    {colWidthsPx.map((_, idx) => (
                      <th
                        key={idx}
                        style={{
                          backgroundColor: "#F3F4F6",
                          border: "1px solid #CBD5E1",
                          fontFamily: "ui-sans-serif, system-ui, sans-serif",
                          fontSize: 10,
                          fontWeight: 600,
                          color: "#475569",
                          textAlign: "center",
                        }}
                      >
                        {colIndexToLetters(idx + 1)}
                      </th>
                    ))}
                  </tr>
                </thead>
              ) : null}

              <tbody>
                {renderedRows.map((row) => (
                  <tr key={row.rowNum} style={{ height: row.heightPx }}>
                    {showGrid ? (
                      <td
                        style={{
                          backgroundColor: "#F3F4F6",
                          border: "1px solid #CBD5E1",
                          fontFamily: "ui-sans-serif, system-ui, sans-serif",
                          fontSize: 10,
                          color: "#64748B",
                          textAlign: "center",
                          verticalAlign: "middle",
                          userSelect: "none",
                        }}
                      >
                        {row.rowNum}
                      </td>
                    ) : null}

                    {row.nodes.map((node) => {
                      const c = node.cell;
                      if (!c) {
                        return (
                          <td
                            key={node.key}
                            style={{
                              border: showGrid
                                ? "1px solid #E2E8F0"
                                : "1px solid transparent",
                              padding: 0,
                            }}
                          />
                        );
                      }

                      const isTightDayCell = c.fillHex === "00B050" || (c.rowKind === "table-header" && !c.value);
                      return (
                        <td
                          key={node.key}
                          colSpan={c.colSpan}
                          rowSpan={c.rowSpan}
                          style={{
                            backgroundColor: c.fillHex
                              ? `#${c.fillHex}`
                              : undefined,
                            color: `#${c.fontColorHex || "000000"}`,
                            fontSize: `${c.fontSize ?? 11}px`,
                            fontWeight: c.bold ? 700 : 400,
                            fontStyle: c.italic ? "italic" : "normal",
                            textDecoration: c.underline ? "underline" : "none",
                            textAlign: c.align ?? "left",
                            verticalAlign:
                              c.valign === "top"
                                ? "top"
                                : c.valign === "bottom"
                                  ? "bottom"
                                  : "middle",
                            whiteSpace: c.wrapText ? "pre-wrap" : "pre",
                            wordBreak: c.wrapText ? "break-word" : "normal",
                            lineHeight: 1.28,
                            padding:
                              c.rowKind === "kop" || isTightDayCell
                                ? "1px 2px"
                                : c.rowKind === "data" ||
                                    c.rowKind === "tier" ||
                                    c.rowKind === "table-header"
                                  ? "3px 5px"
                                  : "2px 4px",
                            borderTop: borderEdgeCss(c.borders?.top, showGrid),
                            borderBottom: borderEdgeCss(
                              c.borders?.bottom,
                              showGrid
                            ),
                            borderLeft: borderEdgeCss(
                              c.borders?.left,
                              showGrid
                            ),
                            borderRight: borderEdgeCss(
                              c.borders?.right,
                              showGrid
                            ),
                          }}
                        >
                          {c.value}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Excel Sheet Tab Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line bg-[#F8FAFC] px-3 py-1.5 text-[11px] text-ink-muted">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-t border-x border-t border-line border-b-2 border-b-[#1D6F42] bg-white px-2.5 py-1 font-semibold text-[#1D6F42]">
            <FileXls size={13} weight="fill" />
            <span>{data.sheetName}</span>
          </div>
          <span className="hidden sm:inline text-ink-muted">
            Sinkron dengan Download .xlsx &amp; Drive .xlsx
          </span>
        </div>
        <span className="truncate font-mono text-[10px] text-ink-muted">
          {data.filename}
        </span>
      </div>
    </div>
  );
}
