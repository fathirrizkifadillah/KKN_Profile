"use client";

import { type ReactNode, useEffect, useState } from "react";
import {
  ArrowSquareOut,
  CloudArrowUp,
  DownloadSimple,
  Eye,
  FileDoc,
  FilePdf,
  FileXls,
  PencilSimple,
  X,
} from "@phosphor-icons/react";
import { ExcelSheetPreview } from "@/components/admin/ExcelSheetPreview";
import type { ExcelSheetPreviewData } from "@/lib/export-lppm-xlsx";

export interface PreviewDocumentState {
  title: string;
  filename: string;
  blob: Blob;
}

export function PdfPreviewModal({
  preview,
  onClose,
  onDownloadPdf,
  onDownloadDocx,
  onDownloadXlsx,
  onDrivePdf,
  onDriveDocx,
  onDriveXlsx,
  busyAction = null,
  editableContent,
  viewMode = "preview",
  onViewModeChange,
  hasManualEdits = false,
  isPreviewStale = false,
  excelPreview = null,
}: {
  preview: PreviewDocumentState | null;
  onClose: () => void;
  onDownloadPdf?: () => void;
  onDownloadDocx?: () => void;
  onDownloadXlsx?: () => void;
  onDrivePdf?: () => void;
  onDriveDocx?: () => void;
  onDriveXlsx?: () => void;
  busyAction?: string | null;
  editableContent?: ReactNode;
  viewMode?: "preview" | "edit";
  onViewModeChange?: (mode: "preview" | "edit") => void;
  hasManualEdits?: boolean;
  isPreviewStale?: boolean;
  excelPreview?: ExcelSheetPreviewData | null;
}) {
  const [objectUrl, setObjectUrl] = useState<string>("");
  const [previewFormat, setPreviewFormat] = useState<"pdf" | "excel">("pdf");

  useEffect(() => {
    if (!preview) {
      setPreviewFormat("pdf");
    }
  }, [preview]);

  useEffect(() => {
    if (!preview?.blob || preview.blob.size === 0) {
      setObjectUrl("");
      return;
    }
    const url = URL.createObjectURL(preview.blob);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [preview]);

  useEffect(() => {
    if (!preview) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview, onClose]);

  if (!preview) return null;

  const isEditMode = Boolean(editableContent) && viewMode === "edit";
  const isExcelPreview = !isEditMode && Boolean(excelPreview) && previewFormat === "excel";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-2.5 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        data-lenis-prevent
        className={`flex ${isExcelPreview ? "h-[92dvh]" : "max-h-[94dvh]"} w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/80 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-maroon">
              {isEditMode ? (
                <PencilSimple size={19} weight="duotone" />
              ) : (
                <Eye size={19} weight="duotone" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3
                  id="pdf-preview-title"
                  className="truncate font-display text-base font-semibold text-ink sm:text-lg"
                >
                  {preview.title}
                </h3>
                {hasManualEdits ? (
                  <span className="shrink-0 rounded-full border border-maroon/25 bg-maroon-tint px-2 py-0.5 text-[10px] font-semibold text-maroon">
                    Diedit Manual
                  </span>
                ) : null}
              </div>
              <p className="truncate font-mono text-[11px] text-ink-muted">
                {isExcelPreview && excelPreview
                  ? excelPreview.filename
                  : preview.filename}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isEditMode && excelPreview ? (
              <div
                role="tablist"
                aria-label="Format pratinjau dokumen"
                className="inline-flex rounded-full border border-line bg-paper-deep/65 p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isExcelPreview}
                  onClick={() => setPreviewFormat("pdf")}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                    !isExcelPreview
                      ? "bg-surface text-maroon shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <FilePdf size={14} weight="bold" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isExcelPreview}
                  onClick={() => setPreviewFormat("excel")}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                    isExcelPreview
                      ? "bg-surface text-[#1D6F42] shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <FileXls size={14} weight="bold" />
                  <span>Excel (.xlsx)</span>
                </button>
              </div>
            ) : null}

            {editableContent && onViewModeChange ? (
              <div
                role="tablist"
                aria-label="Mode tampilan dokumen"
                className="inline-flex rounded-full border border-line bg-paper-deep/65 p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isEditMode}
                  disabled={busyAction === "pdf-preview"}
                  onClick={() => onViewModeChange("preview")}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                    !isEditMode
                      ? "bg-surface text-maroon shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <Eye size={14} weight="bold" />
                  <span>
                    {busyAction === "pdf-preview" ? "Menyiapkan..." : "Preview"}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isEditMode}
                  disabled={busyAction === "pdf-preview"}
                  onClick={() => onViewModeChange("edit")}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                    isEditMode
                      ? "bg-surface text-maroon shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <PencilSimple size={14} weight="bold" />
                  <span>Edit Manual</span>
                </button>
              </div>
            ) : null}

            {!isEditMode && !isExcelPreview && !isPreviewStale && objectUrl ? (
              <a
                href={objectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:border-maroon hover:text-maroon"
              >
                <span>Tab Baru</span>
                <ArrowSquareOut size={14} />
              </a>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup preview"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink-muted hover:text-ink"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Viewer or Manual Editor Body */}
        {isEditMode ? (
          <div className="max-h-[65dvh] flex-1 overflow-y-auto bg-paper-deep/55 p-3 sm:p-5">
            {editableContent}
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-paper-deep/65 p-2.5 sm:p-4">
            {isExcelPreview && excelPreview ? (
              <ExcelSheetPreview data={excelPreview} />
            ) : objectUrl ? (
              <iframe
                src={`${objectUrl}#toolbar=1&navpanes=0`}
                title={`Preview ${preview.filename}`}
                className="h-[62dvh] w-full rounded-2xl border border-line bg-white sm:h-[68dvh]"
              />
            ) : (
              <div className="flex h-[55dvh] items-center justify-center text-sm text-ink-muted">
                Menyiapkan pratinjau dokumen...
              </div>
            )}
          </div>
        )}

        {/* Action Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/75 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink-muted hover:text-ink sm:text-sm"
          >
            Tutup / Kembali ke Form
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {onDownloadDocx ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onDownloadDocx}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-maroon/30 bg-surface px-3.5 text-xs font-semibold text-maroon hover:bg-maroon-tint disabled:opacity-60"
              >
                <FileDoc size={16} weight="bold" />
                <span>Unduh .docx</span>
              </button>
            ) : null}

            {onDownloadPdf ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onDownloadPdf}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-maroon/30 bg-surface px-3.5 text-xs font-semibold text-maroon hover:bg-maroon-tint disabled:opacity-60"
              >
                <FilePdf size={16} weight="bold" />
                <span>
                  <DownloadSimple
                    size={13}
                    weight="bold"
                    className="mr-0.5 inline"
                  />
                  Unduh .pdf
                </span>
              </button>
            ) : null}

            {onDownloadXlsx ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onDownloadXlsx}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-sage/45 bg-surface px-3.5 text-xs font-semibold text-sage-deep hover:bg-sage-tint/50 disabled:opacity-60"
              >
                <FileXls size={16} weight="bold" />
                <span>Unduh .xlsx</span>
              </button>
            ) : null}

            {onDriveDocx ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onDriveDocx}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-sage/40 bg-sage-tint/70 px-3.5 text-xs font-semibold text-sage-deep hover:bg-sage-tint disabled:opacity-60"
              >
                <CloudArrowUp size={16} weight="bold" />
                <span>Word ke Drive</span>
              </button>
            ) : null}

            {onDriveXlsx ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onDriveXlsx}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-sage/40 bg-sage-tint/70 px-3.5 text-xs font-semibold text-sage-deep hover:bg-sage-tint disabled:opacity-60"
              >
                <CloudArrowUp size={16} weight="bold" />
                <span>Excel ke Drive</span>
              </button>
            ) : null}

            {onDrivePdf ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onDrivePdf}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-maroon px-4 text-xs font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60"
              >
                <CloudArrowUp size={16} weight="bold" />
                <span>PDF ke Drive</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
