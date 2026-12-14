"use client";

import { useState } from "react";
import {
  ArrowSquareOut,
  CloudArrowUp,
  Eye,
  FileDoc,
  FilePdf,
  FileXls,
  PencilSimple,
} from "@phosphor-icons/react";
import {
  DriveSaveTargetModal,
  type DriveSaveTarget,
} from "@/components/admin/DriveSaveTargetModal";
import { DriveSetupModal } from "@/components/admin/DriveSetupModal";
import {
  PdfPreviewModal,
  type PreviewDocumentState,
} from "@/components/admin/PdfPreviewModal";
import type { DocxDeliveryResult } from "@/lib/docx-shared";
import type { DriveFolderKey } from "@/lib/drive-folders";

type ExportBusyAction =
  | "preview-pdf"
  | "download-docx"
  | "download-pdf"
  | "download-xlsx"
  | "drive-docx"
  | "drive-pdf"
  | "drive-xlsx"
  | null;

export function DocxDriveButton({
  label = "Simpan ke Drive",
  defaultFolderKey = "laporan-kegiatan",
  onExportDrive,
  onNotify,
}: {
  label?: string;
  defaultFolderKey?: DriveFolderKey;
  onExportDrive: (folderIdOverride?: string) => Promise<DocxDeliveryResult>;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [busy, setBusy] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [savedUrl, setSavedUrl] = useState("");

  async function handleConfirmTarget(target: DriveSaveTarget) {
    setBusy(true);
    try {
      const res = await onExportDrive(target.folderId);
      setPickerOpen(false);
      if (res.webViewLink) setSavedUrl(res.webViewLink);
      onNotify(
        `Tersimpan ke Google Drive (${target.folderPath || res.folderPath || res.folderName || "Drive KKN"}).`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal menyimpan dokumen ke Google Drive.";
      if (msg.includes("Hubungkan Simpan ke Drive")) {
        setPickerOpen(false);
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
          onClick={() => setPickerOpen(true)}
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

      <DriveSaveTargetModal
        open={pickerOpen}
        fileLabel={label}
        defaultFolderKey={defaultFolderKey}
        onClose={() => !busy && setPickerOpen(false)}
        onConfirm={(t) => void handleConfirmTarget(t)}
        busy={busy}
      />

      <DriveSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </>
  );
}

export function DocumentExportBar({
  prefix,
  previewTitle,
  defaultFolderKey = "laporan-kegiatan",
  onPreviewPdf,
  onPreviewClick,
  onEditManual,
  onDownloadDocx,
  onDownloadPdf,
  onDownloadXlsx,
  onDriveDocx,
  onDrivePdf,
  onDriveXlsx,
  onNotify,
}: {
  prefix?: string;
  previewTitle?: string;
  defaultFolderKey?: DriveFolderKey;
  onPreviewPdf?: () => Promise<DocxDeliveryResult>;
  onPreviewClick?: () => void;
  onEditManual?: () => void;
  onDownloadDocx: () => Promise<DocxDeliveryResult | void>;
  onDownloadPdf: () => Promise<DocxDeliveryResult | void>;
  onDownloadXlsx?: () => Promise<DocxDeliveryResult | void>;
  onDriveDocx: (folderIdOverride?: string) => Promise<DocxDeliveryResult>;
  onDrivePdf: (folderIdOverride?: string) => Promise<DocxDeliveryResult>;
  onDriveXlsx?: (folderIdOverride?: string) => Promise<DocxDeliveryResult>;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [busy, setBusy] = useState<ExportBusyAction>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [savedUrl, setSavedUrl] = useState("");
  const [preview, setPreview] = useState<PreviewDocumentState | null>(null);
  const [pendingDriveFormat, setPendingDriveFormat] = useState<
    "docx" | "pdf" | "xlsx" | null
  >(null);

  async function runAction(
    action: Exclude<ExportBusyAction, null>,
    executor: () => Promise<DocxDeliveryResult | void>,
    pickedTarget?: DriveSaveTarget
  ) {
    setBusy(action);
    try {
      const res = await executor();
      if (action === "preview-pdf") {
        const previewRes = res as DocxDeliveryResult | undefined;
        if (previewRes?.previewBlob) {
          setPreview({
            title:
              previewTitle || (prefix ? `Preview ${prefix}` : "Preview Dokumen"),
            filename: previewRes.filename,
            blob: previewRes.previewBlob,
          });
        }
        return;
      }

      if (
        action === "drive-docx" ||
        action === "drive-pdf" ||
        action === "drive-xlsx"
      ) {
        setPendingDriveFormat(null);
        const driveRes = res as DocxDeliveryResult | undefined;
        if (driveRes?.webViewLink) setSavedUrl(driveRes.webViewLink);
        onNotify(
          `Tersimpan ke Google Drive (${pickedTarget?.folderPath || driveRes?.folderPath || driveRes?.folderName || "Drive KKN"}).`
        );
      } else {
        const formatLabel =
          action === "download-pdf"
            ? "PDF (.pdf)"
            : action === "download-xlsx"
              ? "Excel (.xlsx)"
              : "Word (.docx)";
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
        setPendingDriveFormat(null);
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

        {onPreviewClick || onPreviewPdf ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              onPreviewClick
                ? onPreviewClick()
                : onPreviewPdf
                  ? void runAction("preview-pdf", onPreviewPdf)
                  : undefined
            }
            title={`Preview ${prefix ? `${prefix} ` : ""}(PDF)`}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 text-xs font-semibold text-ink transition-colors hover:border-maroon hover:text-maroon disabled:opacity-60"
          >
            <Eye size={15} weight="bold" />
            <span>{busy === "preview-pdf" ? "..." : "Preview"}</span>
          </button>
        ) : null}

        {onEditManual ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={onEditManual}
            title={`Edit Manual ${prefix ? `${prefix} ` : ""}(Kanvas Word / Per Bagian)`}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-maroon/30 bg-surface px-2.5 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-tint disabled:opacity-60"
          >
            <PencilSimple size={15} weight="bold" />
            <span>Edit Manual</span>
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

        {onDownloadXlsx ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void runAction("download-xlsx", onDownloadXlsx)}
            title={`Unduh ${prefix ? `${prefix} ` : ""}Excel (.xlsx)`}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-sage/45 bg-surface px-2.5 text-xs font-semibold text-sage-deep transition-colors hover:bg-sage-tint/50 disabled:opacity-60"
          >
            <FileXls size={15} weight="bold" />
            <span>{busy === "download-xlsx" ? "..." : ".xlsx"}</span>
          </button>
        ) : null}

        <button
          type="button"
          disabled={busy !== null}
          onClick={() => setPendingDriveFormat("docx")}
          title={`Pilih folder & simpan ${prefix ? `${prefix} ` : ""}Word (.docx) ke Google Drive`}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-sage/35 bg-sage-tint/55 px-2.5 text-xs font-semibold text-sage-deep transition-colors hover:bg-sage-tint disabled:opacity-60"
        >
          <CloudArrowUp size={15} weight="bold" />
          <span>{busy === "drive-docx" ? "Mengirim..." : "Drive .docx"}</span>
        </button>

        {onDriveXlsx ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => setPendingDriveFormat("xlsx")}
            title={`Pilih folder & simpan ${prefix ? `${prefix} ` : ""}Excel (.xlsx) ke Google Drive`}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-sage/35 bg-sage-tint/55 px-2.5 text-xs font-semibold text-sage-deep transition-colors hover:bg-sage-tint disabled:opacity-60"
          >
            <CloudArrowUp size={15} weight="bold" />
            <span>{busy === "drive-xlsx" ? "Mengirim..." : "Drive .xlsx"}</span>
          </button>
        ) : null}

        <button
          type="button"
          disabled={busy !== null}
          onClick={() => setPendingDriveFormat("pdf")}
          title={`Pilih folder & simpan ${prefix ? `${prefix} ` : ""}PDF (.pdf) ke Google Drive`}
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
        onDownloadXlsx={
          onDownloadXlsx
            ? () => void runAction("download-xlsx", onDownloadXlsx)
            : undefined
        }
        onDriveDocx={() => setPendingDriveFormat("docx")}
        onDrivePdf={() => setPendingDriveFormat("pdf")}
        onDriveXlsx={
          onDriveXlsx ? () => setPendingDriveFormat("xlsx") : undefined
        }
        busyAction={busy}
      />

      <DriveSaveTargetModal
        open={pendingDriveFormat !== null}
        fileLabel={`${previewTitle || prefix || "Dokumen"} (.${pendingDriveFormat ?? "pdf"})`}
        defaultFolderKey={defaultFolderKey}
        onClose={() => busy === null && setPendingDriveFormat(null)}
        onConfirm={(target) => {
          if (pendingDriveFormat === "docx") {
            void runAction(
              "drive-docx",
              () => onDriveDocx(target.folderId),
              target
            );
          } else if (pendingDriveFormat === "xlsx" && onDriveXlsx) {
            void runAction(
              "drive-xlsx",
              () => onDriveXlsx(target.folderId),
              target
            );
          } else {
            void runAction(
              "drive-pdf",
              () => onDrivePdf(target.folderId),
              target
            );
          }
        }}
        busy={
          busy === "drive-docx" || busy === "drive-pdf" || busy === "drive-xlsx"
        }
      />

      <DriveSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </>
  );
}
