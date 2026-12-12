"use client";

import type { CellInput, RowInput } from "jspdf-autotable";
import {
  type DocxDeliveryMode,
  type DocxDeliveryResult,
  formatIndonesianDateLong,
  formatIndonesianWeekdayAndDate,
  splitParagraphLines,
} from "@/lib/docx-shared";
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
  mode: DocxDeliveryMode = "download",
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
  y += 6;
  y = drawHeadingPdf(ctx, "IZIN MENINGGALKAN LOKASI KKN", y, {
    align: "center",
    underline: true,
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
    afterGap: 20,
  });

  // Keep right-aligned Ketua Kelompok + centered DPL signatures together
  y = ensurePdfSpace(ctx, y, 210);
  const rightX = ctx.pageWidth - ctx.marginX;
  const centerX = ctx.pageWidth / 2;

  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text(`Tasikmalaya, ${letterDateLabel}`, rightX, y, { align: "right" });
  y += 16;
  ctx.doc.text("Ketua Kelompok,", rightX, y, { align: "right" });
  y += 50;
  ctx.doc.setFont(PDF_FONT, "bold");
  ctx.doc.text(settings.kordesName, rightX, y, { align: "right" });
  y += 15;
  ctx.doc.setFont(PDF_FONT, "normal");
  ctx.doc.text(`NPM. ${settings.kordesNpm}`, rightX, y, { align: "right" });

  y += 28;
  ctx.doc.text("Disetujui oleh :", centerX, y, { align: "center" });
  y += 15;
  ctx.doc.text("Dosen Pembimbing,", centerX, y, { align: "center" });
  y += 50;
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
  mode: DocxDeliveryMode = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);
  const descParagraphs = splitParagraphLines(input.description);

  const safeTitle = (input.title || "Kegiatan")
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .replace(/\s+/g, "_");
  const filename = `BA_${safeTitle}_${input.date || "KKN111"}.pdf`;

  const ctx = createFormalPdf("portrait");
  let y = drawFormalKopSuratPdf(ctx, settings, logos);
  y += 6;
  y = drawHeadingPdf(ctx, "BERITA ACARA", y, {
    align: "center",
    underline: true,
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
      ["Nama Kegiatan", input.title || "-"],
      ["Lokasi", input.location || "-"],
      ["Waktu", input.timeRange || "08.00 WIB s.d. selesai"],
      ["Sasaran", input.targetAudience || "Masyarakat Desa Muncang"],
      ["Jumlah Peserta", `${input.participantCount || 0} orang`],
    ],
    y,
    { labelWidth: 108, afterGap: 8 }
  );

  y = drawParagraphPdf(ctx, "Deskripsi Kegiatan:", y, {
    bold: true,
    afterGap: 4,
  });

  for (const line of descParagraphs) {
    y = drawParagraphPdf(ctx, line, y, {
      align: "justify",
      afterGap: 6,
    });
  }

  y += 8;
  y = ensurePdfSpace(ctx, y, 165);
  y = drawParagraphPdf(
    ctx,
    `Tasikmalaya, ${dateInfo.dateText || "……… 2026"}`,
    y,
    { align: "right", afterGap: 8 }
  );
  y = drawParagraphPdf(ctx, "Mengetahui,", y, {
    align: "center",
    afterGap: 10,
  });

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
    { align: "center", gapPt: 50 }
  );

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "berita-acara" });
}

export async function exportDaftarHadirPdf(
  settings: SiteSettings,
  input: DaftarHadirInput,
  mode: DocxDeliveryMode = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const dateInfo = formatIndonesianWeekdayAndDate(input.date);

  const count = Math.max(10, Math.min(60, Number(input.rowCount) || 24));
  const evenCount = count % 2 === 0 ? count : count + 1;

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
      ["HARI / TGL", dateInfo.full || "-"],
      ["TEMPAT", input.location || "-"],
      ["WAKTU", input.timeRange || "08.00 WIB s.d. selesai"],
      ["KEGIATAN KE", input.sessionNumber || "-"],
    ],
    y,
    { labelWidth: 118, boldLabel: true, compact: true, afterGap: 6 }
  );

  // Proportional column widths mirroring [510, 2146, 2060, 1510, 1400, 1400] / 9026
  const w = ctx.contentWidth;
  const c0 = Math.round(w * (510 / 9026));
  const c1 = Math.round(w * (2146 / 9026));
  const c2 = Math.round(w * (2060 / 9026));
  const c3 = Math.round(w * (1510 / 9026));
  const c4 = Math.round(w * (1400 / 9026));
  const c5 = w - (c0 + c1 + c2 + c3 + c4);

  const body: RowInput[] = [];
  for (let i = 1; i <= evenCount; i += 1) {
    const isOdd = i % 2 === 1;
    const row: CellInput[] = [
      {
        content: String(i),
        styles: { halign: "center", valign: "middle" },
      },
      "",
      "",
      "",
    ];
    if (isOdd) {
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
      fillColor: [237, 241, 250],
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

  y += 22;
  y = ensurePdfSpace(ctx, y, 200);
  y = drawTwoColumnSignaturePdf(
    ctx,
    {
      roleLines: ["Koordinator Desa,"],
      name: settings.kordesName,
      idLine: `NPM. ${settings.kordesNpm}`,
    },
    {
      roleLines: ["Penanggung Jawab,"],
      name: input.picName || settings.kordesName,
      idLine: `NPM. ${input.picNpm || settings.kordesNpm}`,
    },
    y,
    { align: "center", gapPt: 46 }
  );

  y += 14;
  y = ensurePdfSpace(ctx, y, 95);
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
  mode: DocxDeliveryMode = "download",
  logoOverride?: PdfKopLogos
): Promise<DocxDeliveryResult> {
  const logos = await loadKopPdfLogos(logoOverride);
  const letterDateLabel = formatIndonesianDateLong(input.letterDate);
  const eventDateInfo = input.eventDate
    ? formatIndonesianWeekdayAndDate(input.eventDate)
    : null;

  const openingLines = splitParagraphLines(input.openingBody);
  const closingLines = splitParagraphLines(input.closingBody);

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

  for (const line of openingLines) {
    y = drawParagraphPdf(ctx, line, y, {
      align: "justify",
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
    y = drawParagraphPdf(ctx, closingLines[i], y, {
      align: "justify",
      afterGap: i === closingLines.length - 1 ? 14 : 6,
    });
  }

  y = ensurePdfSpace(ctx, y, 130);
  y = drawParagraphPdf(ctx, "Mengetahui,", y, {
    align: "center",
    afterGap: 10,
  });

  drawTwoColumnSignaturePdf(
    ctx,
    {
      roleLines: ["Koordinator Desa,"],
      name: settings.kordesName,
      idLine: `NPM. ${settings.kordesNpm}`,
    },
    {
      roleLines: ["Sekretaris,"],
      name: input.secretaryName,
      idLine: `NPM. ${input.secretaryNpm}`,
    },
    y,
    { align: "center", gapPt: 48 }
  );

  return deliverPdf(ctx.doc, filename, { mode, folderKey: "surat-keluar" });
}
