"use client";

import type { BorderStyle, Cell, Borders, Worksheet } from "exceljs";
import {
  type DocxDeliveryInput,
  type DocxDeliveryResult,
  loadKopLogos,
  resolveDeliveryOptions,
  triggerBlobDownload,
  uploadBase64ToDrive,
} from "@/lib/docx-shared";
import {
  type MatriksDraft,
  resolveMatriksDraft,
} from "@/lib/lppm-drafts";
import { uint8ToBase64 } from "@/lib/pdf-shared";
import type { WordCanvasDocument, WordDocBlock } from "@/lib/word-canvas-doc";
import type { ProgramKerja, SiteSettings } from "@/types/kkn";

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const FONT_NAME = "Times New Roman";

const THIN_EDGE: { style: BorderStyle; color: { argb: string } } = {
  style: "thin",
  color: { argb: "FF000000" },
};

const ALL_THIN_BORDERS: Partial<Borders> = {
  top: THIN_EDGE,
  left: THIN_EDGE,
  bottom: THIN_EDGE,
  right: THIN_EDGE,
};

function colLetter(colNum: number): string {
  let n = colNum;
  let s = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function estimateWrappedLines(text: string, charsPerLine: number): number {
  const clean = (text || "").trim();
  if (!clean) return 1;
  return clean.split(/\r?\n/).reduce((sum, line) => {
    const len = Math.max(1, line.trim().length);
    return sum + Math.max(1, Math.ceil(len / Math.max(8, charsPerLine)));
  }, 0);
}

function applyBoxBorders(
  ws: Worksheet,
  row: number,
  colStart: number,
  colEnd: number
) {
  for (let c = colStart; c <= colEnd; c += 1) {
    ws.getCell(row, c).border = ALL_THIN_BORDERS;
  }
}

function fillSolid(cell: Cell, argbHex: string) {
  cell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: argbHex },
  };
}

function extractMatriksDraftFromWordDoc(
  settings: SiteSettings,
  canvasDoc: WordCanvasDocument
): MatriksDraft {
  const fallback = resolveMatriksDraft(settings, []);
  const blocks: WordDocBlock[] = canvasDoc.blocks;

  const paragraphText = (p?: { runs: Array<{ text: string }> }) =>
    p ? p.runs.map((r) => r.text).join("").trim() : "";

  // Heading from first non-empty paragraph before matrix
  const firstPara = blocks.find(
    (b) => b.kind === "paragraph" && paragraphText(b).length > 0
  );
  const heading =
    firstPara && firstPara.kind === "paragraph"
      ? paragraphText(firstPara)
      : fallback.heading;

  // Meta values from meta table
  const metaMap = new Map<string, string>();
  const metaTbl = blocks.find(
    (b) => b.kind === "table" && b.variant === "meta"
  );
  if (metaTbl && metaTbl.kind === "table") {
    for (const row of metaTbl.rows) {
      const k = (row[0]?.paragraphs.map(paragraphText).join(" ") || "")
        .trim()
        .toUpperCase();
      const v = (row[2]?.paragraphs.map(paragraphText).join(" ") || "").trim();
      if (k) metaMap.set(k, v);
    }
  }

  // Matrix table parsing
  const matrixTbl = blocks.find(
    (b) => b.kind === "table" && b.variant === "matrix"
  );

  let dayNumbers = [...fallback.dayNumbers];
  const tiers: MatriksDraft["tiers"] = [];

  if (matrixTbl && matrixTbl.kind === "table" && matrixTbl.rows.length > 0) {
    const headerRows = matrixTbl.rows.filter((r) => r.some((c) => c.isHeader));
    if (headerRows.length >= 2) {
      const parsedDays = headerRows[1]
        .map((c) => Number(c.paragraphs.map(paragraphText).join("")))
        .filter((n) => Number.isFinite(n) && n > 0);
      if (parsedDays.length > 0) dayNumbers = parsedDays;
    }

    const totalDays = dayNumbers.length;
    const dataRows = matrixTbl.rows.filter((r) => !r.some((c) => c.isHeader));

    for (const row of dataRows) {
      const firstCell = row[0];
      if (!firstCell) continue;
      if ((firstCell.colSpan ?? 1) >= totalDays + 3 || row.length === 1) {
        tiers.push({
          tier: firstCell.paragraphs.map(paragraphText).join(" ").trim(),
          rows: [],
        });
        continue;
      }

      if (tiers.length === 0) {
        tiers.push({ tier: "Program Kerja", rows: [] });
      }

      const no = (row[0]?.paragraphs.map(paragraphText).join("\n") || "").trim();
      const title = (
        row[1]?.paragraphs.map(paragraphText).join("\n") || ""
      ).trim();
      const activeDays: number[] = [];
      for (let d = 0; d < totalDays; d += 1) {
        const dayCell = row[2 + d];
        if (
          dayCell &&
          (dayCell.matrixActive ||
            dayCell.shadeHex?.toUpperCase() === "00B050")
        ) {
          activeDays.push(dayNumbers[d]);
        }
      }
      const ketCell = row[2 + totalDays] ?? row[row.length - 1];
      const status = (
        ketCell?.paragraphs.map(paragraphText).join("\n") || ""
      ).trim();

      tiers[tiers.length - 1].rows.push({
        no: no || String(tiers[tiers.length - 1].rows.length + 1),
        title,
        days: activeDays,
        status,
      });
    }
  }

  // Signature block & spacing
  const sigIdx = blocks.findIndex(
    (b) => b.kind === "table" && b.variant === "signature"
  );
  const sigTbl = sigIdx >= 0 ? blocks[sigIdx] : undefined;

  let mengetahuiLabel = fallback.mengetahuiLabel;
  let leftRole = fallback.leftRole;
  let leftName = fallback.leftName;
  let rightRole = fallback.rightRole;
  let rightName = fallback.rightName;
  let signatureTopGapPt = fallback.signatureTopGapPt;
  let signatureInnerGapPt = fallback.signatureInnerGapPt;

  if (sigTbl && sigTbl.kind === "table" && sigTbl.rows[0]) {
    const leftParas = sigTbl.rows[0][0]?.paragraphs ?? [];
    const rightParas = sigTbl.rows[0][1]?.paragraphs ?? [];
    const leftNonEmpty = leftParas.map(paragraphText).filter(Boolean);
    const rightNonEmpty = rightParas.map(paragraphText).filter(Boolean);

    if (leftNonEmpty.length >= 3) {
      mengetahuiLabel = leftNonEmpty[0];
      leftRole = leftNonEmpty[1];
      leftName = leftNonEmpty[leftNonEmpty.length - 1];
    } else if (leftNonEmpty.length === 2) {
      leftRole = leftNonEmpty[0];
      leftName = leftNonEmpty[1];
    }
    if (rightNonEmpty.length >= 2) {
      rightRole = rightNonEmpty[0];
      rightName = rightNonEmpty[rightNonEmpty.length - 1];
    }

    const leftSpacers = leftParas.filter((p) => paragraphText(p) === "").length;
    if (leftSpacers > 0) {
      signatureInnerGapPt = Math.max(24, leftSpacers * 16);
    }

    const matrixIdx = blocks.findIndex(
      (b) => b.kind === "table" && b.variant === "matrix"
    );
    if (matrixIdx >= 0 && sigIdx > matrixIdx) {
      const gapSpacers = blocks
        .slice(matrixIdx + 1, sigIdx)
        .filter((b) => b.kind === "paragraph" && paragraphText(b) === "").length;
      if (gapSpacers > 0) {
        signatureTopGapPt = Math.max(14, gapSpacers * 14);
      }
    }
  }

  const trailingNotes =
    sigIdx >= 0
      ? blocks
          .slice(sigIdx + 1)
          .filter((b) => b.kind === "paragraph")
          .map((b) => (b.kind === "paragraph" ? paragraphText(b) : ""))
          .filter(Boolean)
          .join("\n")
      : "";

  return {
    filenameBase: canvasDoc.filenameBase || fallback.filenameBase,
    heading,
    kelompok: metaMap.get("KELOMPOK") ?? fallback.kelompok,
    desa: metaMap.get("DESA") ?? fallback.desa,
    kecamatan: metaMap.get("KECAMATAN") ?? fallback.kecamatan,
    kabupaten:
      metaMap.get("KABUPATEN/KOTA") ??
      metaMap.get("KABUPATEN") ??
      fallback.kabupaten,
    tema: metaMap.get("TEMA") ?? fallback.tema,
    bulan: metaMap.get("BULAN") ?? fallback.bulan,
    dayNumbers,
    tiers: tiers.length > 0 ? tiers : fallback.tiers,
    mengetahuiLabel,
    leftRole,
    leftName,
    rightRole,
    rightName,
    noteText: trailingNotes,
    signatureTopGapPt,
    signatureInnerGapPt,
  };
}

async function renderMatriksWorkbookBuffer(
  settings: SiteSettings,
  draft: MatriksDraft
): Promise<Uint8Array> {
  const ExcelJSModule = await import("exceljs");
  const ExcelJS = ExcelJSModule.default ?? ExcelJSModule;
  const { logoUnsil, logoKkn } = await loadKopLogos();

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "KKN 111 Desa Muncang";
  workbook.created = new Date();

  const dayNumbers = draft.dayNumbers.length > 0 ? draft.dayNumbers : [1];
  const totalDays = dayNumbers.length;
  const totalCols = 2 + totalDays + 1; // No | Kegiatan | Day 1..N | Ket.
  const ketCol = totalCols;

  const ws = workbook.addWorksheet("Matriks Program", {
    views: [{ showGridLines: false }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      margins: {
        left: 0.35,
        right: 0.35,
        top: 0.35,
        bottom: 0.35,
        header: 0.15,
        footer: 0.15,
      },
    },
  });

  // Explicit column widths so landscape table geometry mirrors Word/PDF
  ws.getColumn(1).width = 5.5;
  ws.getColumn(2).width = 40;
  for (let d = 0; d < totalDays; d += 1) {
    ws.getColumn(3 + d).width = 3.35;
  }
  ws.getColumn(ketCol).width = 18;

  // --- KOP SURAT (Rows 1..6) ---
  const email = settings.email || "kknunsildesamuncang@gmail.com";
  const kopLines: Array<{
    text: string;
    bold: boolean;
    size: number;
    rowH: number;
  }> = [
    {
      text: "KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI",
      bold: true,
      size: 13,
      rowH: 18,
    },
    { text: "UNIVERSITAS SILIWANGI", bold: true, size: 13.5, rowH: 18 },
    { text: "KKN 111 MUNCANG", bold: true, size: 12, rowH: 16.5 },
    {
      text: "RT 05 RW 11 Kp. Ciroyom Dusun Ciroyom Desa Muncang",
      bold: false,
      size: 10,
      rowH: 14.5,
    },
    {
      text: "Kecamatan Sodonghilir Kabupaten Tasikmalaya",
      bold: false,
      size: 10,
      rowH: 14.5,
    },
    { text: `Email : ${email}`, bold: false, size: 10, rowH: 16 },
  ];

  kopLines.forEach((line, idx) => {
    const rNum = idx + 1;
    ws.mergeCells(rNum, 1, rNum, totalCols);
    const cell = ws.getCell(rNum, 1);
    cell.value = line.text;
    cell.font = {
      name: FONT_NAME,
      size: line.size,
      bold: line.bold,
      color: { argb: "FF000000" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    ws.getRow(rNum).height = line.rowH;
  });

  // Heavy Kop Surat bottom separator across full width on row 6
  for (let c = 1; c <= totalCols; c += 1) {
    ws.getCell(6, c).border = {
      bottom: { style: "medium", color: { argb: "FF000000" } },
    };
  }

  // Embed left & right Kop Surat PNG logos
  if (logoUnsil) {
    const imgUnsilId = workbook.addImage({
      base64: `data:image/png;base64,${uint8ToBase64(logoUnsil)}`,
      extension: "png",
    });
    ws.addImage(imgUnsilId, {
      tl: { col: 0.4, row: 0.35 },
      ext: { width: 72, height: 72 },
    });
  }
  if (logoKkn) {
    const imgKknId = workbook.addImage({
      base64: `data:image/png;base64,${uint8ToBase64(logoKkn)}`,
      extension: "png",
    });
    ws.addImage(imgKknId, {
      tl: { col: totalCols - 1.55, row: 0.3 },
      ext: { width: 74, height: 74 },
    });
  }

  // Spacer row 7
  ws.getRow(7).height = 8;

  // --- DOCUMENT TITLE (Row 8) ---
  ws.mergeCells(8, 1, 8, totalCols);
  const titleCell = ws.getCell(8, 1);
  titleCell.value = draft.heading || "MATRIKS PROGRAM (TIME SCHEDULE)";
  titleCell.font = {
    name: FONT_NAME,
    size: 12,
    bold: true,
    color: { argb: "FF000000" },
  };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(8).height = 20;

  // --- METADATA PAIRS (Rows 9..14) ---
  const metaPairs: Array<[string, string]> = [
    ["KELOMPOK", draft.kelompok],
    ["DESA", draft.desa],
    ["KECAMATAN", draft.kecamatan],
    ["KABUPATEN/KOTA", draft.kabupaten],
    ["TEMA", draft.tema],
    ["BULAN", draft.bulan],
  ];

  let curRow = 9;
  for (const [label, value] of metaPairs) {
    ws.mergeCells(curRow, 1, curRow, 2);
    const lblCell = ws.getCell(curRow, 1);
    lblCell.value = label;
    lblCell.font = {
      name: FONT_NAME,
      size: 11.5,
      bold: true,
      color: { argb: "FF000000" },
    };
    lblCell.alignment = { horizontal: "left", vertical: "middle" };

    const colonCell = ws.getCell(curRow, 3);
    colonCell.value = ":";
    colonCell.font = {
      name: FONT_NAME,
      size: 11.5,
      bold: true,
      color: { argb: "FF000000" },
    };
    colonCell.alignment = { horizontal: "center", vertical: "middle" };

    ws.mergeCells(curRow, 4, curRow, totalCols);
    const valCell = ws.getCell(curRow, 4);
    valCell.value = value || "-";
    valCell.font = {
      name: FONT_NAME,
      size: 11.5,
      color: { argb: "FF000000" },
    };
    valCell.alignment = { horizontal: "left", vertical: "middle" };

    ws.getRow(curRow).height = 17;
    curRow += 1;
  }

  // Spacer before matrix grid
  ws.getRow(curRow).height = 7;
  curRow += 1;

  // --- MATRIX TABLE HEADER (2 Rows) ---
  const hRow1 = curRow;
  const hRow2 = curRow + 1;

  ws.mergeCells(hRow1, 1, hRow2, 1);
  ws.mergeCells(hRow1, 2, hRow2, 2);
  ws.mergeCells(hRow1, 3, hRow1, 2 + totalDays);
  ws.mergeCells(hRow1, ketCol, hRow2, ketCol);

  const styleHeaderCell = (cell: Cell, text: string, fontSize = 11.5) => {
    cell.value = text;
    cell.font = {
      name: FONT_NAME,
      size: fontSize,
      bold: true,
      color: { argb: "FF000000" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    fillSolid(cell, "FFD9E2F3");
  };

  styleHeaderCell(ws.getCell(hRow1, 1), "No");
  styleHeaderCell(ws.getCell(hRow1, 2), "Kegiatan");
  styleHeaderCell(ws.getCell(hRow1, 3), "Hari ke-");
  styleHeaderCell(ws.getCell(hRow1, ketCol), "Ket.");

  for (let d = 0; d < totalDays; d += 1) {
    const dc = ws.getCell(hRow2, 3 + d);
    styleHeaderCell(dc, String(dayNumbers[d]), totalDays > 28 ? 9.5 : 10.5);
  }

  // Apply borders & fill across merged ranges
  for (const r of [hRow1, hRow2]) {
    for (let c = 1; c <= totalCols; c += 1) {
      const cell = ws.getCell(r, c);
      cell.border = ALL_THIN_BORDERS;
      fillSolid(cell, "FFD9E2F3");
    }
  }
  ws.getRow(hRow1).height = 18;
  ws.getRow(hRow2).height = 18;
  curRow += 2;

  // --- MATRIX TIERS & ROWS ---
  for (const group of draft.tiers) {
    ws.mergeCells(curRow, 1, curRow, totalCols);
    const tierCell = ws.getCell(curRow, 1);
    tierCell.value = group.tier;
    tierCell.font = {
      name: FONT_NAME,
      size: 11.5,
      bold: true,
      color: { argb: "FF000000" },
    };
    tierCell.alignment = { horizontal: "left", vertical: "middle" };
    applyBoxBorders(ws, curRow, 1, totalCols);
    for (let c = 1; c <= totalCols; c += 1) {
      fillSolid(ws.getCell(curRow, c), "FFEBF1FA");
    }
    ws.getRow(curRow).height = 20;
    curRow += 1;

    const rowsToRender =
      group.rows.length > 0
        ? group.rows
        : [{ no: "1", title: "", days: [], status: "" }];

    rowsToRender.forEach((rowItem, idx) => {
      const daySet = new Set(rowItem.days);

      const noCell = ws.getCell(curRow, 1);
      noCell.value = rowItem.no || String(idx + 1);
      noCell.font = {
        name: FONT_NAME,
        size: 11,
        color: { argb: "FF000000" },
      };
      noCell.alignment = { horizontal: "center", vertical: "middle" };

      const kegCell = ws.getCell(curRow, 2);
      kegCell.value = rowItem.title || "";
      kegCell.font = {
        name: FONT_NAME,
        size: 11,
        color: { argb: "FF000000" },
      };
      kegCell.alignment = {
        horizontal: "left",
        vertical: "middle",
        wrapText: true,
      };

      for (let d = 0; d < totalDays; d += 1) {
        const dCell = ws.getCell(curRow, 3 + d);
        dCell.value = "";
        if (daySet.has(dayNumbers[d])) {
          fillSolid(dCell, "FF00B050");
        }
      }

      const ketCell = ws.getCell(curRow, ketCol);
      ketCell.value = rowItem.status || "";
      ketCell.font = {
        name: FONT_NAME,
        size: 11,
        color: { argb: "FF000000" },
      };
      ketCell.alignment = {
        horizontal: "center",
        vertical: "middle",
        wrapText: true,
      };

      applyBoxBorders(ws, curRow, 1, totalCols);

      const titleLines = estimateWrappedLines(rowItem.title, 36);
      const statusLines = estimateWrappedLines(rowItem.status, 15);
      const maxLines = Math.max(1, titleLines, statusLines);
      ws.getRow(curRow).height = Math.max(21, maxLines * 15 + 6);

      curRow += 1;
    });
  }

  // --- SIGNATURE FOOTER BLOCK ---
  const topGapRow = curRow;
  ws.getRow(topGapRow).height = Math.max(18, draft.signatureTopGapPt);
  curRow += 1;

  // Position left & right signatures cleanly across landscape width
  const leftStart = 2;
  const leftEnd = Math.min(11, Math.max(2, Math.floor(totalCols * 0.4)));
  const rightStart = Math.max(leftEnd + 4, totalCols - 10);
  const rightEnd = totalCols;

  const styleSigCell = (cell: Cell, text: string, bold = false) => {
    cell.value = text;
    cell.font = {
      name: FONT_NAME,
      size: 11.5,
      bold,
      color: { argb: "FF000000" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  };

  // Row: "Mengetahui," on left
  ws.mergeCells(curRow, leftStart, curRow, leftEnd);
  styleSigCell(
    ws.getCell(curRow, leftStart),
    draft.mengetahuiLabel || "Mengetahui,"
  );
  ws.getRow(curRow).height = 17;
  curRow += 1;

  // Row: Role left | Role right
  ws.mergeCells(curRow, leftStart, curRow, leftEnd);
  styleSigCell(
    ws.getCell(curRow, leftStart),
    draft.leftRole || "Dosen Pembimbing,"
  );
  ws.mergeCells(curRow, rightStart, curRow, rightEnd);
  styleSigCell(
    ws.getCell(curRow, rightStart),
    draft.rightRole || "Ketua Kelompok,"
  );
  ws.getRow(curRow).height = 17;
  curRow += 1;

  // Blank space for signature (respecting signatureInnerGapPt)
  ws.getRow(curRow).height = Math.max(28, draft.signatureInnerGapPt);
  curRow += 1;

  // Row: Signer names (Bold)
  ws.mergeCells(curRow, leftStart, curRow, leftEnd);
  styleSigCell(ws.getCell(curRow, leftStart), draft.leftName || "", true);
  ws.mergeCells(curRow, rightStart, curRow, rightEnd);
  styleSigCell(ws.getCell(curRow, rightStart), draft.rightName || "", true);
  ws.getRow(curRow).height = 18;
  curRow += 1;

  // Optional trailing note if user explicitly added one in Edit Manual
  if (draft.noteText.trim()) {
    ws.getRow(curRow).height = 10;
    curRow += 1;
    ws.mergeCells(curRow, 1, curRow, totalCols);
    const noteCell = ws.getCell(curRow, 1);
    noteCell.value = draft.noteText.trim();
    noteCell.font = {
      name: FONT_NAME,
      size: 10.5,
      color: { argb: "FF000000" },
    };
    noteCell.alignment = {
      horizontal: "left",
      vertical: "middle",
      wrapText: true,
    };
    ws.getRow(curRow).height =
      estimateWrappedLines(draft.noteText, 120) * 14 + 6;
  }

  // Define clean print area covering Kop Surat through signature/note
  ws.pageSetup.printArea = `A1:${colLetter(totalCols)}${curRow}`;

  const rawBuf = await workbook.xlsx.writeBuffer();
  return new Uint8Array(rawBuf as ArrayBuffer);
}

async function deliverXlsx(
  bytes: Uint8Array,
  filename: string,
  modeInput: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const resolved = resolveDeliveryOptions(modeInput);

  if (resolved.mode === "download") {
    const ab = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([ab], { type: XLSX_MIME });
    triggerBlobDownload(blob, filename);
    return { ok: true, mode: "download", filename };
  }

  if (resolved.mode === "preview") {
    const ab = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([ab], { type: XLSX_MIME });
    return { ok: true, mode: "preview", filename, previewBlob: blob };
  }

  return uploadBase64ToDrive({
    filename,
    mimeType: XLSX_MIME,
    base64: uint8ToBase64(bytes),
    folderKey: "laporan-kegiatan",
    folderIdOverride: resolved.folderIdOverride,
  });
}

/** Exports Matriks Program (Time Schedule) to .xlsx matching DOCX/PDF formatting. */
export async function exportProgramMatrixXlsx(
  settings: SiteSettings,
  input: ProgramKerja[] | MatriksDraft,
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const draft = resolveMatriksDraft(settings, input);
  const filename = `${draft.filenameBase || "MATRIKS PROGRAM KKN 111"}.xlsx`;
  const bytes = await renderMatriksWorkbookBuffer(settings, draft);
  return deliverXlsx(bytes, filename, mode);
}

/** Exports edited WordCanvasDocument (Matriks) directly to .xlsx. */
export async function exportWordCanvasMatrixXlsx(
  settings: SiteSettings,
  canvasDoc: WordCanvasDocument,
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const draft = extractMatriksDraftFromWordDoc(settings, canvasDoc);
  const filename = `${draft.filenameBase || "MATRIKS PROGRAM KKN 111"}.xlsx`;
  const bytes = await renderMatriksWorkbookBuffer(settings, draft);
  return deliverXlsx(bytes, filename, mode);
}
