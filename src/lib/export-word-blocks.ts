"use client";

import {
  AlignmentType,
  Document,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import {
  buildFormalKopSuratTable,
  deliverDocx,
  type DocxDeliveryInput,
  type DocxDeliveryResult,
  INVISIBLE_TABLE_BORDERS,
  loadKopLogos,
  NO_BORDER,
  PORTRAIT_USABLE_DXA,
  tRun,
} from "@/lib/docx-shared";
import {
  createFormalPdf,
  deliverPdf,
  drawFormalKopSuratPdf,
  ensurePdfSpace,
  loadKopPdfLogos,
  PDF_FONT,
  PDF_FONT_SIZE_12,
  type PdfKopLogos,
  type PdfPageContext,
} from "@/lib/pdf-shared";
import type {
  WordCanvasDocument,
  WordInlineRun,
  WordParagraphBlock,
  WordTableBlock,
} from "@/lib/word-canvas-doc";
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

function runsToDocxChildren(runs: WordInlineRun[]): TextRun[] {
  if (runs.length === 0) return [];
  return runs.map((r) =>
    tRun(r.text, {
      bold: r.bold,
      italics: r.italic,
      underline: r.underline,
    })
  );
}

function renderParagraphToDocx(
  para: WordParagraphBlock,
  opts?: { isFirst?: boolean; insideCell?: boolean }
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
    ...(Object.keys(indentObj).length > 0 ? { indent: indentObj } : {}),
    spacing: {
      before: opts?.isFirst ? 180 : 0,
      after: isSpacer ? 160 : opts?.insideCell ? 20 : 60,
      line: isSpacer ? 240 : 276,
    },
    children: runsToDocxChildren(para.runs),
  });
}

function renderTableToDocx(table: WordTableBlock): Table {
  if (table.variant === "signature") {
    const colWidths = [4363, 300, 4363];
    return new Table({
      width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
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
  const labelW = 2450;
  const colonW = 260;
  const valueW = PORTRAIT_USABLE_DXA - indentLeft - labelW - colonW;
  const colWidths =
    indentLeft > 0
      ? [indentLeft, labelW, colonW, valueW]
      : [labelW, colonW, valueW];

  return new Table({
    width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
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

/** Exports any edited WordCanvasDocument to a formal Kop-Surat .docx file. */
export async function exportWordCanvasDocx(
  settings: SiteSettings,
  canvasDoc: WordCanvasDocument,
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const filename = `${canvasDoc.filenameBase || "Dokumen_KKN111"}.docx`;

  const children = canvasDoc.blocks.map((block, idx) =>
    block.kind === "paragraph"
      ? renderParagraphToDocx(block, { isFirst: idx === 0 })
      : renderTableToDocx(block)
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1080, bottom: 1200, left: 1440, right: 1440 },
          },
        },
        children: [
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, {
            layout: "portrait",
          }),
          ...children,
        ],
      },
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
  doc.setFont(PDF_FONT, "normal");
  const spaceW = doc.getTextWidth(" ");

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
  if (para.runs.length === 0) return 14;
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
  const lineH = 15;
  const afterGap = opts?.afterGap ?? 3;
  const xOffset = (opts?.xOffset ?? 0) + para.leftIndentLevel * 16;
  const maxWidth =
    (opts?.maxWidth ?? ctx.contentWidth) - para.leftIndentLevel * 16;
  const baseX = ctx.marginX + xOffset;

  if (para.runs.length === 0) {
    return opts?.noPageBreak
      ? startY + 14
      : ensurePdfSpace(ctx, startY, 14) + 14;
  }

  const wrapped = layoutWordRunsPdf(
    ctx,
    para.runs,
    Math.max(50, maxWidth),
    para.firstLineIndentLevel * 27
  );

  if (wrapped.length === 0) {
    return startY + 14;
  }

  let y = opts?.noPageBreak
    ? startY
    : ensurePdfSpace(ctx, startY, Math.min(wrapped.length, 2) * lineH + 2);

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

function drawWordTablePdf(
  ctx: PdfPageContext,
  table: WordTableBlock,
  startY: number
): number {
  let y = startY;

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
  const xOffset = table.indentLeft ? 16 : 0;
  const labelW = table.indentLeft ? 124 : 114;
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

/** Exports any edited WordCanvasDocument to a formal Kop-Surat .pdf file or preview Blob. */
export async function exportWordCanvasPdf(
  settings: SiteSettings,
  canvasDoc: WordCanvasDocument,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const filename = `${canvasDoc.filenameBase || "Dokumen_KKN111"}.pdf`;

  const ctx = createFormalPdf("portrait");
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;

  for (const block of canvasDoc.blocks) {
    if (block.kind === "paragraph") {
      y = drawWordParagraphPdf(ctx, block, y);
    } else {
      y = drawWordTablePdf(ctx, block, y);
    }
  }

  return deliverPdf(ctx.doc, filename, {
    mode,
    folderKey: canvasDoc.folderKey,
  });
}
