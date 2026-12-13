"use client";

import {
  AlignmentType,
  Document,
  PageOrientation,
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
import {
  formatWeekRangeFullId,
  getFullWeekdayId,
  resolveDailyAgenda,
} from "@/lib/daily-agenda";
import {
  buildDxaMetaTable,
  buildFormalKopSuratTable,
  deliverDocx,
  DOCX_FONT,
  type DocxDeliveryInput,
  type DocxDeliveryResult,
  INVISIBLE_TABLE_BORDERS,
  LANDSCAPE_USABLE_DXA,
  loadKopLogos,
  NO_BORDER,
  PORTRAIT_USABLE_DXA,
  splitParagraphLines,
  THIN_BORDER,
  tRun,
  tRunsFromInline,
} from "@/lib/docx-shared";
import { parseLocation } from "@/lib/location";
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

const MATRIX_ACTIVE_GREEN = "00B050";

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

async function buildDailyLogbookDocument(
  settings: SiteSettings,
  entries: JournalEntry[],
  singleDayMode: boolean
): Promise<Document> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const colWidths = [2700, 6326]; // Sum = 9026 DXA
  const headerShade = { type: ShadingType.CLEAR, color: "auto", fill: "B4C6E7" };

  const bodyRows: TableRow[] =
    entries.length > 0
      ? entries.map((entry) => {
          const contentLines = parseRichParagraphs(
            entry.content || entry.summary
          );
          return new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: colWidths[0], type: WidthType.DXA },
                borders: THIN_BORDER,
                margins: { top: 120, bottom: 120, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    spacing: { after: 0 },
                    children: [tRun(formatDayDateId(entry.date))],
                  }),
                ],
              }),
              new TableCell({
                width: { size: colWidths[1], type: WidthType.DXA },
                borders: THIN_BORDER,
                margins: {
                  top: 120,
                  bottom: singleDayMode ? 1200 : 120,
                  left: 120,
                  right: 120,
                },
                children: [
                  new Paragraph({
                    spacing: { after: 60 },
                    children: [tRun(entry.title, { bold: true })],
                  }),
                  ...contentLines.map(
                    (para, lIdx) =>
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        indent:
                          para.indentLevel > 0
                            ? { firstLine: para.indentLevel * 540 }
                            : undefined,
                        spacing: {
                          after: lIdx < contentLines.length - 1 ? 60 : 0,
                          line: 240,
                        },
                        children: tRunsFromInline(para.text),
                      })
                  ),
                ],
              }),
            ],
          });
        })
      : [
          new TableRow({
            children: [
              new TableCell({
                width: { size: colWidths[0], type: WidthType.DXA },
                borders: THIN_BORDER,
                margins: { top: 120, bottom: 120, left: 120, right: 120 },
                children: [new Paragraph({ children: [tRun("-")] })],
              }),
              new TableCell({
                width: { size: colWidths[1], type: WidthType.DXA },
                borders: THIN_BORDER,
                margins: { top: 120, bottom: 120, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    children: [tRun("Belum ada catatan kegiatan harian.")],
                  }),
                ],
              }),
            ],
          }),
        ];

  const signRow = new TableRow({
    cantSplit: true,
    children: [
      new TableCell({
        columnSpan: 2,
        width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
        borders: THIN_BORDER,
        margins: { top: 140, bottom: 140, left: 140, right: 140 },
        children: [
          new Paragraph({
            spacing: { after: 120 },
            children: [
              tRun(
                "Diperiksa oleh Pembimbing, tanggal : ………………………………………"
              ),
            ],
          }),
          new Paragraph({
            spacing: { after: singleDayMode ? 480 : 320 },
            children: [
              tRun("Komentar atau saran tentang kegiatan yang dilaksanakan :"),
            ],
          }),
          new Paragraph({
            spacing: { after: 620 },
            children: [tRun("Tanda tangan Pembimbing :")],
          }),
          new Paragraph({
            spacing: { after: 20 },
            children: [
              tRun(settings.dplShortName || settings.dplName, { bold: true }),
            ],
          }),
          new Paragraph({
            spacing: { after: 0 },
            children: [tRun(`NIP. ${settings.dplNip}`)],
          }),
        ],
      }),
    ],
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1080, bottom: 1080, left: 1440, right: 1440 },
          },
        },
        children: [
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, {
            layout: "portrait",
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 220, after: 200 },
            children: [tRun("KEGIATAN HARIAN KELOMPOK", { bold: true })],
          }),
          buildDxaMetaTable(
            [
              ["Kelompok", "111"],
              ["Desa", settings.villageName.replace(/^Desa\s+/i, "")],
              ["Kecamatan", settings.districtName.replace(/^Kecamatan\s+/i, "")],
              ["Kabupaten", settings.regencyName.replace(/^Kabupaten\s+/i, "")],
              ["Tema", settings.themeName || "Muncang Berdaya"],
            ],
            PORTRAIT_USABLE_DXA,
            { labelW: 2200, compact: true }
          ),
          new Paragraph({ spacing: { before: 160, after: 0 }, children: [] }),
          new Table({
            width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
            columnWidths: colWidths,
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                tableHeader: true,
                cantSplit: true,
                children: [
                  new TableCell({
                    width: { size: colWidths[0], type: WidthType.DXA },
                    borders: THIN_BORDER,
                    shading: headerShade,
                    margins: { top: 90, bottom: 90, left: 120, right: 120 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun("Hari/Tanggal", { bold: true })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: colWidths[1], type: WidthType.DXA },
                    borders: THIN_BORDER,
                    shading: headerShade,
                    margins: { top: 90, bottom: 90, left: 120, right: 120 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [
                          tRun("Uraian Tentang Kegiatan", { bold: true }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              ...bodyRows,
              signRow,
            ],
          }),
        ],
      },
    ],
  });
}

export async function exportSingleDailyLogbookDocx(
  settings: SiteSettings,
  entry: JournalEntry,
  dayNumber: number,
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const doc = await buildDailyLogbookDocument(settings, [entry], true);
  return deliverDocx(doc, `HARI KE-${dayNumber}.docx`, {
    mode,
    folderKey: "harian",
  });
}

export async function exportDailyLogbookDocx(
  settings: SiteSettings,
  journals: JournalEntry[],
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const sorted = [...journals].sort((a, b) => a.date.localeCompare(b.date));
  const doc = await buildDailyLogbookDocument(settings, sorted, false);
  return deliverDocx(doc, "Kegiatan_Harian_Kelompok_111_Desa_Muncang.docx", {
    mode,
    folderKey: "harian",
  });
}

export async function downloadDailyLogbookDocx(
  settings: SiteSettings,
  journals: JournalEntry[]
) {
  await exportDailyLogbookDocx(settings, journals, "download");
}

export async function exportWeeklyReportDocx(
  settings: SiteSettings,
  report: WeeklyReport,
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();

  function sectionParagraphs(title: string, body: string): Paragraph[] {
    const paras = parseRichParagraphs(body || "Belum ada");
    return [
      new Paragraph({
        spacing: { before: 200, after: 80 },
        children: [tRun(title, { bold: true })],
      }),
      ...paras.map(
        (para) =>
          new Paragraph({
            alignment: AlignmentType.BOTH,
            indent: {
              left: 360,
              ...(para.indentLevel > 0
                ? { firstLine: para.indentLevel * 540 }
                : {}),
            },
            spacing: { after: 60, line: 240 },
            children: tRunsFromInline(para.text),
          })
      ),
    ];
  }

  const sigWidths = [4513, 4513];
  const label = report.weekNumber === 0 ? "Pra-KKN" : `Ke-${report.weekNumber}`;
  const filename = `Laporan_Mingguan_${label}_KKN_111_Desa_Muncang.docx`;

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1080, bottom: 1080, left: 1440, right: 1440 },
          },
        },
        children: [
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, {
            layout: "portrait",
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 220, after: 200 },
            children: [tRun("LAPORAN MINGGUAN KELOMPOK", { bold: true })],
          }),
          buildDxaMetaTable(
            [
              ["Kelompok KKN", "111"],
              [
                "Lokasi",
                `${settings.villageName}\n${settings.districtName}\n${settings.regencyName}`,
              ],
              ["Tema KKN", settings.themeName || "Muncang Berdaya"],
              [
                "Jumlah Peserta KKN per Kelompok",
                String(report.participantCount),
              ],
              [
                "Laporan berkala minggu ke",
                report.weekNumber === 0 ? "Pra-KKN" : String(report.weekNumber),
              ],
            ],
            PORTRAIT_USABLE_DXA,
            { labelW: 3600, compact: true }
          ),
          ...sectionParagraphs(
            "A. Program KKN yang telah dilaksanakan",
            report.programsExecuted
          ),
          ...sectionParagraphs(
            "B. Tingkat pencapaian pelaksanaan program KKN",
            report.achievementLevel
          ),
          ...sectionParagraphs(
            "C. Kendala dalam pelaksanaan program dan upaya pemecahan masalah (problem solving) yang dilakukan :",
            report.obstaclesAndSolutions
          ),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { before: 360, after: 140 },
            children: [
              tRun(`Tasikmalaya, ${report.signDate || "………………… 2026"}`),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 140 },
            children: [tRun("Mengetahui,")],
          }),
          new Table({
            width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
            columnWidths: sigWidths,
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                cantSplit: true,
                children: [
                  new TableCell({
                    width: { size: sigWidths[0], type: WidthType.DXA },
                    borders: THIN_BORDER,
                    margins: { top: 90, bottom: 90, left: 100, right: 100 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun("Dosen Pembimbing")],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: sigWidths[1], type: WidthType.DXA },
                    borders: THIN_BORDER,
                    margins: { top: 90, bottom: 90, left: 100, right: 100 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun("Koordinator Desa")],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  new TableCell({
                    width: { size: sigWidths[0], type: WidthType.DXA },
                    borders: THIN_BORDER,
                    margins: { top: 880, bottom: 120, left: 100, right: 100 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 20 },
                        children: [
                          tRun(settings.dplShortName || settings.dplName, {
                            bold: true,
                          }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun(`NIP. ${settings.dplNip}`)],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: sigWidths[1], type: WidthType.DXA },
                    borders: THIN_BORDER,
                    margins: { top: 880, bottom: 120, left: 100, right: 100 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 20 },
                        children: [tRun(settings.kordesName, { bold: true })],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun(`NPM. ${settings.kordesNpm}`)],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  return deliverDocx(doc, filename, { mode, folderKey: "mingguan" });
}

export async function downloadWeeklyReportDocx(
  settings: SiteSettings,
  report: WeeklyReport
) {
  await exportWeeklyReportDocx(settings, report, "download");
}

function buildMatrixSignatureTable(
  settings: SiteSettings,
  compact = false
): Table {
  const colWidths = [7699, 7699];
  const sigSpace = compact ? 420 : 700;
  return new Table({
    width: { size: LANDSCAPE_USABLE_DXA, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    borders: INVISIBLE_TABLE_BORDERS,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: colWidths[0], type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 225 },
                children: [tRun("Mengetahui,")],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 225 },
                children: [tRun("Dosen Pembimbing,")],
              }),
              new Paragraph({
                spacing: { before: sigSpace, after: 0 },
                children: [],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [
                  tRun(settings.dplShortName || "Ir. Randi Rizal, Ph.D.", {
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: colWidths[1], type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 225 },
                children: [tRun("")],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 225 },
                children: [tRun("Ketua Kelompok,")],
              }),
              new Paragraph({
                spacing: { before: sigSpace, after: 0 },
                children: [],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [
                  tRun(settings.kordesName || "Budi Adi Saputra", {
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

export async function exportProgramMatrixDocx(
  settings: SiteSettings,
  items: ProgramKerja[],
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();

  const calendar = buildKknCalendar(settings.startDate, settings.endDate);
  const totalDays = Math.max(1, calendar.days.length);
  const noW = 520;
  const ketW = 1894;
  const dayW = Math.floor(9504 / totalDays);
  const daysTotalW = dayW * totalDays;
  const kegW = LANDSCAPE_USABLE_DXA - noW - daysTotalW - ketW;
  const colWidths = [noW, kegW, ...Array(totalDays).fill(dayW), ketW];

  const headerShade = {
    type: ShadingType.CLEAR,
    color: "auto",
    fill: "D9E2F3",
  };
  const tierShade = {
    type: ShadingType.CLEAR,
    color: "auto",
    fill: "EBF1FA",
  };
  const greenShade = {
    type: ShadingType.CLEAR,
    color: "auto",
    fill: MATRIX_ACTIVE_GREEN,
  };

  const dataRows: TableRow[] = [];

  for (const tier of PROGRAM_TIERS) {
    const groupItems = items.filter((p) => resolveProgramTier(p.category) === tier);
    const rowsToRender = groupItems.length > 0 ? groupItems : [null];

    dataRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            columnSpan: totalDays + 3,
            width: { size: LANDSCAPE_USABLE_DXA, type: WidthType.DXA },
            borders: THIN_BORDER,
            shading: tierShade,
            margins: { top: 32, bottom: 32, left: 90, right: 90 },
            children: [
              new Paragraph({
                spacing: { after: 0, line: 220 },
                children: [tRun(tier, { bold: true })],
              }),
            ],
          }),
        ],
      })
    );

    rowsToRender.forEach((item, idx) => {
      const daySet = new Set(item?.days ?? []);
      const statusText = item ? normalizeProkerStatus(item.status) : "";

      dataRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: noW, type: WidthType.DXA },
              borders: THIN_BORDER,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 32, bottom: 32, left: 30, right: 30 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0, line: 220 },
                  children: [tRun(String(idx + 1))],
                }),
              ],
            }),
            new TableCell({
              width: { size: kegW, type: WidthType.DXA },
              borders: THIN_BORDER,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 32, bottom: 32, left: 80, right: 80 },
              children: [
                new Paragraph({
                  spacing: { after: 0, line: 220 },
                  children: [tRun(item?.title ?? "")],
                }),
              ],
            }),
            ...calendar.days.map((day) => {
              const active = Boolean(item && daySet.has(day.dayNumber));
              return new TableCell({
                width: { size: dayW, type: WidthType.DXA },
                borders: THIN_BORDER,
                verticalAlign: VerticalAlign.CENTER,
                shading: active ? greenShade : undefined,
                margins: { top: 32, bottom: 32, left: 10, right: 10 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 0, line: 220 },
                    children: [],
                  }),
                ],
              });
            }),
            new TableCell({
              width: { size: ketW, type: WidthType.DXA },
              borders: THIN_BORDER,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 32, bottom: 32, left: 60, right: 60 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0, line: 220 },
                  children: [tRun(statusText)],
                }),
              ],
            }),
          ],
        })
      );
    });
  }

  const monthLine = `${deriveMonthUpper(settings)} (${calendar.rangeLabel.toUpperCase()})`;

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              height: 16838,
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: { top: 360, bottom: 360, left: 720, right: 720 },
          },
        },
        children: [
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, {
            layout: "landscape",
            compact: true,
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 80, after: 60 },
            children: [tRun("MATRIKS PROGRAM (TIME SCHEDULE)", { bold: true })],
          }),
          buildDxaMetaTable(
            [
              ["KELOMPOK", "111"],
              ["DESA", upperClean(settings.villageName, /^Desa\s+/i)],
              ["KECAMATAN", upperClean(settings.districtName, /^Kecamatan\s+/i)],
              [
                "KABUPATEN/KOTA",
                upperClean(settings.regencyName, /^Kabupaten\s+/i),
              ],
              ["TEMA", upperClean(settings.themeName || "MUNCANG BERDAYA")],
              ["BULAN", monthLine],
            ],
            LANDSCAPE_USABLE_DXA,
            { labelW: 2900, boldLabel: true, compact: true }
          ),
          new Paragraph({ spacing: { before: 60, after: 0 }, children: [] }),
          new Table({
            width: { size: LANDSCAPE_USABLE_DXA, type: WidthType.DXA },
            columnWidths: colWidths,
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                tableHeader: true,
                cantSplit: true,
                children: [
                  new TableCell({
                    rowSpan: 2,
                    width: { size: noW, type: WidthType.DXA },
                    borders: THIN_BORDER,
                    shading: headerShade,
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 50, bottom: 50, left: 30, right: 30 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun("No", { bold: true })],
                      }),
                    ],
                  }),
                  new TableCell({
                    rowSpan: 2,
                    width: { size: kegW, type: WidthType.DXA },
                    borders: THIN_BORDER,
                    shading: headerShade,
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 50, bottom: 50, left: 80, right: 80 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun("Kegiatan", { bold: true })],
                      }),
                    ],
                  }),
                  new TableCell({
                    columnSpan: totalDays,
                    width: { size: daysTotalW, type: WidthType.DXA },
                    borders: THIN_BORDER,
                    shading: headerShade,
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 45, bottom: 45, left: 40, right: 40 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun("Hari ke-", { bold: true })],
                      }),
                    ],
                  }),
                  new TableCell({
                    rowSpan: 2,
                    width: { size: ketW, type: WidthType.DXA },
                    borders: THIN_BORDER,
                    shading: headerShade,
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 50, bottom: 50, left: 60, right: 60 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun("Ket.", { bold: true })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                tableHeader: true,
                cantSplit: true,
                children: calendar.days.map(
                  (day) =>
                    new TableCell({
                      width: { size: dayW, type: WidthType.DXA },
                      borders: THIN_BORDER,
                      shading: headerShade,
                      verticalAlign: VerticalAlign.CENTER,
                      margins: { top: 35, bottom: 35, left: 10, right: 10 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          spacing: { after: 0 },
                          children: [tRun(String(day.dayNumber), { bold: true })],
                        }),
                      ],
                    })
                ),
              }),
              ...dataRows,
            ],
          }),
          new Paragraph({ spacing: { before: 110, after: 0 }, children: [] }),
          buildMatrixSignatureTable(settings, true),
          new Paragraph({
            spacing: { before: 80, after: 0, line: 220 },
            children: [
              tRun("Catatan: ", { bold: true }),
              tRun(
                "Sel berwarna hijau menandakan hari pelaksanaan kegiatan. Kolom Keterangan diisi dengan status program (Selesai, Sedang Berjalan, Belum Berjalan, atau Gagal/Tidak Jadi) dan diperbarui secara berkala."
              ),
            ],
          }),
        ],
      },
    ],
  });

  return deliverDocx(doc, "MATRIKS PROGRAM KKN 111.docx", {
    mode,
    folderKey: "laporan-kegiatan",
  });
}

export async function downloadProgramMatrixDocx(
  settings: SiteSettings,
  items: ProgramKerja[]
) {
  await exportProgramMatrixDocx(settings, items, "download");
}

export async function exportProgramPlanDocx(
  settings: SiteSettings,
  items: ProgramKerja[],
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();

  const headerShade = {
    type: ShadingType.CLEAR,
    color: "auto",
    fill: "D9E2F3",
  };
  const tierShade = {
    type: ShadingType.CLEAR,
    color: "auto",
    fill: "EBF1FA",
  };

  const columns: {
    label: string;
    width: number;
    align: (typeof AlignmentType)[keyof typeof AlignmentType];
  }[] = [
    { label: "No", width: 550, align: AlignmentType.CENTER },
    { label: "Jenis Kegiatan", width: 2150, align: AlignmentType.LEFT },
    { label: "Pencetus Ide / Inisiator", width: 1850, align: AlignmentType.LEFT },
    { label: "Peserta Kegiatan", width: 2150, align: AlignmentType.LEFT },
    { label: "Tempat Kegiatan", width: 1850, align: AlignmentType.LEFT },
    { label: "Biaya Kegiatan", width: 1150, align: AlignmentType.CENTER },
    { label: "Sumber Biaya", width: 1200, align: AlignmentType.CENTER },
    { label: "Lama Kegiatan", width: 1500, align: AlignmentType.LEFT },
    { label: "Keterangan", width: 2998, align: AlignmentType.LEFT },
  ];
  const colWidths = columns.map((c) => c.width);

  const dataRows: TableRow[] = [];

  for (const tier of PROGRAM_TIERS) {
    const groupItems = items.filter((p) => resolveProgramTier(p.category) === tier);
    const rowsToRender = groupItems.length > 0 ? groupItems : [null];

    dataRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            columnSpan: columns.length,
            width: { size: LANDSCAPE_USABLE_DXA, type: WidthType.DXA },
            borders: THIN_BORDER,
            shading: tierShade,
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
            children: [
              new Paragraph({
                spacing: { after: 0 },
                children: [tRun(tier, { bold: true })],
              }),
            ],
          }),
        ],
      })
    );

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

      const values: string[][] = [
        [String(idx + 1)],
        [item?.title ?? ""],
        [item ? item.pic || item.division || "-" : ""],
        splitParagraphLines(item?.targetAudience || "-"),
        [locLabel || "-"],
        [item?.budget?.trim() || "-"],
        [item?.budgetSource?.trim() || "-"],
        [durationLabel || "-"],
        splitParagraphLines(
          item?.output || (item ? normalizeProkerStatus(item.status) : "")
        ),
      ];

      dataRows.push(
        new TableRow({
          cantSplit: true,
          children: values.map((lines, cIdx) => {
            const col = columns[cIdx];
            return new TableCell({
              width: { size: col.width, type: WidthType.DXA },
              borders: THIN_BORDER,
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 65, bottom: 65, left: 80, right: 80 },
              children: lines.map(
                (line, lIdx) =>
                  new Paragraph({
                    alignment: col.align,
                    spacing: {
                      after: lIdx < lines.length - 1 ? 40 : 0,
                      line: 240,
                    },
                    children: [tRun(line)],
                  })
              ),
            });
          }),
        })
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              height: 16838,
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: { top: 620, bottom: 620, left: 720, right: 720 },
          },
        },
        children: [
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, {
            layout: "landscape",
            compact: false,
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 160, after: 140 },
            children: [tRun("RENCANA PROGRAM KKN", { bold: true })],
          }),
          buildDxaMetaTable(
            [
              ["KELOMPOK", "111"],
              ["DESA", upperClean(settings.villageName, /^Desa\s+/i)],
              ["KECAMATAN", upperClean(settings.districtName, /^Kecamatan\s+/i)],
              [
                "KABUPATEN/KOTA",
                upperClean(settings.regencyName, /^Kabupaten\s+/i),
              ],
              ["TEMA", upperClean(settings.themeName || "MUNCANG BERDAYA")],
            ],
            LANDSCAPE_USABLE_DXA,
            { labelW: 2900, boldLabel: true }
          ),
          new Paragraph({ spacing: { before: 120, after: 0 }, children: [] }),
          new Table({
            width: { size: LANDSCAPE_USABLE_DXA, type: WidthType.DXA },
            columnWidths: colWidths,
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                tableHeader: true,
                cantSplit: true,
                children: columns.map(
                  (col) =>
                    new TableCell({
                      width: { size: col.width, type: WidthType.DXA },
                      borders: THIN_BORDER,
                      shading: headerShade,
                      verticalAlign: VerticalAlign.CENTER,
                      margins: { top: 70, bottom: 70, left: 60, right: 60 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          spacing: { after: 0 },
                          children: [tRun(col.label, { bold: true })],
                        }),
                      ],
                    })
                ),
              }),
              ...dataRows,
            ],
          }),
          new Paragraph({ spacing: { before: 280, after: 0 }, children: [] }),
          buildMatrixSignatureTable(settings, false),
        ],
      },
    ],
  });

  return deliverDocx(doc, "RENCANA PROGRAM KKN.docx", {
    mode,
    folderKey: "laporan-kegiatan",
  });
}

export async function downloadProgramPlanDocx(
  settings: SiteSettings,
  items: ProgramKerja[]
) {
  await exportProgramPlanDocx(settings, items, "download");
}

/**
 * TABEL KEGIATAN KELOMPOK (Acuan Kegiatan Non-Formal Mingguan)
 * Uses formal Portrait Kop Surat + Landscape weekly tables if preferred, or clean Portrait 1" margins.
 */
export async function exportGroupAgendaDocx(
  settings: SiteSettings,
  dailyAgenda?: DailyAgendaEntry[],
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const calendar = buildKknCalendar(settings.startDate, settings.endDate);
  const entries = resolveDailyAgenda(dailyAgenda ?? settings.dailyAgenda);
  const byDate = new Map(entries.map((e) => [e.date, e]));

  const weekShade = { type: ShadingType.CLEAR, color: "auto", fill: "D9E2F3" };
  const children: (Paragraph | Table)[] = [
    buildFormalKopSuratTable(settings, logoUnsil, logoKkn, {
      layout: "portrait",
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 220, after: 200 },
      children: [tRun("TABEL KEGIATAN KELOMPOK", { bold: true })],
    }),
  ];

  for (const wk of calendar.weeks) {
    const first = wk.days[0];
    const last = wk.days[wk.days.length - 1];
    const rangeTitle =
      first && last
        ? formatWeekRangeFullId(first.isoDate, last.isoDate)
        : wk.shortRange;
    const dayCount = Math.max(1, wk.days.length);
    const colW = Math.floor(PORTRAIT_USABLE_DXA / dayCount);
    const colWidths = Array(dayCount).fill(colW);
    colWidths[dayCount - 1] = PORTRAIT_USABLE_DXA - colW * (dayCount - 1);

    children.push(
      new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [tRun(rangeTitle, { bold: true })],
      })
    );

    children.push(
      new Table({
        width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
        columnWidths: colWidths,
        layout: TableLayoutType.FIXED,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                columnSpan: dayCount,
                width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
                borders: THIN_BORDER,
                shading: weekShade,
                margins: { top: 70, bottom: 70, left: 80, right: 80 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 0 },
                    children: [
                      tRun(`Minggu Ke-${wk.weekNumber}`, { bold: true }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          new TableRow({
            cantSplit: true,
            children: wk.days.map(
              (d, idx) =>
                new TableCell({
                  width: { size: colWidths[idx], type: WidthType.DXA },
                  borders: THIN_BORDER,
                  margins: { top: 60, bottom: 60, left: 60, right: 60 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { after: 0 },
                      children: [
                        tRun(getFullWeekdayId(d.isoDate), { bold: true }),
                      ],
                    }),
                  ],
                })
            ),
          }),
          new TableRow({
            cantSplit: true,
            children: wk.days.map((d, idx) => {
              const item = byDate.get(d.isoDate);
              const lines = item?.activities?.length ? item.activities : [""];
              return new TableCell({
                width: { size: colWidths[idx], type: WidthType.DXA },
                borders: THIN_BORDER,
                margins: { top: 80, bottom: 120, left: 60, right: 60 },
                children: lines.map(
                  (line, lIdx) =>
                    new Paragraph({
                      spacing: { after: lIdx < lines.length - 1 ? 50 : 0, line: 230 },
                      children: [
                        new TextRun({
                          text: lines.length > 1 ? `- ${line}` : line,
                          font: DOCX_FONT,
                          size: 24,
                        }),
                      ],
                    })
                ),
              });
            }),
          }),
        ],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1080, bottom: 1080, left: 1440, right: 1440 },
          },
        },
        children,
      },
    ],
  });

  return deliverDocx(doc, "TABEL KEGIATAN KELOMPOK.docx", {
    mode,
    folderKey: "laporan-kegiatan",
  });
}

export async function downloadGroupAgendaDocx(
  settings: SiteSettings,
  dailyAgenda?: DailyAgendaEntry[]
) {
  await exportGroupAgendaDocx(settings, dailyAgenda, "download");
}
