"use client";

import { useEffect, useState } from "react";
import {
  ArrowSquareOut,
  CloudArrowUp,
  DownloadSimple,
  Eye,
  FileDoc,
  FilePdf,
  X,
} from "@phosphor-icons/react";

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
  onDrivePdf,
  onDriveDocx,
  busyAction = null,
}: {
  preview: PreviewDocumentState | null;
  onClose: () => void;
  onDownloadPdf?: () => void;
  onDownloadDocx?: () => void;
  onDrivePdf?: () => void;
  onDriveDocx?: () => void;
  busyAction?: string | null;
}) {
  const [objectUrl, setObjectUrl] = useState<string>("");

  useEffect(() => {
    if (!preview?.blob) {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-2.5 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/80 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-maroon">
              <Eye size={19} weight="duotone" />
            </span>
            <div className="min-w-0">
              <h3
                id="pdf-preview-title"
                className="truncate font-display text-base font-semibold text-ink sm:text-lg"
              >
                {preview.title}
              </h3>
              <p className="truncate font-mono text-[11px] text-ink-muted">
                {preview.filename}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {objectUrl ? (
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

        {/* Viewer Body */}
        <div className="flex-1 overflow-hidden bg-paper-deep/65 p-2.5 sm:p-4">
          {objectUrl ? (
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

        {/* Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/75 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink-muted hover:text-ink sm:text-sm"
          >
            Tutup / Edit Lagi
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
