"use client";

import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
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

const LANDSCAPE_USABLE_DXA = 15398; // A4 Landscape 16838 - 1440 (0.5 in L/R margins)
const MATRIX_ACTIVE_GREEN = "00B050";

const KOP_BOTTOM_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.SINGLE, size: 18, color: "000000" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

const INVISIBLE_TABLE_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

async function fetchPublicImageBytes(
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

function splitFormalLines(text: string): string[] {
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

function buildFormalKopSuratTable(
  settings: SiteSettings,
  logoUnsil: Uint8Array | null,
  logoKkn: Uint8Array | null,
  compact = false
): Table {
  const colWidths = [2000, 11398, 2000];
  const leftSize = compact ? 74 : 86;
  const rightSize = compact ? 78 : 90;
  const botPad = compact ? 60 : 95;
  const email = settings.email || "kknunsildesamuncang@gmail.com";

  return new Table({
    width: { size: LANDSCAPE_USABLE_DXA, type: WidthType.DXA },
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
            margins: { top: 20, bottom: botPad, left: 60, right: 60 },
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
            margins: { top: 10, bottom: botPad, left: 80, right: 80 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 10, line: 225 },
                children: [
                  smallRun(
                    "KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI",
                    { bold: true, size: compact ? 26 : 28 }
                  ),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 10, line: 225 },
                children: [
                  smallRun("UNIVERSITAS SILIWANGI", {
                    bold: true,
                    size: compact ? 26 : 28,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 20, line: 225 },
                children: [
                  smallRun("KKN 111 MUNCANG", { bold: true, size: 24 }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 215 },
                children: [
                  smallRun(
                    "RT 05 RW 11 Kp. Ciroyom Dusun Ciroyom Desa Muncang",
                    { size: 20 }
                  ),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 215 },
                children: [
                  smallRun("Kecamatan Sodonghilir Kabupaten Tasikmalaya", {
                    size: 20,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 215 },
                children: [smallRun(`Email : ${email}`, { size: 20 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: colWidths[2], type: WidthType.DXA },
            borders: KOP_BOTTOM_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 20, bottom: botPad, left: 60, right: 60 },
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

function buildFormalMetaTable(
  pairs: [string, string][],
  compact = false
): Table {
  const colWidths = [2900, 320, 12178];
  const padY = compact ? 5 : 15;
  const after = compact ? 0 : 20;
  return new Table({
    width: { size: LANDSCAPE_USABLE_DXA, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    borders: INVISIBLE_TABLE_BORDERS,
    rows: pairs.map(
      ([label, value]) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: colWidths[0], type: WidthType.DXA },
              borders: NO_BORDER,
              margins: { top: padY, bottom: padY, left: 0, right: 40 },
              children: [
                new Paragraph({
                  spacing: { after, line: compact ? 220 : 240 },
                  children: [run(label, { bold: true })],
                }),
              ],
            }),
            new TableCell({
              width: { size: colWidths[1], type: WidthType.DXA },
              borders: NO_BORDER,
              margins: { top: padY, bottom: padY, left: 0, right: 40 },
              children: [
                new Paragraph({
                  spacing: { after, line: compact ? 220 : 240 },
                  children: [run(":")],
                }),
              ],
            }),
            new TableCell({
              width: { size: colWidths[2], type: WidthType.DXA },
              borders: NO_BORDER,
              margins: { top: padY, bottom: padY, left: 0, right: 0 },
              children: [
                new Paragraph({
                  spacing: { after, line: compact ? 220 : 240 },
                  children: [run(value)],
                }),
              ],
            }),
          ],
        })
    ),
  });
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
                children: [run("Mengetahui,")],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 225 },
                children: [run("Dosen Pembimbing,")],
              }),
              new Paragraph({
                spacing: { before: sigSpace, after: 0 },
                children: [],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [
                  run(settings.dplShortName || "Ir. Randi Rizal, Ph.D.", {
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
                children: [run("")],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 225 },
                children: [run("Ketua Kelompok,")],
              }),
              new Paragraph({
                spacing: { before: sigSpace, after: 0 },
                children: [],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [
                  run(settings.kordesName || "Budi Adi Saputra", {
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

export async function downloadProgramMatrixDocx(
  settings: SiteSettings,
  items: ProgramKerja[]
) {
  const [logoUnsil, logoKkn] = await Promise.all([
    fetchPublicImageBytes("/images/logo-unsil.png"),
    fetchPublicImageBytes("/images/logo-kelompok.png"),
  ]);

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
                children: [run(tier, { bold: true })],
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
                  children: [run(String(idx + 1))],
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
                  children: [run(item?.title ?? "")],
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
                  children: [run(statusText)],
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
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, true),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 80, after: 60 },
            children: [run("MATRIKS PROGRAM (TIME SCHEDULE)", { bold: true })],
          }),
          buildFormalMetaTable(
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
            true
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
                        children: [run("No", { bold: true })],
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
                        children: [run("Kegiatan", { bold: true })],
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
                        children: [run("Hari ke-", { bold: true })],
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
                        children: [run("Ket.", { bold: true })],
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
                          children: [run(String(day.dayNumber), { bold: true })],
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
              run("Catatan: ", { bold: true }),
              run(
                "Sel berwarna hijau menandakan hari pelaksanaan kegiatan. Kolom Keterangan diisi dengan status program (Selesai, Sedang Berjalan, Belum Berjalan, atau Gagal/Tidak Jadi) dan diperbarui secara berkala."
              ),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, "MATRIKS PROGRAM KKN 111.docx");
}

export async function downloadProgramPlanDocx(
  settings: SiteSettings,
  items: ProgramKerja[]
) {
  const [logoUnsil, logoKkn] = await Promise.all([
    fetchPublicImageBytes("/images/logo-unsil.png"),
    fetchPublicImageBytes("/images/logo-kelompok.png"),
  ]);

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
                children: [run(tier, { bold: true })],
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
        splitFormalLines(item?.targetAudience || "-"),
        [locLabel || "-"],
        [item?.budget?.trim() || "-"],
        [item?.budgetSource?.trim() || "-"],
        [durationLabel || "-"],
        splitFormalLines(item?.output || (item ? normalizeProkerStatus(item.status) : "")),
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
                    children: [run(line)],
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
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, false),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 160, after: 140 },
            children: [run("RENCANA PROGRAM KKN", { bold: true })],
          }),
          buildFormalMetaTable([
            ["KELOMPOK", "111"],
            ["DESA", upperClean(settings.villageName, /^Desa\s+/i)],
            ["KECAMATAN", upperClean(settings.districtName, /^Kecamatan\s+/i)],
            [
              "KABUPATEN/KOTA",
              upperClean(settings.regencyName, /^Kabupaten\s+/i),
            ],
            ["TEMA", upperClean(settings.themeName || "MUNCANG BERDAYA")],
          ]),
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
                          children: [run(col.label, { bold: true })],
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

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, "RENCANA PROGRAM KKN.docx");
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
