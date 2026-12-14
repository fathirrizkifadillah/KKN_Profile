"use client";

import ExcelJS from "exceljs";
import {
  type DocxDeliveryInput,
  type DocxDeliveryResult,
  loadKopLogos,
  resolveDeliveryOptions,
  triggerBlobDownload,
  uploadBase64ToDrive,
} from "@/lib/docx-shared";
import {
  buildMatriksDraft,
  buildRencanaDraft,
  type MatriksDraft,
  type MatriksRowDraft,
  type RencanaDraft,
  type RencanaRowDraft,
  resolveMatriksDraft,
  resolveRencanaDraft,
} from "@/lib/lppm-drafts";
import { uint8ToBase64 } from "@/lib/pdf-shared";
import type {
  WordCanvasDocument,
  WordDocBlock,
  WordParagraphBlock,
  WordTableCellSpec,
} from "@/lib/word-canvas-doc";
import type { ProgramKerja, SiteSettings } from "@/types/kkn";

const EXCEL_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const FONT_NAME = "Times New Roman";
const HEADER_FILL_HEX = "D9E2F3";
const TIER_FILL_HEX = "EBF1FA";
const GREEN_FILL_HEX = "00B050";

export type ExcelCellBorderStyle = "thin" | "medium" | "double";

export interface ExcelCellBorders {
  top?: ExcelCellBorderStyle;
  bottom?: ExcelCellBorderStyle;
  left?: ExcelCellBorderStyle;
  right?: ExcelCellBorderStyle;
}

export interface ExcelPreviewCell {
  col: number; // 1-indexed
  value: string;
  colSpan?: number;
  rowSpan?: number;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontColorHex?: string;
  fillHex?: string;
  align?: "left" | "center" | "right";
  valign?: "top" | "middle" | "bottom";
  wrapText?: boolean;
  borders?: ExcelCellBorders;
  rowKind?: "kop" | "heading" | "meta" | "table-header" | "tier" | "data" | "signature" | "note";
}

export interface ExcelPreviewRow {
  rowNum: number; // 1-indexed
  heightPt: number;
  cells: ExcelPreviewCell[];
}

export interface ExcelSheetLogoPlacement {
  /** 0-indexed fractional column coordinate for ExcelJS tl anchor */
  leftAnchorCol0: number;
  /** 0-indexed fractional column coordinate for ExcelJS tl anchor */
  rightAnchorCol0: number;
  /** Horizontal center fraction (0..1) relative to sheet width for HTML preview */
  leftCenterPct: number;
  rightCenterPct: number;
  logoPx: number;
  kopBottomRow: number;
}

export interface ExcelSheetPreviewData {
  filename: string;
  sheetName: string;
  orientation: "landscape" | "portrait";
  colWidthsCh: number[];
  totalCols: number;
  rows: ExcelPreviewRow[];
  logos: ExcelSheetLogoPlacement;
}

interface KopLogoBytes {
  logoUnsil?: Uint8Array | null;
  logoKkn?: Uint8Array | null;
}

const THIN_BOX: ExcelCellBorders = {
  top: "thin",
  bottom: "thin",
  left: "thin",
  right: "thin",
};

function isWordCanvasDoc(value: unknown): value is WordCanvasDocument {
  return (
    typeof value === "object" &&
    value !== null &&
    "blocks" in value &&
    Array.isArray((value as WordCanvasDocument).blocks)
  );
}

function sanitizeSheetName(raw: string): string {
  const cleaned = raw.replace(/[\\/?*[\]:]/g, " ").trim();
  return (cleaned || "Sheet1").slice(0, 31);
}

function estimateWrappedLines(
  text: string,
  colWidthCh: number,
  fontPt = 11
): number {
  if (!text) return 1;
  const usableChars = Math.max(
    4,
    Math.floor(colWidthCh * 0.88 * (11 / Math.max(8, fontPt)))
  );
  return text.split(/\r?\n/).reduce((sum, rawLine) => {
    const words = rawLine.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return sum + 1;
    let lines = 1;
    let len = 0;
    for (const w of words) {
      if (len === 0) {
        len = w.length;
        if (w.length > usableChars) {
          lines += Math.floor((w.length - 1) / usableChars);
          len = w.length % usableChars || usableChars;
        }
      } else if (len + 1 + w.length <= usableChars) {
        len += 1 + w.length;
      } else {
        lines += 1;
        len = w.length;
      }
    }
    return sum + lines;
  }, 0);
}

function extractParaText(p: WordParagraphBlock): string {
  return p.runs.map((r) => r.text).join("");
}

function extractCellText(cell: WordTableCellSpec | undefined): string {
  if (!cell) return "";
  return cell.paragraphs.map(extractParaText).join(" ").trim();
}

function extractCellMultilineText(cell: WordTableCellSpec | undefined): string {
  if (!cell) return "";
  return cell.paragraphs
    .map(extractParaText)
    .map((line) => line.replace(/\s+$/g, ""))
    .filter((line, idx, arr) => line !== "" || arr.length > 1)
    .join("\n")
    .trim();
}

function parseMetaTablePairs(
  metaTable: Extract<WordDocBlock, { kind: "table" }> | undefined
): Map<string, string> {
  const metaMap = new Map<string, string>();
  if (!metaTable) return metaMap;
  for (const row of metaTable.rows) {
    if (row.length < 2) continue;
    const label = extractCellText(row[0])
      .replace(/[:\s]+$/g, "")
      .toUpperCase();
    const rawVal =
      row.length >= 3
        ? extractCellText(row[2])
        : extractCellText(row[1]).replace(/^:\s*/, "");
    if (label) metaMap.set(label, rawVal);
  }
  return metaMap;
}

function extractSignatureFromCanvas(
  blocks: WordDocBlock[],
  mainTableIdx: number,
  defaults: {
    mengetahuiLabel: string;
    leftRole: string;
    leftName: string;
    rightRole: string;
    rightName: string;
    signatureTopGapPt: number;
    signatureInnerGapPt: number;
  }
) {
  const sigTable = blocks.find(
    (b): b is Extract<WordDocBlock, { kind: "table" }> =>
      b.kind === "table" && b.variant === "signature"
  );
  const sigIdx = sigTable ? blocks.indexOf(sigTable) : -1;

  let mengetahuiLabel = defaults.mengetahuiLabel;
  let leftRole = defaults.leftRole;
  let leftName = defaults.leftName;
  let rightRole = defaults.rightRole;
  let rightName = defaults.rightName;
  let signatureInnerGapPt = defaults.signatureInnerGapPt;
  let signatureTopGapPt = defaults.signatureTopGapPt;

  if (mainTableIdx >= 0 && sigIdx > mainTableIdx) {
    let topGapCount = 0;
    for (let i = mainTableIdx + 1; i < sigIdx; i++) {
      const blk = blocks[i];
      if (blk.kind === "paragraph" && !extractParaText(blk).trim()) {
        topGapCount += 1;
      }
    }
    if (topGapCount > 0) signatureTopGapPt = topGapCount * 14;
  }

  if (sigTable && sigTable.rows[0]?.length >= 2) {
    const leftParas = sigTable.rows[0][0].paragraphs;
    const leftLines = leftParas
      .map(extractParaText)
      .map((s) => s.trim())
      .filter(Boolean);
    if (leftLines.length >= 3) {
      mengetahuiLabel = leftLines[0];
      leftRole = leftLines[1];
      leftName = leftLines[leftLines.length - 1];
    } else if (leftLines.length === 2) {
      leftRole = leftLines[0];
      leftName = leftLines[1];
    }

    const rightParas = sigTable.rows[0][1].paragraphs;
    const rightLines = rightParas
      .map(extractParaText)
      .map((s) => s.trim())
      .filter(Boolean);
    if (rightLines.length >= 2) {
      rightRole = rightLines[0];
      rightName = rightLines[rightLines.length - 1];
    }

    const lastTextIdx = leftParas.length - 1;
    let roleIdx = -1;
    for (let i = 0; i < lastTextIdx; i++) {
      if (extractParaText(leftParas[i]).trim() === leftRole) {
        roleIdx = i;
      }
    }
    if (roleIdx >= 0 && lastTextIdx > roleIdx + 1) {
      let blankInner = 0;
      for (let i = roleIdx + 1; i < lastTextIdx; i++) {
        if (!extractParaText(leftParas[i]).trim()) blankInner += 1;
      }
      if (blankInner > 0) signatureInnerGapPt = blankInner * 16;
    }
  }

  return {
    sigIdx,
    mengetahuiLabel,
    leftRole,
    leftName,
    rightRole,
    rightName,
    signatureTopGapPt,
    signatureInnerGapPt,
  };
}

/** Extract MatriksDraft back out of a manually edited WordCanvasDocument. */
export function extractMatriksDraftFromWordDoc(
  settings: SiteSettings,
  canvasDoc: WordCanvasDocument
): MatriksDraft {
  const base = buildMatriksDraft(settings, []);
  const blocks = canvasDoc.blocks;

  const headingPara = blocks.find(
    (b): b is WordParagraphBlock =>
      b.kind === "paragraph" && extractParaText(b).trim().length > 0
  );
  const heading = headingPara
    ? extractParaText(headingPara).trim()
    : base.heading;

  const metaTable = blocks.find(
    (b): b is Extract<WordDocBlock, { kind: "table" }> =>
      b.kind === "table" && b.variant === "meta"
  );
  const metaMap = parseMetaTablePairs(metaTable);

  const matrixTable = blocks.find(
    (b): b is Extract<WordDocBlock, { kind: "table" }> =>
      b.kind === "table" && b.variant === "matrix"
  );

  let dayNumbers = base.dayNumbers;
  const parsedTiers: MatriksDraft["tiers"] = [];

  if (matrixTable && matrixTable.rows.length >= 2) {
    const headerRow2 = matrixTable.rows[1];
    const extractedDays = headerRow2
      .map((cell, idx) => {
        const parsed = Number.parseInt(extractCellText(cell), 10);
        return Number.isFinite(parsed) ? parsed : idx + 1;
      })
      .filter((n) => n > 0);
    if (extractedDays.length > 0) {
      dayNumbers = extractedDays;
    }

    let currentTier: { tier: string; rows: MatriksRowDraft[] } | null = null;
    for (let r = 2; r < matrixTable.rows.length; r++) {
      const rowCells = matrixTable.rows[r];
      if (
        rowCells.length === 1 ||
        (rowCells[0]?.colSpan ?? 1) >= dayNumbers.length + 2
      ) {
        currentTier = {
          tier: extractCellText(rowCells[0]) || `PROGRAM ${parsedTiers.length + 1}`,
          rows: [],
        };
        parsedTiers.push(currentTier);
        continue;
      }

      if (!currentTier) {
        currentTier = {
          tier: base.tiers[0]?.tier ?? "Program Utama (50%)",
          rows: [],
        };
        parsedTiers.push(currentTier);
      }

      const no = extractCellText(rowCells[0]);
      const title = extractCellText(rowCells[1]);
      const days: number[] = [];
      for (let dIdx = 0; dIdx < dayNumbers.length; dIdx++) {
        const dayCell = rowCells[2 + dIdx];
        if (!dayCell) continue;
        const isGreen =
          dayCell.matrixActive === true ||
          dayCell.shadeHex?.toUpperCase() === GREEN_FILL_HEX ||
          extractCellText(dayCell).length > 0;
        if (isGreen) {
          days.push(dayNumbers[dIdx]);
        }
      }
      const statusCell = rowCells[2 + dayNumbers.length];
      const status = extractCellText(statusCell);
      currentTier.rows.push({ no, title, days, status });
    }
  }

  const matrixIdx = matrixTable ? blocks.indexOf(matrixTable) : -1;
  const sig = extractSignatureFromCanvas(blocks, matrixIdx, {
    mengetahuiLabel: base.mengetahuiLabel,
    leftRole: base.leftRole,
    leftName: base.leftName,
    rightRole: base.rightRole,
    rightName: base.rightName,
    signatureTopGapPt: base.signatureTopGapPt,
    signatureInnerGapPt: base.signatureInnerGapPt,
  });

  const trailingNotes: string[] = [];
  if (sig.sigIdx >= 0) {
    for (let i = sig.sigIdx + 1; i < blocks.length; i++) {
      const blk = blocks[i];
      if (blk.kind === "paragraph") {
        const text = extractParaText(blk).trim();
        if (text) trailingNotes.push(text);
      }
    }
  }

  return {
    filenameBase: canvasDoc.filenameBase || base.filenameBase,
    heading,
    kelompok: metaMap.get("KELOMPOK") ?? base.kelompok,
    desa: metaMap.get("DESA") ?? base.desa,
    kecamatan: metaMap.get("KECAMATAN") ?? base.kecamatan,
    kabupaten: metaMap.get("KABUPATEN/KOTA") ?? base.kabupaten,
    tema: metaMap.get("TEMA") ?? base.tema,
    bulan: metaMap.get("BULAN") ?? base.bulan,
    dayNumbers,
    tiers: parsedTiers.length > 0 ? parsedTiers : base.tiers,
    mengetahuiLabel: sig.mengetahuiLabel,
    leftRole: sig.leftRole,
    leftName: sig.leftName,
    rightRole: sig.rightRole,
    rightName: sig.rightName,
    noteText: trailingNotes.join("\n"),
    signatureTopGapPt: sig.signatureTopGapPt,
    signatureInnerGapPt: sig.signatureInnerGapPt,
  };
}

/** Extract RencanaDraft back out of a manually edited WordCanvasDocument. */
export function extractRencanaDraftFromWordDoc(
  settings: SiteSettings,
  canvasDoc: WordCanvasDocument
): RencanaDraft {
  const base = buildRencanaDraft(settings, []);
  const blocks = canvasDoc.blocks;

  const headingPara = blocks.find(
    (b): b is WordParagraphBlock =>
      b.kind === "paragraph" && extractParaText(b).trim().length > 0
  );
  const heading = headingPara
    ? extractParaText(headingPara).trim()
    : base.heading;

  const metaTable = blocks.find(
    (b): b is Extract<WordDocBlock, { kind: "table" }> =>
      b.kind === "table" && b.variant === "meta"
  );
  const metaMap = parseMetaTablePairs(metaTable);

  const planTable = blocks.find(
    (b): b is Extract<WordDocBlock, { kind: "table" }> =>
      b.kind === "table" && b.variant === "grid"
  );

  const parsedTiers: RencanaDraft["tiers"] = [];
  if (planTable && planTable.rows.length >= 2) {
    let currentTier: { tier: string; rows: RencanaRowDraft[] } | null = null;
    for (let r = 1; r < planTable.rows.length; r++) {
      const rowCells = planTable.rows[r];
      if (rowCells.length === 1 || (rowCells[0]?.colSpan ?? 1) >= 5) {
        currentTier = {
          tier: extractCellText(rowCells[0]) || `PROGRAM ${parsedTiers.length + 1}`,
          rows: [],
        };
        parsedTiers.push(currentTier);
        continue;
      }

      if (!currentTier) {
        currentTier = {
          tier: base.tiers[0]?.tier ?? "Program Utama (50%)",
          rows: [],
        };
        parsedTiers.push(currentTier);
      }

      currentTier.rows.push({
        no: extractCellText(rowCells[0]),
        title: extractCellMultilineText(rowCells[1]),
        initiator: extractCellMultilineText(rowCells[2]),
        audience: extractCellMultilineText(rowCells[3]),
        location: extractCellMultilineText(rowCells[4]),
        budget: extractCellMultilineText(rowCells[5]),
        budgetSource: extractCellMultilineText(rowCells[6]),
        duration: extractCellMultilineText(rowCells[7]),
        notes: extractCellMultilineText(rowCells[8]),
      });
    }
  }

  const planIdx = planTable ? blocks.indexOf(planTable) : -1;
  const sig = extractSignatureFromCanvas(blocks, planIdx, {
    mengetahuiLabel: base.mengetahuiLabel,
    leftRole: base.leftRole,
    leftName: base.leftName,
    rightRole: base.rightRole,
    rightName: base.rightName,
    signatureTopGapPt: base.signatureTopGapPt,
    signatureInnerGapPt: base.signatureInnerGapPt,
  });

  return {
    filenameBase: canvasDoc.filenameBase || base.filenameBase,
    heading,
    kelompok: metaMap.get("KELOMPOK") ?? base.kelompok,
    desa: metaMap.get("DESA") ?? base.desa,
    kecamatan: metaMap.get("KECAMATAN") ?? base.kecamatan,
    kabupaten: metaMap.get("KABUPATEN/KOTA") ?? base.kabupaten,
    tema: metaMap.get("TEMA") ?? base.tema,
    tiers: parsedTiers.length > 0 ? parsedTiers : base.tiers,
    mengetahuiLabel: sig.mengetahuiLabel,
    leftRole: sig.leftRole,
    leftName: sig.leftName,
    rightRole: sig.rightRole,
    rightName: sig.rightName,
    signatureTopGapPt: sig.signatureTopGapPt,
    signatureInnerGapPt: sig.signatureInnerGapPt,
  };
}

function appendKopHeaderRows(
  rows: ExcelPreviewRow[],
  settings: SiteSettings,
  textStartCol: number,
  textEndCol: number,
  totalCols: number
): number {
  const email = settings.email || "kknunsildesamuncang@gmail.com";
  const textSpan = Math.max(1, textEndCol - textStartCol + 1);
  const kopLines: Array<{
    value: string;
    fontSize: number;
    bold: boolean;
    heightPt: number;
    underline?: boolean;
    colorHex?: string;
  }> = [
    {
      value: "KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI",
      fontSize: 12,
      bold: true,
      heightPt: 17,
    },
    {
      value: "UNIVERSITAS SILIWANGI",
      fontSize: 13,
      bold: true,
      heightPt: 18,
    },
    {
      value: "KKN 111 MUNCANG",
      fontSize: 12,
      bold: true,
      heightPt: 16,
    },
    {
      value: "RT 05 RW 11 Kp. Ciroyom Dusun Ciroyom Desa Muncang",
      fontSize: 10,
      bold: false,
      heightPt: 14,
    },
    {
      value: "Kecamatan Sodonghilir Kabupaten Tasikmalaya",
      fontSize: 10,
      bold: false,
      heightPt: 14,
    },
    {
      value: `Email : ${email}`,
      fontSize: 10,
      bold: false,
      heightPt: 14,
      underline: true,
      colorHex: "0563C1",
    },
  ];

  kopLines.forEach((line, idx) => {
    rows.push({
      rowNum: idx + 1,
      heightPt: line.heightPt,
      cells: [
        {
          col: textStartCol,
          colSpan: textSpan,
          value: line.value,
          fontSize: line.fontSize,
          bold: line.bold,
          underline: line.underline,
          fontColorHex: line.colorHex,
          align: "center",
          valign: "middle",
          rowKind: "kop",
        },
      ],
    });
  });

  const kopBottomRow = 7;
  const separatorCells: ExcelPreviewCell[] = [];
  for (let c = 1; c <= totalCols; c++) {
    separatorCells.push({
      col: c,
      value: "",
      borders: { bottom: "double" },
      rowKind: "kop",
    });
  }
  rows.push({
    rowNum: kopBottomRow,
    heightPt: 6,
    cells: separatorCells,
  });

  return kopBottomRow;
}

function appendLandscapeSignatureRows(
  rows: ExcelPreviewRow[],
  startRowNum: number,
  params: {
    mengetahuiLabel: string;
    leftRole: string;
    leftName: string;
    rightRole: string;
    rightName: string;
    signatureTopGapPt: number;
    signatureInnerGapPt: number;
    leftStartCol: number;
    leftEndCol: number;
    rightStartCol: number;
    rightEndCol: number;
  }
): number {
  let rowNum = startRowNum;
  const topGapRows = Math.max(1, Math.round(params.signatureTopGapPt / 16));
  for (let i = 0; i < topGapRows; i++) {
    rows.push({ rowNum: rowNum++, heightPt: 14, cells: [] });
  }

  const leftSpan = params.leftEndCol - params.leftStartCol + 1;
  const rightSpan = params.rightEndCol - params.rightStartCol + 1;

  rows.push({
    rowNum: rowNum++,
    heightPt: 18,
    cells: [
      {
        col: params.leftStartCol,
        colSpan: leftSpan,
        value: params.mengetahuiLabel || "Mengetahui,",
        fontSize: 12,
        align: "center",
        valign: "middle",
        rowKind: "signature",
      },
    ],
  });

  rows.push({
    rowNum: rowNum++,
    heightPt: 18,
    cells: [
      {
        col: params.leftStartCol,
        colSpan: leftSpan,
        value: params.leftRole || "Dosen Pembimbing,",
        fontSize: 12,
        align: "center",
        valign: "middle",
        rowKind: "signature",
      },
      {
        col: params.rightStartCol,
        colSpan: rightSpan,
        value: params.rightRole || "Ketua Kelompok,",
        fontSize: 12,
        align: "center",
        valign: "middle",
        rowKind: "signature",
      },
    ],
  });

  const innerGapRows = Math.max(2, Math.round(params.signatureInnerGapPt / 16));
  for (let i = 0; i < innerGapRows; i++) {
    rows.push({ rowNum: rowNum++, heightPt: 15, cells: [] });
  }

  rows.push({
    rowNum: rowNum++,
    heightPt: 19,
    cells: [
      {
        col: params.leftStartCol,
        colSpan: leftSpan,
        value: params.leftName,
        fontSize: 12,
        bold: true,
        align: "center",
        valign: "middle",
        rowKind: "signature",
      },
      {
        col: params.rightStartCol,
        colSpan: rightSpan,
        value: params.rightName,
        fontSize: 12,
        bold: true,
        align: "center",
        valign: "middle",
        rowKind: "signature",
      },
    ],
  });

  return rowNum;
}

function sumCh(widths: number[], startIdx0: number, endIdx0Exclusive: number): number {
  let total = 0;
  for (let i = Math.max(0, startIdx0); i < Math.min(widths.length, endIdx0Exclusive); i++) {
    total += widths[i];
  }
  return total;
}

function buildMatriksSpreadsheetSpec(
  settings: SiteSettings,
  input: ProgramKerja[] | MatriksDraft | WordCanvasDocument
): ExcelSheetPreviewData {
  const draft = isWordCanvasDoc(input)
    ? extractMatriksDraftFromWordDoc(settings, input)
    : resolveMatriksDraft(settings, input);

  const dayNumbers = draft.dayNumbers.length > 0 ? draft.dayNumbers : [1];
  const totalDays = dayNumbers.length;
  const totalCols = totalDays + 3; // No | Kegiatan | Hari 1..N | Ket.
  const ketCol = totalCols;

  const colWidthsCh = [
    4.6,
    34,
    ...Array.from({ length: totalDays }, () => 3.35),
    16.5,
  ];
  const totalCh = sumCh(colWidthsCh, 0, totalCols);

  const textStartCol = totalCols >= 10 ? 3 : 2;
  const textEndCol = totalCols >= 10 ? Math.max(textStartCol, totalCols - 3) : Math.max(textStartCol, totalCols - 1);

  const rows: ExcelPreviewRow[] = [];
  const kopBottomRow = appendKopHeaderRows(
    rows,
    settings,
    textStartCol,
    textEndCol,
    totalCols
  );

  let rowNum = kopBottomRow + 1;
  rows.push({ rowNum: rowNum++, heightPt: 8, cells: [] });

  rows.push({
    rowNum: rowNum++,
    heightPt: 22,
    cells: [
      {
        col: 1,
        colSpan: totalCols,
        value: draft.heading || "MATRIKS PROGRAM (TIME SCHEDULE)",
        fontSize: 13,
        bold: true,
        align: "center",
        valign: "middle",
        rowKind: "heading",
      },
    ],
  });
  rows.push({ rowNum: rowNum++, heightPt: 6, cells: [] });

  const metaPairs: Array<[string, string]> = [
    ["KELOMPOK", draft.kelompok],
    ["DESA", draft.desa],
    ["KECAMATAN", draft.kecamatan],
    ["KABUPATEN/KOTA", draft.kabupaten],
    ["TEMA", draft.tema],
    ["BULAN", draft.bulan],
  ];
  for (const [label, value] of metaPairs) {
    rows.push({
      rowNum: rowNum++,
      heightPt: 17,
      cells: [
        {
          col: 1,
          colSpan: 2,
          value: label,
          fontSize: 11,
          bold: true,
          align: "left",
          valign: "middle",
          rowKind: "meta",
        },
        {
          col: 3,
          value: ":",
          fontSize: 11,
          bold: true,
          align: "center",
          valign: "middle",
          rowKind: "meta",
        },
        {
          col: 4,
          colSpan: Math.max(1, totalCols - 3),
          value,
          fontSize: 11,
          align: "left",
          valign: "middle",
          wrapText: true,
          rowKind: "meta",
        },
      ],
    });
  }
  rows.push({ rowNum: rowNum++, heightPt: 8, cells: [] });

  // Table header rows (2-row merged header matching formal LPPM matrix)
  const headerRow1Num = rowNum++;
  const headerRow2Num = rowNum++;
  rows.push({
    rowNum: headerRow1Num,
    heightPt: 20,
    cells: [
      {
        col: 1,
        rowSpan: 2,
        value: "No",
        fontSize: 11,
        bold: true,
        fillHex: HEADER_FILL_HEX,
        align: "center",
        valign: "middle",
        borders: THIN_BOX,
        rowKind: "table-header",
      },
      {
        col: 2,
        rowSpan: 2,
        value: "Kegiatan",
        fontSize: 11,
        bold: true,
        fillHex: HEADER_FILL_HEX,
        align: "center",
        valign: "middle",
        borders: THIN_BOX,
        rowKind: "table-header",
      },
      {
        col: 3,
        colSpan: totalDays,
        value: "Hari ke-",
        fontSize: 11,
        bold: true,
        fillHex: HEADER_FILL_HEX,
        align: "center",
        valign: "middle",
        borders: THIN_BOX,
        rowKind: "table-header",
      },
      {
        col: ketCol,
        rowSpan: 2,
        value: "Ket.",
        fontSize: 11,
        bold: true,
        fillHex: HEADER_FILL_HEX,
        align: "center",
        valign: "middle",
        borders: THIN_BOX,
        rowKind: "table-header",
      },
    ],
  });

  rows.push({
    rowNum: headerRow2Num,
    heightPt: 20,
    cells: dayNumbers.map((dayNum, idx) => ({
      col: 3 + idx,
      value: String(dayNum),
      fontSize: 10,
      bold: true,
      fillHex: HEADER_FILL_HEX,
      align: "center",
      valign: "middle",
      borders: THIN_BOX,
      rowKind: "table-header",
    })),
  });

  for (const group of draft.tiers) {
    rows.push({
      rowNum: rowNum++,
      heightPt: 20,
      cells: [
        {
          col: 1,
          colSpan: totalCols,
          value: group.tier,
          fontSize: 11,
          bold: true,
          fillHex: TIER_FILL_HEX,
          align: "left",
          valign: "middle",
          wrapText: true,
          borders: THIN_BOX,
          rowKind: "tier",
        },
      ],
    });

    const rowsToRender =
      group.rows.length > 0
        ? group.rows
        : [{ no: "1", title: "", days: [], status: "" }];

    rowsToRender.forEach((rowItem, idx) => {
      const daySet = new Set(rowItem.days);
      const maxLines = Math.max(
        1,
        estimateWrappedLines(rowItem.title || "", colWidthsCh[1], 11),
        estimateWrappedLines(rowItem.status || "", colWidthsCh[totalCols - 1], 11)
      );
      const cells: ExcelPreviewCell[] = [
        {
          col: 1,
          value: rowItem.no || String(idx + 1),
          fontSize: 11,
          align: "center",
          valign: "middle",
          borders: THIN_BOX,
          rowKind: "data",
        },
        {
          col: 2,
          value: rowItem.title || "",
          fontSize: 11,
          align: "left",
          valign: "middle",
          wrapText: true,
          borders: THIN_BOX,
          rowKind: "data",
        },
        ...dayNumbers.map((dayNum, dIdx): ExcelPreviewCell => {
          const active = daySet.has(dayNum);
          return {
            col: 3 + dIdx,
            value: "",
            fillHex: active ? GREEN_FILL_HEX : undefined,
            align: "center",
            valign: "middle",
            borders: THIN_BOX,
            rowKind: "data",
          };
        }),
        {
          col: ketCol,
          value: rowItem.status || "",
          fontSize: 11,
          align: "center",
          valign: "middle",
          wrapText: true,
          borders: THIN_BOX,
          rowKind: "data",
        },
      ];
      rows.push({
        rowNum: rowNum++,
        heightPt: Math.max(20, maxLines * 15 + 7),
        cells,
      });
    });
  }

  rowNum = appendLandscapeSignatureRows(rows, rowNum, {
    mengetahuiLabel: draft.mengetahuiLabel,
    leftRole: draft.leftRole,
    leftName: draft.leftName,
    rightRole: draft.rightRole,
    rightName: draft.rightName,
    signatureTopGapPt: draft.signatureTopGapPt,
    signatureInnerGapPt: draft.signatureInnerGapPt,
    leftStartCol: 2,
    leftEndCol: Math.max(3, Math.floor(totalCols * 0.42)),
    rightStartCol: Math.max(4, totalCols - Math.floor(totalCols * 0.36)),
    rightEndCol: totalCols,
  });

  if (draft.noteText.trim()) {
    rows.push({ rowNum: rowNum++, heightPt: 10, cells: [] });
    rows.push({
      rowNum: rowNum++,
      heightPt: 20,
      cells: [
        {
          col: 1,
          colSpan: totalCols,
          value: draft.noteText.trim(),
          fontSize: 10,
          italic: true,
          align: "left",
          valign: "top",
          wrapText: true,
          rowKind: "note",
        },
      ],
    });
  }

  const leftAnchorCol0 = totalCols >= 10 ? 1.52 : 0.15;
  const rightAnchorCol0 =
    totalCols >= 10 ? totalCols - 2.65 : Math.max(1, totalCols - 0.9);
  const leftCenterCh =
    totalCols >= 10 ? colWidthsCh[0] + colWidthsCh[1] * 0.68 : colWidthsCh[0] * 0.5;
  const rightCenterCh =
    totalCols >= 10
      ? totalCh - sumCh(colWidthsCh, totalCols - 2, totalCols) * 0.72
      : totalCh - colWidthsCh[totalCols - 1] * 0.5;

  const baseName = (draft.filenameBase || "MATRIKS PROGRAM KKN 111").replace(
    /\.xlsx$/i,
    ""
  );

  return {
    filename: `${baseName}.xlsx`,
    sheetName: sanitizeSheetName("Matriks Program KKN 111"),
    orientation: "landscape",
    colWidthsCh,
    totalCols,
    rows,
    logos: {
      leftAnchorCol0,
      rightAnchorCol0,
      leftCenterPct: (leftCenterCh / totalCh) * 100,
      rightCenterPct: (rightCenterCh / totalCh) * 100,
      logoPx: 58,
      kopBottomRow,
    },
  };
}

function buildRencanaSpreadsheetSpec(
  settings: SiteSettings,
  input: ProgramKerja[] | RencanaDraft | WordCanvasDocument
): ExcelSheetPreviewData {
  const draft = isWordCanvasDoc(input)
    ? extractRencanaDraftFromWordDoc(settings, input)
    : resolveRencanaDraft(settings, input);

  // Columns A..I matching exact PDF/DOCX 9-column LPPM plan proportions
  // Left Kop Zone (A..B = 29.5 ch) mirrors Right Kop Zone (I = 29.0 ch) around Center (C..H = 105 ch)
  const colWidthsCh = [5.5, 24, 20, 23, 20, 13, 13, 16, 29];
  const totalCols = colWidthsCh.length; // 9
  const totalCh = sumCh(colWidthsCh, 0, totalCols); // 163.5 ch

  const rows: ExcelPreviewRow[] = [];
  const kopBottomRow = appendKopHeaderRows(rows, settings, 3, 8, totalCols);

  let rowNum = kopBottomRow + 1;
  rows.push({ rowNum: rowNum++, heightPt: 8, cells: [] });

  rows.push({
    rowNum: rowNum++,
    heightPt: 22,
    cells: [
      {
        col: 1,
        colSpan: totalCols,
        value: draft.heading || "RENCANA PROGRAM KKN",
        fontSize: 13,
        bold: true,
        align: "center",
        valign: "middle",
        rowKind: "heading",
      },
    ],
  });
  rows.push({ rowNum: rowNum++, heightPt: 6, cells: [] });

  const metaPairs: Array<[string, string]> = [
    ["KELOMPOK", draft.kelompok],
    ["DESA", draft.desa],
    ["KECAMATAN", draft.kecamatan],
    ["KABUPATEN/KOTA", draft.kabupaten],
    ["TEMA", draft.tema],
  ];
  for (const [label, value] of metaPairs) {
    rows.push({
      rowNum: rowNum++,
      heightPt: 17,
      cells: [
        {
          col: 1,
          colSpan: 2,
          value: label,
          fontSize: 11,
          bold: true,
          align: "left",
          valign: "middle",
          rowKind: "meta",
        },
        {
          col: 3,
          colSpan: totalCols - 2,
          value: `:  ${value}`,
          fontSize: 11,
          align: "left",
          valign: "middle",
          wrapText: true,
          rowKind: "meta",
        },
      ],
    });
  }
  rows.push({ rowNum: rowNum++, heightPt: 8, cells: [] });

  const headers = [
    "No",
    "Jenis Kegiatan",
    "Pencetus Ide / Inisiator",
    "Peserta Kegiatan",
    "Tempat Kegiatan",
    "Biaya Kegiatan",
    "Sumber Biaya",
    "Lama Kegiatan",
    "Keterangan",
  ];
  rows.push({
    rowNum: rowNum++,
    heightPt: 28,
    cells: headers.map((header, idx) => ({
      col: idx + 1,
      value: header,
      fontSize: 11,
      bold: true,
      fillHex: HEADER_FILL_HEX,
      align: "center",
      valign: "middle",
      wrapText: true,
      borders: THIN_BOX,
      rowKind: "table-header",
    })),
  });

  for (const group of draft.tiers) {
    rows.push({
      rowNum: rowNum++,
      heightPt: 21,
      cells: [
        {
          col: 1,
          colSpan: totalCols,
          value: group.tier,
          fontSize: 11,
          bold: true,
          fillHex: TIER_FILL_HEX,
          align: "left",
          valign: "middle",
          wrapText: true,
          borders: THIN_BOX,
          rowKind: "tier",
        },
      ],
    });

    const rowsToRender: RencanaRowDraft[] =
      group.rows.length > 0
        ? group.rows
        : [
            {
              no: "1",
              title: "",
              initiator: "",
              audience: "",
              location: "",
              budget: "",
              budgetSource: "",
              duration: "",
              notes: "",
            },
          ];

    rowsToRender.forEach((item, idx) => {
      const colDefs: Array<{
        value: string;
        align: "left" | "center";
      }> = [
        { value: item.no || String(idx + 1), align: "center" },
        { value: item.title || "", align: "left" },
        { value: item.initiator || "", align: "left" },
        { value: item.audience || "", align: "left" },
        { value: item.location || "", align: "left" },
        { value: item.budget || "-", align: "center" },
        { value: item.budgetSource || "-", align: "center" },
        { value: item.duration || "", align: "left" },
        { value: item.notes || "", align: "left" },
      ];

      const maxLines = Math.max(
        1,
        ...colDefs.map((cd, cIdx) =>
          estimateWrappedLines(cd.value, colWidthsCh[cIdx], 11)
        )
      );

      rows.push({
        rowNum: rowNum++,
        heightPt: Math.max(22, maxLines * 15 + 8),
        cells: colDefs.map((cd, cIdx) => ({
          col: cIdx + 1,
          value: cd.value,
          fontSize: 11,
          align: cd.align,
          valign: "middle",
          wrapText: true,
          borders: THIN_BOX,
          rowKind: "data",
        })),
      });
    });
  }

  rowNum = appendLandscapeSignatureRows(rows, rowNum, {
    mengetahuiLabel: draft.mengetahuiLabel,
    leftRole: draft.leftRole,
    leftName: draft.leftName,
    rightRole: draft.rightRole,
    rightName: draft.rightName,
    signatureTopGapPt: draft.signatureTopGapPt,
    signatureInnerGapPt: draft.signatureInnerGapPt,
    leftStartCol: 2,
    leftEndCol: 4,
    rightStartCol: 7,
    rightEndCol: 9,
  });

  const leftCenterCh = (colWidthsCh[0] + colWidthsCh[1]) * 0.65;
  const rightCenterCh = totalCh - colWidthsCh[8] * 0.62;
  const baseName = (draft.filenameBase || "RENCANA PROGRAM KKN").replace(
    /\.xlsx$/i,
    ""
  );

  return {
    filename: `${baseName}.xlsx`,
    sheetName: sanitizeSheetName("Rencana Program KKN"),
    orientation: "landscape",
    colWidthsCh,
    totalCols,
    rows,
    logos: {
      leftAnchorCol0: 1.38,
      rightAnchorCol0: 8.15,
      leftCenterPct: (leftCenterCh / totalCh) * 100,
      rightCenterPct: (rightCenterCh / totalCh) * 100,
      logoPx: 60,
      kopBottomRow,
    },
  };
}

/** Synchronously builds structured Excel preview data for Matriks Program KKN 111. */
export function buildMatriksExcelPreview(
  settings: SiteSettings,
  input: ProgramKerja[] | MatriksDraft | WordCanvasDocument
): ExcelSheetPreviewData {
  return buildMatriksSpreadsheetSpec(settings, input);
}

/** Synchronously builds structured Excel preview data for Rencana Program KKN 111. */
export function buildRencanaExcelPreview(
  settings: SiteSettings,
  input: ProgramKerja[] | RencanaDraft | WordCanvasDocument
): ExcelSheetPreviewData {
  return buildRencanaSpreadsheetSpec(settings, input);
}

function toExcelBorderEdge(style?: ExcelCellBorderStyle) {
  if (!style) return undefined;
  return {
    style,
    color: { argb: "FF000000" },
  };
}

async function renderWorkbookBufferFromSpec(
  spec: ExcelSheetPreviewData,
  kopLogos: KopLogoBytes
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "KKN 111 Universitas Siliwangi — Desa Muncang";
  wb.created = new Date();

  const ws = wb.addWorksheet(spec.sheetName, {
    pageSetup: {
      orientation: spec.orientation,
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: {
        left: 0.35,
        right: 0.35,
        top: 0.35,
        bottom: 0.35,
        header: 0.2,
        footer: 0.2,
      },
    },
  });

  ws.views = [{ showGridLines: true }];

  spec.colWidthsCh.forEach((widthCh, idx) => {
    ws.getColumn(idx + 1).width = widthCh;
  });

  for (const rowSpec of spec.rows) {
    const excelRow = ws.getRow(rowSpec.rowNum);
    excelRow.height = rowSpec.heightPt;

    for (const cellSpec of rowSpec.cells) {
      const colSpan = Math.max(1, cellSpec.colSpan ?? 1);
      const rowSpan = Math.max(1, cellSpec.rowSpan ?? 1);
      const anchorCell = ws.getCell(rowSpec.rowNum, cellSpec.col);

      if (cellSpec.value !== "" || cellSpec.fillHex) {
        anchorCell.value = cellSpec.value;
      }

      anchorCell.font = {
        name: FONT_NAME,
        size: cellSpec.fontSize ?? 11,
        bold: cellSpec.bold,
        italic: cellSpec.italic,
        underline: cellSpec.underline,
        color: { argb: `FF${cellSpec.fontColorHex || "000000"}` },
      };

      anchorCell.alignment = {
        horizontal: cellSpec.align ?? "left",
        vertical: cellSpec.valign ?? "middle",
        wrapText: cellSpec.wrapText ?? false,
      };

      for (let dr = 0; dr < rowSpan; dr++) {
        for (let dc = 0; dc < colSpan; dc++) {
          const targetCell = ws.getCell(rowSpec.rowNum + dr, cellSpec.col + dc);
          if (cellSpec.fillHex) {
            targetCell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: `FF${cellSpec.fillHex}` },
            };
          }
          if (cellSpec.borders) {
            const borderObj: Partial<ExcelJS.Borders> = {};
            if (dr === 0 && cellSpec.borders.top) {
              borderObj.top = toExcelBorderEdge(cellSpec.borders.top);
            }
            if (dr === rowSpan - 1 && cellSpec.borders.bottom) {
              borderObj.bottom = toExcelBorderEdge(cellSpec.borders.bottom);
            }
            if (dc === 0 && cellSpec.borders.left) {
              borderObj.left = toExcelBorderEdge(cellSpec.borders.left);
            }
            if (dc === colSpan - 1 && cellSpec.borders.right) {
              borderObj.right = toExcelBorderEdge(cellSpec.borders.right);
            }
            if (Object.keys(borderObj).length > 0) {
              targetCell.border = borderObj;
            }
          }
        }
      }

      if (colSpan > 1 || rowSpan > 1) {
        ws.mergeCells(
          rowSpec.rowNum,
          cellSpec.col,
          rowSpec.rowNum + rowSpan - 1,
          cellSpec.col + colSpan - 1
        );
      }
    }
  }

  if (kopLogos.logoUnsil) {
    const id = wb.addImage({
      buffer: Buffer.from(kopLogos.logoUnsil) as unknown as ExcelJS.Buffer,
      extension: "png",
    });
    ws.addImage(id, {
      tl: { col: spec.logos.leftAnchorCol0, row: 0.25 },
      ext: { width: spec.logos.logoPx, height: spec.logos.logoPx },
      editAs: "oneCell",
    });
  }

  if (kopLogos.logoKkn) {
    const id = wb.addImage({
      buffer: Buffer.from(kopLogos.logoKkn) as unknown as ExcelJS.Buffer,
      extension: "png",
    });
    ws.addImage(id, {
      tl: { col: spec.logos.rightAnchorCol0, row: 0.25 },
      ext: { width: spec.logos.logoPx, height: spec.logos.logoPx },
      editAs: "oneCell",
    });
  }

  const out = await wb.xlsx.writeBuffer();
  return out instanceof Uint8Array ? out : new Uint8Array(out as ArrayBuffer);
}

async function deliverXlsx(
  buffer: Uint8Array,
  filename: string,
  inputMode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { mode, folderIdOverride } = resolveDeliveryOptions(inputMode);
  const safeName = filename.toLowerCase().endsWith(".xlsx")
    ? filename
    : `${filename}.xlsx`;

  const blobBytes = new Uint8Array(buffer.byteLength);
  blobBytes.set(buffer);
  const blob = new Blob([blobBytes], { type: EXCEL_MIME });

  if (mode === "preview") {
    return {
      ok: true,
      mode: "preview",
      filename: safeName,
      previewBlob: blob,
    };
  }

  if (mode === "drive") {
    return uploadBase64ToDrive({
      filename: safeName,
      folderKey: "laporan-kegiatan",
      folderIdOverride,
      mimeType: EXCEL_MIME,
      base64: uint8ToBase64(buffer),
    });
  }

  triggerBlobDownload(blob, safeName);
  return { ok: true, mode: "download", filename: safeName };
}

async function exportSpecToXlsx(
  spec: ExcelSheetPreviewData,
  mode: DocxDeliveryInput,
  logoOverride?: KopLogoBytes
): Promise<DocxDeliveryResult> {
  const kopLogos = logoOverride ?? (await loadKopLogos());
  const buffer = await renderWorkbookBufferFromSpec(spec, kopLogos);
  return deliverXlsx(buffer, spec.filename, mode);
}

/** Generates and delivers MATRIKS PROGRAM KKN 111.xlsx matching formal Word/PDF layout. */
export async function exportProgramMatrixXlsx(
  settings: SiteSettings,
  input: ProgramKerja[] | MatriksDraft,
  mode: DocxDeliveryInput = "download",
  logoOverride?: KopLogoBytes
): Promise<DocxDeliveryResult> {
  const spec = buildMatriksSpreadsheetSpec(settings, input);
  return exportSpecToXlsx(spec, mode, logoOverride);
}

/** Exports edited WordCanvasDocument (Matriks) directly to .xlsx. */
export async function exportWordCanvasMatrixXlsx(
  settings: SiteSettings,
  canvasDoc: WordCanvasDocument,
  mode: DocxDeliveryInput = "download",
  logoOverride?: KopLogoBytes
): Promise<DocxDeliveryResult> {
  const spec = buildMatriksSpreadsheetSpec(settings, canvasDoc);
  return exportSpecToXlsx(spec, mode, logoOverride);
}

/** Generates and delivers RENCANA PROGRAM KKN.xlsx matching formal Word/PDF layout. */
export async function exportProgramPlanXlsx(
  settings: SiteSettings,
  input: ProgramKerja[] | RencanaDraft,
  mode: DocxDeliveryInput = "download",
  logoOverride?: KopLogoBytes
): Promise<DocxDeliveryResult> {
  const spec = buildRencanaSpreadsheetSpec(settings, input);
  return exportSpecToXlsx(spec, mode, logoOverride);
}

/** Exports edited WordCanvasDocument (Rencana) directly to .xlsx. */
export async function exportWordCanvasPlanXlsx(
  settings: SiteSettings,
  canvasDoc: WordCanvasDocument,
  mode: DocxDeliveryInput = "download",
  logoOverride?: KopLogoBytes
): Promise<DocxDeliveryResult> {
  const spec = buildRencanaSpreadsheetSpec(settings, canvasDoc);
  return exportSpecToXlsx(spec, mode, logoOverride);
}
