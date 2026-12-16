"use client";

import type { CellInput, RowInput } from "jspdf-autotable";
import {
  type DocxDeliveryInput,
  type DocxDeliveryResult,
} from "@/lib/docx-shared";
import { appendAttachmentsToPdf } from "@/lib/export-word-blocks";
import { parseRichParagraphs } from "@/lib/rich-text";
import {
  type BeritaAcaraDraft,
  type BeritaAcaraInput,
  type DaftarHadirDraft,
  type DaftarHadirInput,
  resolveBeritaAcaraDraft,
  resolveDaftarHadirDraft,
  resolveSuratIzinDraft,
  resolveSuratKeluarDraft,
  type SuratIzinDraft,
  type SuratIzinInput,
  type SuratKeluarDraft,
  type SuratKeluarInput,
} from "@/lib/secretary-drafts";
import {
  createFormalPdf,
  deliverPdf,
  drawFormalKopSuratPdf,
  drawHeadingPdf,
  drawMetaPairsPdf,
  drawParagraphPdf,
  drawTwoColumnSignaturePdf,
  ensurePdfSpace,
  loadKopPdfLogos,
  PDF_FONT,
  type PdfKopLogos,
  runAutoTable,
} from "@/lib/pdf-shared";
import type { SiteSettings } from "@/types/kkn";

export async function exportSuratIzinPdf(
  settings: SiteSettings,
  input: SuratIzinInput | SuratIzinDraft,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const draft = resolveSuratIzinDraft(settings, input);
  const bodyParagraphs = parseRichParagraphs(draft.bodyParagraphs, {
    autoProseIndent: false,
  });
  const filename = `${draft.filenameBase || "Surat_Izin_KKN111"}.pdf`;

  const ctx = createFormalPdf("portrait");
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;
  y = drawHeadingPdf(ctx, draft.heading || "IZIN MENINGGALKAN LOKASI KKN", y, {
    align: "center",
    afterGap: 14,
  });

  y = drawParagraphPdf(ctx, draft.introParagraph, y, { afterGap: 6 });
  y = drawParagraphPdf(ctx, draft.detailIntroLine, y, { afterGap: 6 });

  y = drawMetaPairsPdf(
    ctx,
    [
      [draft.memberLabel || "Nama Mahasiswa", draft.memberName || "-"],
      [draft.npmLabel || "NPM", draft.memberNpm || "-"],
    ],
    y,
    { labelWidth: 118, afterGap: 8 }
  );

  for (let i = 0; i < bodyParagraphs.length; i += 1) {
    const para = bodyParagraphs[i];
    y = drawParagraphPdf(ctx, para.text, y, {
      align: "justify",
      firstLineIndentPt: para.indentLevel * 27,
      afterGap: i === bodyParagraphs.length - 1 ? 14 : 6,
    });
  }

  // Right-aligned date, centered Ketua Kelompok, generous breathing room before Dosen Pembimbing (keeps 1 page)
  y = ensurePdfSpace(ctx, y, 212);
  const rightX = ctx.marginX + ctx.contentWidth;
  const centerX = ctx.pageWidth / 2;

  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text(draft.dateLine, rightX, y, { align: "right" });
  y += 18;
  ctx.doc.text(draft.leaderRole, centerX, y, { align: "center" });
  y += 46;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(draft.leaderName, centerX, y, { align: "center" });
  y += 15;
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text(draft.leaderIdLine, centerX, y, { align: "center" });

  y += 42;
  ctx.doc.text(draft.approverPrefix, centerX, y, { align: "center" });
  y += 15;
  ctx.doc.text(draft.approverRole, centerX, y, { align: "center" });
  y += 46;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(draft.approverName, centerX, y, { align: "center" });
  y += 15;
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text(draft.approverIdLine, centerX, y, { align: "center" });

  await appendAttachmentsToPdf(ctx, y + 18, draft.attachments);

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "surat-izin" });
}

export async function exportBeritaAcaraPdf(
  settings: SiteSettings,
  input: BeritaAcaraInput | BeritaAcaraDraft,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const draft = resolveBeritaAcaraDraft(settings, input);
  const descParagraphs = parseRichParagraphs(draft.descriptionBody, {
    autoProseIndent: true,
  });

  const filename = `${draft.filenameBase || "BA_KKN111"}.pdf`;

  const ctx = createFormalPdf("portrait");
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;
  y = drawHeadingPdf(ctx, draft.heading || "BERITA ACARA", y, {
    align: "center",
    afterGap: 14,
  });

  y = drawParagraphPdf(ctx, draft.introParagraph, y, { afterGap: 6 });

  y = drawMetaPairsPdf(
    ctx,
    [
      [draft.titleLabel || "1. Nama Kegiatan", draft.title || "-"],
      [draft.locationLabel || "2. Lokasi", draft.location || "-"],
      [draft.timeLabel || "3. Waktu", draft.timeRange || "-"],
      [draft.audienceLabel || "4. Sasaran", draft.targetAudience || "-"],
      [draft.participantLabel || "5. Jumlah Peserta", draft.participantText || "-"],
      [draft.descriptionLabel || "6. Deskripsi Kegiatan", ""],
    ],
    y,
    { labelWidth: 124, xOffset: 16, afterGap: 4 }
  );

  for (const para of descParagraphs) {
    y = drawParagraphPdf(ctx, para.text, y, {
      align: "justify",
      xOffset: 16,
      maxWidth: ctx.contentWidth - 16,
      firstLineIndentPt: para.indentLevel * 27,
      afterGap: 6,
    });
  }

  y += 12;
  y = drawTwoColumnSignaturePdf(
    ctx,
    {
      roleLines: [draft.leftRole],
      name: draft.leftName.trim() || "………………………………",
      ...(draft.leftIdLine.trim() ? { idLine: draft.leftIdLine.trim() } : {}),
    },
    {
      roleLines: [draft.rightRole],
      name: draft.rightName || "-",
      ...(draft.rightIdLine.trim() ? { idLine: draft.rightIdLine.trim() } : {}),
    },
    y,
    {
      dateHeaderRight: draft.dateLine,
      centerMengetahuiText: draft.mengetahuiLabel.trim(),
      align: "center",
      gapPt: 48,
    }
  );

  await appendAttachmentsToPdf(ctx, y + 16, draft.attachments);

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "berita-acara" });
}

export async function exportDaftarHadirPdf(
  settings: SiteSettings,
  input: DaftarHadirInput | DaftarHadirDraft,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const draft = resolveDaftarHadirDraft(settings, input);
  const rowsToRender =
    draft.rows.length > 0
      ? draft.rows
      : [{ no: "1", name: "", address: "", role: "" }];
  const count = rowsToRender.length;
  const filename = `${draft.filenameBase || "Daftar_Hadir_KKN111"}.pdf`;

  const ctx = createFormalPdf("portrait", {
    marginX: 72,
    marginTop: 54,
    marginBottom: 54,
  });
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;
  y = drawHeadingPdf(ctx, draft.heading || "DAFTAR HADIR KEGIATAN", y, {
    align: "center",
    afterGap: 10,
  });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["KELOMPOK", draft.kelompok || "111"],
      ["NAMA KEGIATAN", draft.title || "-"],
      ["HARI/TGL", draft.dateText || "-"],
      ["TEMPAT", draft.location || "-"],
      ["WAKTU", draft.timeRange || "08.00 WIB s.d. selesai"],
      ["KEGIATAN KE", draft.sessionNumber || "-"],
    ],
    y,
    { labelWidth: 118, boldLabel: true, compact: true, afterGap: 6 }
  );

  // Wider Alamat / Institusi col mirroring [490, 2086, 2240, 1410, 1400, 1400] / 9026
  const w = ctx.contentWidth;
  const c0 = Math.round(w * (490 / 9026));
  const c1 = Math.round(w * (2086 / 9026));
  const c2 = Math.round(w * (2240 / 9026));
  const c3 = Math.round(w * (1410 / 9026));
  const c4 = Math.round(w * (1400 / 9026));
  const c5 = w - (c0 + c1 + c2 + c3 + c4);

  const body: RowInput[] = [];
  for (let idx = 0; idx < count; idx += 1) {
    const i = idx + 1;
    const rowItem = rowsToRender[idx];
    const isOdd = i % 2 === 1;
    const hasPair = isOdd && i < count;
    const row: CellInput[] = [
      {
        content: rowItem.no || String(i),
        styles: { halign: "center", valign: "middle" },
      },
      rowItem.name || "",
      rowItem.address || "",
      rowItem.role || "",
    ];
    if (hasPair) {
      row.push(
        {
          content: `${i}.`,
          rowSpan: 2,
          styles: { valign: "top", halign: "left" },
        },
        {
          content: `${i + 1}.`,
          rowSpan: 2,
          styles: { valign: "top", halign: "left" },
        }
      );
    } else if (isOdd) {
      row.push(
        {
          content: `${i}.`,
          styles: { valign: "top", halign: "left" },
        },
        ""
      );
    }
    body.push(row);
  }

  y = runAutoTable(ctx, {
    startY: y,
    head: [
      [
        "No",
        "Nama",
        "Alamat / Institusi",
        "Jabatan",
        { content: "Tanda tangan", colSpan: 2, styles: { halign: "center" } },
      ],
    ],
    body,
    theme: "grid",
    showHead: "everyPage",
    rowPageBreak: "avoid",
    headStyles: {
      fillColor: [217, 217, 217],
      cellPadding: { top: 5, right: 4, bottom: 5, left: 4 },
    },
    bodyStyles: {
      minCellHeight: 20,
      cellPadding: { top: 4, right: 5, bottom: 4, left: 5 },
    },
    columnStyles: {
      0: { cellWidth: c0, halign: "center" },
      1: { cellWidth: c1 },
      2: { cellWidth: c2 },
      3: { cellWidth: c3 },
      4: { cellWidth: c4 },
      5: { cellWidth: c5 },
    },
  });

  y += 20;
  y = ensurePdfSpace(ctx, y, 195);
  y = drawTwoColumnSignaturePdf(
    ctx,
    {
      roleLines: [draft.leftRole],
      name: draft.leftName,
      ...(draft.leftIdLine.trim() ? { idLine: draft.leftIdLine.trim() } : {}),
    },
    {
      roleLines: [draft.rightRole],
      name: draft.rightName,
      ...(draft.rightIdLine.trim() ? { idLine: draft.rightIdLine.trim() } : {}),
    },
    y,
    { align: "center", gapPt: 46 }
  );

  y += 12;
  y = ensurePdfSpace(ctx, y, 90);
  const centerX = ctx.pageWidth / 2;
  ctx.doc.setFont(PDF_FONT, "normal");
  if (draft.approverPrefix.trim()) {
    ctx.doc.text(draft.approverPrefix.trim(), centerX, y, { align: "center" });
    y += 15;
  }
  ctx.doc.text(draft.approverRole, centerX, y, { align: "center" });
  y += 46;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(draft.approverName, centerX, y, { align: "center" });
  if (draft.approverIdLine.trim()) {
    y += 15;
    ctx.doc.setFont(PDF_FONT, "normal");
    ctx.doc.text(draft.approverIdLine.trim(), centerX, y, { align: "center" });
  }

  await appendAttachmentsToPdf(ctx, y + 18, draft.attachments);

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "daftar-hadir" });
}

export async function exportSuratKeluarPdf(
  settings: SiteSettings,
  input: SuratKeluarInput | SuratKeluarDraft,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const draft = resolveSuratKeluarDraft(settings, input);

  const openingLines = parseRichParagraphs(draft.openingBody, {
    autoProseIndent: true,
  });
  const closingLines = parseRichParagraphs(draft.closingBody, {
    autoProseIndent: true,
  });

  const eventPairs: Array<[string, string]> = [];
  if (draft.eventDateText.trim())
    eventPairs.push(["hari, tanggal", draft.eventDateText.trim()]);
  if (draft.eventTime.trim()) eventPairs.push(["waktu", draft.eventTime.trim()]);
  if (draft.eventPlace.trim())
    eventPairs.push(["tempat", draft.eventPlace.trim()]);
  if (draft.eventAgenda.trim())
    eventPairs.push(["tema", draft.eventAgenda.trim()]);

  const filename = `${draft.filenameBase || "Surat_KKN111"}.pdf`;

  const ctx = createFormalPdf("portrait");
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;

  y = drawParagraphPdf(ctx, draft.dateLine, y, {
    align: "right",
    afterGap: 8,
  });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["Nomor", draft.refNumber || "-"],
      ["Lampiran", draft.attachment.trim() || "-"],
      ["Perihal", draft.subject || "-"],
    ],
    y,
    { labelWidth: 74, compact: true, afterGap: 10 }
  );

  y = drawParagraphPdf(ctx, draft.recipientPrefix || "Kepada Yth.", y, {
    afterGap: 2,
  });
  y = drawParagraphPdf(ctx, draft.recipient || "-", y, {
    bold: true,
    afterGap: 2,
  });
  y = drawParagraphPdf(ctx, draft.recipientPlace.trim() || "Di Tempat", y, {
    afterGap: 12,
  });

  for (const para of openingLines) {
    y = drawParagraphPdf(ctx, para.text, y, {
      align: "justify",
      firstLineIndentPt: para.indentLevel * 27,
      afterGap: 6,
    });
  }

  if (eventPairs.length > 0) {
    y += 4;
    y = drawMetaPairsPdf(ctx, eventPairs, y, {
      labelWidth: 94,
      compact: true,
      afterGap: 6,
    });
  }

  for (let i = 0; i < closingLines.length; i += 1) {
    const para = closingLines[i];
    y = drawParagraphPdf(ctx, para.text, y, {
      align: "justify",
      firstLineIndentPt: para.indentLevel * 27,
      afterGap: i === closingLines.length - 1 ? 12 : 6,
    });
  }

  y = ensurePdfSpace(ctx, y, 195);
  y = drawTwoColumnSignaturePdf(
    ctx,
    {
      roleLines: [draft.leftRole],
      name: draft.leftName,
      ...(draft.leftIdLine.trim() ? { idLine: draft.leftIdLine.trim() } : {}),
    },
    {
      roleLines: [draft.rightRole],
      name: draft.rightName,
      ...(draft.rightIdLine.trim() ? { idLine: draft.rightIdLine.trim() } : {}),
    },
    y,
    { align: "center", gapPt: 42 }
  );

  y += 14;
  y = ensurePdfSpace(ctx, y, 100);
  const centerX = ctx.pageWidth / 2;
  ctx.doc.setFont(PDF_FONT, "normal");
  if (draft.bottomPrefix.trim()) {
    ctx.doc.text(draft.bottomPrefix.trim(), centerX, y, { align: "center" });
    y += 15;
  }
  ctx.doc.text(draft.bottomRole, centerX, y, { align: "center" });
  y += 42;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(draft.bottomName, centerX, y, { align: "center" });
  if (draft.bottomIdLine.trim()) {
    y += 15;
    ctx.doc.setFont(PDF_FONT, "normal");
    ctx.doc.text(draft.bottomIdLine.trim(), centerX, y, { align: "center" });
  }

  await appendAttachmentsToPdf(ctx, y + 18, draft.attachments);

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "surat-keluar" });
}
