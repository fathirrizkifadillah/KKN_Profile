"use client";

import { useState } from "react";
import {
  ArrowSquareOut,
  CloudArrowUp,
  Eye,
  FileDoc,
  FilePdf,
} from "@phosphor-icons/react";
import { DriveSetupModal } from "@/components/admin/DriveSetupModal";
import {
  PdfPreviewModal,
  type PreviewDocumentState,
} from "@/components/admin/PdfPreviewModal";
import type { DocxDeliveryResult } from "@/lib/docx-shared";

type ExportBusyAction =
  | "preview-pdf"
  | "download-docx"
  | "download-pdf"
  | "drive-docx"
  | "drive-pdf"
  | null;

export function DocxDriveButton({
  label = "Simpan ke Drive",
  onExportDrive,
  onNotify,
}: {
  label?: string;
  onExportDrive: () => Promise<DocxDeliveryResult>;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [busy, setBusy] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [savedUrl, setSavedUrl] = useState("");

  async function handleClick() {
    setBusy(true);
    try {
      const res = await onExportDrive();
      if (res.webViewLink) setSavedUrl(res.webViewLink);
      onNotify(
        `Tersimpan ke Google Drive (${res.folderPath || res.folderName || "Drive KKN"}).`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal menyimpan dokumen ke Google Drive.";
      if (msg.includes("Hubungkan Simpan ke Drive")) {
        setSetupOpen(true);
      }
      onNotify(msg, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={handleClick}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-sage/35 bg-sage-tint/55 px-3 text-xs font-semibold text-sage-deep transition-colors hover:bg-sage-tint disabled:opacity-60"
        >
          <CloudArrowUp size={16} weight="bold" />
          <span>{busy ? "Mengirim..." : label}</span>
        </button>

        {savedUrl ? (
          <a
            href={savedUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Buka dokumen tersimpan di Google Drive"
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs font-medium text-ink-muted hover:border-maroon hover:text-maroon"
          >
            <span>Buka</span>
            <ArrowSquareOut size={13} />
          </a>
        ) : null}
      </div>

      <DriveSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </>
  );
}

export function DocumentExportBar({
  prefix,
  previewTitle,
  onPreviewPdf,
  onDownloadDocx,
  onDownloadPdf,
  onDriveDocx,
  onDrivePdf,
  onNotify,
}: {
  prefix?: string;
  previewTitle?: string;
  onPreviewPdf?: () => Promise<DocxDeliveryResult>;
  onDownloadDocx: () => Promise<DocxDeliveryResult | void>;
  onDownloadPdf: () => Promise<DocxDeliveryResult | void>;
  onDriveDocx: () => Promise<DocxDeliveryResult>;
  onDrivePdf: () => Promise<DocxDeliveryResult>;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [busy, setBusy] = useState<ExportBusyAction>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [savedUrl, setSavedUrl] = useState("");
  const [preview, setPreview] = useState<PreviewDocumentState | null>(null);

  async function runAction(
    action: Exclude<ExportBusyAction, null>,
    executor: () => Promise<DocxDeliveryResult | void>
  ) {
    setBusy(action);
    try {
      const res = await executor();
      if (action === "preview-pdf") {
        const previewRes = res as DocxDeliveryResult | undefined;
        if (previewRes?.previewBlob) {
          setPreview({
            title: previewTitle || (prefix ? `Preview ${prefix}` : "Preview Dokumen"),
            filename: previewRes.filename,
            blob: previewRes.previewBlob,
          });
        }
        return;
      }

      if (action === "drive-docx" || action === "drive-pdf") {
        const driveRes = res as DocxDeliveryResult | undefined;
        if (driveRes?.webViewLink) setSavedUrl(driveRes.webViewLink);
        onNotify(
          `Tersimpan ke Google Drive (${driveRes?.folderPath || driveRes?.folderName || "Drive KKN"}).`
        );
      } else {
        const formatLabel = action === "download-pdf" ? "PDF (.pdf)" : "Word (.docx)";
        const fileLabel =
          (res as DocxDeliveryResult | undefined)?.filename || formatLabel;
        onNotify(`Dokumen ${fileLabel} berhasil diunduh.`);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengekspor atau menyimpan dokumen.";
      if (msg.includes("Hubungkan Simpan ke Drive")) {
        setSetupOpen(true);
      }
      onNotify(msg, "err");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-xl border border-line bg-paper/75 p-1">
        {prefix ? (
          <span className="px-2 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
            {prefix}
          </span>
        ) : null}

        {onPreviewPdf ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void runAction("preview-pdf", onPreviewPdf)}
            title={`Preview ${prefix ? `${prefix} ` : ""}(PDF)`}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 text-xs font-semibold text-ink transition-colors hover:border-maroon hover:text-maroon disabled:opacity-60"
          >
            <Eye size={15} weight="bold" />
            <span>{busy === "preview-pdf" ? "..." : "Preview"}</span>
          </button>
        ) : null}

        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void runAction("download-docx", onDownloadDocx)}
          title={`Unduh ${prefix ? `${prefix} ` : ""}Word (.docx)`}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-maroon/25 bg-surface px-2.5 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-tint disabled:opacity-60"
        >
          <FileDoc size={15} weight="bold" />
          <span>{busy === "download-docx" ? "..." : ".docx"}</span>
        </button>

        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void runAction("download-pdf", onDownloadPdf)}
          title={`Unduh ${prefix ? `${prefix} ` : ""}PDF (.pdf)`}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-maroon/25 bg-surface px-2.5 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-tint disabled:opacity-60"
        >
          <FilePdf size={15} weight="bold" />
          <span>{busy === "download-pdf" ? "..." : ".pdf"}</span>
        </button>

        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void runAction("drive-docx", onDriveDocx)}
          title={`Simpan ${prefix ? `${prefix} ` : ""}Word (.docx) ke Google Drive`}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-sage/35 bg-sage-tint/55 px-2.5 text-xs font-semibold text-sage-deep transition-colors hover:bg-sage-tint disabled:opacity-60"
        >
          <CloudArrowUp size={15} weight="bold" />
          <span>{busy === "drive-docx" ? "Mengirim..." : "Drive .docx"}</span>
        </button>

        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void runAction("drive-pdf", onDrivePdf)}
          title={`Simpan ${prefix ? `${prefix} ` : ""}PDF (.pdf) ke Google Drive`}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-maroon px-2.5 text-xs font-semibold text-paper transition-colors hover:bg-maroon-soft disabled:opacity-60"
        >
          <CloudArrowUp size={15} weight="bold" />
          <span>{busy === "drive-pdf" ? "Mengirim..." : "Drive .pdf"}</span>
        </button>

        {savedUrl ? (
          <a
            href={savedUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Buka dokumen tersimpan di Google Drive"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2 text-xs font-medium text-ink-muted hover:border-maroon hover:text-maroon"
          >
            <span>Buka</span>
            <ArrowSquareOut size={12} />
          </a>
        ) : null}
      </div>

      <PdfPreviewModal
        preview={preview}
        onClose={() => setPreview(null)}
        onDownloadDocx={() => void runAction("download-docx", onDownloadDocx)}
        onDownloadPdf={() => void runAction("download-pdf", onDownloadPdf)}
        onDriveDocx={() => void runAction("drive-docx", onDriveDocx)}
        onDrivePdf={() => void runAction("drive-pdf", onDrivePdf)}
        busyAction={busy}
      />

      <DriveSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </>
  );
}
