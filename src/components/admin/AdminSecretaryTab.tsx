"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowSquareOut,
  CheckCircle,
  CloudArrowUp,
  Eye,
  EyeSlash,
  FileDoc,
  FilePdf,
  FolderOpen,
  GoogleDriveLogo,
  GearSix,
  PencilSimple,
  Trash,
} from "@phosphor-icons/react";
import {
  DriveDocPickerModal,
  type PickedDriveDocument,
} from "@/components/admin/DriveDocPickerModal";
import {
  DriveSaveTargetModal,
  type DriveSaveTarget,
} from "@/components/admin/DriveSaveTargetModal";
import { DriveSetupModal } from "@/components/admin/DriveSetupModal";
import {
  PdfPreviewModal,
  type PreviewDocumentState,
} from "@/components/admin/PdfPreviewModal";
import { RichTextareaField } from "@/components/admin/RichTextareaField";
import { SecretaryAttachmentEditor } from "@/components/admin/SecretaryAttachmentEditor";
import {
  SecretaryManualEditor,
  type ManualEditSubMode,
} from "@/components/admin/SecretaryManualEditor";
import {
  toRomanMonth,
  type DocxDeliveryInput,
  type DocxDeliveryMode,
  type DocxDeliveryResult,
} from "@/lib/docx-shared";
import { parseDocxBufferToWordCanvas } from "@/lib/docx-import";
import type { DriveFolderKey } from "@/lib/drive-folders";
import {
  exportBeritaAcaraDocx,
  exportDaftarHadirDocx,
  exportSuratIzinDocx,
  exportSuratKeluarDocx,
} from "@/lib/export-secretary-docx";
import {
  exportBeritaAcaraPdf,
  exportDaftarHadirPdf,
  exportSuratIzinPdf,
  exportSuratKeluarPdf,
} from "@/lib/export-secretary-pdf";
import {
  exportWordCanvasDocx,
  exportWordCanvasPdf,
} from "@/lib/export-word-blocks";
import { parseLocation } from "@/lib/location";
import {
  buildBeritaAcaraDraft,
  buildDaftarHadirDraft,
  buildSuratIzinDraft,
  buildSuratKeluarDraft,
  sanitizeDraftSnapshot,
  type SecretaryAttachmentDraft,
  type SecretaryEditableDraft,
} from "@/lib/secretary-drafts";
import {
  draftToWordCanvasDocument,
  type WordCanvasDocument,
} from "@/lib/word-canvas-doc";
import type {
  Member,
  ProgramKerja,
  SecretaryArchiveData,
  SecretaryDocKind,
  SecretaryRecord,
  SiteSettings,
} from "@/types/kkn";

const DOC_TABS: { key: SecretaryDocKind; label: string; folderHint: string }[] =
  [
    {
      key: "surat-izin",
      label: "Surat Izin",
      folderHint: "Persuratan / Surat Izin",
    },
    {
      key: "berita-acara",
      label: "Berita Acara",
      folderHint: "Laporan Kegiatan / Berita Acara",
    },
    {
      key: "daftar-hadir",
      label: "Daftar Hadir",
      folderHint: "Sekretaris / Data",
    },
    {
      key: "surat-keluar",
      label: "Surat Keluar",
      folderHint: "Persuratan / Surat Keluar",
    },
  ];

function kindLabel(kind: SecretaryDocKind): string {
  switch (kind) {
    case "surat-izin":
      return "Surat Izin";
    case "berita-acara":
      return "Berita Acara";
    case "daftar-hadir":
      return "Daftar Hadir";
    case "surat-keluar":
      return "Surat Keluar";
  }
}

export function AdminSecretaryTab({
  settings,
  members,
  proker,
  onSettingsUpdated,
  onNotify,
}: {
  settings: SiteSettings;
  members: Member[];
  proker: ProgramKerja[];
  onSettingsUpdated: (nextSettings: SiteSettings) => void;
  onNotify: (msg: string, tone?: "ok" | "err") => void;
}) {
  const activeMembers = useMemo(
    () => members.filter((m) => !m.isVacant && m.name.trim()),
    [members]
  );

  const defaultSecretaryMember = useMemo(
    () =>
      activeMembers.find((m) => /sekretaris/i.test(m.role)) ||
      activeMembers[2] ||
      activeMembers[0],
    [activeMembers]
  );

  const archive: SecretaryArchiveData = useMemo(
    () => ({
      nextLetterSeq: settings.secretary?.nextLetterSeq ?? 2,
      records: settings.secretary?.records ?? [],
    }),
    [settings.secretary]
  );

  const [tab, setTab] = useState<SecretaryDocKind>("surat-izin");
  const [driveConfigured, setDriveConfigured] = useState<boolean | null>(null);
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [drivePickerOpen, setDrivePickerOpen] = useState(false);
  const [busyMode, setBusyMode] = useState<string | null>(null);
  const [previewModal, setPreviewModal] = useState<{
    preview: PreviewDocumentState;
    defaultFolderKey: DriveFolderKey;
    incrementSeq?: boolean;
    recordDraft: Omit<SecretaryRecord, "id" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    };
    viewMode: "preview" | "edit";
    editSubMode: ManualEditSubMode;
    baselineEditable?: SecretaryEditableDraft;
    currentEditable?: SecretaryEditableDraft;
    wordDoc?: WordCanvasDocument;
    baselineWordDoc?: WordCanvasDocument;
    driveSource?: {
      fileId: string;
      folderId: string;
      folderPath: string;
      fileName: string;
    };
    wordSeedCounter: number;
    wordDirty: boolean;
    isDirty: boolean;
    isPreviewStale: boolean;
    fallbackExecute?: (
      format: "docx" | "pdf",
      delivery: DocxDeliveryInput
    ) => Promise<DocxDeliveryResult>;
  } | null>(null);
  const [driveTargetModal, setDriveTargetModal] = useState<{
    fileLabel: string;
    defaultFolderKey: DriveFolderKey;
    defaultFolderOverride?: DriveSaveTarget;
    onConfirm: (target: DriveSaveTarget) => void;
  } | null>(null);
  const [lastDriveSave, setLastDriveSave] = useState<{
    filename: string;
    webViewLink: string;
    folderPath: string;
  } | null>(null);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // --- Form 1: Surat Izin ---
  const [izinMemberId, setIzinMemberId] = useState(activeMembers[0]?.id ?? "");
  const [izinStartDate, setIzinStartDate] = useState(todayIso);
  const [izinEndDate, setIzinEndDate] = useState("");
  const [izinReason, setIzinReason] = useState("");
  const [izinLetterDate, setIzinLetterDate] = useState(todayIso);
  const [izinAttachments, setIzinAttachments] = useState<
    SecretaryAttachmentDraft[]
  >([]);

  const selectedIzinMember =
    activeMembers.find((m) => m.id === izinMemberId) ?? activeMembers[0];

  // --- Form 2: Berita Acara ---
  const [baProkerId, setBaProkerId] = useState("");
  const [baTitle, setBaTitle] = useState("");
  const [baDate, setBaDate] = useState(todayIso);
  const [baLocation, setBaLocation] = useState("Aula Desa Muncang");
  const [baTimeRange, setBaTimeRange] = useState("08.00 WIB s.d. selesai");
  const [baAudience, setBaAudience] = useState("Masyarakat Desa Muncang");
  const [baParticipants, setBaParticipants] = useState(25);
  const [baDescription, setBaDescription] = useState("");
  const [baPartnerRole, setBaPartnerRole] = useState("Kepala Desa Muncang");
  const [baPartnerName, setBaPartnerName] = useState("Drs. Heryanto");
  const [baPicMemberId, setBaPicMemberId] = useState(
    activeMembers[0]?.id ?? ""
  );
  const [baPublishPublic, setBaPublishPublic] = useState(true);
  const [baAttachments, setBaAttachments] = useState<
    SecretaryAttachmentDraft[]
  >([]);

  const selectedBaPic =
    activeMembers.find((m) => m.id === baPicMemberId) ?? activeMembers[0];

  // --- Form 3: Daftar Hadir ---
  const [dhProkerId, setDhProkerId] = useState("");
  const [dhTitle, setDhTitle] = useState("");
  const [dhDate, setDhDate] = useState(todayIso);
  const [dhLocation, setDhLocation] = useState("Aula Desa Muncang");
  const [dhTimeRange, setDhTimeRange] = useState("08.00 WIB s.d. selesai");
  const [dhSessionNum, setDhSessionNum] = useState("1");
  const [dhRowCount, setDhRowCount] = useState(24);
  const [dhPicMemberId, setDhPicMemberId] = useState(
    activeMembers[0]?.id ?? ""
  );
  const [dhAttachments, setDhAttachments] = useState<
    SecretaryAttachmentDraft[]
  >([]);

  const selectedDhPic =
    activeMembers.find((m) => m.id === dhPicMemberId) ?? activeMembers[0];

  // --- Form 4: Surat Keluar ---
  const [skLetterDate, setSkLetterDate] = useState(todayIso);
  const [skSeqInput, setSkSeqInput] = useState(archive.nextLetterSeq);
  const [skCustomRef, setSkCustomRef] = useState("");
  const [skAttachment, setSkAttachment] = useState("-");
  const [skAttachments, setSkAttachments] = useState<
    SecretaryAttachmentDraft[]
  >([]);
  const [skKindPreset, setSkKindPreset] = useState<
    "Undangan" | "Permohonan" | "Pemberitahuan"
  >("Undangan");
  const [skSubject, setSkSubject] = useState("Surat Undangan Kegiatan");
  const [skRecipient, setSkRecipient] = useState("Kepala Desa Muncang");
  const [skRecipientPlace, setSkRecipientPlace] = useState("Di Tempat");
  const [skOpeningBody, setSkOpeningBody] = useState(
    "Dengan hormat,\nSehubungan dengan akan dilaksanakannya kegiatan Kuliah Kerja Nyata (KKN) **Kelompok 111 Universitas Siliwangi** Tahun 2026 di Desa Muncang, Kecamatan Sodonghilir, Kabupaten Tasikmalaya, kami bermaksud mengundang Bapak/Ibu untuk dapat hadir pada:"
  );
  const [skEventDate, setSkEventDate] = useState(todayIso);
  const [skEventTime, setSkEventTime] = useState("09.00 WIB s.d. selesai");
  const [skEventPlace, setSkEventPlace] = useState("Aula Balai Desa Muncang");
  const [skEventAgenda, setSkEventAgenda] = useState("");
  const [skClosingBody, setSkClosingBody] = useState(
    "Demikian surat undangan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih."
  );
  const [skPicMemberId, setSkPicMemberId] = useState(
    activeMembers[0]?.id ?? ""
  );
  const selectedSkPic =
    activeMembers.find((m) => m.id === skPicMemberId) ?? activeMembers[0];

  const [skSecretaryName, setSkSecretaryName] = useState(
    defaultSecretaryMember?.name || "Fathir Rizki Fadillah"
  );
  const [skSecretaryNpm, setSkSecretaryNpm] = useState(
    defaultSecretaryMember?.npm || "247007111129"
  );

  useEffect(() => {
    setSkSeqInput(archive.nextLetterSeq);
  }, [archive.nextLetterSeq]);

  useEffect(() => {
    fetch("/api/admin/drive/save", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: { configured?: boolean }) => {
        setDriveConfigured(Boolean(json.configured));
      })
      .catch(() => setDriveConfigured(false));
  }, []);

  const computedRefNumber = useMemo(() => {
    if (skCustomRef.trim()) return skCustomRef.trim();
    const seqStr = String(Math.max(1, skSeqInput)).padStart(3, "0");
    const year = skLetterDate.slice(0, 4) || settings.year || "2026";
    return `${seqStr}/KKN111-UNSIL/${toRomanMonth(skLetterDate)}/${year}`;
  }, [skCustomRef, skSeqInput, skLetterDate, settings.year]);

  function applySuratPreset(
    preset: "Undangan" | "Permohonan" | "Pemberitahuan"
  ) {
    setSkKindPreset(preset);
    if (preset === "Undangan") {
      setSkSubject("Surat Undangan Kegiatan");
      setSkOpeningBody(
        "Dengan hormat,\nSehubungan dengan akan dilaksanakannya kegiatan Kuliah Kerja Nyata (KKN) **Kelompok 111 Universitas Siliwangi** Tahun 2026 di Desa Muncang, Kecamatan Sodonghilir, Kabupaten Tasikmalaya, kami bermaksud mengundang Bapak/Ibu untuk dapat hadir pada:"
      );
      setSkClosingBody(
        "Demikian surat undangan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih."
      );
    } else if (preset === "Permohonan") {
      setSkSubject("Surat Permohonan Izin / Dukungan Kegiatan");
      setSkOpeningBody(
        "Dengan hormat,\nSehubungan dengan pelaksanaan program kerja Kuliah Kerja Nyata (KKN) **Kelompok 111 Universitas Siliwangi** Tahun 2026 di Desa Muncang, kami mengajukan permohonan izin penggunaan tempat serta dukungan pelaksanaan kegiatan yang insyaallah dilaksanakan pada:"
      );
      setSkClosingBody(
        "Demikian surat permohonan ini kami sampaikan. Atas perhatian, izin, dan dukungan Bapak/Ibu, kami ucapkan terima kasih."
      );
    } else {
      setSkSubject("Surat Pemberitahuan Kegiatan");
      setSkOpeningBody(
        "Dengan hormat,\nBersama surat ini kami sampaikan pemberitahuan pelaksanaan kegiatan Kuliah Kerja Nyata (KKN) **Kelompok 111 Universitas Siliwangi** di Desa Muncang, Kecamatan Sodonghilir, yang akan dilaksanakan pada:"
      );
      setSkClosingBody(
        "Demikian surat pemberitahuan ini kami sampaikan agar dapat dimaklumi. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih."
      );
    }
  }

  function prefillBaFromProker(prokerId: string) {
    setBaProkerId(prokerId);
    const pk = proker.find((p) => p.id === prokerId);
    if (!pk) return;
    setBaTitle(pk.title);
    const loc = parseLocation(pk.targetLocation).label;
    if (loc) setBaLocation(loc);
    if (pk.targetAudience) setBaAudience(pk.targetAudience);
    if (pk.summary) setBaDescription(pk.summary);
    const matchedPic = activeMembers.find(
      (m) =>
        m.name.toLowerCase() === (pk.pic || pk.division || "").toLowerCase()
    );
    if (matchedPic) setBaPicMemberId(matchedPic.id);
  }

  function prefillDhFromProker(prokerId: string) {
    setDhProkerId(prokerId);
    const pk = proker.find((p) => p.id === prokerId);
    if (!pk) return;
    setDhTitle(pk.title);
    const loc = parseLocation(pk.targetLocation).label;
    if (loc) setDhLocation(loc);
    const matchedPic = activeMembers.find(
      (m) =>
        m.name.toLowerCase() === (pk.pic || pk.division || "").toLowerCase()
    );
    if (matchedPic) setDhPicMemberId(matchedPic.id);
  }

  async function saveSecretaryLog(
    record: Omit<SecretaryRecord, "id" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    },
    incrementSeq = false
  ) {
    const res = await fetch("/api/admin/secretary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ record, incrementLetterSeq: incrementSeq }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      data?: SecretaryArchiveData;
    };
    if (res.ok && json.data) {
      onSettingsUpdated({ ...settings, secretary: json.data });
    }
  }

  function executeEditableDraft(
    editable: SecretaryEditableDraft,
    format: "docx" | "pdf",
    delivery: DocxDeliveryInput
  ): Promise<DocxDeliveryResult> {
    switch (editable.kind) {
      case "surat-izin":
        return format === "pdf"
          ? exportSuratIzinPdf(settings, editable.draft, delivery)
          : exportSuratIzinDocx(settings, editable.draft, delivery);
      case "berita-acara":
        return format === "pdf"
          ? exportBeritaAcaraPdf(settings, editable.draft, delivery)
          : exportBeritaAcaraDocx(settings, editable.draft, delivery);
      case "daftar-hadir":
        return format === "pdf"
          ? exportDaftarHadirPdf(settings, editable.draft, delivery)
          : exportDaftarHadirDocx(settings, editable.draft, delivery);
      case "surat-keluar":
        return format === "pdf"
          ? exportSuratKeluarPdf(settings, editable.draft, delivery)
          : exportSuratKeluarDocx(settings, editable.draft, delivery);
    }
  }

  function recordDraftFromEditable(
    editable: SecretaryEditableDraft,
    base: Omit<SecretaryRecord, "id" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    }
  ): Omit<SecretaryRecord, "id" | "createdAt"> & {
    id?: string;
    createdAt?: string;
  } {
    const draftSnapshot = sanitizeDraftSnapshot(editable);
    switch (editable.kind) {
      case "surat-izin":
        return {
          ...base,
          title: `Surat Izin — ${editable.draft.memberName.trim() || "Anggota"}`,
          targetSummary: editable.draft.bodyParagraphs.trim(),
          picName: editable.draft.memberName.trim() || base.picName,
          draftSnapshot,
        };
      case "berita-acara":
        return {
          ...base,
          title: editable.draft.title.trim() || base.title,
          location: editable.draft.location.trim(),
          timeRange: editable.draft.timeRange.trim(),
          description: editable.draft.descriptionBody.trim(),
          picName: editable.draft.rightName.trim() || base.picName,
          draftSnapshot,
        };
      case "daftar-hadir":
        return {
          ...base,
          title: `Daftar Hadir — ${editable.draft.title.trim() || "Kegiatan"}`,
          targetSummary: `${editable.draft.rows.length} baris · ${editable.draft.location}`,
          location: editable.draft.location.trim(),
          picName: editable.draft.rightName.trim() || base.picName,
          draftSnapshot,
        };
      case "surat-keluar":
        return {
          ...base,
          title: `${editable.draft.subject.trim() || "Surat"} — ${editable.draft.recipient.trim() || "-"}`,
          refNumber: editable.draft.refNumber.trim(),
          targetSummary: `Kepada ${editable.draft.recipient.trim() || "-"}`,
          picName: editable.draft.leftName.trim() || base.picName,
          draftSnapshot,
        };
    }
  }

  async function runDelivery(
    format: "docx" | "pdf",
    mode: DocxDeliveryMode,
    executor: () => Promise<DocxDeliveryResult>,
    recordDraft: Omit<SecretaryRecord, "id" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    },
    incrementSeq = false,
    previewCtx?: {
      title: string;
      defaultFolderKey: DriveFolderKey;
      fallbackExecute: (
        fmt: "docx" | "pdf",
        delivery: DocxDeliveryInput
      ) => Promise<DocxDeliveryResult>;
    },
    pickedTarget?: DriveSaveTarget
  ) {
    setBusyMode(`${format}-${mode}`);
    if (mode === "drive") setLastDriveSave(null);

    try {
      const result = await executor();
      if (mode === "preview") {
        if (result.previewBlob && previewCtx) {
          setPreviewModal({
            preview: {
              title: previewCtx.title,
              filename: result.filename,
              blob: result.previewBlob,
            },
            defaultFolderKey: previewCtx.defaultFolderKey,
            incrementSeq,
            recordDraft,
            viewMode: "preview",
            editSubMode: "word",
            wordSeedCounter: 0,
            wordDirty: false,
            isDirty: false,
            isPreviewStale: false,
            fallbackExecute: previewCtx.fallbackExecute,
          });
        }
        return;
      }

      await saveSecretaryLog(
        {
          ...recordDraft,
          ...(result.webViewLink ? { driveUrl: result.webViewLink } : {}),
          ...(result.fileId ? { driveFileId: result.fileId } : {}),
          ...(pickedTarget?.folderId
            ? { driveFolderId: pickedTarget.folderId }
            : {}),
        },
        incrementSeq
      );

      if (result.mode === "drive") {
        setDriveTargetModal(null);
        const targetPath =
          pickedTarget?.folderPath ||
          result.folderPath ||
          result.folderName ||
          "Google Drive";
        setLastDriveSave({
          filename: result.filename,
          webViewLink: result.webViewLink || "",
          folderPath: targetPath,
        });
        onNotify(`Tersimpan ke Google Drive (${targetPath}).`);
      } else {
        onNotify(`Dokumen ${result.filename} berhasil diunduh.`);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memproses dokumen.";
      if (msg.includes("Hubungkan Simpan ke Drive")) {
        setDriveTargetModal(null);
        setSetupModalOpen(true);
      }
      onNotify(msg, "err");
    } finally {
      setBusyMode(null);
    }
  }

  function dispatchFormDelivery(params: {
    format: "docx" | "pdf";
    mode: DocxDeliveryMode;
    previewTitle: string;
    defaultFolderKey: DriveFolderKey;
    exec: (
      fmt: "docx" | "pdf",
      delivery: DocxDeliveryInput
    ) => Promise<DocxDeliveryResult>;
    draft: Omit<SecretaryRecord, "id" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    };
    incrementSeq?: boolean;
  }) {
    if (params.mode === "drive") {
      setDriveTargetModal({
        fileLabel: `${params.previewTitle} (.${params.format})`,
        defaultFolderKey: params.defaultFolderKey,
        onConfirm: (target) => {
          void runDelivery(
            params.format,
            "drive",
            () =>
              params.exec(params.format, {
                mode: "drive",
                folderIdOverride: target.folderId,
              }),
            params.draft,
            Boolean(params.incrementSeq),
            undefined,
            target
          );
        },
      });
      return;
    }

    void runDelivery(
      params.format,
      params.mode,
      () => params.exec(params.format, params.mode),
      params.draft,
      Boolean(params.incrementSeq),
      {
        title: params.previewTitle,
        defaultFolderKey: params.defaultFolderKey,
        fallbackExecute: params.exec,
      }
    );
  }

  async function openEditableModal(params: {
    editable: SecretaryEditableDraft;
    previewTitle: string;
    defaultFolderKey: DriveFolderKey;
    recordDraft: Omit<SecretaryRecord, "id" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    };
    openAs: "preview" | "edit";
    incrementSeq?: boolean;
  }) {
    const clonedBaseline: SecretaryEditableDraft = structuredClone(
      params.editable
    );
    const clonedCurrent: SecretaryEditableDraft = structuredClone(
      params.editable
    );
    const initialWordDoc = draftToWordCanvasDocument(clonedCurrent);
    const enrichedRecord: Omit<SecretaryRecord, "id" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    } = {
      ...params.recordDraft,
      draftSnapshot: sanitizeDraftSnapshot(clonedCurrent),
    };

    if (params.openAs === "edit") {
      setPreviewModal({
        preview: {
          title: params.previewTitle,
          filename: `${params.editable.draft.filenameBase || "Dokumen"}.pdf`,
          blob: new Blob([]),
        },
        defaultFolderKey: params.defaultFolderKey,
        incrementSeq: params.incrementSeq,
        recordDraft: enrichedRecord,
        viewMode: "edit",
        editSubMode: "word",
        baselineEditable: clonedBaseline,
        currentEditable: clonedCurrent,
        wordDoc: initialWordDoc,
        wordSeedCounter: 1,
        wordDirty: false,
        isDirty: false,
        isPreviewStale: true,
      });
      return;
    }

    setBusyMode("pdf-preview");
    try {
      const result = await executeEditableDraft(clonedCurrent, "pdf", "preview");
      if (result.previewBlob) {
        setPreviewModal({
          preview: {
            title: params.previewTitle,
            filename: result.filename,
            blob: result.previewBlob,
          },
          defaultFolderKey: params.defaultFolderKey,
          incrementSeq: params.incrementSeq,
          recordDraft: enrichedRecord,
          viewMode: "preview",
          editSubMode: "word",
          baselineEditable: clonedBaseline,
          currentEditable: clonedCurrent,
          wordDoc: initialWordDoc,
          wordSeedCounter: 1,
          wordDirty: false,
          isDirty: false,
          isPreviewStale: false,
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal menyiapkan preview.";
      onNotify(msg, "err");
    } finally {
      setBusyMode(null);
    }
  }

  function openDrivePickedDocument(
    picked: PickedDriveDocument,
    existingRecord?: SecretaryRecord
  ) {
    setDrivePickerOpen(false);
    const clonedDoc = structuredClone(picked.wordDoc);
    const inferredKind: SecretaryDocKind =
      clonedDoc.folderKey === "surat-izin" ||
      clonedDoc.folderKey === "berita-acara" ||
      clonedDoc.folderKey === "daftar-hadir" ||
      clonedDoc.folderKey === "surat-keluar"
        ? clonedDoc.folderKey
        : existingRecord?.kind ?? "surat-keluar";

    setPreviewModal({
      preview: {
        title: `Edit Drive — ${picked.fileName}`,
        filename: `${clonedDoc.filenameBase}.pdf`,
        blob: new Blob([]),
      },
      defaultFolderKey: clonedDoc.folderKey,
      recordDraft: existingRecord
        ? { ...existingRecord }
        : {
            kind: inferredKind,
            title: picked.fileName.replace(/\.(docx|doc)$/i, ""),
            date: todayIso,
            targetSummary: `Diedit dari Drive (${picked.folderPath})`,
            driveUrl: picked.webViewLink,
            driveFileId: picked.fileId,
            driveFolderId: picked.folderId,
          },
      viewMode: "edit",
      editSubMode: "word",
      wordDoc: clonedDoc,
      baselineWordDoc: structuredClone(picked.wordDoc),
      driveSource: {
        fileId: picked.fileId,
        folderId: picked.folderId,
        folderPath: picked.folderPath,
        fileName: picked.fileName,
      },
      wordSeedCounter: 1,
      wordDirty: true,
      isDirty: false,
      isPreviewStale: true,
    });
  }

  async function handleReopenArchiveRecord(rec: SecretaryRecord) {
    if (rec.draftSnapshot && typeof rec.draftSnapshot === "object") {
      const snap = structuredClone(
        rec.draftSnapshot
      ) as unknown as SecretaryEditableDraft;
      if (snap && snap.kind && snap.draft) {
        setTab(snap.kind);
        await openEditableModal({
          editable: snap,
          previewTitle: `Edit Ulang — ${rec.title}`,
          defaultFolderKey: rec.kind,
          recordDraft: { ...rec },
          openAs: "edit",
        });
        return;
      }
    }

    if (rec.driveFileId) {
      setBusyMode(`reopen-${rec.id}`);
      try {
        const res = await fetch(
          `/api/admin/drive/file?fileId=${encodeURIComponent(rec.driveFileId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(j.error || "Gagal mengambil dokumen dari Drive.");
        }
        const buf = await res.arrayBuffer();
        const wordDoc = await parseDocxBufferToWordCanvas(buf, {
          filename: rec.title,
          folderKey: rec.kind,
        });
        openDrivePickedDocument(
          {
            fileId: rec.driveFileId,
            fileName: `${wordDoc.filenameBase}.docx`,
            mimeType:
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            isGoogleDoc: false,
            folderId: rec.driveFolderId || "",
            folderPath: rec.kind,
            webViewLink: rec.driveUrl || "",
            wordDoc,
          },
          rec
        );
      } catch (err) {
        onNotify(
          err instanceof Error
            ? err.message
            : "Gagal membuka dokumen dari Drive.",
          "err"
        );
      } finally {
        setBusyMode(null);
      }
      return;
    }

    onNotify(
      "Catatan arsip lama ini belum menyimpan data draft. Buat ulang lewat tab di atas atau klik 'Buka dari Drive'.",
      "err"
    );
  }

  async function refreshModalPdfPreview() {
    if (!previewModal) return;
    const snapshot = previewModal;
    setBusyMode("pdf-preview");
    try {
      const result =
        snapshot.wordDirty && snapshot.wordDoc
          ? await exportWordCanvasPdf(settings, snapshot.wordDoc, "preview")
          : snapshot.currentEditable
            ? await executeEditableDraft(
                snapshot.currentEditable,
                "pdf",
                "preview"
              )
            : null;
      if (result?.previewBlob) {
        setPreviewModal((prev) =>
          prev
            ? {
                ...prev,
                preview: {
                  ...prev.preview,
                  filename: result.filename,
                  blob: result.previewBlob!,
                },
                viewMode: "preview",
                isPreviewStale: false,
              }
            : null
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memperbarui preview.";
      onNotify(msg, "err");
    } finally {
      setBusyMode(null);
    }
  }

  function handleModalViewModeChange(nextMode: "preview" | "edit") {
    if (!previewModal) return;
    if (
      nextMode === "preview" &&
      (previewModal.currentEditable || previewModal.wordDoc) &&
      (previewModal.isPreviewStale || previewModal.preview.blob.size === 0)
    ) {
      void refreshModalPdfPreview();
      return;
    }
    setPreviewModal((prev) => (prev ? { ...prev, viewMode: nextMode } : null));
  }

  function handleModalExport(
    format: "docx" | "pdf",
    mode: "download" | "drive"
  ) {
    if (!previewModal) return;
    const activeModal = previewModal;
    const useWordCanvas = Boolean(activeModal.wordDirty && activeModal.wordDoc);
    const wordSnapshot = useWordCanvas
      ? structuredClone(activeModal.wordDoc!)
      : undefined;
    const editableSnapshot = activeModal.currentEditable
      ? structuredClone(activeModal.currentEditable)
      : undefined;
    const effectiveRecord = editableSnapshot
      ? recordDraftFromEditable(editableSnapshot, activeModal.recordDraft)
      : activeModal.recordDraft;

    const runFmt = (fmt: "docx" | "pdf", delivery: DocxDeliveryInput) => {
      if (wordSnapshot) {
        return fmt === "pdf"
          ? exportWordCanvasPdf(settings, wordSnapshot, delivery)
          : exportWordCanvasDocx(settings, wordSnapshot, delivery);
      }
      if (editableSnapshot) {
        return executeEditableDraft(editableSnapshot, fmt, delivery);
      }
      if (activeModal.fallbackExecute) {
        return activeModal.fallbackExecute(fmt, delivery);
      }
      return Promise.reject(new Error("Generator dokumen tidak tersedia."));
    };

    if (mode === "drive") {
      setDriveTargetModal({
        fileLabel: `${activeModal.preview.title} (.${format})`,
        defaultFolderKey: activeModal.defaultFolderKey,
        defaultFolderOverride: activeModal.driveSource?.folderId
          ? {
              folderId: activeModal.driveSource.folderId,
              folderLabel: activeModal.driveSource.fileName,
              folderPath: activeModal.driveSource.folderPath,
            }
          : undefined,
        onConfirm: (target) => {
          void runDelivery(
            format,
            "drive",
            () =>
              runFmt(format, {
                mode: "drive",
                folderIdOverride: target.folderId,
              }),
            effectiveRecord,
            Boolean(activeModal.incrementSeq),
            undefined,
            target
          );
        },
      });
      return;
    }

    void runDelivery(
      format,
      "download",
      () => runFmt(format, "download"),
      effectiveRecord,
      Boolean(activeModal.incrementSeq)
    );
  }

  async function handleTogglePublicBa(rec: SecretaryRecord) {
    try {
      const res = await fetch("/api/admin/secretary", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: rec.id,
          publicSummary: !rec.publicSummary,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: SecretaryArchiveData;
      };
      if (res.ok && json.data) {
        onSettingsUpdated({ ...settings, secretary: json.data });
        onNotify(
          !rec.publicSummary
            ? "Ringkasan Berita Acara ditayangkan di halaman Laporan."
            : "Ringkasan Berita Acara disembunyikan dari publik."
        );
      }
    } catch {
      onNotify("Gagal memperbarui visibilitas.", "err");
    }
  }

  async function handleDeleteRecord(rec: SecretaryRecord) {
    if (!confirm(`Hapus catatan "${rec.title}" dari riwayat?`)) return;
    try {
      const res = await fetch(
        `/api/admin/secretary?id=${encodeURIComponent(rec.id)}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as {
        ok?: boolean;
        data?: SecretaryArchiveData;
      };
      if (res.ok && json.data) {
        onSettingsUpdated({ ...settings, secretary: json.data });
        onNotify("Catatan riwayat dihapus.");
      }
    } catch {
      onNotify("Gagal menghapus catatan.", "err");
    }
  }

  function renderDeliveryButtons(
    previewTitle: string,
    onExecute: (
      format: "docx" | "pdf",
      mode: DocxDeliveryMode,
      previewTitle: string
    ) => void,
    onOpenEditManual?: () => void
  ) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
        <button
          type="button"
          disabled={busyMode !== null}
          onClick={() => onExecute("pdf", "preview", previewTitle)}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 text-xs font-semibold text-ink hover:border-maroon hover:text-maroon disabled:opacity-60 sm:text-sm"
        >
          <Eye size={17} weight="bold" />
          <span>
            {busyMode === "pdf-preview" ? "Menyiapkan..." : "Preview"}
          </span>
        </button>

        {onOpenEditManual ? (
          <button
            type="button"
            disabled={busyMode !== null}
            onClick={onOpenEditManual}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-line-strong bg-paper/70 px-3.5 text-xs font-semibold text-ink hover:border-maroon hover:text-maroon disabled:opacity-60 sm:text-sm"
          >
            <PencilSimple size={16} weight="bold" />
            <span>Edit Manual</span>
          </button>
        ) : null}

        <button
          type="button"
          disabled={busyMode !== null}
          onClick={() => onExecute("docx", "download", previewTitle)}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-maroon/30 bg-surface px-3.5 text-xs font-semibold text-maroon hover:bg-maroon-tint disabled:opacity-60 sm:text-sm"
        >
          <FileDoc size={17} weight="bold" />
          <span>
            {busyMode === "docx-download" ? "Menyiapkan..." : "Unduh .docx"}
          </span>
        </button>

        <button
          type="button"
          disabled={busyMode !== null}
          onClick={() => onExecute("pdf", "download", previewTitle)}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-maroon/30 bg-surface px-3.5 text-xs font-semibold text-maroon hover:bg-maroon-tint disabled:opacity-60 sm:text-sm"
        >
          <FilePdf size={17} weight="bold" />
          <span>
            {busyMode === "pdf-download" ? "Menyiapkan..." : "Unduh .pdf"}
          </span>
        </button>

        <button
          type="button"
          disabled={busyMode !== null}
          onClick={() => onExecute("docx", "drive", previewTitle)}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-sage/40 bg-sage-tint/65 px-3.5 text-xs font-semibold text-sage-deep hover:bg-sage-tint disabled:opacity-60 sm:text-sm"
        >
          <CloudArrowUp size={17} weight="bold" />
          <span>
            {busyMode === "docx-drive" ? "Mengirim..." : "Word ke Drive"}
          </span>
        </button>

        <button
          type="button"
          disabled={busyMode !== null}
          onClick={() => onExecute("pdf", "drive", previewTitle)}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-maroon px-4 text-xs font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60 sm:text-sm"
        >
          <CloudArrowUp size={17} weight="bold" />
          <span>
            {busyMode === "pdf-drive" ? "Mengirim..." : "PDF ke Drive"}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-line pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">
            Administrasi &amp; Persuratan Sekretaris
          </h2>
          <p className="text-sm text-ink-muted">
            Otomatisasi dokumen berkop surat resmi KKN 111 (Times New Roman 12pt)
            dengan unduh langsung maupun simpan ke Google Drive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDrivePickerOpen(true)}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-line-strong bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:border-maroon hover:text-maroon"
          >
            <FolderOpen size={16} weight="duotone" className="text-maroon" />
            <span>Buka &amp; Edit dari Drive</span>
          </button>

          <button
            type="button"
            onClick={() => setSetupModalOpen(true)}
            className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
              driveConfigured
                ? "border-sage/35 bg-sage-tint/70 text-sage-deep hover:bg-sage-tint"
                : "border-maroon/30 bg-surface text-maroon hover:bg-maroon-tint"
            }`}
          >
            {driveConfigured ? (
              <CheckCircle size={16} weight="fill" />
            ) : (
              <GearSix size={16} weight="bold" />
            )}
            <span>
              {driveConfigured
                ? "Simpan ke Drive: Terhubung"
                : "Hubungkan Simpan ke Drive"}
            </span>
          </button>
        </div>
      </div>

      {lastDriveSave ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sage/30 bg-sage-tint/65 px-4 py-3 text-xs text-sage-deep">
          <span>
            Tersimpan: <strong>{lastDriveSave.filename}</strong> di{" "}
            {lastDriveSave.folderPath}
          </span>
          {lastDriveSave.webViewLink ? (
            <a
              href={lastDriveSave.webViewLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              <GoogleDriveLogo size={14} weight="bold" />
              <span>Buka di Drive</span>
              <ArrowSquareOut size={13} />
            </a>
          ) : null}
        </div>
      ) : null}

      {/* Mode Switcher */}
      <div className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
        {DOC_TABS.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`shrink-0 cursor-pointer rounded-xl border px-4 py-2 text-left transition-colors ${
                active
                  ? "border-maroon bg-maroon text-paper"
                  : "border-line bg-surface text-ink hover:border-line-strong"
              }`}
            >
              <span className="block text-xs font-bold">{item.label}</span>
              <span
                className={`block text-[10px] ${
                  active ? "text-paper/80" : "text-ink-muted"
                }`}
              >
                {item.folderHint}
              </span>
            </button>
          );
        })}
      </div>

      {/* FORM 1: SURAT IZIN */}
      {tab === "surat-izin" ? (
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="border-b border-line pb-3">
            <h3 className="text-base font-bold text-ink">
              Surat Izin Meninggalkan Lokasi KKN
            </h3>
            <p className="text-xs text-ink-muted">
              Nama &amp; NPM anggota otomatis terisi; tidak ditampilkan di web
              publik demi privasi anggota.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Nama Mahasiswa
              </label>
              <select
                value={selectedIzinMember?.id ?? ""}
                onChange={(e) => setIzinMemberId(e.target.value)}
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                {activeMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.npm})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tanggal Pembuatan Surat (Tasikmalaya, ...)
              </label>
              <input
                type="date"
                value={izinLetterDate}
                onChange={(e) => setIzinLetterDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tanggal Mulai Izin
              </label>
              <input
                type="date"
                value={izinStartDate}
                onChange={(e) => setIzinStartDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Sampai Tanggal (opsional — jika lebih dari 1 hari)
              </label>
              <input
                type="date"
                value={izinEndDate}
                onChange={(e) => setIzinEndDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <RichTextareaField
              label="Keperluan Izin"
              rows={3}
              value={izinReason}
              onChange={setIzinReason}
              placeholder="Contoh: mengikuti **Ujian Akhir Semester** Mata Kuliah Praktikum PLC"
              className="md:col-span-2"
            />
          </div>

          <SecretaryAttachmentEditor
            attachments={izinAttachments}
            onChange={setIzinAttachments}
            driveFolderUrl={settings.driveFolderUrl}
            onNotifyError={(m) => onNotify(m, "err")}
          />

          {(() => {
            const pTitle = `Preview Surat Izin — ${selectedIzinMember?.name ?? "Anggota"}`;
            const makePayloadAndRecord = () => {
              if (!izinReason.trim()) {
                onNotify("Isi keperluan izin terlebih dahulu.", "err");
                return null;
              }
              const payload = {
                memberName: selectedIzinMember?.name ?? "",
                memberNpm: selectedIzinMember?.npm ?? "",
                startDate: izinStartDate,
                endDate: izinEndDate,
                reason: izinReason,
                letterDate: izinLetterDate,
                attachments: izinAttachments,
              };
              const editableDraft = buildSuratIzinDraft(settings, payload);
              const draft: Omit<SecretaryRecord, "id" | "createdAt"> = {
                kind: "surat-izin",
                title: `Surat Izin — ${selectedIzinMember?.name ?? "Anggota"}`,
                date: izinStartDate,
                targetSummary: izinReason.trim(),
                picName: selectedIzinMember?.name,
                draftSnapshot: sanitizeDraftSnapshot({
                  kind: "surat-izin",
                  draft: editableDraft,
                }),
              };
              return { payload, editableDraft, draft };
            };

            const openIzinModal = (openAs: "preview" | "edit") => {
              const built = makePayloadAndRecord();
              if (!built) return;
              void openEditableModal({
                editable: {
                  kind: "surat-izin",
                  draft: built.editableDraft,
                },
                previewTitle: pTitle,
                defaultFolderKey: "surat-izin",
                recordDraft: built.draft,
                openAs,
              });
            };

            return renderDeliveryButtons(
              pTitle,
              (format, mode, titleText) => {
                if (mode === "preview") {
                  openIzinModal("preview");
                  return;
                }
                const built = makePayloadAndRecord();
                if (!built) return;
                const exec = (
                  fmt: "docx" | "pdf",
                  delivery: DocxDeliveryInput
                ) =>
                  fmt === "pdf"
                    ? exportSuratIzinPdf(settings, built.payload, delivery)
                    : exportSuratIzinDocx(settings, built.payload, delivery);
                dispatchFormDelivery({
                  format,
                  mode,
                  previewTitle: titleText,
                  defaultFolderKey: "surat-izin",
                  exec,
                  draft: built.draft,
                });
              },
              () => openIzinModal("edit")
            );
          })()}
        </div>
      ) : null}

      {/* FORM 2: BERITA ACARA */}
      {tab === "berita-acara" ? (
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex flex-col gap-2 border-b border-line pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-ink">
                Berita Acara Kegiatan
              </h3>
              <p className="text-xs text-ink-muted">
                Sesuai template resmi KKN 111 + Kop Surat otomatis.
              </p>
            </div>
            {proker.length > 0 ? (
              <select
                aria-label="Isi cepat dari Program Kerja"
                value={baProkerId}
                onChange={(e) => prefillBaFromProker(e.target.value)}
                className="h-9 rounded-xl border border-line bg-paper px-3 text-xs text-ink"
              >
                <option value="">Isi cepat dari Proker...</option>
                {proker.map((pk) => (
                  <option key={pk.id} value={pk.id}>
                    {pk.title}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Nama Kegiatan
              </label>
              <input
                type="text"
                value={baTitle}
                onChange={(e) => setBaTitle(e.target.value)}
                placeholder="Contoh: Penilaian Status Gizi Posyandu"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tanggal Pelaksanaan
              </label>
              <input
                type="date"
                value={baDate}
                onChange={(e) => setBaDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Waktu
              </label>
              <input
                type="text"
                value={baTimeRange}
                onChange={(e) => setBaTimeRange(e.target.value)}
                placeholder="Contoh: 08.00 WIB s.d. selesai"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Lokasi Kegiatan
              </label>
              <input
                type="text"
                value={baLocation}
                onChange={(e) => setBaLocation(e.target.value)}
                placeholder="Contoh: Posyandu Dusun Muncang"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Jumlah Peserta (orang)
              </label>
              <input
                type="number"
                min={1}
                value={baParticipants}
                onChange={(e) =>
                  setBaParticipants(Math.max(1, Number(e.target.value) || 1))
                }
                className="font-mono-num h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Sasaran Kegiatan
              </label>
              <input
                type="text"
                value={baAudience}
                onChange={(e) => setBaAudience(e.target.value)}
                placeholder="Contoh: Kader Posyandu, Bidan Desa, Ibu Balita, dan Ibu Hamil"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <RichTextareaField
              label="Deskripsi Kegiatan"
              rows={4}
              value={baDescription}
              onChange={setBaDescription}
              placeholder="Pada hari Sabtu tanggal ... telah dilaksanakan kegiatan **Nama Kegiatan**. Paragraf awal otomatis menjorok ke dalam (atau tekan Tab)."
              className="md:col-span-2"
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Jabatan Pihak Mengetahui (Kiri)
              </label>
              <input
                type="text"
                value={baPartnerRole}
                onChange={(e) => setBaPartnerRole(e.target.value)}
                placeholder="Contoh: Kepala Desa Muncang / Ketua Posyandu"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Nama Pihak Mengetahui (kosongkan jika diisi tangan)
              </label>
              <input
                type="text"
                value={baPartnerName}
                onChange={(e) => setBaPartnerName(e.target.value)}
                placeholder="Contoh: Drs. Heryanto"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Penanggung Jawab Kegiatan (Kanan)
              </label>
              <select
                value={selectedBaPic?.id ?? ""}
                onChange={(e) => setBaPicMemberId(e.target.value)}
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                {activeMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (NPM. {m.npm})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-paper/55 px-3.5 py-2.5 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={baPublishPublic}
                  onChange={(e) => setBaPublishPublic(e.target.checked)}
                  className="h-4 w-4 accent-maroon"
                />
                <span>
                  Tayangkan ringkasan non-sensitif Berita Acara ini pada halaman{" "}
                  <strong>Laporan</strong> publik (nama acara, tanggal, lokasi,
                  jumlah peserta).
                </span>
              </label>
            </div>
          </div>

          <SecretaryAttachmentEditor
            attachments={baAttachments}
            onChange={setBaAttachments}
            driveFolderUrl={settings.driveFolderUrl}
            onNotifyError={(m) => onNotify(m, "err")}
          />

          {(() => {
            const pTitle = `Preview Berita Acara — ${baTitle.trim() || "Kegiatan"}`;
            const makePayloadAndRecord = () => {
              if (!baTitle.trim()) {
                onNotify("Isi nama kegiatan terlebih dahulu.", "err");
                return null;
              }
              const payload = {
                title: baTitle,
                date: baDate,
                location: baLocation,
                timeRange: baTimeRange,
                targetAudience: baAudience,
                participantCount: baParticipants,
                description: baDescription,
                partnerRole: baPartnerRole,
                partnerName: baPartnerName,
                picName: selectedBaPic?.name ?? "",
                picNpm: selectedBaPic?.npm ?? "",
                attachments: baAttachments,
              };
              const editableDraft = buildBeritaAcaraDraft(settings, payload);
              const draft: Omit<SecretaryRecord, "id" | "createdAt"> = {
                kind: "berita-acara",
                title: baTitle.trim(),
                date: baDate,
                targetSummary: `${baParticipants} peserta · ${baAudience}`,
                location: baLocation,
                timeRange: baTimeRange,
                participantCount: baParticipants,
                description: baDescription.trim(),
                picName: selectedBaPic?.name,
                publicSummary: baPublishPublic,
                draftSnapshot: sanitizeDraftSnapshot({
                  kind: "berita-acara",
                  draft: editableDraft,
                }),
              };
              return { payload, editableDraft, draft };
            };

            const openBaModal = (openAs: "preview" | "edit") => {
              const built = makePayloadAndRecord();
              if (!built) return;
              void openEditableModal({
                editable: {
                  kind: "berita-acara",
                  draft: built.editableDraft,
                },
                previewTitle: pTitle,
                defaultFolderKey: "berita-acara",
                recordDraft: built.draft,
                openAs,
              });
            };

            return renderDeliveryButtons(
              pTitle,
              (format, mode, titleText) => {
                if (mode === "preview") {
                  openBaModal("preview");
                  return;
                }
                const built = makePayloadAndRecord();
                if (!built) return;
                const exec = (
                  fmt: "docx" | "pdf",
                  delivery: DocxDeliveryInput
                ) =>
                  fmt === "pdf"
                    ? exportBeritaAcaraPdf(settings, built.payload, delivery)
                    : exportBeritaAcaraDocx(settings, built.payload, delivery);
                dispatchFormDelivery({
                  format,
                  mode,
                  previewTitle: titleText,
                  defaultFolderKey: "berita-acara",
                  exec,
                  draft: built.draft,
                });
              },
              () => openBaModal("edit")
            );
          })()}
        </div>
      ) : null}

      {/* FORM 3: DAFTAR HADIR */}
      {tab === "daftar-hadir" ? (
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex flex-col gap-2 border-b border-line pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-ink">
                Daftar Hadir Kegiatan (Siap Cetak)
              </h3>
              <p className="text-xs text-ink-muted">
                Kolom tanda tangan otomatis berbentuk zig-zag 2 kolom resmi
                lengkap dengan blok TTD Kordes, PJ, &amp; DPL.
              </p>
            </div>
            {proker.length > 0 ? (
              <select
                aria-label="Isi cepat dari Program Kerja"
                value={dhProkerId}
                onChange={(e) => prefillDhFromProker(e.target.value)}
                className="h-9 rounded-xl border border-line bg-paper px-3 text-xs text-ink"
              >
                <option value="">Isi cepat dari Proker...</option>
                {proker.map((pk) => (
                  <option key={pk.id} value={pk.id}>
                    {pk.title}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Nama Kegiatan
              </label>
              <input
                type="text"
                value={dhTitle}
                onChange={(e) => setDhTitle(e.target.value)}
                placeholder="Contoh: Edukasi Pemanfaatan AI bagi Kader Posyandu"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Hari / Tanggal
              </label>
              <input
                type="date"
                value={dhDate}
                onChange={(e) => setDhDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Waktu
              </label>
              <input
                type="text"
                value={dhTimeRange}
                onChange={(e) => setDhTimeRange(e.target.value)}
                placeholder="08.00 WIB s.d. selesai"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tempat Kegiatan
              </label>
              <input
                type="text"
                value={dhLocation}
                onChange={(e) => setDhLocation(e.target.value)}
                placeholder="Aula Balai Desa Muncang"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Kegiatan Ke-
              </label>
              <input
                type="text"
                value={dhSessionNum}
                onChange={(e) => setDhSessionNum(e.target.value)}
                placeholder="Contoh: 1"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Jumlah Baris Kosong Peserta (Custom)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={2}
                  max={120}
                  value={dhRowCount || ""}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setDhRowCount(
                      Number.isFinite(parsed)
                        ? Math.max(0, Math.min(120, Math.round(parsed)))
                        : 24
                    );
                  }}
                  placeholder="Misal: 24"
                  className="h-10 w-24 rounded-xl border border-line bg-surface px-3 text-sm font-medium"
                />
                <div className="flex flex-wrap gap-1">
                  {[16, 20, 24, 30, 50].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setDhRowCount(n)}
                      className={`h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                        dhRowCount === n
                          ? "border-maroon bg-maroon-tint text-maroon"
                          : "border-line bg-paper text-ink-muted hover:text-ink"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Penanggung Jawab Kegiatan
              </label>
              <select
                value={selectedDhPic?.id ?? ""}
                onChange={(e) => setDhPicMemberId(e.target.value)}
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                {activeMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (NPM. {m.npm})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <SecretaryAttachmentEditor
            attachments={dhAttachments}
            onChange={setDhAttachments}
            driveFolderUrl={settings.driveFolderUrl}
            onNotifyError={(m) => onNotify(m, "err")}
          />

          {(() => {
            const pTitle = `Preview Daftar Hadir — ${dhTitle.trim() || "Kegiatan"}`;
            const makePayloadAndRecord = () => {
              if (!dhTitle.trim()) {
                onNotify("Isi nama kegiatan terlebih dahulu.", "err");
                return null;
              }
              const normalizedRows = Math.max(
                2,
                Math.min(120, Math.round(Number(dhRowCount) || 24))
              );
              const payload = {
                title: dhTitle,
                date: dhDate,
                location: dhLocation,
                timeRange: dhTimeRange,
                sessionNumber: dhSessionNum,
                rowCount: normalizedRows,
                picName: selectedDhPic?.name ?? settings.kordesName,
                picNpm: selectedDhPic?.npm ?? settings.kordesNpm,
                attachments: dhAttachments,
              };
              const editableDraft = buildDaftarHadirDraft(settings, payload);
              const draft: Omit<SecretaryRecord, "id" | "createdAt"> = {
                kind: "daftar-hadir",
                title: `Daftar Hadir — ${dhTitle.trim()}`,
                date: dhDate,
                targetSummary: `${normalizedRows} baris · ${dhLocation}`,
                location: dhLocation,
                picName: selectedDhPic?.name,
                draftSnapshot: sanitizeDraftSnapshot({
                  kind: "daftar-hadir",
                  draft: editableDraft,
                }),
              };
              return { payload, editableDraft, draft };
            };

            const openDhModal = (openAs: "preview" | "edit") => {
              const built = makePayloadAndRecord();
              if (!built) return;
              void openEditableModal({
                editable: {
                  kind: "daftar-hadir",
                  draft: built.editableDraft,
                },
                previewTitle: pTitle,
                defaultFolderKey: "daftar-hadir",
                recordDraft: built.draft,
                openAs,
              });
            };

            return renderDeliveryButtons(
              pTitle,
              (format, mode, titleText) => {
                if (mode === "preview") {
                  openDhModal("preview");
                  return;
                }
                const built = makePayloadAndRecord();
                if (!built) return;
                const exec = (
                  fmt: "docx" | "pdf",
                  delivery: DocxDeliveryInput
                ) =>
                  fmt === "pdf"
                    ? exportDaftarHadirPdf(settings, built.payload, delivery)
                    : exportDaftarHadirDocx(settings, built.payload, delivery);
                dispatchFormDelivery({
                  format,
                  mode,
                  previewTitle: titleText,
                  defaultFolderKey: "daftar-hadir",
                  exec,
                  draft: built.draft,
                });
              },
              () => openDhModal("edit")
            );
          })()}
        </div>
      ) : null}

      {/* FORM 4: SURAT KELUAR */}
      {tab === "surat-keluar" ? (
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex flex-col gap-2 border-b border-line pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-ink">
                Surat Keluar &amp; Penomoran Otomatis
              </h3>
              <p className="text-xs text-ink-muted">
                Nomor surat otomatis berurutan agar tidak ada nomor ganda
                (mulai dari{" "}
                <span className="font-mono-num">
                  {String(archive.nextLetterSeq).padStart(3, "0")}
                </span>
                ).
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["Undangan", "Permohonan", "Pemberitahuan"] as const).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => applySuratPreset(p)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium ${
                      skKindPreset === p
                        ? "border-maroon bg-maroon-tint text-maroon"
                        : "border-line bg-paper text-ink-muted hover:text-ink"
                    }`}
                  >
                    Template {p}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Urutan Nomor Berikutnya
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={skSeqInput}
                  onChange={(e) =>
                    setSkSeqInput(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="font-mono-num h-10 w-24 rounded-xl border border-line px-3 text-sm"
                />
                <span className="font-mono-num truncate text-xs text-ink-muted">
                  {computedRefNumber}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Nomor Surat Manual (opsional)
              </label>
              <input
                type="text"
                value={skCustomRef}
                onChange={(e) => setSkCustomRef(e.target.value)}
                placeholder="Kosongkan untuk pakai nomor otomatis di samping"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tanggal Surat
              </label>
              <input
                type="date"
                value={skLetterDate}
                onChange={(e) => setSkLetterDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Lampiran
              </label>
              <input
                type="text"
                value={skAttachment}
                onChange={(e) => setSkAttachment(e.target.value)}
                placeholder="Contoh: - atau 1 Berkas"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Perihal
              </label>
              <input
                type="text"
                value={skSubject}
                onChange={(e) => setSkSubject(e.target.value)}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Kepada Yth.
              </label>
              <input
                type="text"
                value={skRecipient}
                onChange={(e) => setSkRecipient(e.target.value)}
                placeholder="Contoh: Kepala Desa Muncang / Kepala Posyandu"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tempat Tujuan Surat
              </label>
              <input
                type="text"
                value={skRecipientPlace}
                onChange={(e) => setSkRecipientPlace(e.target.value)}
                placeholder="Di Tempat"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <RichTextareaField
              label="Paragraf Pembuka"
              rows={3}
              value={skOpeningBody}
              onChange={setSkOpeningBody}
              className="md:col-span-2"
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Hari &amp; Tanggal Acara (kosongkan jika tidak perlu)
              </label>
              <input
                type="date"
                value={skEventDate}
                onChange={(e) => setSkEventDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Waktu Acara
              </label>
              <input
                type="text"
                value={skEventTime}
                onChange={(e) => setSkEventTime(e.target.value)}
                placeholder="09.00 WIB s.d. selesai"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tempat Acara
              </label>
              <input
                type="text"
                value={skEventPlace}
                onChange={(e) => setSkEventPlace(e.target.value)}
                placeholder="Aula Balai Desa Muncang"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Tema (opsional)
              </label>
              <input
                type="text"
                value={skEventAgenda}
                onChange={(e) => setSkEventAgenda(e.target.value)}
                placeholder="Contoh: Edukasi Bullying / Sosialisasi AI bagi Kader Posyandu"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <RichTextareaField
              label="Paragraf Penutup"
              rows={2}
              value={skClosingBody}
              onChange={setSkClosingBody}
              className="md:col-span-2"
            />

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Penanggung Jawab Kegiatan (Kiri)
              </label>
              <select
                value={selectedSkPic?.id ?? ""}
                onChange={(e) => setSkPicMemberId(e.target.value)}
                className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                {activeMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (NPM. {m.npm})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Nama Sekretaris (Kanan)
              </label>
              <input
                type="text"
                value={skSecretaryName}
                onChange={(e) => setSkSecretaryName(e.target.value)}
                className="h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                NPM Sekretaris
              </label>
              <input
                type="text"
                value={skSecretaryNpm}
                onChange={(e) => setSkSecretaryNpm(e.target.value)}
                className="font-mono-num h-10 w-full rounded-xl border border-line px-3 text-sm"
              />
            </div>

            <p className="text-xs text-ink-muted md:col-span-2">
              Bagian bawah tengah otomatis tercantum{" "}
              <strong className="text-ink">Mengetahui, Ketua Kelompok</strong> (
              {settings.kordesName} · NPM. {settings.kordesNpm}).
            </p>
          </div>

          <SecretaryAttachmentEditor
            attachments={skAttachments}
            onChange={(nextAtt) => {
              setSkAttachments(nextAtt);
              const cur = skAttachment.trim();
              if (!cur || cur === "-" || /^\d+\s+Berkas$/i.test(cur)) {
                setSkAttachment(
                  nextAtt.length > 0 ? `${nextAtt.length} Berkas` : "-"
                );
              }
            }}
            driveFolderUrl={settings.driveFolderUrl}
            onNotifyError={(m) => onNotify(m, "err")}
          />

          {(() => {
            const pTitle = `Preview Surat Keluar — ${skSubject}`;
            const payload = {
              refNumber: computedRefNumber,
              attachment: skAttachment,
              subject: skSubject,
              recipient: skRecipient,
              recipientPlace: skRecipientPlace,
              letterDate: skLetterDate,
              openingBody: skOpeningBody,
              eventDate: skEventDate,
              eventTime: skEventTime,
              eventPlace: skEventPlace,
              eventAgenda: skEventAgenda,
              closingBody: skClosingBody,
              picName: selectedSkPic?.name ?? "",
              picNpm: selectedSkPic?.npm ?? "",
              secretaryName: skSecretaryName,
              secretaryNpm: skSecretaryNpm,
              attachments: skAttachments,
            };
            const editableDraft = buildSuratKeluarDraft(settings, payload);
            const draft: Omit<SecretaryRecord, "id" | "createdAt"> = {
              kind: "surat-keluar",
              title: `${skSubject} — ${skRecipient}`,
              refNumber: computedRefNumber,
              date: skLetterDate,
              targetSummary: `Kepada ${skRecipient}`,
              picName: selectedSkPic?.name || skSecretaryName,
              draftSnapshot: sanitizeDraftSnapshot({
                kind: "surat-keluar",
                draft: editableDraft,
              }),
            };
            const autoInc = !skCustomRef.trim();

            const openKeluarModal = (openAs: "preview" | "edit") => {
              void openEditableModal({
                editable: {
                  kind: "surat-keluar",
                  draft: editableDraft,
                },
                previewTitle: pTitle,
                defaultFolderKey: "surat-keluar",
                recordDraft: draft,
                openAs,
                incrementSeq: autoInc,
              });
            };

            return renderDeliveryButtons(
              pTitle,
              (format, mode, titleText) => {
                if (mode === "preview") {
                  openKeluarModal("preview");
                  return;
                }
                const exec = (
                  fmt: "docx" | "pdf",
                  delivery: DocxDeliveryInput
                ) =>
                  fmt === "pdf"
                    ? exportSuratKeluarPdf(settings, payload, delivery)
                    : exportSuratKeluarDocx(settings, payload, delivery);
                dispatchFormDelivery({
                  format,
                  mode,
                  previewTitle: titleText,
                  defaultFolderKey: "surat-keluar",
                  exec,
                  draft,
                  incrementSeq: autoInc,
                });
              },
              () => openKeluarModal("edit")
            );
          })()}
        </div>
      ) : null}

      {/* Archive Log Register */}
      <div className="space-y-3 border-t border-line pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-bold text-ink">
            Buku Register &amp; Riwayat Dokumen ({archive.records.length})
          </h3>
          <span className="text-xs text-ink-muted">
            Tercatat otomatis setiap kali mengunduh atau menyimpan ke Drive.
          </span>
        </div>

        {archive.records.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-8 text-center text-sm text-ink-muted">
            Belum ada dokumen yang dibuat lewat portal ini.
          </div>
        ) : (
          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {archive.records.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span className="font-semibold text-maroon">
                      {kindLabel(rec.kind)}
                    </span>
                    {rec.refNumber ? (
                      <>
                        <span>/</span>
                        <span className="font-mono-num text-ink">
                          {rec.refNumber}
                        </span>
                      </>
                    ) : null}
                    <span>/</span>
                    <span>{rec.date}</span>
                    {rec.kind === "berita-acara" ? (
                      <span
                        className={
                          rec.publicSummary
                            ? "font-medium text-sage-deep"
                            : "text-ink-muted"
                        }
                      >
                        · {rec.publicSummary ? "Tayang di Laporan" : "Internal"}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 truncate font-semibold text-ink">
                    {rec.title}
                  </p>
                  {rec.targetSummary ? (
                    <p className="truncate text-xs text-ink-muted">
                      {rec.targetSummary}
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {rec.draftSnapshot || rec.driveFileId ? (
                    <button
                      type="button"
                      disabled={busyMode !== null}
                      onClick={() => void handleReopenArchiveRecord(rec)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-maroon/25 bg-paper px-2.5 text-xs font-semibold text-maroon hover:bg-maroon-tint disabled:opacity-55"
                    >
                      <PencilSimple size={14} weight="bold" />
                      <span>
                        {busyMode === `reopen-${rec.id}`
                          ? "Membuka..."
                          : "Edit Ulang"}
                      </span>
                    </button>
                  ) : null}

                  {rec.driveUrl ? (
                    <a
                      href={rec.driveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-sage/35 bg-sage-tint/60 px-2.5 text-xs font-medium text-sage-deep hover:bg-sage-tint"
                    >
                      <GoogleDriveLogo size={14} weight="bold" />
                      <span>Drive</span>
                      <ArrowSquareOut size={12} />
                    </a>
                  ) : null}

                  {rec.kind === "berita-acara" ? (
                    <button
                      type="button"
                      onClick={() => handleTogglePublicBa(rec)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium text-ink-muted hover:border-maroon hover:text-maroon"
                    >
                      {rec.publicSummary ? (
                        <EyeSlash size={14} />
                      ) : (
                        <Eye size={14} />
                      )}
                      <span>{rec.publicSummary ? "Sembunyikan" : "Publikkan"}</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => handleDeleteRecord(rec)}
                    aria-label="Hapus riwayat"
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

      <PdfPreviewModal
        preview={previewModal?.preview ?? null}
        onClose={() => setPreviewModal(null)}
        onDownloadDocx={
          previewModal ? () => handleModalExport("docx", "download") : undefined
        }
        onDownloadPdf={
          previewModal ? () => handleModalExport("pdf", "download") : undefined
        }
        onDriveDocx={
          previewModal ? () => handleModalExport("docx", "drive") : undefined
        }
        onDrivePdf={
          previewModal ? () => handleModalExport("pdf", "drive") : undefined
        }
        busyAction={busyMode}
        viewMode={previewModal?.viewMode ?? "preview"}
        onViewModeChange={handleModalViewModeChange}
        hasManualEdits={Boolean(previewModal?.isDirty)}
        isPreviewStale={Boolean(previewModal?.isPreviewStale)}
        editableContent={
          previewModal?.wordDoc ? (
            <SecretaryManualEditor
              settings={settings}
              editSubMode={previewModal.editSubMode}
              onEditSubModeChange={(nextSubMode) =>
                setPreviewModal((prev) =>
                  prev ? { ...prev, editSubMode: nextSubMode } : null
                )
              }
              value={previewModal.currentEditable ?? null}
              driveSourceLabel={
                previewModal.driveSource
                  ? `File Drive: ${previewModal.driveSource.fileName}`
                  : undefined
              }
              onChange={(nextEditable) =>
                setPreviewModal((prev) =>
                  prev
                    ? {
                        ...prev,
                        currentEditable: nextEditable,
                        wordDoc: draftToWordCanvasDocument(nextEditable),
                        wordSeedCounter: prev.wordSeedCounter + 1,
                        wordDirty: false,
                        isDirty: true,
                        isPreviewStale: true,
                      }
                    : null
                )
              }
              wordDoc={previewModal.wordDoc}
              wordSeedKey={`${previewModal.currentEditable?.kind ?? "drive"}-${previewModal.wordSeedCounter}`}
              wordDirty={previewModal.wordDirty}
              onWordBlocksChange={(blocks) =>
                setPreviewModal((prev) =>
                  prev && prev.wordDoc
                    ? {
                        ...prev,
                        wordDoc: { ...prev.wordDoc, blocks },
                        wordDirty: true,
                        isDirty: true,
                        isPreviewStale: true,
                      }
                    : prev
                )
              }
              onReset={() =>
                setPreviewModal((prev) => {
                  if (!prev) return prev;
                  if (prev.baselineEditable) {
                    const resetEditable = structuredClone(prev.baselineEditable);
                    return {
                      ...prev,
                      currentEditable: resetEditable,
                      wordDoc: draftToWordCanvasDocument(resetEditable),
                      wordSeedCounter: prev.wordSeedCounter + 1,
                      wordDirty: false,
                      isDirty: false,
                      isPreviewStale: true,
                    };
                  }
                  if (prev.baselineWordDoc) {
                    return {
                      ...prev,
                      wordDoc: structuredClone(prev.baselineWordDoc),
                      wordSeedCounter: prev.wordSeedCounter + 1,
                      wordDirty: true,
                      isDirty: false,
                      isPreviewStale: true,
                    };
                  }
                  return prev;
                })
              }
              onApplyPreview={() => void refreshModalPdfPreview()}
              onNotifyError={(m) => onNotify(m, "err")}
              isDirty={previewModal.isDirty}
              busy={busyMode !== null}
            />
          ) : undefined
        }
      />

      <DriveDocPickerModal
        open={drivePickerOpen}
        onClose={() => setDrivePickerOpen(false)}
        onSelectDoc={(picked) => openDrivePickedDocument(picked)}
      />

      <DriveSaveTargetModal
        open={driveTargetModal !== null}
        fileLabel={driveTargetModal?.fileLabel ?? ""}
        defaultFolderKey={driveTargetModal?.defaultFolderKey ?? "surat-izin"}
        defaultFolderOverride={driveTargetModal?.defaultFolderOverride}
        onClose={() => !busyMode && setDriveTargetModal(null)}
        onConfirm={(target) => driveTargetModal?.onConfirm(target)}
        busy={busyMode === "docx-drive" || busyMode === "pdf-drive"}
      />

      <DriveSetupModal
        open={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
      />
    </div>
  );
}
