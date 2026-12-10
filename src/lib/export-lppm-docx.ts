"use client";

import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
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
import { parseLocation } from "@/lib/location";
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

const FONT = "Times New Roman";
const SIZE = 24; // 12pt in half-points

const NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

const THIN_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  left: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  right: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
};

function run(text: string, opts?: { bold?: boolean; italics?: boolean }) {
  return new TextRun({
    text,
    font: FONT,
    size: SIZE,
    bold: opts?.bold,
    italics: opts?.italics,
  });
}

function formatDayDateId(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

function metaRow(label: string, value: string): TableRow {
  return new TableRow({
    children: [
      new TableCell({
        width: { size: 34, type: WidthType.PERCENTAGE },
        borders: NO_BORDER,
        children: [new Paragraph({ children: [run(label)], spacing: { after: 60 } })],
      }),
      new TableCell({
        width: { size: 4, type: WidthType.PERCENTAGE },
        borders: NO_BORDER,
        children: [new Paragraph({ children: [run(":")], spacing: { after: 60 } })],
      }),
      new TableCell({
        width: { size: 62, type: WidthType.PERCENTAGE },
        borders: NO_BORDER,
        children: [new Paragraph({ children: [run(value)], spacing: { after: 60 } })],
      }),
    ],
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadDailyLogbookDocx(
  settings: SiteSettings,
  journals: JournalEntry[]
) {
  const sorted = [...journals].sort((a, b) => a.date.localeCompare(b.date));

  const bodyRows: TableRow[] =
    sorted.length > 0
      ? sorted.map(
          (entry) =>
            new TableRow({
              children: [
                new TableCell({
                  width: { size: 30, type: WidthType.PERCENTAGE },
                  borders: THIN_BORDER,
                  margins: { top: 100, bottom: 100, left: 140, right: 140 },
                  children: [
                    new Paragraph({
                      children: [run(formatDayDateId(entry.date))],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 70, type: WidthType.PERCENTAGE },
                  borders: THIN_BORDER,
                  margins: { top: 100, bottom: 100, left: 140, right: 140 },
                  children: [
                    new Paragraph({
                      children: [run(entry.title, { bold: true })],
                      spacing: { after: 60 },
                    }),
                    new Paragraph({
                      children: [run(entry.content || entry.summary)],
                    }),
                  ],
                }),
              ],
            })
        )
      : [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 30, type: WidthType.PERCENTAGE },
                borders: THIN_BORDER,
                margins: { top: 120, bottom: 120, left: 140, right: 140 },
                children: [new Paragraph({ children: [run("-")] })],
              }),
              new TableCell({
                width: { size: 70, type: WidthType.PERCENTAGE },
                borders: THIN_BORDER,
                margins: { top: 120, bottom: 120, left: 140, right: 140 },
                children: [
                  new Paragraph({
                    children: [run("Belum ada catatan kegiatan harian.")],
                  }),
                ],
              }),
            ],
          }),
        ];

  const signRow = new TableRow({
    children: [
      new TableCell({
        columnSpan: 2,
        borders: THIN_BORDER,
        margins: { top: 160, bottom: 160, left: 160, right: 160 },
        children: [
          new Paragraph({
            children: [
              run(
                "Diperiksa oleh Pembimbing, tanggal : ………………………………………"
              ),
            ],
            spacing: { after: 120 },
          }),
          new Paragraph({
            children: [
              run("Komentar atau saran tentang kegiatan yang dilaksanakan :"),
            ],
            spacing: { after: 320 },
          }),
          new Paragraph({
            children: [run("Tanda tangan Pembimbing :")],
            spacing: { after: 560 },
          }),
          new Paragraph({
            children: [run(settings.dplShortName || settings.dplName, { bold: true })],
            spacing: { after: 40 },
          }),
          new Paragraph({
            children: [run(`NIP. ${settings.dplNip}`)],
          }),
        ],
      }),
    ],
  });

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 280 },
            children: [run("KEGIATAN HARIAN KELOMPOK", { bold: true })],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              metaRow("Kelompok", "111"),
              metaRow("Desa", settings.villageName.replace(/^Desa\s+/i, "")),
              metaRow("Kecamatan", settings.districtName.replace(/^Kecamatan\s+/i, "")),
              metaRow("Kabupaten", settings.regencyName.replace(/^Kabupaten\s+/i, "")),
              metaRow("Tema", settings.themeName || "Belum ditentukan"),
            ],
          }),
          new Paragraph({ spacing: { after: 200 }, children: [] }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({
                    width: { size: 30, type: WidthType.PERCENTAGE },
                    borders: THIN_BORDER,
                    margins: { top: 100, bottom: 100, left: 140, right: 140 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [run("Hari/Tanggal", { bold: true })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 70, type: WidthType.PERCENTAGE },
                    borders: THIN_BORDER,
                    margins: { top: 100, bottom: 100, left: 140, right: 140 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          run("Uraian Tentang Kegiatan", { bold: true }),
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

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, "Kegiatan_Harian_Kelompok_111_Desa_Muncang.docx");
}

export async function downloadWeeklyReportDocx(
  settings: SiteSettings,
  report: WeeklyReport
) {
  function sectionParagraphs(title: string, body: string): Paragraph[] {
    const lines = (body || "Belum ada").split("\n").filter((l) => l.trim().length > 0);
    return [
      new Paragraph({
        spacing: { before: 200, after: 80 },
        children: [run(title, { bold: true })],
      }),
      ...(lines.length > 0
        ? lines.map(
            (line) =>
              new Paragraph({
                indent: { left: 360 },
                spacing: { after: 60 },
                children: [run(line)],
              })
          )
        : [
            new Paragraph({
              indent: { left: 360 },
              spacing: { after: 60 },
              children: [run("Belum ada")],
            }),
          ]),
    ];
  }

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 280 },
            children: [run("LAPORAN MINGGUAN KELOMPOK", { bold: true })],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              metaRow("Kelompok KKN", "111"),
              metaRow(
                "Lokasi",
                `${settings.villageName}, ${settings.districtName}, ${settings.regencyName}`
              ),
              metaRow("Tema KKN", settings.themeName || "Belum ditentukan"),
              metaRow(
                "Jumlah Peserta KKN per Kelompok",
                String(report.participantCount)
              ),
              metaRow(
                "Laporan berkala minggu ke",
                report.weekNumber === 0 ? "Pra-KKN" : String(report.weekNumber)
              ),
            ],
          }),
          ...sectionParagraphs(
            "1. Program KKN yang telah dilaksanakan",
            report.programsExecuted
          ),
          ...sectionParagraphs(
            "2. Tingkat pencapaian pelaksanaan program KKN",
            report.achievementLevel
          ),
          ...sectionParagraphs(
            "3. Kendala dalam pelaksanaan program dan upaya pemecahan masalah (problem solving) yang dilakukan :",
            report.obstaclesAndSolutions
          ),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { before: 420, after: 120 },
            children: [run(`Tasikmalaya, ${report.signDate || "………………… 2026"}`)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 180 },
            children: [run("Mengetahui,")],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    borders: NO_BORDER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 720 },
                        children: [run("Dosen Pembimbing")],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          run(settings.dplShortName || settings.dplName, {
                            bold: true,
                          }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [run(`NIP. ${settings.dplNip}`)],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    borders: NO_BORDER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 720 },
                        children: [run("Koordinator Desa")],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [run(settings.kordesName, { bold: true })],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [run(`NPM. ${settings.kordesNpm}`)],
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

  const blob = await Packer.toBlob(doc);
  const label =
    report.weekNumber === 0 ? "Pra-KKN" : `Ke-${report.weekNumber}`;
  triggerDownload(blob, `Laporan_Mingguan_${label}_KKN_111_Desa_Muncang.docx`);
}

function smallRun(
  text: string,
  opts?: { bold?: boolean; italics?: boolean; size?: number }
) {
  return new TextRun({
    text,
    font: FONT,
    size: opts?.size ?? 16, // 8pt default for dense landscape matrices
    bold: opts?.bold,
    italics: opts?.italics,
  });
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

function buildCompactMetaTable(rows: [string, string][]): Table {
  return new Table({
    width: { size: 65, type: WidthType.PERCENTAGE },
    rows: rows.map(
      ([label, val]) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 34, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                new Paragraph({
                  children: [smallRun(label, { size: 18 })],
                  spacing: { after: 30 },
                }),
              ],
            }),
            new TableCell({
              width: { size: 4, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                new Paragraph({
                  children: [smallRun(":", { size: 18 })],
                  spacing: { after: 30 },
                }),
              ],
            }),
            new TableCell({
              width: { size: 62, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                new Paragraph({
                  children: [smallRun(val, { size: 18 })],
                  spacing: { after: 30 },
                }),
              ],
            }),
          ],
        })
    ),
  });
}

function buildMatrixSignatureTable(settings: SiteSettings): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [smallRun("Mengetahui,", { size: 18 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 640 },
                children: [smallRun("Dosen Pembimbing", { size: 18 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  smallRun(settings.dplShortName || settings.dplName, {
                    bold: true,
                    size: 18,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [smallRun("", { size: 18 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 640 },
                children: [smallRun("Ketua Kelompok,", { size: 18 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  smallRun(settings.kordesName, { bold: true, size: 18 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

export async function downloadProgramMatrixDocx(
  settings: SiteSettings,
  items: ProgramKerja[]
) {
  const calendar = buildKknCalendar(settings.startDate, settings.endDate);
  const totalDays = calendar.days.length;
  const headerShade = {
    type: ShadingType.CLEAR,
    color: "auto",
    fill: "D9E2EC",
  };
  const tierShade = {
    type: ShadingType.CLEAR,
    color: "auto",
    fill: "EDF2F7",
  };
  const markShade = {
    type: ShadingType.CLEAR,
    color: "auto",
    fill: "42141A",
  };

  const dataRows: TableRow[] = [];

  for (const tier of PROGRAM_TIERS) {
    const groupItems = items.filter((p) => resolveProgramTier(p.category) === tier);
    const rowsToRender =
      groupItems.length > 0
        ? groupItems
        : [null, null, null];

    dataRows.push(
      new TableRow({
        children: [
          new TableCell({
            columnSpan: totalDays + 3,
            borders: THIN_BORDER,
            shading: tierShade,
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
            children: [
              new Paragraph({
                children: [smallRun(tier, { bold: true, size: 16 })],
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
          children: [
            new TableCell({
              borders: THIN_BORDER,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 50, bottom: 50, left: 40, right: 40 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [smallRun(String(idx + 1), { size: 15 })],
                }),
              ],
            }),
            new TableCell({
              borders: THIN_BORDER,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 50, bottom: 50, left: 80, right: 80 },
              children: [
                new Paragraph({
                  children: [smallRun(item?.title ?? "", { size: 15 })],
                }),
              ],
            }),
            ...calendar.days.map((day) => {
              const active = Boolean(item && daySet.has(day.dayNumber));
              return new TableCell({
                borders: THIN_BORDER,
                verticalAlign: VerticalAlign.CENTER,
                shading: active ? markShade : undefined,
                margins: { top: 40, bottom: 40, left: 20, right: 20 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: active ? "✓" : "",
                        font: FONT,
                        size: 14,
                        bold: true,
                        color: "FFFFFF",
                      }),
                    ],
                  }),
                ],
              });
            }),
            new TableCell({
              borders: THIN_BORDER,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 50, bottom: 50, left: 60, right: 60 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [smallRun(statusText, { size: 14 })],
                }),
              ],
            }),
          ],
        })
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 160 },
            children: [
              smallRun("MATRIKS PROGRAM (TIME SCHEDULE)", {
                bold: true,
                size: 22,
              }),
            ],
          }),
          buildCompactMetaTable([
            ["KELOMPOK", "111"],
            ["DESA", upperClean(settings.villageName, /^Desa\s+/i)],
            ["KECAMATAN", upperClean(settings.districtName, /^Kecamatan\s+/i)],
            ["KABUPATEN/KOTA", upperClean(settings.regencyName, /^Kabupaten\s+/i)],
            ["TEMA", upperClean(settings.themeName || "MUNCANG BERDAYA")],
            ["BULAN", deriveMonthUpper(settings)],
          ]),
          new Paragraph({ spacing: { after: 120 }, children: [] }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({
                    rowSpan: 2,
                    width: { size: 4, type: WidthType.PERCENTAGE },
                    borders: THIN_BORDER,
                    shading: headerShade,
                    verticalAlign: VerticalAlign.CENTER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [smallRun("No", { bold: true, size: 16 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    rowSpan: 2,
                    width: { size: 22, type: WidthType.PERCENTAGE },
                    borders: THIN_BORDER,
                    shading: headerShade,
                    verticalAlign: VerticalAlign.CENTER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [smallRun("Kegiatan", { bold: true, size: 16 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    columnSpan: totalDays,
                    borders: THIN_BORDER,
                    shading: headerShade,
                    verticalAlign: VerticalAlign.CENTER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [smallRun("Hari ke-", { bold: true, size: 16 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    rowSpan: 2,
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    borders: THIN_BORDER,
                    shading: headerShade,
                    verticalAlign: VerticalAlign.CENTER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [smallRun("Ket.", { bold: true, size: 16 })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                tableHeader: true,
                children: calendar.days.map(
                  (day) =>
                    new TableCell({
                      borders: THIN_BORDER,
                      shading: headerShade,
                      verticalAlign: VerticalAlign.CENTER,
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [
                            smallRun(String(day.dayNumber), {
                              bold: true,
                              size: 13,
                            }),
                          ],
                        }),
                      ],
                    })
                ),
              }),
              ...dataRows,
            ],
          }),
          new Paragraph({ spacing: { before: 260 }, children: [] }),
          buildMatrixSignatureTable(settings),
          new Paragraph({
            spacing: { before: 220 },
            children: [smallRun("Catatan:", { bold: true, size: 14 })],
          }),
          new Paragraph({
            children: [
              smallRun(
                "Keterangan diisi dengan status program, misalnya: selesai, sedang berjalan, belum berjalan, atau gagal/tidak jadi. Status diperbarui setiap hari atau ketika program telah dikerjakan.",
                { size: 13 }
              ),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, "MATRIKS_PROGRAM_KKN_111_Desa_Muncang.docx");
}

export async function downloadProgramPlanDocx(
  settings: SiteSettings,
  items: ProgramKerja[]
) {
  const headerShade = {
    type: ShadingType.CLEAR,
    color: "auto",
    fill: "D9D9D9",
  };
  const tierShade = {
    type: ShadingType.CLEAR,
    color: "auto",
    fill: "F2F2F2",
  };

  const columns: { label: string; width: number }[] = [
    { label: "No", width: 4 },
    { label: "Jenis Kegiatan", width: 18 },
    { label: "Pencetus Ide/ Inisiator Kegiatan", width: 13 },
    { label: "Peserta Kegiatan", width: 12 },
    { label: "Tempat Kegiatan", width: 12 },
    { label: "Biaya Kegiatan", width: 10 },
    { label: "Sumber Biaya", width: 10 },
    { label: "Lama Kegiatan", width: 9 },
    { label: "Keterangan", width: 12 },
  ];

  const dataRows: TableRow[] = [];

  for (const tier of PROGRAM_TIERS) {
    const groupItems = items.filter((p) => resolveProgramTier(p.category) === tier);
    const rowsToRender =
      groupItems.length > 0
        ? groupItems
        : [null, null, null];

    dataRows.push(
      new TableRow({
        children: [
          new TableCell({
            columnSpan: columns.length,
            borders: THIN_BORDER,
            shading: tierShade,
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
            children: [
              new Paragraph({
                children: [smallRun(tier, { bold: true, size: 17 })],
              }),
            ],
          }),
        ],
      })
    );

    rowsToRender.forEach((item, idx) => {
      const locLabel = item ? parseLocation(item.targetLocation).label : "";
      const durationLabel = item
        ? item.schedule ||
          (item.days.length > 0 ? `${item.days.length} hari` : "Pra-KKN")
        : "";
      const noteLabel = item
        ? item.output || normalizeProkerStatus(item.status)
        : "";

      const values = [
        String(idx + 1),
        item?.title ?? "",
        item ? item.pic || item.division : "",
        item?.targetAudience ?? "",
        locLabel,
        item?.budget ?? "",
        item?.budgetSource ?? "",
        durationLabel,
        noteLabel,
      ];

      dataRows.push(
        new TableRow({
          children: values.map((val, cIdx) =>
            new TableCell({
              width: { size: columns[cIdx].width, type: WidthType.PERCENTAGE },
              borders: THIN_BORDER,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 60, bottom: 60, left: 80, right: 80 },
              children: [
                new Paragraph({
                  alignment:
                    cIdx === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
                  children: [smallRun(val, { size: 16 })],
                }),
              ],
            })
          ),
        })
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 160 },
            children: [
              smallRun("RENCANA PROGRAM KKN", { bold: true, size: 22 }),
            ],
          }),
          buildCompactMetaTable([
            ["KELOMPOK", "111"],
            ["DESA", upperClean(settings.villageName, /^Desa\s+/i)],
            ["KECAMATAN", upperClean(settings.districtName, /^Kecamatan\s+/i)],
            ["KABUPATEN/KOTA", upperClean(settings.regencyName, /^Kabupaten\s+/i)],
            ["TEMA", upperClean(settings.themeName || "MUNCANG BERDAYA")],
          ]),
          new Paragraph({ spacing: { after: 120 }, children: [] }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                tableHeader: true,
                children: columns.map(
                  (col) =>
                    new TableCell({
                      width: { size: col.width, type: WidthType.PERCENTAGE },
                      borders: THIN_BORDER,
                      shading: headerShade,
                      verticalAlign: VerticalAlign.CENTER,
                      margins: { top: 80, bottom: 80, left: 60, right: 60 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [
                            smallRun(col.label, { bold: true, size: 16 }),
                          ],
                        }),
                      ],
                    })
                ),
              }),
              ...dataRows,
            ],
          }),
          new Paragraph({ spacing: { before: 320 }, children: [] }),
          buildMatrixSignatureTable(settings),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, "RENCANA_PROGRAM_KKN_111_Desa_Muncang.docx");
}

/**
 * TABEL KEGIATAN KELOMPOK (Acuan Kegiatan Non-Formal Mingguan)
 * Matches the group's weekly Saturday–Friday calendar table layout.
 */
export async function downloadGroupAgendaDocx(
  settings: SiteSettings,
  dailyAgenda?: DailyAgendaEntry[]
) {
  const calendar = buildKknCalendar(settings.startDate, settings.endDate);
  const entries = resolveDailyAgenda(dailyAgenda ?? settings.dailyAgenda);
  const byDate = new Map(entries.map((e) => [e.date, e]));

  const weekShade = { type: ShadingType.CLEAR, color: "auto", fill: "D9E2F3" };
  const children: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 280 },
      children: [run("TABEL KEGIATAN KELOMPOK", { bold: true })],
    }),
  ];

  for (const wk of calendar.weeks) {
    const first = wk.days[0];
    const last = wk.days[wk.days.length - 1];
    const rangeTitle =
      first && last
        ? formatWeekRangeFullId(first.isoDate, last.isoDate)
        : wk.shortRange;
    const colWidth = Math.floor(100 / Math.max(1, wk.days.length));

    children.push(
      new Paragraph({
        spacing: { before: 180, after: 80 },
        children: [run(rangeTitle)],
      })
    );

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                columnSpan: wk.days.length,
                borders: THIN_BORDER,
                shading: weekShade,
                margins: { top: 80, bottom: 80, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      run(`Minggu Ke-${wk.weekNumber}`, { bold: true }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          new TableRow({
            children: wk.days.map(
              (d) =>
                new TableCell({
                  width: { size: colWidth, type: WidthType.PERCENTAGE },
                  borders: THIN_BORDER,
                  margins: { top: 70, bottom: 70, left: 80, right: 80 },
                  children: [
                    new Paragraph({
                      children: [run(getFullWeekdayId(d.isoDate))],
                    }),
                  ],
                })
            ),
          }),
          new TableRow({
            children: wk.days.map((d) => {
              const item = byDate.get(d.isoDate);
              const lines = item?.activities?.length ? item.activities : [""];
              return new TableCell({
                width: { size: colWidth, type: WidthType.PERCENTAGE },
                borders: THIN_BORDER,
                margins: { top: 90, bottom: 140, left: 80, right: 80 },
                children: lines.map(
                  (line, idx) =>
                    new Paragraph({
                      spacing: { after: idx < lines.length - 1 ? 60 : 0 },
                      children: [
                        run(lines.length > 1 ? `• ${line}` : line),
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
            margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, "TABEL_KEGIATAN_KELOMPOK_KKN111_Muncang.docx");
}
