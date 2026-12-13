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
  splitParagraphLines,
} from "@/lib/docx-shared";
import { parseLocation } from "@/lib/location";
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
import {
  normalizeProkerStatus,
  PROGRAM_TIERS,
  resolveProgramTier,
} from "@/lib/proker-format";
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

function upperClean(value: string, prefixRe?: RegExp): string {
  const cleaned = prefixRe ? value.replace(prefixRe, "") : value;
  return cleaned.trim().toUpperCase();
}

function deriveMonthUpper(settings: SiteSettings): string {
  const iso = settings.startDate || "2026-12-05";
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "DESEMBER";
  return new Intl.DateTimeFormat("id-ID", { month: "long" })
    .format(parsed)
    .toUpperCase();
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

  const measuredEntries = entries.map((entry) => {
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
    const bodyLineCount = bodyBlocks.reduce((acc, b) => acc + b.length, 0);
    const computedH =
      6 +
      10 +
      titleLines.length * logLineH +
      2 +
      bodyLineCount * logLineH +
      Math.max(0, bodyBlocks.length - 1) * 3 +
      10;
    const minCellHeight = singleDayMode
      ? Math.max(110, computedH)
      : Math.max(28, computedH);
    return { entry, titleLines, bodyBlocks, minCellHeight };
  });
  ctx.doc.setFont(PDF_FONT, "normal");

  const body: RowInput[] =
    measuredEntries.length > 0
      ? measuredEntries.map((m) => [
          formatDayDateId(m.entry.date),
          {
            content: "",
            styles: { minCellHeight: m.minCellHeight },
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
      },
    },
  ]);

  const dplName = settings.dplShortName || settings.dplName;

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
      if (
        data.row.index < signRowIndex &&
        data.column.index === 1 &&
        measuredEntries.length > 0
      ) {
        const m = measuredEntries[data.row.index];
        const x = data.cell.x + descPadH;
        let cy = data.cell.y + 6 + 10;

        ctx.doc.setFont(PDF_FONT, "bold");
        ctx.doc.setFontSize(12);
        for (const tLine of m.titleLines) {
          ctx.doc.text(tLine, x, cy);
          cy += logLineH;
        }
        cy += 2;
        ctx.doc.setFont(PDF_FONT, "normal");
        for (let bi = 0; bi < m.bodyBlocks.length; bi += 1) {
          const bLines = m.bodyBlocks[bi];
          for (let li = 0; li < bLines.length; li += 1) {
            drawWrappedRichLineAt(ctx.doc, bLines[li], x, cy, {
              pageWidth: ctx.pageWidth,
              marginX: ctx.marginX,
              size: 12,
              align: "left",
              isLastLine: li === bLines.length - 1,
            });
            cy += logLineH;
          }
          if (bi < m.bodyBlocks.length - 1) cy += 3;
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

  const halfW = ctx.contentWidth / 2;
  const dplName = settings.dplShortName || settings.dplName;

  runAutoTable(ctx, {
    startY: y,
    body: [
      [
        {
          content: "Dosen Pembimbing",
          styles: { halign: "center", valign: "middle", minCellHeight: 24 },
        },
        {
          content: "Koordinator Desa",
          styles: { halign: "center", valign: "middle", minCellHeight: 24 },
        },
      ],
      [
        {
          content: "",
          styles: { minCellHeight: 82 },
        },
        {
          content: "",
          styles: { minCellHeight: 82 },
        },
      ],
    ],
    theme: "grid",
    rowPageBreak: "avoid",
    columnStyles: {
      0: { cellWidth: halfW },
      1: { cellWidth: ctx.contentWidth - halfW },
    },
    didDrawCell(data) {
      if (data.section === "body" && data.row.index === 1) {
        const cx = data.cell.x + data.cell.width / 2;
        const nameY = data.cell.y + data.cell.height - 25;
        const idY = nameY + 14;
        ctx.doc.setFont(PDF_FONT, "bold");
        ctx.doc.setFontSize(12);
        if (data.column.index === 0) {
          ctx.doc.text(dplName, cx, nameY, { align: "center" });
          ctx.doc.setFont(PDF_FONT, "normal");
          ctx.doc.text(`NIP. ${settings.dplNip}`, cx, idY, {
            align: "center",
          });
        } else {
          ctx.doc.text(settings.kordesName, cx, nameY, { align: "center" });
          ctx.doc.setFont(PDF_FONT, "normal");
          ctx.doc.text(`NPM. ${settings.kordesNpm}`, cx, idY, {
            align: "center",
          });
        }
      }
    },
  });

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "mingguan" });
}

function drawLandscapeSignatureFooter(
  ctx: PdfPageContext,
  settings: SiteSettings,
  startY: number,
  compact: boolean
): number {
  const gap = compact ? 34 : 48;
  const lineH = 14;
  const needed = compact ? 95 : 120;
  let y = ensurePdfSpace(ctx, startY, needed);

  const halfW = ctx.contentWidth / 2;
  const leftX = ctx.marginX + halfW / 2;
  const rightX = ctx.marginX + halfW + halfW / 2;

  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.setFontSize(12);
  ctx.doc.setTextColor(0, 0, 0);

  ctx.doc.text("Mengetahui,", leftX, y, { align: "center" });
  y += lineH;
  ctx.doc.text("Dosen Pembimbing,", leftX, y, { align: "center" });
  ctx.doc.text("Ketua Kelompok,", rightX, y, { align: "center" });

  y += gap;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(settings.dplShortName || "Ir. Randi Rizal, Ph.D.", leftX, y, {
    align: "center",
  });
  ctx.doc.text(settings.kordesName || "Budi Adi Saputra", rightX, y, {
    align: "center",
  });
  ctx.doc.setFont(PDF_FONT, "normal");
  return y + lineH;
}

export async function exportProgramMatrixPdf(
  settings: SiteSettings,
  items: ProgramKerja[],
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const calendar = buildKknCalendar(settings.startDate, settings.endDate);
  const totalDays = Math.max(1, calendar.days.length);
  const monthLine = `${deriveMonthUpper(settings)} (${calendar.rangeLabel.toUpperCase()})`;

  const ctx = createFormalPdf("landscape", {
    marginX: 36,
    marginTop: 18,
    marginBottom: 18,
  });

  let y = drawFormalKopSuratPdf(ctx, settings, logos, { compact: true });
  y = drawHeadingPdf(ctx, "MATRIKS PROGRAM (TIME SCHEDULE)", y, {
    align: "center",
    afterGap: 4,
  });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["KELOMPOK", "111"],
      ["DESA", upperClean(settings.villageName, /^Desa\s+/i)],
      ["KECAMATAN", upperClean(settings.districtName, /^Kecamatan\s+/i)],
      ["KABUPATEN/KOTA", upperClean(settings.regencyName, /^Kabupaten\s+/i)],
      ["TEMA", upperClean(settings.themeName || "MUNCANG BERDAYA")],
      ["BULAN", monthLine],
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

  for (const tier of PROGRAM_TIERS) {
    const groupItems = items.filter((p) => resolveProgramTier(p.category) === tier);
    const rowsToRender = groupItems.length > 0 ? groupItems : [null];

    body.push([
      {
        content: tier,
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

    rowsToRender.forEach((item, idx) => {
      const daySet = new Set(item?.days ?? []);
      const statusText = item ? normalizeProkerStatus(item.status) : "";

      const row: CellInput[] = [
        { content: String(idx + 1), styles: { halign: "center", valign: "middle" } },
        { content: item?.title ?? "", styles: { halign: "left", valign: "middle" } },
        ...calendar.days.map(
          (day): CellInput => ({
            content: "",
            styles:
              item && daySet.has(day.dayNumber)
                ? { fillColor: MATRIX_GREEN_RGB }
                : {},
          })
        ),
        { content: statusText, styles: { halign: "center", valign: "middle" } },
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
  const headRow2: CellInput[] = calendar.days.map((d) => ({
    content: String(d.dayNumber),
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

  y += 18;
  y = drawLandscapeSignatureFooter(ctx, settings, y, true);
  y += 4;
  y = drawParagraphPdf(
    ctx,
    "Catatan: Sel berwarna hijau menandakan hari pelaksanaan kegiatan. Kolom Keterangan diisi dengan status program (Selesai, Sedang Berjalan, Belum Berjalan, atau Gagal/Tidak Jadi) dan diperbarui secara berkala.",
    y,
    { size: 11, afterGap: 2 }
  );

  return deliverPdf(ctx.doc, "MATRIKS PROGRAM KKN 111.pdf", {
    mode,
    folderKey: "laporan-kegiatan",
  });
}

export async function exportProgramPlanPdf(
  settings: SiteSettings,
  items: ProgramKerja[],
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const ctx = createFormalPdf("landscape", {
    marginX: 36,
    marginTop: 20,
    marginBottom: 20,
  });

  let y = drawFormalKopSuratPdf(ctx, settings, logos, { compact: true });
  y = drawHeadingPdf(ctx, "RENCANA PROGRAM KKN", y, {
    align: "center",
    afterGap: 4,
  });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["KELOMPOK", "111"],
      ["DESA", upperClean(settings.villageName, /^Desa\s+/i)],
      ["KECAMATAN", upperClean(settings.districtName, /^Kecamatan\s+/i)],
      ["KABUPATEN/KOTA", upperClean(settings.regencyName, /^Kabupaten\s+/i)],
      ["TEMA", upperClean(settings.themeName || "MUNCANG BERDAYA")],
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
  for (const tier of PROGRAM_TIERS) {
    const groupItems = items.filter((p) => resolveProgramTier(p.category) === tier);
    const rowsToRender = groupItems.length > 0 ? groupItems : [null];

    body.push([
      {
        content: tier,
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
      const locLabel = item
        ? parseLocation(item.targetLocation).label.replace(/\.$/, "") || "-"
        : "";
      const dayCount = item?.days?.length ?? 0;
      const durationLabel = item
        ? item.schedule
          ? dayCount > 0
            ? `${dayCount} hari (${item.schedule})`
            : item.schedule
          : dayCount > 0
            ? `${dayCount} hari`
            : "Pra-KKN"
        : "";

      body.push([
        { content: String(idx + 1), styles: { halign: "center" } },
        item?.title ?? "",
        item ? item.pic || item.division || "-" : "",
        splitParagraphLines(item?.targetAudience || "-").join("\n"),
        locLabel || "-",
        { content: item?.budget?.trim() || "-", styles: { halign: "center" } },
        {
          content: item?.budgetSource?.trim() || "-",
          styles: { halign: "center" },
        },
        durationLabel || "-",
        splitParagraphLines(
          item?.output || (item ? normalizeProkerStatus(item.status) : "")
        ).join("\n"),
      ]);
    });
  }

  y = runAutoTable(ctx, {
    startY: y,
    head: [headers],
    body,
    theme: "grid",
    showHead: "everyPage",
    rowPageBreak: "avoid",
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

  y += 14;
  drawLandscapeSignatureFooter(ctx, settings, y, true);

  return deliverPdf(ctx.doc, "RENCANA PROGRAM KKN.pdf", {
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

    y = ensurePdfSpace(ctx, y, 120);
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
      rowPageBreak: "avoid",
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
