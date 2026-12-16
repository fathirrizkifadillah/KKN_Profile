import JSZip from "jszip";
import type { DriveFolderKey } from "@/lib/drive-folders";
import type {
  WordCanvasDocument,
  WordDocBlock,
  WordImageBlock,
  WordInlineRun,
  WordParagraphBlock,
  WordTableBlock,
  WordTableCellSpec,
} from "@/lib/word-canvas-doc";

interface XmlNode {
  tag: string;
  local: string;
  attrs: Record<string, string>;
  children: Array<XmlNode | string>;
}

function decodeXmlEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g,
    (_, entity: string) => {
      if (entity === "amp") return "&";
      if (entity === "lt") return "<";
      if (entity === "gt") return ">";
      if (entity === "quot") return '"';
      if (entity === "apos") return "'";
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        const cp = parseInt(entity.slice(2), 16);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
      }
      if (entity.startsWith("#")) {
        const cp = parseInt(entity.slice(1), 10);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
      }
      return "";
    }
  );
}

function parseAttributes(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(raw)) !== null) {
    const key = m[1];
    const val = decodeXmlEntities(m[2] ?? m[3] ?? "");
    attrs[key] = val;
    const colonIdx = key.indexOf(":");
    if (colonIdx !== -1) {
      const localKey = key.slice(colonIdx + 1);
      if (!(localKey in attrs)) attrs[localKey] = val;
    }
  }
  return attrs;
}

/** Deterministic lightweight XML parser (works cleanly in Browser & Node SSR/tests). */
function parseXmlTree(xml: string): XmlNode | null {
  const root: XmlNode = { tag: "root", local: "root", attrs: {}, children: [] };
  const stack: XmlNode[] = [root];
  let idx = 0;

  while (idx < xml.length) {
    const lt = xml.indexOf("<", idx);
    if (lt === -1) {
      const tail = decodeXmlEntities(xml.slice(idx));
      if (tail) stack[stack.length - 1].children.push(tail);
      break;
    }
    if (lt > idx) {
      const text = decodeXmlEntities(xml.slice(idx, lt));
      if (text) stack[stack.length - 1].children.push(text);
    }

    if (xml.startsWith("<!--", lt)) {
      const endComment = xml.indexOf("-->", lt + 4);
      idx = endComment === -1 ? xml.length : endComment + 3;
      continue;
    }
    if (xml.startsWith("<![CDATA[", lt)) {
      const endCdata = xml.indexOf("]]>", lt + 9);
      const text =
        endCdata === -1 ? xml.slice(lt + 9) : xml.slice(lt + 9, endCdata);
      if (text) stack[stack.length - 1].children.push(text);
      idx = endCdata === -1 ? xml.length : endCdata + 3;
      continue;
    }
    if (xml.startsWith("<?", lt) || xml.startsWith("<!", lt)) {
      const endDecl = xml.indexOf(">", lt + 2);
      idx = endDecl === -1 ? xml.length : endDecl + 1;
      continue;
    }

    const gt = xml.indexOf(">", lt + 1);
    if (gt === -1) break;

    const rawTag = xml.slice(lt + 1, gt).trim();
    idx = gt + 1;
    if (!rawTag) continue;

    if (rawTag.startsWith("/")) {
      if (stack.length > 1) stack.pop();
      continue;
    }

    const selfClosing = rawTag.endsWith("/");
    const body = selfClosing ? rawTag.slice(0, -1).trim() : rawTag;
    const spaceMatch = body.match(/^([^\s/]+)([\s\S]*)$/);
    if (!spaceMatch) continue;

    const fullTag = spaceMatch[1];
    const colon = fullTag.indexOf(":");
    const local = colon === -1 ? fullTag : fullTag.slice(colon + 1);
    const node: XmlNode = {
      tag: fullTag,
      local,
      attrs: parseAttributes(spaceMatch[2] || ""),
      children: [],
    };
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) {
      stack.push(node);
    }
  }

  return (
    root.children.find((c): c is XmlNode => typeof c !== "string") ?? null
  );
}

function childElements(node: XmlNode | undefined, local?: string): XmlNode[] {
  if (!node) return [];
  const out: XmlNode[] = [];
  for (const ch of node.children) {
    if (typeof ch === "string") continue;
    if (!local || ch.local === local) out.push(ch);
  }
  return out;
}

function firstChild(node: XmlNode | undefined, local: string): XmlNode | undefined {
  if (!node) return undefined;
  for (const ch of node.children) {
    if (typeof ch !== "string" && ch.local === local) return ch;
  }
  return undefined;
}

function findDescendants(node: XmlNode | undefined, local: string): XmlNode[] {
  if (!node) return [];
  const out: XmlNode[] = [];
  const visit = (cur: XmlNode) => {
    for (const ch of cur.children) {
      if (typeof ch === "string") continue;
      if (ch.local === local) out.push(ch);
      visit(ch);
    }
  };
  visit(node);
  return out;
}

function extractText(node: XmlNode): string {
  let s = "";
  for (const ch of node.children) {
    s += typeof ch === "string" ? ch : extractText(ch);
  }
  return s;
}

function attrVal(node: XmlNode | undefined, key: string): string {
  if (!node) return "";
  return node.attrs[key] ?? "";
}

function guessMimeFromPath(target: string): string | null {
  const lower = target.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".webp")) return "image/webp";
  return null;
}

async function extractMediaMap(zip: JSZip): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const relFile = zip.file("word/_rels/document.xml.rels");
  if (!relFile) return map;

  const relXml = await relFile.async("string");
  const relTree = parseXmlTree(relXml);
  if (!relTree) return map;

  const rels = findDescendants(relTree, "Relationship");
  for (const rel of rels) {
    const id = attrVal(rel, "Id");
    const target = attrVal(rel, "Target");
    if (!id || !target || target.startsWith("http")) continue;
    const normalized = target.replace(/^\/+/, "");
    const zipPath = normalized.startsWith("word/")
      ? normalized
      : `word/${normalized}`;
    const mime = guessMimeFromPath(zipPath);
    if (!mime) continue;
    const fileEntry = zip.file(zipPath);
    if (!fileEntry) continue;
    const b64 = await fileEntry.async("base64");
    map.set(id, `data:${mime};base64,${b64}`);
  }
  return map;
}

function isToggleEnabled(rPr: XmlNode | undefined, name: string): boolean {
  const node = firstChild(rPr, name);
  if (!node) return false;
  const val = (attrVal(node, "val") || "").toLowerCase();
  if (val === "0" || val === "false" || val === "none") return false;
  return true;
}

function parseRunsAndMedia(
  container: XmlNode,
  mediaMap: Map<string, string>,
  align: WordParagraphBlock["align"],
  firstLineIndentLevel: number,
  leftIndentLevel: number,
  startsWithPageBreak: boolean
): Array<WordParagraphBlock | WordImageBlock> {
  const out: Array<WordParagraphBlock | WordImageBlock> = [];
  let lineRuns: WordInlineRun[] = [];
  let pageBreakPending = startsWithPageBreak;

  const flushLine = () => {
    out.push({
      kind: "paragraph",
      align,
      firstLineIndentLevel: out.length === 0 ? firstLineIndentLevel : 0,
      leftIndentLevel,
      ...(pageBreakPending ? { pageBreakBefore: true } : {}),
      runs: lineRuns,
    });
    pageBreakPending = false;
    lineRuns = [];
  };

  const visitRunContainer = (node: XmlNode) => {
    for (const ch of childElements(node)) {
      if (ch.local === "hyperlink" || ch.local === "sdtContent") {
        visitRunContainer(ch);
        continue;
      }
      if (ch.local !== "r") continue;

      const rPr = firstChild(ch, "rPr");
      const bold =
        isToggleEnabled(rPr, "b") || isToggleEnabled(rPr, "bCs");
      const italic =
        isToggleEnabled(rPr, "i") || isToggleEnabled(rPr, "iCs");
      const underline = isToggleEnabled(rPr, "u");

      for (const rc of childElements(ch)) {
        if (rc.local === "t" || rc.local === "delText") {
          const text = extractText(rc);
          if (text) {
            lineRuns.push({
              text,
              ...(bold ? { bold: true } : {}),
              ...(italic ? { italic: true } : {}),
              ...(underline ? { underline: true } : {}),
            });
          }
        } else if (rc.local === "tab") {
          lineRuns.push({ text: "\u00a0\u00a0\u00a0\u00a0" });
        } else if (rc.local === "br") {
          const brType = attrVal(rc, "type").toLowerCase();
          if (brType === "page") {
            if (lineRuns.length > 0) flushLine();
            pageBreakPending = true;
          } else {
            flushLine();
          }
        } else if (rc.local === "drawing" || rc.local === "pict") {
          const blips = findDescendants(rc, "blip");
          const imgDatas = findDescendants(rc, "imagedata");
          const relId =
            attrVal(blips[0], "embed") ||
            attrVal(imgDatas[0], "id") ||
            "";
          const dataUrl = relId ? mediaMap.get(relId) : undefined;
          if (dataUrl) {
            if (lineRuns.length > 0) flushLine();
            out.push({
              kind: "image",
              url: dataUrl,
              align: align === "justify" ? "center" : align,
              widthPct: 72,
            });
          }
        }
      }
    }
  };

  visitRunContainer(container);
  if (lineRuns.length > 0 || out.length === 0 || pageBreakPending) {
    flushLine();
  }
  return out;
}

function parseParagraphNode(
  pNode: XmlNode,
  mediaMap: Map<string, string>,
  forcedPageBreak: boolean
): Array<WordParagraphBlock | WordImageBlock> {
  const pPr = firstChild(pNode, "pPr");
  const jc = attrVal(firstChild(pPr, "jc"), "val").toLowerCase();
  const align: WordParagraphBlock["align"] =
    jc === "center" || jc === "right"
      ? jc
      : jc === "both"
        ? "justify"
        : "left";

  const ind = firstChild(pPr, "ind");
  const firstLineDxa = Number(attrVal(ind, "firstLine")) || 0;
  const leftDxa = Number(attrVal(ind, "left")) || 0;
  const firstLineIndentLevel = Math.min(3, Math.max(0, Math.round(firstLineDxa / 540)));
  const leftIndentLevel = Math.min(3, Math.max(0, Math.round(leftDxa / 360)));
  const hasPageBreakPr = Boolean(firstChild(pPr, "pageBreakBefore"));
  const hasListPr = Boolean(firstChild(pPr, "numPr"));

  const items = parseRunsAndMedia(
    pNode,
    mediaMap,
    align,
    firstLineIndentLevel,
    leftIndentLevel,
    forcedPageBreak || hasPageBreakPr
  );

  if (hasListPr && items[0]?.kind === "paragraph") {
    items[0].runs = [{ text: "• " }, ...items[0].runs];
  }
  return items;
}

function isBorderNone(bordersNode: XmlNode | undefined): boolean {
  if (!bordersNode) return false;
  const sides = childElements(bordersNode);
  if (sides.length === 0) return false;
  return sides.every((s) => {
    const val = (attrVal(s, "val") || "").toLowerCase();
    return val === "none" || val === "nil";
  });
}

function looksLikeKopTable(rows: WordTableCellSpec[][]): boolean {
  const fullText = rows
    .flat()
    .flatMap((c) => c.paragraphs)
    .flatMap((p) => p.runs)
    .map((r) => r.text)
    .join(" ")
    .toUpperCase();
  return (
    fullText.includes("UNIVERSITAS SILIWANGI") &&
    (fullText.includes("KEMENTERIAN") || fullText.includes("KKN 111"))
  );
}

function parseTableNode(
  tblNode: XmlNode,
  mediaMap: Map<string, string>
): WordTableBlock | null {
  const tblPr = firstChild(tblNode, "tblPr");
  const tblBorders = firstChild(tblPr, "tblBorders");
  const tableNoBorders = isBorderNone(tblBorders);

  const tblGrid = firstChild(tblNode, "tblGrid");
  const colWidths = childElements(tblGrid, "gridCol")
    .map((gc) => Number(attrVal(gc, "w")))
    .filter((w) => Number.isFinite(w) && w > 0);

  const trNodes = childElements(tblNode, "tr");
  if (trNodes.length === 0) return null;

  interface TempCell {
    spec: WordTableCellSpec;
    colStart: number;
    colSpan: number;
    vMergeState: "none" | "restart" | "continue";
    allBordersNone: boolean;
  }

  const parsedRows: { isHeader: boolean; cells: TempCell[] }[] = [];

  for (const tr of trNodes) {
    const trPr = firstChild(tr, "trPr");
    const isHeader = Boolean(firstChild(trPr, "tblHeader"));
    const cells: TempCell[] = [];
    let colCursor = 0;

    for (const tc of childElements(tr, "tc")) {
      const tcPr = firstChild(tc, "tcPr");
      const gridSpan = Math.max(
        1,
        Number(attrVal(firstChild(tcPr, "gridSpan"), "val")) || 1
      );
      const vMergeEl = firstChild(tcPr, "vMerge");
      const vMergeState: TempCell["vMergeState"] = vMergeEl
        ? attrVal(vMergeEl, "val").toLowerCase() === "restart"
          ? "restart"
          : "continue"
        : "none";

      const shdFill = (attrVal(firstChild(tcPr, "shd"), "fill") || "")
        .replace(/^#/, "")
        .toUpperCase();
      const shadeHex =
        /^[0-9A-F]{6}$/.test(shdFill) &&
        shdFill !== "FFFFFF" &&
        shdFill !== "AUTO"
          ? shdFill
          : undefined;

      const vAlignRaw = (attrVal(firstChild(tcPr, "vAlign"), "val") || "").toLowerCase();
      const valign: WordTableCellSpec["valign"] =
        vAlignRaw === "center" ? "center" : vAlignRaw === "top" ? "top" : undefined;

      const tcBorders = firstChild(tcPr, "tcBorders");
      const allBordersNone =
        isBorderNone(tcBorders) || (!tcBorders && tableNoBorders);

      const cellParagraphs: WordParagraphBlock[] = [];
      for (const pNode of childElements(tc, "p")) {
        const items = parseParagraphNode(pNode, mediaMap, false);
        for (const it of items) {
          if (it.kind === "paragraph") cellParagraphs.push(it);
        }
      }
      if (cellParagraphs.length === 0) {
        cellParagraphs.push({
          kind: "paragraph",
          align: "left",
          firstLineIndentLevel: 0,
          leftIndentLevel: 0,
          runs: [],
        });
      }

      const spec: WordTableCellSpec = {
        paragraphs: cellParagraphs,
        ...(gridSpan > 1 ? { colSpan: gridSpan } : {}),
        ...(shadeHex ? { shadeHex } : {}),
        ...(isHeader ? { isHeader: true } : {}),
        ...(valign ? { valign } : {}),
      };

      cells.push({
        spec,
        colStart: colCursor,
        colSpan: gridSpan,
        vMergeState,
        allBordersNone,
      });
      colCursor += gridSpan;
    }
    parsedRows.push({ isHeader, cells });
  }

  // Compute rowSpan from vMerge="restart" + continuation cells
  const activeVMerge = new Map<number, WordTableCellSpec>();
  const finalRows: WordTableCellSpec[][] = [];
  let borderlessCellsCount = 0;
  let totalCellsCount = 0;

  for (const row of parsedRows) {
    const outCells: WordTableCellSpec[] = [];
    for (const tc of row.cells) {
      totalCellsCount += 1;
      if (tc.allBordersNone) borderlessCellsCount += 1;

      if (tc.vMergeState === "continue") {
        const anchor = activeVMerge.get(tc.colStart);
        if (anchor) {
          anchor.rowSpan = (anchor.rowSpan ?? 1) + 1;
          continue;
        }
      }

      if (tc.vMergeState === "restart") {
        tc.spec.rowSpan = 1;
        activeVMerge.set(tc.colStart, tc.spec);
      } else {
        activeVMerge.delete(tc.colStart);
      }

      outCells.push(tc.spec);
    }
    if (outCells.length > 0) finalRows.push(outCells);
  }

  if (finalRows.length === 0 || looksLikeKopTable(finalRows)) {
    return null;
  }

  const mostlyBorderless =
    tableNoBorders ||
    (totalCellsCount > 0 && borderlessCellsCount >= totalCellsCount * 0.8);
  const colCount =
    colWidths.length > 0
      ? colWidths.length
      : Math.max(...finalRows.map((r) => r.length), 1);

  let variant: WordTableBlock["variant"] = "grid";
  let indentLeft = false;

  if (mostlyBorderless) {
    const hasMetaColon3 =
      colCount === 3 &&
      finalRows.some(
        (r) => r[1]?.paragraphs[0]?.runs.map((x) => x.text).join("").trim() === ":"
      );
    const hasMetaColon4 =
      colCount === 4 &&
      finalRows.some(
        (r) =>
          r[0]?.paragraphs.every((p) => p.runs.length === 0) &&
          r[2]?.paragraphs[0]?.runs.map((x) => x.text).join("").trim() === ":"
      );

    if (hasMetaColon3 || hasMetaColon4) {
      variant = "meta";
      if (hasMetaColon4) {
        indentLeft = true;
        finalRows.forEach((r) => {
          if (r.length >= 4) r.shift();
        });
      }
    } else if (colCount === 2) {
      variant = "signature";
    }
  } else if (colCount >= 18) {
    variant = "matrix";
    for (const r of finalRows) {
      if (r.some((c) => c.isHeader)) continue;
      for (const c of r) {
        const text = c.paragraphs
          .flatMap((p) => p.runs)
          .map((x) => x.text)
          .join("")
          .trim();
        if (!text && c.colSpan === undefined) {
          c.isMatrixDay = true;
          c.matrixActive = c.shadeHex === "00B050";
        }
      }
    }
  }

  return {
    kind: "table",
    variant,
    ...(indentLeft ? { indentLeft: true } : {}),
    ...(variant === "grid" || variant === "matrix"
      ? colWidths.length > 0
        ? { colWidthsWeight: colWidths }
        : {}
      : {}),
    rows: finalRows,
  };
}

/**
 * Parses a `.docx` binary buffer (created by this app, Microsoft Word, or Google Docs)
 * into a WYSIWYG-editable WordCanvasDocument ready for Kanvas Word, PDF Preview, & Drive save.
 */
export async function parseDocxBufferToWordCanvas(
  buffer: ArrayBuffer | Uint8Array,
  opts?: {
    filename?: string;
    folderKey?: DriveFolderKey;
  }
): Promise<WordCanvasDocument> {
  const zip = await JSZip.loadAsync(buffer);
  const docEntry = zip.file("word/document.xml");
  if (!docEntry) {
    throw new Error("Berkas Word (.docx) tidak valid atau rusak (word/document.xml tidak ditemukan).");
  }

  const [docXml, mediaMap] = await Promise.all([
    docEntry.async("string"),
    extractMediaMap(zip),
  ]);

  const tree = parseXmlTree(docXml);
  const body = tree ? firstChild(tree, "body") : undefined;
  if (!body) {
    throw new Error("Isi dokumen Word tidak dapat dibaca.");
  }

  const sectPr = firstChild(body, "sectPr");
  const pgSz = firstChild(sectPr, "pgSz");
  const orientRaw = attrVal(pgSz, "orient").toLowerCase();
  const pgW = Number(attrVal(pgSz, "w")) || 0;
  const pgH = Number(attrVal(pgSz, "h")) || 0;
  const isLandscape =
    orientRaw === "landscape" || (pgW > 0 && pgH > 0 && pgW > pgH);

  const blocks: WordDocBlock[] = [];
  let pendingPageBreak = false;

  for (const ch of childElements(body)) {
    if (ch.local === "p") {
      const pPr = firstChild(ch, "pPr");
      const sectInP = firstChild(pPr, "sectPr");
      const innerOnlyBreak =
        childElements(ch, "r").length === 1 &&
        childElements(childElements(ch, "r")[0], "br").some(
          (b) => attrVal(b, "type").toLowerCase() === "page"
        ) &&
        childElements(childElements(ch, "r")[0], "drawing").length === 0 &&
        childElements(childElements(ch, "r")[0], "pict").length === 0 &&
        !extractText(ch).trim();

      if (innerOnlyBreak) {
        pendingPageBreak = true;
        continue;
      }

      const items = parseParagraphNode(ch, mediaMap, pendingPageBreak);
      pendingPageBreak = Boolean(sectInP);
      blocks.push(...items);
    } else if (ch.local === "tbl") {
      pendingPageBreak = false;
      const parsedTable = parseTableNode(ch, mediaMap);
      if (parsedTable) blocks.push(parsedTable);
    }
  }

  const cleanBase = (opts?.filename || "Dokumen_Drive_KKN111")
    .trim()
    .replace(/\.(docx|pdf|doc)$/i, "");

  return {
    filenameBase: cleanBase || "Dokumen_Drive_KKN111",
    folderKey: opts?.folderKey ?? "surat-keluar",
    orientation: isLandscape ? "landscape" : "portrait",
    compactHeader: isLandscape,
    blocks:
      blocks.length > 0
        ? blocks
        : [
            {
              kind: "paragraph",
              align: "left",
              firstLineIndentLevel: 0,
              leftIndentLevel: 0,
              runs: [],
            },
          ],
  };
}
