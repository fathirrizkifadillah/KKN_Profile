import type { DriveFolderKey } from "@/lib/drive-folders";
import type { LppmEditableDraft } from "@/lib/lppm-drafts";
import { parseInlineBoldSegments, parseRichParagraphs } from "@/lib/rich-text";
import {
  isBlankOrDotsPlaceholder,
  type SecretaryAttachmentDraft,
  type SecretaryEditableDraft,
} from "@/lib/secretary-drafts";

export interface WordInlineRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

export interface WordParagraphBlock {
  kind: "paragraph";
  align: "left" | "center" | "right" | "justify";
  firstLineIndentLevel: number;
  leftIndentLevel: number;
  pageBreakBefore?: boolean;
  runs: WordInlineRun[];
}

export interface WordTableCellSpec {
  paragraphs: WordParagraphBlock[];
  colSpan?: number;
  rowSpan?: number;
  shadeHex?: string;
  isHeader?: boolean;
  isMatrixDay?: boolean;
  matrixActive?: boolean;
  valign?: "top" | "center";
}

export interface WordTableBlock {
  kind: "table";
  variant: "meta" | "signature" | "grid" | "matrix";
  indentLeft?: boolean;
  colWidthsWeight?: number[];
  rows: WordTableCellSpec[][];
}

export interface WordImageBlock {
  kind: "image";
  url: string;
  caption?: string;
  align?: "left" | "center" | "right";
  widthPct?: number;
}

export type WordDocBlock = WordParagraphBlock | WordTableBlock | WordImageBlock;

export interface WordCanvasDocument {
  filenameBase: string;
  folderKey: DriveFolderKey;
  orientation?: "portrait" | "landscape";
  compactHeader?: boolean;
  blocks: WordDocBlock[];
}

function makeSpacer(
  align: WordParagraphBlock["align"] = "left"
): WordParagraphBlock {
  return {
    kind: "paragraph",
    align,
    firstLineIndentLevel: 0,
    leftIndentLevel: 0,
    runs: [],
  };
}

function makeSpacers(
  count: number,
  align: WordParagraphBlock["align"] = "left"
): WordParagraphBlock[] {
  return Array.from({ length: count }, () => makeSpacer(align));
}

function runsFromInlineText(
  text: string,
  base?: { bold?: boolean; italic?: boolean; underline?: boolean }
): WordInlineRun[] {
  const segs = parseInlineBoldSegments(text || "");
  if (segs.length === 0) return [];
  return segs
    .filter((s) => s.text.length > 0)
    .map((s) => ({
      text: s.text,
      bold: Boolean(base?.bold || s.bold),
      italic: base?.italic,
      underline: base?.underline,
    }));
}

function makePara(
  text: string,
  opts?: {
    align?: WordParagraphBlock["align"];
    firstLineIndentLevel?: number;
    leftIndentLevel?: number;
    pageBreakBefore?: boolean;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
  }
): WordParagraphBlock {
  return {
    kind: "paragraph",
    align: opts?.align ?? "left",
    firstLineIndentLevel: opts?.firstLineIndentLevel ?? 0,
    leftIndentLevel: opts?.leftIndentLevel ?? 0,
    ...(opts?.pageBreakBefore ? { pageBreakBefore: true } : {}),
    runs: runsFromInlineText(text, {
      bold: opts?.bold,
      italic: opts?.italic,
      underline: opts?.underline,
    }),
  };
}

export function attachmentsToWordBlocks(
  attachments?: SecretaryAttachmentDraft[]
): WordDocBlock[] {
  if (!attachments || attachments.length === 0) return [];
  const out: WordDocBlock[] = [];

  for (const att of attachments) {
    const startNewPage = att.pageBreakBefore !== false;
    const labelText = att.label.trim();
    const titleText = att.title.trim();
    const subtitleText = att.subtitle.trim();

    let attachedPageBreak = false;
    const takeBreak = () => {
      if (!startNewPage || attachedPageBreak) return false;
      attachedPageBreak = true;
      return true;
    };

    if (labelText) {
      out.push(
        makePara(labelText, {
          align: "center",
          bold: true,
          pageBreakBefore: takeBreak(),
        })
      );
    }
    if (titleText) {
      out.push(
        makePara(titleText, {
          align: "center",
          bold: true,
          pageBreakBefore: takeBreak(),
        })
      );
    }
    if (subtitleText) {
      out.push(
        makePara(subtitleText, {
          align: "center",
          pageBreakBefore: takeBreak(),
        })
      );
    }

    if (!attachedPageBreak) {
      out.push({
        ...makeSpacer("center"),
        ...(startNewPage ? { pageBreakBefore: true } : {}),
      });
    } else {
      out.push(makeSpacer());
    }

    if (att.bodyText.trim()) {
      const paras = parseRichParagraphs(att.bodyText, {
        autoProseIndent: true,
      });
      for (const p of paras) {
        out.push(
          p.text === ""
            ? makeSpacer("justify")
            : makePara(p.text, {
                align: "justify",
                firstLineIndentLevel: p.indentLevel,
              })
        );
      }
    }

    if (att.table && att.table.headers.length > 0) {
      const headers = att.table.headers;
      const colCount = headers.length;
      const weights = headers.map((h, idx) => {
        const clean = h.trim().toLowerCase();
        if (idx === 0 && (clean === "no" || clean === "no.")) return 700;
        if (clean.includes("waktu") || clean.includes("jam") || clean.includes("jumlah")) {
          return 1700;
        }
        return 2500;
      });

      const headerRow: WordTableCellSpec[] = headers.map((h) => ({
        paragraphs: [makePara(h || "-", { align: "center", bold: true })],
        isHeader: true,
        shadeHex: "D9D9D9",
        valign: "center",
      }));

      const bodyRows: WordTableCellSpec[][] = (
        att.table.rows.length > 0
          ? att.table.rows
          : [Array.from({ length: colCount }, () => "")]
      ).map((row) =>
        Array.from({ length: colCount }, (_, ci) => {
          const val = (row[ci] ?? "").trim();
          const hClean = headers[ci]?.trim().toLowerCase() || "";
          const centerCell =
            ci === 0 && (hClean === "no" || hClean === "no.");
          return {
            paragraphs: [
              makePara(val, { align: centerCell ? "center" : "left" }),
            ],
            valign: "top",
          };
        })
      );

      out.push({
        kind: "table",
        variant: "grid",
        colWidthsWeight: weights,
        rows: [headerRow, ...bodyRows],
      });
    }

    for (const img of att.images ?? []) {
      if (!img.url.trim()) continue;
      out.push({
        kind: "image",
        url: img.url.trim(),
        caption: img.caption.trim(),
        align: "center",
        widthPct: 72,
      });
    }
  }

  return out;
}

function makeMetaRows(
  pairs: Array<[string, string]>,
  opts?: { boldLabel?: boolean }
): WordTableCellSpec[][] {
  return pairs.map(([label, val]) => [
    { paragraphs: [makePara(label, { bold: opts?.boldLabel })] },
    { paragraphs: [makePara(":", { bold: opts?.boldLabel })] },
    { paragraphs: makeMultilineParas(val) },
  ]);
}

function makeMultilineParas(
  text: string,
  opts?: { align?: WordParagraphBlock["align"]; bold?: boolean }
): WordParagraphBlock[] {
  const rawLines = (text || "").split(/\r?\n/);
  const lines = rawLines.length > 0 ? rawLines : [""];
  return lines.map((line) => makePara(line, opts));
}

function normalizeRuns(runs: WordInlineRun[]): WordInlineRun[] {
  const merged: WordInlineRun[] = [];
  for (const r of runs) {
    if (!r.text) continue;
    const prev = merged[merged.length - 1];
    if (
      prev &&
      Boolean(prev.bold) === Boolean(r.bold) &&
      Boolean(prev.italic) === Boolean(r.italic) &&
      Boolean(prev.underline) === Boolean(r.underline)
    ) {
      prev.text += r.text;
    } else {
      merged.push({
        text: r.text,
        ...(r.bold ? { bold: true } : {}),
        ...(r.italic ? { italic: true } : {}),
        ...(r.underline ? { underline: true } : {}),
      });
    }
  }
  return merged;
}

/**
 * Converts a structured secretary draft into a faithful Word-canvas AST.
 */
export function draftToWordCanvasDocument(
  editable: SecretaryEditableDraft
): WordCanvasDocument {
  if (editable.kind === "surat-izin") {
    const d = editable.draft;
    const bodyParas = parseRichParagraphs(d.bodyParagraphs, {
      autoProseIndent: false,
    });
    const blocks: WordDocBlock[] = [
      makePara(d.heading || "IZIN MENINGGALKAN LOKASI KKN", {
        align: "center",
        bold: true,
      }),
      makeSpacer(),
      makePara(d.introParagraph),
      makePara(d.detailIntroLine),
      {
        kind: "table",
        variant: "meta",
        rows: makeMetaRows([
          [d.memberLabel || "Nama Mahasiswa", d.memberName || "-"],
          [d.npmLabel || "NPM", d.memberNpm || "-"],
        ]),
      },
      ...bodyParas.map((p) =>
        p.text === ""
          ? makeSpacer("justify")
          : makePara(p.text, {
              align: "justify",
              firstLineIndentLevel: p.indentLevel,
            })
      ),
      makeSpacer(),
      makePara(d.dateLine, { align: "right" }),
      makePara(d.leaderRole, { align: "center" }),
      ...makeSpacers(3, "center"),
      makePara(d.leaderName, { align: "center", bold: true }),
      makePara(d.leaderIdLine, { align: "center" }),
      ...makeSpacers(2, "center"),
      makePara(d.approverPrefix, { align: "center" }),
      makePara(d.approverRole, { align: "center" }),
      ...makeSpacers(3, "center"),
      makePara(d.approverName, { align: "center", bold: true }),
      makePara(d.approverIdLine, { align: "center" }),
      ...attachmentsToWordBlocks(d.attachments),
    ];
    return {
      filenameBase: d.filenameBase || "Surat_Izin_KKN111",
      folderKey: "surat-izin",
      blocks,
    };
  }

  if (editable.kind === "berita-acara") {
    const d = editable.draft;
    const descParas = parseRichParagraphs(d.descriptionBody, {
      autoProseIndent: true,
    });
    const leftParas: WordParagraphBlock[] = [
      makePara(d.leftRole, { align: "center" }),
      ...makeSpacers(3, "center"),
      makePara(d.leftName.trim() || "………………………………", {
        align: "center",
        bold: !isBlankOrDotsPlaceholder(d.leftName),
      }),
    ];
    if (d.leftIdLine.trim()) {
      leftParas.push(makePara(d.leftIdLine.trim(), { align: "center" }));
    }

    const rightParas: WordParagraphBlock[] = [
      makePara(d.rightRole, { align: "center" }),
      ...makeSpacers(3, "center"),
      makePara(d.rightName || "-", { align: "center", bold: true }),
    ];
    if (d.rightIdLine.trim()) {
      rightParas.push(makePara(d.rightIdLine.trim(), { align: "center" }));
    }

    const blocks: WordDocBlock[] = [
      makePara(d.heading || "BERITA ACARA", { align: "center", bold: true }),
      makeSpacer(),
      makePara(d.introParagraph),
      {
        kind: "table",
        variant: "meta",
        indentLeft: true,
        rows: makeMetaRows([
          [d.titleLabel || "1. Nama Kegiatan", d.title || "-"],
          [d.locationLabel || "2. Lokasi", d.location || "-"],
          [d.timeLabel || "3. Waktu", d.timeRange || "-"],
          [d.audienceLabel || "4. Sasaran", d.targetAudience || "-"],
          [d.participantLabel || "5. Jumlah Peserta", d.participantText || "-"],
          [d.descriptionLabel || "6. Deskripsi Kegiatan", ""],
        ]),
      },
      ...descParas.map((p) =>
        p.text === ""
          ? makeSpacer("justify")
          : makePara(p.text, {
              align: "justify",
              leftIndentLevel: 1,
              firstLineIndentLevel: p.indentLevel,
            })
      ),
      makeSpacer(),
      makePara(d.dateLine, { align: "right" }),
      ...(d.mengetahuiLabel.trim()
        ? [makePara(d.mengetahuiLabel.trim(), { align: "center" })]
        : []),
      {
        kind: "table",
        variant: "signature",
        rows: [[{ paragraphs: leftParas }, { paragraphs: rightParas }]],
      },
      ...attachmentsToWordBlocks(d.attachments),
    ];

    return {
      filenameBase: d.filenameBase || "BA_KKN111",
      folderKey: "berita-acara",
      blocks,
    };
  }

  if (editable.kind === "daftar-hadir") {
    const d = editable.draft;
    const rowsToRender =
      d.rows.length > 0
        ? d.rows
        : [{ no: "1", name: "", address: "", role: "" }];
    const count = rowsToRender.length;
    const colWidthsWeight = [490, 2086, 2240, 1410, 1400, 1400];

    const headerRow: WordTableCellSpec[] = [
      {
        paragraphs: [makePara("No", { align: "center", bold: true })],
        isHeader: true,
        shadeHex: "D9D9D9",
        valign: "center",
      },
      {
        paragraphs: [makePara("Nama", { align: "center", bold: true })],
        isHeader: true,
        shadeHex: "D9D9D9",
        valign: "center",
      },
      {
        paragraphs: [
          makePara("Alamat / Institusi", { align: "center", bold: true }),
        ],
        isHeader: true,
        shadeHex: "D9D9D9",
        valign: "center",
      },
      {
        paragraphs: [makePara("Jabatan", { align: "center", bold: true })],
        isHeader: true,
        shadeHex: "D9D9D9",
        valign: "center",
      },
      {
        paragraphs: [
          makePara("Tanda tangan", { align: "center", bold: true }),
        ],
        colSpan: 2,
        isHeader: true,
        shadeHex: "D9D9D9",
        valign: "center",
      },
    ];

    const bodyRows: WordTableCellSpec[][] = rowsToRender.map((item, idx) => {
      const i = idx + 1;
      const isOdd = i % 2 === 1;
      const hasPair = isOdd && i < count;
      const rowCells: WordTableCellSpec[] = [
        {
          paragraphs: [makePara(item.no || String(i), { align: "center" })],
          valign: "center",
        },
        {
          paragraphs: [makePara(item.name || "")],
          valign: "top",
        },
        {
          paragraphs: [makePara(item.address || "")],
          valign: "top",
        },
        {
          paragraphs: [makePara(item.role || "")],
          valign: "top",
        },
      ];
      if (hasPair) {
        rowCells.push(
          {
            paragraphs: [makePara(`${i}.`)],
            rowSpan: 2,
            valign: "top",
          },
          {
            paragraphs: [makePara(`${i + 1}.`)],
            rowSpan: 2,
            valign: "top",
          }
        );
      } else if (isOdd) {
        rowCells.push(
          { paragraphs: [makePara(`${i}.`)], valign: "top" },
          { paragraphs: [makeSpacer()], valign: "top" }
        );
      }
      return rowCells;
    });

    const leftSig: WordParagraphBlock[] = [
      makePara(d.leftRole, { align: "center" }),
      ...makeSpacers(3, "center"),
      makePara(d.leftName, { align: "center", bold: true }),
      ...(d.leftIdLine.trim()
        ? [makePara(d.leftIdLine.trim(), { align: "center" })]
        : []),
    ];
    const rightSig: WordParagraphBlock[] = [
      makePara(d.rightRole, { align: "center" }),
      ...makeSpacers(3, "center"),
      makePara(d.rightName, { align: "center", bold: true }),
      ...(d.rightIdLine.trim()
        ? [makePara(d.rightIdLine.trim(), { align: "center" })]
        : []),
    ];

    const blocks: WordDocBlock[] = [
      makePara(d.heading || "DAFTAR HADIR KEGIATAN", {
        align: "center",
        bold: true,
      }),
      {
        kind: "table",
        variant: "meta",
        rows: makeMetaRows(
          [
            ["KELOMPOK", d.kelompok || "111"],
            ["NAMA KEGIATAN", d.title || "-"],
            ["HARI/TGL", d.dateText || "-"],
            ["TEMPAT", d.location || "-"],
            ["WAKTU", d.timeRange || "08.00 WIB s.d. selesai"],
            ["KEGIATAN KE", d.sessionNumber || "-"],
          ],
          { boldLabel: true }
        ),
      },
      {
        kind: "table",
        variant: "grid",
        colWidthsWeight,
        rows: [headerRow, ...bodyRows],
      },
      makeSpacer(),
      {
        kind: "table",
        variant: "signature",
        rows: [[{ paragraphs: leftSig }, { paragraphs: rightSig }]],
      },
      makeSpacer("center"),
      ...(d.approverPrefix.trim()
        ? [makePara(d.approverPrefix.trim(), { align: "center" })]
        : []),
      makePara(d.approverRole, { align: "center" }),
      ...makeSpacers(3, "center"),
      makePara(d.approverName, { align: "center", bold: true }),
      ...(d.approverIdLine.trim()
        ? [makePara(d.approverIdLine.trim(), { align: "center" })]
        : []),
      ...attachmentsToWordBlocks(d.attachments),
    ];

    return {
      filenameBase: d.filenameBase || "Daftar_Hadir_KKN111",
      folderKey: "daftar-hadir",
      blocks,
    };
  }

  // Surat Keluar
  const d = editable.draft;
  const openingParas = parseRichParagraphs(d.openingBody, {
    autoProseIndent: true,
  });
  const closingParas = parseRichParagraphs(d.closingBody, {
    autoProseIndent: true,
  });

  const eventPairs: Array<[string, string]> = [];
  if (d.eventDateText.trim())
    eventPairs.push(["hari, tanggal", d.eventDateText.trim()]);
  if (d.eventTime.trim()) eventPairs.push(["waktu", d.eventTime.trim()]);
  if (d.eventPlace.trim()) eventPairs.push(["tempat", d.eventPlace.trim()]);
  if (d.eventAgenda.trim()) eventPairs.push(["tema", d.eventAgenda.trim()]);

  const leftSig: WordParagraphBlock[] = [
    makePara(d.leftRole, { align: "center" }),
    ...makeSpacers(3, "center"),
    makePara(d.leftName, { align: "center", bold: true }),
  ];
  if (d.leftIdLine.trim()) {
    leftSig.push(makePara(d.leftIdLine.trim(), { align: "center" }));
  }

  const rightSig: WordParagraphBlock[] = [
    makePara(d.rightRole, { align: "center" }),
    ...makeSpacers(3, "center"),
    makePara(d.rightName, { align: "center", bold: true }),
  ];
  if (d.rightIdLine.trim()) {
    rightSig.push(makePara(d.rightIdLine.trim(), { align: "center" }));
  }

  const blocks: WordDocBlock[] = [
    makePara(d.dateLine, { align: "right" }),
    {
      kind: "table",
      variant: "meta",
      rows: makeMetaRows([
        ["Nomor", d.refNumber || "-"],
        ["Lampiran", d.attachment.trim() || "-"],
        ["Perihal", d.subject || "-"],
      ]),
    },
    makeSpacer(),
    makePara(d.recipientPrefix || "Kepada Yth."),
    makePara(d.recipient || "-", { bold: true }),
    makePara(d.recipientPlace.trim() || "Di Tempat"),
    makeSpacer(),
    ...openingParas.map((p) =>
      p.text === ""
        ? makeSpacer("justify")
        : makePara(p.text, {
            align: "justify",
            firstLineIndentLevel: p.indentLevel,
          })
    ),
    ...(eventPairs.length > 0
      ? [
          {
            kind: "table" as const,
            variant: "meta" as const,
            rows: makeMetaRows(eventPairs),
          },
        ]
      : []),
    ...closingParas.map((p) =>
      p.text === ""
        ? makeSpacer("justify")
        : makePara(p.text, {
            align: "justify",
            firstLineIndentLevel: p.indentLevel,
          })
    ),
    makeSpacer(),
    {
      kind: "table",
      variant: "signature",
      rows: [[{ paragraphs: leftSig }, { paragraphs: rightSig }]],
    },
    makeSpacer("center"),
    ...(d.bottomPrefix.trim()
      ? [makePara(d.bottomPrefix.trim(), { align: "center" })]
      : []),
    makePara(d.bottomRole, { align: "center" }),
    ...makeSpacers(3, "center"),
    makePara(d.bottomName, { align: "center", bold: true }),
    ...(d.bottomIdLine.trim()
      ? [makePara(d.bottomIdLine.trim(), { align: "center" })]
      : []),
    ...attachmentsToWordBlocks(d.attachments),
  ];

  return {
    filenameBase: d.filenameBase || "Surat_KKN111",
    folderKey: "surat-keluar",
    blocks,
  };
}

/**
 * Converts a Matriks or Rencana editable draft into a Landscape Word-canvas AST.
 */
export function lppmDraftToWordCanvasDocument(
  editable: LppmEditableDraft
): WordCanvasDocument {
  if (editable.kind === "harian") {
    const d = editable.draft;
    const colWidthsWeight = [2700, 6326];
    const headerRow: WordTableCellSpec[] = [
      {
        paragraphs: [makePara("Hari/Tanggal", { align: "center", bold: true })],
        isHeader: true,
        shadeHex: "B4C6E7",
        valign: "center",
      },
      {
        paragraphs: [
          makePara("Uraian Tentang Kegiatan", {
            align: "center",
            bold: true,
          }),
        ],
        isHeader: true,
        shadeHex: "B4C6E7",
        valign: "center",
      },
    ];

    const bodyRows: WordTableCellSpec[][] = (
      d.entries.length > 0
        ? d.entries
        : [{ dateText: "-", entryTitle: "", bodyContent: "" }]
    ).map((entry) => {
      const paras = parseRichParagraphs(entry.bodyContent);
      const rightParas: WordParagraphBlock[] = [
        ...(entry.entryTitle.trim()
          ? [makePara(entry.entryTitle.trim(), { align: "left", bold: true })]
          : []),
        ...paras.map((p) =>
          p.text === ""
            ? makeSpacer("justify")
            : makePara(p.text, {
                align: "justify",
                firstLineIndentLevel: p.indentLevel,
              })
        ),
      ];
      return [
        {
          paragraphs: [makePara(entry.dateText || "-", { align: "left" })],
          valign: "top",
        },
        {
          paragraphs:
            rightParas.length > 0 ? rightParas : [makeSpacer("justify")],
          valign: "top",
        },
      ];
    });

    const signRow: WordTableCellSpec[] = [
      {
        colSpan: 2,
        paragraphs: [
          makePara(d.approverDatePrompt),
          makePara(d.commentPrompt),
          ...makeSpacers(d.singleDayMode ? 3 : 2),
          makePara(d.signPrompt),
          ...makeSpacers(d.singleDayMode ? 3 : 2),
          makePara(d.approverName, { bold: true }),
          makePara(d.approverIdLine),
        ],
        valign: "top",
      },
    ];

    return {
      filenameBase: d.filenameBase || "HARI KE-1",
      folderKey: "harian",
      orientation: "portrait",
      compactHeader: false,
      blocks: [
        makePara(d.heading || "KEGIATAN HARIAN KELOMPOK", {
          align: "center",
          bold: true,
        }),
        {
          kind: "table",
          variant: "meta",
          rows: makeMetaRows([
            ["Kelompok", d.kelompok],
            ["Desa", d.desa],
            ["Kecamatan", d.kecamatan],
            ["Kabupaten", d.kabupaten],
            ["Tema", d.tema],
          ]),
        },
        makeSpacer(),
        {
          kind: "table",
          variant: "grid",
          colWidthsWeight,
          rows: [headerRow, ...bodyRows, signRow],
        },
      ],
    };
  }

  if (editable.kind === "mingguan") {
    const d = editable.draft;
    const renderSection = (title: string, body: string): WordDocBlock[] => {
      const paras = parseRichParagraphs(body || "Belum ada");
      return [
        makePara(title, { bold: true }),
        ...paras.map((p) =>
          p.text === ""
            ? makeSpacer("justify")
            : makePara(p.text, {
                align: "justify",
                leftIndentLevel: 1,
                firstLineIndentLevel: p.indentLevel,
              })
        ),
      ];
    };

    const leftSig: WordParagraphBlock[] = [
      makePara(d.leftRole, { align: "center" }),
      ...makeSpacers(3, "center"),
      makePara(d.leftName, { align: "center", bold: true }),
      ...(d.leftIdLine.trim()
        ? [makePara(d.leftIdLine.trim(), { align: "center" })]
        : []),
    ];
    const rightSig: WordParagraphBlock[] = [
      makePara(d.rightRole, { align: "center" }),
      ...makeSpacers(3, "center"),
      makePara(d.rightName, { align: "center", bold: true }),
      ...(d.rightIdLine.trim()
        ? [makePara(d.rightIdLine.trim(), { align: "center" })]
        : []),
    ];

    return {
      filenameBase: d.filenameBase || "Laporan_Mingguan_KKN_111",
      folderKey: "mingguan",
      orientation: "portrait",
      compactHeader: false,
      blocks: [
        makePara(d.heading || "LAPORAN MINGGUAN KELOMPOK", {
          align: "center",
          bold: true,
        }),
        {
          kind: "table",
          variant: "meta",
          rows: makeMetaRows([
            ["Kelompok KKN", d.kelompok],
            ["Lokasi", d.lokasi],
            ["Tema KKN", d.tema],
            ["Jumlah Peserta KKN per Kelompok", d.participantCount],
            ["Laporan berkala minggu ke", d.weekLabel],
          ]),
        },
        makeSpacer(),
        ...renderSection(
          "A. Program KKN yang telah dilaksanakan",
          d.programsExecuted
        ),
        ...renderSection(
          "B. Tingkat pencapaian pelaksanaan program KKN",
          d.achievementLevel
        ),
        ...renderSection(
          "C. Kendala dalam pelaksanaan program dan upaya pemecahan masalah (problem solving) yang dilakukan :",
          d.obstaclesAndSolutions
        ),
        makeSpacer(),
        makePara(d.signDateLine, { align: "right" }),
        ...(d.mengetahuiLabel.trim()
          ? [makePara(d.mengetahuiLabel.trim(), { align: "center" })]
          : []),
        {
          kind: "table",
          variant: "signature",
          rows: [[{ paragraphs: leftSig }, { paragraphs: rightSig }]],
        },
      ],
    };
  }

  if (editable.kind === "agenda") {
    const d = editable.draft;
    const blocks: WordDocBlock[] = [
      makePara(d.heading || "TABEL KEGIATAN KELOMPOK", {
        align: "center",
        bold: true,
      }),
    ];

    for (const wk of d.weeks) {
      const dayCount = Math.max(1, wk.days.length);
      const colWidthsWeight = Array(dayCount).fill(1);
      const headRow1: WordTableCellSpec[] = [
        {
          paragraphs: [
            makePara(`Minggu Ke-${wk.weekNumber}`, {
              align: "center",
              bold: true,
            }),
          ],
          colSpan: dayCount,
          isHeader: true,
          shadeHex: "D9E2F3",
          valign: "center",
        },
      ];
      const headRow2: WordTableCellSpec[] = wk.days.map((day) => ({
        paragraphs: [makePara(day.weekday, { align: "center", bold: true })],
        isHeader: true,
        valign: "center",
      }));
      const bodyRow: WordTableCellSpec[] = wk.days.map((day) => {
        const lines = day.activitiesText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        return {
          paragraphs:
            lines.length > 0
              ? lines.map((l) =>
                  makePara(lines.length > 1 ? `- ${l}` : l, { align: "left" })
                )
              : [makeSpacer("left")],
          valign: "top",
        };
      });

      blocks.push(
        makeSpacer(),
        makePara(wk.rangeTitle, { bold: true }),
        {
          kind: "table",
          variant: "grid",
          colWidthsWeight,
          rows: [headRow1, headRow2, bodyRow],
        }
      );
    }

    return {
      filenameBase: d.filenameBase || "TABEL KEGIATAN KELOMPOK",
      folderKey: "laporan-kegiatan",
      orientation: "portrait",
      compactHeader: false,
      blocks,
    };
  }

  if (editable.kind === "matriks") {
    const d = editable.draft;
    const dayNumbers = d.dayNumbers.length > 0 ? d.dayNumbers : [1];
    const totalDays = dayNumbers.length;
    const noW = 520;
    const ketW = 1894;
    const dayW = Math.floor(9504 / totalDays);
    const kegW = Math.max(2400, 15398 - noW - dayW * totalDays - ketW);
    const colWidthsWeight = [noW, kegW, ...Array(totalDays).fill(dayW), ketW];

    const headerRow1: WordTableCellSpec[] = [
      {
        paragraphs: [makePara("No", { align: "center", bold: true })],
        rowSpan: 2,
        isHeader: true,
        shadeHex: "D9E2F3",
        valign: "center",
      },
      {
        paragraphs: [makePara("Kegiatan", { align: "center", bold: true })],
        rowSpan: 2,
        isHeader: true,
        shadeHex: "D9E2F3",
        valign: "center",
      },
      {
        paragraphs: [makePara("Hari ke-", { align: "center", bold: true })],
        colSpan: totalDays,
        isHeader: true,
        shadeHex: "D9E2F3",
        valign: "center",
      },
      {
        paragraphs: [makePara("Ket.", { align: "center", bold: true })],
        rowSpan: 2,
        isHeader: true,
        shadeHex: "D9E2F3",
        valign: "center",
      },
    ];

    const headerRow2: WordTableCellSpec[] = dayNumbers.map((dayNum) => ({
      paragraphs: [makePara(String(dayNum), { align: "center", bold: true })],
      isHeader: true,
      shadeHex: "D9E2F3",
      valign: "center",
    }));

    const tableRows: WordTableCellSpec[][] = [headerRow1, headerRow2];

    for (const group of d.tiers) {
      tableRows.push([
        {
          paragraphs: [makePara(group.tier, { align: "left", bold: true })],
          colSpan: totalDays + 3,
          shadeHex: "EBF1FA",
          valign: "center",
        },
      ]);

      const rowsToRender =
        group.rows.length > 0
          ? group.rows
          : [{ no: "1", title: "", days: [], status: "" }];

      rowsToRender.forEach((rowItem, idx) => {
        const daySet = new Set(rowItem.days);
        tableRows.push([
          {
            paragraphs: [
              makePara(rowItem.no || String(idx + 1), { align: "center" }),
            ],
            valign: "center",
          },
          {
            paragraphs: makeMultilineParas(rowItem.title, { align: "left" }),
            valign: "center",
          },
          ...dayNumbers.map((dayNum): WordTableCellSpec => {
            const active = daySet.has(dayNum);
            return {
              paragraphs: [makeSpacer("center")],
              isMatrixDay: true,
              matrixActive: active,
              shadeHex: active ? "00B050" : undefined,
              valign: "center",
            };
          }),
          {
            paragraphs: [makePara(rowItem.status, { align: "center" })],
            valign: "center",
          },
        ]);
      });
    }

    const topSpacers = Math.max(1, Math.round(d.signatureTopGapPt / 14));
    const innerSpacers = Math.max(1, Math.round(d.signatureInnerGapPt / 16));

    const blocks: WordDocBlock[] = [
      makePara(d.heading || "MATRIKS PROGRAM (TIME SCHEDULE)", {
        align: "center",
        bold: true,
      }),
      {
        kind: "table",
        variant: "meta",
        rows: makeMetaRows(
          [
            ["KELOMPOK", d.kelompok],
            ["DESA", d.desa],
            ["KECAMATAN", d.kecamatan],
            ["KABUPATEN/KOTA", d.kabupaten],
            ["TEMA", d.tema],
            ["BULAN", d.bulan],
          ],
          { boldLabel: true }
        ),
      },
      {
        kind: "table",
        variant: "matrix",
        colWidthsWeight,
        rows: tableRows,
      },
      ...makeSpacers(topSpacers),
      {
        kind: "table",
        variant: "signature",
        rows: [
          [
            {
              paragraphs: [
                makePara(d.mengetahuiLabel || "Mengetahui,", {
                  align: "center",
                }),
                makePara(d.leftRole || "Dosen Pembimbing,", {
                  align: "center",
                }),
                ...makeSpacers(innerSpacers, "center"),
                makePara(d.leftName, { align: "center", bold: true }),
              ],
            },
            {
              paragraphs: [
                makeSpacer("center"),
                makePara(d.rightRole || "Ketua Kelompok,", { align: "center" }),
                ...makeSpacers(innerSpacers, "center"),
                makePara(d.rightName, { align: "center", bold: true }),
              ],
            },
          ],
        ],
      },
      ...(d.noteText.trim()
        ? [makeSpacer(), makePara(d.noteText.trim())]
        : []),
    ];

    return {
      filenameBase: d.filenameBase || "MATRIKS PROGRAM KKN 111",
      folderKey: "laporan-kegiatan",
      orientation: "landscape",
      compactHeader: true,
      blocks,
    };
  }

  // Rencana Program KKN
  const d = editable.draft;
  const colWidthsWeight = [28, 108, 92, 107, 92, 58, 60, 75, 150];
  const headers = [
    "No",
    "Jenis Kegiatan",
    "Pencetus Ide / Inisiator",
    "Peserta Kegiatan",
    "Tempat Kegiatan",
    "Biaya Kegiatan",
    "Sumber Biaya",
    "Lama Kegiatan",
    "Keterangan",
  ];

  const tableRows: WordTableCellSpec[][] = [
    headers.map((h) => ({
      paragraphs: [makePara(h, { align: "center", bold: true })],
      isHeader: true,
      shadeHex: "D9E2F3",
      valign: "center",
    })),
  ];

  for (const group of d.tiers) {
    tableRows.push([
      {
        paragraphs: [makePara(group.tier, { align: "left", bold: true })],
        colSpan: headers.length,
        shadeHex: "EBF1FA",
        valign: "center",
      },
    ]);

    const rowsToRender =
      group.rows.length > 0
        ? group.rows
        : [
            {
              no: "1",
              title: "",
              initiator: "",
              audience: "",
              location: "",
              budget: "",
              budgetSource: "",
              duration: "",
              notes: "",
            },
          ];

    rowsToRender.forEach((item, idx) => {
      tableRows.push([
        {
          paragraphs: [
            makePara(item.no || String(idx + 1), { align: "center" }),
          ],
          valign: "center",
        },
        {
          paragraphs: makeMultilineParas(item.title, { align: "left" }),
          valign: "center",
        },
        {
          paragraphs: makeMultilineParas(item.initiator, { align: "left" }),
          valign: "center",
        },
        {
          paragraphs: makeMultilineParas(item.audience, { align: "left" }),
          valign: "center",
        },
        {
          paragraphs: makeMultilineParas(item.location, { align: "left" }),
          valign: "center",
        },
        {
          paragraphs: makeMultilineParas(item.budget || "-", {
            align: "center",
          }),
          valign: "center",
        },
        {
          paragraphs: makeMultilineParas(item.budgetSource || "-", {
            align: "center",
          }),
          valign: "center",
        },
        {
          paragraphs: makeMultilineParas(item.duration, { align: "left" }),
          valign: "center",
        },
        {
          paragraphs: makeMultilineParas(item.notes, { align: "left" }),
          valign: "center",
        },
      ]);
    });
  }

  const topSpacers = Math.max(1, Math.round(d.signatureTopGapPt / 14));
  const innerSpacers = Math.max(1, Math.round(d.signatureInnerGapPt / 16));

  const blocks: WordDocBlock[] = [
    makePara(d.heading || "RENCANA PROGRAM KKN", {
      align: "center",
      bold: true,
    }),
    {
      kind: "table",
      variant: "meta",
      rows: makeMetaRows(
        [
          ["KELOMPOK", d.kelompok],
          ["DESA", d.desa],
          ["KECAMATAN", d.kecamatan],
          ["KABUPATEN/KOTA", d.kabupaten],
          ["TEMA", d.tema],
        ],
        { boldLabel: true }
      ),
    },
    {
      kind: "table",
      variant: "grid",
      colWidthsWeight,
      rows: tableRows,
    },
    ...makeSpacers(topSpacers),
    {
      kind: "table",
      variant: "signature",
      rows: [
        [
          {
            paragraphs: [
              makePara(d.mengetahuiLabel || "Mengetahui,", {
                align: "center",
              }),
              makePara(d.leftRole || "Dosen Pembimbing,", { align: "center" }),
              ...makeSpacers(innerSpacers, "center"),
              makePara(d.leftName, { align: "center", bold: true }),
            ],
          },
          {
            paragraphs: [
              makeSpacer("center"),
              makePara(d.rightRole || "Ketua Kelompok,", { align: "center" }),
              ...makeSpacers(innerSpacers, "center"),
              makePara(d.rightName, { align: "center", bold: true }),
            ],
          },
        ],
      ],
    },
  ];

  return {
    filenameBase: d.filenameBase || "RENCANA PROGRAM KKN",
    folderKey: "laporan-kegiatan",
    orientation: "landscape",
    compactHeader: true,
    blocks,
  };
}

function escapeAttrText(text: string): string {
  return (text || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\u00a0/g, "&nbsp;")
    .replace(/ {2,}/g, (m) => ` ${"&nbsp;".repeat(m.length - 1)}`);
}

function runsToHtml(runs: WordInlineRun[]): string {
  const norm = normalizeRuns(runs);
  if (norm.length === 0) return "<br />";
  return norm
    .map((r) => {
      let out = escapeHtmlText(r.text);
      if (r.underline) out = `<u>${out}</u>`;
      if (r.italic) out = `<em>${out}</em>`;
      if (r.bold) out = `<strong>${out}</strong>`;
      return out;
    })
    .join("");
}

function paragraphToHtml(p: WordParagraphBlock, compact = false): string {
  const styles: string[] = [
    `text-align: ${p.align}`,
    compact ? "margin: 0" : "margin: 0 0 3.5pt 0",
  ];
  if (p.firstLineIndentLevel > 0) {
    styles.push(`text-indent: ${p.firstLineIndentLevel * 27}pt`);
  }
  if (p.leftIndentLevel > 0) {
    styles.push(`padding-left: ${p.leftIndentLevel * 16}pt`);
  }
  const attrs = [
    !compact && p.pageBreakBefore ? 'data-page-break="1"' : "",
    p.firstLineIndentLevel > 0 ? `data-indent="${p.firstLineIndentLevel}"` : "",
    p.leftIndentLevel > 0 ? `data-left="${p.leftIndentLevel}"` : "",
    `style="${styles.join("; ")}"`,
  ]
    .filter(Boolean)
    .join(" ");

  return `<p ${attrs}>${runsToHtml(p.runs)}</p>`;
}

/**
 * Serializes WordDocBlock[] to clean editable HTML for the WYSIWYG Word canvas.
 */
export function wordBlocksToHtml(blocks: WordDocBlock[]): string {
  return blocks
    .map((block) => {
      if (block.kind === "paragraph") {
        return paragraphToHtml(block);
      }

      if (block.kind === "image") {
        const widthPct = Math.max(25, Math.min(95, block.widthPct ?? 72));
        const align = block.align ?? "center";
        const urlAttr = escapeAttrText(block.url);
        const capHtml = block.caption
          ? `<figcaption contenteditable="true" style="margin-top: 3pt; font-size: 10.5pt; font-style: italic; text-align: ${align}; min-height: 12pt;">${escapeHtmlText(block.caption)}</figcaption>`
          : "";
        return `<figure data-doc-image="1" data-align="${align}" data-width-pct="${widthPct}" data-url="${urlAttr}" contenteditable="false" style="margin: 8pt auto; text-align: ${align};"><img src="${urlAttr}" alt="${escapeAttrText(block.caption || "Lampiran")}" style="display: inline-block; max-width: ${widthPct}%; max-height: 240pt; object-fit: contain; border: 1px solid #d4d4d8;" />${capHtml}</figure>`;
      }

      if (block.variant === "grid" || block.variant === "matrix") {
        const weights = block.colWidthsWeight ?? [];
        const totalW = weights.reduce((a, b) => a + b, 0);
        const colgroupHtml =
          totalW > 0
            ? `<colgroup>${weights
                .map(
                  (w) =>
                    `<col style="width: ${((w / totalW) * 100).toFixed(2)}%;" />`
                )
                .join("")}</colgroup>`
            : "";

        const rowsHtml = block.rows
          .map(
            (row) =>
              `<tr>${row
                .map((cell) => {
                  const attrs: string[] = [];
                  if (cell.colSpan && cell.colSpan > 1) {
                    attrs.push(`colspan="${cell.colSpan}"`);
                  }
                  if (cell.rowSpan && cell.rowSpan > 1) {
                    attrs.push(`rowspan="${cell.rowSpan}"`);
                  }
                  if (cell.isHeader) attrs.push('data-header="1"');
                  if (cell.valign) attrs.push(`data-valign="${cell.valign}"`);

                  const effectiveShade = cell.isMatrixDay
                    ? cell.matrixActive
                      ? "00B050"
                      : ""
                    : cell.shadeHex || "";

                  if (cell.isMatrixDay) {
                    attrs.push('data-matrix-day="1"');
                    attrs.push(
                      `data-active="${cell.matrixActive ? "1" : "0"}"`
                    );
                    attrs.push('contenteditable="false"');
                  }
                  if (effectiveShade) {
                    attrs.push(`data-shade="${effectiveShade}"`);
                  }

                  const pad = cell.isMatrixDay
                    ? "2pt 1pt"
                    : block.variant === "matrix"
                      ? "2.5pt 3pt"
                      : "3pt 4pt";
                  const styleParts = [
                    `vertical-align: ${
                      cell.valign === "center" ? "middle" : "top"
                    }`,
                    `padding: ${pad}`,
                    "border: 1px solid #000000",
                    effectiveShade
                      ? `background-color: #${effectiveShade}`
                      : "",
                    cell.isMatrixDay ? "cursor: pointer; text-align: center" : "",
                  ].filter(Boolean);

                  const innerHtml = cell.isMatrixDay
                    ? '<p style="text-align: center; margin: 0;"><br /></p>'
                    : cell.paragraphs
                        .map((p) => paragraphToHtml(p, true))
                        .join("");

                  return `<td ${attrs.join(" ")} style="${styleParts.join(
                    "; "
                  )}">${innerHtml}</td>`;
                })
                .join("")}</tr>`
          )
          .join("");

        const weightsAttr =
          weights.length > 0 ? ` data-col-weights="${weights.join(",")}"` : "";
        return `<table data-doc-table="${block.variant}"${weightsAttr} style="width: 100%; border-collapse: collapse; table-layout: fixed; margin: 4pt 0;">${colgroupHtml}<tbody>${rowsHtml}</tbody></table>`;
      }

      if (block.variant === "signature") {
        const rowsHtml = block.rows
          .map(
            (row) =>
              `<tr>${row
                .map(
                  (cell) =>
                    `<td style="width: 50%; vertical-align: top; padding: 2pt 6pt;">${cell.paragraphs
                      .map((p) => paragraphToHtml(p, false))
                      .join("")}</td>`
                )
                .join("")}</tr>`
          )
          .join("");
        return `<table data-doc-table="signature" style="width: 100%; border-collapse: collapse; table-layout: fixed; margin: 4pt 0;"><tbody>${rowsHtml}</tbody></table>`;
      }

      // Metadata alignment table (Label : Value)
      const indentLeftStyle = block.indentLeft ? "margin-left: 16pt;" : "";
      const rowsHtml = block.rows
        .map((row) => {
          const c0 =
            row[0]?.paragraphs.map((p) => paragraphToHtml(p, false)).join("") ??
            "";
          const c1 =
            row[1]?.paragraphs.map((p) => paragraphToHtml(p, false)).join("") ??
            "";
          const c2 =
            row[2]?.paragraphs.map((p) => paragraphToHtml(p, false)).join("") ??
            "";
          return `<tr><td style="width: 28%; vertical-align: top; padding: 1pt 2pt;">${c0}</td><td style="width: 3%; vertical-align: top; padding: 1pt 2pt;">${c1}</td><td style="width: 69%; vertical-align: top; padding: 1pt 2pt;">${c2}</td></tr>`;
        })
        .join("");

      return `<table data-doc-table="meta"${
        block.indentLeft ? ' data-indent-left="1"' : ""
      } style="width: ${block.indentLeft ? "calc(100% - 16pt)" : "100%"}; ${indentLeftStyle} border-collapse: collapse; table-layout: fixed; margin: 2pt 0 6pt 0;"><tbody>${rowsHtml}</tbody></table>`;
    })
    .join("");
}

function readAlign(el: HTMLElement): WordParagraphBlock["align"] {
  const inline = (el.style?.textAlign || el.getAttribute("align") || "").toLowerCase();
  if (inline === "center" || inline === "right" || inline === "justify") {
    return inline;
  }
  return "left";
}

function readIndentLevel(el: HTMLElement): number {
  const dataVal = Number(el.dataset?.indent);
  if (Number.isFinite(dataVal) && dataVal > 0) {
    return Math.min(3, Math.round(dataVal));
  }
  const textIndent = el.style?.textIndent || "";
  const ptMatch = textIndent.match(/^([\d.]+)pt$/i);
  if (ptMatch) {
    return Math.min(3, Math.max(0, Math.round(Number(ptMatch[1]) / 27)));
  }
  return 0;
}

function readLeftIndentLevel(el: HTMLElement, extraLeft: number): number {
  const dataVal = Number(el.dataset?.left);
  if (Number.isFinite(dataVal) && dataVal > 0) {
    return Math.min(3, Math.round(dataVal)) + extraLeft;
  }
  const pad = el.style?.paddingLeft || el.style?.marginLeft || "";
  const ptMatch = pad.match(/^([\d.]+)pt$/i);
  if (ptMatch && Number(ptMatch[1]) >= 10) {
    return Math.min(3, Math.max(1, Math.round(Number(ptMatch[1]) / 16))) + extraLeft;
  }
  return extraLeft;
}

function collectLineRunsByBr(
  node: Node,
  style: { bold?: boolean; italic?: boolean; underline?: boolean },
  linesOut: WordInlineRun[][]
) {
  if (node.nodeType === 3) {
    // Preserve intentional spaces/nbsp while stripping browser source newlines
    const txt = (node.textContent || "")
      .replace(/[\r\n]+/g, " ")
      .replace(/\t/g, "\u00a0\u00a0\u00a0\u00a0");
    if (txt.length > 0) {
      linesOut[linesOut.length - 1].push({ text: txt, ...style });
    }
    return;
  }

  if (node.nodeType !== 1) return;
  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();

  if (tag === "BR") {
    linesOut.push([]);
    return;
  }

  const fw = el.style?.fontWeight || "";
  const bold =
    Boolean(style.bold) ||
    tag === "B" ||
    tag === "STRONG" ||
    fw === "bold" ||
    Number(fw) >= 600;
  const italic =
    Boolean(style.italic) ||
    tag === "I" ||
    tag === "EM" ||
    el.style?.fontStyle === "italic";
  const td = el.style?.textDecoration || el.style?.textDecorationLine || "";
  const underline =
    Boolean(style.underline) || tag === "U" || td.includes("underline");

  const nextStyle = { bold, italic, underline };
  for (let i = 0; i < el.childNodes.length; i += 1) {
    collectLineRunsByBr(el.childNodes[i], nextStyle, linesOut);
  }
}

function blockElToParagraphs(
  el: HTMLElement,
  opts?: { align?: WordParagraphBlock["align"]; extraLeft?: number }
): WordParagraphBlock[] {
  const align = el.style?.textAlign || el.getAttribute("align")
    ? readAlign(el)
    : opts?.align ?? "left";
  const firstLineIndentLevel = readIndentLevel(el);
  const leftIndentLevel = readLeftIndentLevel(el, opts?.extraLeft ?? 0);
  const pageBreakBefore = el.dataset?.pageBreak === "1";

  const linesRaw: WordInlineRun[][] = [[]];
  collectLineRunsByBr(el, {}, linesRaw);

  // If element ends with a sentinel <br /> (e.g. <p>Hello<br></p> or <p><br></p>)
  // drop only trailing empty slot created by HTML trailing <br /> when text precedes it.
  if (
    linesRaw.length > 1 &&
    linesRaw[linesRaw.length - 1].length === 0
  ) {
    const anyTextBefore = linesRaw
      .slice(0, -1)
      .some((l) => l.some((r) => r.text.length > 0));
    if (anyTextBefore || linesRaw.length === 2) {
      linesRaw.pop();
    }
  }

  return linesRaw.map((runs, idx) => ({
    kind: "paragraph",
    align,
    firstLineIndentLevel: idx === 0 ? firstLineIndentLevel : 0,
    leftIndentLevel,
    ...(idx === 0 && pageBreakBefore ? { pageBreakBefore: true } : {}),
    runs: normalizeRuns(runs),
  }));
}

function collectContainerParagraphs(
  container: HTMLElement,
  defaultAlign: WordParagraphBlock["align"] = "left",
  extraLeft = 0
): WordParagraphBlock[] {
  const out: WordParagraphBlock[] = [];
  let inlineRunsBuffer: WordInlineRun[] = [];

  const flushInlineBuffer = () => {
    const norm = normalizeRuns(inlineRunsBuffer);
    if (norm.length > 0) {
      out.push({
        kind: "paragraph",
        align: defaultAlign,
        firstLineIndentLevel: 0,
        leftIndentLevel: extraLeft,
        runs: norm,
      });
    }
    inlineRunsBuffer = [];
  };

  for (let i = 0; i < container.childNodes.length; i += 1) {
    const child = container.childNodes[i];
    if (child.nodeType === 3) {
      const lines: WordInlineRun[][] = [[]];
      collectLineRunsByBr(child, {}, lines);
      if (lines[0].some((r) => r.text.trim().length > 0 || r.text.includes("\u00a0"))) {
        inlineRunsBuffer.push(...lines[0]);
      }
      continue;
    }

    if (child.nodeType !== 1) continue;
    const el = child as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === "P" || tag === "DIV" || /^H[1-6]$/.test(tag)) {
      flushInlineBuffer();
      // If a browser wrapped inner block tags inside a stray <div>, check child block tags
      const hasNestedBlocks = Array.from(el.children).some((c) =>
        /^(P|DIV|UL|OL|TABLE)$/i.test(c.tagName)
      );
      if (tag === "DIV" && hasNestedBlocks) {
        out.push(
          ...collectContainerParagraphs(el, readAlign(el), readLeftIndentLevel(el, extraLeft))
        );
      } else {
        out.push(...blockElToParagraphs(el, { align: defaultAlign, extraLeft }));
      }
    } else if (tag === "BLOCKQUOTE") {
      flushInlineBuffer();
      out.push(...collectContainerParagraphs(el, defaultAlign, extraLeft + 1));
    } else if (tag === "UL" || tag === "OL") {
      flushInlineBuffer();
      const items = Array.from(el.children).filter(
        (c) => c.tagName.toUpperCase() === "LI"
      );
      items.forEach((li, idx) => {
        const prefix = tag === "OL" ? `${idx + 1}. ` : "• ";
        const liParas = blockElToParagraphs(li as HTMLElement, {
          align: defaultAlign,
          extraLeft: extraLeft + 1,
        });
        if (liParas.length > 0) {
          liParas[0].runs = normalizeRuns([{ text: prefix }, ...liParas[0].runs]);
          out.push(...liParas);
        }
      });
    } else if (tag === "BR") {
      flushInlineBuffer();
      out.push(makeSpacer(defaultAlign));
    } else {
      const lines: WordInlineRun[][] = [[]];
      collectLineRunsByBr(el, {}, lines);
      inlineRunsBuffer.push(...(lines[0] || []));
      for (let li = 1; li < lines.length; li += 1) {
        flushInlineBuffer();
        inlineRunsBuffer.push(...lines[li]);
      }
    }
  }

  flushInlineBuffer();
  return out;
}

/**
 * Parses live contentEditable root HTML back into deterministic WordDocBlock[] AST.
 */
export function parseWordRootToBlocks(root: HTMLElement): WordDocBlock[] {
  const blocks: WordDocBlock[] = [];
  let inlineParagraphBuffer: HTMLElement | null = null;

  const flushInlineContainer = () => {
    if (!inlineParagraphBuffer) return;
    blocks.push(...collectContainerParagraphs(inlineParagraphBuffer));
    inlineParagraphBuffer = null;
  };

  for (let i = 0; i < root.childNodes.length; i += 1) {
    const child = root.childNodes[i];
    if (child.nodeType === 1) {
      const childEl = child as HTMLElement;
      const childTag = childEl.tagName.toUpperCase();
      if (childTag === "FIGURE" && childEl.dataset?.docImage === "1") {
        flushInlineContainer();
        const url = (
          childEl.dataset.url ||
          childEl.querySelector("img")?.getAttribute("src") ||
          ""
        ).trim();
        if (url) {
          const rawAlign = (childEl.dataset.align || "center").toLowerCase();
          const align: WordImageBlock["align"] =
            rawAlign === "left" || rawAlign === "right" ? rawAlign : "center";
          const rawPct = Number(childEl.dataset.widthPct);
          const caption =
            childEl.querySelector("figcaption")?.textContent?.trim() || "";
          blocks.push({
            kind: "image",
            url,
            ...(caption ? { caption } : {}),
            align,
            widthPct: Number.isFinite(rawPct) && rawPct >= 20 ? rawPct : 72,
          });
        }
        continue;
      }
      if (childTag === "IMG") {
        flushInlineContainer();
        const url = (childEl.getAttribute("src") || "").trim();
        if (url) {
          const caption = (childEl.getAttribute("alt") || "").trim();
          blocks.push({
            kind: "image",
            url,
            ...(caption && caption !== "Lampiran" ? { caption } : {}),
            align: "center",
            widthPct: 72,
          });
        }
        continue;
      }
    }

    if (child.nodeType === 1 && (child as HTMLElement).tagName.toUpperCase() === "TABLE") {
      flushInlineContainer();
      const tblEl = child as HTMLTableElement;
      const docTable = tblEl.dataset?.docTable;
      const variant: WordTableBlock["variant"] =
        docTable === "signature"
          ? "signature"
          : docTable === "matrix"
            ? "matrix"
            : docTable === "grid"
              ? "grid"
              : "meta";
      const indentLeft = tblEl.dataset?.indentLeft === "1";
      const parsedWeights = tblEl.dataset?.colWeights
        ? tblEl.dataset.colWeights
            .split(",")
            .map((n) => Number(n.trim()))
            .filter((n) => Number.isFinite(n) && n > 0)
        : undefined;
      const colWidthsWeight =
        parsedWeights && parsedWeights.length > 0 ? parsedWeights : undefined;

      const rows: WordTableCellSpec[][] = [];
      for (let r = 0; r < tblEl.rows.length; r += 1) {
        const tr = tblEl.rows[r];
        const cellSpecs: WordTableCellSpec[] = [];
        for (let c = 0; c < tr.cells.length; c += 1) {
          const td = tr.cells[c];
          if (td.dataset?.spacer === "1") continue;
          const isMatrixDay = td.dataset?.matrixDay === "1";
          const matrixActive = td.dataset?.active === "1";
          const isHeader = td.dataset?.header === "1";
          const rawShade = td.dataset?.shade?.replace(/^#/, "").trim() || "";
          const shadeHex = isMatrixDay
            ? matrixActive
              ? "00B050"
              : undefined
            : rawShade || undefined;
          const valign =
            td.dataset?.valign === "center"
              ? "center"
              : td.dataset?.valign === "top"
                ? "top"
                : undefined;

          const paras = isMatrixDay
            ? [makeSpacer("center")]
            : collectContainerParagraphs(
                td,
                variant === "signature" ? "center" : "left",
                0
              );

          const spec: WordTableCellSpec = {
            paragraphs:
              paras.length > 0
                ? paras
                : [makeSpacer(variant === "signature" ? "center" : "left")],
          };
          if (td.colSpan > 1) spec.colSpan = td.colSpan;
          if (td.rowSpan > 1) spec.rowSpan = td.rowSpan;
          if (shadeHex) spec.shadeHex = shadeHex;
          if (isHeader) spec.isHeader = true;
          if (isMatrixDay) {
            spec.isMatrixDay = true;
            spec.matrixActive = matrixActive;
          }
          if (valign) spec.valign = valign;
          cellSpecs.push(spec);
        }
        if (cellSpecs.length > 0) rows.push(cellSpecs);
      }
      if (rows.length > 0) {
        blocks.push({
          kind: "table",
          variant,
          indentLeft,
          ...(colWidthsWeight ? { colWidthsWeight } : {}),
          rows,
        });
      }
      continue;
    }

    if (!inlineParagraphBuffer && typeof document !== "undefined") {
      inlineParagraphBuffer = document.createElement("div");
    }
    if (inlineParagraphBuffer) {
      inlineParagraphBuffer.appendChild(child.cloneNode(true));
    }
  }

  flushInlineContainer();
  return blocks.length > 0 ? blocks : [makeSpacer()];
}
