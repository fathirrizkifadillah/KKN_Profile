"use client";

import {
  AlignmentType,
  BorderStyle,
  type Document,
  Header,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import type { DriveFolderKey } from "@/lib/drive-folders";
import { parseInlineBoldSegments } from "@/lib/rich-text";
import type { SiteSettings } from "@/types/kkn";

export const DOCX_FONT = "Times New Roman";
export const DOCX_SIZE_12 = 24; // 12pt in half-points
export const PORTRAIT_USABLE_DXA = 9026; // A4 Portrait (11906 - 2880 with 1" margins)
export const LANDSCAPE_USABLE_DXA = 15398; // A4 Landscape (16838 - 1440 with 0.5" L/R margins)

export const NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

export const THIN_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  left: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  right: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
};

export const KOP_BOTTOM_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.SINGLE, size: 18, color: "000000" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

export const INVISIBLE_TABLE_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

export function tRun(
  text: string,
  opts?: {
    bold?: boolean;
    italics?: boolean;
    size?: number;
    underline?: boolean;
    color?: string;
  }
) {
  return new TextRun({
    text,
    font: DOCX_FONT,
    size: opts?.size ?? DOCX_SIZE_12,
    bold: opts?.bold,
    italics: opts?.italics,
    color: opts?.color,
    ...(opts?.underline ? { underline: {} } : {}),
  });
}

export function tRunsFromInline(
  text: string,
  opts?: {
    bold?: boolean;
    italics?: boolean;
    size?: number;
    underline?: boolean;
    color?: string;
  }
): TextRun[] {
  const segments = parseInlineBoldSegments(text);
  if (segments.length === 0) return [tRun("", opts)];
  return segments.map((seg) =>
    tRun(seg.text, {
      ...opts,
      bold: Boolean(opts?.bold || seg.bold),
    })
  );
}

export function splitParagraphLines(text: string): string[] {
  const raw = (text || "").trim();
  if (!raw) return ["-"];
  const normalized = raw
    .replace(/\r\n/g, "\n")
    .replace(/\s+(?=\d+\.\s)/g, "\n")
    .replace(/\s+(?=-\s+[A-Z0-9])/g, "\n");
  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : ["-"];
}

export async function fetchPublicImageBytes(
  urlPath: string
): Promise<Uint8Array | null> {
  try {
    const res = await fetch(urlPath, { cache: "force-cache" });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

export async function loadKopLogos(): Promise<{
  logoUnsil: Uint8Array | null;
  logoKkn: Uint8Array | null;
}> {
  const [logoUnsil, logoKkn] = await Promise.all([
    fetchPublicImageBytes("/images/logo-unsil.png"),
    fetchPublicImageBytes("/images/logo-kelompok.png"),
  ]);
  return { logoUnsil, logoKkn };
}

export function buildFormalKopSuratTable(
  settings: SiteSettings,
  logoUnsil: Uint8Array | null,
  logoKkn: Uint8Array | null,
  opts?: {
    layout?: "portrait" | "landscape";
    compact?: boolean;
  }
): Table {
  const layout = opts?.layout ?? "portrait";
  const compact = Boolean(opts?.compact);
  const totalWidth =
    layout === "landscape" ? LANDSCAPE_USABLE_DXA : PORTRAIT_USABLE_DXA;
  const sideW = layout === "landscape" ? 2100 : 1540;
  const centerW = totalWidth - sideW * 2;
  const colWidths = [sideW, centerW, sideW];

  const leftSize = layout === "landscape" ? (compact ? 84 : 96) : 92;
  const rightSize = layout === "landscape" ? (compact ? 88 : 100) : 96;
  const botPad = compact ? 60 : 95;
  const email = settings.email || "kknunsildesamuncang@gmail.com";

  return new Table({
    width: { size: totalWidth, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    borders: {
      ...INVISIBLE_TABLE_BORDERS,
      bottom: { style: BorderStyle.SINGLE, size: 18, color: "000000" },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: colWidths[0], type: WidthType.DXA },
            borders: KOP_BOTTOM_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 20, bottom: botPad, left: 40, right: 40 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: logoUnsil
                  ? [
                      new ImageRun({
                        data: logoUnsil,
                        transformation: { width: leftSize, height: leftSize },
                        type: "png",
                      }),
                    ]
                  : [],
              }),
            ],
          }),
          new TableCell({
            width: { size: colWidths[1], type: WidthType.DXA },
            borders: KOP_BOTTOM_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 10, bottom: botPad, left: 60, right: 60 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 10, line: 225 },
                children: [
                  tRun(
                    "KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI",
                    {
                      bold: true,
                      size:
                        layout === "landscape"
                          ? compact
                            ? 26
                            : 28
                          : 24,
                    }
                  ),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 10, line: 225 },
                children: [
                  tRun("UNIVERSITAS SILIWANGI", {
                    bold: true,
                    size:
                      layout === "landscape"
                        ? compact
                          ? 26
                          : 28
                        : 26,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 20, line: 225 },
                children: [tRun("KKN 111 MUNCANG", { bold: true, size: 24 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 215 },
                children: [
                  tRun("RT 05 RW 11 Kp. Ciroyom Dusun Ciroyom Desa Muncang", {
                    size: 20,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 215 },
                children: [
                  tRun("Kecamatan Sodonghilir Kabupaten Tasikmalaya", {
                    size: 20,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 215 },
                children: [tRun(`Email : ${email}`, { size: 20 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: colWidths[2], type: WidthType.DXA },
            borders: KOP_BOTTOM_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 20, bottom: botPad, left: 40, right: 40 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: logoKkn
                  ? [
                      new ImageRun({
                        data: logoKkn,
                        transformation: { width: rightSize, height: rightSize },
                        type: "png",
                      }),
                    ]
                  : [],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/**
 * Builds a Word Document section whose Kop Surat is placed inside the page Header
 * so every page (1, 2, 3, ...) repeats Kop Surat cleanly without body collision.
 */
export function buildFormalKopSection(
  settings: SiteSettings,
  logoUnsil: Uint8Array | null,
  logoKkn: Uint8Array | null,
  children: (Paragraph | Table)[],
  opts?: {
    layout?: "portrait" | "landscape";
    compact?: boolean;
    margin?: {
      top?: number;
      bottom?: number;
      left?: number;
      right?: number;
      header?: number;
    };
  }
) {
  const layout = opts?.layout ?? "portrait";
  const compact = Boolean(opts?.compact);
  const isLandscape = layout === "landscape";

  const defaultMargin = isLandscape
    ? compact
      ? { header: 300, top: 1920, bottom: 360, left: 720, right: 720 }
      : { header: 360, top: 2120, bottom: 520, left: 720, right: 720 }
    : { header: 460, top: 2440, bottom: 1080, left: 1440, right: 1440 };

  return {
    properties: {
      page: {
        size: isLandscape
          ? {
              width: 11906,
              height: 16838,
              orientation: PageOrientation.LANDSCAPE,
            }
          : { width: 11906, height: 16838 },
        margin: {
          header: opts?.margin?.header ?? defaultMargin.header,
          top: opts?.margin?.top ?? defaultMargin.top,
          bottom: opts?.margin?.bottom ?? defaultMargin.bottom,
          left: opts?.margin?.left ?? defaultMargin.left,
          right: opts?.margin?.right ?? defaultMargin.right,
        },
      },
    },
    headers: {
      default: new Header({
        children: [
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, {
            layout,
            compact,
          }),
        ],
      }),
    },
    children,
  };
}

export function buildDxaMetaTable(
  pairs: [string, string][],
  totalWidth = PORTRAIT_USABLE_DXA,
  opts?: {
    labelW?: number;
    boldLabel?: boolean;
    compact?: boolean;
    indentLeft?: number;
  }
): Table {
  const indentLeft = opts?.indentLeft ?? 0;
  const effectiveW = totalWidth - indentLeft;
  const labelW = opts?.labelW ?? Math.round(effectiveW * 0.3);
  const colonW = 240;
  const valueW = Math.max(1200, effectiveW - labelW - colonW);
  const colWidths =
    indentLeft > 0
      ? [indentLeft, labelW, colonW, valueW]
      : [labelW, colonW, valueW];
  const padY = opts?.compact ? 5 : 15;
  const after = opts?.compact ? 0 : 25;
  const line = opts?.compact ? 220 : 240;

  return new Table({
    width: { size: totalWidth, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    borders: INVISIBLE_TABLE_BORDERS,
    rows: pairs.map(([label, value]) => {
      const valueLines = (value || "").split("\n");
      const spacerCells =
        indentLeft > 0
          ? [
              new TableCell({
                width: { size: indentLeft, type: WidthType.DXA },
                borders: NO_BORDER,
                margins: { top: padY, bottom: padY, left: 0, right: 0 },
                children: [new Paragraph({ spacing: { after: 0 }, children: [] })],
              }),
            ]
          : [];

      return new TableRow({
        children: [
          ...spacerCells,
          new TableCell({
            width: { size: labelW, type: WidthType.DXA },
            borders: NO_BORDER,
            margins: { top: padY, bottom: padY, left: 0, right: 30 },
            children: [
              new Paragraph({
                spacing: { after, line },
                children: [tRun(label, { bold: opts?.boldLabel })],
              }),
            ],
          }),
          new TableCell({
            width: { size: colonW, type: WidthType.DXA },
            borders: NO_BORDER,
            margins: { top: padY, bottom: padY, left: 0, right: 30 },
            children: [
              new Paragraph({
                spacing: { after, line },
                children: [tRun(":")],
              }),
            ],
          }),
          new TableCell({
            width: { size: valueW, type: WidthType.DXA },
            borders: NO_BORDER,
            margins: { top: padY, bottom: padY, left: 0, right: 0 },
            children: valueLines.map(
              (vLine, idx) =>
                new Paragraph({
                  spacing: {
                    after: idx === valueLines.length - 1 ? after : 10,
                    line,
                  },
                  children: [tRun(vLine)],
                })
            ),
          }),
        ],
      });
    }),
  });
}

export type DocxDeliveryMode = "download" | "drive" | "preview";
export type ExportDeliveryMode = DocxDeliveryMode;
export type DocxDeliveryInput =
  | DocxDeliveryMode
  | {
      mode?: DocxDeliveryMode;
      folderIdOverride?: string;
    };

export function resolveDeliveryOptions(input?: DocxDeliveryInput): {
  mode: DocxDeliveryMode;
  folderIdOverride?: string;
} {
  if (!input || typeof input === "string") {
    return { mode: input ?? "download" };
  }
  return {
    mode: input.mode ?? "download",
    folderIdOverride: input.folderIdOverride,
  };
}

export interface DocxDeliveryResult {
  ok: true;
  mode: DocxDeliveryMode;
  filename: string;
  fileId?: string;
  webViewLink?: string;
  folderName?: string;
  folderPath?: string;
  previewBlob?: Blob;
}
export type ExportDeliveryResult = DocxDeliveryResult;

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function uploadBase64ToDrive(params: {
  filename: string;
  mimeType: string;
  base64: string;
  folderKey?: DriveFolderKey;
  folderIdOverride?: string;
}): Promise<DocxDeliveryResult> {
  const res = await fetch("/api/admin/drive/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filename: params.filename,
      folderKey: params.folderKey ?? "laporan-kegiatan",
      folderIdOverride: params.folderIdOverride,
      mimeType: params.mimeType,
      base64: params.base64,
    }),
  });

  const json = (await res.json()) as {
    ok?: boolean;
    error?: string;
    fileId?: string;
    fileName?: string;
    webViewLink?: string;
    folderName?: string;
    folderPath?: string;
  };

  if (!res.ok || !json.ok) {
    throw new Error(json.error || "Gagal menyimpan berkas ke Google Drive.");
  }

  return {
    ok: true,
    mode: "drive",
    filename: json.fileName || params.filename,
    fileId: json.fileId,
    webViewLink: json.webViewLink,
    folderName: json.folderName,
    folderPath: json.folderPath,
  };
}

export async function deliverDocx(
  doc: Document,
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

  if (mode === "download") {
    const blob = await Packer.toBlob(doc);
    triggerBlobDownload(blob, filename);
    return { ok: true, mode: "download", filename };
  }

  if (mode === "preview") {
    const blob = await Packer.toBlob(doc);
    return { ok: true, mode: "preview", filename, previewBlob: blob };
  }

  const base64 = await Packer.toBase64String(doc);
  return uploadBase64ToDrive({
    filename,
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    base64,
    folderKey: options?.folderKey,
    folderIdOverride,
  });
}

export function formatIndonesianDateLong(isoOrText: string): string {
  const raw = (isoOrText || "").trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return raw || "………………… 2026";
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function formatIndonesianWeekdayAndDate(isoOrText: string): {
  weekday: string;
  dateText: string;
  full: string;
} {
  const raw = (isoOrText || "").trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return { weekday: "", dateText: raw, full: raw };
  }
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(d.getTime())) {
    return { weekday: "", dateText: raw, full: raw };
  }
  const weekday = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
  }).format(d);
  const dateText = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
  return {
    weekday,
    dateText,
    full: `${weekday}, ${dateText}`,
  };
}

export function toRomanMonth(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const monthIdx = match ? Number(match[2]) : new Date().getMonth() + 1;
  const romans = [
    "I",
    "II",
    "III",
    "IV",
    "V",
    "VI",
    "VII",
    "VIII",
    "IX",
    "X",
    "XI",
    "XII",
  ];
  return romans[Math.max(1, Math.min(12, monthIdx)) - 1] ?? "XII";
}
