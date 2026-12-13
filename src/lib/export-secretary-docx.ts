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
  type DocxDeliveryInput,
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
  tRunsFromInline,
} from "@/lib/docx-shared";
import { parseRichParagraphs } from "@/lib/rich-text";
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
  mode: DocxDeliveryInput = "download"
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
            spacing: { before: 240, after: 240 },
            children: [
              tRun("IZIN MENINGGALKAN LOKASI KKN", {
                bold: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { after: 160, line: 276 },
            children: [
              tRun(
                `Yang bertanda tangan di bawah ini Koordinator ${settings.villageName} ${settings.districtName} ${settings.regencyName}`
              ),
            ],
          }),
          new Paragraph({
            spacing: { after: 120 },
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
            spacing: { before: 180, after: 300, line: 276 },
            children: tRunsFromInline(bodyStatement),
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            keepNext: true,
            spacing: { before: 40, after: 140 },
            children: [tRun(`Tasikmalaya, ${letterDateLabel}`)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 680 },
            children: [tRun("Ketua Kelompok,")],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 0 },
            children: [tRun(settings.kordesName, { bold: true })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 560 },
            children: [tRun(`NPM. ${settings.kordesNpm}`)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 40 },
            children: [tRun("Disetujui oleh :")],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 680 },
            children: [tRun("Dosen Pembimbing,")],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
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
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);
  const sigWidths = [4363, 300, 4363];
  const descParagraphs = parseRichParagraphs(input.description, {
    autoProseIndent: true,
  });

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
            spacing: { before: 240, after: 240 },
            children: [tRun("BERITA ACARA", { bold: true })],
          }),
          new Paragraph({
            spacing: { after: 160, line: 276 },
            children: [
              tRun(
                `Pada hari ini, ${dateInfo.full || "………"} telah dilaksanakan :`
              ),
            ],
          }),
          buildDxaMetaTable(
            [
              ["1. Nama Kegiatan", input.title || "-"],
              ["2. Lokasi", input.location || "-"],
              ["3. Waktu", input.timeRange || "08.00 WIB s.d. selesai"],
              ["4. Sasaran", input.targetAudience || "Masyarakat Desa Muncang"],
              ["5. Jumlah Peserta", `${input.participantCount || 0} orang`],
              ["6. Deskripsi Kegiatan", ""],
            ],
            PORTRAIT_USABLE_DXA,
            { labelW: 2450, indentLeft: 320 }
          ),
          new Paragraph({ spacing: { before: 60, after: 0 }, children: [] }),
          ...descParagraphs.map(
            (para) =>
              new Paragraph({
                alignment: AlignmentType.BOTH,
                indent: {
                  left: 320,
                  ...(para.indentLevel > 0
                    ? { firstLine: para.indentLevel * 540 }
                    : {}),
                },
                spacing: { after: 120, line: 276 },
                children: tRunsFromInline(para.text),
              })
          ),
          new Paragraph({ spacing: { before: 180, after: 0 }, children: [] }),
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
                    children: [new Paragraph({ children: [] })],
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
                        spacing: { after: 80 },
                        children: [
                          tRun(
                            `Tasikmalaya, ${dateInfo.dateText || "……… 2026"}`
                          ),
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
            spacing: { after: 140 },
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
                        spacing: { after: 740 },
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
                        spacing: { after: 740 },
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
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);

  const count = Math.max(2, Math.min(120, Math.round(Number(input.rowCount) || 24)));

  // Total 9026 DXA across 6 columns (wider Alamat / Institusi so header wraps cleanly)
  const colWidths = [490, 2086, 2240, 1410, 1400, 1400];
  const headerShade = { type: ShadingType.CLEAR, color: "auto", fill: "D9D9D9" };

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

  for (let i = 1; i <= count; i++) {
    const isOdd = i % 2 === 1;
    const hasPair = isOdd && i < count;
    const leftMerge = hasPair
      ? VerticalMergeType.RESTART
      : isOdd
        ? undefined
        : VerticalMergeType.CONTINUE;
    const rightMerge = hasPair
      ? VerticalMergeType.RESTART
      : isOdd
        ? undefined
        : VerticalMergeType.CONTINUE;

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
            ...(leftMerge ? { verticalMerge: leftMerge } : {}),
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
            ...(rightMerge ? { verticalMerge: rightMerge } : {}),
            verticalAlign: VerticalAlign.TOP,
            margins: { top: 60, bottom: 60, left: 60, right: 60 },
            children: [
              new Paragraph({
                spacing: { after: 0 },
                children: hasPair ? [tRun(`${i + 1}.`)] : [],
              }),
            ],
          }),
        ],
      })
    );
  }

  const sigWidths = [4363, 300, 4363];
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
              ["HARI/TGL", dateInfo.full || "-"],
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
                        children: [tRun("Koordinator Desa")],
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
                        children: [tRun("Penanggung Jawab")],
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
  picName?: string;
  picNpm?: string;
  secretaryName: string;
  secretaryNpm: string;
}

export async function exportSuratKeluarDocx(
  settings: SiteSettings,
  input: SuratKeluarInput,
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const letterDateLabel = formatIndonesianDateLong(input.letterDate);
  const eventDateInfo = input.eventDate
    ? formatIndonesianWeekdayAndDate(input.eventDate)
    : null;

  const resolvedPicName = (input.picName || "").trim() || settings.kordesName;
  const resolvedPicNpm = (input.picNpm || "").trim() || settings.kordesNpm;
  const sigWidths = [4363, 300, 4363];
  const openingLines = parseRichParagraphs(input.openingBody, {
    autoProseIndent: true,
  });
  const closingLines = parseRichParagraphs(input.closingBody, {
    autoProseIndent: true,
  });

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
            (para) =>
              new Paragraph({
                alignment: AlignmentType.BOTH,
                indent:
                  para.indentLevel > 0
                    ? { firstLine: para.indentLevel * 540 }
                    : undefined,
                spacing: { after: 140, line: 276 },
                children: tRunsFromInline(para.text),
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
            (para, idx) =>
              new Paragraph({
                alignment: AlignmentType.BOTH,
                indent:
                  para.indentLevel > 0
                    ? { firstLine: para.indentLevel * 540 }
                    : undefined,
                spacing: {
                  after: idx === closingLines.length - 1 ? 220 : 120,
                  line: 276,
                },
                children: tRunsFromInline(para.text),
              })
          ),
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
                        spacing: { after: 620 },
                        children: [tRun("Penanggung Jawab")],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun(resolvedPicName, { bold: true })],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun(`NPM. ${resolvedPicNpm}`)],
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
                        spacing: { after: 620 },
                        children: [tRun("Sekretaris")],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun(input.secretaryName, { bold: true })],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun(`NPM. ${input.secretaryNpm}`)],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { before: 200, after: 20 },
            children: [tRun("Mengetahui,")],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 620 },
            children: [tRun("Ketua Kelompok,")],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 0 },
            children: [tRun(settings.kordesName, { bold: true })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 0 },
            children: [tRun(`NPM. ${settings.kordesNpm}`)],
          }),
        ],
      },
    ],
  });

  return deliverDocx(doc, filename, { mode, folderKey: "surat-keluar" });
}
