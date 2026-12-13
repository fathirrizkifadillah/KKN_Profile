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
import {
  type BeritaAcaraDraft,
  type BeritaAcaraInput,
  isBlankOrDotsPlaceholder,
  resolveBeritaAcaraDraft,
  resolveSuratIzinDraft,
  resolveSuratKeluarDraft,
  type SuratIzinDraft,
  type SuratIzinInput,
  type SuratKeluarDraft,
  type SuratKeluarInput,
} from "@/lib/secretary-drafts";
import type { SiteSettings } from "@/types/kkn";

export type { BeritaAcaraInput, SuratIzinInput, SuratKeluarInput };

export async function exportSuratIzinDocx(
  settings: SiteSettings,
  input: SuratIzinInput | SuratIzinDraft,
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const draft = resolveSuratIzinDraft(settings, input);
  const bodyParagraphs = parseRichParagraphs(draft.bodyParagraphs, {
    autoProseIndent: false,
  });
  const filename = `${draft.filenameBase || "Surat_Izin_KKN111"}.docx`;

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
              tRun(draft.heading || "IZIN MENINGGALKAN LOKASI KKN", {
                bold: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { after: 160, line: 276 },
            children: tRunsFromInline(draft.introParagraph),
          }),
          new Paragraph({
            spacing: { after: 120 },
            children: tRunsFromInline(draft.detailIntroLine),
          }),
          buildDxaMetaTable(
            [
              [draft.memberLabel || "Nama Mahasiswa", draft.memberName || "-"],
              [draft.npmLabel || "NPM", draft.memberNpm || "-"],
            ],
            PORTRAIT_USABLE_DXA,
            { labelW: 2500 }
          ),
          ...bodyParagraphs.map(
            (para, idx) =>
              new Paragraph({
                alignment: AlignmentType.BOTH,
                indent:
                  para.indentLevel > 0
                    ? { firstLine: para.indentLevel * 540 }
                    : undefined,
                spacing: {
                  before: idx === 0 ? 180 : 0,
                  after: idx === bodyParagraphs.length - 1 ? 300 : 120,
                  line: 276,
                },
                children: tRunsFromInline(para.text),
              })
          ),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            keepNext: true,
            spacing: { before: 40, after: 140 },
            children: [tRun(draft.dateLine)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 680 },
            children: [tRun(draft.leaderRole)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 0 },
            children: [tRun(draft.leaderName, { bold: true })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 560 },
            children: [tRun(draft.leaderIdLine)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 40 },
            children: [tRun(draft.approverPrefix)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 680 },
            children: [tRun(draft.approverRole)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 0 },
            children: [tRun(draft.approverName, { bold: true })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 0 },
            children: [tRun(draft.approverIdLine)],
          }),
        ],
      },
    ],
  });

  return deliverDocx(doc, filename, { mode, folderKey: "surat-izin" });
}

export async function exportBeritaAcaraDocx(
  settings: SiteSettings,
  input: BeritaAcaraInput | BeritaAcaraDraft,
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const draft = resolveBeritaAcaraDraft(settings, input);
  const sigWidths = [4363, 300, 4363];
  const descParagraphs = parseRichParagraphs(draft.descriptionBody, {
    autoProseIndent: true,
  });

  const filename = `${draft.filenameBase || "BA_KKN111"}.docx`;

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
            children: [tRun(draft.heading || "BERITA ACARA", { bold: true })],
          }),
          new Paragraph({
            spacing: { after: 160, line: 276 },
            children: tRunsFromInline(draft.introParagraph),
          }),
          buildDxaMetaTable(
            [
              [draft.titleLabel || "1. Nama Kegiatan", draft.title || "-"],
              [draft.locationLabel || "2. Lokasi", draft.location || "-"],
              [draft.timeLabel || "3. Waktu", draft.timeRange || "-"],
              [draft.audienceLabel || "4. Sasaran", draft.targetAudience || "-"],
              [
                draft.participantLabel || "5. Jumlah Peserta",
                draft.participantText || "-",
              ],
              [draft.descriptionLabel || "6. Deskripsi Kegiatan", ""],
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
                        children: [tRun(draft.dateLine)],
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
            children: [tRun(draft.mengetahuiLabel || "Mengetahui,")],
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
                        children: [tRun(draft.leftRole)],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          tRun(draft.leftName.trim() || "………………………………", {
                            bold: !isBlankOrDotsPlaceholder(draft.leftName),
                          }),
                        ],
                      }),
                      ...(draft.leftIdLine.trim()
                        ? [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              children: [tRun(draft.leftIdLine.trim())],
                            }),
                          ]
                        : []),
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
                        children: [tRun(draft.rightRole)],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [tRun(draft.rightName || "-", { bold: true })],
                      }),
                      ...(draft.rightIdLine.trim()
                        ? [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              children: [tRun(draft.rightIdLine.trim())],
                            }),
                          ]
                        : []),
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

export async function exportSuratKeluarDocx(
  settings: SiteSettings,
  input: SuratKeluarInput | SuratKeluarDraft,
  mode: DocxDeliveryInput = "download"
): Promise<DocxDeliveryResult> {
  const { logoUnsil, logoKkn } = await loadKopLogos();
  const draft = resolveSuratKeluarDraft(settings, input);

  const sigWidths = [4363, 300, 4363];
  const openingLines = parseRichParagraphs(draft.openingBody, {
    autoProseIndent: true,
  });
  const closingLines = parseRichParagraphs(draft.closingBody, {
    autoProseIndent: true,
  });

  const eventPairs: [string, string][] = [];
  if (draft.eventDateText.trim())
    eventPairs.push(["Hari, tanggal", draft.eventDateText.trim()]);
  if (draft.eventTime.trim()) eventPairs.push(["Waktu", draft.eventTime.trim()]);
  if (draft.eventPlace.trim())
    eventPairs.push(["Tempat", draft.eventPlace.trim()]);
  if (draft.eventAgenda.trim())
    eventPairs.push(["Acara", draft.eventAgenda.trim()]);

  const filename = `${draft.filenameBase || "Surat_KKN111"}.docx`;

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
            children: [tRun(draft.dateLine)],
          }),
          buildDxaMetaTable(
            [
              ["Nomor", draft.refNumber || "-"],
              ["Lampiran", draft.attachment.trim() || "-"],
              ["Perihal", draft.subject || "-"],
            ],
            PORTRAIT_USABLE_DXA,
            { labelW: 1600 }
          ),
          new Paragraph({
            spacing: { before: 240, after: 20 },
            children: [tRun(draft.recipientPrefix || "Kepada Yth.")],
          }),
          new Paragraph({
            spacing: { after: 20 },
            children: [tRun(draft.recipient || "-", { bold: true })],
          }),
          new Paragraph({
            spacing: { after: 240 },
            children: [tRun(draft.recipientPlace.trim() || "Di Tempat")],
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
                        children: [tRun(draft.leftRole)],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun(draft.leftName, { bold: true })],
                      }),
                      ...(draft.leftIdLine.trim()
                        ? [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              spacing: { after: 0 },
                              children: [tRun(draft.leftIdLine.trim())],
                            }),
                          ]
                        : []),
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
                        children: [tRun(draft.rightRole)],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 0 },
                        children: [tRun(draft.rightName, { bold: true })],
                      }),
                      ...(draft.rightIdLine.trim()
                        ? [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              spacing: { after: 0 },
                              children: [tRun(draft.rightIdLine.trim())],
                            }),
                          ]
                        : []),
                    ],
                  }),
                ],
              }),
            ],
          }),
          ...(draft.bottomPrefix.trim()
            ? [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  keepNext: true,
                  spacing: { before: 200, after: 20 },
                  children: [tRun(draft.bottomPrefix.trim())],
                }),
              ]
            : []),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: {
              before: draft.bottomPrefix.trim() ? 0 : 200,
              after: 620,
            },
            children: [tRun(draft.bottomRole)],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { after: 0 },
            children: [tRun(draft.bottomName, { bold: true })],
          }),
          ...(draft.bottomIdLine.trim()
            ? [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                  children: [tRun(draft.bottomIdLine.trim())],
                }),
              ]
            : []),
        ],
      },
    ],
  });

  return deliverDocx(doc, filename, { mode, folderKey: "surat-keluar" });
}
