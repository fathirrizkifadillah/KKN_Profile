"use client";

import { jsPDF } from "jspdf";
import { autoTable, type UserOptions } from "jspdf-autotable";
import {
  type DocxDeliveryInput,
  type DocxDeliveryResult,
  resolveDeliveryOptions,
  uploadBase64ToDrive,
} from "@/lib/docx-shared";
import type { DriveFolderKey } from "@/lib/drive-folders";
import {
  type InlineBoldSegment,
  parseInlineBoldSegments,
} from "@/lib/rich-text";
import type { SiteSettings } from "@/types/kkn";

export const PDF_FONT = "times";
export const PDF_FONT_SIZE_12 = 12;

export interface PdfImagePayload {
  dataUrl: string;
  width: number;
  height: number;
}

export interface PdfKopLogos {
  logoUnsil: PdfImagePayload | null;
  logoKkn: PdfImagePayload | null;
}

export interface PdfRepeatingKopState {
  settings: SiteSettings;
  logos: PdfKopLogos;
  compact: boolean;
  kopStartY: number;
  contentStartY: number;
}

export interface PdfPageContext {
  doc: jsPDF;
  pageWidth: number;
  pageHeight: number;
  marginX: number;
  marginTop: number;
  marginBottom: number;
  contentWidth: number;
  repeatingKop?: PdfRepeatingKopState;
  kopDrawnPages?: Set<number>;
}

let cachedBrowserLogos: PdfKopLogos | null = null;

export function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function pngPayloadFromBytes(
  bytes: Uint8Array | null
): PdfImagePayload | null {
  if (!bytes || bytes.length < 24) return null;
  // Parse PNG IHDR width & height so logos keep exact aspect ratio
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;
  let width = 100;
  let height = 100;
  if (isPng) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const w = view.getUint32(16, false);
    const h = view.getUint32(20, false);
    if (w > 0 && h > 0) {
      width = w;
      height = h;
    }
  }
  return {
    dataUrl: `data:image/png;base64,${uint8ToBase64(bytes)}`,
    width,
    height,
  };
}

async function fetchPublicPng(urlPath: string): Promise<PdfImagePayload | null> {
  try {
    const res = await fetch(urlPath, { cache: "force-cache" });
    if (!res.ok) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    return pngPayloadFromBytes(buf);
  } catch {
    return null;
  }
}

export async function loadKopPdfLogos(
  override?: PdfKopLogos
): Promise<PdfKopLogos> {
  if (override) return override;
  if (cachedBrowserLogos) return cachedBrowserLogos;

  const [logoUnsil, logoKkn] = await Promise.all([
    fetchPublicPng("/images/logo-unsil.png"),
    fetchPublicPng("/images/logo-kelompok.png"),
  ]);

  const result = { logoUnsil, logoKkn };
  if (logoUnsil || logoKkn) {
    cachedBrowserLogos = result;
  }
  return result;
}

export function createFormalPdf(
  orientation: "portrait" | "landscape",
  opts?: {
    marginX?: number;
    marginTop?: number;
    marginBottom?: number;
  }
): PdfPageContext {
  const doc = new jsPDF({
    orientation,
    unit: "pt",
    format: "a4",
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = opts?.marginX ?? (orientation === "landscape" ? 36 : 72);
  const marginTop = opts?.marginTop ?? (orientation === "landscape" ? 28 : 54);
  const marginBottom =
    opts?.marginBottom ?? (orientation === "landscape" ? 30 : 60);
  const contentWidth = pageWidth - marginX * 2;

  doc.setFont(PDF_FONT, "normal");
  doc.setFontSize(PDF_FONT_SIZE_12);
  doc.setLineHeightFactor(1.25);
  doc.setTextColor(0, 0, 0);

  return {
    doc,
    pageWidth,
    pageHeight,
    marginX,
    marginTop,
    marginBottom,
    contentWidth,
    kopDrawnPages: new Set<number>(),
  };
}

function renderKopSuratAtY(
  ctx: PdfPageContext,
  settings: SiteSettings,
  logos: PdfKopLogos,
  kopStartY: number,
  compact: boolean
): number {
  const { doc, pageWidth, marginX, contentWidth } = ctx;
  const isLandscape = pageWidth > ctx.pageHeight;

  const sideBandW = isLandscape ? 98 : 78;
  const centerGap = isLandscape ? 8 : 6;
  const centerMaxW = Math.max(160, contentWidth - sideBandW * 2 - centerGap * 2);
  const logoLeftMax = isLandscape ? (compact ? 64 : 74) : 70;
  const logoRightMax = isLandscape ? (compact ? 68 : 78) : 74;
  const email = settings.email || "kknunsildesamuncang@gmail.com";

  const lines: Array<{
    text: string;
    bold: boolean;
    size: number;
    step: number;
  }> = [
    {
      text: "KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI",
      bold: true,
      size: isLandscape ? (compact ? 12.5 : 14) : 12,
      step: compact ? 13.5 : 14.5,
    },
    {
      text: "UNIVERSITAS SILIWANGI",
      bold: true,
      size: isLandscape ? (compact ? 13 : 14) : 13,
      step: compact ? 14 : 15,
    },
    {
      text: "KKN 111 MUNCANG",
      bold: true,
      size: 12,
      step: compact ? 13 : 14,
    },
    {
      text: "RT 05 RW 11 Kp. Ciroyom Dusun Ciroyom Desa Muncang",
      bold: false,
      size: 10,
      step: compact ? 11 : 11.5,
    },
    {
      text: "Kecamatan Sodonghilir Kabupaten Tasikmalaya",
      bold: false,
      size: 10,
      step: compact ? 11 : 11.5,
    },
    {
      text: `Email : ${email}`,
      bold: false,
      size: 10,
      step: compact ? 10.5 : 11.5,
    },
  ];

  const centerX = pageWidth / 2;
  let y = kopStartY + 11;
  const blockTop = kopStartY;

  for (const line of lines) {
    doc.setFont(PDF_FONT, line.bold ? "bold" : "normal");
    doc.setFontSize(line.size);
    doc.setTextColor(0, 0, 0);
    const wrapped = doc.splitTextToSize(line.text, centerMaxW) as string[];
    for (const part of wrapped) {
      doc.text(part, centerX, y, { align: "center" });
      y += line.step;
    }
  }

  const ruleY = y - (compact ? 1 : 2);
  const blockHeight = ruleY - blockTop;

  const drawLogoFitted = (
    payload: PdfImagePayload | null,
    boxCenterX: number,
    maxSize: number
  ) => {
    if (!payload) return;
    const scale = Math.min(maxSize / payload.width, maxSize / payload.height);
    const drawW = payload.width * scale;
    const drawH = payload.height * scale;
    const imgX = boxCenterX - drawW / 2;
    const imgY = blockTop + Math.max(0, (blockHeight - drawH) / 2);
    doc.addImage(payload.dataUrl, "PNG", imgX, imgY, drawW, drawH);
  };

  drawLogoFitted(logos.logoUnsil, marginX + sideBandW / 2, logoLeftMax);
  drawLogoFitted(
    logos.logoKkn,
    pageWidth - marginX - sideBandW / 2,
    logoRightMax
  );

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.5);
  doc.line(marginX, ruleY, pageWidth - marginX, ruleY);

  doc.setFont(PDF_FONT, "normal");
  doc.setFontSize(PDF_FONT_SIZE_12);
  doc.setLineHeightFactor(1.25);
  doc.setTextColor(0, 0, 0);

  return ruleY + (compact ? 14 : 18);
}

export function ensureCurrentPageKop(
  ctx: PdfPageContext,
  explicitPageNo?: number
): void {
  if (!ctx.repeatingKop) return;
  const pageNo = explicitPageNo ?? ctx.doc.getCurrentPageInfo().pageNumber;
  if (!ctx.kopDrawnPages) ctx.kopDrawnPages = new Set<number>([1]);
  if (ctx.kopDrawnPages.has(pageNo)) return;
  ctx.kopDrawnPages.add(pageNo);

  const savedFont = ctx.doc.getFont();
  const savedSize = ctx.doc.getFontSize();
  const savedLineFactor = ctx.doc.getLineHeightFactor();
  renderKopSuratAtY(
    ctx,
    ctx.repeatingKop.settings,
    ctx.repeatingKop.logos,
    ctx.repeatingKop.kopStartY,
    ctx.repeatingKop.compact
  );
  ctx.doc.setFont(savedFont.fontName, savedFont.fontStyle);
  ctx.doc.setFontSize(savedSize);
  ctx.doc.setLineHeightFactor(savedLineFactor);
  ctx.doc.setTextColor(0, 0, 0);
  ctx.doc.setDrawColor(0, 0, 0);
  ctx.doc.setLineWidth(0.6);
}

export function forceNewPdfPage(ctx: PdfPageContext): number {
  ctx.doc.addPage();
  ensureCurrentPageKop(ctx);
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.setFontSize(PDF_FONT_SIZE_12);
  ctx.doc.setTextColor(0, 0, 0);
  return ctx.marginTop;
}

export function ensurePdfSpace(
  ctx: PdfPageContext,
  currentY: number,
  neededPt: number
): number {
  if (currentY + neededPt > ctx.pageHeight - ctx.marginBottom) {
    return forceNewPdfPage(ctx);
  }
  return currentY;
}

export function drawFormalKopSuratPdf(
  ctx: PdfPageContext,
  settings: SiteSettings,
  logos: PdfKopLogos,
  opts?: { compact?: boolean }
): number {
  const compact = Boolean(opts?.compact);
  const kopStartY = ctx.repeatingKop?.kopStartY ?? ctx.marginTop;
  const contentStartY = renderKopSuratAtY(
    ctx,
    settings,
    logos,
    kopStartY,
    compact
  );

  ctx.repeatingKop = {
    settings,
    logos,
    compact,
    kopStartY,
    contentStartY,
  };
  if (!ctx.kopDrawnPages) ctx.kopDrawnPages = new Set<number>();
  ctx.kopDrawnPages.add(ctx.doc.getCurrentPageInfo().pageNumber);
  ctx.marginTop = contentStartY;

  return contentStartY;
}

export function drawHeadingPdf(
  ctx: PdfPageContext,
  text: string,
  startY: number,
  opts?: {
    align?: "center" | "left";
    underline?: boolean;
    size?: number;
    afterGap?: number;
  }
): number {
  const size = opts?.size ?? PDF_FONT_SIZE_12;
  const align = opts?.align ?? "center";
  const underline = Boolean(opts?.underline);
  const afterGap = opts?.afterGap ?? 14;
  const { doc, pageWidth, marginX, contentWidth } = ctx;

  doc.setFont(PDF_FONT, "bold");
  doc.setFontSize(size);
  doc.setTextColor(0, 0, 0);

  const lines = doc.splitTextToSize(text, contentWidth) as string[];
  const lineStep = Math.round(size * 1.25);
  let y = ensurePdfSpace(ctx, startY, lines.length * lineStep + afterGap);

  for (const line of lines) {
    const x = align === "center" ? pageWidth / 2 : marginX;
    doc.text(line, x, y, { align });
    if (underline) {
      const w = doc.getTextWidth(line);
      const lineStartX = align === "center" ? x - w / 2 : x;
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.75);
      doc.line(lineStartX, y + 2, lineStartX + w, y + 2);
    }
    y += lineStep;
  }

  doc.setFont(PDF_FONT, "normal");
  doc.setFontSize(PDF_FONT_SIZE_12);
  return y + afterGap;
}

export type RichCluster = InlineBoldSegment[];

export interface WrappedRichLine {
  clusters: RichCluster[];
  clusterWidths: number[];
  wordsWidth: number;
  indentPt: number;
  availW: number;
  spaceW: number;
}

function tokenizeRichClusters(
  text: string,
  baseBold: boolean
): RichCluster[] {
  const segments = parseInlineBoldSegments(text || "");
  const clusters: RichCluster[] = [];
  let current: RichCluster = [];

  for (const seg of segments) {
    const parts = seg.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        if (current.length > 0) {
          clusters.push(current);
          current = [];
        }
      } else {
        current.push({ text: part, bold: Boolean(baseBold || seg.bold) });
      }
    }
  }

  if (current.length > 0) {
    clusters.push(current);
  }
  return clusters;
}

export function layoutRichLinesPdf(
  doc: jsPDF,
  text: string,
  opts: {
    size?: number;
    maxWidth: number;
    firstLineIndentPt?: number;
    bold?: boolean;
    italic?: boolean;
  }
): WrappedRichLine[] {
  const size = opts.size ?? PDF_FONT_SIZE_12;
  const maxWidth = opts.maxWidth;
  const firstIndent = Math.max(0, Math.min(maxWidth * 0.35, opts.firstLineIndentPt ?? 0));
  const italic = Boolean(opts.italic);

  doc.setFontSize(size);
  doc.setFont(PDF_FONT, italic ? "italic" : "normal");
  const spaceW = doc.getTextWidth(" ");

  const measureCluster = (cluster: RichCluster): number => {
    let w = 0;
    for (const seg of cluster) {
      const style =
        seg.bold && italic
          ? "bolditalic"
          : seg.bold
            ? "bold"
            : italic
              ? "italic"
              : "normal";
      doc.setFont(PDF_FONT, style);
      w += doc.getTextWidth(seg.text);
    }
    return w;
  };

  const clusters = tokenizeRichClusters(text, Boolean(opts.bold));
  if (clusters.length === 0) return [];

  const lines: WrappedRichLine[] = [];
  let lineClusters: RichCluster[] = [];
  let lineClusterWidths: number[] = [];
  let lineWordsW = 0;

  const currentIndent = () => (lines.length === 0 ? firstIndent : 0);
  const currentAvail = () => Math.max(40, maxWidth - currentIndent());

  for (const cluster of clusters) {
    const cw = measureCluster(cluster);
    const availW = currentAvail();
    const nextWidth =
      lineClusters.length === 0
        ? cw
        : lineWordsW + lineClusters.length * spaceW + cw;

    if (lineClusters.length > 0 && nextWidth > availW) {
      lines.push({
        clusters: lineClusters,
        clusterWidths: lineClusterWidths,
        wordsWidth: lineWordsW,
        indentPt: currentIndent(),
        availW,
        spaceW,
      });
      lineClusters = [cluster];
      lineClusterWidths = [cw];
      lineWordsW = cw;
    } else {
      lineClusters.push(cluster);
      lineClusterWidths.push(cw);
      lineWordsW += cw;
    }
  }

  if (lineClusters.length > 0) {
    lines.push({
      clusters: lineClusters,
      clusterWidths: lineClusterWidths,
      wordsWidth: lineWordsW,
      indentPt: currentIndent(),
      availW: currentAvail(),
      spaceW,
    });
  }

  doc.setFont(PDF_FONT, "normal");
  return lines;
}

export function drawWrappedRichLineAt(
  doc: jsPDF,
  line: WrappedRichLine,
  baseX: number,
  y: number,
  opts: {
    pageWidth: number;
    marginX: number;
    size?: number;
    align?: "left" | "center" | "right" | "justify";
    isLastLine?: boolean;
    italic?: boolean;
  }
) {
  const size = opts.size ?? PDF_FONT_SIZE_12;
  const align = opts.align ?? "left";
  const italic = Boolean(opts.italic);
  doc.setFontSize(size);
  doc.setTextColor(0, 0, 0);

  const n = line.clusters.length;
  const naturalTotalW =
    line.wordsWidth + Math.max(0, n - 1) * line.spaceW;

  let cursorX = baseX + line.indentPt;
  let gap = line.spaceW;

  if (align === "justify" && !opts.isLastLine && n > 1) {
    gap = Math.min(
      line.spaceW * 3.5,
      Math.max(line.spaceW, (line.availW - line.wordsWidth) / (n - 1))
    );
  } else if (align === "center") {
    cursorX = opts.pageWidth / 2 - naturalTotalW / 2;
  } else if (align === "right") {
    cursorX = opts.pageWidth - opts.marginX - naturalTotalW;
  }

  for (let ci = 0; ci < n; ci += 1) {
    const cluster = line.clusters[ci];
    for (const seg of cluster) {
      const style =
        seg.bold && italic
          ? "bolditalic"
          : seg.bold
            ? "bold"
            : italic
              ? "italic"
              : "normal";
      doc.setFont(PDF_FONT, style);
      doc.text(seg.text, cursorX, y);
      cursorX += doc.getTextWidth(seg.text);
    }
    if (ci < n - 1) cursorX += gap;
  }
}

export function drawParagraphPdf(
  ctx: PdfPageContext,
  text: string,
  startY: number,
  opts?: {
    bold?: boolean;
    italic?: boolean;
    size?: number;
    lineHeight?: number;
    align?: "left" | "center" | "right" | "justify";
    afterGap?: number;
    maxWidth?: number;
    xOffset?: number;
    firstLineIndentPt?: number;
  }
): number {
  const size = opts?.size ?? PDF_FONT_SIZE_12;
  const lineHeight = opts?.lineHeight ?? Math.round(size * 1.25);
  const align = opts?.align ?? "left";
  const afterGap = opts?.afterGap ?? 6;
  const maxWidth = opts?.maxWidth ?? ctx.contentWidth;
  const xOffset = opts?.xOffset ?? 0;

  const { doc, marginX, pageWidth } = ctx;
  const wrappedLines = layoutRichLinesPdf(doc, text || "", {
    size,
    maxWidth,
    firstLineIndentPt: opts?.firstLineIndentPt,
    bold: opts?.bold,
    italic: opts?.italic,
  });

  if (wrappedLines.length === 0) {
    return startY + (text === "" ? lineHeight : afterGap);
  }

  let y = ensurePdfSpace(
    ctx,
    startY,
    Math.min(wrappedLines.length, 2) * lineHeight + 2
  );

  for (let i = 0; i < wrappedLines.length; i += 1) {
    y = ensurePdfSpace(ctx, y, lineHeight);
    drawWrappedRichLineAt(doc, wrappedLines[i], marginX + xOffset, y, {
      pageWidth,
      marginX,
      size,
      align,
      isLastLine: i === wrappedLines.length - 1,
      italic: opts?.italic,
    });
    y += lineHeight;
  }

  doc.setFont(PDF_FONT, "normal");
  doc.setFontSize(PDF_FONT_SIZE_12);
  return y + afterGap;
}

export function drawMetaPairsPdf(
  ctx: PdfPageContext,
  pairs: Array<[string, string]>,
  startY: number,
  opts?: {
    labelWidth?: number;
    size?: number;
    lineHeight?: number;
    afterGap?: number;
    boldLabel?: boolean;
    compact?: boolean;
    xOffset?: number;
  }
): number {
  const size = opts?.size ?? PDF_FONT_SIZE_12;
  const labelWidth = opts?.labelWidth ?? 128;
  const colonWidth = 14;
  const lineHeight = opts?.lineHeight ?? Math.round(size * 1.25);
  const afterGap = opts?.afterGap ?? 6;
  const rowGap = opts?.compact ? 1 : 3;
  const xOffset = opts?.xOffset ?? 0;
  const { doc, marginX, contentWidth } = ctx;

  doc.setFontSize(size);
  doc.setTextColor(0, 0, 0);

  const startX = marginX + xOffset;
  const valueX = startX + labelWidth + colonWidth;
  const valueMaxW = Math.max(
    120,
    contentWidth - xOffset - labelWidth - colonWidth
  );
  let y = startY;

  for (const [label, value] of pairs) {
    const rawLines = (value === undefined || value === null ? "-" : value).split(
      "\n"
    );
    const valLines: string[] = [];
    for (const rawLine of rawLines) {
      if (rawLine === "") {
        valLines.push("");
      } else {
        const split = doc.splitTextToSize(rawLine, valueMaxW) as string[];
        valLines.push(...split);
      }
    }
    if (valLines.length === 0) valLines.push("");

    y = ensurePdfSpace(ctx, y, Math.max(1, valLines.length) * lineHeight);
    doc.setFont(PDF_FONT, opts?.boldLabel ? "bold" : "normal");
    doc.text(label, startX, y);
    doc.setFont(PDF_FONT, "normal");
    doc.text(":", startX + labelWidth, y);
    for (let i = 0; i < valLines.length; i += 1) {
      if (valLines[i]) {
        doc.text(valLines[i], valueX, y);
      }
      y += lineHeight;
    }
    y += rowGap;
  }

  return y + afterGap;
}

export function runAutoTable(ctx: PdfPageContext, options: UserOptions): number {
  autoTable(ctx.doc, {
    ...options,
    styles: {
      font: PDF_FONT,
      fontSize: PDF_FONT_SIZE_12,
      textColor: [0, 0, 0],
      lineColor: [0, 0, 0],
      lineWidth: 0.6,
      cellPadding: { top: 4, right: 5, bottom: 4, left: 5 },
      ...(options.styles ?? {}),
    },
    headStyles: {
      font: PDF_FONT,
      fontStyle: "bold",
      fontSize: PDF_FONT_SIZE_12,
      textColor: [0, 0, 0],
      fillColor: [255, 255, 255],
      lineColor: [0, 0, 0],
      lineWidth: 0.6,
      halign: "center",
      valign: "middle",
      ...(options.headStyles ?? {}),
    },
    margin: {
      left: ctx.marginX,
      right: ctx.marginX,
      top: ctx.marginTop,
      bottom: ctx.marginBottom,
      ...(typeof options.margin === "object" && options.margin !== null
        ? options.margin
        : {}),
    },
    didDrawPage(hookData) {
      ensureCurrentPageKop(ctx);
      options.didDrawPage?.(hookData);
    },
  });

  const last = (ctx.doc as jsPDF & { lastAutoTable?: { finalY?: number } })
    .lastAutoTable;
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.setFontSize(PDF_FONT_SIZE_12);
  ctx.doc.setTextColor(0, 0, 0);
  return last?.finalY ?? ctx.marginTop;
}

export interface SignatureColumnSpec {
  roleLines: string[];
  name: string;
  idLine?: string;
}

export function drawTwoColumnSignaturePdf(
  ctx: PdfPageContext,
  left: SignatureColumnSpec | null,
  right: SignatureColumnSpec,
  startY: number,
  opts?: {
    dateHeaderRight?: string;
    centerMengetahui?: boolean;
    centerMengetahuiText?: string;
    gapPt?: number;
    align?: "left" | "center";
  }
): number {
  const gapPt = opts?.gapPt ?? 46;
  const align = opts?.align ?? "left";
  const lineH = 15;
  const hasMengetahui = Boolean(
    opts?.centerMengetahuiText?.trim() || opts?.centerMengetahui
  );
  const neededH =
    (opts?.dateHeaderRight ? 18 : 0) +
    (hasMengetahui ? 18 : 0) +
    Math.max(left?.roleLines.length ?? 0, right.roleLines.length) * lineH +
    gapPt +
    36;

  let y = ensurePdfSpace(ctx, startY, neededH);
  const { doc, marginX, pageWidth, contentWidth } = ctx;
  const halfW = contentWidth / 2;
  const leftX = align === "center" ? marginX + halfW / 2 : marginX;
  const rightX =
    align === "center" ? marginX + halfW + halfW / 2 : marginX + halfW + 18;

  doc.setFont(PDF_FONT, "normal");
  doc.setFontSize(PDF_FONT_SIZE_12);
  doc.setLineHeightFactor(1.25);
  doc.setTextColor(0, 0, 0);

  if (opts?.dateHeaderRight) {
    doc.text(opts.dateHeaderRight, rightX, y, { align: "center" });
    y += 17;
  }

  if (hasMengetahui) {
    doc.text(opts?.centerMengetahuiText?.trim() || "Mengetahui,", pageWidth / 2, y, {
      align: "center",
    });
    y += 18;
  }

  let leftY = y;
  if (left) {
    for (const rLine of left.roleLines) {
      doc.text(rLine, leftX, leftY, { align });
      leftY += lineH;
    }
  }

  let rightY = y;
  for (const rLine of right.roleLines) {
    doc.text(rLine, rightX, rightY, { align });
    rightY += lineH;
  }

  const nameY = Math.max(leftY, rightY) + gapPt;

  if (left) {
    doc.setFont(PDF_FONT, "bold");
    doc.text(left.name, leftX, nameY, { align });
    if (left.idLine) {
      doc.setFont(PDF_FONT, "normal");
      doc.text(left.idLine, leftX, nameY + lineH, { align });
    }
  }

  doc.setFont(PDF_FONT, "bold");
  doc.text(right.name, rightX, nameY, { align });
  if (right.idLine) {
    doc.setFont(PDF_FONT, "normal");
    doc.text(right.idLine, rightX, nameY + lineH, { align });
  }

  doc.setFont(PDF_FONT, "normal");
  return nameY + lineH * 2;
}

export function pdfDocToBase64(doc: jsPDF): string {
  const ab = doc.output("arraybuffer");
  return uint8ToBase64(new Uint8Array(ab));
}

export async function deliverPdf(
  doc: jsPDF,
  filename: string,
  options?: {
    mode?: DocxDeliveryInput;
    folderKey?: DriveFolderKey;
    folderIdOverride?: string;
  }
): Promise<DocxDeliveryResult> {
  const resolved = resolveDeliveryOptions(options?.mode);
  const mode = resolved.mode;
  const folderIdOverride =
    options?.folderIdOverride || resolved.folderIdOverride;

  if (mode === "preview") {
    const blob = doc.output("blob");
    return {
      ok: true,
      mode: "preview",
      filename,
      previewBlob: blob,
    };
  }

  if (mode === "download") {
    doc.save(filename);
    return { ok: true, mode: "download", filename };
  }

  return uploadBase64ToDrive({
    filename,
    mimeType: "application/pdf",
    base64: pdfDocToBase64(doc),
    folderKey: options?.folderKey,
    folderIdOverride,
  });
}
