"use client";

import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { JournalEntry, SiteSettings, WeeklyReport } from "@/types/kkn";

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
