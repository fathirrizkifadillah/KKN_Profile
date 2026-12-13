import type { DriveFolderKey } from "@/lib/drive-folders";
import { parseInlineBoldSegments, parseRichParagraphs } from "@/lib/rich-text";
import {
  isBlankOrDotsPlaceholder,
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
  runs: WordInlineRun[];
}

export interface WordTableCellSpec {
  paragraphs: WordParagraphBlock[];
}

export interface WordTableBlock {
  kind: "table";
  variant: "meta" | "signature";
  indentLeft?: boolean;
  rows: WordTableCellSpec[][];
}

export type WordDocBlock = WordParagraphBlock | WordTableBlock;

export interface WordCanvasDocument {
  filenameBase: string;
  folderKey: DriveFolderKey;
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
    runs: runsFromInlineText(text, {
      bold: opts?.bold,
      italic: opts?.italic,
      underline: opts?.underline,
    }),
  };
}

function makeMetaRows(
  pairs: Array<[string, string]>
): WordTableCellSpec[][] {
  return pairs.map(([label, val]) => [
    { paragraphs: [makePara(label)] },
    { paragraphs: [makePara(":")] },
    { paragraphs: [makePara(val)] },
  ]);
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
    ];

    return {
      filenameBase: d.filenameBase || "BA_KKN111",
      folderKey: "berita-acara",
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
    eventPairs.push(["Hari, tanggal", d.eventDateText.trim()]);
  if (d.eventTime.trim()) eventPairs.push(["Waktu", d.eventTime.trim()]);
  if (d.eventPlace.trim()) eventPairs.push(["Tempat", d.eventPlace.trim()]);
  if (d.eventAgenda.trim()) eventPairs.push(["Acara", d.eventAgenda.trim()]);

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
  ];

  return {
    filenameBase: d.filenameBase || "Surat_KKN111",
    folderKey: "surat-keluar",
    blocks,
  };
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

function paragraphToHtml(p: WordParagraphBlock): string {
  const styles: string[] = [
    `text-align: ${p.align}`,
    "margin: 0 0 3.5pt 0",
  ];
  if (p.firstLineIndentLevel > 0) {
    styles.push(`text-indent: ${p.firstLineIndentLevel * 27}pt`);
  }
  if (p.leftIndentLevel > 0) {
    styles.push(`padding-left: ${p.leftIndentLevel * 16}pt`);
  }
  const attrs = [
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

      if (block.variant === "signature") {
        const rowsHtml = block.rows
          .map(
            (row) =>
              `<tr>${row
                .map(
                  (cell) =>
                    `<td style="width: 50%; vertical-align: top; padding: 2pt 6pt;">${cell.paragraphs
                      .map(paragraphToHtml)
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
          const c0 = row[0]?.paragraphs.map(paragraphToHtml).join("") ?? "";
          const c1 = row[1]?.paragraphs.map(paragraphToHtml).join("") ?? "";
          const c2 = row[2]?.paragraphs.map(paragraphToHtml).join("") ?? "";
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
    if (child.nodeType === 1 && (child as HTMLElement).tagName.toUpperCase() === "TABLE") {
      flushInlineContainer();
      const tblEl = child as HTMLTableElement;
      const variant =
        tblEl.dataset?.docTable === "signature" ? "signature" : "meta";
      const indentLeft = tblEl.dataset?.indentLeft === "1";
      const rows: WordTableCellSpec[][] = [];
      for (let r = 0; r < tblEl.rows.length; r += 1) {
        const tr = tblEl.rows[r];
        const cellSpecs: WordTableCellSpec[] = [];
        for (let c = 0; c < tr.cells.length; c += 1) {
          const td = tr.cells[c];
          if (td.dataset?.spacer === "1") continue;
          const paras = collectContainerParagraphs(
            td,
            variant === "signature" ? "center" : "left",
            0
          );
          cellSpecs.push({
            paragraphs:
              paras.length > 0
                ? paras
                : [makeSpacer(variant === "signature" ? "center" : "left")],
          });
        }
        if (cellSpecs.length > 0) rows.push(cellSpecs);
      }
      if (rows.length > 0) {
        blocks.push({ kind: "table", variant, indentLeft, rows });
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
