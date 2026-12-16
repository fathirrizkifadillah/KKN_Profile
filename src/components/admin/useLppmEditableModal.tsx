"use client";

import { useState } from "react";
import {
  DriveSaveTargetModal,
  type DriveSaveTarget,
} from "@/components/admin/DriveSaveTargetModal";
import { DriveSetupModal } from "@/components/admin/DriveSetupModal";
import { LppmManualEditor } from "@/components/admin/LppmManualEditor";
import {
  PdfPreviewModal,
  type PreviewDocumentState,
} from "@/components/admin/PdfPreviewModal";
import type { ManualEditSubMode } from "@/components/admin/SecretaryManualEditor";
import type {
  DocxDeliveryInput,
  DocxDeliveryResult,
} from "@/lib/docx-shared";
import type { DriveFolderKey } from "@/lib/drive-folders";
import {
  exportGroupAgendaDocx,
  exportHarianDraftDocx,
  exportProgramMatrixDocx,
  exportProgramPlanDocx,
  exportWeeklyReportDocx,
} from "@/lib/export-lppm-docx";
import {
  exportGroupAgendaPdf,
  exportHarianDraftPdf,
  exportProgramMatrixPdf,
  exportProgramPlanPdf,
  exportWeeklyReportPdf,
} from "@/lib/export-lppm-pdf";
import {
  buildMatriksExcelPreview,
  buildRencanaExcelPreview,
  type ExcelSheetPreviewData,
  exportProgramMatrixXlsx,
  exportProgramPlanXlsx,
  exportWordCanvasMatrixXlsx,
  exportWordCanvasPlanXlsx,
} from "@/lib/export-lppm-xlsx";
import {
  exportWordCanvasDocx,
  exportWordCanvasPdf,
} from "@/lib/export-word-blocks";
import type { LppmEditableDraft } from "@/lib/lppm-drafts";
import {
  lppmDraftToWordCanvasDocument,
  type WordCanvasDocument,
  type WordDocBlock,
} from "@/lib/word-canvas-doc";
import type { SiteSettings } from "@/types/kkn";

export interface OpenLppmModalOptions {
  editable: LppmEditableDraft;
  previewTitle: string;
  folderKey: DriveFolderKey;
  openAs: "preview" | "edit";
}

function buildOptionalExcelPreview(
  settings: SiteSettings,
  editable: LppmEditableDraft,
  wordDoc?: WordCanvasDocument | null,
  useWordDoc = false
): ExcelSheetPreviewData | null {
  if (editable.kind === "matriks") {
    return buildMatriksExcelPreview(
      settings,
      useWordDoc && wordDoc ? wordDoc : editable.draft
    );
  }
  if (editable.kind === "rencana") {
    return buildRencanaExcelPreview(
      settings,
      useWordDoc && wordDoc ? wordDoc : editable.draft
    );
  }
  return null;
}

function executeLppmEditableDraft(
  settings: SiteSettings,
  editable: LppmEditableDraft,
  format: "docx" | "pdf" | "xlsx",
  delivery: DocxDeliveryInput
): Promise<DocxDeliveryResult> {
  if (editable.kind === "matriks") {
    if (format === "xlsx") {
      return exportProgramMatrixXlsx(settings, editable.draft, delivery);
    }
    return format === "pdf"
      ? exportProgramMatrixPdf(settings, editable.draft, delivery)
      : exportProgramMatrixDocx(settings, editable.draft, delivery);
  }
  if (editable.kind === "rencana") {
    if (format === "xlsx") {
      return exportProgramPlanXlsx(settings, editable.draft, delivery);
    }
    return format === "pdf"
      ? exportProgramPlanPdf(settings, editable.draft, delivery)
      : exportProgramPlanDocx(settings, editable.draft, delivery);
  }
  if (format === "xlsx") {
    throw new Error("Format Excel hanya tersedia untuk Matriks & Rencana Program.");
  }
  if (editable.kind === "harian") {
    return format === "pdf"
      ? exportHarianDraftPdf(settings, editable.draft, delivery)
      : exportHarianDraftDocx(settings, editable.draft, delivery);
  }
  if (editable.kind === "mingguan") {
    return format === "pdf"
      ? exportWeeklyReportPdf(settings, editable.draft, delivery)
      : exportWeeklyReportDocx(settings, editable.draft, delivery);
  }
  return format === "pdf"
    ? exportGroupAgendaPdf(settings, editable.draft, delivery)
    : exportGroupAgendaDocx(settings, editable.draft, delivery);
}

/**
 * Shared Preview + Edit Manual modal controller for LPPM/group documents
 * (Matriks, Rencana, Kegiatan Harian, Laporan Mingguan, Agenda Harian).
 */
export function useLppmEditableModal(
  settings: SiteSettings,
  onNotify: (msg: string, tone?: "ok" | "err") => void
) {
  const [busy, setBusy] = useState<string | null>(null);
  const [driveSetupOpen, setDriveSetupOpen] = useState(false);
  const [driveModal, setDriveModal] = useState<{
    fileLabel: string;
    onConfirm: (target: DriveSaveTarget) => void;
  } | null>(null);
  const [modal, setModal] = useState<{
    preview: PreviewDocumentState;
    folderKey: DriveFolderKey;
    viewMode: "preview" | "edit";
    editSubMode: ManualEditSubMode;
    baselineEditable: LppmEditableDraft;
    currentEditable: LppmEditableDraft;
    wordDoc: WordCanvasDocument;
    wordSeedCounter: number;
    wordDirty: boolean;
    isDirty: boolean;
    isPreviewStale: boolean;
    excelPreview: ExcelSheetPreviewData | null;
  } | null>(null);

  async function openEditableModal({
    editable,
    previewTitle,
    folderKey,
    openAs,
  }: OpenLppmModalOptions) {
    const clonedBaseline: LppmEditableDraft = structuredClone(editable);
    const clonedCurrent: LppmEditableDraft = structuredClone(editable);
    const initialWordDoc = lppmDraftToWordCanvasDocument(clonedCurrent);
    const initialExcelPreview = buildOptionalExcelPreview(
      settings,
      clonedCurrent,
      initialWordDoc,
      false
    );

    if (openAs === "edit") {
      setModal({
        preview: {
          title: previewTitle,
          filename: `${editable.draft.filenameBase || previewTitle}.pdf`,
          blob: new Blob([]),
        },
        folderKey,
        viewMode: "edit",
        editSubMode: "word",
        baselineEditable: clonedBaseline,
        currentEditable: clonedCurrent,
        wordDoc: initialWordDoc,
        wordSeedCounter: 1,
        wordDirty: false,
        isDirty: false,
        isPreviewStale: true,
        excelPreview: initialExcelPreview,
      });
      return;
    }

    setBusy("preview-pdf");
    try {
      const res = await executeLppmEditableDraft(
        settings,
        clonedCurrent,
        "pdf",
        "preview"
      );
      if (res.previewBlob) {
        setModal({
          preview: {
            title: previewTitle,
            filename: res.filename,
            blob: res.previewBlob,
          },
          folderKey,
          viewMode: "preview",
          editSubMode: "word",
          baselineEditable: clonedBaseline,
          currentEditable: clonedCurrent,
          wordDoc: initialWordDoc,
          wordSeedCounter: 1,
          wordDirty: false,
          isDirty: false,
          isPreviewStale: false,
          excelPreview: initialExcelPreview,
        });
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menyiapkan preview.",
        "err"
      );
    } finally {
      setBusy(null);
    }
  }

  async function refreshModalPreview() {
    if (!modal) return;
    setBusy("refresh-preview");
    try {
      const nextExcelPreview = buildOptionalExcelPreview(
        settings,
        modal.currentEditable,
        modal.wordDoc,
        modal.wordDirty
      );
      const res =
        modal.wordDirty && modal.wordDoc
          ? await exportWordCanvasPdf(settings, modal.wordDoc, "preview")
          : await executeLppmEditableDraft(
              settings,
              modal.currentEditable,
              "pdf",
              "preview"
            );
      if (res.previewBlob) {
        setModal((prev) =>
          prev
            ? {
                ...prev,
                preview: {
                  ...prev.preview,
                  filename: res.filename,
                  blob: res.previewBlob!,
                },
                excelPreview: nextExcelPreview,
                viewMode: "preview",
                isPreviewStale: false,
              }
            : null
        );
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal memperbarui preview.",
        "err"
      );
    } finally {
      setBusy(null);
    }
  }

  function handleViewModeChange(nextMode: "preview" | "edit") {
    if (!modal) return;
    if (
      nextMode === "preview" &&
      (modal.isPreviewStale || modal.preview.blob.size === 0)
    ) {
      void refreshModalPreview();
      return;
    }
    setModal((prev) => (prev ? { ...prev, viewMode: nextMode } : null));
  }

  async function runModalDelivery(
    format: "docx" | "pdf" | "xlsx",
    mode: "download" | "drive",
    folderIdOverride?: string,
    folderPathLabel?: string
  ) {
    if (!modal) return;
    const actionKey = `${mode}-${format}`;
    setBusy(actionKey);
    try {
      const delivery: DocxDeliveryInput =
        mode === "drive" ? { mode: "drive", folderIdOverride } : "download";
      const res =
        modal.wordDirty && modal.wordDoc
          ? format === "xlsx"
            ? modal.currentEditable.kind === "matriks"
              ? await exportWordCanvasMatrixXlsx(
                  settings,
                  modal.wordDoc,
                  delivery
                )
              : await exportWordCanvasPlanXlsx(settings, modal.wordDoc, delivery)
            : format === "pdf"
              ? await exportWordCanvasPdf(settings, modal.wordDoc, delivery)
              : await exportWordCanvasDocx(settings, modal.wordDoc, delivery)
          : await executeLppmEditableDraft(
              settings,
              modal.currentEditable,
              format,
              delivery
            );

      if (mode === "drive") {
        setDriveModal(null);
        onNotify(
          `Tersimpan ke Google Drive (${folderPathLabel || res.folderPath || res.folderName || "Drive KKN"}).`
        );
      } else {
        onNotify(
          `Dokumen ${res.filename || format.toUpperCase()} berhasil diunduh.`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengekspor dokumen.";
      if (msg.includes("Hubungkan Simpan ke Drive")) {
        setDriveModal(null);
        setDriveSetupOpen(true);
      }
      onNotify(msg, "err");
    } finally {
      setBusy(null);
    }
  }

  function handleModalExport(
    format: "docx" | "pdf" | "xlsx",
    mode: "download" | "drive"
  ) {
    if (!modal) return;
    if (mode === "drive") {
      setDriveModal({
        fileLabel: `${modal.preview.title} (.${format})`,
        onConfirm: (target) => {
          void runModalDelivery(
            format,
            "drive",
            target.folderId,
            target.folderPath
          );
        },
      });
      return;
    }
    void runModalDelivery(format, "download");
  }

  const supportsExcel =
    modal?.currentEditable.kind === "matriks" ||
    modal?.currentEditable.kind === "rencana";

  const modalElements = (
    <>
      <PdfPreviewModal
        preview={modal?.preview ?? null}
        excelPreview={modal?.excelPreview ?? null}
        onClose={() => setModal(null)}
        viewMode={modal?.viewMode}
        onViewModeChange={handleViewModeChange}
        hasManualEdits={modal?.isDirty}
        isPreviewStale={modal?.isPreviewStale}
        editableContent={
          modal ? (
            <LppmManualEditor
              settings={settings}
              value={modal.currentEditable}
              wordDoc={modal.wordDoc}
              wordSeedKey={`${modal.currentEditable.kind}-${modal.wordSeedCounter}`}
              editSubMode={modal.editSubMode}
              isDirty={modal.isDirty}
              wordDirty={modal.wordDirty}
              busy={busy === "refresh-preview"}
              onEditSubModeChange={(subMode) =>
                setModal((prev) =>
                  prev ? { ...prev, editSubMode: subMode } : null
                )
              }
              onChange={(nextEditable) =>
                setModal((prev) =>
                  prev
                    ? {
                        ...prev,
                        currentEditable: nextEditable,
                        wordDoc: lppmDraftToWordCanvasDocument(nextEditable),
                        wordSeedCounter: prev.wordSeedCounter + 1,
                        wordDirty: false,
                        isDirty: true,
                        isPreviewStale: true,
                      }
                    : null
                )
              }
              onWordBlocksChange={(blocks: WordDocBlock[]) =>
                setModal((prev) =>
                  prev
                    ? {
                        ...prev,
                        wordDoc: { ...prev.wordDoc, blocks },
                        wordDirty: true,
                        isDirty: true,
                        isPreviewStale: true,
                      }
                    : null
                )
              }
              onReset={() =>
                setModal((prev) => {
                  if (!prev) return null;
                  const restored = structuredClone(prev.baselineEditable);
                  const restoredWordDoc =
                    lppmDraftToWordCanvasDocument(restored);
                  return {
                    ...prev,
                    currentEditable: restored,
                    wordDoc: restoredWordDoc,
                    wordSeedCounter: prev.wordSeedCounter + 1,
                    wordDirty: false,
                    isDirty: false,
                    isPreviewStale: true,
                    excelPreview: buildOptionalExcelPreview(
                      settings,
                      restored,
                      restoredWordDoc,
                      false
                    ),
                  };
                })
              }
              onApplyPreview={() => void refreshModalPreview()}
            />
          ) : undefined
        }
        onDownloadDocx={() => handleModalExport("docx", "download")}
        onDownloadPdf={() => handleModalExport("pdf", "download")}
        onDownloadXlsx={
          supportsExcel ? () => handleModalExport("xlsx", "download") : undefined
        }
        onDriveDocx={() => handleModalExport("docx", "drive")}
        onDrivePdf={() => handleModalExport("pdf", "drive")}
        onDriveXlsx={
          supportsExcel ? () => handleModalExport("xlsx", "drive") : undefined
        }
        busyAction={busy}
      />

      <DriveSaveTargetModal
        open={Boolean(driveModal)}
        fileLabel={driveModal?.fileLabel ?? ""}
        defaultFolderKey={modal?.folderKey ?? "laporan-kegiatan"}
        busy={
          busy === "drive-docx" || busy === "drive-pdf" || busy === "drive-xlsx"
        }
        onClose={() => setDriveModal(null)}
        onConfirm={(target) => driveModal?.onConfirm(target)}
      />

      <DriveSetupModal
        open={driveSetupOpen}
        onClose={() => setDriveSetupOpen(false)}
      />
    </>
  );

  return {
    openEditableModal,
    busy,
    modalElements,
  };
}
