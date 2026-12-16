"use client";

import {
  AlignmentType,
  Document,
  ImageRun,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import type { CellInput, RowInput } from "jspdf-autotable";
import { fitImageDimensions, loadDocImageAsset } from "@/lib/doc-image";
import {
  buildFormalKopSection,
  deliverDocx,
  type DocxDeliveryInput,
  type DocxDeliveryResult,
  INVISIBLE_TABLE_BORDERS,
  LANDSCAPE_USABLE_DXA,
  loadKopLogos,
  NO_BORDER,
  PORTRAIT_USABLE_DXA,
  THIN_BORDER,
  tRun,
} from "@/lib/docx-shared";
import {
  createFormalPdf,
  deliverPdf,
  drawFormalKopSuratPdf,
  ensurePdfSpace,
  forceNewPdfPage,
  loadKopPdfLogos,
  PDF_FONT,
  PDF_FONT_SIZE_12,
  type PdfKopLogos,
  type PdfPageContext,
  runAutoTable,
} from "@/lib/pdf-shared";
import {
  attachmentsToWordBlocks,
  type WordCanvasDocument,
  type WordDocBlock,
  type WordImageBlock,
  type WordInlineRun,
  type WordParagraphBlock,
  type WordTableBlock,
} from "@/lib/word-canvas-doc";
import type { SecretaryAttachmentDraft } from "@/lib/secretary-drafts";
import type { SiteSettings } from "@/types/kkn";

function mapDocxAlignment(
  align: WordParagraphBlock["align"]
): (typeof AlignmentType)[keyof typeof AlignmentType] {
  switch (align) {
    case "center":
      return AlignmentType.CENTER;
    case "right":
      return AlignmentType.RIGHT;
    case "justify":
      return AlignmentType.BOTH;
    default:
      return AlignmentType.LEFT;
  }
}

function runsToDocxChildren(
  runs: WordInlineRun[],
  sizeOverride?: number
): TextRun[] {
  if (runs.length === 0) return [];
  return runs.map((r) =>
    tRun(r.text, {
      bold: r.bold,
      italics: r.italic,
      underline: r.underline,
      ...(sizeOverride ? { size: sizeOverride } : {}),
    })
  );
}

function renderParagraphToDocx(
  para: WordParagraphBlock,
  opts?: {
    isFirst?: boolean;
    insideCell?: boolean;
    compactCell?: boolean;
    sizeOverride?: number;
  }
): Paragraph {
  const isSpacer = para.runs.length === 0;
  const indentObj: { left?: number; firstLine?: number } = {};
  if (para.leftIndentLevel > 0) {
    indentObj.left = para.leftIndentLevel * 320;
  }
  if (para.firstLineIndentLevel > 0) {
    indentObj.firstLine = para.firstLineIndentLevel * 540;
  }

  return new Paragraph({
    alignment: mapDocxAlignment(para.align),
    ...(para.pageBreakBefore ? { pageBreakBefore: true } : {}),
    ...(Object.keys(indentObj).length > 0 ? { indent: indentObj } : {}),
    spacing: {
      before: opts?.isFirst ? 180 : 0,
      after: opts?.compactCell
        ? 0
        : isSpacer
          ? 160
          : opts?.insideCell
            ? 20
            : 60,
      line: opts?.compactCell ? 220 : isSpacer ? 240 : 276,
    },
    children: runsToDocxChildren(para.runs, opts?.sizeOverride),
  });
}

function resolveGridColumnCount(table: WordTableBlock): number {
  if (table.colWidthsWeight && table.colWidthsWeight.length > 0) {
    return table.colWidthsWeight.length;
  }
  let maxCols = 1;
  for (const row of table.rows) {
    const sum = row.reduce((acc, cell) => acc + (cell.colSpan ?? 1), 0);
    if (sum > maxCols) maxCols = sum;
  }
  return maxCols;
}

function scaleColumnWidths(
  weights: number[] | undefined,
  colCount: number,
  totalSize: number,
  roundToInt: boolean
): number[] {
  const raw =
    weights && weights.length === colCount
      ? weights
      : Array.from({ length: colCount }, () => 1);
  const sumRaw = raw.reduce((a, b) => a + b, 0) || colCount;
  const scaled = raw.map((w) => {
    const exact = (w / sumRaw) * totalSize;
    return roundToInt ? Math.max(80, Math.round(exact)) : Math.max(10, exact);
  });
  const currentSum = scaled.reduce((a, b) => a + b, 0);
  const diff = totalSize - currentSum;
  // Absorb any rounding residual into the widest column
  let widestIdx = 0;
  for (let i = 1; i < scaled.length; i += 1) {
    if (scaled[i] > scaled[widestIdx]) widestIdx = i;
  }
  scaled[widestIdx] = Math.max(80, scaled[widestIdx] + diff);
  return scaled;
}

function renderGridOrMatrixTableToDocx(
  table: WordTableBlock,
  usableDxa: number
): Table {
  const colCount = resolveGridColumnCount(table);
  const colWidths = scaleColumnWidths(
    table.colWidthsWeight,
    colCount,
    usableDxa,
    true
  );
  const occupied = new Set<string>();
  const isMatrix = table.variant === "matrix";

  const rows = table.rows.map((row, rIdx) => {
    let colCursor = 0;
    const isHeaderRow = row.some((c) => c.isHeader);
    const isMatrixDayNumRow = isMatrix && isHeaderRow && rIdx > 0;
    const sizeOverride =
      isMatrixDayNumRow && colCount > 28 ? 20 : undefined;

    const cells = row.map((cell) => {
      while (occupied.has(`${rIdx},${colCursor}`) && colCursor < colCount) {
        colCursor += 1;
      }
      const cSpan = Math.max(1, cell.colSpan ?? 1);
      const rSpan = Math.max(1, cell.rowSpan ?? 1);
      for (let rr = rIdx; rr < rIdx + rSpan; rr += 1) {
        for (let cc = colCursor; cc < colCursor + cSpan; cc += 1) {
          occupied.add(`${rr},${cc}`);
        }
      }

      let cellW = 0;
      for (let cc = colCursor; cc < Math.min(colCount, colCursor + cSpan); cc += 1) {
        cellW += colWidths[cc] ?? 0;
      }
      colCursor += cSpan;

      const effectiveShade = cell.isMatrixDay
        ? cell.matrixActive
          ? "00B050"
          : undefined
        : cell.shadeHex?.replace(/^#/, "").trim().toUpperCase() || undefined;

      const cellMargins = cell.isMatrixDay
        ? { top: 32, bottom: 32, left: 10, right: 10 }
        : isMatrix
          ? { top: 32, bottom: 32, left: 60, right: 60 }
          : { top: 45, bottom: 45, left: 65, right: 65 };

      return new TableCell({
        width: { size: Math.max(80, cellW), type: WidthType.DXA },
        ...(cSpan > 1 ? { columnSpan: cSpan } : {}),
        ...(rSpan > 1 ? { rowSpan: rSpan } : {}),
        borders: THIN_BORDER,
        verticalAlign:
          cell.valign === "center" ? VerticalAlign.CENTER : VerticalAlign.TOP,
        ...(effectiveShade
          ? {
              shading: {
                type: ShadingType.CLEAR,
                color: "auto",
                fill: effectiveShade,
              },
            }
          : {}),
        margins: cellMargins,
        children: cell.isMatrixDay
          ? [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 220 },
                children: [],
              }),
            ]
          : cell.paragraphs.map((p) =>
              renderParagraphToDocx(p, {
                insideCell: true,
                compactCell: true,
                sizeOverride,
              })
            ),
      });
    });

    const rowTextLen = row.reduce(
      (sum, cell) =>
        sum +
        cell.paragraphs.reduce(
          (ps, p) => ps + p.runs.reduce((rs, r) => rs + r.text.length, 0),
          0
        ),
      0
    );
    const hasRowSpan = row.some((c) => (c.rowSpan ?? 1) > 1);
    const shouldPreventSplit =
      isHeaderRow || isMatrix || hasRowSpan || rowTextLen < 180;

    return new TableRow({
      ...(shouldPreventSplit ? { cantSplit: true } : {}),
      ...(isHeaderRow ? { tableHeader: true } : {}),
      children: cells,
    });
  });

  return new Table({
    width: { size: usableDxa, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    rows,
  });
}

function renderTableToDocx(table: WordTableBlock, usableDxa: number): Table {
  if (table.variant === "grid" || table.variant === "matrix") {
    return renderGridOrMatrixTableToDocx(table, usableDxa);
  }

  if (table.variant === "signature") {
    const gapW = 300;
    const halfW = Math.floor((usableDxa - gapW) / 2);
    const colWidths = [halfW, gapW, usableDxa - halfW - gapW];
    return new Table({
      width: { size: usableDxa, type: WidthType.DXA },
      columnWidths: colWidths,
      layout: TableLayoutType.FIXED,
      borders: INVISIBLE_TABLE_BORDERS,
      rows: table.rows.map((row) => {
        const leftParas = row[0]?.paragraphs ?? [];
        const rightParas = row[1]?.paragraphs ?? [];
        return new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: colWidths[0], type: WidthType.DXA },
              borders: NO_BORDER,
              children: leftParas.map((p) =>
                renderParagraphToDocx(p, { insideCell: true })
              ),
            }),
            new TableCell({
              width: { size: colWidths[1], type: WidthType.DXA },
              borders: NO_BORDER,
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: colWidths[2], type: WidthType.DXA },
              borders: NO_BORDER,
              children: rightParas.map((p) =>
                renderParagraphToDocx(p, { insideCell: true })
              ),
            }),
          ],
        });
      }),
    });
  }

  // Metadata alignment table (optional left indent + Label + ":" + Value)
  const indentLeft = table.indentLeft ? 320 : 0;
  const labelW = usableDxa > 12000 ? 2900 : 2450;
  const colonW = 260;
  const valueW = usableDxa - indentLeft - labelW - colonW;
  const colWidths =
    indentLeft > 0
      ? [indentLeft, labelW, colonW, valueW]
      : [labelW, colonW, valueW];

  return new Table({
    width: { size: usableDxa, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    borders: INVISIBLE_TABLE_BORDERS,
    rows: table.rows.map((row) => {
      const c0 = row[0]?.paragraphs ?? [];
      const c1 = row[1]?.paragraphs ?? [];
      const c2 = row[2]?.paragraphs ?? [];
      const cellMargin = { top: 20, bottom: 20, left: 0, right: 20 };

      const cells: TableCell[] = [
        new TableCell({
          width: { size: labelW, type: WidthType.DXA },
          borders: NO_BORDER,
          margins: cellMargin,
          children: c0.map((p) => renderParagraphToDocx(p, { insideCell: true })),
        }),
        new TableCell({
          width: { size: colonW, type: WidthType.DXA },
          borders: NO_BORDER,
          margins: cellMargin,
          children: c1.map((p) => renderParagraphToDocx(p, { insideCell: true })),
        }),
        new TableCell({
          width: { size: valueW, type: WidthType.DXA },
          borders: NO_BORDER,
          margins: cellMargin,
          children: c2.map((p) => renderParagraphToDocx(p, { insideCell: true })),
        }),
      ];

      if (indentLeft > 0) {
        cells.unshift(
          new TableCell({
            width: { size: indentLeft, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [new Paragraph({ children: [] })],
          })
        );
      }

      return new TableRow({ cantSplit: true, children: cells });
    }),
  });
}

async function renderImageToDocx(
  block: WordImageBlock,
  usableDxa: number
): Promise<Paragraph[]> {
  const align =
    block.align === "left"
      ? AlignmentType.LEFT
      : block.align === "right"
        ? AlignmentType.RIGHT
        : AlignmentType.CENTER;
  const loaded = await loadDocImageAsset(block.url);
  if (!loaded) {
    return block.caption
      ? [
          new Paragraph({
            alignment: align,
            spacing: { after: 120 },
            children: [
              tRun(`[Gambar tidak termuat: ${block.caption}]`, {
                italics: true,
                size: 20,
              }),
            ],
          }),
        ]
      : [];
  }

  const widthPct = Math.max(25, Math.min(95, block.widthPct ?? 72));
  const maxPxW = Math.round((usableDxa / 15) * (widthPct / 100));
  const maxPxH = 380;
  const fitted = fitImageDimensions(loaded.width, loaded.height, maxPxW, maxPxH);
  const label = block.caption?.trim() || "Lampiran";

  const out: Paragraph[] = [
    new Paragraph({
      alignment: align,
      spacing: { before: 120, after: block.caption?.trim() ? 60 : 160 },
      children: [
        new ImageRun({
          type: loaded.docxType,
          data: loaded.bytes,
          transformation: {
            width: fitted.width,
            height: fitted.height,
          },
          altText: {
            title: label,
            description: label,
            name: label,
          },
        }),
      ],
    }),
  ];

  if (block.caption?.trim()) {
    out.push(
      new Paragraph({
        alignment: align,
        spacing: { after: 160 },
        children: [tRun(block.caption.trim(), { italics: true, size: 22 })],
      })
    );
  }
  return out;
}

export async function wordBlocksToDocxChildren(
  blocks: WordDocBlock[],
  usableDxa: number,
  opts?: { markFirst?: boolean }
): Promise<(Paragraph | Table)[]> {
  const out: (Paragraph | Table)[] = [];
  for (let idx = 0; idx < blocks.length; idx += 1) {
    const block = blocks[idx];
    if (block.kind === "paragraph") {
      out.push(
        renderParagraphToDocx(block, { isFirst: Boolean(opts?.markFirst && idx === 0) })
      );
    } else if (block.kind === "image") {
      out.push(...(await renderImageToDocx(block, usableDxa)));
    } else {
      out.push(renderTableToDocx(block, usableDxa));
    }
  }
  return out;
}

export async function attachmentsToDocxChildren(
  attachments: SecretaryAttachmentDraft[] | undefined,
  usableDxa = PORTRAIT_USABLE_DXA
): Promise<(Paragraph | Table)[]> {
  const blocks = attachmentsToWordBlocks(attachments);
  if (blocks.length === 0) return [];
  return wordBlocksToDocxChildren(blocks, usableDxa);
}

/** Exports any edited WordCanvasDocument to a formal Kop-Surat .docx file. */
export async function exportWordCanvasDocx(
  settings: SiteSettings,
  canvasDoc: WordCanvasDocument,
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const filename = `${canvasDoc.filenameBase || "Dokumen_KKN111"}.docx`;
  const isLandscape = canvasDoc.orientation === "landscape";
  const usableDxa = isLandscape ? LANDSCAPE_USABLE_DXA : PORTRAIT_USABLE_DXA;

  const children = await wordBlocksToDocxChildren(canvasDoc.blocks, usableDxa, {
    markFirst: true,
  });

  const doc = new Document({
    sections: [
      buildFormalKopSection(settings, logoUnsil, logoKkn, children, {
        layout: isLandscape ? "landscape" : "portrait",
        compact: Boolean(canvasDoc.compactHeader),
        margin: isLandscape ? undefined : { bottom: 1200 },
      }),
    ],
  });

  return deliverDocx(doc, filename, { mode, folderKey: canvasDoc.folderKey });
}

// ---------------------------------------------------------------------------
// PDF Renderer for WordCanvasDocument (supports bold, italic, underline,
// literal non-breaking spaces, alignment within column width, and tables)
// ---------------------------------------------------------------------------

type PdfWordCluster = WordInlineRun[];

interface PdfWrappedLine {
  clusters: PdfWordCluster[];
  wordsWidth: number;
  indentPt: number;
  availW: number;
  boxWidth: number;
  spaceW: number;
}

function pdfFontStyle(run: { bold?: boolean; italic?: boolean }): string {
  if (run.bold && run.italic) return "bolditalic";
  if (run.bold) return "bold";
  if (run.italic) return "italic";
  return "normal";
}

function tokenizeWordClusters(runs: WordInlineRun[]): PdfWordCluster[] {
  const clusters: PdfWordCluster[] = [];
  let current: PdfWordCluster = [];

  for (const run of runs) {
    // Only split on regular breakable ASCII spaces; keep \u00a0 glued inside literals
    // so multi-space padding typed by user preserves exact spacing width.
    const parts = run.text.split(/( +)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^ +$/.test(part)) {
        if (part.length > 1) {
          // Preserve extra spaces verbatim before closing current cluster
          current.push({ ...run, text: "\u00a0".repeat(part.length - 1) });
        }
        if (current.length > 0) {
          clusters.push(current);
          current = [];
        }
      } else {
        current.push({ ...run, text: part });
      }
    }
  }

  if (current.length > 0) clusters.push(current);
  return clusters;
}

function layoutWordRunsPdf(
  ctx: PdfPageContext,
  runs: WordInlineRun[],
  maxWidth: number,
  firstLineIndentPt: number
): PdfWrappedLine[] {
  const { doc } = ctx;
  const firstIndent = Math.max(
    0,
    Math.min(maxWidth * 0.35, firstLineIndentPt)
  );
  doc.setFontSize(PDF_FONT_SIZE_12);
  const hasBold = runs.some((r) => r.bold);
  doc.setFont(PDF_FONT, hasBold ? "bold" : "normal");
  const spaceW = Math.max(doc.getTextWidth(" "), hasBold ? 3.5 : 3);

  const measureCluster = (cluster: PdfWordCluster): number => {
    let w = 0;
    for (const seg of cluster) {
      doc.setFont(PDF_FONT, pdfFontStyle(seg));
      w += doc.getTextWidth(seg.text);
    }
    return w;
  };

  const clusters = tokenizeWordClusters(runs);
  if (clusters.length === 0) return [];

  const lines: PdfWrappedLine[] = [];
  let lineClusters: PdfWordCluster[] = [];
  let lineWordsW = 0;

  const currIndent = () => (lines.length === 0 ? firstIndent : 0);
  const currAvail = () => Math.max(40, maxWidth - currIndent());

  for (const cluster of clusters) {
    const cw = measureCluster(cluster);
    const availW = currAvail();
    const nextW =
      lineClusters.length === 0
        ? cw
        : lineWordsW + lineClusters.length * spaceW + cw;

    if (lineClusters.length > 0 && nextW > availW) {
      lines.push({
        clusters: lineClusters,
        wordsWidth: lineWordsW,
        indentPt: currIndent(),
        availW,
        boxWidth: maxWidth,
        spaceW,
      });
      lineClusters = [cluster];
      lineWordsW = cw;
    } else {
      lineClusters.push(cluster);
      lineWordsW += cw;
    }
  }

  if (lineClusters.length > 0) {
    lines.push({
      clusters: lineClusters,
      wordsWidth: lineWordsW,
      indentPt: currIndent(),
      availW: currAvail(),
      boxWidth: maxWidth,
      spaceW,
    });
  }

  doc.setFont(PDF_FONT, "normal");
  return lines;
}

function drawWordWrappedLine(
  ctx: PdfPageContext,
  line: PdfWrappedLine,
  baseX: number,
  y: number,
  align: WordParagraphBlock["align"],
  isLastLine: boolean
) {
  const { doc } = ctx;
  doc.setFontSize(PDF_FONT_SIZE_12);
  doc.setTextColor(0, 0, 0);

  const n = line.clusters.length;
  const naturalTotalW = line.wordsWidth + Math.max(0, n - 1) * line.spaceW;

  let cursorX = baseX + line.indentPt;
  let gap = line.spaceW;

  if (align === "justify" && !isLastLine && n > 1) {
    gap = Math.min(
      line.spaceW * 3.5,
      Math.max(line.spaceW, (line.availW - line.wordsWidth) / (n - 1))
    );
  } else if (align === "center") {
    cursorX = baseX + line.boxWidth / 2 - naturalTotalW / 2;
  } else if (align === "right") {
    cursorX = baseX + line.boxWidth - naturalTotalW;
  }

  for (let ci = 0; ci < n; ci += 1) {
    const cluster = line.clusters[ci];
    for (const seg of cluster) {
      doc.setFont(PDF_FONT, pdfFontStyle(seg));
      const drawStr = seg.text.replace(/\u00a0/g, " ");
      doc.text(drawStr, cursorX, y);
      const segW = doc.getTextWidth(drawStr);
      if (seg.underline && drawStr.trim().length > 0) {
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.65);
        doc.line(cursorX, y + 2, cursorX + segW, y + 2);
      }
      cursorX += segW;
    }
    if (ci < n - 1) cursorX += gap;
  }
}

function measureWordParagraphPdfHeight(
  ctx: PdfPageContext,
  para: WordParagraphBlock,
  maxWidth: number,
  afterGap: number
): number {
  const lineH = 15;
  if (para.runs.length === 0) return lineH + afterGap;
  const firstIndent = para.firstLineIndentLevel * 27;
  const wrapped = layoutWordRunsPdf(ctx, para.runs, maxWidth, firstIndent);
  return Math.max(1, wrapped.length) * lineH + afterGap;
}

function drawWordParagraphPdf(
  ctx: PdfPageContext,
  para: WordParagraphBlock,
  startY: number,
  opts?: { xOffset?: number; maxWidth?: number; afterGap?: number; noPageBreak?: boolean }
): number {
  let effectiveStartY = startY;
  if (para.pageBreakBefore && !opts?.noPageBreak) {
    effectiveStartY = forceNewPdfPage(ctx);
  }

  const lineH = 15;
  const afterGap = opts?.afterGap ?? 3;
  const xOffset = (opts?.xOffset ?? 0) + para.leftIndentLevel * 16;
  const maxWidth =
    (opts?.maxWidth ?? ctx.contentWidth) - para.leftIndentLevel * 16;
  const baseX = ctx.marginX + xOffset;

  if (para.runs.length === 0) {
    const emptyStep = opts?.noPageBreak ? lineH + afterGap : 14;
    return opts?.noPageBreak
      ? effectiveStartY + emptyStep
      : ensurePdfSpace(ctx, effectiveStartY, emptyStep) + emptyStep;
  }

  const wrapped = layoutWordRunsPdf(
    ctx,
    para.runs,
    Math.max(50, maxWidth),
    para.firstLineIndentLevel * 27
  );

  if (wrapped.length === 0) {
    return effectiveStartY + 14;
  }

  let y = opts?.noPageBreak
    ? effectiveStartY
    : ensurePdfSpace(
        ctx,
        effectiveStartY,
        Math.min(wrapped.length, 2) * lineH + 2
      );

  for (let i = 0; i < wrapped.length; i += 1) {
    if (!opts?.noPageBreak) {
      y = ensurePdfSpace(ctx, y, lineH);
    }
    drawWordWrappedLine(
      ctx,
      wrapped[i],
      baseX,
      y,
      para.align,
      i === wrapped.length - 1
    );
    y += lineH;
  }

  ctx.doc.setFont(PDF_FONT, "normal");
  return y + afterGap;
}

function hexToRgbTuple(hex?: string): [number, number, number] | undefined {
  if (!hex) return undefined;
  const clean = hex.replace(/^#/, "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return undefined;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function drawGridOrMatrixTablePdf(
  ctx: PdfPageContext,
  table: WordTableBlock,
  startY: number
): number {
  const colCount = resolveGridColumnCount(table);
  const colWidthsPt = scaleColumnWidths(
    table.colWidthsWeight,
    colCount,
    ctx.contentWidth,
    false
  );
  const isMatrix = table.variant === "matrix";
  const hasBodyRowSpan = table.rows.some(
    (row) =>
      !row.some((c) => c.isHeader) && row.some((c) => (c.rowSpan ?? 1) > 1)
  );

  const headInputs: RowInput[] = [];
  const bodyInputs: RowInput[] = [];

  table.rows.forEach((row, rIdx) => {
    const isHeaderRow = row.some((c) => c.isHeader);
    const isMatrixDayNumRow = isMatrix && isHeaderRow && rIdx > 0;

    const cells: CellInput[] = row.map((cell) => {
      const content = cell.isMatrixDay
        ? ""
        : cell.paragraphs
            .map((p) => p.runs.map((r) => r.text).join(""))
            .join("\n")
            .trim();

      const firstAlign = cell.paragraphs[0]?.align ?? "left";
      const anyBold = cell.paragraphs.some((p) =>
        p.runs.some((r) => r.bold)
      );
      const fillRgb = hexToRgbTuple(
        cell.isMatrixDay
          ? cell.matrixActive
            ? "00B050"
            : undefined
          : cell.shadeHex
      );

      const styles: Record<string, unknown> = {
        halign:
          firstAlign === "center"
            ? "center"
            : firstAlign === "right"
              ? "right"
              : "left",
        valign: cell.valign === "center" ? "middle" : "top",
        fontStyle: anyBold ? "bold" : "normal",
      };
      if (fillRgb) styles.fillColor = fillRgb;
      if (isMatrixDayNumRow) {
        styles.fontSize = colCount > 30 ? 9.5 : 10.5;
        styles.cellPadding = { top: 2, right: 1, bottom: 2, left: 1 };
      } else if (cell.colSpan && cell.colSpan >= colCount) {
        styles.cellPadding = { top: 3, right: 6, bottom: 3, left: 6 };
      }

      return {
        content,
        ...(cell.colSpan && cell.colSpan > 1 ? { colSpan: cell.colSpan } : {}),
        ...(cell.rowSpan && cell.rowSpan > 1 ? { rowSpan: cell.rowSpan } : {}),
        styles,
      } as CellInput;
    });

    if (isHeaderRow) {
      headInputs.push(cells);
    } else {
      bodyInputs.push(cells);
    }
  });

  const columnStyles: Record<number, { cellWidth: number }> = {};
  for (let i = 0; i < colWidthsPt.length; i += 1) {
    columnStyles[i] = { cellWidth: colWidthsPt[i] };
  }

  return runAutoTable(ctx, {
    startY,
    head: headInputs,
    body: bodyInputs,
    theme: "grid",
    showHead: headInputs.length > 0 ? "everyPage" : "never",
    rowPageBreak: isMatrix || hasBodyRowSpan ? "avoid" : "auto",
    headStyles: {
      fillColor: [217, 226, 243],
      fontSize: isMatrix ? 11.5 : 10.5,
      cellPadding: isMatrix
        ? { top: 2.5, right: 2, bottom: 2.5, left: 2 }
        : { top: 4, right: 4, bottom: 4, left: 4 },
    },
    bodyStyles: {
      fontSize: isMatrix ? 11 : 9,
      minCellHeight: isMatrix ? 15 : 16,
      cellPadding: isMatrix
        ? { top: 2, right: 3, bottom: 2, left: 3 }
        : { top: 3, right: 4, bottom: 3, left: 4 },
    },
    columnStyles,
  });
}

function drawWordTablePdf(
  ctx: PdfPageContext,
  table: WordTableBlock,
  startY: number
): number {
  let y = startY;

  if (table.variant === "grid" || table.variant === "matrix") {
    return drawGridOrMatrixTablePdf(ctx, table, startY);
  }

  if (table.variant === "signature") {
    const colGap = ctx.contentWidth * 0.04;
    const colW = (ctx.contentWidth - colGap) / 2;

    for (const row of table.rows) {
      const leftParas = row[0]?.paragraphs ?? [];
      const rightParas = row[1]?.paragraphs ?? [];

      const leftH = leftParas.reduce(
        (sum, p) => sum + measureWordParagraphPdfHeight(ctx, p, colW, 2),
        0
      );
      const rightH = rightParas.reduce(
        (sum, p) => sum + measureWordParagraphPdfHeight(ctx, p, colW, 2),
        0
      );
      const needed = Math.max(leftH, rightH, 30);

      y = ensurePdfSpace(ctx, y, needed);

      let ly = y;
      for (const p of leftParas) {
        ly = drawWordParagraphPdf(ctx, p, ly, {
          xOffset: 0,
          maxWidth: colW,
          afterGap: 2,
          noPageBreak: true,
        });
      }

      let ry = y;
      for (const p of rightParas) {
        ry = drawWordParagraphPdf(ctx, p, ry, {
          xOffset: colW + colGap,
          maxWidth: colW,
          afterGap: 2,
          noPageBreak: true,
        });
      }

      y = Math.max(ly, ry) + 4;
    }

    return y;
  }

  // Metadata alignment table (Label | ":" | Value)
  const isLandscape = ctx.pageWidth > ctx.pageHeight;
  const xOffset = table.indentLeft ? 16 : 0;
  const labelW = table.indentLeft ? 124 : isLandscape ? 145 : 114;
  const colonW = 14;
  const valueOffset = xOffset + labelW + colonW;
  const valueMaxW = Math.max(120, ctx.contentWidth - valueOffset);

  for (const row of table.rows) {
    const labelParas = row[0]?.paragraphs ?? [];
    const colonParas = row[1]?.paragraphs ?? [];
    const valParas = row[2]?.paragraphs ?? [];

    const rowH = Math.max(
      labelParas.reduce(
        (s, p) => s + measureWordParagraphPdfHeight(ctx, p, labelW, 2),
        0
      ),
      valParas.reduce(
        (s, p) => s + measureWordParagraphPdfHeight(ctx, p, valueMaxW, 2),
        0
      ),
      15
    );

    y = ensurePdfSpace(ctx, y, rowH);

    let ly = y;
    for (const p of labelParas) {
      ly = drawWordParagraphPdf(ctx, p, ly, {
        xOffset,
        maxWidth: labelW,
        afterGap: 2,
        noPageBreak: true,
      });
    }

    let cy = y;
    for (const p of colonParas) {
      cy = drawWordParagraphPdf(ctx, p, cy, {
        xOffset: xOffset + labelW,
        maxWidth: colonW,
        afterGap: 2,
        noPageBreak: true,
      });
    }

    let vy = y;
    for (const p of valParas) {
      vy = drawWordParagraphPdf(ctx, p, vy, {
        xOffset: valueOffset,
        maxWidth: valueMaxW,
        afterGap: 2,
        noPageBreak: true,
      });
    }

    y = Math.max(ly, cy, vy) + 2;
  }

  return y + 4;
}

async function drawWordImagePdf(
  ctx: PdfPageContext,
  block: WordImageBlock,
  startY: number
): Promise<number> {
  const loaded = await loadDocImageAsset(block.url);
  if (!loaded) {
    if (block.caption?.trim()) {
      return drawWordParagraphPdf(
        ctx,
        {
          kind: "paragraph",
          align: block.align ?? "center",
          firstLineIndentLevel: 0,
          leftIndentLevel: 0,
          runs: [
            { text: `[Gambar tidak termuat: ${block.caption}]`, italic: true },
          ],
        },
        startY
      );
    }
    return startY;
  }

  const widthPct = Math.max(25, Math.min(95, block.widthPct ?? 72));
  const maxW = ctx.contentWidth * (widthPct / 100);
  const maxH = Math.min(
    280,
    Math.max(120, ctx.pageHeight - ctx.marginTop - ctx.marginBottom - 40)
  );
  const fitted = fitImageDimensions(loaded.width, loaded.height, maxW, maxH);
  const capText = block.caption?.trim() || "";
  const capH = capText ? 18 : 0;
  let y = ensurePdfSpace(ctx, startY, fitted.height + capH + 14);

  let x = ctx.marginX + (ctx.contentWidth - fitted.width) / 2;
  if (block.align === "left") x = ctx.marginX;
  else if (block.align === "right") {
    x = ctx.marginX + ctx.contentWidth - fitted.width;
  }

  ctx.doc.addImage(
    loaded.dataUrl,
    loaded.pdfFormat,
    x,
    y,
    fitted.width,
    fitted.height
  );
  y += fitted.height + 6;

  if (capText) {
    ctx.doc.setFont(PDF_FONT, "italic");
    ctx.doc.setFontSize(10.5);
    const capX =
      block.align === "left"
        ? ctx.marginX
        : block.align === "right"
          ? ctx.marginX + ctx.contentWidth
          : ctx.pageWidth / 2;
    ctx.doc.text(capText, capX, y + 8, {
      align:
        block.align === "left"
          ? "left"
          : block.align === "right"
            ? "right"
            : "center",
    });
    ctx.doc.setFont(PDF_FONT, "normal");
    ctx.doc.setFontSize(PDF_FONT_SIZE_12);
    y += 16;
  }

  return y + 6;
}

export async function drawWordBlocksToPdf(
  ctx: PdfPageContext,
  blocks: WordDocBlock[],
  startY: number
): Promise<number> {
  let y = startY;
  for (const block of blocks) {
    if (block.kind === "paragraph") {
      y = drawWordParagraphPdf(ctx, block, y);
    } else if (block.kind === "image") {
      y = await drawWordImagePdf(ctx, block, y);
    } else {
      y = drawWordTablePdf(ctx, block, y);
    }
  }
  return y;
}

export async function appendAttachmentsToPdf(
  ctx: PdfPageContext,
  startY: number,
  attachments?: SecretaryAttachmentDraft[]
): Promise<number> {
  const blocks = attachmentsToWordBlocks(attachments);
  if (blocks.length === 0) return startY;
  return drawWordBlocksToPdf(ctx, blocks, startY);
}

/** Exports any edited WordCanvasDocument to a formal Kop-Surat .pdf file or preview Blob. */
export async function exportWordCanvasPdf(
  settings: SiteSettings,
  canvasDoc: WordCanvasDocument,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const filename = `${canvasDoc.filenameBase || "Dokumen_KKN111"}.pdf`;
  const isLandscape = canvasDoc.orientation === "landscape";

  const ctx = createFormalPdf(
    isLandscape ? "landscape" : "portrait",
    isLandscape ? { marginX: 36, marginTop: 20, marginBottom: 20 } : undefined
  );
  let y = drawFormalKopSuratPdf(ctx, settings, logos, {
    compact: Boolean(canvasDoc.compactHeader),
  });
  y += isLandscape ? 0 : 4;

  await drawWordBlocksToPdf(ctx, canvasDoc.blocks, y);

  return deliverPdf(ctx.doc, filename, {
    mode,
    folderKey: canvasDoc.folderKey,
  });
}
