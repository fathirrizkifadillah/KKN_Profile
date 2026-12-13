"use client";

import type { ReactNode } from "react";
import {
  ArrowCounterClockwise,
  Eye,
  FileDoc,
  PencilSimple,
} from "@phosphor-icons/react";
import { RichTextareaField } from "@/components/admin/RichTextareaField";
import { SecretaryWordCanvas } from "@/components/admin/SecretaryWordCanvas";
import type {
  BeritaAcaraDraft,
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
              label="Hari, tanggal (kosongkan jika tidak perlu)"
              value={draft.eventDateText}
              onChange={(v) => onUpdate({ eventDateText: v })}
            />
            <TextInputRow
              label="Waktu (kosongkan jika tidak perlu)"
              value={draft.eventTime}
              onChange={(v) => onUpdate({ eventTime: v })}
            />
            <TextInputRow
              label="Tempat (kosongkan jika tidak perlu)"
              value={draft.eventPlace}
              onChange={(v) => onUpdate({ eventPlace: v })}
            />
            <TextInputRow
              label="Acara (kosongkan jika tidak perlu)"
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
  isDirty,
  busy = false,
}: {
  settings: SiteSettings;
  editSubMode: ManualEditSubMode;
  onEditSubModeChange: (mode: ManualEditSubMode) => void;
  value: SecretaryEditableDraft;
  onChange: (next: SecretaryEditableDraft) => void;
  wordDoc: WordCanvasDocument;
  wordSeedKey: string;
  wordDirty: boolean;
  onWordBlocksChange: (blocks: WordDocBlock[]) => void;
  onReset: () => void;
  onApplyPreview: () => void;
  isDirty: boolean;
  busy?: boolean;
}) {
  return (
    <div
      className={`mx-auto space-y-4 ${
        editSubMode === "word" ? "max-w-4xl" : "max-w-3xl"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Mode edit manual"
            className="inline-flex rounded-xl border border-line bg-paper-deep/65 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={editSubMode === "word"}
              onClick={() => onEditSubModeChange("word")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                editSubMode === "word"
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
              aria-selected={editSubMode === "form"}
              onClick={() => onEditSubModeChange("form")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                editSubMode === "form"
                  ? "bg-surface text-maroon shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <PencilSimple size={14} weight="bold" />
              <span>Per Bagian</span>
            </button>
          </div>
          <span className="text-xs text-ink-muted">
            {editSubMode === "word"
              ? "Ketik & atur spasi langsung di kertas Word berkop resmi."
              : "Ubah cepat tiap bagian formulir surat & tanda tangan."}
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

      {editSubMode === "word" ? (
        <SecretaryWordCanvas
          settings={settings}
          initialHtml={wordBlocksToHtml(wordDoc.blocks)}
          seedKey={wordSeedKey}
          onBlocksChange={onWordBlocksChange}
        />
      ) : (
        <>
          {wordDirty ? (
            <div className="rounded-xl border border-amber-700/20 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
              Dokumen saat ini memakai susunan bebas dari{" "}
              <strong>Kanvas Word</strong>. Mengubah kolom di bawah akan
              membangun ulang isi dokumen mengikuti input Form.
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
        </>
      )}
    </div>
  );
}
