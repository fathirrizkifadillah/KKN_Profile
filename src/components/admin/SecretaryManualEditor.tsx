"use client";

import type { ReactNode } from "react";
import {
  ArrowCounterClockwise,
  Eye,
  FileDoc,
  PencilSimple,
} from "@phosphor-icons/react";
import { RichTextareaField } from "@/components/admin/RichTextareaField";
import { SecretaryAttachmentEditor } from "@/components/admin/SecretaryAttachmentEditor";
import { SecretaryWordCanvas } from "@/components/admin/SecretaryWordCanvas";
import type {
  BeritaAcaraDraft,
  DaftarHadirDraft,
  SecretaryEditableDraft,
  SuratIzinDraft,
  SuratKeluarDraft,
} from "@/lib/secretary-drafts";
import {
  wordBlocksToHtml,
  type WordCanvasDocument,
  type WordDocBlock,
} from "@/lib/word-canvas-doc";
import type { SiteSettings } from "@/types/kkn";

export type ManualEditSubMode = "word" | "form";

function EditorCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <h4 className="border-b border-line pb-2 text-xs font-bold tracking-wide text-maroon uppercase">
        {title}
      </h4>
      {children}
    </section>
  );
}

function TextInputRow({
  label,
  value,
  onChange,
  placeholder,
  mono,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={`space-y-1 ${className}`}>
      <label className="block text-[11px] font-semibold text-ink-muted">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`h-9 w-full rounded-xl border border-line bg-paper/40 px-3 text-sm text-ink focus:border-maroon focus:bg-surface focus:outline-none ${
          mono ? "font-mono-num" : ""
        }`}
      />
    </div>
  );
}

function SuratIzinFields({
  draft,
  onUpdate,
}: {
  draft: SuratIzinDraft;
  onUpdate: (patch: Partial<SuratIzinDraft>) => void;
}) {
  return (
    <div className="space-y-4">
      <EditorCard title="Judul, Pembuka & Data Mahasiswa">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <TextInputRow
            label="Judul Dokumen"
            value={draft.heading}
            onChange={(v) => onUpdate({ heading: v })}
            className="md:col-span-2"
          />
          <TextInputRow
            label="Kalimat Pembuka"
            value={draft.introParagraph}
            onChange={(v) => onUpdate({ introParagraph: v })}
            className="md:col-span-2"
          />
          <TextInputRow
            label="Frasa Pengantar Data"
            value={draft.detailIntroLine}
            onChange={(v) => onUpdate({ detailIntroLine: v })}
            className="md:col-span-2"
          />
          <TextInputRow
            label="Label Nama"
            value={draft.memberLabel}
            onChange={(v) => onUpdate({ memberLabel: v })}
          />
          <TextInputRow
            label="Nama Mahasiswa"
            value={draft.memberName}
            onChange={(v) => onUpdate({ memberName: v })}
          />
          <TextInputRow
            label="Label NPM"
            value={draft.npmLabel}
            onChange={(v) => onUpdate({ npmLabel: v })}
          />
          <TextInputRow
            label="NPM Mahasiswa"
            value={draft.memberNpm}
            onChange={(v) => onUpdate({ memberNpm: v })}
            mono
          />
        </div>
      </EditorCard>

      <EditorCard title="Isi Pernyataan Izin">
        <RichTextareaField
          label="Paragraf Keterangan Izin (bisa ubah tanggal/format kalimat bebas)"
          rows={4}
          value={draft.bodyParagraphs}
          onChange={(v) => onUpdate({ bodyParagraphs: v })}
        />
      </EditorCard>

      <EditorCard title="Tanggal Surat & Blok Tanda Tangan">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <TextInputRow
            label="Tanggal & Kota (Rata Kanan)"
            value={draft.dateLine}
            onChange={(v) => onUpdate({ dateLine: v })}
            className="md:col-span-2"
          />
          <TextInputRow
            label="Jabatan Penyetuju I (Tengah)"
            value={draft.leaderRole}
            onChange={(v) => onUpdate({ leaderRole: v })}
          />
          <TextInputRow
            label="Nama Ketua Kelompok"
            value={draft.leaderName}
            onChange={(v) => onUpdate({ leaderName: v })}
          />
          <TextInputRow
            label="NPM Ketua Kelompok"
            value={draft.leaderIdLine}
            onChange={(v) => onUpdate({ leaderIdLine: v })}
            mono
            className="md:col-span-2"
          />
          <TextInputRow
            label="Frasa Persetujuan Bawah"
            value={draft.approverPrefix}
            onChange={(v) => onUpdate({ approverPrefix: v })}
          />
          <TextInputRow
            label="Jabatan Dosen Pembimbing"
            value={draft.approverRole}
            onChange={(v) => onUpdate({ approverRole: v })}
          />
          <TextInputRow
            label="Nama Dosen Pembimbing"
            value={draft.approverName}
            onChange={(v) => onUpdate({ approverName: v })}
          />
          <TextInputRow
            label="NIP Dosen Pembimbing"
            value={draft.approverIdLine}
            onChange={(v) => onUpdate({ approverIdLine: v })}
            mono
          />
        </div>
      </EditorCard>
    </div>
  );
}

function BeritaAcaraFields({
  draft,
  onUpdate,
}: {
  draft: BeritaAcaraDraft;
  onUpdate: (patch: Partial<BeritaAcaraDraft>) => void;
}) {
  return (
    <div className="space-y-4">
      <EditorCard title="Judul, Kalimat Pembuka & Data Poin 1–5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <TextInputRow
            label="Judul Dokumen"
            value={draft.heading}
            onChange={(v) => onUpdate({ heading: v })}
            className="md:col-span-2"
          />
          <TextInputRow
            label="Kalimat Pembuka"
            value={draft.introParagraph}
            onChange={(v) => onUpdate({ introParagraph: v })}
            className="md:col-span-2"
          />
          <TextInputRow
            label="Label Poin 1"
            value={draft.titleLabel}
            onChange={(v) => onUpdate({ titleLabel: v })}
          />
          <TextInputRow
            label="Isi Poin 1 (Nama Kegiatan)"
            value={draft.title}
            onChange={(v) => onUpdate({ title: v })}
          />
          <TextInputRow
            label="Label Poin 2"
            value={draft.locationLabel}
            onChange={(v) => onUpdate({ locationLabel: v })}
          />
          <TextInputRow
            label="Isi Poin 2 (Lokasi)"
            value={draft.location}
            onChange={(v) => onUpdate({ location: v })}
          />
          <TextInputRow
            label="Label Poin 3"
            value={draft.timeLabel}
            onChange={(v) => onUpdate({ timeLabel: v })}
          />
          <TextInputRow
            label="Isi Poin 3 (Waktu)"
            value={draft.timeRange}
            onChange={(v) => onUpdate({ timeRange: v })}
          />
          <TextInputRow
            label="Label Poin 4"
            value={draft.audienceLabel}
            onChange={(v) => onUpdate({ audienceLabel: v })}
          />
          <TextInputRow
            label="Isi Poin 4 (Sasaran)"
            value={draft.targetAudience}
            onChange={(v) => onUpdate({ targetAudience: v })}
          />
          <TextInputRow
            label="Label Poin 5"
            value={draft.participantLabel}
            onChange={(v) => onUpdate({ participantLabel: v })}
          />
          <TextInputRow
            label="Isi Poin 5 (Jumlah Peserta)"
            value={draft.participantText}
            onChange={(v) => onUpdate({ participantText: v })}
          />
        </div>
      </EditorCard>

      <EditorCard title="Deskripsi Kegiatan">
        <div className="space-y-3">
          <TextInputRow
            label="Label Poin 6"
            value={draft.descriptionLabel}
            onChange={(v) => onUpdate({ descriptionLabel: v })}
          />
          <RichTextareaField
            label="Isi Deskripsi Kegiatan"
            rows={5}
            value={draft.descriptionBody}
            onChange={(v) => onUpdate({ descriptionBody: v })}
          />
        </div>
      </EditorCard>

      <EditorCard title="Tanggal & Blok Tanda Tangan">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <TextInputRow
            label="Tanggal & Kota (Atas Kanan)"
            value={draft.dateLine}
            onChange={(v) => onUpdate({ dateLine: v })}
          />
          <TextInputRow
            label="Frasa Tengah (kosongkan jika tidak perlu)"
            value={draft.mengetahuiLabel}
            onChange={(v) => onUpdate({ mengetahuiLabel: v })}
          />
          <TextInputRow
            label="Jabatan Kiri"
            value={draft.leftRole}
            onChange={(v) => onUpdate({ leftRole: v })}
          />
          <TextInputRow
            label="Jabatan Kanan"
            value={draft.rightRole}
            onChange={(v) => onUpdate({ rightRole: v })}
          />
          <TextInputRow
            label="Nama Pihak Kiri"
            value={draft.leftName}
            onChange={(v) => onUpdate({ leftName: v })}
          />
          <TextInputRow
            label="Nama Pihak Kanan"
            value={draft.rightName}
            onChange={(v) => onUpdate({ rightName: v })}
          />
          <TextInputRow
            label="NIP / Keterangan Kiri (opsional)"
            value={draft.leftIdLine}
            onChange={(v) => onUpdate({ leftIdLine: v })}
            placeholder="Kosongkan jika tidak perlu"
            mono
          />
          <TextInputRow
            label="NPM / Keterangan Kanan"
            value={draft.rightIdLine}
            onChange={(v) => onUpdate({ rightIdLine: v })}
            mono
          />
        </div>
      </EditorCard>
    </div>
  );
}

function SuratKeluarFields({
  draft,
  onUpdate,
}: {
  draft: SuratKeluarDraft;
  onUpdate: (patch: Partial<SuratKeluarDraft>) => void;
}) {
  return (
    <div className="space-y-4">
      <EditorCard title="Header Surat & Tujuan">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <TextInputRow
            label="Tanggal & Kota (Rata Kanan)"
            value={draft.dateLine}
            onChange={(v) => onUpdate({ dateLine: v })}
          />
          <TextInputRow
            label="Nomor Surat"
            value={draft.refNumber}
            onChange={(v) => onUpdate({ refNumber: v })}
            mono
          />
          <TextInputRow
            label="Lampiran"
            value={draft.attachment}
            onChange={(v) => onUpdate({ attachment: v })}
          />
          <TextInputRow
            label="Perihal"
            value={draft.subject}
            onChange={(v) => onUpdate({ subject: v })}
          />
          <TextInputRow
            label="Sapaan Tujuan"
            value={draft.recipientPrefix}
            onChange={(v) => onUpdate({ recipientPrefix: v })}
          />
          <TextInputRow
            label="Penerima Surat"
            value={draft.recipient}
            onChange={(v) => onUpdate({ recipient: v })}
          />
          <TextInputRow
            label="Tempat Tujuan"
            value={draft.recipientPlace}
            onChange={(v) => onUpdate({ recipientPlace: v })}
            className="md:col-span-2"
          />
        </div>
      </EditorCard>

      <EditorCard title="Isi Surat & Rincian Acara">
        <div className="space-y-3">
          <RichTextareaField
            label="Paragraf Pembuka"
            rows={4}
            value={draft.openingBody}
            onChange={(v) => onUpdate({ openingBody: v })}
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <TextInputRow
              label="hari, tanggal (kosongkan jika tidak perlu)"
              value={draft.eventDateText}
              onChange={(v) => onUpdate({ eventDateText: v })}
            />
            <TextInputRow
              label="waktu (kosongkan jika tidak perlu)"
              value={draft.eventTime}
              onChange={(v) => onUpdate({ eventTime: v })}
            />
            <TextInputRow
              label="tempat (kosongkan jika tidak perlu)"
              value={draft.eventPlace}
              onChange={(v) => onUpdate({ eventPlace: v })}
            />
            <TextInputRow
              label="tema (kosongkan jika tidak perlu)"
              value={draft.eventAgenda}
              onChange={(v) => onUpdate({ eventAgenda: v })}
            />
          </div>
          <RichTextareaField
            label="Paragraf Penutup"
            rows={3}
            value={draft.closingBody}
            onChange={(v) => onUpdate({ closingBody: v })}
          />
        </div>
      </EditorCard>

      <EditorCard title="Blok Tanda Tangan (Kiri, Kanan & Mengetahui)">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <TextInputRow
            label="Jabatan Kiri"
            value={draft.leftRole}
            onChange={(v) => onUpdate({ leftRole: v })}
          />
          <TextInputRow
            label="Jabatan Kanan"
            value={draft.rightRole}
            onChange={(v) => onUpdate({ rightRole: v })}
          />
          <TextInputRow
            label="Nama Pihak Kiri"
            value={draft.leftName}
            onChange={(v) => onUpdate({ leftName: v })}
          />
          <TextInputRow
            label="Nama Pihak Kanan"
            value={draft.rightName}
            onChange={(v) => onUpdate({ rightName: v })}
          />
          <TextInputRow
            label="NPM / ID Kiri"
            value={draft.leftIdLine}
            onChange={(v) => onUpdate({ leftIdLine: v })}
            mono
          />
          <TextInputRow
            label="NPM / ID Kanan"
            value={draft.rightIdLine}
            onChange={(v) => onUpdate({ rightIdLine: v })}
            mono
          />
          <TextInputRow
            label="Frasa Tengah Bawah"
            value={draft.bottomPrefix}
            onChange={(v) => onUpdate({ bottomPrefix: v })}
          />
          <TextInputRow
            label="Jabatan Penyetuju Bawah"
            value={draft.bottomRole}
            onChange={(v) => onUpdate({ bottomRole: v })}
          />
          <TextInputRow
            label="Nama Ketua Kelompok"
            value={draft.bottomName}
            onChange={(v) => onUpdate({ bottomName: v })}
          />
          <TextInputRow
            label="NPM Ketua Kelompok"
            value={draft.bottomIdLine}
            onChange={(v) => onUpdate({ bottomIdLine: v })}
            mono
          />
        </div>
      </EditorCard>
    </div>
  );
}

function DaftarHadirFields({
  draft,
  onUpdate,
}: {
  draft: DaftarHadirDraft;
  onUpdate: (patch: Partial<DaftarHadirDraft>) => void;
}) {
  function adjustRowCount(nextCount: number) {
    const safeCount = Math.max(2, Math.min(120, Math.round(nextCount) || 24));
    if (safeCount === draft.rows.length) return;
    if (safeCount < draft.rows.length) {
      onUpdate({ rows: draft.rows.slice(0, safeCount) });
      return;
    }
    const extra = Array.from(
      { length: safeCount - draft.rows.length },
      (_, idx) => ({
        no: String(draft.rows.length + idx + 1),
        name: "",
        address: "",
        role: "",
      })
    );
    onUpdate({ rows: [...draft.rows, ...extra] });
  }

  return (
    <div className="space-y-4">
      <EditorCard title="Judul & Identitas Kegiatan">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextInputRow
            label="Judul Dokumen"
            value={draft.heading}
            onChange={(heading) => onUpdate({ heading })}
          />
          <TextInputRow
            label="Nama File Ekspor"
            value={draft.filenameBase}
            mono
            onChange={(filenameBase) => onUpdate({ filenameBase })}
          />
          <TextInputRow
            label="Kelompok"
            value={draft.kelompok}
            onChange={(kelompok) => onUpdate({ kelompok })}
          />
          <TextInputRow
            label="Nama Kegiatan"
            value={draft.title}
            onChange={(title) => onUpdate({ title })}
          />
          <TextInputRow
            label="Hari / Tanggal"
            value={draft.dateText}
            onChange={(dateText) => onUpdate({ dateText })}
          />
          <TextInputRow
            label="Tempat"
            value={draft.location}
            onChange={(location) => onUpdate({ location })}
          />
          <TextInputRow
            label="Waktu"
            value={draft.timeRange}
            onChange={(timeRange) => onUpdate({ timeRange })}
          />
          <TextInputRow
            label="Kegiatan Ke"
            value={draft.sessionNumber}
            onChange={(sessionNumber) => onUpdate({ sessionNumber })}
          />
        </div>
      </EditorCard>

      <EditorCard title={`Baris Daftar Hadir (${draft.rows.length} baris)`}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <p className="text-[11px] text-ink-muted">
            Biarkan kosong untuk form tulis tangan, atau isi manual peserta
            yang sudah diketahui.
          </p>
          <div className="flex items-center gap-1.5">
            <label className="text-[11px] font-semibold text-ink-muted">
              Jumlah baris:
            </label>
            <input
              type="number"
              min={2}
              max={120}
              value={draft.rows.length}
              onChange={(e) => adjustRowCount(Number(e.target.value))}
              className="font-mono-num h-8 w-16 rounded-lg border border-line px-2 text-xs"
            />
          </div>
        </div>
        <div className="max-h-72 overflow-auto rounded-xl border border-line">
          <table className="w-full min-w-[520px] border-collapse text-xs">
            <thead className="sticky top-0 bg-paper-deep text-left text-[11px] font-semibold text-ink">
              <tr>
                <th className="border-b border-line px-2 py-1.5 w-14">No</th>
                <th className="border-b border-line px-2 py-1.5">Nama</th>
                <th className="border-b border-line px-2 py-1.5">
                  Alamat / Institusi
                </th>
                <th className="border-b border-line px-2 py-1.5 w-32">
                  Jabatan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-surface">
              {draft.rows.map((r, idx) => (
                <tr key={idx}>
                  <td className="p-1">
                    <input
                      type="text"
                      value={r.no}
                      onChange={(e) => {
                        const next = [...draft.rows];
                        next[idx] = { ...r, no: e.target.value };
                        onUpdate({ rows: next });
                      }}
                      className="h-7 w-full rounded border border-line px-1.5 text-center text-xs"
                    />
                  </td>
                  <td className="p-1">
                    <input
                      type="text"
                      value={r.name}
                      onChange={(e) => {
                        const next = [...draft.rows];
                        next[idx] = { ...r, name: e.target.value };
                        onUpdate({ rows: next });
                      }}
                      placeholder="Kosong (TTD manual)"
                      className="h-7 w-full rounded border border-line px-2 text-xs"
                    />
                  </td>
                  <td className="p-1">
                    <input
                      type="text"
                      value={r.address}
                      onChange={(e) => {
                        const next = [...draft.rows];
                        next[idx] = { ...r, address: e.target.value };
                        onUpdate({ rows: next });
                      }}
                      className="h-7 w-full rounded border border-line px-2 text-xs"
                    />
                  </td>
                  <td className="p-1">
                    <input
                      type="text"
                      value={r.role}
                      onChange={(e) => {
                        const next = [...draft.rows];
                        next[idx] = { ...r, role: e.target.value };
                        onUpdate({ rows: next });
                      }}
                      className="h-7 w-full rounded border border-line px-2 text-xs"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EditorCard>

      <EditorCard title="Penanda Tangan">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextInputRow
            label="Jabatan Kiri"
            value={draft.leftRole}
            onChange={(leftRole) => onUpdate({ leftRole })}
          />
          <TextInputRow
            label="Jabatan Kanan"
            value={draft.rightRole}
            onChange={(rightRole) => onUpdate({ rightRole })}
          />
          <TextInputRow
            label="Nama Kiri"
            value={draft.leftName}
            onChange={(leftName) => onUpdate({ leftName })}
          />
          <TextInputRow
            label="Nama Kanan"
            value={draft.rightName}
            onChange={(rightName) => onUpdate({ rightName })}
          />
          <TextInputRow
            label="NPM / Ket. Kiri"
            value={draft.leftIdLine}
            onChange={(leftIdLine) => onUpdate({ leftIdLine })}
          />
          <TextInputRow
            label="NPM / Ket. Kanan"
            value={draft.rightIdLine}
            onChange={(rightIdLine) => onUpdate({ rightIdLine })}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 border-t border-line pt-3 sm:grid-cols-2">
          <TextInputRow
            label="Mengetahui (Tengah)"
            value={draft.approverPrefix}
            onChange={(approverPrefix) => onUpdate({ approverPrefix })}
          />
          <TextInputRow
            label="Jabatan Tengah"
            value={draft.approverRole}
            onChange={(approverRole) => onUpdate({ approverRole })}
          />
          <TextInputRow
            label="Nama Dosen Pembimbing"
            value={draft.approverName}
            onChange={(approverName) => onUpdate({ approverName })}
          />
          <TextInputRow
            label="NIP Dosen Pembimbing"
            value={draft.approverIdLine}
            onChange={(approverIdLine) => onUpdate({ approverIdLine })}
          />
        </div>
      </EditorCard>
    </div>
  );
}

/**
 * Dua-Mode manual editor inside PdfPreviewModal:
 * - "word": direct WYSIWYG A4 paper canvas with Word-style formatting ribbon
 * - "form": structured per-field quick editor
 */
export function SecretaryManualEditor({
  settings,
  editSubMode,
  onEditSubModeChange,
  value,
  onChange,
  wordDoc,
  wordSeedKey,
  wordDirty,
  onWordBlocksChange,
  onReset,
  onApplyPreview,
  onNotifyError,
  driveSourceLabel,
  isDirty,
  busy = false,
}: {
  settings: SiteSettings;
  editSubMode: ManualEditSubMode;
  onEditSubModeChange: (mode: ManualEditSubMode) => void;
  value?: SecretaryEditableDraft | null;
  onChange: (next: SecretaryEditableDraft) => void;
  wordDoc: WordCanvasDocument;
  wordSeedKey: string;
  wordDirty: boolean;
  onWordBlocksChange: (blocks: WordDocBlock[]) => void;
  onReset: () => void;
  onApplyPreview: () => void;
  onNotifyError?: (msg: string) => void;
  driveSourceLabel?: string;
  isDirty: boolean;
  busy?: boolean;
}) {
  const effectiveSubMode: ManualEditSubMode = value ? editSubMode : "word";

  return (
    <div
      className={`mx-auto space-y-4 ${
        effectiveSubMode === "word" ? "max-w-4xl" : "max-w-3xl"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {value ? (
            <div
              role="tablist"
              aria-label="Mode edit manual"
              className="inline-flex rounded-xl border border-line bg-paper-deep/65 p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={effectiveSubMode === "word"}
                onClick={() => onEditSubModeChange("word")}
                className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  effectiveSubMode === "word"
                    ? "bg-surface text-maroon shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <FileDoc size={14} weight="bold" />
                <span>Kanvas Word</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveSubMode === "form"}
                onClick={() => onEditSubModeChange("form")}
                className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  effectiveSubMode === "form"
                    ? "bg-surface text-maroon shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <PencilSimple size={14} weight="bold" />
                <span>Per Bagian</span>
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-paper/70 px-3 py-1.5 text-xs font-semibold text-maroon">
              <FileDoc size={14} weight="bold" />
              <span>{driveSourceLabel || "Kanvas Word (File Drive)"}</span>
            </span>
          )}
          <span className="text-xs text-ink-muted">
            {effectiveSubMode === "word"
              ? "Ketik & atur spasi langsung di kertas Word berkop resmi."
              : "Ubah cepat tiap bagian formulir surat, lampiran, & tanda tangan."}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDirty ? (
            <button
              type="button"
              disabled={busy}
              onClick={onReset}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 text-xs font-medium text-ink-muted hover:border-maroon hover:text-maroon disabled:opacity-60"
            >
              <ArrowCounterClockwise size={14} weight="bold" />
              <span>Reset Bawaan</span>
            </button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={onApplyPreview}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-maroon px-3 text-xs font-semibold text-paper hover:bg-maroon-soft disabled:opacity-60"
          >
            <Eye size={14} weight="bold" />
            <span>{busy ? "Menyiapkan..." : "Terapkan & Lihat Preview"}</span>
          </button>
        </div>
      </div>

      {effectiveSubMode === "word" ? (
        <SecretaryWordCanvas
          settings={settings}
          orientation={wordDoc.orientation === "landscape" ? "landscape" : "portrait"}
          compactHeader={Boolean(wordDoc.compactHeader)}
          initialHtml={wordBlocksToHtml(wordDoc.blocks)}
          seedKey={wordSeedKey}
          onBlocksChange={onWordBlocksChange}
        />
      ) : value ? (
        <>
          {wordDirty ? (
            <div className="rounded-xl border border-amber-700/20 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
              Dokumen saat ini memakai susunan bebas dari{" "}
              <strong>Kanvas Word</strong>. Mengubah kolom di bawah akan
              membangun ulang isi dokumen mengikuti input Per Bagian.
            </div>
          ) : null}

          {value.kind === "surat-izin" ? (
            <SuratIzinFields
              draft={value.draft}
              onUpdate={(patch) =>
                onChange({
                  kind: "surat-izin",
                  draft: { ...value.draft, ...patch },
                })
              }
            />
          ) : null}

          {value.kind === "berita-acara" ? (
            <BeritaAcaraFields
              draft={value.draft}
              onUpdate={(patch) =>
                onChange({
                  kind: "berita-acara",
                  draft: { ...value.draft, ...patch },
                })
              }
            />
          ) : null}

          {value.kind === "daftar-hadir" ? (
            <DaftarHadirFields
              draft={value.draft}
              onUpdate={(patch) =>
                onChange({
                  kind: "daftar-hadir",
                  draft: { ...value.draft, ...patch },
                })
              }
            />
          ) : null}

          {value.kind === "surat-keluar" ? (
            <SuratKeluarFields
              draft={value.draft}
              onUpdate={(patch) =>
                onChange({
                  kind: "surat-keluar",
                  draft: { ...value.draft, ...patch },
                })
              }
            />
          ) : null}

          <SecretaryAttachmentEditor
            attachments={value.draft.attachments ?? []}
            driveFolderUrl={settings.driveFolderUrl}
            onNotifyError={onNotifyError}
            onChange={(attachments) => {
              const nextAttach =
                attachments.length > 0 ? attachments : undefined;
              if (value.kind === "surat-keluar") {
                const curLabel = value.draft.attachment.trim();
                const autoLabel =
                  !curLabel ||
                  curLabel === "-" ||
                  /^\d+\s+Berkas$/i.test(curLabel)
                    ? attachments.length > 0
                      ? `${attachments.length} Berkas`
                      : "-"
                    : value.draft.attachment;
                onChange({
                  kind: "surat-keluar",
                  draft: {
                    ...value.draft,
                    attachments: nextAttach,
                    attachment: autoLabel,
                  },
                });
                return;
              }
              onChange({
                ...value,
                draft: { ...value.draft, attachments: nextAttach },
              } as SecretaryEditableDraft);
            }}
          />
        </>
      ) : null}
    </div>
  );
}
