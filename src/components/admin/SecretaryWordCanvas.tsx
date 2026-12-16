"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUUpLeft,
  ArrowUUpRight,
  ListBullets,
  ListNumbers,
  TextAlignCenter,
  TextAlignJustify,
  TextAlignLeft,
  TextAlignRight,
  TextB,
  TextIndent,
  TextItalic,
  TextOutdent,
  TextUnderline,
} from "@phosphor-icons/react";
import { parseWordRootToBlocks, type WordDocBlock } from "@/lib/word-canvas-doc";
import type { SiteSettings } from "@/types/kkn";

interface FormatState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: "left" | "center" | "right" | "justify";
}

function closestBlockInEditor(
  node: Node | null,
  root: HTMLElement | null
): HTMLElement | null {
  let cur: Node | null = node;
  while (cur && cur !== root) {
    if (cur.nodeType === 1) {
      const el = cur as HTMLElement;
      const tag = el.tagName.toUpperCase();
      if (tag === "P" || tag === "DIV" || tag === "LI" || /^H[1-6]$/.test(tag)) {
        return el;
      }
      if (tag === "TD") return null;
    }
    cur = cur.parentNode;
  }
  return null;
}

function closestTableCell(
  node: Node | null,
  root: HTMLElement | null
): HTMLTableCellElement | null {
  let cur: Node | null = node;
  while (cur && cur !== root) {
    if (cur.nodeType === 1 && (cur as HTMLElement).tagName.toUpperCase() === "TD") {
      return cur as HTMLTableCellElement;
    }
    cur = cur.parentNode;
  }
  return null;
}

function placeCaretInsideCell(cell: HTMLTableCellElement) {
  const sel = window.getSelection();
  if (!sel) return;
  const target = cell.querySelector("p") || cell;
  const range = document.createRange();
  range.selectNodeContents(target);
  range.collapse(false);
  sel.removeAllRanges();
  sel.addRange(range);
}

/**
 * Interactive A4 Word-style WYSIWYG canvas with fixed official Kop Surat.
 */
export function SecretaryWordCanvas({
  settings,
  initialHtml,
  seedKey,
  onBlocksChange,
  orientation = "portrait",
  compactHeader = false,
  hintText,
}: {
  settings: SiteSettings;
  initialHtml: string;
  seedKey: string;
  onBlocksChange: (blocks: WordDocBlock[]) => void;
  orientation?: "portrait" | "landscape";
  compactHeader?: boolean;
  hintText?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [formats, setFormats] = useState<FormatState>({
    bold: false,
    italic: false,
    underline: false,
    align: "left",
  });

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = initialHtml;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedKey]);

  const syncFormatState = useCallback(() => {
    const root = editorRef.current;
    const sel = window.getSelection();
    if (!root || !sel || !root.contains(sel.anchorNode)) return;

    const block = closestBlockInEditor(sel.anchorNode, root);
    const rawAlign = (block?.style?.textAlign || "").toLowerCase();
    const align: FormatState["align"] =
      rawAlign === "center" || rawAlign === "right" || rawAlign === "justify"
        ? rawAlign
        : "left";

    try {
      setFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        align,
      });
    } catch {
      setFormats((prev) => ({ ...prev, align }));
    }
  }, []);

  const emitBlocks = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    onBlocksChange(parseWordRootToBlocks(el));
    syncFormatState();
  }, [onBlocksChange, syncFormatState]);

  function execFormatCommand(cmd: string) {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(cmd, false);
    emitBlocks();
  }

  function adjustIndent(delta: 1 | -1) {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel) return;
    el.focus();

    let block = closestBlockInEditor(sel.anchorNode, el);
    if (!block) {
      // If selection is directly inside root or a cell, look for nearest p
      if (sel.anchorNode === el && el.firstElementChild?.tagName === "P") {
        block = el.firstElementChild as HTMLElement;
      }
    }
    if (!block) return;

    const curr = Number(block.dataset.indent || "0") || 0;
    const next = Math.max(0, Math.min(3, curr + delta));
    if (next > 0) {
      block.dataset.indent = String(next);
      block.style.textIndent = `${next * 27}pt`;
    } else {
      delete block.dataset.indent;
      block.style.textIndent = "";
    }
    emitBlocks();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === "b") {
        e.preventDefault();
        execFormatCommand("bold");
        return;
      }
      if (k === "i") {
        e.preventDefault();
        execFormatCommand("italic");
        return;
      }
      if (k === "u") {
        e.preventDefault();
        execFormatCommand("underline");
        return;
      }
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const root = editorRef.current;
      const sel = window.getSelection();
      const cell = closestTableCell(sel?.anchorNode ?? null, root);

      if (cell && root) {
        const editableCells = Array.from(
          root.querySelectorAll<HTMLTableCellElement>(
            "table[data-doc-table] td:not([data-spacer='1']):not([data-matrix-day='1'])"
          )
        ).filter((td) => (td.textContent || "").trim() !== ":");
        const idx = editableCells.indexOf(cell);
        if (idx >= 0) {
          const nextIdx = e.shiftKey ? idx - 1 : idx + 1;
          if (nextIdx >= 0 && nextIdx < editableCells.length) {
            placeCaretInsideCell(editableCells[nextIdx]);
            syncFormatState();
          }
          return;
        }
      }

      adjustIndent(e.shiftKey ? -1 : 1);
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
    e.preventDefault();
    const plain = e.clipboardData?.getData("text/plain") ?? "";
    if (!plain) return;
    document.execCommand("insertText", false, plain);
    emitBlocks();
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    const root = editorRef.current;
    const cell = closestTableCell(e.target as Node | null, root);
    if (cell && cell.dataset.matrixDay === "1") {
      e.preventDefault();
      const nextActive = cell.dataset.active !== "1";
      cell.dataset.active = nextActive ? "1" : "0";
      if (nextActive) {
        cell.dataset.shade = "00B050";
        cell.style.backgroundColor = "#00B050";
      } else {
        delete cell.dataset.shade;
        cell.style.backgroundColor = "";
      }
      emitBlocks();
    }
  }

  const toolbarBtnClass = (active: boolean) =>
    `inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
      active
        ? "border-maroon/40 bg-maroon-tint text-maroon"
        : "border-transparent bg-transparent text-ink-muted hover:border-line hover:bg-surface hover:text-ink"
    }`;

  return (
    <div className="space-y-3">
      {/* Word-style Formatting Ribbon */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface/95 px-3 py-2 shadow-xs backdrop-blur-xs">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("undo")}
            title="Urungkan (Ctrl+Z)"
            className={toolbarBtnClass(false)}
          >
            <ArrowUUpLeft size={15} weight="bold" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("redo")}
            title="Ulangi (Ctrl+Y)"
            className={toolbarBtnClass(false)}
          >
            <ArrowUUpRight size={15} weight="bold" />
          </button>

          <span className="mx-1 h-5 w-px bg-line" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("bold")}
            title="Tebal (Ctrl+B)"
            className={toolbarBtnClass(formats.bold)}
          >
            <TextB size={16} weight="bold" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("italic")}
            title="Miring (Ctrl+I)"
            className={toolbarBtnClass(formats.italic)}
          >
            <TextItalic size={16} weight="bold" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("underline")}
            title="Garis Bawah (Ctrl+U)"
            className={toolbarBtnClass(formats.underline)}
          >
            <TextUnderline size={16} weight="bold" />
          </button>

          <span className="mx-1 h-5 w-px bg-line" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("justifyLeft")}
            title="Rata Kiri"
            className={toolbarBtnClass(formats.align === "left")}
          >
            <TextAlignLeft size={16} weight="bold" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("justifyCenter")}
            title="Rata Tengah"
            className={toolbarBtnClass(formats.align === "center")}
          >
            <TextAlignCenter size={16} weight="bold" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("justifyRight")}
            title="Rata Kanan"
            className={toolbarBtnClass(formats.align === "right")}
          >
            <TextAlignRight size={16} weight="bold" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("justifyFull")}
            title="Rata Kanan-Kiri (Justify)"
            className={toolbarBtnClass(formats.align === "justify")}
          >
            <TextAlignJustify size={16} weight="bold" />
          </button>

          <span className="mx-1 h-5 w-px bg-line" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => adjustIndent(1)}
            title="Indentasi Baris Pertama (Tab)"
            className={toolbarBtnClass(false)}
          >
            <TextIndent size={16} weight="bold" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => adjustIndent(-1)}
            title="Kurangi Indentasi (Shift+Tab)"
            className={toolbarBtnClass(false)}
          >
            <TextOutdent size={16} weight="bold" />
          </button>

          <span className="mx-1 h-5 w-px bg-line" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("insertUnorderedList")}
            title="Daftar Poin"
            className={toolbarBtnClass(false)}
          >
            <ListBullets size={16} weight="bold" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormatCommand("insertOrderedList")}
            title="Daftar Bernomor"
            className={toolbarBtnClass(false)}
          >
            <ListNumbers size={16} weight="bold" />
          </button>
        </div>

        <span className="text-[11px] text-ink-muted">
          {hintText ?? (
            <>
              Klik teks di kertas A4 untuk mengetik ·{" "}
              <kbd className="rounded border border-line bg-paper px-1 font-mono text-[10px]">
                Enter
              </kbd>{" "}
              baris kosong ·{" "}
              <kbd className="rounded border border-line bg-paper px-1 font-mono text-[10px]">
                Tab
              </kbd>{" "}
              indentasi / pindah kolom
            </>
          )}
        </span>
      </div>

      {/* White A4 Paper Sheet */}
      <div className="overflow-x-auto pb-2">
        <div
          className={
            orientation === "landscape"
              ? "mx-auto w-full min-w-[820px] max-w-[1060px] rounded-xl border border-line-strong bg-white px-7 py-6 text-black shadow-md sm:px-9 sm:py-7"
              : "mx-auto w-full min-w-[600px] max-w-[794px] rounded-xl border border-line-strong bg-white px-10 py-8 text-black shadow-md sm:px-14 sm:py-10"
          }
          style={{
            fontFamily: '"Times New Roman", Times, serif',
            fontSize: "12pt",
            lineHeight: 1.35,
          }}
        >
          {/* Non-editable Official Kop Surat */}
          <div
            className={`flex items-center justify-between gap-3 border-b-2 border-black select-none ${
              compactHeader ? "mb-3 pb-2" : "mb-4 pb-2.5"
            }`}
          >
            <img
              src="/images/logo-unsil.png"
              alt="Logo Universitas Siliwangi"
              className={
                compactHeader
                  ? "h-14 w-14 shrink-0 object-contain"
                  : "h-16 w-16 shrink-0 object-contain"
              }
            />
            <div className="flex-1 text-center leading-tight">
              <p className="text-[11pt] font-bold tracking-tight uppercase">
                KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI
              </p>
              <p className="text-[12.5pt] font-bold uppercase">
                UNIVERSITAS SILIWANGI
              </p>
              <p className="text-[11.5pt] font-bold uppercase">
                KKN 111 MUNCANG
              </p>
              <p className="mt-0.5 text-[9.5pt]">
                RT 05 RW 11 Kp. Ciroyom Dusun Ciroyom Desa Muncang
              </p>
              <p className="text-[9.5pt]">
                Kecamatan Sodonghilir Kabupaten Tasikmalaya
              </p>
              <p className="text-[9.5pt]">
                Email : {settings.email || "kknunsildesamuncang@gmail.com"}
              </p>
            </div>
            <img
              src="/images/logo-kelompok.png"
              alt="Logo KKN 111 Muncang"
              className={
                compactHeader
                  ? "h-14 w-14 shrink-0 object-contain"
                  : "h-16 w-16 shrink-0 object-contain"
              }
            />
          </div>

          {/* Editable Document Surface */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            spellCheck={false}
            onClick={handleCanvasClick}
            onInput={emitBlocks}
            onKeyUp={syncFormatState}
            onMouseUp={syncFormatState}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            aria-label="Kanvas editor dokumen bergaya Word"
            className="min-h-[520px] outline-none [&_[data-doc-table='meta']_td]:border [&_[data-doc-table='meta']_td]:border-dashed [&_[data-doc-table='meta']_td]:border-transparent hover:[&_[data-doc-table='meta']_td]:border-black/15 focus:[&_[data-doc-table='meta']_td]:border-black/20 [&_[data-doc-table='signature']_td]:border [&_[data-doc-table='signature']_td]:border-dashed [&_[data-doc-table='signature']_td]:border-transparent hover:[&_[data-doc-table='signature']_td]:border-black/15 focus:[&_[data-doc-table='signature']_td]:border-black/20 [&_[data-doc-table='matrix']]:text-[9.5pt] [&_[data-doc-table='grid']]:text-[10.5pt] [&_[data-page-break='1']]:mt-5 [&_[data-page-break='1']]:border-t [&_[data-page-break='1']]:border-dashed [&_[data-page-break='1']]:border-maroon/45 [&_[data-page-break='1']]:pt-4 hover:[&_td[data-matrix-day='1']]:outline hover:[&_td[data-matrix-day='1']]:outline-2 hover:[&_td[data-matrix-day='1']]:-outline-offset-2 hover:[&_td[data-matrix-day='1']]:outline-maroon [&_p]:min-h-[14pt] [&_ul]:list-disc [&_ul]:pl-8 [&_ol]:list-decimal [&_ol]:pl-8"
          />
        </div>
      </div>
    </div>
  );
}
