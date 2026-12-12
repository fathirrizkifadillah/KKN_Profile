"use client";

import {
  AlignmentType,
  Document,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  VerticalAlign,
  VerticalMergeType,
  WidthType,
} from "docx";
import {
  buildDxaMetaTable,
  buildFormalKopSuratTable,
  deliverDocx,
  type DocxDeliveryMode,
  type DocxDeliveryResult,
  formatIndonesianDateLong,
  formatIndonesianWeekdayAndDate,
  INVISIBLE_TABLE_BORDERS,
  loadKopLogos,
  NO_BORDER,
  PORTRAIT_USABLE_DXA,
  splitParagraphLines,
  THIN_BORDER,
  tRun,
} from "@/lib/docx-shared";
import type { SiteSettings } from "@/types/kkn";

export interface SuratIzinInput {
  memberName: string;
  memberNpm: string;
  startDate: string;
  endDate?: string;
  reason: string;
  letterDate: string;
}

export async function exportSuratIzinDocx(
  settings: SiteSettings,
  input: SuratIzinInput,
  mode: DocxDeliveryMode = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();

  const startInfo = formatIndonesianWeekdayAndDate(input.startDate);
  const hasRange =
    Boolean(input.endDate) &&
    input.endDate!.trim() !== "" &&
    input.endDate !== input.startDate;
  const endInfo = hasRange
    ? formatIndonesianWeekdayAndDate(input.endDate!)
    : null;

  const datePhrase = endInfo
    ? `Pada hari ${startInfo.weekday} tanggal ${startInfo.dateText} sampai dengan hari ${endInfo.weekday} tanggal ${endInfo.dateText}`
    : `Pada hari ${startInfo.weekday || "………"} tanggal ${startInfo.dateText || "……………"}`;

  const cleanReason = (input.reason || "").trim().replace(/\.$/, "");
  const bodyStatement = `${datePhrase} tidak berada di lokasi KKN untuk keperluan ${cleanReason}.`;
  const letterDateLabel = formatIndonesianDateLong(input.letterDate);

  const safeMember = (input.memberName || "Anggota")
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .replace(/\s+/g, "_");
  const filename = `Surat_Izin_${safeMember}_${input.startDate || "KKN111"}.docx`;

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1080, bottom: 1200, left: 1440, right: 1440 },
          },
        },
        children: [
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, {
            layout: "portrait",
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 280, after: 280 },
            children: [
              tRun("IZIN MENINGGALKAN LOKASI KKN", {
                bold: true,
                underline: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { after: 180, line: 276 },
            children: [
              tRun(
                `Yang bertanda tangan di bawah ini Koordinator ${settings.villageName} ${settings.districtName} ${settings.regencyName}`
              ),
            ],
          }),
          new Paragraph({
            spacing: { after: 140 },
            children: [tRun("Menerangkan bahwa :")],
          }),
          buildDxaMetaTable(
            [
              ["Nama Mahasiswa", input.memberName || "-"],
              ["NPM", input.memberNpm || "-"],
            ],
            PORTRAIT_USABLE_DXA,
            { labelW: 2500 }
          ),
          new Paragraph({
            alignment: AlignmentType.BOTH,
            spacing: { before: 200, after: 420, line: 276 },
            children: [tRun(bodyStatement)],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 160 },
            children: [tRun(`Tasikmalaya, ${letterDateLabel}`)],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 720 },
            children: [tRun("Ketua Kelompok,")],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 0 },
            children: [tRun(settings.kordesName, { bold: true })],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 360 },
            children: [tRun(`NPM. ${settings.kordesNpm}`)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 40 },
            children: [tRun("Disetujui oleh :")],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 720 },
            children: [tRun("Dosen Pembimbing,")],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 0 },
            children: [
              tRun(settings.dplShortName || settings.dplName, { bold: true }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 0 },
            children: [tRun(`NIP. ${settings.dplNip}`)],
          }),
        ],
      },
    ],
  });

  return deliverDocx(doc, filename, { mode, folderKey: "surat-izin" });
}

export interface BeritaAcaraInput {
  title: string;
  date: string;
  location: string;
  timeRange: string;
  targetAudience: string;
  participantCount: number;
  description: string;
  partnerRole: string;
  partnerName: string;
  picName: string;
  picNpm: string;
}

export async function exportBeritaAcaraDocx(
  settings: SiteSettings,
  input: BeritaAcaraInput,
  mode: DocxDeliveryMode = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);
  const sigWidths = [4213, 600, 4213];
  const descParagraphs = splitParagraphLines(input.description);

  const safeTitle = (input.title || "Kegiatan")
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .replace(/\s+/g, "_");
  const filename = `BA_${safeTitle}_${input.date || "KKN111"}.docx`;

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1080, bottom: 1200, left: 1440, right: 1440 },
          },
        },
        children: [
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, {
            layout: "portrait",
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 280, after: 280 },
            children: [tRun("BERITA ACARA", { bold: true, underline: true })],
          }),
          new Paragraph({
            spacing: { after: 180, line: 276 },
            children: [
              tRun(
                `Pada hari ini, ${dateInfo.full || "………"} telah dilaksanakan :`
              ),
            ],
          }),
          buildDxaMetaTable(
            [
              ["Nama Kegiatan", input.title || "-"],
              ["Lokasi", input.location || "-"],
              ["Waktu", input.timeRange || "08.00 WIB s.d. selesai"],
              ["Sasaran", input.targetAudience || "Masyarakat Desa Muncang"],
              ["Jumlah Peserta", `${input.participantCount || 0} orang`],
            ],
            PORTRAIT_USABLE_DXA,
            { labelW: 2300 }
          ),
          new Paragraph({
            spacing: { before: 220, after: 100 },
            children: [tRun("Deskripsi Kegiatan:", { bold: true })],
          }),
          ...descParagraphs.map(
            (line) =>
              new Paragraph({
                alignment: AlignmentType.BOTH,
                spacing: { after: 140, line: 276 },
                children: [tRun(line)],
              })
          ),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { before: 280, after: 160 },
            children: [tRun(`Tasikmalaya, ${dateInfo.dateText || "……… 2026"}`)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 180 },
            children: [tRun("Mengetahui,")],
          }),
          new Table({
            width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
            columnWidths: sigWidths,
            layout: TableLayoutType.FIXED,
            borders: INVISIBLE_TABLE_BORDERS,
            rows: [
              new TableRow({
                cantSplit: true,
                children: [
                  new TableCell({
                    width: { size: sigWidths[0], type: WidthType.DXA },
                    borders: NO_BORDER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 760 },
                        children: [
                          tRun(input.partnerRole || "Kepala Desa Muncang"),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          tRun(
                            input.partnerName.trim() ||
                              "………………………………",
                            { bold: Boolean(input.partnerName.trim()) }
                          ),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: sigWidths[1], type: WidthType.DXA },
                    borders: NO_BORDER,
                    children: [new Paragraph({ children: [] })],
                  }),
                  new TableCell({
                    width: { size: sigWidths[2], type: WidthType.DXA },
                    borders: NO_BORDER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 760 },
                        children: [tRun("Penanggung jawab Kegiatan,")],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [tRun(input.picName || "-", { bold: true })],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [tRun(`NPM. ${input.picNpm || "-"}`)],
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

  return deliverDocx(doc, filename, { mode, folderKey: "berita-acara" });
}

export interface DaftarHadirInput {
  title: string;
  date: string;
  location: string;
  timeRange: string;
  sessionNumber: string;
  rowCount: number;
  picName: string;
  picNpm: string;
}

export async function exportDaftarHadirDocx(
  settings: SiteSettings,
  input: DaftarHadirInput,
  mode: DocxDeliveryMode = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);

  const count = Math.max(10, Math.min(60, Number(input.rowCount) || 24));
  const evenCount = count % 2 === 0 ? count : count + 1;

  // Total 9026 DXA across 6 columns (signature uses 2 cols with zig-zag vMerge)
  const colWidths = [510, 2146, 2060, 1510, 1400, 1400];
  const headerShade = { type: ShadingType.CLEAR, color: "auto", fill: "EDF1FA" };

  const tableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: colWidths[0], type: WidthType.DXA },
          borders: THIN_BORDER,
          shading: headerShade,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 70, bottom: 70, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [tRun("No", { bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: colWidths[1], type: WidthType.DXA },
          borders: THIN_BORDER,
          shading: headerShade,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 70, bottom: 70, left: 70, right: 70 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [tRun("Nama", { bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: colWidths[2], type: WidthType.DXA },
          borders: THIN_BORDER,
          shading: headerShade,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 70, bottom: 70, left: 70, right: 70 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [tRun("Alamat / Institusi", { bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: colWidths[3], type: WidthType.DXA },
          borders: THIN_BORDER,
          shading: headerShade,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 70, bottom: 70, left: 60, right: 60 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [tRun("Jabatan", { bold: true })],
            }),
          ],
        }),
        new TableCell({
          columnSpan: 2,
          width: { size: colWidths[4] + colWidths[5], type: WidthType.DXA },
          borders: THIN_BORDER,
          shading: headerShade,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 70, bottom: 70, left: 60, right: 60 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [tRun("Tanda tangan", { bold: true })],
            }),
          ],
        }),
      ],
    }),
  ];

  for (let i = 1; i <= evenCount; i++) {
    const isOdd = i % 2 === 1;
    tableRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: colWidths[0], type: WidthType.DXA },
            borders: THIN_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 90, bottom: 90, left: 30, right: 30 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [tRun(String(i))],
              }),
            ],
          }),
          new TableCell({
            width: { size: colWidths[1], type: WidthType.DXA },
            borders: THIN_BORDER,
            margins: { top: 90, bottom: 90, left: 70, right: 70 },
            children: [new Paragraph({ spacing: { after: 0 }, children: [] })],
          }),
          new TableCell({
            width: { size: colWidths[2], type: WidthType.DXA },
            borders: THIN_BORDER,
            margins: { top: 90, bottom: 90, left: 70, right: 70 },
            children: [new Paragraph({ spacing: { after: 0 }, children: [] })],
          }),
          new TableCell({
            width: { size: colWidths[3], type: WidthType.DXA },
            borders: THIN_BORDER,
            margins: { top: 90, bottom: 90, left: 70, right: 70 },
            children: [new Paragraph({ spacing: { after: 0 }, children: [] })],
          }),
          new TableCell({
            width: { size: colWidths[4], type: WidthType.DXA },
            borders: THIN_BORDER,
            verticalMerge: isOdd
              ? VerticalMergeType.RESTART
              : VerticalMergeType.CONTINUE,
            verticalAlign: VerticalAlign.TOP,
            margins: { top: 60, bottom: 60, left: 60, right: 60 },
            children: [
              new Paragraph({
                spacing: { after: 0 },
                children: isOdd ? [tRun(`${i}.`)] : [],
              }),
            ],
          }),
          new TableCell({
            width: { size: colWidths[5], type: WidthType.DXA },
            borders: THIN_BORDER,
            verticalMerge: isOdd
              ? VerticalMergeType.RESTART
              : VerticalMergeType.CONTINUE,
            verticalAlign: VerticalAlign.TOP,
            margins: { top: 60, bottom: 60, left: 60, right: 60 },
            children: [
              new Paragraph({
                spacing: { after: 0 },
                children: isOdd ? [tRun(`${i + 1}.`)] : [],
              }),
            ],
          }),
        ],
      })
    );
  }

  const sigWidths = [4213, 600, 4213];
  const safeTitle = (input.title || "Kegiatan")
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .replace(/\s+/g, "_");
  const filename = `Daftar_Hadir_${safeTitle}_${input.date || "KKN111"}.docx`;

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
            spacing: { before: 220, after: 180 },
            children: [tRun("DAFTAR HADIR KEGIATAN", { bold: true })],
          }),
          buildDxaMetaTable(
            [
              ["KELOMPOK", "111"],
              ["NAMA KEGIATAN", input.title || "-"],
              ["HARI / TGL", dateInfo.full || "-"],
              ["TEMPAT", input.location || "-"],
              ["WAKTU", input.timeRange || "08.00 WIB s.d. selesai"],
              ["KEGIATAN KE", input.sessionNumber || "-"],
            ],
            PORTRAIT_USABLE_DXA,
            { labelW: 2400, boldLabel: true, compact: true }
          ),
          new Paragraph({ spacing: { before: 140, after: 0 }, children: [] }),
          new Table({
            width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
            columnWidths: colWidths,
            layout: TableLayoutType.FIXED,
            rows: tableRows,
          }),
          new Paragraph({ spacing: { before: 280, after: 0 }, children: [] }),
          new Table({
            width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
            columnWidths: sigWidths,
            layout: TableLayoutType.FIXED,
            borders: INVISIBLE_TABLE_BORDERS,
            rows: [
              new TableRow({
                cantSplit: true,
                children: [
                  new TableCell({
                    width: { size: sigWidths[0], type: WidthType.DXA },
                    borders: NO_BORDER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 680 },
                        children: [tRun("Koordinator Desa,")],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [tRun(settings.kordesName, { bold: true })],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [tRun(`NPM. ${settings.kordesNpm}`)],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: sigWidths[1], type: WidthType.DXA },
                    borders: NO_BORDER,
                    children: [new Paragraph({ children: [] })],
                  }),
                  new TableCell({
                    width: { size: sigWidths[2], type: WidthType.DXA },
                    borders: NO_BORDER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 680 },
                        children: [tRun("Penanggung Jawab,")],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          tRun(input.picName || settings.kordesName, {
                            bold: true,
                          }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          tRun(`NPM. ${input.picNpm || settings.kordesNpm}`),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 260, after: 40 },
            children: [tRun("Mengetahui,")],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 680 },
            children: [tRun("Dosen Pembimbing")],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              tRun(settings.dplShortName || settings.dplName, { bold: true }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [tRun(`NIP. ${settings.dplNip}`)],
          }),
        ],
      },
    ],
  });

  return deliverDocx(doc, filename, { mode, folderKey: "daftar-hadir" });
}

export interface SuratKeluarInput {
  refNumber: string;
  attachment: string;
  subject: string;
  recipient: string;
  recipientPlace: string;
  letterDate: string;
  openingBody: string;
  eventDate: string;
  eventTime: string;
  eventPlace: string;
  eventAgenda?: string;
  closingBody: string;
  secretaryName: string;
  secretaryNpm: string;
}

export async function exportSuratKeluarDocx(
  settings: SiteSettings,
  input: SuratKeluarInput,
  mode: DocxDeliveryMode = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const letterDateLabel = formatIndonesianDateLong(input.letterDate);
  const eventDateInfo = input.eventDate
    ? formatIndonesianWeekdayAndDate(input.eventDate)
    : null;

  const sigWidths = [4213, 600, 4213];
  const openingLines = splitParagraphLines(input.openingBody);
  const closingLines = splitParagraphLines(input.closingBody);

  const eventPairs: [string, string][] = [];
  if (eventDateInfo?.full) eventPairs.push(["Hari, tanggal", eventDateInfo.full]);
  if (input.eventTime.trim()) eventPairs.push(["Waktu", input.eventTime.trim()]);
  if (input.eventPlace.trim()) eventPairs.push(["Tempat", input.eventPlace.trim()]);
  if (input.eventAgenda?.trim()) eventPairs.push(["Acara", input.eventAgenda.trim()]);

  const seqPrefix = (input.refNumber.split("/")[0] || "Surat").replace(
    /[^a-zA-Z0-9-]/g,
    ""
  );
  const safeSubject = (input.subject || "Surat")
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .replace(/\s+/g, "_");
  const filename = `${seqPrefix}._${safeSubject}.docx`;

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1080, bottom: 1200, left: 1440, right: 1440 },
          },
        },
        children: [
          buildFormalKopSuratTable(settings, logoUnsil, logoKkn, {
            layout: "portrait",
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { before: 240, after: 200 },
            children: [tRun(`Tasikmalaya, ${letterDateLabel}`)],
          }),
          buildDxaMetaTable(
            [
              ["Nomor", input.refNumber || "-"],
              ["Lampiran", input.attachment.trim() || "-"],
              ["Perihal", input.subject || "-"],
            ],
            PORTRAIT_USABLE_DXA,
            { labelW: 1600 }
          ),
          new Paragraph({
            spacing: { before: 240, after: 20 },
            children: [tRun("Kepada Yth.")],
          }),
          new Paragraph({
            spacing: { after: 20 },
            children: [tRun(input.recipient || "-", { bold: true })],
          }),
          new Paragraph({
            spacing: { after: 240 },
            children: [tRun(input.recipientPlace.trim() || "Di Tempat")],
          }),
          ...openingLines.map(
            (line) =>
              new Paragraph({
                alignment: AlignmentType.BOTH,
                spacing: { after: 140, line: 276 },
                children: [tRun(line)],
              })
          ),
          ...(eventPairs.length > 0
            ? [
                new Paragraph({ spacing: { before: 40, after: 0 }, children: [] }),
                buildDxaMetaTable(eventPairs, PORTRAIT_USABLE_DXA, {
                  labelW: 2000,
                }),
                new Paragraph({ spacing: { before: 140, after: 0 }, children: [] }),
              ]
            : []),
          ...closingLines.map(
            (line) =>
              new Paragraph({
                alignment: AlignmentType.BOTH,
                spacing: { after: 280, line: 276 },
                children: [tRun(line)],
              })
          ),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 160 },
            children: [tRun("Mengetahui,")],
          }),
          new Table({
            width: { size: PORTRAIT_USABLE_DXA, type: WidthType.DXA },
            columnWidths: sigWidths,
            layout: TableLayoutType.FIXED,
            borders: INVISIBLE_TABLE_BORDERS,
            rows: [
              new TableRow({
                cantSplit: true,
                children: [
                  new TableCell({
                    width: { size: sigWidths[0], type: WidthType.DXA },
                    borders: NO_BORDER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 720 },
                        children: [tRun("Koordinator Desa,")],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [tRun(settings.kordesName, { bold: true })],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [tRun(`NPM. ${settings.kordesNpm}`)],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: sigWidths[1], type: WidthType.DXA },
                    borders: NO_BORDER,
                    children: [new Paragraph({ children: [] })],
                  }),
                  new TableCell({
                    width: { size: sigWidths[2], type: WidthType.DXA },
                    borders: NO_BORDER,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 720 },
                        children: [tRun("Sekretaris,")],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [tRun(input.secretaryName, { bold: true })],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [tRun(`NPM. ${input.secretaryNpm}`)],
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

  return deliverDocx(doc, filename, { mode, folderKey: "surat-keluar" });
}
