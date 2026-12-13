"use client";

import type { CellInput, RowInput } from "jspdf-autotable";
import {
  type DocxDeliveryInput,
  type DocxDeliveryResult,
  formatIndonesianDateLong,
  formatIndonesianWeekdayAndDate,
} from "@/lib/docx-shared";
import { parseRichParagraphs } from "@/lib/rich-text";
import type {
  BeritaAcaraInput,
  DaftarHadirInput,
  SuratIzinInput,
  SuratKeluarInput,
} from "@/lib/export-secretary-docx";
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
  input: SuratIzinInput,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);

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
  const filename = `Surat_Izin_${safeMember}_${input.startDate || "KKN111"}.pdf`;

  const ctx = createFormalPdf("portrait");
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;
  y = drawHeadingPdf(ctx, "IZIN MENINGGALKAN LOKASI KKN", y, {
    align: "center",
    afterGap: 14,
  });

  y = drawParagraphPdf(
    ctx,
    `Yang bertanda tangan di bawah ini Koordinator ${settings.villageName} ${settings.districtName} ${settings.regencyName}`,
    y,
    { afterGap: 6 }
  );
  y = drawParagraphPdf(ctx, "Menerangkan bahwa :", y, { afterGap: 6 });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["Nama Mahasiswa", input.memberName || "-"],
      ["NPM", input.memberNpm || "-"],
    ],
    y,
    { labelWidth: 118, afterGap: 8 }
  );

  y = drawParagraphPdf(ctx, bodyStatement, y, {
    align: "justify",
    afterGap: 14,
  });

  // Right-aligned date, centered Ketua Kelompok, generous breathing room before Dosen Pembimbing (keeps 1 page)
  y = ensurePdfSpace(ctx, y, 212);
  const rightX = ctx.marginX + ctx.contentWidth;
  const centerX = ctx.pageWidth / 2;

  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text(`Tasikmalaya, ${letterDateLabel}`, rightX, y, {
    align: "right",
  });
  y += 18;
  ctx.doc.text("Ketua Kelompok,", centerX, y, { align: "center" });
  y += 46;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(settings.kordesName, centerX, y, { align: "center" });
  y += 15;
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text(`NPM. ${settings.kordesNpm}`, centerX, y, {
    align: "center",
  });

  y += 42;
  ctx.doc.text("Disetujui oleh :", centerX, y, { align: "center" });
  y += 15;
  ctx.doc.text("Dosen Pembimbing,", centerX, y, { align: "center" });
  y += 46;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(settings.dplShortName || settings.dplName, centerX, y, {
    align: "center",
  });
  y += 15;
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text(`NIP. ${settings.dplNip}`, centerX, y, { align: "center" });

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "surat-izin" });
}

export async function exportBeritaAcaraPdf(
  settings: SiteSettings,
  input: BeritaAcaraInput,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);
  const descParagraphs = parseRichParagraphs(input.description, {
    autoProseIndent: true,
  });

  const safeTitle = (input.title || "Kegiatan")
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .replace(/\s+/g, "_");
  const filename = `BA_${safeTitle}_${input.date || "KKN111"}.pdf`;

  const ctx = createFormalPdf("portrait");
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;
  y = drawHeadingPdf(ctx, "BERITA ACARA", y, {
    align: "center",
    afterGap: 14,
  });

  y = drawParagraphPdf(
    ctx,
    `Pada hari ini, ${dateInfo.full || "………"} telah dilaksanakan :`,
    y,
    { afterGap: 6 }
  );

  y = drawMetaPairsPdf(
    ctx,
    [
      ["1. Nama Kegiatan", input.title || "-"],
      ["2. Lokasi", input.location || "-"],
      ["3. Waktu", input.timeRange || "08.00 WIB s.d. selesai"],
      ["4. Sasaran", input.targetAudience || "Masyarakat Desa Muncang"],
      ["5. Jumlah Peserta", `${input.participantCount || 0} orang`],
      ["6. Deskripsi Kegiatan", ""],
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
  drawTwoColumnSignaturePdf(
    ctx,
    {
      roleLines: [input.partnerRole || "Kepala Desa Muncang"],
      name: input.partnerName.trim() || "………………………………",
    },
    {
      roleLines: ["Penanggung jawab Kegiatan,"],
      name: input.picName || "-",
      idLine: `NPM. ${input.picNpm || "-"}`,
    },
    y,
    {
      dateHeaderRight: `Tasikmalaya, ${dateInfo.dateText || "……… 2026"}`,
      centerMengetahui: true,
      align: "center",
      gapPt: 48,
    }
  );

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "berita-acara" });
}

export async function exportDaftarHadirPdf(
  settings: SiteSettings,
  input: DaftarHadirInput,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);

  const count = Math.max(
    2,
    Math.min(120, Math.round(Number(input.rowCount) || 24))
  );

  const safeTitle = (input.title || "Kegiatan")
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .replace(/\s+/g, "_");
  const filename = `Daftar_Hadir_${safeTitle}_${input.date || "KKN111"}.pdf`;

  const ctx = createFormalPdf("portrait", {
    marginX: 72,
    marginTop: 54,
    marginBottom: 54,
  });
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;
  y = drawHeadingPdf(ctx, "DAFTAR HADIR KEGIATAN", y, {
    align: "center",
    afterGap: 10,
  });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["KELOMPOK", "111"],
      ["NAMA KEGIATAN", input.title || "-"],
      ["HARI/TGL", dateInfo.full || "-"],
      ["TEMPAT", input.location || "-"],
      ["WAKTU", input.timeRange || "08.00 WIB s.d. selesai"],
      ["KEGIATAN KE", input.sessionNumber || "-"],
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
  for (let i = 1; i <= count; i += 1) {
    const isOdd = i % 2 === 1;
    const hasPair = isOdd && i < count;
    const row: CellInput[] = [
      {
        content: String(i),
        styles: { halign: "center", valign: "middle" },
      },
      "",
      "",
      "",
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
      roleLines: ["Koordinator Desa"],
      name: settings.kordesName,
      idLine: `NPM. ${settings.kordesNpm}`,
    },
    {
      roleLines: ["Penanggung Jawab"],
      name: input.picName || settings.kordesName,
      idLine: `NPM. ${input.picNpm || settings.kordesNpm}`,
    },
    y,
    { align: "center", gapPt: 46 }
  );

  y += 12;
  y = ensurePdfSpace(ctx, y, 90);
  const centerX = ctx.pageWidth / 2;
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text("Mengetahui,", centerX, y, { align: "center" });
  y += 15;
  ctx.doc.text("Dosen Pembimbing", centerX, y, { align: "center" });
  y += 46;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(settings.dplShortName || settings.dplName, centerX, y, {
    align: "center",
  });
  y += 15;
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text(`NIP. ${settings.dplNip}`, centerX, y, { align: "center" });

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "daftar-hadir" });
}

export async function exportSuratKeluarPdf(
  settings: SiteSettings,
  input: SuratKeluarInput,
  mode: DocxDeliveryInput = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const letterDateLabel = formatIndonesianDateLong(input.letterDate);
  const eventDateInfo = input.eventDate
    ? formatIndonesianWeekdayAndDate(input.eventDate)
    : null;

  const openingLines = parseRichParagraphs(input.openingBody, {
    autoProseIndent: true,
  });
  const closingLines = parseRichParagraphs(input.closingBody, {
    autoProseIndent: true,
  });

  const eventPairs: Array<[string, string]> = [];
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
  const filename = `${seqPrefix}._${safeSubject}.pdf`;

  const ctx = createFormalPdf("portrait");
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 4;

  y = drawParagraphPdf(ctx, `Tasikmalaya, ${letterDateLabel}`, y, {
    align: "right",
    afterGap: 8,
  });

  y = drawMetaPairsPdf(
    ctx,
    [
      ["Nomor", input.refNumber || "-"],
      ["Lampiran", input.attachment.trim() || "-"],
      ["Perihal", input.subject || "-"],
    ],
    y,
    { labelWidth: 74, compact: true, afterGap: 10 }
  );

  y = drawParagraphPdf(ctx, "Kepada Yth.", y, { afterGap: 2 });
  y = drawParagraphPdf(ctx, input.recipient || "-", y, {
    bold: true,
    afterGap: 2,
  });
  y = drawParagraphPdf(ctx, input.recipientPlace.trim() || "Di Tempat", y, {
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

  const resolvedPicName = (input.picName || "").trim() || settings.kordesName;
  const resolvedPicNpm = (input.picNpm || "").trim() || settings.kordesNpm;

  y = ensurePdfSpace(ctx, y, 195);
  y = drawTwoColumnSignaturePdf(
    ctx,
    {
      roleLines: ["Penanggung Jawab"],
      name: resolvedPicName,
      idLine: `NPM. ${resolvedPicNpm}`,
    },
    {
      roleLines: ["Sekretaris"],
      name: input.secretaryName,
      idLine: `NPM. ${input.secretaryNpm}`,
    },
    y,
    { align: "center", gapPt: 42 }
  );

  y += 14;
  y = ensurePdfSpace(ctx, y, 100);
  const centerX = ctx.pageWidth / 2;
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text("Mengetahui,", centerX, y, { align: "center" });
  y += 15;
  ctx.doc.text("Ketua Kelompok,", centerX, y, { align: "center" });
  y += 42;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(settings.kordesName, centerX, y, { align: "center" });
  y += 15;
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text(`NPM. ${settings.kordesNpm}`, centerX, y, { align: "center" });

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "surat-keluar" });
}
