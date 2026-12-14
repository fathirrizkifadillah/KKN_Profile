"use client";

import { useMemo, useState } from "react";
import {
  CloudArrowUp,
  Eye,
  FileDoc,
  FilePdf,
  PencilSimple,
  Plus,
  Trash,
  UploadSimple,
  X,
} from "@phosphor-icons/react";
import { DocumentExportBar } from "@/components/admin/DocxDriveButton";
import {
  DriveSaveTargetModal,
  type DriveSaveTarget,
} from "@/components/admin/DriveSaveTargetModal";
import { DriveSetupModal } from "@/components/admin/DriveSetupModal";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { JournalPhotosField } from "@/components/admin/JournalPhotosField";
import { LocationPickerField } from "@/components/admin/LocationPickerField";
import { LppmManualEditor } from "@/components/admin/LppmManualEditor";
import {
  PdfPreviewModal,
  type PreviewDocumentState,
} from "@/components/admin/PdfPreviewModal";
import { RichTextareaField } from "@/components/admin/RichTextareaField";
import type { ManualEditSubMode } from "@/components/admin/SecretaryManualEditor";
import { uploadClientMedia } from "@/lib/client-upload";
import type {
  DocxDeliveryInput,
  DocxDeliveryResult,
} from "@/lib/docx-shared";
import {
  exportProgramMatrixDocx,
  exportProgramPlanDocx,
  exportSingleDailyLogbookDocx,
} from "@/lib/export-lppm-docx";
import {
  exportProgramMatrixPdf,
  exportProgramPlanPdf,
  exportSingleDailyLogbookPdf,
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
import { parseJournalImages } from "@/lib/journal-media";
import { parseLocation } from "@/lib/location";
import {
  buildMatriksDraft,
  buildRencanaDraft,
  type LppmEditableDraft,
} from "@/lib/lppm-drafts";
import {
  normalizeProkerStatus,
  PROGRAM_TIERS,
  PROKER_STATUS_OPTIONS,
  resolveProgramTier,
} from "@/lib/proker-format";
import {
  buildJournalDayTagMap,
  buildKknCalendar,
  type JournalDayTag,
} from "@/lib/schedule";
import {
  lppmDraftToWordCanvasDocument,
  type WordCanvasDocument,
  type WordDocBlock,
} from "@/lib/word-canvas-doc";
import type {
  GalleryCategory,
  GalleryItem,
  JournalEntry,
  MatrixWeek,
  Member,
  ProgramKerja,
  ProkerCategory,
  ProkerStatus,
  ReportCategory,
  ReportDoc,
  SiteSettings,
} from "@/types/kkn";

function deriveWeeksFromDays(days: number[], praKkn: boolean): MatrixWeek[] {
  const result: MatrixWeek[] = [];
  if (praKkn) result.push("Pra-KKN");
  if (days.some((d) => d >= 1 && d <= 7)) result.push("M1");
  if (days.some((d) => d >= 8 && d <= 14)) result.push("M2");
  if (days.some((d) => d >= 15 && d <= 21)) result.push("M3");
  if (days.some((d) => d >= 22 && d <= 30)) result.push("M4");
  return result.length > 0 ? result : ["Pra-KKN"];
}

async function uploadMedia(
  file: File,
  folder: "gallery" | "journals" | "reports"
): Promise<{ url: string; sizeLabel: string }> {
  return uploadClientMedia(file, folder);
}

function buildLppmExcelPreview(
  settings: SiteSettings,
  editable: LppmEditableDraft,
  wordDoc?: WordCanvasDocument | null,
  useWordDoc = false
): ExcelSheetPreviewData {
  if (editable.kind === "matriks") {
    return buildMatriksExcelPreview(
      settings,
      useWordDoc && wordDoc ? wordDoc : editable.draft
    );
  }
  return buildRencanaExcelPreview(
    settings,
    useWordDoc && wordDoc ? wordDoc : editable.draft
  );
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
  if (format === "xlsx") {
    return exportProgramPlanXlsx(settings, editable.draft, delivery);
  }
  return format === "pdf"
    ? exportProgramPlanPdf(settings, editable.draft, delivery)
    : exportProgramPlanDocx(settings, editable.draft, delivery);
}

export function AdminProkerTab({
  settings,
  members,
  items,
  onChange,
  onNotify,
}: {
  settings: SiteSettings;
  members: Member[];
  items: ProgramKerja[];
  onChange: (next: ProgramKerja[]) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const calendar = useMemo(
    () => buildKknCalendar(settings.startDate, settings.endDate),
    [settings.startDate, settings.endDate]
  );
  const memberNames = useMemo(
    () =>
      members
        .filter((m) => !m.isVacant && m.name.trim())
        .map((m) => m.name.trim()),
    [members]
  );
  const pjPresetOptions = useMemo(
    () => [...memberNames, "Seluruh Anggota Kelompok 111"],
    [memberNames]
  );
  const [editing, setEditing] = useState<
    (Omit<ProgramKerja, "id" | "createdAt"> & { id?: string; createdAt?: string; objectivesText: string }) | null
  >(null);
  const [customPjMode, setCustomPjMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lppmBusy, setLppmBusy] = useState<string | null>(null);
  const [lppmDriveSetupOpen, setLppmDriveSetupOpen] = useState(false);
  const [lppmDriveModal, setLppmDriveModal] = useState<{
    fileLabel: string;
    onConfirm: (target: DriveSaveTarget) => void;
  } | null>(null);
  const [lppmModal, setLppmModal] = useState<{
    preview: PreviewDocumentState;
    viewMode: "preview" | "edit";
    editSubMode: ManualEditSubMode;
    baselineEditable: LppmEditableDraft;
    currentEditable: LppmEditableDraft;
    wordDoc: WordCanvasDocument;
    wordSeedCounter: number;
    wordDirty: boolean;
    isDirty: boolean;
    isPreviewStale: boolean;
    excelPreview: ExcelSheetPreviewData;
  } | null>(null);

  async function openLppmModal(
    kind: "matriks" | "rencana",
    openAs: "preview" | "edit"
  ) {
    const editable: LppmEditableDraft =
      kind === "matriks"
        ? { kind: "matriks", draft: buildMatriksDraft(settings, items) }
        : { kind: "rencana", draft: buildRencanaDraft(settings, items) };
    const previewTitle =
      kind === "matriks"
        ? "Matriks Program Kerja KKN 111"
        : "Rencana Program Kerja KKN 111";

    const clonedBaseline: LppmEditableDraft = structuredClone(editable);
    const clonedCurrent: LppmEditableDraft = structuredClone(editable);
    const initialWordDoc = lppmDraftToWordCanvasDocument(clonedCurrent);
    const initialExcelPreview = buildLppmExcelPreview(
      settings,
      clonedCurrent,
      initialWordDoc,
      false
    );

    if (openAs === "edit") {
      setLppmModal({
        preview: {
          title: previewTitle,
          filename: `${editable.draft.filenameBase || previewTitle}.pdf`,
          blob: new Blob([]),
        },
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

    setLppmBusy("preview-pdf");
    try {
      const res = await executeLppmEditableDraft(
        settings,
        clonedCurrent,
        "pdf",
        "preview"
      );
      if (res.previewBlob) {
        setLppmModal({
          preview: {
            title: previewTitle,
            filename: res.filename,
            blob: res.previewBlob,
          },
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
      setLppmBusy(null);
    }
  }

  async function refreshLppmModalPreview() {
    if (!lppmModal) return;
    setLppmBusy("refresh-preview");
    try {
      const nextExcelPreview = buildLppmExcelPreview(
        settings,
        lppmModal.currentEditable,
        lppmModal.wordDoc,
        lppmModal.wordDirty
      );
      const res =
        lppmModal.wordDirty && lppmModal.wordDoc
          ? await exportWordCanvasPdf(settings, lppmModal.wordDoc, "preview")
          : await executeLppmEditableDraft(
              settings,
              lppmModal.currentEditable,
              "pdf",
              "preview"
            );
      if (res.previewBlob) {
        setLppmModal((prev) =>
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
      setLppmBusy(null);
    }
  }

  function handleLppmModalViewMode(nextMode: "preview" | "edit") {
    if (!lppmModal) return;
    if (
      nextMode === "preview" &&
      (lppmModal.isPreviewStale || lppmModal.preview.blob.size === 0)
    ) {
      void refreshLppmModalPreview();
      return;
    }
    setLppmModal((prev) => (prev ? { ...prev, viewMode: nextMode } : null));
  }

  async function runLppmModalDelivery(
    format: "docx" | "pdf" | "xlsx",
    mode: "download" | "drive",
    folderIdOverride?: string,
    folderPathLabel?: string
  ) {
    if (!lppmModal) return;
    const actionKey = `${mode}-${format}`;
    setLppmBusy(actionKey);
    try {
      const delivery: DocxDeliveryInput =
        mode === "drive" ? { mode: "drive", folderIdOverride } : "download";
      const res =
        lppmModal.wordDirty && lppmModal.wordDoc
          ? format === "xlsx"
            ? lppmModal.currentEditable.kind === "matriks"
              ? await exportWordCanvasMatrixXlsx(
                  settings,
                  lppmModal.wordDoc,
                  delivery
                )
              : await exportWordCanvasPlanXlsx(
                  settings,
                  lppmModal.wordDoc,
                  delivery
                )
            : format === "pdf"
              ? await exportWordCanvasPdf(settings, lppmModal.wordDoc, delivery)
              : await exportWordCanvasDocx(
                  settings,
                  lppmModal.wordDoc,
                  delivery
                )
          : await executeLppmEditableDraft(
              settings,
              lppmModal.currentEditable,
              format,
              delivery
            );

      if (mode === "drive") {
        setLppmDriveModal(null);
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
        setLppmDriveModal(null);
        setLppmDriveSetupOpen(true);
      }
      onNotify(msg, "err");
    } finally {
      setLppmBusy(null);
    }
  }

  function handleLppmModalExport(
    format: "docx" | "pdf" | "xlsx",
    mode: "download" | "drive"
  ) {
    if (!lppmModal) return;
    if (mode === "drive") {
      setLppmDriveModal({
        fileLabel: `${lppmModal.preview.title} (.${format})`,
        onConfirm: (target) => {
          void runLppmModalDelivery(
            format,
            "drive",
            target.folderId,
            target.folderPath
          );
        },
      });
      return;
    }
    void runLppmModalDelivery(format, "download");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const sortedDays = [...editing.days].sort((a, b) => a - b);
      const derivedWeeks = deriveWeeksFromDays(sortedDays, editing.praKkn);
      const pjName = editing.pic.trim() || editing.division.trim();
      const payload = {
        id: editing.id,
        createdAt: editing.createdAt,
        title: editing.title,
        category: editing.category,
        division: pjName,
        pic: pjName,
        targetAudience: editing.targetAudience,
        output: editing.output,
        weeks: derivedWeeks,
        days: sortedDays,
        praKkn: editing.praKkn,
        status: editing.status,
        progress: editing.progress,
        targetLocation: editing.targetLocation,
        schedule:
          editing.schedule ||
          (sortedDays.length > 0
            ? `${sortedDays.length} hari (Hari ${sortedDays[0]}–${sortedDays[sortedDays.length - 1]})`
            : "Pra-KKN"),
        budget: editing.budget ?? "",
        budgetSource: editing.budgetSource ?? "",
        summary: editing.summary,
        objectives: editing.objectivesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await fetch("/api/admin/proker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan program kerja.");
      const saved = json.data as ProgramKerja;
      const exists = items.some((i) => i.id === saved.id);
      onChange(
        exists ? items.map((i) => (i.id === saved.id ? saved : i)) : [saved, ...items]
      );
      setEditing(null);
      onNotify("Program kerja berhasil disimpan.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan.", "err");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: ProgramKerja) {
    if (!confirm(`Hapus program kerja "${item.title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/proker?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Gagal menghapus program kerja.");
      onChange(items.filter((i) => i.id !== item.id));
      onNotify("Program kerja dihapus.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menghapus program kerja.",
        "err"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-line pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">
            Matriks Kegiatan &amp; Program Kerja ({items.length})
          </h2>
          <p className="text-sm text-ink-muted">
            Kelompokkan kegiatan ke Program Utama (50%), Pendukung (40%), &amp;
            Tambahan (10%); siap tayang di web &amp; ekspor Word (.docx), PDF
            (.pdf), serta Excel (.xlsx) resmi LPPM.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DocumentExportBar
            prefix="Matriks"
            previewTitle="Matriks Program Kerja KKN 111"
            defaultFolderKey="laporan-kegiatan"
            onPreviewClick={() => void openLppmModal("matriks", "preview")}
            onEditManual={() => void openLppmModal("matriks", "edit")}
            onPreviewPdf={() =>
              exportProgramMatrixPdf(settings, items, "preview")
            }
            onDownloadDocx={() =>
              exportProgramMatrixDocx(settings, items, "download")
            }
            onDownloadPdf={() =>
              exportProgramMatrixPdf(settings, items, "download")
            }
            onDownloadXlsx={() =>
              exportProgramMatrixXlsx(settings, items, "download")
            }
            onDriveDocx={(folderIdOverride) =>
              exportProgramMatrixDocx(settings, items, {
                mode: "drive",
                folderIdOverride,
              })
            }
            onDrivePdf={(folderIdOverride) =>
              exportProgramMatrixPdf(settings, items, {
                mode: "drive",
                folderIdOverride,
              })
            }
            onDriveXlsx={(folderIdOverride) =>
              exportProgramMatrixXlsx(settings, items, {
                mode: "drive",
                folderIdOverride,
              })
            }
            onNotify={onNotify}
          />
          <DocumentExportBar
            prefix="Rencana"
            previewTitle="Rencana Program Kerja KKN 111"
            defaultFolderKey="laporan-kegiatan"
            onPreviewClick={() => void openLppmModal("rencana", "preview")}
            onEditManual={() => void openLppmModal("rencana", "edit")}
            onPreviewPdf={() =>
              exportProgramPlanPdf(settings, items, "preview")
            }
            onDownloadDocx={() =>
              exportProgramPlanDocx(settings, items, "download")
            }
            onDownloadPdf={() =>
              exportProgramPlanPdf(settings, items, "download")
            }
            onDownloadXlsx={() =>
              exportProgramPlanXlsx(settings, items, "download")
            }
            onDriveDocx={(folderIdOverride) =>
              exportProgramPlanDocx(settings, items, {
                mode: "drive",
                folderIdOverride,
              })
            }
            onDrivePdf={(folderIdOverride) =>
              exportProgramPlanPdf(settings, items, {
                mode: "drive",
                folderIdOverride,
              })
            }
            onDriveXlsx={(folderIdOverride) =>
              exportProgramPlanXlsx(settings, items, {
                mode: "drive",
                folderIdOverride,
              })
            }
            onNotify={onNotify}
          />
          <button
            type="button"
            onClick={() => {
              const defaultPj = memberNames[0] || "";
              setCustomPjMode(false);
              setEditing({
                title: "",
                category: "Program Utama (50%)",
                division: defaultPj,
                pic: defaultPj,
                targetAudience: "Masyarakat Desa Muncang",
                output: "",
                weeks: ["M1"],
                days: [1],
                praKkn: false,
                status: "Belum Berjalan",
                progress: 0,
                targetLocation: "Desa Muncang",
                schedule: "",
                budget: "",
                budgetSource: "",
                summary: "",
                objectives: [],
                objectivesText: "",
              });
            }}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-maroon px-4 text-sm font-semibold text-paper hover:bg-maroon-soft"
          >
            <Plus size={17} weight="bold" />
            <span>Tambah kegiatan</span>
          </button>
        </div>
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-maroon/25 bg-surface p-5"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-base font-bold text-ink">
              {editing.id ? "Edit Program Kerja" : "Program Kerja Baru"}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Judul / Jenis Kegiatan
              </label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Kelompok Program (50% / 40% / 10%)
              </label>
              <select
                value={resolveProgramTier(editing.category)}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: e.target.value as ProkerCategory,
                  })
                }
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                {PROGRAM_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Penanggung Jawab / Inisiator (Nama Orang)
              </label>
              <select
                value={
                  customPjMode ||
                  (editing.pic && !pjPresetOptions.includes(editing.pic))
                    ? "__custom__"
                    : editing.pic || ""
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "__custom__") {
                    setCustomPjMode(true);
                    if (pjPresetOptions.includes(editing.pic)) {
                      setEditing({ ...editing, pic: "", division: "" });
                    }
                  } else {
                    setCustomPjMode(false);
                    setEditing({ ...editing, pic: val, division: val });
                  }
                }}
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                <option value="">-- Pilih nama penanggung jawab --</option>
                {pjPresetOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                <option value="__custom__">
                  Tulis nama lain / lebih dari 1 orang...
                </option>
              </select>
              {customPjMode ||
              (editing.pic && !pjPresetOptions.includes(editing.pic)) ? (
                <input
                  type="text"
                  value={editing.pic}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      pic: e.target.value,
                      division: e.target.value,
                    })
                  }
                  placeholder="Contoh: Amanda Dwi Fani & Fathir Rizki Fadillah"
                  className="h-10 w-full rounded-xl border border-line px-3 text-sm"
                />
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Status (Keterangan Matriks)
              </label>
              <select
                value={normalizeProkerStatus(editing.status)}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    status: e.target.value as ProkerStatus,
                  })
                }
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                {PROKER_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Progres ({editing.progress}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={editing.progress}
                onChange={(e) =>
                  setEditing({ ...editing, progress: Number(e.target.value) })
                }
                className="mt-2 w-full accent-maroon"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Peserta / Sasaran Kegiatan
              </label>
              <input
                type="text"
                value={editing.targetAudience}
                onChange={(e) =>
                  setEditing({ ...editing, targetAudience: e.target.value })
                }
                placeholder="Contoh: Siswa SDN 1 Muncang / Pelaku UMKM"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Target Luaran / Keterangan Tambahan
              </label>
              <input
                type="text"
                value={editing.output}
                onChange={(e) =>
                  setEditing({ ...editing, output: e.target.value })
                }
                placeholder="Contoh: Peta digital desa, modul edukasi, dokumentasi kegiatan"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Biaya Kegiatan (opsional &mdash; khusus ekspor Rencana .docx)
              </label>
              <input
                type="text"
                value={editing.budget ?? ""}
                onChange={(e) =>
                  setEditing({ ...editing, budget: e.target.value })
                }
                placeholder="Contoh: Rp 350.000 (tidak tampil di web publik)"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Sumber Biaya (opsional &mdash; khusus ekspor Rencana .docx)
              </label>
              <input
                type="text"
                value={editing.budgetSource ?? ""}
                onChange={(e) =>
                  setEditing({ ...editing, budgetSource: e.target.value })
                }
                placeholder="Contoh: Kas Kelompok / Swadaya"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-2.5 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-ink">
                  Jadwal Matriks Harian ({calendar.rangeLabel})
                </label>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {calendar.weeks.map((wk) => (
                    <button
                      key={wk.weekNumber}
                      type="button"
                      onClick={() => {
                        const wkNums = wk.days.map((d) => d.dayNumber);
                        const merged = Array.from(
                          new Set([...editing.days, ...wkNums])
                        ).sort((a, b) => a - b);
                        setEditing({ ...editing, days: merged });
                      }}
                      className="cursor-pointer rounded-lg border border-line bg-paper px-2 py-1 font-medium text-ink-muted hover:border-maroon hover:text-maroon"
                    >
                      +M{wk.weekNumber} ({wk.shortRange})
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        days: calendar.days.map((d) => d.dayNumber),
                      })
                    }
                    className="cursor-pointer rounded-lg border border-line bg-paper px-2 py-1 font-medium text-ink-muted hover:border-maroon hover:text-maroon"
                  >
                    +Semua ({calendar.days.length} hari)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({ ...editing, days: [], praKkn: false })
                    }
                    className="cursor-pointer rounded-lg border border-line bg-surface px-2 py-1 text-ink-muted hover:text-red-700"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-paper/50 p-3">
                <div className="mb-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({ ...editing, praKkn: !editing.praKkn })
                    }
                    className={`h-8 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      editing.praKkn
                        ? "border-maroon bg-maroon text-paper"
                        : "border-line bg-surface text-ink-muted hover:text-ink"
                    }`}
                  >
                    Pra-KKN
                  </button>
                  <span className="text-[11px] text-ink-muted">
                    Terpilih: {editing.praKkn ? "Pra-KKN + " : ""}
                    {editing.days.length} hari (ubah rentang tanggal di menu Pengaturan)
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7 md:grid-cols-9">
                  {calendar.days.map((day) => {
                    const selected = editing.days.includes(day.dayNumber);
                    return (
                      <button
                        key={day.dayNumber}
                        type="button"
                        onClick={() => {
                          const next = selected
                            ? editing.days.filter((d) => d !== day.dayNumber)
                            : [...editing.days, day.dayNumber].sort((a, b) => a - b);
                          setEditing({ ...editing, days: next });
                        }}
                        className={`flex h-11 cursor-pointer flex-col items-center justify-center rounded-lg border text-center transition-colors ${
                          selected
                            ? "border-maroon bg-maroon text-paper"
                            : "border-line bg-surface text-ink-muted hover:border-maroon/40 hover:text-ink"
                        }`}
                      >
                        <span className="font-mono-num text-xs font-semibold leading-none">
                          {day.shortLabel}
                        </span>
                        <span
                          className={`mt-0.5 text-[9px] leading-none ${
                            selected ? "text-paper/75" : "text-ink-muted"
                          }`}
                        >
                          {day.shortWeekday} · H{day.dayNumber}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <LocationPickerField
              label="Target Lokasi (Desa Muncang / Custom + Google Maps)"
              value={editing.targetLocation}
              onChange={(nextVal) =>
                setEditing({ ...editing, targetLocation: nextVal })
              }
              placeholder="Contoh: Desa Muncang, SDN 1 Muncang, atau Kampus Unsil"
            />

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Tanggal Spesifik Pra-KKN / Catatan Waktu
              </label>
              <input
                type="text"
                value={editing.schedule}
                onChange={(e) =>
                  setEditing({ ...editing, schedule: e.target.value })
                }
                placeholder="Contoh: 25 Nov 2026 atau 28 Nov & 5–7 Des"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Ringkasan Program
              </label>
              <textarea
                rows={3}
                required
                value={editing.summary}
                onChange={(e) =>
                  setEditing({ ...editing, summary: e.target.value })
                }
                className="w-full rounded-xl border border-line p-3 text-sm"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Target Capaian (satu baris per poin)
              </label>
              <textarea
                rows={3}
                value={editing.objectivesText}
                onChange={(e) =>
                  setEditing({ ...editing, objectivesText: e.target.value })
                }
                placeholder="Tulis 1 poin per baris..."
                className="w-full rounded-xl border border-line p-3 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-10 cursor-pointer rounded-xl border border-line px-4 text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 cursor-pointer rounded-xl bg-maroon px-5 text-sm font-semibold text-paper hover:bg-maroon-soft"
            >
              {saving ? "Menyimpan..." : "Simpan proker"}
            </button>
          </div>
        </form>
      ) : null}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-8 text-center text-sm text-ink-muted">
          Belum ada program kerja di matriks. Klik &ldquo;Tambah kegiatan&rdquo; untuk memulai.
        </div>
      ) : (
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {items.map((item) => {
          const loc = parseLocation(item.targetLocation);
          return (
            <div
              key={item.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-maroon-tint px-2.5 py-0.5 font-medium text-maroon">
                    {resolveProgramTier(item.category)}
                  </span>
                  <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 font-medium text-ink">
                    {normalizeProkerStatus(item.status)}
                  </span>
                  <span className="font-mono-num text-ink-muted">
                    {item.progress}%
                  </span>
                  {item.pic || item.division ? (
                    <span className="text-ink-muted">
                      PJ: {item.pic || item.division}
                    </span>
                  ) : null}
                  {item.budget ? (
                    <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] text-ink-muted">
                      Biaya: {item.budget}
                    </span>
                  ) : null}
                  {loc.mapUrl ? (
                    <span className="rounded-full bg-sage-tint px-2 py-0.5 text-[11px] font-medium text-sage-deep">
                      Maps tertaut
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 font-semibold text-ink">{item.title}</p>
                <p className="text-xs text-ink-muted">
                  {loc.label || "Lokasi belum diisi"}
                  {item.praKkn ? " — Pra-KKN" : ""}
                  {item.days && item.days.length > 0
                    ? ` — ${item.days.length} hari (${
                        item.days.length <= 5
                          ? `H${item.days.join(", H")}`
                          : `H${item.days[0]}–H${item.days[item.days.length - 1]}`
                      })`
                    : ""}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const currentPj = item.pic || item.division || "";
                    setCustomPjMode(
                      Boolean(currentPj && !pjPresetOptions.includes(currentPj))
                    );
                    setEditing({
                      ...item,
                      pic: currentPj,
                      division: currentPj,
                      objectivesText: item.objectives.join("\n"),
                    });
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium hover:border-maroon hover:text-maroon"
                >
                  <PencilSimple size={14} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink-muted hover:text-red-700"
                >
                  <Trash size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      )}

      <PdfPreviewModal
        preview={lppmModal?.preview ?? null}
        excelPreview={lppmModal?.excelPreview ?? null}
        onClose={() => setLppmModal(null)}
        viewMode={lppmModal?.viewMode}
        onViewModeChange={handleLppmModalViewMode}
        hasManualEdits={lppmModal?.isDirty}
        isPreviewStale={lppmModal?.isPreviewStale}
        editableContent={
          lppmModal ? (
            <LppmManualEditor
              settings={settings}
              value={lppmModal.currentEditable}
              wordDoc={lppmModal.wordDoc}
              wordSeedKey={`${lppmModal.currentEditable.kind}-${lppmModal.wordSeedCounter}`}
              editSubMode={lppmModal.editSubMode}
              isDirty={lppmModal.isDirty}
              wordDirty={lppmModal.wordDirty}
              busy={lppmBusy === "refresh-preview"}
              onEditSubModeChange={(subMode) =>
                setLppmModal((prev) =>
                  prev ? { ...prev, editSubMode: subMode } : null
                )
              }
              onChange={(nextEditable) =>
                setLppmModal((prev) =>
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
                setLppmModal((prev) =>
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
                setLppmModal((prev) => {
                  if (!prev) return null;
                  const restored = structuredClone(prev.baselineEditable);
                  const restoredWordDoc = lppmDraftToWordCanvasDocument(restored);
                  return {
                    ...prev,
                    currentEditable: restored,
                    wordDoc: restoredWordDoc,
                    wordSeedCounter: prev.wordSeedCounter + 1,
                    wordDirty: false,
                    isDirty: false,
                    isPreviewStale: true,
                    excelPreview: buildLppmExcelPreview(
                      settings,
                      restored,
                      restoredWordDoc,
                      false
                    ),
                  };
                })
              }
              onApplyPreview={() => void refreshLppmModalPreview()}
            />
          ) : undefined
        }
        onDownloadDocx={() => handleLppmModalExport("docx", "download")}
        onDownloadPdf={() => handleLppmModalExport("pdf", "download")}
        onDownloadXlsx={() => handleLppmModalExport("xlsx", "download")}
        onDriveDocx={() => handleLppmModalExport("docx", "drive")}
        onDrivePdf={() => handleLppmModalExport("pdf", "drive")}
        onDriveXlsx={() => handleLppmModalExport("xlsx", "drive")}
        busyAction={lppmBusy}
      />

      <DriveSaveTargetModal
        open={Boolean(lppmDriveModal)}
        fileLabel={lppmDriveModal?.fileLabel ?? ""}
        defaultFolderKey="laporan-kegiatan"
        busy={
          lppmBusy === "drive-docx" ||
          lppmBusy === "drive-pdf" ||
          lppmBusy === "drive-xlsx"
        }
        onClose={() => setLppmDriveModal(null)}
        onConfirm={(target) => lppmDriveModal?.onConfirm(target)}
      />

      <DriveSetupModal
        open={lppmDriveSetupOpen}
        onClose={() => setLppmDriveSetupOpen(false)}
      />
    </div>
  );
}

export function AdminJournalsTab({
  settings,
  items,
  onChange,
  onNotify,
}: {
  settings: SiteSettings;
  items: JournalEntry[];
  onChange: (next: JournalEntry[]) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [editing, setEditing] = useState<
    (Omit<JournalEntry, "id" | "createdAt"> & { id?: string; createdAt?: string }) | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedDayId, setSelectedDayId] = useState<string>("");
  const [selectedJournalIds, setSelectedJournalIds] = useState<string[]>([]);
  const [rowPreview, setRowPreview] = useState<{
    entry: JournalEntry;
    dayTag: JournalDayTag;
    preview: PreviewDocumentState;
  } | null>(null);
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState<string | null>(null);
  const [batchProgress, setBatchProgress] = useState<string>("");
  const [rowSetupOpen, setRowSetupOpen] = useState(false);
  const [drivePending, setDrivePending] = useState<
    | {
        kind: "single";
        entry: JournalEntry;
        dayTag: JournalDayTag;
        format: "docx" | "pdf";
      }
    | { kind: "batch"; format: "docx" | "pdf" }
    | null
  >(null);

  const sortedChronological = useMemo(
    () =>
      [...items].sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          (a.createdAt || "").localeCompare(b.createdAt || "")
      ),
    [items]
  );

  const dayTagById = useMemo(
    () => buildJournalDayTagMap(sortedChronological, settings.startDate),
    [sortedChronological, settings.startDate]
  );

  const fallbackDayTag: JournalDayTag = {
    isPraKkn: false,
    orderNumber: 1,
    fileBase: "HARI KE-1",
    shortTag: "H-1",
    displayLabel: "Hari ke-1",
  };

  const selectedIdSet = useMemo(
    () =>
      new Set(
        selectedJournalIds.filter((id) => items.some((entry) => entry.id === id))
      ),
    [selectedJournalIds, items]
  );

  const selectedEntriesOrdered = useMemo(
    () => sortedChronological.filter((j) => selectedIdSet.has(j.id)),
    [sortedChronological, selectedIdSet]
  );

  const selectedSingleEntry = useMemo(() => {
    if (sortedChronological.length === 0) return null;
    return (
      sortedChronological.find((j) => j.id === selectedDayId) ??
      sortedChronological[sortedChronological.length - 1]
    );
  }, [sortedChronological, selectedDayId]);

  const selectedDayTag = selectedSingleEntry
    ? dayTagById.get(selectedSingleEntry.id) ?? fallbackDayTag
    : fallbackDayTag;

  function toggleSelectJournal(id: string) {
    setSelectedJournalIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectAll() {
    if (items.length === 0) return;
    if (selectedIdSet.size === items.length) {
      setSelectedJournalIds([]);
    } else {
      setSelectedJournalIds(sortedChronological.map((j) => j.id));
    }
  }

  async function handleRowSingleExport(
    entry: JournalEntry,
    dayTag: JournalDayTag,
    format: "docx" | "pdf",
    mode: "preview" | "download" | "drive",
    pickedTarget?: DriveSaveTarget
  ) {
    setRowBusy(`${entry.id}-${format}-${mode}`);
    try {
      const delivery =
        mode === "drive" && pickedTarget?.folderId
          ? { mode: "drive" as const, folderIdOverride: pickedTarget.folderId }
          : mode;
      const res: DocxDeliveryResult =
        format === "pdf"
          ? await exportSingleDailyLogbookPdf(
              settings,
              entry,
              dayTag.fileBase,
              delivery
            )
          : await exportSingleDailyLogbookDocx(
              settings,
              entry,
              dayTag.fileBase,
              delivery
            );

      if (mode === "preview" && res.previewBlob) {
        setRowPreview({
          entry,
          dayTag,
          preview: {
            title: `${dayTag.fileBase} — ${entry.title}`,
            filename: res.filename,
            blob: res.previewBlob,
          },
        });
      } else if (mode === "drive") {
        setDrivePending(null);
        onNotify(
          `${dayTag.fileBase} tersimpan ke Google Drive (${pickedTarget?.folderPath || res.folderPath || res.folderName || "HARIAN"}).`
        );
      } else if (mode === "download") {
        onNotify(`Dokumen ${res.filename} berhasil diunduh.`);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memproses dokumen harian.";
      if (msg.includes("Hubungkan Simpan ke Drive")) {
        setDrivePending(null);
        setRowSetupOpen(true);
      }
      onNotify(msg, "err");
    } finally {
      setRowBusy(null);
    }
  }

  async function handleBatchSeparateExport(
    format: "docx" | "pdf",
    mode: "download" | "drive",
    pickedTarget?: DriveSaveTarget
  ) {
    if (selectedEntriesOrdered.length === 0) return;
    setBatchBusy(`${format}-${mode}`);
    try {
      const total = selectedEntriesOrdered.length;
      for (let i = 0; i < total; i += 1) {
        const entry = selectedEntriesOrdered[i];
        const dayTag = dayTagById.get(entry.id) ?? fallbackDayTag;
        setBatchProgress(`${i + 1}/${total}`);
        const delivery =
          mode === "drive" && pickedTarget?.folderId
            ? { mode: "drive" as const, folderIdOverride: pickedTarget.folderId }
            : ("download" as const);
        if (format === "pdf") {
          await exportSingleDailyLogbookPdf(
            settings,
            entry,
            dayTag.fileBase,
            delivery
          );
        } else {
          await exportSingleDailyLogbookDocx(
            settings,
            entry,
            dayTag.fileBase,
            delivery
          );
        }
        if (mode === "download" && i < total - 1) {
          await new Promise((r) => setTimeout(r, 320));
        }
      }

      const tags = selectedEntriesOrdered
        .map((e) => (dayTagById.get(e.id) ?? fallbackDayTag).shortTag)
        .join(", ");

      if (mode === "drive") {
        setDrivePending(null);
        onNotify(
          `${total} file terpisah (${tags}) tersimpan ke Google Drive (${pickedTarget?.folderPath || "HARIAN"}).`
        );
      } else {
        onNotify(
          `${total} file ${format.toUpperCase()} terpisah (${tags}) berhasil diunduh.`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengekspor dokumen harian terpilih.";
      if (msg.includes("Hubungkan Simpan ke Drive")) {
        setDrivePending(null);
        setRowSetupOpen(true);
      }
      onNotify(msg, "err");
    } finally {
      setBatchBusy(null);
      setBatchProgress("");
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/journals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan jurnal.");
      const saved = json.data as JournalEntry;
      const exists = items.some((i) => i.id === saved.id);
      const next = exists
        ? items.map((i) => (i.id === saved.id ? saved : i))
        : [saved, ...items];
      next.sort((a, b) => b.date.localeCompare(a.date));
      onChange(next);
      setEditing(null);
      onNotify("Jurnal harian berhasil diterbitkan.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan.", "err");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: JournalEntry) {
    if (!confirm(`Hapus jurnal "${item.title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/journals?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Gagal menghapus jurnal.");
      onChange(items.filter((i) => i.id !== item.id));
      onNotify("Jurnal dihapus.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menghapus jurnal.",
        "err"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-line pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">
            Jurnal &amp; Logbook Harian ({items.length})
          </h2>
          <p className="text-sm text-ink-muted">
            Ekspor satuan (HARI KE-1, KE-2, ...) atau centang beberapa hari di
            bawah untuk digenerate menjadi file terpisah (.docx &amp; .pdf).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {sortedChronological.length > 0 && selectedSingleEntry ? (
            <>
              <select
                value={selectedSingleEntry.id}
                onChange={(e) => setSelectedDayId(e.target.value)}
                aria-label="Pilih satu hari logbook untuk pratinjau cepat"
                className="h-10 max-w-[240px] rounded-xl border border-line bg-surface px-3 text-xs font-medium text-ink"
              >
                {sortedChronological.map((j) => {
                  const tag = dayTagById.get(j.id) ?? fallbackDayTag;
                  return (
                    <option key={j.id} value={j.id}>
                      {tag.fileBase} · {j.date}
                    </option>
                  );
                })}
              </select>

              <DocumentExportBar
                prefix={selectedDayTag.fileBase}
                previewTitle={`Kegiatan Harian — ${selectedDayTag.fileBase} (${selectedSingleEntry.date})`}
                defaultFolderKey="harian"
                onPreviewPdf={() =>
                  exportSingleDailyLogbookPdf(
                    settings,
                    selectedSingleEntry,
                    selectedDayTag.fileBase,
                    "preview"
                  )
                }
                onDownloadDocx={() =>
                  exportSingleDailyLogbookDocx(
                    settings,
                    selectedSingleEntry,
                    selectedDayTag.fileBase,
                    "download"
                  )
                }
                onDownloadPdf={() =>
                  exportSingleDailyLogbookPdf(
                    settings,
                    selectedSingleEntry,
                    selectedDayTag.fileBase,
                    "download"
                  )
                }
                onDriveDocx={(folderIdOverride) =>
                  exportSingleDailyLogbookDocx(
                    settings,
                    selectedSingleEntry,
                    selectedDayTag.fileBase,
                    { mode: "drive", folderIdOverride }
                  )
                }
                onDrivePdf={(folderIdOverride) =>
                  exportSingleDailyLogbookPdf(
                    settings,
                    selectedSingleEntry,
                    selectedDayTag.fileBase,
                    { mode: "drive", folderIdOverride }
                  )
                }
                onNotify={onNotify}
              />
            </>
          ) : null}
          <button
            type="button"
            onClick={() =>
              setEditing({
                title: "",
                date: new Date().toISOString().slice(0, 10),
                location: "Desa Muncang",
                author: "Divisi PDD KKN 111",
                category: "Kegiatan Harian",
                summary: "",
                content: "",
                coverImage: "",
              })
            }
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-maroon px-4 text-sm font-semibold text-paper hover:bg-maroon-soft"
          >
            <Plus size={17} weight="bold" />
            <span>Tulis jurnal baru</span>
          </button>
        </div>
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-maroon/25 bg-surface p-5"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-base font-bold text-ink">
              {editing.id ? "Edit Jurnal" : "Jurnal Baru"}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Judul Jurnal
              </label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tanggal
              </label>
              <input
                type="date"
                required
                value={editing.date}
                onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Kategori
              </label>
              <input
                type="text"
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Penulis
              </label>
              <input
                type="text"
                value={editing.author}
                onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <LocationPickerField
              label="Lokasi Kegiatan (Custom / Desa Muncang + Google Maps)"
              value={editing.location}
              onChange={(nextVal) =>
                setEditing({ ...editing, location: nextVal })
              }
              placeholder="Contoh: Kampus 1 Universitas Siliwangi, Kopi Sarasa Tasikmalaya, atau Desa Muncang"
            />

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Ringkasan Singkat
              </label>
              <textarea
                rows={2}
                required
                value={editing.summary}
                onChange={(e) =>
                  setEditing({ ...editing, summary: e.target.value })
                }
                className="w-full rounded-xl border border-line p-3 text-sm"
              />
            </div>

            <RichTextareaField
              label="Isi Catatan Lengkap"
              rows={5}
              required
              value={editing.content}
              onChange={(nextVal) =>
                setEditing({ ...editing, content: nextVal })
              }
              className="md:col-span-2"
            />

            <JournalPhotosField
              value={editing.coverImage}
              driveFolderUrl={settings.driveFolderUrl}
              onChange={(serialized) =>
                setEditing((prev) =>
                  prev ? { ...prev, coverImage: serialized } : prev
                )
              }
              onUploadingChange={setUploading}
              onNotify={onNotify}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-10 cursor-pointer rounded-xl border border-line px-4 text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="h-10 cursor-pointer rounded-xl bg-maroon px-5 text-sm font-semibold text-paper"
            >
              {saving ? "Menyimpan..." : "Terbitkan jurnal"}
            </button>
          </div>
        </form>
      ) : null}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-8 text-center text-sm text-ink-muted">
          Belum ada jurnal harian. Klik &ldquo;Tulis jurnal baru&rdquo; untuk menambahkan.
        </div>
      ) : (
        <div className="space-y-3">
          {/* Batch Multi-Select Separate File Export Bar */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-paper/75 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={items.length > 0 && selectedIdSet.size === items.length}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 cursor-pointer accent-maroon"
                />
                <span>Pilih Semua ({items.length})</span>
              </label>

              {selectedEntriesOrdered.length > 0 ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-maroon-tint px-2.5 py-0.5 font-semibold text-maroon">
                    {selectedEntriesOrdered.length} hari dipilih (file terpisah)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedJournalIds([])}
                    className="cursor-pointer font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline"
                  >
                    Kosongkan
                  </button>
                </div>
              ) : (
                <span className="text-xs text-ink-muted">
                  Centang hari yang ingin digenerate menjadi file masing-masing.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={selectedEntriesOrdered.length === 0 || batchBusy !== null}
                onClick={() => void handleBatchSeparateExport("docx", "download")}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-maroon/30 bg-surface px-2.5 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-tint disabled:cursor-not-allowed disabled:opacity-45"
              >
                <FileDoc size={15} weight="bold" />
                <span>
                  {batchBusy === "docx-download"
                    ? `Unduh ${batchProgress}...`
                    : selectedEntriesOrdered.length > 0
                      ? `Unduh ${selectedEntriesOrdered.length} .docx`
                      : ".docx Terpisah"}
                </span>
              </button>

              <button
                type="button"
                disabled={selectedEntriesOrdered.length === 0 || batchBusy !== null}
                onClick={() => void handleBatchSeparateExport("pdf", "download")}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-maroon/30 bg-surface px-2.5 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-tint disabled:cursor-not-allowed disabled:opacity-45"
              >
                <FilePdf size={15} weight="bold" />
                <span>
                  {batchBusy === "pdf-download"
                    ? `Unduh ${batchProgress}...`
                    : selectedEntriesOrdered.length > 0
                      ? `Unduh ${selectedEntriesOrdered.length} .pdf`
                      : ".pdf Terpisah"}
                </span>
              </button>

              <button
                type="button"
                disabled={selectedEntriesOrdered.length === 0 || batchBusy !== null}
                onClick={() => setDrivePending({ kind: "batch", format: "docx" })}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-sage/35 bg-sage-tint/60 px-2.5 text-xs font-semibold text-sage-deep transition-colors hover:bg-sage-tint disabled:cursor-not-allowed disabled:opacity-45"
              >
                <CloudArrowUp size={15} weight="bold" />
                <span>
                  {batchBusy === "docx-drive"
                    ? `Kirim ${batchProgress}...`
                    : selectedEntriesOrdered.length > 0
                      ? `${selectedEntriesOrdered.length} .docx Drive`
                      : "Drive .docx"}
                </span>
              </button>

              <button
                type="button"
                disabled={selectedEntriesOrdered.length === 0 || batchBusy !== null}
                onClick={() => setDrivePending({ kind: "batch", format: "pdf" })}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-maroon px-2.5 text-xs font-semibold text-paper transition-colors hover:bg-maroon-soft disabled:cursor-not-allowed disabled:opacity-45"
              >
                <CloudArrowUp size={15} weight="bold" />
                <span>
                  {batchBusy === "pdf-drive"
                    ? `Kirim ${batchProgress}...`
                    : selectedEntriesOrdered.length > 0
                      ? `${selectedEntriesOrdered.length} .pdf Drive`
                      : "Drive .pdf"}
                </span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {items.map((item) => {
              const loc = parseLocation(item.location);
              const photos = parseJournalImages(item.coverImage);
              const dayTag = dayTagById.get(item.id) ?? fallbackDayTag;
              const isSelected = selectedIdSet.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isSelected ? "bg-maroon-tint/25" : ""
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectJournal(item.id)}
                      aria-label={`Pilih ${dayTag.displayLabel}: ${item.title}`}
                      className="h-4 w-4 shrink-0 cursor-pointer accent-maroon"
                    />
                    {photos.length > 0 ? (
                      <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg ring-1 ring-line">
                        <img
                          src={photos[0]}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                        {photos.length > 1 ? (
                          <span className="font-mono-num absolute right-1 bottom-1 rounded bg-ink/75 px-1 text-[9px] font-semibold text-paper">
                            {photos.length}
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-line-strong bg-paper/60 text-[10px] text-ink-muted">
                        Tanpa foto
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-ink-muted">
                        <span
                          className={`font-mono-num font-semibold ${
                            dayTag.isPraKkn ? "text-sage-deep" : "text-maroon"
                          }`}
                        >
                          {dayTag.displayLabel}
                        </span>{" "}
                        &middot; {item.date} &mdash; {loc.label || "Lokasi belum diisi"} &mdash;{" "}
                        {item.category}
                        {photos.length > 1 ? ` · ${photos.length} foto` : ""}
                        {loc.mapUrl ? " · Maps tertaut" : ""}
                      </p>
                      <p className="mt-0.5 truncate font-semibold text-ink">
                        {item.title}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={rowBusy !== null}
                      onClick={() =>
                        void handleRowSingleExport(
                          item,
                          dayTag,
                          "pdf",
                          "preview"
                        )
                      }
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-maroon/25 bg-paper px-2.5 text-xs font-semibold text-maroon hover:bg-maroon-tint disabled:opacity-60"
                    >
                      <Eye size={14} />
                      <span>Preview {dayTag.shortTag}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(item)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium hover:border-maroon hover:text-maroon"
                    >
                      <PencilSimple size={14} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink-muted hover:text-red-700"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <PdfPreviewModal
        preview={rowPreview?.preview ?? null}
        onClose={() => setRowPreview(null)}
        onDownloadDocx={
          rowPreview
            ? () =>
                void handleRowSingleExport(
                  rowPreview.entry,
                  rowPreview.dayTag,
                  "docx",
                  "download"
                )
            : undefined
        }
        onDownloadPdf={
          rowPreview
            ? () =>
                void handleRowSingleExport(
                  rowPreview.entry,
                  rowPreview.dayTag,
                  "pdf",
                  "download"
                )
            : undefined
        }
        onDriveDocx={
          rowPreview
            ? () =>
                setDrivePending({
                  kind: "single",
                  entry: rowPreview.entry,
                  dayTag: rowPreview.dayTag,
                  format: "docx",
                })
            : undefined
        }
        onDrivePdf={
          rowPreview
            ? () =>
                setDrivePending({
                  kind: "single",
                  entry: rowPreview.entry,
                  dayTag: rowPreview.dayTag,
                  format: "pdf",
                })
            : undefined
        }
        busyAction={rowBusy}
      />

      <DriveSaveTargetModal
        open={drivePending !== null}
        fileLabel={
          drivePending?.kind === "single"
            ? `${drivePending.dayTag.fileBase}.${drivePending.format}`
            : drivePending?.kind === "batch"
              ? `${selectedEntriesOrdered.length} file harian terpisah (.${drivePending.format})`
              : ""
        }
        defaultFolderKey="harian"
        onClose={() => !rowBusy && !batchBusy && setDrivePending(null)}
        onConfirm={(target) => {
          if (!drivePending) return;
          if (drivePending.kind === "single") {
            void handleRowSingleExport(
              drivePending.entry,
              drivePending.dayTag,
              drivePending.format,
              "drive",
              target
            );
          } else {
            void handleBatchSeparateExport(
              drivePending.format,
              "drive",
              target
            );
          }
        }}
        busy={Boolean(
          (rowBusy && rowBusy.endsWith("-drive")) ||
            (batchBusy && batchBusy.endsWith("-drive"))
        )}
      />

      <DriveSetupModal
        open={rowSetupOpen}
        onClose={() => setRowSetupOpen(false)}
      />
    </div>
  );
}

export function AdminGalleryTab({
  settings,
  items,
  onChange,
  onNotify,
}: {
  settings: SiteSettings;
  items: GalleryItem[];
  onChange: (next: GalleryItem[]) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [editing, setEditing] = useState<
    (Omit<GalleryItem, "id" | "createdAt"> & { id?: string; createdAt?: string }) | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (!editing.imageUrl) {
      onNotify("Unggah foto terlebih dahulu sebelum menyimpan.", "err");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan foto.");
      const saved = json.data as GalleryItem;
      const exists = items.some((i) => i.id === saved.id);
      const next = exists
        ? items.map((i) => (i.id === saved.id ? saved : i))
        : [saved, ...items];
      next.sort((a, b) => b.takenDate.localeCompare(a.takenDate));
      onChange(next);
      setEditing(null);
      onNotify("Foto berhasil ditambahkan ke galeri.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan.", "err");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: GalleryItem) {
    if (!confirm(`Hapus foto "${item.title}" dari galeri?`)) return;
    try {
      const res = await fetch(`/api/admin/gallery?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Gagal menghapus foto galeri.");
      onChange(items.filter((i) => i.id !== item.id));
      onNotify("Foto galeri dihapus.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menghapus foto.",
        "err"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">
            Galeri Foto ({items.length})
          </h2>
          <p className="text-sm text-ink-muted">
            Unggah dokumentasi kegiatan dan tandai wilayah kampung untuk filter
            publik.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: "",
              caption: "",
              location: "Desa Muncang",
              category: "Pra-KKN",
              imageUrl: "",
              takenDate: new Date().toISOString().slice(0, 10),
            })
          }
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-maroon px-4 text-sm font-semibold text-paper hover:bg-maroon-soft"
        >
          <Plus size={17} weight="bold" />
          <span>Unggah foto baru</span>
        </button>
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-maroon/25 bg-surface p-5"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-base font-bold text-ink">
              {editing.id ? "Edit Foto Galeri" : "Tambah Foto Galeri"}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ImageUploadField
              folder="gallery"
              label="Berkas Foto"
              buttonLabel="Unggah dari HP/Laptop"
              removeLabel="Hapus pratinjau"
              enableDrivePicker
              driveFolderUrl={settings.driveFolderUrl}
              value={editing.imageUrl}
              onChange={(url) =>
                setEditing((prev) => (prev ? { ...prev, imageUrl: url } : prev))
              }
              onDrivePicked={(picked) =>
                setEditing((prev) =>
                  prev
                    ? {
                        ...prev,
                        imageUrl: picked.url,
                        title: prev.title || picked.name,
                        takenDate: picked.date || prev.takenDate,
                      }
                    : prev
                )
              }
              onUploadingChange={setUploading}
              onNotify={onNotify}
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Judul Foto
              </label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tanggal Pengambilan
              </label>
              <input
                type="date"
                required
                value={editing.takenDate}
                onChange={(e) =>
                  setEditing({ ...editing, takenDate: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Kategori
              </label>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: e.target.value as GalleryCategory,
                  })
                }
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                {[
                  "Lanskap Desa",
                  "Pra-KKN",
                  "Program Kerja",
                  "Sosial Kemasyarakatan",
                  "Potensi Lokal",
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <LocationPickerField
              label="Lokasi Foto (Custom / Wilayah Desa Muncang + Google Maps)"
              value={editing.location}
              onChange={(nextVal) =>
                setEditing({ ...editing, location: nextVal })
              }
              placeholder="Contoh: Kampus 1 Universitas Siliwangi, Kopi Sarasa, atau Kampung Muncang"
            />

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Keterangan Foto
              </label>
              <textarea
                rows={2}
                required
                value={editing.caption}
                onChange={(e) =>
                  setEditing({ ...editing, caption: e.target.value })
                }
                className="w-full rounded-xl border border-line p-3 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-10 cursor-pointer rounded-xl border border-line px-4 text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="h-10 cursor-pointer rounded-xl bg-maroon px-5 text-sm font-semibold text-paper"
            >
              {saving ? "Menyimpan..." : "Simpan ke galeri"}
            </button>
          </div>
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const loc = parseLocation(item.location);
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-line bg-surface"
            >
              <img
                src={item.imageUrl}
                alt={item.title}
                className="h-40 w-full object-cover"
              />
              <div className="p-4">
                <p className="text-xs text-sage-deep">
                  {loc.label || "Lokasi belum diisi"}
                  {loc.mapUrl ? " · Maps tertaut" : ""}
                </p>
                <p className="mt-0.5 font-semibold text-ink">{item.title}</p>
                <div className="mt-3 flex justify-end gap-1.5 border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => setEditing(item)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium"
                  >
                    <PencilSimple size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink-muted hover:text-red-700"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminReportsTab({
  items,
  onChange,
  onNotify,
}: {
  items: ReportDoc[];
  onChange: (next: ReportDoc[]) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const [editing, setEditing] = useState<
    (Omit<ReportDoc, "id" | "createdAt"> & { id?: string; createdAt?: string }) | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan laporan.");
      const saved = json.data as ReportDoc;
      const exists = items.some((i) => i.id === saved.id);
      const next = exists
        ? items.map((i) => (i.id === saved.id ? saved : i))
        : [saved, ...items];
      next.sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
      onChange(next);
      setEditing(null);
      onNotify("Dokumen laporan berhasil disimpan.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan.", "err");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: ReportDoc) {
    if (!confirm(`Hapus dokumen "${item.title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/reports?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Gagal menghapus dokumen.");
      onChange(items.filter((i) => i.id !== item.id));
      onNotify("Dokumen dihapus.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menghapus dokumen.",
        "err"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">
            Arsip Laporan &amp; PDF ({items.length})
          </h2>
          <p className="text-sm text-ink-muted">
            Unggah berkas PDF langsung atau tempel tautan Google Drive untuk
            publikasi dokumen resmi.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: "",
              category: "Proposal",
              description: "",
              fileUrl: "",
              publishedDate: new Date().toISOString().slice(0, 10),
              fileSizeLabel: "",
              status: "Segera Terbit",
            })
          }
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-maroon px-4 text-sm font-semibold text-paper hover:bg-maroon-soft"
        >
          <Plus size={17} weight="bold" />
          <span>Tambah dokumen</span>
        </button>
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-maroon/25 bg-surface p-5"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-base font-bold text-ink">
              {editing.id ? "Edit Dokumen" : "Dokumen Baru"}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Judul Dokumen
              </label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Kategori
              </label>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: e.target.value as ReportCategory,
                  })
                }
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                {[
                  "Proposal",
                  "Matriks Proker",
                  "Profil Desa",
                  "Laporan Kemajuan",
                  "Laporan Akhir",
                  "Lainnya",
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Status Publikasi
              </label>
              <select
                value={editing.status}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    status: e.target.value as "Tersedia" | "Segera Terbit",
                  })
                }
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                <option value="Segera Terbit">Segera Terbit</option>
                <option value="Tersedia">Tersedia (dapat diunduh)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tanggal Terbit
              </label>
              <input
                type="date"
                value={editing.publishedDate}
                onChange={(e) =>
                  setEditing({ ...editing, publishedDate: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                URL File / Unggah PDF
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editing.fileUrl}
                  onChange={(e) =>
                    setEditing({ ...editing, fileUrl: e.target.value })
                  }
                  placeholder="https://... atau unggah PDF"
                  className="h-10 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm"
                />
                <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-maroon/30 bg-surface px-3 text-xs font-semibold text-maroon hover:bg-maroon-tint">
                  <UploadSimple size={15} weight="bold" />
                  <span>{uploading ? "..." : "PDF"}</span>
                  <input
                    type="file"
                    accept="application/pdf"
                    disabled={uploading}
                    className="hidden"
                    onChange={async (e) => {
                      const input = e.currentTarget;
                      const f = input.files?.[0];
                      input.value = "";
                      if (!f) return;
                      setUploading(true);
                      try {
                        const res = await uploadMedia(f, "reports");
                        setEditing((prev) =>
                          prev
                            ? {
                                ...prev,
                                fileUrl: res.url,
                                fileSizeLabel: `PDF (${res.sizeLabel})`,
                                status: "Tersedia",
                              }
                            : prev
                        );
                        onNotify("Berkas PDF berhasil diunggah.");
                      } catch (err) {
                        onNotify(
                          err instanceof Error ? err.message : "Gagal unggah PDF.",
                          "err"
                        );
                      } finally {
                        setUploading(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Deskripsi Singkat
              </label>
              <textarea
                rows={2}
                required
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                className="w-full rounded-xl border border-line p-3 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-10 cursor-pointer rounded-xl border border-line px-4 text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="h-10 cursor-pointer rounded-xl bg-maroon px-5 text-sm font-semibold text-paper"
            >
              {saving ? "Menyimpan..." : "Simpan dokumen"}
            </button>
          </div>
        </form>
      ) : null}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-8 text-center text-sm text-ink-muted">
          Belum ada arsip dokumen. Klik &ldquo;Tambah dokumen&rdquo; untuk mengunggah atau menautkan PDF.
        </div>
      ) : (
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {items.map((doc) => (
          <div
            key={doc.id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full bg-sage-tint px-2.5 py-0.5 font-medium text-sage-deep">
                  {doc.category}
                </span>
                <span className="text-ink-muted">{doc.status}</span>
              </div>
              <p className="mt-1 font-semibold text-ink">{doc.title}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditing(doc)}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium"
              >
                <PencilSimple size={14} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(doc)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink-muted hover:text-red-700"
              >
                <Trash size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}
