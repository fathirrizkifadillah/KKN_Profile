"use client";

import type { CellInput, RowInput } from "jspdf-autotable";
import {
  formatWeekRangeFullId,
  getFullWeekdayId,
  resolveDailyAgenda,
} from "@/lib/daily-agenda";
import {
  type DocxDeliveryInput,
  type DocxDeliveryResult,
} from "@/lib/docx-shared";
import {
  type MatriksDraft,
  type RencanaDraft,
  resolveMatriksDraft,
  resolveRencanaDraft,
} from "@/lib/lppm-drafts";
import {
  createFormalPdf,
  deliverPdf,
  drawFormalKopSuratPdf,
  drawHeadingPdf,
  drawMetaPairsPdf,
  drawParagraphPdf,
  drawTwoColumnSignaturePdf,
  drawWrappedRichLineAt,
  ensurePdfSpace,
  layoutRichLinesPdf,
  loadKopPdfLogos,
  PDF_FONT,
  type PdfKopLogos,
  type PdfPageContext,
  runAutoTable,
} from "@/lib/pdf-shared";
import { parseRichParagraphs } from "@/lib/rich-text";
import { buildKknCalendar } from "@/lib/schedule";
import type {
  DailyAgendaEntry,
  JournalEntry,
  ProgramKerja,
  SiteSettings,
  WeeklyReport,
} from "@/types/kkn";

const MATRIX_GREEN_RGB: [number, number, number] = [0, 176, 80];
const HEADER_BLUE_RGB: [number, number, number] = [217, 226, 243];
const LOGBOOK_HEADER_RGB: [number, number, number] = [180, 198, 231];
const TIER_BLUE_RGB: [number, number, number] = [235, 241, 250];

function formatDayDateId(dateStr: string): string {
  const match = (dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const parsed = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

async function buildDailyLogbookPdf(
  settings: SiteSettings,
  entries: JournalEntry[],
  filename: string,
  singleDayMode: boolean,
  mode: DocxDeliveryInput,
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);

  const ctx = createFormalPdf("portrait", {
    marginX: 72,
    marginTop: 54,
    marginBottom: 54,
  });
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;
  y = drawHeadingPdf(ctx, "KEGIATAN HARIAN KELOMPOK", y, {
    align: "center",
    afterGap: 10,
  });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["Kelompok", "111"],
      ["Desa", settings.villageName.replace(/^Desa\s+/i, "")],
      ["Kecamatan", settings.districtName.replace(/^Kecamatan\s+/i, "")],
      ["Kabupaten", settings.regencyName.replace(/^Kabupaten\s+/i, "")],
      ["Tema", settings.themeName || "Muncang Berdaya"],
    ],
    y,
    { labelWidth: 110, compact: true, afterGap: 6 }
  );

  const dayColW = 135;
  const descColW = ctx.contentWidth - dayColW;
  const descPadH = 6;
  const descMaxW = descColW - descPadH * 2;
  const logLineH = 14;

  type DailyLogSubRow =
    | {
        kind: "text";
        dateLine: string;
        titleLine?: string;
        richLine?: ReturnType<typeof layoutRichLinesPdf>[number];
        topExtra: number;
        bottomExtra: number;
        isFirstInEntry: boolean;
        isLastInEntry: boolean;
      }
    | {
        kind: "pad";
        padHeight: number;
        isFirstInEntry: boolean;
        isLastInEntry: boolean;
      };

  const subRows: DailyLogSubRow[] = [];
  const lineStep = 14;

  for (const entry of entries) {
    ctx.doc.setFont(PDF_FONT, "normal");
    ctx.doc.setFontSize(12);
    const dateLines = ctx.doc.splitTextToSize(
      formatDayDateId(entry.date),
      dayColW - 10
    ) as string[];

    ctx.doc.setFont(PDF_FONT, "bold");
    ctx.doc.setFontSize(12);
    const titleLines = ctx.doc.splitTextToSize(entry.title, descMaxW) as string[];

    ctx.doc.setFont(PDF_FONT, "normal");
    const parsedParas = parseRichParagraphs(entry.content || entry.summary);
    const bodyBlocks = parsedParas.map((p) =>
      layoutRichLinesPdf(ctx.doc, p.text, {
        size: 12,
        maxWidth: descMaxW,
        firstLineIndentPt: p.indentLevel * 24,
      })
    );

    const rightItems: Array<{
      titleLine?: string;
      richLine?: ReturnType<typeof layoutRichLinesPdf>[number];
      topExtra: number;
      bottomExtra: number;
    }> = [];

    titleLines.forEach((tLine, ti) => {
      rightItems.push({
        titleLine: tLine,
        topExtra: ti === 0 ? 5 : 0,
        bottomExtra: 0,
      });
    });

    bodyBlocks.forEach((bLines, bi) => {
      bLines.forEach((rLine, li) => {
        rightItems.push({
          richLine: rLine,
          topExtra: li === 0 ? (bi === 0 ? 3 : 4) : 0,
          bottomExtra: 0,
        });
      });
    });

    const lineRowCount = Math.max(dateLines.length, rightItems.length, 1);
    const entryStartIdx = subRows.length;
    let entryHeightSum = 0;

    for (let i = 0; i < lineRowCount; i += 1) {
      const rItem = rightItems[i];
      const topExtra = rItem ? rItem.topExtra : i === 0 ? 5 : 0;
      const bottomExtra = rItem ? rItem.bottomExtra : 0;
      const rowH = lineStep + topExtra + bottomExtra;
      entryHeightSum += rowH;
      subRows.push({
        kind: "text",
        dateLine: dateLines[i] ?? "",
        titleLine: rItem?.titleLine,
        richLine: rItem?.richLine,
        topExtra,
        bottomExtra,
        isFirstInEntry: i === 0,
        isLastInEntry: false,
      });
    }

    const targetMinEntryH = singleDayMode ? 110 : 28;
    if (entryHeightSum + 6 < targetMinEntryH) {
      subRows.push({
        kind: "pad",
        padHeight: targetMinEntryH - entryHeightSum,
        isFirstInEntry: false,
        isLastInEntry: true,
      });
    } else {
      const last = subRows[subRows.length - 1];
      if (last && last.kind === "text") {
        last.bottomExtra += 6;
        last.isLastInEntry = true;
      } else if (entryStartIdx < subRows.length) {
        subRows[subRows.length - 1].isLastInEntry = true;
      }
    }
  }
  ctx.doc.setFont(PDF_FONT, "normal");

  const hasEntries = subRows.length > 0;
  const body: RowInput[] = hasEntries
    ? subRows.map((sr) => [
        {
          content: "",
          styles: {
            minCellHeight:
              sr.kind === "pad"
                ? sr.padHeight
                : lineStep + sr.topExtra + sr.bottomExtra,
            lineWidth: 0,
            cellPadding: 0,
          },
        },
        {
          content: "",
          styles: {
            minCellHeight:
              sr.kind === "pad"
                ? sr.padHeight
                : lineStep + sr.topExtra + sr.bottomExtra,
            lineWidth: 0,
            cellPadding: 0,
          },
        },
      ])
    : [["-", "Belum ada catatan kegiatan harian."]];

  const signBoxHeight = singleDayMode ? 176 : 146;
  const signRowIndex = body.length;
  body.push([
    {
      content: "",
      colSpan: 2,
      styles: {
        minCellHeight: signBoxHeight,
        cellPadding: 8,
        lineWidth: 0.6,
      },
    },
  ]);

  const dplName = settings.dplShortName || settings.dplName;
  const pageBottomTrack = new Map<
    number,
    { bottomY: number; closedAtEntryEnd: boolean }
  >();

  runAutoTable(ctx, {
    startY: y,
    head: [["Hari/Tanggal", "Uraian Tentang Kegiatan"]],
    body,
    theme: "grid",
    showHead: "everyPage",
    rowPageBreak: "avoid",
    headStyles: {
      fillColor: LOGBOOK_HEADER_RGB,
      halign: "center",
      cellPadding: { top: 5, right: 6, bottom: 5, left: 6 },
    },
    bodyStyles: {
      cellPadding: { top: 6, right: descPadH, bottom: 6, left: descPadH },
    },
    columnStyles: {
      0: { cellWidth: dayColW, valign: "top", halign: "left" },
      1: { cellWidth: descColW, valign: "top", halign: "left" },
    },
    didDrawCell(data) {
      if (data.section !== "body") return;
      if (hasEntries && data.row.index < signRowIndex) {
        const sr = subRows[data.row.index];
        const cellBottom = data.cell.y + data.cell.height;

        ctx.doc.setDrawColor(0, 0, 0);
        ctx.doc.setLineWidth(0.6);

        if (data.column.index === 0) {
          ctx.doc.line(data.cell.x, data.cell.y, data.cell.x, cellBottom);
          ctx.doc.line(
            data.cell.x + data.cell.width,
            data.cell.y,
            data.cell.x + data.cell.width,
            cellBottom
          );
          if (sr.isFirstInEntry) {
            ctx.doc.line(
              data.cell.x,
              data.cell.y,
              data.cell.x + data.cell.width,
              data.cell.y
            );
          }
          if (sr.isLastInEntry) {
            ctx.doc.line(
              data.cell.x,
              cellBottom,
              data.cell.x + data.cell.width,
              cellBottom
            );
          }
          const docPageNo = ctx.doc.getCurrentPageInfo().pageNumber;
          pageBottomTrack.set(docPageNo, {
            bottomY: cellBottom,
            closedAtEntryEnd: sr.isLastInEntry,
          });

          if (sr.kind === "text" && sr.dateLine) {
            ctx.doc.setFont(PDF_FONT, "normal");
            ctx.doc.setFontSize(12);
            ctx.doc.setTextColor(0, 0, 0);
            ctx.doc.text(
              sr.dateLine,
              data.cell.x + 5,
              data.cell.y + sr.topExtra + 10.5
            );
          }
          return;
        }

        if (data.column.index === 1) {
          ctx.doc.line(
            data.cell.x + data.cell.width,
            data.cell.y,
            data.cell.x + data.cell.width,
            cellBottom
          );
          if (sr.isFirstInEntry) {
            ctx.doc.line(
              data.cell.x,
              data.cell.y,
              data.cell.x + data.cell.width,
              data.cell.y
            );
          }
          if (sr.isLastInEntry) {
            ctx.doc.line(
              data.cell.x,
              cellBottom,
              data.cell.x + data.cell.width,
              cellBottom
            );
          }

          if (sr.kind === "text") {
            const x = data.cell.x + descPadH;
            const textY = data.cell.y + sr.topExtra + 10.5;
            if (sr.titleLine) {
              ctx.doc.setFont(PDF_FONT, "bold");
              ctx.doc.setFontSize(12);
              ctx.doc.setTextColor(0, 0, 0);
              ctx.doc.text(sr.titleLine, x, textY);
            } else if (sr.richLine) {
              ctx.doc.setFont(PDF_FONT, "normal");
              drawWrappedRichLineAt(ctx.doc, sr.richLine, x, textY, {
                pageWidth: ctx.pageWidth,
                marginX: ctx.marginX,
                size: 12,
                align: "left",
                isLastLine: true,
              });
            }
          }
          return;
        }
      }

      if (data.row.index === signRowIndex && data.column.index === 0) {
        const x = data.cell.x + 8;
        let cy = data.cell.y + 18;
        ctx.doc.setFont(PDF_FONT, "normal");
        ctx.doc.setFontSize(12);
        ctx.doc.text(
          "Diperiksa oleh Pembimbing, tanggal : ………………………………………",
          x,
          cy
        );
        cy += 19;
        ctx.doc.text(
          "Komentar atau saran tentang kegiatan yang dilaksanakan :",
          x,
          cy
        );
        cy += singleDayMode ? 52 : 34;
        ctx.doc.text("Tanda tangan Pembimbing :", x, cy);
        cy += singleDayMode ? 58 : 46;
        ctx.doc.setFont(PDF_FONT, "bold");
        ctx.doc.text(dplName, x, cy);
        cy += 15;
        ctx.doc.setFont(PDF_FONT, "normal");
        ctx.doc.text(`NIP. ${settings.dplNip}`, x, cy);
      }
    },
    didDrawPage() {
      const docPageNo = ctx.doc.getCurrentPageInfo().pageNumber;
      const tracked = pageBottomTrack.get(docPageNo);
      if (tracked && !tracked.closedAtEntryEnd) {
        ctx.doc.setDrawColor(0, 0, 0);
        ctx.doc.setLineWidth(0.6);
        ctx.doc.line(
          ctx.marginX,
          tracked.bottomY,
          ctx.marginX + ctx.contentWidth,
          tracked.bottomY
        );
      }
    },
  });

  return deliverPdf(ctx.doc, filename, {
    mode,
    folderKey: "harian",
  });
}

export async function exportSingleDailyLogbookPdf(
  settings: SiteSettings,
  entry: JournalEntry,
  dayNumber: number,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  return buildDailyLogbookPdf(
    settings,
    [entry],
    `HARI KE-${dayNumber}.pdf`,
    true,
    mode,
    logoOverride
  );
}

export async function exportDailyLogbookPdf(
  settings: SiteSettings,
  journals: JournalEntry[],
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const sorted = [...journals].sort((a, b) => a.date.localeCompare(b.date));
  return buildDailyLogbookPdf(
    settings,
    sorted,
    "Kegiatan_Harian_Kelompok_111_Desa_Muncang.pdf",
    false,
    mode,
    logoOverride
  );
}

export async function exportWeeklyReportPdf(
  settings: SiteSettings,
  report: WeeklyReport,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const label = report.weekNumber === 0 ? "Pra-KKN" : `Ke-${report.weekNumber}`;
  const filename = `Laporan_Mingguan_${label}_KKN_111_Desa_Muncang.pdf`;

  const ctx = createFormalPdf("portrait", {
    marginX: 72,
    marginTop: 54,
    marginBottom: 54,
  });
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;
  y = drawHeadingPdf(ctx, "LAPORAN MINGGUAN KELOMPOK", y, {
    align: "center",
    afterGap: 10,
  });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["Kelompok KKN", "111"],
      [
        "Lokasi",
        `${settings.villageName}\n${settings.districtName}\n${settings.regencyName}`,
      ],
      ["Tema KKN", settings.themeName || "Muncang Berdaya"],
      ["Jumlah Peserta KKN per Kelompok", String(report.participantCount)],
      [
        "Laporan berkala minggu ke",
        report.weekNumber === 0 ? "Pra-KKN" : String(report.weekNumber),
      ],
    ],
    y,
    { labelWidth: 184, compact: true, afterGap: 8 }
  );

  const drawSection = (title: string, body: string) => {
    y = drawParagraphPdf(ctx, title, y, { bold: true, afterGap: 4 });
    const paras = parseRichParagraphs(body || "Belum ada");
    for (const para of paras) {
      y = drawParagraphPdf(ctx, para.text, y, {
        align: "justify",
        xOffset: 18,
        maxWidth: ctx.contentWidth - 18,
        firstLineIndentPt: para.indentLevel * 27,
        afterGap: 4,
      });
    }
    y += 4;
  };

  drawSection("A. Program KKN yang telah dilaksanakan", report.programsExecuted);
  drawSection(
    "B. Tingkat pencapaian pelaksanaan program KKN",
    report.achievementLevel
  );
  drawSection(
    "C. Kendala dalam pelaksanaan program dan upaya pemecahan masalah (problem solving) yang dilakukan :",
    report.obstaclesAndSolutions
  );

  y += 10;
  y = ensurePdfSpace(ctx, y, 168);
  y = drawParagraphPdf(
    ctx,
    `Tasikmalaya, ${report.signDate || "………………… 2026"}`,
    y,
    { align: "right", afterGap: 6 }
  );
  y = drawParagraphPdf(ctx, "Mengetahui,", y, {
    align: "center",
    afterGap: 6,
  });

  const dplName = settings.dplShortName || settings.dplName;

  drawTwoColumnSignaturePdf(
    ctx,
    {
      roleLines: ["Dosen Pembimbing,"],
      name: dplName,
      idLine: `NIP. ${settings.dplNip}`,
    },
    {
      roleLines: ["Koordinator Desa,"],
      name: settings.kordesName,
      idLine: `NPM. ${settings.kordesNpm}`,
    },
    y,
    { align: "center", gapPt: 48 }
  );

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "mingguan" });
}

function drawLandscapeSignatureFooter(
  ctx: PdfPageContext,
  opts: {
    mengetahuiLabel: string;
    leftRole: string;
    leftName: string;
    rightRole: string;
    rightName: string;
    innerGapPt: number;
  },
  startY: number
): number {
  const gap = Math.max(28, opts.innerGapPt);
  const lineH = 14;
  const needed = lineH * 3 + gap + 12;
  let y = ensurePdfSpace(ctx, startY, needed);

  const halfW = ctx.contentWidth / 2;
  const leftX = ctx.marginX + halfW / 2;
  const rightX = ctx.marginX + halfW + halfW / 2;

  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.setFontSize(12);
  ctx.doc.setTextColor(0, 0, 0);

  if (opts.mengetahuiLabel.trim()) {
    ctx.doc.text(opts.mengetahuiLabel.trim(), leftX, y, { align: "center" });
    y += lineH;
  }
  ctx.doc.text(opts.leftRole, leftX, y, { align: "center" });
  ctx.doc.text(opts.rightRole, rightX, y, { align: "center" });

  y += gap;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(opts.leftName, leftX, y, { align: "center" });
  ctx.doc.text(opts.rightName, rightX, y, { align: "center" });
  ctx.doc.setFont(PDF_FONT, "normal");
  return y + lineH;
}

export async function exportProgramMatrixPdf(
  settings: SiteSettings,
  input: ProgramKerja[] | MatriksDraft,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const draft = resolveMatriksDraft(settings, input);
  const dayNumbers = draft.dayNumbers.length > 0 ? draft.dayNumbers : [1];
  const totalDays = dayNumbers.length;

  const ctx = createFormalPdf("landscape", {
    marginX: 36,
    marginTop: 18,
    marginBottom: 18,
  });

  let y = drawFormalKopSuratPdf(ctx, settings, logos, { compact: true });
  y = drawHeadingPdf(ctx, draft.heading || "MATRIKS PROGRAM (TIME SCHEDULE)", y, {
    align: "center",
    afterGap: 4,
  });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["KELOMPOK", draft.kelompok],
      ["DESA", draft.desa],
      ["KECAMATAN", draft.kecamatan],
      ["KABUPATEN/KOTA", draft.kabupaten],
      ["TEMA", draft.tema],
      ["BULAN", draft.bulan],
    ],
    y,
    { labelWidth: 145, size: 12, lineHeight: 13.5, boldLabel: true, compact: true, afterGap: 4 }
  );

  // Proportional column widths inside ~769.89 pt
  const noW = 26;
  const ketW = 94;
  const dayW = Math.floor(475 / totalDays);
  const kegW = ctx.contentWidth - noW - dayW * totalDays - ketW;

  const body: RowInput[] = [];

  for (const group of draft.tiers) {
    const rowsToRender =
      group.rows.length > 0
        ? group.rows
        : [{ no: "1", title: "", days: [], status: "" }];

    body.push([
      {
        content: group.tier,
        colSpan: totalDays + 3,
        styles: {
          fillColor: TIER_BLUE_RGB,
          fontStyle: "bold",
          halign: "left",
          valign: "middle",
          cellPadding: { top: 2.5, right: 6, bottom: 2.5, left: 6 },
        },
      },
    ]);

    rowsToRender.forEach((rowItem, idx) => {
      const daySet = new Set(rowItem.days);

      const row: CellInput[] = [
        { content: rowItem.no || String(idx + 1), styles: { halign: "center", valign: "middle" } },
        { content: rowItem.title, styles: { halign: "left", valign: "middle" } },
        ...dayNumbers.map(
          (dayNum): CellInput => ({
            content: "",
            styles: daySet.has(dayNum) ? { fillColor: MATRIX_GREEN_RGB } : {},
          })
        ),
        { content: rowItem.status, styles: { halign: "center", valign: "middle" } },
      ];
      body.push(row);
    });
  }

  const headRow1: CellInput[] = [
    {
      content: "No",
      rowSpan: 2,
      styles: { fillColor: HEADER_BLUE_RGB, halign: "center", valign: "middle" },
    },
    {
      content: "Kegiatan",
      rowSpan: 2,
      styles: { fillColor: HEADER_BLUE_RGB, halign: "center", valign: "middle" },
    },
    {
      content: "Hari ke-",
      colSpan: totalDays,
      styles: { fillColor: HEADER_BLUE_RGB, halign: "center", valign: "middle" },
    },
    {
      content: "Ket.",
      rowSpan: 2,
      styles: { fillColor: HEADER_BLUE_RGB, halign: "center", valign: "middle" },
    },
  ];
  const headRow2: CellInput[] = dayNumbers.map((d) => ({
    content: String(d),
    styles: {
      fillColor: HEADER_BLUE_RGB,
      halign: "center",
      valign: "middle",
      fontSize: totalDays > 28 ? 9.5 : 10.5,
      cellPadding: { top: 2, right: 1, bottom: 2, left: 1 },
    },
  }));

  const columnStyles: Record<number, { cellWidth: number }> = {
    0: { cellWidth: noW },
    1: { cellWidth: kegW },
    [totalDays + 2]: { cellWidth: ketW },
  };
  for (let d = 0; d < totalDays; d += 1) {
    columnStyles[2 + d] = { cellWidth: dayW };
  }

  y = runAutoTable(ctx, {
    startY: y,
    head: [headRow1, headRow2],
    body,
    theme: "grid",
    showHead: "everyPage",
    rowPageBreak: "avoid",
    headStyles: {
      fillColor: HEADER_BLUE_RGB,
      fontSize: 11.5,
      cellPadding: { top: 2.5, right: 2, bottom: 2.5, left: 2 },
    },
    bodyStyles: {
      fontSize: 11.5,
      minCellHeight: 15,
      cellPadding: { top: 2, right: 3, bottom: 2, left: 3 },
    },
    columnStyles,
  });

  y += draft.signatureTopGapPt;
  y = drawLandscapeSignatureFooter(
    ctx,
    {
      mengetahuiLabel: draft.mengetahuiLabel,
      leftRole: draft.leftRole,
      leftName: draft.leftName,
      rightRole: draft.rightRole,
      rightName: draft.rightName,
      innerGapPt: draft.signatureInnerGapPt,
    },
    y
  );

  if (draft.noteText.trim()) {
    y += 6;
    y = drawParagraphPdf(ctx, draft.noteText.trim(), y, {
      size: 11,
      afterGap: 2,
    });
  }

  return deliverPdf(ctx.doc, `${draft.filenameBase || "MATRIKS PROGRAM KKN 111"}.pdf`, {
    mode,
    folderKey: "laporan-kegiatan",
  });
}

export async function exportProgramPlanPdf(
  settings: SiteSettings,
  input: ProgramKerja[] | RencanaDraft,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const draft = resolveRencanaDraft(settings, input);

  const ctx = createFormalPdf("landscape", {
    marginX: 36,
    marginTop: 20,
    marginBottom: 20,
  });

  let y = drawFormalKopSuratPdf(ctx, settings, logos, { compact: true });
  y = drawHeadingPdf(ctx, draft.heading || "RENCANA PROGRAM KKN", y, {
    align: "center",
    afterGap: 4,
  });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["KELOMPOK", draft.kelompok],
      ["DESA", draft.desa],
      ["KECAMATAN", draft.kecamatan],
      ["KABUPATEN/KOTA", draft.kabupaten],
      ["TEMA", draft.tema],
    ],
    y,
    { labelWidth: 145, lineHeight: 13.5, boldLabel: true, compact: true, afterGap: 4 }
  );

  const w = ctx.contentWidth;
  const colWidths = [28, 108, 92, 107, 92, 58, 60, 75, w - 620];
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

  const body: RowInput[] = [];
  for (const group of draft.tiers) {
    const rowsToRender =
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

    body.push([
      {
        content: group.tier,
        colSpan: headers.length,
        styles: {
          fillColor: TIER_BLUE_RGB,
          fontStyle: "bold",
          halign: "left",
          cellPadding: { top: 4, right: 6, bottom: 4, left: 6 },
        },
      },
    ]);

    rowsToRender.forEach((item, idx) => {
      body.push([
        { content: item.no || String(idx + 1), styles: { halign: "center" } },
        item.title,
        item.initiator,
        item.audience,
        item.location,
        { content: item.budget || "-", styles: { halign: "center" } },
        { content: item.budgetSource || "-", styles: { halign: "center" } },
        item.duration,
        item.notes,
      ]);
    });
  }

  y = runAutoTable(ctx, {
    startY: y,
    head: [headers],
    body,
    theme: "grid",
    showHead: "everyPage",
    rowPageBreak: "auto",
    headStyles: {
      fillColor: HEADER_BLUE_RGB,
      fontSize: 11.5,
      cellPadding: { top: 4, right: 4, bottom: 4, left: 4 },
    },
    bodyStyles: {
      fontSize: 11.5,
      valign: "top",
      cellPadding: { top: 3, right: 4, bottom: 3, left: 4 },
    },
    columnStyles: Object.fromEntries(
      colWidths.map((cw, idx) => [idx, { cellWidth: cw }])
    ),
  });

  y += draft.signatureTopGapPt;
  drawLandscapeSignatureFooter(
    ctx,
    {
      mengetahuiLabel: draft.mengetahuiLabel,
      leftRole: draft.leftRole,
      leftName: draft.leftName,
      rightRole: draft.rightRole,
      rightName: draft.rightName,
      innerGapPt: draft.signatureInnerGapPt,
    },
    y
  );

  return deliverPdf(ctx.doc, `${draft.filenameBase || "RENCANA PROGRAM KKN"}.pdf`, {
    mode,
    folderKey: "laporan-kegiatan",
  });
}

export async function exportGroupAgendaPdf(
  settings: SiteSettings,
  dailyAgenda?: DailyAgendaEntry[],
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const calendar = buildKknCalendar(settings.startDate, settings.endDate);
  const entries = resolveDailyAgenda(dailyAgenda ?? settings.dailyAgenda);
  const byDate = new Map(entries.map((e) => [e.date, e]));

  const ctx = createFormalPdf("portrait", {
    marginX: 72,
    marginTop: 54,
    marginBottom: 54,
  });
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;
  y = drawHeadingPdf(ctx, "TABEL KEGIATAN KELOMPOK", y, {
    align: "center",
    afterGap: 12,
  });

  for (const wk of calendar.weeks) {
    const first = wk.days[0];
    const last = wk.days[wk.days.length - 1];
    const rangeTitle =
      first && last
        ? formatWeekRangeFullId(first.isoDate, last.isoDate)
        : wk.shortRange;
    const dayCount = Math.max(1, wk.days.length);
    const colW = Math.floor(ctx.contentWidth / dayCount);
    const widths = Array(dayCount).fill(colW) as number[];
    widths[dayCount - 1] = ctx.contentWidth - colW * (dayCount - 1);

    y = ensurePdfSpace(ctx, y, 96);
    y = drawParagraphPdf(ctx, rangeTitle, y, { bold: true, afterGap: 4 });

    const headRow1: CellInput[] = [
      {
        content: `Minggu Ke-${wk.weekNumber}`,
        colSpan: dayCount,
        styles: {
          fillColor: HEADER_BLUE_RGB,
          halign: "center",
          fontStyle: "bold",
        },
      },
    ];
    const headRow2: CellInput[] = wk.days.map((d) => ({
      content: getFullWeekdayId(d.isoDate),
      styles: {
        fillColor: [255, 255, 255],
        halign: "center",
        fontStyle: "bold",
      },
    }));

    const bodyRow: CellInput[] = wk.days.map((d) => {
      const item = byDate.get(d.isoDate);
      const lines = item?.activities?.length ? item.activities : [""];
      const text =
        lines.length > 1
          ? lines.map((l) => `- ${l}`).join("\n")
          : lines[0] || "";
      return {
        content: text,
        styles: {
          minCellHeight: 54,
          valign: "top",
          halign: "left",
        },
      };
    });

    y = runAutoTable(ctx, {
      startY: y,
      head: [headRow1, headRow2],
      body: [bodyRow],
      theme: "grid",
      showHead: "everyPage",
      rowPageBreak: "auto",
      headStyles: {
        fontSize: 11.5,
        cellPadding: { top: 4, right: 3, bottom: 4, left: 3 },
      },
      bodyStyles: {
        fontSize: 11.5,
        cellPadding: { top: 5, right: 3.5, bottom: 6, left: 3.5 },
      },
      columnStyles: Object.fromEntries(
        widths.map((cw, idx) => [idx, { cellWidth: cw }])
      ),
    });

    y += 14;
  }

  return deliverPdf(ctx.doc, "TABEL KEGIATAN KELOMPOK.pdf", {
    mode,
    folderKey: "laporan-kegiatan",
  });
}
